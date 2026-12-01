// Tập hợp các hàm dùng chung để gọi backend, lưu token và đọc/ghi giỏ hàng.
const CustomerApi = (() => {
  const base = new URL("/api/", location.protocol === "file:" ? "http://localhost:8090" : location.href);
  base.port = "8090";
  const tokenKey = "nghiepwatch_customer_token";
  const money = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" });
  const cartKey = "nghiepwatch_customer_cart";

  // Ưu tiên token của phiên hiện tại trước khi đọc token đã lưu lâu dài.
  function token() {
    return sessionStorage.getItem(tokenKey) || localStorage.getItem(tokenKey);
  }

  // Xóa token cũ ở cả hai nơi. Tùy lựa chọn ghi nhớ, lưu token mới theo phiên hoặc lâu dài.
  function saveToken(value, remember) {
    sessionStorage.removeItem(tokenKey);
    localStorage.removeItem(tokenKey);
    if (value) (remember ? localStorage : sessionStorage).setItem(tokenKey, value);
  }

  // Gửi GET khi không có payload và POST JSON khi có payload. Gắn token nếu đã đăng nhập.
  async function request(path, payload) {
    const headers = { Accept: "application/json" };
    if (token()) headers.Authorization = "Bearer " + token();
    if (payload) headers["Content-Type"] = "application/json";
    const response = await fetch(new URL(path, base), {
      method: payload ? "POST" : "GET",
      headers,
      body: payload && JSON.stringify(payload),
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

  // Đọc giỏ dưới dạng đối tượng mã sản phẩm → số lượng. Trả về giỏ rỗng nếu dữ liệu lỗi.
  function readCart() {
    try {
      return JSON.parse(localStorage.getItem(cartKey)) || {};
    } catch {
      return {};
    }
  }

  // Chuyển giỏ hàng sang JSON để lưu qua lần tải lại trang.
  function writeCart(cart) {
    localStorage.setItem(cartKey, JSON.stringify(cart));
  }

  // Công khai các hàm dùng chung và hàm định dạng giá theo đơn vị tiền Việt Nam.
  return { request, productImage, readCart, writeCart, token, saveToken,
    formatPrice: price => money.format(price) };
})();
