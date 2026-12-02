const BACKEND_URL = "http://localhost:8090/api";
const urlParams = new URLSearchParams(window.location.search);

const id = urlParams.get("id");
const brand = urlParams.get("brand");
const type = urlParams.get("type");
const segment = urlParams.get("segment");
const image = urlParams.get("image");
const name = urlParams.get("name");
const price = urlParams.get("price");
const describe = urlParams.get("describe");

const productImage = document.getElementById("product-image");
const productName = document.getElementById("product-name");
const productBrand = document.getElementById("product-brand");
const productType = document.getElementById("product-type");
const productSegment = document.getElementById("product-segment");
const productPrice = document.getElementById("product-price");
const productDescribe = document.getElementById("product-describe");
const giaHeader = document.getElementById("gia");

function renderProductDetails(data) {
    if (productImage && data.image) productImage.src = data.image;
    if (productName && data.name) productName.innerText = data.name;
    if (productBrand && data.brand) productBrand.innerText = data.brand;
    if (productPrice && data.priceText) productPrice.innerText = data.priceText;
    if (giaHeader && data.priceText) giaHeader.innerText = data.priceText;
    if (productDescribe && data.describe) productDescribe.innerText = data.describe;
    if (productType && data.type) productType.innerText = data.type;
    if (productSegment && data.segment) productSegment.innerText = data.segment;

    // Lưu sản phẩm hiện tại vào localStorage để nút Thêm vào giỏ hàng hoạt động
    if (data.name && data.numericPrice !== undefined) {
        localStorage.setItem("sp", JSON.stringify([data.image || "../../img/dongho1.jpg", data.name, Number(data.numericPrice)]));
    }
}

async function initProductDetail() {
    if (name && price) {
        const numeric = Number(String(price).replace(/[^\d]/g, "")) || 0;
        renderProductDetails({
            image,
            name,
            brand,
            priceText: price,
            numericPrice: numeric,
            describe,
            type,
            segment
        });
        return;
    }

    if (id) {
        try {
            const res = await fetch(`${BACKEND_URL}/products/${encodeURIComponent(id)}`);
            if (!res.ok) throw new Error("Không tải được sản phẩm");
            const p = await res.json();
            const formattedPrice = Number(p.price || 0).toLocaleString("vi-VN") + " VNĐ";
            renderProductDetails({
                image: p.imageUrl || "../../img/dongho1.jpg",
                name: p.name,
                brand: p.categoryName || "NghiepWatch",
                priceText: formattedPrice,
                numericPrice: Number(p.price || 0),
                describe: p.description || "Chưa có mô tả chi tiết cho sản phẩm này."
            });
        } catch (err) {
            console.error("Lỗi load chi tiết sản phẩm:", err);
            if (productName) productName.innerText = "Không tìm thấy sản phẩm (#" + id + ")";
        }
    }
}

initProductDetail();

// Wire nút Thêm vào giỏ hàng
const btnThem = document.getElementById("btnthem");
if (btnThem) {
    btnThem.addEventListener("click", function () {
        addCart();
        alert("Đã thêm sản phẩm vào giỏ hàng!");
    });
}

// hàm tính tiền
function addCart() {
    let sp = JSON.parse(localStorage.getItem('sp'));
    if (!sp) return;
    let sl = Number(document.getElementById('so').value) || 1;
    let cart = localStorage.getItem('cart') ? JSON.parse(localStorage.getItem('cart')) : [];
    let arrSP = [sp[0], sp[1], sl, sp[2]];
    let flag = false;
    for (let i = 0; i < cart.length; i++) {
        if (sp[1] == cart[i][1]) {
            cart[i][2] += sl;
            flag = true;
        }
    }
    if (!flag) {
        cart.push(arrSP);
    }
    localStorage.setItem('cart', JSON.stringify(cart));
}

function loadCart() {
    let cart = localStorage.getItem('cart') ? JSON.parse(localStorage.getItem('cart')) : [];
    let row = '';
    let total = 0;
    let thanhTien;
    for (let i = 0; i < cart.length; i++) {
        thanhTien = Number(cart[i][2]) * Number(cart[i][3]);
        row += '<tr><td><img src = "' + cart[i][0] + '" width = "50px"></td><td>' + cart[i][1] + '</td><td>' + cart[i][2] + '</td><td>' + cart[i][3] + '</td></tr>';
        total += thanhTien;
    }
    const cartEl = document.getElementById('cart');
    const totalEl = document.getElementById('total');
    if (cartEl) cartEl.innerHTML = row;
    if (totalEl) totalEl.innerHTML = total;
}

function cong() {
    let sl = Number(document.getElementById('so').value);
    sl++;
    document.getElementById('so').value = sl;
}

function tru() {
    let sl = Number(document.getElementById('so').value);
    if (sl > 1) {
        sl--;
    }
    document.getElementById('so').value = sl;
}
