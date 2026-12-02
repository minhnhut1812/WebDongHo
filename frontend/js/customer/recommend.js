(function () {
  const API = window.NW_API_BASE || "http://localhost:8086/api";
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
    const container = $("recommend-list");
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
      container.innerHTML = items.length ? items.map((p) => `
        <a class="rec-card" href="product-details.html?id=${encodeURIComponent(p.id)}">
          <div class="rec-card-media">
            <img src="${esc(resolveImage(p.imageUrl))}" alt="${esc(p.name)}" onerror="this.src='../../img/nghieplogo.png'">
          </div>
          <div class="rec-card-body">
            <span class="rec-reason">${esc(p.reason)}</span>
            <h2 class="rec-name">${esc(p.name)}</h2>
            <div class="rec-price">${vnd(p.price)}</div>
          </div>
        </a>`).join("") : '<div class="recommend-empty">Chưa có sản phẩm để gợi ý.</div>';
    } catch (e) {
      container.innerHTML = '<div class="recommend-empty text-danger">Không tải được gợi ý. Hãy kiểm tra backend (Port 8086).</div>';
    }
  }
  $("btnClear").onclick = () => { NWTrack.clear(); load(); };
  load();
})();
