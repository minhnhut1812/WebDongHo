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
        <input placeholder="Tìm đồng hồ..." type="search" aria-label="Tìm kiếm đồng hồ" />
        <span class="uil uil-search"><i class="fa fa-search" aria-hidden="true"></i></span>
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
  document.currentScript.replaceWith(template.content);
})();
