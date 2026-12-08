package com.student.exchange.service;

import com.student.exchange.dto.ProductDtos.ProductCreateRequest;
import com.student.exchange.dto.ProductDtos.ProductResponse;
import com.student.exchange.dto.ProductDtos.ProductUpdateRequest;
import com.student.exchange.entity.Category;
import com.student.exchange.entity.DealStatus;
import com.student.exchange.entity.Product;
import com.student.exchange.entity.ProductStatus;
import com.student.exchange.entity.User;
import com.student.exchange.repository.CategoryRepository;
import com.student.exchange.repository.ConversationRepository;
import com.student.exchange.repository.ProductRepository;
import com.student.exchange.repository.ReviewRepository;
import com.student.exchange.repository.TransactionRepository;
import com.student.exchange.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ProductService {

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;
    private final UserRepository userRepository;
    private final ReviewRepository reviewRepository;
    private final TransactionRepository transactionRepository;
    private final ConversationRepository conversationRepository;

    @Transactional(readOnly = true)
    public Page<ProductResponse> searchProducts(
            String keyword,
            Long categoryId,
            Long sellerId,
            String campus,
            Boolean isExchange,
            java.math.BigDecimal minPrice,
            java.math.BigDecimal maxPrice,
            Pageable pageable
    ) {
        if (minPrice != null && minPrice.signum() < 0) {
            throw new IllegalArgumentException("Giá tối thiểu không được âm");
        }
        if (maxPrice != null && maxPrice.signum() < 0) {
            throw new IllegalArgumentException("Giá tối đa không được âm");
        }
        if (minPrice != null && maxPrice != null && minPrice.compareTo(maxPrice) > 0) {
            throw new IllegalArgumentException("Giá tối thiểu không được lớn hơn giá tối đa");
        }

        Page<Product> productPage = productRepository.searchProducts(
                ProductStatus.AVAILABLE,
                normalize(keyword),
                categoryId,
                sellerId,
                normalize(campus),
                isExchange,
                minPrice,
                maxPrice,
                pageable
        );

        return productPage.map(this::mapToResponse);
    }

    @Transactional
    public ProductResponse getProductById(Long id) {
        Product product = productRepository.findLockedById(id)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy sản phẩm với id: " + id));

        product.setViewCount(product.getViewCount() == null ? 1 : product.getViewCount() + 1);
        return mapToResponse(productRepository.save(product));
    }

    @Transactional
    public ProductResponse createProduct(ProductCreateRequest request, String userIdentifier) {
        if (!Boolean.TRUE.equals(request.getIsExchange()) && request.getPrice() == null) {
            throw new IllegalArgumentException("Tin bán cần có giá; hoặc bật nhận đề nghị đổi đồ");
        }
        User seller = userRepository.findByStudentCode(userIdentifier)
                .or(() -> userRepository.findByEmail(userIdentifier))
                .orElseThrow(() -> new IllegalArgumentException("Người bán không tồn tại"));

        Category category = categoryRepository.findById(request.getCategoryId())
                .orElseThrow(() -> new IllegalArgumentException("Danh mục không tồn tại"));

        Product product = Product.builder()
                .title(request.getTitle().trim())
                .description(request.getDescription())
                .price(request.getPrice())
                .isExchange(Boolean.TRUE.equals(request.getIsExchange()))
                .exchangeTarget(request.getExchangeTarget())
                .itemCondition(request.getItemCondition())
                .status(ProductStatus.AVAILABLE)
                .campusLocation(hasText(request.getCampusLocation()) ? request.getCampusLocation().trim() : seller.getCampus())
                .imageUrls(request.getImageUrls() != null ? new ArrayList<>(request.getImageUrls()) : new ArrayList<>())
                .seller(seller)
                .category(category)
                .viewCount(0)
                .build();

        validateExchangeFields(product);
        return mapToResponse(productRepository.save(product));
    }

    @Transactional
    public ProductResponse updateProduct(Long id, ProductUpdateRequest request, String userIdentifier) {
        Product product = findLockedProduct(id);
        ensureOwner(product, userIdentifier);
        if (product.getStatus() != ProductStatus.AVAILABLE) {
            throw DealException.conflict("Không thể sửa tin đang giữ chỗ, đã hoàn tất hoặc đã ẩn");
        }
        if (!Boolean.TRUE.equals(request.getIsExchange()) && request.getPrice() == null) {
            throw new IllegalArgumentException("Tin bán cần có giá; hoặc bật nhận đề nghị đổi đồ");
        }
        Category category = findCategory(request.getCategoryId());

        product.setTitle(request.getTitle().trim());
        product.setDescription(request.getDescription());
        product.setPrice(request.getPrice());
        product.setIsExchange(Boolean.TRUE.equals(request.getIsExchange()));
        product.setExchangeTarget(Boolean.TRUE.equals(request.getIsExchange()) ? request.getExchangeTarget() : null);
        product.setItemCondition(request.getItemCondition());
        product.setCampusLocation(hasText(request.getCampusLocation()) ? request.getCampusLocation().trim() : product.getSeller().getCampus());
        product.setCategory(category);
        if (request.getImageUrls() != null) {
            product.setImageUrls(new ArrayList<>(request.getImageUrls()));
        }

        validateExchangeFields(product);
        return mapToResponse(productRepository.save(product));
    }

    @Transactional
    public void deleteProduct(Long id, String userIdentifier) {
        Product product = findLockedProduct(id);
        ensureOwner(product, userIdentifier);
        if (product.getStatus() == ProductStatus.RESERVED
                || product.getStatus() == ProductStatus.COMPLETED
                || transactionRepository.existsActiveDealForProduct(id, List.of(DealStatus.PENDING, DealStatus.RESERVED))) {
            throw DealException.conflict("Không thể xóa sản phẩm đang giữ chỗ, đã hoàn tất hoặc đang có đề nghị giao dịch");
        }
        if (product.getStatus() == ProductStatus.HIDDEN) {
            return;
        }
        if (transactionRepository.existsAnyDealForProduct(id)) {
            product.setStatus(ProductStatus.HIDDEN);
            productRepository.save(product);
            return;
        }

        product.getImageUrls().clear();
        productRepository.flush();
        conversationRepository.clearProductReference(id);
        productRepository.delete(product);
    }

    private Product findLockedProduct(Long id) {
        return productRepository.findLockedById(id)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy sản phẩm với id: " + id));
    }

    private User findUser(String identifier) {
        return userRepository.findByStudentCode(identifier)
                .or(() -> userRepository.findByEmail(identifier))
                .orElseThrow(() -> new IllegalArgumentException("Người bán không tồn tại"));
    }

    private Category findCategory(Long id) {
        return categoryRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Danh mục không tồn tại"));
    }

    private void ensureOwner(Product product, String identifier) {
        User currentUser = findUser(identifier);
        if (!product.getSeller().getId().equals(currentUser.getId())) {
            throw new org.springframework.security.access.AccessDeniedException("Bạn chỉ có thể sửa hoặc xóa tin do chính mình đăng");
        }
    }

    private void validateExchangeFields(Product product) {
        if (Boolean.TRUE.equals(product.getIsExchange()) && !hasText(product.getExchangeTarget())) {
            throw new IllegalArgumentException("Vui lòng nhập món đồ muốn đổi");
        }
    }

    private String normalize(String value) {
        return hasText(value) ? value.trim() : null;
    }

    private boolean hasText(String value) {
        return value != null && !value.trim().isEmpty();
    }

    public ProductResponse mapToResponse(Product product) {
        Double average = reviewRepository.averageRating(product.getSeller().getId());
        return ProductResponse.builder()
                .id(product.getId())
                .title(product.getTitle())
                .description(product.getDescription())
                .price(product.getPrice())
                .isExchange(product.getIsExchange())
                .exchangeTarget(product.getExchangeTarget())
                .itemCondition(product.getItemCondition())
                .status(product.getStatus())
                .campusLocation(product.getCampusLocation())
                .imageUrls(java.util.List.copyOf(product.getImageUrls()))
                .viewCount(product.getViewCount())
                .sellerId(product.getSeller().getId())
                .sellerName(product.getSeller().getFullName())
                .sellerAvatarUrl(product.getSeller().getAvatarUrl())
                .sellerVerified(Boolean.TRUE.equals(product.getSeller().getIsVerified()))
                .sellerTrustScore(average == null ? null : Math.round(average * 100.0) / 100.0)
                .categoryId(product.getCategory().getId())
                .categoryName(product.getCategory().getName())
                .createdAt(product.getCreatedAt())
                .build();
    }
}
