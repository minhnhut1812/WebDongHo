package com.example.eshop.service;

import com.example.eshop.entity.Category;
import com.example.eshop.exception.NotFoundException;
import com.example.eshop.repository.CategoryRepository;
import com.example.eshop.repository.ProductRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class CategoryService {
    private final CategoryRepository categoryRepository;
    private final ProductRepository productRepository;

    public List<Category> findAll() { return categoryRepository.findAllByOrderByIdAsc(); }

    public Category findById(Long id) {
        return categoryRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy danh mục id = " + id));
    }

    @PreAuthorize("hasRole('SELLER')")
    public Category save(Category category) {
        String cleanName = category.getName() != null ? category.getName().trim() : "";
        category.setName(cleanName);
        if (category.getDescription() != null) {
            category.setDescription(category.getDescription().trim());
        }
        if (category.getId() == null) {
            if (categoryRepository.existsByNameIgnoreCase(cleanName)) {
                throw new IllegalArgumentException("Tên danh mục \"" + cleanName + "\" đã tồn tại trong CSDL");
            }
        } else {
            if (categoryRepository.existsByNameIgnoreCaseAndIdNot(cleanName, category.getId())) {
                throw new IllegalArgumentException("Tên danh mục \"" + cleanName + "\" đã tồn tại trong CSDL");
            }
        }
        return categoryRepository.save(category);
    }

    @PreAuthorize("hasRole('SELLER')")
    public void delete(Long id) {
        if (!categoryRepository.existsById(id)) {
            throw new NotFoundException("Không tìm thấy danh mục id = " + id);
        }
        if (productRepository.existsByCategoryId(id)) {
            throw new IllegalStateException("Danh mục đang có sản phẩm, không thể xoá");
        }
        categoryRepository.deleteById(id);
    }
}