/* Tia loé, kim thêu và giấy cắt rơi.
   Chỉ chứa hình vẽ sẵn và hàm vẽ; lúc nào vẽ là do cuom.js quyết định. */
(function () {
  "use strict";
  const rnd = s => { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const cv = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  const mo = (c, k) => { let a = c; for (const z of [1 / k, 1]) { const b = cv(c.width * z, c.height * z), g = b.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(a, 0, 0, b.width, b.height); a = b; } return a; }; // làm nhoè không cần filter (Safari cũ không có)

  /* ---------- tia loé lớn ---------- */
  const LOE = (() => { const S = 320, c = cv(S, S), g = c.getContext("2d"), o = S / 2; g.translate(o, o); g.globalAlpha = 1; let q = g.createRadialGradient(0, 0, 0, 0, 0, 78); q.addColorStop(0, "rgba(255,255,255,1)"); q.addColorStop(.16, "rgba(255,250,225,.85)"); q.addColorStop(.5, "rgba(255,226,160,.22)"); q.addColorStop(1, "rgba(255,210,150,0)"); g.fillStyle = q; g.fillRect(-o, -o, S, S);
    const tia = (l, r, a, m) => { g.save(); g.rotate(a); g.fillStyle = m; g.beginPath(); g.moveTo(-r, 0); g.quadraticCurveTo(-r * .1, -r * .3, 0, -l); g.quadraticCurveTo(r * .1, -r * .3, r, 0); g.quadraticCurveTo(r * .1, r * .3, 0, l); g.quadraticCurveTo(-r * .1, r * .3, -r, 0); g.fill(); g.restore(); }; for (const [a, l] of [[.12, 156], [1.69, 156], [.905, 74], [2.476, 74]]) { tia(l, 9, a + .03, "rgba(255,120,150,.4)"); tia(l, 9, a - .03, "rgba(110,190,255,.4)"); tia(l, 7, a, "#fff"); } return c; })();
  const loe = (g, x, y, s, k) => { if (k <= .03) return; g.globalAlpha = Math.min(1, k); g.drawImage(LOE, x - s / 2, y - s / 2, s, s); };

  /* ---------- kim thêu kéo chỉ ---------- */
  const KIM = (() => { const c = cv(60, 380), g = c.getContext("2d"), hinh = () => { g.beginPath(); g.moveTo(30, 4); g.quadraticCurveTo(38, 120, 38, 300); g.quadraticCurveTo(38, 366, 30, 370); g.quadraticCurveTo(22, 366, 22, 300); g.quadraticCurveTo(22, 120, 30, 4); g.closePath(); }; g.save(); g.shadowColor = "rgba(40,25,30,.5)"; g.shadowBlur = 8; g.shadowOffsetX = 7; g.shadowOffsetY = 9; g.fillStyle = "#888"; hinh(); g.fill(); g.restore(); const q = g.createLinearGradient(21, 0, 39, 0); [[0, "#6d7078"], [.22, "#f8fafc"], [.4, "#c3c8d0"], [.62, "#7e838d"], [.85, "#dfe4ea"], [1, "#5c6068"]].forEach(e => q.addColorStop(...e)); g.fillStyle = q; hinh(); g.fill(); g.globalCompositeOperation = "destination-out"; g.beginPath(); g.ellipse(30, 338, 3.6, 17, 0, 0, 7); g.fill(); return c; })();
  const kim = (g, x, y, dai, goc) => { g.save(); g.globalAlpha = 1; g.translate(x, y); g.rotate(goc); const w = dai * 60 / 380; g.drawImage(KIM, -w / 2, -dai * .9, w, dai); g.restore(); };

  /* ---------- giấy cắt rơi: ngôi sao, chấm tròn, dải giấy, bao lì xì ---------- */
  const CAT = [["sao", "#f6b3c4"], ["tron", "#7fb6e6"], ["dai", "#f4b63f"], ["tron", "#e76f8c"], ["lixi", "#d8343f"], ["dai", "#58bfb0"], ["sao", "#b3c4ce"], ["sao", "#f4b63f"]].map(([k, m]) => {
    const c = cv(96, 96), g = c.getContext("2d"), v = (f, s) => { g.save(); if (s) { g.shadowColor = "rgba(50,28,34,.4)"; g.shadowBlur = 7; g.shadowOffsetX = 4; g.shadowOffsetY = 8; } f(); g.restore(); }; g.translate(46, 44); g.fillStyle = m;
    const O = (x, y, a, b, h = 0) => { g.beginPath(); g.ellipse(x, y, a, b, h, 0, 7); g.fill(); };
    if (k === "tron") v(() => O(0, 0, 14, 14), 1); else if (k === "dai") v(() => g.fillRect(-7, -26, 14, 52), 1);
    else if (k === "lixi") { v(() => g.fillRect(-18, -28, 36, 56), 1); g.fillStyle = "#b8242f"; g.beginPath(); g.moveTo(-18, -28); g.lineTo(18, -28); g.lineTo(0, -10); g.fill(); g.fillStyle = "#f4c65a"; O(0, 4, 9, 9); g.fillStyle = "#d8343f"; O(0, 6.4, 3.8, 3); O(-4.4, 2.4, 1.3, 1.7); O(-1.5, -.2, 1.3, 1.8); O(1.5, -.2, 1.3, 1.8); O(4.4, 2.4, 1.3, 1.7); }
    else v(() => { g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 12 : 28, h = i * .62832 - 1.5708; g.lineTo(Math.cos(h) * r, Math.sin(h) * r); } g.fill(); }, 1);
    g.globalCompositeOperation = "source-atop"; for (let i = 0; i < 260; i++) { g.fillStyle = i % 2 ? "rgba(255,255,255,.16)" : "rgba(70,40,40,.07)"; g.fillRect(rnd(i) * 96 - 46, rnd(i * 2.7) * 96 - 44, 2, 1.4); } return c;
  });
  const giayRoi = (g, i, x, y, s, xoay, lat, al) => { if (al <= .02) return; g.save(); g.globalAlpha = al; g.translate(x, y); g.rotate(xoay); g.scale(Math.abs(lat) < .12 ? .12 : lat, 1); g.drawImage(CAT[i % CAT.length], -s / 2, -s / 2, s, s); g.restore(); };
  [LOE, KIM, ...CAT].forEach(c => { c._mip = 1; });
  self.NANG = { loe, kim, giayRoi, mo };
})();
