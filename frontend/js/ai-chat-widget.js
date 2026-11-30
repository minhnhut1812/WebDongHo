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
  function injectWidgetStyles() {
    if (document.getElementById("ai-chat-widget-stylesheet")) return;

    // Tìm đường dẫn tương đối của script hiện tại để nạp css tương ứng
    const currentScript = document.currentScript || Array.from(document.querySelectorAll("script")).find(s => s.src && s.src.includes("ai-chat-widget.js"));
    let cssHref = "../../css/ai-chat-widget.css";
    if (currentScript && currentScript.src) {
      try {
        const scriptUrl = new URL(currentScript.src);
        cssHref = new URL("../css/ai-chat-widget.css", scriptUrl).href;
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

  // 2. Tạo giao diện Widget HTML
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

      <button class="ai-chat__launcher" id="ai-chat-launcher" type="button" aria-expanded="false" aria-label="Mở trợ lý tư vấn đồng hồ AI">
        <i class="fa fa-robot"></i>
        <span class="ai-chat__launcher-label">Tư Vấn AI NghiepWatch</span>
      </button>

      <section class="ai-chat__panel" id="ai-chat-panel" hidden aria-label="Cửa sổ tư vấn AI">
        <header class="ai-chat__header">
          <div class="ai-chat__header-info">
            <span class="ai-chat__avatar"><i class="fa fa-robot text-warning"></i></span>
            <div>
              <div class="ai-chat__title">Trợ Lý Tư Vấn NghiepWatch</div>
              <div class="ai-chat__status"><span class="status-dot"></span> Sẵn sàng hỗ trợ 24/7</div>
            </div>
          </div>
          <div class="ai-chat__header-actions">
            <button class="ai-chat__header-btn" id="ai-chat-new" type="button" title="Cuộc trò chuyện mới">
              <i class="fa fa-redo"></i>
            </button>
            <button class="ai-chat__header-btn" id="ai-chat-close" type="button" title="Đóng cửa sổ">
              <i class="fa fa-times"></i>
            </button>
          </div>
        </header>

        <div class="ai-chat__body">
          <div class="ai-chat__messages" id="ai-chat-messages">
            <div class="ai-chat__welcome" id="ai-chat-welcome">
              <div class="ai-chat__welcome-icon"><i class="fa fa-clock text-warning"></i></div>
              <h3>Xin chào quý khách!</h3>
              <p>Em là trợ lý AI của NghiepWatch. Em có thể tư vấn mẫu đồng hồ theo phân khúc giá, bộ máy cơ, chống nước hoặc so sánh các sản phẩm.</p>
              
              <div class="ai-chat__quick-prompts">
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

        <form class="ai-chat__footer" id="ai-chat-form">
          <div class="ai-chat__input-wrapper">
            <textarea
              class="ai-chat__input"
              id="ai-chat-input"
              rows="1"
              placeholder="Nhập câu hỏi tìm đồng hồ..."
              maxlength="500"
              required
            ></textarea>
            <button class="ai-chat__send" id="ai-chat-send" type="submit" title="Gửi câu hỏi" disabled>
              <i class="fa fa-paper-plane"></i>
            </button>
          </div>
        </form>
      </section>
    `;

    document.body.appendChild(container);
  }

  // 3. Logic vận hành AI Chat
  function initChatLogic() {
    const launcher = document.getElementById("ai-chat-launcher");
    const panel = document.getElementById("ai-chat-panel");
    const greeting = document.getElementById("ai-chat-greeting");
    const closeBtn = document.getElementById("ai-chat-close");
    const newChatBtn = document.getElementById("ai-chat-new");
    const form = document.getElementById("ai-chat-form");
    const input = document.getElementById("ai-chat-input");
    const sendBtn = document.getElementById("ai-chat-send");
    const messages = document.getElementById("ai-chat-messages");
    const welcome = document.getElementById("ai-chat-welcome");

    if (!launcher || !panel || !form || !input || !sendBtn || !messages) return;

    let isWaiting = false;

    // Toggle chat panel
    function setOpen(isOpen) {
      panel.hidden = !isOpen;
      if (greeting) greeting.hidden = isOpen;
      launcher.setAttribute("aria-expanded", String(isOpen));
      if (isOpen) {
        input.focus();
        scrollToLatest();
      }
    }

    launcher.addEventListener("click", () => setOpen(panel.hidden));
    if (closeBtn) closeBtn.addEventListener("click", () => setOpen(false));

    // Cuộc trò chuyện mới
    if (newChatBtn) {
      newChatBtn.addEventListener("click", () => {
        messages.innerHTML = "";
        if (welcome) messages.appendChild(welcome);
        input.value = "";
        sendBtn.disabled = true;
      });
    }

    // Auto-resize textarea & enable/disable send button
    input.addEventListener("input", function () {
      this.style.height = "auto";
      this.style.height = Math.min(this.scrollHeight, 120) + "px";
      sendBtn.disabled = !this.value.trim();
    });

    input.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        if (!sendBtn.disabled && !isWaiting) {
          form.dispatchEvent(new Event("submit"));
        }
      }
    });

    // Bấm chip gợi ý nhanh
    document.addEventListener("click", function (e) {
      const chip = e.target.closest(".ai-chat__prompt-chip");
      if (chip) {
        const query = chip.getAttribute("data-query");
        if (query) {
          input.value = query;
          sendBtn.disabled = false;
          form.dispatchEvent(new Event("submit"));
        }
      }
    });

    function scrollToLatest() {
      messages.scrollTop = messages.scrollHeight;
    }

    function appendMessage(text, isUser = false) {
      const msgEl = document.createElement("div");
      msgEl.className = isUser ? "ai-chat__message ai-chat__message--user" : "ai-chat__message";

      if (!isUser) {
        const avatar = document.createElement("span");
        avatar.className = "ai-chat__message-avatar";
        avatar.innerHTML = '<i class="fa fa-robot"></i>';
        msgEl.appendChild(avatar);
      }

      const bubble = document.createElement("div");
      bubble.className = "ai-chat__bubble";
      bubble.innerHTML = formatMarkdownText(text);
      msgEl.appendChild(bubble);

      messages.appendChild(msgEl);
      scrollToLatest();
      return msgEl;
    }

    function showTypingIndicator() {
      const indicator = document.createElement("div");
      indicator.className = "ai-chat__message ai-chat__typing";
      indicator.id = "ai-typing-indicator";
      indicator.innerHTML = `
        <span class="ai-chat__message-avatar"><i class="fa fa-robot"></i></span>
        <div class="ai-chat__bubble">
          <span class="ai-dot"></span><span class="ai-dot"></span><span class="ai-dot"></span>
        </div>
      `;
      messages.appendChild(indicator);
      scrollToLatest();
    }

    function removeTypingIndicator() {
      const indicator = document.getElementById("ai-typing-indicator");
      if (indicator) indicator.remove();
    }

    function formatMarkdownText(text) {
      if (!text) return "";
      let safe = text.replace(/</g, "&lt;").replace(/>/g, "&gt;");
      safe = safe.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>");
      safe = safe.replace(/\*(.*?)\*/g, "<em>$1</em>");
      safe = safe.replace(/\[(.*?)\]\((.*?)\)/g, '<a href="$2" target="_blank" class="ai-chat__link">$1</a>');
      safe = safe.replace(/\n/g, "<br>");
      return safe;
    }

    // Xử lý gửi tin nhắn
    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      const userText = input.value.trim();
      if (!userText || isWaiting) return;

      appendMessage(userText, true);
      input.value = "";
      input.style.height = "auto";
      sendBtn.disabled = true;
      isWaiting = true;

      showTypingIndicator();

      try {
        // 1. Thử gọi Spring Boot AI API
        let botReply = null;
        try {
          const res = await fetch("http://localhost:8086/api/ai/chat", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ message: userText })
          });
          if (res.ok) {
            const data = await res.json();
            botReply = data.reply || data.response || data.message;
          }
        } catch (fetchErr) {
          // Backend AI chưa khởi động hoặc offline
        }

        // 2. Nếu Backend offline, sử dụng logic tư vấn thông minh cục bộ
        if (!botReply) {
          await new Promise(r => setTimeout(r, 600));
          botReply = generateSmartWatchReply(userText);
        }

        removeTypingIndicator();
        appendMessage(botReply, false);
      } catch (err) {
        removeTypingIndicator();
        appendMessage("Dạ em đang bận xử lý dữ liệu một chút, anh/chị vui lòng thử lại sau giây lát nhé ạ!", false);
      } finally {
        isWaiting = false;
      }
    });

    // Helper sinh phản hồi tư vấn đồng hồ thông minh cục bộ
    function generateSmartWatchReply(query) {
      const q = query.toLowerCase();

      if (q.includes("so sánh") || q.includes("compare")) {
        return "⚖️ **So sánh Apple Watch Series 7 vs Galaxy Watch 4:**\n\n• **Apple Watch Series 7**: Màn hình Retina Always-on lớn hơn, sạc nhanh hơn 33%, tích hợp hoàn hảo với iPhone, hệ điều hành watchOS mượt mà.\n• **Samsung Galaxy Watch 4**: Chạy Wear OS 3, đo thành phần cơ thể BIA (mỡ, cơ, nước), tương thích cao với Android và giá thành dễ tiếp cận hơn.\n\nAnh/chị đang dùng điện thoại iPhone hay Android để em tư vấn mẫu phù hợp nhất ạ?";
      }

      if (q.includes("cơ") || q.includes("automatic")) {
        return "⌚ **Tư vấn Đồng Hồ Cơ (Automatic) Chính Hãng:**\n\nTại NghiepWatch, các dòng đồng hồ cơ được ưa chuộng nhất gồm:\n1. **Seiko 5 Automatic** - Bền bỉ, chống nước tốt, giá từ 3.500.000 VNĐ.\n2. **Orient Bambino Gen 4** - Kính cong cổ điển, sang trọng công sở, giá từ 4.200.000 VNĐ.\n3. **Tissot Le Locle Powermatic 80** - Máy Thụy Sĩ trữ cót 80 giờ chuẩn mực, giá từ 14.500.000 VNĐ.\n\nToàn bộ đồng hồ cơ đều được bảo hành 5 năm và lau dầu định kỳ miễn phí ạ!";
      }

      if (q.includes("bảo hành") || q.includes("đổi trả") || q.includes("chính sách")) {
        return "🛡️ **Chính sách Bán Hàng & Bảo Hành tại NghiepWatch:**\n\n• **Bảo hành chính hãng:** 1 - 2 năm theo hãng + tặng thêm 3 năm độc quyền tại NghiepWatch.\n• **Đổi mới 1 - 1:** Trong vòng 30 ngày nếu có lỗi từ nhà sản xuất.\n• **Thay pin miễn phí trọn đời:** Dành cho tất cả đồng hồ Quartz (pin).\n• **Đồng kiểm:** Quý khách được mở hộp kiểm tra thử lên tay trước khi thanh toán tiền mặt (COD).";
      }

      if (q.includes("thông minh") || q.includes("smartwatch") || q.includes("thể thao")) {
        return "📱 **Đồng hồ Thông minh Thể thao & Sức khỏe:**\n\nShop có sẵn các mẫu hot nhất:\n• **Apple Watch Series 7/Ultra**: Định vị GPS, ECG đo điện tâm đồ, chống nước 50m.\n• **Samsung Galaxy Watch4/5**: Đo huyết áp, theo dõi giấc ngủ chuyên sâu.\n• **Xiaomi Redmi Watch 3**: Pin trâu 12 ngày, màn hình AMOLED sắc nét chỉ hơn 2 triệu VNĐ.";
      }

      if (q.includes("nữ") || q.includes("tặng") || q.includes("bạn gái")) {
        return "🌸 **Gợi ý Đồng hồ Nữ Thanh Lịch & Quà Tặng:**\n\n• **Citizen Eco-Drive Nữ**: Năng lượng ánh sáng không cần thay pin, thiết kế siêu mỏng thanh thoát.\n• **Daniel Wellington Petite**: Mặt số tối giản, dễ phối đồ thời trang công sở và dạo phố.\n\nShop hỗ trợ gói quà sang trọng và thiệp mừng miễn phí khi đặt hàng ạ!";
      }

      return "Dạ NghiepWatch có đầy đủ các thương hiệu đồng hồ nổi tiếng: **Rolex, Hublot, Tissot, Seiko, Orient, Casio, Apple Watch, Samsung**. Anh/chị đang quan tâm đến mức ngân sách khoảng bao nhiêu (ví dụ: dưới 5 triệu, 10-20 triệu hay cao cấp) để em lọc mẫu đẹp nhất cho mình ạ?";
    }
  }

  // Khởi động khi DOM sẵn sàng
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
