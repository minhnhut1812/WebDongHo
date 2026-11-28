package com.example.eshop.security;

import com.example.eshop.entity.*;
import com.example.eshop.repository.CategoryRepository;
import com.example.eshop.repository.OrderRepository;
import com.example.eshop.repository.ProductRepository;
import com.example.eshop.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

/**
 * =========================================================================
 * KHỞI TẠO DỮ LIỆU CƠ SỞ DỮ LIỆU BAN ĐẦU (DATA INITIALIZER)
 * Tự động đồng bộ cấu trúc bảng và nạp dữ liệu mẫu ban đầu vào MariaDB/MySQL:
 * 1. Tài khoản quản trị & khách hàng (ROLE_SELLER, ROLE_CUSTOMER)
 * 2. Danh mục thương hiệu đồng hồ (Hublot, Rolex, Casio, Apple Watch, Samsung)
 * 3. Danh mục sản phẩm đồng hồ cao cấp
 * 4. Đơn hàng & hóa đơn mẫu
 * =========================================================================
 */
@Component
@RequiredArgsConstructor
public class DataInitializer implements CommandLineRunner {
    private static final Logger log = LoggerFactory.getLogger(DataInitializer.class);

    private final UserRepository userRepository;
    private final CategoryRepository categoryRepository;
    private final ProductRepository productRepository;
    private final OrderRepository orderRepository;
    private final PasswordEncoder passwordEncoder;
    private final JdbcTemplate jdbcTemplate;

    @Override
    @Transactional
    public void run(String... args) {
        initChatTables();

        // 1. Tài khoản mặc định từ đồ án eShop trên lớp
        initUser("seller1", "123456", "Người Bán", "seller1@eshop.com", Role.ROLE_SELLER);
        initUser("customer1", "123456", "Khách Hàng 1", "customer1@eshop.com", Role.ROLE_CUSTOMER);

        // 2. Tài khoản quản trị & khách hàng đồng bộ với Admin NghiepWatch
        initUser("admin_nghiep", "Watch1234", "Nguyễn Văn Nghiệp", "nghiep.admin@nghiepwatch.com", Role.ROLE_SELLER);
        initUser("minhnhut1812", "Watch1234", "Minh Nhựt (Admin)", "minhnhut1812@nghiepwatch.com", Role.ROLE_SELLER);
        initUser("demo01", "Watch1234", "Khách Hàng Demo", "demo@nghiepwatch.com", Role.ROLE_CUSTOMER);

        // 3. Khởi tạo danh mục & sản phẩm đồng hồ nếu CSDL chưa có dữ liệu
        initWatchCatalog();
    }

    private void initChatTables() {
        try {
            jdbcTemplate.execute("""
                CREATE TABLE IF NOT EXISTS chat_sessions (
                    id VARCHAR(50) PRIMARY KEY,
                    user_id BIGINT NULL,
                    title VARCHAR(255) NOT NULL,
                    created_at DATETIME NOT NULL,
                    updated_at DATETIME NOT NULL,
                    CONSTRAINT fk_chat_session_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
            """);

            jdbcTemplate.execute("""
                CREATE TABLE IF NOT EXISTS chat_messages (
                    id BIGINT AUTO_INCREMENT PRIMARY KEY,
                    session_id VARCHAR(50) NOT NULL,
                    role VARCHAR(20) NOT NULL,
                    content TEXT NOT NULL,
                    created_at DATETIME NOT NULL,
                    CONSTRAINT fk_chat_msg_session FOREIGN KEY (session_id) REFERENCES chat_sessions(id) ON DELETE CASCADE
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
            """);
            log.info("Đã đồng bộ cấu trúc bảng chat_sessions và chat_messages trong cơ sở dữ liệu");
        } catch (Exception e) {
            log.warn("Kiểm tra bảng chat trong DB: {}", e.getMessage());
        }
    }

    private void initUser(String username, String password, String fullName, String email, Role role) {
        userRepository.findByUsername(username).ifPresentOrElse(
            u -> {
                // Đảm bảo mật khẩu chuẩn cho tài khoản quản trị và demo để đăng nhập luôn thành công
                if ("seller1".equals(username) || "customer1".equals(username) || "admin_nghiep".equals(username)) {
                    u.setPassword(passwordEncoder.encode(password));
                    if ("seller1".equals(username)) {
                        u.setRole(Role.ROLE_SELLER);
                    }
                    u.setEnabled(true);
                    userRepository.save(u);
                    log.info("Đã đồng bộ mật khẩu chuẩn cho tài khoản {}.", username);
                }
            },
            () -> {
                User u = new User();
                u.setUsername(username);
                u.setEmail(email);
                u.setFullName(fullName);
                u.setRole(role);
                u.setEnabled(true);
                u.setPassword(passwordEncoder.encode(password));
                userRepository.save(u);
                log.info("Đã tạo mới tài khoản {} với quyền {}", username, role);
            }
        );
    }

