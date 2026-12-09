package com.student.exchange.service;

import com.student.exchange.dto.ReportDtos;
import com.student.exchange.entity.*;
import com.student.exchange.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Objects;
import java.util.Set;

@Service @RequiredArgsConstructor @Transactional(readOnly = true)
public class ReportService {
    private static final int MAX_EVIDENCE_URLS = 5;

    private final ReportRepository reports;
    private final UserRepository users;
    private final TransactionRepository transactions;
    private final DealService deals;
    private final NotificationService notificationService;

    @Transactional
    public ReportDtos.Response create(ReportDtos.CreateRequest request, String username) {
        User reporter = deals.currentUser(username);
        if (reporter.getId().equals(request.reportedUserId())) throw new IllegalArgumentException("Không thể báo cáo chính mình");
        // Serialize repeated submissions by the same reporter, including reports without a deal.
        users.findLockedById(reporter.getId()).orElseThrow();
        User target = users.findById(request.reportedUserId()).orElseThrow(() -> DealException.missing("Không tìm thấy sinh viên"));
        Transaction transaction = null;
        if (request.transactionId() != null) {
            transaction = transactions.findById(request.transactionId()).orElseThrow(() -> DealException.missing("Không tìm thấy giao dịch"));
            deals.participant(transaction, reporter);
            Long other = transaction.getRequester().getId().equals(reporter.getId())
                    ? transaction.getOwner().getId() : transaction.getRequester().getId();
            if (!other.equals(target.getId())) throw new IllegalArgumentException("Chỉ có thể báo cáo đối tác của giao dịch");
        }
        if (reports.existsByReporterIdAndReportedUserIdAndTransactionIdAndStatus(
                reporter.getId(), target.getId(), request.transactionId(), ReportStatus.OPEN))
            throw DealException.conflict("Báo cáo trước đang được xử lý");

        String normalizedEvidenceUrl = normalizeEvidenceUrl(request.evidenceUrl());
        List<String> normalizedEvidenceUrls = normalizeEvidenceUrls(request.evidenceUrls());

        return response(reports.saveAndFlush(Report.builder()
                .reporter(reporter)
                .reportedUser(target)
                .transaction(transaction)
                .reason(request.reason())
                .description(request.description().trim())
                .evidenceUrl(normalizedEvidenceUrl)
                .evidenceUrls(new ArrayList<>(normalizedEvidenceUrls))
                .build()));
    }

    public Page<ReportDtos.Response> mine(String username, int page, int size) {
        return reports.findByReporterId(deals.currentUser(username).getId(), DealService.pageRequest(page, size)).map(this::response);
    }

    public Page<ReportDtos.Response> admin(String username, ReportStatus status, int page, int size) {
        adminUser(username);
        return (status == null ? reports.findAll(DealService.pageRequest(page, size))
                : reports.findByStatus(status, DealService.pageRequest(page, size))).map(this::response);
    }

    @Transactional
    public ReportDtos.Response resolve(Long id, ReportDtos.ResolveRequest request, String username) {
        User admin = adminUser(username);
        if (request.status() == ReportStatus.OPEN) throw new IllegalArgumentException("Chọn xác nhận vi phạm hoặc bác bỏ báo cáo");
        Report report = reports.findLockedById(id).orElseThrow(() -> DealException.missing("Không tìm thấy báo cáo"));
        if (report.getStatus() != ReportStatus.OPEN) throw DealException.conflict("Báo cáo đã được xử lý");
        String note = request.resolutionNote().trim();
        report.setStatus(request.status());
        report.setResolutionNote(note);
        report.setResolvedBy(admin);
        report.setResolvedAt(LocalDateTime.now());
        String outcomeLabel = request.status() == ReportStatus.CONFIRMED ? "đã được xác nhận vi phạm" : "đã được xem xét và đóng";
        notificationService.notifyReportResolved(
                report.getReporter(),
                admin,
                report.getId(),
                "Báo cáo #" + report.getId() + " " + outcomeLabel + ": " + note
        );
        return response(report);
    }

    private User adminUser(String username) {
        User user = deals.currentUser(username);
        if (user.getRole() != Role.ROLE_ADMIN) throw new AccessDeniedException("Chỉ quản trị viên được xử lý báo cáo");
        return user;
    }

    private static String normalizeEvidenceUrl(String raw) {
        if (raw == null) return null;
        String trimmed = raw.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private static List<String> normalizeEvidenceUrls(List<String> rawUrls) {
        if (rawUrls == null || rawUrls.isEmpty()) return List.of();
        Set<String> unique = new LinkedHashSet<>();
        for (String raw : rawUrls) {
            if (raw == null) continue;
            String trimmed = raw.trim();
            if (!trimmed.isEmpty()) {
                unique.add(trimmed);
            }
        }
        if (unique.size() > MAX_EVIDENCE_URLS) {
            throw new IllegalArgumentException("Tối đa " + MAX_EVIDENCE_URLS + " ảnh bằng chứng");
        }
        return List.copyOf(unique);
    }

    private ReportDtos.Response response(Report report) {
        List<String> evidenceUrls = report.getEvidenceUrls() == null
                ? List.of()
                : List.copyOf(report.getEvidenceUrls().stream().filter(Objects::nonNull).toList());
        return new ReportDtos.Response(report.getId(), report.getReporter().getId(), report.getReporter().getFullName(),
                report.getReportedUser().getId(), report.getReportedUser().getFullName(),
                report.getTransaction() == null ? null : report.getTransaction().getId(), report.getReason(), report.getDescription(),
                report.getEvidenceUrl(), evidenceUrls, report.getStatus(), report.getResolutionNote(), report.getCreatedAt(), report.getResolvedAt());
    }
}
