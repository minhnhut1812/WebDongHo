(() => {
  const template = document.createElement("template");
  template.innerHTML = `<footer class="customer-footer">
    <div class="logo">
        <img src="../../img/nghieplogo.png" alt="" srcset="" width="80%">

    </div>
    <div class="TC"><a href="index.html"><b>TRANG CHỦ</b></a>
        <br>
        <br>
        <br>
        <br>
        <b>Phương thức thanh toán:</b><br>
        <span>
            <img src="../../img/vietinbank-removebg-preview.png" alt="">
            <img src="../../img/agribank-removebg-preview.png" alt="">

            <img src="../../img/MBBank-removebg-preview.png" alt="">
            <img src="../../img/BIDN-removebg-preview.png" srcset="">
            <img src="../../img/vietcombank-removebg-preview.png" alt="">
        </span>
    </div>
    <div class="DH"><b><a href="watches.html">ĐỒNG HỒ</a></b><br>
        <a href="watches.html"> Đồng hồ thông minh</a><br>
        <a href="watches.html">Đồng hồ cơ</a>  <br>
          <a href="watches.html">Đồng hồ điện tử</a>
    </div>
    <div class="GT"><a href="about.html"><b>GIỚI THIỆU</b></a><br>
        <a href="#">Giới thiệu NGHIEP WATCH</a>
        <br><a href="#">Giới thiệu thành viên</a>
    </div>
    <div class="LH"><a href="contact.html"><b>LIÊN HỆ</b></a>
        <p>Hotline tư vấn:
            0300111122</p>
        <p>Email: nghiepwatch.com</p>
        <p>
            Địa chỉ: 12 Nguyễn Văn Bảo, Phường 4, Gò Vấp, TPHCM.
        </p>
        <ul class="nav">
            <li><a href="#"><i class="fa fa-facebook"></i></a></li>
            <li><a href="#"><i class="fa fa-twitter"></i></a></li>
            <li><a href="#"><i class="fa fa-instagram"></i></a></li>
            <li><a href="#"><i class="fa fa-linkedin"></i></a></li>
            <li><a href="#"><i class="fa fa-whatsapp"></i></a></li>
        </ul>
    </div>
</footer>`;
  document.currentScript.replaceWith(template.content);
})();
