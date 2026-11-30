/**
 * admin/data.js
 * Quản lý kho dữ liệu (State & LocalStorage) cho Hệ thống Quản trị NghiepWatch
 * Kết nối và đồng bộ trực tiếp với Cơ sở dữ liệu MariaDB 'eshop' qua Spring Boot REST API (Port 8086)
 * KHÔNG sử dụng mock data cũ - lấy 100% dữ liệu thật từ Backend CSDL eshop.
 */

const STORAGE_KEY = "nghiepwatch_admin_db";
const DB_VERSION_KEY = "nghiepwatch_admin_db_version";
const DB_CURRENT_VERSION = "eshop_mariadb_v102_staff";

// 15 Danh mục sản phẩm chuẩn từ CSDL MariaDB eshop
const DB_CATEGORIES = [
  { id: 1, name: "Đồng hồ nam", description: "Các mẫu đồng hồ đeo tay dành cho nam giới" },
  { id: 2, name: "Đồng hồ nữ", description: "Đồng hồ thời trang và thanh lịch dành cho nữ" },
  { id: 3, name: "Đồng hồ đôi", description: "Các mẫu đồng hồ thiết kế đồng điệu cho cặp đôi" },
  { id: 4, name: "Đồng hồ trẻ em", description: "Đồng hồ dễ sử dụng dành cho trẻ em" },
  { id: 5, name: "Đồng hồ thông minh", description: "Smartwatch theo dõi sức khỏe và thông báo" },
  { id: 6, name: "Đồng hồ thể thao", description: "Đồng hồ phục vụ vận động và luyện tập" },
  { id: 7, name: "Đồng hồ cơ", description: "Đồng hồ sử dụng bộ máy cơ tự động hoặc lên dây" },
  { id: 8, name: "Đồng hồ pin Quartz", description: "Đồng hồ sử dụng bộ máy thạch anh chạy pin" },
  { id: 9, name: "Đồng hồ điện tử", description: "Đồng hồ hiển thị số và các chức năng điện tử" },
  { id: 10, name: "Đồng hồ thời trang", description: "Đồng hồ chú trọng kiểu dáng và phong cách" },
  { id: 11, name: "Đồng hồ cao cấp", description: "Các mẫu đồng hồ thuộc phân khúc cao cấp" },
  { id: 12, name: "Đồng hồ dây da", description: "Đồng hồ sử dụng dây đeo bằng da" },
  { id: 13, name: "Đồng hồ dây kim loại", description: "Đồng hồ sử dụng dây hoặc vỏ kim loại" },
  { id: 14, name: "Đồng hồ dây silicone", description: "Đồng hồ sử dụng dây silicone hoặc cao su" },
  { id: 15, name: "Phụ kiện đồng hồ", description: "Dây thay thế và phụ kiện chăm sóc đồng hồ" }
];

// Helper lấy ID số để gọi Backend API
function extractNumericId(val) {
  if (!val) return null;
  if (typeof val === 'number') return val;
  const str = String(val);
  const m = str.match(/\d+/);
  return m ? Number(m[0]) : null;
}

// Ánh xạ danh mục sang categoryId chuẩn trong DB eshop (1 - 15)
function getCategoryIdByBrand(brand, typeName) {
  const combined = ((brand || "") + " " + (typeName || "")).toLowerCase();
  if (combined.includes("thông minh") || combined.includes("smart") || combined.includes("apple watch") || combined.includes("galaxy watch") || combined.includes("amazfit") || combined.includes("garmin")) return 5;
  if (combined.includes("thể thao") || combined.includes("g-shock") || combined.includes("prospex") || combined.includes("expedition")) return 6;
  if (combined.includes("cơ") || combined.includes("automatic") || combined.includes("presage") || combined.includes("bambino") || combined.includes("le locle")) return 7;
  if (combined.includes("điện tử") || combined.includes("digital") || combined.includes("f-91w") || combined.includes("world time") || combined.includes("ae-1200")) return 9;
  if (combined.includes("pin") || combined.includes("quartz") || combined.includes("eco-drive")) return 8;
  if (combined.includes("nữ") || combined.includes("lady") || combined.includes("petite")) return 2;
  if (combined.includes("đôi") || combined.includes("couple")) return 3;
  if (combined.includes("trẻ em") || combined.includes("kid")) return 4;
  if (combined.includes("cao cấp") || combined.includes("tissot") || combined.includes("rolex") || combined.includes("hublot") || combined.includes("longines")) return 11;
  if (combined.includes("da") || combined.includes("leather")) return 12;
  if (combined.includes("kim loại") || combined.includes("thép") || combined.includes("metal")) return 13;
  if (combined.includes("silicone") || combined.includes("cao su")) return 14;
  if (combined.includes("phụ kiện") || combined.includes("khăn") || combined.includes("túi")) return 15;
  return 1; // Đồng hồ nam mặc định
}

