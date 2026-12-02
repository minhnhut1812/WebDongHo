/**
 * =========================================================================
 * categories.js - QUẢN LÝ DANH MỤC ĐỒNG HỒ CHO ADMIN NGHIEPWATCH
 * Tích hợp chuẩn REST API Spring Boot (/api/categories) & CSDL MariaDB eshop
 * =========================================================================
 */

(function () {
  let categoriesModalInstance = null;

  function getCategoryProductCountMap() {
    const products = AdminDB.getProducts() || [];
    const countMap = {};
    products.forEach(p => {
      const catId = p.categoryId || p.category_id || (p.category ? p.category.id : null);
      if (catId) {
        countMap[catId] = (countMap[catId] || 0) + 1;
      }
      if (p.typeName) {
        countMap[p.typeName] = (countMap[p.typeName] || 0) + 1;
      }
    });
    return countMap;
  }

  function renderCategories() {
    const tbody = document.getElementById("categories-table-body");
    const countBadge = document.getElementById("categories-count-badge");
    const searchInput = document.getElementById("category-search-input");
    const keyword = searchInput ? searchInput.value.trim().toLowerCase() : "";

    const categories = (AdminDB.getCategories() || [])
      .slice()
      .sort((a, b) => (Number(a.id) || 0) - (Number(b.id) || 0));
    const productCounts = getCategoryProductCountMap();

    const filtered = categories
      .filter(c => {
        if (!keyword) return true;
        const idMatch = String(c.id).includes(keyword);
        const nameMatch = c.name && c.name.toLowerCase().includes(keyword);
        const descMatch = c.description && c.description.toLowerCase().includes(keyword);
        return idMatch || nameMatch || descMatch;
      })
      .sort((a, b) => (Number(a.id) || 0) - (Number(b.id) || 0));

    if (countBadge) {
      countBadge.textContent = `${filtered.length} / ${categories.length} danh mục`;
    }

    if (!tbody) return;

    if (filtered.length === 0) {
      tbody.innerHTML = `<tr><td colspan="5" class="text-center text-muted py-5">Không tìm thấy danh mục nào phù hợp.</td></tr>`;
      return;
    }

    tbody.innerHTML = filtered.map(c => {
      const pCount = productCounts[c.id] || productCounts[c.name] || 0;
      return `
        <tr>
          <td><strong class="text-warning">#${c.id}</strong></td>
          <td>
            <div class="fw-bold text-white fs-6">${c.name}</div>
          </td>
          <td>
            <span class="text-muted" style="font-size: 0.9rem;">${c.description || "—"}</span>
          </td>
          <td class="text-center">
            <span class="badge ${pCount > 0 ? 'bg-primary' : 'bg-secondary'}" style="font-size: 0.85rem; padding: 6px 10px;">
              ${pCount} sản phẩm
            </span>
          </td>
          <td class="text-end">
            <div class="d-flex justify-content-end gap-2">
              <button class="btn-action-icon" title="Chỉnh sửa danh mục" onclick="window.AdminCategories.openEditModal(${c.id})">
                <i class="fa fa-edit"></i>
              </button>
              <button class="btn-action-icon danger" title="Xóa danh mục" onclick="window.AdminCategories.confirmDelete(${c.id})">
                <i class="fa fa-trash"></i>
              </button>
            </div>
          </td>
        </tr>
      `;
    }).join("");

    // Cập nhật lại dropdown danh mục ở form thêm/sửa sản phẩm
    populateProductCategorySelect();
  }

  function populateProductCategorySelect() {
    const select = document.getElementById("product-modal-category");
    if (!select) return;
    const currentVal = select.value;
    const categories = (AdminDB.getCategories() || [])
      .slice()
      .sort((a, b) => (Number(a.id) || 0) - (Number(b.id) || 0));

    select.innerHTML = '<option value="">-- Chọn danh mục chuẩn --</option>' +
      categories.map(c => `<option value="${c.id}">${c.name}</option>`).join("");

    if (currentVal) {
      select.value = currentVal;
    }
  }

  function getModal() {
    const modalEl = document.getElementById("modalCategory");
    if (!modalEl) return null;
    if (!categoriesModalInstance) {
      categoriesModalInstance = new bootstrap.Modal(modalEl);
    }
    return categoriesModalInstance;
  }

  function openAddModal() {
    const form = document.getElementById("form-category-modal");
    if (form) form.reset();

    const idInput = document.getElementById("category-modal-id");
    const titleEl = document.getElementById("category-modal-title");
    if (idInput) idInput.value = "";
    if (titleEl) {
      titleEl.innerHTML = '<i class="fa fa-folder-plus text-warning me-2"></i>Thêm Danh Mục Mới';
    }

    const modal = getModal();
    if (modal) modal.show();
  }

  function openEditModal(id) {
    const cat = AdminDB.getCategoryById(id);
    if (!cat) {
      alert("Không tìm thấy thông tin danh mục ID #" + id);
      return;
    }

    const idInput = document.getElementById("category-modal-id");
    const nameInput = document.getElementById("category-modal-name");
    const descInput = document.getElementById("category-modal-description");
    const titleEl = document.getElementById("category-modal-title");

    if (idInput) idInput.value = cat.id;
    if (nameInput) nameInput.value = cat.name || "";
    if (descInput) descInput.value = cat.description || "";
    if (titleEl) {
      titleEl.innerHTML = `<i class="fa fa-edit text-warning me-2"></i>Chỉnh Sửa Danh Mục: #${cat.id} - ${cat.name}`;
    }

    const modal = getModal();
    if (modal) modal.show();
  }

  async function saveCategory(e) {
    if (e && e.preventDefault) e.preventDefault();

    const idInput = document.getElementById("category-modal-id");
    const nameInput = document.getElementById("category-modal-name");
    const descInput = document.getElementById("category-modal-description");
    const form = document.getElementById("form-category-modal");
    const submitBtn = form ? form.querySelector('button[type="submit"]') : null;

    const id = idInput ? idInput.value.trim() : "";
    const name = nameInput ? nameInput.value.trim() : "";
    const description = descInput ? descInput.value.trim() : "";

    if (!name) {
      alert("Vui lòng nhập tên danh mục!");
      if (nameInput) nameInput.focus();
      return;
    }

    if (submitBtn) submitBtn.disabled = true;

    try {
      let res;
      if (id) {
        res = await AdminDB.updateCategory(id, { name, description });
        if (window.AdminApp && window.AdminApp.showToast) {
          if (res && res.savedToDb) {
            window.AdminApp.showToast(`Đã cập nhật danh mục "${name}" vào CSDL MariaDB!`, "success");
          } else {
            window.AdminApp.showToast(`Backend chưa chạy — chỉ cập nhật tạm LocalStorage (chưa lưu DB)!`, "warning");
          }
        }
      } else {
        res = await AdminDB.addCategory({ name, description });
        if (window.AdminApp && window.AdminApp.showToast) {
          if (res && res.savedToDb) {
            const savedId = res.data ? res.data.id : "";
            window.AdminApp.showToast(`Đã lưu danh mục mới "${name}" (#${savedId}) vào CSDL MariaDB!`, "success");
          } else {
            window.AdminApp.showToast(`Backend chưa chạy — chỉ lưu tạm LocalStorage (chưa lưu DB)!`, "warning");
          }
        }
      }

      const modal = getModal();
      if (modal) modal.hide();
      renderCategories();
    } catch (err) {
      const msg = (err && err.message) ? err.message : "Không thể lưu danh mục vào CSDL MariaDB!";
      if (window.AdminApp && window.AdminApp.showToast) {
        window.AdminApp.showToast(`Lỗi lưu DB: ${msg}`, "danger");
      } else {
        alert("Lỗi lưu DB: " + msg);
      }
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  }

  async function confirmDelete(id) {
    const cat = AdminDB.getCategoryById(id);
    if (!cat) return;

    const productCounts = getCategoryProductCountMap();
    const pCount = productCounts[cat.id] || productCounts[cat.name] || 0;

    if (pCount > 0) {
      alert(`⚠️ Không thể xóa danh mục "${cat.name}"!\n\nHiện tại đang có ${pCount} sản phẩm thuộc danh mục này trong CSDL. Theo quy định nghiệp vụ, bạn cần chuyển hoặc xóa các sản phẩm này trước khi xóa danh mục.`);
      return;
    }

    if (confirm(`Bạn có chắc chắn muốn xóa danh mục "${cat.name}" (ID: #${cat.id})?`)) {
      try {
        const res = await AdminDB.deleteCategory(id);
        if (window.AdminApp && window.AdminApp.showToast) {
          if (res && res.savedToDb) {
            window.AdminApp.showToast(`Đã xóa danh mục "${cat.name}" khỏi CSDL MariaDB!`, "success");
          } else {
            window.AdminApp.showToast(`Backend chưa chạy — chỉ xóa tạm LocalStorage (chưa xóa DB)!`, "warning");
          }
        }
        renderCategories();
      } catch (err) {
        const msg = (err && err.message) ? err.message : "Không thể xóa danh mục khỏi CSDL!";
        if (window.AdminApp && window.AdminApp.showToast) {
          window.AdminApp.showToast(`Lỗi xóa DB: ${msg}`, "danger");
        } else {
          alert("Lỗi xóa DB: " + msg);
        }
      }
    }
  }

  // Khởi tạo các sự kiện giao diện khi DOM sẵn sàng
  document.addEventListener("DOMContentLoaded", function () {
    const searchInput = document.getElementById("category-search-input");
    if (searchInput) {
      searchInput.addEventListener("input", renderCategories);
    }

    const btnOpenAdd = document.getElementById("btn-open-add-category");
    if (btnOpenAdd) {
      btnOpenAdd.addEventListener("click", openAddModal);
    }

    const form = document.getElementById("form-category-modal");
    if (form) {
      form.addEventListener("submit", saveCategory);
    }

    // Tự động điền danh mục vào dropdown sản phẩm ban đầu
    populateProductCategorySelect();
  });

  window.AdminCategories = {
    render: renderCategories,
    openAddModal,
    openEditModal,
    saveCategory,
    confirmDelete,
    populateProductCategorySelect
  };
})();
