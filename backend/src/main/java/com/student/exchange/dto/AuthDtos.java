package com.student.exchange.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

public class AuthDtos {

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class RegisterRequest {
        @NotBlank(message = "Mã số sinh viên (MSSV) không được để trống")
        private String studentCode;

        @NotBlank(message = "Mật khẩu không được để trống")
        @Size(min = 6, message = "Mật khẩu phải từ 6 ký tự trở lên")
        private String password;

        @NotBlank(message = "Họ và tên không được để trống")
        private String fullName;

        @Email(message = "Email không đúng định dạng")
        private String email;

        private String phone;
        private String universityName;
        private String campus;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class LoginRequest {
        @NotBlank(message = "Mã số sinh viên (MSSV) không được để trống")
        private String studentCode;

        @NotBlank(message = "Mật khẩu không được để trống")
        private String password;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class AuthResponse {
        private String token;
        @Builder.Default
        private String type = "Bearer";
        private Long id;
        private String studentCode;
        private String fullName;
        private String email;
        private String phone;
        private String avatarUrl;
        private String role;
        private String status;
        private Boolean isVerified;
        private String universityName;
        private String campus;
        private Double trustScore;
    }
}
