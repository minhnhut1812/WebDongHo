/**
 * tracking.js - Theo dõi hành vi người dùng (chỉ lưu trên trình duyệt, phục vụ gợi ý sản phẩm).
 * Dùng ở các trang khác:  NWTrack.view(productId)  khi mở chi tiết sản phẩm
 *                         NWTrack.search("rolex")   khi người dùng tìm kiếm
 */
(function () {
  const KEY = "nw_track", MAX = 30;
  function read() { try { return JSON.parse(localStorage.getItem(KEY)) || { views: [], searches: [] }; } catch (e) { return { views: [], searches: [] }; } }
  function write(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} }
  function push(arr, v) { const i = arr.indexOf(v); if (i >= 0) arr.splice(i, 1); arr.unshift(v); arr.length = Math.min(arr.length, MAX); }
  window.NWTrack = {
    view(id) { if (!id) return; const d = read(); push(d.views, Number(id)); write(d); },
    search(kw) { kw = (kw || "").trim().toLowerCase(); if (kw.length < 2) return; const d = read(); push(d.searches, kw); write(d); },
    get: read,
    clear() { localStorage.removeItem(KEY); },
  };
})();
