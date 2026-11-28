package com.example.eshop.dto.admin;

import com.example.eshop.entity.User;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * =========================================================================
 * DTO: QUẢN LÝ TÀI KHOẢN KHÁCH HÀNG (CUSTOMER DTO)
 * Bám theo lý thuyết Spring Boot: không bao giờ để lộ mật khẩu trong DTO
 * Bao gồm hạng thành viên (Kim cương, Vàng, Bạc, Đồng), tổng chi tiêu, số đơn
 * =========================================================================
 */
public record AdminCustomerDto(
        Long id,
        String username,
        String fullName,
        String email,
        String phone,
        String address,
        boolean enabled,
        String statusText,
        String membershipTier,
        long orderCount,
        BigDecimal totalSpent,
        LocalDateTime createdAt
) {
    public static AdminCustomerDto from(User u, long orderCount, BigDecimal totalSpent) {
        String tier = "Thành viên mới";
        if (totalSpent != null) {
            if (totalSpent.compareTo(BigDecimal.valueOf(1000000000L)) >= 0) {
                tier = "Kim Cương (Diamond)";
            } else if (totalSpent.compareTo(BigDecimal.valueOf(500000000L)) >= 0) {
                tier = "Vàng (Gold)";
            } else if (totalSpent.compareTo(BigDecimal.valueOf(100000000L)) >= 0) {
                tier = "Bạc (Silver)";
            } else if (totalSpent.compareTo(BigDecimal.ZERO) > 0) {
                tier = "Đồng (Bronze)";
            }
        }
        return new AdminCustomerDto(
                u.getId(),
                u.getUsername(),
                u.getFullName(),
                u.getEmail(),
                u.getPhone(),
                u.getAddress(),
                u.isEnabled(),
                u.isEnabled() ? "Đang hoạt động" : "Bị khóa",
                tier,
                orderCount,
                totalSpent != null ? totalSpent : BigDecimal.ZERO,
                u.getCreatedAt()
        );
    }
}
