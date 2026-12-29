/* ============================================================
   intoPaws Studio — BÁN QUỐC TẾ QUA PAYPAL (Google Apps Script)
   File này nằm cùng project với Mã.gs (Code.gs).

   KHÓA BÍ MẬT KHÔNG ĐỂ Ở ĐÂY. Vào Cài đặt dự án → Thuộc tính tập lệnh (Script Properties), thêm:
     PAYPAL_CLIENT_ID = <Client ID>
     PAYPAL_SECRET    = <Secret>          ← chỉ bạn tự dán, không gửi cho ai
     PAYPAL_ENV       = sandbox           ← đổi thành live khi bán thật

   Luồng:
   1. Web gửi createOrder (market = "intl") → createOrder_ gọi intlQuoteLines_() tính lại tiền USD
      từ bảng giá VND trên server + phí ship theo nước, rồi intlCreate_() tạo đơn PayPal, trả link thanh toán.
   2. Khách trả trên trang PayPal → PayPal đưa về ket-qua.html?orderCode=...&pp=1
   3. ket-qua.html gọi checkOrder → intlCheckOrder_() "capture" (thu tiền) và kiểm tra
      PayPal nhận ĐÚNG số tiền server đã tính, rồi mới báo PAID.
   ============================================================ */

// Phải GIỐNG HỆT INTL trong config.js
const INTL = {
  RATE: 25700,
  FEE: 0.104,
  FIX: 0.30,
  MARKUP: 1.20,   // giá quốc tế +20% (chỉ giá món, không áp phí ship)
  weight: { "bat-bong": 1.0, "bat-sao": 1.0, "bat-jelly": 1.5, default: 0.1 },
  shipTable: [[0.5, 37], [1, 51], [1.5, 63], [2, 73]],
  shipPerExtraHalfKg: 10,
  countries: ["US", "CA", "GB", "AU", "NZ", "SG", "MY", "TH", "PH", "JP", "KR", "TW", "HK", "DE", "FR", "NL", "IT", "ES"]
};

// Tên tiếng Anh hiện trên hoá đơn PayPal của khách (không có thì dùng tên tiếng Việt)
const INTL_NAMES = {
  "bat-sao": "Star Bowl", "bat-bong": "Flower Bowl", "bat-jelly": "Jelly Bowl",
  "moc-khoa-resin": "Hand-painted Pet Keychain (resin)",
  "cookie-moc-khoa": "Cookie Keychain - drawn from your pet",
  "cookie-pop": "Cookie Phone Grip - drawn from your pet",
  "cookie-pop-click": "Cookie Phone Grip with clicker - drawn from your pet",
  "san-moc-khoa": "Cookie Keychain - ready-made",
  "san-pop": "Cookie Phone Grip - ready-made",
  "san-pop-click": "Cookie Phone Grip with clicker - ready-made",
  "noel-charm": "Christmas Charm 2026"
};

/* ---------- tính tiền (server là nơi quyết định giá) ---------- */
function intlUsd_(vnd) { return !vnd ? 0 : Math.ceil((vnd / INTL.RATE + INTL.FIX) / (1 - INTL.FEE) * (INTL.MARKUP || 1)) - 0.01; }
function cents_(n) { return Math.round(n * 100) / 100; }

function intlShip_(items) {
  let kg = 0;
  items.forEach(function (it) { kg += (INTL.weight[it.productId] || INTL.weight.default) * it.qty; });
  for (let i = 0; i < INTL.shipTable.length; i++) if (kg <= INTL.shipTable[i][0] + 1e-9) return INTL.shipTable[i][1];
  const last = INTL.shipTable[INTL.shipTable.length - 1];
  return last[1] + Math.ceil((kg - last[0]) / 0.5 - 1e-9) * INTL.shipPerExtraHalfKg;
}

