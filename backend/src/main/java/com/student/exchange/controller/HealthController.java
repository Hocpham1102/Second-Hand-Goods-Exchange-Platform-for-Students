package com.student.exchange.controller;

import com.student.exchange.dto.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/health")
@Tag(name = "Health Check", description = "Kiểm tra trạng thái hoạt động của hệ thống")
public class HealthController {

    @GetMapping
    @Operation(summary = "Kiểm tra hệ thống", description = "Trả về trạng thái UP nếu backend hoạt động bình thường")
    public ResponseEntity<ApiResponse<Map<String, String>>> checkHealth() {
        return ResponseEntity.ok(ApiResponse.ok("Hệ thống hoạt động bình thường", Map.of(
                "status", "UP",
                "service", "Student Second-Hand Goods Exchange Backend",
                "version", "1.0.0"
        )));
    }
}
