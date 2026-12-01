package com.example.eshop.service;

import com.example.eshop.entity.Product;
import com.example.eshop.repository.ProductRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.*;
import java.util.stream.Collectors;

/**
 * Gợi ý sản phẩm "Dành cho bạn" dựa trên hành vi theo dõi ở client
 * (sản phẩm đã xem, từ khóa đã tìm). Chấm điểm: cùng danh mục, khớp từ khóa, gần tầm giá.
 */
@Service
@RequiredArgsConstructor
public class RecommendService {
    private final ProductRepository productRepository;

    public record Recommendation(Product product, double score, String reason) {}

    @Transactional(readOnly = true)
    public List<Recommendation> recommend(List<Long> viewed, List<String> keywords, int limit) {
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
        BigDecimal avg = n > 0 ? sum.divide(BigDecimal.valueOf(n), 2, RoundingMode.HALF_UP) : null;
        List<String> kws = keywords == null ? List.of()
                : keywords.stream().map(k -> k.trim().toLowerCase()).filter(k -> k.length() >= 2).toList();

        List<Recommendation> scored = new ArrayList<>();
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
            scored.add(new Recommendation(p, s, reason));
        }
        // Điểm cao trước; đồng điểm thì ưu tiên sản phẩm mới (id lớn)
        scored.sort(Comparator.comparingDouble(Recommendation::score).reversed()
                .thenComparing(r -> r.product().getId(), Comparator.reverseOrder()));
        return scored.stream().limit(limit).toList();
    }
}
