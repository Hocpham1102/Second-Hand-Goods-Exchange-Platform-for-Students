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

@Service @RequiredArgsConstructor @Transactional(readOnly = true)
public class ReportService {
    private final ReportRepository reports;
    private final UserRepository users;
    private final TransactionRepository transactions;
    private final DealService deals;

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
        return response(reports.saveAndFlush(Report.builder().reporter(reporter).reportedUser(target).transaction(transaction)
                .reason(request.reason()).description(request.description().trim())
                .evidenceUrl(request.evidenceUrl() == null ? null : request.evidenceUrl().trim()).build()));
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
        report.setStatus(request.status()); report.setResolutionNote(request.resolutionNote().trim());
        report.setResolvedBy(admin); report.setResolvedAt(LocalDateTime.now());
        return response(report);
    }

    private User adminUser(String username) {
        User user = deals.currentUser(username);
        if (user.getRole() != Role.ROLE_ADMIN) throw new AccessDeniedException("Chỉ quản trị viên được xử lý báo cáo");
        return user;
    }
    private ReportDtos.Response response(Report report) {
        return new ReportDtos.Response(report.getId(), report.getReporter().getId(), report.getReporter().getFullName(),
                report.getReportedUser().getId(), report.getReportedUser().getFullName(),
                report.getTransaction() == null ? null : report.getTransaction().getId(), report.getReason(), report.getDescription(),
                report.getEvidenceUrl(), report.getStatus(), report.getResolutionNote(), report.getCreatedAt(), report.getResolvedAt());
    }
}
