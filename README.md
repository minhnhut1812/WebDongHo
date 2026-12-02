# NGHIEPWATCH — Website Bán Đồng Hồ & Hệ Thống Quản Trị (Đồ án Lập trình WWW - Java)

Ứng dụng web thương mại điện tử bán đồng hồ chính hãng (**NghiepWatch**), xây dựng theo kiến trúc tách biệt **RESTful Backend (Spring Boot 3 + MariaDB)** và **Frontend (HTML5/CSS3/Bootstrap 5/Vanilla JS)**, có phân quyền bằng **Spring Security 6 + JWT** và tích hợp gợi ý sản phẩm, trợ lý tư vấn AI.

---

## 1. Công nghệ sử dụng

| Tầng | Công nghệ |
| :--- | :--- |
| **Backend** | Java 17, Spring Boot 3.5.7, Spring Web MVC, Spring Data JPA (Hibernate), Bean Validation (`jakarta.validation`) |
| **Bảo mật** | Spring Security 6, Stateless JWT (`jjwt 0.12.6`), BCrypt PasswordEncoder, CORS |
| **Cơ sở dữ liệu** | MariaDB (`mariadb-java-client`), script khởi tạo sẵn [`backend/import_eshop.sql`](backend/import_eshop.sql) |
| **AI & Gợi ý** | Spring AI 1.1.0 (`spring-ai-starter-model-google-genai`, `spring-ai-vector-store`), `RecommendService` cá nhân hóa |
| **Frontend** | HTML5, CSS3, Bootstrap 5, FontAwesome 5, Chart.js, Fetch API |
| **Kiểm thử** | JUnit 5, Mockito, Spring Boot Test (`spring-boot-starter-test`, `spring-security-test`) |

---

## 2. Chức năng chính của hệ thống

### Phân hệ Khách hàng (`ROLE_CUSTOMER` & Khách vãng lai)
- **Trang chủ & Danh mục sản phẩm**: Xem danh sách đồng hồ phân trang, lọc theo danh mục, tìm kiếm theo từ khóa, xem chi tiết sản phẩm và tồn kho thời gian thực.
- **Gợi ý cá nhân hóa (`Dành cho bạn`)**: Tự động ghi nhận lịch sử sản phẩm đã xem và từ khóa tìm kiếm, tính điểm gợi ý qua `RecommendService` (`GET /api/recommend`).
- **Giỏ hàng & Thanh toán hợp nhất**: Thêm/sửa/xóa sản phẩm trong giỏ có kiểm tra tồn kho thực tế, tự điền thông tin người nhận từ tài khoản đã đăng nhập, hỗ trợ **COD** và **Chuyển khoản ngân hàng (`BANKING`)** kèm xác nhận thanh toán.
- **Tài khoản & Lịch sử đơn hàng (`UserDetail.html`)**: Xem/cập nhật thông tin cá nhân (kiểm tra trùng email, định dạng SĐT), đổi mật khẩu có kiểm tra mật khẩu cũ, xem & lọc lịch sử đơn hàng theo ngày/giá/trạng thái/từ khóa, xem chi tiết từng đơn.
- **Trợ lý tư vấn AI**: Chat widget nổi trên toàn bộ trang khách hàng (`POST /api/chat`), lưu ngữ cảnh hội thoại và hỗ trợ tra cứu sản phẩm.

### Phân hệ Quản trị (`ROLE_SELLER`)
- **Dashboard tổng quan**: KPI doanh thu, đơn hàng, tồn kho thấp, biểu đồ trực quan.
- **Quản lý Sản phẩm & Danh mục**: CRUD đầy đủ lưu trực tiếp MariaDB, tìm kiếm, sắp xếp, cảnh báo sắp hết/hết hàng, kiểm tra ràng buộc toàn vẹn (409 Conflict).
- **Quản lý Đơn hàng**: Xem danh sách đơn, tạo đơn trực tiếp tại quầy, cập nhật trạng thái (`NEW → PAID → SHIPPING → DONE / CANCELLED`), đồng bộ hóa đơn theo SĐT.
- **Quản lý Khách hàng, Nhân viên & Thống kê**: Tra cứu khách hàng/lịch sử mua, quản lý tài khoản nhân viên, báo cáo doanh thu.

