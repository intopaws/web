# Ghi chú: Meta Pixel (quảng cáo Facebook / Instagram)

Cập nhật 13/12/2026.

- **Pixel:** "intoPaws Website", ID `1138405239012791`, nằm trong doanh nghiệp **intoPaws** trên Meta Business, đã nối với tài khoản quảng cáo `27361857710107510`.
- **Code:** `meta-pixel.js` (nạp sau `analytics.js`, trước `app.js` / `ket-qua.js`, trong cả `index.html` và `ket-qua.html`).
- **Sự kiện gửi cho Meta:**
  - `PageView`: mỗi lần mở web.
  - `ViewContent`: mở trang Tất cả / Bát / Keychain / Cookie / Noel (`showPage` trong `app.js`).
  - `AddToCart`: khi thêm vào giỏ (`addToCart` trong `app.js`).
  - `Purchase`: trong `ket-qua.js`. Khách VN thì gửi khi đặt đơn xong (chế độ nhắn tin / VietQR). Khách quốc tế thì gửi khi PayPal báo đã thanh toán. Mỗi mã đơn chỉ gửi 1 lần.
- Tiền tệ: `VND` cho thị trường vn, `USD` cho intl.
- Không gửi tên, SĐT, email, địa chỉ khách cho Meta.
- **Xác minh tên miền:** thẻ `<meta name="facebook-domain-verification" ...>` trong `<head>` của `index.html`. Đừng xoá, xoá là Meta bỏ xác minh.
- **Content-Security-Policy** (dòng `<meta http-equiv=...>` đầu 2 file HTML) đã cho phép `connect.facebook.net` và `www.facebook.com`. Thêm dịch vụ mới thì nhớ thêm tên miền của nó vào đây, không thì trình duyệt chặn.
- Kiểm tra: Meta Events Manager → intoPaws Website → Kiểm tra sự kiện (Test events).
