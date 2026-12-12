/* ============================================================
   intoPaws Studio — META PIXEL (quảng cáo Facebook / Instagram)
   Pixel: "intoPaws Website" — ID 1138405239012791 (doanh nghiệp intoPaws trên Meta Business)
   Xem số liệu: Meta Events Manager → intoPaws Website.
   - Sự kiện gửi đi: PageView, ViewContent (mở trang sản phẩm), AddToCart, Purchase.
   - Purchase: khách VN = lúc đặt đơn xong (trang kết quả, chế độ nhắn tin);
               khách quốc tế = lúc PayPal báo đã thanh toán.
   - Không gửi tên, SĐT, email hay địa chỉ của khách cho Meta.
   File này phải nạp TRƯỚC app.js và ket-qua.js.
   ============================================================ */
(function () {
  var PIXEL_ID = "1138405239012791";

  /* đoạn nạp chuẩn của Meta (fbevents.js) */
  !function (f, b, e, v, n, t, s) {
    if (f.fbq) return; n = f.fbq = function () {
      n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
    };
    if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = "2.0";
    n.queue = []; t = b.createElement(e); t.async = !0;
    t.src = v; s = b.getElementsByTagName(e)[0];
    s.parentNode.insertBefore(t, s);
  }(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");

  window.fbq("init", PIXEL_ID);
  window.fbq("track", "PageView");

  // Gửi 1 sự kiện. opts.eventID dùng để Meta không đếm trùng (vd. mã đơn).
  window.ipFb = function (name, params, opts) {
    try { window.fbq("track", name, params || {}, opts || {}); } catch (e) {}
  };

  // Purchase chỉ gửi 1 lần cho mỗi mã đơn (khách tải lại trang kết quả cũng không đếm thêm)
  window.ipFbPurchase = function (code, value, currency, ids) {
    code = String(code || "");
    if (!code) return;
    var key = "ip_px_done_" + code;
    try { if (localStorage.getItem(key)) return; localStorage.setItem(key, "1"); } catch (e) {}
    var p = { value: Number(value) || 0, currency: currency || "VND", content_type: "product" };
    if (ids && ids.length) p.content_ids = ids;
    window.ipFb("Purchase", p, { eventID: "order-" + code });
  };
})();
