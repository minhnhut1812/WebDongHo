function parsePriceToNumber(priceStr) {
    if (typeof priceStr === 'number') return priceStr;
    if (!priceStr) return 0;
    // Xử lý các định dạng như "9.990.000 VND", "614,250,000 VNĐ", "527.000,00 $"
    let cleaned = priceStr.toString().replace(/[^0-9]/g, '');
    return Number(cleaned) || 0;
}

function formatPriceVND(num) {
    return Number(num).toLocaleString('vi-VN') + ' VNĐ';
}

function chitietsp(x) {
    let parent = x.parentElement.parentElement.children;
    let img = x.src;
    let name = parent[1].children[0].children[0].innerText;
    let gia = parent[1].children[1].innerText;
    let sp = [img, name, gia];
    localStorage.setItem('sp', JSON.stringify(sp));
    const isInsideCustomer = window.location.pathname.includes("/customer/");
    window.location = isInsideCustomer ? "DongHo.html" : "html/customer/DongHo.html";
}

function loadchitietsp() {
    let sp = JSON.parse(localStorage.getItem('sp'));
    if (!sp) return;
    let hinh = '<img src="' + sp[0] + '" alt="" width="80%">';
    if (document.getElementById('hinh')) document.getElementById('hinh').innerHTML = hinh;
    if (document.getElementById('ten')) document.getElementById('ten').innerHTML = sp[1];
    if (document.getElementById('gia')) document.getElementById('gia').innerHTML = sp[2];
}

function addCart() {
    let sp = JSON.parse(localStorage.getItem('sp'));
    if (!sp) return;
    let sl = Number(document.getElementById('so') ? document.getElementById('so').value : 1);
    let cart = localStorage.getItem('cart') ? JSON.parse(localStorage.getItem('cart')) : [];
    let arrSP = [sp[0], sp[1], sl, sp[2]];
    let flag = false;
    for (let i = 0; i < cart.length; i++) {
        if (sp[1] == cart[i][1]) {
            cart[i][2] += sl;
            flag = true;
            break;
        }        
    }
    if (!flag) {
        cart.push(arrSP);
    }
    localStorage.setItem('cart', JSON.stringify(cart));
    alert("Đã thêm " + sp[1] + " vào giỏ hàng!");
}

function loadCart() {
    let cart = localStorage.getItem('cart') ? JSON.parse(localStorage.getItem('cart')) : [];
    let row = '';
    let total = 0;
    
    if (cart.length === 0) {
        row = '<tr><td colspan="4" class="text-center text-muted py-4">Giỏ hàng của bạn đang trống! Hãy chọn mua đồng hồ bạn yêu thích.</td></tr>';
    } else {
        for (let i = 0; i < cart.length; i++) {
            let priceNum = parsePriceToNumber(cart[i][3]);
            let qty = Number(cart[i][2]) || 1;
            let thanhTien = qty * priceNum;
            total += thanhTien;
            row += '<tr>' +
                   '<td><img src="' + cart[i][0] + '" width="55px" style="border-radius:4px; object-fit:contain;" alt=""></td>' +
                   '<td><strong>' + cart[i][1] + '</strong></td>' +
                   '<td>' + qty + '</td>' +
                   '<td class="text-danger fw-bold">' + formatPriceVND(priceNum) + '</td>' +
                   '</tr>';
        }
    }
    
    if (document.getElementById('cart')) {
        document.getElementById('cart').innerHTML = row;
    }
    if (document.getElementById('total')) {
        document.getElementById('total').innerHTML = formatPriceVND(total);
    }
}

function cong() {
    let soInput = document.getElementById('so');
    if (soInput) {
        let sl = Number(soInput.value) || 1;
        sl++;
        soInput.value = sl;
    }
}

function tru() {
    let soInput = document.getElementById('so');
    if (soInput) {
        let sl = Number(soInput.value) || 1;
        if (sl > 1) {
            sl--;
        }
        soInput.value = sl;
    }
}

