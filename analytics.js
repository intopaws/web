/* ============================================================
   intoPaws Studio — ĐẾM LƯỢT XEM (GoatCounter)
   Xem số liệu: https://intopaws.goatcounter.com
   - Mỗi "trang" của web (#bat, #cookie…) được đếm như 1 trang riêng.
   - Nút quan trọng được đếm thành sự kiện (tab "Events" trên GoatCounter).
   - Không gửi mã đơn, tên, SĐT hay bất kỳ thông tin nào của khách.
   File này phải nạp TRƯỚC app.js.
   ============================================================ */
(function () {
  var PAGE_NAMES = {
    "top": "Trang chủ", "tat-ca": "Tất cả sản phẩm", "bat": "Bát ăn", "keychain": "Keychain custom",
    "cookie": "Cookie", "noel": "Noel", "dat-hang": "Cách đặt hàng"
  };
  var queue = [], tries = 0;

  function ready() { return window.goatcounter && typeof window.goatcounter.count === "function"; }
  function flush() {
    if (ready()) { while (queue.length) window.goatcounter.count(queue.shift()); return; }
    if (++tries < 60) setTimeout(flush, 500);   // count.js chưa tải xong: thử lại tối đa 30 giây
  }
  function send(o) { queue.push(o); flush(); }

  // Đếm 1 trang. id = tên trang trong web (top, bat, cookie…)
  window.ipPage = function (id) {
    send({ path: "/" + (id === "top" ? "" : id), title: PAGE_NAMES[id] || id });
  };
  // Đếm 1 sự kiện (bấm nút…)
  window.ipTrack = function (name, title) {
    send({ path: name, title: title || name, event: true });
  };

  // Trang kết quả đặt hàng: chỉ đếm đường dẫn, KHÔNG gửi mã đơn trên link
  if (/ket-qua/.test(location.pathname)) {
    var chat = /[?&]chat=1/.test(location.search);
    send({ path: "/ket-qua", title: "Trang kết quả đặt hàng" });
    send({ path: chat ? "dat-hang-thanh-cong" : "mo-trang-ket-qua-thanh-toan", title: chat ? "Đặt hàng thành công" : "Mở trang kết quả thanh toán", event: true });
  }

  // Các nút đáng đếm (bấm ở đâu trên trang cũng bắt được)
  document.addEventListener("click", function (e) {
    var t = e.target.closest && e.target.closest("#cartBtn, #payBtn, #marketBtn, #noelLink, a[href*='instagram.com'], a[href*='zalo.me'], a[href*='tiktok.com'], a[href*='facebook.com']");
    if (!t) return;
    if (t.id === "cartBtn") return window.ipTrack("mo-gio-hang", "Mở giỏ hàng");
    if (t.id === "payBtn") return window.ipTrack("bam-dat-hang", "Bấm Đặt hàng / Pay");
    if (t.id === "marketBtn") return window.ipTrack("doi-vnd-usd", "Đổi VND / USD");
    if (t.id === "noelLink") return window.ipTrack("mo-link-noel", "Mở link thiết kế Noel");
    var h = t.getAttribute("href") || "";
    var site = /instagram/.test(h) ? "instagram" : /zalo/.test(h) ? "zalo" : /tiktok/.test(h) ? "tiktok" : "facebook";
    window.ipTrack("link-" + site, "Bấm link " + site);
  }, true);
})();
