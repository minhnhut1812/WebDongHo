// Lưu sản phẩm đã xem và từ khóa tìm kiếm vào localStorage để gợi ý sản phẩm.
// Gọi NWTrack.view(id) ở trang chi tiết, NWTrack.search(tu_khoa) ở ô tìm kiếm.
const NWTrack = {
  KEY: "nw_track",
  MAX: 30,

  get: function () {
    const text = localStorage.getItem(this.KEY);
    if (text) return JSON.parse(text);
    return { views: [], searches: [] };
  },

  save: function (data) {
    localStorage.setItem(this.KEY, JSON.stringify(data));
  },

  // đưa giá trị lên đầu danh sách, bỏ trùng, giữ tối đa MAX phần tử
  add: function (list, value) {
    const i = list.indexOf(value);
    if (i >= 0) list.splice(i, 1);
    list.unshift(value);
    if (list.length > this.MAX) list.pop();
  },

  view: function (productId) {
    if (!productId) return;
    const data = this.get();
    this.add(data.views, Number(productId));
    this.save(data);
  },

  search: function (keyword) {
    keyword = (keyword || "").trim().toLowerCase();
    if (keyword.length < 2) return;
    const data = this.get();
    this.add(data.searches, keyword);
    this.save(data);
  },

  clear: function () {
    localStorage.removeItem(this.KEY);
  }
};