// Ánh xạ tên danh mục sang mã type giao diện (dhco, dhthongminh, dhdientu, dhquartz, dhkhac)
function getCategoryTypeCode(categoryName) {
  if (!categoryName) return "dhnam";
  const c = categoryName.toLowerCase();
  if (c.includes("cơ")) return "dhco";
  if (c.includes("thông minh")) return "dhthongminh";
  if (c.includes("điện tử")) return "dhdientu";
  if (c.includes("quartz") || c.includes("pin")) return "dhquartz";
  if (c.includes("thể thao")) return "dhthethao";
  if (c.includes("nữ")) return "dhnu";
  if (c.includes("đôi")) return "dhdoi";
  if (c.includes("trẻ em")) return "dhtreem";
  if (c.includes("phụ kiện")) return "phukien";
  return "dhnam";
}

// Tách tên thương hiệu từ tên sản phẩm đồng hồ
function extractBrandFromName(name) {
  if (!name) return "Khác";
  const trimmed = name.trim();
  const firstWord = trimmed.split(/\s+/)[0];
  const brands = [
    "Casio", "Seiko", "Citizen", "Orient", "Tissot", "Timex", "Fossil",
    "Daniel", "Michael", "Apple", "Samsung", "Garmin", "Huawei", "Amazfit",
    "Rolex", "Hublot", "Longines", "Rado", "Doxa", "Calvin", "Bulova",
    "Hamilton", "Khăn lau", "Dây silicone", "Túi cuộn"
  ];
  for (const b of brands) {
    if (trimmed.toLowerCase().startsWith(b.toLowerCase())) {
      if (b === "Daniel") return "Daniel Wellington";
      if (b === "Michael") return "Michael Kors";
      if (b === "Calvin") return "Calvin Klein";
      if (b === "Khăn lau" || b === "Dây silicone" || b === "Túi cuộn") return "Phụ kiện";
      return b;
    }
  }
  return firstWord;
}

// Dữ liệu ban đầu rỗng (100% nạp từ Backend CSDL MariaDB)
const DEFAULT_INITIAL_DATA = {
  products: [],
  categories: DB_CATEGORIES,
  invoices: [],
  customers: [],
  staff: []
};

