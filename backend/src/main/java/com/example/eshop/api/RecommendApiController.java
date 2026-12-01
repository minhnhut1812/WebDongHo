package com.example.eshop.api;

import com.example.eshop.entity.Product;
import com.example.eshop.service.RecommendService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;

/** GET /api/recommend?viewed=1&viewed=2&keywords=rolex  → danh sách sản phẩm "Dành cho bạn". */
@RestController
@RequestMapping("/api/recommend")
@RequiredArgsConstructor
public class RecommendApiController {
    private final RecommendService recommendService;

    public record RecItem(Long id, String name, String imageUrl, BigDecimal price, Integer quantity,
                          String categoryName, String reason) {
        static RecItem from(RecommendService.Recommendation r) {
            Product p = r.product();
            return new RecItem(p.getId(), p.getName(), p.getImageUrl(), p.getPrice(), p.getQuantity(),
                    p.getCategory().getName(), r.reason());
        }
    }

    @GetMapping
    public List<RecItem> recommend(@RequestParam(required = false) List<Long> viewed,
                                   @RequestParam(required = false) List<String> keywords,
                                   @RequestParam(defaultValue = "8") int limit) {
        limit = Math.max(1, Math.min(limit, 24));
        return recommendService.recommend(viewed, keywords, limit).stream().map(RecItem::from).toList();
    }
}
