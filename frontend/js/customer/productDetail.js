// Nạp thông tin sản phẩm và xử lý số lượng, thêm vào giỏ và mua ngay.
(() => {
  const name = document.getElementById("product-name");
  const stock = document.getElementById("product-stock");
  const quantity = document.getElementById("so");
  const addButton = document.getElementById("btnthem");
  const buyButton = document.getElementById("btnmua");
  const status = document.getElementById("product-status");
  let product;

  // Tăng số lượng đã chọn tới giới hạn tồn kho. Nút trong HTML gọi hàm qua window.
  window.cong = () => {
    if (product && Number(quantity.value) < product.quantity) quantity.value++;
  };
  // Giảm số lượng đã chọn, tối thiểu là một sản phẩm.
  window.tru = () => {
    if (Number(quantity.value) > 1) quantity.value--;
  };

  // Cộng số lượng đã chọn vào giỏ hiện tại. Chỉ lưu nếu tổng mới nằm trong tồn kho.
  function addToCart() {
    if (!product || !Number.isInteger(Number(product.id))) {
      status.textContent = "Chưa tải được sản phẩm. Vui lòng tải lại trang.";
      return false;
    }
    const amount = Number(quantity.value);
    const cart = CustomerApi.readCart();
    const total = Number(cart[product.id] || 0) + amount;
    if (!Number.isInteger(amount) || amount < 1) {
      status.textContent = "Vui lòng chọn số lượng hợp lệ.";
      return false;
    }
    if (total > Number(product.quantity)) {
      status.textContent = "Số lượng trong giỏ vượt quá tồn kho.";
      return false;
    }
    try {
      cart[product.id] = total;
      CustomerApi.writeCart(cart);
      const savedCart = CustomerApi.readCart();
      const savedQuantity = Number(savedCart[product.id] || 0);
      if (savedQuantity !== total) throw new Error("Cart was not saved");
      const cartQuantity = Object.values(savedCart).reduce((sum, itemQuantity) => sum + Number(itemQuantity || 0), 0);
      status.textContent = `Đã thêm sản phẩm vào giỏ hàng.\nSản phẩm này hiện có ${savedQuantity} trong giỏ hàng.\nTổng số lượng trong giỏ hàng: ${cartQuantity}.`;
      return true;
    } catch {
      status.textContent = "Không lưu được giỏ hàng trên trình duyệt. Vui lòng thử lại.";
      return false;
    }
  }

  addButton.addEventListener("click", addToCart);
  // Chuyển đến thanh toán sau khi thêm vào giỏ thành công.
  buyButton.addEventListener("click", () => {
    if (addToCart()) location.href = "checkout.html";
  });

  // Đọc mã sản phẩm từ URL, gọi API rồi cập nhật thông tin và trạng thái các nút mua.
  async function loadProduct() {
    const id = new URLSearchParams(location.search).get("id");
    if (!id || !/^\d+$/.test(id)) {
      status.textContent = "Hãy chọn sản phẩm từ danh sách đồng hồ.";
      return;
    }
    try {
      product = await CustomerApi.request("products/" + id);
      if (typeof NWTrack !== "undefined") NWTrack.view(product.id);
      name.textContent = product.name;
      document.getElementById("product-brand").textContent = product.categoryName;
      document.getElementById("product-price").textContent = CustomerApi.formatPrice(product.price);
      document.getElementById("product-describe").textContent = product.description;
      CustomerApi.productImage(product, document.getElementById("product-image"));
      stock.textContent = product.quantity ? product.quantity + " sản phẩm có sẵn" : "Hết hàng";
      addButton.disabled = buyButton.disabled = product.quantity < 1;
    } catch {
      status.textContent = "Không tải được thông tin sản phẩm.";
    }
  }

  loadProduct();
})();
