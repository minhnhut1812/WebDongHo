(() => {
  const template = document.createElement("template");
  template.innerHTML = `<header id="nav">
    <div class="logo">
        <a href="index.html" aria-label="NghiepWatch Trang chủ">
            <img src="../../img/logo-re.png" alt="NghiepWatch" id="logo2">
        </a>
    </div>
    <div class="menu">
        <ul>
            <li><a href="index.html">Trang chủ</a></li>
            <li><a href="watches.html">Đồng hồ</a></li>
            <li><a href="DanhChoBan.html">Dành cho bạn</a></li>
            <li><a href="about.html">Giới thiệu</a></li>
        </ul>
    </div>
    <div class="timkiem">
        <input id="header-search-input" placeholder="Tìm đồng hồ..." type="search" aria-label="Tìm kiếm đồng hồ" />
        <span class="uil uil-search" id="header-search-btn" role="button" tabindex="0" aria-label="Tìm kiếm"><i class="fa fa-search" aria-hidden="true"></i></span>
    </div>
    <div class="giohang">
        <a href="checkout.html" aria-label="Mở giỏ hàng">
            <i class="fa fa-shopping-cart" aria-hidden="true"></i>
            <span>Giỏ hàng</span>
        </a>
    </div>
    <div class="login">
        <div class="nw-auth-guest">
            <a class="nw-auth-link" href="login.html">Đăng nhập</a>
            <a class="nw-auth-cta" href="register.html">Đăng ký</a>
        </div>
    </div>
</header>`;

  const input = template.content.querySelector("#header-search-input");
  const btn = template.content.querySelector("#header-search-btn");
  const initialKeyword = new URLSearchParams(window.location.search).get("keyword");
  if (input && initialKeyword) {
    input.value = initialKeyword;
  }

  function runHeaderSearch() {
    const q = input ? input.value.trim() : "";
    const catalogInput = document.getElementById("product-keyword");
    const catalogForm = document.querySelector("form.filter");
    if (catalogInput && catalogForm) {
      catalogInput.value = q;
      catalogForm.dispatchEvent(new Event("submit", { cancelable: true }));
      return;
    }
    const target = q ? ("watches.html?keyword=" + encodeURIComponent(q)) : "watches.html";
    window.location.href = target;
  }

  if (input) {
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        runHeaderSearch();
      }
    });
  }
  if (btn) {
    btn.addEventListener("click", runHeaderSearch);
    btn.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        runHeaderSearch();
      }
    });
  }

  document.currentScript.replaceWith(template.content);
})();
