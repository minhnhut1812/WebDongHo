(function () {
  const API = window.NW_API_BASE || "http://localhost:8090/api";
  const $ = (id) => document.getElementById(id);
  const vnd = (n) => Number(n || 0).toLocaleString("vi-VN") + " ₫";
  function esc(s) {
    if (s == null) return "";
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function resolveImage(url) {
    const fallback = "../../img/nghieplogo.png";
    if (!url) return fallback;
    if (url.startsWith("/img/")) return "../.." + url;
    if (url.startsWith("img/")) return "../../" + url;
    if (url.startsWith("/images/")) return "../../img/" + url.slice(8);
    return url;
  }
  async function load() {
    const t = NWTrack.get();
    const q = new URLSearchParams({ limit: 8 });
    t.views.slice(0, 15).forEach((v) => q.append("viewed", v));
    t.searches.slice(0, 5).forEach((k) => q.append("keywords", k));
    $("hint").textContent = t.views.length || t.searches.length
      ? "Gợi ý dựa trên " + t.views.length + " sản phẩm bạn đã xem và " + t.searches.length + " từ khóa đã tìm."
      : "Bạn chưa xem sản phẩm nào – đây là các sản phẩm nổi bật.";
    try {
      const res = await fetch(API + "/recommend?" + q);
      if (!res.ok) throw new Error();
      const items = await res.json();
      $("list").innerHTML = items.length ? items.map((p) => `
        <div class="col-6 col-md-3"><a class="rec-card" href="product-details.html?id=${encodeURIComponent(p.id)}">
          <img src="${esc(resolveImage(p.imageUrl))}" alt="${esc(p.name)}" onerror="this.src='../../img/nghieplogo.png'">
          <div class="rec-reason mt-2">${esc(p.reason)}</div>
          <b>${esc(p.name)}</b>
          <div class="rec-price mt-auto">${vnd(p.price)}</div>
        </a></div>`).join("") : '<p class="text-muted">Chưa có sản phẩm để gợi ý.</p>';
    } catch (e) { $("list").innerHTML = '<p class="text-danger">Không tải được gợi ý. Hãy kiểm tra backend.</p>'; }
  }
  $("btnClear").onclick = () => { NWTrack.clear(); load(); };
  load();
})();
