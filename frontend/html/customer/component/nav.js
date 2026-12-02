(() => {
  const template = document.createElement("template");
  template.innerHTML = `<nav>
    <div class="navbar">

        <div class="offcanvas offcanvas-start" id="customer-menu">
            <div class="offcanvas-header">
                <h3 class="offcanvas-title">MENU</h3>
                <button type="button" class="btn-close" data-bs-dismiss="offcanvas"></button>
            </div>
            <div class="offcanvas-body">
                <div class="list-group">
                    <a href="index.html" class="list-group-item list-group-item-action">Trang chủ</a>
                    <a href="watches.html" class="list-group-item list-group-item-action">Đồng hồ</a>
                    <a href="DanhChoBan.html" class="list-group-item list-group-item-action">Dành cho bạn</a>

                    <a href="about.html" class="list-group-item list-group-item-action">Giới
                        thiệu</a>
                    <a href="contact.html" class="list-group-item list-group-item-action">Liên hệ</a>
                    <a href="sitemap.html" class="list-group-item list-group-item-action">Sitemap</a>
                    </div>

            </div>
        </div>

        <div class="container-fluid mt-3">
            <button class="btn btn-light" type="button" data-bs-toggle="offcanvas" data-bs-target="#customer-menu">
                <i class='fas fa-th'></i>
            </button>
        </div>
    </div>
</nav>`;
  document.currentScript.replaceWith(template.content);
})();
