/**
 * admin.js
 * Logic Điều Khiển Giao Diện Quản Trị NghiepWatch Admin Portal
 */

document.addEventListener("DOMContentLoaded", function () {
  // Biến toàn cục lưu trạng thái UI
  let currentView = "dashboard";
  let dashboardRevenueChart = null;
  let analyticsRevenueChart = null;
  let analyticsBrandChart = null;
  let analyticsStatusChart = null;

  // Lấy các phần tử DOM chính
  const sidebar = document.getElementById("admin-sidebar");
  const sidebarToggleBtn = document.getElementById("sidebar-toggle-btn");
  const currentViewTitle = document.getElementById("current-view-title");
  const navLinks = document.querySelectorAll(".sidebar-link[data-view]");
  const viewSections = document.querySelectorAll(".admin-view-section");
  const toastContainer = document.getElementById("admin-toast-container");

  // Khởi tạo ứng dụng
  initNavigation();
  initSidebarToggle();
  initQuickStatsBadges();
  initAdminUserInfo();
  handleHashChange();
  window.addEventListener("hashchange", handleHashChange);

  // Lắng nghe nút khôi phục dữ liệu mẫu
  const btnResetData = document.getElementById("btn-reset-db");
  if (btnResetData) {
    btnResetData.addEventListener("click", function () {
      if (confirm("Bạn có chắc chắn muốn khôi phục dữ liệu mẫu ban đầu? Toàn bộ thay đổi sẽ được đưa về mặc định.")) {
        AdminDB.resetDB();
        showToast("Đã khôi phục dữ liệu mẫu thành công!", "success");
        initQuickStatsBadges();
        renderCurrentView();
      }
    });
  }

  // ==========================================
  // 1. ĐIỀU HƯỚNG & CHUYỂN ĐỔI GIAO DIỆN (TABS)
  // ==========================================
  function initNavigation() {
    navLinks.forEach(link => {
      link.addEventListener("click", function (e) {
        e.preventDefault();
        const targetView = this.getAttribute("data-view");
        window.location.hash = targetView;
        // Đóng sidebar trên mobile sau khi click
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

    // Đóng sidebar khi click ngoài trên mobile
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
    const validViews = ["dashboard", "products", "orders", "customers", "staff", "analytics", "settings"];
    if (!validViews.includes(viewName)) {
      viewName = "dashboard";
    }
    currentView = viewName;

    // Cập nhật class active ở sidebar menu
    navLinks.forEach(link => {
      if (link.getAttribute("data-view") === viewName) {
        link.classList.add("active");
      } else {
        link.classList.remove("active");
      }
    });

    // Ẩn/hiện section tương ứng
    viewSections.forEach(section => {
      if (section.id === "view-" + viewName) {
        section.classList.remove("d-none");
      } else {
        section.classList.add("d-none");
      }
    });

    // Cập nhật Breadcrumbs Title
    const viewTitleMap = {
      dashboard: "Tổng Quan & Thống Kê",
      products: "Quản Lý Sản Phẩm",
      orders: "Quản Lý Hóa Đơn & Đơn Hàng",
      customers: "Quản Lý Khách Hàng",
      staff: "Quản Lý Nhân Viên",
      analytics: "Báo Cáo & Phân Tích Chuyên Sâu",
      settings: "Cài Đặt Hệ Thống"
    };
    if (currentViewTitle) {
      currentViewTitle.textContent = viewTitleMap[viewName] || "Quản Trị";
    }

    // Render dữ liệu cho view
    renderCurrentView();
  }

  function renderCurrentView() {
    switch (currentView) {
      case "dashboard":
        renderDashboard();
        break;
      case "products":
        renderProducts();
        break;
      case "orders":
        renderOrders();
        break;
      case "customers":
        renderCustomers();
        break;
      case "staff":
        renderStaff();
        break;
      case "analytics":
        renderAnalytics();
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

  // ==========================================
  // 2. VIEW: TỔNG QUAN (DASHBOARD)
  // ==========================================
  function renderDashboard() {
    const stats = AdminDB.getStats();

    // Cập nhật 4 thẻ KPI
    const kpiRevenue = document.getElementById("kpi-revenue");
    const kpiOrders = document.getElementById("kpi-orders");
    const kpiProducts = document.getElementById("kpi-products");
    const kpiUsers = document.getElementById("kpi-users");

    if (kpiRevenue) kpiRevenue.textContent = AdminDB.formatVND(stats.totalRevenue);
    if (kpiOrders) kpiOrders.textContent = stats.totalOrders + " đơn";
    if (kpiProducts) kpiProducts.textContent = stats.totalProducts + " mẫu (" + stats.totalStock + " chiếc)";
    if (kpiUsers) kpiUsers.textContent = stats.totalCustomers + " khách / " + stats.totalStaff + " NV";

    // Cập nhật bảng đơn hàng gần nhất (Recent Orders)
    const recentOrdersTbody = document.getElementById("dashboard-recent-orders");
    if (recentOrdersTbody) {
      const recentOrders = AdminDB.getInvoices().slice(0, 5);
      if (recentOrders.length === 0) {
        recentOrdersTbody.innerHTML = `<tr><td colspan="6" class="text-center text-muted py-4">Chưa có hóa đơn nào</td></tr>`;
      } else {
        recentOrdersTbody.innerHTML = recentOrders.map(inv => {
          return `
            <tr>
              <td><strong class="text-warning">${inv.id}</strong></td>
              <td>
                <div class="fw-bold">${inv.customerName}</div>
                <small class="text-muted">${inv.customerPhone}</small>
              </td>
              <td>${inv.orderDate}</td>
              <td><span class="text-warning fw-bold">${AdminDB.formatVND(inv.total)}</span></td>
              <td>${getOrderStatusBadge(inv.orderStatus, inv.orderStatusText)}</td>
              <td>
                <button class="btn-action-icon" title="Xem chi tiết" onclick="viewInvoiceDetail('${inv.id}')">
                  <i class="fa fa-eye"></i>
                </button>
              </td>
            </tr>
          `;
        }).join("");
      }
    }

    // Cập nhật danh sách cảnh báo tồn kho thấp (Low Stock Alert)
    const lowStockContainer = document.getElementById("dashboard-low-stock-list");
    if (lowStockContainer) {
      const lowStockProducts = AdminDB.getProducts().filter(p => p.stock <= 4);
      if (lowStockProducts.length === 0) {
        lowStockContainer.innerHTML = `<div class="p-3 text-center text-success"><i class="fa fa-check-circle me-1"></i> Tất cả sản phẩm đều đủ tồn kho!</div>`;
      } else {
        lowStockContainer.innerHTML = lowStockProducts.map(p => {
          return `
            <div class="d-flex align-items-center justify-content-between p-2 mb-2 rounded" style="background: rgba(255,255,255,0.03); border: 1px solid var(--admin-border-color);">
              <div class="d-flex align-items-center gap-2">
                <img src="${p.image || '../../img/dh1.png'}" class="product-thumb" alt="${p.name}" style="width:36px; height:36px;" onerror="this.onerror=null;this.src='../../img/dh1.png';">
                <div>
                  <div class="fw-bold text-white text-truncate" style="max-width: 170px;">${p.name}</div>
                  <small class="text-muted">${p.sku}</small>
                </div>
              </div>
              <div class="text-end">
                <span class="badge ${p.stock <= 0 ? 'bg-danger' : 'bg-warning text-dark'}">
                  ${p.stock <= 0 ? 'Hết hàng' : 'Còn: ' + p.stock}
                </span>
              </div>
            </div>
          `;
        }).join("");
      }
    }

    // Biểu đồ doanh thu trên Dashboard (Chart.js)
    initDashboardRevenueChart();
  }

  function initDashboardRevenueChart() {
    const canvas = document.getElementById("chart-dashboard-revenue");
    if (!canvas || typeof Chart === "undefined") return;

    if (dashboardRevenueChart) {
      dashboardRevenueChart.destroy();
    }

    const ctx = canvas.getContext("2d");
    const months = ["T1", "T2", "T3", "T4", "T5", "T6", "T7", "T8", "T9", "T10", "T11", "T12"];
    // Dữ liệu ước lượng theo các tháng (triệu VNĐ)
    const revenueData = [240, 310, 450, 520, 680, 590, 750, 890, 940, 1120, 980, 1350];

    dashboardRevenueChart = new Chart(ctx, {
      type: "line",
      data: {
        labels: months,
        datasets: [{
          label: "Doanh thu năm 2026 (Triệu VNĐ)",
          data: revenueData,
          borderColor: "#c6a15b",
          backgroundColor: "rgba(198, 161, 91, 0.15)",
          borderWidth: 2.5,
          pointBackgroundColor: "#c6a15b",
          pointRadius: 4,
          pointHoverRadius: 6,
          fill: true,
          tension: 0.35
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            labels: { color: "#d1d5db" }
          },
          tooltip: {
            callbacks: {
              label: function (context) {
                return " " + context.parsed.y.toLocaleString("vi-VN") + " Triệu VNĐ";
              }
            }
          }
        },
        scales: {
          x: {
            grid: { color: "rgba(255, 255, 255, 0.05)" },
            ticks: { color: "#9ca3af" }
          },
          y: {
            grid: { color: "rgba(255, 255, 255, 0.05)" },
            ticks: {
              color: "#9ca3af",
              callback: function (val) { return val + " tr"; }
            }
          }
        }
      }
    });
  }

  // ==========================================
  // 3. VIEW: QUẢN LÝ SẢN PHẨM (PRODUCTS)
  // ==========================================
  let productFilterBrand = "all";
  let productFilterType = "all";
  let productFilterStatus = "all";
  let productSearchQuery = "";

  function renderProducts() {
    const tbody = document.getElementById("products-table-body");
    const countDisplay = document.getElementById("products-count-badge");
    if (!tbody) return;

    let products = AdminDB.getProducts();

    // Lọc theo tìm kiếm
    if (productSearchQuery.trim()) {
      const q = productSearchQuery.trim().toLowerCase();
      products = products.filter(p =>
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q)
      );
    }

    // Lọc theo thương hiệu
    if (productFilterBrand !== "all") {
      products = products.filter(p => p.brand.toLowerCase() === productFilterBrand.toLowerCase());
    }

    // Lọc theo loại
    if (productFilterType !== "all") {
      products = products.filter(p => p.type.toLowerCase() === productFilterType.toLowerCase());
    }

    // Lọc theo trạng thái tồn kho
    if (productFilterStatus !== "all") {
      products = products.filter(p => p.status === productFilterStatus);
    }

    if (countDisplay) {
      countDisplay.textContent = products.length + " sản phẩm";
    }

    if (products.length === 0) {
      tbody.innerHTML = `<tr><td colspan="8" class="text-center text-muted py-5">Không tìm thấy sản phẩm nào phù hợp điều kiện lọc.</td></tr>`;
      return;
    }

    tbody.innerHTML = products.map(p => {
      return `
        <tr>
          <td>
            <div class="product-cell">
              <img src="${p.image || '../../img/dh1.png'}" alt="${p.name}" class="product-thumb" onerror="this.onerror=null;this.src='../../img/dh1.png';">
              <div class="product-meta">
                <div class="name">${p.name}</div>
                <div class="sku">${p.sku}</div>
              </div>
            </div>
          </td>
          <td><span class="badge bg-secondary">${p.brand}</span></td>
          <td>${p.typeName || p.type}</td>
          <td><strong class="text-warning">${AdminDB.formatVND(p.price)}</strong></td>
          <td>
            <div class="d-flex align-items-center gap-1">
              <span class="fw-bold ${p.stock <= 3 ? 'text-danger' : 'text-white'}">${p.stock}</span>
              <div class="btn-group btn-group-sm ms-2">
                <button class="btn btn-outline-secondary py-0 px-1" title="Giảm 1" onclick="quickUpdateStock('${p.id}', -1)">-</button>
                <button class="btn btn-outline-secondary py-0 px-1" title="Tăng 1" onclick="quickUpdateStock('${p.id}', 1)">+</button>
              </div>
            </div>
          </td>
          <td><span class="text-info">${p.sold || 0}</span></td>
          <td>${getProductStatusBadge(p.status, p.stock)}</td>
          <td>
            <div class="action-buttons-group">
              <button class="btn-action-icon" title="Chỉnh sửa sản phẩm" onclick="openEditProductModal('${p.id}')">
                <i class="fa fa-edit"></i>
              </button>
              <button class="btn-action-icon danger" title="Xóa sản phẩm" onclick="confirmDeleteProduct('${p.id}', '${escapeHtml(p.name)}')">
                <i class="fa fa-trash"></i>
              </button>
            </div>
          </td>
        </tr>
      `;
    }).join("");
  }

  // Khởi tạo các sự kiện lọc & tìm kiếm sản phẩm
  const productSearchInput = document.getElementById("product-search-input");
  if (productSearchInput) {
    productSearchInput.addEventListener("input", function () {
      productSearchQuery = this.value;
      renderProducts();
    });
  }

  const selectBrandFilter = document.getElementById("product-filter-brand");
  if (selectBrandFilter) {
    selectBrandFilter.addEventListener("change", function () {
      productFilterBrand = this.value;
      renderProducts();
    });
  }

  const selectTypeFilter = document.getElementById("product-filter-type");
  if (selectTypeFilter) {
    selectTypeFilter.addEventListener("change", function () {
      productFilterType = this.value;
      renderProducts();
    });
  }

  const selectStatusFilter = document.getElementById("product-filter-status");
  if (selectStatusFilter) {
    selectStatusFilter.addEventListener("change", function () {
      productFilterStatus = this.value;
      renderProducts();
    });
  }

  // Nút mở modal thêm sản phẩm mới
  const btnOpenAddProduct = document.getElementById("btn-open-add-product");
  if (btnOpenAddProduct) {
    btnOpenAddProduct.addEventListener("click", function () {
      openAddProductModal();
    });
  }

  // Form Lưu Sản Phẩm (Thêm mới hoặc Cập nhật)
  const productForm = document.getElementById("form-product-modal");
  if (productForm) {
    productForm.addEventListener("submit", function (e) {
      e.preventDefault();
      const id = document.getElementById("product-modal-id").value;
      const name = document.getElementById("product-modal-name").value.trim();
      const categoryId = Number(document.getElementById("product-modal-category").value) || 1;
      const price = Number(document.getElementById("product-modal-price").value) || 0;
      const stock = Number(document.getElementById("product-modal-stock").value) || 0;
      const image = document.getElementById("product-modal-image").value.trim() || "../../img/nghieplogo.png";
      const describe = document.getElementById("product-modal-describe").value.trim();

      const CATEGORY_NAMES = {
        1: "Đồng hồ nam", 2: "Đồng hồ nữ", 3: "Đồng hồ đôi", 4: "Đồng hồ trẻ em",
        5: "Đồng hồ thông minh", 6: "Đồng hồ thể thao", 7: "Đồng hồ cơ",
        8: "Đồng hồ pin Quartz", 9: "Đồng hồ điện tử", 10: "Đồng hồ thời trang",
        11: "Đồng hồ cao cấp", 12: "Đồng hồ dây da", 13: "Đồng hồ dây kim loại",
        14: "Đồng hồ dây silicone", 15: "Phụ kiện đồng hồ"
      };
      const categoryName = CATEGORY_NAMES[categoryId] || "Đồng hồ";

      const productPayload = {
        name,
        categoryId,
        category_id: categoryId,
        categoryName,
        typeName: categoryName,
        price,
        priceFormatted: AdminDB.formatVND(price),
        stock,
        quantity: stock,
        image,
        imageUrl: image,
        describe,
        description: describe
      };

      if (id) {
        // Cập nhật sản phẩm cũ
        AdminDB.updateProduct(id, productPayload);
        showToast("Cập nhật sản phẩm '" + name + "' thành công!", "success");
      } else {
        // Thêm sản phẩm mới
        AdminDB.addProduct(productPayload);
        showToast("Đã thêm mới sản phẩm '" + name + "'!", "success");
      }

      // Đóng modal
      const modalEl = document.getElementById("modalProduct");
      const modalInstance = bootstrap.Modal.getInstance(modalEl);
      if (modalInstance) modalInstance.hide();

      initQuickStatsBadges();
      renderProducts();
    });
  }

  // Cập nhật preview ảnh khi chọn hoặc nhập link
  const productModalImageInput = document.getElementById("product-modal-image");
  const productModalImagePreview = document.getElementById("product-modal-preview");
  const productPresetImageSelect = document.getElementById("product-preset-image");

  if (productModalImageInput && productModalImagePreview) {
    productModalImageInput.addEventListener("input", function () {
      productModalImagePreview.src = this.value || "../img/nghieplogo.png";
    });
  }
  if (productPresetImageSelect && productModalImageInput && productModalImagePreview) {
    productPresetImageSelect.addEventListener("change", function () {
      if (this.value) {
        productModalImageInput.value = this.value;
        productModalImagePreview.src = this.value;
      }
    });
  }

  // ==========================================
  // 4. VIEW: QUẢN LÝ HÓA ĐƠN & ĐƠN HÀNG (ORDERS)
  // ==========================================
  let orderFilterStatus = "all";
  let orderFilterPayment = "all";
  let orderSearchQuery = "";

  function renderOrders() {
    const tbody = document.getElementById("orders-table-body");
    const countDisplay = document.getElementById("orders-count-badge");
    if (!tbody) return;

    let invoices = AdminDB.getInvoices();

    // Lọc theo tìm kiếm
    if (orderSearchQuery.trim()) {
      const q = orderSearchQuery.trim().toLowerCase();
      invoices = invoices.filter(inv =>
        inv.id.toLowerCase().includes(q) ||
        inv.customerName.toLowerCase().includes(q) ||
        inv.customerPhone.toLowerCase().includes(q)
      );
    }

    // Lọc theo trạng thái đơn hàng
    if (orderFilterStatus !== "all") {
      invoices = invoices.filter(inv => inv.orderStatus === orderFilterStatus);
    }

    // Lọc theo phương thức thanh toán
    if (orderFilterPayment !== "all") {
      invoices = invoices.filter(inv => inv.paymentMethod.toLowerCase().includes(orderFilterPayment.toLowerCase()));
    }

    if (countDisplay) {
      countDisplay.textContent = invoices.length + " hóa đơn";
    }

    if (invoices.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" class="text-center text-muted py-5">Không tìm thấy hóa đơn nào phù hợp.</td></tr>`;
      return;
    }

    tbody.innerHTML = invoices.map(inv => {
      const itemCount = (inv.items || []).reduce((sum, item) => sum + item.quantity, 0);
      return `
        <tr>
          <td><strong class="text-warning">${inv.id}</strong></td>
          <td>
            <div class="fw-bold">${inv.customerName}</div>
            <small class="text-muted"><i class="fa fa-phone-alt me-1"></i>${inv.customerPhone}</small>
          </td>
          <td>${inv.orderDate}</td>
          <td>
            <span>${itemCount} món</span>
          </td>
          <td>
            <strong class="text-warning">${AdminDB.formatVND(inv.total)}</strong>
            <div><small class="text-muted">${inv.paymentMethod}</small></div>
          </td>
          <td>${getOrderStatusBadge(inv.orderStatus, inv.orderStatusText)}</td>
          <td>
            <div class="action-buttons-group">
              <button class="btn-action-icon" title="Xem chi tiết đơn" onclick="viewInvoiceDetail('${inv.id}')">
                <i class="fa fa-eye"></i>
              </button>
              <button class="btn-action-icon" title="In hóa đơn" onclick="printInvoice('${inv.id}')">
                <i class="fa fa-print"></i>
              </button>
              <div class="dropdown d-inline-block">
                <button class="btn-action-icon" data-bs-toggle="dropdown" title="Đổi trạng thái">
                  <i class="fa fa-exchange-alt"></i>
                </button>
                <ul class="dropdown-menu dropdown-menu-dark dropdown-menu-end shadow">
                  <li><a class="dropdown-item" href="javascript:void(0)" onclick="quickChangeOrderStatus('${inv.id}', 'pending')"><i class="fa fa-clock text-warning me-2"></i> Chờ xác nhận</a></li>
                  <li><a class="dropdown-item" href="javascript:void(0)" onclick="quickChangeOrderStatus('${inv.id}', 'processing')"><i class="fa fa-box text-primary me-2"></i> Đã duyệt / Đóng gói</a></li>
                  <li><a class="dropdown-item" href="javascript:void(0)" onclick="quickChangeOrderStatus('${inv.id}', 'shipping')"><i class="fa fa-truck text-info me-2"></i> Đang giao hàng</a></li>
                  <li><a class="dropdown-item" href="javascript:void(0)" onclick="quickChangeOrderStatus('${inv.id}', 'completed')"><i class="fa fa-check-circle text-success me-2"></i> Hoàn thành đơn</a></li>
                  <li><hr class="dropdown-divider"></li>
                  <li><a class="dropdown-item text-danger" href="javascript:void(0)" onclick="quickChangeOrderStatus('${inv.id}', 'cancelled')"><i class="fa fa-times-circle me-2"></i> Hủy đơn</a></li>
                </ul>
              </div>
            </div>
          </td>
        </tr>
      `;
    }).join("");
  }

  // Sự kiện lọc hóa đơn
  const orderSearchInput = document.getElementById("order-search-input");
  if (orderSearchInput) {
    orderSearchInput.addEventListener("input", function () {
      orderSearchQuery = this.value;
      renderOrders();
    });
  }

  const selectOrderStatus = document.getElementById("order-filter-status");
  if (selectOrderStatus) {
    selectOrderStatus.addEventListener("change", function () {
      orderFilterStatus = this.value;
      renderOrders();
    });
  }

  const selectOrderPayment = document.getElementById("order-filter-payment");
  if (selectOrderPayment) {
    selectOrderPayment.addEventListener("change", function () {
      orderFilterPayment = this.value;
      renderOrders();
    });
  }

  // Nút mở modal Tạo Hóa Đơn Tại Quầy
  const btnOpenCreateOrder = document.getElementById("btn-open-create-order");
  if (btnOpenCreateOrder) {
    btnOpenCreateOrder.addEventListener("click", function () {
      openCreateOrderModal();
    });
  }

  // Form Tạo Hóa Đơn Tại Quầy
  const createOrderForm = document.getElementById("form-create-order");
  if (createOrderForm) {
    createOrderForm.addEventListener("submit", function (e) {
      e.preventDefault();
      const customerName = document.getElementById("create-order-customer-name").value.trim();
      const customerPhone = document.getElementById("create-order-customer-phone").value.trim();
      const shippingAddress = document.getElementById("create-order-customer-address").value.trim() || "Mua trực tiếp tại cửa hàng";
      const productId = document.getElementById("create-order-product-select").value;
      const quantity = Number(document.getElementById("create-order-quantity").value) || 1;
      const paymentMethod = document.getElementById("create-order-payment-method").value;
      const orderStatus = document.getElementById("create-order-status").value;
      const notes = document.getElementById("create-order-notes").value.trim();

      const product = AdminDB.getProductById(productId);
      if (!product) {
        showToast("Vui lòng chọn sản phẩm hợp lệ!", "danger");
        return;
      }

      if (product.stock < quantity) {
        showToast("Số lượng trong kho không đủ (chỉ còn " + product.stock + " chiếc)!", "danger");
        return;
      }

      const itemTotal = product.price * quantity;

      const newInvoice = {
        customerName,
        customerPhone,
        customerEmail: "",
        shippingAddress,
        paymentMethod,
        paymentStatus: orderStatus === "completed" ? "paid" : "pending",
        orderStatus,
        orderDate: new Date().toLocaleString("vi-VN", { hour12: false }),
        notes,
        items: [
          {
            productId: product.id,
            name: product.name,
            price: product.price,
            quantity: quantity,
            image: product.image
          }
        ],
        subtotal: itemTotal,
        discount: 0,
        shippingFee: 0,
        total: itemTotal
      };

      AdminDB.addInvoice(newInvoice);

      // Trừ tồn kho & cộng số lượng đã bán
      AdminDB.updateProduct(product.id, {
        stock: product.stock - quantity,
        sold: (product.sold || 0) + quantity
      });

      showToast("Tạo hóa đơn thành công! Mã đơn: " + newInvoice.id, "success");

      // Đóng modal
      const modalEl = document.getElementById("modalCreateOrder");
      const modalInstance = bootstrap.Modal.getInstance(modalEl);
      if (modalInstance) modalInstance.hide();

      initQuickStatsBadges();
      renderOrders();
    });
  }

  // ==========================================
  // 5. VIEW: QUẢN LÝ KHÁCH HÀNG (CUSTOMERS)
  // ==========================================
  let customerFilterStatus = "all";
  let customerFilterTier = "all";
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
              <button class="btn-action-icon" title="Xem chi tiết & lịch sử mua" onclick="viewCustomerDetail('${c.id}')">
                <i class="fa fa-eye"></i>
              </button>
              <button class="btn-action-icon" title="${c.status === 'active' ? 'Khóa tài khoản' : 'Mở khóa tài khoản'}" onclick="toggleCustomerLock('${c.id}')">
                <i class="fa ${c.status === 'active' ? 'fa-lock-open text-warning' : 'fa-lock text-danger'}"></i>
              </button>
              <button class="btn-action-icon" title="Chỉnh sửa thông tin" onclick="openEditCustomerModal('${c.id}')">
                <i class="fa fa-edit"></i>
              </button>
            </div>
          </td>
        </tr>
      `;
    }).join("");
  }

  // Sự kiện lọc khách hàng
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

  // Nút mở modal thêm khách hàng
  const btnOpenAddCustomer = document.getElementById("btn-open-add-customer");
  if (btnOpenAddCustomer) {
    btnOpenAddCustomer.addEventListener("click", function () {
      openAddCustomerModal();
    });
  }

  // Form thêm / sửa khách hàng
  const customerForm = document.getElementById("form-customer-modal");
  if (customerForm) {
    customerForm.addEventListener("submit", function (e) {
      e.preventDefault();
      const id = document.getElementById("customer-modal-id").value;
      const fullname = document.getElementById("customer-modal-name").value.trim();
      const username = document.getElementById("customer-modal-username").value.trim();
      const email = document.getElementById("customer-modal-email").value.trim();
      const phone = document.getElementById("customer-modal-phone").value.trim();
      const address = document.getElementById("customer-modal-address").value.trim();
      const status = document.getElementById("customer-modal-status").value;

      const customerPayload = {
        fullname,
        username,
        email,
        phone,
        address,
        status
      };

      if (id) {
        AdminDB.updateCustomer(id, customerPayload);
        showToast("Cập nhật khách hàng '" + fullname + "' thành công!", "success");
      } else {
        AdminDB.addCustomer(customerPayload);
        showToast("Đã thêm mới tài khoản khách hàng!", "success");
      }

      // Đóng modal
      const modalEl = document.getElementById("modalCustomer");
      const modalInstance = bootstrap.Modal.getInstance(modalEl);
      if (modalInstance) modalInstance.hide();

      renderCustomers();
    });
  }

  // ==========================================
  // 6. VIEW: QUẢN LÝ NHÂN VIÊN (STAFF)
  // ==========================================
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
        s.fullname.toLowerCase().includes(q) ||
        s.username.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        s.phone.toLowerCase().includes(q)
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
            <div><i class="fa fa-envelope me-1 text-muted"></i>${s.email}</div>
            <div><small><i class="fa fa-phone-alt me-1 text-muted"></i>${s.phone || 'Chưa có SĐT'}</small></div>
          </td>
          <td><small class="text-muted">${addressDisplay}</small></td>
          <td>${statusBadge}</td>
          <td><small class="text-muted">${createdDateDisplay}</small></td>
          <td>
            <div class="action-buttons-group">
              <button class="btn-action-icon" title="Chỉnh sửa nhân viên" onclick="openEditStaffModal('${s.id}')">
                <i class="fa fa-edit"></i>
              </button>
              <button class="btn-action-icon danger" title="Xóa nhân viên" onclick="confirmDeleteStaff('${s.id}', '${escapeHtml(s.fullname || s.name)}')">
                <i class="fa fa-trash"></i>
              </button>
            </div>
          </td>
        </tr>
      `;
    }).join("");
  }

  // Sự kiện lọc nhân viên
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

  // Nút mở modal thêm nhân viên
  const btnOpenAddStaff = document.getElementById("btn-open-add-staff");
  if (btnOpenAddStaff) {
    btnOpenAddStaff.addEventListener("click", function () {
      openAddStaffModal();
    });
  }

  // Form lưu nhân viên
  const staffForm = document.getElementById("form-staff-modal");
  if (staffForm) {
    staffForm.addEventListener("submit", function (e) {
      e.preventDefault();
      const id = document.getElementById("staff-modal-id").value;
      const fullname = document.getElementById("staff-modal-name").value.trim();
      const username = document.getElementById("staff-modal-username").value.trim();
      const pwdInput = document.getElementById("staff-modal-password");
      const password = pwdInput ? pwdInput.value : "";
      const role = document.getElementById("staff-modal-role").value || "ROLE_SELLER";
      const email = document.getElementById("staff-modal-email").value.trim();
      const phone = document.getElementById("staff-modal-phone").value.trim();
      const address = document.getElementById("staff-modal-address").value.trim();
      const status = document.getElementById("staff-modal-status").value;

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

      if (id) {
        AdminDB.updateStaff(id, staffPayload);
        showToast("Cập nhật nhân viên '" + fullname + "' thành công!", "success");
      } else {
        AdminDB.addStaff(staffPayload);
        showToast("Đã thêm mới nhân sự!", "success");
      }

      // Đóng modal
      const modalEl = document.getElementById("modalStaff");
      const modalInstance = bootstrap.Modal.getInstance(modalEl);
      if (modalInstance) modalInstance.hide();

      renderStaff();
    });
  }

  // ==========================================
  // 7. VIEW: BÁO CÁO & THỐNG KÊ (ANALYTICS)
  // ==========================================
  function renderAnalytics() {
    const stats = AdminDB.getStats();

    // Cập nhật Top 5 sản phẩm bán chạy nhất
    const topProductsTbody = document.getElementById("analytics-top-products");
    if (topProductsTbody) {
      const topProducts = stats.topProducts || [];
      if (topProducts.length === 0) {
        topProductsTbody.innerHTML = `<tr><td colspan="5" class="text-center text-muted py-4">Chưa có dữ liệu bán hàng</td></tr>`;
      } else {
        topProductsTbody.innerHTML = topProducts.map((p, idx) => {
          const estRevenue = p.revenue !== undefined ? p.revenue : ((p.sold || 0) * (p.price || 0));
          const catName = p.categoryName || p.typeName || "Đồng hồ";
          return `
            <tr>
              <td><strong class="text-warning">#${idx + 1}</strong></td>
              <td>
                <div class="product-cell">
                  <img src="${p.image || '../../img/dh1.png'}" class="product-thumb" alt="${p.name}" onerror="this.onerror=null;this.src='../../img/dh1.png';">
                  <div class="product-meta">
                    <div class="name">${p.name}</div>
                    <div class="sku text-muted">${catName} | ID: ${p.id}</div>
                  </div>
                </div>
              </td>
              <td><strong class="text-white">${p.sold || 0} chiếc</strong></td>
              <td><span class="text-warning fw-bold">${AdminDB.formatVND(estRevenue)}</span></td>
              <td><span class="badge ${p.stock <= 3 ? 'bg-danger' : 'bg-success'}">Còn ${p.stock}</span></td>
            </tr>
          `;
        }).join("");
      }
    }

    // Khởi tạo các biểu đồ phân tích chuyên sâu
    initAnalyticsCharts(stats);
  }

  function initAnalyticsCharts(stats) {
    if (typeof Chart === "undefined") return;

    const invoices = AdminDB.getInvoices ? AdminDB.getInvoices() : [];
    const products = AdminDB.getProducts ? AdminDB.getProducts() : [];

    // 1. Biểu đồ Doanh thu & Số lượng đơn hàng thực tế theo tháng
    const revCanvas = document.getElementById("chart-analytics-revenue");
    if (revCanvas) {
      if (analyticsRevenueChart) analyticsRevenueChart.destroy();
      const ctx = revCanvas.getContext("2d");

      const monthlyRev = Array(12).fill(0);
      const monthlyOrders = Array(12).fill(0);

      invoices.forEach(inv => {
        if (inv.orderStatus === "cancelled") return;
        let monthIdx = -1;
        if (inv.orderDate) {
          const str = String(inv.orderDate);
          const slashMatch = str.match(/\/(\d{1,2})\//);
          const dashMatch = str.match(/\-(\d{1,2})\-/);
          if (slashMatch) {
            monthIdx = parseInt(slashMatch[1], 10) - 1;
          } else if (dashMatch) {
            monthIdx = parseInt(dashMatch[1], 10) - 1;
          }
        }
        if (monthIdx < 0 || monthIdx > 11) {
          monthIdx = 10;
        }

        const amt = Number(inv.total) || 0;
        monthlyRev[monthIdx] += (amt / 1000000);
        monthlyOrders[monthIdx] += 1;
      });

      const labels = ["T1", "T2", "T3", "T4", "T5", "T6", "T7", "T8", "T9", "T10", "T11", "T12"];
      const revData = monthlyRev.map(v => Math.round(v * 100) / 100);

      analyticsRevenueChart = new Chart(ctx, {
        data: {
          labels: labels,
          datasets: [
            {
              type: "bar",
              label: "Doanh thu thực tế (Triệu VNĐ)",
              data: revData,
              backgroundColor: "rgba(198, 161, 91, 0.8)",
              borderColor: "#c6a15b",
              borderWidth: 1,
              borderRadius: 6,
              yAxisID: "y"
            },
            {
              type: "line",
              label: "Số lượng đơn hàng (Đơn)",
              data: monthlyOrders,
              borderColor: "#34d399",
              backgroundColor: "rgba(52, 211, 153, 0.2)",
              borderWidth: 2.5,
              tension: 0.35,
              pointRadius: 4,
              pointBackgroundColor: "#34d399",
              yAxisID: "y1"
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              labels: { color: "#d1d5db", font: { weight: "600" } }
            },
            tooltip: {
              callbacks: {
                label: function (ctx) {
                  if (ctx.dataset.yAxisID === "y") {
                    return ` Doanh thu: ${ctx.parsed.y} Triệu VNĐ (${(ctx.parsed.y * 1000000).toLocaleString('vi-VN')} đ)`;
                  }
                  return ` Số đơn hàng: ${ctx.parsed.y} đơn`;
                }
              }
            }
          },
          scales: {
            x: {
              grid: { color: "rgba(255,255,255,0.05)" },
              ticks: { color: "#9ca3af" }
            },
            y: {
              type: "linear",
              position: "left",
              grid: { color: "rgba(255,255,255,0.05)" },
              ticks: {
                color: "#c6a15b",
                callback: v => v + " Tr"
              },
              title: {
                display: true,
                text: "Doanh thu (Triệu VNĐ)",
                color: "#c6a15b"
              }
            },
            y1: {
              type: "linear",
              position: "right",
              grid: { drawOnChartArea: false },
              ticks: {
                color: "#34d399",
                stepSize: 1
              },
              title: {
                display: true,
                text: "Số lượng đơn",
                color: "#34d399"
              }
            }
          }
        }
      });
    }

    // 2. Biểu đồ Tỷ trọng Doanh thu theo Danh mục sản phẩm (Category)
    const brandCanvas = document.getElementById("chart-analytics-brands");
    if (brandCanvas) {
      if (analyticsBrandChart) analyticsBrandChart.destroy();
      const ctx = brandCanvas.getContext("2d");

      const catSales = {};
      invoices.forEach(inv => {
        if (inv.orderStatus === "cancelled") return;
        (inv.items || []).forEach(item => {
          const p = products.find(prod => prod.name === item.name || prod.id === item.productId);
          const catName = (p && (p.categoryName || p.typeName)) || "Đồng hồ cơ";
          const itemTotal = (Number(item.price) || 0) * (Number(item.quantity) || 1);
          catSales[catName] = (catSales[catName] || 0) + itemTotal;
        });
      });

      if (Object.keys(catSales).length < 3) {
        products.forEach(p => {
          const catName = p.categoryName || p.typeName || "Đồng hồ cơ";
          const val = (Number(p.price) || 0) * Math.max(1, (Number(p.sold) || 1));
          catSales[catName] = (catSales[catName] || 0) + val;
        });
      }

      const sorted = Object.entries(catSales).sort((a, b) => b[1] - a[1]);
      const top5 = sorted.slice(0, 5);
      const otherTotal = sorted.slice(5).reduce((sum, item) => sum + item[1], 0);

      const catLabels = top5.map(item => item[0]);
      const catValues = top5.map(item => Math.round(item[1] / 1000000));

      if (otherTotal > 0) {
        catLabels.push("Danh mục khác");
        catValues.push(Math.round(otherTotal / 1000000));
      }

      const palette = ["#c6a15b", "#3b82f6", "#10b981", "#a855f7", "#f59e0b", "#64748b"];

      analyticsBrandChart = new Chart(ctx, {
        type: "doughnut",
        data: {
          labels: catLabels,
          datasets: [{
            data: catValues,
            backgroundColor: palette.slice(0, catLabels.length),
            borderColor: "#1f2128",
            borderWidth: 3
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              position: "bottom",
              labels: {
                color: "#d1d5db",
                boxWidth: 12,
                padding: 10,
                font: { size: 11 }
              }
            },
            tooltip: {
              callbacks: {
                label: function (ctx) {
                  const val = ctx.parsed || 0;
                  return ` ${ctx.label}: ${val} Triệu VNĐ`;
                }
              }
            }
          }
        }
      });
    }

    // 3. Biểu đồ Trạng thái đơn hàng
    const statusCanvas = document.getElementById("chart-analytics-status");
    if (statusCanvas) {
      if (analyticsStatusChart) analyticsStatusChart.destroy();
      const ctx = statusCanvas.getContext("2d");

      const statusCounts = {
        pending: invoices.filter(i => i.orderStatus === "pending" || i.orderStatus === "NEW").length,
        paid: invoices.filter(i => i.orderStatus === "processing" || i.orderStatus === "PAID").length,
        shipping: invoices.filter(i => i.orderStatus === "shipping" || i.orderStatus === "SHIPPING").length,
        completed: invoices.filter(i => i.orderStatus === "completed" || i.orderStatus === "DONE").length,
        cancelled: invoices.filter(i => i.orderStatus === "cancelled" || i.orderStatus === "CANCELLED").length
      };

      analyticsStatusChart = new Chart(ctx, {
        type: "pie",
        data: {
          labels: ["Chờ xác nhận (NEW)", "Đã thanh toán (PAID)", "Đang giao hàng", "Hoàn tất (DONE)", "Đã hủy đơn"],
          datasets: [{
            data: [
              statusCounts.pending,
              statusCounts.paid,
              statusCounts.shipping,
              statusCounts.completed,
              statusCounts.cancelled
            ],
            backgroundColor: [
              "#60a5fa",
              "#3b82f6",
              "#fbbf24",
              "#34d399",
              "#f87171"
            ],
            borderColor: "#1f2128",
            borderWidth: 3
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              position: "bottom",
              labels: { color: "#d1d5db", boxWidth: 12, padding: 10, font: { size: 11 } }
            }
          }
        }
      });
    }
  }

  // ==========================================
  // 8. CÁC HÀM TIỆN ÍCH, MODAL & TOAST
  // ==========================================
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
    const classMap = {
      pending: "pending",
      processing: "processing",
      shipping: "shipping",
      completed: "completed",
      cancelled: "cancelled"
    };
    const iconMap = {
      pending: "fa-clock",
      processing: "fa-box",
      shipping: "fa-truck",
      completed: "fa-check-circle",
      cancelled: "fa-times-circle"
    };
    const c = classMap[status] || "pending";
    const i = iconMap[status] || "fa-clock";
    return `<span class="badge-status ${c}"><i class="fa ${i}"></i> ${statusText || status}</span>`;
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
    if (!str) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  // --- WINDOW EXPORTS (ĐỂ GỌI TRỰC TIẾP TỪ ONCLICK TRONG HTML) ---

  // Sản phẩm
  window.openAddProductModal = function () {
    const form = document.getElementById("form-product-modal");
    if (form) form.reset();
    document.getElementById("product-modal-id").value = "";
    document.getElementById("product-modal-title").innerHTML = '<i class="fa fa-plus-circle text-warning me-2"></i>Thêm Sản Phẩm Mới';
    document.getElementById("product-modal-preview").src = "../../img/nghieplogo.png";
    const catSelect = document.getElementById("product-modal-category");
    if (catSelect) catSelect.value = "1";

    const modal = new bootstrap.Modal(document.getElementById("modalProduct"));
    modal.show();
  };

  window.openEditProductModal = function (id) {
    const p = AdminDB.getProductById(id);
    if (!p) return;

    document.getElementById("product-modal-id").value = p.id;
    document.getElementById("product-modal-name").value = p.name;
    const catSelect = document.getElementById("product-modal-category");
    if (catSelect) {
      catSelect.value = p.categoryId || p.category_id || (p.category ? p.category.id : "1");
    }
    document.getElementById("product-modal-price").value = p.price;
    document.getElementById("product-modal-stock").value = p.stock !== undefined ? p.stock : (p.quantity || 0);
    document.getElementById("product-modal-image").value = p.image || p.imageUrl || "";
    document.getElementById("product-modal-preview").src = p.image || p.imageUrl || "../../img/nghieplogo.png";
    document.getElementById("product-modal-describe").value = p.describe || p.description || "";

    document.getElementById("product-modal-title").innerHTML = '<i class="fa fa-edit text-warning me-2"></i>Chỉnh Sửa Sản Phẩm: ' + escapeHtml(p.name);

    const modal = new bootstrap.Modal(document.getElementById("modalProduct"));
    modal.show();
  };

  window.confirmDeleteProduct = function (id, name) {
    if (confirm("Bạn có chắc chắn muốn xóa sản phẩm '" + name + "' khỏi danh mục?")) {
      AdminDB.deleteProduct(id);
      showToast("Đã xóa sản phẩm '" + name + "'", "info");
      initQuickStatsBadges();
      renderProducts();
    }
  };

  window.quickUpdateStock = function (id, delta) {
    const p = AdminDB.getProductById(id);
    if (!p) return;
    const newStock = Math.max(0, (p.stock || 0) + delta);
    AdminDB.updateProduct(id, { stock: newStock });
    renderProducts();
    initQuickStatsBadges();
  };

  // Hóa đơn
  window.quickChangeOrderStatus = function (invoiceId, newStatus) {
    const inv = AdminDB.updateInvoiceStatus(invoiceId, newStatus);
    if (inv) {
      showToast("Cập nhật đơn " + invoiceId + " -> " + inv.orderStatusText, "success");
      initQuickStatsBadges();
      renderOrders();
      if (currentView === "dashboard") renderDashboard();
    }
  };

  window.viewInvoiceDetail = function (invoiceId) {
    const inv = AdminDB.getInvoiceById(invoiceId);
    if (!inv) return;

    const modalBody = document.getElementById("invoice-detail-body");
    if (!modalBody) return;

    const itemsHtml = (inv.items || []).map(item => {
      const lineTotal = (item.price || 0) * (item.quantity || 1);
      return `
        <tr>
          <td>
            <div class="d-flex align-items-center gap-2">
              <img src="${item.image || '../../img/dh1.png'}" class="product-thumb" style="width:36px; height:36px;" onerror="this.onerror=null;this.src='../../img/dh1.png';">
              <span>${item.name}</span>
            </div>
          </td>
          <td class="text-end">${AdminDB.formatVND(item.price)}</td>
          <td class="text-center">${item.quantity}</td>
          <td class="text-end fw-bold text-warning">${AdminDB.formatVND(lineTotal)}</td>
        </tr>
      `;
    }).join("");

    modalBody.innerHTML = `
      <div class="row g-3 mb-4">
        <div class="col-md-6">
          <div class="p-3 rounded" style="background: rgba(255,255,255,0.03); border: 1px solid var(--admin-border-color);">
            <h6 class="text-warning mb-2"><i class="fa fa-user me-2"></i>Thông tin Khách hàng</h6>
            <div><strong>Họ và tên:</strong> ${inv.customerName}</div>
            <div><strong>Số điện thoại:</strong> ${inv.customerPhone}</div>
            <div><strong>Email:</strong> ${inv.customerEmail || "Chưa cập nhật"}</div>
            <div><strong>Địa chỉ:</strong> ${inv.shippingAddress}</div>
          </div>
        </div>
        <div class="col-md-6">
          <div class="p-3 rounded" style="background: rgba(255,255,255,0.03); border: 1px solid var(--admin-border-color);">
            <h6 class="text-warning mb-2"><i class="fa fa-file-invoice me-2"></i>Thông tin Đơn hàng</h6>
            <div><strong>Mã đơn:</strong> <span class="text-warning">${inv.id}</span></div>
            <div><strong>Ngày tạo:</strong> ${inv.orderDate}</div>
            <div><strong>Phương thức thanh toán:</strong> ${inv.paymentMethod}</div>
            <div><strong>Trạng thái:</strong> ${getOrderStatusBadge(inv.orderStatus, inv.orderStatusText)}</div>
            <div><strong>Ghi chú:</strong> <em class="text-muted">${inv.notes || "Không có ghi chú"}</em></div>
          </div>
        </div>
      </div>

      <h6 class="text-white mb-2"><i class="fa fa-list me-2"></i>Danh sách Sản phẩm</h6>
      <div class="table-responsive">
        <table class="table table-dark table-hover mb-0">
          <thead>
            <tr>
              <th>Sản phẩm</th>
              <th class="text-end">Đơn giá</th>
              <th class="text-center">Số lượng</th>
              <th class="text-end">Thành tiền</th>
            </tr>
          </thead>
          <tbody>${itemsHtml}</tbody>
          <tfoot>
            <tr>
              <td colspan="3" class="text-end fw-bold">Tổng tiền hàng:</td>
              <td class="text-end fw-bold text-warning">${AdminDB.formatVND(inv.subtotal || inv.total)}</td>
            </tr>
            ${inv.discount ? `
            <tr>
              <td colspan="3" class="text-end text-success">Chiết khấu:</td>
              <td class="text-end text-success">-${AdminDB.formatVND(inv.discount)}</td>
            </tr>` : ''}
            <tr>
              <td colspan="3" class="text-end text-white fs-5 fw-bold">TỔNG THANH TOÁN:</td>
              <td class="text-end text-warning fs-5 fw-bold">${AdminDB.formatVND(inv.total)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    `;

    document.getElementById("btn-modal-print-invoice").onclick = function () {
      printInvoice(inv.id);
    };

    const modal = new bootstrap.Modal(document.getElementById("modalInvoiceDetail"));
    modal.show();
  };

  window.printInvoice = function (invoiceId) {
    const inv = AdminDB.getInvoiceById(invoiceId);
    if (!inv) return;

    const printContainer = document.getElementById("invoice-printable-area");
    if (!printContainer) return;

    const itemsHtml = (inv.items || []).map((item, idx) => {
      const lineTotal = (item.price || 0) * (item.quantity || 1);
      return `
        <tr>
          <td style="text-align:center;">${idx + 1}</td>
          <td><strong>${item.name}</strong></td>
          <td style="text-align:right;">${AdminDB.formatVND(item.price)}</td>
          <td style="text-align:center;">${item.quantity}</td>
          <td style="text-align:right; font-weight:bold;">${AdminDB.formatVND(lineTotal)}</td>
        </tr>
      `;
    }).join("");

    printContainer.innerHTML = `
      <div class="invoice-print-container">
        <div class="invoice-header">
          <div>
            <img src="../img/logo-re.png" alt="NghiepWatch" class="invoice-brand-logo" onerror="this.onerror=null;this.src='../img/nghiep.png';">
            <div style="font-size:0.8rem; color:#6b7280; margin-top:5px;">
              Hệ thống Đồng hồ Chính hãng NghiepWatch<br>
              Showroom: 123 Lê Lợi, P. Bến Nghé, Quận 1, TP. HCM<br>
              Hotline: 0901-888-999 | Website: nghiepwatch.com
            </div>
          </div>
          <div class="invoice-title">
            <h2>HÓA ĐƠN BÁN LẺ</h2>
            <p>Mã hóa đơn: <strong>${inv.id}</strong></p>
            <p>Ngày lập: ${inv.orderDate}</p>
          </div>
        </div>

        <div class="invoice-details-grid">
          <div class="invoice-box">
            <h5>Khách hàng</h5>
            <div><strong>${inv.customerName}</strong></div>
            <div>Số điện thoại: ${inv.customerPhone}</div>
            <div>Địa chỉ: ${inv.shippingAddress}</div>
          </div>
          <div class="invoice-box">
            <h5>Thanh toán & Giao nhận</h5>
            <div>Phương thức: <strong>${inv.paymentMethod}</strong></div>
            <div>Trạng thái: <strong>${inv.orderStatusText}</strong></div>
            <div>Ghi chú: ${inv.notes || "Không có"}</div>
          </div>
        </div>

        <table class="invoice-table">
          <thead>
            <tr>
              <th style="width:40px; text-align:center;">STT</th>
              <th>Tên Sản Phẩm Đồng Hồ</th>
              <th style="text-align:right; width:130px;">Đơn Giá</th>
              <th style="text-align:center; width:70px;">SL</th>
              <th style="text-align:right; width:140px;">Thành Tiền</th>
            </tr>
          </thead>
          <tbody>${itemsHtml}</tbody>
        </table>

        <div class="invoice-total-section">
          <table class="invoice-total-table">
            <tr>
              <td>Tiền hàng:</td>
              <td style="text-align:right; font-weight:bold;">${AdminDB.formatVND(inv.subtotal || inv.total)}</td>
            </tr>
            ${inv.discount ? `
            <tr>
              <td>Giảm giá:</td>
              <td style="text-align:right; color:#10b981;">-${AdminDB.formatVND(inv.discount)}</td>
            </tr>` : ''}
            <tr class="grand-total">
              <td>TỔNG CỘNG:</td>
              <td style="text-align:right;">${AdminDB.formatVND(inv.total)}</td>
            </tr>
          </table>
        </div>

        <div class="invoice-footer-note">
          <p><strong>Cảm ơn quý khách đã mua sắm tại NghiepWatch!</strong></p>
          <p>Cam kết 100% đồng hồ chính hãng - Bảo hành quốc tế 5 năm - Đổi trả miễn phí trong 15 ngày.</p>
        </div>
      </div>
    `;

    const printModal = new bootstrap.Modal(document.getElementById("modalPrintPreview"));
    printModal.show();
  };

  window.openCreateOrderModal = function () {
    const form = document.getElementById("form-create-order");
    if (form) form.reset();

    // Điền select box sản phẩm
    const productSelect = document.getElementById("create-order-product-select");
    if (productSelect) {
      const products = AdminDB.getProducts().filter(p => p.stock > 0);
      productSelect.innerHTML = products.map(p =>
        `<option value="${p.id}" data-price="${p.price}" data-stock="${p.stock}">${p.name} (${AdminDB.formatVND(p.price)} - Còn ${p.stock})</option>`
      ).join("");
    }

    const modal = new bootstrap.Modal(document.getElementById("modalCreateOrder"));
    modal.show();
  };

  // Khách hàng
  window.openAddCustomerModal = function () {
    const form = document.getElementById("form-customer-modal");
    if (form) form.reset();
    document.getElementById("customer-modal-id").value = "";
    document.getElementById("customer-modal-title").innerHTML = '<i class="fa fa-user-plus text-warning me-2"></i>Thêm Khách Hàng Mới';

    const modal = new bootstrap.Modal(document.getElementById("modalCustomer"));
    modal.show();
  };

  window.openEditCustomerModal = function (id) {
    const c = AdminDB.getCustomerById(id);
    if (!c) return;

    document.getElementById("customer-modal-id").value = c.id;
    document.getElementById("customer-modal-name").value = c.fullname;
    document.getElementById("customer-modal-username").value = c.username;
    document.getElementById("customer-modal-email").value = c.email;
    document.getElementById("customer-modal-phone").value = c.phone;
    document.getElementById("customer-modal-address").value = c.address || "";
    document.getElementById("customer-modal-status").value = c.status || "active";

    document.getElementById("customer-modal-title").innerHTML = '<i class="fa fa-user-edit text-warning me-2"></i>Chỉnh Sửa Khách Hàng: ' + escapeHtml(c.fullname);

    const modal = new bootstrap.Modal(document.getElementById("modalCustomer"));
    modal.show();
  };

  window.toggleCustomerLock = function (id) {
    const c = AdminDB.toggleCustomerStatus(id);
    if (c) {
      showToast("Tài khoản " + c.fullname + (c.status === "active" ? " đã được mở khóa." : " đã bị tạm khóa."), "info");
      renderCustomers();
    }
  };

  window.viewCustomerDetail = function (id) {
    const c = AdminDB.getCustomerById(id);
    if (!c) return;

    const customerInvoices = AdminDB.getInvoices().filter(inv =>
      inv.customerPhone === c.phone || inv.customerName.toLowerCase() === c.fullname.toLowerCase()
    );

    const invoiceRows = customerInvoices.length > 0
      ? customerInvoices.map(inv => `
          <tr>
            <td><strong class="text-warning">${inv.id}</strong></td>
            <td>${inv.orderDate}</td>
            <td><strong class="text-warning">${AdminDB.formatVND(inv.total)}</strong></td>
            <td>${getOrderStatusBadge(inv.orderStatus, inv.orderStatusText)}</td>
          </tr>
        `).join("")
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
  };

  // Nhân viên
  window.openAddStaffModal = function () {
    const form = document.getElementById("form-staff-modal");
    if (form) form.reset();
    document.getElementById("staff-modal-id").value = "";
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
  };

  window.openEditStaffModal = function (id) {
    const s = AdminDB.getStaffById(id);
    if (!s) return;

    document.getElementById("staff-modal-id").value = s.id;
    document.getElementById("staff-modal-name").value = s.fullname || s.name || "";
    document.getElementById("staff-modal-username").value = s.username || "";
    document.getElementById("staff-modal-role").value = s.role || "ROLE_SELLER";
    document.getElementById("staff-modal-email").value = s.email || "";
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

    document.getElementById("staff-modal-title").innerHTML = '<i class="fa fa-user-edit text-warning me-2"></i>Chỉnh Sửa Nhân Viên: ' + escapeHtml(s.fullname || s.name);

    const modal = new bootstrap.Modal(document.getElementById("modalStaff"));
    modal.show();
  };

  window.confirmDeleteStaff = function (id, name) {
    if (confirm("Bạn có chắc chắn muốn xóa nhân viên '" + name + "' khỏi hệ thống?")) {
      AdminDB.deleteStaff(id);
      showToast("Đã xóa nhân viên '" + name + "'", "info");
      renderStaff();
    }
  };

});

  function initAdminUserInfo() {
    const user = window.NghiepAuth ? window.NghiepAuth.getCurrentUser() : null;
    if (user) {
      const nameEl = document.getElementById("admin-topbar-fullname");
      const roleEl = document.getElementById("admin-topbar-role");
      if (nameEl) nameEl.textContent = user.fullname || user.username;
      if (roleEl) roleEl.textContent = user.roleName || (user.role === "super_admin" ? "Quản trị viên" : "Nhân viên");
    }
  }
