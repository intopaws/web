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
  function success(d) {
    try { localStorage.removeItem("ip_cart"); localStorage.removeItem("ip_last_order"); } catch (e) {}
    if (EN || d.currency === "USD") return show(`<figure class="frame polaroid"><img src="images/hero-meo-an.jpg" alt=""><figcaption>thank you!</figcaption></figure>
      <h1 class="title" style="font-size:3.4rem">order confirmed</h1>
      <div class="box">
        <p><b>Order no.:</b> ${code}</p>
        <p><b>Paid:</b> ${money(d)}</p>
        <p>We'll message you on <b>Instagram / WhatsApp</b> to confirm your order${d.hasCustom ? " and send your pet sketch for approval" : ""} 🩵</p>
        <p class="small">Questions? Message ${contact} with your order number.</p>
      </div>
      <p style="margin-top:1.5rem"><a class="btn" href="./">Back to shop</a></p>`);
    show(`<figure class="frame polaroid"><img src="images/hero-meo-an.jpg" alt=""><figcaption>cảm ơn bạn nhen!</figcaption></figure>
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
    show(`<figure class="frame polaroid"><img src="images/hero-meo-an.jpg" alt=""><figcaption>cảm ơn bạn nhen!</figcaption></figure>
      <h1 class="title" style="font-size:3.4rem">đặt hàng thành công</h1>
      <div class="box">
        <p><b>Mã đơn:</b> ${String(code).replace(/\D/g, "")}</p>
        <p>Shop sẽ nhắn bạn qua <b>IG/Zalo</b> bạn đã để lại để xác nhận đơn và gửi thông tin chuyển khoản nhen 🩵</p>
        <p class="small">Cần hỏi gì thêm, bạn nhắn ${contact} kèm mã đơn nhé.</p>
      </div>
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
