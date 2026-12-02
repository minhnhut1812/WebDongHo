/**
 * =========================================================================
 * ai-chat-widget.js - TIỆN ÍCH TRỢ LÝ AI TỰ ĐỘNG NGHIEPWATCH (STANDALONE WIDGET)
 * Tách độc lập theo yêu cầu nhóm: Chỉ cần nhúng 1 thẻ <script src="...">
 * Tiện ích tự động tiêm CSS, giao diện nổi (floating widget) và kết nối AI
 * =========================================================================
 */

(function () {
  // Tránh khởi tạo 2 lần nếu nhúng nhiều lần
  if (window.NghiepWatchAIChatInitialized) return;
  window.NghiepWatchAIChatInitialized = true;

  // 1. Tự động tiêm CSS nếu chưa có
  // Tính đường dẫn CSS từ URL của script và gắn stylesheet một lần.
  function injectWidgetStyles() {
    if (document.getElementById("ai-chat-widget-stylesheet")) return;

    // Tìm đường dẫn tương đối của script hiện tại để nạp css tương ứng
    const currentScript = document.currentScript || Array.from(document.querySelectorAll("script")).find(s => s.src && s.src.includes("ai-chat-widget.js"));
    let cssHref = "../../css/ai-chat-widget.css?v=3";
    if (currentScript && currentScript.src) {
      try {
        const scriptUrl = new URL(currentScript.src);
        cssHref = new URL("../../css/ai-chat-widget.css?v=3", scriptUrl).href;
      } catch (e) {
        // fallback
      }
    }

    const link = document.createElement("link");
    link.id = "ai-chat-widget-stylesheet";
    link.rel = "stylesheet";
    link.href = cssHref;
    document.head.appendChild(link);
  }

  // Bộ icon SVG nhúng trực tiếp để luôn sắc nét, không bị lỗi font trên mọi trang.
  const ICONS = {
    bot: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="8" width="18" height="12" rx="4"/><path d="M12 8V4"/><circle cx="12" cy="3" r="1"/><circle cx="9" cy="14" r="1.2" fill="currentColor" stroke="none"/><circle cx="15" cy="14" r="1.2" fill="currentColor" stroke="none"/><path d="M9.5 17.5h5"/></svg>`,
    watch: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="6"/><polyline points="12 9.5 12 12 13.8 13.2"/><path d="M9 6.3 9.7 2h4.6L15 6.3"/><path d="M9 17.7 9.7 22h4.6L15 17.7"/></svg>`,
    refresh: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><polyline points="21 3 21 9 15 9"/></svg>`,
    close: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
    send: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>`
  };

  // 2. Tạo giao diện Widget HTML
  // Chèn HTML của widget độc lập vào trang nếu chưa có vùng chứa.
  function injectWidgetHTML() {
    if (document.getElementById("ai-chat-container")) return;

    const container = document.createElement("div");
    container.id = "ai-chat-container";
    container.className = "ai-chat";
    container.innerHTML = `
      <div class="ai-chat__greeting" id="ai-chat-greeting">
        <strong>Tư vấn NghiepWatch AI</strong><br>
        Chào bạn! Bạn đang tìm mẫu đồng hồ cơ, điện tử hay thông minh? Nhắn ngay nhé!
      </div>

      <button class="ai-chat__launcher" id="ai-chat-launcher" type="button" aria-expanded="false" aria-controls="ai-chat-panel" aria-label="Mở trợ lý tư vấn đồng hồ AI">
        ${ICONS.bot}
        <span class="ai-chat__launcher-label">Tư Vấn AI NghiepWatch</span>
      </button>

      <section class="ai-chat__panel" id="ai-chat-panel" hidden aria-label="Cửa sổ tư vấn AI">
        <header class="ai-chat__header">
          <div class="ai-chat__identity">
            <span class="ai-chat__avatar">${ICONS.bot}</span>
            <div>
              <h2>Trợ lý NghiepWatch</h2>
              <p><span class="ai-chat__status"></span>Tư vấn đồng hồ trực tuyến</p>
            </div>
          </div>
          <div class="ai-chat__header-actions">
            <button class="ai-chat__icon-button" id="ai-chat-new" type="button" title="Cuộc trò chuyện mới" aria-label="Cuộc trò chuyện mới">
              ${ICONS.refresh}
            </button>
            <button class="ai-chat__icon-button ai-chat__history-toggle" id="ai-chat-history-toggle" type="button" title="Phiên chat" aria-label="Hiện danh sách phiên chat" aria-expanded="false">
              <span aria-hidden="true">☷</span>
            </button>
            <button class="ai-chat__icon-button" id="ai-chat-close" type="button" title="Đóng cửa sổ" aria-label="Đóng cửa sổ">
              ${ICONS.close}
            </button>
          </div>
        </header>

        <div class="ai-chat__workspace">
          <aside class="ai-chat__sessions" aria-label="Quản lý phiên chat">
            <div class="ai-chat__sessions-heading">
              <strong>Phiên chat</strong>
              <button type="button" id="ai-chat-sessions-refresh" aria-label="Tải lại danh sách phiên">↻</button>
            </div>
            <div class="ai-chat__sessions-list" id="ai-chat-sessions-list" aria-live="polite"></div>
          </aside>
          <div class="ai-chat__messages" id="ai-chat-messages" role="log" aria-label="Tin nhắn tư vấn">
            <div class="ai-chat__welcome" id="ai-chat-welcome">
              <div class="ai-chat__welcome-icon">${ICONS.watch}</div>
              <h3>Xin chào quý khách!</h3>
              <p>Em là trợ lý AI của NghiepWatch. Em có thể tư vấn mẫu đồng hồ theo phân khúc giá, bộ máy cơ, chống nước hoặc so sánh các sản phẩm.</p>
              
              <div class="ai-chat__suggestions">
                <button type="button" class="ai-chat__prompt-chip" data-query="Tư vấn đồng hồ cơ nam dưới 10 triệu">
                  ⌚ Đồng hồ cơ dưới 10 triệu
                </button>
                <button type="button" class="ai-chat__prompt-chip" data-query="Đồng hồ thông minh theo dõi sức khỏe">
                  📱 Smartwatch tập luyện
                </button>
                <button type="button" class="ai-chat__prompt-chip" data-query="Chính sách bảo hành và đổi trả của shop">
                  🛡️ Chính sách bảo hành
                </button>
                <button type="button" class="ai-chat__prompt-chip" data-query="So sánh Apple Watch Series 7 và Galaxy Watch4">
                  ⚖️ So sánh Apple Watch vs Galaxy Watch
                </button>
              </div>
            </div>
          </div>
        </div>

        <form class="ai-chat__composer" id="ai-chat-form">
            <textarea
              class="ai-chat__input"
              id="ai-chat-input" aria-label="Câu hỏi của bạn"
              rows="1"
              placeholder="Nhập câu hỏi tìm đồng hồ..."
              maxlength="500"
              required
            ></textarea>
            <button class="ai-chat__send" id="ai-chat-send" type="submit" title="Gửi câu hỏi" aria-label="Gửi câu hỏi" disabled>
              ${ICONS.send}
            </button>
        </form>
      </section>
    `;

    document.body.appendChild(container);
  }

  // 3. Logic vận hành AI Chat
  // Tìm các phần tử vừa chèn và gắn thao tác mở, đóng, nhập và gửi tin.
  function initChatLogic() {
    const launcher = document.getElementById("ai-chat-launcher");
    const panel = document.getElementById("ai-chat-panel");
    const greeting = document.getElementById("ai-chat-greeting");
    const closeBtn = document.getElementById("ai-chat-close");
    const newChatBtn = document.getElementById("ai-chat-new");
    const historyToggle = document.getElementById("ai-chat-history-toggle");
    const sessionsList = document.getElementById("ai-chat-sessions-list");
    const sessionsRefresh = document.getElementById("ai-chat-sessions-refresh");
    const form = document.getElementById("ai-chat-form");
    const input = document.getElementById("ai-chat-input");
    const sendBtn = document.getElementById("ai-chat-send");
    const messages = document.getElementById("ai-chat-messages");
    const welcome = document.getElementById("ai-chat-welcome");

    if (!launcher || !panel || !form || !input || !sendBtn || !messages) return;

    let isWaiting = false;
    let sessionId;
    let history = [];
    let conversation = 0;
    let activeSessionId = null;

    function renderSessions(sessions) {
      sessionsList.replaceChildren();
      if (!CustomerApi.token()) {
        sessionsList.textContent = "Đăng nhập để lưu và xem lại phiên chat.";
        return;
      }
      if (!sessions.length) {
        sessionsList.textContent = "Chưa có phiên chat.";
        return;
      }
      sessions.forEach((session) => {
        const row = document.createElement("div");
        row.className = "ai-chat__session-row" + (session.id === activeSessionId ? " is-active" : "");
        const select = document.createElement("button");
        select.type = "button";
        select.className = "ai-chat__session-select";
        select.textContent = session.title || "Cuộc trò chuyện";
        select.title = `${session.title || "Cuộc trò chuyện"} · ${session.messageCount || 0} tin nhắn`;
        select.addEventListener("click", () => openSession(session.id));
        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "ai-chat__session-delete";
        remove.textContent = "×";
        remove.title = "Xóa phiên chat";
        remove.setAttribute("aria-label", `Xóa phiên ${session.title || "chat"}`);
        remove.addEventListener("click", () => deleteSession(session.id));
        row.append(select, remove);
        sessionsList.appendChild(row);
      });
    }

    async function loadSessions() {
      if (!CustomerApi.token()) {
        renderSessions([]);
        return;
      }
      sessionsList.textContent = "Đang tải phiên chat…";
      try {
        renderSessions(await CustomerApi.request("chat/sessions"));
      } catch {
        sessionsList.textContent = "Không tải được danh sách phiên.";
      }
    }

    async function openSession(id) {
      if (isWaiting) return;
      try {
        const items = await CustomerApi.request(`chat/sessions/${encodeURIComponent(id)}/messages`);
        conversation++;
        activeSessionId = id;
        sessionId = id;
        history = items.map(({ role, content }) => ({ role, content })).slice(-8);
        messages.replaceChildren();
        if (items.length) {
          items.forEach(({ role, content }) => appendMessage(content, role === "user"));
          welcome.hidden = true;
        } else {
          welcome.hidden = false;
          messages.appendChild(welcome);
        }
        loadSessions();
      } catch {
        sessionsList.textContent = "Không mở được phiên chat này.";
      }
    }

    async function deleteSession(id) {
      try {
        await CustomerApi.request(`chat/sessions/${encodeURIComponent(id)}`, null, "DELETE");
        if (activeSessionId === id) {
          conversation++;
          activeSessionId = null;
          sessionId = undefined;
          history = [];
          messages.replaceChildren();
          welcome.hidden = false;
          messages.appendChild(welcome);
        }
        await loadSessions();
      } catch {
        sessionsList.textContent = "Không xóa được phiên chat.";
      }
    }

    // Toggle chat panel
    // Cập nhật trạng thái mở. Khi mở, đưa tiêu điểm tới ô nhập và cuộn xuống tin cuối.
    function setOpen(isOpen) {
      panel.hidden = !isOpen;
      if (greeting) greeting.hidden = isOpen;
      launcher.setAttribute("aria-expanded", String(isOpen));
      if (isOpen) {
        input.focus();
        scrollToLatest();
        loadSessions();
      }
    }

    launcher.addEventListener("click", () => setOpen(panel.hidden));
    if (closeBtn) closeBtn.addEventListener("click", () => setOpen(false));
    if (historyToggle) historyToggle.addEventListener("click", () => {
      const expanded = panel.classList.toggle("ai-chat__panel--sessions-open");
      historyToggle.setAttribute("aria-expanded", String(expanded));
      if (expanded) loadSessions();
    });
    if (sessionsRefresh) sessionsRefresh.addEventListener("click", loadSessions);

    // Cuộc trò chuyện mới
    if (newChatBtn) {
      newChatBtn.addEventListener("click", () => {
        conversation++;
        sessionId = undefined;
        activeSessionId = null;
        history = [];
        isWaiting = false;
        messages.replaceChildren();
        if (welcome) {
          welcome.hidden = false;
          messages.appendChild(welcome);
        }
        loadSessions();
        input.value = "";
        input.style.height = "auto";
        input.focus();
        sendBtn.disabled = true;
      });
    }

    // Auto-resize textarea & enable/disable send button
    input.addEventListener("input", function () {
      this.style.height = "auto";
      this.style.height = Math.min(this.scrollHeight, 120) + "px";
      sendBtn.disabled = isWaiting || !this.value.trim();
    });

    // Enter gửi tin khi nút gửi đang bật. Shift + Enter xuống dòng.
    input.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        if (!sendBtn.disabled && !isWaiting) {
          form.requestSubmit();
        }
      }
    });

    // Bấm chip gợi ý nhanh
    messages.addEventListener("click", function (e) {
      const chip = e.target.closest(".ai-chat__prompt-chip");
      if (chip) {
        const query = chip.getAttribute("data-query");
        if (query && !isWaiting) {
          input.value = query;
          sendBtn.disabled = false;
          form.requestSubmit();
        }
      }
    });

    // Cuộn khung tin nhắn xuống dưới cùng.
    function scrollToLatest() {
      messages.scrollTop = messages.scrollHeight;
    }

    function escapeHtml(value) {
      return String(value == null ? "" : value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
    }

    // Chuẩn hóa đường dẫn nội bộ từ Backend AI sang trang HTML thực tế của Frontend.
    function resolveChatLink(rawUrl) {
      const url = (rawUrl || "").trim();
      const productMatch = url.match(/^\/?products\/(\d+)$/i);
      if (productMatch) return `product-details.html?id=${productMatch[1]}`;
      if (/^\/?orders(\/\d+)?$/i.test(url)) return "UserDetail.html";
      if (/^\/?login$/i.test(url)) return "login.html";
      if (/^\/?(cart|checkout)$/i.test(url)) return "checkout.html";
      if (url === "/" || /^\/?products$/i.test(url)) return "watches.html";
      if (/^https?:\/\//i.test(url) || /^[a-z0-9._/-]+\.html(\?[^\s]*)?$/i.test(url)) return url;
      return "#";
    }

    function formatInline(rawText) {
      let html = escapeHtml(rawText);
      // Markdown links: [label](url)
      html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, rawUrl) => {
        const href = resolveChatLink(rawUrl);
        if (href === "#") return `<strong>${label}</strong>`;
        const external = /^https?:\/\//i.test(href) ? ' target="_blank" rel="noopener noreferrer"' : "";
        return `<a class="ai-chat__link" href="${escapeHtml(href)}"${external}>${label}</a>`;
      });
      // Inline code: `code`
      html = html.replace(/`([^`]+)`/g, '<code class="ai-chat__code">$1</code>');
      // Bold: **text**
      html = html.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
      // Italic: *text* (không đụng dấu * lẻ)
      html = html.replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, "$1<em>$2</em>");
      return html;
    }

    // Chuyển Markdown trả về từ AI thành HTML gọn gàng, dễ đọc (đoạn văn, danh sách, bảng, link bấm được).
    function formatBotMessage(rawText) {
      const lines = String(rawText || "").replace(/\r\n/g, "\n").split("\n");
      const out = [];
      let i = 0;

      while (i < lines.length) {
        const line = lines[i].trim();
        if (!line) {
          i++;
          continue;
        }

        // Bảng Markdown
        if (line.startsWith("|") && i + 1 < lines.length && /^\|?[\s:-]+\|/.test(lines[i + 1].trim())) {
          const parseRow = (row) => row.replace(/^\|/, "").replace(/\|$/, "").split("|").map(c => c.trim());
          const headers = parseRow(line);
          i += 2; // bỏ dòng header và dòng gạch phân cách
          const bodyRows = [];
          while (i < lines.length && lines[i].trim().startsWith("|")) {
            bodyRows.push(parseRow(lines[i].trim()));
            i++;
          }
          out.push(
            `<div class="ai-chat__table-wrap"><table class="ai-chat__table">`
            + `<thead><tr>${headers.map(h => `<th>${formatInline(h)}</th>`).join("")}</tr></thead>`
            + `<tbody>${bodyRows.map(r => `<tr>${r.map(c => `<td>${formatInline(c)}</td>`).join("")}</tr>`).join("")}</tbody>`
            + `</table></div>`
          );
          continue;
        }

        // Tiêu đề Markdown (### ...)
        const headingMatch = line.match(/^#{1,4}\s+(.+)$/);
        if (headingMatch) {
          out.push(`<div class="ai-chat__heading">${formatInline(headingMatch[1])}</div>`);
          i++;
          continue;
        }

        // Danh sách gạch đầu dòng (*, -, •)
        if (/^(?:\*|-|•)\s+/.test(line)) {
          const items = [];
          while (i < lines.length && /^(?:\*|-|•)\s+/.test(lines[i].trim())) {
            items.push(lines[i].trim().replace(/^(?:\*|-|•)\s+/, ""));
            i++;
          }
          out.push(`<ul class="ai-chat__list">${items.map(it => `<li>${formatInline(it)}</li>`).join("")}</ul>`);
          continue;
        }

        // Danh sách đánh số (1. ...)
        if (/^\d+\.\s+/.test(line)) {
          const items = [];
          while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
            items.push(lines[i].trim().replace(/^\d+\.\s+/, ""));
            i++;
          }
          out.push(`<ol class="ai-chat__olist">${items.map(it => `<li>${formatInline(it)}</li>`).join("")}</ol>`);
          continue;
        }

        // Đoạn văn thường
        const paraLines = [];
        while (
          i < lines.length &&
          lines[i].trim() &&
          !/^(?:\*|-|•)\s+/.test(lines[i].trim()) &&
          !/^\d+\.\s+/.test(lines[i].trim()) &&
          !/^#{1,4}\s+/.test(lines[i].trim()) &&
          !lines[i].trim().startsWith("|")
        ) {
          paraLines.push(formatInline(lines[i].trim()));
          i++;
        }
        out.push(`<p class="ai-chat__para">${paraLines.join("<br>")}</p>`);
      }

      return out.join("");
    }

    // Tạo bong bóng cho khách hoặc trợ lý rồi chèn nội dung đã định dạng vào khung chat.
    function appendMessage(text, isUser = false) {
      const msgEl = document.createElement("div");
      msgEl.className = isUser ? "ai-chat__message ai-chat__message--user" : "ai-chat__message";

      if (!isUser) {
        const avatar = document.createElement("span");
        avatar.className = "ai-chat__message-avatar";
        avatar.innerHTML = ICONS.bot;
        msgEl.appendChild(avatar);
      }

      const bubble = document.createElement("div");
      bubble.className = isUser ? "ai-chat__bubble" : "ai-chat__bubble ai-chat__bubble--bot";
      if (isUser) {
        bubble.textContent = text;
      } else {
        bubble.innerHTML = formatBotMessage(text);
      }
      msgEl.appendChild(bubble);

      messages.appendChild(msgEl);
      scrollToLatest();
      return msgEl;
    }

    // Thêm hàng ba chấm trong lúc chờ câu trả lời.
    function showTypingIndicator() {
      const indicator = document.createElement("div");
      indicator.className = "ai-chat__message";
      indicator.id = "ai-typing-indicator";
      indicator.innerHTML = `
        <span class="ai-chat__message-avatar">${ICONS.bot}</span>
        <div class="ai-chat__bubble ai-chat__typing" aria-label="Trợ lý đang trả lời">
          <span></span><span></span><span></span>
        </div>
      `;
      messages.appendChild(indicator);
      scrollToLatest();
    }

    // Xóa hàng ba chấm nếu còn hiển thị.
    function removeTypingIndicator() {
      const indicator = document.getElementById("ai-typing-indicator");
      if (indicator) indicator.remove();
    }

    // Gửi câu hỏi qua API Spring Boot và giữ ngữ cảnh của cuộc trò chuyện hiện tại.
    form.addEventListener("submit", async function (event) {
      event.preventDefault();
      const content = input.value.trim();
      if (!content || isWaiting) return;

      const current = conversation;
      if (welcome) welcome.hidden = true;
      appendMessage(content, true);
      input.value = "";
      input.style.height = "auto";
      sendBtn.disabled = true;
      isWaiting = true;
      showTypingIndicator();

      try {
        const result = await CustomerApi.request("chat", {
          message: content,
          sessionId,
          history,
          cartItems: CustomerApi.readCart()
        });
        if (current !== conversation) return;
        if (typeof result?.reply !== "string" || !result.reply.trim()) {
          throw new Error("Máy chủ không trả về câu trả lời.");
        }
        if (result.cartItems && typeof result.cartItems === "object") {
          CustomerApi.writeCart(result.cartItems);
        }
        sessionId = result.sessionId;
        activeSessionId = result.sessionId || activeSessionId;
        history = [...history, { role: "user", content }, { role: "bot", content: result.reply }].slice(-8);
        removeTypingIndicator();
        appendMessage(result.reply, false);
        if (result.sessionId) loadSessions();
      } catch (error) {
        if (current !== conversation) return;
        removeTypingIndicator();
        appendMessage(error.status === 503 ? error.message : "Không kết nối được với trợ lý AI. Vui lòng thử lại.", false);
      } finally {
        if (current === conversation) {
          isWaiting = false;
          sendBtn.disabled = !input.value.trim();
        }
      }
    });
  }

  // Khởi động khi DOM sẵn sàng
  // Chờ DOM nếu trang còn đang đọc HTML. Nếu DOM đã sẵn sàng, khởi tạo ngay.
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      injectWidgetStyles();
      injectWidgetHTML();
      initChatLogic();
    });
  } else {
    injectWidgetStyles();
    injectWidgetHTML();
    initChatLogic();
  }
})();
