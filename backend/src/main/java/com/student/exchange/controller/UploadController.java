package com.student.exchange.controller;

import com.student.exchange.dto.ApiResponse;
import com.student.exchange.service.StorageService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.Locale;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/upload")
@RequiredArgsConstructor
@Tag(name = "File Upload", description = "Tải lên hình ảnh sản phẩm")
public class UploadController {

    private final StorageService storageService;

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(summary = "Tải lên 1 file ảnh")
    public ResponseEntity<ApiResponse<Map<String, String>>> uploadFile(
            @RequestParam("file") MultipartFile file,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        if (userDetails == null) {
            return ResponseEntity.status(401).body(ApiResponse.error("Vui lòng đăng nhập để tải ảnh"));
        }
        if (file == null || file.isEmpty()) {
            return ResponseEntity.badRequest().body(ApiResponse.error("File ảnh không được để trống"));
        }
        String contentType = file.getContentType();
        String normalizedType = contentType == null ? "" : contentType.toLowerCase(Locale.ROOT).trim();
        String mimeType = normalizedType.contains(";")
                ? normalizedType.substring(0, normalizedType.indexOf(';')).trim()
                : normalizedType;
        if (!mimeType.startsWith("image/") || "image/svg+xml".equals(mimeType)) {
            return ResponseEntity.badRequest().body(ApiResponse.error("Chỉ cho phép tải lên file hình ảnh hợp lệ (JPG, PNG, WEBP, GIF)"));
        }

        String fileUrl = storageService.storeFile(file);
        return ResponseEntity.ok(ApiResponse.ok("Tải ảnh lên thành công", Map.of("url", fileUrl)));
    }
}
