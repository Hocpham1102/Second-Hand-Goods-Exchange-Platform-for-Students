package com.student.exchange.controller;

import com.student.exchange.dto.ApiResponse;
import com.student.exchange.entity.Category;
import com.student.exchange.repository.CategoryRepository;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/categories")
@RequiredArgsConstructor
@Tag(name = "Categories", description = "Danh mục đồ cũ")
public class CategoryController {

    private final CategoryRepository categoryRepository;

    @GetMapping
    @Operation(summary = "Lấy tất cả danh mục")
    public ResponseEntity<ApiResponse<List<Category>>> getCategories() {
        return ResponseEntity.ok(ApiResponse.ok(categoryRepository.findAll()));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Lấy một danh mục")
    public ResponseEntity<ApiResponse<Category>> getCategory(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(findCategory(id)));
    }

    @PostMapping
    @Operation(summary = "Tạo danh mục")
    public ResponseEntity<ApiResponse<Category>> createCategory(
            @Valid @RequestBody CategoryRequest request,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        requireAuthentication(userDetails);
        if (categoryRepository.findBySlug(request.getSlug()).isPresent()) {
            throw new IllegalArgumentException("Slug danh mục đã tồn tại");
        }
        Category category = categoryRepository.save(Category.builder()
                .name(request.getName().trim())
                .slug(request.getSlug().trim().toLowerCase())
                .description(request.getDescription())
                .icon(request.getIcon())
                .build());
        return ResponseEntity.ok(ApiResponse.ok("Tạo danh mục thành công", category));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Cập nhật danh mục")
    public ResponseEntity<ApiResponse<Category>> updateCategory(
            @PathVariable Long id,
            @Valid @RequestBody CategoryRequest request,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        requireAuthentication(userDetails);
        Category category = findCategory(id);
        categoryRepository.findBySlug(request.getSlug()).ifPresent(existing -> {
            if (!existing.getId().equals(id)) {
                throw new IllegalArgumentException("Slug danh mục đã tồn tại");
            }
        });
        category.setName(request.getName().trim());
        category.setSlug(request.getSlug().trim().toLowerCase());
        category.setDescription(request.getDescription());
        category.setIcon(request.getIcon());
        return ResponseEntity.ok(ApiResponse.ok("Cập nhật danh mục thành công", categoryRepository.save(category)));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Xóa danh mục")
    public ResponseEntity<ApiResponse<Void>> deleteCategory(
            @PathVariable Long id,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        requireAuthentication(userDetails);
        categoryRepository.delete(findCategory(id));
        return ResponseEntity.ok(ApiResponse.ok("Xóa danh mục thành công", null));
    }

    private Category findCategory(Long id) {
        return categoryRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy danh mục với id: " + id));
    }

    private void requireAuthentication(UserDetails userDetails) {
        if (userDetails == null) {
            throw new org.springframework.security.authentication.AuthenticationCredentialsNotFoundException("Vui lòng đăng nhập");
        }
    }

    @Data
    @AllArgsConstructor
    @lombok.NoArgsConstructor
    private static class CategoryRequest {
        @NotBlank(message = "Tên danh mục không được để trống")
        private String name;
        @NotBlank(message = "Slug không được để trống")
        private String slug;
        private String description;
        private String icon;
    }
}
