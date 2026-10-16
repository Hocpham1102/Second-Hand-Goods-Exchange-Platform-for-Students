package com.student.exchange.controller;

import com.student.exchange.dto.AdminDtos.AdminDashboardStats;
import com.student.exchange.dto.AdminDtos.AdminUserResponse;
import com.student.exchange.dto.AdminDtos.UpdateUserStatusRequest;
import com.student.exchange.dto.ApiResponse;
import com.student.exchange.entity.Role;
import com.student.exchange.entity.UserStatus;
import com.student.exchange.service.AdminService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/admin")
@RequiredArgsConstructor
@PreAuthorize("hasAuthority('ROLE_ADMIN')")
@Tag(name = "Admin Management", description = "Quản trị viên: Quản lý người dùng và thống kê hệ thống")
public class AdminController {

    private final AdminService adminService;

    @GetMapping("/users")
    @Operation(summary = "Lấy danh sách tất cả người dùng (Phân trang, tìm kiếm theo MSSV/tên, lọc trạng thái)")
    public ResponseEntity<ApiResponse<Page<AdminUserResponse>>> getAllUsers(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) UserStatus status,
            @RequestParam(required = false) Role role,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "15") int size,
            @RequestParam(defaultValue = "createdAt,desc") String sort
    ) {
        String[] sortParams = sort.split(",");
        Sort.Direction direction = sortParams.length > 1 && sortParams[1].equalsIgnoreCase("asc")
                ? Sort.Direction.ASC : Sort.Direction.DESC;
        Pageable pageable = PageRequest.of(page, size, Sort.by(direction, sortParams[0]));

        Page<AdminUserResponse> users = adminService.getAllUsers(keyword, status, role, pageable);
        return ResponseEntity.ok(ApiResponse.ok(users));
    }

    @PutMapping("/users/{id}/status")
    @Operation(summary = "Khóa hoặc Mở khóa tài khoản sinh viên")
    public ResponseEntity<ApiResponse<AdminUserResponse>> updateUserStatus(
            @PathVariable Long id,
            @Valid @RequestBody UpdateUserStatusRequest request
    ) {
        AdminUserResponse response = adminService.updateUserStatus(id, request);
        String msg = request.getStatus() == UserStatus.LOCKED ? "Đã khóa tài khoản thành công" : "Đã mở khóa tài khoản thành công";
        return ResponseEntity.ok(ApiResponse.ok(msg, response));
    }

    @PutMapping("/users/{id}/verify")
    @Operation(summary = "Bật/Tắt trạng thái đã xác thực sinh viên (Verified Student)")
    public ResponseEntity<ApiResponse<AdminUserResponse>> toggleVerifyUser(@PathVariable Long id) {
        AdminUserResponse response = adminService.toggleVerifyUser(id);
        return ResponseEntity.ok(ApiResponse.ok("Cập nhật trạng thái xác thực thành công", response));
    }

    @GetMapping("/stats")
    @Operation(summary = "Lấy dữ liệu thống kê tổng quan sàn giao dịch (Dashboard Stats)")
    public ResponseEntity<ApiResponse<AdminDashboardStats>> getStats() {
        AdminDashboardStats stats = adminService.getStats();
        return ResponseEntity.ok(ApiResponse.ok(stats));
    }
}
