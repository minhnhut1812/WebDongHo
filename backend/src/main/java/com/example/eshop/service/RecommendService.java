package com.example.eshop.service;

import com.example.eshop.entity.Product;
import com.example.eshop.repository.ProductRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

@Service
@RequiredArgsConstructor
public class RecommendService {
    private final ProductRepository productRepository;

    public record Recommendation(Product product, double score, String reason) {}

    @Transactional(readOnly = true)
    public List<Recommendation> recommend(List<Long> viewed, List<String> keywords, int limit) {
        if (viewed == null) viewed = new ArrayList<>();
        if (keywords == null) keywords = new ArrayList<>();
        List<Product> all = productRepository.findAllWithCategory();

        // danh mục của các sản phẩm đã xem và giá trung bình
        List<Long> viewedCategories = new ArrayList<>();
        double sum = 0;
        for (Product p : all) {
            if (viewed.contains(p.getId())) {
                viewedCategories.add(p.getCategory().getId());
                sum += p.getPrice().doubleValue();
            }
        }
        double avg = viewedCategories.isEmpty() ? 0 : sum / viewedCategories.size();

        List<Recommendation> result = new ArrayList<>();
        for (Product p : all) {
            // bỏ sản phẩm đã xem và sản phẩm hết hàng
            if (viewed.contains(p.getId()) || p.getQuantity() <= 0) continue;

            double score = 0;
            String reason = "Đang được quan tâm";

            // cùng danh mục với sản phẩm đã xem
            int times = Collections.frequency(viewedCategories, p.getCategory().getId());
            if (times > 0) {
                score += 3 * times;
                reason = "Vì bạn đã xem " + p.getCategory().getName();
            }

            // tên hoặc mô tả có chứa từ khóa đã tìm
            String text = p.getName().toLowerCase();
            if (p.getDescription() != null) text += " " + p.getDescription().toLowerCase();
            for (String kw : keywords) {
                String k = kw.trim().toLowerCase();
                if (k.length() >= 2 && text.contains(k)) {
                    score += 2;
                    reason = "Khớp từ khóa \"" + k + "\"";
                }
            }

            // giá gần với giá trung bình đã xem
            double price = p.getPrice().doubleValue();
            if (avg > 0 && price >= avg * 0.6 && price <= avg * 1.5) score += 1.5;

            result.add(new Recommendation(p, score, reason));
        }

        // điểm cao xếp trước, bằng điểm thì sản phẩm mới hơn xếp trước
        result.sort((a, b) -> {
            if (a.score() != b.score()) return Double.compare(b.score(), a.score());
            return Long.compare(b.product().getId(), a.product().getId());
        });
        if (result.size() > limit) return result.subList(0, limit);
        return result;
    }
}
