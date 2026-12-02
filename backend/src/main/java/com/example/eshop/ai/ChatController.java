package com.example.eshop.ai;

import com.example.eshop.cart.Cart;
import com.example.eshop.cart.CartItem;
import com.example.eshop.entity.ChatSession;
import com.example.eshop.entity.Product;
import com.example.eshop.repository.ProductRepository;
import com.example.eshop.service.ChatHistoryService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.security.Principal;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/chat")
@RequiredArgsConstructor
public class ChatController {
    private static final Logger log = LoggerFactory.getLogger(ChatController.class);

    private final ShopAssistant assistant;
    private final ChatHistoryService chatHistoryService;
    private final Cart cart;
    private final ProductRepository productRepository;

    public record MessageItem(String role, String content) {}

    public record ChatRequest(
            @NotBlank @Size(max = 500) String message,
            String sessionId,
            List<MessageItem> history,
            Map<Long, Integer> cartItems
    ) {}

    public record CreateSessionRequest(String title) {}

    @GetMapping("/sessions")
    public ResponseEntity<?> getSessions(Principal principal) {
        String username = getUsername(principal);
        if (username == null) {
            return ResponseEntity.ok(List.of());
        }
        return ResponseEntity.ok(chatHistoryService.getSessions(username));
    }

    @PostMapping("/sessions")
    public ResponseEntity<?> createSession(@RequestBody(required = false) CreateSessionRequest req, Principal principal) {
        String username = getUsername(principal);
        if (username == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "Chưa đăng nhập"));
        }
        String title = (req != null) ? req.title() : null;
        return ResponseEntity.ok(chatHistoryService.createSession(username, title));
    }

    @GetMapping("/sessions/{sessionId}/messages")
    public ResponseEntity<?> getMessages(@PathVariable("sessionId") String sessionId, Principal principal) {
        String username = getUsername(principal);
        if (username == null) {
            return ResponseEntity.ok(List.of());
        }
        return ResponseEntity.ok(chatHistoryService.getMessages(username, sessionId));
    }

    @DeleteMapping("/sessions/{sessionId}")
    public ResponseEntity<?> deleteSession(@PathVariable("sessionId") String sessionId, Principal principal) {
        String username = getUsername(principal);
        if (username != null) {
            chatHistoryService.deleteSession(username, sessionId);
        }
        return ResponseEntity.ok(Map.of("success", true));
    }

    @DeleteMapping("/sessions")
    public ResponseEntity<?> clearAllSessions(Principal principal) {
        String username = getUsername(principal);
        if (username != null) {
            chatHistoryService.clearAllSessions(username);
        }
        return ResponseEntity.ok(Map.of("success", true));
    }

    @PostMapping
    public ResponseEntity<Map<String, Object>> chat(@Valid @RequestBody ChatRequest req, Principal principal) {
        String username = getUsername(principal);
        Map<String, Object> resp = new HashMap<>();
        try {
            syncCart(req.cartItems());
            if (username != null) {
                ChatSession session = chatHistoryService.getOrCreateSession(username, req.sessionId());
                List<MessageItem> history = chatHistoryService.getRecentHistory(session, 8);
                String reply = assistant.ask(req.message(), history, username);

                chatHistoryService.saveMessage(session, "user", req.message());
                chatHistoryService.saveMessage(session, "bot", reply);

                resp.put("reply", reply);
                resp.put("sessionId", session.getId());
                resp.put("title", session.getTitle());
                resp.put("cartCount", cart.getTotalQuantity());
                resp.put("cartItems", cart.toQuantityMap());
                return ResponseEntity.ok(resp);
            } else {
                String reply = assistant.ask(req.message(), req.history(), null);
                resp.put("reply", reply);
                resp.put("cartCount", cart.getTotalQuantity());
                resp.put("cartItems", cart.toQuantityMap());
                return ResponseEntity.ok(resp);
            }
        } catch (ResponseStatusException error) {
            return ResponseEntity.status(error.getStatusCode()).body(Map.of("error", error.getReason()));
        } catch (Exception error) {
            log.warn("Không xử lý được tin nhắn chat ({})", error.getClass().getSimpleName());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Không xử lý được tin nhắn. Vui lòng thử lại sau."));
        }
    }

    private void syncCart(Map<Long, Integer> requestedItems) {
        if (requestedItems == null) return;
        List<CartItem> items = requestedItems.entrySet().stream()
                .filter(entry -> entry.getKey() != null && entry.getValue() != null && entry.getValue() > 0)
                .map(entry -> productRepository.findById(entry.getKey())
                        .map(product -> toCartItem(product, entry.getValue()))
                        .orElse(null))
                .filter(item -> item != null)
                .toList();
        cart.replaceItems(items);
    }

    private CartItem toCartItem(Product product, int quantity) {
        return new CartItem(product.getId(), product.getName(), product.getImageUrl(), product.getPrice(), quantity);
    }

    private String getUsername(Principal principal) {
        if (principal != null && principal.getName() != null && !principal.getName().isBlank()
                && !"anonymousUser".equalsIgnoreCase(principal.getName())) {
            return principal.getName();
        }
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.isAuthenticated() && auth.getName() != null
                && !"anonymousUser".equalsIgnoreCase(auth.getName())) {
            return auth.getName();
        }
        return null;
    }
}
