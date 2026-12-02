/**
 * app.js - Trình Điều Phối Chính & Router Giao Diện Quản Trị NghiepWatch
 */

document.addEventListener("DOMContentLoaded", function () {
  let currentView = "dashboard";

  const sidebar = document.getElementById("admin-sidebar");
  const sidebarToggleBtn = document.getElementById("sidebar-toggle-btn");
  const currentViewTitle = document.getElementById("current-view-title");
  const navLinks = document.querySelectorAll(".sidebar-link[data-view]");
  const viewSections = document.querySelectorAll(".admin-view-section");
  const toastContainer = document.getElementById("admin-toast-container");

  // Khởi tạo ứng dụng
  initNavigation();
  initSidebarToggle();
  initUserPillDropdown();
  initQuickStatsBadges();
  initAdminUserInfo();
  handleHashChange();

  // Khởi tạo và kiểm tra kết nối Spring Boot Backend
  initBackendConnection();

  async function initBackendConnection() {
    const pill = document.getElementById("backend-status-pill");
    if (!window.AdminApi) return;

    if (pill) {
      pill.innerHTML = '<i class="fa fa-circle-notch fa-spin me-1"></i> Kết nối BE 8086...';
      pill.className = "badge bg-secondary";
    }

    const online = await AdminDB.syncFromBackend();
    updateBackendPill(online);

    if (online) {
      renderCurrentView();
      initQuickStatsBadges();
    }

    if (pill) {
      pill.addEventListener("click", async function () {
        pill.innerHTML = '<i class="fa fa-sync fa-spin me-1"></i> Đang kết nối lại...';
        const res = await AdminDB.syncFromBackend();
        updateBackendPill(res);
        renderCurrentView();
        initQuickStatsBadges();
        showToast(res ? "Đã kết nối và đồng bộ với Spring Boot Backend!" : "Không kết nối được Spring Boot (Port 8086). Sử dụng dữ liệu cục bộ.", res ? "success" : "warning");
      });
    }
  }

  function updateBackendPill(online) {
    const pill = document.getElementById("backend-status-pill");
    if (!pill) return;
    if (online) {
      pill.className = "badge bg-success";
      pill.innerHTML = '<i class="fa fa-link me-1"></i> Spring Boot BE: Online';
      pill.title = "Đang kết nối trực tiếp với Spring Boot API tại http://localhost:8086 (MariaDB CSDL)";
    } else {
      pill.className = "badge bg-warning text-dark";
      pill.innerHTML = '<i class="fa fa-database me-1"></i> Local Mock Mode';
      pill.title = "Chưa kết nối Spring Boot BE (Port 8086). Đang dùng dữ liệu LocalStorage. Bấm để thử lại.";
    }
  }

  window.addEventListener("hashchange", handleHashChange);

  // Nút đồng bộ / làm mới dữ liệu từ CSDL MariaDB
  const btnResetData = document.getElementById("btn-reset-db");
  if (btnResetData) {
    btnResetData.addEventListener("click", async function () {
      if (confirm("Xác nhận xóa bộ nhớ đệm và đồng bộ lại toàn bộ sản phẩm từ CSDL MariaDB eshop?")) {
        const ok = await AdminDB.resetDB();
        showToast("Đã đồng bộ lại dữ liệu từ CSDL MariaDB thành công!", "success");
        initQuickStatsBadges();
        renderCurrentView();
      }
    });
  }

  function initNavigation() {
    navLinks.forEach(link => {
      link.addEventListener("click", function (e) {
        e.preventDefault();
        const targetView = this.getAttribute("data-view");
        window.location.hash = targetView;
        if (window.innerWidth < 992 && sidebar) {
          sidebar.classList.remove("show-mobile");
        }
      });
    });
  }

  function initSidebarToggle() {
    if (sidebarToggleBtn && sidebar) {
      sidebarToggleBtn.addEventListener("click", function () {
        sidebar.classList.toggle("show-mobile");
      });
    }

    document.addEventListener("click", function (e) {
      if (window.innerWidth < 992 && sidebar && sidebar.classList.contains("show-mobile")) {
        if (!sidebar.contains(e.target) && !sidebarToggleBtn.contains(e.target)) {
          sidebar.classList.remove("show-mobile");
        }
      }
    });
  }

  function handleHashChange() {
    const hash = window.location.hash.replace("#", "") || "dashboard";
    switchView(hash);
  }

  function switchView(viewName) {
    const validViews = ["dashboard", "products", "categories", "orders", "customers", "staff", "analytics"];
    if (!validViews.includes(viewName)) {
      viewName = "dashboard";
    }
    currentView = viewName;

    navLinks.forEach(link => {
      if (link.getAttribute("data-view") === viewName) {
        link.classList.add("active");
      } else {
        link.classList.remove("active");
      }
    });

    viewSections.forEach(section => {
      if (section.id === "view-" + viewName) {
        section.classList.remove("d-none");
      } else {
        section.classList.add("d-none");
      }
    });

    const viewTitleMap = {
      dashboard: "Tổng Quan & Thống Kê",
      products: "Quản Lý Sản Phẩm",
      categories: "Quản Lý Danh Mục Đồng Hồ",
      orders: "Quản Lý Hóa Đơn & Đơn Hàng",
      customers: "Quản Lý Khách Hàng",
      staff: "Quản Lý Nhân Viên",
      analytics: "Báo Cáo & Phân Tích Chuyên Sâu"
    };
    if (currentViewTitle) {
      currentViewTitle.textContent = viewTitleMap[viewName] || "Quản Trị";
    }

    renderCurrentView();
  }

  function renderCurrentView() {
    switch (currentView) {
      case "dashboard":
        if (window.AdminDashboard) window.AdminDashboard.render();
        break;
      case "products":
        if (window.AdminProducts) window.AdminProducts.render();
        break;
      case "categories":
        if (window.AdminCategories) window.AdminCategories.render();
        break;
      case "orders":
        if (window.AdminOrders) window.AdminOrders.render();
        break;
      case "customers":
        if (window.AdminCustomers) window.AdminCustomers.render();
        break;
      case "staff":
        if (window.AdminStaff) window.AdminStaff.render();
        break;
      case "analytics":
        if (window.AdminAnalytics) window.AdminAnalytics.render();
        break;
    }
  }

  function initQuickStatsBadges() {
    const stats = AdminDB.getStats();
    const badgePendingOrders = document.getElementById("badge-pending-orders");
    const badgeLowStock = document.getElementById("badge-low-stock");
    const topbarNotifBadge = document.getElementById("topbar-notif-badge");

    if (badgePendingOrders) {
      badgePendingOrders.textContent = stats.pendingOrdersCount;
      badgePendingOrders.style.display = stats.pendingOrdersCount > 0 ? "inline-block" : "none";
    }
    if (badgeLowStock) {
      badgeLowStock.textContent = stats.lowStockCount;
      badgeLowStock.style.display = stats.lowStockCount > 0 ? "inline-block" : "none";
    }
    if (topbarNotifBadge) {
      const totalNotifs = stats.pendingOrdersCount + stats.lowStockCount;
      topbarNotifBadge.textContent = totalNotifs;
      topbarNotifBadge.style.display = totalNotifs > 0 ? "inline-block" : "none";
    }

    renderNotificationDropdown();
  }

  function renderNotificationDropdown() {
    const listEl = document.getElementById("notif-dropdown-list");
    const countEl = document.getElementById("notif-dropdown-count");
    if (!listEl) return;

    const invoices = AdminDB.getInvoices ? AdminDB.getInvoices() : [];
    const products = AdminDB.getProducts ? AdminDB.getProducts() : [];
    const pendingOrders = invoices.filter(inv => inv.orderStatus === "pending" || inv.orderStatus === "NEW");
    const lowStockProducts = products.filter(p => Number(p.stock) <= 5);

    const totalCount = pendingOrders.length + lowStockProducts.length;
    if (countEl) countEl.textContent = totalCount + " việc";

    if (totalCount === 0) {
      listEl.innerHTML = `
        <div class="text-center py-4 text-muted">
          <i class="fa fa-bell-slash fa-2x mb-2 d-block opacity-50"></i>
          <span class="small">Không có việc tồn đọng nào cần xử lý.</span>
        </div>
      `;
      return;
    }

    let html = "";

    // 1. Danh sách đơn hàng mới cần xác nhận
    if (pendingOrders.length > 0) {
      html += `<div class="px-3 py-1 text-uppercase text-muted" style="font-size: 10px; font-weight: 700; letter-spacing: 0.5px;">Đơn hàng chờ duyệt (${pendingOrders.length})</div>`;
      pendingOrders.slice(0, 5).forEach(inv => {
        html += `
          <a href="#orders" class="dropdown-item d-flex align-items-center py-2 px-3 border-bottom border-secondary border-opacity-10 text-white" onclick="setTimeout(() => window.AdminOrders && window.AdminOrders.viewDetail && window.AdminOrders.viewDetail('${inv.id}'), 150)">
            <div class="rounded-circle bg-warning bg-opacity-25 p-2 me-3 text-warning d-flex align-items-center justify-content-center" style="width: 34px; height: 34px; min-width: 34px;">
              <i class="fa fa-shopping-bag small"></i>
            </div>
            <div class="flex-grow-1 overflow-hidden">
              <div class="d-flex justify-content-between align-items-center">
                <strong class="text-warning small text-truncate">${escapeHtml(inv.id)}</strong>
                <span class="text-muted" style="font-size: 10px;">${inv.orderDate ? String(inv.orderDate).split(' ')[0] : ''}</span>
              </div>
              <div class="small text-truncate text-light">${escapeHtml(inv.customerName || 'Khách hàng')} - <span class="text-warning">${AdminDB.formatVND(inv.total)}</span></div>
            </div>
          </a>
        `;
      });
    }

    // 2. Danh sách sản phẩm tồn kho thấp
    if (lowStockProducts.length > 0) {
      html += `<div class="px-3 py-1 text-uppercase text-muted mt-2" style="font-size: 10px; font-weight: 700; letter-spacing: 0.5px;">Cảnh báo tồn kho thấp (${lowStockProducts.length})</div>`;
      lowStockProducts.slice(0, 5).forEach(p => {
        html += `
          <a href="#products" class="dropdown-item d-flex align-items-center py-2 px-3 border-bottom border-secondary border-opacity-10 text-white">
            <div class="rounded-circle bg-danger bg-opacity-25 p-2 me-3 text-danger d-flex align-items-center justify-content-center" style="width: 34px; height: 34px; min-width: 34px;">
              <i class="fa fa-exclamation-triangle small"></i>
            </div>
            <div class="flex-grow-1 overflow-hidden">
              <div class="d-flex justify-content-between align-items-center">
                <strong class="text-light small text-truncate">${escapeHtml(p.name)}</strong>
                <span class="badge bg-danger text-white ms-1" style="font-size: 10px;">Còn ${p.stock}</span>
              </div>
              <div class="text-muted" style="font-size: 11px;">Mã: ${p.sku || p.id} - ${AdminDB.formatVND(p.price)}</div>
            </div>
          </a>
        `;
      });
    }

    listEl.innerHTML = html;
  }

  function initUserPillDropdown() {
    const pill = document.getElementById("admin-user-pill-btn");
    const menu = document.getElementById("admin-user-dropdown-menu");
    if (!pill || !menu) return;

    if (typeof bootstrap !== "undefined" && bootstrap.Dropdown) {
      try { new bootstrap.Dropdown(pill); } catch (e) {}
    }

    pill.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      const isShown = menu.classList.contains("show");
      document.querySelectorAll(".dropdown-menu.show").forEach(m => {
        if (m !== menu) m.classList.remove("show");
      });
      if (isShown) {
        menu.classList.remove("show");
        pill.setAttribute("aria-expanded", "false");
      } else {
        menu.classList.add("show");
        pill.setAttribute("aria-expanded", "true");
      }
    });

    document.addEventListener("click", function (e) {
      if (!pill.contains(e.target) && !menu.contains(e.target)) {
        menu.classList.remove("show");
        pill.setAttribute("aria-expanded", "false");
      }
    });
  }

  function initAdminUserInfo() {
    let user = null;
    try {
      const raw = sessionStorage.getItem("nghiepWatchCurrentUser") ||
                  localStorage.getItem("nghiepWatchCurrentUser") ||
                  sessionStorage.getItem("nghiepwatch_auth_current_user") ||
                  localStorage.getItem("nghiepwatch_auth_current_user");
      if (raw) {
        user = JSON.parse(raw);
      } else if (window.NghiepAuth && typeof window.NghiepAuth.getCurrentUser === "function") {
        user = window.NghiepAuth.getCurrentUser();
      }
    } catch (e) {}

    const nameEl = document.getElementById("admin-topbar-fullname");
    const roleEl = document.getElementById("admin-topbar-role");
    const headerEl = document.getElementById("admin-dropdown-user-header");

    if (user) {
      const displayName = user.fullname || user.fullName || user.name || user.username || "Nhân viên";
      let displayRole = user.roleName;
      if (!displayRole) {
        const r = String(user.role || "").toUpperCase();
        if (r.includes("SELLER") || user.username === "seller1") {
          displayRole = "Nhân viên bán hàng (Seller)";
        } else if (r.includes("ADMIN") || user.username === "admin_nghiep") {
          displayRole = "Quản trị viên (Admin)";
        } else {
          displayRole = "Nhân viên hệ thống";
        }
      }

      if (nameEl) nameEl.textContent = displayName;
      if (roleEl) roleEl.textContent = displayRole;
      if (headerEl) headerEl.textContent = `TÀI KHOẢN: ${displayName.toUpperCase()}`;
    }
  }

  function switchAccount(type) {
    if (type === "seller") {
      const sellerUser = {
        username: "seller1",
        fullname: "Người Bán (seller1)",
        role: "ROLE_SELLER",
        roleName: "Nhân viên bán hàng (Seller)",
        email: "seller1@eshop.com"
      };
      sessionStorage.setItem("nghiepWatchCurrentUser", JSON.stringify(sellerUser));
      sessionStorage.setItem("nghiepwatch_auth_current_user", JSON.stringify(sellerUser));
      sessionStorage.removeItem("IS_LOGGED_OUT");
      initAdminUserInfo();
      showToast("Đã chuyển sang tài khoản: Người Bán (seller1) - ROLE_SELLER", "info");
    } else {
      const adminUser = {
        username: "admin_nghiep",
        fullname: "Nguyễn Văn Nghiệp",
        role: "ROLE_ADMIN",
        roleName: "Quản trị viên (Admin)",
        email: "admin@eshop.vn"
      };
      sessionStorage.setItem("nghiepWatchCurrentUser", JSON.stringify(adminUser));
      sessionStorage.setItem("nghiepwatch_auth_current_user", JSON.stringify(adminUser));
      sessionStorage.removeItem("IS_LOGGED_OUT");
      initAdminUserInfo();
      showToast("Đã chuyển sang tài khoản: Nguyễn Văn Nghiệp - ROLE_ADMIN", "success");
    }
    const menu = document.getElementById("admin-user-dropdown-menu");
    if (menu) menu.classList.remove("show");
  }

  function handleLogout() {
    const doLogout = () => {
      if (window.AdminApi && window.AdminApi.clearToken) {
        window.AdminApi.clearToken();
      }
      localStorage.removeItem("nghiepWatchCurrentUser");
      sessionStorage.removeItem("nghiepWatchCurrentUser");
      localStorage.removeItem("nghiepwatch_auth_current_user");
      sessionStorage.removeItem("nghiepwatch_auth_current_user");
      localStorage.removeItem("ACCESS_TOKEN");
      sessionStorage.removeItem("ACCESS_TOKEN");
      localStorage.removeItem("nghiepwatch_customer_token");
      sessionStorage.removeItem("nghiepwatch_customer_token");
      sessionStorage.setItem("IS_LOGGED_OUT", "true");

      showToast("Đã đăng xuất khỏi hệ thống quản trị.", "info");
      setTimeout(() => {
        window.location.replace("../customer/login.html");
      }, 250);
    };

    if (window.NghiepAuth && typeof window.NghiepAuth.confirmLogout === "function") {
      window.NghiepAuth.confirmLogout({
        dark: true,
        title: "Đăng xuất Quản trị",
        description: "Bạn có chắc muốn kết thúc phiên làm việc và đăng xuất khỏi trang Quản trị NghiepWatch?",
        onConfirm: doLogout
      });
    } else {
      doLogout();
    }
  }

  function showToast(message, type = "success") {
    if (!toastContainer) return;
    const toast = document.createElement("div");
    toast.className = `admin-toast toast-${type}`;

    let icon = "fa-check-circle";
    if (type === "danger") icon = "fa-exclamation-triangle";
    if (type === "info") icon = "fa-info-circle";

    toast.innerHTML = `
      <i class="fa ${icon} fs-5"></i>
      <span class="flex-grow-1">${escapeHtml(message)}</span>
      <button type="button" class="btn-close btn-close-white ms-2" style="font-size: 0.7rem;"></button>
    `;

    toast.querySelector(".btn-close").addEventListener("click", () => {
      toast.remove();
    });

    toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transform = "translateX(50px)";
      setTimeout(() => toast.remove(), 300);
    }, 3800);
  }

  function getOrderStatusBadge(status, statusText) {
    const rawStatus = String(status || "").trim().toLowerCase();
    const rawText = String(statusText || "").trim().toLowerCase();

    const STATUS_MAP = {
      pending: { class: "pending", icon: "fa-clock", text: "Chờ xác nhận" },
      new: { class: "pending", icon: "fa-clock", text: "Chờ xác nhận" },
      processing: { class: "processing", icon: "fa-box", text: "Đã thanh toán" },
      paid: { class: "processing", icon: "fa-box", text: "Đã thanh toán" },
      shipping: { class: "shipping", icon: "fa-truck", text: "Đang giao hàng" },
      completed: { class: "completed", icon: "fa-check-circle", text: "Hoàn tất đơn hàng" },
      done: { class: "completed", icon: "fa-check-circle", text: "Hoàn tất đơn hàng" },
      cancelled: { class: "cancelled", icon: "fa-times-circle", text: "Đã hủy" },
      canceled: { class: "cancelled", icon: "fa-times-circle", text: "Đã hủy" }
    };

    const info = STATUS_MAP[rawStatus] || STATUS_MAP[rawText] || STATUS_MAP.pending;
    // Nếu statusText có tiếng Việt thì dùng, nếu là mã tiếng Anh hoặc rỗng thì dùng text chuẩn tiếng Việt
    const label = (statusText && !STATUS_MAP[rawText]) ? statusText : info.text;

    return `<span class="badge-status ${info.class}"><i class="fa ${info.icon}"></i> ${label}</span>`;
  }

  function getProductStatusBadge(status, stock) {
    if (stock <= 0) {
      return `<span class="badge-status out_of_stock"><i class="fa fa-times-circle"></i> Hết hàng</span>`;
    }
    if (stock <= 3) {
      return `<span class="badge-status low_stock"><i class="fa fa-exclamation-circle"></i> Sắp hết</span>`;
    }
    return `<span class="badge-status in_stock"><i class="fa fa-check-circle"></i> Còn hàng</span>`;
  }

  function escapeHtml(str) {
    if (str === null || str === undefined) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  window.AdminApp = {
    switchView,
    renderCurrentView,
    initQuickStatsBadges,
    initAdminUserInfo,
    switchAccount,
    showToast,
    getOrderStatusBadge,
    getProductStatusBadge,
    escapeHtml,
    handleLogout,
    logout: handleLogout
  };
});
