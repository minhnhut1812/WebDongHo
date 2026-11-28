# NGHIEPWATCH - DỰ ÁN WEBSITE ĐỒNG HỒ CAO CẤP & HỆ THỐNG QUẢN TRỊ ADMIN

Dự án được cấu trúc phân tách rõ ràng thành hai phần: **Backend (BE)** và **Frontend (FE)**.

---

## 📁 CẤU TRÚC THƯ MỤC CHÍNH

```
d:\DeTaiWeb\
│
├── 📂 backend\                     # MÃ NGUỒN BACKEND ADMIN (Spring Boot 3 + JPA + MariaDB)
│   ├── src\main\java\com\example\eshop\
│   │   ├── EshopApplication.java   # File khởi chạy chính của Backend (main method)
│   │   ├── api\admin\              # REST API Quản trị (Dashboard, Products, Orders, Customers, Staff, Analytics)
│   │   ├── repository\             # Spring Data JPA Repositories
│   │   ├── service\                # Business Logic Services
│   │   └── security\               # Spring Security 6 + JWT + BCrypt
│   ├── src\main\resources\
│   │   └── application.properties  # Cấu hình Port 8086, CSDL MariaDB: localhost:3307/eshop
│   ├── pom.xml                     # Cấu hình thư viện Maven
│   └── .env                        # Biến môi trường
│
├── 📂 frontend\                    # MÃ NGUỒN FRONTEND GIAO DIỆN WEB
│   ├── html\
│   │   ├── admin\                  # Giao diện Quản trị viên (index.html, components/)
│   │   └── customer\               # Giao diện Khách hàng (Index.html, DangNhap.html, DongHo.html...)
│   ├── css\
│   │   ├── admin\                  # CSS module cho từng chức năng Admin
│   │   └── customer\               # CSS trang bán hàng
│   ├── js\
│   │   ├── admin\                  # JS điều khiển Admin (api.js, data.js, products.js, orders.js...)
│   │   ├── customer\               # JS chức năng khách hàng
│   │   └── auth-demo.js            # Điều hướng xác thực & phân quyền đăng nhập
│   ├── img\                        # Hình ảnh đồng hồ, banner, logo
│   └── bootstrap-5.0.2-dist\       # Thư viện Bootstrap & FontAwesome
│
├── ⚡ admin.html                   # Lối tắt chuyển hướng nhanh vào Trang Quản trị Admin
├── ⚡ index.html                   # Lối tắt chuyển hướng nhanh vào Trang chủ Khách hàng
├── 🚀 run-backend.bat              # Script 1-click khởi động Spring Boot Backend (Port 8086)
└── 🚀 run-frontend.bat             # Script 1-click khởi động Frontend Web Server (Port 8002)
```

---

## 🚀 HƯỚNG DẪN KHỞI CHẠY HỆ THỐNG

### 1. Khởi chạy Backend (Spring Boot):
* **Cách 1**: Nhấp đúp chuột vào file `run-backend.bat` tại thư mục gốc `d:\DeTaiWeb\`.
* **Cách 2**: Mở thư mục `d:\DeTaiWeb\backend\` trong IntelliJ IDEA / Eclipse và nhấn **Run** file `EshopApplication.java`.
* **URL Backend API**: `http://localhost:8086/api`

### 2. Khởi chạy Frontend:
* **Cách 1**: Nhấp đúp chuột vào file `run-frontend.bat`.
* **Cách 2**: Mở trình duyệt và truy cập:
  * **Trang Quản trị Admin**: [http://localhost:8002/frontend/html/admin/index.html](http://localhost:8002/frontend/html/admin/index.html)
  * **Trang Khách hàng**: [http://localhost:8002/frontend/html/customer/Index.html](http://localhost:8002/frontend/html/customer/Index.html)

---

## 🔐 TÀI KHOẢN ĐĂNG NHẬP MẪU

| Tài khoản | Mật khẩu | Quyền | Giao diện tự động chuyển vào |
| :--- | :--- | :--- | :--- |
| `admin_nghiep` | `Watch1234` | Quản trị viên (`ROLE_SELLER`) | Giao diện Quản trị Admin |
| `seller1` | `123456` | Quản trị viên (`ROLE_SELLER`) | Giao diện Quản trị Admin |
| `demo01` | `Watch1234` | Khách hàng (`ROLE_CUSTOMER`) | Trang chủ mua sắm Khách hàng |
| `customer1` | `123456` | Khách hàng (`ROLE_CUSTOMER`) | Trang chủ mua sắm Khách hàng |