---

## 3. Kiến trúc & Cấu trúc thư mục

Backend tuân thủ phân tầng rõ ràng **Controller → Service → Repository → Entity/DTO**, không trả trực tiếp JPA Entity ra REST API, và xử lý ngoại lệ tập trung tại `ApiExceptionHandler` (`@RestControllerAdvice`).

```text
WebDongHo/
├── backend/
│   ├── import_eshop.sql                        # Script tạo bảng & dữ liệu mẫu CSDL eshop
│   ├── pom.xml                                 # Cấu hình Maven (Java 17, Spring Boot 3.5.7)
│   └── src/
│       ├── main/
│       │   ├── java/com/example/eshop/
│       │   │   ├── EshopApplication.java       # Điểm khởi chạy Spring Boot
│       │   │   ├── config/                     # FrontendWebConfig (phục vụ FE tại port 8086)
│       │   │   ├── security/                   # SecurityConfig, JwtService, JwtAuthenticationFilter
│       │   │   ├── api/                        # REST Controllers (Public, Customer, Order, Recommend)
│       │   │   │   ├── ApiExceptionHandler.java# Xử lý lỗi tập trung (400, 404, 409)
│       │   │   │   └── admin/                  # REST Controllers quản trị (/api/admin/**)
│       │   │   ├── ai/                         # ChatController, ShopAssistant, ShoppingAgentTools
│       │   │   ├── dto/                        # Request/Response DTOs có @Valid
│       │   │   ├── service/                    # Business Logic & @Transactional
│       │   │   ├── repository/                 # Spring Data JPA Repositories & @Query
│       │   │   └── entity/                     # JPA Entities (User, Product, Category, Order, OrderDetail...)
│       │   └── resources/
│       │       └── application.properties      # Cấu hình port 8086, MariaDB, JWT, Spring AI
│       └── test/
│           └── java/com/example/eshop/api/
│               └── CustomerAccountApiControllerTest.java
├── frontend/
│   ├── html/
│   │   ├── customer/                           # index, watches, product-details, DanhChoBan, checkout, UserDetail, about, login, register
│   │   └── admin/                              # index.html (SPA Quản trị)
│   ├── css/                                    # Stylesheets cho Customer, Admin, Chatbot
│   ├── js/
│   │   ├── customer/                           # customer-api, product, productDetail, giohang, recommend, tracking, ai-chat-widget
│   │   ├── admin/                              # api, app, data, dashboard, products, categories, orders, customers, staff, analytics
│   │   └── auth-demo.js                        # Quản lý xác thực JWT, header tài khoản & modal đăng xuất
│   ├── img/                                    # Hình ảnh đồng hồ, banner, logo
│   ├── bootstrap/                              # Bootstrap 5
│   └── fontawesome-free-5.15.4-web/            # FontAwesome CSS & webfonts
├── index.html                                  # Chuyển hướng nhanh vào trang chủ Khách hàng
└── admin.html                                  # Chuyển hướng nhanh vào trang Quản trị
```

---

## 4. Hướng dẫn cài đặt & khởi chạy (Clone về là chạy được)

### Yêu cầu môi trường
- **JDK 17** trở lên
- **MariaDB** 10.x / 11.x (hoặc MySQL tương thích)
- **IntelliJ IDEA** (khuyên dùng, có sẵn Maven tích hợp) hoặc **Maven 3.9+**

### Bước 1: Clone repository
```bash
git clone https://github.com/minhnhut1812/WebDongHo.git
cd WebDongHo
```

