package com.example.eshop.api;

import com.example.eshop.dto.CheckoutForm;
import com.example.eshop.entity.*;
import com.example.eshop.service.OrderService;
import com.example.eshop.service.UserService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.security.Principal;
import java.util.*;

/**
 * REST API đặt hàng & thanh toán cho khách (Người 2).
 *  GET  /api/orders/checkout-info   thông tin điền sẵn (họ tên, SĐT, địa chỉ)
 *  POST /api/orders/preview         xác nhận đơn: kiểm tra tồn kho + tính tổng
 *  POST /api/orders                 đặt hàng (trừ kho)
 *  POST /api/orders/{id}/pay        thanh toán đơn (chuyển khoản)
 *  GET  /api/orders/{id}            kết quả đơn / thanh toán
 */
@RestController
@RequestMapping("/api/orders")
@RequiredArgsConstructor
public class OrderApiController {
    private final OrderService orderService;
    private final UserService userService;

    public record LineRequest(@NotNull Long productId, @NotNull @Min(1) Integer quantity) {}
    public record PreviewRequest(@NotEmpty List<@Valid LineRequest> items) {}
    public record PlaceOrderRequest(
            @NotEmpty List<@Valid LineRequest> items,
            @NotBlank(message = "Vui lòng nhập họ tên") @Size(max = 100) String customerName,
            @NotBlank(message = "Vui lòng nhập số điện thoại")
            @Pattern(regexp = "^0\\d{9}$", message = "Số điện thoại gồm 10 chữ số, bắt đầu bằng 0") String phone,
            @NotBlank(message = "Vui lòng nhập địa chỉ giao hàng") @Size(max = 255) String address,
            @Size(max = 500) String note,
            @NotNull(message = "Chọn phương thức thanh toán") PaymentMethod paymentMethod) {}

    public record LineDto(Long productId, String name, String imageUrl, BigDecimal unitPrice,
                          Integer quantity, BigDecimal subtotal, Integer inStock, boolean ok, String error) {}
    public record PreviewDto(List<LineDto> lines, BigDecimal total, boolean canOrder) {}
    public record CheckoutInfoDto(String fullName, String phone, String address) {}
    public record OrderDto(Long id, String status, String paymentMethod, boolean paid, String customerName,
                           String phone, String address, String note, BigDecimal totalAmount,
                           Object orderDate, List<LineDto> lines, Map<String, String> bankInfo) {}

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
        for (OrderService.StockLine l : orderService.checkStock(merge(req.items()))) {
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

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public OrderDto place(@Valid @RequestBody PlaceOrderRequest req, Principal principal) {
        CheckoutForm form = new CheckoutForm();
        form.setCustomerName(req.customerName().trim());
        form.setPhone(req.phone().trim());
        form.setAddress(req.address().trim());
        form.setNote(req.note());
        form.setPaymentMethod(req.paymentMethod());
        Order o = orderService.placeOrderFromLines(form, merge(req.items()), principal.getName());
        return toDto(o);
    }

    @PostMapping("/{id}/pay")
    public OrderDto pay(@PathVariable Long id, Principal principal) {
        return toDto(orderService.payOrder(id, principal.getName()));
    }

    @GetMapping("/{id}")
    public OrderDto get(@PathVariable Long id, Principal principal) {
        return toDto(orderService.findMyOrder(id, principal.getName()));
    }

    /** Gộp các dòng trùng sản phẩm. */
    private Map<Long, Integer> merge(List<LineRequest> items) {
        Map<Long, Integer> m = new LinkedHashMap<>();
        items.forEach(i -> m.merge(i.productId(), i.quantity(), Integer::sum));
        return m;
    }

    private OrderDto toDto(Order o) {
        List<LineDto> lines = o.getDetails().stream().map(d -> new LineDto(
                d.getProduct().getId(), d.getProduct().getName(), d.getProduct().getImageUrl(),
                d.getUnitPrice(), d.getQuantity(), d.getSubtotal(), null, true, null)).toList();
        boolean paid = o.getStatus() == OrderStatus.PAID || o.getStatus() == OrderStatus.SHIPPING
                || o.getStatus() == OrderStatus.DONE;
        Map<String, String> bank = o.getPaymentMethod() == PaymentMethod.BANKING && o.getStatus() == OrderStatus.NEW
                ? Map.of("bank", "Vietcombank", "accountNo", "0123456789", "accountName", "NGHIEPWATCH",
                         "content", "DONHANG" + o.getId())
                : null;
        return new OrderDto(o.getId(), o.getStatus().name(), o.getPaymentMethod().name(), paid,
                o.getCustomerName(), o.getPhone(), o.getAddress(), o.getNote(), o.getTotalAmount(),
                o.getOrderDate(), lines, bank);
    }
}
