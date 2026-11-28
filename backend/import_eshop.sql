-- IMPORT LAI TOAN BO DATABASE eshop
-- Canh bao: DROP DATABASE se xoa database eshop cu neu dang ton tai.
DROP DATABASE IF EXISTS `eshop`;
CREATE DATABASE `eshop` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `eshop`;
SET FOREIGN_KEY_CHECKS = 0;

-- 1. Tao cau truc cac bang
CREATE TABLE IF NOT EXISTS `category` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `name` varchar(100) NOT NULL,
  `description` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_category_name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `users` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `username` varchar(50) NOT NULL,
  `password` varchar(100) NOT NULL,
  `full_name` varchar(100) NOT NULL,
  `email` varchar(100) NOT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `address` varchar(255) DEFAULT NULL,
  `role` varchar(30) NOT NULL DEFAULT 'ROLE_CUSTOMER',
  `enabled` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_users_username` (`username`),
  UNIQUE KEY `uq_users_email` (`email`),
  CONSTRAINT `ck_users_role` CHECK (`role` in ('ROLE_SELLER','ROLE_CUSTOMER'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `product` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `name` varchar(150) NOT NULL,
  `description` varchar(500) DEFAULT NULL,
  `price` decimal(15,2) NOT NULL,
  `quantity` int(11) NOT NULL DEFAULT 0,
  `image_url` varchar(500) DEFAULT NULL,
  `category_id` bigint(20) NOT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `fk_product_category` (`category_id`),
  KEY `idx_product_name` (`name`),
  CONSTRAINT `fk_product_category` FOREIGN KEY (`category_id`) REFERENCES `category` (`id`),
  CONSTRAINT `ck_product_price` CHECK (`price` >= 0),
  CONSTRAINT `ck_product_quantity` CHECK (`quantity` >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `orders` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `order_date` datetime NOT NULL DEFAULT current_timestamp(),
  `customer_name` varchar(100) NOT NULL,
  `phone` varchar(20) NOT NULL,
  `address` varchar(255) NOT NULL,
  `note` varchar(500) DEFAULT NULL,
  `payment_method` varchar(20) NOT NULL,
  `status` varchar(20) NOT NULL DEFAULT 'NEW',
  `total_amount` decimal(15,2) NOT NULL,
  `user_id` bigint(20) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `fk_orders_user` (`user_id`),
  CONSTRAINT `fk_orders_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `order_detail` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `order_id` bigint(20) NOT NULL,
  `product_id` bigint(20) NOT NULL,
  `quantity` int(11) NOT NULL,
  `unit_price` decimal(15,2) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `fk_od_order` (`order_id`),
  KEY `fk_od_product` (`product_id`),
  CONSTRAINT `fk_od_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_od_product` FOREIGN KEY (`product_id`) REFERENCES `product` (`id`),
  CONSTRAINT `ck_od_quantity` CHECK (`quantity` > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Nap du lieu theo thu tu phu thuoc
INSERT INTO `category` (`id`, `name`, `description`) VALUES (1, 'Đồng hồ nam', 'Các mẫu đồng hồ đeo tay dành cho nam giới');
INSERT INTO `category` (`id`, `name`, `description`) VALUES (2, 'Đồng hồ nữ', 'Đồng hồ thời trang và thanh lịch dành cho nữ');
INSERT INTO `category` (`id`, `name`, `description`) VALUES (3, 'Đồng hồ đôi', 'Các mẫu đồng hồ thiết kế đồng điệu cho cặp đôi');
INSERT INTO `category` (`id`, `name`, `description`) VALUES (4, 'Đồng hồ trẻ em', 'Đồng hồ dễ sử dụng dành cho trẻ em');
INSERT INTO `category` (`id`, `name`, `description`) VALUES (5, 'Đồng hồ thông minh', 'Smartwatch theo dõi sức khỏe và thông báo');
INSERT INTO `category` (`id`, `name`, `description`) VALUES (6, 'Đồng hồ thể thao', 'Đồng hồ phục vụ vận động và luyện tập');
INSERT INTO `category` (`id`, `name`, `description`) VALUES (7, 'Đồng hồ cơ', 'Đồng hồ sử dụng bộ máy cơ tự động hoặc lên dây');
INSERT INTO `category` (`id`, `name`, `description`) VALUES (8, 'Đồng hồ pin Quartz', 'Đồng hồ sử dụng bộ máy thạch anh chạy pin');
INSERT INTO `category` (`id`, `name`, `description`) VALUES (9, 'Đồng hồ điện tử', 'Đồng hồ hiển thị số và các chức năng điện tử');
INSERT INTO `category` (`id`, `name`, `description`) VALUES (10, 'Đồng hồ thời trang', 'Đồng hồ chú trọng kiểu dáng và phong cách');
INSERT INTO `category` (`id`, `name`, `description`) VALUES (11, 'Đồng hồ cao cấp', 'Các mẫu đồng hồ thuộc phân khúc cao cấp');
INSERT INTO `category` (`id`, `name`, `description`) VALUES (12, 'Đồng hồ dây da', 'Đồng hồ sử dụng dây đeo bằng da');
INSERT INTO `category` (`id`, `name`, `description`) VALUES (13, 'Đồng hồ dây kim loại', 'Đồng hồ sử dụng dây hoặc vỏ kim loại');
INSERT INTO `category` (`id`, `name`, `description`) VALUES (14, 'Đồng hồ dây silicone', 'Đồng hồ sử dụng dây silicone hoặc cao su');
INSERT INTO `category` (`id`, `name`, `description`) VALUES (15, 'Phụ kiện đồng hồ', 'Dây thay thế và phụ kiện chăm sóc đồng hồ');

INSERT INTO `users` (`id`, `username`, `password`, `full_name`, `email`, `phone`, `address`, `role`, `enabled`, `created_at`) VALUES (1, 'seller1', '$2a$10$uPUNNrC1JUnzBYDZD6AQBe.swyBhdnARmWl.Ctpo737mZZF4hejyS', 'Trần Văn Bán', 'seller1@eshop.vn', '0901000001', '12 Nguyễn Văn Bảo, Gò Vấp, TP.HCM', 'ROLE_SELLER', 1, '2026-10-29 20:55:34');
INSERT INTO `users` (`id`, `username`, `password`, `full_name`, `email`, `phone`, `address`, `role`, `enabled`, `created_at`) VALUES (2, 'seller2', '$2a$10$uPUNNrC1JUnzBYDZD6AQBe.swyBhdnARmWl.Ctpo737mZZF4hejyS', 'Lê Thị Hàng', 'seller2@eshop.vn', '0901000002', '45 Lê Lợi, Quận 1, TP.HCM', 'ROLE_SELLER', 1, '2026-10-29 20:55:34');
INSERT INTO `users` (`id`, `username`, `password`, `full_name`, `email`, `phone`, `address`, `role`, `enabled`, `created_at`) VALUES (3, 'customer1', '$2a$10$uPUNNrC1JUnzBYDZD6AQBe.swyBhdnARmWl.Ctpo737mZZF4hejyS', 'Nguyễn Văn Mua', 'customer1@gmail.com', '0912000001', '78 Phan Văn Trị, Bình Thạnh, TP.HCM', 'ROLE_CUSTOMER', 1, '2026-10-29 20:55:34');
INSERT INTO `users` (`id`, `username`, `password`, `full_name`, `email`, `phone`, `address`, `role`, `enabled`, `created_at`) VALUES (4, 'customer2', '$2a$10$uPUNNrC1JUnzBYDZD6AQBe.swyBhdnARmWl.Ctpo737mZZF4hejyS', 'Phạm Thị Sắm', 'customer2@gmail.com', '0912000002', '9 Võ Văn Ngân, Thủ Đức, TP.HCM', 'ROLE_CUSTOMER', 1, '2026-10-29 20:55:34');
INSERT INTO `users` (`id`, `username`, `password`, `full_name`, `email`, `phone`, `address`, `role`, `enabled`, `created_at`) VALUES (5, 'locked', '$2a$10$uPUNNrC1JUnzBYDZD6AQBe.swyBhdnARmWl.Ctpo737mZZF4hejyS', 'Tài Khoản Khoá', 'locked@gmail.com', '0912000009', 'TP.HCM', 'ROLE_CUSTOMER', 0, '2026-10-29 20:55:34');
INSERT INTO `users` (`id`, `username`, `password`, `full_name`, `email`, `phone`, `address`, `role`, `enabled`, `created_at`) VALUES (6, 'hoangky1102005', '$2a$10$sTOnsu2JdTzOr7ErNNtQlOlVBfQBF07sXdqmrqfVbwF7Yvc4pP81K', 'Kỳ Trịnh Hoàng', 'trinhhoangky2005@gmail.com', '0343610620', '221/4 Đặng Văn Bi', 'ROLE_CUSTOMER', 1, '2026-10-30 17:45:17');

INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (1, 'Casio MTP-V001L-1B', 'Đồng hồ nam Quartz, mặt số cổ điển, dây da, chống nước cơ bản', 650000.00, 35, 'https://placehold.co/400x300?text=Casio%20MTP-V001L-1B', 8, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (2, 'Casio MTP-VD01D-1E', 'Đồng hồ nam mặt lớn, dây thép không gỉ, lịch ngày', 1250000.00, 28, 'https://placehold.co/400x300?text=Casio%20MTP-VD01D-1E', 13, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (3, 'Casio AE-1200WH-1A', 'Đồng hồ điện tử World Time, nhiều múi giờ, pin dài', 1150000.00, 42, 'https://placehold.co/400x300?text=Casio%20AE-1200WH-1A', 9, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (4, 'Casio F-91W-1', 'Đồng hồ điện tử nhỏ gọn, báo thức và bấm giờ', 450000.00, 60, 'https://placehold.co/400x300?text=Casio%20F-91W-1', 9, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (5, 'Casio G-Shock GA-2100-1A', 'Thiết kế Carbon Core Guard, chống va đập, chống nước 200 mét', 2850000.00, 20, 'https://placehold.co/400x300?text=Casio%20G-Shock%20GA-2100-1A', 6, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (6, 'Casio G-Shock DW-5600E-1V', 'Đồng hồ thể thao vuông, chống sốc, đèn LED', 2100000.00, 24, 'https://placehold.co/400x300?text=Casio%20G-Shock%20DW-5600E-1V', 6, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (7, 'Casio Edifice EFV-100D-1A', 'Đồng hồ nam mặt số tối giản, vỏ và dây thép', 2350000.00, 16, 'https://placehold.co/400x300?text=Casio%20Edifice%20EFV-100D-1A', 13, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (8, 'Casio MTP-1302D-7A1', 'Đồng hồ Quartz mặt trắng, lịch ngày, dây thép', 1450000.00, 30, 'https://placehold.co/400x300?text=Casio%20MTP-1302D-7A1', 13, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (9, 'Casio LTP-V005D-1B', 'Đồng hồ nữ mặt nhỏ, dây thép không gỉ', 890000.00, 32, 'https://placehold.co/400x300?text=Casio%20LTP-V005D-1B', 2, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (10, 'Casio LTP-1302D-7A1', 'Đồng hồ nữ thanh lịch, mặt số dễ đọc, dây kim loại', 1350000.00, 25, 'https://placehold.co/400x300?text=Casio%20LTP-1302D-7A1', 2, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (11, 'Seiko 5 Sports SRPD55K1', 'Đồng hồ cơ tự động, mặt đen, vỏ thép, phong cách thể thao', 6500000.00, 12, 'https://placehold.co/400x300?text=Seiko%205%20Sports%20SRPD55K1', 7, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (12, 'Seiko 5 Sports SRPE55K1', 'Đồng hồ automatic 3 kim, lịch ngày và thứ', 6200000.00, 10, 'https://placehold.co/400x300?text=Seiko%205%20Sports%20SRPE55K1', 7, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (13, 'Seiko Presage Cocktail Time SRPB43J1', 'Đồng hồ cơ mặt xanh họa tiết sunray, kính Hardlex', 11200000.00, 7, 'https://placehold.co/400x300?text=Seiko%20Presage%20Cocktail%20Time%20SRPB43J1', 11, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (14, 'Seiko Prospex SRPE93K1', 'Đồng hồ lặn tự động, vỏ thép, chống nước chuyên dụng', 11800000.00, 6, 'https://placehold.co/400x300?text=Seiko%20Prospex%20SRPE93K1', 6, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (15, 'Seiko SUR311P1', 'Đồng hồ Quartz nam, mặt xanh, dây thép', 4200000.00, 14, 'https://placehold.co/400x300?text=Seiko%20SUR311P1', 8, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (16, 'Seiko SUR533P1', 'Đồng hồ nữ Quartz thanh lịch, mặt số tối giản', 3900000.00, 15, 'https://placehold.co/400x300?text=Seiko%20SUR533P1', 2, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (17, 'Citizen Eco-Drive BM8475-00F', 'Đồng hồ nam năng lượng ánh sáng Eco-Drive, dây vải', 5200000.00, 11, 'https://placehold.co/400x300?text=Citizen%20Eco-Drive%20BM8475-00F', 8, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (18, 'Citizen Eco-Drive AW1236-03A', 'Đồng hồ nam mặt trắng, bộ máy Eco-Drive', 4800000.00, 13, 'https://placehold.co/400x300?text=Citizen%20Eco-Drive%20AW1236-03A', 8, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (19, 'Citizen Tsuyosa NJ0150-81Z', 'Đồng hồ cơ tự động, mặt màu nổi bật, dây thép', 8900000.00, 8, 'https://placehold.co/400x300?text=Citizen%20Tsuyosa%20NJ0150-81Z', 7, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (20, 'Citizen L Bianca EM0533-82D', 'Đồng hồ nữ Eco-Drive, mặt xà cừ, dây kim loại', 6500000.00, 9, 'https://placehold.co/400x300?text=Citizen%20L%20Bianca%20EM0533-82D', 2, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (21, 'Orient Bambino RA-AC0M04Y', 'Đồng hồ cơ automatic phong cách cổ điển, kính cong', 7200000.00, 8, 'https://placehold.co/400x300?text=Orient%20Bambino%20RA-AC0M04Y', 7, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (22, 'Orient Mako III RA-AA0003R', 'Đồng hồ lặn automatic, vòng bezel xoay, dây thép', 7900000.00, 7, 'https://placehold.co/400x300?text=Orient%20Mako%20III%20RA-AA0003R', 6, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (23, 'Orient Contemporary RA-AC0E01B', 'Đồng hồ cơ nam mặt đen, thiết kế thanh lịch', 6800000.00, 9, 'https://placehold.co/400x300?text=Orient%20Contemporary%20RA-AC0E01B', 7, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (24, 'Orient Sun and Moon RA-AK0008S', 'Đồng hồ cơ có lịch ngày đêm, mặt số nhiều tầng', 10500000.00, 5, 'https://placehold.co/400x300?text=Orient%20Sun%20and%20Moon%20RA-AK0008S', 11, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (25, 'Tissot PRX Quartz T137.410.11.041.00', 'Đồng hồ Swiss Made, mặt xanh, dây thép tích hợp', 11200000.00, 5, 'https://placehold.co/400x300?text=Tissot%20PRX%20Quartz%20T137.410.11.041.00', 11, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (26, 'Tissot Everytime T143.410.11.041.00', 'Đồng hồ Quartz tối giản, mặt xanh, dây thép', 8900000.00, 6, 'https://placehold.co/400x300?text=Tissot%20Everytime%20T143.410.11.041.00', 10, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (27, 'Tissot Le Locle Powermatic 80', 'Đồng hồ cơ tự động, dự trữ năng lượng đến 80 giờ', 18500000.00, 3, 'https://placehold.co/400x300?text=Tissot%20Le%20Locle%20Powermatic%2080', 11, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (28, 'Tissot Carson Premium Lady', 'Đồng hồ nữ thanh lịch, mặt số cổ điển', 10500000.00, 4, 'https://placehold.co/400x300?text=Tissot%20Carson%20Premium%20Lady', 11, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (29, 'Timex Weekender 38mm', 'Đồng hồ Quartz phong cách casual, dây vải thay nhanh', 1850000.00, 18, 'https://placehold.co/400x300?text=Timex%20Weekender%2038mm', 10, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (30, 'Timex Expedition Scout 40mm', 'Đồng hồ dã ngoại, mặt dễ đọc, dây vải', 2250000.00, 14, 'https://placehold.co/400x300?text=Timex%20Expedition%20Scout%2040mm', 6, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (31, 'Fossil Grant FS5061', 'Đồng hồ nam phong cách cổ điển, mặt chronograph', 3900000.00, 10, 'https://placehold.co/400x300?text=Fossil%20Grant%20FS5061', 10, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (32, 'Fossil Jacqueline ES3843', 'Đồng hồ nữ mặt tròn, dây da thanh lịch', 3200000.00, 12, 'https://placehold.co/400x300?text=Fossil%20Jacqueline%20ES3843', 12, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (33, 'Daniel Wellington Classic Sheffield 40mm', 'Đồng hồ tối giản, mặt trắng, dây da đen', 4200000.00, 8, 'https://placehold.co/400x300?text=Daniel%20Wellington%20Classic%20Sheffield%2040mm', 12, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (34, 'Daniel Wellington Petite Melrose 28mm', 'Đồng hồ nữ mặt nhỏ, dây lưới màu vàng hồng', 3900000.00, 9, 'https://placehold.co/400x300?text=Daniel%20Wellington%20Petite%20Melrose%2028mm', 2, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (35, 'Michael Kors Lexington MK8281', 'Đồng hồ nam chronograph, vỏ và dây kim loại', 6200000.00, 5, 'https://placehold.co/400x300?text=Michael%20Kors%20Lexington%20MK8281', 13, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (36, 'Michael Kors Pyper MK4339', 'Đồng hồ nữ mặt tối giản, dây kim loại', 4800000.00, 7, 'https://placehold.co/400x300?text=Michael%20Kors%20Pyper%20MK4339', 2, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (37, 'Skagen Signatur SKW6374', 'Đồng hồ nam mỏng nhẹ, thiết kế Scandinavian', 3500000.00, 8, 'https://placehold.co/400x300?text=Skagen%20Signatur%20SKW6374', 10, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (38, 'Skagen Freja SKW2666', 'Đồng hồ nữ thanh mảnh, dây lưới thép', 3300000.00, 9, 'https://placehold.co/400x300?text=Skagen%20Freja%20SKW2666', 13, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (39, 'Rolex Oyster Perpetual 36', 'Đồng hồ cơ tự động phân khúc cao cấp, vỏ Oystersteel', 185000000.00, 1, 'https://placehold.co/400x300?text=Rolex%20Oyster%20Perpetual%2036', 11, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (40, 'Rolex Datejust 36', 'Đồng hồ cơ tự động, lịch ngày, thiết kế cổ điển', 265000000.00, 1, 'https://placehold.co/400x300?text=Rolex%20Datejust%2036', 11, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (41, 'Omega Seamaster Diver 300M', 'Đồng hồ lặn cơ tự động, thiết kế thể thao cao cấp', 145000000.00, 1, 'https://placehold.co/400x300?text=Omega%20Seamaster%20Diver%20300M', 11, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (42, 'Omega Speedmaster Moonwatch', 'Đồng hồ chronograph cơ lên dây, phong cách biểu tượng', 175000000.00, 1, 'https://placehold.co/400x300?text=Omega%20Speedmaster%20Moonwatch', 11, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (43, 'Longines Master Collection', 'Đồng hồ cơ tự động, mặt số thanh lịch', 68000000.00, 2, 'https://placehold.co/400x300?text=Longines%20Master%20Collection', 11, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (44, 'Longines Conquest Quartz', 'Đồng hồ Quartz thể thao thanh lịch, vỏ thép', 32000000.00, 2, 'https://placehold.co/400x300?text=Longines%20Conquest%20Quartz', 11, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (45, 'Apple Watch SE GPS 40mm', 'Smartwatch theo dõi hoạt động, nhịp tim và thông báo', 5490000.00, 20, 'https://placehold.co/400x300?text=Apple%20Watch%20SE%20GPS%2040mm', 5, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (46, 'Apple Watch Series 10 GPS 42mm', 'Màn hình Retina, theo dõi sức khỏe và luyện tập', 10990000.00, 12, 'https://placehold.co/400x300?text=Apple%20Watch%20Series%2010%20GPS%2042mm', 5, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (47, 'Apple Watch Ultra 2', 'Smartwatch bền bỉ cho thể thao ngoài trời, GPS chính xác', 21990000.00, 5, 'https://placehold.co/400x300?text=Apple%20Watch%20Ultra%202', 6, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (48, 'Samsung Galaxy Watch7 40mm', 'Smartwatch theo dõi sức khỏe, giấc ngủ và luyện tập', 5990000.00, 15, 'https://placehold.co/400x300?text=Samsung%20Galaxy%20Watch7%2040mm', 5, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (49, 'Samsung Galaxy Watch Ultra', 'Smartwatch cao cấp, thiết kế bền bỉ cho hoạt động ngoài trời', 14990000.00, 6, 'https://placehold.co/400x300?text=Samsung%20Galaxy%20Watch%20Ultra', 6, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (50, 'Samsung Galaxy Watch FE', 'Smartwatch hỗ trợ theo dõi vận động và thông báo', 3990000.00, 18, 'https://placehold.co/400x300?text=Samsung%20Galaxy%20Watch%20FE', 5, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (51, 'Garmin Forerunner 165', 'Đồng hồ GPS chạy bộ, theo dõi nhịp tim và bài tập', 6990000.00, 10, 'https://placehold.co/400x300?text=Garmin%20Forerunner%20165', 6, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (52, 'Garmin Forerunner 265', 'Đồng hồ GPS thể thao, hỗ trợ nhiều môn luyện tập', 10990000.00, 7, 'https://placehold.co/400x300?text=Garmin%20Forerunner%20265', 6, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (53, 'Garmin Venu 3', 'Smartwatch AMOLED, theo dõi sức khỏe và thể chất', 10990000.00, 6, 'https://placehold.co/400x300?text=Garmin%20Venu%203', 5, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (54, 'Garmin Instinct 2 Solar', 'Đồng hồ thể thao bền bỉ, hỗ trợ sạc năng lượng mặt trời', 8990000.00, 5, 'https://placehold.co/400x300?text=Garmin%20Instinct%202%20Solar', 6, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (55, 'Huawei Watch GT 4 46mm', 'Smartwatch màn hình AMOLED, theo dõi sức khỏe', 4990000.00, 14, 'https://placehold.co/400x300?text=Huawei%20Watch%20GT%204%2046mm', 5, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (56, 'Huawei Watch Fit 3', 'Đồng hồ thông minh màn hình lớn, theo dõi vận động', 2490000.00, 22, 'https://placehold.co/400x300?text=Huawei%20Watch%20Fit%203', 5, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (57, 'Huawei Watch Ultimate', 'Smartwatch cao cấp cho hoạt động ngoài trời và lặn', 16990000.00, 3, 'https://placehold.co/400x300?text=Huawei%20Watch%20Ultimate', 6, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (58, 'Xiaomi Redmi Watch 4', 'Smartwatch màn hình AMOLED, định vị GNSS', 2190000.00, 25, 'https://placehold.co/400x300?text=Xiaomi%20Redmi%20Watch%204', 5, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (59, 'Xiaomi Smart Band 9', 'Vòng đeo thông minh theo dõi hoạt động và giấc ngủ', 990000.00, 40, 'https://placehold.co/400x300?text=Xiaomi%20Smart%20Band%209', 5, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (60, 'Amazfit GTR Mini', 'Smartwatch nhỏ gọn, GPS và theo dõi sức khỏe', 2490000.00, 18, 'https://placehold.co/400x300?text=Amazfit%20GTR%20Mini', 5, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (61, 'Amazfit T-Rex 2', 'Đồng hồ thể thao bền bỉ, hỗ trợ định vị đa vệ tinh', 4490000.00, 9, 'https://placehold.co/400x300?text=Amazfit%20T-Rex%202', 6, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (62, 'Amazfit Balance', 'Smartwatch AMOLED, theo dõi sức khỏe và vận động', 4990000.00, 8, 'https://placehold.co/400x300?text=Amazfit%20Balance', 5, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (63, 'Garmin Lily 2', 'Smartwatch nhỏ gọn, thiết kế thanh lịch dành cho nữ', 5990000.00, 5, 'https://placehold.co/400x300?text=Garmin%20Lily%202', 2, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (64, 'Garmin Vivomove Sport', 'Đồng hồ hybrid kết hợp kim truyền thống và màn hình', 3990000.00, 7, 'https://placehold.co/400x300?text=Garmin%20Vivomove%20Sport', 5, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (65, 'Casio Baby-G BGD-565', 'Đồng hồ nữ thể thao chống sốc, thiết kế nhỏ gọn', 2350000.00, 12, 'https://placehold.co/400x300?text=Casio%20Baby-G%20BGD-565', 2, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (66, 'Casio G-Shock GMA-S2100', 'Đồng hồ thể thao dáng nhỏ, chống sốc và chống nước', 3150000.00, 10, 'https://placehold.co/400x300?text=Casio%20G-Shock%20GMA-S2100', 2, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (67, 'Casio G-Shock GA-B2100', 'Đồng hồ Tough Solar, Bluetooth và chống sốc', 4250000.00, 8, 'https://placehold.co/400x300?text=Casio%20G-Shock%20GA-B2100', 6, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (68, 'Casio Pro Trek PRG-340', 'Đồng hồ ngoài trời có la bàn, đo độ cao và áp suất', 6500000.00, 4, 'https://placehold.co/400x300?text=Casio%20Pro%20Trek%20PRG-340', 6, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (69, 'Swatch Clearly New Gent', 'Đồng hồ Quartz phong cách trẻ trung, vỏ trong suốt', 2800000.00, 10, 'https://placehold.co/400x300?text=Swatch%20Clearly%20New%20Gent', 10, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (70, 'Swatch Skin Classic', 'Đồng hồ Quartz siêu mỏng, thiết kế tối giản', 3100000.00, 8, 'https://placehold.co/400x300?text=Swatch%20Skin%20Classic', 10, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (71, 'Lacoste 12.12 2011178', 'Đồng hồ thời trang nam, mặt số đơn giản', 3500000.00, 7, 'https://placehold.co/400x300?text=Lacoste%2012.12%202011178', 10, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (72, 'Tommy Hilfiger 1791399', 'Đồng hồ nam phong cách casual, dây thép', 4200000.00, 6, 'https://placehold.co/400x300?text=Tommy%20Hilfiger%201791399', 13, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (73, 'Tommy Hilfiger 1781975', 'Đồng hồ nữ mặt nhỏ, thiết kế thanh lịch', 3900000.00, 6, 'https://placehold.co/400x300?text=Tommy%20Hilfiger%201781975', 2, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (74, 'Guess GW0464G2', 'Đồng hồ nam thời trang, mặt số nổi bật', 4600000.00, 5, 'https://placehold.co/400x300?text=Guess%20GW0464G2', 10, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (75, 'Guess GW0252L1', 'Đồng hồ nữ đính đá trang trí, dây kim loại', 4300000.00, 5, 'https://placehold.co/400x300?text=Guess%20GW0252L1', 2, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (76, 'Seiko 5 Sports SRPJ81K1', 'Đồng hồ cơ automatic kích thước nhỏ, phong cách field', 6900000.00, 5, 'https://placehold.co/400x300?text=Seiko%205%20Sports%20SRPJ81K1', 7, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (77, 'Seiko Presage SRPB41J1', 'Đồng hồ cơ automatic mặt xanh, phong cách dress watch', 11900000.00, 4, 'https://placehold.co/400x300?text=Seiko%20Presage%20SRPB41J1', 11, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (78, 'Citizen Promaster Diver BN0150-28E', 'Đồng hồ lặn Eco-Drive, vỏ thép và dây cao su', 7900000.00, 5, 'https://placehold.co/400x300?text=Citizen%20Promaster%20Diver%20BN0150-28E', 6, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (79, 'Citizen Automatic NJ0110-18L', 'Đồng hồ cơ tự động, mặt xanh, dây da', 5200000.00, 6, 'https://placehold.co/400x300?text=Citizen%20Automatic%20NJ0110-18L', 12, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (80, 'Orient Kamasu RA-AA0001B', 'Đồng hồ cơ lặn automatic, kính sapphire', 8500000.00, 5, 'https://placehold.co/400x300?text=Orient%20Kamasu%20RA-AA0001B', 6, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (81, 'Orient Bambino Version 7', 'Đồng hồ cơ cổ điển, mặt số thanh lịch, dây da', 6900000.00, 6, 'https://placehold.co/400x300?text=Orient%20Bambino%20Version%207', 12, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (82, 'Tissot Gentleman Quartz', 'Đồng hồ Swiss Made Quartz, phù hợp công sở', 12500000.00, 3, 'https://placehold.co/400x300?text=Tissot%20Gentleman%20Quartz', 11, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (83, 'Tissot Seastar 1000 Quartz', 'Đồng hồ thể thao chống nước, vòng bezel xoay', 13900000.00, 3, 'https://placehold.co/400x300?text=Tissot%20Seastar%201000%20Quartz', 6, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (84, 'Đồng hồ đôi Casio MTP-VT01 + LTP-VT01', 'Bộ đồng hồ đôi Quartz thiết kế tối giản', 2150000.00, 12, 'https://placehold.co/400x300?text=%C4%90%E1%BB%93ng%20h%E1%BB%93%20%C4%91%C3%B4i%20Casio%20MTP-VT01%20%2B%20LTP-VT01', 3, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (85, 'Đồng hồ đôi Daniel Wellington Classic', 'Cặp đồng hồ đôi mặt tròn, dây da thanh lịch', 7900000.00, 4, 'https://placehold.co/400x300?text=%C4%90%E1%BB%93ng%20h%E1%BB%93%20%C4%91%C3%B4i%20Daniel%20Wellington%20Classic', 3, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (86, 'Đồng hồ trẻ em Casio F-91WS', 'Đồng hồ điện tử nhẹ, dễ sử dụng, báo thức', 520000.00, 20, 'https://placehold.co/400x300?text=%C4%90%E1%BB%93ng%20h%E1%BB%93%20tr%E1%BA%BB%20em%20Casio%20F-91WS', 4, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (87, 'Đồng hồ trẻ em Q&Q Smile Solar', 'Đồng hồ trẻ em nhiều màu, thiết kế đơn giản', 650000.00, 18, 'https://placehold.co/400x300?text=%C4%90%E1%BB%93ng%20h%E1%BB%93%20tr%E1%BA%BB%20em%20Q%26Q%20Smile%20Solar', 4, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (88, 'Đồng hồ trẻ em định vị GPS Kid Watch', 'Đồng hồ trẻ em hỗ trợ định vị và liên lạc cơ bản', 1290000.00, 10, 'https://placehold.co/400x300?text=%C4%90%E1%BB%93ng%20h%E1%BB%93%20tr%E1%BA%BB%20em%20%C4%91%E1%BB%8Bnh%20v%E1%BB%8B%20GPS%20Kid%20Watch', 4, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (89, 'Dây da thay thế 20mm màu đen', 'Dây đồng hồ da tổng hợp, chốt tháo nhanh 20mm', 180000.00, 50, 'https://placehold.co/400x300?text=D%C3%A2y%20da%20thay%20th%E1%BA%BF%2020mm%20m%C3%A0u%20%C4%91en', 15, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (90, 'Dây da thay thế 22mm màu nâu', 'Dây đồng hồ màu nâu, khóa thép, bản rộng 22mm', 220000.00, 40, 'https://placehold.co/400x300?text=D%C3%A2y%20da%20thay%20th%E1%BA%BF%2022mm%20m%C3%A0u%20n%C3%A2u', 15, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (91, 'Dây thép không gỉ 20mm', 'Dây kim loại thay thế, khóa gập, tương thích nhiều mẫu', 350000.00, 30, 'https://placehold.co/400x300?text=D%C3%A2y%20th%C3%A9p%20kh%C3%B4ng%20g%E1%BB%89%2020mm', 15, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (92, 'Dây silicone 22mm màu đen', 'Dây silicone mềm, phù hợp đồng hồ thể thao', 120000.00, 60, 'https://placehold.co/400x300?text=D%C3%A2y%20silicone%2022mm%20m%C3%A0u%20%C4%91en', 15, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (93, 'Hộp đựng đồng hồ 6 ngăn', 'Hộp bảo quản đồng hồ có nắp trong suốt', 450000.00, 20, 'https://placehold.co/400x300?text=H%E1%BB%99p%20%C4%91%E1%BB%B1ng%20%C4%91%E1%BB%93ng%20h%E1%BB%93%206%20ng%C4%83n', 15, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (94, 'Hộp xoay đồng hồ cơ đơn', 'Hộp lên cót tự động cho một đồng hồ cơ', 1250000.00, 8, 'https://placehold.co/400x300?text=H%E1%BB%99p%20xoay%20%C4%91%E1%BB%93ng%20h%E1%BB%93%20c%C6%A1%20%C4%91%C6%A1n', 15, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (95, 'Bộ dụng cụ tháo mắt dây đồng hồ', 'Bộ dụng cụ cơ bản hỗ trợ điều chỉnh dây kim loại', 190000.00, 25, 'https://placehold.co/400x300?text=B%E1%BB%99%20d%E1%BB%A5ng%20c%E1%BB%A5%20th%C3%A1o%20m%E1%BA%AFt%20d%C3%A2y%20%C4%91%E1%BB%93ng%20h%E1%BB%93', 15, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (96, 'Khăn lau đồng hồ microfiber', 'Khăn mềm vệ sinh bề mặt kính và vỏ đồng hồ', 45000.00, 100, 'https://placehold.co/400x300?text=Kh%C4%83n%20lau%20%C4%91%E1%BB%93ng%20h%E1%BB%93%20microfiber', 15, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (97, 'Đồng hồ đôi Citizen Quartz', 'Bộ đồng hồ đôi nam nữ sử dụng máy Quartz, mặt số thanh lịch', 8900000.00, 3, 'https://placehold.co/400x300?text=%C4%90%E1%BB%93ng%20h%E1%BB%93%20%C4%91%C3%B4i%20Citizen%20Quartz', 3, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (98, 'Đồng hồ trẻ em điện tử chống nước', 'Đồng hồ điện tử trẻ em có báo thức và đèn nền', 390000.00, 25, 'https://placehold.co/400x300?text=%C4%90%E1%BB%93ng%20h%E1%BB%93%20tr%E1%BA%BB%20em%20%C4%91i%E1%BB%87n%20t%E1%BB%AD%20ch%E1%BB%91ng%20n%C6%B0%E1%BB%9Bc', 4, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (99, 'Dây silicone 20mm màu xanh', 'Dây đeo silicone thay thế, mềm nhẹ, chốt tháo nhanh', 130000.00, 45, 'https://placehold.co/400x300?text=D%C3%A2y%20silicone%2020mm%20m%C3%A0u%20xanh', 15, '2026-11-27 14:30:00');
INSERT INTO `product` (`id`, `name`, `description`, `price`, `quantity`, `image_url`, `category_id`, `created_at`) VALUES (100, 'Túi cuộn đựng 3 đồng hồ', 'Túi bảo quản đồng hồ khi đi du lịch, lót mềm chống trầy', 320000.00, 18, 'https://placehold.co/400x300?text=T%C3%BAi%20cu%E1%BB%99n%20%C4%91%E1%BB%B1ng%203%20%C4%91%E1%BB%93ng%20h%E1%BB%93', 15, '2026-11-27 14:30:00');

INSERT INTO `orders` (`id`, `order_date`, `customer_name`, `phone`, `address`, `note`, `payment_method`, `status`, `total_amount`, `user_id`) VALUES (1, '2026-10-30 18:36:58', 'Nguyễn Văn Mua', '0912000001', '78 Phan Văn Trị, Bình Thạnh, TP.HCM', '', 'COD', 'NEW', 3290000.00, 3);
INSERT INTO `orders` (`id`, `order_date`, `customer_name`, `phone`, `address`, `note`, `payment_method`, `status`, `total_amount`, `user_id`) VALUES (2, '2026-10-30 18:38:58', 'Nguyễn Văn Nhận', '0912000002', '78 Phan Văn Trị, Bình Thạnh, TP.HCM', 'đây là ghi chú', 'BANKING', 'PAID', 9970000.00, 3);

INSERT INTO `order_detail` (`id`, `order_id`, `product_id`, `quantity`, `unit_price`) VALUES (1, 1, 50, 1, 3290000.00);
INSERT INTO `order_detail` (`id`, `order_id`, `product_id`, `quantity`, `unit_price`) VALUES (2, 2, 49, 1, 1990000.00);
INSERT INTO `order_detail` (`id`, `order_id`, `product_id`, `quantity`, `unit_price`) VALUES (3, 2, 48, 2, 3990000.00);

SET FOREIGN_KEY_CHECKS = 1;

hiện tại eshop tôi đã đổi sang data này nhưng sao fe chưa cập nhật vẫn lấy data cũ mặt dù tôi đã xóa
nếu còn data mock cũ hãy xóa đi lấy data từ be từ bảng eshop
</USER_REQUEST>
<ADDITIONAL_METADATA>
The current local time is: 2026-11-28T22:02:10+07:00.

The user has uploaded 1 image(s):
- C:/Users/Phat Tai/.gemini/antigravity/brain/3341df94-2b39-4547-82a1-f95efaaf9c0b/.user_uploaded/media_1795878088203_a791db8e.png
You can embed this image in an artifact if you need the USER to review it.
</ADDITIONAL_METADATA>