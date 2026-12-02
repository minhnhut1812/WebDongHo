// Tập hợp các hàm dùng chung để gọi backend, lưu token và đọc/ghi giỏ hàng.
const CustomerApi = (() => {
  const base = new URL("/api/", location.protocol === "file:" ? "http://localhost:8086" : location.href);
  base.port = "8086";
  const tokenKey = "nghiepwatch_customer_token";
  const compatTokenKey = "ACCESS_TOKEN";
  const money = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" });
  const cartKey = "nghiepwatch_customer_cart";
  const compatCartKey = "nw_cart";

  // Ưu tiên token của phiên hiện tại trước khi đọc token đã lưu lâu dài (đồng bộ cả 2 key).
  function token() {
    return sessionStorage.getItem(tokenKey)
      || localStorage.getItem(tokenKey)
      || sessionStorage.getItem(compatTokenKey)
      || localStorage.getItem(compatTokenKey);
  }

  // Xóa token cũ ở cả hai nơi. Tùy lựa chọn ghi nhớ, lưu token mới theo phiên hoặc lâu dài (đồng bộ cả 2 key).
  function saveToken(value, remember) {
    sessionStorage.removeItem(tokenKey);
    localStorage.removeItem(tokenKey);
    sessionStorage.removeItem(compatTokenKey);
    localStorage.removeItem(compatTokenKey);
    if (value) {
      const storage = remember ? localStorage : sessionStorage;
      storage.setItem(tokenKey, value);
      storage.setItem(compatTokenKey, value);
    }
  }

  // Gửi GET khi không có payload và POST JSON khi có payload. Gắn token nếu đã đăng nhập.
  async function request(path, payload, method = payload ? "POST" : "GET") {
    const headers = { Accept: "application/json" };
    if (token()) headers.Authorization = "Bearer " + token();
    if (payload) headers["Content-Type"] = "application/json";
    const response = await fetch(new URL(path, base), {
      method,
      headers,
      body: payload ? JSON.stringify(payload) : undefined,
      // Frontend thường chạy khác cổng backend. Gửi cookie
      // để Cart @SessionScope dùng chung phiên với /cart và /checkout.
      credentials: "include"
    });
    const result = await response.json().catch(() => null);
    // Giữ mã HTTP trên lỗi để trang gọi có thể xử lý riêng, ví dụ khi phiên hết hạn.
    if (!response.ok) {
      const error = new Error(result?.error || "Không thể hoàn tất yêu cầu.");
      error.status = response.status;
      throw error;
    }
    if (!result && response.status !== 201 && response.status !== 204) {
      throw new Error("Máy chủ không trả về dữ liệu.");
    }
    return result;
  }

  // Chuẩn hóa đường dẫn ảnh từ API theo vị trí trang. Dùng logo nếu thiếu ảnh hoặc tải ảnh lỗi.
  function productImage(product, image) {
    const fallback = "../../img/nghieplogo.png";
    image.alt = product.name;
    image.addEventListener("error", () => { image.src = fallback; }, { once: true });
    const source = product.imageUrl;
    image.src = !source ? fallback : source.startsWith("/img/") ? "../.." + source :
      source.startsWith("img/") ? "../../" + source :
      source.startsWith("/images/") ? "../../img/" + source.slice(8) : source;
    return image;
  }

  // Đọc giỏ dưới dạng đối tượng mã sản phẩm → số lượng. Đồng bộ đọc fallback từ nw_cart nếu có.
  function readCart() {
    try {
      const parsed = JSON.parse(localStorage.getItem(cartKey));
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        const normalized = Object.fromEntries(Object.entries(parsed)
          .map(([id, quantity]) => [id, Number(quantity)])
          .filter(([id, quantity]) => /^\d+$/.test(id) && Number(id) > 0 && Number.isInteger(quantity) && quantity > 0));
        if (Object.keys(normalized).length) return normalized;
      }
      const compat = JSON.parse(localStorage.getItem(compatCartKey));
      if (Array.isArray(compat) && compat.length) {
        const mapped = {};
        compat.forEach(item => {
          if (item && item.productId && item.quantity > 0) {
            mapped[item.productId] = (mapped[item.productId] || 0) + Number(item.quantity);
          }
        });
        return mapped;
      }
      return {};
    } catch {
      return {};
    }
  }

  // Chuyển giỏ hàng sang JSON để lưu qua lần tải lại trang (đồng bộ cả nghiepwatch_customer_cart và nw_cart).
  function writeCart(cart) {
    const clean = Object.fromEntries(Object.entries(cart && typeof cart === "object" ? cart : {})
      .map(([id, quantity]) => [id, Number(quantity)])
      .filter(([id, quantity]) => /^\d+$/.test(id) && Number(id) > 0 && Number.isInteger(quantity) && quantity > 0));
    localStorage.setItem(cartKey, JSON.stringify(clean));
    const list = Object.entries(clean)
      .filter(([, qty]) => Number(qty) > 0)
      .map(([productId, quantity]) => ({ productId: Number(productId), quantity: Number(quantity) }));
    if (list.length) localStorage.setItem(compatCartKey, JSON.stringify(list));
    else localStorage.removeItem(compatCartKey);
  }

  // Công khai các hàm dùng chung và hàm định dạng giá theo đơn vị tiền Việt Nam.
  return { request, productImage, readCart, writeCart, token, saveToken,
    formatPrice: price => money.format(price) };
})();