### Bước 2: Tạo CSDL & Import dữ liệu mẫu
1. Tạo database tên `eshop` trong MariaDB (utf8mb4):
   ```sql
   CREATE DATABASE IF NOT EXISTS eshop CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```
2. Import file [`backend/import_eshop.sql`](backend/import_eshop.sql) vào database `eshop`:
   - Qua dòng lệnh:
     ```bash
     mysql -u root -p -P 3307 eshop < backend/import_eshop.sql
     ```
   - Hoặc mở bằng HeidiSQL / DBeaver / phpMyAdmin → chọn database `eshop` → chạy file `backend/import_eshop.sql`.

### Bước 3: Kiểm tra cấu hình kết nối
Mở [`backend/src/main/resources/application.properties`](backend/src/main/resources/application.properties) và điều chỉnh thông tin MariaDB cho khớp máy của bạn (giữ nguyên `server.port=8086`):
```properties
server.port=8086
spring.datasource.url=jdbc:mariadb://localhost:3307/eshop
spring.datasource.username=root
spring.datasource.password=sapassword
```

*(Tùy chọn cho Chatbot AI)*: Tạo file `backend/.env` chứa khóa Gemini API:
```env
GEMINI_API_KEY=your_gemini_api_key_here
```

### Bước 4: Khởi chạy ứng dụng
- Mở thư mục `backend/` bằng **IntelliJ IDEA**, chờ Maven tải xong dependencies rồi bấm **Run** file `EshopApplication.java`.
- Hoặc nếu máy đã cài Maven CLI:
  ```bash
  cd backend
  mvn spring-boot:run
  ```

### Bước 5: Truy cập giao diện Web
Spring Boot đã được cấu hình (`FrontendWebConfig`) để phục vụ trực tiếp thư mục `frontend/` tại cùng cổng `8086` (không cần bật Live Server riêng, đồng thời vẫn hỗ trợ chạy qua VS Code Live Server nếu muốn):
- **Trang chủ Khách hàng**: http://localhost:8086
- **Trang Quản trị Admin**: http://localhost:8086/admin.html
- **REST API Base URL**: `http://localhost:8086/api`

---

## 5. Tài liệu REST API chính

### Quy ước mã trạng thái HTTP
| Mã | Ý nghĩa áp dụng trong dự án |
| :--- | :--- |
| `200 OK` / `201 Created` / `204 No Content` | Thao tác thành công (đọc/cập nhật, tạo mới, xóa) |
| `400 Bad Request` | Lỗi validation (`@Valid`), sai định dạng, vượt tồn kho, khoảng ngày/giá không hợp lệ |
| `401 Unauthorized` | Thiếu hoặc hết hạn JWT Bearer Token |
| `403 Forbidden` | Đã đăng nhập nhưng không đúng vai trò (`ROLE_CUSTOMER` / `ROLE_SELLER`) |
| `404 Not Found` | Không tìm thấy tài nguyên (`NotFoundException`) |
| `409 Conflict` | Trùng lặp dữ liệu hoặc vi phạm khóa ngoại (`DataIntegrityViolationException`) |

### Các nhóm Endpoint chính

