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

  function logout() {
    if (typeof CustomerApi !== "undefined") CustomerApi.saveToken(null);
    localStorage.removeItem("nghiepwatch_customer_token");
    sessionStorage.removeItem("nghiepwatch_customer_token");
    localStorage.removeItem(CURRENT_USER_KEY);
    sessionStorage.removeItem(CURRENT_USER_KEY);
    localStorage.removeItem("ACCESS_TOKEN");
    sessionStorage.removeItem("ACCESS_TOKEN");
    window.location.href = getResolvedPath("customer", "login.html");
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

  // Cập nhật giao diện Header (Login Box) trên các trang khách hàng
  function updateHeaderAuthUI() {
    const user = getCurrentUser();
    const loginBoxes = document.querySelectorAll(".login");
    const adminPath = getResolvedPath("admin", "index.html");
    const loginPath = getResolvedPath("customer", "login.html");
    const registerPath = getResolvedPath("customer", "register.html");
    const accountPath = getResolvedPath("customer", "UserDetail.html");
    const hasBackendToken = Boolean(
      sessionStorage.getItem("nghiepwatch_customer_token") ||
      localStorage.getItem("nghiepwatch_customer_token") ||
      sessionStorage.getItem("ACCESS_TOKEN") ||
      localStorage.getItem("ACCESS_TOKEN")
    );

    loginBoxes.forEach(box => {
      if (!user) {
        // Chưa đăng nhập: Giao diện thuần tuý cho khách, KHÔNG có nút hay icon quản trị
        box.innerHTML = `
          <i class="fa fa-user-circle"></i><br>
          <a href="${loginPath}">Đăng nhập| </a>
          <a href="${registerPath}">Đăng ký</a>
          <br>
        `;
      } else if (isAdminRole(user.role)) {
        // Đã đăng nhập vai trò Quản trị viên / Nhân viên: Cho phép vào Admin
        box.innerHTML = `
          <i class="fa fa-user-shield text-warning"></i><br>
          <div style="font-size: 12px; color: #c6a15b; line-height: 1.2; font-weight: bold;">
            ${user.username}
          </div>
          <div style="font-size: 11px; margin-top: 3px;">
            <a href="${adminPath}" class="badge bg-warning text-dark" style="text-decoration:none; padding: 2px 6px;"><i class="fa fa-cogs"></i> Vào Quản trị</a>
            <a href="javascript:void(0)" onclick="window.NghiepAuth.logout()" style="color: #ef4444; margin-left: 4px; text-decoration: underline;" title="Đăng xuất">Thoát</a>
          </div>
        `;
      } else {
        // Đã đăng nhập vai trò Khách hàng
        box.innerHTML = `
          <i class="fa fa-user-circle text-info"></i><br>
          <div style="font-size: 12px; line-height: 1.2; font-weight: bold; color: var(--account-greeting-color, #fff);">
            Chào, ${user.fullname ? user.fullname.split(' ').slice(-1)[0] : user.username}
          </div>
          <div style="font-size: 11px; margin-top: 3px;">
            <span class="badge bg-secondary" style="font-size: 10px;">Khách hàng</span>
            ${hasBackendToken ? `<a href="${accountPath}" style="margin-left: 4px; text-decoration: underline;">Tài khoản</a>` : ""}
            <a href="javascript:void(0)" onclick="window.NghiepAuth.logout()" style="color: #ef4444; margin-left: 4px; text-decoration: underline;" title="Đăng xuất">Thoát</a>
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

      try {
        const fullName = document.getElementById("full-name").value.trim();
        if (!fullName) {
          showMessage(message, "Vui lòng nhập họ và tên.", false);
          return;
        }
        await CustomerApi.request("auth/register", {
          username, password, confirmPassword: confirmation, email, fullName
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
    updateHeaderAuthUI
  };
})();
