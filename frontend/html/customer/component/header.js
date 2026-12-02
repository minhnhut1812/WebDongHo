(() => {
  const template = document.createElement("template");
  template.innerHTML = `<header id="nav">
    <div class="logo">
        <img src="../../img/logo-re.png" alt="" id="logo2">
    </div>
    <div class="menu">

        <ul>
            <li>
                <a href="index.html">
                    <span></span>
                    <span></span>
                    <span></span>
                    <span></span>
                    Trang chủ</a>
            </li>
            <li>
                <a href="watches.html">
                    <span></span>
                    <span></span>
                    <span></span>
                    <span></span>
                    Đồng hồ</a>
            </li>
            <li>
                <a href="DanhChoBan.html">
                    <span></span>
                    <span></span>
                    <span></span>
                    <span></span>
                    Dành cho bạn</a>
            </li>
            <li>
                <a href="about.html">
                    <span></span>
                    <span></span>
                    <span></span>
                    <span></span>
                    Giới thiệu </a>
            </li>
            <li>
                <a href="contact.html">
                    <span></span>
                    <span></span>
                    <span></span>
                    <span></span>
                    Liên hệ </a>
            </li>
        </ul>
    </div>
    <div class="timkiem">
        <input placeholder="Search" type="text" />
        <span class="uil uil-search"> <i class="fa fa-search"></i></span>

    </div>
    <div class="giohang">
        <a href="checkout.html" aria-label="Mở giỏ hàng"><i class="fa fa-cart-plus" aria-hidden="true"></i></a> <br>
        <a href="checkout.html">Giỏ hàng</a>
    </div>
    <div class="login">
        <i class="fa fa-user-circle"></i><br>
        <a href="login.html">Đăng nhập| </a>
        <a href="register.html">Đăng ký</a>
        <br>
        </div>

</header>`;
  document.currentScript.replaceWith(template.content);
})();
