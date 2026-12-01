package com.example.eshop.api;

import com.example.eshop.entity.Product;
import com.example.eshop.repository.ProductRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.*;
import java.util.stream.Collectors;

/**
 * Gợi ý sản phẩm "Dành cho bạn" dựa trên hành vi theo dõi ở client
 * (sản phẩm đã xem, từ khóa đã tìm). Chấm điểm: cùng danh mục, khớp từ khóa, gần tầm giá.
 */
@RestController
@RequestMapping("/api/recommend")
@RequiredArgsConstructor
public class RecommendApiController {
    private final ProductRepository productRepository;

    public record RecItem(Long id, String name, String imageUrl, BigDecimal price, Integer quantity,
                          String categoryName, String reason) {}

    @GetMapping
    @Transactional(readOnly = true)
    public List<RecItem> recommend(@RequestParam(required = false) List<Long> viewed,
                                   @RequestParam(required = false) List<String> keywords,
                                   @RequestParam(defaultValue = "8") int limit) {
        limit = Math.max(1, Math.min(limit, 24));
        List<Product> all = productRepository.findAllWithCategory();
        Set<Long> seen = viewed == null ? Set.of() : new HashSet<>(viewed);

        // Hồ sơ sở thích: số lần xem theo danh mục + giá trung bình đã xem
        Map<Long, Integer> catWeight = new HashMap<>();
        BigDecimal sum = BigDecimal.ZERO;
        int n = 0;
        if (viewed != null) {
            Map<Long, Product> byId = all.stream().collect(Collectors.toMap(Product::getId, p -> p));
            for (Long id : viewed) {
                Product p = byId.get(id);
                if (p == null) continue;
                catWeight.merge(p.getCategory().getId(), 1, Integer::sum);
                sum = sum.add(p.getPrice());
                n++;
            }
        }
        BigDecimal avg = n > 0 ? sum.divide(BigDecimal.valueOf(n), 2, java.math.RoundingMode.HALF_UP) : null;
        List<String> kws = keywords == null ? List.of()
                : keywords.stream().map(k -> k.trim().toLowerCase()).filter(k -> k.length() >= 2).toList();

        record Scored(Product p, double score, String reason) {}
        List<Scored> scored = new ArrayList<>();
        for (Product p : all) {
            if (seen.contains(p.getId()) || p.getQuantity() == null || p.getQuantity() <= 0) continue;
            double s = 0;
            String reason = "Đang được quan tâm";
            Integer w = catWeight.get(p.getCategory().getId());
            if (w != null) { s += 3.0 * w; reason = "Vì bạn đã xem " + p.getCategory().getName(); }
            String text = (p.getName() + " " + (p.getDescription() == null ? "" : p.getDescription())).toLowerCase();
            for (String k : kws) if (text.contains(k)) { s += 2; reason = "Khớp từ khóa \"" + k + "\""; }
            if (avg != null && avg.signum() > 0) {
                double ratio = p.getPrice().doubleValue() / avg.doubleValue();
                if (ratio >= 0.6 && ratio <= 1.5) s += 1.5;
            }
            scored.add(new Scored(p, s, reason));
        }
        // Điểm cao trước; đồng điểm thì ưu tiên sản phẩm mới (id lớn)
        scored.sort(Comparator.comparingDouble(Scored::score).reversed()
                .thenComparing(sc -> sc.p().getId(), Comparator.reverseOrder()));
        return scored.stream().limit(limit)
                .map(sc -> new RecItem(sc.p().getId(), sc.p().getName(), sc.p().getImageUrl(), sc.p().getPrice(),
                        sc.p().getQuantity(), sc.p().getCategory().getName(), sc.reason()))
                .toList();
    }
}
