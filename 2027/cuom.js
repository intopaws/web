/* Bản hạt cườm thuỷ tinh. Cảnh thành phố lấy từ canh.js; bé, pháo hoa, lời chúc vẽ bằng cườm trong ở độ nét cao.
   Nạp sau canh.js và be.js, trước app.js. Trang phải đặt CO_BE = 60 trước (mặt bé 60 x 60 hạt).
   Đơn vị toạ độ = 1 điểm của cảnh pixel; Z = số điểm ảnh thật cho 1 đơn vị. */
(function () {
  "use strict";
  const { mep, DIEM } = DUNGCHUNG, N = LUOI, Goc = Canh;
  const DO = "#f0303a", VANG = "#ffb81f", KEM = "#fff3dc", NGOC = "#22c7b8", LAM = "#5b8bff", HONG = "#ff6aa8", CAM = "#ff8a2b", NHAT = "#a6ecff", TIM = "#b48cff";
  // kiểu hạt: 0 tròn, 1 vuông, 2 dài
  const TRON = 0, VUONG = 1, DAI = 2;
  // mỗi dây là một nhịp lặp lại: [kiểu, màu]
  const DAY = [
    [[0, DO], [0, DO], [2, VANG], [0, KEM], [1, DO], [0, VANG]],
    [[2, VANG], [0, KEM], [0, VANG], [0, VANG], [1, CAM], [0, KEM]],
    [[0, LAM], [0, NHAT], [2, LAM], [0, NHAT], [1, TIM], [0, KEM]],
    [[0, HONG], [2, KEM], [0, HONG], [1, DO], [0, HONG], [0, KEM]],
    [[2, NGOC], [0, KEM], [0, NGOC], [0, NHAT], [1, VANG], [0, NGOC]],
    [[0, CAM], [0, VANG], [2, HONG], [0, VANG], [1, KEM], [0, CAM]]
  ];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), out = k => 1 - Math.pow(1 - clamp(k, 0, 1), 3);
  const rnd = s => { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const chop = (t, z, w = 5, p = 10) => Math.pow(Math.max(0, Math.sin(t * w * (.7 + z * .6) + z * 97)), p); // chớp tắt nhanh, gọn
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const pha = (c, d, k) => c.map((v, i) => clamp(Math.round(v + (d[i] - v) * k), 0, 255)), rgb = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
  const lum = c => c[0] * .3 + c[1] * .59 + c[2] * .11, doc = c => "#" + c.map(v => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, "0")).join("");
  const cv = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
  const TRANG = [255, 255, 255];
  const gom = c => { const l = lum(c), m = Math.round(l / 8) * 8; return doc(c.map(v => m + Math.round((v - l) / 5) * 5)); }; // gom màu gần nhau để dùng chung hình hạt vẽ sẵn, máy đỡ nặng

  /* ---------- tờ hình: hàng nghìn hạt vẽ chung trên vài tờ lớn. iPhone chỉ cho mỗi trang một lượng canvas có hạn;
     trước đây mỗi hạt một canvas nên đổi lựa chọn vài lần là hết chỗ, hạt và ảnh nhỏ bị trống ---------- */
  const TW = 1022, TH = 510, TOMAX = 28; let to = null, cacTo = [], gan = []; // gan: mấy tờ gần nhất còn hàng trống
  const donKho = () => { kho.clear(); to = null; cacTo = []; gan = []; };
  function xin(w, h) { // một ô trống w x h trên tờ
    w = Math.max(1, Math.ceil(w)); h = Math.max(1, Math.ceil(h)); const moi = (W, H) => { const c = cv(W, H); return { c, g: c.getContext("2d", { willReadFrequently: true }), ke: [], y: 0 }; };
    if (w >= TW || h >= TH) { const t = moi(w, h); return { to: t.c, g: t.g, x: 0, y: 0, width: w, height: h }; }
    const cao = Math.ceil((h + 1) / 8) * 8, lay = (T, k) => { const x = k.x; k.x += w + 1; return { to: T.c, g: T.g, x, y: k.y, width: w, height: h }; };
    for (const T of gan) { const k = T.ke.find(e => e.cao === cao && e.x + w < TW); if (k) return lay(T, k); } // lấp chỗ trống ở tờ cũ trước, đỡ phải mở tờ mới
    for (const T of gan) if (T.y + cao <= TH) { const k = { y: T.y, cao, x: 0 }; T.ke.push(k); T.y += cao; return lay(T, k); }
    if (cacTo.length >= TOMAX) donKho(); to = moi(TW, TH); to.c._ban = 1; cacTo.push(to.c); gan.unshift(to); if (gan.length > 5) gan.pop(); const k = { y: 0, cao, x: 0 }; to.ke.push(k); to.y = cao; return lay(to, k);
  }
  const veO = (w, h, ve) => { const e = xin(w, h), g = e.g; g.save(); g.beginPath(); g.rect(e.x, e.y, e.width, e.height); g.clip(); g.translate(e.x, e.y); ve(g); g.restore(); if (e.to._ban) e.so = ++e.to._ban; return e; }; // trong ve() không được xin thêm ô
  function* napTo(G) { for (const c of cacTo.slice()) { G.nap(c); yield; } } // đưa các tờ còn mới lên chip trước lúc diễn
  const dan2 = (g, e, x, y) => { e.to && !g.nap ? g.drawImage(e.to, e.x, e.y, e.width, e.height, x, y, e.width, e.height) : g.drawImage(e, x, y); };

  /* ---------- hạt thuỷ tinh: thân trong, viền đậm màu, ánh sáng gom ở phía đối diện đèn ---------- */
  // Mỗi hạt vẽ sẵn kèm bóng đổ của chính nó (bóng thuỷ tinh: hơi ngả màu hạt, giữa có đốm sáng lọt qua).
  const kho = new Map(), LE = .55, BUOC = [1, 6, 12], GOC = [1, Math.PI / 2, Math.PI], BO = [.46, .16, .24];
  function nenBong(g, m, M, ve) { g.save(); g.shadowColor = rgb(M.map(v => v * (.4 + .22 * clamp((lum(M) - 170) / 70, 0, 1))), .36); g.shadowBlur = m * .24; g.shadowOffsetX = 4000 + m * .15; g.shadowOffsetY = m * .27; g.translate(-4000, 0); g.fillStyle = "#000"; ve(); g.fill(); g.restore(); }
  function hat(mau, k, w, h, go = 0) {
    const tron2 = v => v < 8 ? Math.max(3, Math.round(v)) : Math.round(v / 2) * 2; w = tron2(w); h = tron2(h); const b = k === TRON ? 0 : ((Math.round(go / GOC[k] * BUOC[k]) % BUOC[k]) + BUOC[k]) % BUOC[k], id = mau + k + "_" + w + "_" + h + "_" + b; let c = kho.get(id); if (c) return c;
    const m = Math.min(w, h), S = Math.ceil((b ? Math.hypot(w, h) : Math.max(w, h)) + m * LE * 2), M = hex(mau), toi = lum(M) < 34, sau = M.map(v => v * (.42 + .34 * lum(M) / 255)), sang = pha(M, TRANG, .62); c = veO(S, S, g => { const hinh = () => { g.beginPath(); g.roundRect(.5, .5, w - 1, h - 1, m * BO[k]); };
    const dat = () => { g.translate(S / 2, S / 2); g.rotate(b / BUOC[k] * GOC[k]); g.translate(-w / 2, -h / 2); };
    nenBong(g, m, M, () => { dat(); hinh(); });
    if (!toi && m > 5) { const x = S / 2 + m * .3, y = S / 2 + m * .46, q = g.createRadialGradient(x, y, 0, x, y, m * .34); q.addColorStop(0, rgb(M, .5)); q.addColorStop(1, rgb(M, 0)); g.fillStyle = q; g.fillRect(0, 0, S, S); }
    g.save(); dat(); hinh(); g.clip(); g.fillStyle = rgb(M, .9); g.fillRect(0, 0, w, h); // đúng màu, độ đậm 90%
    let q = g.createLinearGradient(0, 0, w * .8, h); q.addColorStop(0, rgb(sau, .14)); q.addColorStop(.5, rgb(M, 0)); q.addColorStop(1, rgb(sang, .1)); g.fillStyle = q; g.fillRect(0, 0, w, h);
    if (!toi) { q = g.createRadialGradient(w * .64, h * .68, 0, w * .64, h * .68, m * .36); q.addColorStop(0, rgb(pha(M, TRANG, .4), .55)); q.addColorStop(1, rgb(sang, 0)); g.fillStyle = q; g.fillRect(0, 0, w, h); if (k === DAI && m > 4) { g.fillStyle = "rgba(255,255,255,.5)"; g.fillRect(w * .2, h * .1, Math.max(1, w * .12), h * .8); } }
    g.strokeStyle = rgb(sau, .42 - .17 * clamp((lum(M) - 170) / 70, 0, 1)); g.lineWidth = Math.max(1, m * .12); hinh(); g.stroke();
    g.fillStyle = `rgba(255,255,255,${toi ? .5 : .9})`; g.beginPath(); k === VUONG ? g.rect(m * .2, m * .18, m * .26, m * .16) : g.ellipse(w * .34, m * .28, m * .12, m * .085, -.5, 0, 7); g.fill(); g.restore(); });
    kho.set(id, c); return c;
  }
  /* hạt lớn ở đầu dây: bi thuỷ tinh sọc hoặc pha lê cắt mặt */
  function bi(k, px) {
    k %= 6; px = Math.max(6, Math.round(px)); const id = "bi" + k + "_" + px; let c = kho.get(id); if (c) return c;
    const S = Math.ceil(px * (1 + LE * 2)), o = S / 2, r = px / 2, M = hex([DO, VANG, NHAT, LAM, HONG, NGOC][k]), H = k % 2 ? null : hat(doc(M), 0, px, px); c = veO(S, S, g => {
    if (k % 2) {
      nenBong(g, px, M, () => { g.beginPath(); g.arc(o, o, r * .95, 0, 7); }); g.translate(o - r, o - r);
      for (let i = 0; i < 8; i++) { const a = i * .7854 + .39, b = a + .7854, s = [.75, .2, -.25, -.5, .1, .6, .9, .35][i]; g.fillStyle = rgb(s > 0 ? pha(M, TRANG, s) : pha(M, [30, 10, 40], -s), .92); g.beginPath(); g.moveTo(r + Math.cos(a) * r * .97, r + Math.sin(a) * r * .97); g.lineTo(r + Math.cos(b) * r * .97, r + Math.sin(b) * r * .97); g.lineTo(r + Math.cos(b) * r * .45, r + Math.sin(b) * r * .45); g.lineTo(r + Math.cos(a) * r * .45, r + Math.sin(a) * r * .45); g.fill(); }
      const q = g.createLinearGradient(r * .6, r * .6, r * 1.4, r * 1.4); q.addColorStop(0, "rgba(255,255,255,.95)"); q.addColorStop(1, rgb(M, .85)); g.fillStyle = q; g.beginPath(); g.arc(r, r, r * .46, 0, 7); g.fill();
    } else {
      dan2(g, H, o - H.width / 2, o - H.height / 2); g.translate(o - r, o - r); g.save(); g.beginPath(); g.arc(r, r, r * .84, 0, 7); g.clip(); g.translate(r, r); g.rotate(.4); g.strokeStyle = "rgba(255,255,255,.75)"; g.lineWidth = px * .1; for (const e of [-.62, 0, .62]) { g.beginPath(); g.ellipse(0, 0, Math.abs(e) * r + .1, r, 0, -1.571, 1.571, e < 0); g.stroke(); } g.restore();
      g.fillStyle = "#fff"; g.beginPath(); g.ellipse(px * .33, px * .27, px * .12, px * .08, -.6, 0, 7); g.fill();
    } });
    kho.set(id, c); return c;
  }
  /* ---------- charm: ngôi sao, bông hoa, đá đính vấu vàng, ngọc, pha lê, trái tim. Nằm cao hơn hạt nền nên bóng đổ xa hơn ---------- */
  const DA = 10, SAO5 = DA, HOA = DA + 1, KIM = DA + 2, NGOCTRAI = DA + 3, PHALE = DA + 4, TIMC = DA + 5;
  function charm(k, mau, px, go = 0) {
    px = Math.max(5, Math.round(px)); const b = k === KIM || k === NGOCTRAI ? 0 : ((Math.round(go / 6.2832 * 24) % 24) + 24) % 24, id = "ch" + k + mau + px + "_" + b; let c = kho.get(id); if (c) return c;
    const S = Math.ceil(px * 2), o = S / 2, R = px / 2, M = hex(mau), xoay = b / 24 * 6.2832, DEN = -2.3; c = veO(S, S, g => {
    const sac = v => v > 0 ? pha(M, TRANG, Math.min(1, v)) : pha(M, pha(M, [38, 18, 58], .8), Math.min(1, -v)), dat = () => { g.translate(o, o); g.rotate(xoay); }, da = ds => { g.beginPath(); ds.forEach((q, i) => i ? g.lineTo(q[0] * R, q[1] * R) : g.moveTo(q[0] * R, q[1] * R)); g.closePath(); };
    const cuc = (n, a, r0) => Array.from({ length: n }, (_, i) => { const h = i / n * 6.2832 + a, r = Array.isArray(r0) ? r0[i % r0.length] : r0; return [Math.cos(h) * r, Math.sin(h) * r]; });
    const V = k === SAO5 ? cuc(10, -1.5708, [.98, .54]) : k === PHALE ? [[0, -1], [.7, -.5], [.7, .5], [0, 1], [-.7, .5], [-.7, -.5]] : null;
    const hinh = () => { g.beginPath(); if (V) da(V); else if (k === HOA) for (const [x, y] of cuc(5, -1.5708, .54)) { g.moveTo((x + .43) * R, y * R); g.arc(x * R, y * R, .43 * R, 0, 7); } else if (k === TIMC) { g.moveTo(0, .92 * R); g.bezierCurveTo(-1.35 * R, -.05 * R, -.75 * R, -1.15 * R, 0, -.45 * R); g.bezierCurveTo(.75 * R, -1.15 * R, 1.35 * R, -.05 * R, 0, .92 * R); } else g.arc(0, 0, R * .97, 0, 7); };
    for (const [mo, dx, dy, a] of [[.24, .12, .25, .42], [.07, .03, .07, .5]]) { g.save(); g.shadowColor = rgb(pha(M, [48, 30, 44], .7), a); g.shadowBlur = px * mo; g.shadowOffsetX = 4000 + px * dx; g.shadowOffsetY = px * dy; g.translate(-4000, 0); dat(); g.fillStyle = "#000"; hinh(); g.fill(); g.restore(); } // bóng xa + bóng sát chân
    const mat = (ds, v, a = 1) => { g.fillStyle = g.strokeStyle = rgb(sac(v), a); g.lineWidth = .6; da(ds); g.fill(); g.stroke(); }, sang = ds => { let x = 0, y = 0; for (const q of ds) { x += q[0]; y += q[1]; } return Math.cos(Math.atan2(y, x) + xoay - DEN); };
    const ngoc = (x, y, r, m) => { const q = g.createRadialGradient(x - r * .35, y - r * .4, r * .05, x, y, r); q.addColorStop(0, rgb(pha(m, TRANG, .8))); q.addColorStop(.35, rgb(pha(m, TRANG, .28))); q.addColorStop(.78, rgb(m)); q.addColorStop(.92, rgb(pha(m, [90, 60, 100], .32))); q.addColorStop(1, rgb(pha(m, TRANG, .35))); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = "rgba(255,255,255,.95)"; g.beginPath(); g.ellipse(x - r * .36, y - r * .42, r * .22, r * .15, -.7, 0, 7); g.fill(); };
    g.save(); dat(); g.lineJoin = "round";
    if (V) {
      const n = V.length; for (let i = 0; i < n; i++) { const p = V[i], q = V[(i + 1) % n], e = sang([p, q]); mat([[0, 0], p, q], k === SAO5 ? .28 + e * .5 : [.75, -.25, .35, -.4, .1, .6][i] + e * .25, k === SAO5 ? 1 : .92); }
      if (k === PHALE) { mat(V.map(q => [q[0] * .5, q[1] * .42]), .7, .9); } g.strokeStyle = rgb(sac(-.45), .7); g.lineWidth = Math.max(.8, px * .03); da(V); g.stroke();
    } else if (k === HOA) {
      for (const [x, y] of cuc(5, -1.5708, .54)) { const q = g.createRadialGradient(x * R, y * R, 0, x * R, y * R, .43 * R); q.addColorStop(0, rgb(sac(.75), .85)); q.addColorStop(.6, rgb(sac(.3), .85)); q.addColorStop(1, rgb(sac(-.25), .95)); g.fillStyle = q; g.beginPath(); g.arc(x * R, y * R, .43 * R, 0, 7); g.fill(); g.strokeStyle = "rgba(255,255,255,.75)"; g.lineWidth = px * .025; g.beginPath(); g.arc(x * R, y * R, .33 * R, DEN - xoay - 1, DEN - xoay + 1); g.stroke(); }
      g.rotate(-xoay); ngoc(0, 0, R * .3, [255, 224, 150]);
    } else if (k === KIM) {
      const q = g.createLinearGradient(-R, -R, R, R); q.addColorStop(0, "#fff0b8"); q.addColorStop(.5, "#d9a23a"); q.addColorStop(1, "#8a5a18"); g.fillStyle = q; hinh(); g.fill(); const T = cuc(8, .3927, .83), t = cuc(8, .3927, .44); for (let i = 0; i < 8; i++) { const j = (i + 1) % 8, e = sang([T[i], T[j]]); mat([T[i], T[j], t[j], t[i]], (i % 2 ? .3 : -.2) + e * .5); } mat(t, .72); mat([t[4], t[5], t[6], [0, 0]], .95, .9);
      g.fillStyle = "#ffe08a"; for (const [x, y] of cuc(4, .7854, .86)) { g.beginPath(); g.arc(x * R, y * R, Math.max(.8, R * .15), 0, 7); g.fill(); }
    } else if (k === NGOCTRAI) ngoc(0, 0, R * .97, M);
    else { const q = g.createRadialGradient(-R * .3, -R * .35, 0, 0, 0, R * 1.1); q.addColorStop(0, rgb(sac(.8))); q.addColorStop(.5, rgb(M)); q.addColorStop(1, rgb(sac(-.45))); g.fillStyle = q; hinh(); g.fill(); g.fillStyle = "rgba(255,255,255,.9)"; g.beginPath(); g.ellipse(-R * .42, -R * .38, R * .2, R * .12, -.7, 0, 7); g.fill(); g.strokeStyle = "rgba(255,255,255,.55)"; g.lineWidth = px * .04; g.beginPath(); g.arc(0, 0, R * .55, .3, 1.3); g.stroke(); }
    g.restore();
    if (k !== KIM) { g.save(); dat(); hinh(); g.clip(); g.rotate(-xoay); g.globalCompositeOperation = "soft-light"; const q = g.createLinearGradient(-R, -R, R, R); q.addColorStop(0, "#fff"); q.addColorStop(.3, "#ffb3dc"); q.addColorStop(.55, "#a8f0ff"); q.addColorStop(.8, "#fff2a0"); q.addColorStop(1, "#c4a6ff"); g.globalAlpha = .8; g.fillStyle = q; g.fillRect(-R, -R, px, px); g.restore(); } }); // ánh xà cừ
    kho.set(id, c); return c;
  }
  /* Mỗi hạt chỉ vẽ MỘT lần ở cỡ chuẩn rồi phóng to thu nhỏ khi dùng, nên đổi cỡ bé hay bắn pháo không phải vẽ lại gì */
  const KB = 20, PB = 18, hatK = (mau, k, go = 0, tile = 2) => hat(mau, k, KB, k === DAI ? KB * (tile > 2.5 ? 3 : 2) : KB, go), biK = k => bi(k, 40), CHD = i => charm([SAO5, HOA, TIMC, KIM][(i / 3 | 0) % 4], ["#ffd05a", "#ff9cc6", "#9fdcff", "#ff7f9a", "#b9a4ff"][i % 5], 56, rnd(i * 2.1) * 6);
  const DH = [], dayH = (d, j) => (DH[d * 8 + j] || (DH[d * 8 + j] = hatK(DAY[d][j][1], DAY[d][j][0]))); // hạt của sáu dây, tra bằng số thay vì ghép tên mỗi khung
  const monK = q => { if (q.k >= DA) return [charm(q.k, q.c, q.w * PB, q.g), 1 / PB]; if (q.w > 1.5) { const w = Math.round(q.w * 2) / 2; return [hat(q.c, q.k, w * PB, w * PB, q.g), q.w / w / PB]; } return [hatK(q.c, q.k, q.g, q.h / q.w), q.w / KB]; }; // [hình, độ phóng cho mỗi điểm ảnh]
  const veHat = (g, e, x, y, k) => { if (g.nap) g.dan(e, x, y, 1, 0, k, false); else { const w = e.width * k, h = e.height * k; g.drawImage(e.to, e.x, e.y, e.width, e.height, x - w / 2, y - h / 2, w, h); } };
  function* amKho() { for (const d of DAY) for (const [k, m] of d) for (let b = 0; b < BUOC[k]; b++) { hatK(m, k, b / BUOC[k] * GOC[k], 2); if (k === DAI) hatK(m, k, b / BUOC[k] * GOC[k], 3); yield; } for (let i = 0; i < 6; i++) { biK(i); yield; } for (let i = 0; i < 48; i += 3) { CHD(i); yield; } if (Gchinh && Gchinh.nap) yield* napTo(Gchinh); } // hạt của pháo và tia: làm sẵn lúc trang rảnh
  const sao = m => { const c = cv(96, 96), g = c.getContext("2d"), q = g.createRadialGradient(48, 48, 0, 48, 48, 26); q.addColorStop(0, "rgba(255,255,255,1)"); q.addColorStop(.2, rgb(m, .6)); q.addColorStop(1, rgb(m, 0)); g.fillStyle = q; g.fillRect(0, 0, 96, 96); g.fillStyle = "#fff"; const tia = (a, b, x) => { g.save(); g.translate(48, 48); g.rotate(x); for (let i = 0; i < 4; i++) { g.rotate(1.5708); g.beginPath(); g.moveTo(-b, 0); g.quadraticCurveTo(0, -b, 0, -a); g.quadraticCurveTo(0, -b, b, 0); g.fill(); } g.restore(); }; tia(47, 3.4, 0); g.globalAlpha = .7; tia(20, 2.6, .785); return c; };
  const SAO = [[255, 232, 175], [255, 170, 215], [165, 215, 255], [255, 246, 225]].map(sao);
  const SAOGIAY = [[255, 168, 20], [255, 84, 140], [70, 140, 255], [255, 120, 60]].map(m => { const c = sao(m), g = c.getContext("2d"); g.globalCompositeOperation = "source-atop"; const q = g.createRadialGradient(48, 48, 5, 48, 48, 40); q.addColorStop(0, rgb(m, 0)); q.addColorStop(.5, rgb(m, .85)); q.addColorStop(1, rgb(m, 1)); g.fillStyle = q; g.fillRect(0, 0, 96, 96); return c; }); // trên giấy trắng: lõi trắng, tia có màu
  const mem = ds => { const c = cv(128, 128), g = c.getContext("2d"), q = g.createRadialGradient(64, 64, 0, 64, 64, 64); ds.forEach(([k, m]) => q.addColorStop(k, m)); g.fillStyle = q; g.fillRect(0, 0, 128, 128); return c; };
  const LOA = mem([[0, "rgba(255,255,255,1)"], [.35, "rgba(255,240,205,.6)"], [1, "rgba(255,220,160,0)"]]); [LOA, ...SAO, ...SAOGIAY].forEach(c => { c._mip = 1; });
  const tron1 = m => { const c = cv(4, 4), g = c.getContext("2d"); g.fillStyle = m; g.fillRect(0, 0, 4, 4); return c; }, SOI = [tron1("#fff2d6"), tron1("#a08a78")], LUA = [tron1("#ffd98a"), tron1("#f08a1c")], PHU = [tron1("rgb(24,16,20)"), tron1("#fff")]; // sợi chỉ; lớp phủ chỉnh sáng tối
  const MUI = ["#ffc648", "#d8323f"].map(m => { const c = cv(92, 40), g = c.getContext("2d"); g.lineCap = "round"; g.lineWidth = 17; g.strokeStyle = "rgba(40,20,20,.24)"; g.beginPath(); g.moveTo(16, 24); g.lineTo(78, 24); g.stroke(); g.strokeStyle = m; g.beginPath(); g.moveTo(14, 17); g.lineTo(76, 17); g.stroke(); g.lineWidth = 3; g.strokeStyle = "rgba(255,255,255,.45)"; g.beginPath(); g.moveTo(16, 13); g.lineTo(74, 13); g.stroke(); c._mip = 1; return c; }); // một mũi chỉ

  /* ---------- các bé cườm nhỏ mặc áo dài ---------- */
  const THAN = ["....CCC....", "O.AAACAAA.O", "OAAAAAAAAAO", "..AAACAAA..", "..AAAAAAA..", "..AACACAA..", ".AAAAAAAAA.", ".C.C.C.C.C.", "...O...O...", "..OO...OO.."];
  const DAU = [
    [["..O.....O..", "..OO...OO..", "..OOOOOOO..", "..OKOOOKO..", "..OOWPWOO..", "...OWWWO..."], { O: "#ffa53f", A: DO, C: VANG }],
    [["...........", "...OOOOO...", ".DOOOOOOOD.", ".DOKOOOKOD.", ".D.OWKWO.D.", "...OWWWO..."], { O: "#d08a48", D: "#7d4626", A: LAM, C: KEM }],
    [["...O...O...", "...O...O...", "...OO.OO...", "...OOOOO...", "...KOOOK...", "...OOPOO..."], { O: "#fff6ea", A: HONG, C: VANG }],
    [["..D.....D..", "..DD...DD..", "...OOOOO...", ".OOKOOOKOO.", "...OOOOO...", "....OPO...."], { O: "#ffeccb", D: "#b98350", A: NGOC, C: VANG }]
  ].map(([d, m]) => { const M = Object.assign({ K: "#2a1a18", W: "#fffaf0", P: HONG }, m), o = []; d.concat(THAN).forEach((h, y) => [...h].forEach((k, x) => { if (k !== ".") o.push([x - 5, y - 8, M[k], k === "A" && (x + y) % 3 === 0 ? 1 : 0]); })); return o; });

  /* ---------- chữ: chép đúng nét phông VT323, nét nào cũng dày đúng 1 hạt ---------- */
  const luuChu = {}, KHE = .62, TRANGCHU = 2.9; // khe giữa hai chữ, khoảng trắng giữa hai từ (đơn vị: 1 hạt)
  // Chữ r và R trong phông gốc có chân và thân dày hơn các chữ khác, nên vẽ lại cho cùng độ dày
  const VELAI = { r: [7, "##.####", "###...##", "##", "##", "##"], R: [5, "#######", "##....##", "##....##", "#######", "##..##", "##...##", "##....##"] };
  function netChu(ch) { // -> { d: [x, y, rộng], w }
    if (luuChu[ch]) return luuChu[ch]; const d = [], m = CHUVT[ch]; if (!m) return luuChu[ch] = { d, w: 0 }; const u = atob(m), M = Array.from({ length: 14 }, (_, y) => Array.from({ length: 10 }, (_, x) => u.charCodeAt((y * 20 + x) >> 3) >> (7 - ((y * 20 + x) & 7)) & 1));
    if (VELAI[ch]) { const [y0, ...h] = VELAI[ch]; M.forEach(e => e.fill(0)); h.forEach((e, y) => [...e].forEach((c, x) => { if (c === "#") M[y0 + y][x + 1] = 1; })); }
    if (ch.normalize("NFD").includes("\u031b")) { const hoa = ch !== ch.toLowerCase(), y = hoa ? 5 : 7; if (/^o/i.test(ch.normalize("NFD"))) M[y][7] = M[y][8] = 1; else M[y][9] = 1; } // nối dấu móc của ơ, ư vào thân chữ
    let a = 10, b = 0; M.forEach(h => h.forEach((v, x) => { if (v) { a = Math.min(a, x); b = Math.max(b, x + 1); } }));
    M.forEach((h, y) => { for (let x = 0; x < 10; x++) if (h[x]) { let e = x; while (h[e]) e++; let n = e - x, p = x; if (n === 1) d.push([(p + .5 - a) / 2, y + .5, 1]); else while (n > 0) { const l = n === 3 ? 3 : 2; d.push([(p + l / 2 - a) / 2, y + .5, l / 2]); p += l; n -= l; } x = e; } }); // đoạn chẵn: hạt tròn; đoạn lẻ: thêm một hạt dài
    return luuChu[ch] = { d, w: (b - a) / 2 };
  }
  function xepChu(text, rong, b) {
    const loc = s => [...String(s || "").normalize("NFC")].filter(c => c === " " || CHUVT[c]).join("").trim(), [a, ky] = String(text).split("\n"), dai = l => [...l].reduce((v, c) => v + (c === " " ? TRANGCHU : netChu(c).w + KHE), -KHE), max = rong / b;
    const tu = loc(a).split(/\s+/).filter(Boolean).flatMap(w => { const o = []; while (dai(w) > max) { let n = w.length; while (n > 1 && dai(w.slice(0, n)) > max) n--; o.push(w.slice(0, n)); w = w.slice(n); } if (w) o.push(w); return o; });
    const chia = m => { const d = []; let c = ""; for (const w of tu) { if (c && dai(c + " " + w) > m) { d.push(c); c = w; } else c = c ? c + " " + w : w; } if (c) d.push(c); return d; };
    let ds = chia(max); const it = Math.max(0, ...tu.map(dai)); for (let m = max - 1; m >= it; m--) { const e = chia(m); if (e.length > ds.length) break; ds = e; }
    if (loc(ky)) ds.push(loc(ky));
    let so = -1; const dong = ds.map(l => { let x = -dai(l) / 2; const o = []; so++; for (const ch of l) { if (ch === " ") { x += TRANGCHU; so++; continue; } const n = netChu(ch); for (const [p, y, w] of n.d) o.push([x + p, y, w, so]); x += n.w + KHE; } return o; });
    // dòng sát nhất có thể mà dấu dòng dưới không chạm chân dòng trên
    let LH = 8.6; for (let i = 1; i < dong.length; i++) for (const p of dong[i - 1]) for (const q of dong[i]) if (Math.abs(p[0] - q[0]) < (p[2] + q[2]) / 2 + .3) LH = Math.max(LH, p[1] - q[1] + 1.45);
    const dau = Math.min(...(dong[0] || []).map(p => p[1])) - .5, cuoi = dong.length ? Math.max(...dong[dong.length - 1].map(p => p[1])) + .5 : 0, pts = dong.flatMap((o, i) => o.map(([x, y, w, k]) => [x * b, (y - dau + i * LH) * b, i, w, k]));
    return { pts, h: ((ds.length - 1) * LH + cuoi - dau) * b, dong: ds.length, b, ky: loc(ky) ? ds.length - 1 : -1 };
  }

  /* khối của mặt: nét gốc rõ hơn một chút, mép và phía khuất nắng (dưới, phải) sậm dần. Trả về [nhân, cộng] cho từng ô */
  function noiKhoi(s, F, N) {
    const co = (x, y) => x >= 0 && y >= 0 && x < N && y < N && s.ix[y * N + x] > 0, L = (x, y) => lum(F[y * N + x]); let a = N, b = 0, c = N, e = 0; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (co(x, y)) { a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, y); e = Math.max(e, y); }
    const cx = (a + b) / 2, cy = (c + e) / 2, rx = (b - a) / 2 || 1, ry = (e - c) / 2 || 1;
    return (x, y) => { let v = 0, n = 0, dx = 0, dy = 0, ho = 0; for (let j = -7; j < 8; j++) for (let i = -7; i < 8; i++) { if (i * i + j * j > 50) continue; if (co(x + i, y + j)) { if ((i + j) % 2 === 0) { v += L(x + i, y + j); n++; } } else { ho++; dx += i; dy += j; } } const d = Math.hypot(dx, dy) || 1, mep = clamp(ho / 75, 0, 1), nang = (dx * .55 + dy * .83) / d, vom = -((x - cx) / rx * .5 + (y - cy) / ry * .75); return [1 - mep * (.01 + .07 * nang) + vom * .035, clamp((L(x, y) - v / (n || 1)) * .12, -8, 8)]; }; // vom: cả khuôn mặt tròn như quả cầu, sáng ở trên bên trái
  }

  /* ---------- mặt bé: trộn hạt tròn, vuông, dài, xếp hơi lệch và chồng mép ---------- */
  const BU = [-17, 1.12];
  const hatBe = s => { if (!s._hatBe) for (const _ of hatBeG(s)); return s._hatBe; };
  function* hatBeG(s) { // tính từng phần, nhường máy vẽ khung hình ở mỗi yield
    if (s._hatBe) return; const o = [], P = s.pal.map(hex), dung = new Uint8Array(N * N), co = (x, y) => x >= 0 && y >= 0 && x < N && y < N && s.ix[y * N + x] > 0;
    const dem = P.map(() => 0); for (const i of s.ix) if (i) dem[i - 1]++; const L = P.map(lum), du = L.filter((_, i) => dem[i] > 6), lo = Math.min(...du), hi = Math.max(...du, lo + 40);
    // Ảnh gốc chỉ có 15 màu nên dễ thành mảng: hoà mỗi hạt với các hạt bên cạnh có màu gần giống, nét mắt mũi vẫn giữ
    const min = new Array(N * N); for (let y = 0; y < N; y++) { if (y % 4 === 0) yield; for (let x = 0; x < N; x++) if (co(x, y)) { const c = P[s.ix[y * N + x] - 1], o = [0, 0, 0]; let w = 0; for (let j = -3; j < 4; j++) for (let i = -3; i < 4; i++) if (co(x + i, y + j)) { const e = P[s.ix[(y + j) * N + x + i] - 1], d = (e[0] - c[0]) ** 2 + (e[1] - c[1]) ** 2 + (e[2] - c[2]) ** 2, k = Math.exp(-(i * i + j * j) / 1.6 - d / 700); w += k; for (let q = 0; q < 3; q++) o[q] += e[q] * k; } min[y * N + x] = o.map(v => v / w); } }
    const F = min.map(c => { if (!c) return null; let d = c.map(v => BU[0] + v * BU[1]); const them = Math.max(0, lum(c) * .98 - lum(d)), du = Math.max(0, Math.max(...d) - 255); return d.map(v => clamp(v + them - du * .7, 0, 255)); }); // bù phần hạt làm lệch: đốm sáng làm sáng lên, viền làm sậm đi
    const khoi = noiKhoi(s, F, N);
    const giong = (a, x, y) => co(x, y) && !dung[y * N + x] && Math.hypot(...F[y * N + x].map((v, i) => v - a[i])) < 46;
    const vien = [];
    for (let y = -1; y <= N; y++) for (let x = -1; x <= N; x++) {
      if (x < 0 && y % 4 === 0) yield;
      const r = rnd(x * 7.3 + y * 91.7), q = rnd(x * 3.1 + y * 17.9), z = rnd(x * 5.7 + y * 41.3), X = x - N / 2 + .5, Y = y - N / 2 + .5;
      if (co(x, y)) {
        if (dung[y * N + x]) continue; const goc = F[y * N + x], [kn, kc] = khoi(x, y), c0 = goc.map(v => clamp((v + kc) * kn, 0, 255)), dam = lum(c0) < 88; let k = TRON, n = 1, ngang = 0;
        if (!dam && r < .085) { ngang = q < .4 ? 1 : 0; const mx = q > .75 || q < .12 ? 3 : 2; while (n < mx && giong(c0, x + (ngang ? n : 0), y + (ngang ? 0 : n))) n++; if (n > 1) k = DAI; } else if (!dam && r < .27) k = VUONG;
        for (let i = 0; i < n; i++) dung[(y + (ngang ? 0 : i)) * N + x + (ngang ? i : 0)] = 1;
        const lech = dam ? .08 : .2, m = (n - 1) / 2, to = k === DAI ? 1 : 1.08 + z * .14;
        o.push({ toi: dam, x: X + (ngang ? m : 0) + (q - .5) * lech, y: Y + (ngang ? 0 : m) + (z - .5) * lech, k, w: to, h: k === DAI ? n * 1.04 : to, g: (ngang ? 1.571 : 0) + (z - .5) * (k === DAI ? .22 : .5), c: gom(pha(c0, z > .66 ? TRANG : [0, 0, 0], z > .66 ? .02 : z < .2 ? .04 : 0)), r, q, v: false });
      } else if (co(x - 1, y) || co(x + 1, y) || co(x, y - 1) || co(x, y + 1)) vien.push([X, Y, r, q]);
    }
    o.sort((a, b) => a.r - b.r); yield;
    // viền đá đính vấu vàng, cách đều nhau
    const vd = []; for (const [X, Y, r, q] of vien) if (vd.every(e => Math.hypot(e.x - X, e.y - Y) > 1.38)) vd.push({ x: X, y: Y, k: KIM, w: 1.85, h: 1.85, g: 0, c: ["#ffc02e", "#ff9ec4", "#ffc02e", "#bfe9ff", "#ffd970"][Math.floor(q * 5)], r, q, v: true, noi: 1 });
    // chỗ có nét mặt (mắt, mũi, miệng, vằn) thì không đặt đồ nổi đè lên
    const net = new Uint8Array(N * N), Lo = Float32Array.from(F, c => c ? lum(c) : -1); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (co(x, y)) { let v = 0, n = 0; for (let j = -6; j < 7; j += 2) for (let i = -6; i < 7; i += 2) if (co(x + i, y + j)) { v += Lo[(y + j) * N + x + i]; n++; } if (Math.abs(Lo[y * N + x] - v / n) > 27) net[y * N + x] = 1; }
    yield; const oCo = []; for (let i = 0; i < N * N; i++) if (s.ix[i]) oCo.push([i % N, (i / N) | 0, rnd(i * 1.37)]); oCo.sort((a, b) => a[2] - b[2]);
    const ngu = []; net.forEach((v, i) => { if (v && Lo[i] < 112) ngu.push([i % N, (i / N) | 0]); }); const xaMat = (x, y, d) => ngu.length > oCo.length * .16 || ngu.every(e => Math.hypot(e[0] - x, e[1] - y) > d); // mắt mũi miệng phải thoáng
    const trong = (x, y, R, du) => { let n = 0, k = 0; for (let j = -Math.ceil(R); j <= R; j++) for (let i = -Math.ceil(R); i <= R; i++) { if (i * i + j * j > R * R) continue; n++; if (co(x + i, y + j)) { k++; if (net[(y + j) * N + x + i]) return false; } } return k >= n * du; };
    const to = [], vua = [], MAUCH = ["#ff9cc6", "#fff1f6", "#9fdcff", "#ffd873", "#8fa8ff", "#a9f0e2", "#ffb39a", "#d6bcff"], nhieu = clamp(Math.round(oCo.length / 300), 3, 7);
    for (const [x, y, z] of oCo) { if (to.length >= nhieu) break; const i = to.length, w = [6.6, 5.6, 4.6, 5.2, 4.2][i % 5]; if (!trong(x, y, w * .5 + .4, .72) || !xaMat(x, y, w * .5 + 4.5) || to.some(e => Math.hypot(e.cx - x, e.cy - y) < 8.5)) continue; to.push({ cx: x, cy: y, x: x - N / 2 + .5, y: y - N / 2 + .5, k: [SAO5, HOA, TIMC, KIM, PHALE][i % 5], w, h: w, g: z * 40, c: MAUCH[(i * 3 + Math.floor(rnd(oCo.length) * 8)) % 8], r: z, q: rnd(x * 3.3 + y), noi: 3 }); }
    yield; for (const [x, y, z] of oCo) { const q = rnd(x * 9.1 + y * 5.3), r = rnd(x * 2.7 + y * 8.9), w = 1.7 + q * q * 1.3; if (r > .2 || !trong(x, y, w * .5 + .2, .8) || !xaMat(x, y, w * .5 + 1.8) || to.some(e => Math.hypot(e.cx - x, e.cy - y) < (e.w + w) * .43) || vua.some(e => Math.hypot(e.cx - x, e.cy - y) < (e.w + w) * .47)) continue; const [kn, kc] = khoi(x, y), c0 = F[y * N + x].map(v => clamp((v + kc) * kn, 0, 255)); vua.push({ cx: x, cy: y, x: x - N / 2 + .3 + r, y: y - N / 2 + .3 + z, k: r < .13 ? TRON : VUONG, w, h: w, g: z * 40, c: gom(c0), r: z, q, noi: 2 }); }
    const lot = s._lot = cv(KHUNG, KHUNG), lg = lot.getContext("2d"); F.forEach((c, i) => { if (c) { lg.fillStyle = doc(c.map(v => v * .94)); lg.fillRect(i % N + 4, ((i / N) | 0) + 4, 1, 1); } }); // tấm lót cùng màu nằm dưới hạt, để nền không lộ qua khe
    s._hatBe = o.concat(vd, vua, to);
  }
  /* Mỗi bé có danh sách hạt cỡ chuẩn, chuẩn bị đúng một lần. Lúc đứng yên thì dùng hai tấm ráp sẵn [hạt nền, đồ nổi], ráp ngay trên chip. */
  let Gchinh = null, gap = false; const viec = [], KHUNG = N + 8, NO = 1.6; let soMa = 0; // NO: số giây từ lúc bung tới lúc mọi hạt vào chỗ
  function rap(s) {
    if (s._O) return s._O; const o = s._O = { ma: ++soMa, anh: [], co: [], xong: false, cho: false };
    o.viec = (function* () { yield* hatBeG(s); let i = 0; for (const q of s._hatBe) { const [a, k] = monK(q); o.anh.push(a); o.co.push(k); if (++i % 6 === 0) yield; } if (Gchinh && Gchinh.nap) { yield; yield* napTo(Gchinh); } o.xong = true; })(); return o;
  }
  const lamHet = o => { if (!o.xong) for (const _ of o.viec); return o; };
  function lamDan(ms) { if (!viec.length) return; const t0 = performance.now(); while (viec.length && performance.now() - t0 < ms) { let x = true; try { x = viec[0].next().done; } catch (e) { console.warn("Ráp hạt:", e); } if (x) viec.shift(); } }
  function veTam(g, s, O, px, noi) { const H = s._hatBe, t = KHUNG / 2 * px; if (!noi) g.drawImage(s._lot, 0, 0, KHUNG * px, KHUNG * px); H.forEach((q, i) => { if (!q.noi === !noi) veHat(g, O.anh[i], t + q.x * px, t + q.y * px, O.co[i] * px); }); }
  function haiTam(G, s, O, px) {
    const w = KHUNG * px; if (G.thu === 1) return []; if (G.ho) return [0, 1].map(n => G.ho(O.ma + "_" + px + "_" + n, w, w, g => veTam(g, s, O, px, n)));
    const M = O.tam || (O.tam = new Map()); let o = M.get(px); if (o) return o; if (M.size > 1) M.delete(M.keys().next().value); o = [0, 1].map(n => { const c = cv(w, w); veTam(c.getContext("2d"), s, O, px, n); return c; }); M.set(px, o); return o;
  }

  /* Vị trí các tia của một bé: tính một lần, dùng lại cho mọi khung hình */
  const coTia = P => clamp(P * .95, 1.35, 2), bienBe = (m, h) => { const M = mep(m.s); let v = 0; for (let i = -2; i < 3; i++) v += M[((Math.round(h / 6.2832 * 72) + i) % 72 + 72) % 72]; return v / 5 * m.P; };
  function tiaCua(m, chan, Z, giay) {
    const khoa = [chan, Z, giay].join(); if (m._tia && m._tiaK === khoa) return m._tia; const Pc = m.P, yc = m.y; if (m.P1) { m.P = m.P1; m.y = m.y1; } const P = m.P, S = N * P, n = Math.round(clamp(S * .3, 20, 46)), o = [];
    for (let i = 0; i < n; i++) { const z = rnd(i * 3.7 + m.h), h0 = (i + (z - .5) * .6) / n * 6.2832, R0 = bienBe(m, h0) - P * 2, sh = Math.sin(h0), con = chan - m.y - R0 * sh; let L = (S * (.16 + .32 * rnd(i * 9.1 + m.h)) + 6) * (sh > .5 ? .6 : 1); while (L > 2 && sh * L + L * L * .0065 > con) L *= .9; if (L > 2.5) o.push({ i, z, h0, R0, L, d: DAY[(i * 5 + Math.floor(m.h)) % 6] }); }
    m.P = Pc; m.y = yc; m._tiaK = khoa; return m._tia = o;
  }

  /* ---------- nền: mặt vải, giấy trắng hoặc ảnh của khách ---------- */
  const LUUNEN = "intopaws-phao-hoa-nen-4", LUUCHINH = "intopaws-phao-hoa-chinh", anhNen = {}, laVai = id => VAI.ds.find(d => d.m === id), CO = id => laVai(id) || id === "giay"; let nenNay = "giay";
  const taiNen = id => laVai(id) ? VAI.san(id) : anhNen[id] || (anhNen[id] = new Promise((ok, loi) => { const n = NENTHEU.find(e => e.m === id), i = new Image(); if (!n) return loi(); i.onload = () => { anhNen[id].a = { i, y: n.y }; ok(); }; i.onerror = loi; i.src = n.src; }));
  const CUOM = self.CUOM = {
    get nen() { return nenNay; }, get giay() { const v = laVai(nenNay), A = nenNay === "rieng" && anhNen.rieng ? anhNen.rieng.a : null, s = this.sang, l = A ? A.l : lum(hex(v ? v.nen : "#f6f5f2")), goc = v ? v.sang : l > 125, m = s < .5 ? l * (1 - (.5 - s) * 1.5) : l + (255 - l) * (s - .5) * 1.3; return goc ? m > 118 : m > 165; }, sang: .5, // giay: nền đang sáng hay tối, để chọn màu chữ và logo cho dễ đọc
    chu: "", // sang: độ sáng của nền, .5 là nguyên bản; chu: màu lời chúc, "" tự chọn, "nhieu" nhiều màu
    duoi() { return (nenNay === "rieng" ? "" : ".n=" + nenNay) + (nenNay === "mau" ? ".m=" + VAI.mau.slice(1) : "") + (this.chu ? ".c=" + this.chu.replace("#", "") : "") + ".s=" + Math.round(this.sang * 100); },
    doc(s) { const o = {}; for (const [, k, v] of s.matchAll(/\.([nmcs])=(\w+)/g)) o[k] = v; if (o.m) VAI.datMau("#" + o.m); if (o.c) this.chu = o.c === "nhieu" ? o.c : /^[0-9a-f]{6}$/i.test(o.c) ? "#" + o.c : ""; if (o.s) this.sang = clamp(+o.s / 100 || 0, 0, 1); if (o.n) this.dat(o.n); },
    luu() { try { localStorage.setItem(LUUCHINH, JSON.stringify({ sang: this.sang, chu: this.chu, mau: VAI.mau })); } catch (e) { } },
    datSang(v) { this.sang = Math.abs(v - .5) < .03 ? .5 : clamp(v, 0, 1); this.luu(); const c = self.PHAOHOA && PHAOHOA.canh; if (c) { c.giay = this.giay; PHAOHOA.xemTruoc(); } veNut(); },
    datChu(v) { this.chu = v; this.luu(); veNut(); },
    async datMau(h) { VAI.datMau(h); this.luu(); await this.dat("mau"); },
    async dat(id) { if (id !== "rieng" && !CO(id)) return; nenNay = id; if (id !== "rieng") await taiNen(id); if (nenNay !== id) return; if (self.PHAOHOA) { PHAOHOA.canh.datNen(); veNut(); if (PHAOHOA.xemTruoc) PHAOHOA.xemTruoc(); } else veNut(); if (id !== "rieng") try { localStorage.setItem(LUUNEN, id); } catch (e) { } }
  };
  const nutVai = {};
  function veNut() { const v = laVai(nenNay); document.body.classList.toggle("giayTrang", CUOM.giay); document.body.classList.toggle("nenAnh", nenNay === "rieng"); document.body.style.background = v ? v.nen : ""; document.querySelector("meta[name=theme-color]").content = v ? v.nen : nenNay === "giay" ? "#f3f2ee" : CUOM.giay ? "#f3f2ee" : "#1c1412"; document.querySelectorAll("[data-nen]").forEach(b => b.setAttribute("aria-pressed", b.dataset.nen === nenNay)); document.querySelectorAll("[data-chu]").forEach(b => b.setAttribute("aria-pressed", b.dataset.chu === CUOM.chu)); document.querySelectorAll("[data-mau]").forEach(b => b.setAttribute("aria-pressed", b.dataset.mau === VAI.mau)); const q = s => document.querySelector(s); q("#mauRieng").hidden = nenNay !== "mau"; q("#mauO").value = VAI.mau; if (document.activeElement !== q("#sangKeo")) q("#sangKeo").value = Math.round(CUOM.sang * 100); nutVai.mau.anh.style.background = VAI.mau; }

  class CanhCuom extends Goc {
    constructor(canvas) { super(cv(1, 1)); this.tho = this.c; this.c = canvas; this.G = self.VeGL && VeGL.tao(canvas) || canvas.getContext("2d"); this.manh = canvas.id === "canh"; if (this.manh) Gchinh = this.G; this.muc = 0; } // muc: máy yếu thì tăng dần, bớt hiệu ứng

    datCo(W, H) {
      let Z = 6; if (this.manh) { const ti = Math.max(1, Math.floor(Math.min(innerWidth / 180, innerHeight / 255))); Z = Math.max(2, Math.min(Math.round(ti * Math.min(devicePixelRatio || 1, 3)), Math.floor(Math.sqrt((this.G.nap ? 6.5e6 : 2.4e6) / (W * H))))); } // vẽ đúng số điểm ảnh của màn hình để không bị mờ
      if (W === this.W && H === this.H && Z === this.Z) return;
      const c = this.c; this.Z = Z; this.W = W; this.H = H; this.ry = Math.round(H * (H > W ? .77 : .79)); c.width = W * Z; c.height = H * Z;
      this.lg = this.G; // vẽ thẳng lên màn hình, không qua lớp trung gian
      this.datNen();
    }
    huy() { const a = this.anh; if (a) { if (this.G.bo) this.G.bo(a); a.width = a.height = 0; } this.anh = null; } // trả ngay bộ nhớ của nền cũ
    datNen() {
      this.huy(); const v = this.vai = laVai(nenNay);  if (v) { this.giay = CUOM.giay; this.ngan = this.H; this.anh = VAI.dung(v.m, this.W * this.Z, this.H * this.Z, this.Z); return; }
      const a = anhNen[nenNay] && anhNen[nenNay].a; this.anh = null; this.ngan = this.H; this.giay = CUOM.giay; if (!a) { const c = this.anh = cv(4, 4), g = c.getContext("2d"); g.fillStyle = "#f6f5f2"; g.fillRect(0, 0, 4, 4); return; }
      const w = this.W * this.Z, h = this.H * this.Z, c = cv(w, h), g = c.getContext("2d"), iw = a.i.naturalWidth || a.i.width, ih = a.i.naturalHeight || a.i.height, z = Math.max(w / iw, h / ih); g.imageSmoothingQuality = "high"; g.drawImage(a.i, (w - iw * z) / 2, (h - ih * z) * a.y, iw * z, ih * z);
      this.anh = c;
    }
    noiGi() { return false; }

    banNho(x, y, kind, mau, tre = 0) { super.banNho(x, y, kind, mau, tre); const p = this.phao[this.phao.length - 1]; if (!kind && Math.random() < .3) p.k = "ao" + Math.floor(Math.random() * 4); p.d = Math.floor(Math.random() * DAY.length); p.R = 15 + Math.random() * 7; return p; }
    chamTay(x, y) { this.diem = (this.diem || []).filter(e => this.t - e.t < .9).slice(-7); this.diem.push({ x, y, t: this.t, s: Math.random() * 99 }); } // tia lửa nhỏ bắn ra dưới ngón tay
    /* rải các bé ngẫu nhiên, lớn nhất có thể mà không che nhau */
    raiBe(n, a, b, c, d, rd = Math.random) {
      const bm = Math.min(b - a, d - c) * .92 / N; let hay = null, hd = -1;
      for (let P = clamp(bm, .5, 3), P0 = Math.min(.8, P * .6); P > P0; P *= .94) for (let l = 0; l < (n > 3 ? 8 : 16); l++) {
        const o = Array.from({ length: n }, (_, i) => ({ P: P * (n > 1 ? [1.1, .92, 1, .94, 1.02][i] : 1), x: a + rd() * (b - a), y: c + rd() * (d - c) })).sort(() => rd() - .5), ep = e => { const m = e.P * N * .5; e.x = clamp(e.x, a + m, Math.max(a + m, b - m)); e.y = clamp(e.y, c + m, Math.max(c + m, d - m)); };
        for (let i = 0, cham = 1; i < 60 && cham; i++) { cham = 0; for (const e of o) for (const f of o) { if (e === f) continue; const dx = f.x - e.x || .1, dy = f.y - e.y || .1, r = Math.hypot(dx, dy), can = (e.P + f.P) * N * .5; if (r < can) { cham = 1; const u = (can - r) / r * .28; f.x += dx * u; f.y += dy * u; e.x -= dx * u; e.y -= dy * u; } } o.forEach(ep); }
        let ho = 1; o.forEach((e, i) => o.forEach((f, j) => { if (j > i) ho = Math.min(ho, Math.hypot(e.x - f.x, e.y - f.y) / ((e.P + f.P) * N * .5)); })); if (ho > .97) return o; if (ho > hd) { hd = ho; hay = o; }
      }
      return hay;
    }
    /* bản xem trước: xếp ngay ngắn, cân giữa, chọn cách chia hàng cho bé to nhất */
    xepDeu(n, a, b, c, d) {
      let hay = null; for (const h of { 2: [[2], [1, 1]], 3: [[3], [2, 1]], 4: [[4], [2, 2]], 5: [[5], [3, 2], [2, 3], [2, 1, 2]] }[n]) { const P = Math.min((b - a) / Math.max(...h), (d - c) / h.length / (h.length > 1 ? 1 : .92)) * .86 / N; if (!hay || P > hay.P) hay = { P, h }; }
      const P = clamp(hay.P, .4, 3), o = N * P * 1.14, x = (a + b) / 2, y = (c + d) / 2 + 2; return hay.h.flatMap((k, j) => Array.from({ length: k }, (_, i) => ({ P, x: x + (i - (k - 1) / 2) * o, y: y + (j - (hay.h.length - 1) / 2) * o })));
    }
    banBe(o) {
      const n = o.be.length, W = this.W, ngang = W > this.H, xem = o.xem; let chu = null, hg = 7; const rd = xem ? () => rnd(++hg * 1.31) : Math.random;
      if (o.chu && xem) for (const b of [2.4, 2.1, 1.9, 1.7, 1.5, 1.35, 1.2]) { chu = xepChu(o.chu, Math.min(xem.phai - xem.trai - 8, 230), b); if (chu.dong <= 4 && chu.h < (xem.day - this.tren) * .36) break; }
      else if (o.chu && this.the) for (const b of [2.5, 2.3, 2.1, 1.9, 1.7, 1.5, 1.35, 1.2]) { chu = xepChu(o.chu, W - this.le * 2, b); if (chu.dong <= 4 && chu.h < (this.day - this.tren) * (chu.dong < 4 ? .3 : .34)) break; }
      else if (o.chu) for (const b of [2.7, 2.4, 2.15, 1.9, 1.7]) { chu = xepChu(ngang ? o.chu.replace("\n- ", "  - ") : o.chu, ngang ? Math.min(W - 24, 430) : Math.min(W - 20, 240), b); if (chu.dong <= (ngang ? 1 : 3) || !ngang && chu.dong === 4 && chu.h < this.H * .27) break; }
      if (chu && !chu.pts.length) chu = null;
      const duoi = this.the ? this.day - (chu ? chu.h + 6 : 0) : xem ? Math.min(xem.day, this.anh ? 1e9 : this.ry - 6) - (chu ? chu.h + 8 : 0) : (this.anh && !o.idle ? Math.round(this.H * (ngang ? .95 : .9)) : o.day ? o.day + 12 : this.ry) - (ngang ? 24 : 20) - (chu ? chu.h + 6 : ngang ? 8 : 0), cao = duoi - this.tren, nua = this.the ? W / 2 - this.le : xem ? (xem.phai - xem.trai) / 2 - 5 : o.idle && ngang ? W * .25 : W / 2 - 7, x0 = xem ? (xem.trai + xem.phai) / 2 : W * this.tamX, P1 = clamp(Math.min(nua * (this.the ? 1.45 : 1.8), cao * (this.the ? .88 : xem ? .96 : 1.02)) / N, xem || this.the ? .42 : .6, 3);
      const cho = n === 1 ? [{ x: x0, y: this.tren + Math.min(cao / 2, N * P1 * .5 + (cao - N * P1) * .6), P: P1 }] : xem ? this.xepDeu(n, x0 - nua, x0 + nua, this.tren, duoi) : this.raiBe(n, x0 - nua, x0 + nua, this.tren, duoi, rd); for (const e of cho) e.P = Math.max(3, Math.floor(e.P * this.Z)) / this.Z; if (xem) this.phao = [];
      const truoc = this.dien, cu = new Map(xem && truoc && truoc.xem ? truoc.mat.map(m => [m.s, m]) : []); let moi = 0;
      let tb = 1.4; const mat = o.be.map((s, i) => { const c = cu.get(s); if (xem) tb = c ? -20 : 1.4 + moi++ * .16; const m = { s, x: cho[i].x, y: cho[i].y, P: cho[i].P, tb, h: c ? c.h : rd() * 99, giay: this.giay, tu: c && { x: c.x, y: c.y, P: c.P } }; tb += .5 + rd() * .45; return m; });
      if (!xem && !o.idle) { const tr0 = Math.min(...mat.map(m => m.y - N * m.P / 2)), d0 = Math.max(...mat.map(m => m.y + N * m.P / 2)), het = duoi + 6 + (chu ? chu.h : 0), cuoi0 = chu ? Math.min(d0 + 9, duoi + 6) + chu.h : d0, du = (het - cuoi0 - (tr0 - this.tren)) / 2; if (Math.abs(du) > 1) for (const m of mat) m.y += du; } // cả bé lẫn lời chúc nằm giữa, không để trống một khoảng ở dưới
      const cuoi = Math.max(...mat.map(m => m.tb), xem ? 1.4 : 0), tc = cuoi + 1.35, hetChu = tc + (chu ? chu.dong * .75 + .4 : 0), tr = hetChu + (chu ? clamp(o.chu.length * .07, 3, 5.5) : 2.6), day = Math.max(...mat.map(m => m.y + N * m.P / 2));
      const d = { t0: this.t, loi: o.chu, mat, chu, cy: Math.min(day + 9, duoi + 6), tc, hetChu, tr, het: tr + 3, idle: o.idle, xong: o.xong, dep: hetChu + .62, X: xem ? x0 : W / 2, lam: o.lam };
      for (const m of mat) { const O = m.O = rap(m.s); if (!O.xong && this.manh && !O.cho) { O.cho = true; viec.unshift(O.viec); } else if (!this.manh) lamHet(O); }
      this.dem = o.dem ? { t0: this.t, so: -1 } : null;
      if (xem) { d.xem = 1; d.tr = d.het = 1e9; d.san = moi ? 1.4 : d.dep + 3; if (truoc && truoc.xem && truoc.loi === o.chu) d.tc = -9; } // cùng các bé đó thì hiện luôn, bé mới thì hạt bay vào chỗ
      else d.phu = () => {
        const phu = o.idle ? 0 : Math.round((3 + (o.luc || .3) * 6) * (ngang ? 1.6 : 1)), da = [], bac = (tr - cuoi) / (phu + 1);
        if (!this.nhe) for (let i = 0; i < phu; i++) { let x, y, l = 0, b = null, m = -1e9; do { x = (this.the ? this.le + 13 : 14) + Math.random() * (W - (this.the ? this.le * 2 + 26 : 28)); y = this.tren + 6 + Math.random() * Math.max(10, chu ? Math.min(cao, d.cy - this.tren) - 38 : cao - 22); const ho = Math.min(...mat.map(e => Math.hypot(e.x - x, e.y - y) - N * e.P * .5), ...da.filter(e => (i - e[2]) * bac < 3.4).map(e => Math.hypot(e[0] - x, e[1] - y) - 26)); if (ho > m) { m = ho; b = [x, y]; } } while (l++ < 90 && m < 22); if (m < 6) continue; da.push([b[0], b[1], i]); const p = this.banNho(b[0], b[1], null, null, cuoi + .1 + i * bac - .4); }
      };
      d.tap = !this.manh || !this.lg.gl; d.buoc = 0; // tap: đã diễn nháp xong
      this.cho = d; if (!xem && !o.idle) this.dien = null; if (!this.dem && this.sanSang()) this.batDau(this.t); return d; // chưa đủ hạt thì đợi, màn hình vẫn chạy
    }
    sanSang() { const d = this.cho; return !(CUOM.mo && this.manh) && d.tap && (!this.manh || d.mat.every(m => m.O.xong)); }
    /* diễn nháp, không hiện gì: đi qua các chặng của màn sắp diễn để mọi hạt, giấy, tấm hình nằm sẵn trên chip. Mỗi khung chỉ làm vài mili giây */
    dienNhap(t) {
      const d = this.cho, g = this.lg, cu = this.dien, t0 = performance.now(), chan = d.chu ? d.cy - 5 : 1e9; this.dien = d; g.han = t0 + 4;
      if (!d.nhap) { d.nhap = []; const co = d.chu && nenNay !== "rieng"; // mỗi việc nhỏ chỉ lo một bé; bé đang hiện sẵn thì bỏ qua đoạn bung
        for (const n of [1, 2]) { for (const m of d.mat) { const lam = [() => this.veTia(m, m.tb + .5, -1, t, chan), ...(m.tu ? [] : [() => this.veTia(m, m.tb - .5, -1, t, chan), () => this.veMat(m, m.tb + 1.2, -1, t)]), ...(n > 1 ? [() => this.veMat(m, m.tb + NO + 1, -1, t)] : [])]; for (const f of lam) d.nhap.push([n, f]); }
          d.nhap.push([n, () => this.veGiay(d, d.mat[0].tb + 4, -1, t)]); if (co) d.nhap.push([n, () => this.veChu(d, d.hetChu + 30, -1, t)]); } }
      do { g.thieu = 0; const [n, f] = d.nhap[d.buoc]; g.thu = n; f(); } while ((g.thieu ? 0 : ++d.buoc < d.nhap.length) && performance.now() - t0 < 4); // nạp chưa kịp thì khung sau làm tiếp việc này
      g.thu = 0; this.dien = cu; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; if (d.buoc >= d.nhap.length) { d.tap = true; d.nhap = null; }
    }
    /* bé đã có trên thiệp trượt nhẹ sang chỗ mới */
    truot(D, t) { const k = clamp((t - D.truot) / .55, 0, 1), e = this.nhe ? 1 : 1 - Math.pow(1 - k, 3); for (const m of D.mat) if (m.tu) { m.x = m.tu.x + (m.x1 - m.tu.x) * e; m.y = m.tu.y + (m.y1 - m.tu.y) * e; m.P = m.tu.P + (m.P1 - m.tu.P) * e; } if (k >= 1) D.truot = 0; }
    batDau(t) { const d = this.cho; this.cho = this.dem = null; this.dien = d; d.t0 = t - (d.san || 0); for (const m of d.mat) { m.P1 = m.P; m.x1 = m.x; m.y1 = m.y; } d.truot = d.xem ? t : 0; this.truot(d, t); if (d.phu) d.phu(); if (d.lam) d.lam(d); }

    ve(t) {
      this.t = t; if (this.cho && (this.dem ? this.dem.so > 2 : this.sanSang())) this.batDau(t);
      const { W, H, ry, Z, lg: g, anh } = this, D = this.dien, ph = this.phao.filter(p => t - p.t0 < 4.6), ngan = this.ngan, giay = this.giay;
      this.t = t; this.phao = ph; if (this.manh) lamDan(CUOM.mo ? 28 : this.cho || gap ? 8 : 3); if (g.bat) g.bat();
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
      g.drawImage(anh, 0, 0, W * Z, H * Z); const sg = CUOM.sang; if (sg !== .5) { g.globalAlpha = sg < .5 ? (.5 - sg) * 1.5 : (sg - .5) * 1.3; g.drawImage(PHU[sg < .5 ? 0 : 1], 0, 0, W * Z, H * Z); g.globalAlpha = 1; } // chỉnh sáng tối: phủ đều một lớp
      // but: vẽ hạt, bi, sao; toạ độ theo đơn vị cảnh
      const but = this.but = {
        hat: (x, y, s, c, a = 1, k = 0, go = 0, dai = 2) => but.dan(hatK(c, k, go, dai), x, y, a, 0, s * Z / KB),
        bi: (x, y, s, k, a = 1) => but.dan(biK(k), x, y, a, 0, s * Z / 40),
        loe: (x, y, k, s = 9, m = 0) => { if (k <= .05 || y > ngan) return; if (!giay) g.globalCompositeOperation = "lighter"; g.globalAlpha = Math.min(1, k * 1.3); s *= (.5 + k * .5) * Z; g.drawImage((giay ? SAOGIAY : SAO)[m & 3], x * Z - s / 2, y * Z - s / 2, s, s); g.globalCompositeOperation = "source-over"; },
        loa: (x, y, k, s) => { if (k <= .05 || y > ngan) return; if (!giay) g.globalCompositeOperation = "lighter"; g.globalAlpha = Math.min(1, k); s *= Z; g.drawImage(LOA, x * Z - s / 2, y * Z - s / 2, s, s); g.globalCompositeOperation = "source-over"; },
        chi: (x0, y0, x1, y1, a) => { g.globalAlpha = a; const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, w = .3 / l; g.setTransform(dx * Z, dy * Z, -dy * w * Z, dx * w * Z, x0 * Z, y0 * Z); g.drawImage(SOI[giay ? 1 : 0], 0, -.5, 1, 1); g.setTransform(1, 0, 0, 1, 0, 0); },
        dan: g.dan ? (e, x, y, a, xoay = 0, k = 1) => { if (a > .03 && y <= ngan) g.dan(e, x * Z, y * Z, a, xoay, k, false); } : (e, x, y, a, xoay = 0, k = 1) => { if (a <= .03) return; g.globalAlpha = Math.min(1, a); const c = Math.cos(xoay) * k, s = Math.sin(xoay) * k; g.setTransform(c, s, -s, c, x * Z, y * Z); dan2(g, e, -e.width / 2, -e.height / 2); g.setTransform(1, 0, 0, 1, 0, 0); } // một hình, xoay và phóng tự do
      };
      if (this.cho && !this.cho.tap && this.cho.mat.every(m => m.O.xong)) this.dienNhap(t);
      for (const p of ph) this.vePhao(p, t);
      for (const e of this.diem || []) { const u = t - e.t; if (u < .9) for (let i = 0; i < 18; i++) { const h = rnd(i * 3.1 + e.s) * 6.2832, v = 10 + 26 * rnd(i * 1.7 + e.s), q = DAY[i % 6][i % 5], P = w => [e.x + Math.cos(h) * v * (1 - Math.exp(-w * 5)), e.y + Math.sin(h) * v * (1 - Math.exp(-w * 5)) + w * w * 34], p = P(u), al = clamp((.9 - u) * 2.2, 0, 1); if (i % 2) this.tiaLua(P(Math.max(0, u - .07)), p, al); else but.hat(p[0], p[1], 1.7 - u * .8, q[1], al, q[0], h); if (i % 3 === 0) but.loe(p[0], p[1], al * chop(t, rnd(i), 8, 4), 9, i); } }
      if (D) {
        const a = t - D.t0, r = a - D.tr; if (D.truot) this.truot(D, t);
        for (const m of D.mat) this.veTia(m, a, r, t, D.chu ? D.cy - 5 : 1e9);
        this.veGiay(D, a, r, t);
        for (const m of D.mat) this.veMat(m, a, r, t);
        if (D.chu && a > D.tc) this.veChu(D, a, r, t);
        if (r > 0 && !D.tha) { D.tha = 1; if (D.xong) D.xong(); }
        if (a > D.het) this.dien = null;
      }
      if (this.dem) this.veDem(t);
      if (g.xa) g.xa();
    }
    tiaLua(a, b, al) { if (al <= .03) return; const { Z, lg: g } = this, dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); if (l < .1) return; const w = .7 / l; g.globalAlpha = al; g.setTransform(dx * Z, dy * Z, -dy * w * Z, dx * w * Z, a[0] * Z, a[1] * Z); g.drawImage(LUA[this.giay ? 1 : 0], 0, -.5, 1, 1); g.setTransform(1, 0, 0, 1, 0, 0); } // vệt lửa ngắn

    /* đếm 3, 2, 1 bằng hạt cườm trong lúc máy chuẩn bị. Chưa xong thì số 1 đợi thêm, hạt vẫn lấp lánh */
    veDem(t) {
      const d = this.dem, B = this.but, { W, H } = this, DAI1 = .7; let a = (t - d.t0) / DAI1; const san = this.cho && this.cho.tap && this.cho.mat.every(m => m.O.xong) && (!this.manh || !viec.length); if (a > 2.7 && !san) { d.t0 = t - 2.7 * DAI1; a = 2.7; }
      const so = Math.floor(a); if (so !== d.so) { d.so = so; if (so < 3 && this.nghe) this.nghe(so); } if (so > 2) return;
      const u = a - so, k = netChu("321"[so]), c = Math.min(W * .062, H * .036), y0 = H * .42, bd = c / 3, vao = out(u / .42), ra = clamp((u - .74) / .26, 0, 1); let n = 0;
      for (const [x, y, w] of k.d) for (let j = 0; j < 3; j++) for (let i = 0, m = Math.round(w * 3); i < m; i++) {
        const z = rnd(++n * 1.7 + so * 31), z2 = rnd(n * 2.9 + so), X = (x - k.w / 2 - w / 2) * c * 1.12 + (i + .5) * bd * 1.12, Y = (y - 9) * c * 1.12 + (j + .5) * bd * 1.12, h = Math.atan2(Y, X) + (1 - vao) * 2 + (z - .5) * ra, R = Math.hypot(X, Y) * (1 + (1 - vao) * (1.5 + z * 2)) + ra * ra * (20 + z * 60), q = DAY[so === 0 ? 0 : so === 1 ? 4 : 3][n % 6], px = W / 2 + Math.cos(h) * R, py = y0 + Math.sin(h) * R + ra * ra * 12, al = Math.min(1, vao * 1.6) * (1 - ra);
        B.hat(px, py, bd * (1.12 + .1 * z2), q[1], al, q[0] === DAI ? 0 : q[0], z * 1.5); if (z > .72) B.loe(px, py, al * chop(t, z2, 7, 5), 11, n);
      }
    }

    vePhao(p, t) {
      const B = this.but, a = t - p.t0, LEN = p.len || .75, mau = DAY[p.d || 0], y0 = this.ngan - 4, Z = this.Z; if (a < 0) return;
      if (a < LEN) { for (let i = 6; i >= 0; i--) { const u = a - i * .04; if (u < 0) continue; const x = p.x + Math.sin(u * 14 + p.s) * .9, y = y0 + (p.y - y0) * out(u / LEN); i ? B.hat(x, y, 1.9 - i * .15, mau[i % 6][1], .9 - i / 7.5) : B.bi(x, y, 3.2, p.d || 0); } return; }
      const b = a - LEN, mo = clamp((3.7 - b) / .9, 0, 1), roi = Math.max(0, b - 2.1), ao = p.k.startsWith("ao"), ds = ao ? DAU[+p.k[2]] : DIEM[p.k], bung = (z, d = .6) => { const k = clamp((b - z * .12) / d, 0, 1); return 1 - Math.pow(1 - k, 4) + Math.sin(k * Math.PI) * (.08 + z * .1); }, g3 = Math.sin(t * 1.6 + p.s) * (ao ? .1 : .05), cs = Math.cos(g3), sn = Math.sin(g3);
      if (!ao) for (let i = 0; i < 10; i++) { const z = rnd(i * 5.1 + p.s), no = bung(z), h = i / 10 * 6.283 + p.s + g3, c = Math.cos(h), s = Math.sin(h), R = p.R * 1.36 * no, u = Math.max(0, roi - z * .4), y = u * u * 26 - u * 3; if (!u) B.chi(p.x + c * p.R * .2 * no, p.y + s * p.R * .2 * no, p.x + c * R * .94, p.y + s * R * .94, .3); B.bi(p.x + c * R, p.y + s * R + y, 2.8, (p.d + i % 2) % 6, mo); if (b > .3) B.loe(p.x + c * R, p.y + s * R + y, mo * chop(t, rnd(i + p.s), 5, 8), 9, i); }
      const im = p.im || (p.im = ds.map((q, i) => { const z = rnd(i + p.s), m = mau[Math.floor(i / 2) % 6]; return ao ? [hatK(q[2], q[3], (z - .5) * .4), 1.95 * Z / KB] : [hatK(m[1], m[0], z * 6), (m[0] === DAI ? 1.4 : 1.95 + z * .4) * Z / KB]; }));
      ds.forEach((q, i) => {
        const z = rnd(i + p.s), no = bung(z), k = (ao ? 1.7 : p.R) * no, X = q[0] * k, Y = q[1] * k, u = Math.max(0, roi - z * .5), x = p.x + X * cs - Y * sn + (z - .5) * 14 * u, y = p.y + X * sn + Y * cs + u * u * (22 + z * 14) - u * 3;
        B.dan(im[i][0], x, y, mo, u * (z - .5) * 6 + (1 - Math.min(1, no)) * 3, im[i][1] * Math.min(1, .3 + no * .7)); if (b > .3 && i % 2 === 0) B.loe(x, y, mo * chop(t, z, 6, 12), 8, i);
      });
    }

    /* dây cườm toả ra quanh bé: mỗi tia vươn ra, đung đưa riêng, hạt trôi dọc sợi chỉ từ trong ra ngoài */
    veTia(m, a, r, t, chan) {
      const B = this.but, b = a - m.tb, P = m.P, S = N * P, { Z, lg: g } = this, D = this.dien, it = D ? D.mat.length : 1;
      if (b < 1.1 && !(D && D.xem)) this.veKim(m, a, b, t); if (b < 0) return;
      const mo = clamp(1 - r / .9, 0, 1), rr = Math.max(0, r), co = coTia(m.P1 || P), ty = m.P1 ? P / m.P1 : 1, yen = this.nhe ? 0 : 1;
      if (mo > .02) for (const q of tiaCua(m, chan, Z, m.giay)) {
        const { i, z, h0, R0, L, d: mau } = q, IM = q.im || (q.im = mau.map(c => hatK(c[1], c[0], h0 + 1.571, 3))), NC = mau.length, k0 = clamp((b - .06 - z * .28) / 1, 0, 1), dai = L * Math.min(1.05, out(k0) + Math.sin(k0 * Math.PI) * .07); if (dai < 1) continue;
        const du = yen * Math.sin(t * 1.1 + i * 1.7) * .035, cho = u => { const h = h0 + du * u / 12, R = (R0 + u) * ty; return [m.x + Math.cos(h) * R, m.y + Math.sin(h) * R + u * u * .0065 + rr * rr * (50 + z * 30)]; };
        const T = mau.reduce((v, c) => v + (c[0] === DAI ? 2.2 : .92) * co, 0), troi = yen * t * 2.6 + z * 9, p0 = cho(0), p1 = cho(dai); B.chi(p0[0], p0[1], p1[0], p1[1], mo * .4);
        for (let v = troi % T - T, n = 0; v < dai; n++) { const c = mau[n % NC], l = (c[0] === DAI ? 2.2 : .92) * co, u = v + l / 2; v += l; if (u <= 0 || u >= dai) continue; const p = cho(u), k = Math.min(1, u / co, (dai - u) / co); B.dan(IM[n % NC], p[0], p[1], mo, 0, co * (c[0] === DAI ? .74 : 1.05) * k * Z / KB); } // từng hạt trôi dọc sợi chỉ từ trong ra ngoài
        if (i % it === 0) { const p = cho((troi * 1.4 + z * 40) % dai); B.loe(p[0], p[1], mo * chop(t, z, 6, 6), 9, i); }
        const d = cho(dai + co * .5), e = q.dau || (q.dau = i % 3 ? biK(i) : CHD(i % 48)), kd = i % 3 ? co * (1.8 + z * .9) / 40 : co * (3.4 + z) / 56; B.dan(e, d[0], d[1], mo, yen * Math.sin(t * 1.3 + i) * .12 + (1 - out(k0)) * 3, kd * Z * (.4 + .6 * Math.min(1, k0 * 2))); if (b > .8) B.loe(d[0], d[1], mo * chop(t, z, 4.5, 6), 13, i);
      }
      if (b < 2.4) { const n = it > 1 ? 34 : 56; for (let i = 0; i < n; i++) { const h = i * 2.39996, v = .55 + .75 * rnd(i + m.h), R = S * .74 * v * (1 - Math.exp(-b * 3)), x = m.x + Math.cos(h + b * .12) * R, y = m.y + Math.sin(h + b * .12) * R + b * b * 9, q = DAY[i % 6][i % 5], al = clamp(1.6 - b / 1.5, 0, 1); B.dan(dayH(i % 6, i % 5), x, y, al, i + b * 2.4, co * (.8 + .5 * rnd(i * 2.2)) * Z / KB); if (i % 3 === 0) B.loe(x, y, al * chop(t, rnd(i), 7, 6), 9, i); } }
      if (yen) this.veLua(m, b, mo, t, this.muc ? 16 : it > 2 ? 24 : it > 1 ? 32 : 46);
    }
    /* tia lửa li ti bắn ra từ mép bé, như que pháo bông đang cháy: có vệt sáng, hạt cườm bay theo rồi rơi nhẹ */
    veLua(m, b, mo, t, n) {
      const B = this.but, S = N * m.P, vao = clamp((b - .5) / .8, 0, 1) * mo; if (vao <= .03) return;
      for (let i = 0; i < n; i++) {
        const dai = .5 + rnd(i * 3.3) * .75, w = b / dai + rnd(i * 9.1 + m.h), l = Math.floor(w), u = w - l, z = rnd(i * 1.7 + l * 3.1 + m.h), z2 = rnd(i * 4.3 + l * 7.7), h = z * 6.2832, R0 = bienBe(m, h) - m.P, v = S * (.16 + .42 * z2 * z2 + .1 * z), lech = (rnd(l * 5.1 + i) - .5) * .7, c = Math.cos(h + lech), s = Math.sin(h + lech), x0 = m.x + Math.cos(h) * R0, y0 = m.y + Math.sin(h) * R0;
        const cho = k => { const R = v * (1 - Math.exp(-k * 3.2)); return [x0 + c * R, y0 + s * R + k * k * S * .13]; }, p = cho(u), al = vao * Math.min(1, u * 9) * clamp((1 - u) * 1.8, 0, 1);
        this.tiaLua(cho(Math.max(0, u - .11)), p, al * .9); if (i % 3 === 0) { const q = DAY[i % 6][l % 6 % DAY[i % 6].length]; B.dan(dayH(i % 6, l % 6 % DAY[i % 6].length), p[0], p[1], al, i + u * 4, (1.5 - u * .6) * (q[0] === DAI ? .7 : 1) * this.Z / KB); } B.loe(p[0], p[1], al * (.45 + .55 * Math.sin(t * 31 + i * 2.3)), 6 + z2 * 6, i % 4 === 1 ? 1 : 0);
      }
    }

    /* cây kim kéo sợi chỉ khâu lên nền, tới nơi thì bé bung ra */
    veKim(m, a, b, t) {
      const { Z, lg: g } = this, B = this.but, s = a - (m.tb - 1.35); if (s < 0) return; const y0 = this.ngan + 4, S = N * m.P, dai = Math.abs(y0 - m.y), k = out(s / 1.35) * .999, P = u => [m.x + Math.sin(u * 7.2 + m.h) * S * .17 * (1 - u) * (u < .06 ? .6 + u * 7 : 1), y0 + (m.y - y0) * u], al = clamp(1 - Math.max(0, b) / .9, 0, 1), buoc = 6.2 / dai, mui = MUI[this.giay ? 1 : 0]; if (al <= 0) return;
      const n = Math.floor(k / buoc); for (let i = 0; i <= n; i++) { const u = i * buoc, v = Math.min(k, u + buoc * .66); if (v - u < buoc * .1) continue; const p = P(u), q = P(v); B.dan(mui, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, al, Math.atan2(q[1] - p[1], q[0] - p[0]), Math.hypot(q[0] - p[0], q[1] - p[1]) * Z / 76); if (i % 3 === 2 && i < n) { const e = P((i + .83) * buoc); B.hat(e[0], e[1], 1.9, DAY[i % 6][i % 5][1], al, TRON); } }
      if (b < 0) { const p = P(k), q = P(Math.max(0, k - .03)); NANG.kim(g, p[0] * Z, p[1] * Z, 27 * Z, Math.atan2(p[1] - q[1], p[0] - q[0]) + 1.5708); }
    }
    /* giấy cắt rơi lả tả sau lưng các bé */
    veGiay(D, a, r, t) {
      const b = a - D.mat[0].tb, { Z, lg: g, W, H } = this; if (b < 0 || this.nhe) return; const n = Math.round(clamp(W * H / 3800, 10, this.muc ? 10 : 24)), het = clamp(1 - (r - 1.2) / 1.6, 0, 1);
      for (let i = 0; i < n; i++) { const z = rnd(i * 3.3 + 5), v = 15 + z * 13, x0 = rnd(i * 7.1) * W, H1 = this.ngan + 24, y = ((b * v + rnd(i * 5.7) * H1 * 1.4) % (H1 * 1.4)) - 12, x = x0 + Math.sin(t * (.6 + z * .5) + i * 2) * 9, s = (9 + rnd(i * 1.9) * 6) * Z; if (y > H1) continue; const chu = D.chu && a > D.tc - .6 ? clamp(Math.max(D.cy - 6 - y, y - D.cy - D.chu.h - 6) / 6, 0, 1) : 1; NANG.giayRoi(g, i, x * Z, y * Z, s, Math.sin(t * .8 + i) * .9 + i, Math.cos(t * (1.1 + z) + i * 1.7), clamp(b * 1.4 - z * .8, 0, 1) * het * chu); } // không rơi ngang lời chúc
    }

    veMat(m, a, r, t) {
      const B = this.but, b = a - m.tb, P = m.P, { Z, lg: g } = this; if (b < 0) return; const O = lamHet(m.O), H = m.s._hatBe, A = O.anh, K = O.co, pz = P * Z, tan = clamp(1 - r / .4, 0, 1), nhieu = this.dien && this.dien.mat.length > 1;
      const yen = clamp((b - NO) / 1.4, 0, 1), dy = this.nhe ? 0 : Math.sin(b * 1.5) * 1.1 * tan * yen, ng = this.nhe ? 0 : Math.sin(Math.max(0, b - NO) * 1.5) * .05 * clamp((b - NO) / .8, 0, 1) * tan, cs = Math.cos(ng), sn = Math.sin(ng), nx = this.nhe ? 0 : Math.sin(t * 1.15 + m.h) * P * .28 * yen * tan, ny = this.nhe ? 0 : Math.cos(t * .9 + m.h) * P * .16 * yen * tan, cho = q => [m.x + (q.x * cs - q.y * sn) * P + (q.noi ? nx : 0), m.y + (q.x * sn + q.y * cs) * P + dy + (q.noi ? ny : 0)];
      const w = KHUNG * P, dat = (x, y, xoay) => { const c = Math.cos(xoay) * Z, e = Math.sin(xoay) * Z; g.setTransform(c, e, -e, c, x * Z, y * Z); }, lot = al => { if (al <= 0) return; dat(m.x, m.y + dy, ng); g.globalAlpha = al; g.drawImage(m.s._lot, -w / 2, -w / 2, w, w); g.setTransform(1, 0, 0, 1, 0, 0); };
      if (b >= NO && r <= 0) {
        const [T0, T1] = haiTam(g, m.s, O, Math.max(3, Math.round((m.P1 || P) * Z))); g.globalAlpha = 1; dat(m.x, m.y + dy, ng); if (T0) g.drawImage(T0, -w / 2, -w / 2, w, w); if (T1) g.drawImage(T1, -w / 2 + nx, -w / 2 + ny, w, w); g.setTransform(1, 0, 0, 1, 0, 0);
        const nh = this.nhe ? .25 : 1;
        for (let i = Math.floor(m.h) % 9; i < H.length; i += this.muc ? 31 : nhieu ? 17 : 9) { const q = H[i], k = Math.pow(Math.max(0, Math.sin(q.q * 97 + t * nh * (1.6 + q.r * 2))), 15); if (k < .06 || q.toi) continue; const p = cho(q); B.loa(p[0], p[1], k * .4, P * Math.max(1.4, q.w * .6)); } // từng hạt chớp sáng rồi tắt
        for (let i = 0; i < (this.muc ? 10 : nhieu ? 16 : 28); i++) { const v = t * nh * (1.1 + rnd(i * 2.3)) + rnd(i * 4.1 + m.h), l = Math.floor(v), q = H[Math.floor(rnd(i * 7.7 + l * 1.9 + m.h) * H.length)], z = rnd(i * 5.9 + l); if (q.toi) continue; const p = cho(q); B.loe(p[0], p[1], Math.pow(Math.sin((v - l) * Math.PI), 3) * (q.v ? 1 : .8), P * (q.v ? 4.5 : 2.8) + z * z * z * 9, i + l); }
        const cao = m.cao || (m.cao = H.filter(q => q.noi > 1)); if (cao.length) for (let i = 0; i < (nhieu ? 2 : 4); i++) { const v = t * nh * .55 + i * .25 + rnd(m.h + i), l = Math.floor(v), q = cao[Math.floor(rnd(i * 3.7 + l * 5.3 + m.h) * cao.length)], p = cho(q); NANG.loe(g, p[0] * Z, p[1] * Z, N * P * (.17 + .13 * rnd(l + i)) * Z, Math.pow(Math.sin((v - l) * Math.PI), 5)); } // tia nắng bật khỏi mặt đá
        return;
      }
      if (r > 0) { lot(1 - r / .3); for (let i = 0; i < H.length; i++) { const q = H[i], u = Math.max(0, r - q.q * .7), p = cho(q), al = clamp(2.2 - u * 1.2, 0, 1); if (al <= .03) continue; const x = p[0] + (q.x * .55 + (q.r - .5) * 16) * u, y = p[1] + u * u * (46 + q.r * 34) - u * (4 + q.r * 10); B.dan(A[i], x, y, al, ng + u * (q.r - .5) * 7, K[i] * pz); if (q.q > .975) B.loe(x, y, al * chop(t, q.r, 8, 6), 9, i); } return; } // tan: từng hạt rời ra rồi rơi
      lot(clamp((b - 1.15) / .4, 0, 1));
      for (let i = 0; i < H.length; i++) { // bung: từng hạt xoáy ra như pháo hoa rồi về đúng chỗ, đá và charm đáp xuống sau cùng
        const q = H[i]; if (q.noi > 1) { const k = clamp((b - .6 - q.q * .4) / .55, 0, 1); if (!k) continue; const c = k - 1, e = 1 + 2.4 * c * c * c + 1.4 * c * c; B.dan(A[i], m.x + q.x * P, m.y + q.y * P - (1 - e) * 9, k * 3, (1 - e) * 2.2 * (q.r > .5 ? 1 : -1), (2 - e) * K[i] * pz); if (k > .7 && q.noi === 3) B.loe(m.x + q.x * P, m.y + q.y * P, Math.sin((k - .7) / .3 * Math.PI), q.w * P * 1.6, i); continue; }
        const k = clamp((b - q.r * .22 - Math.hypot(q.x, q.y) / N * .2) / 1.2, 0, 1); if (!k) continue; const e = 1 - Math.pow(1 - k, 4), R = P * (e + Math.sin(e * Math.PI) * (.16 + q.q * .34)), h = (1 - e) * (1.2 + q.q * .9), c = Math.cos(h) * R, s = Math.sin(h) * R; B.dan(A[i], m.x + q.x * c - q.y * s, m.y + q.x * s + q.y * c, 1, (1 - e) * 5, (.45 + .55 * e) * K[i] * pz); if (q.q > .985) B.loe(m.x + q.x * c - q.y * s, m.y + q.x * s + q.y * c, chop(t, q.r, 8, 5) * (1 - k), 10, i);
      }
    }

    veChu(D, a, r, t) {
      const B = this.but, X = D.X, { b, pts: ds, ky } = D.chu, hien = q => (a - D.tc - q[2] * .75 - (q[0] / 230 + .5) * .75) / .5;
      const chon = CUOM.chu, gan = h => { const c = hex(h); return [h, h, doc(pha(c, TRANG, .16))]; }, { Z, lg: g } = this, le = 6, khoa = [chon, this.giay, Z, nenNay].join(); let C = D._chu;
      if (!C || C.khoa !== khoa) { // chọn màu và hình hạt cho từng nét, làm một lần
        const nhieu = chon === "nhieu" ? (this.giay ? ["#d3142a", "#e59a0c", "#2f7fb8"] : ["#ff8a8f", "#ffc53a", "#a6dcff"]).map(gan) : null, vang = chon && !nhieu && hex(chon)[0] > 190 && hex(chon)[2] < 110 && hex(chon)[1] > 120, CHU = chon && !nhieu ? gan(chon) : this.giay ? ["#c90f1f", "#d3142a", "#c90f1f"] : ["#fff3da", "#fff3da", "#ffe2a0"], KY = vang ? gan(this.giay ? "#c90f1f" : "#fff3da") : this.giay ? ["#d97800", "#e88a06", "#d97800"] : ["#ffb020", "#ffc53a", "#ffb020"], h = nenNay === "rieng" ? cv(this.W * 4, (D.chu.h + le * 2) * 4) : null;
        C = D._chu = { khoa, h, hg: h && h.getContext("2d"), vien: new Uint8Array(ds.length), im: ds.map((q, i) => { const dai = q[3] > 1; return hat((q[2] === ky ? KY : nhieu ? nhieu[q[4] % 3] : CHU)[Math.floor(rnd(i * 2.9) * 3)], dai ? DAI : TRON, b * 1.02 * Z, b * 1.02 * (dai ? 1.48 : 1) * Z, dai ? 1.571 : 0); }) }; if (h) { h._rieng = 1; C.hg.fillStyle = this.giay ? "#fffaf2" : "#1c1412"; C.hg.scale(4, 4); }
      }
      if (C.h && r < .6) { ds.forEach((q, i) => { if (C.vien[i] || hien(q) < .7) return; C.vien[i] = 1; C.h._moi = true; const d = q[3] > 1 ? b * .3 : 0; C.hg.beginPath(); C.hg.roundRect(X + q[0] - d - b * 1.05, q[1] + le - b * 1.05, d * 2 + b * 2.1, b * 2.1, b * 1.05); C.hg.fill(); }); g.globalAlpha = .78 * clamp(1 - r / .5, 0, 1); g.drawImage(C.h, 0, (D.cy - le) * Z, this.W * Z, C.h.height / 4 * Z); g.globalAlpha = 1; } // viền sau chữ khi nền là ảnh của khách
      ds.forEach((q, i) => {
        const h = hien(q); if (h <= 0) return; const z = rnd(i * 1.3), z2 = rnd(i * 2.9), x0 = X + q[0], y0 = D.cy + q[1], e = C.im[i];
        if (r > .2) { const v = Math.max(0, r - .2 - z * .8); if (v > 0) { B.dan(e, x0 + (z - .5) * 18 * v, y0 + v * v * 50 - v * 5, clamp(2.2 - v * 1.2, 0, 1), v * 6 * (z - .5)); return; } }
        if (h < 1) { const c = h - 1, k = 1 + 2.5 * c * c * c + 1.5 * c * c; B.dan(e, x0 + (z - .5) * 18 * (1 - k), y0 - 15 * (1 - k) * (.4 + z), h * 4, (1 - k) * (z - .5) * 6, .5 + .5 * k); return; } // từng hạt rơi xuống, nảy nhẹ rồi nằm yên
        B.dan(e, (Math.round(x0 * Z - e.width / 2) + e.width / 2) / Z, (Math.round(y0 * Z - e.height / 2) + e.height / 2) / Z, 1); // nằm đúng điểm ảnh cho nét
        if (z > .8) { B.loa(x0 - b * .1, y0 - b * .1, chop(t, z2, 4.5, 14) * .6, b * .8); if (z > .9) B.loe(x0, y0, h < 1.6 ? Math.sin((h - 1) / .6 * Math.PI) : chop(t, z2, 5, 9), 6 + z2 * 5, i); }
      });
    }
  }
  self.Canh = CanhCuom;

  Be.veNho = (canvas, s, o) => { // ráp một lần rồi giữ lại tấm nhỏ
    if (!s._nho) { const O = lamHet(rap(s)), c = s._nho = cv(N * 6, N * 6), g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.translate(-24, -24); veTam(g, s, O, 6, 0); veTam(g, s, O, 6, 1); }
    const w = canvas.width = canvas.height = o === 1 ? 216 : N * 6, q = canvas.getContext("2d"); q.imageSmoothingQuality = "high"; q.drawImage(s._nho, 0, 0, w, w);
  };
  Be.veNhoDan = (canvas, s, o) => { // như veNho nhưng làm từng chút trong lúc trang vẫn chạy; gọi lại thì bỏ việc cũ của khung đó
    const cu = viec.indexOf(canvas._viec); if (cu >= 0) viec.splice(cu, 1); if (s._nho) { gap = false; Be.veNho(canvas, s, o); return; }
    gap = true; viec.unshift(canvas._viec = (function* () { yield* rap(s).viec; yield; Be.veNho(canvas, s, o); gap = viec.some(v => v !== canvas._viec && v.nho); })()); canvas._viec.nho = 1;
  };
  CUOM.mo = true; Object.defineProperty(CUOM, "conViec", { get: () => viec.length }); CUOM.am = () => viec.push(amKho()); CUOM.am(); CUOM.charm = charm; CUOM.kho = kho; CUOM.to = () => cacTo.length; CUOM.dan = dan2; CUOM.KIEU = { SAO5, HOA, KIM, NGOCTRAI, PHALE, TIMC };

  /* ---------- tiêu đề trang đầu xâu bằng hạt: vị trí hạt tính sẵn ở tieu-de.js ---------- */
  const MAUTIT = [["#c90f1f", "#d3142a", "#c90f1f", "#d3142a", "#d3142a", "#e0323f", "#ee5a1c", "#f07a1a", "#f5a31a"], ["#3f7fd6", "#5b8bff", "#6f8df0", "#7d6be0", "#9a78ea", "#4a69cf"]];
  CUOM.tieuDe = (canvas, ma) => {
    const D = TIEUDE[ma] || TIEUDE.vi; canvas.style.aspectRatio = D.w + " / " + D.h; const rong = canvas.clientWidth; if (!rong) return; const S = rong / D.w * Math.min(3, Math.max(2, devicePixelRatio || 1)), khoa = ma + Math.round(S * 100); if (canvas._khoa === khoa) return; canvas._khoa = khoa;
    canvas.width = Math.round(D.w * S); canvas.height = Math.round(D.h * S); const g = canvas.getContext("2d"); g.imageSmoothingQuality = "high";
    D.d.forEach((h, k) => { for (let i = 0; i < h.length; i += 2) { const m = MAUTIT[k], e = hat(m[Math.floor(rnd(i * 1.85 + k * 9 + 2) * m.length)], TRON, 24, 24), w = e.width / 24 * 3.3 * S; g.drawImage(e.to, e.x, e.y, e.width, e.height, h[i] / 10 * S - w / 2, h[i + 1] / 10 * S - w / 2, w, w); } });
  };

  /* ---------- hàng nút chọn nền ---------- */
  const hang = document.querySelector("#nenChon"), tep = document.querySelector("#tepNen");
  const nut = (id, ten, en, src, chu, cha = hang) => { const b = document.createElement("button"); b.type = "button"; b.dataset.nen = id; const i = b.anh = document.createElement("i"), n = document.createElement("span"); if (src) i.style.backgroundImage = `url("${src}")`; if (chu) i.textContent = chu; n.dataset.vi = ten; n.dataset.en = en; n.textContent = ten; b.append(i, n); b.onclick = () => id === "rieng" ? tep.click() : CUOM.dat(id); cha.append(b); return b; };
  
  nut("giay", "Giấy trắng", "White paper", NENTHEU.find(n => n.m === "giay").src);
  VAI.ds.filter(d => d.m !== "mau").forEach(d => VAI.san(d.m).then(() => { nutVai[d.m].anh.style.backgroundImage = `url("${VAI.dung(d.m, 132, 100, 2.4).toDataURL("image/jpeg", .85)}")`; })); VAI.ds.forEach(d => { nutVai[d.m] = nut(d.m, d.ten, d.en); });
  const rieng = nut("rieng", "Ảnh của bạn", "Your photo", null, "+");
  tep.onchange = async e => { const f = e.target.files[0]; e.target.value = ""; if (!f) return; try { const i = await createImageBitmap(f, { imageOrientation: "from-image" }), z = Math.min(1, 2200 / Math.max(i.width, i.height)), c = cv(i.width * z, i.height * z); c.getContext("2d").drawImage(i, 0, 0, c.width, c.height); const nh = cv(16, 16), ng = nh.getContext("2d"); ng.drawImage(c, 0, 0, 16, 16); const d = ng.getImageData(0, 0, 16, 16).data; let l = 0; for (let e = 0; e < 1024; e += 4) l += lum([d[e], d[e + 1], d[e + 2]]) / 256; anhNen.rieng = { a: { i: c, y: .5, l } }; rieng.anh.textContent = ""; const n = cv(108, 92), k = Math.max(108 / c.width, 92 / c.height); n.getContext("2d").drawImage(c, (108 - c.width * k) / 2, (92 - c.height * k) / 2, c.width * k, c.height * k); rieng.anh.style.backgroundImage = `url("${n.toDataURL("image/jpeg", .8)}")`; CUOM.dat("rieng"); } catch (x) { const b = document.querySelector("#bao"); b.textContent = T("loiAnh"); b.classList.add("hien"); setTimeout(() => b.classList.remove("hien"), 3600); } };
  const cham = (cha, ds, ten, bam) => { for (const m of ds) { const b = document.createElement("button"); b.type = "button"; b.dataset[ten] = m; b.style.background = m === "nhieu" ? "linear-gradient(90deg,#d3142a 33%,#f0a818 33% 66%,#2f7fb8 66%)" : m || "none"; if (m) b.setAttribute("aria-label", m === "nhieu" ? T("nhieuMau") : m); else { b.dataset.i = "tuDong"; b.className = "tuDong"; b.textContent = T("tuDong"); } b.onclick = () => bam(m); document.querySelector(cha).append(b); } };
  cham("#mauDs", ["#f6d5da", "#f4e3b5", "#bcd3c4", "#b3c4ce", "#d9cdea", "#f3f1ec", "#7a1f2b", "#2f4a45", "#27364f", "#3e2a21"], "mau", m => CUOM.datMau(m)); cham("#chuDs", ["", "#c90f1f", "#e8960c", "#2468a8", "#2f8a5f", "#e0578c", "#fff3da", "#3e2a21", "nhieu"], "chu", m => CUOM.datChu(m));
  let henMau = 0; document.querySelector("#mauO").oninput = e => { const v = e.target.value; clearTimeout(henMau); henMau = setTimeout(() => CUOM.datMau(v), 90); }; document.querySelector("#chuO").oninput = e => CUOM.datChu(e.target.value); let henSang = 0; document.querySelector("#sangKeo").oninput = e => { const v = +e.target.value / 100; clearTimeout(henSang); henSang = setTimeout(() => CUOM.datSang(v), 0); };
  try { const d = JSON.parse(localStorage.getItem(LUUCHINH)); if (d) { CUOM.chu = d.chu === "nhieu" || /^#[0-9a-f]{6}$/i.test(d.chu) ? d.chu : ""; VAI.datMau(String(d.mau)); } } catch (e) { }
  veNut(); // mỗi lần mở trang đều bắt đầu từ giấy trắng, độ sáng nguyên bản
  CUOM.dat(nenNay).catch(() => { });
})();
