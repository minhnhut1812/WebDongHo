/**
 * admin-data.js
 * Quản lý kho dữ liệu (State & LocalStorage) cho Hệ thống Quản trị NghiepWatch
 * Bao gồm: Quản lý Sản phẩm, Hóa đơn, Khách hàng, Nhân viên, Thống kê
 */

const STORAGE_KEY = "nghiepwatch_admin_db";

// Dữ liệu ban đầu mặc định (Seeded Mock Data)
const DEFAULT_INITIAL_DATA = {
  // 1. DANH SÁCH SẢN PHẨM (Đồng bộ với catalog đồng hồ hiện có của web)
  products: [
    {
      id: "dh1",
      sku: "HB-BLU-001",
      name: "INTEGRATED TOURBILLON FULL BLUE SAPPHIRE",
      brand: "Hublot",
      type: "dhco",
      typeName: "Đồng hồ cơ",
      segment: "caocap",
      segmentName: "Cao cấp",
      price: 12500000000,
      priceFormatted: "12.500.000.000 VNĐ",
      stock: 3,
      sold: 1,
      image: "../img/dh1.png",
      status: "in_stock", // in_stock, low_stock, out_of_stock
      describe: "Toàn bộ vỏ đồng hồ và sợi dây được chế tác từ chất liệu Sapphire nguyên khối trong suốt siêu cứng. Cỗ máy Tourbillon phức tạp đỉnh cao của nghệ thuật chế tác đồng hồ Thụy Sĩ.",
      createdAt: "2026-01-10"
    },
    {
      id: "dh2",
      sku: "HB-UNI-002",
      name: "UNICO TITANIUM CERAMIC",
      brand: "Hublot",
      type: "dhco",
      typeName: "Đồng hồ cơ",
      segment: "caocap",
      segmentName: "Cao cấp",
      price: 346000000,
      priceFormatted: "346.000.000 VNĐ",
      stock: 6,
      sold: 5,
      image: "../img/dh2.png",
      status: "in_stock",
      describe: "Big Bang Unico làm nên niềm tự hào của Hublot với bộ máy Unico in-house mạnh mẽ, vỏ Titanium kết hợp viền Ceramic chống trầy tuyệt đối.",
      createdAt: "2026-01-15"
    },
    {
      id: "dh3",
      sku: "HB-SQU-003",
      name: "SQUARE BANG 821.NM.0170.RX",
      brand: "Hublot",
      type: "dhco",
      typeName: "Đồng hồ cơ",
      segment: "caocap",
      segmentName: "Cao cấp",
      price: 654800000,
      priceFormatted: "654.800.000 VNĐ",
      stock: 4,
      sold: 3,
      image: "../img/dh3.png",
      status: "in_stock",
      describe: "Mẫu đồng hồ mặt vuông dáng Square Bang phá cách từ Hublot, kích thước 42mm, vỏ Titanium và Ceramic cao cấp, dây cao su thể thao bền bỉ.",
      createdAt: "2026-02-01"
    },
    {
      id: "dh4",
      sku: "RLX-SUB-004",
      name: "ROLEX SUBMARINER DATE",
      brand: "Rolex",
      type: "dhco",
      typeName: "Đồng hồ cơ",
      segment: "caocap",
      segmentName: "Cao cấp",
      price: 614250000,
      priceFormatted: "614.250.000 VNĐ",
      stock: 8,
      sold: 7,
      image: "../img/dh6.png",
      status: "in_stock",
      describe: "Biểu tượng huyền thoại của thợ lặn thế giới. Thép Oystersteel nguyên khối, vành Cerachrom xoay 1 chiều, khả năng chống nước 300m đỉnh cao.",
      createdAt: "2026-02-10"
    },
    {
      id: "dh5",
      sku: "RLX-DD-005",
      name: "OYSTER PERPETUAL Day‑Date 36",
      brand: "Rolex",
      type: "dhco",
      typeName: "Đồng hồ cơ",
      segment: "caocap",
      segmentName: "Cao cấp",
      price: 1661800000,
      priceFormatted: "1.661.800.000 VNĐ",
      stock: 2,
      sold: 3,
      image: "../img/dh7.png",
      status: "low_stock",
      describe: "Mẫu đồng hồ của các nguyên thủ quốc gia. Chế tác từ vàng trắng nguyên khối 18 ct, mặt số khảm tinh xảo cùng dây đeo President trứ danh.",
      createdAt: "2026-02-20"
    },
    {
      id: "dh6",
      sku: "APL-S7-006",
      name: "Apple Watch Series 7",
      brand: "Apple",
      type: "dhthongminh",
      typeName: "Đồng hồ thông minh",
      segment: "tamtrung",
      segmentName: "Tầm trung",
      price: 9990000,
      priceFormatted: "9.990.000 VNĐ",
      stock: 28,
      sold: 52,
      image: "../img/dong-ho-apple-watch-s7-removebg-preview.png",
      status: "in_stock",
      describe: "Apple Watch S7 viền thép siêu mỏng, màn hình Always-On OLED sắc nét, đo điện tâm đồ ECG và nồng độ oxy trong máu SpO2.",
      createdAt: "2026-03-01"
    },
    {
      id: "dh7",
      sku: "XIA-RW3-007",
      name: "Xiaomi Redmi Watch 3",
      brand: "Xiaomi",
      type: "dhthongminh",
      typeName: "Đồng hồ thông minh",
      segment: "tamtrung",
      segmentName: "Tầm trung",
      price: 2790000,
      priceFormatted: "2.790.000 VNĐ",
      stock: 35,
      sold: 84,
      image: "../img/redmi-watch-3-thumb-600x600-removebg-preview.png",
      status: "in_stock",
      describe: "Đồng hồ thông minh quốc dân màn hình AMOLED 1.75 inch, hỗ trợ nghe gọi Bluetooth, định vị GPS độc lập và thời lượng pin tới 12 ngày.",
      createdAt: "2026-03-12"
    },
    {
      id: "dh8",
      sku: "AMZ-GTS4-008",
      name: "Amazfit GTS 4 Nylon Strap",
      brand: "Amazfit",
      type: "dhthongminh",
      typeName: "Đồng hồ thông minh",
      segment: "giare",
      segmentName: "Giá rẻ",
      price: 950000,
      priceFormatted: "950.000 VNĐ",
      stock: 16,
      sold: 43,
      image: "../img/amazfit-gts-4-day-nylon.png",
      status: "in_stock",
      describe: "Thiết kế siêu nhẹ thể thao với dây nylon êm ái, hơn 150 chế độ thể thao, theo dõi giấc ngủ và nhịp tim 24/7.",
      createdAt: "2026-03-15"
    },
    {
      id: "dh9",
      sku: "SS-GW4-009",
      name: "Samsung Galaxy Watch4",
      brand: "SamSung",
      type: "dhthongminh",
      typeName: "Đồng hồ thông minh",
      segment: "tamtrung",
      segmentName: "Tầm trung",
      price: 4990000,
      priceFormatted: "4.990.000 VNĐ",
      stock: 19,
      sold: 45,
      image: "../img/samsung-galaxy-watch-4-removebg-preview.png",
      status: "in_stock",
      describe: "Hệ điều hành WearOS mượt mà từ Google & Samsung, đo thành phần cơ thể BIA, điện tâm đồ, huyết áp tiện lợi.",
      createdAt: "2026-03-20"
    },
    {
      id: "dh10",
      sku: "APL-ULTRA-010",
      name: "Apple Watch Ultra LTE Trail Loop",
      brand: "Apple",
      type: "dhthongminh",
      typeName: "Đồng hồ thông minh",
      segment: "tamtrung",
      segmentName: "Tầm trung",
      price: 19990000,
      priceFormatted: "19.990.000 VNĐ",
      stock: 11,
      sold: 31,
      image: "../img/apple-watch-ultra-trail-m-l-den-removebg-preview.png",
      status: "in_stock",
      describe: "Vỏ Titanium 49mm cấp hàng không vũ trụ, nút Action đa năng màu cam nổi bật, khả năng lặn sâu 100m chuẩn EN13319.",
      createdAt: "2026-03-25"
    },
    {
      id: "dh11",
      sku: "CS-GLX-011",
      name: "Casio G-LIDE GLX-S5600-3",
      brand: "Casio",
      type: "dhdientu",
      typeName: "Đồng hồ điện tử",
      segment: "giare",
      segmentName: "Giá rẻ",
      price: 2990000,
      priceFormatted: "2.990.000 VNĐ",
      stock: 45,
      sold: 92,
      image: "../img/GLX-S5600-3.png",
      status: "in_stock",
      describe: "Dòng đồng hồ chống sốc G-Shock huyền thoại với chức năng biểu đồ thủy triều, chất liệu nhựa sinh học thân thiện môi trường.",
      createdAt: "2026-04-01"
    },
    {
      id: "dh12",
      sku: "CS-GMW-012",
      name: "Casio Full Metal GMW-B5000TVB-1",
      brand: "Casio",
      type: "dhdientu",
      typeName: "Đồng hồ điện tử",
      segment: "giare",
      segmentName: "Giá rẻ",
      price: 3990000,
      priceFormatted: "3.990.000 VNĐ",
      stock: 24,
      sold: 58,
      image: "../img/GMW-B5000TVB-1.png",
      status: "in_stock",
      describe: "Mẫu G-Shock Full Metal bọc kim loại Titan cao cấp với họa tiết rằn ri laser phong cách sci-fi tương lai độc nhất vô nhị.",
      createdAt: "2026-04-05"
    }
  ],

  // 2. DANH SÁCH HÓA ĐƠN / ĐƠN HÀNG (Invoices / Orders)
  invoices: [
    {
      id: "HD-2026-001",
      customerName: "Trần Minh Quân",
      customerPhone: "0912-345-678",
      customerEmail: "minhquan@gmail.com",
      shippingAddress: "123 Nguyễn Huệ, P. Bến Nghé, Quận 1, TP. Hồ Chí Minh",
      paymentMethod: "Chuyển khoản Vietcombank",
      paymentStatus: "paid", // paid, pending
      orderStatus: "completed", // pending, processing, shipping, completed, cancelled
      orderStatusText: "Hoàn thành",
      orderDate: "2026-10-25 14:30",
      notes: "Giao giờ hành chính, gọi trước khi giao",
      items: [
        {
          productId: "dh6",
          name: "Apple Watch Series 7",
          price: 9990000,
          quantity: 1,
          image: "../img/dong-ho-apple-watch-s7-removebg-preview.png"
        },
        {
          productId: "dh11",
          name: "Casio G-LIDE GLX-S5600-3",
          price: 2990000,
          quantity: 1,
          image: "../img/GLX-S5600-3.png"
        }
      ],
      subtotal: 12980000,
      discount: 0,
      shippingFee: 0,
      total: 12980000
    },
    {
      id: "HD-2026-002",
      customerName: "Lê Thị Thảo Vy",
      customerPhone: "0987-654-321",
      customerEmail: "thaovy.le@gmail.com",
      shippingAddress: "45 Thảo Điền, TP. Thủ Đức, TP. Hồ Chí Minh",
      paymentMethod: "Chuyển khoản Agribank",
      paymentStatus: "paid",
      orderStatus: "shipping",
      orderStatusText: "Đang giao hàng",
      orderDate: "2026-10-25 18:15",
      notes: "Khách VIP, đóng gói hộp gỗ nhung sang trọng",
      items: [
        {
          productId: "dh4",
          name: "ROLEX SUBMARINER DATE",
          price: 614250000,
          quantity: 1,
          image: "../img/dh6.png"
        }
      ],
      subtotal: 614250000,
      discount: 10000000,
      shippingFee: 0,
      total: 604250000
    },
    {
      id: "HD-2026-003",
      customerName: "Phạm Gia Bảo",
      customerPhone: "0903-112-233",
      customerEmail: "giabao.pham@gmail.com",
      shippingAddress: "88 Cầu Giấy, P. Quan Hoa, Cầu Giấy, Hà Nội",
      paymentMethod: "Ví điện tử MoMo",
      paymentStatus: "paid",
      orderStatus: "processing",
      orderStatusText: "Đã xác nhận / Đang đóng gói",
      orderDate: "2026-10-26 09:20",
      notes: "Tặng kèm dây thay thế",
      items: [
        {
          productId: "dh10",
          name: "Apple Watch Ultra LTE Trail Loop",
          price: 19990000,
          quantity: 1,
          image: "../img/apple-watch-ultra-trail-m-l-den-removebg-preview.png"
        }
      ],
      subtotal: 19990000,
      discount: 0,
      shippingFee: 0,
      total: 19990000
    },
    {
      id: "HD-2026-004",
      customerName: "Vũ Hoàng Long",
      customerPhone: "0938-445-566",
      customerEmail: "longvu@outlook.com",
      shippingAddress: "12 Trần Phú, Hải Châu, Đà Nẵng",
      paymentMethod: "Tiền mặt khi nhận hàng (COD)",
      paymentStatus: "pending",
      orderStatus: "pending",
      orderStatusText: "Chờ xác nhận",
      orderDate: "2026-10-26 10:45",
      notes: "Khách hẹn xem kiểm tra hàng trước khi thanh toán",
      items: [
        {
          productId: "dh2",
          name: "UNICO TITANIUM CERAMIC",
          price: 346000000,
          quantity: 1,
          image: "../img/dh2.png"
        }
      ],
      subtotal: 346000000,
      discount: 0,
      shippingFee: 0,
      total: 346000000
    },
    {
      id: "HD-2026-005",
      customerName: "Nguyễn Thảo Trang",
      customerPhone: "0977-889-900",
      customerEmail: "thaotrang.nguyen@gmail.com",
      shippingAddress: "18 Lê Lợi, TP. Huế",
      paymentMethod: "Chuyển khoản MBBank",
      paymentStatus: "paid",
      orderStatus: "completed",
      orderStatusText: "Hoàn thành",
      orderDate: "2026-10-26 11:30",
      notes: "Mua 2 chiếc làm quà đôi",
      items: [
        {
          productId: "dh7",
          name: "Xiaomi Redmi Watch 3",
          price: 2790000,
          quantity: 2,
          image: "../img/redmi-watch-3-thumb-600x600-removebg-preview.png"
        }
      ],
      subtotal: 5580000,
      discount: 280000,
      shippingFee: 0,
      total: 5300000
    },
    {
      id: "HD-2026-006",
      customerName: "Đặng Đình Khoa",
      customerPhone: "0909-555-666",
      customerEmail: "dinhkhoa.dang@gmail.com",
      shippingAddress: "56 Nguyễn Trãi, Thanh Xuân, Hà Nội",
      paymentMethod: "Tiền mặt khi nhận hàng (COD)",
      paymentStatus: "cancelled",
      orderStatus: "cancelled",
      orderStatusText: "Đã hủy",
      orderDate: "2026-10-24 16:00",
      notes: "Khách đổi ý muốn đổi sang mẫu Rolex Submariner Date",
      items: [
        {
          productId: "dh12",
          name: "Casio Full Metal GMW-B5000TVB-1",
          price: 3990000,
          quantity: 1,
          image: "../img/GMW-B5000TVB-1.png"
        }
      ],
      subtotal: 3990000,
      discount: 0,
      shippingFee: 0,
      total: 3990000
    }
  ],

  // 3. DANH SÁCH TÀI KHOẢN KHÁCH HÀNG (Customer Accounts)
  customers: [
    {
      id: "KH001",
      username: "minhquan92",
      fullname: "Trần Minh Quân",
      email: "minhquan@gmail.com",
      phone: "0912-345-678",
      address: "123 Nguyễn Huệ, P. Bến Nghé, Quận 1, TP. Hồ Chí Minh",
      membershipTier: "gold",
      membershipTierName: "Thành viên Vàng",
      totalSpent: 12980000,
      totalOrders: 1,
      status: "active",
      registeredDate: "2026-02-15"
    },
    {
      id: "KH002",
      username: "thaovy_le",
      fullname: "Lê Thị Thảo Vy",
      email: "thaovy.le@gmail.com",
      phone: "0987-654-321",
      address: "45 Thảo Điền, TP. Thủ Đức, TP. Hồ Chí Minh",
      membershipTier: "diamond",
      membershipTierName: "Kim Cương (VIP)",
      totalSpent: 604250000,
      totalOrders: 2,
      status: "active",
      registeredDate: "2026-01-10"
    },
    {
      id: "KH003",
      username: "baopg",
      fullname: "Phạm Gia Bảo",
      email: "giabao.pham@gmail.com",
      phone: "0903-112-233",
      address: "88 Cầu Giấy, P. Quan Hoa, Cầu Giấy, Hà Nội",
      membershipTier: "silver",
      membershipTierName: "Thành viên Bạc",
      totalSpent: 19990000,
      totalOrders: 1,
      status: "active",
      registeredDate: "2026-03-22"
    },
    {
      id: "KH004",
      username: "long_vu",
      fullname: "Vũ Hoàng Long",
      email: "longvu@outlook.com",
      phone: "0938-445-566",
      address: "12 Trần Phú, Hải Châu, Đà Nẵng",
      membershipTier: "diamond",
      membershipTierName: "Kim Cương (VIP)",
      totalSpent: 346000000,
      totalOrders: 1,
      status: "active",
      registeredDate: "2026-01-05"
    },
    {
      id: "KH005",
      username: "demo01",
      fullname: "Khách Hàng Demo",
      email: "demo@nghiepwatch.com",
      phone: "0908-123-456",
      address: "240 Hai Bà Trưng, Quận 3, TP. Hồ Chí Minh",
      membershipTier: "standard",
      membershipTierName: "Thành viên Chuẩn",
      totalSpent: 5300000,
      totalOrders: 1,
      status: "active",
      registeredDate: "2026-04-01"
    },
    {
      id: "KH006",
      username: "tung_hoang",
      fullname: "Hoàng Văn Tùng",
      email: "tung.hoang@yahoo.com",
      phone: "0944-555-666",
      address: "77 Hùng Vương, Cần Thơ",
      membershipTier: "standard",
      membershipTierName: "Thành viên Chuẩn",
      totalSpent: 0,
      totalOrders: 0,
      status: "locked",
      registeredDate: "2026-05-12"
    }
  ],

  // 4. DANH SÁCH TÀI KHOẢN NHÂN VIÊN (Staff Accounts)
  staff: [
    {
      id: "NV001",
      username: "admin_nghiep",
      fullname: "Nguyễn Văn Nghiệp",
      email: "nghiep.admin@nghiepwatch.com",
      phone: "0901-888-999",
      role: "super_admin",
      roleName: "Quản trị viên Hệ thống",
      department: "Ban Giám Đốc",
      shift: "Toàn thời gian (Hành chính)",
      joinDate: "2024-01-01",
      status: "active",
      avatar: "../img/logo.png"
    },
    {
      id: "NV002",
      username: "linh_bp",
      fullname: "Bùi Phương Linh",
      email: "linh.bp@nghiepwatch.com",
      phone: "0902-333-444",
      role: "manager",
      roleName: "Quản lý Cửa hàng",
      department: "Khối Quản Lý",
      shift: "Ca sáng (08:00 - 16:00)",
      joinDate: "2024-06-15",
      status: "active",
      avatar: ""
    },
    {
      id: "NV003",
      username: "duc_sales",
      fullname: "Trần Hữu Đức",
      email: "duc.sales@nghiepwatch.com",
      phone: "0903-555-777",
      role: "sales",
      roleName: "Chuyên viên Tư vấn & Bán hàng",
      department: "Phòng Kinh Doanh",
      shift: "Ca chiều (14:00 - 22:00)",
      joinDate: "2025-02-01",
      status: "active",
      avatar: ""
    },
    {
      id: "NV004",
      username: "mai_accountant",
      fullname: "Ngô Thanh Mai",
      email: "mai.kt@nghiepwatch.com",
      phone: "0904-111-222",
      role: "accountant",
      roleName: "Kế toán & Thu ngân",
      department: "Phòng Tài Chính",
      shift: "Hành chính (08:30 - 17:30)",
      joinDate: "2025-03-10",
      status: "active",
      avatar: ""
    },
    {
      id: "NV005",
      username: "tuan_warehouse",
      fullname: "Đỗ Quốc Tuấn",
      email: "tuan.kho@nghiepwatch.com",
      phone: "0905-999-000",
      role: "warehouse",
      roleName: "Quản lý Kho & Vận chuyển",
      department: "Kho Vận",
      shift: "Ca sáng (07:30 - 15:30)",
      joinDate: "2025-05-20",
      status: "active",
      avatar: ""
    },
    {
      id: "NV006",
      username: "dang_cs",
      fullname: "Lê Hải Đăng",
      email: "dang.cskh@nghiepwatch.com",
      phone: "0906-777-888",
      role: "support",
      roleName: "Chăm sóc Khách hàng",
      department: "CSKH",
      shift: "Ca tối (16:00 - 23:00)",
      joinDate: "2025-09-01",
      status: "leave",
      avatar: ""
    }
  ]
};