/**
 * Đổi các dòng hàng đã kiểm tra trong createOrder_ (Mã.gs) sang USD.
 * lines: [{ p: PRICES[...], qty, charm, ... }] — GHI ĐÈ l.unit / l.total thành USD.
 * Trả { lines, sub, ship, total, currency }.
 */
function intlQuoteLines_(lines, country) {
  if (INTL.countries.indexOf(country) < 0) throw new Error("Sorry, we don't ship to this country yet");
  lines.forEach(function (l) {
    l.unit = cents_(intlUsd_(l.p.price) + (l.charm ? intlUsd_(CHARM_PRICE) : 0) + (l.dish ? intlUsd_(DISH_PRICE) : 0));
    l.total = cents_(l.unit * l.qty);
  });
  const sub = cents_(lines.reduce(function (s, l) { return s + l.total; }, 0));
  const ship = intlShip_(lines.map(function (l) { return { productId: l.it.productId, qty: l.qty }; }));
  return { lines: lines, sub: sub, ship: ship, total: cents_(sub + ship), currency: "USD" };
}

// chỉ cho PayPal đưa khách về đúng web của shop
const INTL_SITE = "https://intopaws.store/";
function safeUrl_(u) { u = String(u || ""); return u.indexOf(INTL_SITE) === 0 ? u : INTL_SITE + "ket-qua.html"; }

/** Gọi trong createOrder_ sau khi đã ghi Sheet. */
function intlCreate_(orderCode, quote, body) {
  let pp;
  try {
    pp = paypalCreateOrder_(orderCode, quote, safeUrl_(body.returnUrl), safeUrl_(body.cancelUrl || body.returnUrl));
    if (!pp.approveUrl) throw new Error("no approve link");
  } catch (e) {
    console.error("PayPal create", e);
    setPayStatus_(orderCode, "Lỗi tạo thanh toán");
    throw new Error("PayPal is unavailable right now, please try again");
  }
  PropertiesService.getScriptProperties().setProperty("pp_" + orderCode, JSON.stringify({ id: pp.paypalOrderId, total: quote.total }));
  return { ok: true, orderCode: orderCode, amount: quote.total, currency: "USD", checkoutUrl: pp.approveUrl };
}

/** Gọi trong checkOrder_ khi đơn là đơn PayPal. */
function intlCheckOrder_(orderCode, info, base, pp) {
  base.currency = "USD";
  if (info.pay === "Đã thanh toán") return Object.assign(base, { status: "PAID" });
  if (info.pay === "Đã huỷ") return Object.assign(base, { status: "CANCELLED" });
  const r = paypalCaptureAndVerify_(pp.id, pp.total);
  if (r.status === "PAID") {
    appendNote_(orderCode, "PayPal " + r.captureId + " · " + r.payerEmail + " · giao tới: " + r.shipAddress);
    markPaid_(orderCode);
    return Object.assign(base, { status: "PAID", amount: r.amount });
  }
  if (r.warning) appendNote_(orderCode, "⚠ " + r.warning);
  if (r.status === "CANCELLED") { setPayStatus_(orderCode, "Đã huỷ"); return Object.assign(base, { status: "CANCELLED" }); }
  return Object.assign(base, { status: "PENDING" });
}

/** Ghi thêm vào cột "Ghi chú đơn" ở dòng đầu của đơn. */
function appendNote_(orderCode, text) {
  const sh = getSheet_(), n = sh.getLastRow(); if (n < 2) return;
  const codes = sh.getRange(2, COL("Mã đơn"), n - 1, 1).getValues();
  for (let i = 0; i < codes.length; i++) if (String(codes[i][0]) === String(orderCode)) {
    const cell = sh.getRange(i + 2, COL("Ghi chú đơn"));
    const old = String(cell.getValue() || "");
    if (old.indexOf(text) < 0) cell.setValue(old ? old + "\n" + text : text);
    return;
  }
}

/* ---------- gọi API PayPal ---------- */
function paypalBase_() {
  return PropertiesService.getScriptProperties().getProperty("PAYPAL_ENV") === "live"
    ? "https://api-m.paypal.com" : "https://api-m.sandbox.paypal.com";
}

