/* Ảnh -> tách nền -> mặt bé 40x40, 15 màu. Tất cả chạy trên máy khách. */
(function () {
  "use strict";
  const N = self.CO_BE || 40, MU = self.CO_BE ? 2 : 2.8 /* bản cườm cắt hình tròn */, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  let may = null; // bộ tách nền, chỉ tải khi khách chọn ảnh
  const nap = src => new Promise((ok, loi) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = () => loi(new Error("Không tải được " + src)); document.head.append(s); });
  async function giai(b64) { const s = atob(b64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()); }
  function chuanBi() {
    return may || (may = (async () => {
      await Promise.all(["mediapipe", "loader", "wasm", "model", "tim"].map(f => nap(`tach-nen/${f}.js`)));
      const [wasm, model, tim] = await Promise.all([giai(TACHNEN.wasm), giai(TACHNEN.model), giai(TACHNEN.tim)]); self.TACHNEN = null;
      const F = self.ModuleFactory, tep = { wasmLoaderPath: "", wasmBinaryPath: "x.wasm" }, nua = () => { self.ModuleFactory = F; self.Module = { wasmBinary: wasm.buffer }; };
      nua(); const cat = await MPVision.InteractiveSegmenter.createFromOptions(tep, { baseOptions: { modelAssetBuffer: model, delegate: "CPU" }, outputCategoryMask: false, outputConfidenceMasks: true });
      nua(); const mat = await MPVision.ObjectDetector.createFromOptions(tep, { baseOptions: { modelAssetBuffer: tim, delegate: "CPU" }, scoreThreshold: .2, categoryAllowlist: ["cat", "dog", "bird", "sheep", "bear", "horse", "cow", "teddy bear"] });
      return { cat, mat };
    })().catch(e => { may = null; throw e; }));
  }
  async function tach(canvas, x, y, lai) { // x, y: 0..1, điểm nằm trên mặt bé
    const m = await chuanBi();
    const tu = x == null;
    if (tu) { // tự tìm bé trong ảnh, không thấy thì lấy giữa ảnh
      const d = m.mat.detect(canvas).detections.map(q => ({ b: q.boundingBox, s: q.categories[0].score * Math.sqrt(q.boundingBox.width * q.boundingBox.height) })).sort((p, q) => q.s - p.s)[0];
      x = d ? (d.b.originX + d.b.width / 2) / canvas.width : .5; y = d ? (d.b.originY + d.b.height * .4) / canvas.height : .45; x = clamp(x, .02, .98); y = clamp(y, .02, .98);
    }
    const r = m.cat.segment(canvas, { keypoint: { x, y } }), ms = r.confidenceMasks, k = ms[ms.length - 1], w = k.width, h = k.height, a = Float32Array.from(k.getAsFloat32Array()); r.close();
    let tong = 0, n = 0; const X = Math.floor(x * w), Y = Math.floor(y * h); for (let j = -3; j < 4; j++) for (let i = -3; i < 4; i++) { const v = a[clamp(Y + j, 0, h - 1) * w + clamp(X + i, 0, w - 1)]; tong += v; n++; }
    if (tong / n < .5) for (let i = 0; i < a.length; i++) a[i] = 1 - a[i];
    // chỉ giữ mảng dính liền với điểm chạm, bỏ các đốm lạc
    const giu = new Uint8Array(a.length), ds = []; for (let j = -4; j < 5; j++) for (let i = -4; i < 5; i++) ds.push(clamp(Y + j, 0, h - 1) * w + clamp(X + i, 0, w - 1));
    while (ds.length) { const p = ds.pop(); if (giu[p]) continue; giu[p] = 1; if (a[p] < .4) continue; const px = p % w; if (px) ds.push(p - 1); if (px < w - 1) ds.push(p + 1); if (p >= w) ds.push(p - w); if (p < a.length - w) ds.push(p + w); }
    for (let i = 0; i < a.length; i++) if (!giu[i]) a[i] = 0;
    const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"), im = g.createImageData(w, h);
    let x0 = w, x1 = 0, y0 = h, y1 = 0, dem = 0;
    for (let i = 0; i < a.length; i++) { const v = clamp((a[i] - .35) / .3, 0, 1); im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = 255; im.data[i * 4 + 3] = v * 255; if (v > .5) { const px = i % w, py = (i / w) | 0; if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py; dem++; } }
    g.putImageData(im, 0, 0);
    // đoán chỗ cái đầu: phần trên cùng của bé
    let khung = null;
    if (dem > a.length * .004) { const bw = x1 - x0, bh = y1 - y0; let rong = 0, sx = 0, sn = 0; for (let py = y0; py < y0 + bh * .42; py++) { let n = 0; for (let px = x0; px <= x1; px++) if (im.data[(py * w + px) * 4 + 3] > 128) n++; rong = Math.max(rong, n); } const ty = canvas.height / h * w / canvas.width, s = clamp(rong * 1.2, bw * .4, Math.max(bw * .4, bh * ty * 1.02)); for (let py = y0; py < y0 + s / ty * .7 && py < h; py++) for (let px = x0; px <= x1; px++) if (im.data[(py * w + px) * 4 + 3] > 128) { sx += px; sn++; } khung = { x: sx / sn / w * canvas.width, y: (y0 + s / ty * .48) / h * canvas.height, r: s * .54 / w * canvas.width }; }
    if (tu && !lai && dem < a.length * .02) return tach(canvas, .5, .6, true); // bắt nhầm vật nhỏ (vd móc khoá hình bé)
    return { mask: c, khung };
  }

  function thanhPixel(anh, mask, k) {
    const M = 4, S = N * M, c = document.createElement("canvas"); c.width = c.height = S; const g = c.getContext("2d", { willReadFrequently: true });
    const ve = (src, sx) => { g.clearRect(0, 0, S, S); const z = S / (k.r * 2); g.drawImage(src, 0, 0, src.width, src.height, (0 - k.x + k.r) * z, (0 - k.y + k.r) * z, anh.width * z, anh.height * z); return g.getImageData(0, 0, S, S).data; };
    g.imageSmoothingQuality = "high"; const A = ve(anh), B = mask ? ve(mask) : null, o = new Array(N * N).fill(null);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const u = Math.abs((x + .5) / N * 2 - 1), v = Math.abs((y + .5) / N * 2 - 1); if (Math.pow(u, MU) + Math.pow(v, MU) > 1) continue;
      let R = 0, G = 0, L = 0, w = 0; for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { const p = ((y * M + j) * S + x * M + i) * 4, a = (B ? B[p + 3] : 255) * A[p + 3] / 65025; R += A[p] * a; G += A[p + 1] * a; L += A[p + 2] * a; w += a; }
      if (w > M * M * .45) o[y * N + x] = [R / w, G / w, L / w];
    }
    // giữ mảng lớn nhất, bỏ mảnh vụn
    const lb = new Int16Array(N * N); let best = 0, bm = 0, id = 0;
    for (let i = 0; i < o.length; i++) if (o[i] && !lb[i]) { id++; const st = [i]; lb[i] = id; let n = 0; while (st.length) { const p = st.pop(); n++; const x = p % N; for (const q of [x ? p - 1 : -1, x < N - 1 ? p + 1 : -1, p - N, p + N]) if (q >= 0 && q < o.length && o[q] && !lb[q]) { lb[q] = id; st.push(q); } } if (n > bm) { bm = n; best = id; } }
    for (let i = 0; i < o.length; i++) if (lb[i] !== best) o[i] = null;
    if (bm < 60) return null;
    // nét hơn (mắt, mũi) + giãn sáng tối + thêm chút màu
    const net = o.map((p, i) => { if (!p) return null; const s = [0, 0, 0]; let n = 0; const x = i % N; for (let j = -1; j < 2; j++) for (let l = -1; l < 2; l++) { const q = o[i + j * N + l]; if (q && x + l >= 0 && x + l < N) { n++; s[0] += q[0]; s[1] += q[1]; s[2] += q[2]; } } return p.map((v, e) => v + (v - s[e] / n) * (self.CO_BE ? .4 : .75)); });
    const lum = p => p[0] * .3 + p[1] * .59 + p[2] * .11, ls = net.filter(Boolean).map(lum).sort((a, b) => a - b), lo = ls[Math.floor(ls.length * .02)], hi = ls[Math.floor(ls.length * .98)], dai = Math.max(150, hi - lo);
    const px = []; net.forEach((p, i) => { if (!p) return; const l = lum(p), t = self.CO_BE ? 243 - clamp((hi - l) / dai, 0, 1) * 186 : 246 - clamp((hi - l) / dai, 0, 1) * 206; px.push({ i, c: p.map(v => clamp(t + (v - l) * 1.3, 0, 255)) }); });
    if (self.CO_BE) return gomMin(px);
    // gom về 15 màu
    const kc = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2, tam = [px[px.length >> 1].c.slice()];
    while (tam.length < 15) { let f = px[0], m = -1; for (const p of px) { let d = 1e9; for (const q of tam) d = Math.min(d, kc(p.c, q)); if (d > m) { m = d; f = p; } } tam.push(f.c.slice()); }
    for (let v = 0; v < 8; v++) { const s = tam.map(() => [0, 0, 0, 0]); for (const p of px) { let d = 1e9; tam.forEach((q, j) => { const e = kc(p.c, q); if (e < d) { d = e; p.k = j; } }); const e = s[p.k]; e[0] += p.c[0]; e[1] += p.c[1]; e[2] += p.c[2]; e[3]++; } s.forEach((e, j) => { if (e[3]) tam[j] = [e[0] / e[3], e[1] / e[3], e[2] / e[3]]; }); }
    const ix = new Uint8Array(N * N); for (const p of px) ix[p.i] = p.k + 1;
    return { pal: tam.map(c => "#" + c.map(v => Math.round(v).toString(16).padStart(2, "0")).join("")), ix };
  }

  /* bản cườm: 32 màu, đo khác biệt theo mắt nhìn (sáng tối quan trọng hơn sắc), nên lông trắng vẫn đủ nhiều bậc dù bé đội mũ, mặc áo sặc sỡ */
  const MAU = 32;
  function gomMin(px) {
    const L = c => c[0] * .3 + c[1] * .59 + c[2] * .11, kg = c => { const l = L(c); return [l * 1.5, (c[0] - l) * .8, (c[2] - l) * .4]; }, kc = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
    // nổi khối vùng sáng: so mỗi điểm với các điểm cùng màu quanh nó rồi kéo chênh lệch ra; phần sát trắng trải xuống một chút
    const o = new Array(N * N); for (const p of px) o[p.i] = p.c; const moi = px.map(p => { const x = p.i % N, y = (p.i / N) | 0, a = kg(p.c), l = L(p.c); let v = 0, w = 0; for (let j = -6; j < 7; j++) for (let i = -6; i < 7; i++) { if (x + i < 0 || x + i >= N || y + j < 0 || y + j >= N) continue; const q = o[(y + j) * N + x + i]; if (!q) continue; const b = kg(q), k = Math.exp(-(i * i + j * j) / 26 - ((a[0] - b[0]) ** 2 * .25 + ((a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2) * 2) / 2600); v += L(q) * k; w += k; }
      const sang = clamp((l - 130) / 60, 0, 1), nhat = 1 - clamp((Math.max(...p.c) - Math.min(...p.c)) / 90, 0, 1); let t = l + (l - v / w) * (.25 + .95 * sang * nhat); if (t > 150) t += (150 + 95 * Math.pow(Math.min(1, (t - 150) / 98), 1.3) - t) * nhat; const dam = (1 - .1 * sang * nhat) * (1 - .5 * nhat * clamp((105 - l) / 60, 0, 1)); return p.c.map(e => clamp(t + (e - l) * dam, 0, 255)); }); px.forEach((p, i) => { p.c = moi[i]; p.g = kg(p.c); });
    const tam = [px[px.length >> 1].g.slice()]; while (tam.length < 13) { let f = px[0], m = -1; for (const p of px) { let d = 1e9; for (const q of tam) d = Math.min(d, kc(p.g, q)); if (d > m) { m = d; f = p; } } tam.push(f.g.slice()); } // màu hiếm (mũi hồng, mắt) có chỗ trước
    const chay = n => { while (n--) { const s = tam.map(() => [0, 0, 0, 0]); for (const p of px) { p.d = 1e9; tam.forEach((q, j) => { const e = kc(p.g, q); if (e < p.d) { p.d = e; p.k = j; } }); const e = s[p.k]; for (let j = 0; j < 3; j++) e[j] += p.g[j]; e[3]++; } s.forEach((e, j) => { if (e[3]) tam[j] = [e[0] / e[3], e[1] / e[3], e[2] / e[3]]; }); } };
    chay(3); while (tam.length < MAU) { const sai = tam.map(() => 0), xa = []; for (const p of px) { sai[p.k] += p.d; if (!xa[p.k] || p.d > xa[p.k].d) xa[p.k] = p; } const j = sai.indexOf(Math.max(...sai)); tam.push((xa[j] || px[0]).g.slice()); chay(2); } chay(5); // rồi chia tiếp chỗ nào còn thô nhất
    const s = tam.map(() => [0, 0, 0, 0]), ix = new Uint8Array(N * N); for (const p of px) { const e = s[p.k]; for (let j = 0; j < 3; j++) e[j] += p.c[j]; e[3]++; ix[p.i] = p.k + 1; }
    return { pal: s.map(e => "#" + [0, 1, 2].map(j => Math.round(e[3] ? e[j] / e[3] : 0).toString(16).padStart(2, "0")).join("")), ix };
  }

  /* bé <-> chuỗi ngắn, để lưu và gửi trong link (không cần máy chủ) */
  const b64 = u => btoa(Array.from(u, c => String.fromCharCode(c)).join("")).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const ub64 = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
  const CO = 45 + N * N / 2;
  function goiBe(s) { const u = new Uint8Array(CO); s.pal.forEach((h, i) => { for (let j = 0; j < 3; j++) u[i * 3 + j] = parseInt(h.slice(1 + j * 2, 3 + j * 2), 16); }); for (let i = 0; i < N * N; i += 2) u[45 + i / 2] = s.ix[i] << 4 | s.ix[i + 1]; return b64(u); }
  function moBe(t) { const u = ub64(t); if (u.length !== CO) throw new Error("sai cỡ"); const pal = [], ix = new Uint8Array(N * N); for (let i = 0; i < 15; i++) pal.push("#" + [0, 1, 2].map(j => u[i * 3 + j].toString(16).padStart(2, "0")).join("")); for (let i = 0; i < N * N; i += 2) { ix[i] = u[45 + i / 2] >> 4; ix[i + 1] = u[45 + i / 2] & 15; } return { pal, ix }; }
  // lưới mịn hơn (bản cườm): mỗi hàng chỉ ghi đoạn có bé, để link ngắn lại
  // 32 màu: 1 byte dấu hiệu, bảng màu, rồi mỗi hàng ghi đoạn có bé, mỗi hạt 5 bit
  function goi32(s) { const o = [250]; s.pal.forEach(h => { for (let j = 0; j < 3; j++) o.push(parseInt(h.slice(1 + j * 2, 3 + j * 2), 16)); }); const bit = [], ghi = (v, n) => { while (n--) bit.push(v >> n & 1); }; for (let y = 0; y < N; y++) { let a = 0, b = N; while (a < N && !s.ix[y * N + a]) a++; while (b > a && !s.ix[y * N + b - 1]) b--; ghi(a, 6); ghi(b - a, 6); for (let x = a; x < b; x++) { const v = s.ix[y * N + x]; ghi(v ? 1 : 0, 1); if (v) ghi(v - 1, 5); } } while (bit.length % 8) bit.push(0); for (let i = 0; i < bit.length; i += 8) o.push(parseInt(bit.slice(i, i + 8).join(""), 2)); return b64(new Uint8Array(o)); }
  function mo32(t) { const u = ub64(t), pal = [], ix = new Uint8Array(N * N); if (u[0] !== 250 || u.length < 1 + MAU * 3) return null; for (let i = 0; i < MAU; i++) pal.push("#" + [0, 1, 2].map(j => u[1 + i * 3 + j].toString(16).padStart(2, "0")).join("")); let p = (1 + MAU * 3) * 8; const doc = n => { let v = 0; while (n--) { v = v << 1 | (u[p >> 3] >> (7 - (p & 7)) & 1); p++; } return v; }; for (let y = 0; y < N; y++) { const a = doc(6), n = doc(6); if (a + n > N) return null; for (let x = 0; x < n; x++) if (doc(1)) ix[y * N + a + x] = doc(5) + 1; } return Math.ceil(p / 8) === u.length ? { pal, ix } : null; }
  function goiMin(s) { const o = []; s.pal.forEach(h => { for (let j = 0; j < 3; j++) o.push(parseInt(h.slice(1 + j * 2, 3 + j * 2), 16)); }); for (let y = 0; y < N; y++) { let a = 0, b = N; while (a < N && !s.ix[y * N + a]) a++; while (b > a && !s.ix[y * N + b - 1]) b--; o.push(a, b - a); for (let x = a; x < b; x += 2) o.push(s.ix[y * N + x] << 4 | (x + 1 < b ? s.ix[y * N + x + 1] : 0)); } return b64(new Uint8Array(o)); }
  function moMin(t) { const u = ub64(t), pal = [], ix = new Uint8Array(N * N); let p = 45; for (let i = 0; i < 15; i++) pal.push("#" + [0, 1, 2].map(j => u[i * 3 + j].toString(16).padStart(2, "0")).join("")); for (let y = 0; y < N; y++) { const a = u[p++], n = u[p++]; if (!(a + n <= N)) throw new Error("sai cỡ"); for (let x = 0; x < n; x++) ix[y * N + a + x] = x & 1 ? u[p + (x >> 1)] & 15 : u[p + (x >> 1)] >> 4; p += n + 1 >> 1; } if (p !== u.length) throw new Error("sai cỡ"); return { pal, ix }; }
  const goiChu = s => b64(new TextEncoder().encode(s)), moChu = s => new TextDecoder().decode(ub64(s));
  function veNho(canvas, s, o = 3) { canvas.width = canvas.height = N * o; const g = canvas.getContext("2d"); for (const p of DOMMAT(s)) { g.fillStyle = p.c; g.fillRect((p.x + N / 2 - .5) * o, (p.y + N / 2 - .5) * o, o > 2 ? o - 1 : o, o > 2 ? o - 1 : o); } }
  self.Be = { chuanBi, tach, thanhPixel, goiBe: N === 40 ? goiBe : s => s.pal.length > 15 ? goi32(s) : goiMin(s), moBe: N === 40 ? moBe : t => mo32(t) || moMin(t), goiChu, moChu, veNho };
})();
