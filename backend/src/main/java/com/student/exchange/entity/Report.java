package com.student.exchange.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import java.time.LocalDateTime;

@Entity
@Table(name = "reports", indexes = @Index(name = "idx_report_status", columnList = "status"))
@Getter @Setter @Builder @NoArgsConstructor @AllArgsConstructor
public class Report {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "reporter_id", nullable = false)
    private User reporter;
    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "reported_user_id", nullable = false)
    private User reportedUser;
    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "transaction_id")
    private Transaction transaction;
    @Enumerated(EnumType.STRING) @Column(nullable = false)
    private ReportReason reason;
    @Column(nullable = false, length = 2000)
    private String description;
    @Column(length = 1000)
    private String evidenceUrl;
    @Enumerated(EnumType.STRING) @Column(nullable = false) @Builder.Default
    private ReportStatus status = ReportStatus.OPEN;
    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "resolved_by_id")
    private User resolvedBy;
    @Column(length = 1000)
    private String resolutionNote;
    private LocalDateTime resolvedAt;
    @CreationTimestamp @Column(updatable = false)
    private LocalDateTime createdAt;
}