function paypalToken_() {
  const cache = CacheService.getScriptCache(), key = "pp_token_" + paypalBase_();
  const hit = cache.get(key);
  if (hit) return hit;
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty("PAYPAL_CLIENT_ID"), secret = props.getProperty("PAYPAL_SECRET");
  if (!id || !secret) throw new Error("PayPal is not configured yet");
  const res = UrlFetchApp.fetch(paypalBase_() + "/v1/oauth2/token", {
    method: "post",
    headers: { Authorization: "Basic " + Utilities.base64Encode(id + ":" + secret) },
    payload: { grant_type: "client_credentials" },
    muteHttpExceptions: true
  });
  const data = JSON.parse(res.getContentText());
  if (res.getResponseCode() !== 200) throw new Error("PayPal auth failed");
  cache.put(key, data.access_token, Math.max(60, Math.min(21600, data.expires_in - 300)));
  return data.access_token;
}

function paypalFetch_(method, path, body, requestId) {
  const headers = { Authorization: "Bearer " + paypalToken_(), "Content-Type": "application/json" };
  if (requestId) headers["PayPal-Request-Id"] = requestId;   // gửi lại cùng id = không bị tạo / thu tiền 2 lần
  const opts = { method: method, headers: headers, muteHttpExceptions: true };
  if (body) opts.payload = JSON.stringify(body);
  const res = UrlFetchApp.fetch(paypalBase_() + path, opts);
  const text = res.getContentText();
  return { code: res.getResponseCode(), data: text ? JSON.parse(text) : {} };
}

/** Tạo đơn PayPal. Trả { paypalOrderId, approveUrl }. */
function paypalCreateOrder_(orderCode, quote, returnUrl, cancelUrl) {
  const sep = returnUrl.indexOf("?") < 0 ? "?" : "&";
  const body = {
    intent: "CAPTURE",
    purchase_units: [{
      reference_id: String(orderCode),
      custom_id: String(orderCode),
      invoice_id: "IP-" + orderCode,
      description: "intoPaws Studio order " + orderCode,
      amount: {
        currency_code: "USD", value: quote.total.toFixed(2),
        breakdown: {
          item_total: { currency_code: "USD", value: quote.sub.toFixed(2) },
          shipping: { currency_code: "USD", value: quote.ship.toFixed(2) }
        }
      },
      items: quote.lines.map(function (l) {
        return { name: String(INTL_NAMES[l.it.productId] || l.p.name).slice(0, 80) + (l.p.sizeEn ? " - " + l.p.sizeEn : "") + (l.charm ? " + engraved charm" : "") + (l.dish ? " + shallow dish" : ""), quantity: String(l.qty),
                 unit_amount: { currency_code: "USD", value: l.unit.toFixed(2) }, category: "PHYSICAL_GOODS" };
      })
    }],
    payment_source: { paypal: { experience_context: {
      brand_name: "intoPaws Studio",
      shipping_preference: "GET_FROM_FILE",     // khách xác nhận địa chỉ trên PayPal (cần cho Seller Protection)
      user_action: "PAY_NOW",
      return_url: returnUrl + sep + "orderCode=" + encodeURIComponent(orderCode) + "&pp=1",
      cancel_url: cancelUrl + sep + "orderCode=" + encodeURIComponent(orderCode) + "&pp=1&cancel=true"
    } } }
  };
  const r = paypalFetch_("post", "/v2/checkout/orders", body, "create-" + orderCode);
  if (r.code >= 300) throw new Error("PayPal could not create the order: " + JSON.stringify(r.data).slice(0, 300));
  const link = (r.data.links || []).filter(function (x) { return x.rel === "payer-action" || x.rel === "approve"; })[0];
  return { paypalOrderId: r.data.id, approveUrl: link && link.href };
}

