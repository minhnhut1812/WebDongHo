package com.example.eshop.repository;

import com.example.eshop.entity.Order;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface OrderRepository extends JpaRepository<Order, Long> {
    List<Order> findAllByOrderByOrderDateDesc();
    List<Order> findByUserUsernameOrderByOrderDateDesc(String username);

    @Query(value = """
            SELECT DISTINCT o.*
            FROM orders o
            JOIN users u ON u.id = o.user_id
            LEFT JOIN order_detail od ON od.order_id = o.id
            LEFT JOIN product p ON p.id = od.product_id
            WHERE u.username = :username
              AND (:fromDate IS NULL OR o.order_date >= :fromDate)
              AND (:toDate IS NULL OR o.order_date <= :toDate)
              AND (:minAmount IS NULL OR o.total_amount >= :minAmount)
              AND (:maxAmount IS NULL OR o.total_amount <= :maxAmount)
              AND (:status IS NULL OR o.status = :status)
              AND (
                    :searchPattern IS NULL
                    OR CAST(o.id AS CHAR) LIKE :searchPattern
                    OR CONCAT('#', o.id) LIKE :searchPattern
                    OR CAST(o.order_date AS CHAR) LIKE :searchPattern
                    OR DATE_FORMAT(o.order_date, '%H:%i:%s %d/%m/%Y') LIKE :searchPattern
                    OR CAST(o.total_amount AS CHAR) LIKE :searchPattern
                    OR CONCAT(REPLACE(FORMAT(o.total_amount, 0), ',', '.'), ' ₫') LIKE :searchPattern
                    OR LOWER(COALESCE(o.customer_name, '')) LIKE :searchPattern
                    OR LOWER(COALESCE(o.phone, '')) LIKE :searchPattern
                    OR LOWER(COALESCE(o.address, '')) LIKE :searchPattern
                    OR LOWER(COALESCE(o.note, '')) LIKE :searchPattern
                    OR LOWER(o.status) LIKE :searchPattern
                    OR LOWER(CASE o.status
                        WHEN 'NEW' THEN 'chờ xác nhận'
                        WHEN 'PAID' THEN 'đã thanh toán'
                        WHEN 'SHIPPING' THEN 'đang giao'
                        WHEN 'DONE' THEN 'đã giao'
                        WHEN 'CANCELLED' THEN 'đã hủy'
                        ELSE o.status
                    END) LIKE :searchPattern
                    OR LOWER(o.payment_method) LIKE :searchPattern
                    OR LOWER(CASE o.payment_method
                        WHEN 'BANKING' THEN 'chuyển khoản'
                        WHEN 'COD' THEN 'thanh toán khi nhận hàng'
                        ELSE o.payment_method
                    END) LIKE :searchPattern
                    OR LOWER(COALESCE(p.name, '')) LIKE :searchPattern
                    OR CAST(od.quantity AS CHAR) LIKE :searchPattern
                    OR CAST(od.unit_price AS CHAR) LIKE :searchPattern
                    OR CONCAT(REPLACE(FORMAT(od.unit_price, 0), ',', '.'), ' ₫') LIKE :searchPattern
                  )
            ORDER BY o.order_date DESC, o.id DESC
            """, nativeQuery = true)
    List<Order> findCustomerOrders(
            @Param("username") String username,
            @Param("fromDate") LocalDateTime fromDate,
            @Param("toDate") LocalDateTime toDate,
            @Param("minAmount") BigDecimal minAmount,
            @Param("maxAmount") BigDecimal maxAmount,
            @Param("status") String status,
            @Param("searchPattern") String searchPattern
    );

    @Query("SELECT DISTINCT o FROM Order o LEFT JOIN FETCH o.details d LEFT JOIN FETCH d.product ORDER BY o.orderDate DESC")
    List<Order> findAllWithDetailsByOrderDateDesc();

    @Query("SELECT DISTINCT o FROM Order o LEFT JOIN FETCH o.details d LEFT JOIN FETCH d.product WHERE o.user.username = :username ORDER BY o.orderDate DESC")
    List<Order> findWithDetailsByUsername(@Param("username") String username);

    @Query("SELECT o FROM Order o LEFT JOIN FETCH o.details d LEFT JOIN FETCH d.product WHERE o.id = :id AND o.user.username = :username")
    Optional<Order> findByIdAndUsernameWithDetails(@Param("id") Long id, @Param("username") String username);
}
