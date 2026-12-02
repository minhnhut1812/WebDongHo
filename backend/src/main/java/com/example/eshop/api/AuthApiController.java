package com.example.eshop.api;

import com.example.eshop.entity.User;
import com.example.eshop.dto.RegisterForm;
import com.example.eshop.repository.UserRepository;
import com.example.eshop.security.JwtService;
import com.example.eshop.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * =========================================================================
 * REST API: XÁC THỰC VÀ PHÂN QUYỀN (JWT AUTHENTICATION CONTROLLER)
 * Bám theo lý thuyết Spring Security + JWT trên lớp (Phần 3)
 * Cung cấp:
 * 1. POST /api/auth/login: đăng nhập trả về JWT Token và thông tin phân quyền
 * 2. GET /api/auth/me: kiểm tra thông tin tài khoản hiện tại từ Token
 * =========================================================================
 */
@RestController
@RequestMapping("/api/auth")
@CrossOrigin(originPatterns = "*")
@RequiredArgsConstructor
public class AuthApiController {

    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final UserRepository userRepository;
    private final UserService userService;

    public record LoginRequest(String username, String password) {}

    public record TokenResponse(
            String accessToken,
            String tokenType,
            long expiresIn,
            String username,
            String fullName,
            String email,
            String role,
            List<String> authorities
    ) {}

    public record UserProfileDto(
            String username,
            String fullName,
            String email,
            String role,
            List<String> authorities
    ) {}

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public void register(@Valid @RequestBody RegisterForm form) {
        if (!form.getPassword().equals(form.getConfirmPassword())) {
            throw new IllegalArgumentException("Mật khẩu xác nhận không khớp");
        }
        userService.register(form);
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody LoginRequest req) {
        try {
            Authentication auth = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(req.username(), req.password())
            );

            UserDetails userDetails = (UserDetails) auth.getPrincipal();
            String token = jwtService.generateToken(userDetails);

            List<String> authorities = userDetails.getAuthorities().stream()
                    .map(GrantedAuthority::getAuthority)
                    .toList();

            User dbUser = userRepository.findByUsername(userDetails.getUsername()).orElse(null);
            String fullName = dbUser != null ? dbUser.getFullName() : userDetails.getUsername();
            String email = dbUser != null ? dbUser.getEmail() : "";
            String role = dbUser != null && dbUser.getRole() != null ? dbUser.getRole().name() : "ROLE_CUSTOMER";

            return ResponseEntity.ok(new TokenResponse(
                    token,
                    "Bearer",
                    jwtService.getExpirationSeconds(),
                    userDetails.getUsername(),
                    fullName,
                    email,
                    role,
                    authorities
            ));
        } catch (AuthenticationException e) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("error", "Sai tài khoản, mật khẩu hoặc tài khoản đã bị khóa"));
        }
    }

    @GetMapping("/me")
    public ResponseEntity<?> getCurrentUser(@AuthenticationPrincipal UserDetails userDetails) {
        if (userDetails == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("error", "Chưa đăng nhập"));
        }

        User dbUser = userRepository.findByUsername(userDetails.getUsername()).orElse(null);
        String fullName = dbUser != null ? dbUser.getFullName() : userDetails.getUsername();
        String email = dbUser != null ? dbUser.getEmail() : "";
        String role = dbUser != null && dbUser.getRole() != null ? dbUser.getRole().name() : "ROLE_CUSTOMER";

        List<String> authorities = userDetails.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .toList();

        return ResponseEntity.ok(new UserProfileDto(
                userDetails.getUsername(),
                fullName,
                email,
                role,
                authorities
        ));
    }
}
