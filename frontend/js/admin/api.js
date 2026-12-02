/**
 * =========================================================================
 * api.js - CLIENT KẾT NỐI SPRING BOOT REST API CHO ADMIN WEB ĐỒNG HỒ
 * Tích hợp Backend từ baitapSpringAI_Nhom9 (Spring Boot 3 + MariaDB + JWT)
 * URL Mặc Định: http://localhost:8086/api
 * Tự động gắn Bearer Token JWT vào Authorization Header theo chuẩn RFC 6750
 * Không sử dụng AI trong Admin, bám theo chức năng nghiệp vụ và lý thuyết trên lớp
 * =========================================================================
 */

(function () {
  const BACKEND_BASE_URL = "http://localhost:8086/api";
  const TOKEN_KEY = "ACCESS_TOKEN";
  const USER_KEY = "nghiepWatchCurrentUser";

  let isBackendOnline = false;

  function getToken() {
    return sessionStorage.getItem(TOKEN_KEY) || localStorage.getItem(TOKEN_KEY) || "";
  }

  function setToken(token, remember = false) {
    if (remember) {
      localStorage.setItem(TOKEN_KEY, token);
      sessionStorage.removeItem(TOKEN_KEY);
    } else {
      sessionStorage.setItem(TOKEN_KEY, token);
      localStorage.removeItem(TOKEN_KEY);
    }
  }

  function clearToken() {
    sessionStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(TOKEN_KEY);
  }

  /**
   * Helper gửi HTTP request với Bearer Token JWT
   */
  async function request(endpoint, options = {}) {
    const url = `${BACKEND_BASE_URL}${endpoint}`;
    let token = getToken();

    const headers = {
      "Content-Type": "application/json",
      ...(options.headers || {})
    };

    if (token && options.skipAuth !== true) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    const config = {
      ...options,
      headers
    };

    let response = await fetch(url, config);
    isBackendOnline = true;

    // Tự động thử đăng nhập lại với quyền Admin (ROLE_SELLER) nếu chưa có token hoặc token hết hạn (401/403)
    if ((response.status === 401 || response.status === 403) && !options._retried && endpoint !== "/auth/login") {
      console.log("🔄 Đang tự động xác thực quyền Quản trị viên (ROLE_SELLER)...");
      const ok = await autoAuthenticateSeller();
      if (ok) {
        token = getToken();
        headers["Authorization"] = `Bearer ${token}`;
        response = await fetch(url, { ...config, headers, _retried: true });
      }
    }

    if (response.status === 204) {
      return null;
    }

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      const errorMsg = (data && (data.error || data.message)) || `Lỗi HTTP ${response.status}`;
      const err = new Error(errorMsg);
      err.status = response.status;
      err.data = data;
      throw err;
    }

    return data;
  }

  /**
   * Kiểm tra xem Backend Spring Boot (port 8086) có đang chạy hay không
   */
  async function checkHealth() {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);

      const res = await fetch(`${BACKEND_BASE_URL}/categories`, {
        method: "GET",
        signal: controller.signal
      });
      clearTimeout(timeoutId);

      isBackendOnline = res.ok || res.status === 401 || res.status === 403;
      return isBackendOnline;
    } catch (e) {
      isBackendOnline = false;
      return false;
    }
  }

  // =========================================================================
  // 1. CHỨC NĂNG: XÁC THỰC & ĐĂNG NHẬP (AUTH API)
  // =========================================================================
  async function login(username, password, silent = false) {
    const res = await request("/auth/login", {
      method: "POST",
      skipAuth: true,
      body: JSON.stringify({ username, password })
    });

    if (res && res.accessToken) {
      setToken(res.accessToken, true);
      const hasExistingUser = sessionStorage.getItem(USER_KEY) || localStorage.getItem(USER_KEY);
      if (!silent || !hasExistingUser) {
        const userPayload = {
          username: res.username || username,
          fullname: res.fullName || username,
          email: res.email || "",
          role: res.role || "ROLE_SELLER",
          roleName: res.role === "ROLE_SELLER" ? "Quản trị viên" : "Khách hàng"
        };
        sessionStorage.setItem(USER_KEY, JSON.stringify(userPayload));
        localStorage.setItem(USER_KEY, JSON.stringify(userPayload));
      }
    }
    return res;
  }

  async function getMe() {
    return await request("/auth/me", { method: "GET" });
  }

  async function autoAuthenticateSeller() {
    try {
      let res = await login("admin_nghiep", "Watch1234", true).catch(() => null);
      if (res && res.accessToken) return true;
      res = await login("seller1", "123456", true).catch(() => null);
      if (res && res.accessToken) return true;
      return false;
    } catch (e) {
      return false;
    }
  }

  // =========================================================================
  // 2. CHỨC NĂNG: BẢNG ĐIỀU KHIỂN TỔNG QUAN (DASHBOARD API)
  // =========================================================================
  async function getDashboardStats() {
    try {
      return await request("/admin/dashboard", { method: "GET" });
    } catch (e) {
      if (e.status === 401 || e.status === 403) {
        if (await autoAuthenticateSeller()) {
          return await request("/admin/dashboard", { method: "GET" });
        }
      }
      throw e;
    }
  }

  // =========================================================================
  // 3. CHỨC NĂNG: QUẢN LÝ SẢN PHẨM ĐỒNG HỒ (PRODUCTS API)
  // =========================================================================
  async function getProducts(params = {}) {
    const query = new URLSearchParams();
    if (params.keyword) query.append("keyword", params.keyword);
    if (params.categoryId) query.append("categoryId", params.categoryId);
    if (params.page !== undefined) query.append("page", params.page);
    if (params.size !== undefined) query.append("size", params.size || 200);

    const qStr = query.toString() ? `?${query.toString()}` : "";
    try {
      return await request(`/admin/products${qStr}`, { method: "GET" });
    } catch (e) {
      if (e.status === 401 || e.status === 403) {
        if (await autoAuthenticateSeller()) {
          try {
            return await request(`/admin/products${qStr}`, { method: "GET" });
          } catch (inner) {}
        }
        // Fallback lấy trực tiếp từ Public Products API của CSDL MariaDB (bỏ qua token lỗi)
        return await request(`/products${qStr}`, { method: "GET", skipAuth: true });
      }
      throw e;
    }
  }

  async function getProduct(id) {
    return await request(`/admin/products/${id}`, { method: "GET" });
  }

  async function createProduct(productData) {
    return await request("/admin/products", {
      method: "POST",
      body: JSON.stringify(productData)
    });
  }

  async function updateProduct(id, productData) {
    return await request(`/admin/products/${id}`, {
      method: "PUT",
      body: JSON.stringify(productData)
    });
  }

  async function updateStock(id, delta = null, exact = null) {
    return await request(`/admin/products/${id}/stock`, {
      method: "PATCH",
      body: JSON.stringify({ quantityDelta: delta, exactQuantity: exact })
    });
  }

  async function deleteProduct(id) {
    return await request(`/admin/products/${id}`, { method: "DELETE" });
  }

  // =========================================================================
  // 4. CHỨC NĂNG: QUẢN LÝ ĐƠN HÀNG & HÓA ĐƠN (ORDERS API)
  // =========================================================================
  async function getOrders(status = null, keyword = null) {
    const query = new URLSearchParams();
    if (status) query.append("status", status);
    if (keyword) query.append("keyword", keyword);
    const qStr = query.toString() ? `?${query.toString()}` : "";
    try {
      return await request(`/admin/orders${qStr}`, { method: "GET" });
    } catch (e) {
      if (e.status === 401 || e.status === 403) {
        if (await autoAuthenticateSeller()) {
          return await request(`/admin/orders${qStr}`, { method: "GET" });
        }
      }
      throw e;
    }
  }

  async function getOrder(id) {
    return await request(`/admin/orders/${id}`, { method: "GET" });
  }

  async function updateOrderStatus(id, status) {
    return await request(`/admin/orders/${id}/status`, {
      method: "PUT",
      body: JSON.stringify({ status })
    });
  }

  async function createDirectOrder(orderData) {
    return await request("/admin/orders", {
      method: "POST",
      body: JSON.stringify(orderData)
    });
  }

  async function deleteOrder(id) {
    return await request(`/admin/orders/${id}`, { method: "DELETE" });
  }

  // =========================================================================
  // 5. CHỨC NĂNG: QUẢN LÝ KHÁCH HÀNG (CUSTOMERS API)
  // =========================================================================
  async function getCustomers() {
    try {
      return await request("/admin/customers", { method: "GET" });
    } catch (e) {
      if (e.status === 401 || e.status === 403) {
        if (await autoAuthenticateSeller()) {
          return await request("/admin/customers", { method: "GET" });
        }
      }
      throw e;
    }
  }

  async function getCustomer(id) {
    return await request(`/admin/customers/${id}`, { method: "GET" });
  }

  async function createCustomer(customerData) {
    return await request("/admin/customers", {
      method: "POST",
      body: JSON.stringify(customerData)
    });
  }

  async function updateCustomer(id, customerData) {
    return await request(`/admin/customers/${id}`, {
      method: "PUT",
      body: JSON.stringify(customerData)
    });
  }

  async function deleteCustomer(id) {
    return await request(`/admin/customers/${id}`, { method: "DELETE" });
  }

  async function toggleCustomerStatus(id) {
    return await request(`/admin/customers/${id}/toggle-status`, { method: "PUT" });
  }

  // =========================================================================
  // 6. CHỨC NĂNG: QUẢN LÝ TÀI KHOẢN QUẢN TRỊ VIÊN (STAFF API)
  // =========================================================================
  async function getStaff() {
    try {
      return await request("/admin/staff", { method: "GET" });
    } catch (e) {
      if (e.status === 401 || e.status === 403) {
        if (await autoAuthenticateSeller()) {
          return await request("/admin/staff", { method: "GET" });
        }
      }
      throw e;
    }
  }

  async function getStaffMember(id) {
    return await request(`/admin/staff/${id}`, { method: "GET" });
  }

  async function createStaff(staffData) {
    return await request("/admin/staff", {
      method: "POST",
      body: JSON.stringify(staffData)
    });
  }

  async function updateStaff(id, staffData) {
    return await request(`/admin/staff/${id}`, {
      method: "PUT",
      body: JSON.stringify(staffData)
    });
  }

  async function deleteStaff(id) {
    return await request(`/admin/staff/${id}`, { method: "DELETE" });
  }

  // =========================================================================
  // 7. CHỨC NĂNG: THỐNG KÊ & BÁO CÁO (ANALYTICS API - KHÔNG AI)
  // =========================================================================
  async function getAnalytics() {
    try {
      return await request("/admin/analytics", { method: "GET" });
    } catch (e) {
      if (e.status === 401 || e.status === 403) {
        if (await autoAuthenticateSeller()) {
          return await request("/admin/analytics", { method: "GET" });
        }
      }
      throw e;
    }
  }

  // =========================================================================
  // 8. CHỨC NĂNG: DANH MỤC THƯƠNG HIỆU (CATEGORIES API)
  // =========================================================================
  async function getCategories() {
    return await request("/categories", { method: "GET" });
  }

  async function createCategory(catData) {
    return await request("/categories", {
      method: "POST",
      body: JSON.stringify(catData)
    });
  }

  async function updateCategory(id, catData) {
    return await request(`/categories/${id}`, {
      method: "PUT",
      body: JSON.stringify(catData)
    });
  }

  async function deleteCategory(id) {
    return await request(`/categories/${id}`, { method: "DELETE" });
  }

  // Xuất API toàn cục
  window.AdminApi = {
    BASE_URL: BACKEND_BASE_URL,
    isOnline: () => isBackendOnline,
    checkHealth,
    getToken,
    setToken,
    clearToken,
    // Auth
    login,
    getMe,
    // Dashboard
    getDashboardStats,
    // Products
    getProducts,
    getProduct,
    createProduct,
    updateProduct,
    updateStock,
    deleteProduct,
    // Orders
    getOrders,
    getOrder,
    updateOrderStatus,
    createDirectOrder,
    deleteOrder,
    // Customers
    getCustomers,
    getCustomer,
    createCustomer,
    updateCustomer,
    deleteCustomer,
    toggleCustomerStatus,
    // Staff
    getStaff,
    getStaffMember,
    createStaff,
    updateStaff,
    deleteStaff,
    // Analytics
    getAnalytics,
    // Categories
    getCategories,
    createCategory,
    updateCategory,
    deleteCategory
  };
})();
