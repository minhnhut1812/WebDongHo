// Điều khiển bộ lọc và danh sách trên trang Đồng hồ.
(() => {
  const list = document.getElementById("list");
  const count = document.getElementById("count");
  const form = document.querySelector(".filter");
  const category = document.getElementById("type");
  const keyword = document.getElementById("product-keyword");
  const status = document.getElementById("catalog-status");
  const more = document.getElementById("catalog-more");
  let latestRequest = 0;
  let nextPage = 0;
  let filters;

  // Đọc bộ lọc hiện tại, xóa kết quả cũ và tải lại từ trang đầu với 24 sản phẩm mỗi trang.
  function resetProducts() {
    const kw = keyword.value.trim();
    filters = new URLSearchParams({ size: 24 });
    if (category.value) filters.set("categoryId", category.value);
    if (kw) {
      filters.set("keyword", kw);
      if (typeof NWTrack !== "undefined") NWTrack.search(kw);
    }

    const headerSearchInput = document.getElementById("header-search-input");
    if (headerSearchInput && headerSearchInput.value.trim() !== kw) {
      headerSearchInput.value = kw;
    }

    const urlParams = new URLSearchParams();
    if (kw) urlParams.set("keyword", kw);
    if (category.value) urlParams.set("categoryId", category.value);
    const nextUrl = urlParams.toString() ? ("?" + urlParams.toString()) : window.location.pathname;
    try {
      window.history.replaceState(null, "", nextUrl);
    } catch {}

    nextPage = 0;
    more.hidden = true;
    list.replaceChildren();
    count.textContent = "0";
    loadProducts();
  }

  // Tải một trang và nối thẻ sản phẩm vào danh sách. Chỉ tăng số trang khi tải thành công.
  async function loadProducts() {
    const requestId = ++latestRequest;
    const page = nextPage;
    const params = new URLSearchParams(filters);
    params.set("page", page);
    more.disabled = true;
    more.textContent = "Đang tải…";
    status.textContent = "Đang tải sản phẩm…";
    try {
      const result = await CustomerApi.request("products?" + params);
      // Bỏ qua phản hồi cũ nếu người dùng đã đổi bộ lọc khi yêu cầu còn đang chạy.
      if (requestId !== latestRequest) return;
      const products = result.content;
      const cards = document.createDocumentFragment();
      // Tạo thẻ có ảnh, tên, giá và liên kết sang trang chi tiết theo mã sản phẩm.
      products.forEach(product => {
        const link = document.createElement("a");
        link.className = "item";
        link.href = "product-details.html?id=" + product.id;
        const name = document.createElement("div");
        name.className = "title";
        name.textContent = product.name;
        const price = document.createElement("div");
        price.className = "price";
        price.textContent = CustomerApi.formatPrice(product.price);
        link.append(CustomerApi.productImage(product, new Image()), name, price);
        cards.append(link);
      });
      list.append(cards);
      nextPage = page + 1;
      count.textContent = result.totalElements ?? list.children.length;
      status.textContent = list.children.length ? "" : "Không tìm thấy sản phẩm.";
      more.hidden = result.last || products.length === 0;
      more.textContent = "Xem thêm";
    } catch {
      if (requestId !== latestRequest) return;
      status.textContent = "Không tải được sản phẩm. Vui lòng thử lại.";
      more.hidden = false;
      more.textContent = "Thử lại";
    } finally {
      if (requestId === latestRequest) more.disabled = false;
    }
  }

  // Chặn gửi biểu mẫu mặc định để lọc ngay tại trang.
  form.addEventListener("submit", event => {
    event.preventDefault();
    resetProducts();
  });
  // Đổi danh mục sẽ tải lại trang đầu. Xem thêm hoặc Thử lại sẽ gọi trang đang chờ.
  category.addEventListener("change", resetProducts);
  more.addEventListener("click", loadProducts);

  // Khôi phục từ khóa / danh mục từ URL nếu chuyển từ thanh tìm kiếm trên header
  const initialParams = new URLSearchParams(window.location.search);
  const initialKeyword = initialParams.get("keyword");
  const initialCategoryId = initialParams.get("categoryId");
  if (initialKeyword) {
    keyword.value = initialKeyword.trim();
  }

  // Nạp danh mục vào ô chọn. Vô hiệu hóa ô chọn nếu API danh mục gặp lỗi.
  CustomerApi.request("categories").then(categories => {
    categories.forEach(item => category.add(new Option(item.name, item.id)));
    if (initialCategoryId) {
      category.value = initialCategoryId;
      resetProducts();
    }
  }).catch(() => {
    category.disabled = true;
    category.options[0].textContent = "Không tải được danh mục";
  });
  resetProducts();
})();
