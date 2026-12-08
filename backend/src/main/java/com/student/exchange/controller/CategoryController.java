package com.student.exchange.controller;

import com.student.exchange.dto.ApiResponse;
import com.student.exchange.entity.Category;
import com.student.exchange.repository.CategoryRepository;
import com.student.exchange.repository.ProductRepository;
import com.student.exchange.service.DealException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.*;

import java.text.Normalizer;
import java.util.List;
import java.util.Locale;

@RestController
@RequestMapping("/api/v1/categories")
@RequiredArgsConstructor
public class CategoryController {
    private final CategoryRepository categories;
    private final ProductRepository products;

    public record CategoryResponse(Long id, String name, String slug, String description, String icon) {}

    public record CategoryRequest(
            @NotBlank(message = "Tên danh mục không được để trống")
            @Size(max = 100, message = "Tên danh mục tối đa 100 ký tự")
            String name,
            @Size(max = 100, message = "Slug tối đa 100 ký tự")
            String slug,
            @Size(max = 500, message = "Mô tả tối đa 500 ký tự")
            String description,
            @Size(max = 100, message = "Icon tối đa 100 ký tự")
            String icon
    ) {}

    @GetMapping
    public ApiResponse<List<CategoryResponse>> list() {
        return ApiResponse.ok(categories.findAll(Sort.by(Sort.Direction.ASC, "id"))
                .stream()
                .map(CategoryController::toResponse)
                .toList());
    }

    @PostMapping
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    @Transactional
    public ResponseEntity<ApiResponse<CategoryResponse>> create(@Valid @RequestBody CategoryRequest request) {
        String name = request.name().trim();
        String slug = resolveSlug(request.slug(), name);
        if (categories.existsByNameIgnoreCase(name)) {
            throw DealException.conflict("Tên danh mục đã tồn tại");
        }
        if (categories.existsBySlug(slug)) {
            throw DealException.conflict("Slug danh mục đã tồn tại");
        }

        Category saved = categories.save(Category.builder()
                .name(name)
                .slug(slug)
                .description(trimToNull(request.description()))
                .icon(trimToNull(request.icon()))
                .build());
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Tạo danh mục thành công", toResponse(saved)));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    @Transactional
    public ApiResponse<CategoryResponse> update(@PathVariable Long id, @Valid @RequestBody CategoryRequest request) {
        Category category = categories.findById(id)
                .orElseThrow(() -> DealException.missing("Không tìm thấy danh mục"));
        String name = request.name().trim();
        String slug = resolveSlug(request.slug(), name);
        if (categories.existsByNameIgnoreCaseAndIdNot(name, id)) {
            throw DealException.conflict("Tên danh mục đã tồn tại");
        }
        if (categories.existsBySlugAndIdNot(slug, id)) {
            throw DealException.conflict("Slug danh mục đã tồn tại");
        }

        category.setName(name);
        category.setSlug(slug);
        category.setDescription(trimToNull(request.description()));
        category.setIcon(trimToNull(request.icon()));
        Category saved = categories.save(category);
        return ApiResponse.ok("Cập nhật danh mục thành công", toResponse(saved));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    @Transactional
    public ApiResponse<Void> delete(@PathVariable Long id) {
        Category category = categories.findById(id)
                .orElseThrow(() -> DealException.missing("Không tìm thấy danh mục"));
        if (products.existsByCategoryId(id)) {
            throw DealException.conflict("Không thể xóa danh mục đang có sản phẩm");
        }
        categories.delete(category);
        return ApiResponse.ok("Xóa danh mục thành công", null);
    }

    private static CategoryResponse toResponse(Category c) {
        return new CategoryResponse(c.getId(), c.getName(), c.getSlug(), c.getDescription(), c.getIcon());
    }

    private static String resolveSlug(String rawSlug, String fallbackName) {
        String source = StringUtils.hasText(rawSlug) ? rawSlug : fallbackName;
        String slug = toSlug(source);
        if (slug.isEmpty()) {
            throw new IllegalArgumentException("Không thể tạo slug hợp lệ cho danh mục");
        }
        return slug;
    }

    private static String toSlug(String input) {
        if (input == null) return "";
        String replaced = input.trim().replace('đ', 'd').replace('Đ', 'D');
        return Normalizer.normalize(replaced, Normalizer.Form.NFD)
                .replaceAll("\\p{InCombiningDiacriticalMarks}+", "")
                .toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("^-+|-+$", "");
    }

    private static String trimToNull(String value) {
        return StringUtils.hasText(value) ? value.trim() : null;
    }
}
