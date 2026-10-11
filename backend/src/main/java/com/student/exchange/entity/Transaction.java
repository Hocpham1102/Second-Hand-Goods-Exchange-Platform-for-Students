package com.student.exchange.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "transactions", indexes = {
        @Index(name = "idx_deal_requester", columnList = "requester_id, status"),
        @Index(name = "idx_deal_owner", columnList = "owner_id, status"),
        @Index(name = "idx_deal_product", columnList = "product_id, status"),
        @Index(name = "idx_deal_offer", columnList = "offered_product_id, status")})
@Getter @Setter @Builder @NoArgsConstructor @AllArgsConstructor
public class Transaction {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "requester_id", nullable = false)
    private User requester;
    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "owner_id", nullable = false)
    private User owner;
    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "product_id", nullable = false)
    private Product product;
    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "offered_product_id")
    private Product offeredProduct;
    @Enumerated(EnumType.STRING) @Column(nullable = false)
    private DealType type;
    @Enumerated(EnumType.STRING) @Column(nullable = false) @Builder.Default
    private DealStatus status = DealStatus.PENDING;
    @Column(precision = 12, scale = 2)
    private BigDecimal agreedPrice;
    @Column(nullable = false, length = 300)
    private String meetingPlace;
    @Column(nullable = false)
    private LocalDateTime meetingTime;
    @Column(length = 1000)
    private String message;
    @Column(length = 500)
    private String closingReason;
    private LocalDateTime requesterConfirmedAt;
    private LocalDateTime ownerConfirmedAt;
    private LocalDateTime acceptedAt;
    private LocalDateTime completedAt;
    @CreationTimestamp @Column(updatable = false)
    private LocalDateTime createdAt;
    @UpdateTimestamp
    private LocalDateTime updatedAt;
}
