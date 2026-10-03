package com.student.exchange.repository;

import com.student.exchange.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByStudentCode(String studentCode);
    Boolean existsByStudentCode(String studentCode);
    Optional<User> findByEmail(String email);
    Boolean existsByEmail(String email);
    Optional<User> findByStudentCodeOrEmail(String studentCode, String email);
}
