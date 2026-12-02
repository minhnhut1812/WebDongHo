const BACKEND_URL = "http://localhost:8090/api";
let list = document.getElementById("list");
let filter = document.getElementById("filter");
let count = document.getElementById("count");

// Fallback mẫu khi Backend chưa bật (đường dẫn ảnh chuẩn ../../img/)
let listproducts = [
  {
    id: 39,
    image: "../../img/dh7.png",
    name: "Rolex Oyster Perpetual 36",
    price: "155.000.000 VNĐ",
    brand: "Rolex",
    type: "Đồng hồ cao cấp",
    segment: "caocap",
    describe: "Đồng hồ cơ tự động cao cấp, vỏ thép Oystersteel"
  }
];

let productFilter = listproducts;
let brandFilter = "all";
let typeFilter = "all";
let segmentFilter = "all";

function detectBrand(name) {
  const n = (name || "").toLowerCase();
  const brands = [
    ["Daniel Wellington", "daniel wellington"],
    ["Michael Kors", "michael kors"],
    ["Tommy Hilfiger", "tommy hilfiger"],
    ["Apple", "apple watch"],
    ["Samsung", "samsung"],
    ["Garmin", "garmin"],
    ["Huawei", "huawei"],
    ["Xiaomi", "xiaomi"],
    ["Amazfit", "amazfit"],
    ["Casio", "casio"],
    ["Seiko", "seiko"],
    ["Citizen", "citizen"],
    ["Orient", "orient"],
    ["Tissot", "tissot"],
    ["Timex", "timex"],
    ["Fossil", "fossil"],
    ["Skagen", "skagen"],
    ["Rolex", "rolex"],
    ["Omega", "omega"],
    ["Longines", "longines"],
    ["Swatch", "swatch"],
    ["Lacoste", "lacoste"],
    ["Guess", "guess"],
    ["Q&Q", "q&q"]
  ];
  for (const [label, key] of brands) {
    if (n.includes(key)) return label;
  }
  return "Khác";
}

function detectSegment(price) {
  const p = Number(price || 0);
  if (p < 3000000) return "giare";
  if (p <= 10000000) return "tamtrung";
  return "caocap";
}

function populateSelectOptions(products) {
  const brandSelect = document.getElementById("brand");
  const typeSelect = document.getElementById("type");

  if (brandSelect) {
    const brands = Array.from(new Set(products.map(p => p.brand))).sort();
    brandSelect.innerHTML = `<option value="all">Tất cả</option>` +
      brands.map(b => `<option value="${b}">${b}</option>`).join("");
  }

  if (typeSelect) {
    const types = Array.from(new Set(products.map(p => p.type))).sort();
    typeSelect.innerHTML = `<option value="all">Tất cả</option>` +
      types.map(t => `<option value="${t}">${t}</option>`).join("");
  }
}

function showProduct(items) {
  if (count) count.innerText = items.length;
  if (!list) return;
  list.innerHTML = "";

  items.forEach((item) => {
    let newItem = document.createElement("div");
    newItem.classList.add("item");
    newItem.style.cursor = "pointer";

    let newImage = new Image();
    newImage.src = item.image || "../../img/nghieplogo.png";
    newImage.alt = item.name;
    newImage.style.objectFit = "cover";
    newImage.onerror = function () {
      this.onerror = null;
      this.src = "../../img/nghieplogo.png";
    };
    newItem.appendChild(newImage);

    let newTitle = document.createElement("div");
    newTitle.classList.add("title");
    newTitle.innerText = item.name;
    newItem.appendChild(newTitle);

    let newPrice = document.createElement("div");
    newPrice.classList.add("price");
    newPrice.innerText = item.price;
    newItem.appendChild(newPrice);

    newItem.addEventListener("click", function () {
      if (typeof item.id === "number" || /^\d+$/.test(String(item.id))) {
        window.location.assign("DanhSachSanPham.html?id=" + encodeURIComponent(item.id));
        return;
      }
      let params = new URLSearchParams();
      params.set("id", item.id);
      params.set("brand", item.brand);
      params.set("type", item.type);
      params.set("segment", item.segment);
      params.set("image", item.image);
      params.set("name", item.name);
      params.set("price", item.price);
      params.set("describe", item.describe);
      window.location.assign("DanhSachSanPham.html?" + params.toString());
    });

    list.appendChild(newItem);
  });
}

function filterProducts() {
  productFilter = listproducts.filter((item) => {
    const matchBrand = (brandFilter === "all" || brandFilter === "allitem") ||
      item.brand.toLowerCase() === brandFilter.toLowerCase();
    const matchType = typeFilter === "all" ||
      item.type.toLowerCase() === typeFilter.toLowerCase();
    const matchSegment = segmentFilter === "all" ||
      item.segment.toLowerCase() === segmentFilter.toLowerCase();
    return matchBrand && matchType && matchSegment;
  });

  showProduct(productFilter);
}

const brandSelect = document.getElementById("brand");
if (brandSelect) {
  brandSelect.addEventListener("change", function () {
    brandFilter = this.value;
    filterProducts();
  });
}

const typeSelect = document.getElementById("type");
if (typeSelect) {
  typeSelect.addEventListener("change", function () {
    typeFilter = this.value;
    filterProducts();
  });
}

const segmentSelect = document.getElementById("segment");
if (segmentSelect) {
  segmentSelect.addEventListener("change", function () {
    segmentFilter = this.value;
    filterProducts();
  });
}

async function loadProductsFromBackend() {
  try {
    const res = await fetch(`${BACKEND_URL}/products?page=0&size=200`);
    if (!res.ok) throw new Error("API error " + res.status);
    const data = await res.json();
    const content = Array.isArray(data) ? data : (data.content || []);
    if (content.length > 0) {
      listproducts = content.map(p => ({
        id: p.id,
        image: p.imageUrl || "../../img/nghieplogo.png",
        name: p.name,
        price: Number(p.price || 0).toLocaleString("vi-VN") + " VNĐ",
        brand: detectBrand(p.name),
        type: p.categoryName || "Đồng hồ",
        segment: detectSegment(p.price),
        describe: p.description || ""
      }));
      populateSelectOptions(listproducts);
    }
  } catch (err) {
    console.warn("Không tải được API sản phẩm, dùng dữ liệu mẫu:", err);
  }
  productFilter = listproducts;
  showProduct(productFilter);
}

loadProductsFromBackend();
