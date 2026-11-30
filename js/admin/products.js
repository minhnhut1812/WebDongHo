/**
 * products.js - Component Quản Lý Danh Mục Sản Phẩm & Kho Hàng
 */

(function () {
  let productFilterBrand = "all";
  let productFilterType = "all";
  let productFilterStatus = "all";
  let productSearchQuery = "";
  let vectorSearchResults = null; // null: dùng filter thường; array: danh sách ID ưu tiên từ Vector Search
  let isVectorSearching = false;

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
            <p class="small text-muted mb-3">Vui lòng khởi chạy Spring Boot Backend (Port 8090) và bấm nút bên dưới để tải 100 sản phẩm từ CSDL MariaDB eshop.</p>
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
      if (Array.isArray(vectorSearchResults) && vectorSearchResults.length > 0) {
        // Ưu tiên hiển thị theo xếp hạng tương đồng từ Vector Database
        const idRankMap = new Map();
        vectorSearchResults.forEach((item, index) => {
          idRankMap.set(Number(item.id), index);
        });

        const vectorMatched = [];
        const otherMatched = [];
        const q = productSearchQuery.trim().toLowerCase();

        products.forEach(p => {
          const numId = Number(p.backendId) || (window.extractNumericId ? window.extractNumericId(p.id) : null);
          if (numId && idRankMap.has(numId)) {
            vectorMatched.push({ ...p, _rank: idRankMap.get(numId) });
          } else if (
            (p.name && p.name.toLowerCase().includes(q)) ||
            (p.sku && p.sku.toLowerCase().includes(q)) ||
            (p.brand && p.brand.toLowerCase().includes(q)) ||
            (p.typeName && p.typeName.toLowerCase().includes(q))
          ) {
            otherMatched.push(p);
          }
        });

        vectorMatched.sort((a, b) => a._rank - b._rank);
        products = [...vectorMatched, ...otherMatched];
      } else {
        const q = productSearchQuery.trim().toLowerCase();
        products = products.filter(p =>
          (p.name && p.name.toLowerCase().includes(q)) ||
          (p.sku && p.sku.toLowerCase().includes(q)) ||
          (p.brand && p.brand.toLowerCase().includes(q)) ||
          (p.typeName && p.typeName.toLowerCase().includes(q))
        );
      }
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
              <img src="${p.image}" alt="${p.name}" class="product-thumb" onerror="this.src='../../img/nghieplogo.png'">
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
    const form = document.getElementById("form-product-modal");
    if (form) form.reset();
    document.getElementById("product-modal-id").value = "";
    document.getElementById("product-modal-title").innerHTML = '<i class="fa fa-plus-circle text-warning me-2"></i>Thêm Sản Phẩm Mới';
    document.getElementById("product-modal-preview").src = "../../img/nghieplogo.png";
    const catSelect = document.getElementById("product-modal-category");
    if (catSelect) catSelect.value = "1";

    const modal = new bootstrap.Modal(document.getElementById("modalProduct"));
    modal.show();
  }

  function openEditModal(id) {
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

    document.getElementById("product-modal-title").innerHTML = '<i class="fa fa-edit text-warning me-2"></i>Chỉnh Sửa Sản Phẩm: ' + (window.AdminApp ? window.AdminApp.escapeHtml(p.name) : p.name);

    const modal = new bootstrap.Modal(document.getElementById("modalProduct"));
    modal.show();
  }

  function confirmDelete(id, name) {
    if (confirm("Bạn có chắc chắn muốn xóa sản phẩm '" + name + "' khỏi danh mục?")) {
      AdminDB.deleteProduct(id);
      if (window.AdminApp) {
        window.AdminApp.showToast("Đã xóa sản phẩm '" + name + "'", "info");
        window.AdminApp.initQuickStatsBadges();
      }
      renderProducts();
    }
  }

  function quickUpdateStock(id, delta) {
    const p = AdminDB.getProductById(id);
    if (!p) return;
    const newStock = Math.max(0, (p.stock || 0) + delta);
    AdminDB.updateProduct(id, { stock: newStock });
    renderProducts();
    if (window.AdminApp) window.AdminApp.initQuickStatsBadges();
  }

  // Khởi tạo các sự kiện cho form & filters
  document.addEventListener("DOMContentLoaded", function () {
    const productSearchInput = document.getElementById("product-search-input");
    let adminSearchDebounce = null;

    if (productSearchInput) {
      productSearchInput.setAttribute("placeholder", "Tìm kiếm thông minh AI Vector hoặc Tên, SKU...");

      productSearchInput.addEventListener("input", function () {
        productSearchQuery = this.value;
        clearTimeout(adminSearchDebounce);

        if (!productSearchQuery.trim()) {
          vectorSearchResults = null;
          renderProducts();
          return;
        }

        // Lọc nhanh bằng từ khóa trước
        renderProducts();

        // Đồng thời truy vấn Vector Database trong nền để bổ sung kết quả ngữ nghĩa
        adminSearchDebounce = setTimeout(async () => {
          if (!window.AdminApi || !window.AdminApi.semanticSearch) return;
          try {
            const vDocs = await window.AdminApi.semanticSearch(productSearchQuery, 15);
            if (Array.isArray(vDocs) && vDocs.length > 0) {
              vectorSearchResults = vDocs;
              renderProducts();
            }
          } catch (e) {
            console.debug("Vector search error:", e);
          }
        }, 300);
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

    const btnOpenAddProduct = document.getElementById("btn-open-add-product");
    if (btnOpenAddProduct) {
      btnOpenAddProduct.addEventListener("click", openAddModal);
    }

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
          AdminDB.updateProduct(id, productPayload);
          if (window.AdminApp) window.AdminApp.showToast("Cập nhật sản phẩm '" + name + "' thành công!", "success");
        } else {
          AdminDB.addProduct(productPayload);
          if (window.AdminApp) window.AdminApp.showToast("Đã thêm mới sản phẩm '" + name + "'!", "success");
        }

        const modalEl = document.getElementById("modalProduct");
        const modalInstance = bootstrap.Modal.getInstance(modalEl);
        if (modalInstance) modalInstance.hide();

        if (window.AdminApp) window.AdminApp.initQuickStatsBadges();
        renderProducts();
      });
    }

    const productModalImageInput = document.getElementById("product-modal-image");
    const productModalImagePreview = document.getElementById("product-modal-preview");
    const productPresetImageSelect = document.getElementById("product-preset-image");

    if (productModalImageInput && productModalImagePreview) {
      productModalImageInput.addEventListener("input", function () {
        productModalImagePreview.src = this.value || "../../img/nghieplogo.png";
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
