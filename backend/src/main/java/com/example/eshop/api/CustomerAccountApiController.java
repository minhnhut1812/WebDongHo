package com.example.eshop.api;

import com.example.eshop.entity.Order;
import com.example.eshop.entity.OrderDetail;
import com.example.eshop.entity.OrderStatus;
import com.example.eshop.entity.PaymentMethod;
import com.example.eshop.entity.Product;
import com.example.eshop.entity.User;
import com.example.eshop.exception.NotFoundException;
import com.example.eshop.repository.OrderRepository;
import com.example.eshop.repository.UserRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@RestController
@RequestMapping("/api/customer")
@RequiredArgsConstructor
public class CustomerAccountApiController {
    private final UserRepository userRepository;
    private final OrderRepository orderRepository;
    private final PasswordEncoder passwordEncoder;

    public record ProfileResponse(
            String username,
            String fullName,
            String email,
            String phone,
            String address
    ) {}

    public record UpdateProfileRequest(
            @NotBlank @Size(max = 100) String fullName,
            @NotBlank @Email @Size(max = 100) String email,
            @Pattern(regexp = "^(0\\d{9})?$") @Size(max = 20) String phone,
            @Size(max = 255) String address
    ) {}

    public record ChangePasswordRequest(
            @NotBlank String currentPassword,
            @NotBlank @Size(min = 6, max = 50) String newPassword,
            @NotBlank String confirmPassword
    ) {}

    public record OrderSummaryResponse(
            Long id,
            LocalDateTime orderDate,
            String customerName,
            BigDecimal totalAmount,
            PaymentMethod paymentMethod,
            OrderStatus status
    ) {
        static OrderSummaryResponse from(Order order) {
            return new OrderSummaryResponse(
                    order.getId(),
                    order.getOrderDate(),
                    order.getCustomerName(),
                    order.getTotalAmount(),
                    order.getPaymentMethod(),
                    order.getStatus()
            );
        }
    }

    public record OrderItemResponse(
            Long productId,
            String productName,
            String imageUrl,
            Integer quantity,
            BigDecimal unitPrice,
            BigDecimal subtotal
    ) {
        static OrderItemResponse from(OrderDetail detail) {
            Product product = detail.getProduct();
            return new OrderItemResponse(
                    product.getId(),
                    product.getName(),
                    product.getImageUrl(),
                    detail.getQuantity(),
                    detail.getUnitPrice(),
                    detail.getSubtotal()
            );
        }
    }

    public record OrderDetailResponse(
            Long id,
            LocalDateTime orderDate,
            String customerName,
            String phone,
            String address,
            String note,
            BigDecimal totalAmount,
            PaymentMethod paymentMethod,
            OrderStatus status,
            List<OrderItemResponse> items
    ) {
        static OrderDetailResponse from(Order order) {
            return new OrderDetailResponse(
                    order.getId(),
                    order.getOrderDate(),
                    order.getCustomerName(),
                    order.getPhone(),
                    order.getAddress(),
                    order.getNote(),
                    order.getTotalAmount(),
                    order.getPaymentMethod(),
                    order.getStatus(),
                    order.getDetails().stream().map(OrderItemResponse::from).toList()
            );
        }
    }

    @GetMapping("/profile")
    @Transactional(readOnly = true)
    public ProfileResponse getProfile(@AuthenticationPrincipal UserDetails principal) {
        User user = currentUser(principal);
        return new ProfileResponse(
                user.getUsername(),
                user.getFullName(),
                user.getEmail(),
                user.getPhone(),
                user.getAddress()
        );
    }

    @PutMapping("/profile")
    @Transactional
    public ProfileResponse updateProfile(
            @AuthenticationPrincipal UserDetails principal,
            @Valid @RequestBody UpdateProfileRequest request
    ) {
        User user = currentUser(principal);
        String email = request.email().trim().toLowerCase();
        if (userRepository.existsByEmailAndIdNot(email, user.getId())) {
            throw new IllegalArgumentException("Email đã được sử dụng bởi tài khoản khác");
        }

        user.setFullName(request.fullName().trim());
        user.setEmail(email);
        user.setPhone(StringUtils.hasText(request.phone()) ? request.phone().trim() : null);
        user.setAddress(StringUtils.hasText(request.address()) ? request.address().trim() : null);
        userRepository.save(user);

        return new ProfileResponse(
                user.getUsername(),
                user.getFullName(),
                user.getEmail(),
                user.getPhone(),
                user.getAddress()
        );
    }

    @PutMapping("/password")
    @Transactional
    public Map<String, String> changePassword(
            @AuthenticationPrincipal UserDetails principal,
            @Valid @RequestBody ChangePasswordRequest request
    ) {
        if (!request.newPassword().equals(request.confirmPassword())) {
            throw new IllegalArgumentException("Mật khẩu mới và xác nhận không khớp");
        }

        User user = currentUser(principal);
        if (!passwordEncoder.matches(request.currentPassword(), user.getPassword())) {
            throw new IllegalArgumentException("Mật khẩu hiện tại không chính xác");
        }

        user.setPassword(passwordEncoder.encode(request.newPassword()));
        userRepository.save(user);
        return Map.of("message", "Đổi mật khẩu thành công");
    }

    @GetMapping("/orders")
    @Transactional(readOnly = true)
    public List<OrderSummaryResponse> getOrderHistory(
            @AuthenticationPrincipal UserDetails principal,
            @RequestParam(name = "from", required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime fromDate,
            @RequestParam(name = "to", required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime toDate,
            @RequestParam(name = "minAmount", required = false) BigDecimal minAmount,
            @RequestParam(name = "maxAmount", required = false) BigDecimal maxAmount,
            @RequestParam(name = "status", required = false) OrderStatus status,
            @RequestParam(name = "search", required = false) String search
    ) {
        if (fromDate != null && toDate != null && fromDate.isAfter(toDate)) {
            throw new IllegalArgumentException("Thời gian bắt đầu phải trước thời gian kết thúc");
        }
        if ((minAmount != null && minAmount.signum() < 0)
                || (maxAmount != null && maxAmount.signum() < 0)) {
            throw new IllegalArgumentException("Tổng tiền lọc không được âm");
        }
        if (minAmount != null && maxAmount != null && minAmount.compareTo(maxAmount) > 0) {
            throw new IllegalArgumentException("Tổng tiền tối thiểu phải nhỏ hơn hoặc bằng tối đa");
        }

        String searchPattern = StringUtils.hasText(search)
                ? "%" + search.trim().toLowerCase(Locale.ROOT) + "%"
                : null;
        return orderRepository.findCustomerOrders(
                        principal.getUsername(),
                        fromDate,
                        toDate,
                        minAmount,
                        maxAmount,
                        status == null ? null : status.name(),
                        searchPattern
                )
                .stream()
                .map(OrderSummaryResponse::from)
                .toList();
    }

    @GetMapping("/orders/{id}")
    @Transactional(readOnly = true)
    public OrderDetailResponse getOrderDetail(
            @PathVariable Long id,
            @AuthenticationPrincipal UserDetails principal
    ) {
        Order order = orderRepository.findByIdAndUsernameWithDetails(id, principal.getUsername())
                .orElseThrow(() -> new NotFoundException("Không tìm thấy đơn hàng #" + id));
        return OrderDetailResponse.from(order);
    }

    private User currentUser(UserDetails principal) {
        return userRepository.findByUsername(principal.getUsername())
                .orElseThrow(() -> new NotFoundException("Không tìm thấy tài khoản"));
    }
}
