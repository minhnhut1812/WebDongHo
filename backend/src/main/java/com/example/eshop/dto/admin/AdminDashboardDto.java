package com.example.eshop.dto.admin;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

/**
 * =========================================================================
 * DTO: THỐNG KÊ TỔNG QUAN BẢNG ĐIỀU KHIỂN (ADMIN DASHBOARD)
 * Bám theo lý thuyết Spring Boot REST API & Spring Data JPA trên lớp
 * Dùng DTO Record để trả về JSON an toàn, tránh lỗi vòng lặp JPA Lazy
 * =========================================================================
 */
public record AdminDashboardDto(
        BigDecimal totalRevenue,
        long totalOrders,
        long pendingOrders,
        long totalProducts,
        long lowStockCount,
        long totalCustomers,
        List<RecentOrderDto> recentOrders,
        List<MonthlyRevenueDto> monthlyRevenue
) {
    public record RecentOrderDto(
            Long id,
            String customerName,
            String phone,
            LocalDateTime orderDate,
            BigDecimal totalAmount,
            String status,
            String statusText,
            int itemsCount
    ) {}

    public record MonthlyRevenueDto(
            String month,
            BigDecimal revenue,
            int orderCount
    ) {}
}