// Module API quản lý Database
const AdminDB = (function () {
  function getDB() {
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      if (!data) {
        saveDB(DEFAULT_INITIAL_DATA);
        return JSON.parse(JSON.stringify(DEFAULT_INITIAL_DATA));
      }
      return JSON.parse(data);
    } catch (e) {
      console.error("Lỗi khi đọc AdminDB từ LocalStorage:", e);
      return JSON.parse(JSON.stringify(DEFAULT_INITIAL_DATA));
    }
  }

  function saveDB(db) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch (e) {
      console.error("Lỗi khi lưu AdminDB vào LocalStorage:", e);
    }
  }

  function resetDB() {
    saveDB(DEFAULT_INITIAL_DATA);
    return JSON.parse(JSON.stringify(DEFAULT_INITIAL_DATA));
  }

  // --- CÁC HÀM QUẢN LÝ SẢN PHẨM ---
  function getProducts() {
    return getDB().products || [];
  }

  function getProductById(id) {
    return getProducts().find(p => p.id === id);
  }

  function addProduct(product) {
    const db = getDB();
    if (!product.id) {
      product.id = "dh_" + Date.now();
    }
    if (!product.sku) {
      product.sku = "NW-" + Math.floor(1000 + Math.random() * 9000);
    }
    product.sold = product.sold || 0;
    product.stock = Number(product.stock) || 0;
    product.status = product.stock <= 0 ? "out_of_stock" : (product.stock <= 3 ? "low_stock" : "in_stock");
    product.createdAt = new Date().toISOString().split("T")[0];

    db.products.unshift(product);
    saveDB(db);
    return product;
  }

  function updateProduct(id, updatedFields) {
    const db = getDB();
    const index = db.products.findIndex(p => p.id === id);
    if (index === -1) return null;

    if (updatedFields.stock !== undefined) {
      updatedFields.stock = Number(updatedFields.stock);
      updatedFields.status = updatedFields.stock <= 0 ? "out_of_stock" : (updatedFields.stock <= 3 ? "low_stock" : "in_stock");
    }

    db.products[index] = { ...db.products[index], ...updatedFields };
    saveDB(db);
    return db.products[index];
  }

  function deleteProduct(id) {
    const db = getDB();
    db.products = db.products.filter(p => p.id !== id);
    saveDB(db);
    return true;
  }

  // --- CÁC HÀM QUẢN LÝ HÓA ĐƠN ---
  function getInvoices() {
    return getDB().invoices || [];
  }

  function getInvoiceById(id) {
    return getInvoices().find(inv => inv.id === id);
  }

  function addInvoice(invoice) {
    const db = getDB();
    if (!invoice.id) {
      invoice.id = "HD-" + new Date().getFullYear() + "-" + String(db.invoices.length + 1).padStart(3, '0');
    }
    invoice.orderDate = invoice.orderDate || new Date().toLocaleString("vi-VN", { hour12: false });
    db.invoices.unshift(invoice);
    saveDB(db);
    return invoice;
  }

  function updateInvoiceStatus(id, newStatus) {
    const db = getDB();
    const invoice = db.invoices.find(inv => inv.id === id);
    if (!invoice) return null;

    invoice.orderStatus = newStatus;
    const statusMap = {
      pending: "Chờ xác nhận",
      processing: "Đã xác nhận / Đang đóng gói",
      shipping: "Đang giao hàng",
      completed: "Hoàn thành",
      cancelled: "Đã hủy"
    };
    invoice.orderStatusText = statusMap[newStatus] || newStatus;
    if (newStatus === "completed") {
      invoice.paymentStatus = "paid";
    }
    saveDB(db);
    return invoice;
  }

  // --- CÁC HÀM QUẢN LÝ KHÁCH HÀNG ---
  function getCustomers() {
    return getDB().customers || [];
  }

  function getCustomerById(id) {
    return getCustomers().find(c => c.id === id);
  }

  function addCustomer(customer) {
    const db = getDB();
    if (!customer.id) {
      customer.id = "KH" + String(db.customers.length + 1).padStart(3, '0');
    }
    customer.membershipTier = customer.membershipTier || "standard";
    const tierMap = {
      standard: "Thành viên Chuẩn",
      silver: "Thành viên Bạc",
      gold: "Thành viên Vàng",
      diamond: "Kim Cương (VIP)"
    };
    customer.membershipTierName = tierMap[customer.membershipTier] || "Thành viên Chuẩn";
    customer.totalSpent = Number(customer.totalSpent) || 0;
    customer.totalOrders = Number(customer.totalOrders) || 0;
    customer.status = customer.status || "active";
    customer.registeredDate = customer.registeredDate || new Date().toISOString().split("T")[0];

    db.customers.unshift(customer);
    saveDB(db);
    return customer;
  }

  function updateCustomer(id, updatedFields) {
    const db = getDB();
    const index = db.customers.findIndex(c => c.id === id);
    if (index === -1) return null;

    if (updatedFields.membershipTier) {
      const tierMap = {
        standard: "Thành viên Chuẩn",
        silver: "Thành viên Bạc",
        gold: "Thành viên Vàng",
        diamond: "Kim Cương (VIP)"
      };
      updatedFields.membershipTierName = tierMap[updatedFields.membershipTier] || "Thành viên Chuẩn";
    }

    db.customers[index] = { ...db.customers[index], ...updatedFields };
    saveDB(db);
    return db.customers[index];
  }

  function toggleCustomerStatus(id) {
    const db = getDB();
    const customer = db.customers.find(c => c.id === id);
    if (!customer) return null;
    customer.status = customer.status === "active" ? "locked" : "active";
    saveDB(db);
    return customer;
  }

  // --- CÁC HÀM QUẢN LÝ NHÂN VIÊN ---
  function getStaff() {
    return getDB().staff || [];
  }

  function getStaffById(id) {
    return getStaff().find(s => s.id === id);
  }

  function addStaff(staffMember) {
    const db = getDB();
    if (!staffMember.id) {
      staffMember.id = "NV" + String(db.staff.length + 1).padStart(3, '0');
    }
    const roleMap = {
      super_admin: "Quản trị viên Hệ thống",
      manager: "Quản lý Cửa hàng",
      sales: "Chuyên viên Tư vấn & Bán hàng",
      accountant: "Kế toán & Thu ngân",
      warehouse: "Quản lý Kho & Vận chuyển",
      support: "Chăm sóc Khách hàng"
    };
    staffMember.roleName = roleMap[staffMember.role] || staffMember.role;
    staffMember.status = staffMember.status || "active";
    staffMember.joinDate = staffMember.joinDate || new Date().toISOString().split("T")[0];

    db.staff.unshift(staffMember);
    saveDB(db);
    return staffMember;
  }

  function updateStaff(id, updatedFields) {
    const db = getDB();
    const index = db.staff.findIndex(s => s.id === id);
    if (index === -1) return null;

    if (updatedFields.role) {
      const roleMap = {
        super_admin: "Quản trị viên Hệ thống",
        manager: "Quản lý Cửa hàng",
        sales: "Chuyên viên Tư vấn & Bán hàng",
        accountant: "Kế toán & Thu ngân",
        warehouse: "Quản lý Kho & Vận chuyển",
        support: "Chăm sóc Khách hàng"
      };
      updatedFields.roleName = roleMap[updatedFields.role] || updatedFields.role;
    }

    db.staff[index] = { ...db.staff[index], ...updatedFields };
    saveDB(db);
    return db.staff[index];
  }

  function deleteStaff(id) {
    const db = getDB();
    db.staff = db.staff.filter(s => s.id !== id);
    saveDB(db);
    return true;
  }

  // --- THỐNG KÊ TỔNG HỢP (KPI & Analytics) ---
  function getStats() {
    const db = getDB();
    const products = db.products || [];
    const invoices = db.invoices || [];
    const customers = db.customers || [];
    const staff = db.staff || [];

    // Tổng doanh thu từ các hóa đơn hoàn thành hoặc đã thanh toán
    const validInvoices = invoices.filter(inv => inv.orderStatus !== "cancelled");
    const completedInvoices = invoices.filter(inv => inv.orderStatus === "completed" || inv.paymentStatus === "paid");
    const totalRevenue = completedInvoices.reduce((sum, inv) => sum + (Number(inv.total) || 0), 0);

    // Tổng tồn kho
    const totalStock = products.reduce((sum, p) => sum + (Number(p.stock) || 0), 0);
    const lowStockCount = products.filter(p => p.stock <= 3 && p.stock > 0).length;
    const outOfStockCount = products.filter(p => p.stock <= 0).length;

    // Doanh thu theo thương hiệu
    const brandSales = {};
    products.forEach(p => {
      const brand = p.brand || "Khác";
      if (!brandSales[brand]) {
        brandSales[brand] = { count: 0, revenue: 0 };
      }
      brandSales[brand].count += (p.sold || 0);
      brandSales[brand].revenue += ((p.sold || 0) * (Number(p.price) || 0));
    });

    // Top 5 sản phẩm bán chạy nhất
    const topProducts = [...products]
      .sort((a, b) => (b.sold || 0) - (a.sold || 0))
      .slice(0, 5);

    return {
      totalRevenue,
      totalOrders: invoices.length,
      completedOrdersCount: completedInvoices.length,
      pendingOrdersCount: invoices.filter(inv => inv.orderStatus === "pending").length,
      shippingOrdersCount: invoices.filter(inv => inv.orderStatus === "shipping").length,
      totalProducts: products.length,
      totalStock,
      lowStockCount,
      outOfStockCount,
      totalCustomers: customers.length,
      activeCustomers: customers.filter(c => c.status === "active").length,
      totalStaff: staff.length,
      activeStaff: staff.filter(s => s.status === "active").length,
      brandSales,
      topProducts
    };
  }

  // Định dạng số tiền VNĐ tiện ích
  function formatVND(amount) {
    if (isNaN(amount) || amount === null || amount === undefined) return "0 VNĐ";
    return Number(amount).toLocaleString("vi-VN") + " VNĐ";
  }

  return {
    getDB,
    saveDB,
    resetDB,
    getProducts,
    getProductById,
    addProduct,
    updateProduct,
    deleteProduct,
    getInvoices,
    getInvoiceById,
    addInvoice,
    updateInvoiceStatus,
    getCustomers,
    getCustomerById,
    addCustomer,
    updateCustomer,
    toggleCustomerStatus,
    getStaff,
    getStaffById,
    addStaff,
    updateStaff,
    deleteStaff,
    getStats,
    formatVND
  };
})();

// Gắn vào window để các file js khác truy cập được
window.AdminDB = AdminDB;
