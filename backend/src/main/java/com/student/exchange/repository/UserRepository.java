package com.student.exchange.repository;

import com.student.exchange.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT u FROM User u WHERE u.id = :id")
    Optional<User> findLockedById(@Param("id") Long id);
    Optional<User> findByStudentCode(String studentCode);
    Boolean existsByStudentCode(String studentCode);
    Optional<User> findByEmail(String email);
    Boolean existsByEmail(String email);
    Optional<User> findByStudentCodeOrEmail(String studentCode, String email);
}
