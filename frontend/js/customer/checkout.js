// Trang thanh toán. Giỏ hàng lưu trong localStorage (key nw_cart), server tự kiểm tra lại giá và tồn kho.
(function () {
  const API = window.NW_API_BASE || "http://localhost:8086/api";
  const CART_KEY = "nw_cart";
  const BAO_CART_KEY = "nghiepwatch_customer_cart";
  const $ = (id) => document.getElementById(id);
  const vnd = (n) => Number(n || 0).toLocaleString("vi-VN") + " ₫";
  function esc(s) {
    if (s == null) return "";
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  const token = () =>
    sessionStorage.getItem("nghiepwatch_customer_token")
    || localStorage.getItem("nghiepwatch_customer_token")
    || sessionStorage.getItem("ACCESS_TOKEN")
    || localStorage.getItem("ACCESS_TOKEN")
    || "";

  function readCart() {
    try {
      const mapText = localStorage.getItem(BAO_CART_KEY);
      if (mapText) {
        const parsed = JSON.parse(mapText);
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
          const entries = Object.entries(parsed)
            .filter(([, q]) => Number(q) > 0)
            .map(([id, q]) => ({ productId: Number(id), quantity: Number(q) }));
          if (entries.length) return entries;
        }
      }
      const text = localStorage.getItem(CART_KEY);
      return text ? JSON.parse(text) : [];
    } catch {
      return [];
    }
  }

  async function api(path, opts = {}) {
    opts.headers = { "Content-Type": "application/json", Authorization: "Bearer " + token() };
    const res = await fetch(API + path, opts);
    const data = await res.json().catch(() => ({}));
    if (res.status === 401 || res.status === 403) { const e = new Error("Vui lòng đăng nhập tài khoản khách hàng để đặt hàng"); e.auth = true; throw e; }
    if (!res.ok) throw new Error(data.error || "Có lỗi xảy ra (" + res.status + ")");
    return data;
  }

  // items gửi lên dạng { maSanPham: soLuong }
  function items() {
    const result = {};
    readCart().forEach((c) => { result[c.productId] = (result[c.productId] || 0) + c.quantity; });
    return result;
  }
  let preview = null;

  function show(step) {
    ["step-form", "step-result"].forEach((s) => $(s).classList.toggle("hide", s !== step));
  }
  function msg(text, ok) {
    const el = $("msg");
    el.className = "alert " + (ok ? "alert-success" : "alert-danger");
    el.textContent = text;
    el.classList.toggle("hide", !text);
  }

  // xem đơn hàng + kiểm tra tồn kho
  async function loadPreview() {
    if (!readCart().length) { $("lines").innerHTML = '<p class="text-muted">Giỏ hàng trống. <a href="index.html">Tiếp tục mua sắm</a></p>'; $("btnOrder").disabled = true; return; }
    preview = await api("/orders/preview", { method: "POST", body: JSON.stringify({ items: items() }) });
    $("lines").innerHTML = preview.lines.map((l) => `
      <div class="co-line ${l.ok ? "" : "bad"}">
        <img src="${esc(l.imageUrl || "")}" alt="">
        <div class="grow"><b>${esc(l.name)}</b><div class="text-muted">${vnd(l.unitPrice)} × ${l.quantity}</div>
          ${l.ok ? "" : `<div class="co-err">${esc(l.error)}</div>`}</div>
        <b>${vnd(l.subtotal)}</b>
      </div>`).join("");
    $("total").textContent = vnd(preview.total);
    $("btnOrder").disabled = !preview.canOrder;
    if (!preview.canOrder) msg("Một số sản phẩm không đủ hàng, vui lòng điều chỉnh giỏ hàng.", false);
  }

  async function loadInfo() {
    try {
      const i = await api("/orders/checkout-info");
      if (!$("name").value) $("name").value = i.fullName || "";
      if (!$("phone").value) $("phone").value = i.phone || "";
      if (!$("address").value) $("address").value = i.address || "";
    } catch (e) { if (e.auth) msg(e.message, false); }
  }

  // kiểm tra thông tin giao hàng
  function validate() {
    const name = $("name").value.trim(), phone = $("phone").value.trim(), address = $("address").value.trim();
    if (!name) return "Vui lòng nhập họ tên";
    if (!/^0\d{9}$/.test(phone)) return "Số điện thoại gồm 10 chữ số, bắt đầu bằng 0";
    if (!address) return "Vui lòng nhập địa chỉ giao hàng";
    return null;
  }
  const method = () => document.querySelector('input[name="pm"]:checked').value;

  // bấm xác nhận đặt hàng
  async function placeOrder() {
    msg("");
    const err = validate();
    if (err) return msg(err, false);
    $("btnOrder").disabled = true;
    try {
      const receipt = await api("/orders", { method: "POST", body: JSON.stringify({
        shipping: { customerName: $("name").value.trim(), phone: $("phone").value.trim(),
          address: $("address").value.trim(), note: $("note").value.trim(), paymentMethod: method() },
        items: items() }) });
      const order = await api("/orders/" + receipt.id);
      localStorage.removeItem(CART_KEY);
      localStorage.removeItem(BAO_CART_KEY);
      renderResult(order);
    } catch (e) { msg(e.message, false); $("btnOrder").disabled = false; if (!e.auth) loadPreview().catch(() => {}); }
  }

  // hiện kết quả, nếu chuyển khoản thì cho bấm thanh toán
  function renderResult(o) {
    show("step-result");
    const needPay = o.paymentMethod === "BANKING" && !o.paid;
    $("result").innerHTML = `
      <h4 class="text-success">${o.paid ? "Thanh toán thành công!" : "Đặt hàng thành công!"}</h4>
      <p>Mã đơn <b>#${o.id}</b> · ${o.paymentMethod === "COD" ? "Thanh toán khi nhận hàng (COD)" : "Chuyển khoản ngân hàng"} · Trạng thái: <b>${o.paid ? "Đã thanh toán" : "Chờ thanh toán/xử lý"}</b></p>
      <p>Người nhận: ${esc(o.customerName)} – ${esc(o.phone)}<br>Địa chỉ: ${esc(o.address)}</p>
      ${o.lines.map((l) => `<div class="co-line"><img src="${esc(l.imageUrl || "")}" alt=""><div class="grow">${esc(l.name)} × ${l.quantity}</div><b>${vnd(l.subtotal)}</b></div>`).join("")}
      <p class="mt-3">Tổng tiền: <span class="co-total">${vnd(o.totalAmount)}</span></p>
      ${needPay && o.bankInfo ? `<div class="bank-box">Chuyển khoản tới <b>${esc(o.bankInfo.bank)}</b><br>STK: <b>${esc(o.bankInfo.accountNo)}</b> – ${esc(o.bankInfo.accountName)}<br>Nội dung: <b>${esc(o.bankInfo.content)}</b></div>
        <button class="btn btn-success" id="btnPay">Tôi đã chuyển khoản – Xác nhận thanh toán</button>` : ""}
      <div class="mt-3"><a class="btn btn-outline-primary" href="index.html">Tiếp tục mua sắm</a></div>`;
    const b = $("btnPay");
    if (b) b.onclick = async () => {
      b.disabled = true;
      try { renderResult(await api("/orders/" + o.id + "/pay", { method: "POST" })); }
      catch (e) { alert(e.message); b.disabled = false; }
    };
  }

  document.addEventListener("DOMContentLoaded", async () => {
    document.querySelectorAll('input[name="pm"]').forEach((r) => r.addEventListener("change", () =>
      document.querySelectorAll(".pay-opt").forEach((l) => l.classList.toggle("active", l.querySelector("input").checked))));
    $("btnOrder").onclick = placeOrder;
    try { await loadPreview(); await loadInfo(); } catch (e) { msg(e.message, false); $("btnOrder").disabled = true; }
  });
})();