// Xử lý Đặt hàng & Tự động lưu Hóa đơn vào Cơ sở dữ liệu Quản trị Admin
function thanhtoan() {
    let nameEl = document.getElementById('name');
    let addrEl = document.getElementById('address');
    let phoneEl = document.getElementById('phone');
    let emailEl = document.getElementById('email');

    let name = nameEl ? nameEl.value.trim() : '';
    let address = addrEl ? addrEl.value.trim() : '';
    let phone = phoneEl ? phoneEl.value.trim() : '';
    let email = emailEl ? emailEl.value.trim() : '';

    if (!name) {
        alert("Vui lòng nhập Họ và tên người nhận!");
        if (nameEl) nameEl.focus();
        return;
    }
    if (!phone) {
        alert("Vui lòng nhập Số điện thoại liên hệ!");
        if (phoneEl) phoneEl.focus();
        return;
    }
    if (!address) {
        alert("Vui lòng nhập Địa chỉ giao hàng!");
        if (addrEl) addrEl.focus();
        return;
    }

    let cart = localStorage.getItem('cart') ? JSON.parse(localStorage.getItem('cart')) : [];
    if (!cart || cart.length === 0) {
        alert("Giỏ hàng của bạn đang trống! Vui lòng chọn sản phẩm vào giỏ hàng trước khi đặt.");
        return;
    }

    let items = [];
    let total = 0;
    cart.forEach(c => {
        let priceNum = parsePriceToNumber(c[3]);
        let qty = Number(c[2]) || 1;
        total += priceNum * qty;
        items.push({
            name: c[1],
            image: c[0],
            quantity: qty,
            price: priceNum
        });
    });

    let invoiceId = "HD-" + new Date().getFullYear() + "-" + String(Math.floor(100 + Math.random() * 900));
    let newInvoice = {
        id: invoiceId,
        customerName: name,
        customerPhone: phone,
        customerEmail: email,
        shippingAddress: address,
        paymentMethod: "Tiền mặt khi nhận hàng (COD)",
        paymentStatus: "pending",
        orderStatus: "pending",
        orderStatusText: "Chờ xác nhận",
        orderDate: new Date().toLocaleString("vi-VN", { hour12: false }),
        notes: "Đơn đặt trực tuyến từ website",
        items: items,
        subtotal: total,
        discount: 0,
        shippingFee: 0,
        total: total
    };

    // Đồng bộ hóa đơn vào LocalStorage của hệ thống Admin
    try {
        const STORAGE_KEY = "nghiepwatch_admin_db";
        let dbStr = localStorage.getItem(STORAGE_KEY);
        let db = dbStr ? JSON.parse(dbStr) : null;
        if (!db) {
            // Nếu chưa có, nạp mặc định từ admin-data nếu sẵn có
            if (window.AdminDB) {
                db = window.AdminDB.getDB();
            }
        }
        if (db) {
            db.invoices = db.invoices || [];
            db.invoices.unshift(newInvoice);
            localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
        }
    } catch (e) {
        console.error("Lỗi khi lưu đơn hàng sang hệ thống Admin:", e);
    }

    // Xóa giỏ hàng
    localStorage.removeItem('cart');
    if (document.getElementById('cart')) {
        document.getElementById('cart').innerHTML = '<tr><td colspan="4" class="text-center text-success py-4">Đơn hàng đã được đặt thành công!</td></tr>';
    }
    if (document.getElementById('total')) {
        document.getElementById('total').innerHTML = '0 VNĐ';
    }

    alert("🎉 ĐẶT HÀNG THÀNH CÔNG!\n\n" +
          "Mã hóa đơn: " + invoiceId + "\n" +
          "Khách hàng: " + name + "\n" +
          "Tổng thanh toán: " + formatPriceVND(total) + "\n\n" +
          "Hóa đơn đã được ghi nhận vào hệ thống Quản Trị (Admin) của NghiepWatch!");

    const isInsideCustomer = window.location.pathname.includes("/customer/");
    window.location.href = isInsideCustomer ? "Index.html" : "html/customer/Index.html";
}
