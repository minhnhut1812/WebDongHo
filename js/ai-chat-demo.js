(function () {
  const launcher = document.getElementById("ai-chat-launcher");
  const panel = document.getElementById("ai-chat-panel");
  const greeting = document.getElementById("ai-chat-greeting");
  const closeButton = document.getElementById("ai-chat-close");
  const newChatButton = document.getElementById("ai-chat-new");
  const form = document.getElementById("ai-chat-form");
  const input = document.getElementById("ai-chat-input");
  const sendButton = document.getElementById("ai-chat-send");
  const messages = document.getElementById("ai-chat-messages");
  const welcome = document.getElementById("ai-chat-welcome");

  if (!launcher || !panel || !form || !input || !sendButton || !messages || !welcome) {
    return;
  }

  const demoProducts = [
    {
      id: "dh6",
      name: "Apple Watch Series 7",
      brand: "Apple",
      price: "9.990.000 VND",
      image: "../img/dong-ho-apple-watch-s7-removebg-preview.png",
      type: "dhthongminh",
      segment: "tamtrung",
      description: "Đồng hồ thông minh Apple Watch Series 7."
    },
    {
      id: "dh7",
      name: "Xiaomi Redmi Watch 3",
      brand: "Xiaomi",
      price: "2.790.000 VND",
      image: "../img/redmi-watch-3-thumb-600x600-removebg-preview.png",
      type: "dhthongminh",
      segment: "tamtrung",
      description: "Đồng hồ thông minh Xiaomi Redmi Watch 3."
    },
    {
      id: "dh9",
      name: "Samsung Galaxy Watch4",
      brand: "Samsung",
      price: "4.990.000 VND",
      image: "../img/samsung-galaxy-watch-4-removebg-preview.png",
      type: "dhthongminh",
      segment: "tamtrung",
      description: "Đồng hồ thông minh Samsung Galaxy Watch4."
    }
  ];

  let isWaiting = false;
  let replyTimer;

  function setOpen(isOpen) {
    panel.hidden = !isOpen;
    if (greeting) {
      greeting.hidden = isOpen;
    }
    launcher.setAttribute("aria-expanded", String(isOpen));
    if (isOpen) {
      input.focus();
    }
  }

  function scrollToLatest() {
    const isNearBottom = messages.scrollHeight - messages.scrollTop - messages.clientHeight < 100;
    if (isNearBottom) {
      messages.scrollTop = messages.scrollHeight;
    }
  }

  function createMessage(text, isUser) {
    const message = document.createElement("div");
    message.className = isUser
      ? "ai-chat__message ai-chat__message--user"
      : "ai-chat__message";

    if (!isUser) {
      const avatar = document.createElement("span");
      avatar.className = "ai-chat__message-avatar";
      avatar.setAttribute("aria-hidden", "true");
      avatar.innerHTML = '<i class="fas fa-gem"></i>';
      message.appendChild(avatar);
    }

    const bubble = document.createElement("div");
    bubble.className = "ai-chat__bubble";
    bubble.textContent = text;
    message.appendChild(bubble);
    messages.appendChild(message);
    scrollToLatest();
    return message;
  }

  function makeProductLink(product) {
    const params = new URLSearchParams({
      id: product.id,
      brand: product.brand,
      type: product.type,
      segment: product.segment,
      image: product.image,
      name: product.name,
      price: product.price,
      describe: product.description
    });
    return "../html/DanhSachSanPham.html?" + params.toString();
  }

  function addProductRecommendations(products) {
    const list = document.createElement("div");
    list.className = "ai-chat__recommendations";

    products.forEach(function (product) {
      const card = document.createElement("article");
      card.className = "ai-chat__product";

      const image = document.createElement("img");
      image.src = product.image;
      image.alt = product.name;
      image.loading = "lazy";

      const details = document.createElement("div");
      const brand = document.createElement("p");
      brand.className = "ai-chat__product-brand";
      brand.textContent = product.brand;

      const name = document.createElement("p");
      name.className = "ai-chat__product-name";
      name.textContent = product.name;

      const price = document.createElement("p");
      price.className = "ai-chat__product-price";
      price.textContent = product.price;

      const link = document.createElement("a");
      link.className = "ai-chat__product-link";
      link.href = makeProductLink(product);
      link.textContent = "Xem chi tiết";

      details.append(brand, name, price, link);
      card.append(image, details);
      list.appendChild(card);
    });

    messages.appendChild(list);
    scrollToLatest();
  }

  function addComparison() {
    const wrap = document.createElement("div");
    wrap.className = "ai-chat__compare-wrap";

    const table = document.createElement("table");
    table.className = "ai-chat__compare";
    table.innerHTML =
      "<thead><tr><th>Tiêu chí</th><th>Redmi Watch 3</th><th>Galaxy Watch4</th></tr></thead>" +
      "<tbody><tr><td>Thương hiệu</td><td>Xiaomi</td><td>Samsung</td></tr>" +
      "<tr><td>Giá demo</td><td>2.790.000 VND</td><td>4.990.000 VND</td></tr>" +
      "<tr><td>Loại</td><td>Thông minh</td><td>Thông minh</td></tr>" +
      "<tr><td>Thông số khác</td><td>Chưa có dữ liệu demo</td><td>Chưa có dữ liệu demo</td></tr></tbody>";

    wrap.appendChild(table);
    messages.appendChild(wrap);
    scrollToLatest();
  }

  function getDemoReply(text) {
    const normalized = text.toLocaleLowerCase("vi");

    if (normalized.includes("so sánh") || normalized.includes("so sanh")) {
      return {
        text: "Dưới đây là bảng so sánh nhanh hai mẫu đồng hồ thông minh trong dữ liệu demo. Các thông số chưa có sẽ được ghi rõ, không tự suy đoán.",
        compare: true
      };
    }

    if (normalized.includes("nam") && (normalized.includes("10 triệu") || normalized.includes("10 trieu"))) {
      return {
        text: "Mình tìm thấy một vài mẫu phù hợp trong dữ liệu demo. Bạn có thể xem chi tiết từng mẫu bên dưới nhé.",
        products: [demoProducts[1], demoProducts[2]]
      };
    }

    if (normalized.includes("ngân sách") || normalized.includes("ngan sach") || normalized.includes("giá") || normalized.includes("gia")) {
      return {
        text: "Để minh họa trải nghiệm tư vấn theo ngân sách, đây là một số mẫu và mức giá demo đang có:",
        products: [demoProducts[1], demoProducts[2]]
      };
    }

    if (normalized.includes("thông minh") || normalized.includes("smartwatch")) {
      return {
        text: "Đây là các mẫu đồng hồ thông minh trong danh sách demo của Nghiep Watch:",
        products: demoProducts
      };
    }

    if (normalized.includes("nữ") || normalized.includes("nu") || normalized.includes("quà") || normalized.includes("qua")) {
      return {
        text: "Mình đã ghi nhận nhu cầu của bạn. Trong bản demo này, dữ liệu hiện chưa có bộ lọc phong cách hoặc giới tính; bạn có thể xem các mẫu tham khảo bên dưới.",
        products: [demoProducts[0], demoProducts[1]]
      };
    }

    return {
      text: "Mình đã nhận được câu hỏi. Chatbox hiện đang chạy ở chế độ giao diện demo với câu trả lời mẫu; khi có API và dữ liệu thật, phần tư vấn sẽ được kết nối sau."
    };
  }

  function submitMessage(text) {
    const content = text.trim();
    if (!content || isWaiting) {
      return;
    }

    welcome.hidden = true;
    createMessage(content, true);
    input.value = "";
    input.style.height = "auto";
    sendButton.disabled = true;
    isWaiting = true;

    const typing = createMessage("", false);
    const bubble = typing.querySelector(".ai-chat__bubble");
    bubble.classList.add("ai-chat__typing");
    bubble.setAttribute("aria-label", "Nghiep AI đang trả lời");
    bubble.innerHTML = "<span></span><span></span><span></span>";

    replyTimer = window.setTimeout(function () {
      typing.remove();
      const reply = getDemoReply(content);
      createMessage(reply.text, false);
      if (reply.products) {
        addProductRecommendations(reply.products);
      }
      if (reply.compare) {
        addComparison();
      }
      isWaiting = false;
      sendButton.disabled = input.value.trim().length === 0;
      input.focus();
    }, 650);
  }

  launcher.addEventListener("click", function () {
    setOpen(panel.hidden);
  });

  closeButton.addEventListener("click", function () {
    setOpen(false);
  });

  newChatButton.addEventListener("click", function () {
    window.clearTimeout(replyTimer);
    isWaiting = false;
    messages.replaceChildren(welcome);
    welcome.hidden = false;
    input.value = "";
    input.style.height = "auto";
    sendButton.disabled = true;
    input.focus();
  });

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    submitMessage(input.value);
  });

  input.addEventListener("input", function () {
    input.style.height = "auto";
    input.style.height = Math.min(input.scrollHeight, 100) + "px";
    sendButton.disabled = input.value.trim().length === 0 || isWaiting;
  });

  input.addEventListener("keydown", function (event) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      form.requestSubmit();
    }
  });

  messages.addEventListener("click", function (event) {
    const suggestion = event.target.closest("[data-prompt]");
    if (suggestion) {
      submitMessage(suggestion.dataset.prompt);
    }
  });
})();
