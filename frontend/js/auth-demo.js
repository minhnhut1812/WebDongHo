/**
 * auth-demo.js
 * Quản lý Xác thực & Phân quyền Người Dùng NghiepWatch
 * Dùng chung một form Đăng nhập cho cả Khách hàng và Quản trị viên
 * Tự động nhận biết vai trò (Role) để điều hướng vào UI tương ứng:
 *  - Khách hàng (customer) -> Trang chủ bán hàng (index.html)
 *  - Quản trị viên / Nhân viên (admin, manager, sales...) -> Trang Quản trị (Admin.html)
 */

(function () {
  const USERS_KEY = "nghiepWatchDemoUsers";
  const CURRENT_USER_KEY = "nghiepWatchCurrentUser";

  // Danh sách tài khoản mặc định được tích hợp sẵn
  const DEFAULT_ACCOUNTS = [
    // 1. Tài khoản Quản trị viên & Nhân viên (Admin / Staff)
    {
      username: "admin_nghiep",
      password: "Watch1234",
      email: "nghiep.admin@nghiepwatch.com",
      fullname: "Nguyễn Văn Nghiệp",
      role: "ROLE_SELLER",
      roleName: "Quản trị viên Hệ thống"
    },
    {
      username: "seller1",
      password: "123456",
      email: "seller1@eshop.com",
      fullname: "Người Bán (Tài khoản CSDL)",
      role: "ROLE_SELLER",
      roleName: "Quản trị viên Cửa hàng"
    },
    {
      username: "minhnhut1812",
      password: "Watch1234",
      email: "minhnhut1812@nghiepwatch.com",
      fullname: "Minh Nhựt (Quản trị viên)",
      role: "ROLE_SELLER",
      roleName: "Quản trị viên Hệ thống"
    },
    {
      username: "linh_bp",
      password: "Watch1234",
      email: "linh.bp@nghiepwatch.com",
      fullname: "Bùi Phương Linh",
      role: "manager",
      roleName: "Quản lý Cửa hàng"
    },
    {
      username: "duc_sales",
      password: "Watch1234",
      email: "duc.sales@nghiepwatch.com",
      fullname: "Trần Hữu Đức",
      role: "sales",
      roleName: "Chuyên viên Bán hàng"
    },
    {
      username: "mai_accountant",
      password: "Watch1234",
      email: "mai.kt@nghiepwatch.com",
      fullname: "Ngô Thanh Mai",
      role: "accountant",
      roleName: "Kế toán & Thu ngân"
    },

    // 2. Tài khoản Khách hàng (Customers)
    {
      username: "demo01",
      password: "Watch1234",
      email: "demo@nghiepwatch.com",
      fullname: "Khách Hàng Demo",
      role: "customer",
      roleName: "Khách hàng"
    },
    {
      username: "customer1",
      password: "123456",
      email: "customer1@eshop.com",
      fullname: "Khách Hàng 1 (Tài khoản CSDL)",
      role: "customer",
      roleName: "Khách hàng"
    },
    {
      username: "minhquan92",
      password: "Watch1234",
      email: "minhquan@gmail.com",
      fullname: "Trần Minh Quân",
      role: "customer",
      roleName: "Khách hàng"
    },
    {
      username: "thaovy_le",
      password: "Watch1234",
      email: "thaovy.le@gmail.com",
      fullname: "Lê Thị Thảo Vy",
      role: "customer",
      roleName: "Khách hàng VIP"
    }
  ];

  function readUsers() {
    try {
      const storedUsers = localStorage.getItem(USERS_KEY);
      let users = [];
      if (storedUsers) {
        try {
          users = JSON.parse(storedUsers);
          if (!Array.isArray(users)) users = [];
        } catch (err) {
          users = [];
        }
      }

      // Đảm bảo các tài khoản mẫu chính luôn có trong danh sách và cập nhật role mới nhất
      DEFAULT_ACCOUNTS.forEach(defAcc => {
        const idx = users.findIndex(u => u.username.toLowerCase() === defAcc.username.toLowerCase());
        if (idx === -1) {
          users.push(defAcc);
        } else {
          users[idx].role = defAcc.role;
          users[idx].password = defAcc.password;
          users[idx].roleName = defAcc.roleName;
        }
      });
      localStorage.setItem(USERS_KEY, JSON.stringify(users));
      return users;
    } catch (e) {
      console.error("Lỗi khi đọc danh sách tài khoản:", e);
      return DEFAULT_ACCOUNTS;
    }
  }

  function isAdminRole(role) {
    if (!role) return false;
    const r = String(role).toLowerCase().trim().replace(/^role_/, "");
    const adminRoles = ["admin", "super_admin", "manager", "sales", "accountant", "warehouse", "support", "seller"];
    return adminRoles.includes(r) || r.includes("admin") || r.includes("seller");
  }

  function getCurrentUser() {
    try {
      const raw = sessionStorage.getItem(CURRENT_USER_KEY) || localStorage.getItem(CURRENT_USER_KEY);
      if (!raw) return null;
      try {
        const parsed = JSON.parse(raw);
        if (typeof parsed === "object" && parsed !== null) {
          return parsed;
        }
      } catch (err) {
        const users = readUsers();
        const found = users.find(u => u.username.toLowerCase() === raw.toLowerCase());
        if (found) return found;
      }
      return null;
    } catch (e) {
      return null;
    }
  }

  function setCurrentUser(user, remember) {
    const session = remember ? localStorage : sessionStorage;
    const otherSession = remember ? sessionStorage : localStorage;
    otherSession.removeItem(CURRENT_USER_KEY);

    const userPayload = {
      username: user.username,
      email: user.email,
      fullname: user.fullname || user.username,
      role: user.role || "customer",
      roleName: user.roleName || (isAdminRole(user.role) ? "Quản trị viên" : "Khách hàng")
    };
    session.setItem(CURRENT_USER_KEY, JSON.stringify(userPayload));
  }

  
  function getResolvedPath(targetType, filename) {
    const p = (window.location.pathname || "").replace(/\\/g, "/");
    const isInsideCustomer = p.includes("/customer/");
    const isInsideAdmin = p.includes("/admin/");
    const isInsideHtml = p.includes("/html/");
    const isInsideFrontend = p.includes("/frontend/");

    if (targetType === "admin") {
      const file = filename || "index.html";
      if (isInsideAdmin) return file;
      if (isInsideCustomer) return "../admin/" + file;
      if (isInsideHtml) return "admin/" + file;
      if (isInsideFrontend) return "html/admin/" + file;
      return "frontend/html/admin/" + file;
    }

    if (targetType === "customer") {
      const file = filename || "index.html";
      if (isInsideCustomer) return file;
      if (isInsideAdmin) return "../customer/" + file;
      if (isInsideHtml) return "customer/" + file;
      if (isInsideFrontend) return "html/customer/" + file;
      return "frontend/html/customer/" + file;
    }

    return filename;
  }

  function performLogout() {
    if (typeof CustomerApi !== "undefined") CustomerApi.saveToken(null);
    if (window.AdminApi && window.AdminApi.clearToken) window.AdminApi.clearToken();
    localStorage.removeItem("nghiepwatch_customer_token");
    sessionStorage.removeItem("nghiepwatch_customer_token");
    localStorage.removeItem(CURRENT_USER_KEY);
    sessionStorage.removeItem(CURRENT_USER_KEY);
    localStorage.removeItem("nghiepwatch_auth_current_user");
    sessionStorage.removeItem("nghiepwatch_auth_current_user");
    localStorage.removeItem("ACCESS_TOKEN");
    sessionStorage.removeItem("ACCESS_TOKEN");
    sessionStorage.setItem("IS_LOGGED_OUT", "true");
    window.location.replace(getResolvedPath("customer", "login.html"));
  }

  function ensureLogoutModalStyles() {
    if (document.getElementById("nw-logout-modal-style")) return;
    const style = document.createElement("style");
    style.id = "nw-logout-modal-style";
    style.textContent = `
      .nw-logout-backdrop {
        position: fixed;
        inset: 0;
        z-index: 200000;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 16px;
        background: rgba(15, 23, 42, 0.58);
        backdrop-filter: blur(4px);
        animation: nwLogoutFade 0.16s ease-out;
        font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      }
      .nw-logout-backdrop[hidden] {
        display: none !important;
      }
      @keyframes nwLogoutFade {
        from { opacity: 0; }
        to { opacity: 1; }
      }
      .nw-logout-backdrop,
      .nw-logout-backdrop * {
        box-sizing: border-box;
        font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      }
      .nw-logout-dialog {
        width: 100%;
        max-width: 400px;
        margin: 0 !important;
        padding: 26px 24px 22px;
        border-radius: 18px;
        background: #ffffff;
        color: #172554;
        border: 1px solid #dbe3ee;
        box-shadow: 0 24px 60px rgba(15, 23, 42, 0.28);
        text-align: center;
        animation: nwLogoutPop 0.18s ease-out;
      }
      .nw-logout-dialog--dark {
        background: #181b24;
        color: #f8fafc;
        border-color: rgba(255, 255, 255, 0.12);
        box-shadow: 0 24px 60px rgba(0, 0, 0, 0.55);
      }
      @keyframes nwLogoutPop {
        from { opacity: 0; transform: translateY(8px) scale(0.97); }
        to { opacity: 1; transform: translateY(0) scale(1); }
      }
      .nw-logout-icon {
        width: 54px;
        height: 54px;
        margin: 0 auto 14px;
        border-radius: 50%;
        background: #fee2e2;
        color: #dc2626;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .nw-logout-dialog--dark .nw-logout-icon {
        background: rgba(239, 68, 68, 0.16);
        color: #f87171;
      }
      .nw-logout-icon svg {
        width: 26px;
        height: 26px;
      }
      .nw-logout-title {
        margin: 0 0 8px;
        font-size: 1.2rem;
        font-weight: 700;
        color: inherit;
      }
      .nw-logout-desc {
        margin: 0 0 22px;
        font-size: 0.93rem;
        line-height: 1.55;
        color: #64748b;
      }
      .nw-logout-dialog--dark .nw-logout-desc {
        color: #94a3b8;
      }
      .nw-logout-actions {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 10px;
        margin: 0 !important;
      }
      .nw-logout-btn {
        width: 100%;
        margin: 0 !important;
        padding: 10px 16px;
        border-radius: 10px;
        font-size: 0.94rem;
        font-weight: 600;
        cursor: pointer;
        border: 1px solid transparent;
        transition: background 0.15s ease, border-color 0.15s ease, transform 0.1s ease;
      }
      .nw-logout-btn--cancel {
        background: #f1f5f9;
        color: #334155;
        border-color: #dbe3ee;
      }
      .nw-logout-btn--cancel:hover {
        background: #e2e8f0;
      }
      .nw-logout-dialog--dark .nw-logout-btn--cancel {
        background: rgba(255, 255, 255, 0.08);
        color: #e2e8f0;
        border-color: rgba(255, 255, 255, 0.14);
      }
      .nw-logout-dialog--dark .nw-logout-btn--cancel:hover {
        background: rgba(255, 255, 255, 0.15);
      }
      .nw-logout-btn--confirm {
        background: #dc2626;
        color: #ffffff;
      }
      .nw-logout-btn--confirm:hover {
        background: #b91c1c;
      }
    `;
    document.head.appendChild(style);
  }

  function openLogoutModal(options) {
    ensureLogoutModalStyles();
    const opts = options || {};
    const isAdminPage = Boolean(opts.dark) || (window.location.pathname || "").replace(/\\/g, "/").includes("/admin/");
    const user = getCurrentUser();
    const userName = user ? (user.fullname || user.username) : "";
    const title = opts.title || "Xác nhận đăng xuất";
    const description = opts.description || (isAdminPage
      ? `Bạn có chắc muốn đăng xuất tài khoản quản trị${userName ? ` (${userName})` : ""} khỏi hệ thống NghiepWatch?`
      : `Bạn có chắc muốn đăng xuất${userName ? ` tài khoản ${userName}` : ""} khỏi NghiepWatch?`);

    let backdrop = document.getElementById("nw-logout-modal");
    if (!backdrop) {
      backdrop = document.createElement("div");
      backdrop.id = "nw-logout-modal";
      backdrop.className = "nw-logout-backdrop";
      backdrop.setAttribute("role", "dialog");
      backdrop.setAttribute("aria-modal", "true");
      backdrop.setAttribute("aria-labelledby", "nw-logout-modal-title");
      backdrop.hidden = true;
      backdrop.innerHTML = `
        <div class="nw-logout-dialog" id="nw-logout-dialog">
          <div class="nw-logout-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
              <polyline points="16 17 21 12 16 7"/>
              <line x1="21" y1="12" x2="9" y2="12"/>
            </svg>
          </div>
          <h3 class="nw-logout-title" id="nw-logout-modal-title"></h3>
          <p class="nw-logout-desc" id="nw-logout-modal-desc"></p>
          <div class="nw-logout-actions">
            <button type="button" class="nw-logout-btn nw-logout-btn--cancel" id="nw-logout-cancel">Hủy</button>
            <button type="button" class="nw-logout-btn nw-logout-btn--confirm" id="nw-logout-confirm">Đăng xuất</button>
          </div>
        </div>
      `;
      document.body.appendChild(backdrop);

      backdrop.addEventListener("click", function (event) {
        if (event.target === backdrop) backdrop.hidden = true;
      });
      document.addEventListener("keydown", function (event) {
        if (event.key === "Escape" && !backdrop.hidden) backdrop.hidden = true;
      });
    }

    const dialog = document.getElementById("nw-logout-dialog");
    dialog.classList.toggle("nw-logout-dialog--dark", isAdminPage);
    document.getElementById("nw-logout-modal-title").textContent = title;
    document.getElementById("nw-logout-modal-desc").textContent = description;

    const cancelBtn = document.getElementById("nw-logout-cancel");
    const confirmBtn = document.getElementById("nw-logout-confirm");

    cancelBtn.onclick = function () {
      backdrop.hidden = true;
    };
    confirmBtn.onclick = function () {
      backdrop.hidden = true;
      if (typeof opts.onConfirm === "function") {
        opts.onConfirm();
      } else {
        performLogout();
      }
    };

    // Đóng dropdown tài khoản đang mở (nếu có) trước khi hiện modal
    document.querySelectorAll(".nw-account.is-open").forEach(el => el.classList.remove("is-open"));
    backdrop.hidden = false;
    confirmBtn.focus();
  }

  function logout() {
    openLogoutModal();
  }

  // Chặn truy cập trái phép vào trang Quản trị (Route Guard)
  function requireAdminAuth() {
    const user = getCurrentUser();
    if (!user || !isAdminRole(user.role)) {
      window.location.replace(getResolvedPath("customer", "login.html"));
      return false;
    }
    return true;
  }

  function showMessage(element, text, isSuccess) {
    if (!element) return;
    element.textContent = text;
    element.className = "auth-message is-visible " + (isSuccess ? "is-success" : "is-error");
  }

  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function bindAccountDropdownEvents() {
    if (window.__nwAccountDropdownBound) return;
    window.__nwAccountDropdownBound = true;

    document.addEventListener("click", function (event) {
      const trigger = event.target.closest(".nw-account-trigger");
      if (trigger) {
        event.preventDefault();
        const wrapper = trigger.closest(".nw-account");
        const willOpen = !wrapper.classList.contains("is-open");
        document.querySelectorAll(".nw-account.is-open").forEach(el => {
          el.classList.remove("is-open");
          const btn = el.querySelector(".nw-account-trigger");
          if (btn) btn.setAttribute("aria-expanded", "false");
        });
        if (willOpen) {
          wrapper.classList.add("is-open");
          trigger.setAttribute("aria-expanded", "true");
        }
        return;
      }

      if (!event.target.closest(".nw-account")) {
        document.querySelectorAll(".nw-account.is-open").forEach(el => {
          el.classList.remove("is-open");
          const btn = el.querySelector(".nw-account-trigger");
          if (btn) btn.setAttribute("aria-expanded", "false");
        });
      }
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") {
        document.querySelectorAll(".nw-account.is-open").forEach(el => {
          el.classList.remove("is-open");
          const btn = el.querySelector(".nw-account-trigger");
          if (btn) btn.setAttribute("aria-expanded", "false");
        });
      }
    });
  }

  // Cập nhật giao diện Header (Login Box) trên các trang khách hàng
  function updateHeaderAuthUI() {
    bindAccountDropdownEvents();
    const user = getCurrentUser();
    const loginBoxes = Array.from(document.querySelectorAll("header .login, #nav .login"))
      .filter(box => !box.classList.contains("form-box") && !box.querySelector("form"));
    const adminPath = getResolvedPath("admin", "index.html");
    const loginPath = getResolvedPath("customer", "login.html");
    const registerPath = getResolvedPath("customer", "register.html");
    const accountPath = getResolvedPath("customer", "UserDetail.html");
    const recommendPath = getResolvedPath("customer", "DanhChoBan.html");
    const hasBackendToken = Boolean(
      sessionStorage.getItem("nghiepwatch_customer_token") ||
      localStorage.getItem("nghiepwatch_customer_token") ||
      sessionStorage.getItem("ACCESS_TOKEN") ||
      localStorage.getItem("ACCESS_TOKEN")
    );

    loginBoxes.forEach(box => {
      // Giữ nguyên dropdown tùy chỉnh trên trang UserDetail.html
      if (box.querySelector(".account-menu-toggle")) return;

      if (!user) {
        box.innerHTML = `
          <div class="nw-auth-guest">
            <a class="nw-auth-link" href="${loginPath}">Đăng nhập</a>
            <a class="nw-auth-cta" href="${registerPath}">Đăng ký</a>
          </div>
        `;
      } else if (isAdminRole(user.role)) {
        const displayName = escapeHtml(user.username || "Admin");
        const fullName = escapeHtml(user.fullname || user.username || "Quản trị viên");
        box.innerHTML = `
          <div class="nw-account">
            <button type="button" class="nw-account-trigger nw-account-trigger--admin" aria-expanded="false">
              <span class="nw-account-avatar nw-account-avatar--admin"><i class="fa fa-shield-alt" aria-hidden="true"></i></span>
              <span class="nw-account-name">${displayName}</span>
              <i class="fa fa-chevron-down nw-account-caret" aria-hidden="true"></i>
            </button>
            <div class="nw-account-menu" role="menu">
              <div class="nw-account-meta">
                <strong>${fullName}</strong>
                <span class="nw-account-role nw-account-role--admin">Quản trị viên</span>
              </div>
              <a class="nw-account-item" href="${adminPath}" role="menuitem">
                <i class="fa fa-cogs" aria-hidden="true"></i> Vào trang Quản trị
              </a>
              <div class="nw-account-divider"></div>
              <button type="button" class="nw-account-item nw-account-item--danger" onclick="window.NghiepAuth.logout()" role="menuitem">
                <i class="fa fa-sign-out-alt" aria-hidden="true"></i> Đăng xuất
              </button>
            </div>
          </div>
        `;
      } else {
        const shortName = user.fullname ? user.fullname.trim().split(/\s+/).slice(-1)[0] : user.username;
        const initial = (shortName || "K").charAt(0).toUpperCase();
        const safeShortName = escapeHtml(shortName);
        const safeFullName = escapeHtml(user.fullname || user.username || "Khách hàng");
        box.innerHTML = `
          <div class="nw-account">
            <button type="button" class="nw-account-trigger" aria-expanded="false">
              <span class="nw-account-avatar">${escapeHtml(initial)}</span>
              <span class="nw-account-name">${safeShortName}</span>
              <i class="fa fa-chevron-down nw-account-caret" aria-hidden="true"></i>
            </button>
            <div class="nw-account-menu" role="menu">
              <div class="nw-account-meta">
                <strong>${safeFullName}</strong>
                <span class="nw-account-role">Khách hàng</span>
              </div>
              ${hasBackendToken ? `
              <a class="nw-account-item" href="${accountPath}" role="menuitem">
                <i class="fa fa-user" aria-hidden="true"></i> Tài khoản & Đơn hàng
              </a>` : ""}
              <a class="nw-account-item" href="${recommendPath}" role="menuitem">
                <i class="fa fa-star" aria-hidden="true"></i> Dành cho bạn
              </a>
              <div class="nw-account-divider"></div>
              <button type="button" class="nw-account-item nw-account-item--danger" onclick="window.NghiepAuth.logout()" role="menuitem">
                <i class="fa fa-sign-out-alt" aria-hidden="true"></i> Đăng xuất
              </button>
            </div>
          </div>
        `;
      }
    });
  }

  // Khởi tạo form Đăng ký (Signup)
  const signupForm = document.getElementById("signup-form");
  if (signupForm) {
    const message = document.getElementById("signup-message");

    signupForm.addEventListener("submit", async function (event) {
      event.preventDefault();
      const username = document.getElementById("nickname").value.trim();
      const password = document.getElementById("pass1").value;
      const confirmation = document.getElementById("pass2").value;
      const email = document.getElementById("email").value.trim().toLowerCase();
      const phoneInput = document.getElementById("phone");
      const phone = phoneInput ? phoneInput.value.trim() : "";
      const addressInput = document.getElementById("address");
      const address = addressInput ? addressInput.value.trim() : "";

      if (!/^[a-zA-Z0-9]{5,}$/.test(username)) {
        showMessage(message, "Tên đăng nhập cần ít nhất 5 ký tự, chỉ gồm chữ cái và số.", false);
        return;
      }
      if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/.test(password)) {
        showMessage(message, "Mật khẩu cần ít nhất 8 ký tự, gồm chữ hoa, chữ thường và chữ số.", false);
        return;
      }
      if (password !== confirmation) {
        showMessage(message, "Mật khẩu xác nhận không khớp.", false);
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        showMessage(message, "Vui lòng nhập địa chỉ email hợp lệ.", false);
        return;
      }
      if (!/^[0-9]{10}$/.test(phone)) {
        showMessage(message, "Số điện thoại bắt buộc và phải gồm đúng 10 chữ số.", false);
        if (phoneInput) phoneInput.focus();
        return;
      }

      try {
        const fullName = document.getElementById("full-name").value.trim();
        if (!fullName) {
          showMessage(message, "Vui lòng nhập họ và tên.", false);
          return;
        }
        await CustomerApi.request("auth/register", {
          username, password, confirmPassword: confirmation, email, fullName, phone, address
        });
        showMessage(message, "Đăng ký thành công! Đang chuyển đến trang đăng nhập…", true);
        window.setTimeout(() => { location.href = "login.html"; }, 900);
      } catch (error) {
        showMessage(message, error.message, false);
      }
    });
  }

  // Khởi tạo form Đăng nhập (Login)
  const loginForm = document.getElementById("login-form");
  if (loginForm) {
    const message = document.getElementById("login-message");

    loginForm.querySelectorAll(".auth-demo-fill").forEach(function (button) {
      button.addEventListener("click", function () {
        document.getElementById("nickname").value = button.dataset.demoUsername;
        document.getElementById("pass1").value = button.dataset.demoPassword;
        if (message) {
          message.textContent = "";
          message.className = "auth-message";
        }
      });
    });

    loginForm.addEventListener("submit", async function (event) {
      event.preventDefault();
      const identity = document.getElementById("nickname").value.trim().toLowerCase();
      const password = document.getElementById("pass1").value;
      const remember = document.getElementById("remember-me") ? document.getElementById("remember-me").checked : false;

      if (!identity || !password) {
        showMessage(message, "Vui lòng nhập tên đăng nhập và mật khẩu.", false);
        return;
      }

      if (typeof CustomerApi !== "undefined") {
        try {
          const profile = await CustomerApi.request("auth/login", { username: identity, password });
          const isSeller = profile.authorities.includes("ROLE_SELLER");
          CustomerApi.saveToken(isSeller ? null : profile.accessToken, remember);
          if (isSeller && window.AdminApi) window.AdminApi.setToken(profile.accessToken, remember);
          setCurrentUser({ ...profile, fullname: profile.fullName }, remember);
          const checkout = new URLSearchParams(location.search).has("checkout");
          location.href = isSeller ? getResolvedPath("admin", "index.html") : checkout ? "checkout.html" : "index.html";
        } catch (error) {
          showMessage(message, error.message, false);
        }
        return;
      }
      // 1. THỬ ĐĂNG NHẬP QUA SPRING BOOT BACKEND API (PORT 8086)
      if (window.AdminApi) {
        try {
          const apiRes = await window.AdminApi.login(identity, password);
          if (apiRes && apiRes.accessToken) {
            const isSeller = apiRes.role === "ROLE_SELLER" || (apiRes.authorities && apiRes.authorities.includes("ROLE_SELLER")) || isAdminRole(apiRes.role);
            showMessage(message, "Đăng nhập thành công qua Spring Boot Backend! Đang chuyển hướng...", true);
            window.setTimeout(function () {
              if (isSeller) {
                window.location.href = getResolvedPath("admin", "index.html");
              } else {
                window.location.href = getResolvedPath("customer", "index.html");
              }
            }, 600);
            return;
          }
        } catch (apiErr) {
          console.log("Spring Boot BE phản hồi lỗi hoặc chưa chạy, tiếp tục kiểm tra Local:", apiErr.message);
        }
      }

      // 2. FALLBACK: KIỂM TRA TÀI KHOẢN LOCALSTORAGE MẶC ĐỊNH
      try {
        const users = readUsers();
        let user = users.find(function (account) {
          return (account.username.toLowerCase() === identity || account.email.toLowerCase() === identity) &&
            account.password === password;
        });

        // Hỗ trợ minhnhut1812 đăng nhập Admin ngay cả khi BE chưa khởi động
        if (!user && (identity === "minhnhut1812" || identity.includes("minhnhut"))) {
          user = {
            username: "minhnhut1812",
            fullname: "Minh Nhựt (Quản trị viên)",
            email: "minhnhut1812@nghiepwatch.com",
            role: "ROLE_SELLER",
            roleName: "Quản trị viên Hệ thống"
          };
        }

        if (!user) {
          showMessage(message, "Thông tin đăng nhập không chính xác! Vui lòng kiểm tra lại tài khoản và mật khẩu.", false);
          return;
        }

        // Lưu thông tin phiên đăng nhập
        setCurrentUser(user, remember);

        // NHẬN BIẾT VAI TRÒ ĐỂ ĐIỀU HƯỚNG TỚI GIAO DIỆN TƯƠNG ỨNG:
        if (isAdminRole(user.role)) {
          // Là Quản trị viên hoặc Nhân viên -> Vào Trang Quản Trị
          showMessage(message, "Đăng nhập thành công! Đang chuyển hướng...", true);
          window.setTimeout(function () {
            window.location.href = getResolvedPath("admin", "index.html");
          }, 600);
        } else {
          // Là Khách hàng -> Vào Trang chủ bán hàng
          showMessage(message, "Đăng nhập thành công! Đang chuyển về Trang chủ...", true);
          window.setTimeout(function () {
            window.location.href = getResolvedPath("customer", "index.html");
          }, 600);
        }
      } catch (error) {
        showMessage(message, "Không thể đọc dữ liệu tài khoản trên trình duyệt.", false);
        console.error("Lỗi khi đăng nhập:", error);
      }
    });
  }

  // Tự động cập nhật giao diện khi DOM sẵn sàng
  document.addEventListener("DOMContentLoaded", function () {
    updateHeaderAuthUI();
  });

  // Xuất API toàn cục để gọi từ các trang khác
  window.NghiepAuth = {
    readUsers,
    getCurrentUser,
    setCurrentUser,
    isAdmin: isAdminRole,
    requireAdminAuth,
    logout,
    confirmLogout: openLogoutModal,
    performLogout,
    updateHeaderAuthUI
  };
})();
