package com.example.eshop.dto.admin;

import java.math.BigDecimal;
import java.util.List;

/**
 * =========================================================================
 * DTO: BÁO CÁO THỐNG KÊ & PHÂN TÍCH DOANH THU THUẦN (KHÔNG SỬ DỤNG AI)
 * Theo đúng yêu cầu: không có chức năng AI trong admin, bám vào UI admin để gắn BE
 * =========================================================================
 */
public record AdminAnalyticsDto(
        List<MonthlyRevenue> monthlyRevenue12Months,
        List<CategoryShare> categorySalesShare,
        List<OrderStatusCount> orderStatusDistribution,
        BigDecimal totalAnnualRevenue,
        long totalCompletedOrders
) {
    public record MonthlyRevenue(String month, BigDecimal revenue, int orderCount) {}
    public record CategoryShare(Long categoryId, String categoryName, BigDecimal totalRevenue, long unitsSold, double percentage) {}
    public record OrderStatusCount(String status, String statusText, long count, BigDecimal totalAmount) {}
}
