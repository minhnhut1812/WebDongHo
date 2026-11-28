package com.example.eshop.dto.admin;

import com.example.eshop.entity.Order;
import com.example.eshop.entity.OrderDetail;
import com.example.eshop.entity.OrderStatus;
import com.example.eshop.entity.PaymentMethod;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

/**
 * =========================================================================
 * DTO: QUẢN LÝ ĐƠN HÀNG & HÓA ĐƠN CHO QUẢN TRỊ VIÊN (ADMIN ORDER DTO)
 * Bám sát cấu trúc bảng orders và order_detail trong eShop
 * Trả về chi tiết các mặt hàng đồng hồ, trạng thái, và tổng tiền
 * =========================================================================
 */
public record AdminOrderDto(
        Long id,
        String orderCode,
        LocalDateTime orderDate,
        String customerName,
        String phone,
        String address,
        String note,
        PaymentMethod paymentMethod,
        OrderStatus status,
        String statusText,
        BigDecimal totalAmount,
        String username,
        List<OrderItemDto> items
) {
    public record OrderItemDto(
            Long id,
            Long productId,
            String productName,
            String imageUrl,
            Integer quantity,
            BigDecimal unitPrice,
            BigDecimal subtotal
    ) {
        public static OrderItemDto from(OrderDetail d) {
            return new OrderItemDto(
                    d.getId(),
                    d.getProduct() != null ? d.getProduct().getId() : null,
                    d.getProduct() != null ? d.getProduct().getName() : "Sản phẩm không rõ",
                    d.getProduct() != null ? d.getProduct().getImageUrl() : "",
                    d.getQuantity(),
                    d.getUnitPrice(),
                    d.getSubtotal()
            );
        }
    }

    public static AdminOrderDto from(Order o) {
        List<OrderItemDto> itemDtos = o.getDetails() != null
                ? o.getDetails().stream().map(OrderItemDto::from).toList()
                : List.of();

        String code = "HD-" + (o.getOrderDate() != null ? o.getOrderDate().getYear() : 2026)
                + "-" + String.format("%04d", o.getId());

        String sText = switch (o.getStatus()) {
            case NEW -> "Chờ xác nhận";
            case PAID -> "Đã thanh toán";
            case SHIPPING -> "Đang giao hàng";
            case DONE -> "Hoàn tất";
            case CANCELLED -> "Đã hủy";
        };

        return new AdminOrderDto(
                o.getId(),
                code,
                o.getOrderDate(),
                o.getCustomerName(),
                o.getPhone(),
                o.getAddress(),
                o.getNote(),
                o.getPaymentMethod(),
                o.getStatus(),
                sText,
                o.getTotalAmount(),
                o.getUser() != null ? o.getUser().getUsername() : null,
                itemDtos
        );
    }
}
