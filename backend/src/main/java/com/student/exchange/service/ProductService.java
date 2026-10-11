package com.student.exchange.service;

import com.student.exchange.dto.ProductDtos.ProductCreateRequest;
import com.student.exchange.dto.ProductDtos.ProductResponse;
import com.student.exchange.entity.Category;
import com.student.exchange.entity.Product;
import com.student.exchange.entity.ProductStatus;
import com.student.exchange.entity.User;
import com.student.exchange.repository.CategoryRepository;
import com.student.exchange.repository.ProductRepository;
import com.student.exchange.repository.UserRepository;
import com.student.exchange.repository.ReviewRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;

@Service
@RequiredArgsConstructor
public class ProductService {

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;
    private final UserRepository userRepository;
    private final ReviewRepository reviewRepository;

    @Transactional(readOnly = true)
    public Page<ProductResponse> searchProducts(
            String keyword,
            Long categoryId,
            String campus,
            Boolean isExchange,
            Pageable pageable
    ) {
        Page<Product> productPage = productRepository.searchProducts(
                ProductStatus.AVAILABLE,
                keyword,
                categoryId,
                campus,
                isExchange,
                pageable
        );

        return productPage.map(this::mapToResponse);
    }

    @Transactional
    public ProductResponse getProductById(Long id) {
        Product product = productRepository.findLockedById(id)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy sản phẩm với id: " + id));

        // Tăng lượt xem
        product.setViewCount(product.getViewCount() + 1);
        productRepository.save(product);

        return mapToResponse(product);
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
                .title(request.getTitle())
                .description(request.getDescription())
                .price(request.getPrice())
                .isExchange(Boolean.TRUE.equals(request.getIsExchange()))
                .exchangeTarget(request.getExchangeTarget())
                .itemCondition(request.getItemCondition())
                .status(ProductStatus.AVAILABLE)
                .campusLocation(request.getCampusLocation() != null ? request.getCampusLocation() : seller.getCampus())
                .imageUrls(request.getImageUrls() != null ? request.getImageUrls() : new ArrayList<>())
                .seller(seller)
                .category(category)
                .viewCount(0)
                .build();

        Product saved = productRepository.save(product);
        return mapToResponse(saved);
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
                .sellerTrustScore(average == null ? null : Math.round(average * 100.0) / 100.0)
                .categoryId(product.getCategory().getId())
                .categoryName(product.getCategory().getName())
                .createdAt(product.getCreatedAt())
                .build();
    }
}
