/* intoPaws Studio — trang kết quả đặt hàng / thanh toán */
(function () {
  const C = window.INTOPAWS, box = document.getElementById("result");
  const q = new URLSearchParams(location.search);
  let code = q.get("orderCode");
  try { code = code || localStorage.getItem("ip_last_order"); } catch (e) {}
  code = String(code || "").replace(/\D/g, "").slice(0, 20);   // mã đơn chỉ gồm số: chặn chèn mã độc qua đường link
  let EN = !!q.get("pp");
  try { EN = EN || localStorage.getItem("ip_market") === "intl"; } catch (e) {}
  if (EN) document.documentElement.lang = "en";
  const contact = EN ? `<a href="${C.contact.instagram}">Instagram @intopaws.studio</a>`
    : `<a href="${C.contact.zalo}">Zalo ${C.contact.zaloNumber}</a> hoặc <a href="${C.contact.instagram}">IG @intopaws.studio</a>`;
  const money = d => d.currency === "USD" ? "$" + Number(d.amount || 0).toFixed(2) + " USD" : Number(d.amount || 0).toLocaleString("vi-VN") + "đ";

  function show(html) { box.innerHTML = html; }

  /* ---- Meta Pixel: gửi Purchase 1 lần cho mỗi đơn (meta-pixel.js) ---- */
  function pixelPurchase(value, currency) {
    if (!window.ipFbPurchase || !code) return;
    let o = null;
    try { o = JSON.parse(localStorage.getItem("ip_px_order") || "null"); } catch (e) {}
    if (o && String(o.code) !== String(code)) o = null;
    window.ipFbPurchase(code, value || (o && o.value) || 0, currency || (o && o.currency) || (EN ? "USD" : "VND"), o && o.ids);
    try { localStorage.removeItem("ip_px_order"); } catch (e) {}
  }

  /* ---- VietQR (chuẩn NAPAS 247): mã QR chuyển khoản có sẵn số tiền + nội dung ---- */
  const tlv = (id, v) => id + String(v.length).padStart(2, "0") + v;
  function crc16(str) {
    let c = 0xFFFF;
    for (let i = 0; i < str.length; i++) {
      c ^= str.charCodeAt(i) << 8;
      for (let j = 0; j < 8; j++) c = c & 0x8000 ? ((c << 1) ^ 0x1021) & 0xFFFF : (c << 1) & 0xFFFF;
    }
    return c.toString(16).toUpperCase().padStart(4, "0");
  }
  function vietqr(p) {
    const acct = tlv("00", "A000000727") + tlv("01", tlv("00", p.bin) + tlv("01", p.acc)) + tlv("02", "QRIBFTTA");
    const body = tlv("00", "01") + tlv("01", "12") + tlv("38", acct) + tlv("53", "704") +
      tlv("54", String(p.amount)) + tlv("58", "VN") + tlv("62", tlv("08", p.memo)) + "6304";
    return body + crc16(body);
  }
  function qrSvg(q) {
    const n = q.size, b = 4; let d = "";
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c + b},${r + b}h1v1h-1z`;
    return `<svg viewBox="0 0 ${n + 2 * b} ${n + 2 * b}" width="240" height="240" shape-rendering="crispEdges" role="img" aria-label="Mã VietQR thanh toán">
      <rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#1b1210"/></svg>`;
  }
  function qrPng(q) {
    const n = q.size, b = 4, s = 10, cv = document.createElement("canvas");
    cv.width = cv.height = (n + 2 * b) * s;
    const g = cv.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = "#1b1210";
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) g.fillRect((c + b) * s, (r + b) * s, s, s);
    return cv.toDataURL("image/png");
  }
  // thông tin chuyển khoản do máy chủ trả về lúc đặt đơn (app.js lưu tạm trong tab này)
  function payInfo(code) {
    try {
      const p = JSON.parse(sessionStorage.getItem("ip_pay") || "null");
      if (!p || String(p.code) !== String(code)) return null;
      p.amount = Math.round(Number(p.amount));
      if (!/^\d{6}$/.test(p.bin) || !/^[0-9A-Za-z]{4,19}$/.test(p.acc) || !/^[A-Z0-9]{1,25}$/.test(p.memo) || !(p.amount > 0)) return null;
      return p;
    } catch (e) { return null; }
  }
  const escH = v => String(v == null ? "" : v).replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  function qrBlock(p) {
    const q = window.IPQR && window.IPQR(vietqr(p));
    if (!q) return "";
    const vnd = p.amount.toLocaleString("vi-VN") + "đ";
    return `<div class="box qr-box">
        <p class="mono qr-h">[ QUÉT MÃ ĐỂ THANH TOÁN ]</p>
        <div class="qr">${qrSvg(q)}</div>
        <p class="qr-amt">${vnd}</p>
        <dl class="qr-info">
          <dt>Nội dung CK</dt><dd><b>${escH(p.memo)}</b> <button type="button" class="copy mono" data-copy="${escH(p.memo)}">chép</button></dd>
          ${p.bank ? `<dt>Ngân hàng</dt><dd>${escH(p.bank)}</dd>` : ""}
          <dt>Số tài khoản</dt><dd>${escH(p.acc)} <button type="button" class="copy mono" data-copy="${escH(p.acc)}">chép</button></dd>
          ${p.name ? `<dt>Chủ tài khoản</dt><dd>${escH(p.name)}</dd>` : ""}
          <dt>Số tiền</dt><dd>${vnd} <button type="button" class="copy mono" data-copy="${p.amount}">chép</button></dd>
        </dl>
        <p><a class="btn" download="intopaws-${escH(p.memo)}.png" href="${qrPng(q)}">Lưu ảnh mã QR</a></p>
        <p class="small">Mở app ngân hàng, MoMo hoặc ZaloPay → <b>Quét mã</b> (đặt trên điện thoại thì lưu ảnh rồi chọn <b>quét từ ảnh</b>).
          Số tiền và nội dung đã điền sẵn, bạn giữ nguyên giúp mình nhé. Shop thấy tiền về sẽ nhắn xác nhận đơn qua IG/Zalo 🩵</p>
      </div>`;
  }
  box.addEventListener("click", e => {
    const b = e.target.closest("[data-copy]"); if (!b) return;
    const done = () => { const t = b.textContent; b.textContent = "đã chép ✓"; setTimeout(() => b.textContent = t, 1500); };
    if (navigator.clipboard) navigator.clipboard.writeText(b.dataset.copy).then(done, () => {}); });
  function success(d) {
    try { localStorage.removeItem("ip_cart"); localStorage.removeItem("ip_last_order"); } catch (e) {}
    pixelPurchase(Number(d.amount) || 0, d.currency === "USD" ? "USD" : (d.currency ? "VND" : ""));
    if (EN || d.currency === "USD") return show(`<figure class="frame polaroid"><img src="images/hero-meo-an.webp" alt=""><figcaption>thank you!</figcaption></figure>
      <h1 class="title" style="font-size:3.4rem">order confirmed</h1>
      <div class="box">
        <p><b>Order no.:</b> ${code}</p>
        <p><b>Paid:</b> ${money(d)}</p>
        <p>We'll message you on <b>Instagram / WhatsApp</b> to confirm your order${d.hasCustom ? " and send your pet sketch for approval" : ""} 🩵</p>
        <p class="small">Questions? Message ${contact} with your order number.</p>
      </div>
      <p style="margin-top:1.5rem"><a class="btn" href="./">Back to shop</a></p>`);
    show(`<figure class="frame polaroid"><img src="images/hero-meo-an.webp" alt=""><figcaption>cảm ơn bạn nhen!</figcaption></figure>
      <h1 class="title" style="font-size:3.4rem">đặt hàng thành công</h1>
      <div class="box">
        <p><b>Mã đơn:</b> ${code}</p>
        <p><b>Đã thanh toán:</b> ${money(d)}</p>
        <p>Shop sẽ nhắn bạn qua <b>IG/Zalo</b> để xác nhận đơn${d.hasCustom ? " và gửi bản vẽ Pet Design để bạn duyệt" : ""} nhen 🩵</p>
        <p class="small">Cần hỏi gì thêm, bạn nhắn ${contact} kèm mã đơn nhé.</p>
      </div>
      <p style="margin-top:1.5rem"><a class="btn" href="./">Về trang chủ</a></p>`);
  }
  function cancelled() {
    if (EN) return show(`<h1 class="title" style="font-size:3rem">payment not completed</h1>
      <div class="box"><p>Order ${code || ""} was not paid or was cancelled. Your cart is still saved, you can check out again any time.</p>
      <p class="small">If you were charged but still see this page, message ${contact} with your order number.</p></div>
      <p style="margin-top:1.5rem"><a class="btn" href="./">Back to cart</a></p>`);
    show(`<h1 class="title" style="font-size:3rem">chưa thanh toán</h1>
      <div class="box"><p>Đơn ${code || ""} chưa được thanh toán hoặc đã huỷ. Giỏ hàng của bạn vẫn còn nguyên, bạn có thể đặt lại bất cứ lúc nào nhen 🥺</p>
      <p class="small">Nếu bạn đã chuyển khoản mà vẫn thấy trang này, nhắn ngay ${contact} kèm mã đơn để shop kiểm tra.</p></div>
      <p style="margin-top:1.5rem"><a class="btn" href="./">Quay lại giỏ hàng</a></p>`);
  }
  function waiting() {
    if (EN) return show(`<div class="spinner"></div><p>Confirming your PayPal payment for order ${code}…</p>
      <p class="small">This page checks again automatically. If it takes more than 10 minutes, message ${contact}.</p>`);
    show(`<div class="spinner"></div><p>Shop chưa nhận được tiền của đơn ${code}. Nếu bạn vừa chuyển khoản, đợi một chút nhen…</p>
      <p class="small">Trang tự kiểm tra lại. Quá 10 phút vẫn chưa xong, bạn nhắn ${contact}.</p>`);
  }

  // Chế độ nhắn tin: đơn đã ghi nhận, shop sẽ nhắn khách để xác nhận và gửi thông tin chuyển khoản
  if (q.get("chat") && code) {
    try { localStorage.removeItem("ip_cart"); localStorage.removeItem("ip_last_order"); } catch (e) {}
    document.title = "Đặt hàng thành công — intoPaws Studio";
    const pay = payInfo(code);
    pixelPurchase(pay ? pay.amount : 0, "VND");
    show(`<figure class="frame polaroid"><img src="images/hero-meo-an.webp" alt=""><figcaption>cảm ơn bạn nhen!</figcaption></figure>
      <h1 class="title" style="font-size:3.4rem">đặt hàng thành công</h1>
      <div class="box">
        <p><b>Mã đơn:</b> ${String(code).replace(/\D/g, "")}</p>
        ${pay ? "<p>Bạn chuyển khoản theo mã QR bên dưới để hoàn tất đơn nhé.</p>" : "<p>Shop sẽ nhắn bạn qua <b>IG/Zalo</b> bạn đã để lại để xác nhận đơn và gửi thông tin chuyển khoản nhen 🩵</p>"}
        <p class="small">Cần hỏi gì thêm, bạn nhắn ${contact} kèm mã đơn nhé.</p>
      </div>
      ${pay ? qrBlock(pay) : ""}
      <p style="margin-top:1.5rem"><a class="btn" href="./">Về trang chủ</a></p>`);
    return;
  }
  if (!code) { cancelled(); return; }
  let tries = 0;
  async function check() {
    tries++;
    try {
      const r = await fetch(`${C.API_URL}?action=checkOrder&orderCode=${encodeURIComponent(code)}`);
      const d = await r.json();
      if (d.status === "PAID") return success(d);
      if (d.status === "CANCELLED" || d.status === "EXPIRED") return cancelled();
      waiting();
    } catch (e) { if (tries > 3) return show(EN ? `<p>We couldn't check the payment right now. Please message ${contact} with order number <b>${code}</b>.</p>` : `<p>Không kiểm tra được thanh toán lúc này. Bạn nhắn ${contact} kèm mã đơn <b>${code}</b> để shop xác nhận nhen.</p>`); }
    if (tries < 40) setTimeout(check, 8000);
  }
  if (q.get("cancel") === "true" && q.get("status") !== "PAID") { cancelled(); } else { check(); }
})();
