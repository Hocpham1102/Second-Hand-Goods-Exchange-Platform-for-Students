package com.student.exchange.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

public class UserDtos {

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class UpdateProfileRequest {
        @NotBlank(message = "Họ và tên không được để trống")
        private String fullName;

        @Email(message = "Email không đúng định dạng")
        private String email;

        private String phone;
        private String universityName;
        private String campus;

        @Size(max = 500, message = "URL ảnh đại diện tối đa 500 ký tự")
        private String avatarUrl;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ChangePasswordRequest {
        @NotBlank(message = "Mật khẩu hiện tại không được để trống")
        private String currentPassword;

        @NotBlank(message = "Mật khẩu mới không được để trống")
        @Size(min = 6, message = "Mật khẩu mới phải từ 6 ký tự trở lên")
        private String newPassword;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class UserProfileResponse {
        private Long id;
        private String studentCode;
        private String email;
        private String fullName;
        private String phone;
        private String universityName;
        private String campus;

        @Size(max = 500, message = "URL ảnh đại diện tối đa 500 ký tự")
        private String avatarUrl;
        private Double trustScore;
        private String role;
        private String status;
        private Boolean isVerified;
        private LocalDateTime createdAt;
    }
}
