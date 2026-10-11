package com.student.exchange.repository;

import com.student.exchange.entity.*;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import java.util.Optional;

public interface ReportRepository extends JpaRepository<Report, Long> {
    Page<Report> findByReporterId(Long reporterId, Pageable pageable);
    Page<Report> findByStatus(ReportStatus status, Pageable pageable);
    long countByReportedUserIdAndStatus(Long userId, ReportStatus status);
    boolean existsByReporterIdAndReportedUserIdAndTransactionIdAndStatus(
            Long reporterId, Long userId, Long transactionId, ReportStatus status);
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT r FROM Report r WHERE r.id = :id")
    Optional<Report> findLockedById(@Param("id") Long id);
}
