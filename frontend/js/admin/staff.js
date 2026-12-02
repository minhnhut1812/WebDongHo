/**
 * staff.js - Component Quản Lý Đội Ngũ Nhân Viên & Phân Quyền
 */

(function () {
  let staffFilterRole = "all";
  let staffFilterStatus = "all";
  let staffSearchQuery = "";

  function renderStaff() {
    const tbody = document.getElementById("staff-table-body");
    const countDisplay = document.getElementById("staff-count-badge");
    if (!tbody) return;

    let staff = AdminDB.getStaff();

    if (staffSearchQuery.trim()) {
      const q = staffSearchQuery.trim().toLowerCase();
      staff = staff.filter(s =>
        (s.fullname || s.name || "").toLowerCase().includes(q) ||
        (s.username || "").toLowerCase().includes(q) ||
        (s.email || "").toLowerCase().includes(q) ||
        (s.phone || "").toLowerCase().includes(q) ||
        (s.address || "").toLowerCase().includes(q)
      );
    }

    if (staffFilterRole !== "all") {
      staff = staff.filter(s => s.role === staffFilterRole);
    }

    if (staffFilterStatus !== "all") {
      staff = staff.filter(s => s.status === staffFilterStatus);
    }

    if (countDisplay) {
      countDisplay.textContent = staff.length + " nhân sự";
    }

    if (staff.length === 0) {
      tbody.innerHTML = `<tr><td colspan="8" class="text-center text-muted py-5">Không tìm thấy nhân viên nào.</td></tr>`;
      return;
    }

    tbody.innerHTML = staff.map(s => {
      const roleBadge = '<span class="badge bg-warning text-dark"><i class="fa fa-user-shield me-1"></i> Quản trị / Bán hàng</span>';

      const statusBadge = (s.status === "active" || s.enabled)
        ? '<span class="badge-status active"><i class="fa fa-circle"></i> Đang hoạt động</span>'
        : '<span class="badge-status locked"><i class="fa fa-ban"></i> Đã khóa</span>';

      const displayEmail = (s.email && !s.email.endsWith("@noemail.local")) ? s.email : '<span class="text-muted">Chưa cập nhật</span>';
      const addressDisplay = s.address ? s.address : '<span class="text-muted">Chưa cập nhật</span>';
      const createdDateDisplay = s.joinedDate || (s.createdAt ? String(s.createdAt).substring(0, 10) : "2026-10-29");

      return `
        <tr>
          <td><strong class="text-warning">${s.id}</strong></td>
          <td>
            <div class="fw-bold">${s.fullname || s.name}</div>
            <small class="text-muted">@${s.username}</small>
          </td>
          <td>${roleBadge}</td>
          <td>
            <div><i class="fa fa-envelope me-1 text-muted"></i>${displayEmail}</div>
            <div><small><i class="fa fa-phone-alt me-1 text-muted"></i>${s.phone || 'Chưa có SĐT'}</small></div>
          </td>
          <td><small class="text-muted">${addressDisplay}</small></td>
          <td>${statusBadge}</td>
          <td><small class="text-muted">${createdDateDisplay}</small></td>
          <td>
            <div class="action-buttons-group">
              <button class="btn-action-icon" title="Chỉnh sửa nhân viên" onclick="window.AdminStaff.openEditModal('${s.id}')">
                <i class="fa fa-edit"></i>
              </button>
              <button class="btn-action-icon danger" title="Xóa nhân viên" onclick="window.AdminStaff.confirmDelete('${s.id}', '${(s.fullname || s.name).replace(/'/g, "\\'")}')">
                <i class="fa fa-trash"></i>
              </button>
            </div>
          </td>
        </tr>
      `;
    }).join("");
  }

  function openAddModal() {
    const form = document.getElementById("form-staff-modal");
    if (form) form.reset();
    document.getElementById("staff-modal-id").value = "";
    const userInput = document.getElementById("staff-modal-username");
    if (userInput) userInput.readOnly = false;
    document.getElementById("staff-modal-title").innerHTML = '<i class="fa fa-user-plus text-warning me-2"></i>Thêm Nhân Viên Mới';

    const pwdInput = document.getElementById("staff-modal-password");
    if (pwdInput) {
      pwdInput.required = true;
      pwdInput.value = "";
    }
    const pwdReq = document.getElementById("staff-password-required");
    if (pwdReq) pwdReq.classList.remove("d-none");
    const pwdHint = document.getElementById("staff-password-hint");
    if (pwdHint) pwdHint.classList.add("d-none");

    const modal = new bootstrap.Modal(document.getElementById("modalStaff"));
    modal.show();
  }

  function openEditModal(id) {
    const s = AdminDB.getStaffById(id);
    if (!s) return;

    document.getElementById("staff-modal-id").value = s.id;
    document.getElementById("staff-modal-name").value = s.fullname || s.name || "";
    const userInput = document.getElementById("staff-modal-username");
    if (userInput) {
      userInput.value = s.username || "";
      userInput.readOnly = true;
    }
    document.getElementById("staff-modal-role").value = s.role || "ROLE_SELLER";
    document.getElementById("staff-modal-email").value = (s.email && !s.email.endsWith("@noemail.local")) ? s.email : "";
    document.getElementById("staff-modal-phone").value = s.phone || "";
    document.getElementById("staff-modal-address").value = s.address || "";
    document.getElementById("staff-modal-status").value = (s.status === "active" || s.enabled) ? "active" : "inactive";

    const pwdInput = document.getElementById("staff-modal-password");
    if (pwdInput) {
      pwdInput.required = false;
      pwdInput.value = "";
    }
    const pwdReq = document.getElementById("staff-password-required");
    if (pwdReq) pwdReq.classList.add("d-none");
    const pwdHint = document.getElementById("staff-password-hint");
    if (pwdHint) pwdHint.classList.remove("d-none");

    document.getElementById("staff-modal-title").innerHTML = '<i class="fa fa-user-edit text-warning me-2"></i>Chỉnh Sửa Nhân Viên: ' + (window.AdminApp ? window.AdminApp.escapeHtml(s.fullname || s.name) : (s.fullname || s.name));

    const modal = new bootstrap.Modal(document.getElementById("modalStaff"));
    modal.show();
  }

  async function confirmDelete(id, name) {
    if (confirm("Bạn có chắc chắn muốn xóa nhân viên '" + name + "' khỏi hệ thống?")) {
      try {
        const res = await AdminDB.deleteStaff(id);
        if (window.AdminApp) {
          window.AdminApp.showToast(
            res && res.savedToDb
              ? "Đã xóa nhân viên '" + name + "' khỏi CSDL MariaDB!"
              : "Backend chưa chạy — chỉ xóa tạm LocalStorage!",
            res && res.savedToDb ? "success" : "warning"
          );
          window.AdminApp.initQuickStatsBadges();
        }
        renderStaff();
      } catch (err) {
        const msg = (err && err.message) ? err.message : "Không thể xóa nhân viên trong CSDL!";
        if (window.AdminApp) window.AdminApp.showToast("Lỗi xóa nhân viên: " + msg, "danger");
        else alert("Lỗi xóa nhân viên: " + msg);
      }
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    const staffSearchInput = document.getElementById("staff-search-input");
    if (staffSearchInput) {
      staffSearchInput.addEventListener("input", function () {
        staffSearchQuery = this.value;
        renderStaff();
      });
    }

    const selectStaffRole = document.getElementById("staff-filter-role");
    if (selectStaffRole) {
      selectStaffRole.addEventListener("change", function () {
        staffFilterRole = this.value;
        renderStaff();
      });
    }

    const selectStaffStatus = document.getElementById("staff-filter-status");
    if (selectStaffStatus) {
      selectStaffStatus.addEventListener("change", function () {
        staffFilterStatus = this.value;
        renderStaff();
      });
    }

    const btnOpenAddStaff = document.getElementById("btn-open-add-staff");
    if (btnOpenAddStaff) {
      btnOpenAddStaff.addEventListener("click", openAddModal);
    }

    const staffForm = document.getElementById("form-staff-modal");
    if (staffForm) {
      staffForm.addEventListener("submit", async function (e) {
        e.preventDefault();
        const submitBtn = staffForm.querySelector('button[type="submit"]');
        const id = document.getElementById("staff-modal-id").value;
        const fullname = document.getElementById("staff-modal-name").value.trim();
        const username = document.getElementById("staff-modal-username").value.trim();
        const pwdInput = document.getElementById("staff-modal-password");
        const password = pwdInput ? pwdInput.value : "";
        const role = document.getElementById("staff-modal-role").value || "ROLE_SELLER";
        const emailInput = document.getElementById("staff-modal-email");
        const email = emailInput ? emailInput.value.trim() : "";
        const phoneInput = document.getElementById("staff-modal-phone");
        const phone = phoneInput ? phoneInput.value.trim() : "";
        const address = document.getElementById("staff-modal-address").value.trim();
        const status = document.getElementById("staff-modal-status").value;

        if (!/^[0-9]{10}$/.test(phone)) {
          if (window.AdminApp) window.AdminApp.showToast("Số điện thoại nhân viên phải gồm đúng 10 chữ số!", "danger");
          if (phoneInput) phoneInput.focus();
          return;
        }
        if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          if (window.AdminApp) window.AdminApp.showToast("Định dạng email không hợp lệ!", "danger");
          if (emailInput) emailInput.focus();
          return;
        }

        const staffPayload = {
          fullname,
          name: fullname,
          username,
          password: password || undefined,
          role,
          roleName: "Quản trị viên / Bán hàng",
          email,
          phone,
          address,
          status,
          enabled: status === "active"
        };

        if (submitBtn) submitBtn.disabled = true;
        try {
          let res;
          if (id) {
            res = await AdminDB.updateStaff(id, staffPayload);
            if (window.AdminApp) {
              window.AdminApp.showToast(
                res && res.savedToDb
                  ? "Đã cập nhật nhân viên '" + fullname + "' vào CSDL MariaDB!"
                  : "Backend chưa chạy — chỉ cập nhật tạm LocalStorage!",
                res && res.savedToDb ? "success" : "warning"
              );
            }
          } else {
            res = await AdminDB.addStaff(staffPayload);
            if (window.AdminApp) {
              window.AdminApp.showToast(
                res && res.savedToDb
                  ? "Đã lưu nhân viên '" + fullname + "' vào CSDL MariaDB! Mật khẩu: " + (password || "Watch1234")
                  : "Backend chưa chạy — chỉ lưu tạm LocalStorage!",
                res && res.savedToDb ? "success" : "warning"
              );
            }
          }

          // Đồng bộ tài khoản nhân viên vào danh sách đăng nhập phía frontend
          try {
            const stored = localStorage.getItem("nghiepWatchDemoUsers");
            let users = stored ? JSON.parse(stored) : [];
            const idx = users.findIndex(u => u.username.toLowerCase() === username.toLowerCase());
            if (idx >= 0) {
              if (password) users[idx].password = password;
              users[idx].fullname = fullname;
              users[idx].email = email;
              users[idx].role = "ROLE_SELLER";
              users[idx].roleName = "Quản trị viên / Bán hàng";
            } else {
              users.push({
                username,
                password: password || "Watch1234",
                email,
                fullname,
                role: "ROLE_SELLER",
                roleName: "Quản trị viên / Bán hàng"
              });
            }
            localStorage.setItem("nghiepWatchDemoUsers", JSON.stringify(users));
          } catch (err) {}

          const modalEl = document.getElementById("modalStaff");
          const modalInstance = bootstrap.Modal.getInstance(modalEl);
          if (modalInstance) modalInstance.hide();

          renderStaff();
        } catch (err) {
          const msg = (err && err.message) ? err.message : "Không thể lưu nhân viên vào CSDL!";
          if (window.AdminApp) window.AdminApp.showToast("Lỗi lưu nhân viên: " + msg, "danger");
          else alert("Lỗi lưu nhân viên: " + msg);
        } finally {
          if (submitBtn) submitBtn.disabled = false;
        }
      });
    }
  });

  window.AdminStaff = {
    render: renderStaff,
    openAddModal,
    openEditModal,
    confirmDelete
  };

  // Tương thích ngược
  window.openAddStaffModal = openAddModal;
  window.openEditStaffModal = openEditModal;
  window.confirmDeleteStaff = confirmDelete;
})();
