package com.student.exchange.dto;

import com.student.exchange.entity.UserStatus;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

public class AdminDtos {

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class UpdateUserStatusRequest {
        @NotNull(message = "Trạng thái không được để trống")
        private UserStatus status;
        private String reason;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class AdminUserResponse {
        private Long id;
        private String studentCode;
        private String email;
        private String fullName;
        private String phone;
        private String universityName;
        private String campus;
        private Double trustScore;
        private String role;
        private String status;
        private Boolean isVerified;
        private Integer productCount;
        private LocalDateTime createdAt;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class AdminDashboardStats {
        private long totalUsers;
        private long activeUsers;
        private long lockedUsers;
        private long verifiedUsers;
        private long totalProducts;
    }
}
