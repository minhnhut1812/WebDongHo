// Hiển thị giỏ hàng, tự điền thông tin khách, hỗ trợ COD & Chuyển khoản và xác nhận thanh toán.
(() => {
  const rows = document.getElementById("cart");
  const total = document.getElementById("total");
  const status = document.getElementById("checkout-status");
  const form = document.getElementById("checkout-form");
  const submit = form.querySelector('button[type="submit"]');
  const receiptBox = document.getElementById("checkout-receipt");
  let items = {};

  function esc(value) {
    if (value == null) return "";
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // Cập nhật số lượng trong giỏ; giảm về 0 sẽ xóa sản phẩm.
  function updateQuantity(productId, quantity) {
    const cart = CustomerApi.readCart();
    if (quantity <= 0) delete cart[productId];
    else cart[productId] = quantity;
    CustomerApi.writeCart(cart);
    loadCart();
  }

  // Thêm một hàng gồm ảnh, tên, điều khiển số lượng, đơn giá và nút xóa.
  function addRow(product, quantity) {
    const row = rows.insertRow();
    const image = CustomerApi.productImage(product, new Image());
    image.width = 55;
    row.insertCell().append(image);
    row.insertCell().textContent = product.name;
    const quantityCell = row.insertCell();
    const quantityControl = document.createElement("div");
    quantityControl.className = "cart-quantity-control";

    const decrease = document.createElement("button");
    decrease.type = "button";
    decrease.className = "cart-quantity-button";
    decrease.textContent = "−";
    decrease.setAttribute("aria-label", "Giảm số lượng " + product.name);
    decrease.addEventListener("click", () => updateQuantity(product.id, Number(quantity) - 1));

    const quantityValue = document.createElement("span");
    quantityValue.className = "cart-quantity-value";
    quantityValue.textContent = quantity;
    quantityValue.setAttribute("aria-live", "polite");

    const increase = document.createElement("button");
    increase.type = "button";
    increase.className = "cart-quantity-button";
    increase.textContent = "+";
    increase.disabled = !Number.isInteger(product.quantity) || quantity >= product.quantity;
    increase.setAttribute("aria-label", "Tăng số lượng " + product.name);
    increase.addEventListener("click", () => updateQuantity(product.id, Number(quantity) + 1));

    quantityControl.append(decrease, quantityValue, increase);
    quantityCell.append(quantityControl);
    row.insertCell().textContent = CustomerApi.formatPrice(product.price);
    const remove = document.createElement("button");
    remove.type = "button";
    remove.textContent = "Xóa";
    remove.setAttribute("aria-label", "Xóa " + product.name);
    remove.addEventListener("click", () => {
      const cart = CustomerApi.readCart();
      delete cart[product.id];
      CustomerApi.writeCart(cart);
      loadCart();
    });
    row.insertCell().append(remove);
  }

  // Tự điền thông tin giao hàng từ tài khoản khách đã đăng nhập (nếu có).
  async function loadCheckoutInfo() {
    if (!CustomerApi.token()) return;
    try {
      const info = await CustomerApi.request("orders/checkout-info");
      const nameInput = document.getElementById("name");
      const phoneInput = document.getElementById("phone");
      const addressInput = document.getElementById("address");
      if (nameInput && !nameInput.value && info.fullName) nameInput.value = info.fullName;
      if (phoneInput && !phoneInput.value && info.phone) phoneInput.value = info.phone;
      if (addressInput && !addressInput.value && info.address) addressInput.value = info.address;
    } catch {
      // Bỏ qua nếu chưa đăng nhập hoặc chưa có thông tin lưu sẵn.
    }
  }

  // Hiển thị hóa đơn đặt hàng + thông tin chuyển khoản ngân hàng (nếu chọn BANKING).
  function renderReceipt(order) {
    if (!receiptBox) return;
    const needPay = order.paymentMethod === "BANKING" && !order.paid;
    const methodLabel = order.paymentMethod === "BANKING"
      ? "Chuyển khoản ngân hàng (BANKING)"
      : "Thanh toán khi nhận hàng (COD)";
    const statusLabel = order.paid ? "Đã thanh toán" : "Chờ thanh toán / xử lý";

    receiptBox.hidden = false;
    receiptBox.innerHTML = `
      <h2 class="h4 text-success mb-2">${order.paid ? "Thanh toán thành công!" : "Đặt hàng thành công!"}</h2>
      <p class="mb-2">
        Mã đơn <strong>#${esc(order.id)}</strong> · ${methodLabel} · Trạng thái: <strong>${statusLabel}</strong>
      </p>
      <p class="mb-3">
        Người nhận: <strong>${esc(order.customerName)}</strong> – ${esc(order.phone)}<br>
        Địa chỉ: ${esc(order.address)}
        ${order.note ? `<br>Ghi chú: ${esc(order.note)}` : ""}
      </p>
      <div class="mb-3">
        ${(order.lines || []).map(l => `
          <div class="d-flex justify-content-between py-1 border-bottom">
            <span>${esc(l.name)} × ${l.quantity}</span>
            <strong>${CustomerApi.formatPrice(l.subtotal)}</strong>
          </div>
        `).join("")}
      </div>
      <p class="fs-5 mb-3">Tổng tiền: <strong class="text-danger">${CustomerApi.formatPrice(order.totalAmount)}</strong></p>
      ${needPay && order.bankInfo ? `
        <div class="alert alert-info mb-3">
          <div>Chuyển khoản tới: <strong>${esc(order.bankInfo.bank)}</strong></div>
          <div>Số tài khoản: <strong>${esc(order.bankInfo.accountNo)}</strong> – ${esc(order.bankInfo.accountName)}</div>
          <div>Nội dung chuyển khoản: <strong>${esc(order.bankInfo.content)}</strong></div>
        </div>
        <button type="button" class="btn btn-success mb-3" id="btn-confirm-bank-pay">
          Tôi đã chuyển khoản – Xác nhận thanh toán
        </button>
      ` : ""}
      <div class="d-flex gap-2 flex-wrap">
        <a class="btn btn-outline-primary" href="watches.html">Tiếp tục mua sắm</a>
        <a class="btn btn-outline-secondary" href="UserDetail.html">Xem lịch sử đơn hàng</a>
      </div>
    `;

    const payBtn = document.getElementById("btn-confirm-bank-pay");
    if (payBtn) {
      payBtn.addEventListener("click", async () => {
        payBtn.disabled = true;
        try {
          const updated = await CustomerApi.request("orders/" + order.id + "/pay", {});
          renderReceipt(updated);
        } catch (err) {
          status.textContent = err.message;
          payBtn.disabled = false;
        }
      });
    }
    receiptBox.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  // Lấy thông tin mới nhất cho các sản phẩm trong giỏ, tính tổng tiền và kiểm tra tồn kho.
  async function loadCart() {
    submit.disabled = true;
    rows.replaceChildren();
    total.textContent = CustomerApi.formatPrice(0);
    items = CustomerApi.readCart();
    const entries = Object.entries(items);
    status.textContent = entries.length ? "Đang cập nhật giỏ hàng…" : "Giỏ hàng đang trống.";
    if (!entries.length) return;
    try {
      const cart = await Promise.all(entries.map(async ([id, quantity]) => {
        try {
          return { product: await CustomerApi.request("products/" + id), quantity };
        } catch (error) {
          if (error.status !== 404) throw error;
          return { product: { id, name: "Sản phẩm không còn bán" }, quantity };
        }
      }));
      let sum = 0;
      let unavailable = false;
      for (const { product, quantity } of cart) {
        addRow(product, quantity);
        sum += (product.price || 0) * quantity;
        unavailable ||= !Number.isInteger(quantity) || quantity < 1 || !(quantity <= product.quantity);
      }
      total.textContent = CustomerApi.formatPrice(sum);
      status.textContent = unavailable ? "Hãy xóa các sản phẩm không còn đủ số lượng trong giỏ." : "";
      submit.disabled = unavailable;
    } catch {
      status.textContent = "Không cập nhật được giỏ hàng. Vui lòng tải lại trang.";
    }
  }

  // Yêu cầu đăng nhập, sau đó gửi thông tin giao hàng (COD hoặc BANKING) và giỏ hàng qua API đặt hàng.
  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (submit.disabled) return;
    if (!CustomerApi.token()) {
      location.href = "login.html?checkout=1";
      return;
    }
    submit.disabled = true;
    const removeButtons = rows.querySelectorAll("button");
    removeButtons.forEach(button => { button.disabled = true; });
    const data = new FormData(form);
    const paymentMethod = data.get("paymentMethod") || "COD";
    const note = (data.get("note") || "").trim();
    try {
      const receipt = await CustomerApi.request("orders", {
        shipping: {
          customerName: data.get("name").trim(),
          phone: data.get("phone").trim(),
          address: data.get("address").trim(),
          note,
          paymentMethod
        },
        items
      });
      CustomerApi.writeCart({});
      rows.replaceChildren();
      total.textContent = CustomerApi.formatPrice(receipt.total);
      status.textContent = "Đặt hàng thành công. Mã đơn #" + receipt.id + ".";
      form.reset();
      try {
        const detail = await CustomerApi.request("orders/" + receipt.id);
        renderReceipt(detail);
      } catch {
        // Giữ thông báo thành công nếu không tải được chi tiết hóa đơn.
      }
    } catch (error) {
      if (error.status === 401) {
        CustomerApi.saveToken(null);
        location.href = "login.html?checkout=1";
        return;
      }
      status.textContent = error.message;
      submit.disabled = false;
      removeButtons.forEach(button => { button.disabled = false; });
    }
  });

  loadCart();
  loadCheckoutInfo();
})();