    private void initWatchCatalog() {
        try {
            if (categoryRepository.count() == 0) {
                log.info("Khởi tạo danh mục thương hiệu đồng hồ mẫu...");
                createCategory("Hublot", "Thương hiệu đồng hồ Thụy Sĩ sang trọng bậc nhất");
                createCategory("Rolex", "Biểu tượng thời gian đẳng cấp và chính xác toàn cầu");
                createCategory("Casio G-Shock", "Đồng hồ thể thao bền bỉ, phong cách cá tính");
                createCategory("Apple Watch", "Đồng hồ thông minh cao cấp dẫn đầu công nghệ");
                createCategory("Samsung Galaxy Watch", "Đồng hồ thông minh thời thượng tiện ích");
            }

            if (productRepository.count() == 0) {
                log.info("Khởi tạo danh mục sản phẩm đồng hồ mẫu vào CSDL...");
                Category hublot = categoryRepository.findAll().stream().filter(c -> c.getName().contains("Hublot")).findFirst().orElse(null);
                Category rolex = categoryRepository.findAll().stream().filter(c -> c.getName().contains("Rolex")).findFirst().orElse(null);
                Category casio = categoryRepository.findAll().stream().filter(c -> c.getName().contains("Casio")).findFirst().orElse(null);
                Category apple = categoryRepository.findAll().stream().filter(c -> c.getName().contains("Apple")).findFirst().orElse(null);

                if (hublot != null) {
                    createProduct("INTEGRATED TOURBILLON FULL BLUE SAPPHIRE", "Sapphire nguyên khối trong suốt siêu cứng, cỗ máy Tourbillon phức tạp", new BigDecimal("12500000000"), 3, "../img/dh1.png", hublot);
                    createProduct("UNICO TITANIUM CERAMIC", "Big Bang Unico bộ máy in-house, vỏ Titanium viền Ceramic chống trầy", new BigDecimal("346000000"), 6, "../img/dh2.png", hublot);
                    createProduct("SQUARE BANG 821.NM.0170.RX", "Mẫu đồng hồ mặt vuông dáng Square Bang phá cách từ Hublot, 42mm", new BigDecimal("654800000"), 4, "../img/dh3.png", hublot);
                }

                if (rolex != null) {
                    createProduct("ROLEX SUBMARINER DATE", "Biểu tượng thợ lặn, thép Oystersteel, vành Cerachrom xoay 1 chiều", new BigDecimal("614250000"), 8, "../img/dh6.png", rolex);
                    createProduct("OYSTER PERPETUAL Day‑Date 36", "Vàng trắng nguyên khối 18ct, cọc số khảm xà cừ tinh xảo", new BigDecimal("1661800000"), 2, "../img/dh7.png", rolex);
                }

                if (casio != null) {
                    createProduct("CASIO G-SHOCK GMW-B5000TVB-1", "Vỏ kim loại Titanium mạ camo độc bản, kết nối Bluetooth", new BigDecimal("42500000"), 10, "../img/GMW-B5000TVB-1.png", casio);
                }

                if (apple != null) {
                    createProduct("APPLE WATCH ULTRA TRAIL LOOP", "Vỏ Titanium 49mm, GPS tần số kép, pin 36 giờ", new BigDecimal("23990000"), 15, "../img/apple-watch-ultra-trail-m-l-den.jpg", apple);
                }
            }

            if (orderRepository.count() == 0) {
                log.info("Khởi tạo hóa đơn demo ban đầu...");
                List<Product> prods = productRepository.findAll();
                if (!prods.isEmpty()) {
                    createDemoOrder("Trần Minh Quân", "0908123456", "123 Lê Lợi, Q.1, TP.HCM", PaymentMethod.COD, OrderStatus.DONE, prods.get(0), 1);
                    if (prods.size() > 1) {
                        createDemoOrder("Lê Thị Thảo Vy", "0912345678", "456 Nguyễn Huệ, Q.1, TP.HCM", PaymentMethod.BANKING, OrderStatus.PAID, prods.get(1), 1);
                    }
                    if (prods.size() > 2) {
                        createDemoOrder("Nguyễn Hoàng Nam", "0987654321", "789 Cách Mạng Tháng 8, Q.3, TP.HCM", PaymentMethod.COD, OrderStatus.NEW, prods.get(2), 1);
                    }
                }
            }
        } catch (Exception e) {
            log.warn("Kiểm tra khởi tạo dữ liệu đồng hồ: {}", e.getMessage());
        }
    }

    private void createCategory(String name, String desc) {
        Category c = new Category();
        c.setName(name);
        c.setDescription(desc);
        categoryRepository.save(c);
    }

    private void createProduct(String name, String desc, BigDecimal price, int quantity, String imageUrl, Category category) {
        Product p = new Product();
        p.setName(name);
        p.setDescription(desc);
        p.setPrice(price);
        p.setQuantity(quantity);
        p.setImageUrl(imageUrl);
        p.setCategory(category);
        productRepository.save(p);
    }

    private void createDemoOrder(String customerName, String phone, String address, PaymentMethod method, OrderStatus status, Product product, int quantity) {
        Order o = new Order();
        o.setCustomerName(customerName);
        o.setPhone(phone);
        o.setAddress(address);
        o.setPaymentMethod(method);
        o.setStatus(status);

        OrderDetail d = new OrderDetail();
        d.setProduct(product);
        d.setQuantity(quantity);
        d.setUnitPrice(product.getPrice());
        o.addDetail(d);

        o.setTotalAmount(product.getPrice().multiply(BigDecimal.valueOf(quantity)));
        orderRepository.save(o);
    }
}
