/* ============================================================
   intoPaws Studio — BÁN QUỐC TẾ QUA PAYPAL (Google Apps Script)
   Dán file này thành một file mới tên "PayPal.gs" trong project Apps Script
   đang chạy web (cùng project với Code.gs).

   KHÓA BÍ MẬT KHÔNG ĐỂ Ở ĐÂY. Vào Project Settings → Script Properties, thêm:
     PAYPAL_CLIENT_ID = <Client ID>
     PAYPAL_SECRET    = <Secret>          ← chỉ bạn tự dán, không gửi cho ai
     PAYPAL_ENV       = sandbox           ← đổi thành live khi bán thật

   Luồng:
   1. Web gửi createOrder (market = "intl") → intlCreateOrder_() tính lại tiền USD
      từ bảng giá VND trên server + phí ship theo nước, tạo đơn PayPal, trả link thanh toán.
   2. Khách trả trên trang PayPal → PayPal đưa về ket-qua.html?orderCode=...&pp=1
   3. ket-qua.html gọi checkOrder → intlCheckOrder_() "capture" (thu tiền) và kiểm tra
      PayPal nhận ĐÚNG số tiền server đã tính, rồi mới báo PAID.
   ============================================================ */

// Phải GIỐNG HỆT INTL trong config.js
const INTL = {
  RATE: 25700,
  FEE: 0.104,
  FIX: 0.30,
  weight: { "bat-bong": 1.0, "bat-sao": 1.0, "bat-jelly": 1.5, default: 0.1 },
  shipTable: [[0.5, 37], [1, 51], [1.5, 63], [2, 73]],
  shipPerExtraHalfKg: 10,
  countries: ["US", "CA", "GB", "AU", "NZ", "SG", "MY", "TH", "PH", "JP", "KR", "TW", "HK", "DE", "FR", "NL", "IT", "ES"]
};

/* ---------- tính tiền (server là nơi quyết định giá) ---------- */
function intlUsd_(vnd) { return Math.ceil((vnd / INTL.RATE + INTL.FIX) / (1 - INTL.FEE)) - 0.01; }
function cents_(n) { return Math.round(n * 100) / 100; }

function intlShip_(items) {
  let kg = 0;
  items.forEach(function (it) { kg += (INTL.weight[it.productId] || INTL.weight.default) * it.qty; });
  for (let i = 0; i < INTL.shipTable.length; i++) if (kg <= INTL.shipTable[i][0] + 1e-9) return INTL.shipTable[i][1];
  const last = INTL.shipTable[INTL.shipTable.length - 1];
  return last[1] + Math.ceil((kg - last[0]) / 0.5 - 1e-9) * INTL.shipPerExtraHalfKg;
}

/**
 * Tính lại toàn bộ đơn bằng USD.
 * @param items   mảng {productId, qty, options} khách gửi lên (KHÔNG tin giá từ web)
 * @param country mã nước 2 chữ
 * @param priceVnd hàm (productId) => giá VND trên server (lấy từ bảng PRICES trong Code.gs)
 * @param charmVnd giá charm VND trên server
 */
function intlQuote_(items, country, priceVnd, charmVnd) {
  if (INTL.countries.indexOf(country) < 0) throw new Error("We don't ship to this country yet");
  if (!items || !items.length) throw new Error("Cart is empty");
  const lines = items.map(function (it) {
    const vnd = priceVnd(it.productId);
    if (!vnd) throw new Error("Unknown product: " + it.productId);
    const qty = Math.max(1, Math.min(20, parseInt(it.qty, 10) || 1));
    const unit = cents_(intlUsd_(vnd) + (it.options && it.options.charm ? intlUsd_(charmVnd) : 0));
    return { productId: it.productId, qty: qty, unit: unit, total: cents_(unit * qty) };
  });
  const sub = cents_(lines.reduce(function (s, l) { return s + l.total; }, 0));
  const ship = intlShip_(lines);
  return { lines: lines, sub: sub, ship: ship, total: cents_(sub + ship), currency: "USD" };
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
  const res = UrlFetchApp.fetch(paypalBase_() + path, {
    method: method, headers: headers, muteHttpExceptions: true,
    payload: body ? JSON.stringify(body) : undefined
  });
  const text = res.getContentText();
  return { code: res.getResponseCode(), data: text ? JSON.parse(text) : {} };
}

/**
 * Tạo đơn PayPal. Trả { paypalOrderId, approveUrl }.
 * names: hàm (productId) => tên hiển thị (tiếng Anh nếu có)
 */
function paypalCreateOrder_(orderCode, quote, returnUrl, cancelUrl, names) {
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
        return { name: String(names(l.productId)).slice(0, 127), quantity: String(l.qty),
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
  if (r.code >= 300) throw new Error("PayPal could not create the order");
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

/* ---------- chạy thử (chọn hàm này rồi bấm Run trong trình soạn Apps Script) ---------- */
function testPayPalSetup() {
  const q = intlQuote_([{ productId: "bat-bong", qty: 1, options: {} }, { productId: "san-moc-khoa", qty: 2, options: {} }], "US",
    function (id) { return { "bat-bong": 319000, "san-moc-khoa": 97000 }[id]; }, 49000);
  Logger.log(JSON.stringify(q));                  // mong đợi: sub 24.97, ship 63, total 87.97
  Logger.log("Token OK: " + !!paypalToken_());    // mong đợi: true (Client ID / Secret đúng)
}
