package com.example.eshop.api;

import com.example.eshop.cart.Cart;
import com.example.eshop.dto.CheckoutForm;
import com.example.eshop.entity.Order;
import com.example.eshop.service.OrderService;
import com.example.eshop.service.ProductService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.security.Principal;
import java.util.Map;

@RestController
@RequestMapping("/api/orders")
@RequiredArgsConstructor
public class CustomerOrderApiController {
    private final ProductService productService;
    private final OrderService orderService;

    public record OrderRequest(
            @NotNull @Valid CheckoutForm shipping,
            @NotEmpty @Size(max = 100) Map<@NotNull @Positive Long, @NotNull @Positive Integer> items
    ) {}

    public record OrderReceipt(Long id, BigDecimal total) {}

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public OrderReceipt placeOrder(@Valid @RequestBody OrderRequest request, Principal principal) {
        Cart cart = new Cart();
        request.items().forEach((id, quantity) -> cart.add(productService.findById(id), quantity));
        Order order = orderService.placeOrder(request.shipping(), cart, principal.getName());
        return new OrderReceipt(order.getId(), order.getTotalAmount());
    }
}