/**
 * Thu tiền (hoặc đọc lại kết quả nếu đã thu) và KIỂM TRA số tiền.
 * Trả { status: "PAID" | "PENDING" | "CANCELLED", amount, captureId, shipCountry, shipAddress, payerEmail, warning }
 */
function paypalCaptureAndVerify_(paypalOrderId, expectedTotal) {
  let r = paypalFetch_("post", "/v2/checkout/orders/" + paypalOrderId + "/capture", {}, "capture-" + paypalOrderId);
  if (r.code === 422) r = paypalFetch_("get", "/v2/checkout/orders/" + paypalOrderId);   // đã capture rồi / khách chưa duyệt
  const o = r.data || {};
  if (o.status === "VOIDED") return { status: "CANCELLED" };
  if (o.status !== "COMPLETED") return { status: "PENDING" };
  const pu = (o.purchase_units || [])[0] || {};
  const cap = ((pu.payments || {}).captures || [])[0] || {};
  const amt = cap.amount || {};
  const ship = pu.shipping || {};
  const ok = cap.status === "COMPLETED" && amt.currency_code === "USD" && Math.abs(parseFloat(amt.value) - expectedTotal) < 0.005;
  return {
    status: ok ? "PAID" : "PENDING",
    warning: ok ? "" : "Amount/status mismatch: " + amt.value + " " + amt.currency_code + " " + cap.status,
    amount: parseFloat(amt.value || 0),
    captureId: cap.id || "",
    payerEmail: (o.payer || {}).email_address || "",
    shipCountry: (ship.address || {}).country_code || "",
    shipAddress: ship.address ? [ (ship.name || {}).full_name, ship.address.address_line_1, ship.address.address_line_2,
      ship.address.admin_area_2, ship.address.admin_area_1, ship.address.postal_code, ship.address.country_code ].filter(String).join(", ") : ""
  };
}

/* ---------- chạy thử: chọn hàm testPayPalSetup rồi bấm "Chạy" ---------- */
function testPayPalSetup() {
  const lines = [{ p: PRICES["bat-bong"], qty: 1, charm: false, it: { productId: "bat-bong" } },
                 { p: PRICES["san-moc-khoa"], qty: 2, charm: false, it: { productId: "san-moc-khoa" } }];
  const q = intlQuoteLines_(lines, "US");
  Logger.log("Tiền hàng " + q.sub + " · ship " + q.ship + " · tổng " + q.total + " USD");   // mong đợi 29.97 · 63 · 92.97
  Logger.log("Kết nối PayPal: " + (paypalToken_() ? "OK" : "lỗi"));
}

/* ---------- CHUYỂN KHOẢN VIETQR cho khách VN (shop xác nhận tay khi tiền về) ----------
   Script Properties (bạn tự nhập):
     VN_BANK_BIN     = mã ngân hàng 6 số theo NAPAS (vd Vietcombank 970436)
     VN_ACCOUNT_NO   = số tài khoản nhận tiền
     VN_ACCOUNT_NAME = tên chủ tài khoản (in hoa, không dấu)
     VN_BANK_NAME    = tên ngân hàng hiện cho khách (vd Vietcombank)
   Chưa nhập đủ thì web vẫn chạy như cũ (shop nhắn khách thông tin chuyển khoản). */
function vnPay_(orderCode) {
  const p = PropertiesService.getScriptProperties();
  const bin = String(p.getProperty("VN_BANK_BIN") || "").trim();
  const acc = String(p.getProperty("VN_ACCOUNT_NO") || "").replace(/\s/g, "");
  if (!/^\d{6}$/.test(bin) || !/^[0-9A-Za-z]{4,19}$/.test(acc)) return null;
  return { bin: bin, acc: acc, name: String(p.getProperty("VN_ACCOUNT_NAME") || "").slice(0, 50),
           bank: String(p.getProperty("VN_BANK_NAME") || "").slice(0, 40), memo: "IP" + orderCode };
}
