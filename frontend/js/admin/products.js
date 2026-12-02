/**
 * products.js - Component Quản Lý Danh Mục Sản Phẩm & Kho Hàng
 */

(function () {
  let productFilterBrand = "all";
  let productFilterType = "all";
  let productFilterStatus = "all";
  let productSearchQuery = "";
  let productSortBy = "default";

  function populateFilterDropdowns(allProducts) {
    if (!allProducts || allProducts.length === 0) return;
    const selectBrand = document.getElementById("product-filter-brand");
    const selectType = document.getElementById("product-filter-type");

    if (selectBrand && selectBrand.dataset.dynamic !== "true") {
      const curBrand = selectBrand.value;
      const brands = Array.from(new Set(allProducts.map(p => p.brand).filter(Boolean))).sort();
      let html = '<option value="all">-- Tất cả Thương hiệu --</option>';
      brands.forEach(b => {
        html += `<option value="${b}" ${b === curBrand ? 'selected' : ''}>${b}</option>`;
      });
      selectBrand.innerHTML = html;
      selectBrand.dataset.dynamic = "true";
    }

    if (selectType && selectType.dataset.dynamic !== "true") {
      const curType = selectType.value;
      const types = Array.from(new Set(allProducts.map(p => p.typeName).filter(Boolean))).sort();
      let html = '<option value="all">-- Tất cả Danh mục/Phân loại --</option>';
      types.forEach(t => {
        html += `<option value="${t}" ${t === curType ? 'selected' : ''}>${t}</option>`;
      });
      selectType.innerHTML = html;
      selectType.dataset.dynamic = "true";
    }
  }

  function renderProducts() {
    const tbody = document.getElementById("products-table-body");
    const countDisplay = document.getElementById("products-count-badge");
    if (!tbody) return;

    const allProducts = AdminDB.getProducts();

    if (allProducts.length === 0) {
      if (countDisplay) countDisplay.textContent = "0 sản phẩm";
      tbody.innerHTML = `
        <tr>
          <td colspan="8" class="text-center text-muted py-5">
            <i class="fa fa-database fa-2x mb-3 text-warning"></i>
            <div class="fw-bold fs-6 text-white mb-2">Chưa có dữ liệu sản phẩm trong bộ nhớ</div>
            <p class="small text-muted mb-3">Vui lòng khởi chạy Spring Boot Backend (Port 8086) và bấm nút bên dưới để tải 100 sản phẩm từ CSDL MariaDB eshop.</p>
            <button class="btn btn-warning text-dark fw-bold btn-sm" onclick="window.AdminDB.resetDB().then(() => window.AdminProducts.render())">
              <i class="fa fa-sync fa-spin me-1"></i> Tải Dữ Liệu Từ CSDL MariaDB
            </button>
          </td>
        </tr>
      `;
      return;
    }

    populateFilterDropdowns(allProducts);

    let products = [...allProducts];

    if (productSearchQuery.trim()) {
      const q = productSearchQuery.trim().toLowerCase();
      products = products.filter(p =>
        (p.name && p.name.toLowerCase().includes(q)) ||
        (p.sku && p.sku.toLowerCase().includes(q)) ||
        (p.brand && p.brand.toLowerCase().includes(q)) ||
        (p.typeName && p.typeName.toLowerCase().includes(q))
      );
    }

    if (productFilterBrand !== "all") {
      products = products.filter(p => p.brand && p.brand.toLowerCase() === productFilterBrand.toLowerCase());
    }

    if (productFilterType !== "all") {
      products = products.filter(p =>
        (p.typeName && p.typeName.toLowerCase() === productFilterType.toLowerCase()) ||
        (p.type && p.type.toLowerCase() === productFilterType.toLowerCase())
      );
    }

    if (productFilterStatus !== "all") {
      products = products.filter(p => p.status === productFilterStatus);
    }

    // Sắp xếp sản phẩm theo Đơn giá hoặc Tồn kho
    if (productSortBy === "price_asc") {
      products.sort((a, b) => (Number(a.price) || 0) - (Number(b.price) || 0));
    } else if (productSortBy === "price_desc") {
      products.sort((a, b) => (Number(b.price) || 0) - (Number(a.price) || 0));
    } else if (productSortBy === "stock_asc") {
      products.sort((a, b) => (Number(a.stock) || 0) - (Number(b.stock) || 0));
    } else if (productSortBy === "stock_desc") {
      products.sort((a, b) => (Number(b.stock) || 0) - (Number(a.stock) || 0));
    }

    if (countDisplay) {
      countDisplay.textContent = products.length + " sản phẩm";
    }

    if (products.length === 0) {
      tbody.innerHTML = `<tr><td colspan="8" class="text-center text-muted py-5">Không tìm thấy sản phẩm nào phù hợp điều kiện lọc.</td></tr>`;
      return;
    }

    tbody.innerHTML = products.map(p => {
      const statusBadge = window.AdminApp ? window.AdminApp.getProductStatusBadge(p.status, p.stock) : p.status;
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
                <button class="btn btn-outline-secondary py-0 px-1" title="Giảm 1" onclick="window.AdminProducts.quickUpdateStock('${p.id}', -1)">-</button>
                <button class="btn btn-outline-secondary py-0 px-1" title="Tăng 1" onclick="window.AdminProducts.quickUpdateStock('${p.id}', 1)">+</button>
              </div>
            </div>
          </td>
          <td><span class="text-info">${p.sold || 0}</span></td>
          <td>${statusBadge}</td>
          <td>
            <div class="action-buttons-group">
              <button class="btn-action-icon" title="Chỉnh sửa sản phẩm" onclick="window.AdminProducts.openEditModal('${p.id}')">
                <i class="fa fa-edit"></i>
              </button>
              <button class="btn-action-icon danger" title="Xóa sản phẩm" onclick="window.AdminProducts.confirmDelete('${p.id}', '${p.name}')">
                <i class="fa fa-trash"></i>
              </button>
            </div>
          </td>
        </tr>
      `;
    }).join("");
  }

  function openAddModal() {
    if (window.AdminCategories) window.AdminCategories.populateProductCategorySelect();
    const form = document.getElementById("form-product-modal");
    if (form) form.reset();
    document.getElementById("product-modal-id").value = "";
    document.getElementById("product-modal-title").innerHTML = '<i class="fa fa-plus-circle text-warning me-2"></i>Thêm Sản Phẩm Mới';
    document.getElementById("product-modal-preview").src = "../../img/dh1.png";
    const catSelect = document.getElementById("product-modal-category");
    if (catSelect && catSelect.options.length > 1) catSelect.selectedIndex = 1;

    const modal = new bootstrap.Modal(document.getElementById("modalProduct"));
    modal.show();
  }

  function openEditModal(id) {
    if (window.AdminCategories) window.AdminCategories.populateProductCategorySelect();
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
    document.getElementById("product-modal-preview").src = p.image || p.imageUrl || "../../img/dh1.png";
    document.getElementById("product-modal-describe").value = p.describe || p.description || "";

    document.getElementById("product-modal-title").innerHTML = '<i class="fa fa-edit text-warning me-2"></i>Chỉnh Sửa Sản Phẩm: ' + (window.AdminApp ? window.AdminApp.escapeHtml(p.name) : p.name);

    const modal = new bootstrap.Modal(document.getElementById("modalProduct"));
    modal.show();
  }

  async function confirmDelete(id, name) {
    if (confirm("Bạn có chắc chắn muốn xóa sản phẩm '" + name + "' khỏi danh mục?")) {
      try {
        const res = await AdminDB.deleteProduct(id);
        if (window.AdminApp) {
          if (res && res.savedToDb) {
            window.AdminApp.showToast("Đã xóa sản phẩm '" + name + "' khỏi CSDL MariaDB!", "success");
          } else {
            window.AdminApp.showToast("Backend chưa chạy — chỉ xóa tạm trên LocalStorage!", "warning");
          }
          window.AdminApp.initQuickStatsBadges();
        }
        renderProducts();
      } catch (err) {
        const msg = (err && err.message) ? err.message : "Không thể xóa sản phẩm trong CSDL!";
        if (window.AdminApp) window.AdminApp.showToast("Lỗi xóa sản phẩm: " + msg, "danger");
        else alert("Lỗi xóa sản phẩm: " + msg);
      }
    }
  }

  async function quickUpdateStock(id, delta) {
    const p = AdminDB.getProductById(id);
    if (!p) return;
    const newStock = Math.max(0, (p.stock || 0) + delta);
    try {
      const res = await AdminDB.updateProduct(id, { stock: newStock });
      renderProducts();
      if (window.AdminApp) {
        window.AdminApp.initQuickStatsBadges();
        if (res && res.savedToDb) {
          window.AdminApp.showToast(`Đã cập nhật tồn kho "${p.name}" = ${newStock} vào CSDL MariaDB!`, "success");
        }
      }
    } catch (err) {
      const msg = (err && err.message) ? err.message : "Không thể cập nhật tồn kho!";
      if (window.AdminApp) window.AdminApp.showToast("Lỗi cập nhật tồn kho: " + msg, "danger");
    }
  }

  // Khởi tạo các sự kiện cho form & filters
  document.addEventListener("DOMContentLoaded", function () {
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

    const selectProductSort = document.getElementById("product-sort-select");
    if (selectProductSort) {
      selectProductSort.addEventListener("change", function () {
        productSortBy = this.value;
        renderProducts();
      });
    }

    const btnOpenAddProduct = document.getElementById("btn-open-add-product");
    if (btnOpenAddProduct) {
      btnOpenAddProduct.addEventListener("click", openAddModal);
    }

    const productForm = document.getElementById("form-product-modal");
    if (productForm) {
      productForm.addEventListener("submit", async function (e) {
        e.preventDefault();
        const submitBtn = productForm.querySelector('button[type="submit"]');
        const id = document.getElementById("product-modal-id").value;
        const name = document.getElementById("product-modal-name").value.trim();
        const categoryId = Number(document.getElementById("product-modal-category").value) || 1;
        const price = Number(document.getElementById("product-modal-price").value) || 0;
        const stock = Number(document.getElementById("product-modal-stock").value) || 0;
        const image = document.getElementById("product-modal-image").value.trim() || "../../img/dh1.png";
        const describe = document.getElementById("product-modal-describe").value.trim();

        const catObj = AdminDB.getCategoryById ? AdminDB.getCategoryById(categoryId) : null;
        const categoryName = (catObj && catObj.name) ? catObj.name : "Đồng hồ";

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

        if (submitBtn) submitBtn.disabled = true;
        try {
          let res;
          if (id) {
            res = await AdminDB.updateProduct(id, productPayload);
            if (window.AdminApp) {
              window.AdminApp.showToast(
                res && res.savedToDb
                  ? "Đã cập nhật sản phẩm '" + name + "' vào CSDL MariaDB!"
                  : "Backend chưa chạy — chỉ cập nhật tạm LocalStorage!",
                res && res.savedToDb ? "success" : "warning"
              );
            }
          } else {
            res = await AdminDB.addProduct(productPayload);
            if (window.AdminApp) {
              window.AdminApp.showToast(
                res && res.savedToDb
                  ? "Đã thêm mới sản phẩm '" + name + "' vào CSDL MariaDB!"
                  : "Backend chưa chạy — chỉ lưu tạm LocalStorage!",
                res && res.savedToDb ? "success" : "warning"
              );
            }
          }

          const modalEl = document.getElementById("modalProduct");
          const modalInstance = bootstrap.Modal.getInstance(modalEl);
          if (modalInstance) modalInstance.hide();

          if (window.AdminApp) window.AdminApp.initQuickStatsBadges();
          renderProducts();
        } catch (err) {
          const msg = (err && err.message) ? err.message : "Không thể lưu sản phẩm vào CSDL!";
          if (window.AdminApp) window.AdminApp.showToast("Lỗi lưu sản phẩm: " + msg, "danger");
          else alert("Lỗi lưu sản phẩm: " + msg);
        } finally {
          if (submitBtn) submitBtn.disabled = false;
        }
      });
    }

    const productModalImageInput = document.getElementById("product-modal-image");
    const productModalImagePreview = document.getElementById("product-modal-preview");
    const productPresetImageSelect = document.getElementById("product-preset-image");

    if (productModalImageInput && productModalImagePreview) {
      productModalImagePreview.onerror = function () {
        this.onerror = null;
        this.src = "../../img/dh1.png";
      };
      productModalImageInput.addEventListener("input", function () {
        productModalImagePreview.src = this.value || "../../img/dh1.png";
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
  });

  window.AdminProducts = {
    render: renderProducts,
    openAddModal,
    openEditModal,
    confirmDelete,
    quickUpdateStock
  };

  // Tương thích ngược với các lệnh gọi toàn cục
  window.openAddProductModal = openAddModal;
  window.openEditProductModal = openEditModal;
  window.confirmDeleteProduct = confirmDelete;
  window.quickUpdateStock = quickUpdateStock;
})();
