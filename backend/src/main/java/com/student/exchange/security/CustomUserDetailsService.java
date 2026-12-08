package com.student.exchange.security;

import com.student.exchange.entity.User;
import com.student.exchange.entity.UserStatus;
import com.student.exchange.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

import java.util.Collections;

@Service
@RequiredArgsConstructor
public class CustomUserDetailsService implements UserDetailsService {

    private final UserRepository userRepository;

    @Override
    public UserDetails loadUserByUsername(String username) throws UsernameNotFoundException {
        // Tìm kiếm theo Mã số sinh viên (MSSV) trước, nếu không có thì tìm theo Email
        User user = userRepository.findByStudentCode(username)
                .or(() -> userRepository.findByEmail(username))
                .orElseThrow(() -> new UsernameNotFoundException("Không tìm thấy người dùng với MSSV: " + username));

        boolean accountNonLocked = user.getStatus() != UserStatus.LOCKED;
        return new org.springframework.security.core.userdetails.User(
                user.getStudentCode(),
                user.getPassword(),
                true,
                true,
                true,
                accountNonLocked,
                Collections.singletonList(new SimpleGrantedAuthority(user.getRole().name()))
        );
    }
}
