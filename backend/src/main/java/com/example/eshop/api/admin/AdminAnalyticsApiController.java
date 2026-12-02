package com.example.eshop.api.admin;

import com.example.eshop.dto.admin.AdminAnalyticsDto;
import com.example.eshop.dto.admin.AdminAnalyticsDto.CategoryShare;
import com.example.eshop.dto.admin.AdminAnalyticsDto.MonthlyRevenue;
import com.example.eshop.dto.admin.AdminAnalyticsDto.OrderStatusCount;
import com.example.eshop.entity.Category;
import com.example.eshop.entity.Order;
import com.example.eshop.entity.OrderDetail;
import com.example.eshop.entity.OrderStatus;
import com.example.eshop.repository.CategoryRepository;
import com.example.eshop.repository.OrderRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;

/**
 * =========================================================================
 * REST API: BÁO CÁO THỐNG KÊ & PHÂN TÍCH CHUYÊN SÂU (KHÔNG SỬ DỤNG AI)
 * Theo đúng yêu cầu: không có chức năng AI trong admin, bám vào UI admin để gắn BE
 * Cung cấp:
 * 1. Biểu đồ doanh số 12 tháng gần nhất (Bar / Line Chart)
 * 2. Tỷ lệ thị phần theo thương hiệu / danh mục đồng hồ (Doughnut Chart)
 * 3. Cơ cấu trạng thái đơn hàng (Doughnut Chart)
 * =========================================================================
 */
@RestController
@RequestMapping("/api/admin/analytics")
@CrossOrigin(originPatterns = "*")
@RequiredArgsConstructor
public class AdminAnalyticsApiController {

    private final OrderRepository orderRepository;
    private final CategoryRepository categoryRepository;

    @GetMapping
    @PreAuthorize("hasRole('SELLER')")
    public AdminAnalyticsDto getAnalytics() {
        List<Order> orders = orderRepository.findAllWithDetailsByOrderDateDesc();
        List<Category> categories = categoryRepository.findAll();

        // 1. DOANH THU 12 THÁNG
        LocalDateTime now = LocalDateTime.now();
        DateTimeFormatter monthFmt = DateTimeFormatter.ofPattern("'T'M");
        Map<String, MonthlyRevenueAccumulator> monthMap = new LinkedHashMap<>();
        for (int i = 11; i >= 0; i--) {
            LocalDateTime m = now.minusMonths(i);
            monthMap.put(m.format(monthFmt), new MonthlyRevenueAccumulator());
        }

        // 2. DOANH SỐ THEO DANH MỤC / THƯƠNG HIỆU
        Map<Long, CategoryAccumulator> catMap = new HashMap<>();
        for (Category c : categories) {
            catMap.put(c.getId(), new CategoryAccumulator(c.getId(), c.getName()));
        }

        // 3. CƠ CẤU TRẠNG THÁI ĐƠN HÀNG
        Map<OrderStatus, OrderStatusAccumulator> statusMap = new LinkedHashMap<>();
        for (OrderStatus st : OrderStatus.values()) {
            String label = switch (st) {
                case NEW -> "Chờ xác nhận";
                case PAID -> "Đã thanh toán";
                case SHIPPING -> "Đang giao";
                case DONE -> "Hoàn tất";
                case CANCELLED -> "Đã hủy";
            };
            statusMap.put(st, new OrderStatusAccumulator(st.name(), label));
        }

        BigDecimal totalAnnualRevenue = BigDecimal.ZERO;
        long totalCompletedOrders = 0;

        for (Order o : orders) {
            // Cập nhật trạng thái
            if (o.getStatus() != null && statusMap.containsKey(o.getStatus())) {
                OrderStatusAccumulator acc = statusMap.get(o.getStatus());
                acc.count++;
                if (o.getTotalAmount() != null) {
                    acc.totalAmount = acc.totalAmount.add(o.getTotalAmount());
                }
            }

            if (o.getStatus() == OrderStatus.DONE) {
                totalCompletedOrders++;
            }

            if (o.getStatus() != OrderStatus.CANCELLED) {
                BigDecimal orderTotal = o.getTotalAmount() != null ? o.getTotalAmount() : BigDecimal.ZERO;
                totalAnnualRevenue = totalAnnualRevenue.add(orderTotal);

                // Gán vào tháng
                if (o.getOrderDate() != null) {
                    String monthKey = o.getOrderDate().format(monthFmt);
                    if (monthMap.containsKey(monthKey)) {
                        MonthlyRevenueAccumulator mAcc = monthMap.get(monthKey);
                        mAcc.revenue = mAcc.revenue.add(orderTotal);
                        mAcc.orderCount++;
                    }
                }

                // Gán chi tiết vào danh mục
                if (o.getDetails() != null) {
                    for (OrderDetail d : o.getDetails()) {
                        if (d.getProduct() != null && d.getProduct().getCategory() != null) {
                            Long catId = d.getProduct().getCategory().getId();
                            CategoryAccumulator cAcc = catMap.computeIfAbsent(
                                    catId,
                                    id -> new CategoryAccumulator(id, d.getProduct().getCategory().getName())
                            );
                            cAcc.unitsSold += d.getQuantity();
                            cAcc.revenue = cAcc.revenue.add(d.getSubtotal());
                        }
                    }
                }
            }
        }

        // Format kết quả 12 tháng
        List<MonthlyRevenue> monthlyList = new ArrayList<>();
        monthMap.forEach((m, acc) -> monthlyList.add(new MonthlyRevenue(m, acc.revenue, acc.orderCount)));

        // Format tỷ lệ theo thương hiệu
        BigDecimal finalTotalRevenue = totalAnnualRevenue;
        List<CategoryShare> catShareList = new ArrayList<>();
        catMap.values().forEach(cAcc -> {
            double pct = 0.0;
            if (finalTotalRevenue.compareTo(BigDecimal.ZERO) > 0) {
                pct = cAcc.revenue.divide(finalTotalRevenue, 4, RoundingMode.HALF_UP).doubleValue() * 100.0;
            }
            catShareList.add(new CategoryShare(cAcc.id, cAcc.name, cAcc.revenue, cAcc.unitsSold, Math.round(pct * 10.0) / 10.0));
        });
        catShareList.sort(Comparator.comparing(CategoryShare::totalRevenue).reversed());

        // Format kết quả trạng thái đơn hàng
        List<OrderStatusCount> statusList = new ArrayList<>();
        statusMap.values().forEach(sAcc -> statusList.add(new OrderStatusCount(sAcc.status, sAcc.statusText, sAcc.count, sAcc.totalAmount)));

        return new AdminAnalyticsDto(
                monthlyList,
                catShareList,
                statusList,
                totalAnnualRevenue,
                totalCompletedOrders
        );
    }

    private static class MonthlyRevenueAccumulator {
        BigDecimal revenue = BigDecimal.ZERO;
        int orderCount = 0;
    }

    private static class CategoryAccumulator {
        final Long id;
        final String name;
        BigDecimal revenue = BigDecimal.ZERO;
        long unitsSold = 0;

        CategoryAccumulator(Long id, String name) {
            this.id = id;
            this.name = name;
        }
    }

    private static class OrderStatusAccumulator {
        final String status;
        final String statusText;
        long count = 0;
        BigDecimal totalAmount = BigDecimal.ZERO;

        OrderStatusAccumulator(String status, String statusText) {
            this.status = status;
            this.statusText = statusText;
        }
    }
}
