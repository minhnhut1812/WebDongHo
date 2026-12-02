package com.example.eshop.api.admin;

import com.example.eshop.dto.admin.AdminStaffDto;
import com.example.eshop.dto.admin.AdminStaffDto.AdminStaffRequest;
import com.example.eshop.entity.Role;
import com.example.eshop.entity.User;
import com.example.eshop.exception.NotFoundException;
import com.example.eshop.repository.UserRepository;
import com.example.eshop.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;

/**
 * =========================================================================
 * REST API: QUẢN LÝ NHÂN VIÊN & PHÂN QUYỀN (ADMIN STAFF CONTROLLER)
 * Phục vụ màn hình Quản lý Nhân sự của UI Admin NghiepWatch
 * Cung cấp: Xem danh sách nhân sự (ROLE_SELLER), Thêm mới, Sửa quyền, Xóa
 * =========================================================================
 */
@RestController
@RequestMapping("/api/admin/staff")
@CrossOrigin(originPatterns = "*")
@RequiredArgsConstructor
public class AdminStaffApiController {

    private final UserRepository userRepository;
    private final UserService userService;
    private final PasswordEncoder passwordEncoder;

    /**
     * Danh sách nhân viên và quản trị viên
     */
    @GetMapping
    @PreAuthorize("hasRole('SELLER')")
    public List<AdminStaffDto> list() {
        return userRepository.findAll().stream()
                .filter(u -> u.getRole() == Role.ROLE_SELLER)
                .map(AdminStaffDto::from)
                .toList();
    }

    /**
     * Lấy thông tin 1 nhân viên
     */
    @GetMapping("/{id}")
    @PreAuthorize("hasRole('SELLER')")
    public AdminStaffDto get(@PathVariable Long id) {
        User u = userRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy nhân viên id = " + id));
        return AdminStaffDto.from(u);
    }

    /**
     * Tạo tài khoản nhân viên mới
     */
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('SELLER')")
    @Transactional
    public AdminStaffDto create(@Valid @RequestBody AdminStaffRequest req) {
        String cleanUsername = req.username().trim();
        String cleanEmail = StringUtils.hasText(req.email()) ? req.email().trim() : (cleanUsername + "@noemail.local");
        if (!StringUtils.hasText(req.password())) {
            throw new IllegalArgumentException("Vui lòng nhập mật khẩu cho nhân viên mới");
        }
        if (userRepository.existsByUsername(cleanUsername)) {
            throw new IllegalArgumentException("Tên đăng nhập '" + cleanUsername + "' đã tồn tại");
        }
        if (userRepository.existsByEmail(cleanEmail)) {
            throw new IllegalArgumentException("Email '" + cleanEmail + "' đã được sử dụng");
        }

        User u = new User();
        u.setUsername(cleanUsername);
        u.setPassword(passwordEncoder.encode(req.password()));
        u.setFullName(req.fullName().trim());
        u.setEmail(cleanEmail);
        u.setPhone(req.phone().trim());
        u.setAddress(req.address() != null ? req.address().trim() : "");
        u.setRole(req.role() != null ? req.role() : Role.ROLE_SELLER);
        u.setEnabled(req.enabled());

        User saved = userRepository.save(u);
        return AdminStaffDto.from(saved);
    }

    /**
     * Cập nhật thông tin nhân viên
     */
    @PutMapping("/{id}")
    @PreAuthorize("hasRole('SELLER')")
    @Transactional
    public AdminStaffDto update(@PathVariable Long id, @Valid @RequestBody AdminStaffRequest req) {
        User u = userRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy nhân viên id = " + id));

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
        u.setRole(req.role() != null ? req.role() : Role.ROLE_SELLER);
        u.setEnabled(req.enabled());

        if (StringUtils.hasText(req.password())) {
            u.setPassword(passwordEncoder.encode(req.password()));
        }

        User saved = userRepository.save(u);
        return AdminStaffDto.from(saved);
    }

    /**
     * Xóa nhân viên (không cho phép tự xóa chính mình)
     */
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasRole('SELLER')")
    public void delete(@PathVariable Long id, Principal principal) {
        userService.delete(id, principal != null ? principal.getName() : "");
    }
}
