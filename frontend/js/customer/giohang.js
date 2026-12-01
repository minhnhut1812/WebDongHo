// Hiển thị giỏ hàng và xử lý đặt hàng trên trang thanh toán.
(() => {
  const rows = document.getElementById("cart");
  const total = document.getElementById("total");
  const status = document.getElementById("checkout-status");
  const form = document.getElementById("checkout-form");
  const submit = form.querySelector('button[type="submit"]');
  let items = {};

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
    // Xóa sản phẩm khỏi giỏ lưu trong trình duyệt rồi tải lại bảng và tổng tiền.
    remove.addEventListener("click", () => {
      const cart = CustomerApi.readCart();
      delete cart[product.id];
      CustomerApi.writeCart(cart);
      loadCart();
    });
    row.insertCell().append(remove);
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
      // Tra cứu các sản phẩm song song. Với mã đã bị xóa, vẫn hiển thị một hàng để khách xóa khỏi giỏ.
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

  // Yêu cầu đăng nhập, sau đó gửi thông tin giao hàng COD và giỏ hàng qua API đặt hàng.
  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (submit.disabled) return;
    if (!CustomerApi.token()) {
      location.href = "login.html?checkout=1";
      return;
    }
    // Khóa nút đặt hàng và nút xóa trong lúc gửi để tránh thao tác lặp.
    submit.disabled = true;
    const removeButtons = rows.querySelectorAll("button");
    removeButtons.forEach(button => { button.disabled = true; });
    const data = new FormData(form);
    try {
      const receipt = await CustomerApi.request("orders", {
        shipping: {
          customerName: data.get("name").trim(),
          phone: data.get("phone").trim(),
          address: data.get("address").trim(),
          paymentMethod: "COD"
        },
        items
      });
      // Xóa giỏ sau khi máy chủ xác nhận đơn, rồi hiển thị tổng tiền và mã đơn.
      CustomerApi.writeCart({});
      rows.replaceChildren();
      total.textContent = CustomerApi.formatPrice(receipt.total);
      status.textContent = "Đặt hàng thành công. Mã đơn #" + receipt.id + ".";
      form.reset();
    } catch (error) {
      // Nếu phiên đã hết hạn, xóa token và đưa khách về trang đăng nhập.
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
})();
