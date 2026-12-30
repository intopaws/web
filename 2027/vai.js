/* Các mặt vải: dệt từng sợi bằng code, riêng "Thô xanh" là ảnh chụp thật trong giay-dan.js.
   Mỗi vải có một lớp thêu ở góc và đường chỉ lược quanh mép.
   sang: vải sáng (chữ đỏ, logo nâu) hay vải tối (chữ kem, logo trắng). */
(function () {
  "use strict";
  const T = 384, N = 96, B = T / N; // ô lặp, số sợi, bề rộng sợi
  const rnd = s => { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const cv = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), tron = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), rgb = (c, a = 1) => `rgba(${c.map(v => Math.round(v)).join()},${a})`;
  const TAU = 6.28318;

  /* ---------- sợi dệt ---------- */
  const doi = (s, k) => .5 + .5 * Math.sin(k / T * TAU * (1 + s % 3) + s * 2.4); // độ dày sợi đổi dần, khớp mép ô
  function det(mau, tho = 1, cheo = 0) { // mau(i, j, doc) -> màu sợi dọc / ngang; cheo: dệt chéo kiểu lụa, gấm
    const c = cv(T, T), g = c.getContext("2d"), im = g.createImageData(T, T), d = im.data;
    for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
      const i = Math.floor(x / B), j = Math.floor(y / B), u = (x % B + .5) / B * 2 - 1, v = (y % B + .5) / B * 2 - 1, doc = cheo ? cheo(i, j) : (i + j) % 2 === 0;
      const s = doc ? i + 7 : j + 191, dc = doc ? u : v, day = .72 + .28 * doi(s, doc ? y : x), sang = 1 - Math.pow(Math.abs(dc) / day, 3) * .3 * tho - Math.pow(Math.abs(doc ? v : u), 4) * .13 * tho + (rnd(s) - .5) * .1 * tho + (rnd(x * 1.7 + y * 53.1) - .5) * .05 * tho;
      const m = mau(i, j, doc, x, y), o = (y * T + x) * 4; d[o] = m[0] * sang; d[o + 1] = m[1] * sang; d[o + 2] = m[2] * sang; d[o + 3] = 255;
    }
    g.putImageData(im, 0, 0); return c;
  }
  function loang(w, h, k, mau) { // loang sáng tối rất rộng để vải không phẳng
    const c = cv(9, 14), g = c.getContext("2d"); for (let y = 0; y < 14; y++) for (let x = 0; x < 9; x++) { const r = rnd(x * 3.7 + y * 17.3 + k); g.fillStyle = r > .5 ? `rgba(255,255,255,${(r - .5) * .3})` : rgb(mau, (.5 - r) * .34); g.fillRect(x, y, 1, 1); } return c;
  }
  const lap = f => { let c; return () => c || (c = f()); };
  const hoa5 = (g, x, y, r, a = 0) => { g.beginPath(); for (let i = 0; i < 5; i++) { const h = a + i * 1.25664 - 1.5708; g.moveTo(x + Math.cos(h) * r * .55 + r * .42, y + Math.sin(h) * r * .55); g.arc(x + Math.cos(h) * r * .55, y + Math.sin(h) * r * .55, r * .42, 0, 7); } g.fill(); };

  const ODET = {
    linen: lap(() => { const a = hex("#fff3df"), b = hex("#fffbf0"); return det((i, j, doc) => tron(a, b, rnd(doc ? i : j + 300)), 1.15); }),
    caro: lap(() => { const a = hex("#fbfaf6"), b = hex("#a9c4d8"); return det((i, j, doc) => Math.floor((doc ? i : j) / 12) % 2 ? b : a, .8); }),
    gam: lap(() => { const a = hex("#b5202a"), b = hex("#c42c34"); return det((i, j, doc) => doc ? a : b, .62, (i, j) => (i - j + 960) % 4 !== 0); }), // đỏ trơn, dệt chéo
    lua: lap(() => { const a = hex("#f3cdd3"), b = hex("#f8dbde"); return det((i, j, doc) => doc ? a : b, .42, (i, j) => (i - j * 3 + 960) % 5 !== 0); }),
    ni: lap(() => { // nỉ: hàng nghìn sợi lông ngắn nằm rối
      const c = cv(T, T), g = c.getContext("2d"), m = ["#5a3d30", "#6b4a3b", "#4a3127", "#7b5747", "#3e2a21"].map(hex); g.fillStyle = "#553a2e"; g.fillRect(0, 0, T, T); g.lineCap = "round";
      for (let i = 0; i < 9000; i++) { const x = rnd(i * 1.1) * T, y = rnd(i * 2.3) * T, h = rnd(i * 3.7) * TAU, l = 7 + rnd(i * 5.1) * 17, k = (rnd(i * 7.9) - .5) * 12; g.strokeStyle = rgb(m[i % 5], .42); g.lineWidth = .8 + rnd(i) * .9; const ve = (X, Y) => { g.beginPath(); g.moveTo(X, Y); g.quadraticCurveTo(X + Math.cos(h) * l * .5 - Math.sin(h) * k, Y + Math.sin(h) * l * .5 + Math.cos(h) * k, X + Math.cos(h) * l, Y + Math.sin(h) * l); g.stroke(); }; for (const X of [x, x - T]) for (const Y of [y, y - T]) if (X > -26 && Y > -26 || X === x && Y === y) ve(X, Y); if (x < 26) ve(x + T, y); if (y < 26) ve(x, y + T); }
      return c;
    })
  };
  function nepLua(w, h) { // lụa: nếp xếp mềm chạy chéo
    const W = 120, H = Math.round(120 * h / w), c = cv(W, H), g = c.getContext("2d"), im = g.createImageData(W, H), d = im.data;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const u = x / W, v = y / W, s = u * 1.05 + v * .5 + .12 * Math.sin(v * 3.1 + 1) + .05 * Math.sin(u * 5 + v * 4), k = Math.sin(s * 8.5) * .55 + Math.sin(s * 17 + 1.3 + v) * .28 + Math.sin(s * 31 + u * 2) * .12, o = (y * W + x) * 4; if (k > 0) { d[o] = d[o + 1] = d[o + 2] = 255; d[o + 3] = Math.pow(k, 1.6) * 150; } else { d[o] = 176; d[o + 1] = 92; d[o + 2] = 112; d[o + 3] = Math.pow(-k, 1.2) * 96; } }
    g.putImageData(im, 0, 0); return c;
  }

  /* ---------- thêu: từng sợi chỉ có bóng, thân và ánh sáng ---------- */
  function soi(g, x0, y0, x1, y1, w, mau, u = 0) { // một mũi chỉ
    const m = hex(mau), l = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / l, ny = (x1 - x0) / l, cx = (x0 + x1) / 2 + nx * u, cy = (y0 + y1) / 2 + ny * u;
    const ve = (c, W, dx, dy) => { g.strokeStyle = c; g.lineWidth = W; g.beginPath(); g.moveTo(x0 + dx, y0 + dy); g.quadraticCurveTo(cx + dx, cy + dy, x1 + dx, y1 + dy); g.stroke(); };
    ve("rgba(40,20,20,.26)", w * 1.15, w * .3, w * .55); ve(rgb(tron(m, [50, 20, 30], .22)), w, 0, 0); ve(rgb(m), w * .72, -w * .08, -w * .08); ve(rgb(tron(m, [255, 255, 255], .6), .75), w * .24, -w * .16, -w * .2);
  }
  function hatNut(g, x, y, r, mau) { const m = hex(mau); g.fillStyle = "rgba(40,20,20,.3)"; g.beginPath(); g.arc(x + r * .25, y + r * .45, r * 1.05, 0, 7); g.fill(); const q = g.createRadialGradient(x - r * .35, y - r * .4, 0, x, y, r); q.addColorStop(0, rgb(tron(m, [255, 255, 255], .75))); q.addColorStop(.5, rgb(m)); q.addColorStop(1, rgb(tron(m, [60, 20, 10], .4))); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }

  const DS = [ // o: ô dệt
    { m: "linen", ten: "Linen kem", en: "Cream linen", sang: true, o: "linen", nen: "#efe6d6" },
    { m: "caro", ten: "Caro xanh", en: "Blue gingham", sang: true, o: "caro", nen: "#dfe8ee" },
    { m: "gam", ten: "Vải đỏ", en: "Red cloth", sang: false, o: "gam", nen: "#b5202a" },
    { m: "lua", ten: "Lụa đào", en: "Pink silk", sang: true, o: "lua", nen: "#f3cdd3" },
    { m: "ni", ten: "Nỉ nâu", en: "Brown felt", sang: false, o: "ni", nen: "#553a2e" },
    { m: "tho", ten: "Thô xanh", en: "Slate rib", sang: false, anh: "xanh", nen: "#5d7887" }
  ];
  const RIENG = { m: "mau", ten: "Màu tuỳ thích", en: "Any colour", o: "mau" }; DS.push(RIENG); let gocMau = null;
  function datMau(h) { // vải trơn nhuộm màu khách chọn
    if (!/^#[0-9a-f]{6}$/i.test(h)) return; const c = hex(h); Object.assign(RIENG, { nen: h, sang: c[0] * .3 + c[1] * .59 + c[2] * .11 > 148 }); gocMau = null;
  }
  ODET.mau = () => { if (!gocMau) { const c = hex(RIENG.nen), a = tron(c, [255, 255, 255], .1), b = tron(c, [255, 255, 255], .2); gocMau = det((i, j, doc) => tron(a, b, rnd(doc ? i : j + 300)), .8); } return gocMau; };
  datMau("#bcd3c4");
  const anhThat = {}; for (const d of DS) if (d.anh) { const i = anhThat[d.anh] = new Image(); i.src = GIAYDAN[d.anh]; d.san = i.decode ? i.decode().catch(() => { }) : new Promise(r => { i.onload = r; }); }

  function dung(m, w, h, Z) { // Z: điểm ảnh cho một đơn vị cảnh
    const d = DS.find(e => e.m === m), c = cv(w, h), g = c.getContext("2d"), k = Z / 6; g.imageSmoothingQuality = "high"; g.fillStyle = d.nen; g.fillRect(0, 0, w, h);
    if (d.anh) { const i = anhThat[d.anh], z = Math.max(w / i.naturalWidth, h / i.naturalHeight); if (i.naturalWidth) g.drawImage(i, (w - i.naturalWidth * z) / 2, (h - i.naturalHeight * z) / 2, i.naturalWidth * z, i.naturalHeight * z); }
    else { const s = Math.max(.5, k); g.save(); g.scale(s, s); g.fillStyle = g.createPattern(ODET[d.o](), "repeat"); g.fillRect(0, 0, w / s, h / s); g.restore(); }
    if (m === "lua") g.drawImage(nepLua(w, h), 0, 0, w, h);
    g.drawImage(loang(w, h, m.length * 7.7, hex(d.sang ? "#a08070" : "#1a0a10")), 0, 0, w, h);
    return c;
  }
  self.VAI = { ds: DS, datMau, get mau() { return RIENG.nen; }, dung, san: m => (DS.find(d => d.m === m) || {}).san || Promise.resolve(), soi, hatNut };
})();