| Nhóm | Method & URI | Quyền | Mô tả |
| :--- | :--- | :--- | :--- |
| **Xác thực** | `POST /api/auth/login`, `POST /api/auth/register` | Public | Đăng nhập cấp JWT / Đăng ký tài khoản khách hàng |
| **Sản phẩm & Danh mục** | `GET /api/products`, `GET /api/products/{id}`, `GET /api/categories` | Public | Tra cứu, tìm kiếm, phân trang sản phẩm và danh mục |
| **Gợi ý sản phẩm** | `GET /api/recommend?viewed=...&keywords=...&limit=8` | Public | Gợi ý đồng hồ theo lịch sử xem & tìm kiếm |
| **AI Chat** | `POST /api/chat` | Public | Hỏi đáp tư vấn đồng hồ với Spring AI |
| **Tài khoản khách** | `GET/PUT /api/customer/profile`, `PUT /api/customer/password` | `ROLE_CUSTOMER` | Xem/cập nhật hồ sơ, đổi mật khẩu |
| **Đơn hàng khách** | `GET /api/customer/orders`, `GET /api/customer/orders/{id}` | `ROLE_CUSTOMER` | Lọc & xem chi tiết lịch sử đơn hàng của chính khách |
| **Đặt hàng & Thanh toán** | `GET /api/orders/checkout-info`, `POST /api/orders/preview`, `POST /api/orders`, `POST /api/orders/{id}/pay`, `GET /api/orders/{id}` | `ROLE_CUSTOMER` | Tự điền thông tin, kiểm tra tồn kho, đặt hàng và xác nhận chuyển khoản |
| **Quản trị Admin** | `/api/admin/dashboard/**`, `/api/admin/products/**`, `/api/admin/orders/**`, `/api/admin/customers/**`, `/api/admin/staff/**`, `/api/admin/analytics/**` | `ROLE_SELLER` | Toàn bộ nghiệp vụ quản trị hệ thống |

---

## 6. Kiểm thử (Testing)

Chạy bộ Unit Test trong `backend/src/test/`:
- Trong **IntelliJ IDEA**: Chuột phải vào thư mục `backend/src/test` → **Run 'All Tests'**.
- Hoặc bằng Maven CLI:
  ```bash
  cd backend
  mvn test
  ```
Hiện có test cho `CustomerAccountApiControllerTest` kiểm thử các kịch bản thành công và lỗi (lọc đơn hàng của đúng khách, từ chối khoảng ngày đảo ngược, từ chối sai mật khẩu hiện tại, lỗi 404 đơn không tồn tại).

---

## 7. Quy trình Git, Minh bạch sử dụng AI & Hồ sơ nộp bài

- **Lịch sử Git**: Giữ nguyên toàn bộ lịch sử commit của từng thành viên trên các nhánh tính năng (`admin`, `Bao`, `nguyen`, `ky`, `customer` → `main`), **không squash commit**.
- **Minh bạch AI**: Nhóm sử dụng công cụ AI hỗ trợ phát triển/gỡ lỗi và khai báo đầy đủ trong **Nhật ký sử dụng AI** (`MauNhatKyAI_SinhVien.docx`), nêu rõ lỗi AI gặp phải và cách nhóm kiểm tra, chỉnh sửa.

### Bảng tự kiểm tra trước khi nộp đồ án (theo tiêu chí môn Lập trình WWW)
- [x] Clone repository về, import `backend/import_eshop.sql` và chạy theo README là khởi động được toàn bộ hệ thống tại `http://localhost:8086`.
- [x] Phân tầng rõ ràng Controller – Service – Repository – DTO, bảo mật Spring Security 6 + JWT, xử lý lỗi chuẩn HTTP tại `ApiExceptionHandler`.
- [x] Đã dọn dẹp các file cũ/mã thừa và giữ nguyên lịch sử commit các thành viên.
- [ ] Bổ sung thêm Unit/Integration Test cho tầng Service & Controller và đảm bảo toàn bộ test pass.
- [ ] Thêm thư viện Swagger/OpenAPI (`springdoc-openapi-starter-webmvc-ui`) để xuất tài liệu API tự động tại `/swagger-ui.html`.
- [ ] Xuất và đặt file **Postman Collection** vào repository.
- [ ] Hoàn thiện và nộp **Nhật ký sử dụng AI + Báo cáo tự đánh giá** (`MauNhatKyAI_SinhVien.docx`) vào repository.
- [ ] Mỗi thành viên nộp **Phiếu đánh giá chéo** (`MauDanhGiaCheo_thanhvien.docx`) trên LMS và chuẩn bị ôn tập đọc hiểu + sửa mã trực tiếp cho buổi bảo vệ.
