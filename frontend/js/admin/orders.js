/**
 * orders.js - Component Quản Lý Hóa Đơn, Đơn Hàng & In Hóa Đơn Bán Lẻ
 */

(function () {
  let orderFilterStatus = "all";
  let orderFilterPayment = "all";
  let orderSearchQuery = "";
  let orderSortBy = "date_desc";

  function parseOrderTimestamp(inv) {
    if (!inv) return 0;
    if (inv.orderDateRaw) {
      const t = Date.parse(inv.orderDateRaw);
      if (!isNaN(t)) return t;
    }
    const str = String(inv.orderDate || "").trim();
    if (!str) return 0;
    // Định dạng tiếng Việt: "HH:mm:ss DD/MM/YYYY" hoặc "DD/MM/YYYY, HH:mm:ss" hoặc "DD/MM/YYYY"
    const dmy = str.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    if (dmy) {
      const hms = str.match(/(\d{1,2}):(\d{2})(?::(\d{2}))?/);
      const hr = hms ? parseInt(hms[1], 10) : 0;
      const min = hms ? parseInt(hms[2], 10) : 0;
      const sec = hms && hms[3] ? parseInt(hms[3], 10) : 0;
      return new Date(parseInt(dmy[3], 10), parseInt(dmy[2], 10) - 1, parseInt(dmy[1], 10), hr, min, sec).getTime();
    }
    const t = Date.parse(str);
    return isNaN(t) ? 0 : t;
  }

  function renderOrders() {
    const tbody = document.getElementById("orders-table-body");
    const countDisplay = document.getElementById("orders-count-badge");
    if (!tbody) return;

    let invoices = AdminDB.getInvoices();

    if (orderSearchQuery.trim()) {
      const q = orderSearchQuery.trim().toLowerCase();
      invoices = invoices.filter(inv =>
        inv.id.toLowerCase().includes(q) ||
        inv.customerName.toLowerCase().includes(q) ||
        inv.customerPhone.toLowerCase().includes(q)
      );
    }

    if (orderFilterStatus !== "all") {
      const filterKey = orderFilterStatus.toLowerCase();
      const matchMap = {
        pending: ["pending", "new"],
        processing: ["processing", "paid"],
        shipping: ["shipping"],
        completed: ["completed", "done"],
        cancelled: ["cancelled", "canceled"]
      };
      const allowed = matchMap[filterKey] || [filterKey];
      invoices = invoices.filter(inv => {
        const s = String(inv.orderStatus || "").toLowerCase();
        return allowed.includes(s);
      });
    }

    if (orderFilterPayment !== "all") {
      invoices = invoices.filter(inv => inv.paymentMethod.toLowerCase().includes(orderFilterPayment.toLowerCase()));
    }

    // Sắp xếp hóa đơn theo Ngày đặt hoặc Tổng tiền
    invoices = [...invoices];
    if (orderSortBy === "date_desc") {
      invoices.sort((a, b) => parseOrderTimestamp(b) - parseOrderTimestamp(a));
    } else if (orderSortBy === "date_asc") {
      invoices.sort((a, b) => parseOrderTimestamp(a) - parseOrderTimestamp(b));
    } else if (orderSortBy === "total_desc") {
      invoices.sort((a, b) => (Number(b.total) || 0) - (Number(a.total) || 0));
    } else if (orderSortBy === "total_asc") {
      invoices.sort((a, b) => (Number(a.total) || 0) - (Number(b.total) || 0));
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
      const statusBadge = window.AdminApp ? window.AdminApp.getOrderStatusBadge(inv.orderStatus, inv.orderStatusText) : inv.orderStatusText;
      const curStatus = String(inv.orderStatus || "pending").toLowerCase();
      const isFinal = curStatus === "completed" || curStatus === "done" || curStatus === "cancelled" || curStatus === "canceled";

      let statusControlHtml = "";
      if (isFinal) {
        const lockReason = (curStatus === "completed" || curStatus === "done")
          ? "Đơn đã hoàn tất — không thể thay đổi hay hủy"
          : "Đơn đã hủy — không thể thay đổi trạng thái";
        statusControlHtml = `
          <button class="btn-action-icon" type="button" disabled style="opacity: 0.35; cursor: not-allowed;" title="${lockReason}">
            <i class="fa fa-lock"></i>
          </button>
        `;
      } else {
        const options = [];
        if (curStatus === "pending" || curStatus === "new") {
          options.push(`<li><a class="dropdown-item" href="javascript:void(0)" onclick="window.AdminOrders.quickChangeStatus('${inv.id}', 'processing')"><i class="fa fa-box text-primary me-2"></i> Đã thanh toán (PAID)</a></li>`);
          options.push(`<li><a class="dropdown-item" href="javascript:void(0)" onclick="window.AdminOrders.quickChangeStatus('${inv.id}', 'shipping')"><i class="fa fa-truck text-info me-2"></i> Đang giao hàng (SHIPPING)</a></li>`);
          options.push(`<li><a class="dropdown-item" href="javascript:void(0)" onclick="window.AdminOrders.quickChangeStatus('${inv.id}', 'completed')"><i class="fa fa-check-circle text-success me-2"></i> Hoàn tất đơn hàng (DONE)</a></li>`);
          options.push(`<li><hr class="dropdown-divider"></li>`);
          options.push(`<li><a class="dropdown-item text-danger" href="javascript:void(0)" onclick="window.AdminOrders.quickChangeStatus('${inv.id}', 'cancelled')"><i class="fa fa-times-circle me-2"></i> Hủy đơn (CANCELLED)</a></li>`);
        } else if (curStatus === "processing" || curStatus === "paid") {
          options.push(`<li><a class="dropdown-item" href="javascript:void(0)" onclick="window.AdminOrders.quickChangeStatus('${inv.id}', 'shipping')"><i class="fa fa-truck text-info me-2"></i> Đang giao hàng (SHIPPING)</a></li>`);
          options.push(`<li><a class="dropdown-item" href="javascript:void(0)" onclick="window.AdminOrders.quickChangeStatus('${inv.id}', 'completed')"><i class="fa fa-check-circle text-success me-2"></i> Hoàn tất đơn hàng (DONE)</a></li>`);
          options.push(`<li><hr class="dropdown-divider"></li>`);
          options.push(`<li><a class="dropdown-item text-danger" href="javascript:void(0)" onclick="window.AdminOrders.quickChangeStatus('${inv.id}', 'cancelled')"><i class="fa fa-times-circle me-2"></i> Hủy đơn (CANCELLED)</a></li>`);
        } else if (curStatus === "shipping") {
          options.push(`<li><a class="dropdown-item" href="javascript:void(0)" onclick="window.AdminOrders.quickChangeStatus('${inv.id}', 'completed')"><i class="fa fa-check-circle text-success me-2"></i> Hoàn tất đơn hàng (DONE)</a></li>`);
        }

        statusControlHtml = `
          <div class="dropup d-inline-block">
            <button class="btn-action-icon" type="button" data-bs-toggle="dropdown" aria-expanded="false" title="Đổi trạng thái">
              <i class="fa fa-exchange-alt"></i>
            </button>
            <ul class="dropdown-menu dropdown-menu-dark dropdown-menu-end shadow">
              ${options.join("")}
            </ul>
          </div>
        `;
      }

      return `
        <tr>
          <td><strong class="text-warning">${inv.id}</strong></td>
          <td>
            <div class="fw-bold">${inv.customerName}</div>
            <small class="text-muted"><i class="fa fa-phone-alt me-1"></i>${inv.customerPhone}</small>
          </td>
          <td>${inv.orderDate}</td>
          <td><span>${itemCount} món</span></td>
          <td>
            <strong class="text-warning">${AdminDB.formatVND(inv.total)}</strong>
            <div><small class="text-muted">${inv.paymentMethod}</small></div>
          </td>
          <td>${statusBadge}</td>
          <td>
            <div class="action-buttons-group">
              <button class="btn-action-icon" title="Xem chi tiết đơn" onclick="window.AdminOrders.viewInvoiceDetail('${inv.id}')">
                <i class="fa fa-eye"></i>
              </button>
              <button class="btn-action-icon" title="In hóa đơn" onclick="window.AdminOrders.printInvoice('${inv.id}')">
                <i class="fa fa-print"></i>
              </button>
              ${statusControlHtml}
            </div>
          </td>
        </tr>
      `;
    }).join("");

    // Khởi tạo Bootstrap Dropdown với strategy: 'fixed' để luôn nổi ra ngoài bảng, không bao giờ bị scroll
    setTimeout(() => {
      tbody.querySelectorAll("[data-bs-toggle='dropdown']").forEach(btn => {
        new bootstrap.Dropdown(btn, {
          popperConfig: function (defaultBsPopperConfig) {
            return {
              ...(defaultBsPopperConfig || {}),
              strategy: 'fixed'
            };
          }
        });
      });
    }, 30);
  }

  async function quickChangeStatus(invoiceId, newStatus) {
    if (newStatus === "cancelled") {
      if (!confirm(`Xác nhận hủy đơn hàng ${invoiceId}?\nHệ thống sẽ hoàn lại tồn kho cho các sản phẩm trong đơn và không thể khôi phục sau khi hủy.`)) {
        return;
      }
    }
    try {
      const inv = await AdminDB.updateInvoiceStatus(invoiceId, newStatus);
      if (inv) {
        if (window.AdminApp) {
          window.AdminApp.showToast("Cập nhật đơn " + invoiceId + " -> " + inv.orderStatusText, "success");
          window.AdminApp.initQuickStatsBadges();
        }
        renderOrders();
        if (window.AdminDashboard) window.AdminDashboard.render();
      }
    } catch (err) {
      if (window.AdminApp) {
        window.AdminApp.showToast(err.message || "Không thể cập nhật trạng thái đơn hàng!", "danger");
      }
    }
  }

  function viewInvoiceDetail(invoiceId) {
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

    const statusBadge = window.AdminApp ? window.AdminApp.getOrderStatusBadge(inv.orderStatus, inv.orderStatusText) : inv.orderStatusText;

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
            <div><strong>Trạng thái:</strong> ${statusBadge}</div>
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
  }

  function printInvoice(invoiceId) {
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
            <img src="../../img/logo-re.png" alt="NghiepWatch" class="invoice-brand-logo" onerror="this.onerror=null;this.src='../../img/nghiep.png';">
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
  }

  // =========================================================================
  // QUẢN LÝ TẠO HÓA ĐƠN BÁN LẺ TẠI QUẦY (HỖ TRỢ TÌM KIẾM & NHIỀU SẢN PHẨM)
  // =========================================================================
  let currentOrderItems = [];

  function renderCreateOrderProductSelect(filterQuery = "") {
    const productSelect = document.getElementById("create-order-product-select");
    const countHint = document.getElementById("create-order-product-count-hint");
    if (!productSelect) return;

    let products = AdminDB.getProducts().filter(p => p.stock > 0);
    if (countHint) {
      countHint.textContent = `Kho hàng: ${products.length} sản phẩm khả dụng`;
    }

    if (filterQuery && filterQuery.trim()) {
      const q = filterQuery.toLowerCase().trim();
      products = products.filter(p =>
        (p.name && p.name.toLowerCase().includes(q)) ||
        (p.sku && p.sku.toLowerCase().includes(q)) ||
        (p.brand && p.brand.toLowerCase().includes(q)) ||
        (p.category && p.category.toLowerCase().includes(q))
      );
    }

    if (products.length === 0) {
      productSelect.innerHTML = `<option value="" disabled class="text-muted">Không tìm thấy sản phẩm phù hợp</option>`;
      return;
    }

    productSelect.innerHTML = products.map((p, idx) =>
      `<option value="${p.id}" ${idx === 0 ? "selected" : ""} data-price="${p.price}" data-stock="${p.stock}">
        ${p.name} — [${AdminDB.formatVND(p.price)}] — Còn ${p.stock} chiếc
      </option>`
    ).join("");
  }

  function renderSelectedOrderItems() {
    const tbody = document.getElementById("create-order-items-tbody");
    const countSpan = document.getElementById("create-order-selected-count");
    const grandTotalSpan = document.getElementById("create-order-grand-total");
    if (!tbody) return;

    if (currentOrderItems.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="6" class="text-center text-muted py-4">
            <i class="fa fa-box-open fa-2x mb-2 d-block opacity-50"></i>
            Chưa có sản phẩm nào trong đơn hàng. Vui lòng chọn và nhấn "Thêm" ở trên.
          </td>
        </tr>
      `;
      if (countSpan) countSpan.textContent = "0";
      if (grandTotalSpan) grandTotalSpan.textContent = "0 VNĐ";
      return;
    }

    let totalAmount = 0;
    let totalItems = 0;

    tbody.innerHTML = currentOrderItems.map((item, index) => {
      const lineTotal = item.price * item.quantity;
      totalAmount += lineTotal;
      totalItems += item.quantity;

      return `
        <tr>
          <td class="text-center text-muted">${index + 1}</td>
          <td>
            <div class="d-flex align-items-center gap-2">
              <img src="${item.image || '../../img/dh1.png'}" class="rounded" style="width:32px; height:32px; object-fit:cover; border:1px solid rgba(255,255,255,0.1);" onerror="this.onerror=null;this.src='../../img/dh1.png';">
              <div>
                <div class="fw-bold text-white text-truncate" style="max-width: 220px;">${item.name}</div>
                <small class="text-muted">Kho còn: ${item.stock}</small>
              </div>
            </div>
          </td>
          <td class="text-end text-warning">${AdminDB.formatVND(item.price)}</td>
          <td class="text-center">
            <div class="input-group input-group-sm justify-content-center" style="max-width: 105px; margin: 0 auto;">
              <button class="btn btn-outline-secondary px-2" type="button" onclick="window.AdminOrders.changeItemQuantity(${index}, -1)">-</button>
              <input type="number" class="form-control form-control-sm text-center bg-dark text-white border-secondary px-1" value="${item.quantity}" min="1" max="${item.stock}" onchange="window.AdminOrders.setItemQuantity(${index}, this.value)">
              <button class="btn btn-outline-secondary px-2" type="button" onclick="window.AdminOrders.changeItemQuantity(${index}, 1)">+</button>
            </div>
          </td>
          <td class="text-end fw-bold text-warning">${AdminDB.formatVND(lineTotal)}</td>
          <td class="text-center">
            <button type="button" class="btn btn-sm btn-outline-danger p-1" style="line-height:1; width:26px; height:26px;" onclick="window.AdminOrders.removeOrderItem(${index})" title="Xóa món này">
              <i class="fa fa-times"></i>
            </button>
          </td>
        </tr>
      `;
    }).join("");

    if (countSpan) countSpan.textContent = totalItems;
    if (grandTotalSpan) grandTotalSpan.textContent = AdminDB.formatVND(totalAmount);
  }

  function addProductToCurrentOrder() {
    const productSelect = document.getElementById("create-order-product-select");
    const qtyInput = document.getElementById("create-order-item-qty");
    if (!productSelect || !productSelect.value) {
      if (window.AdminApp) window.AdminApp.showToast("Vui lòng chọn một sản phẩm từ danh sách!", "warning");
      return;
    }

    const productId = productSelect.value;
    const qtyToAdd = Math.max(1, Number(qtyInput ? qtyInput.value : 1) || 1);
    const product = AdminDB.getProductById(productId);
    if (!product) return;

    const existingIndex = currentOrderItems.findIndex(item => item.productId === product.id);
    const currentQty = existingIndex >= 0 ? currentOrderItems[existingIndex].quantity : 0;

    if (currentQty + qtyToAdd > product.stock) {
      if (window.AdminApp) {
        window.AdminApp.showToast(`Sản phẩm "${product.name}" chỉ còn tồn kho ${product.stock} chiếc (đã chọn ${currentQty})!`, "danger");
      }
      return;
    }

    if (existingIndex >= 0) {
      currentOrderItems[existingIndex].quantity += qtyToAdd;
    } else {
      currentOrderItems.push({
        productId: product.id,
        backendProductId: product.backendId || (function(id) { const m = String(id).match(/\d+/); return m ? Number(m[0]) : 1; })(product.id),
        name: product.name,
        price: product.price,
        stock: product.stock,
        image: product.image,
        quantity: qtyToAdd
      });
    }

    if (qtyInput) qtyInput.value = "1";
    renderSelectedOrderItems();
    if (window.AdminApp) {
      window.AdminApp.showToast(`Đã thêm ${qtyToAdd}x "${product.name}" vào đơn!`, "success");
    }
  }

  function changeItemQuantity(index, delta) {
    if (!currentOrderItems[index]) return;
    const newQty = currentOrderItems[index].quantity + delta;
    if (newQty <= 0) {
      removeOrderItem(index);
      return;
    }
    if (newQty > currentOrderItems[index].stock) {
      if (window.AdminApp) window.AdminApp.showToast(`Trong kho chỉ còn ${currentOrderItems[index].stock} chiếc!`, "danger");
      return;
    }
    currentOrderItems[index].quantity = newQty;
    renderSelectedOrderItems();
  }

  function setItemQuantity(index, value) {
    if (!currentOrderItems[index]) return;
    let qty = Number(value) || 1;
    if (qty <= 0) {
      removeOrderItem(index);
      return;
    }
    if (qty > currentOrderItems[index].stock) {
      if (window.AdminApp) window.AdminApp.showToast(`Trong kho chỉ còn ${currentOrderItems[index].stock} chiếc!`, "danger");
      qty = currentOrderItems[index].stock;
    }
    currentOrderItems[index].quantity = qty;
    renderSelectedOrderItems();
  }

  function removeOrderItem(index) {
    if (index >= 0 && index < currentOrderItems.length) {
      currentOrderItems.splice(index, 1);
      renderSelectedOrderItems();
    }
  }

  function getKnownPhoneContacts() {
    const map = new Map();
    const norm = p => String(p || "").replace(/[^0-9]/g, "");

    // 1. Ưu tiên khách hàng đã có tài khoản trong CSDL
    (AdminDB.getCustomers ? AdminDB.getCustomers() : []).forEach(c => {
      const p = norm(c.phone);
      if (p.length === 10 && !map.has(p)) {
        map.set(p, {
          phone: p,
          name: (c.fullname || c.name || c.username || "").trim(),
          username: c.username || "",
          address: (c.address || "").trim(),
          isAccount: true
        });
      }
    });

    // 2. Bổ sung thêm khách lẻ từng mua hóa đơn trước đó
    (AdminDB.getInvoices ? AdminDB.getInvoices() : []).forEach(inv => {
      const p = norm(inv.customerPhone);
      if (p.length === 10 && !map.has(p)) {
        map.set(p, {
          phone: p,
          name: (inv.customerName || "").trim(),
          username: "",
          address: (inv.shippingAddress || "").trim(),
          isAccount: false
        });
      }
    });

    return Array.from(map.values());
  }

  function populatePhoneDatalist() {
    const dl = document.getElementById("create-order-phone-datalist");
    if (!dl) return;
    const contacts = getKnownPhoneContacts();
    dl.innerHTML = contacts.map(c => {
      const tag = c.isAccount ? ` (@${c.username})` : " (Khách từng mua)";
      return `<option value="${c.phone}">${c.name}${tag}</option>`;
    }).join("");
  }

  function applyPhoneSuggestion(phone) {
    const contacts = getKnownPhoneContacts();
    const matched = contacts.find(c => c.phone === String(phone || "").replace(/[^0-9]/g, ""));
    if (!matched) return;

    const phoneInput = document.getElementById("create-order-customer-phone");
    const nameInput = document.getElementById("create-order-customer-name");
    const addrInput = document.getElementById("create-order-customer-address");

    if (phoneInput) phoneInput.value = matched.phone;
    if (nameInput && matched.name) nameInput.value = matched.name;
    if (addrInput && matched.address) addrInput.value = matched.address;

    updatePhoneMatchHint();
  }

  function updatePhoneMatchHint() {
    const hintBox = document.getElementById("create-order-phone-hint");
    const phoneInput = document.getElementById("create-order-customer-phone");
    const nameInput = document.getElementById("create-order-customer-name");
    if (!hintBox || !phoneInput) return;

    const phone = phoneInput.value.replace(/[^0-9]/g, "");
    const enteredName = nameInput ? nameInput.value.trim() : "";

    if (phone.length < 3) {
      hintBox.className = "mb-3 d-none";
      hintBox.innerHTML = "";
      return;
    }

    const contacts = getKnownPhoneContacts();
    const esc = s => (window.AdminApp && window.AdminApp.escapeHtml) ? window.AdminApp.escapeHtml(s) : String(s || "");

    // Nếu chưa đủ 10 số -> hiển thị gợi ý các SĐT khớp
    if (phone.length < 10) {
      const partial = contacts.filter(c => c.phone.includes(phone)).slice(0, 5);
      if (partial.length === 0) {
        hintBox.className = "mb-3 d-none";
        hintBox.innerHTML = "";
        return;
      }
      hintBox.className = "mb-3 p-2 px-3 rounded";
      hintBox.style.cssText = "font-size: 0.82rem; background: rgba(255,255,255,0.04); border: 1px solid var(--admin-border-color);";
      hintBox.innerHTML = `
        <div class="text-muted mb-1"><i class="fa fa-lightbulb text-warning me-1"></i>Gợi ý SĐT đã có trong dữ liệu (nhấn để điền nhanh):</div>
        <div class="d-flex flex-wrap gap-2">
          ${partial.map(c => `
            <button type="button" class="btn btn-sm btn-outline-warning py-0 px-2" style="font-size: 0.78rem;" onclick="window.AdminOrders.applyPhoneSuggestion('${c.phone}')">
              <strong>${c.phone}</strong> — ${esc(c.name)}${c.isAccount ? ` (@${esc(c.username)})` : ""}
            </button>
          `).join("")}
        </div>
      `;
      return;
    }

    // Đủ 10 số -> kiểm tra khớp chính xác
    const matched = contacts.find(c => c.phone === phone);
    if (!matched) {
      hintBox.className = "mb-3 p-2 px-3 rounded text-muted";
      hintBox.style.cssText = "font-size: 0.82rem; background: rgba(255,255,255,0.03); border: 1px dashed var(--admin-border-color);";
      hintBox.innerHTML = `<i class="fa fa-info-circle me-1"></i>SĐT <strong>${phone}</strong> chưa có trong hệ thống (khách hàng mới).`;
      return;
    }

    const sourceLabel = matched.isAccount
      ? `tài khoản khách hàng <strong>${esc(matched.name)}</strong> (@${esc(matched.username)})`
      : `khách từng mua <strong>${esc(matched.name)}</strong>`;

    const isDifferentName = enteredName && matched.name && enteredName.toLowerCase() !== matched.name.toLowerCase();

    if (isDifferentName) {
      hintBox.className = "mb-3 p-2 px-3 rounded";
      hintBox.style.cssText = "font-size: 0.82rem; background: rgba(245, 158, 11, 0.12); border: 1px solid rgba(245, 158, 11, 0.45); color: #fde68a;";
      hintBox.innerHTML = `
        <div class="d-flex justify-content-between align-items-start gap-2 flex-wrap">
          <div>
            <i class="fa fa-exclamation-triangle text-warning me-1"></i>
            <strong>Xác nhận SĐT đã tồn tại:</strong> SĐT <strong>${phone}</strong> thuộc ${sourceLabel}.
            <div class="small mt-1 text-light opacity-75">Nếu là <strong>người thân nhận dùm</strong>, bạn vẫn giữ tên khác và xuất hóa đơn bình thường. Nếu nhập nhầm SĐT, vui lòng kiểm tra lại.</div>
          </div>
          <button type="button" class="btn btn-sm btn-warning text-dark fw-bold py-0 px-2" style="font-size: 0.76rem;" onclick="window.AdminOrders.applyPhoneSuggestion('${matched.phone}')">
            Dùng tên "${esc(matched.name)}"
          </button>
        </div>
      `;
    } else {
      hintBox.className = "mb-3 p-2 px-3 rounded";
      hintBox.style.cssText = "font-size: 0.82rem; background: rgba(16, 185, 129, 0.12); border: 1px solid rgba(16, 185, 129, 0.4); color: #a7f3d0;";
      hintBox.innerHTML = `
        <div class="d-flex justify-content-between align-items-center gap-2 flex-wrap">
          <div>
            <i class="fa fa-check-circle text-success me-1"></i>
            <strong>SĐT đã tồn tại:</strong> thuộc ${sourceLabel}${matched.isAccount ? " (đơn sẽ tự liên kết vào tài khoản này)." : "."}
          </div>
          ${(!enteredName || !(document.getElementById("create-order-customer-address")?.value.trim())) ? `
            <button type="button" class="btn btn-sm btn-outline-success py-0 px-2" style="font-size: 0.76rem;" onclick="window.AdminOrders.applyPhoneSuggestion('${matched.phone}')">
              Điền nhanh tên &amp; địa chỉ
            </button>
          ` : ""}
        </div>
      `;
    }
  }

  function openCreateModal() {
    const form = document.getElementById("form-create-order");
    if (form) form.reset();

    currentOrderItems = [];
    const searchInput = document.getElementById("create-order-search-product");
    if (searchInput) searchInput.value = "";
    const qtyInput = document.getElementById("create-order-item-qty");
    if (qtyInput) qtyInput.value = "1";

    populatePhoneDatalist();
    updatePhoneMatchHint();
    renderCreateOrderProductSelect("");
    renderSelectedOrderItems();

    const modal = new bootstrap.Modal(document.getElementById("modalCreateOrder"));
    modal.show();
  }

  document.addEventListener("DOMContentLoaded", function () {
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

    const selectOrderSort = document.getElementById("order-sort-select");
    if (selectOrderSort) {
      selectOrderSort.addEventListener("change", function () {
        orderSortBy = this.value;
        renderOrders();
      });
    }

    const btnOpenCreateOrder = document.getElementById("btn-open-create-order");
    if (btnOpenCreateOrder) {
      btnOpenCreateOrder.addEventListener("click", openCreateModal);
    }

    // Sự kiện tìm kiếm sản phẩm trong modal tạo hóa đơn
    const searchProdInput = document.getElementById("create-order-search-product");
    if (searchProdInput) {
      searchProdInput.addEventListener("input", function () {
        renderCreateOrderProductSelect(this.value);
      });
    }

    // Gợi ý & xác nhận SĐT đã tồn tại trong modal tạo hóa đơn
    const orderPhoneInput = document.getElementById("create-order-customer-phone");
    if (orderPhoneInput) {
      orderPhoneInput.addEventListener("input", updatePhoneMatchHint);
      orderPhoneInput.addEventListener("change", updatePhoneMatchHint);
    }
    const orderNameInput = document.getElementById("create-order-customer-name");
    if (orderNameInput) {
      orderNameInput.addEventListener("input", updatePhoneMatchHint);
    }

    // Nút thêm sản phẩm vào đơn
    const btnAddProd = document.getElementById("btn-add-product-to-order");
    if (btnAddProd) {
      btnAddProd.addEventListener("click", addProductToCurrentOrder);
    }

    // Double click sản phẩm để thêm nhanh
    const prodSelect = document.getElementById("create-order-product-select");
    if (prodSelect) {
      prodSelect.addEventListener("dblclick", addProductToCurrentOrder);
    }

    // Nút xóa tất cả sản phẩm trong đơn
    const btnClearItems = document.getElementById("btn-clear-order-items");
    if (btnClearItems) {
      btnClearItems.addEventListener("click", function () {
        currentOrderItems = [];
        renderSelectedOrderItems();
      });
    }

    const createOrderForm = document.getElementById("form-create-order");
    if (createOrderForm) {
      createOrderForm.addEventListener("submit", async function (e) {
        e.preventDefault();

        const customerNameInput = document.getElementById("create-order-customer-name");
        const customerPhoneInput = document.getElementById("create-order-customer-phone");
        const customerNameCheck = customerNameInput ? customerNameInput.value.trim() : "";
        const customerPhoneCheck = customerPhoneInput ? customerPhoneInput.value.trim() : "";

        if (!customerNameCheck) {
          if (window.AdminApp) window.AdminApp.showToast("Vui lòng nhập tên khách hàng!", "danger");
          if (customerNameInput) customerNameInput.focus();
          return;
        }
        if (!/^[0-9]{10}$/.test(customerPhoneCheck)) {
          if (window.AdminApp) window.AdminApp.showToast("Số điện thoại phải gồm đúng 10 chữ số!", "danger");
          if (customerPhoneInput) customerPhoneInput.focus();
          return;
        }

        // Xác nhận nhẹ nếu SĐT đã tồn tại với tên khác (hỗ trợ người thân nhận dùm, không chặn lưu)
        const existingContact = getKnownPhoneContacts().find(c => c.phone === customerPhoneCheck);
        if (existingContact && existingContact.name && existingContact.name.toLowerCase() !== customerNameCheck.toLowerCase()) {
          const proceed = confirm(
            `SĐT ${customerPhoneCheck} đã tồn tại thuộc khách hàng "${existingContact.name}"${existingContact.isAccount ? " (@" + existingContact.username + ")" : ""}.\n\n` +
            `Bạn đang nhập tên người nhận là "${customerNameCheck}" (trường hợp người thân nhận dùm?).\n` +
            `• Nhấn OK để xác nhận và tiếp tục xuất hóa đơn.\n` +
            `• Nhấn Hủy để kiểm tra lại SĐT hoặc tên khách hàng.`
          );
          if (!proceed) {
            if (customerPhoneInput) customerPhoneInput.focus();
            return;
          }
        }

        if (currentOrderItems.length === 0) {
          if (window.AdminApp) {
            window.AdminApp.showToast("Vui lòng chọn và thêm ít nhất 1 sản phẩm vào đơn hàng!", "danger");
          }
          return;
        }

        const submitBtn = createOrderForm.querySelector("button[type='submit']");
        const originalBtnHtml = submitBtn ? submitBtn.innerHTML : "";
        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.innerHTML = '<i class="fa fa-spinner fa-spin me-1"></i> Đang lưu CSDL...';
        }

        try {
          const customerName = document.getElementById("create-order-customer-name").value.trim();
          const customerPhone = document.getElementById("create-order-customer-phone").value.trim();
          const shippingAddress = document.getElementById("create-order-customer-address").value.trim() || "Mua trực tiếp tại showroom";
          const paymentMethod = document.getElementById("create-order-payment-method").value;
          const orderStatus = document.getElementById("create-order-status").value;
          const notes = document.getElementById("create-order-notes").value.trim();

          const grandTotal = currentOrderItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);

          const statusMap = {
            pending: "Chờ xác nhận",
            processing: "Đã thanh toán",
            shipping: "Đang giao hàng",
            completed: "Hoàn tất đơn hàng",
            cancelled: "Đã hủy"
          };
          const orderStatusText = statusMap[orderStatus] || "Chờ xác nhận";

          const newInvoice = {
            customerName,
            customerPhone,
            customerEmail: "",
            shippingAddress,
            paymentMethod,
            paymentStatus: (orderStatus === "completed" || orderStatus === "processing") ? "paid" : "pending",
            orderStatus,
            orderStatusText,
            orderDate: new Date().toLocaleString("vi-VN", { hour12: false }),
            notes,
            items: currentOrderItems.map(item => ({
              productId: item.productId,
              backendProductId: item.backendProductId,
              name: item.name,
              price: item.price,
              quantity: item.quantity,
              image: item.image
            })),
            subtotal: grandTotal,
            discount: 0,
            shippingFee: 0,
            total: grandTotal
          };

          const savedInv = await AdminDB.addInvoice(newInvoice);

          // Nếu đã lưu lên Backend thì Backend đã tự trừ kho MariaDB -> chỉ cần đồng bộ lại; nếu offline thì trừ kho local
          if (savedInv && savedInv.backendId) {
            await AdminDB.syncFromBackend();
          } else {
            for (const item of currentOrderItems) {
              const p = AdminDB.getProductById(item.productId);
              if (p) {
                await AdminDB.updateProduct(p.id, {
                  stock: Math.max(0, p.stock - item.quantity),
                  sold: (p.sold || 0) + item.quantity
                });
              }
            }
          }

          if (window.AdminApp) {
            window.AdminApp.showToast(`Tạo hóa đơn thành công (${currentOrderItems.length} món, ${AdminDB.formatVND(grandTotal)}) và đã lưu CSDL MariaDB!`, "success");
            window.AdminApp.initQuickStatsBadges();
          }

          currentOrderItems = [];

          const modalEl = document.getElementById("modalCreateOrder");
          const modalInstance = bootstrap.Modal.getInstance(modalEl);
          if (modalInstance) modalInstance.hide();

          renderOrders();
          if (window.AdminDashboard) window.AdminDashboard.render();
        } catch (err) {
          console.error("Lỗi khi tạo hóa đơn tại quầy:", err);
          if (window.AdminApp) {
            window.AdminApp.showToast("Lỗi khi lưu hóa đơn vào CSDL: " + (err.message || "Vui lòng thử lại"), "danger");
          }
        } finally {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = originalBtnHtml;
          }
        }
      });
    }
  });

  window.AdminOrders = {
    render: renderOrders,
    quickChangeStatus,
    viewInvoiceDetail,
    printInvoice,
    openCreateModal,
    applyPhoneSuggestion,
    addProductToCurrentOrder,
    changeItemQuantity,
    setItemQuantity,
    removeOrderItem
  };

  // Tương thích ngược
  window.quickChangeOrderStatus = quickChangeStatus;
  window.viewInvoiceDetail = viewInvoiceDetail;
  window.printInvoice = printInvoice;
  window.openCreateOrderModal = openCreateModal;
})();
