/* Cảnh giao thừa bến Bạch Đằng, Quận 1, bằng pixel. Mọi chuyển động là hàm của thời gian t (giây),
   nên có thể "tua" tới đúng khoảnh khắc đẹp nhất để chụp thiệp. */
(function () {
  "use strict";
  const N = self.CO_BE || 40; // mặt bé = lưới 40 x 40 đốm sáng
  const MAU = ["#ffe9a8", "#ffc94d", "#ff5a45", "#fff3dc", "#ffb03a", "#ff8a6b", "#ffd98a", "#bfe0f5"];
  const DO = "#ff4b3a", VANG = "#ffcf57", KEM = "#fff0c9";
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const out = k => 1 - Math.pow(1 - clamp(k, 0, 1), 3);
  const rnd = s => { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
  const css = c => `rgb(${c[0]},${c[1]},${c[2]})`;
  const cv = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);

  /* ---------- hình pháo nhỏ: bông, sao, dấu chân, xương, tim ---------- */
  const HINH = {
    tron: () => Array.from({ length: 46 }, (_, i) => { const a = i * 2.39996, r = Math.sqrt((i + .5) / 46); return [Math.cos(a) * r, Math.sin(a) * r]; }),
    bong: () => Array.from({ length: 60 }, (_, i) => { const a = i / 60 * 6.2832, r = .72 + .28 * Math.abs(Math.cos(a * 2.5)); return [Math.cos(a - 1.57) * r, Math.sin(a - 1.57) * r]; }).concat(Array.from({ length: 10 }, (_, i) => [Math.cos(i * .628) * .22, Math.sin(i * .628) * .22])),
    sao: () => Array.from({ length: 50 }, (_, i) => { const k = i / 5, s = Math.floor(k), f = k - s, p = n => { const a = n * .62832 - 1.5708, r = n % 2 ? .45 : 1; return [Math.cos(a) * r, Math.sin(a) * r]; }, a = p(s), b = p(s + 1); return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; }),
    chan: () => { const o = []; const e = (x, y, rx, ry, n) => { for (let i = 0; i < n; i++) { const a = i * 2.39996, r = Math.sqrt((i + .5) / n); o.push([x + Math.cos(a) * rx * r, y + Math.sin(a) * ry * r]); } }; e(0, .38, .5, .4, 30); e(-.72, -.1, .19, .27, 9); e(-.27, -.55, .2, .3, 10); e(.27, -.55, .2, .3, 10); e(.72, -.1, .19, .27, 9); return o; },
    xuong: () => { const o = []; for (let i = 0; i < 14; i++) o.push([-.5 + i / 13, -.13], [-.5 + i / 13, .13]); for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; o.push([sx * .72 + Math.cos(a) * .22, sy * .22 + Math.sin(a) * .22]); } return o; },
    tim: () => Array.from({ length: 48 }, (_, i) => { const a = i / 48 * 6.2832; return [Math.pow(Math.sin(a), 3) * .95, -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16]; })
  };
  const DIEM = {}; for (const k in HINH) DIEM[k] = HINH[k]();
  const LOAI = ["bong", "sao", "chan", "xuong", "tim", "tron"];

  /* ---------- các bé ngồi mái nhà (nhìn từ sau lưng) ---------- */
  const NGOI = [
    { mau: "#a6886b", ten: "meo", v: [".X....X..", ".XX..XX..", ".XXXXXX..", ".XXXXXX..", "..XXXX...", "..XXXX...", ".XXXXXX..", ".XXXXXX..", "XXXXXXXX.", "XXXXXXXX.", "XXXXXXXXX", ".XXXXXX.X", ".......XX"] },
    { mau: "#c9bba8", ten: "gâu", v: ["..XXXX..", ".XXXXXX.", "XXXXXXXX", "XXXXXXXX", "XX.XX.XX", "..XXXX..", ".RRRRRR.", ".XXXXXX.", ".XXXXXX.", "XXXXXXXX", "XXXXXXXX", "XXXXXXXX", ".XX..XX."] },
    { mau: "#8d9399", ten: "ụt ịt", v: [".XX.XX.", ".XX.XX.", ".XX.XX.", ".XXXXX.", ".XXXXX.", "..XXX..", ".XXXXX.", "XXXXXXX", "XXXWXXX", "XXWWWXX", ".XXWXX."] },
    { mau: "#d8d0c4", ten: "bee, năm của tui", v: ["H......H", "HH....HH", ".HH..HH.", "..XXXX..", "XXXXXXXX", "..XXXX..", "..RRRR..", ".XXXXXX.", "XXXXXXXX", "XXXXXXXX", "XXXXXXXX", ".XXXXXX.", ".X....X."] }
  ];

  /* ---------- chữ -> đốm sáng ---------- */
  function chuThanhDiem(text, maxW, gian = 0) {
    const c = cv(maxW, 300), g = c.getContext("2d", { willReadFrequently: true });
    g.font = "400 17px Handjet"; g.fillStyle = "#fff"; text = String(text).normalize("NFC");
    // đặt từng chữ vào đúng ô pixel, không để nét bị nhoè sang ô bên
    const rongKy = ch => Math.max(1, Math.round(g.measureText(ch).width)) + gian, rong = t => { let n = 0; for (const ch of t) n += rongKy(ch); return n; };
    const lines = []; let cur = "", [than, ky] = text.split("\n");
    for (let w of than.split(/\s+/).filter(Boolean)) {
      while (rong(w) > maxW - 4) { let n = w.length; while (n > 1 && rong(w.slice(0, n)) > maxW - 4) n--; if (cur) { lines.push(cur); cur = ""; } lines.push(w.slice(0, n)); w = w.slice(n); }
      const t = cur ? cur + " " + w : w;
      if (rong(t) > maxW - 4) { lines.push(cur); cur = w; } else cur = t;
    }
    if (cur) lines.push(cur);
    // chia đều chữ giữa 2 dòng cho cân
    if (lines.length === 2) {
      const ws = lines.join(" ").split(" "); let best = 1e9, k = 1;
      for (let i = 1; i < ws.length; i++) { const a = rong(ws.slice(0, i).join(" ")), b = rong(ws.slice(i).join(" ")); if (Math.max(a, b) < best) { best = Math.max(a, b); k = i; } }
      if (best <= maxW - 4) { lines[0] = ws.slice(0, k).join(" "); lines[1] = ws.slice(k).join(" "); }
    }
    if (ky) lines.push(...(lines.splice(5), [ky])); // tên bé ký ở dòng riêng
    const LH = 20, pts = [];
    lines.slice(0, 6).forEach((l, i) => { let x = Math.round((maxW - rong(l)) / 2); for (const ch of l) { g.fillText(ch, x, i * LH + 15); x += rongKy(ch); } });
    const h = Math.min(lines.length, 6) * LH + 4, d = g.getImageData(0, 0, maxW, h).data;
    for (let y = 0; y < h; y++) for (let x = 0; x < maxW; x++) if (d[(y * maxW + x) * 4 + 3] > 118) pts.push([x - maxW / 2, y, Math.floor(y / LH)]);
    return { pts, h, dong: Math.min(lines.length, 6) };
  }

  /* ---------- mặt bé -> đốm sáng ---------- */
  // Kéo giãn sáng tối và tăng độ rực: phần tối nhất vẫn sáng hơn trời đêm, mắt mũi vẫn rõ.
  function bangMau(s) {
    if (s._mau) return s._mau;
    const pal = s.pal.map(hex), dem = pal.map(() => 0); for (const i of s.ix) if (i) dem[i - 1]++;
    const L = c => (c[0] * .3 + c[1] * .59 + c[2] * .11) / 255, co = pal.map(L).filter((_, i) => dem[i] > 3);
    const lo = Math.min(...co), hi = Math.max(...co, lo + .12);
    return s._mau = pal.map(c => {
      const l = L(c), m = clamp((l - lo) / (hi - lo), 0, 1), moi = (.13 + .8 * Math.pow(m, .95)) * .62 + clamp(l * 1.1, .12, .93) * .38, k = moi / Math.max(l, .04);
      return c.map((v, i) => { const x = moi * 255 + (v - l * 255) * Math.min(k, 1.7) * 1.06; return Math.round(clamp(x + [7, 1, -3][i], 0, 255)); });
    });
  }
  function domMat(s) {
    if (s._dom) return s._dom;
    const pal = bangMau(s), o = [], co = (x, y) => x >= 0 && y >= 0 && x < N && y < N && s.ix[y * N + x] > 0;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = s.ix[y * N + x]; if (!i || !pal[i - 1]) continue;
      const vien = !co(x - 1, y) || !co(x + 1, y) || !co(x, y - 1) || !co(x, y + 1);
      o.push({ x: x - N / 2 + .5, y: y - N / 2 + .5, v: vien, c: css(vien ? mix(pal[i - 1], [255, 226, 150], .38) : pal[i - 1]), r: rnd(x * 7.3 + y * 91.7), q: rnd(x * 3.1 + y * 17.9) });
    }
    return s._dom = o;
  }
  // Khuôn mặt vẽ sẵn, bo nét răng cưa theo từng điểm ảnh nhỏ để nhìn rõ mặt hơn
  function khuon(s, P) {
    s._khuon = s._khuon || {}; if (s._khuon[P]) return s._khuon[P];
    const A = Int16Array.from({ length: N * N }, () => 0), M = [[0, 0, 0]], id = {};
    for (const q of domMat(s)) { if (!id[q.c]) { id[q.c] = M.length; M.push(q.c.match(/\d+/g).map(Number)); } A[(q.y + N / 2 - .5) * N + q.x + N / 2 - .5] = id[q.c]; }
    const S = N * P, c = cv(S, S), g = c.getContext("2d"), im = g.createImageData(S, S), d = im.data, at = (x, y) => x < 0 || y < 0 || x >= N || y >= N ? 0 : A[y * N + x];
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const X = Math.floor(x / P), Y = Math.floor(y / P), fx = (x % P + .5) / P, fy = (y % P + .5) / P; let v = at(X, Y);
      const a = fx < .5 ? -1 : 1, b = fy < .5 ? -1 : 1, n = at(X + a, Y), m = at(X, Y + b);
      if (n === m && n !== v && at(X - a, Y) !== n && at(X, Y - b) !== n && Math.abs(fx - .5) + Math.abs(fy - .5) > .5) v = n;
      if (!v) continue; const i = (y * S + x) * 4, C = M[v]; d[i] = C[0]; d[i + 1] = C[1]; d[i + 2] = C[2]; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0); return s._khuon[P] = c;
  }
  // Bán kính mép mặt theo 72 hướng, để tia lửa toả ra đúng theo dáng bé
  function mep(s) {
    if (s._mep) return s._mep; const r = new Array(72).fill(8);
    for (const q of domMat(s)) { const i = ((Math.round(Math.atan2(q.y, q.x) / 6.2832 * 72) % 72) + 72) % 72, d = Math.hypot(q.x, q.y); for (const j of [i, (i + 1) % 72]) if (d > r[j]) r[j] = d; }
    return s._mep = r;
  }

  class Canh {
    constructor(canvas) { this.c = canvas; this.g = canvas.getContext("2d"); this.phao = []; this.dien = null; this.chom = []; this.den = []; this.noi = []; this.t = 0; this.tamX = .5; this.tren = 14; this.nhe = false; }

    datCo(W, H) {
      if (W === this.W && H === this.H) return;
      this.W = W; this.H = H; this.c.width = W; this.c.height = H; this.g.imageSmoothingEnabled = false;
      this.ry = Math.round(H * (H > W ? .77 : .79)); // mép sông
      this.fx = cv(W, this.ry); this.fg = this.fx.getContext("2d"); this.tx = cv(W, this.ry); this.tg = this.tx.getContext("2d"); // lớp chữ riêng, không ăn quầng sáng
      this.nho = cv(Math.ceil(W / 5), Math.ceil(this.ry / 5)); this.ng = this.nho.getContext("2d");
      this.veNen();
    }

    veNen() {
      const { W, H, ry } = this, b = this.nen = cv(W, H), g = b.getContext("2d");
      // trời: đen xanh ở trên, ửng ánh đèn thành phố ở chân trời, chuyển bằng chấm dither
      const TR = ["#03050b", "#050914", "#090f1f", "#0f192d", "#18263f", "#2a3551", "#4d425a", "#865350", "#b9734f"].map(hex), im = g.createImageData(W, ry), d = im.data;
      for (let y = 0; y < ry; y++) for (let x = 0; x < W; x++) {
        const k = Math.pow(y / ry, 1.75) * (TR.length - 1), f = Math.floor(k), c = TR[Math.min(TR.length - 1, f + (k - f > BAYER[(y & 3) * 4 + (x & 3)] ? 1 : 0))], i = (y * W + x) * 4;
        const m = Math.exp(-Math.pow((y - ry * .55 + x * .42 * ry / W) / (ry * .12), 2)) * (.45 + .55 * rnd(Math.floor(x / 9) * 3.7 + Math.floor(y / 7) * 9.1));
        const s = m * .36 > BAYER[((y + 1) & 3) * 4 + ((x + 2) & 3)] ? 10 : 0;
        d[i] = c[0] + s; d[i + 1] = c[1] + s; d[i + 2] = c[2] + s * 1.4; d[i + 3] = 255;
      }
      g.putImageData(im, 0, 0);
      const ns = Math.round(W * ry / 170); this.sao = [];
      for (let i = 0; i < ns; i++) {
        const x = Math.floor(rnd(i + .3) * W), y = Math.floor(Math.pow(rnd(i * 1.7 + 9), 1.35) * ry * .8), l = rnd(i * 2.9);
        if (l > .8) this.sao.push({ x, y, p: rnd(i * 5.1) * 6.28, to: l > .955, c: rnd(i * 8.3) > .6 ? "#ffe2a0" : "#eef5ff" }); else { g.fillStyle = l > .5 ? "rgba(220,232,250,.5)" : "rgba(190,208,235,.25)"; g.fillRect(x, y, 1, 1); }
      }

      const p = this.pho = cv(W, H), q = p.getContext("2d"), led = this.led = [];
      const k = clamp(ry / 246, .84, 1.25), day = ry - 3; // tỉ lệ nhà, mặt kè
      const R = (x, y, w, h, c) => { q.fillStyle = c; q.fillRect(Math.round(x), Math.round(y), w, h); };
      const D = (x, y, f, c, v = 1.6, w = 1) => led.push({ x: Math.round(x), y: Math.round(y), f, c, v, w });
      // dãy nhà mờ phía xa
      for (let x = -2, i = 0; x < W; i++) { const w = 6 + Math.floor(rnd(i + 40) * 9), h = Math.round((20 + rnd(i + 80) * 22) * k); g.fillStyle = i % 2 ? "#3a3650" : "#443c55"; g.fillRect(x, ry - h, w, h); for (let e = 0; e < 9; e++) if (rnd(i * 9 + e) > .5) { g.fillStyle = e % 3 ? "#8d7470" : "#b58d66"; g.fillRect(x + 1 + Math.floor(rnd(i * 7 + e) * (w - 2)), ry - h + 2 + e * 3, 1, 1); } x += w; }

      /* cao ốc thường: thân, cửa sổ, viền đèn LED */
      const thap = (x, w, h, c, s, o = {}) => {
        x = Math.round(x); h = Math.round(h); const y = day - h;
        R(x, y, w, h, c); R(x, y, 1, h, "rgba(190,215,245,.22)"); R(x + w - 1, y, 1, h, "rgba(0,0,0,.35)");
        for (let yy = y + 3; yy < day - 2; yy += o.b || 3) for (let xx = x + 2; xx < x + w - 2; xx += 2) { const r = rnd(xx * 1.31 + yy * 7.7 + s); if (r > .5) R(xx, yy, 1, 1, r > .93 ? "#fff1c4" : r > .82 ? "#ffd27a" : r > .74 ? "#ff8763" : r > .62 ? "#d79c5e" : "#6f86a3"); }
        const m = o.m || VANG; if (o.mai !== 0) for (let i = 0; i < w; i++) D(x + i, y, i * .5 + s, m, 2.4);
        if (o.canh) for (let i = 2; i < h - 6; i += 2) { D(x, y + i, i * .16 + s, m, 3); D(x + w - 1, y + i, i * .16 + s, m, 3); }
        if (o.song) for (let i = 3; i < h - 5; i += 2) for (let j = 1 + (i >> 1) % 2; j < w - 1; j += 2) D(x + j, y + i, i * .2 + Math.abs(j - w / 2) * .5 + s, (i >> 1) % 6 < 3 ? VANG : DO, 2.8);
        if (o.cot) { R(x + (w >> 1), y - o.cot, 1, o.cot, "#6d7f98"); D(x + (w >> 1), y - o.cot - 1, s, DO, 4); }
        return y;
      };

      /* ---- cụm trái: Bitexco và trung tâm ---- */
      const bx = Math.round(W * (W > H ? .2 : .16)), VC = Math.round(W * (W > H ? .36 : .33)), cau = Math.round(W * (W > H ? .6 : .55));
      for (let x = -4, i = 0; x < cau + 6; i++) { const w = 9 + Math.floor(rnd(i * 2.3 + 4) * 6); thap(x, w, (30 + rnd(i * 3.1 + 7) * 21) * k, ["#1d2a42", "#3a2038", "#2b2a44", "#1a3346"][i % 4], i * 3, { m: i % 2 ? DO : VANG, canh: i % 4 === 1 || i % 4 === 2, song: i % 4 === 3 }); x += w + (i % 3 === 2 ? 2 : 0); }
      // Vietcombank Tower: đỉnh vát cong
      { const w = 13, h = Math.round(68 * k), y = thap(VC, w, h, "#24405a", 31, { mai: 0, b: 2 }); for (let i = 0; i < w; i++) { const n = Math.round(7 * Math.sqrt(1 - Math.pow(i / w, 2))); R(VC + i, y - n, 1, n, "#2d4d69"); D(VC + i, y - n, i * .3, VANG, 2); } for (let i = 0; i < h - 12; i += 2) D(VC, y + i, i * .14, VANG, 3); }
      // toà có bảng LED "2027" chạy dọc
      { const x = VC + 16, h = Math.round(63 * k), y = thap(x, 11, h, "#2a2036", 47, { m: DO, canh: 1, cot: 7 }); R(x + 2, y + 4, 7, 27, "#7c1518"); ["111001111100111", "111101101101111", "111001111100111", "111001001001001"].forEach((s, n) => [...s].forEach((v, i) => { if (v === "1") { R(x + 4 + i % 3, y + 6 + n * 6 + Math.floor(i / 3), 1, 1, "#ffc94d"); D(x + 4 + i % 3, y + 6 + n * 6 + Math.floor(i / 3), n * .9, "#fff3b0", 2.2); } })); }
      // Bitexco: thân búp sen, sân đáp trực thăng chìa ra
      {
        const h = Math.round(94 * k), nua = v => 1 + 8.6 * Math.pow(1 - Math.pow(v, 2.3), .78);
        for (let i = 0; i < h; i++) { const v = i / h, a = Math.round(bx - nua(v) + v * 2), w = Math.max(2, Math.round(nua(v) * 1.95)), y = day - 1 - i; R(a, y, w, 1, i % 3 ? "#2c4a68" : "#3f6585"); R(a + 1, y, Math.max(1, Math.round(w * .24)), 1, i % 3 ? "#4b7596" : "#6d9ab8"); R(a + w - 1, y, 1, 1, "#16283d"); if (i % 3 === 0 && i > 8) for (let j = 0; j < w; j++) D(a + j, y, i * .11, j < w * .5 ? VANG : i % 2 ? "#ff7a3c" : DO, 2.6); else if (i > 4) for (let j = 2; j < w - 2; j += 2) if (rnd(i * 3 + j) > .66) R(a + j, y, 1, 1, "#f7cf87"); }
        const hy = day - Math.round(h * .77), hx = Math.round(bx + 5); R(hx - 1, hy, 11, 1, "#e8eef4"); R(hx, hy + 1, 9, 1, "#8fa5b8"); R(hx, hy + 2, 6, 1, "#54708a"); R(hx, hy + 3, 3, 1, "#3c566e"); for (let i = 0; i < 11; i += 2) D(hx - 1 + i, hy, i * .4, i % 4 ? DO : KEM, 5);
        R(bx + 2, day - h - 6, 1, 7, "#c9d6e2"); D(bx + 2, day - h - 7, 0, DO, 4);
      }

      /* ---- cụm phải: Landmark 81, dãy Ba Son, cầu Ba Son ---- */
      const lx = Math.round(W * (W > H ? .93 : .905)), lh = Math.round(104 * k);
      for (let x = cau - 2, i = 0; x < W + 6; i++) { const w = 8 + i % 2 * 2; thap(x, w, (33 + [13, 5, 19, 9, 15, 2, 11][i % 7]) * k, i % 2 ? "#23395a" : "#1c2f4c", 60 + i * 5, { m: i % 2 ? VANG : DO, canh: i % 3 === 2, song: i % 5 === 1 }); x += w + 2; }
      [[-10, 4, .5], [7, 4, .56], [-7, 4, .7], [4, 4, .78], [-4, 4, .88], [0, 4, 1]].forEach(([dx, w, f], i) => { const h = Math.round(lh * f), y = day - h; R(lx + dx, y, w, h, i % 2 ? "#33506e" : "#3e6080"); R(lx + dx, y, 1, h, "#7fa3c0"); for (let j = 4; j < h - 4; j += 3) if (rnd(j * 1.7 + i) > .35) R(lx + dx + 2, y + j, 1, 1, "#ffdf9a"); for (let j = 0; j < h - 3; j += 2) D(lx + dx + w - 1, y + j, j * .1 + i * .7, i % 2 ? DO : VANG, 2.4); for (let j = 0; j < w; j++) D(lx + dx + j, y, i, KEM, 2); });
      R(lx + 1, day - lh - 12, 2, 12, "#9db8cc"); R(lx + 1, day - lh - 17, 1, 5, "#c9d6e2"); for (let i = 0; i < 12; i += 2) D(lx + 1, day - lh - 12 + i, i * .2, KEM, 3, 2); D(lx + 1, day - lh - 18, 1, DO, 4);

      /* ---- hàng công trình thấp sát bờ, quấn đèn Tết ---- */
      const cay = (x, m) => { R(x, day - 5, 1, 5, "#4a2f22"); for (let i = 0; i < 20; i++) { const a = rnd(i + x) * 6.28, r = Math.sqrt(rnd(i * 2.2 + x)) * 4; R(x + Math.cos(a) * r, day - 8 + Math.sin(a) * r * .75, 1, 1, m ? i % 3 ? "#f3b92f" : "#ffe48a" : i % 3 ? "#1f4a3b" : "#3b7355"); } if (m) for (let i = 0; i < 4; i++) D(x - 3 + i * 2, day - 7 - i % 2 * 3, i * 1.7 + x, "#fff3b0", 4); };
      const vom = (x, y, w, c) => { R(x, y + 1, w, 5, c); R(x + 1, y, w - 2, 1, c); };
      const nhaRong = x => { R(x, day - 9, 27, 9, "#d8a765"); for (let i = 0; i < 6; i++) vom(x + 2 + i * 4, day - 6, 3, "#fff0b8"); R(x, day - 1, 27, 1, "#8a5534"); for (let i = 0; i < 5; i++) R(x - 1 + i, day - 10 - i, 29 - i * 2, 1, i % 2 ? "#a83a2c" : "#c94a35"); R(x + 9, day - 18, 9, 4, "#d8a765"); R(x + 8, day - 19, 11, 1, "#c94a35"); R(x + 10, day - 20, 7, 1, "#a83a2c"); R(x + 12, day - 17, 3, 2, "#fff0b8"); for (let i = 0; i < 29; i += 2) D(x - 1 + i, day - 10, i * .4, i % 4 ? VANG : DO, 3); return 27; };
      const benThanh = x => { R(x, day - 8, 31, 8, "#e0b871"); for (const i of [2, 6, 22, 26]) vom(x + i, day - 6, 3, "#7a4028"); for (let i = 0; i < 3; i++) R(x - 1 + i, day - 9 - i, 33 - i * 2, 1, i % 2 ? "#9c3b2b" : "#bf4a35"); R(x + 10, day - 22, 11, 22, "#f0cd8a"); R(x + 10, day - 22, 1, 22, "#fbe6b8"); R(x + 20, day - 22, 1, 22, "#b98a4e"); vom(x + 13, day - 7, 5, "#5a2f20"); R(x + 13, day - 1, 5, 1, "#5a2f20"); R(x + 13, day - 19, 5, 5, "#fffdf0"); R(x + 15, day - 18, 1, 2, "#3e2a21"); R(x + 15, day - 17, 2, 1, "#3e2a21"); R(x + 9, day - 23, 13, 1, "#8f3527"); R(x + 11, day - 24, 9, 1, "#bf4a35"); R(x + 13, day - 26, 5, 2, "#bf4a35"); R(x + 15, day - 29, 1, 3, "#e8c98a"); R(x + 11, day - 12, 9, 3, "#b3221f"); for (let i = 0; i < 4; i++) D(x + 12 + i * 2, day - 11, i, "#ffe27a", 3); for (let i = 0; i < 33; i += 2) D(x - 1 + i, day - 9, i * .3, i % 4 ? VANG : DO, 3); for (let i = 0; i < 20; i += 2) { D(x + 9, day - 22 + i, i * .3, VANG, 3); D(x + 21, day - 22 + i, i * .3, VANG, 3); } return 31; };
      const ducBa = x => { const G = "#b5583f", T = "#8c3f2e"; R(x + 5, day - 17, 10, 17, G); for (let i = 0; i < 5; i++) R(x + 5 + i, day - 18 - i, 10 - i * 2, 1, G); for (const a of [0, 15]) { R(x + a, day - 25, 5, 25, G); R(x + a + 4, day - 25, 1, 25, T); R(x + a, day - 26, 5, 1, "#e8c29a"); R(x + a + 1, day - 30, 3, 4, "#8b97a5"); R(x + a + 2, day - 35, 1, 5, "#a9b5c1"); vom(x + a + 1, day - 23, 3, "#ffd98a"); vom(x + a + 1, day - 13, 3, "#6e2c20"); D(x + a + 2, day - 36, a, KEM, 3); for (let i = 0; i < 25; i += 2) { D(x + a, day - 25 + i, i * .25 + a, VANG, 2.6); D(x + a + 4, day - 25 + i, i * .25 + a, VANG, 2.6); } } R(x + 8, day - 15, 4, 4, "#ffe7a6"); R(x + 9, day - 14, 2, 2, "#d98a4a"); R(x + 5, day - 9, 10, 1, "#e8c29a"); vom(x + 8, day - 6, 4, "#ffd98a"); for (let i = 0; i < 5; i++) { D(x + 5 + i, day - 18 - i, i * .5, KEM, 2.6); D(x + 14 - i, day - 18 - i, i * .5, KEM, 2.6); } return 20; };
      { const cho = cau - 4, ds = [nhaRong, benThanh, ducBa], tong = 78, ho = Math.max(2, Math.floor((cho - tong) / 4)); let x = ho; ds.forEach((f, i) => { const w = f(x); x += w; for (let c = 4; c < ho - 3; c += 9) cay(x + c, (c + i) % 2 === 0 || ho < 14); x += ho; }); for (let c = 4; c < ho - 3; c += 9) cay(c, c % 2 === 0); }

      // cầu Ba Son: trụ cong nghiêng, dây văng xoè về một phía, LED chạy đỏ vàng
      {
        const mat = day - 9, tx = Math.round(W * (W > H ? .8 : .755)), th = Math.round(76 * k), tr = v => tx - Math.sin(v * 3.14) * 2.5 + Math.pow(v, 2.4) * 13;
        const so = W > H ? 15 : 11; for (let i = 0; i < so; i++) { const v = .5 + i / so * .48, x1 = tr(v), y1 = mat - v * th, x0 = tx - 6 - (tx - 6 - cau + 2) * (i + 1) / so, n = Math.round(Math.max(Math.abs(x1 - x0), y1 - mat, mat - y1)); for (let j = 0; j <= n; j++) { const X = Math.round(x0 + (x1 - x0) * j / n), Y = Math.round(mat + (y1 - mat) * j / n); R(X, Y, 1, 1, "rgba(255,214,130,.34)"); if (j % 3 === i % 3) D(X, Y, j * .07 + i * .4, i % 3 ? VANG : DO, 3.2); } }
        for (let i = 0; i < 4; i++) { const v = .62 + i * .11, x1 = tr(v), y1 = mat - v * th, x0 = tx + 17 + i * 5; for (let j = 0; j <= 30; j++) R(x0 + (x1 - x0) * j / 30, mat + (y1 - mat) * j / 30, 1, 1, "rgba(255,214,130,.3)"); }
        for (let i = -8; i < th; i++) { const v = Math.max(0, i / th), w = Math.max(2, Math.round(5 - v * 3.2)), x = Math.round(tr(v) - w / 2); R(x, mat - i, w, 1, "#f4ead6"); R(x + w - 1, mat - i, 1, 1, "#b59a78"); if (i > 0 && i % 2) D(x, mat - i, i * .12, i % 4 === 1 ? "#ffe27a" : KEM, 3); }
        R(cau - 14, mat, W, 2, "#d9cbb2"); R(cau - 14, mat + 2, W, 1, "#5b5160"); for (let x = cau - 14; x < W; x += 2) D(x, mat, x * .16, x % 4 ? DO : VANG, 3.4);
        for (let i = 0; i < 3; i++) R(cau - 14 - i * 5, mat + 1 + i * 2, 6, 2, "#a99b88"); for (let x = cau - 6; x < W; x += 24) if (Math.abs(x - tx) > 8) R(x, mat + 3, 2, 9, "#8d8296"); R(tx - 6, day + 1, 13, 2, "#8d8296");
      }
      // kè bến Bạch Đằng, dây đèn lồng
      R(0, day, W, 3, "#2a2030"); R(0, day, W, 1, "#c98f4e"); for (let x = 3; x < W; x += 6) D(x, day + 1, x * .2, x % 4 === 3 ? VANG : DO, 2);
      for (let x = 2, i = 0; x < cau - 12; x += 10, i++) { D(x, day - 3 + i % 2, i, i % 2 ? "#ffb03a" : DO, 1.4, 2); D(x, day - 2 + i % 2, i, i % 2 ? "#ffb03a" : DO, 1.4, 2); }

      // đường viền mái để bắt ánh pháo
      const pd = q.getImageData(0, 0, W, ry).data; this.vien = [];
      for (let xx = 0; xx < W; xx++) for (let y = 0; y < ry; y++) if (pd[(y * W + xx) * 4 + 3] > 200) { this.vien.push(y); break; } else if (y === ry - 1) this.vien.push(y);

      /* ---- bờ Thủ Thiêm phía gần: các bé trải chiếu ngồi xem ---- */
      const bh = this.the ? 40 : clamp(Math.round(H * .092), 19, 36), by = H - bh, bo = this.bo = cv(W, H), z = bo.getContext("2d"), B = (x, y, w, h, c) => { z.fillStyle = c; z.fillRect(Math.round(x), Math.round(y), w, h); }; this.ledBo = [];
      for (let x = 0; x < W; x++) { const y = by + Math.round(Math.sin(x * .05) * 1.2); B(x, y, 1, H - y, "#0b0f16"); B(x, y, 1, 1, "#35513f"); if (rnd(x) > .5) B(x, y - 1, 1, 1, "#263d33"); for (let e = 3; e < (this.the ? 9 : bh * .55); e++) { const v = rnd(x * 3.3 + e * 17.1), c = Math.floor(x / 13) % 2 ? ["#ffcf57", "#d98a1f"] : ["#ff5a45", "#a3231f"]; if (v > .62 + e / bh * .62) B(x, y + e, 1, 1, c[v > .9 ? 0 : 1]); else if (v < .2 - e / bh * .3) B(x, y + e, 1, 1, "#1d3a2c"); } }
      const sw = 52, sx = Math.round(W * (W > H ? .7 : .5) - sw / 2); this.san = { x: sx - 8, y: by + 1, w: sw };
      B(sx, by, sw, 1, "#ff6a4d"); B(sx - 1, by + 1, sw + 2, 2, "#b3221f"); B(sx - 2, by + 3, sw + 4, 1, "#7c1518"); for (let i = 0; i < sw; i += 4) B(sx + i, by + 2, 2, 1, VANG);
      const chau = (x, s) => { B(x - 3, by - 4, 7, 5, "#b3221f"); B(x - 3, by - 4, 7, 1, "#ff6a4d"); B(x, by - 13 * s, 1, 10 * s, "#6b4a36"); for (let i = 0; i < 46; i++) { const a = rnd(i + x) * 6.28, r = Math.sqrt(rnd(i * 2.2 + x)) * 8 * s; B(x + Math.cos(a) * r, by - 13 * s + Math.sin(a) * r * .8, i % 4 ? 1 : 2, 1, i % 3 ? "#f3b92f" : "#ffe48a"); } for (let i = 0; i < 5; i++) this.ledBo.push({ x: Math.round(x - 6 + i * 3), y: Math.round(by - 13 * s + (i % 2 ? 3 : -3)), f: i * 2, c: "#fff3b0", v: 4, w: 1 }); };
      chau(sx - 13, 1); chau(sx + sw + 13, 1.15);
      const long = (x, y) => { B(x, y - 12, 1, 14 + by - y, "#4a2f22"); B(x, y - 12, 5, 1, "#4a2f22"); B(x + 3, y - 10, 3, 1, VANG); B(x + 2, y - 9, 5, 4, "#e23a2c"); B(x + 3, y - 9, 1, 4, "#ff8a5c"); B(x + 3, y - 5, 3, 1, VANG); B(x + 4, y - 4, 1, 3, "#e23a2c"); this.ledBo.push({ x: x + 4, y: y - 8, f: x, c: "#ffe27a", v: 1.3, w: 1 }); };
      for (const x of [Math.round(sx * .28), Math.round(sx * .62), Math.round(sx + sw + (W - sx - sw) * .5), Math.round(sx + sw + (W - sx - sw) * .84)]) long(x - 2, by - 5);
      NGOI.forEach((n, i) => { n.dx = 14 + i * 12; });
      this.thuyen = [{ x: W * .2, s: 2.1, k: 0 }, { x: W * .7, s: -1.5, k: 1 }];
    }

    /* ---------- gọi pháo ---------- */
    banNho(x, y, kind, mau, tre = 0) { if (this.phao.length > 26) this.phao.shift(); this.phao.push({ t0: this.t + tre, x, y, k: kind || LOAI[Math.floor(Math.random() * LOAI.length)], m: mau || MAU[Math.floor(Math.random() * MAU.length)], s: Math.random() * 99, R: 13 + Math.random() * 9 }); }
    // Rải các bé ngẫu nhiên trên trời: to nhỏ khác nhau, đẩy nhau ra cho khỏi che mặt, tránh xếp thẳng hàng
    raiBe(n, a, b, c, d) {
      const thu = co => { let hay = null, diem = -1e9; for (let l = 0; l < 70; l++) {
        const o = co.map(P => ({ P, S: N * P })).sort(() => Math.random() - .5); for (const e of o) { e.x = a + Math.random() * (b - a); e.y = c + Math.random() * (d - c); }
        const ep = e => { const m = e.S * .47; e.x = clamp(e.x, Math.min(a + m, (a + b) / 2), Math.max(b - m, (a + b) / 2)); e.y = clamp(e.y, Math.min(c + m, (c + d) / 2), Math.max(d - m, (c + d) / 2)); };
        for (let i = 0; i < 70; i++) { for (const e of o) for (const f of o) { if (e === f) continue; const dx = f.x - e.x || .1, dy = f.y - e.y || .1, r = Math.hypot(dx, dy), can = (e.S + f.S) * .47; if (r < can) { const u = (can - r) / r * .28; f.x += dx * u; f.y += dy * u; e.x -= dx * u; e.y -= dy * u; } } o.forEach(ep); }
        let ho = 1, lech = 1e9; o.forEach((e, i) => o.forEach((f, j) => { if (j <= i) return; ho = Math.min(ho, Math.hypot(e.x - f.x, e.y - f.y) / ((e.S + f.S) * .5)); lech = Math.min(lech, Math.abs(e.y - f.y) + Math.min(12, Math.abs(e.x - f.x))); }));
        const v = Math.min(ho, 1) * 200 + Math.min(lech, 40) + Math.random() * 14; if (v > diem) { diem = v; hay = { o, ho }; }
      } return hay; };
      for (let P = 4; P > 1; P--) for (const co of [Array.from({ length: n }, (_, i) => i ? P : P + 1), Array(n).fill(P), Array.from({ length: n }, (_, i) => i % 2 ? Math.max(2, P - 1) : P)]) { if (co[0] * N > Math.min(b - a, d - c) * 1.08 || co[n - 1] * N > (d - c) * .8) continue; const r = thu(co); if (r.ho > .85) return r.o; }
      return thu(Array(n).fill(Math.min(b - a, d - c) < 70 ? 1 : 2)).o;
    }
    banBe(o) {
      const n = o.be.length, W = this.W, ngang = W > this.H, loi = ngang && o.chu ? o.chu.replace("\n- ", "  - ") : o.chu, chu = o.chu ? chuThanhDiem(loi, ngang ? Math.min(W - 24, 380) : Math.min(W - 16, 230)) : null;
      const duoi = this.ry - (ngang ? 30 : 40) - (chu ? chu.h + 4 : ngang ? 8 : 0), cao = duoi - this.tren, nua = o.idle && ngang ? W * .25 : W / 2 - 5, x0 = W * this.tamX;
      const P1 = clamp(Math.floor(Math.min(nua * 2, cao * 1.07) / N), 1, 4);
      const cho = n === 1 ? [{ x: x0, y: this.tren + Math.min(cao / 2, N * P1 * .5 + (cao - N * P1) * .6), P: P1 }] : this.raiBe(n, x0 - nua, x0 + nua, this.tren, duoi);
      let tb = 1.4; const mat = o.be.map((s, i) => { const m = { s, x: Math.round(cho[i].x), y: Math.round(cho[i].y), P: cho[i].P, tb, h: Math.random() * 99 }; tb += .5 + Math.random() * .45; return m; });
      const cuoi = mat[n - 1].tb, tc = cuoi + 1.35, hetChu = tc + (chu ? chu.dong * .75 + .4 : 0), tr = hetChu + (chu ? clamp(o.chu.length * .07, 3, 5.5) : 2.6);
      if (chu) { const co = new Set(chu.pts.map(q => q[0] + "," + q[1])), v = new Map(); for (const q of chu.pts) for (let y = -1; y < 2; y++) for (let x = -1; x < 2; x++) { const e = q[0] + x + "," + (q[1] + y); if (!co.has(e)) v.set(e, [q[0] + x, q[1] + y, q[2]]); } chu.vien = [...v.values()]; }
      const day = Math.max(...mat.map(m => m.y + N * m.P / 2));
      const d = this.dien = { t0: this.t, mat, chu, cy: Math.min(Math.round(day + 5), duoi + 4), tc, hetChu, tr, het: tr + 3, idle: o.idle, xong: o.xong, dep: hetChu + .62 };
      const phu = o.idle ? 0 : Math.round(4 + (o.luc || .3) * 13);
      if (!this.nhe) for (let i = 0; i < phu; i++) { let x, y, l = 0; do { x = 10 + Math.random() * (W - 20); y = this.tren + Math.random() * cao; } while (l++ < 24 && mat.some(m => Math.hypot(m.x - x, m.y - y) < N * m.P * .5 + 8)); this.banNho(x, y, null, null, cuoi + .1 + i * ((tr - cuoi) / (phu + 1)) - .4); }
      return d;
    }
    themChom(s, ten) {
      const dom = domMat(s), pts = []; if (!dom.length) return;
      for (let i = 0; i < 9; i++) { const a = i / 9 * 6.2832; let b = dom[0], m = -1e9; for (const p of dom) { const v = p.x * Math.cos(a) + p.y * Math.sin(a); if (v > m) { m = v; b = p; } } pts.push([Math.round(b.x * .55), Math.round(b.y * .55)]); }
      const CHO = [[.13, .3], [.87, .24], [.14, .58], [.86, .54]], k = this.chom.length % 4;
      const c = { pts, ten: ten ? chuThanhDiem(ten.slice(0, 10), 70) : null, fx: CHO[k][0], fy: CHO[k][1], t0: this.t, k }; const cu = this.chom.findIndex(e => e.k === k && this.chom.length >= 4); if (cu >= 0) this.chom.splice(cu, 1); this.chom.push(c);
    }
    noiGi(x, y) { // chạm vào bé trên bờ
      for (const n of NGOI) { const X = this.san.x + n.dx; if (x > X - 2 && x < X + 10 && y > this.san.y - 16 && y < this.san.y + 3) { this.noi = [{ t0: this.t, x: X + 4, y: this.san.y - 18, c: chuThanhDiem(n.ten, 120) }]; return true; } } return false;
    }

    /* ---------- vẽ 1 khung hình ---------- */
    ve(t) {
      this.t = t;
      const { W, H, ry, g, fg } = this; let sang = 0, mau = [255, 226, 160];
      fg.globalCompositeOperation = "source-over"; fg.clearRect(0, 0, W, ry); fg.globalAlpha = 1; const tg = this.tg; tg.clearRect(0, 0, W, ry);
      const dot = (x, y, s, c, a) => { if (a <= .02) return; fg.globalAlpha = a > 1 ? 1 : a; fg.fillStyle = c; fg.fillRect(Math.round(x), Math.round(y), s, s); };
      // chớp sáng hình dấu cộng: chỉ sáng thêm, không bao giờ tối đi
      const loe = (x, y, k, c = "#ffffff") => { if (k <= .05) return; x = Math.round(x); y = Math.round(y); fg.fillStyle = c; fg.globalAlpha = Math.min(1, k * 1.3); fg.fillRect(x, y, 1, 1); fg.globalAlpha = k * .75; fg.fillRect(x - 1, y, 3, 1); fg.fillRect(x, y - 1, 1, 3); if (k > .7) { fg.globalAlpha = k * .4; fg.fillRect(x - 2, y, 5, 1); fg.fillRect(x, y - 2, 1, 5); } };

      // pháo nhỏ
      this.phao = this.phao.filter(p => t - p.t0 < 3.8);
      for (const p of this.phao) {
        const a = t - p.t0; if (a < 0) continue; const LEN = .75;
        if (a < LEN) { for (let i = 0; i < 9; i++) { const kk = out((a - i * .03) / LEN); dot(p.x + Math.sin((a - i * .03) * 16 + p.s) * .8, ry - 4 + (p.y - ry + 4) * kk, 1, i ? p.m : "#ffffff", 1 - i / 9); } continue; }
        const b = a - LEN, mo = clamp(1.35 - b / 2.1, 0, 1); if (b < .35) { sang += (1 - b / .35) * .35; mau = mix(mau, hex(p.m), .5); }
        DIEM[p.k].forEach((q, i) => { const r = rnd(i + p.s); for (let j = 3; j >= 0; j--) { const bb = b - j * .07; if (bb < 0) continue; const RR = p.R * (1 - Math.exp(-bb * 4.2)) + bb * 1.6, y = p.y + q[1] * RR + bb * bb * 3.2; if (y < ry) dot(p.x + q[0] * RR, y, 1, j ? p.m : b < .25 || r > .75 ? "#ffffff" : p.m, mo * (1 - j * .27)); if (!j && b > .3 && y < ry) loe(p.x + q[0] * RR, y, mo * Math.pow(Math.max(0, Math.sin(t * 7 + r * 60)), 8) * .9, r > .5 ? "#fff6d8" : p.m); } });
      }

      // màn chính: mặt bé + lời chúc
      const D = this.dien;
      if (D) {
        const a = t - D.t0, r = a - D.tr;
        for (const lop of [0, 1]) for (const m of D.mat) { // lớp 0: tia lửa của mọi bé, lớp 1: mặt bé, để tia không đè lên mặt
          const b = a - m.tb, P = m.P, S = N * P;
          if (b < 0) { if (lop) continue; const s = a - (m.tb - 1.3); if (s > 0) for (let i = 0; i < 22; i++) { const k = out((s - i * .026) / 1.3), X = m.x + Math.sin((s - i * .026) * 11) * 1.6 * (1 - k), Y = ry - 2 + (m.y - ry + 2) * k; dot(X, Y, i < 4 ? 2 : 1, i < 4 ? "#ffffff" : i % 2 ? VANG : DO, 1 - i / 22); if (i > 4 && i % 3 === 0) dot(X + (rnd(i + Math.floor(t * 20)) - .5) * 6, Y + 2, 1, "#ffe9a8", .8 - i / 28); } continue; }
          const tan = clamp(1 - r / .5, 0, 1), nhip = .5 + .5 * Math.sin(b * 3.1);
          if (!lop) { if (b < .6) sang += (1 - b / .6) * (this.nhe ? .2 : .9); else sang += (.2 + nhip * .06) * (r < 0 ? 1 : clamp(1 - r / 2, 0, 1)); }
          const M = mep(m.s), be = i => M[((i % 72) + 72) % 72] * P;

          // hoa lửa lớn: tia dài bung quá mặt bé rồi rũ xuống
          if (!lop && b < 2.8) for (let i = 0; i < 90; i++) { const g2 = i * 2.39996, v = .62 + .6 * rnd(i + m.h); for (let j = 0; j < 7; j++) { const u = b - j * .05; if (u < 0) continue; const R = S * .5 * v * 1.45 * (1 - Math.exp(-u * 3)), Y = m.y + Math.sin(g2) * R + u * u * 5; if (Y < ry) dot(m.x + Math.cos(g2) * R, Y, !j && b < .8 ? 2 : 1, b < .25 ? "#ffffff" : MAU[i % 8], (1 - j / 7) * clamp(1.5 - b / 1.9, 0, 1)); } }

          // viền sống: từ mép mặt, tia lửa liên tục toả ra, lấp lánh rồi rơi nhẹ
          if (!lop && b > .7 && tan > 0) {
            const vao = clamp((b - .7) / .6, 0, 1) * tan, sl = this.nhe ? 36 : 168;
            for (let i = 0; i < sl; i++) {
              const ck = 1.5 + rnd(i * 3.7 + m.h) * 1.3, w = this.nhe ? .4 : (b / ck + rnd(i * 9.1 + m.h)), lan = Math.floor(w), u = w - lan, h = i / sl * 72 + (rnd(i + lan * 5.3) - .5) * 2.4, g3 = h / 72 * 6.2832, xa = (.1 + .42 * Math.pow(rnd(i * 1.7 + lan * 3.1), 1.6)) * S + 5;
              for (let j = 0; j < 9; j++) { const uu = u - j * .026; if (uu < 0) break; const R = be(Math.round(h)) + xa * (1 - Math.pow(1 - uu, 2.4)), Y = m.y + Math.sin(g3) * R + uu * uu * 7; if (Y < ry) dot(m.x + Math.cos(g3) * R, Y, 1, j < 2 && u < .7 ? "#fffbe8" : MAU[(i * 5 + lan) % 8], vao * 1.25 * (1 - u * u) * (1 - j * .1)); }
              if (u > .35) { const R = be(Math.round(h)) + xa * (1 - Math.pow(1 - u, 2.4)); loe(m.x + Math.cos(g3) * R, m.y + Math.sin(g3) * R + u * u * 7, vao * Math.pow(Math.max(0, Math.sin(t * 9 + i * 2.7)), 6) * (1 - u) * 1.5, "#fff3c4"); }
            }
          }

          if (!lop) continue;
          // mặt bé
          const dy = this.nhe ? 0 : Math.round(Math.sin(b * 1.5) * 1.2 * tan), lac = this.nhe ? 0 : Math.sin(Math.max(0, b - 1.6) * 1.7) * clamp((b - 1.6) / .8, 0, 1) * tan;
          const ngh = y => Math.round(-lac * y * .075 * P); // nghiêng đầu theo từng hàng, không hở lỗ
          const dom = domMat(m.s);
          if (r < .7 && b >= 1.35) { // lúc tan vẫn giữ khuôn mặt mờ dần ở dưới, để không hở lỗ đen
            const K = khuon(m.s, P); fg.globalAlpha = r > 0 ? 1 - r / .7 : 1; let y0 = 0, o0 = ngh(-N / 2);
            for (let y = 1; y <= S; y++) { const oo = y < S ? ngh(y / P - N / 2) : 1e9; if (oo !== o0) { fg.drawImage(K, 0, y0, S, y - y0, Math.round(m.x - S / 2) + o0, Math.round(m.y - S / 2) + y0 + dy, S, y - y0); y0 = y; o0 = oo; } }
          }
          if (r > 0 || b < 1.35) for (const q of dom) {
            if (r > 0) { const u = Math.max(0, r - q.q * .8), x = m.x + q.x * P + ngh(q.y) + (q.x * .8 + (q.r - .5) * 14) * u * .8 + Math.sin(u * 5 + q.r * 9) * u, y = m.y + q.y * P + dy + u * u * (9 + q.r * 12) - u * 3 + q.y * u * .5; if (y > ry - 1) continue; const al = clamp(1.25 - u / 1.8, 0, 1); dot(x - P / 2, y - P / 2, u > .9 ? 1 : u > .15 ? Math.max(1, P - 1) : P, u > .25 && q.r > .6 ? "#ffe39a" : q.c, al); if (u > .1 && q.r > .72) loe(x, y, al * Math.pow(Math.max(0, Math.sin(t * 10 + q.q * 60)), 5)); continue; }
            const k = clamp((b - q.r * .28) / .95, 0, 1), e = 1 - Math.pow(1 - k, 4), lo = Math.sin(e * Math.PI) * .16; if (!k && b < .02) continue;
            dot(m.x + q.x * P * (e + lo) - P / 2, m.y + q.y * P * (e + lo) - P / 2, k < .8 ? Math.max(1, P - 1) : P, k < .35 ? "#fffaf0" : k < .7 && q.r > .5 ? VANG : q.c, 1);
          }
          // lấp lánh trên mặt và quanh viền: điểm sáng trắng nhấp nháy
          if (b > 1 && r < .2) {
            for (let i = 0; i < 44; i++) { const w = t * (this.nhe ? .4 : 1.15) + rnd(i * 4.1 + m.h), lan = Math.floor(w), u = w - lan, q = dom[Math.floor(rnd(i * 7.7 + lan * 1.9 + m.h) * dom.length)]; if (!q || !q.v && i % 3) continue; loe(m.x + q.x * P + ngh(q.y), m.y + q.y * P + dy, Math.sin(u * Math.PI) * (q.v ? 1 : .6), i % 4 ? "#ffffff" : "#ffe27a"); }
            fg.globalCompositeOperation = "lighter"; for (const q of dom) if (q.v) { const s = Math.pow(Math.max(0, Math.sin(t * 3.2 + q.r * 44)), 3); if (s > .08) { const l = Math.hypot(q.x, q.y) || 1, d = Math.round(s * 2.2); dot(m.x + q.x * P + ngh(q.y) + q.x / l * d - P / 2, m.y + q.y * P + dy + q.y / l * d - P / 2, P, q.r > .5 ? "#ffd05a" : "#ff9a5a", s * .85); } } fg.globalCompositeOperation = "source-over";
          }
        }
        if (D.chu && a > D.tc) {
          const X = Math.round(W / 2), hien = q => (a - D.tc - q[2] * .75 - (q[0] / 230 + .5) * .75) / .32;
          if (r < .3) { tg.fillStyle = "#0a0e1a"; tg.globalAlpha = .92 * clamp(1 - r / .3, 0, 1); for (const q of D.chu.vien) if (hien(q) >= 1) tg.fillRect(X + q[0], D.cy + q[1], 1, 1); }
          for (let i = 0; i < D.chu.pts.length; i++) {
            const q = D.chu.pts[i], h = hien(q), z = rnd(i * 1.3); if (h < 0) continue;
            const k = out(h); let x = X + q[0] + (z - .5) * 14 * (1 - k), y = D.cy + q[1] - 9 * (1 - k) * rnd(i * 2.7), al = .5 + k * .5;
            if (r > .2) { const v = Math.max(0, r - .2 - z * .9); y += v * v * 11; x += Math.sin(v * 4 + z * 9) * v * 3; al = clamp(1 - v / 1.7, 0, 1); if (y > ry - 1) continue; }
            const quet = Math.sin(q[0] * .06 - t * 2.4) > .93; tg.globalAlpha = clamp(al, 0, 1); tg.fillStyle = k < 1 || quet ? "#ffffff" : q[1] % 20 > 11 ? "#ffd877" : "#fff0c4"; tg.fillRect(Math.round(x), Math.round(y), 1, 1);
          }
          for (let i = 0; i < 9; i++) { const w = t * .9 + rnd(i * 5.5), q = D.chu.pts[Math.floor(rnd(i * 3.3 + Math.floor(w) * 2.1) * D.chu.pts.length)]; if (r < 0 && hien(q) >= 1) loe(X + q[0], D.cy + q[1], Math.sin(w % 1 * Math.PI) * .8); }
        }
        if (r > 0 && !D.tha) { D.tha = 1; if (!D.idle) { D.mat.forEach((m, i) => this.den.push({ x: m.x + i * 9 - 4, y: ry + 10 + i * 6, t0: t, v: 1.6 + i * .5 })); this.den = this.den.slice(-7); } if (D.xong) D.xong(); }
        if (a > D.het) this.dien = null;
      }

      /* ghép lớp */
      g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.drawImage(this.nen, 0, 0);
      for (const s of this.sao) { const v = Math.sin(t * 1.7 + s.p); g.globalAlpha = .6 + v * .4; g.fillStyle = s.c; g.fillRect(s.x, s.y, 1, 1); if (s.to && v > 0) { g.globalAlpha = .55 * v; g.fillRect(s.x - 1, s.y, 3, 1); g.fillRect(s.x, s.y - 1, 1, 3); if (v > .8) { g.globalAlpha = .25; g.fillRect(s.x - 2, s.y, 5, 1); g.fillRect(s.x, s.y - 2, 1, 5); } } }
      const sb = t % 13; if (sb < .7 && !this.nhe) { const k = Math.floor(t / 13), x = rnd(k) * W * .7, y = rnd(k + 5) * ry * .3; for (let i = 0; i < 12; i++) { g.globalAlpha = (1 - i / 12) * (1 - sb / .7); g.fillStyle = "#fff"; g.fillRect(Math.round(x + (sb * 90 - i) * 1), Math.round(y + (sb * 90 - i) * .45), 1, 1); } }
      const mo = this.dien && !this.dien.idle ? .35 : 1;
      for (const c of this.chom) { const k = clamp((t - c.t0) / 2, 0, 1) * mo, X = Math.round(c.fx * W), Y = Math.round(this.tren + c.fy * (ry * .75)); c.pts.forEach((p, i) => { const q = c.pts[(i + 1) % c.pts.length], n = Math.max(Math.abs(q[0] - p[0]), Math.abs(q[1] - p[1])); g.fillStyle = "#b3c4ce"; g.globalAlpha = .45 * k; for (let j = 2; j < n - 1; j += 2) g.fillRect(Math.round(X + p[0] + (q[0] - p[0]) * j / n), Math.round(Y + p[1] + (q[1] - p[1]) * j / n), 1, 1); g.globalAlpha = (.75 + .25 * Math.sin(t * 2 + i)) * k; g.fillStyle = "#fff6e4"; g.fillRect(X + p[0], Y + p[1], 1, 1); g.globalAlpha *= .4; g.fillRect(X + p[0] - 1, Y + p[1], 3, 1); g.fillRect(X + p[0], Y + p[1] - 1, 1, 3); }); if (c.ten) { g.globalAlpha = .7 * k; g.fillStyle = "#dfe9ee"; for (const p of c.ten.pts) g.fillRect(X + p[0], Y + 13 + p[1], 1, 1); } }
      g.globalAlpha = 1; sang = Math.min(1, sang);
      if (sang > .02) { g.globalCompositeOperation = "lighter"; g.globalAlpha = sang * .035; g.fillStyle = css(mau); g.fillRect(0, 0, W, ry); g.globalCompositeOperation = "source-over"; g.globalAlpha = 1; }
      // thành phố + đèn LED chạy
      g.drawImage(this.pho, 0, 0);
      const chay = ds => { const nh = this.nhe ? 0 : t; for (const l of ds) { const v = .5 + .5 * Math.sin(nh * l.v - l.f); g.globalAlpha = .28 + .72 * v * v; g.fillStyle = l.c; g.fillRect(l.x, l.y, l.w, 1); } g.globalAlpha = 1; };
      chay(this.led); const anh = css(mau);
      g.fillStyle = anh; g.globalAlpha = .08 + sang * .5; for (let x = 0; x < W; x++) g.fillRect(x, this.vien[x], 1, 1);
      // quầng sáng của pháo và của đèn thành phố
      this.ng.globalAlpha = 1; this.ng.clearRect(0, 0, this.nho.width, this.nho.height); this.ng.imageSmoothingQuality = "high"; this.ng.drawImage(this.fx, 0, 0, this.nho.width, this.nho.height); this.ng.globalAlpha = .3; this.ng.drawImage(this.c, 0, ry - 115, W, 115, 0, (ry - 115) / 5, W / 5, 23);
      g.globalCompositeOperation = "lighter"; g.globalAlpha = .5; g.imageSmoothingEnabled = true; g.drawImage(this.nho, 0, 0, W, ry); g.imageSmoothingEnabled = false;
      g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
      g.drawImage(this.fx, 0, 0);
      // sông Sài Gòn: lật cảnh từng hàng, gợn sóng
      const hs = H - ry; g.fillStyle = "#070b15"; g.fillRect(0, ry, W, hs); g.globalAlpha = .66;
      for (let r = 0; r < hs; r++) { const sy = ry - 1 - Math.floor(r * 1.9); if (sy < 0) break; g.drawImage(this.c, 0, sy, W, 1, Math.round(Math.sin(r * .75 + t * 1.9) * (1 + r * .06)) - 9, ry + r, W + 18, 1); }
      g.globalAlpha = 1; g.drawImage(this.tx, 0, 0); // chữ vẽ sau để không in bóng xuống sông
      for (let i = 0; i < W * hs / 190; i++) { const y = ry + 3 + Math.floor(rnd(i * 3.3) * hs), x = (rnd(i * 1.9) * W + t * (2 + rnd(i) * 3)) % W, v = Math.sin(t * 1.6 + i * 2.1); if (v > .1) { g.globalAlpha = v * .42; g.fillStyle = ["#ffcf57", "#ff7a5c", "#9fc0dc"][i % 3]; g.fillRect(Math.floor(x), y, 2 + Math.floor(rnd(i * 7) * 4), 1); } }
      g.globalAlpha = 1;
      // buýt sông vàng và tàu nhà hàng lên đèn
      for (const b of this.thuyen) {
        const x = Math.round(((b.x + t * b.s) % (W + 50) + W + 50) % (W + 50) - 25), y = ry + 8 + b.k * 6, F = (a, c, w, h, m) => { g.fillStyle = m; g.fillRect(x + a, y + c, w, h); };
        if (b.k) { F(-14, 0, 29, 3, "#7c1518"); F(-12, 3, 25, 1, "#4a0f12"); F(-11, -3, 23, 3, "#e0b871"); F(-8, -6, 17, 3, "#c98f4e"); F(-9, -7, 19, 1, "#e23a2c"); for (let i = 0; i < 6; i++) F(-9 + i * 3 + 1, -2, 1, 1, "#fff3b0"); for (let i = 0; i < 5; i++) F(-6 + i * 3, -5, 1, 1, "#fff3b0"); for (let i = 0; i < 10; i++) if (Math.sin(t * 4 + i) > 0) F(-13 + i * 3, 0, 1, 1, i % 2 ? VANG : DO); }
        else { F(-9, 0, 19, 2, "#f2b92c"); F(-7, 2, 15, 1, "#8a6212"); F(-7, -3, 14, 3, "#ffd75e"); F(-6, -2, 12, 1, "#27405a"); F(9, -1, 1, 1, "#ffffff"); }
        g.globalAlpha = .35; F(-6, 5, 5, 1, VANG); F(2, 6, 5, 1, VANG); F(-2, 8, 4, 1, VANG); g.globalAlpha = 1;
      }
      for (const d of this.den) { const u = t - d.t0, x = Math.round(((d.x + u * d.v) % (W + 10))), y = Math.round(d.y + Math.sin(t * 1.4 + d.x) * .8); g.globalAlpha = clamp(u, 0, 1); g.fillStyle = "#f3bfc0"; g.fillRect(x - 3, y, 7, 1); g.fillRect(x - 2, y + 1, 5, 1); g.fillStyle = "#fff3dc"; g.fillRect(x, y - 2, 1, 2); g.globalAlpha *= .4; g.fillStyle = "#f7dc94"; g.fillRect(x - 1, y - 3, 3, 3); g.fillRect(x - 1, y + 3, 3, 1); g.fillRect(x, y + 5, 1, 1); g.globalAlpha = 1; }
      // bờ gần và các bé ngồi xem
      g.drawImage(this.bo, 0, 0); chay(this.ledBo);
      const S = this.san; NGOI.forEach((n, k) => { const nhun = sang > .3 && Math.sin(t * 9 + k * 2) > .4 ? 1 : 0, X = S.x + n.dx, Y = S.y - n.v.length - nhun, toi = css(mix(hex(n.mau), [38, 34, 44], .4 - sang * .3)); n.v.forEach((row, y) => { for (let x = 0; x < row.length; x++) { const c = row[x]; if (c === ".") continue; g.fillStyle = c === "R" ? "#e23a2c" : c === "W" ? "#e9edf0" : c === "H" ? "#8c6d57" : toi; g.fillRect(X + x, Y + y, 1, 1); if (y === 0 || n.v[y - 1][x] === "." || n.v[y - 1][x] === undefined) { g.globalAlpha = .3 + sang * .65; g.fillStyle = anh; g.fillRect(X + x, Y + y, 1, 1); g.globalAlpha = 1; } } }); });
      this.noi = this.noi.filter(n => t - n.t0 < 1.8); for (const n of this.noi) { const u = t - n.t0, xs = n.c.pts.map(p => p[0]), a0 = Math.min(...xs), a1 = Math.max(...xs), Y = Math.round(n.y - out(u * 3) * 4); g.fillStyle = "#fbfbfa"; g.fillRect(Math.round(n.x + a0 - 3), Y - 13, a1 - a0 + 7, 18); g.fillRect(Math.round(n.x), Y + 5, 2, 2); g.fillStyle = "#3e2a21"; for (const p of n.c.pts) g.fillRect(Math.round(n.x + p[0]), Y - 13 + p[1], 1, 1); }
    }
  }
  self.Canh = Canh; self.LUOI = N; self.DOMMAT = domMat;
  self.DUNGCHUNG = { chuThanhDiem, bangMau, mep, DIEM }; // cho bản hạt cườm (cuom.js)
})();
