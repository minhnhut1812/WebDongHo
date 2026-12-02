package com.example.eshop.api;

import com.example.eshop.entity.*;
import com.example.eshop.service.OrderService;
import com.example.eshop.service.UserService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.security.Principal;
import java.time.LocalDateTime;
import java.util.*;

@RestController
@RequestMapping("/api/orders")
@RequiredArgsConstructor
public class OrderApiController {
    private final OrderService orderService;
    private final UserService userService;

    // items: mã sản phẩm -> số lượng (giống bên đặt hàng của Bao)
    public record PreviewRequest(@NotEmpty Map<@NotNull Long, @NotNull @Min(1) Integer> items) {}

    public record LineDto(Long productId, String name, String imageUrl, BigDecimal unitPrice,
                          Integer quantity, BigDecimal subtotal, Integer inStock, boolean ok, String error) {}
    public record PreviewDto(List<LineDto> lines, BigDecimal total, boolean canOrder) {}
    public record CheckoutInfoDto(String fullName, String phone, String address) {}
    public record BankInfo(String bank, String accountNo, String accountName, String content) {}
    public record OrderDto(Long id, String status, String paymentMethod, boolean paid, String customerName,
                           String phone, String address, String note, BigDecimal totalAmount,
                           LocalDateTime orderDate, List<LineDto> lines, BankInfo bankInfo) {}

    @GetMapping("/checkout-info")
    public CheckoutInfoDto checkoutInfo(Principal principal) {
        User u = userService.findByUsername(principal.getName());
        return new CheckoutInfoDto(u.getFullName(), u.getPhone(), u.getAddress());
    }

    @PostMapping("/preview")
    public PreviewDto preview(@Valid @RequestBody PreviewRequest req) {
        List<LineDto> lines = new ArrayList<>();
        BigDecimal total = BigDecimal.ZERO;
        boolean ok = true;
        for (OrderService.StockLine l : orderService.checkStock(req.items())) {
            if (l.product() == null) {
                lines.add(new LineDto(l.productId(), "Sản phẩm không tồn tại", null, BigDecimal.ZERO, l.quantity(),
                        BigDecimal.ZERO, 0, false, "Sản phẩm không còn tồn tại"));
                ok = false;
                continue;
            }
            Product p = l.product();
            BigDecimal sub = p.getPrice().multiply(BigDecimal.valueOf(l.quantity()));
            lines.add(new LineDto(p.getId(), p.getName(), p.getImageUrl(), p.getPrice(), l.quantity(), sub,
                    p.getQuantity(), l.enough(), l.enough() ? null : "Chỉ còn " + p.getQuantity() + " sản phẩm"));
            if (l.enough()) total = total.add(sub); else ok = false;
        }
        return new PreviewDto(lines, total, ok);
    }

    @PostMapping("/{id}/pay")
    public OrderDto pay(@PathVariable Long id, Principal principal) {
        return toDto(orderService.payOrder(id, principal.getName()));
    }

    @GetMapping("/{id}")
    public OrderDto get(@PathVariable Long id, Principal principal) {
        return toDto(orderService.findMyOrder(id, principal.getName()));
    }

    private OrderDto toDto(Order o) {
        List<LineDto> lines = new ArrayList<>();
        for (OrderDetail d : o.getDetails()) {
            lines.add(new LineDto(d.getProduct().getId(), d.getProduct().getName(), d.getProduct().getImageUrl(),
                    d.getUnitPrice(), d.getQuantity(), d.getSubtotal(), null, true, null));
        }
        boolean paid = o.getStatus() == OrderStatus.PAID || o.getStatus() == OrderStatus.SHIPPING
                || o.getStatus() == OrderStatus.DONE;
        BankInfo bank = null;
        if (o.getPaymentMethod() == PaymentMethod.BANKING && o.getStatus() == OrderStatus.NEW) {
            bank = new BankInfo("Vietcombank", "0123456789", "NGHIEPWATCH", "DONHANG" + o.getId());
        }
        return new OrderDto(o.getId(), o.getStatus().name(), o.getPaymentMethod().name(), paid,
                o.getCustomerName(), o.getPhone(), o.getAddress(), o.getNote(), o.getTotalAmount(),
                o.getOrderDate(), lines, bank);
    }
}
