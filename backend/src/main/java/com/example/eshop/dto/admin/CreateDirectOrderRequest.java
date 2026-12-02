package com.example.eshop.dto.admin;

import com.example.eshop.entity.OrderStatus;
import com.example.eshop.entity.PaymentMethod;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

import java.math.BigDecimal;
import java.util.List;

/**
 * =========================================================================
 * DTO: TẠO ĐƠN HÀNG TRỰC TIẾP TẠI QUẦY (ADMIN POS COUNTER SALE)
 * =========================================================================
 */
@JsonIgnoreProperties(ignoreUnknown = true)
public record CreateDirectOrderRequest(
        @NotBlank(message = "Tên khách hàng không được để trống")
        String customerName,
        @NotBlank(message = "Số điện thoại không được để trống")
        @Pattern(regexp = "^[0-9]{10}$", message = "Số điện thoại phải gồm đúng 10 chữ số")
        String phone,
        String address,
        String note,
        @NotNull(message = "Vui lòng chọn phương thức thanh toán")
        PaymentMethod paymentMethod,
        OrderStatus status,
        @NotEmpty(message = "Đơn hàng phải có ít nhất 1 sản phẩm")
        List<ItemRequest> items
) {
    public record ItemRequest(
            @NotNull Long productId,
            @NotNull Integer quantity,
            BigDecimal unitPrice
    ) {}
}
