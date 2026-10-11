package com.student.exchange.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import java.time.LocalDateTime;

@Entity
@Table(name = "reviews", uniqueConstraints = @UniqueConstraint(
        name = "uk_review_deal_author", columnNames = {"transaction_id", "reviewer_id"}),
        indexes = @Index(name = "idx_review_recipient", columnList = "recipient_id"))
@Getter @Setter @Builder @NoArgsConstructor @AllArgsConstructor
public class Review {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "transaction_id", nullable = false)
    private Transaction transaction;
    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "reviewer_id", nullable = false)
    private User reviewer;
    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "recipient_id", nullable = false)
    private User recipient;
    @Column(nullable = false)
    private Integer rating;
    @Column(nullable = false, length = 1000)
    private String comment;
    @CreationTimestamp @Column(updatable = false)
    private LocalDateTime createdAt;
}
