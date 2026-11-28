package com.example.eshop.dto.admin;

import com.example.eshop.entity.Category;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * =========================================================================
 * DTO: QUẢN LÝ DANH MỤC SẢN PHẨM (CATEGORY DTO)
 * =========================================================================
 */
public record CategoryDto(
        Long id,
        @NotBlank(message = "Tên danh mục không được để trống")
        @Size(max = 100, message = "Tối đa 100 ký tự")
        String name,
        @Size(max = 255, message = "Tối đa 255 ký tự")
        String description
) {
    public static CategoryDto from(Category c) {
        return new CategoryDto(c.getId(), c.getName(), c.getDescription());
    }
}
