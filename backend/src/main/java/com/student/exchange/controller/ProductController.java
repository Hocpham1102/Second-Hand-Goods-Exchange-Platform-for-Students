package com.student.exchange.controller;

import com.student.exchange.dto.ApiResponse;
import com.student.exchange.dto.ProductDtos.ProductCreateRequest;
import com.student.exchange.dto.ProductDtos.ProductResponse;
import com.student.exchange.dto.ProductDtos.ProductUpdateRequest;
import com.student.exchange.service.ProductService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;

@RestController
@RequestMapping("/api/v1/products")
@RequiredArgsConstructor
@Tag(name = "Products", description = "Quản lý bài đăng bán và trao đổi đồ cũ")
public class ProductController {

    private final ProductService productService;

    @GetMapping
    @Operation(summary = "Tìm kiếm, lọc và phân trang danh sách đồ cũ")
    public ResponseEntity<ApiResponse<Page<ProductResponse>>> getProducts(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) Long sellerId,
            @RequestParam(required = false) String campus,
            @RequestParam(required = false) Boolean isExchange,
            @RequestParam(required = false) BigDecimal minPrice,
            @RequestParam(required = false) BigDecimal maxPrice,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size,
            @RequestParam(defaultValue = "createdAt,desc") String sort
    ) {
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), 50);
        Pageable pageable = PageRequest.of(safePage, safeSize, parseSort(sort));

        Page<ProductResponse> result = productService.searchProducts(
                keyword, categoryId, sellerId, campus, isExchange, minPrice, maxPrice, pageable
        );
        return ResponseEntity.ok(ApiResponse.ok(result));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Xem chi tiết một món đồ")
    public ResponseEntity<ApiResponse<ProductResponse>> getProductById(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(productService.getProductById(id)));
    }

    @PostMapping
    @Operation(summary = "Đăng tin bán hoặc trao đổi đồ")
    public ResponseEntity<ApiResponse<ProductResponse>> createProduct(
            @Valid @RequestBody ProductCreateRequest request,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        requireAuthentication(userDetails);
        ProductResponse response = productService.createProduct(request, userDetails.getUsername());
        return ResponseEntity.ok(ApiResponse.ok("Đăng tin thành công", response));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Cập nhật bài đăng của chính mình")
    public ResponseEntity<ApiResponse<ProductResponse>> updateProduct(
            @PathVariable Long id,
            @Valid @RequestBody ProductUpdateRequest request,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        requireAuthentication(userDetails);
        ProductResponse response = productService.updateProduct(id, request, userDetails.getUsername());
        return ResponseEntity.ok(ApiResponse.ok("Cập nhật tin thành công", response));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Xóa bài đăng của chính mình")
    public ResponseEntity<ApiResponse<Void>> deleteProduct(
            @PathVariable Long id,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        requireAuthentication(userDetails);
        productService.deleteProduct(id, userDetails.getUsername());
        return ResponseEntity.ok(ApiResponse.ok("Xóa tin thành công", null));
    }

    private Sort parseSort(String sort) {
        String[] parts = sort.split(",", 2);
        String property = parts[0].trim();
        if (!property.matches("createdAt|price|viewCount|title")) {
            property = "createdAt";
        }
        Sort.Direction direction = parts.length > 1 && "asc".equalsIgnoreCase(parts[1].trim())
                ? Sort.Direction.ASC : Sort.Direction.DESC;
        return Sort.by(direction, property);
    }

    private void requireAuthentication(UserDetails userDetails) {
        if (userDetails == null) {
            throw new org.springframework.security.authentication.AuthenticationCredentialsNotFoundException("Vui lòng đăng nhập để thực hiện thao tác này");
        }
    }
}
