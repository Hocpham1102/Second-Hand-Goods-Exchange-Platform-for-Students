package com.student.exchange.service;

import com.student.exchange.dto.UserDtos.ChangePasswordRequest;
import com.student.exchange.dto.UserDtos.UpdateProfileRequest;
import com.student.exchange.dto.UserDtos.UserProfileResponse;
import com.student.exchange.entity.User;
import com.student.exchange.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public UserProfileResponse getProfile(String studentCode) {
        User user = findUser(studentCode);
        return mapToProfileResponse(user);
    }

    @Transactional
    public UserProfileResponse updateProfile(String studentCode, UpdateProfileRequest request) {
        User user = findUser(studentCode);

        // Kiểm tra email nếu thay đổi
        if (StringUtils.hasText(request.getEmail())) {
            String newEmail = request.getEmail().trim().toLowerCase();
            if (!newEmail.equalsIgnoreCase(user.getEmail()) && userRepository.existsByEmail(newEmail)) {
                throw new IllegalArgumentException("Email này đã được sử dụng bởi tài khoản khác");
            }
            user.setEmail(newEmail);
        }

        user.setFullName(request.getFullName().trim());
        user.setPhone(request.getPhone());
        user.setUniversityName(request.getUniversityName());
        user.setCampus(request.getCampus());
        if (request.getAvatarUrl() != null) {
            String trimmedAvatar = request.getAvatarUrl().trim();
            if (StringUtils.hasText(trimmedAvatar)) {
                if (!trimmedAvatar.startsWith("/uploads/")
                        && !trimmedAvatar.regionMatches(true, 0, "http://", 0, 7)
                        && !trimmedAvatar.regionMatches(true, 0, "https://", 0, 8)) {
                    throw new IllegalArgumentException("URL ảnh đại diện phải bắt đầu bằng /uploads/, http:// hoặc https://");
                }
                user.setAvatarUrl(trimmedAvatar);
            } else {
                user.setAvatarUrl(null);
            }
        }

        User updated = userRepository.save(user);
        return mapToProfileResponse(updated);
    }

    @Transactional
    public void changePassword(String studentCode, ChangePasswordRequest request) {
        User user = findUser(studentCode);

        if (!passwordEncoder.matches(request.getCurrentPassword(), user.getPassword())) {
            throw new IllegalArgumentException("Mật khẩu hiện tại không chính xác");
        }

        if (request.getCurrentPassword().equals(request.getNewPassword())) {
            throw new IllegalArgumentException("Mật khẩu mới không được trùng với mật khẩu cũ");
        }

        user.setPassword(passwordEncoder.encode(request.getNewPassword()));
        userRepository.save(user);
    }

    private User findUser(String studentCode) {
        return userRepository.findByStudentCode(studentCode)
                .or(() -> userRepository.findByEmail(studentCode))
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy thông tin sinh viên"));
    }

    private UserProfileResponse mapToProfileResponse(User user) {
        return UserProfileResponse.builder()
                .id(user.getId())
                .studentCode(user.getStudentCode())
                .email(user.getEmail())
                .fullName(user.getFullName())
                .phone(user.getPhone())
                .universityName(user.getUniversityName())
                .campus(user.getCampus())
                .avatarUrl(user.getAvatarUrl())
                .trustScore(user.getTrustScore())
                .role(user.getRole().name())
                .status(user.getStatus().name())
                .isVerified(user.getIsVerified())
                .createdAt(user.getCreatedAt())
                .build();
    }
}
