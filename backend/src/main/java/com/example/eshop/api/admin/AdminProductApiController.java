package com.example.eshop.api.admin;

import com.example.eshop.entity.Category;
import com.example.eshop.entity.Product;
import com.example.eshop.exception.NotFoundException;
import com.example.eshop.repository.CategoryRepository;
import com.example.eshop.repository.ProductRepository;
import com.example.eshop.service.CategoryService;
import com.example.eshop.service.ProductService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Map;

/**
 * =========================================================================
 * REST API: QUẢN LÝ SẢN PHẨM ĐỒNG HỒ CHO ADMIN (ADMIN PRODUCT CONTROLLER)
 * Phục vụ bảng danh sách sản phẩm, bộ lọc, thêm/sửa/xóa, và tăng/giảm tồn kho.
 * Bám theo lý thuyết Spring Data JPA, DTO Record, Bean Validation
 * =========================================================================
 */
@RestController
@RequestMapping("/api/admin/products")
@CrossOrigin(originPatterns = "*")
@RequiredArgsConstructor
public class AdminProductApiController {

    private final ProductService productService;
    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;

    /**
     * DTO chi tiết sản phẩm đồng hồ cho Admin
     */
    public record AdminProductResponse(
            Long id,
            String sku,
            String name,
            String description,
            BigDecimal price,
            Integer quantity,
            String imageUrl,
            Long categoryId,
            String categoryName,
            String status,       // in_stock, low_stock, out_of_stock
            String statusText,   // Còn hàng, Sắp hết, Hết hàng
            LocalDateTime createdAt
    ) {
        public static AdminProductResponse from(Product p) {
            String st = "in_stock";
            String stText = "Còn hàng";
            if (p.getQuantity() == null || p.getQuantity() <= 0) {
                st = "out_of_stock";
                stText = "Hết hàng";
            } else if (p.getQuantity() <= 5) {
                st = "low_stock";
                stText = "Sắp hết hàng";
            }

            String sku = "DH-" + String.format("%04d", p.getId());
            return new AdminProductResponse(
                    p.getId(),
                    sku,
                    p.getName(),
                    p.getDescription(),
                    p.getPrice(),
                    p.getQuantity(),
                    p.getImageUrl(),
                    p.getCategory() != null ? p.getCategory().getId() : null,
                    p.getCategory() != null ? p.getCategory().getName() : "Chưa phân loại",
                    st,
                    stText,
                    p.getCreatedAt()
            );
        }
    }

    public record AdminProductRequest(
            @NotBlank(message = "Tên sản phẩm không được để trống")
            String name,
            String description,
            @NotNull(message = "Vui lòng nhập giá bán")
            @DecimalMin(value = "0", message = "Giá bán phải >= 0")
            BigDecimal price,
            @NotNull(message = "Vui lòng nhập số lượng tồn kho")
            @Min(value = 0, message = "Số lượng tồn kho phải >= 0")
            Integer quantity,
            String imageUrl,
            @NotNull(message = "Vui lòng chọn danh mục thương hiệu")
            Long categoryId
    ) {}

    public record StockUpdateRequest(
            Integer quantityDelta,
            Integer exactQuantity
    ) {}

    /**
     * Lấy danh sách sản phẩm phân trang & tìm kiếm cho Admin
     */
    @GetMapping
    @PreAuthorize("hasRole('SELLER')")
    public Page<AdminProductResponse> list(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "200") int size
    ) {
        String kw = StringUtils.hasText(keyword) ? keyword.trim() : null;
        Page<Product> productPage = productRepository.search(
                kw, categoryId, PageRequest.of(Math.max(page, 0), size, Sort.by("id").descending())
        );
        return productPage.map(AdminProductResponse::from);
    }

    /**
     * Lấy chi tiết 1 sản phẩm
     */
    @GetMapping("/{id}")
    @PreAuthorize("hasRole('SELLER')")
    public AdminProductResponse get(@PathVariable Long id) {
        return AdminProductResponse.from(productService.findById(id));
    }

    /**
     * Thêm sản phẩm đồng hồ mới
     */
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('SELLER')")
    public AdminProductResponse create(@Valid @RequestBody AdminProductRequest req) {
        Product p = new Product();
        apply(req, p);
        return AdminProductResponse.from(productService.save(p, req.categoryId()));
    }

    /**
     * Cập nhật thông tin sản phẩm
     */
    @PutMapping("/{id}")
    @PreAuthorize("hasRole('SELLER')")
    public AdminProductResponse update(@PathVariable Long id, @Valid @RequestBody AdminProductRequest req) {
        Product p = productService.findById(id);
        apply(req, p);
        return AdminProductResponse.from(productService.save(p, req.categoryId()));
    }

    /**
     * Điều chỉnh nhanh tồn kho (+ / - hoặc gán trực tiếp)
     */
    @PatchMapping("/{id}/stock")
    @PreAuthorize("hasRole('SELLER')")
    @Transactional
    public AdminProductResponse updateStock(@PathVariable Long id, @RequestBody StockUpdateRequest req) {
        Product p = productService.findById(id);
        if (req.exactQuantity() != null) {
            p.setQuantity(Math.max(0, req.exactQuantity()));
        } else if (req.quantityDelta() != null) {
            p.setQuantity(Math.max(0, p.getQuantity() + req.quantityDelta()));
        }
        Product saved = productRepository.save(p);
        return AdminProductResponse.from(saved);
    }

    /**
     * Xóa sản phẩm
     */
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasRole('SELLER')")
    public void delete(@PathVariable Long id) {
        productService.delete(id);
    }

    private void apply(AdminProductRequest r, Product p) {
        p.setName(r.name());
        p.setDescription(r.description());
        p.setPrice(r.price());
        p.setQuantity(r.quantity());
        p.setImageUrl(r.imageUrl());
    }
}
