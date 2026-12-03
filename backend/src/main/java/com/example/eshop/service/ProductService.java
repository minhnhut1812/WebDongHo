package com.example.eshop.service;

import com.example.eshop.entity.Category;
import com.example.eshop.entity.Product;
import com.example.eshop.exception.NotFoundException;
import com.example.eshop.repository.CategoryRepository;
import com.example.eshop.repository.ProductRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class ProductService {
    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;

    public Page<Product> search(String keyword, Long categoryId, int page, int size) {
        int safePage = Math.max(page, 0);
        int safeSize = Math.max(size, 1);
        Pageable pageable = PageRequest.of(safePage, safeSize, Sort.by("id").descending());
        String kw = StringUtils.hasText(keyword) ? keyword.trim() : null;

        if (kw == null) {
            return productRepository.search(null, categoryId, pageable);
        }

        String[] queryWords = kw.toLowerCase(Locale.ROOT).split("\\s+");
        List<Product> matched = productRepository.findAllWithCategory().stream()
                .filter(p -> categoryId == null || (p.getCategory() != null && categoryId.equals(p.getCategory().getId())))
                .filter(p -> matchesNameByWordEquals(p.getName(), queryWords))
                .sorted(Comparator.comparing(Product::getId, Comparator.nullsLast(Comparator.reverseOrder())))
                .toList();

        int start = Math.min((int) pageable.getOffset(), matched.size());
        int end = Math.min(start + pageable.getPageSize(), matched.size());
        return new PageImpl<>(matched.subList(start, end), pageable, matched.size());
    }

    private boolean matchesNameByWordEquals(String productName, String[] queryWords) {
        if (!StringUtils.hasText(productName) || queryWords.length == 0) {
            return false;
        }
        String normalizedName = productName.trim().toLowerCase(Locale.ROOT);
        Set<String> nameWords = new HashSet<>();
        for (String rawWord : normalizedName.split("\\s+")) {
            if (!rawWord.isEmpty()) {
                nameWords.add(rawWord);
                for (String sub : rawWord.split("[^\\p{L}\\p{N}]+")) {
                    if (!sub.isEmpty()) {
                        nameWords.add(sub);
                    }
                }
            }
        }
        for (String qw : queryWords) {
            if (!qw.isEmpty() && !nameWords.contains(qw)) {
                return false;
            }
        }
        return true;
    }

    public Product findById(Long id) {
        return productRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy sản phẩm id = " + id));
    }

    @PreAuthorize("hasRole('SELLER')")
    @Transactional
    public Product save(Product product, Long categoryId) {
        Category category = categoryRepository.findById(categoryId)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy danh mục id = " + categoryId));
        product.setCategory(category);
        return productRepository.save(product);
    }

    @PreAuthorize("hasRole('SELLER')")
    public void delete(Long id) {
        try {
            productRepository.deleteById(id);
        } catch (DataIntegrityViolationException e) {
            throw new IllegalStateException("Sản phẩm đã có trong đơn hàng, không thể xoá");
        }
    }
}