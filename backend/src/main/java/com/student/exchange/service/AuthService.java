package com.student.exchange.service;

import com.student.exchange.dto.AuthDtos.AuthResponse;
import com.student.exchange.dto.AuthDtos.LoginRequest;
import com.student.exchange.dto.AuthDtos.RegisterRequest;
import com.student.exchange.entity.Role;
import com.student.exchange.entity.User;
import com.student.exchange.repository.UserRepository;
import com.student.exchange.security.JwtUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtils jwtUtils;

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String studentCode = request.getStudentCode().trim();
        if (userRepository.existsByStudentCode(studentCode)) {
            throw new IllegalArgumentException("Mã số sinh viên (MSSV) này đã được đăng ký trong hệ thống");
        }

        if (StringUtils.hasText(request.getEmail()) && userRepository.existsByEmail(request.getEmail().trim().toLowerCase())) {
            throw new IllegalArgumentException("Email này đã được sử dụng");
        }

        User user = User.builder()
                .studentCode(studentCode)
                .email(StringUtils.hasText(request.getEmail()) ? request.getEmail().trim().toLowerCase() : null)
                .password(passwordEncoder.encode(request.getPassword()))
                .fullName(request.getFullName().trim())
                .phone(request.getPhone())
                .universityName(request.getUniversityName())
                .campus(request.getCampus())
                .role(Role.ROLE_STUDENT)
                .isVerified(false)
                .build();

        User savedUser = userRepository.save(user);
        String token = jwtUtils.generateToken(savedUser.getStudentCode());

        return buildAuthResponse(savedUser, token);
    }

    public AuthResponse login(LoginRequest request) {
        String identifier = request.getStudentCode().trim();
        User user = userRepository.findByStudentCode(identifier)
                .or(() -> userRepository.findByEmail(identifier))
                .orElseThrow(() -> new IllegalArgumentException("Mã số sinh viên hoặc mật khẩu không chính xác"));

        if (user.getStatus() == com.student.exchange.entity.UserStatus.LOCKED) {
            throw new IllegalArgumentException("Tài khoản của bạn đã bị khóa do vi phạm nội quy sàn giao dịch.");
        }

        if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            throw new IllegalArgumentException("Mã số sinh viên hoặc mật khẩu không chính xác");
        }

        String token = jwtUtils.generateToken(user.getStudentCode());
        return buildAuthResponse(user, token);
    }

    public AuthResponse getCurrentUser(String studentCode) {
        User user = userRepository.findByStudentCode(studentCode)
                .or(() -> userRepository.findByEmail(studentCode))
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy thông tin sinh viên"));
        return buildAuthResponse(user, null);
    }

    private AuthResponse buildAuthResponse(User user, String token) {
        return AuthResponse.builder()
                .token(token)
                .id(user.getId())
                .studentCode(user.getStudentCode())
                .fullName(user.getFullName())
                .email(user.getEmail())
                .phone(user.getPhone())
                .avatarUrl(user.getAvatarUrl())
                .role(user.getRole().name())
                .status(user.getStatus().name())
                .isVerified(user.getIsVerified())
                .universityName(user.getUniversityName())
                .campus(user.getCampus())
                .trustScore(user.getTrustScore())
                .build();
    }
}
