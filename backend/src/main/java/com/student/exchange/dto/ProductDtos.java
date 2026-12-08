package com.student.exchange.dto;

import com.student.exchange.entity.ProductStatus;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public class ProductDtos {

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ProductCreateRequest {
        @NotBlank(message = "Tiêu đề không được để trống")
        @Size(max = 255)
        private String title;

        @Size(max = 5000)
        private String description;

        @DecimalMin("0") @DecimalMax("9999999999.99")
        private BigDecimal price;

        @Builder.Default
        private Boolean isExchange = false;

        @Size(max = 255)
        private String exchangeTarget;

        @Size(max = 255)
        private String itemCondition;

        @Size(max = 255)
        private String campusLocation;

        @NotNull(message = "Danh mục không được để trống")
        @Positive
        private Long categoryId;

        @Size(max = 5)
        private List<@Pattern(regexp = "^/uploads/[A-Za-z0-9._-]+$", message = "Ảnh phải được tải lên hệ thống") String> imageUrls;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ProductUpdateRequest {
        @NotBlank(message = "Tiêu đề không được để trống")
        @Size(max = 255)
        private String title;

        @Size(max = 5000)
        private String description;

        @DecimalMin("0") @DecimalMax("9999999999.99")
        private BigDecimal price;

        @Builder.Default
        private Boolean isExchange = false;

        @Size(max = 255)
        private String exchangeTarget;

        @Size(max = 255)
        private String itemCondition;

        @Size(max = 255)
        private String campusLocation;

        @NotNull(message = "Danh mục không được để trống")
        @Positive
        private Long categoryId;

        @Size(max = 5)
        private List<@Pattern(regexp = "^/uploads/[A-Za-z0-9._-]+$", message = "Ảnh phải được tải lên hệ thống") String> imageUrls;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ProductResponse {
        private Long id;
        private String title;
        private String description;
        private BigDecimal price;
        private Boolean isExchange;
        private String exchangeTarget;
        private String itemCondition;
        private ProductStatus status;
        private String campusLocation;
        private List<String> imageUrls;
        private Integer viewCount;
        private Long sellerId;
        private String sellerName;
        private String sellerAvatarUrl;
        private Boolean sellerVerified;
        private Double sellerTrustScore;
        private Long categoryId;
        private String categoryName;
        private LocalDateTime createdAt;
    }
}
