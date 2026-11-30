/**
 * vector-search.js
 * Tìm kiếm thông minh bằng Vector Database & Semantic Embedding cho trang Khách hàng
 */

(function () {
  const BACKEND_URL = "http://localhost:8090/api";

  document.addEventListener("DOMContentLoaded", function () {
    const searchContainers = document.querySelectorAll(".timkiem");
    if (!searchContainers || searchContainers.length === 0) return;

    searchContainers.forEach((container, idx) => {
      const input = container.querySelector("input");
      if (!input) return;

      // Đảm bảo container có relative position để dropdown hiển thị chuẩn
      container.style.position = "relative";
      input.setAttribute("autocomplete", "off");
      input.setAttribute("placeholder", "Tìm kiếm thông minh (AI Vector)...");

      // Tạo Dropdown hiển thị kết quả gợi ý
      let dropdown = container.querySelector(".vector-search-dropdown");
      if (!dropdown) {
        dropdown = document.createElement("div");
        dropdown.className = "vector-search-dropdown";
        dropdown.style.cssText = `
          display: none;
          position: absolute;
          top: calc(100% + 6px);
          left: 0;
          right: 0;
          min-width: 320px;
          max-width: 420px;
          max-height: 400px;
          overflow-y: auto;
          background: #1e1e24;
          border: 1px solid rgba(255, 215, 0, 0.3);
          border-radius: 8px;
          box-shadow: 0 10px 25px rgba(0, 0, 0, 0.6);
          z-index: 99999;
          padding: 8px 0;
          font-family: inherit;
        `;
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
              <div style="padding: 6px 14px 8px; border-bottom: 1px solid rgba(255,255,255,0.08); font-size: 11px; color: #fbbf24; text-transform: uppercase; font-weight: 600; letter-spacing: 0.5px;">
                <i class="fa fa-brain"></i> Gợi ý từ Vector Semantic Search
              </div>
            `;

            data.forEach(item => {
              const priceVND = Number(item.price).toLocaleString("vi-VN") + " đ";
              const desc = item.description || "";
              const imageUrl = item.imageUrl || "";

              // Build URL params to pass product detail to DanhSachSanPham.html
              const params = new URLSearchParams({
                id: item.id,
                name: item.name || "",
                price: priceVND,
                describe: desc,
                image: imageUrl,
                brand: item.categoryName || "Đồng hồ",
                type: "",
                segment: ""
              });
              const detailUrl = "DanhSachSanPham.html?" + params.toString();

              html += `
                <a href="${detailUrl}" class="vector-search-item" style="
                  display: flex;
                  align-items: center;
                  gap: 10px;
                  padding: 10px 14px;
                  color: #e5e7eb;
                  text-decoration: none;
                  border-bottom: 1px solid rgba(255,255,255,0.04);
                  transition: background 0.15s ease;
                ">
                  <img src="${escapeHtml(imageUrl)}" alt="" style="
                    width: 48px; height: 48px; object-fit: cover;
                    border-radius: 6px; background: #333; flex-shrink: 0;
                  " onerror="this.style.display='none'">
                  <div style="flex: 1; min-width: 0;">
                    <div style="display: flex; justify-content: space-between; align-items: baseline; gap: 8px;">
                      <span style="font-weight: 600; font-size: 13px; color: #fff; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${escapeHtml(item.name)}</span>
                      <span style="color: #fbbf24; font-weight: 700; font-size: 13px; white-space: nowrap; flex-shrink: 0;">${priceVND}</span>
                    </div>
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 4px;">
                      <span style="font-size: 11px; color: #60a5fa; background: rgba(96,165,250,0.12); padding: 2px 6px; border-radius: 4px; white-space: nowrap;">
                        ${escapeHtml(item.categoryName || "Đồng hồ")}
                      </span>
                      <span style="font-size: 11px; color: #9ca3af; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 180px; margin-left: 8px;">
                        ${escapeHtml(desc)}
                      </span>
                    </div>
                  </div>
                </a>
              `;
            });

            dropdown.innerHTML = html;

            // Highlight hover effect
            dropdown.querySelectorAll(".vector-search-item").forEach(el => {
              el.addEventListener("mouseenter", () => el.style.background = "rgba(255, 215, 0, 0.08)");
              el.addEventListener("mouseleave", () => el.style.background = "transparent)");
            });

          } catch (e) {
            dropdown.innerHTML = `
              <div style="padding: 12px 16px; color: #f87171; font-size: 12px;">
                <i class="fa fa-exclamation-circle"></i> Chưa thể kết nối Backend Vector Store
              </div>
            `;
          }
        }, 250);
      });

      // Ẩn dropdown khi click ra ngoài
      document.addEventListener("click", function (e) {
        if (!container.contains(e.target)) {
          dropdown.style.display = "none";
        }
      });

      // Bật lại khi focus vào input có text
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