// Module API quản lý Database Quản Trị
const AdminDB = (function () {
  // Đọc dữ liệu từ LocalStorage với cơ chế tự động dọn dẹp mock data cũ
  function getDB() {
    try {
      const ver = localStorage.getItem(DB_VERSION_KEY);
      if (ver !== DB_CURRENT_VERSION) {
        console.log("🔄 Cập nhật phiên bản CSDL Admin: Xóa cache mock cũ để nạp CSDL MariaDB eshop...");
        localStorage.removeItem(STORAGE_KEY);
        localStorage.setItem(DB_VERSION_KEY, DB_CURRENT_VERSION);
      }

      const data = localStorage.getItem(STORAGE_KEY);
      if (!data) {
        saveDB(DEFAULT_INITIAL_DATA);
        return JSON.parse(JSON.stringify(DEFAULT_INITIAL_DATA));
      }

      const parsed = JSON.parse(data);

      // Tự động kiểm tra: nếu dữ liệu còn chứa sản phẩm điện thoại mock cũ -> xóa sạch
      if (parsed.products && parsed.products.some(p => p.name && (
        p.name.includes("Apple 123") ||
        p.name.includes("iPhone 15") ||
        p.name.includes("Samsung Galaxy S24") ||
        p.name.includes("Xiaomi Redmi Note 13") ||
        p.name.includes("OPPO Reno11") ||
        p.name.includes("iPad Air")
      ))) {
        console.warn("⚠️ Phát hiện dữ liệu điện thoại mock cũ. Đã dọn sạch để nạp 100 sản phẩm đồng hồ từ CSDL...");
        parsed.products = [];
        saveDB(parsed);
      }

      return parsed;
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

  // Khôi phục dữ liệu: Đồng bộ lại toàn bộ dữ liệu mới nhất từ CSDL Backend
  async function resetDB() {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.setItem(DB_VERSION_KEY, DB_CURRENT_VERSION);
    saveDB(DEFAULT_INITIAL_DATA);
    if (window.AdminApi) {
      await syncFromBackend();
    }
    return getDB();
  }

  // --- CÁC HÀM QUẢN LÝ SẢN PHẨM ---
  function getProducts() {
    const db = getDB();
    const products = db.products || [];
    const invoices = db.invoices || [];

    if (invoices.length > 0) {
      const salesMap = {};
      invoices.forEach(inv => {
        if (inv.orderStatus === "cancelled") return;
        (inv.items || []).forEach(item => {
          const qty = Number(item.quantity) || 1;
          const pId = item.productId ? Number(item.productId) : null;
          const pName = item.name ? item.name.trim().toLowerCase() : "";
          if (pId) salesMap[pId] = (salesMap[pId] || 0) + qty;
          if (pName) salesMap[pName] = (salesMap[pName] || 0) + qty;
        });
      });

      products.forEach(p => {
        const beId = Number(p.backendId) || extractNumericId(p.id);
        const nameKey = p.name ? p.name.trim().toLowerCase() : "";
        if (beId && salesMap[beId] !== undefined) {
          p.sold = salesMap[beId];
        } else if (nameKey && salesMap[nameKey] !== undefined) {
          p.sold = salesMap[nameKey];
        } else if (!p.sold) {
          p.sold = 0;
        }
      });
    }

    return products;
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
      product.sku = "DH-" + Math.floor(1000 + Math.random() * 9000);
    }
    product.sold = product.sold || 0;
    product.stock = Number(product.stock) || 0;
    product.status = product.stock <= 0 ? "out_of_stock" : (product.stock <= 5 ? "low_stock" : "in_stock");
    product.createdAt = new Date().toISOString().split("T")[0];

    db.products.unshift(product);
    saveDB(db);

    // Gửi lưu trực tiếp vào CSDL Spring Boot MariaDB
    if (window.AdminApi && window.AdminApi.isOnline()) {
      const catId = Number(product.categoryId || product.category_id) || getCategoryIdByBrand(product.brand, product.typeName) || 1;
      const reqBody = {
        name: product.name,
        description: product.describe || product.description || product.name,
        price: Number(product.price) || 0,
        quantity: Number(product.stock !== undefined ? product.stock : product.quantity) || 0,
        imageUrl: product.image || product.imageUrl || "../../img/dh1.png",
        categoryId: catId
      };
      window.AdminApi.createProduct(reqBody)
        .then(saved => {
          console.log("✅ Đã lưu sản phẩm mới vào CSDL MariaDB:", saved);
          if (saved && saved.id) {
            product.backendId = saved.id;
            saveDB(db);
          }
        })
        .catch(err => console.error("❌ Lỗi khi lưu sản phẩm vào CSDL:", err.message));
    }
    return product;
  }

  function updateProduct(id, updatedFields) {
    const db = getDB();
    const index = db.products.findIndex(p => p.id === id);
    if (index === -1) return null;

    if (updatedFields.stock !== undefined) {
      updatedFields.stock = Number(updatedFields.stock);
      updatedFields.status = updatedFields.stock <= 0 ? "out_of_stock" : (updatedFields.stock <= 5 ? "low_stock" : "in_stock");
    }

    db.products[index] = { ...db.products[index], ...updatedFields };
    saveDB(db);

    // Gửi cập nhật trực tiếp vào CSDL Spring Boot MariaDB
    if (window.AdminApi && window.AdminApi.isOnline()) {
      const prod = db.products[index];
      const beId = prod.backendId || extractNumericId(id);

      if (beId) {
        if (Object.keys(updatedFields).length === 1 && updatedFields.stock !== undefined) {
          window.AdminApi.updateStock(beId, null, Number(updatedFields.stock))
            .then(res => console.log("✅ Đã cập nhật tồn kho vào CSDL MariaDB:", res))
            .catch(err => console.error("❌ Lỗi cập nhật tồn kho:", err.message));
        } else {
          const catId = Number(prod.categoryId || prod.category_id) || getCategoryIdByBrand(prod.brand, prod.typeName) || 1;
          const reqBody = {
            name: prod.name,
            description: prod.describe || prod.description || prod.name,
            price: Number(prod.price) || 0,
            quantity: Number(prod.stock !== undefined ? prod.stock : prod.quantity) || 0,
            imageUrl: prod.image || prod.imageUrl || "../../img/dh1.png",
            categoryId: catId
          };
          window.AdminApi.updateProduct(beId, reqBody)
            .then(res => console.log("✅ Đã cập nhật sản phẩm vào CSDL MariaDB:", res))
            .catch(err => console.error("❌ Lỗi cập nhật sản phẩm:", err.message));
        }
      }
    }
    return db.products[index];
  }

  function deleteProduct(id) {
    const db = getDB();
    const prod = db.products.find(p => p.id === id);
    const beId = prod ? (prod.backendId || extractNumericId(id)) : extractNumericId(id);

    db.products = db.products.filter(p => p.id !== id);
    saveDB(db);

    // Gửi xóa trực tiếp khỏi CSDL MariaDB
    if (window.AdminApi && window.AdminApi.isOnline() && beId) {
      window.AdminApi.deleteProduct(beId)
        .then(() => console.log("✅ Đã xóa sản phẩm khỏi CSDL MariaDB (ID: " + beId + ")"))
        .catch(err => console.error("❌ Lỗi khi xóa sản phẩm trong CSDL:", err.message));
    }
    return true;
  }

  // Bảng tra chuẩn 5 trạng thái đơn hàng (Khớp 1:1 giữa Backend & Frontend)
  const STATUS_TEXT_MAP = {
    pending: "Chờ xác nhận",
    new: "Chờ xác nhận",
    processing: "Đã thanh toán",
    paid: "Đã thanh toán",
    shipping: "Đang giao hàng",
    completed: "Hoàn tất đơn hàng",
    done: "Hoàn tất đơn hàng",
    cancelled: "Đã hủy",
    canceled: "Đã hủy"
  };

  function normalizeInvoice(inv) {
    if (!inv) return inv;
    const statusKey = String(inv.orderStatus || "pending").toLowerCase();
    const textKey = String(inv.orderStatusText || "").toLowerCase();
    // Nếu statusText rỗng hoặc đang là từ tiếng Anh (pending, completed, paid, new...), gán nhãn tiếng Việt chuẩn
    if (!inv.orderStatusText || STATUS_TEXT_MAP[textKey]) {
      inv.orderStatusText = STATUS_TEXT_MAP[statusKey] || "Chờ xác nhận";
    }
    return inv;
  }

  // --- CÁC HÀM QUẢN LÝ HÓA ĐƠN ---
  function getInvoices() {
    return (getDB().invoices || []).map(normalizeInvoice);
  }

  function getInvoiceById(id) {
    return getInvoices().find(inv => inv.id === id);
  }

  async function addInvoice(invoice) {
    const db = getDB();
    if (!invoice.id) {
      invoice.id = "HD-" + new Date().getFullYear() + "-" + String(db.invoices.length + 1).padStart(3, '0');
    }
    invoice.orderDate = invoice.orderDate || new Date().toLocaleString("vi-VN", { hour12: false });
    invoice.total = Number(invoice.total) || 0;
    invoice.paymentStatus = invoice.paymentStatus || "pending";
    invoice.orderStatus = invoice.orderStatus || "pending";
    invoice.orderStatusText = STATUS_TEXT_MAP[invoice.orderStatus.toLowerCase()] || "Chờ xác nhận";
    invoice.items = invoice.items || [];

    // Gửi lưu trực tiếp vào CSDL MariaDB qua Spring Boot REST API
    if (window.AdminApi) {
      try {
        const beStatusMap = {
          pending: "NEW",
          processing: "PAID",
          shipping: "SHIPPING",
          completed: "DONE",
          cancelled: "CANCELLED"
        };

        const bePaymentMethod = (invoice.paymentMethod && invoice.paymentMethod.toLowerCase().includes("chuyển khoản"))
          ? "BANKING"
          : "COD";

        const reqBody = {
          customerName: invoice.customerName,
          phone: invoice.customerPhone,
          address: invoice.shippingAddress || "Mua trực tiếp tại showroom",
          note: invoice.notes || "Hóa đơn bán lẻ tạo tại quầy",
          paymentMethod: bePaymentMethod,
          status: beStatusMap[invoice.orderStatus] || "DONE",
          items: (invoice.items || []).map(item => ({
            productId: item.backendProductId || extractNumericId(item.productId) || 1,
            quantity: Number(item.quantity) || 1,
            unitPrice: Number(item.price) || 0
          }))
        };

        const savedOrder = await window.AdminApi.createDirectOrder(reqBody);
        if (savedOrder && savedOrder.id) {
          invoice.backendId = savedOrder.id;
          invoice.id = savedOrder.orderCode || ("HD-" + savedOrder.id);
          console.log("✅ Đã lưu hóa đơn thành công vào CSDL MariaDB:", savedOrder);
        }
      } catch (err) {
        console.warn("⚠️ Không thể lưu vào Backend CSDL (có thể BE chưa bật):", err.message || err);
      }
    }

    db.invoices.unshift(invoice);
    saveDB(db);
    return invoice;
  }

  async function updateInvoiceStatus(id, newStatus) {
    const db = getDB();
    const invoice = db.invoices.find(inv => inv.id === id);
    if (!invoice) return null;

    invoice.orderStatus = newStatus;
    const statusTextMap = {
      pending: "Chờ xác nhận",
      processing: "Đã thanh toán",
      shipping: "Đang giao hàng",
      completed: "Hoàn tất đơn hàng",
      cancelled: "Đã hủy"
    };
    invoice.orderStatusText = statusTextMap[newStatus] || "Chờ xác nhận";

    if (newStatus === "completed" || newStatus === "processing") {
      invoice.paymentStatus = "paid";
    }

    saveDB(db);

    // Gửi cập nhật trạng thái đơn hàng vào CSDL Spring Boot
    if (window.AdminApi) {
      const beId = invoice.backendId || extractNumericId(id);
      if (beId) {
        const beStatusMap = {
          pending: "NEW",
          processing: "PAID",
          shipping: "SHIPPING",
          completed: "DONE",
          cancelled: "CANCELLED"
        };
        const beStatus = beStatusMap[newStatus] || "NEW";
        try {
          const res = await window.AdminApi.updateOrderStatus(beId, beStatus);
          console.log("✅ Đã cập nhật trạng thái đơn hàng vào CSDL MariaDB:", res);
        } catch (err) {
          console.warn("⚠️ Cập nhật trạng thái đơn hàng lên CSDL không thành công:", err.message);
        }
      }
    }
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
    customer.password = customer.password || "123456";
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

    // Gửi cập nhật trạng thái khóa/mở vào CSDL
    if (window.AdminApi && window.AdminApi.isOnline()) {
      const beId = customer.backendId || extractNumericId(id);
      if (beId) {
        window.AdminApi.toggleCustomerStatus(beId)
          .then(res => console.log("✅ Đã cập nhật trạng thái khách hàng trong CSDL:", res))
          .catch(err => console.error("❌ Lỗi cập nhật trạng thái khách hàng:", err.message));
      }
    }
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
      staffMember.id = "STAFF-" + Date.now();
    }
    const fullName = staffMember.fullName || staffMember.fullname || staffMember.name || "Nhân viên mới";
    staffMember.name = fullName;
    staffMember.fullname = fullName;
    staffMember.role = staffMember.role || "ROLE_SELLER";
    staffMember.roleName = "Quản trị viên / Bán hàng";
    staffMember.status = staffMember.status || "active";
    staffMember.enabled = staffMember.status === "active";
    staffMember.joinedDate = staffMember.joinedDate || new Date().toISOString().split("T")[0];

    db.staff.unshift(staffMember);
    saveDB(db);

    // Gửi lưu nhân sự mới vào CSDL Spring Boot MariaDB
    if (window.AdminApi && window.AdminApi.isOnline()) {
      const req = {
        username: staffMember.username || ("staff_" + Date.now()),
        password: staffMember.password || "Watch1234",
        fullName: fullName,
        email: staffMember.email || (staffMember.username + "@nghiepwatch.com"),
        phone: staffMember.phone || "",
        address: staffMember.address || "",
        role: "ROLE_SELLER",
        enabled: staffMember.status === "active"
      };
      window.AdminApi.createStaff(req)
        .then(saved => {
          console.log("✅ Đã lưu nhân viên mới vào CSDL MariaDB:", saved);
          if (saved && saved.id) {
            staffMember.backendId = saved.id;
            saveDB(db);
          }
        })
        .catch(err => console.error("❌ Lỗi lưu nhân sự:", err.message));
    }
    return staffMember;
  }

  function updateStaff(id, updatedFields) {
    const db = getDB();
    const index = db.staff.findIndex(s => s.id === id);
    if (index === -1) return null;

    if (updatedFields.fullname && !updatedFields.name) {
      updatedFields.name = updatedFields.fullname;
    }
    if (updatedFields.name && !updatedFields.fullname) {
      updatedFields.fullname = updatedFields.name;
    }
    if (updatedFields.status) {
      updatedFields.enabled = updatedFields.status === "active";
    }

    db.staff[index] = { ...db.staff[index], ...updatedFields };
    saveDB(db);

    // Gửi cập nhật thông tin nhân viên vào CSDL
    if (window.AdminApi && window.AdminApi.isOnline()) {
      const s = db.staff[index];
      const beId = s.backendId || extractNumericId(id);
      if (beId) {
        const req = {
          id: beId,
          username: s.username,
          password: updatedFields.password || null,
          fullName: s.name || s.fullname,
          email: s.email,
          phone: s.phone || "",
          address: s.address || "",
          role: "ROLE_SELLER",
          enabled: s.status === "active"
        };
        window.AdminApi.updateStaff(beId, req)
          .then(res => console.log("✅ Đã cập nhật nhân viên vào CSDL:", res))
          .catch(err => console.error("❌ Lỗi cập nhật nhân viên:", err.message));
      }
    }
    return db.staff[index];
  }

  function deleteStaff(id) {
    const db = getDB();
    const s = db.staff.find(staff => staff.id === id);
    const beId = s ? (s.backendId || extractNumericId(id)) : extractNumericId(id);

    db.staff = db.staff.filter(staff => staff.id !== id);
    saveDB(db);

    // Gửi xóa nhân sự khỏi CSDL
    if (window.AdminApi && window.AdminApi.isOnline() && beId) {
      window.AdminApi.deleteStaff(beId)
        .then(() => console.log("✅ Đã xóa nhân viên khỏi CSDL MariaDB (ID: " + beId + ")"))
        .catch(err => console.error("❌ Lỗi xóa nhân sự:", err.message));
    }
    return true;
  }

  // --- QUẢN LÝ DANH MỤC (Categories) ---
  function getCategories() {
    const db = getDB();
    if (Array.isArray(db.categories) && db.categories.length > 0) {
      return db.categories;
    }
    return DB_CATEGORIES;
  }

  function getCategoryById(id) {
    const cats = getCategories();
    return cats.find(c => Number(c.id) === Number(id)) || null;
  }

  function addCategory(cat) {
    const db = getDB();
    if (!Array.isArray(db.categories) || db.categories.length === 0) {
      db.categories = JSON.parse(JSON.stringify(DB_CATEGORIES));
    }
    const maxId = db.categories.reduce((max, c) => Math.max(max, Number(c.id) || 0), 0);
    const newCat = {
      id: cat.id || (maxId + 1),
      name: (cat.name || "").trim(),
      description: (cat.description || "").trim()
    };
    db.categories.push(newCat);
    saveDB(db);

    if (window.AdminApi && window.AdminApi.isOnline()) {
      window.AdminApi.createCategory({ name: newCat.name, description: newCat.description })
        .then(saved => {
          if (saved && saved.id) {
            newCat.id = saved.id;
            saveDB(db);
          }
        })
        .catch(err => console.error("Lỗi thêm danh mục vào CSDL:", err.message));
    }
    return newCat;
  }

  function updateCategory(id, updatedFields) {
    const db = getDB();
    if (!Array.isArray(db.categories) || db.categories.length === 0) {
      db.categories = JSON.parse(JSON.stringify(DB_CATEGORIES));
    }
    const idx = db.categories.findIndex(c => Number(c.id) === Number(id));
    if (idx === -1) return null;
    db.categories[idx] = { ...db.categories[idx], ...updatedFields };
    saveDB(db);

    if (window.AdminApi && window.AdminApi.isOnline()) {
      window.AdminApi.updateCategory(id, {
        name: db.categories[idx].name,
        description: db.categories[idx].description
      }).catch(err => console.error("Lỗi cập nhật danh mục vào CSDL:", err.message));
    }
    return db.categories[idx];
  }

  function deleteCategory(id) {
    const db = getDB();
    if (!Array.isArray(db.categories) || db.categories.length === 0) {
      db.categories = JSON.parse(JSON.stringify(DB_CATEGORIES));
    }
    db.categories = db.categories.filter(c => Number(c.id) !== Number(id));
    saveDB(db);

    if (window.AdminApi && window.AdminApi.isOnline()) {
      window.AdminApi.deleteCategory(id)
        .catch(err => console.error("Lỗi xóa danh mục khỏi CSDL:", err.message));
    }
    return true;
  }

  // --- THỐNG KÊ TỔNG HỢP (KPI & Analytics) ---
  function getStats() {
    const db = getDB();
    const products = getProducts();
    const invoices = db.invoices || [];
    const customers = db.customers || [];
    const staff = db.staff || [];

    const validInvoices = invoices.filter(inv => inv.orderStatus !== "cancelled");
    const completedInvoices = invoices.filter(inv => inv.orderStatus === "completed" || inv.paymentStatus === "paid");
    const totalRevenue = completedInvoices.reduce((sum, inv) => sum + (Number(inv.total) || 0), 0);

    const totalStock = products.reduce((sum, p) => sum + (Number(p.stock) || 0), 0);
    const lowStockCount = products.filter(p => p.stock <= 5 && p.stock > 0).length;
    const outOfStockCount = products.filter(p => p.stock <= 0).length;

    // 1. Tổng hợp số lượng bán & doanh thu thực tế từng sản phẩm từ các đơn hàng hợp lệ
    const productSalesMap = {};
    validInvoices.forEach(inv => {
      (inv.items || []).forEach(item => {
        const qty = Number(item.quantity) || 1;
        const unitPrice = Number(item.price) || 0;
        const lineTotal = Number(item.subtotal) || (qty * unitPrice);

        const pId = item.productId ? Number(item.productId) : null;
        const pName = item.name ? item.name.trim().toLowerCase() : "";

        if (pId) {
          if (!productSalesMap[pId]) productSalesMap[pId] = { sold: 0, revenue: 0 };
          productSalesMap[pId].sold += qty;
          productSalesMap[pId].revenue += lineTotal;
        }

        if (pName) {
          if (!productSalesMap[pName]) productSalesMap[pName] = { sold: 0, revenue: 0 };
          productSalesMap[pName].sold += qty;
          productSalesMap[pName].revenue += lineTotal;
        }
      });
    });

    // 2. Gán chính xác sold và revenue cho danh sách sản phẩm
    const enrichedProducts = products.map(p => {
      const beId = Number(p.backendId) || extractNumericId(p.id);
      const nameKey = p.name ? p.name.trim().toLowerCase() : "";

      const sales = (beId && productSalesMap[beId])
        || (nameKey && productSalesMap[nameKey])
        || { sold: Number(p.sold) || 0, revenue: (Number(p.sold) || 0) * (Number(p.price) || 0) };

      return {
        ...p,
        sold: sales.sold,
        revenue: sales.revenue
      };
    });

    // 3. Doanh thu theo thương hiệu
    const brandSales = {};
    enrichedProducts.forEach(p => {
      const brand = p.brand || "Khác";
      if (!brandSales[brand]) {
        brandSales[brand] = { count: 0, revenue: 0 };
      }
      brandSales[brand].count += (p.sold || 0);
      brandSales[brand].revenue += (p.revenue || 0);
    });

    // 4. Xếp hạng Top 5 Sản Phẩm Bán Chạy Nhất (Ưu tiên số lượng bán giảm dần, phụ theo doanh thu)
    const topProducts = [...enrichedProducts]
      .sort((a, b) => {
        if (b.sold !== a.sold) {
          return b.sold - a.sold;
        }
        return b.revenue - a.revenue;
      })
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

  // =========================================================================
  // ĐỒNG BỘ 100% CSDL TỪ SPRING BOOT BACKEND (Port 8086) - BẢNG ESHOP
  // Bám sát kiến trúc Spring Boot REST API & CSDL MariaDB
  // =========================================================================
  let isBackendConnected = false;

  async function syncFromBackend() {
    if (!window.AdminApi) return false;
    try {
      const isOnline = await window.AdminApi.checkHealth();
      isBackendConnected = isOnline;
      if (!isOnline) {
        console.log("ℹ️ Backend Spring Boot (port 8086) chưa chạy. Vui lòng bật Backend để nạp 100 sản phẩm từ CSDL.");
        return false;
      }

      console.log("✅ Đã kết nối Spring Boot Backend (Port 8086)! Bắt đầu đồng bộ 100% từ CSDL MariaDB...");

      // 0. Đồng bộ danh mục sản phẩm từ CSDL MariaDB eshop
      try {
        const catData = await window.AdminApi.getCategories();
        if (Array.isArray(catData) && catData.length > 0) {
          const db = getDB();
          db.categories = catData.map(c => ({
            id: c.id,
            name: c.name,
            description: c.description || ""
          }));
          saveDB(db);
          console.log(`✅ Đã đồng bộ thành công ${db.categories.length} danh mục từ CSDL MariaDB!`);
        }
      } catch (err) {
        console.warn("Lỗi đồng bộ danh mục từ CSDL:", err.message);
      }

      // 1. Đồng bộ 100 sản phẩm đồng hồ từ CSDL MariaDB eshop
      try {
        const prodData = await window.AdminApi.getProducts({ size: 200 });
        if (prodData && prodData.content && prodData.content.length > 0) {
          const db = getDB();
          // THAY THẾ TOÀN BỘ DANH SÁCH BẰNG DỮ LIỆU CHUẨN TỪ CSDL (Không giữ lại bất kỳ mock cũ nào)
          db.products = prodData.content.map(p => {
            const catId = p.categoryId || (p.category ? p.category.id : 1);
            const catName = p.categoryName || (p.category ? p.category.name : "Đồng hồ nam");
            const brand = extractBrandFromName(p.name);
            const typeCode = getCategoryTypeCode(catName);
            const priceNum = Number(p.price) || 0;
            const qty = p.quantity !== undefined ? p.quantity : 0;

            return {
              id: "dh" + p.id,
              backendId: p.id,
              sku: p.sku || ("DH-" + String(p.id).padStart(4, '0')),
              name: p.name,
              categoryId: catId,
              category_id: catId,
              categoryName: catName,
              brand: brand,
              type: typeCode,
              typeName: catName,
              segment: priceNum >= 10000000 ? "caocap" : (priceNum >= 3000000 ? "tamtrung" : "phothong"),
              segmentName: priceNum >= 10000000 ? "Cao cấp" : (priceNum >= 3000000 ? "Tầm trung" : "Phổ thông"),
              price: priceNum,
              priceFormatted: formatVND(priceNum),
              stock: qty,
              sold: 0,
              image: (p.imageUrl && p.imageUrl.trim()) ? p.imageUrl : "../../img/dh1.png",
              status: qty <= 0 ? "out_of_stock" : (qty <= 5 ? "low_stock" : "in_stock"),
              describe: p.description || "",
              createdAt: p.createdAt ? String(p.createdAt).substring(0, 10) : "2026-11-27"
            };
          });
          saveDB(db);
          console.log(`✅ Đã đồng bộ thành công ${db.products.length} sản phẩm đồng hồ từ CSDL MariaDB!`);
        }
      } catch (err) {
        console.warn("Lỗi đồng bộ sản phẩm từ CSDL:", err.message);
      }

      // 2. Đồng bộ đơn hàng / hóa đơn từ CSDL MariaDB eshop
      try {
        const orders = await window.AdminApi.getOrders();
        if (Array.isArray(orders) && orders.length > 0) {
          const db = getDB();
          db.invoices = orders.map(o => ({
            id: o.orderCode || ("HD-" + o.id),
            backendId: o.id,
            customerName: o.customerName || "Khách hàng",
            customerPhone: o.phone || "",
            customerEmail: "",
            shippingAddress: o.address || "",
            paymentMethod: o.paymentMethod === "BANKING" ? "Chuyển khoản ngân hàng" : "Tiền mặt khi nhận hàng (COD)",
            paymentStatus: (o.status === "PAID" || o.status === "DONE") ? "paid" : "pending",
            orderStatus: o.status === "NEW" ? "pending" : (o.status === "PAID" ? "processing" : (o.status === "DONE" ? "completed" : (o.status === "CANCELLED" ? "cancelled" : "shipping"))),
            orderStatusText: o.status === "NEW" ? "Chờ xác nhận" : (o.status === "PAID" ? "Đã thanh toán" : (o.status === "SHIPPING" ? "Đang giao hàng" : (o.status === "DONE" ? "Hoàn tất đơn hàng" : (o.status === "CANCELLED" ? "Đã hủy" : "Chờ xác nhận")))),
            orderDate: o.orderDate ? new Date(o.orderDate).toLocaleString("vi-VN") : new Date().toLocaleString("vi-VN"),
            notes: o.note || "",
            items: (o.items || []).map(i => ({
              productId: i.productId,
              name: i.productName || "Sản phẩm đồng hồ",
              image: i.imageUrl || "../../img/dh1.png",
              quantity: Number(i.quantity) || 1,
              price: Number(i.unitPrice) || 0,
              subtotal: Number(i.subtotal) || ((Number(i.quantity) || 1) * (Number(i.unitPrice) || 0))
            })),
            total: Number(o.totalAmount) || 0
          }));
          saveDB(db);
          console.log(`✅ Đã đồng bộ thành công ${db.invoices.length} đơn hàng từ CSDL MariaDB!`);

          // Tự động tính toán số lượng đã bán (sold) & doanh thu thực tế cho danh sách sản phẩm
          const salesMap = {};
          db.invoices.forEach(inv => {
            if (inv.orderStatus === "cancelled") return;
            (inv.items || []).forEach(item => {
              const qty = Number(item.quantity) || 1;
              const price = Number(item.price) || 0;
              const rev = Number(item.subtotal) || (qty * price);
              const pId = item.productId ? Number(item.productId) : null;
              const pName = item.name ? item.name.trim().toLowerCase() : "";
              if (pId) {
                if (!salesMap[pId]) salesMap[pId] = { sold: 0, revenue: 0 };
                salesMap[pId].sold += qty;
                salesMap[pId].revenue += rev;
              }
              if (pName) {
                if (!salesMap[pName]) salesMap[pName] = { sold: 0, revenue: 0 };
                salesMap[pName].sold += qty;
                salesMap[pName].revenue += rev;
              }
            });
          });

          db.products.forEach(p => {
            const beId = Number(p.backendId) || extractNumericId(p.id);
            const nameKey = p.name ? p.name.trim().toLowerCase() : "";
            const s = (beId && salesMap[beId]) || (nameKey && salesMap[nameKey]);
            if (s) {
              p.sold = s.sold;
              p.revenue = s.revenue;
            } else {
              p.sold = 0;
              p.revenue = 0;
            }
          });
          saveDB(db);
        }
      } catch (err) {
        console.warn("Lỗi đồng bộ đơn hàng từ CSDL:", err.message);
      }

      // 3. Đồng bộ khách hàng từ CSDL MariaDB eshop
      try {
        const customers = await window.AdminApi.getCustomers();
        if (Array.isArray(customers) && customers.length > 0) {
          const db = getDB();
          db.customers = customers.map(c => ({
            id: "CUST-" + c.id,
            backendId: c.id,
            name: c.fullName || c.username,
            fullname: c.fullName || c.username,
            username: c.username,
            phone: c.phone || "",
            email: c.email || "",
            totalOrders: c.orderCount || 0,
            totalSpent: Number(c.totalSpent) || 0,
            totalSpentFormatted: formatVND(c.totalSpent),
            status: c.enabled ? "active" : "locked",
            registeredDate: c.createdAt ? String(c.createdAt).substring(0, 10) : "2026-10-29"
          }));
          saveDB(db);
          console.log(`✅ Đã đồng bộ thành công ${db.customers.length} khách hàng từ CSDL MariaDB!`);
        }
      } catch (err) {
        console.warn("Lỗi đồng bộ khách hàng từ CSDL:", err.message);
      }

      // 4. Đồng bộ nhân viên quản trị từ CSDL MariaDB eshop
      try {
        const staffList = await window.AdminApi.getStaff();
        if (Array.isArray(staffList) && staffList.length > 0) {
          const db = getDB();
          db.staff = staffList.map(s => ({
            id: "STAFF-" + s.id,
            backendId: s.id,
            name: s.fullName || s.username,
            fullname: s.fullName || s.username,
            username: s.username,
            email: s.email || "",
            phone: s.phone || "",
            address: s.address || "",
            role: s.role || "ROLE_SELLER",
            roleName: "Quản trị viên / Bán hàng",
            status: s.enabled ? "active" : "inactive",
            enabled: !!s.enabled,
            joinedDate: s.createdAt ? String(s.createdAt).substring(0, 10) : "2026-10-29"
          }));
          saveDB(db);
          console.log(`✅ Đã đồng bộ thành công ${db.staff.length} nhân viên từ CSDL MariaDB!`);
        }
      } catch (err) {
        console.warn("Lỗi đồng bộ nhân viên từ CSDL:", err.message);
      }

      return true;
    } catch (e) {
      isBackendConnected = false;
      return false;
    }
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
    formatVND,
    syncFromBackend,
    isBackendOnline: () => isBackendConnected,
    getCategories,
    getCategoryById,
    addCategory,
    updateCategory,
    deleteCategory
  };
})();

// Gắn vào window để tất cả các component admin truy cập
window.AdminDB = AdminDB;
