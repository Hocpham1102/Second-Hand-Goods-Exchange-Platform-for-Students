package com.student.exchange.repository;

import com.student.exchange.entity.Review;
import org.springframework.data.domain.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import java.util.List;

public interface ReviewRepository extends JpaRepository<Review, Long> {
    boolean existsByTransactionIdAndReviewerId(Long transactionId, Long reviewerId);
    List<Review> findByTransactionIdOrderByCreatedAtAsc(Long transactionId);
    Page<Review> findByRecipientId(Long recipientId, Pageable pageable);
    long countByRecipientId(Long recipientId);
    @Query("SELECT AVG(r.rating) FROM Review r WHERE r.recipient.id = :id")
    Double averageRating(@Param("id") Long id);
}
