package com.student.exchange.controller;

import com.student.exchange.dto.*;
import com.student.exchange.entity.*;
import com.student.exchange.service.DealService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController @RequestMapping("/api/v1/deals") @RequiredArgsConstructor
@Tag(name = "Deals", description = "Đổi đồ, mua bán, lịch hẹn và xác nhận giao nhận hai bên")
public class DealController {
    private final DealService deals;
    private String username(UserDetails user) { return user == null ? null : user.getUsername(); }

    @GetMapping @Operation(summary = "Giao dịch của tôi, lọc theo trạng thái, loại và hướng")
    public ApiResponse<Page<DealDtos.Response>> list(@AuthenticationPrincipal UserDetails user,
            @RequestParam(required = false) DealStatus status, @RequestParam(required = false) DealType type,
            @RequestParam(defaultValue = "all") String direction,
            @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "12") int size) {
        return ApiResponse.ok(deals.list(username(user), status, type, direction, page, size));
    }
    @GetMapping("/inventory") @Operation(summary = "Kho món đồ thuộc tài khoản hiện tại")
    public ApiResponse<List<ProductDtos.ProductResponse>> inventory(@AuthenticationPrincipal UserDetails user) {
        return ApiResponse.ok(deals.inventory(username(user)));
    }
    @GetMapping("/{id}") @Operation(summary = "Chi tiết giao dịch, chỉ dành cho hai bên tham gia")
    public ApiResponse<DealDtos.Response> get(@PathVariable Long id, @AuthenticationPrincipal UserDetails user) {
        return ApiResponse.ok(deals.get(id, username(user)));
    }
    @PostMapping @Operation(summary = "Đề nghị mua hoặc đổi bằng món đồ của tôi")
    public ResponseEntity<ApiResponse<DealDtos.Response>> create(@Valid @RequestBody DealDtos.CreateRequest request,
                                                                @AuthenticationPrincipal UserDetails user) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok("Đã gửi đề nghị", deals.create(request, username(user))));
    }
    @PostMapping("/{id}/accept") @Operation(summary = "Chủ món đồ chấp nhận, giữ chỗ và đóng đề nghị cạnh tranh")
    public ApiResponse<DealDtos.Response> accept(@PathVariable Long id, @AuthenticationPrincipal UserDetails user) {
        return ApiResponse.ok("Đã chấp nhận và giữ chỗ", deals.accept(id, username(user)));
    }
    @PostMapping("/{id}/reject") @Operation(summary = "Chủ món đồ từ chối đề nghị")
    public ApiResponse<DealDtos.Response> reject(@PathVariable Long id, @Valid @RequestBody DealDtos.CloseRequest request,
                                               @AuthenticationPrincipal UserDetails user) {
        return ApiResponse.ok("Đã từ chối", deals.reject(id, request, username(user)));
    }
    @PostMapping("/{id}/cancel") @Operation(summary = "Hủy và trả món đồ về AVAILABLE nếu chưa ai xác nhận")
    public ApiResponse<DealDtos.Response> cancel(@PathVariable Long id, @Valid @RequestBody DealDtos.CloseRequest request,
                                               @AuthenticationPrincipal UserDetails user) {
        return ApiResponse.ok("Đã hủy giao dịch", deals.cancel(id, request, username(user)));
    }
    @PatchMapping("/{id}/meeting") @Operation(summary = "Đổi lịch hẹn trước khi xác nhận giao nhận")
    public ApiResponse<DealDtos.Response> meeting(@PathVariable Long id, @Valid @RequestBody DealDtos.MeetingRequest request,
                                                @AuthenticationPrincipal UserDetails user) {
        return ApiResponse.ok("Đã cập nhật lịch hẹn", deals.meeting(id, request, username(user)));
    }
    @PostMapping("/{id}/confirm") @Operation(summary = "Xác nhận giao nhận; hoàn tất khi cả hai bên xác nhận")
    public ApiResponse<DealDtos.Response> confirm(@PathVariable Long id, @AuthenticationPrincipal UserDetails user) {
        return ApiResponse.ok("Đã ghi nhận xác nhận", deals.confirm(id, username(user)));
    }
    @PostMapping("/{id}/reviews") @Operation(summary = "Đánh giá đối tác một lần sau khi giao dịch hoàn tất")
    public ResponseEntity<ApiResponse<DealDtos.ReviewResponse>> review(@PathVariable Long id,
            @Valid @RequestBody DealDtos.ReviewRequest request, @AuthenticationPrincipal UserDetails user) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok("Đã gửi đánh giá", deals.review(id, request, username(user))));
    }
}
