/**
 * vector-search.js
 * Tìm kiếm thông minh bằng Vector Database & Semantic Embedding cho trang Khách hàng
 */

(function () {
  const BACKEND_URL = "http://localhost:8090/api";

  function injectResetStyles() {
    if (document.getElementById("vector-search-reset-css")) return;
    const style = document.createElement("style");
    style.id = "vector-search-reset-css";
    style.textContent = `
      header div.timkiem .vector-search-dropdown,
      .timkiem .vector-search-dropdown {
        display: none;
        position: absolute;
        top: calc(100% + 8px);
        left: 0;
        min-width: 360px;
        max-width: 440px;
        max-height: 420px;
        overflow-y: auto;
        background: #1e1e24 !important;
        border: 1px solid rgba(255, 215, 0, 0.35) !important;
        border-radius: 10px !important;
        box-shadow: 0 12px 28px rgba(0, 0, 0, 0.65) !important;
        z-index: 99999 !important;
        padding: 6px 0 !important;
        text-align: left !important;
      }
      header div.timkiem .vector-search-dropdown span,
      .timkiem .vector-search-dropdown span {
        display: inline-block !important;
        width: auto !important;
        height: auto !important;
        background: transparent !important;
        border-radius: 0 !important;
        place-items: unset !important;
        pointer-events: auto !important;
        font-size: inherit !important;
        color: inherit !important;
        padding: 0 !important;
        margin: 0 !important;
      }
      header div.timkiem .vector-search-dropdown .vs-badge,
      .timkiem .vector-search-dropdown .vs-badge {
        font-size: 11px !important;
        color: #60a5fa !important;
        background: rgba(96, 165, 250, 0.14) !important;
        padding: 2px 8px !important;
        border-radius: 4px !important;
        white-space: nowrap !important;
      }
      header div.timkiem .vector-search-dropdown .vs-item,
      .timkiem .vector-search-dropdown .vs-item {
        display: block !important;
        padding: 10px 14px !important;
        color: #e5e7eb !important;
        text-decoration: none !important;
        border-bottom: 1px solid rgba(255, 255, 255, 0.06) !important;
        transition: background 0.15s ease !important;
        cursor: pointer !important;
      }
      header div.timkiem .vector-search-dropdown .vs-item:hover,
      .timkiem .vector-search-dropdown .vs-item:hover {
        background: rgba(255, 215, 0, 0.12) !important;
      }
    `;
    document.head.appendChild(style);
  }

  document.addEventListener("DOMContentLoaded", function () {
    injectResetStyles();

    const searchContainers = document.querySelectorAll(".timkiem");
    if (!searchContainers || searchContainers.length === 0) return;

    searchContainers.forEach((container) => {
      const input = container.querySelector("input");
      if (!input) return;

      container.style.position = "relative";
      input.setAttribute("autocomplete", "off");
      input.setAttribute("placeholder", "Tìm kiếm thông minh (AI Vector)...");

      let dropdown = container.querySelector(".vector-search-dropdown");
      if (!dropdown) {
        dropdown = document.createElement("div");
        dropdown.className = "vector-search-dropdown";
        container.appendChild(dropdown);
      }

      let debounceTimer = null;

      input.addEventListener("input", function () {
        const query = this.value.trim();
        clearTimeout(debounceTimer);

        if (!query) {
          dropdown.style.display = "none";
          dropdown.innerHTML = "";
          return;
        }

        debounceTimer = setTimeout(async () => {
          dropdown.style.display = "block";
          dropdown.innerHTML = `
            <div style="padding: 12px 16px; color: #fbbf24; font-size: 13px; display: flex; align-items: center; gap: 8px;">
              <i class="fa fa-spinner fa-spin"></i> Đang truy vấn Vector Database...
            </div>
          `;

          try {
            const res = await fetch(`${BACKEND_URL}/products/semantic-search?query=${encodeURIComponent(query)}&topK=6`);
            if (!res.ok) throw new Error("Lỗi mạng khi tìm kiếm");
            const data = await res.json();

            if (!data || data.length === 0) {
              dropdown.innerHTML = `
                <div style="padding: 12px 16px; color: #9ca3af; font-size: 13px; text-align: center;">
                  Không tìm thấy đồng hồ nào phù hợp ngữ nghĩa
                </div>
              `;
              return;
            }

            let html = `
              <div style="padding: 8px 14px; border-bottom: 1px solid rgba(255,255,255,0.1); font-size: 11px; color: #fbbf24; text-transform: uppercase; font-weight: 700; letter-spacing: 0.5px;">
                <i class="fa fa-brain"></i> Gợi ý từ Vector Semantic Search
              </div>
            `;

            data.forEach(item => {
              const priceVND = Number(item.price).toLocaleString("vi-VN") + " đ";
              const desc = item.description || "";
              html += `
                <a href="DanhSachSanPham.html?id=${item.id}" class="vs-item">
                  <div style="display: flex; justify-content: space-between; align-items: baseline; gap: 10px;">
                    <div style="font-weight: 600; font-size: 13px; color: #ffffff; flex: 1;">${escapeHtml(item.name)}</div>
                    <div style="color: #fbbf24; font-weight: 700; font-size: 13px; white-space: nowrap;">${priceVND}</div>
                  </div>
                  <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-top: 4px;">
                    <div class="vs-badge">${escapeHtml(item.categoryName || "Đồng hồ")}</div>
                    <div style="font-size: 11px; color: #9ca3af; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 210px;">
                      ${escapeHtml(desc)}
                    </div>
                  </div>
                </a>
              `;
            });

            dropdown.innerHTML = html;
          } catch (e) {
            dropdown.innerHTML = `
              <div style="padding: 12px 16px; color: #f87171; font-size: 12px;">
                <i class="fa fa-exclamation-circle"></i> Chưa thể kết nối Backend Vector Store
              </div>
            `;
          }
        }, 250);
      });

      document.addEventListener("click", function (e) {
        if (!container.contains(e.target)) {
          dropdown.style.display = "none";
        }
      });

      input.addEventListener("focus", function () {
        if (this.value.trim() && dropdown.children.length > 0) {
          dropdown.style.display = "block";
        }
      });
    });

    function escapeHtml(str) {
      if (!str) return "";
      return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
    }
  });
})();
