package com.example.eshop.api;

import com.example.eshop.entity.OrderStatus;
import com.example.eshop.entity.User;
import com.example.eshop.exception.NotFoundException;
import com.example.eshop.repository.OrderRepository;
import com.example.eshop.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CustomerAccountApiControllerTest {
    @Mock
    private UserRepository userRepository;

    @Mock
    private OrderRepository orderRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    private CustomerAccountApiController controller;
    private UserDetails customerPrincipal;

    @BeforeEach
    void setUp() {
        controller = new CustomerAccountApiController(userRepository, orderRepository, passwordEncoder);
        customerPrincipal = org.springframework.security.core.userdetails.User
                .withUsername("customer1")
                .password("encoded")
                .roles("CUSTOMER")
                .build();
    }

    @Test
    void orderDetailsAreLookedUpForTheAuthenticatedCustomerOnly() {
        when(orderRepository.findByIdAndUsernameWithDetails(42L, "customer1"))
                .thenReturn(Optional.empty());

        assertThrows(NotFoundException.class, () -> controller.getOrderDetail(42L, customerPrincipal));
        verify(orderRepository).findByIdAndUsernameWithDetails(42L, "customer1");
    }

    @Test
    void orderHistoryPassesFiltersAndSearchForTheAuthenticatedCustomer() {
        LocalDateTime from = LocalDateTime.of(2026, 10, 1, 0, 0);
        LocalDateTime to = LocalDateTime.of(2026, 10, 31, 23, 59);
        BigDecimal minAmount = new BigDecimal("1000000");
        BigDecimal maxAmount = new BigDecimal("5000000");
        when(orderRepository.findCustomerOrders(
                "customer1", from, to, minAmount, maxAmount, "PAID", "%watch%"
        )).thenReturn(List.of());

        assertEquals(List.of(), controller.getOrderHistory(
                customerPrincipal,
                from,
                to,
                minAmount,
                maxAmount,
                OrderStatus.PAID,
                " Watch "
        ));

        verify(orderRepository).findCustomerOrders(
                "customer1", from, to, minAmount, maxAmount, "PAID", "%watch%"
        );
    }

    @Test
    void orderHistoryRejectsReversedDateRangesBeforeQuerying() {
        LocalDateTime from = LocalDateTime.of(2026, 11, 1, 0, 0);
        LocalDateTime to = LocalDateTime.of(2026, 10, 1, 0, 0);

        assertThrows(IllegalArgumentException.class, () -> controller.getOrderHistory(
                customerPrincipal, from, to, null, null, null, null
        ));

        verifyNoInteractions(orderRepository);
    }

    @Test
    void passwordIsNotChangedWhenCurrentPasswordDoesNotMatch() {
        User account = new User();
        account.setUsername("customer1");
        account.setPassword("stored-hash");
        when(userRepository.findByUsername("customer1")).thenReturn(Optional.of(account));
        when(passwordEncoder.matches("wrong-password", "stored-hash")).thenReturn(false);

        var request = new CustomerAccountApiController.ChangePasswordRequest(
                "wrong-password",
                "new-password",
                "new-password"
        );

        assertThrows(IllegalArgumentException.class,
                () -> controller.changePassword(customerPrincipal, request));
        verify(userRepository, never()).save(account);
    }
}
