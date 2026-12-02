package com.example.eshop.service;

import com.example.eshop.cart.Cart;
import com.example.eshop.cart.CartItem;
import com.example.eshop.dto.CheckoutForm;
import com.example.eshop.entity.*;
import com.example.eshop.exception.NotFoundException;
import com.example.eshop.repository.OrderRepository;
import com.example.eshop.repository.ProductRepository;
import com.example.eshop.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class OrderService {
    private final OrderRepository orderRepository;
    private final ProductRepository productRepository;
    private final UserRepository userRepository;

    @PreAuthorize("hasRole('CUSTOMER')")
    @Transactional
    public Order placeOrder(CheckoutForm form, Cart cart, String username) {
        if (cart.isEmpty()) throw new IllegalStateException("Giỏ hàng đang trống");

        Order order = new Order();
        order.setCustomerName(form.getCustomerName());
        order.setPhone(form.getPhone());
        order.setAddress(form.getAddress());
        order.setNote(form.getNote());
        order.setPaymentMethod(form.getPaymentMethod());
        order.setStatus(OrderStatus.NEW);
        if (username != null) {
            order.setUser(userRepository.findByUsername(username).orElse(null));
        }

        BigDecimal total = BigDecimal.ZERO;
        List<CartItem> items = cart.getItems().stream()
                .sorted(Comparator.comparing(CartItem::getProductId))
                .toList();
        for (CartItem item : items) {
            Product p = productRepository.findById(item.getProductId())
                    .orElseThrow(() -> new IllegalStateException("Sản phẩm không tồn tại"));
            if (item.getQuantity() < 1 || productRepository.reserveStock(p.getId(), item.getQuantity()) == 0) {
                throw new IllegalStateException("\"" + p.getName() + "\" không còn đủ số lượng");
            }

            OrderDetail d = new OrderDetail();
            d.setProduct(p);
            d.setQuantity(item.getQuantity());
            d.setUnitPrice(p.getPrice());
            order.addDetail(d);
            total = total.add(d.getSubtotal());
        }

        if (cart.getDiscountAmount().compareTo(BigDecimal.ZERO) > 0) {
            BigDecimal discount = cart.getDiscountAmount();
            total = total.subtract(discount);
            if (total.compareTo(BigDecimal.ZERO) < 0) total = BigDecimal.ZERO;
            if (cart.getVoucherCode() != null) {
                order.setNote((order.getNote() != null && !order.getNote().isBlank() ? order.getNote() + " | " : "")
                        + "Voucher: " + cart.getVoucherCode() + " (-" + discount + " đ)");
            }
        }

        order.setTotalAmount(total);
        return orderRepository.save(order);
    }

    // thanh toán đơn (giả lập, chưa nối cổng thanh toán)
    @Transactional
    public Order payOrder(Long id, String username) {
        Order o = orderRepository.findByIdAndUsernameWithDetails(id, username)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy đơn hàng #" + id));
        if (o.getStatus() == OrderStatus.CANCELLED) throw new IllegalStateException("Đơn hàng đã bị hủy");
        if (o.getStatus() != OrderStatus.NEW) throw new IllegalStateException("Đơn hàng đã được thanh toán");
        o.setStatus(OrderStatus.PAID);
        return o;
    }

    // product = null nghĩa là sản phẩm không còn
    public record StockLine(Long productId, Product product, int quantity) {
        public boolean enough() { return product != null && product.getQuantity() >= quantity; }
    }

    // kiểm tra tồn kho từng dòng
    @Transactional(readOnly = true)
    public List<StockLine> checkStock(Map<Long, Integer> lines) {
        List<StockLine> result = new ArrayList<>();
        for (Map.Entry<Long, Integer> e : lines.entrySet()) {
            Product p = productRepository.findById(e.getKey()).orElse(null);
            result.add(new StockLine(e.getKey(), p, e.getValue()));
        }
        return result;
    }

    // chỉ lấy đơn của chính khách đang đăng nhập
    @Transactional(readOnly = true)
    public Order findMyOrder(Long id, String username) {
        return orderRepository.findByIdAndUsernameWithDetails(id, username)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy đơn hàng #" + id));
    }

    public Order findById(Long id) {
        return orderRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy đơn hàng #" + id));
    }

    public List<Order> findAll() { return orderRepository.findAllByOrderByOrderDateDesc(); }

    public List<Order> findByUsername(String username) {
        return orderRepository.findByUserUsernameOrderByOrderDateDesc(username);
    }

    @Transactional
    public void markPaid(Long id) {
        Order o = findById(id);
        if (o.getStatus() == OrderStatus.NEW) o.setStatus(OrderStatus.PAID);
    }

    @Transactional
    public Order cancelOrderCustomer(Long id, String username, String reason) {
        Order o = findById(id);
        if (username != null && o.getUser() != null && !username.equalsIgnoreCase(o.getUser().getUsername())) {
            throw new IllegalStateException("Bạn không có quyền hủy đơn hàng #" + id + " vì đơn hàng này thuộc về tài khoản khác.");
        }
        if (o.getStatus() == OrderStatus.CANCELLED) {
            throw new IllegalStateException("Đơn hàng #" + id + " đã được hủy trước đó rồi.");
        }
        if (o.getStatus() == OrderStatus.SHIPPING || o.getStatus() == OrderStatus.DONE) {
            throw new IllegalStateException("Đơn hàng #" + id + " đang được vận chuyển hoặc đã giao thành công, không thể hủy.");
        }

        o.getDetails().forEach(d -> {
            if (d.getProduct() != null) {
                d.getProduct().setQuantity(d.getProduct().getQuantity() + d.getQuantity());
            }
        });
        o.setStatus(OrderStatus.CANCELLED);
        if (reason != null && !reason.isBlank()) {
            o.setNote((o.getNote() != null && !o.getNote().isBlank() ? o.getNote() + " | " : "") + "Lý do hủy: " + reason);
        }
        return orderRepository.save(o);
    }

    @PreAuthorize("hasRole('SELLER')")
    @Transactional
    public void updateStatus(Long id, OrderStatus status) {
        if (status == null) {
            throw new IllegalArgumentException("Trạng thái đơn hàng không hợp lệ");
        }
        Order o = findById(id);
        OrderStatus current = o.getStatus();

        if (current == status) {
            return;
        }

        // Nghiệp vụ chuẩn: Đơn đã hoàn tất (DONE) hoặc đã hủy (CANCELLED) là trạng thái kết thúc
        if (current == OrderStatus.DONE) {
            throw new IllegalStateException("Đơn hàng #" + id + " đã hoàn tất, không thể hủy hoặc thay đổi trạng thái.");
        }
        if (current == OrderStatus.CANCELLED) {
            throw new IllegalStateException("Đơn hàng #" + id + " đã bị hủy, không thể khôi phục hay đổi trạng thái.");
        }

        // Không cho phép hủy đơn đang giao hàng (SHIPPING)
        if (current == OrderStatus.SHIPPING && status == OrderStatus.CANCELLED) {
            throw new IllegalStateException("Đơn hàng #" + id + " đang giao hàng, không thể hủy.");
        }

        // Không cho phép chuyển lùi trạng thái (PAID -> NEW, SHIPPING -> NEW/PAID)
        if (current == OrderStatus.PAID && status == OrderStatus.NEW) {
            throw new IllegalStateException("Đơn hàng #" + id + " đã thanh toán, không thể quay ngược về Chờ xác nhận.");
        }
        if (current == OrderStatus.SHIPPING && (status == OrderStatus.NEW || status == OrderStatus.PAID)) {
            throw new IllegalStateException("Đơn hàng #" + id + " đang giao hàng, chỉ có thể chuyển sang Hoàn tất đơn hàng.");
        }

        // Chỉ hoàn lại tồn kho khi hủy đơn từ NEW hoặc PAID
        if (status == OrderStatus.CANCELLED) {
            o.getDetails().forEach(d -> {
                if (d.getProduct() != null) {
                    d.getProduct().setQuantity(d.getProduct().getQuantity() + d.getQuantity());
                }
            });
        }
        o.setStatus(status);
    }

    @PreAuthorize("hasRole('SELLER')")
    @Transactional
    public void delete(Long id) { orderRepository.delete(findById(id)); }
}
