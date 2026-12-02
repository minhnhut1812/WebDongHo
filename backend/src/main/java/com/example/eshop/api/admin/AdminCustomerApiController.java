package com.example.eshop.api.admin;

import com.example.eshop.dto.admin.AdminCustomerDto;
import com.example.eshop.dto.admin.AdminOrderDto;
import com.example.eshop.entity.Order;
import com.example.eshop.entity.Role;
import com.example.eshop.entity.User;
import com.example.eshop.exception.NotFoundException;
import com.example.eshop.repository.OrderRepository;
import com.example.eshop.repository.UserRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;

/**
 * =========================================================================
 * REST API: QUẢN LÝ KHÁCH HÀNG (ADMIN CUSTOMER CONTROLLER)
 * Phục vụ màn hình Khách hàng của UI Admin NghiepWatch
 * Cung cấp: Danh sách, Thêm mới, Cập nhật, Xem chi tiết, Khóa/Mở khóa, Xóa
 * =========================================================================
 */
@RestController
@RequestMapping("/api/admin/customers")
@CrossOrigin(originPatterns = "*")
@RequiredArgsConstructor
public class AdminCustomerApiController {

    private final UserRepository userRepository;
    private final OrderRepository orderRepository;
    private final PasswordEncoder passwordEncoder;

    public record AdminCustomerRequest(
            @NotBlank(message = "Tên đăng nhập không được để trống")
            String username,
            String password,
            @NotBlank(message = "Họ và tên không được để trống")
            String fullName,
            @Email(message = "Email không đúng định dạng")
            String email,
            @NotBlank(message = "Số điện thoại không được để trống")
            @Pattern(regexp = "^[0-9]{10}$", message = "Số điện thoại phải gồm đúng 10 chữ số")
            String phone,
            String address,
            boolean enabled
    ) {}

