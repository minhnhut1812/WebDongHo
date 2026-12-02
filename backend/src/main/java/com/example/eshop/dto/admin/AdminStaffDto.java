package com.example.eshop.dto.admin;

import com.example.eshop.entity.Role;
import com.example.eshop.entity.User;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;

/**
 * =========================================================================
 * DTO: QUẢN LÝ TÀI KHOẢN NHÂN VIÊN & PHÂN QUYỀN (STAFF DTO)
 * Bám theo lý thuyết Spring Security: Role ROLE_SELLER / ROLE_ADMIN
 * =========================================================================
 */
public record AdminStaffDto(
        Long id,
        String username,
        String fullName,
        String email,
        String phone,
        String address,
        Role role,
        String roleName,
        boolean enabled,
        LocalDateTime createdAt
) {
    public static AdminStaffDto from(User u) {
        String rName = u.getRole() == Role.ROLE_SELLER ? "Quản trị viên / Nhân viên bán hàng" : "Khách hàng";
        return new AdminStaffDto(
                u.getId(),
                u.getUsername(),
                u.getFullName(),
                u.getEmail(),
                u.getPhone(),
                u.getAddress(),
                u.getRole(),
                rName,
                u.isEnabled(),
                u.getCreatedAt()
        );
    }

    public record AdminStaffRequest(
            Long id,
            @NotBlank(message = "Tên đăng nhập không được để trống")
            @Size(min = 4, max = 50, message = "Tên đăng nhập từ 4 đến 50 ký tự")
            String username,

            String password, // để trống khi sửa = giữ nguyên

            @NotBlank(message = "Họ tên không được để trống")
            String fullName,

            @Email(message = "Email không hợp lệ")
            String email,

            @NotBlank(message = "Số điện thoại không được để trống")
            @Pattern(regexp = "^[0-9]{10}$", message = "Số điện thoại phải gồm đúng 10 chữ số")
            String phone,
            String address,

            @NotNull(message = "Vui lòng chọn vai trò")
            Role role,

            boolean enabled
    ) {}
}
