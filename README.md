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
│   └── bootstrap\                  # Thư viện Bootstrap & FontAwesome
│
├── ⚡ admin.html                   # Lối tắt chuyển hướng nhanh vào Trang Quản trị Admin
└── ⚡ index.html                   # Lối tắt chuyển hướng nhanh vào Trang chủ Khách hàng
```

> **Lưu ý về UI Chatbot:**
> Chatbot hiện tại chỉ mang tính tham khảo (Chat Widget bong bóng nổi ở góc phải màn hình):
> - HTML: khối `<div class="ai-chat">` trong file `customer/Index.html`
> - CSS: `frontend/css/ai-chat-demo.css`
> - JS: `frontend/js/ai-chat-demo.js`
> *(Sẽ thiết kế và tạo UI khác)*

---

## 🚀 HƯỚNG DẪN KHỞI CHẠY HỆ THỐNG

### 1. Khởi chạy Backend (Spring Boot):
* Mở thư mục `d:\DeTaiWeb\backend\` trong IntelliJ IDEA / Eclipse và nhấn **Run** file `EshopApplication.java` (hoặc chạy `./mvnw spring-boot:run`).
* **URL Backend API**: `http://localhost:8086/api`

### 2. Khởi chạy Frontend:
* Mở qua Live Server hoặc mở trực tiếp trên trình duyệt:
  * **Trang Quản trị Admin**: [frontend/html/admin/index.html](frontend/html/admin/index.html)
  * **Trang Khách hàng**: [frontend/html/customer/Index.html](frontend/html/customer/Index.html)

