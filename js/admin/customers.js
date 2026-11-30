/**
 * customers.js - Component Quản Lý Tài Khoản Khách Hàng & Lịch Sử Mua Hàng
 */

(function () {
  let customerFilterStatus = "all";
  let customerSearchQuery = "";

  function renderCustomers() {
    const tbody = document.getElementById("customers-table-body");
    const countDisplay = document.getElementById("customers-count-badge");
    if (!tbody) return;

    let customers = AdminDB.getCustomers();

    if (customerSearchQuery.trim()) {
      const q = customerSearchQuery.trim().toLowerCase();
      customers = customers.filter(c =>
        c.fullname.toLowerCase().includes(q) ||
        c.username.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q)
      );
    }

    if (customerFilterStatus !== "all") {
      customers = customers.filter(c => c.status === customerFilterStatus);
    }

    if (countDisplay) {
      countDisplay.textContent = customers.length + " khách hàng";
    }

    if (customers.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" class="text-center text-muted py-5">Không tìm thấy khách hàng nào.</td></tr>`;
      return;
    }

    tbody.innerHTML = customers.map(c => {
      return `
        <tr>
          <td><strong class="text-warning">${c.id}</strong></td>
          <td>
            <div class="fw-bold">${c.fullname}</div>
            <small class="text-muted">@${c.username}</small>
          </td>
          <td>
            <div><i class="fa fa-envelope me-1 text-muted"></i>${c.email}</div>
            <div><small><i class="fa fa-phone-alt me-1 text-muted"></i>${c.phone}</small></div>
          </td>
          <td><strong class="text-warning">${AdminDB.formatVND(c.totalSpent)}</strong></td>
          <td><span class="badge bg-dark border">${c.totalOrders} đơn</span></td>
          <td>
            <span class="badge-status ${c.status === 'active' ? 'active' : 'locked'}">
              <i class="fa ${c.status === 'active' ? 'fa-check' : 'fa-lock'}"></i>
              ${c.status === 'active' ? 'Hoạt động' : 'Đã khóa'}
            </span>
          </td>
          <td>
            <div class="action-buttons-group">
              <button class="btn-action-icon" title="Xem chi tiết & lịch sử mua" onclick="window.AdminCustomers.viewDetail('${c.id}')">
                <i class="fa fa-eye"></i>
              </button>
              <button class="btn-action-icon" title="${c.status === 'active' ? 'Khóa tài khoản' : 'Mở khóa tài khoản'}" onclick="window.AdminCustomers.toggleLock('${c.id}')">
                <i class="fa ${c.status === 'active' ? 'fa-lock-open text-warning' : 'fa-lock text-danger'}"></i>
              </button>
              <button class="btn-action-icon" title="Chỉnh sửa thông tin" onclick="window.AdminCustomers.openEditModal('${c.id}')">
                <i class="fa fa-edit"></i>
              </button>
            </div>
          </td>
        </tr>
      `;
    }).join("");
  }

  function openAddModal() {
    const form = document.getElementById("form-customer-modal");
    if (form) form.reset();
    document.getElementById("customer-modal-id").value = "";
    document.getElementById("customer-modal-title").innerHTML = '<i class="fa fa-user-plus text-warning me-2"></i>Thêm Khách Hàng Mới';

    const pwdInput = document.getElementById("customer-modal-password");
    if (pwdInput) pwdInput.value = "";
    const pwdHint = document.getElementById("customer-password-hint");
    if (pwdHint) pwdHint.classList.add("d-none");

    const modal = new bootstrap.Modal(document.getElementById("modalCustomer"));
    modal.show();
  }

  function openEditModal(id) {
    const c = AdminDB.getCustomerById(id);
    if (!c) return;

    document.getElementById("customer-modal-id").value = c.id;
    document.getElementById("customer-modal-name").value = c.fullname;
    document.getElementById("customer-modal-username").value = c.username;
    document.getElementById("customer-modal-email").value = c.email;
    document.getElementById("customer-modal-phone").value = c.phone;
    document.getElementById("customer-modal-address").value = c.address || "";
    document.getElementById("customer-modal-status").value = c.status || "active";

    const pwdInput = document.getElementById("customer-modal-password");
    if (pwdInput) pwdInput.value = "";
    const pwdHint = document.getElementById("customer-password-hint");
    if (pwdHint) pwdHint.classList.remove("d-none");

    document.getElementById("customer-modal-title").innerHTML = '<i class="fa fa-user-edit text-warning me-2"></i>Chỉnh Sửa Khách Hàng: ' + (window.AdminApp ? window.AdminApp.escapeHtml(c.fullname) : c.fullname);

    const modal = new bootstrap.Modal(document.getElementById("modalCustomer"));
    modal.show();
  }

  function toggleLock(id) {
    const c = AdminDB.toggleCustomerStatus(id);
    if (c) {
      if (window.AdminApp) {
        window.AdminApp.showToast("Tài khoản " + c.fullname + (c.status === "active" ? " đã được mở khóa." : " đã bị tạm khóa."), "info");
      }
      renderCustomers();
    }
  }

  function viewDetail(id) {
    const c = AdminDB.getCustomerById(id);
    if (!c) return;

    const customerInvoices = AdminDB.getInvoices().filter(inv =>
      inv.customerPhone === c.phone || inv.customerName.toLowerCase() === c.fullname.toLowerCase()
    );

    const invoiceRows = customerInvoices.length > 0
      ? customerInvoices.map(inv => {
          const statusBadge = window.AdminApp ? window.AdminApp.getOrderStatusBadge(inv.orderStatus, inv.orderStatusText) : inv.orderStatusText;
          return `
            <tr>
              <td><strong class="text-warning">${inv.id}</strong></td>
              <td>${inv.orderDate}</td>
              <td><strong class="text-warning">${AdminDB.formatVND(inv.total)}</strong></td>
              <td>${statusBadge}</td>
            </tr>
          `;
        }).join("")
      : `<tr><td colspan="4" class="text-center text-muted py-3">Chưa có lịch sử giao dịch</td></tr>`;

    const detailContainer = document.getElementById("customer-detail-body");
    if (detailContainer) {
      detailContainer.innerHTML = `
        <div class="row g-3 mb-4">
          <div class="col-md-6">
            <div class="p-3 rounded" style="background: rgba(255,255,255,0.03); border: 1px solid var(--admin-border-color);">
              <h6 class="text-warning mb-3"><i class="fa fa-id-card me-2"></i>Hồ sơ khách hàng</h6>
              <div><strong>Mã khách hàng:</strong> <span class="text-warning">${c.id}</span></div>
              <div><strong>Họ và tên:</strong> ${c.fullname}</div>
              <div><strong>Tên đăng nhập:</strong> @${c.username}</div>
              <div><strong>Email:</strong> ${c.email}</div>
              <div><strong>Số điện thoại:</strong> ${c.phone}</div>
              <div><strong>Địa chỉ:</strong> ${c.address || "Chưa cập nhật"}</div>
            </div>
          </div>
          <div class="col-md-6">
            <div class="p-3 rounded" style="background: rgba(255,255,255,0.03); border: 1px solid var(--admin-border-color);">
              <h6 class="text-warning mb-3"><i class="fa fa-shopping-bag me-2"></i>Thông tin tích lũy & mua hàng</h6>
              <div><strong>Tổng chi tiêu:</strong> <span class="text-warning fw-bold fs-6">${AdminDB.formatVND(c.totalSpent)}</span></div>
              <div><strong>Tổng đơn đã mua:</strong> ${c.totalOrders} đơn</div>
              <div><strong>Ngày đăng ký:</strong> ${c.registeredDate}</div>
              <div><strong>Trạng thái:</strong> <span class="badge ${c.status === 'active' ? 'bg-success' : 'bg-danger'}">${c.status === 'active' ? 'Hoạt động' : 'Đang khóa'}</span></div>
            </div>
          </div>
        </div>

        <h6 class="text-white mb-2"><i class="fa fa-receipt me-2"></i>Lịch sử mua hàng gần đây</h6>
        <div class="table-responsive">
          <table class="table table-dark table-hover mb-0">
            <thead>
              <tr>
                <th>Mã đơn</th>
                <th>Ngày đặt</th>
                <th>Tổng thanh toán</th>
                <th>Trạng thái</th>
              </tr>
            </thead>
            <tbody>${invoiceRows}</tbody>
          </table>
        </div>
      `;
    }

    const modal = new bootstrap.Modal(document.getElementById("modalCustomerDetail"));
    modal.show();
  }

  document.addEventListener("DOMContentLoaded", function () {
    const customerSearchInput = document.getElementById("customer-search-input");
    if (customerSearchInput) {
      customerSearchInput.addEventListener("input", function () {
        customerSearchQuery = this.value;
        renderCustomers();
      });
    }

    const selectCustomerStatus = document.getElementById("customer-filter-status");
    if (selectCustomerStatus) {
      selectCustomerStatus.addEventListener("change", function () {
        customerFilterStatus = this.value;
        renderCustomers();
      });
    }

    const btnOpenAddCustomer = document.getElementById("btn-open-add-customer");
    if (btnOpenAddCustomer) {
      btnOpenAddCustomer.addEventListener("click", openAddModal);
    }

    const customerForm = document.getElementById("form-customer-modal");
    if (customerForm) {
      customerForm.addEventListener("submit", function (e) {
        e.preventDefault();
        const id = document.getElementById("customer-modal-id").value;
        const fullname = document.getElementById("customer-modal-name").value.trim();
        const username = document.getElementById("customer-modal-username").value.trim();
        const pwdInput = document.getElementById("customer-modal-password");
        const password = (pwdInput && pwdInput.value.trim()) ? pwdInput.value.trim() : (id ? undefined : "123456");
        const email = document.getElementById("customer-modal-email").value.trim();
        const phone = document.getElementById("customer-modal-phone").value.trim();
        const address = document.getElementById("customer-modal-address").value.trim();
        const status = document.getElementById("customer-modal-status").value;

        const customerPayload = { fullname, username, email, phone, address, status, password };

        if (id) {
          AdminDB.updateCustomer(id, customerPayload);
          if (window.AdminApp) window.AdminApp.showToast("Cập nhật khách hàng '" + fullname + "' thành công!", "success");
        } else {
          AdminDB.addCustomer(customerPayload);
          if (window.AdminApp) window.AdminApp.showToast("Đã thêm khách hàng! Mật khẩu khởi tạo: " + password, "success");
        }

        // Đồng bộ vào kho tài khoản đăng nhập phía frontend
        try {
          const stored = localStorage.getItem("nghiepWatchDemoUsers");
          let users = stored ? JSON.parse(stored) : [];
          const idx = users.findIndex(u => u.username.toLowerCase() === username.toLowerCase());
          if (idx >= 0) {
            if (password) users[idx].password = password;
            users[idx].fullname = fullname;
            users[idx].email = email;
          } else {
            users.push({
              username,
              password: password || "123456",
              email,
              fullname,
              role: "customer",
              roleName: "Khách hàng"
            });
          }
          localStorage.setItem("nghiepWatchDemoUsers", JSON.stringify(users));
        } catch (err) {}

        const modalEl = document.getElementById("modalCustomer");
        const modalInstance = bootstrap.Modal.getInstance(modalEl);
        if (modalInstance) modalInstance.hide();

        renderCustomers();
      });
    }
  });

  window.AdminCustomers = {
    render: renderCustomers,
    openAddModal,
    openEditModal,
    toggleLock,
    viewDetail
  };

  // Tương thích ngược
  window.openAddCustomerModal = openAddModal;
  window.openEditCustomerModal = openEditModal;
  window.toggleCustomerLock = toggleLock;
  window.viewCustomerDetail = viewDetail;
})();
