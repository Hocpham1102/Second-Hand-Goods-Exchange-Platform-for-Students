package com.student.exchange.service;

import com.student.exchange.dto.AdminDtos.AdminDashboardStats;
import com.student.exchange.dto.AdminDtos.AdminUserResponse;
import com.student.exchange.dto.AdminDtos.UpdateUserStatusRequest;
import com.student.exchange.entity.Role;
import com.student.exchange.entity.User;
import com.student.exchange.entity.UserStatus;
import com.student.exchange.repository.ProductRepository;
import com.student.exchange.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AdminService {

    private final UserRepository userRepository;
    private final ProductRepository productRepository;

    public Page<AdminUserResponse> getAllUsers(
            String keyword,
            UserStatus status,
            Role role,
            Pageable pageable
    ) {
        String normalizedKeyword = (keyword != null && !keyword.trim().isEmpty()) ? keyword.trim() : null;
        Page<User> users = userRepository.searchUsers(normalizedKeyword, status, role, pageable);
        return users.map(this::mapToAdminUserResponse);
    }

    @Transactional
    public AdminUserResponse updateUserStatus(Long userId, UpdateUserStatusRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy người dùng với ID: " + userId));

        if (user.getRole() == Role.ROLE_ADMIN) {
            throw new IllegalArgumentException("Không thể khóa tài khoản quản trị viên tối cao");
        }

        user.setStatus(request.getStatus());
        User saved = userRepository.save(user);
        return mapToAdminUserResponse(saved);
    }

    @Transactional
    public AdminUserResponse toggleVerifyUser(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy người dùng với ID: " + userId));

        user.setIsVerified(!Boolean.TRUE.equals(user.getIsVerified()));
        User saved = userRepository.save(user);
        return mapToAdminUserResponse(saved);
    }

    public AdminDashboardStats getStats() {
        long totalUsers = userRepository.count();
        long activeUsers = userRepository.countByStatus(UserStatus.ACTIVE);
        long lockedUsers = userRepository.countByStatus(UserStatus.LOCKED);
        long verifiedUsers = userRepository.countByIsVerified(true);
        long totalProducts = productRepository.count();

        return AdminDashboardStats.builder()
                .totalUsers(totalUsers)
                .activeUsers(activeUsers)
                .lockedUsers(lockedUsers)
                .verifiedUsers(verifiedUsers)
                .totalProducts(totalProducts)
                .build();
    }

    private AdminUserResponse mapToAdminUserResponse(User user) {
        int productCount = productRepository.countBySeller(user);

        return AdminUserResponse.builder()
                .id(user.getId())
                .studentCode(user.getStudentCode())
                .email(user.getEmail())
                .fullName(user.getFullName())
                .phone(user.getPhone())
                .universityName(user.getUniversityName())
                .campus(user.getCampus())
                .trustScore(user.getTrustScore())
                .role(user.getRole().name())
                .status(user.getStatus().name())
                .isVerified(user.getIsVerified())
                .productCount(productCount)
                .createdAt(user.getCreatedAt())
                .build();
    }
}
