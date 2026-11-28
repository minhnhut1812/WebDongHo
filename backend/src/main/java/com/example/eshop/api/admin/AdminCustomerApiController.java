package com.example.eshop.api.admin;

import com.example.eshop.dto.admin.AdminCustomerDto;
import com.example.eshop.dto.admin.AdminOrderDto;
import com.example.eshop.entity.Order;
import com.example.eshop.entity.Role;
import com.example.eshop.entity.User;
import com.example.eshop.exception.NotFoundException;
import com.example.eshop.repository.OrderRepository;
import com.example.eshop.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;

/**
 * =========================================================================
 * REST API: QUẢN LÝ KHÁCH HÀNG (ADMIN CUSTOMER CONTROLLER)
 * Phục vụ màn hình Khách hàng của UI Admin NghiepWatch
 * Cung cấp: Danh sách khách hàng, Hạng thành viên VIP, Lịch sử mua hàng,
 * Khóa / Mở khóa tài khoản khách hàng
 * =========================================================================
 */
@RestController
@RequestMapping("/api/admin/customers")
@CrossOrigin(origins = "*")
@RequiredArgsConstructor
public class AdminCustomerApiController {

    private final UserRepository userRepository;
    private final OrderRepository orderRepository;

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

    public record CustomerDetailResponse(
            AdminCustomerDto customer,
            List<AdminOrderDto> orders
    ) {}
}
