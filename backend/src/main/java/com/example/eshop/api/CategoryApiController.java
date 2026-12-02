package com.example.eshop.api;

import com.example.eshop.dto.admin.CategoryDto;
import com.example.eshop.entity.Category;
import com.example.eshop.service.CategoryService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * =========================================================================
 * REST API: QUẢN LÝ DANH MỤC THƯƠNG HIỆU (CATEGORY API CONTROLLER)
 * GET công khai cho việc chọn danh mục sản phẩm,
 * POST / PUT / DELETE bảo vệ cho SELLER
 * =========================================================================
 */
@RestController
@RequestMapping("/api/categories")
@CrossOrigin(originPatterns = "*")
@RequiredArgsConstructor
public class CategoryApiController {

    private final CategoryService categoryService;

    @GetMapping
    public List<CategoryDto> list() {
        return categoryService.findAll().stream().map(CategoryDto::from).toList();
    }

    @GetMapping("/{id}")
    public CategoryDto get(@PathVariable Long id) {
        return CategoryDto.from(categoryService.findById(id));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('SELLER')")
    public CategoryDto create(@Valid @RequestBody CategoryDto req) {
        Category c = new Category();
        c.setName(req.name());
        c.setDescription(req.description());
        return CategoryDto.from(categoryService.save(c));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('SELLER')")
    public CategoryDto update(@PathVariable Long id, @Valid @RequestBody CategoryDto req) {
        Category c = categoryService.findById(id);
        c.setName(req.name());
        c.setDescription(req.description());
        return CategoryDto.from(categoryService.save(c));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasRole('SELLER')")
    public void delete(@PathVariable Long id) {
        categoryService.delete(id);
    }
}
