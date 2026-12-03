package com.student.exchange.repository;

import com.student.exchange.entity.Role;
import com.student.exchange.entity.User;
import com.student.exchange.entity.UserStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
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

    long countByStatus(UserStatus status);
    long countByIsVerified(Boolean isVerified);

    @Query("SELECT u FROM User u WHERE " +
           "(:keyword IS NULL OR LOWER(u.studentCode) LIKE LOWER(CONCAT('%', :keyword, '%')) " +
           "                  OR LOWER(u.fullName) LIKE LOWER(CONCAT('%', :keyword, '%')) " +
           "                  OR LOWER(COALESCE(u.email, '')) LIKE LOWER(CONCAT('%', :keyword, '%')) " +
           "                  OR LOWER(COALESCE(u.universityName, '')) LIKE LOWER(CONCAT('%', :keyword, '%'))) " +
           "AND (:status IS NULL OR u.status = :status) " +
           "AND (:role IS NULL OR u.role = :role)")
    Page<User> searchUsers(
            @Param("keyword") String keyword,
            @Param("status") UserStatus status,
            @Param("role") Role role,
            Pageable pageable
    );
}
