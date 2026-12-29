/* ============================================================
   intoPaws Studio — CẤU HÌNH WEBSITE
   Sửa giá / sản phẩm ở đây. Nhớ sửa GIỐNG HỆT trong file
   apps-script/Code.gs (bảng PRICES và COLORS) — server tính lại tiền
   theo bảng đó để khách không sửa giá được.
   ============================================================ */

window.INTOPAWS = {
  // Dán link Web App của Google Apps Script vào đây (xem HUONG-DAN.md, bước 3)
  API_URL: "https://script.google.com/macros/s/AKfycbxbVRxWuR1fuKQapcVyJSo4YwI-6YygyhW0QVMc8ULI4Bn1IM_5oN8o5hTkHTYPK2gHPQ/exec",

  /* ---------- BÁN QUỐC TẾ (USD · PayPal) ----------
     Giá USD mỗi món = làm tròn lên ((giá VND / RATE + FIX) / (1 - FEE) × MARKUP) rồi trừ 0.01  → vd 319K = $17.99
     (đã cộng sẵn phí PayPal ~4.4% + chênh lệch đổi tiền ~4% + dự phòng).
     Nhớ sửa GIỐNG HỆT hằng INTL trong Apps Script (file PayPal.gs): server tính lại tiền theo đó. */
  INTL: {
    RATE: 25700,           // 1 USD = ? VND (để thấp hơn tỷ giá ngân hàng một chút cho an toàn)
    FEE: 0.104,            // % phí PayPal + chênh lệch đổi tiền
    FIX: 0.30,             // phí cố định PayPal mỗi đơn (USD)
    MARKUP: 1.20,          // giá bán quốc tế cao hơn bao nhiêu (1.20 = +20%). Chỉ áp cho giá món, không áp cho phí ship
    // trọng lượng tính cước mỗi món (kg, đã gồm hộp). Bát to nên hãng ship tính theo thể tích.
    weight: { "bat-bong": 1.0, "bat-sao": 1.0, "bat-jelly": 1.5, default: 0.1 },
    // phí ship quốc tế theo tổng cân (USD) — ƯỚC TÍNH theo giá gửi tiết kiệm đi Mỹ, sửa khi có báo giá thật
    shipTable: [[0.5, 37], [1, 51], [1.5, 63], [2, 73]],
    shipPerExtraHalfKg: 10,
    // nước nhận hàng (mã ISO 2 chữ). Thêm / bớt tuỳ ý, nhớ sửa cả trong PayPal.gs.
    countries: [
      ["US", "United States"], ["CA", "Canada"], ["GB", "United Kingdom"], ["AU", "Australia"], ["NZ", "New Zealand"],
      ["SG", "Singapore"], ["MY", "Malaysia"], ["TH", "Thailand"], ["PH", "Philippines"], ["JP", "Japan"], ["KR", "South Korea"],
      ["TW", "Taiwan"], ["HK", "Hong Kong"], ["DE", "Germany"], ["FR", "France"], ["NL", "Netherlands"], ["IT", "Italy"], ["ES", "Spain"]
    ]
  },

  SHIP_FEE: 14000,          // ship toàn quốc
  FREESHIP_FROM: 399000,    // freeship cho đơn từ 399K (tính trên tiền hàng)

  contact: {
    instagram: "https://instagram.com/intopaws.studio",
    facebook: "https://facebook.com/intopaws",
    tiktok: "https://tiktok.com/@intopaws.studio",
    zalo: "https://zalo.me/0943485212",
    zaloNumber: "0943485212",
    noelDesigner: "https://sites.google.com/view/intopaws-noel-2026/pickyourfavorite"
  },

  /* ---------- BÁT ---------- */
  // 8 màu, phần trên và phần đế chọn riêng. slug = tên ảnh trong images/mix/
  bowlColors: [
    { name: "Xanh lá", slug: "xanh-la", hex: "#5fb86a" },
    { name: "Xanh dương", slug: "xanh-duong", hex: "#6f93d6" },
    { name: "Hồng", slug: "hong", hex: "#efb9c2" },
    { name: "Tím", slug: "tim", hex: "#9a7cc6" },
    { name: "Đỏ", slug: "do", hex: "#c9524f" },
    { name: "Trắng", slug: "trang", hex: "#eceef0" },
    { name: "Vàng", slug: "vang", hex: "#e9c240" },
    { name: "Xanh ngọc", slug: "xanh-ngoc", hex: "#7fcfc4" },
    // màu đế riêng của bát Jelly (extra: không hiện ở dáng khác)
    { name: "Kem", slug: "kem", hex: "#efe7d8", extra: true },
    { name: "Nâu socola", slug: "nau", hex: "#5b3b2e", extra: true },
    { name: "Xanh baby", slug: "xanh-baby", hex: "#bcd5ee", extra: true }
  ],
  bowlInner: [
    { id: "sau", label: "Bát sâu", size: "Ø14 · sâu 4cm", note: "Ø14cm, sâu 4cm, loại tiêu chuẩn" },
    { id: "nong", label: "Dĩa nông", size: "Ø13.5 · sâu 2cm", note: "Ø13.5cm, sâu 2cm, bé ăn pate dễ hơn" }
  ],
  CHARM_PRICE: 0,           // charm khắc miễn phí (sửa cả CHARM_PRICE trong Apps Script)
  DISH_PRICE: 20000,        // mua thêm dĩa inox nông (sửa cả DISH_PRICE trong Apps Script)
  // sizes: giá + chiều cao + miệng bát từng size (giống phân loại trên Shopee). Sửa giá ở đây thì sửa cả
  //   BOWL_SIZES trong Apps Script (Mã.gs). noInner = size không dùng được dĩa nông 13.5cm.
  // Thông tin từng dáng bát. mix: cách xem trước phối màu
  //   "split" = ghép nửa trên/nửa dưới từ ảnh từng màu (images/mix/bong/top-*.webp, base-*.jpg)
  //   "combo" = ảnh chụp sẵn từng cặp màu (images/mix/sao/<trên>--<đế>.webp)
  //   "solid" = ảnh bát một màu, ghép nửa trên + nửa dưới (images/mix/sao2/<màu>.webp)
  //   "jelly" = ảnh chụp sẵn từng cặp (images/mix/jelly/<trên>--<đế>.webp); tops/bases = các màu được chọn
  //   "none"  = chưa có ảnh từng màu
  bowls: [
    { id: "bat-bong", short: "Bông", sizes: [
        { id: "nho", label: "Nhỏ", height: "10cm", mouth: "14cm", price: 279000, fit: "cún con, mèo con" },
        { id: "vua", label: "Vừa", height: "12cm", mouth: "14cm", price: 319000, fit: "mèo, cún vừa" },
        { id: "lon", label: "Lớn", height: "17cm", mouth: "18cm", price: 345000, fit: "cún lớn", noInner: true } ],
      mix: "split",
      hero: "images/home/bong-hero.webp", tags: ["bát ăn", "chống kiến", "bông hoa", "nhiều màu", "cho", "công chúa", "méo meo", "gâu gâu"] },
    { id: "bat-sao", short: "Ngôi Sao", sizes: [
        { id: "nho", label: "Nhỏ", height: "10cm", mouth: "14cm", price: 279000, fit: "cún con, mèo con" },
        { id: "vua", label: "Vừa", height: "12cm", mouth: "14cm", price: 319000, fit: "mèo, cún vừa" } ],
      mix: "solid", tops: ["Xanh lá", "Xanh dương", "Hồng", "Tím", "Đỏ", "Vàng", "Xanh ngọc"], bases: ["Xanh lá", "Xanh dương", "Hồng", "Tím", "Đỏ", "Vàng", "Xanh ngọc"],
      hero: "images/gallery/sao-1.webp", tags: ["bát ăn", "chống kiến", "ngôi sao", "dáng thấp", "cho", "bé", "chân ngắn"] },
    { id: "bat-jelly", short: "Jelly", sizes: [
        { id: "nho", label: "Nhỏ", height: "10cm", mouth: "14cm", price: 279000, fit: "cún con, mèo con" },
        { id: "vua", label: "Vừa", height: "14cm", mouth: "14cm", price: 319000, fit: "mèo, cún vừa" },
        { id: "lon", label: "Lớn", height: "17cm", mouth: "18cm", price: 345000, fit: "cún lớn", noInner: true } ],
      mix: "jelly",
      tops: ["Đỏ", "Hồng", "Tím", "Vàng", "Xanh dương", "Xanh lá", "Xanh ngọc"], bases: ["Kem", "Nâu socola", "Hồng", "Xanh baby"],
      hero: "images/gallery/jelly-1.webp", tags: ["bát ăn", "chống kiến", "dáng thạch", "cao nhất", "cho", "bé", "lớn"] }
  ],

  /* ---------- COOKIE ---------- */
  // 13 mẫu sẵn (ảnh ở images/cookie/<id>.webp)
  cookieDesigns: [
    { id: "cun-1", kind: "cún", name: "Husky" }, { id: "cun-2", kind: "cún", name: "Long-eared" },
    { id: "cun-3", kind: "cún", name: "Poodle 01" }, { id: "cun-4", kind: "cún", name: "Becgie" },
    { id: "cun-5", kind: "cún", name: "Corgi" }, { id: "cun-6", kind: "cún", name: "Samoyed" },
    { id: "cun-7", kind: "cún", name: "Chihuahua" }, { id: "cun-8", kind: "cún", name: "Poodle 02" },
    { id: "meo-1", kind: "mèo", name: "Tuxedo" }, { id: "meo-2", kind: "mèo", name: "Calico" },
    { id: "meo-3", kind: "mèo", name: "Tabby 01" }, { id: "meo-4", kind: "mèo", name: "Tabby 02" },
    { id: "meo-5", kind: "mèo", name: "White" }
  ],
  // Nền kem: 6 hoạ tiết × 14 màu, đế bánh 2 màu (tên màu đang đặt tạm theo bảng màu của shop)
  creamPatterns: ["Sao", "Sọc", "Tim", "Chấm bi", "Gợn sóng", "Tam giác"],
  creamColors: [
    { name: "Trắng", hex: "#f4f4f2" }, { name: "Xám đậm", hex: "#55565a" }, { name: "Xanh nhạt", hex: "#d3e4f1" },
    { name: "Hồng", hex: "#f2cdd6" }, { name: "Kem", hex: "#f1eedb" }, { name: "Be", hex: "#d9c8b3" },
    { name: "Đỏ", hex: "#d86f6f" }, { name: "Cam", hex: "#e9a15f" }, { name: "Xám", hex: "#a8a8a8" },
    { name: "Xám nhạt", hex: "#d6d6d6" }, { name: "Nâu", hex: "#6e5d55" }, { name: "Vàng", hex: "#f4c978" },
    { name: "Xanh rêu", hex: "#6e7f4e" }, { name: "Xanh lá", hex: "#8bd08f" }
  ],
  cookieBases: [{ name: "Nâu", hex: "#c3a888" }, { name: "Kem", hex: "#f3ecd6" }],
  // Bảng giá: mỗi dòng ghép mã sản phẩm vẽ theo bé / mẫu sẵn (khớp PRICES trong Code.gs)
  cookieRows: [
    { label: "Móc khoá Cookie", sub: "có click", custom: "cookie-moc-khoa", ready: "san-moc-khoa", cream: true },
    { label: "Pop socket Cookie", sub: "", custom: "cookie-pop", ready: "san-pop", cream: true },
    { label: "Pop socket Cookie", sub: "có click", custom: "cookie-pop-click", ready: "san-pop-click", cream: true }
  ],

  /* ---------- TRANG CHỦ ----------
     5 xấp ảnh rải trên "sổ tay". Mỗi xấp 6 ảnh; ảnh cùng một sản phẩm/khách được kẹp chung (sets).
     link: "#bat" kèm bowl (chọn sẵn dáng bát) hoặc pick (chọn sẵn ô giá cookie); "ig" = mở Instagram */
  home: [
    { id: "bat", title: "bát ăn", note: "3 dáng · khắc tên bé", info: "chống kiến · 8 màu", price: "từ 279K", sets: [
      { name: "Bát Bông", price: "279K–345K", caption: "3 size, cao 10–17cm", link: "#bat", bowl: "bat-bong", imgs: ["images/gallery/bong-1.webp", "images/gallery/bong-3.webp"] },
      { name: "Bát Ngôi Sao", price: "279K–319K", caption: "2 size, cao 10–12cm", link: "#bat", bowl: "bat-sao", imgs: ["images/gallery/sao-1.webp", "images/gallery/sao-9.webp"] },
      { name: "Bát Jelly", price: "279K–345K", caption: "3 size, cao 10–17cm", link: "#bat", bowl: "bat-jelly", imgs: ["images/gallery/jelly-1.webp", "images/gallery/jelly-4.webp"] }
    ] },
    { id: "key", title: "keychain thủ công", note: "resin vẽ tay theo bé", info: "vẽ tay theo ảnh bé", price: "199K", sets: [
      { name: "Keychain thủ công", price: "199K", caption: "vẽ tay từ ảnh bé bạn gửi", link: "#keychain", imgs: ["images/gallery/key-1.webp", "images/gallery/key-3.webp", "images/gallery/key-4.webp", "images/gallery/key-2.webp", "images/gallery/key-12.webp", "images/gallery/key-8.webp"] }
    ] },
    { id: "cookie", title: "cookie", note: "mẫu sẵn · vẽ theo bé", info: "13 mẫu sẵn · vẽ theo bé", price: "từ 97K", sets: [
      { name: "Móc khoá Cookie", price: "97K–185K", caption: "có click, kèm dây", link: "#cookie", pick: "san-moc-khoa", imgs: ["images/home/cookie-1.webp", "images/home/ck-a.webp", "images/home/ck-d.webp"] },
      { name: "Pop socket Cookie", price: "110K–218K", caption: "gắn lưng điện thoại", link: "#cookie", pick: "san-pop", imgs: ["images/home/ck-b.webp", "images/home/cookie-4.webp", "images/home/ck-c.webp"] }
    ] },
    { id: "feedback", title: "feedback khách", note: "ảnh các bé gửi về", info: "ảnh thật các bé gửi về", price: "", sets: [
      { name: "Các bé nhà khách", price: "", caption: "ảnh thật khách gửi về", link: "ig", imgs: ["images/feedback/fb-1.webp", "images/feedback/fb-2.webp", "images/feedback/fb-3.webp", "images/feedback/fb-4.webp", "images/feedback/fb-6.webp", "images/feedback/fb-7.webp", "images/feedback/fb-8.webp", "images/feedback/fb-9.webp", "images/feedback/fb-10.webp", "images/feedback/fb-11.webp", "images/feedback/fb-12.webp"] }
    ] },
    { id: "noel", title: "noel", note: "charm tự thiết kế", info: "charm tự thiết kế", price: "129K", sets: [
      { name: "Noel Charm 2026", price: "129K", caption: "tự thiết kế trên web riêng", link: "#noel", imgs: ["images/noel/n-1.webp", "images/noel/n-2.webp", "images/noel/n-3.webp", "images/noel/n-4.webp", "images/noel/n-5.webp", "images/noel/n-6.webp", "images/noel/n-7.webp", "images/noel/n-8.webp"] }
    ] }
  ],
  // Phần "tất cả sản phẩm": mỗi thẻ mở đúng tab và chọn sẵn món (bowl = dáng bát, pick = ô giá cookie)
  overview: [
    { name: "Bát Bông", price: "279K–345K", note: "3 size · cao 10–17cm", img: "images/gallery/bong-1.webp", href: "#bat", bowl: "bat-bong", hot: true, vid: "bong-1" },
    { name: "Bát Ngôi Sao", price: "279K–319K", note: "2 size · cao 10–12cm", img: "images/gallery/sao-1.webp", href: "#bat", bowl: "bat-sao", hot: true, vid: "sao-1" },
    { name: "Bát Jelly", price: "279K–345K", note: "3 size · cao 10–17cm", img: "images/gallery/jelly-1.webp", href: "#bat", bowl: "bat-jelly" },
    { name: "Keychain thủ công", price: "199K", note: "resin vẽ tay theo bé", img: "images/gallery/key-3.webp", href: "#keychain", hot: true, vid: "key-3" },
    { name: "Móc khoá Cookie", price: "97K–185K", note: "13 mẫu sẵn hoặc vẽ theo bé", img: "images/home/cookie-1.webp", href: "#cookie", pick: "san-moc-khoa" },
    { name: "Pop socket Cookie", price: "110K–218K", note: "gắn lưng điện thoại", img: "images/home/ck-b.webp", href: "#cookie", pick: "san-pop" },
    { name: "Noel Charm 2026", price: "129K", note: "tự thiết kế trên web riêng", img: "images/home/noel-1.webp", href: "#noel" }
  ],

  // Ảnh tham khảo từng sản phẩm (images/gallery/<nhóm>-<số>.webp, ảnh nhỏ: <nhóm>-<số>-s.jpg)
  // video sản phẩm hiện đầu tiên trong khung ảnh (videos/sp/<tên>.mp4 + poster <tên>.webp, tự chạy, không tiếng)
  galleryVideos: { bong: ["bong-1", "bong-2", "bong-3"], sao: ["sao-1", "sao-2"], jelly: ["jelly-1", "jelly-2"], key: ["key-3", "key-1", "key-2", "key-4", "key-5", "key-6"], cookie: ["cookie-4", "cookie-5", "cookie-1", "cookie-3", "cookie-2"] },
  gallery: {
    bong: [1, 2, 3, 4, 5, 6, 7, 8], sao: [1, 2, 3, 4, 5, 12, 8, 9, 10, 11], jelly: [1, 2, 3, 4, 6, 7, 8, 9, 12, 11],
    key: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13], cookie: [1, 2, 3, 4, 5, 6, 7, 8], noel: [1, 2, 3]
  },

  // ảnh xếp thành cây thông tem ở phần Noel
  noelTree: ["images/home/noel-1.webp", "images/home/noel-7580.webp", "images/home/noel-7582.webp", "images/home/noel-3.webp", "images/home/noel-4.webp"],

  products: [
    /* ---------- BÁT ---------- */
    { id: "bat-sao", group: "living", type: "bowl", name: "Bát Ngôi Sao", price: 319000,
      images: ["images/gallery/sao-1.webp"], specs: ["Nghiêng 10°", "Ngăn nước chống kiến, tháo lắp được", "Đệm silicon chống trượt"], lead: "2–5 ngày" },
    { id: "bat-bong", group: "living", type: "bowl", name: "Bát Bông", price: 319000,
      images: ["images/home/bong-hero.webp"], specs: ["Nghiêng 10°", "Ngăn nước chống kiến, tháo lắp được", "Đệm silicon chống trượt"], lead: "2–5 ngày" },
    { id: "bat-jelly", group: "living", type: "bowl", name: "Bát Jelly", price: 319000,
      images: ["images/gallery/jelly-1.webp"], specs: ["Nghiêng 10°", "Ngăn nước chống kiến, tháo lắp được", "Đệm silicon chống trượt"], lead: "2–5 ngày" },

    /* ---------- VẼ THEO BÉ ---------- */
    { id: "moc-khoa-resin", group: "custom", type: "custom", name: "Keychain thủ công (resin vẽ tay)", price: 199000, images: ["images/gallery/key-3.webp"], lead: "4–7 ngày" },
    { id: "cookie-moc-khoa", group: "custom", type: "custom", name: "Móc khoá Cookie vẽ theo bé", price: 185000, images: ["images/home/cookie-1.webp"], lead: "4–7 ngày" },
    { id: "cookie-pop", group: "custom", type: "custom", name: "Pop socket Cookie vẽ theo bé", price: 198000, images: ["images/home/ck-b.webp"], lead: "4–7 ngày" },
    { id: "cookie-pop-click", group: "custom", type: "custom", name: "Pop socket Cookie có click, vẽ theo bé", price: 218000, images: ["images/home/ck-b.webp"], lead: "4–7 ngày" },

    /* ---------- COOKIE MẪU SẴN ---------- */
    { id: "san-moc-khoa", group: "ready", type: "ready", name: "Móc khoá Cookie mẫu sẵn", price: 97000, images: ["images/cookie/cun-5-p.webp"], lead: "4–7 ngày" },
    { id: "san-pop", group: "ready", type: "ready", name: "Pop socket Cookie mẫu sẵn", price: 110000, images: ["images/cookie/meo-2-p.webp"], lead: "4–7 ngày" },
    { id: "san-pop-click", group: "ready", type: "ready", name: "Pop socket Cookie có click, mẫu sẵn", price: 130000, images: ["images/cookie/meo-2-p.webp"], lead: "4–7 ngày" },

    /* ---------- NOEL (đặt qua web thiết kế riêng) ---------- */
    { id: "noel-charm", group: "noel", type: "noel", name: "Noel Charm 2026", price: 129000, images: ["images/noel-charm.webp"], lead: "4–7 ngày" }
  ]
};
