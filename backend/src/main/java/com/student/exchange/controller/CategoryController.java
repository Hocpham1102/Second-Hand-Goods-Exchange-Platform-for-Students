package com.student.exchange.controller;

import com.student.exchange.dto.ApiResponse;
import com.student.exchange.repository.CategoryRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController @RequestMapping("/api/v1/categories") @RequiredArgsConstructor
public class CategoryController {
    private final CategoryRepository categories;
    public record CategoryResponse(Long id, String name) {}
    @GetMapping
    public ApiResponse<List<CategoryResponse>> list() {
        return ApiResponse.ok(categories.findAll().stream().map(c -> new CategoryResponse(c.getId(), c.getName())).toList());
    }
}
