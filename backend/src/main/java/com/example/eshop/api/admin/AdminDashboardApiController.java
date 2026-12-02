package com.example.eshop.api.admin;

import com.example.eshop.dto.admin.AdminDashboardDto;
import com.example.eshop.dto.admin.AdminDashboardDto.MonthlyRevenueDto;
import com.example.eshop.dto.admin.AdminDashboardDto.RecentOrderDto;
import com.example.eshop.entity.Order;
import com.example.eshop.entity.OrderStatus;
import com.example.eshop.entity.Role;
import com.example.eshop.repository.CategoryRepository;
import com.example.eshop.repository.OrderRepository;
import com.example.eshop.repository.ProductRepository;
import com.example.eshop.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;

/**
 * =========================================================================
 * REST API: TỔNG QUAN BẢNG ĐIỀU KHIỂN (ADMIN DASHBOARD CONTROLLER)
 * Phục vụ trực tiếp cho Dashboard của UI Admin NghiepWatch (UI Đồng Hồ)
 * Cung cấp: Doanh thu, Tổng đơn hàng, Đơn chờ xử lý, Tồn kho cảnh báo,
 * Khách hàng, Danh sách đơn gần đây, Biểu đồ doanh thu theo tháng.
 * =========================================================================
 */
@RestController
@RequestMapping("/api/admin/dashboard")
@CrossOrigin(originPatterns = "*")
@RequiredArgsConstructor
public class AdminDashboardApiController {

    private final OrderRepository orderRepository;
    private final ProductRepository productRepository;
    private final UserRepository userRepository;
    private final CategoryRepository categoryRepository;

    @GetMapping
    @PreAuthorize("hasRole('SELLER')")
    public AdminDashboardDto getDashboardStats() {
        List<Order> orders = orderRepository.findAllWithDetailsByOrderDateDesc();
        long totalProducts = productRepository.count();
        long totalCustomers = userRepository.findAll().stream()
                .filter(u -> u.getRole() == Role.ROLE_CUSTOMER)
                .count();

        BigDecimal totalRevenue = BigDecimal.ZERO;
        long pendingOrders = 0;
        List<RecentOrderDto> recentOrders = new ArrayList<>();
        Map<String, BigDecimal> monthRevenueMap = new LinkedHashMap<>();

        // Khởi tạo 6 tháng gần nhất cho biểu đồ mini
        LocalDateTime now = LocalDateTime.now();
        DateTimeFormatter monthFormatter = DateTimeFormatter.ofPattern("'T'M");
        for (int i = 5; i >= 0; i--) {
            LocalDateTime m = now.minusMonths(i);
            monthRevenueMap.put(m.format(monthFormatter), BigDecimal.ZERO);
        }

        int count = 0;
        for (Order o : orders) {
            if (o.getStatus() != OrderStatus.CANCELLED) {
                BigDecimal orderTotal = o.getTotalAmount() != null ? o.getTotalAmount() : BigDecimal.ZERO;
                totalRevenue = totalRevenue.add(orderTotal);

                if (o.getOrderDate() != null) {
                    String monthKey = o.getOrderDate().format(monthFormatter);
                    if (monthRevenueMap.containsKey(monthKey)) {
                        monthRevenueMap.put(monthKey, monthRevenueMap.get(monthKey).add(orderTotal));
                    }
                }
            }

            if (o.getStatus() == OrderStatus.NEW) {
                pendingOrders++;
            }

            if (count < 6) {
                int itemsCount = o.getDetails() != null ? o.getDetails().size() : 0;
                String statusText = switch (o.getStatus()) {
                    case NEW -> "Chờ xác nhận";
                    case PAID -> "Đã thanh toán";
                    case SHIPPING -> "Đang giao";
                    case DONE -> "Hoàn tất";
                    case CANCELLED -> "Đã hủy";
                };

                recentOrders.add(new RecentOrderDto(
                        o.getId(),
                        o.getCustomerName(),
                        o.getPhone(),
                        o.getOrderDate(),
                        o.getTotalAmount(),
                        o.getStatus().name(),
                        statusText,
                        itemsCount
                ));
                count++;
            }
        }

        // Tính số lượng sản phẩm sắp hết hàng (tồn <= 5)
        long lowStockCount = productRepository.findAll().stream()
                .filter(p -> p.getQuantity() != null && p.getQuantity() <= 5)
                .count();

        List<MonthlyRevenueDto> monthlyList = new ArrayList<>();
        monthRevenueMap.forEach((month, rev) -> monthlyList.add(new MonthlyRevenueDto(month, rev, 0)));

        return new AdminDashboardDto(
                totalRevenue,
                orders.size(),
                pendingOrders,
                totalProducts,
                lowStockCount,
                totalCustomers,
                recentOrders,
                monthlyList
        );
    }
}
