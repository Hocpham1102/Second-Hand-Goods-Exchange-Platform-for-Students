package com.student.exchange.controller;

import com.student.exchange.dto.*;
import com.student.exchange.service.DealService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.web.bind.annotation.*;

@RestController @RequestMapping("/api/v1/users") @RequiredArgsConstructor
@Tag(name = "Trust", description = "Điểm tín nhiệm từ đánh giá của giao dịch đã hoàn tất")
public class TrustController {
    private final DealService deals;
    @GetMapping("/{id}/trust") @Operation(summary = "Điểm trung bình, số đánh giá, số giao dịch và vi phạm đã xác minh")
    public ApiResponse<DealDtos.TrustResponse> trust(@PathVariable Long id) { return ApiResponse.ok(deals.trust(id)); }
    @GetMapping("/{id}/reviews") @Operation(summary = "Danh sách đánh giá công khai của sinh viên")
    public ApiResponse<Page<DealDtos.ReviewResponse>> reviews(@PathVariable Long id,
            @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "12") int size) {
        return ApiResponse.ok(deals.userReviews(id, page, size));
    }
}
