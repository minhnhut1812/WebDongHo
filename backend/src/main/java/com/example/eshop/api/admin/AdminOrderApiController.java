package com.example.eshop.api.admin;

import com.example.eshop.dto.admin.AdminOrderDto;
import com.example.eshop.dto.admin.CreateDirectOrderRequest;
import com.example.eshop.entity.Order;
import com.example.eshop.entity.OrderDetail;
import com.example.eshop.entity.OrderStatus;
import com.example.eshop.entity.Product;
import com.example.eshop.entity.Role;
import com.example.eshop.entity.User;
import com.example.eshop.exception.NotFoundException;
import com.example.eshop.repository.OrderRepository;
import com.example.eshop.repository.ProductRepository;
import com.example.eshop.repository.UserRepository;
import com.example.eshop.service.OrderService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

/**
 * =========================================================================
 * REST API: QUẢN LÝ ĐƠN HÀNG & HÓA ĐƠN CHO ADMIN (ADMIN ORDER CONTROLLER)
 * Phục vụ trực tiếp cho màn hình Quản lý Hóa đơn của NghiepWatch Admin
 * Cung cấp: Xem danh sách, Lọc theo trạng thái, Xem chi tiết & In hóa đơn,
 * Cập nhật trạng thái (NEW -> PAID -> SHIPPING -> DONE / CANCELLED), Tạo đơn POS
 * =========================================================================
 */
@RestController
@RequestMapping("/api/admin/orders")
@CrossOrigin(originPatterns = "*")
@RequiredArgsConstructor
public class AdminOrderApiController {

    private final OrderService orderService;
    private final OrderRepository orderRepository;
    private final ProductRepository productRepository;
    private final UserRepository userRepository;

    public record StatusUpdateRequest(OrderStatus status) {}

    /**
     * Lấy danh sách toàn bộ hóa đơn / đơn hàng, hỗ trợ lọc theo trạng thái
     */
    @GetMapping
    @PreAuthorize("hasRole('SELLER')")
    public List<AdminOrderDto> list(
            @RequestParam(required = false) OrderStatus status,
            @RequestParam(required = false) String keyword
    ) {
        List<Order> orders = orderRepository.findAllWithDetailsByOrderDateDesc();

        return orders.stream()
                .filter(o -> status == null || o.getStatus() == status)
                .filter(o -> {
                    if (keyword == null || keyword.isBlank()) return true;
                    String kw = keyword.toLowerCase().trim();
                    boolean matchName = o.getCustomerName() != null && o.getCustomerName().toLowerCase().contains(kw);
                    boolean matchPhone = o.getPhone() != null && o.getPhone().contains(kw);
                    boolean matchId = String.valueOf(o.getId()).contains(kw);
                    return matchName || matchPhone || matchId;
                })
                .map(AdminOrderDto::from)
                .toList();
    }

    /**
     * Xem chi tiết 1 hóa đơn (phục vụ Modal xem chi tiết và In ấn khổ A4)
     */
    @GetMapping("/{id}")
    @PreAuthorize("hasRole('SELLER')")
    public AdminOrderDto get(@PathVariable Long id) {
        Order o = orderRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy đơn hàng #" + id));
        return AdminOrderDto.from(o);
    }

    /**
     * Cập nhật trạng thái đơn hàng (NEW -> PAID -> SHIPPING -> DONE / CANCELLED)
     * Khi hủy đơn (CANCELLED), tự động hoàn lại tồn kho như lý thuyết trên lớp
     */
    @PutMapping("/{id}/status")
    @PreAuthorize("hasRole('SELLER')")
    public AdminOrderDto updateStatus(
            @PathVariable Long id,
            @RequestBody StatusUpdateRequest req
    ) {
        if (req == null || req.status() == null) {
            throw new IllegalArgumentException("Trạng thái đơn hàng không hợp lệ");
        }
        orderService.updateStatus(id, req.status());
        return AdminOrderDto.from(orderService.findById(id));
    }

    /**
     * Tạo hóa đơn bán lẻ trực tiếp tại quầy (Admin POS counter sale)
     */
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('SELLER')")
    @Transactional
    public AdminOrderDto createDirectOrder(@Valid @RequestBody CreateDirectOrderRequest req) {
        Order order = new Order();
        order.setCustomerName(req.customerName());
        order.setPhone(req.phone());
        order.setAddress(req.address() != null && !req.address().isBlank() ? req.address() : "Mua trực tiếp tại cửa hàng");
        order.setNote(req.note() != null ? req.note() : "Đơn tạo trực tiếp từ Admin POS");
        order.setPaymentMethod(req.paymentMethod());
        order.setStatus(req.status() != null ? req.status() : OrderStatus.DONE); // Mặc định DONE nếu đơn đã thu tiền tại quầy

        // Tự động gắn tài khoản khách hàng nếu SĐT trùng với khách hàng đã tồn tại
        String normalizedPhone = normalizePhone(req.phone());
        if (!normalizedPhone.isEmpty()) {
            userRepository.findAll().stream()
                    .filter(u -> u.getRole() == Role.ROLE_CUSTOMER && normalizedPhone.equals(normalizePhone(u.getPhone())))
                    .findFirst()
                    .ifPresent(order::setUser);
        }

        BigDecimal total = BigDecimal.ZERO;
        for (CreateDirectOrderRequest.ItemRequest item : req.items()) {
            Product p = productRepository.findById(item.productId())
                    .orElseThrow(() -> new NotFoundException("Sản phẩm ID " + item.productId() + " không tồn tại"));

            if (p.getQuantity() < item.quantity()) {
                throw new IllegalStateException("Sản phẩm \"" + p.getName() + "\" chỉ còn tồn kho " + p.getQuantity());
            }

            // Trừ kho
            p.setQuantity(p.getQuantity() - item.quantity());
            productRepository.save(p);

            BigDecimal unitPrice = item.unitPrice() != null ? item.unitPrice() : p.getPrice();
            OrderDetail d = new OrderDetail();
            d.setProduct(p);
            d.setQuantity(item.quantity());
            d.setUnitPrice(unitPrice);
            order.addDetail(d);

            total = total.add(unitPrice.multiply(BigDecimal.valueOf(item.quantity())));
        }

        order.setTotalAmount(total);
        Order saved = orderRepository.save(order);
        return AdminOrderDto.from(saved);
    }

    /**
     * Xóa đơn hàng
     */
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasRole('SELLER')")
    public void delete(@PathVariable Long id) {
        orderService.delete(id);
    }

    private String normalizePhone(String phone) {
        return phone == null ? "" : phone.replaceAll("[^0-9]", "");
    }
}