    /**
     * Lấy danh sách toàn bộ khách hàng (ROLE_CUSTOMER) kèm tổng chi tiêu và số đơn
     */
    @GetMapping
    @PreAuthorize("hasRole('SELLER')")
    public List<AdminCustomerDto> list() {
        List<User> customers = userRepository.findAll().stream()
                .filter(u -> u.getRole() == Role.ROLE_CUSTOMER)
                .toList();

        return customers.stream().map(c -> {
            List<Order> userOrders = orderRepository.findByUserUsernameOrderByOrderDateDesc(c.getUsername());
            long orderCount = userOrders.size();
            BigDecimal totalSpent = userOrders.stream()
                    .map(o -> o.getTotalAmount() != null ? o.getTotalAmount() : BigDecimal.ZERO)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);

            return AdminCustomerDto.from(c, orderCount, totalSpent);
        }).toList();
    }

    /**
     * Lấy thông tin chi tiết khách hàng và lịch sử đơn hàng
     */
    @GetMapping("/{id}")
    @PreAuthorize("hasRole('SELLER')")
    public CustomerDetailResponse get(@PathVariable Long id) {
        User u = userRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy khách hàng id = " + id));

        List<Order> orders = orderRepository.findByUserUsernameOrderByOrderDateDesc(u.getUsername());
        long orderCount = orders.size();
        BigDecimal totalSpent = orders.stream()
                .map(o -> o.getTotalAmount() != null ? o.getTotalAmount() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        AdminCustomerDto customerDto = AdminCustomerDto.from(u, orderCount, totalSpent);
        List<AdminOrderDto> orderDtos = orders.stream().map(AdminOrderDto::from).toList();

        return new CustomerDetailResponse(customerDto, orderDtos);
    }

    /**
     * Tạo tài khoản khách hàng mới
     */
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('SELLER')")
    @Transactional
    public AdminCustomerDto create(@Valid @RequestBody AdminCustomerRequest req) {
        String cleanUsername = req.username().trim();
        String cleanEmail = StringUtils.hasText(req.email()) ? req.email().trim() : (cleanUsername + "@noemail.local");
        if (userRepository.existsByUsername(cleanUsername)) {
            throw new IllegalArgumentException("Tên đăng nhập '" + cleanUsername + "' đã tồn tại");
        }
        if (userRepository.existsByEmail(cleanEmail)) {
            throw new IllegalArgumentException("Email '" + cleanEmail + "' đã được sử dụng");
        }

        User u = new User();
        u.setUsername(cleanUsername);
        String rawPwd = StringUtils.hasText(req.password()) ? req.password().trim() : "123456";
        u.setPassword(passwordEncoder.encode(rawPwd));
        u.setFullName(req.fullName().trim());
        u.setEmail(cleanEmail);
        u.setPhone(req.phone().trim());
        u.setAddress(req.address() != null ? req.address().trim() : "");
        u.setRole(Role.ROLE_CUSTOMER);
        u.setEnabled(req.enabled());

        User saved = userRepository.save(u);
        // Tự động liên kết các hóa đơn bán lẻ cũ (user_id IS NULL) có cùng SĐT vào tài khoản khách vừa tạo
        linkGuestOrdersByPhone(saved);

        List<Order> userOrders = orderRepository.findByUserUsernameOrderByOrderDateDesc(saved.getUsername());
        long orderCount = userOrders.size();
        BigDecimal totalSpent = userOrders.stream()
                .map(o -> o.getTotalAmount() != null ? o.getTotalAmount() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        return AdminCustomerDto.from(saved, orderCount, totalSpent);
    }

    /**
     * Cập nhật thông tin khách hàng
     */
    @PutMapping("/{id}")
    @PreAuthorize("hasRole('SELLER')")
    @Transactional
    public AdminCustomerDto update(@PathVariable Long id, @Valid @RequestBody AdminCustomerRequest req) {
        User u = userRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy khách hàng id = " + id));

        String cleanEmail = StringUtils.hasText(req.email())
                ? req.email().trim()
                : (StringUtils.hasText(u.getEmail()) ? u.getEmail() : u.getUsername() + "@noemail.local");
        if (userRepository.existsByEmailAndIdNot(cleanEmail, id)) {
            throw new IllegalArgumentException("Email '" + cleanEmail + "' đã được sử dụng bởi tài khoản khác");
        }

        u.setFullName(req.fullName().trim());
        u.setEmail(cleanEmail);
        u.setPhone(req.phone().trim());
        u.setAddress(req.address() != null ? req.address().trim() : "");
        u.setEnabled(req.enabled());

        if (StringUtils.hasText(req.password())) {
            u.setPassword(passwordEncoder.encode(req.password().trim()));
        }

        User saved = userRepository.save(u);
        // Nếu khách hàng vừa được cập nhật SĐT, tự động liên kết các đơn bán lẻ cũ trùng SĐT (user_id IS NULL)
        linkGuestOrdersByPhone(saved);

        List<Order> userOrders = orderRepository.findByUserUsernameOrderByOrderDateDesc(saved.getUsername());
        long orderCount = userOrders.size();
        BigDecimal totalSpent = userOrders.stream()
                .map(o -> o.getTotalAmount() != null ? o.getTotalAmount() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        return AdminCustomerDto.from(saved, orderCount, totalSpent);
    }

    /**
     * Xóa tài khoản khách hàng (chỉ khi chưa phát sinh đơn hàng)
     */
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasRole('SELLER')")
    @Transactional
    public void delete(@PathVariable Long id) {
        User u = userRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy khách hàng id = " + id));
        List<Order> userOrders = orderRepository.findByUserUsernameOrderByOrderDateDesc(u.getUsername());
        if (!userOrders.isEmpty()) {
            throw new IllegalStateException("Khách hàng đã có " + userOrders.size() + " đơn hàng, chỉ nên khóa tài khoản thay vì xóa");
        }
        userRepository.deleteById(id);
    }

    /**
     * Khóa / Mở khóa tài khoản khách hàng
     */
    @PutMapping("/{id}/toggle-status")
    @PreAuthorize("hasRole('SELLER')")
    @Transactional
    public AdminCustomerDto toggleStatus(@PathVariable Long id) {
        User u = userRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy khách hàng id = " + id));

        u.setEnabled(!u.isEnabled());
        User saved = userRepository.save(u);

        List<Order> userOrders = orderRepository.findByUserUsernameOrderByOrderDateDesc(saved.getUsername());
        long orderCount = userOrders.size();
        BigDecimal totalSpent = userOrders.stream()
                .map(o -> o.getTotalAmount() != null ? o.getTotalAmount() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        return AdminCustomerDto.from(saved, orderCount, totalSpent);
    }

    private void linkGuestOrdersByPhone(User user) {
        String normalizedPhone = normalizePhone(user.getPhone());
        if (normalizedPhone.isEmpty()) return;

        List<Order> orphanOrders = orderRepository.findAll().stream()
                .filter(o -> o.getUser() == null && normalizedPhone.equals(normalizePhone(o.getPhone())))
                .toList();

        if (!orphanOrders.isEmpty()) {
            orphanOrders.forEach(o -> o.setUser(user));
            orderRepository.saveAll(orphanOrders);
        }
    }

    private String normalizePhone(String phone) {
        return phone == null ? "" : phone.replaceAll("[^0-9]", "");
    }

    public record CustomerDetailResponse(
            AdminCustomerDto customer,
            List<AdminOrderDto> orders
    ) {}
}
