package com.student.exchange.controller;

import com.student.exchange.dto.*;
import com.student.exchange.entity.ReportStatus;
import com.student.exchange.service.ReportService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

@RestController @RequestMapping("/api/v1/reports") @RequiredArgsConstructor
@Tag(name = "Reports", description = "Báo cáo vi phạm và xử lý bởi quản trị viên")
public class ReportController {
    private final ReportService reports;
    @PostMapping @Operation(summary = "Báo cáo sinh viên hoặc đối tác giao dịch")
    public ResponseEntity<ApiResponse<ReportDtos.Response>> create(@Valid @RequestBody ReportDtos.CreateRequest request,
            @AuthenticationPrincipal UserDetails user) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok("Đã gửi báo cáo", reports.create(request, user.getUsername())));
    }
    @GetMapping @Operation(summary = "Theo dõi các báo cáo do tôi gửi")
    public ApiResponse<Page<ReportDtos.Response>> mine(@AuthenticationPrincipal UserDetails user,
            @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "12") int size) {
        return ApiResponse.ok(reports.mine(user.getUsername(), page, size));
    }
    @GetMapping("/admin") @PreAuthorize("hasRole('ADMIN')") @Operation(summary = "Quản trị viên xem hàng đợi báo cáo")
    public ApiResponse<Page<ReportDtos.Response>> admin(@AuthenticationPrincipal UserDetails user,
            @RequestParam(required = false) ReportStatus status,
            @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "12") int size) {
        return ApiResponse.ok(reports.admin(user.getUsername(), status, page, size));
    }
    @PostMapping("/{id}/resolve") @PreAuthorize("hasRole('ADMIN')") @Operation(summary = "Xác nhận hoặc bác bỏ vi phạm, kèm kết luận")
    public ApiResponse<ReportDtos.Response> resolve(@PathVariable Long id,
            @Valid @RequestBody ReportDtos.ResolveRequest request, @AuthenticationPrincipal UserDetails user) {
        return ApiResponse.ok("Đã xử lý báo cáo", reports.resolve(id, request, user.getUsername()));
    }
}
