/* Bút vẽ chạy bằng chip đồ hoạ (WebGL2). Nhận đúng các lệnh vẽ hình mà cuom.js dùng của canvas 2D,
   gom hàng nghìn hạt vào vài lượt vẽ nên từng hạt bay riêng được mà máy vẫn nhẹ. Máy không có WebGL2 thì cuom.js tự dùng canvas thường. */
(function () {
  "use strict";
  const TO = 2048, TRANGMAX = 6, O = 8, SO = 13, MAX = 6000; let dem = 0;
  const V = `#version 300 es
layout(location=0) in vec2 q; layout(location=1) in vec2 o; layout(location=2) in vec4 tr; layout(location=3) in vec4 uv; layout(location=4) in vec3 k;
uniform vec2 co; out vec2 t; out vec2 a; flat out int n;
void main(){ vec2 p=o+tr.xy*q.x+tr.zw*q.y; gl_Position=vec4(p.x/co.x*2.-1.,1.-p.y/co.y*2.,0.,1.); t=uv.xy+uv.zw*q; a=vec2(k.x,k.x*k.y); n=int(k.z+.5); }`;
  const F = `#version 300 es
precision mediump float; precision highp int; in highp vec2 t; in vec2 a; flat in int n; uniform sampler2D s[${O}]; out vec4 c;
void main(){ vec4 m; ${Array.from({ length: O }, (_, i) => `${i ? "else " : ""}${i < O - 1 ? `if(n==${i}) ` : ""}m=texture(s[${i}],t,-.35);`).join(" ")} c=vec4(m.rgb*a.x,m.a*a.y); }`;

  class VeGL {
    static tao(canvas) { if (canvas._gl) return canvas._gl; if (VeGL.tat) return null; let gl = null; try { gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: "high-performance" }); } catch (e) { } return gl ? canvas._gl = new VeGL(canvas, gl) : null; }
    constructor(c, gl) {
      this.canvas = c; this.gl = gl; this.khoa = "_t" + dem++; this.doiThe = 0; this.doiLo = 0; this.globalAlpha = 1; this.globalCompositeOperation = "source-over"; this.m = [1, 0, 0, 1, 0, 0]; this.ngan = []; this.ds = new Float32Array(MAX * SO); this.khung = 0; this.dung();
      c.addEventListener("webglcontextlost", e => { e.preventDefault(); this.mat = true; }); c.addEventListener("webglcontextrestored", () => { this.mat = false; this.dung(); }); // iPad thu hồi bộ nhớ khi chuyển ứng dụng: dựng lại
    }
    dung() {
      const gl = this.gl, p = gl.createProgram(); this.doiThe++; this.doiLo++; this.n = 0; this.trang = []; this.nho = null; this.lon = new Set(); this.o = []; this.veLuot = 0; this.lo = new Map();
      for (const [k, s] of [[gl.VERTEX_SHADER, V], [gl.FRAGMENT_SHADER, F]]) { const h = gl.createShader(k); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); }
      gl.linkProgram(p); gl.useProgram(p); this.uCo = gl.getUniformLocation(p, "co"); gl.uniform1iv(gl.getUniformLocation(p, "s"), Array.from({ length: O }, (_, i) => i));
      const g = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, g); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      this.b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.b); gl.bufferData(gl.ARRAY_BUFFER, this.ds.byteLength, gl.DYNAMIC_DRAW); [[1, 2, 0], [2, 4, 2], [3, 4, 6], [4, 3, 10]].forEach(([i, n, d]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, SO * 4, d * 4); gl.vertexAttribDivisor(i, 1); });
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); this.trong = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.trong); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (let i = 0; i < O; i++) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, this.trong); }
    }
    /* ---- hình: hình nhỏ xếp chung vào trang lớn, hình to có tấm riêng ---- */
    tam(w, h, mip) { const gl = this.gl, t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); this.o[0] = null; for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip === 2 ? gl.LINEAR_MIPMAP_NEAREST : mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); if (mip) gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, mip === 2 ? 2 : 3); if (w) gl.texStorage2D(gl.TEXTURE_2D, mip === 2 ? 3 : mip ? 4 : 1, gl.RGBA8, w, h); return { t, w, h, ke: [], y: 0, mip, moi: 0 }; }
    cho(p, w, h) { const cao = Math.ceil(h / 8) * 8; let k = p.ke.find(e => e.cao === cao && e.x + w <= p.w); if (!k) { if (p.y + cao > p.h || w > p.w) return null; p.ke.push(k = { y: p.y, cao, x: 0 }); p.y += cao; } const r = [k.x, k.y]; k.x += w; return r; }
    hinh(i, can = i._ban) { // can: tờ phải mới ít nhất tới lần vẽ này
      if (i._lo) return i._lo.the === this.doiLo ? i._lo : null;
      if (i.to) { // hạt nằm trên tờ chung
        const e = this.hinh(i.to, i.so); if (!e) return null; let s = i[this.khoa]; if (!s || s.the !== e.the || s.p !== e.p) s = i[this.khoa] = { p: e.p, the: e.the, u: e.u + i.x * e.w, v: e.v + i.y * e.h, w: e.w, h: e.h }; return s;
      }
      const s = i[this.khoa]; if (s && s.the === this.doiThe && i._ban && s.ban < can && !this.mat) { const gl = this.gl; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, s.p.t); this.o[0] = null; gl.texSubImage2D(gl.TEXTURE_2D, 0, s.x, s.y, gl.RGBA, gl.UNSIGNED_BYTE, i); s.ban = i._ban; s.p.moi = 1; } // tờ vừa có thêm hạt mới
      if (s && s.the === this.doiThe && !i._moi) { s.p.luc = this.khung; return s; } if (this.mat) return null;
      const gl = this.gl, w = i.naturalWidth || i.width, h = i.naturalHeight || i.height; if (!w || !h) return null; let p, r;
      if (!i._ban && (w > 1000 || h > 500 || i._rieng)) { // hình to
        if (s && s.the === this.doiThe) { this.xa(); p = s.p; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, p.t); this.o[0] = null; } else { p = this.tam(w, h); this.lon.add(p); }
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, i); i._moi = false; p.luc = this.khung; p.chu = i; return i[this.khoa] = { p, the: this.doiThe, u: 0, v: 0, w: 1 / p.w, h: 1 / p.h };
      }
      const le = i._mip ? 16 : 2; if (i._mip) { p = this.nho || (this.nho = this.tam(1024, 1024, true)); r = this.cho(p, w + le, h + le); p.moi = 1; }
      if (!r) for (p of this.trang) if (r = this.cho(p, w + le, h + le)) break;
      if (!r) { if (this.trang.length >= TRANGMAX) { this.xa(); this.trang.forEach(e => gl.deleteTexture(e.t)); this.trang = []; this.lon.forEach(e => gl.deleteTexture(e.t)); this.lon.clear(); if (this.nho) gl.deleteTexture(this.nho.t); this.nho = null; this.doiThe++; } this.trang.push(p = this.tam(TO, TO, 2)); r = this.cho(p, w + le, h + le); }
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, p.t); this.o[0] = null; gl.texSubImage2D(gl.TEXTURE_2D, 0, r[0] + le / 2, r[1] + le / 2, gl.RGBA, gl.UNSIGNED_BYTE, i); i._moi = false; p.moi = 1;
      return i[this.khoa] = { p, the: this.doiThe, x: r[0] + le / 2, y: r[1] + le / 2, ban: i._ban, u: (r[0] + le / 2) / p.w, v: (r[1] + le / 2) / p.h, w: 1 / p.w, h: 1 / p.h };
    }
    nap(i) { this.hinh(i); } // đưa hình lên chip trước khi cần, để lúc diễn không phải chờ
    bo(i) { const s = i[this.khoa]; if (s && this.lon.has(s.p)) { this.gl.deleteTexture(s.p.t); this.lon.delete(s.p); } delete i[this.khoa]; } // bỏ hẳn một hình to
    /* ---- ráp sẵn một tấm ngay trên chip: không chép ảnh từ canvas nên không khựng. ve(g) dùng toạ độ của tấm ---- */
    ho(khoa, w, h, ve) {
      let o = this.lo.get(khoa); if (o) { this.lo.delete(khoa); this.lo.set(khoa, o); return o; } if (this.mat) return null; const gl = this.gl, thu = this.thu; this.thu = 0; this.xa();
      while (this.lo.size >= 16) { const [k, v] = this.lo.entries().next().value; gl.deleteTexture(v._lo.p.t); this.lo.delete(k); }
      const p = this.tam(w, h), f = gl.createFramebuffer(), cu = [this.m, this.globalAlpha, this.globalCompositeOperation]; gl.bindTexture(gl.TEXTURE_2D, this.trong); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, p.t, 0); gl.viewport(0, 0, w, h); gl.uniform2f(this.uCo, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      this.m = [1, 0, 0, 1, 0, 0]; this.globalAlpha = 1; this.globalCompositeOperation = "source-over"; ve(this); this.xa();
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f); gl.viewport(0, 0, this.canvas.width, this.canvas.height); gl.uniform2f(this.uCo, this.canvas.width, this.canvas.height); [this.m, this.globalAlpha, this.globalCompositeOperation] = cu; this.thu = thu;
      this.lo.set(khoa, o = { width: w, height: h, _lo: { p, the: this.doiLo, u: 0, v: 1, w: 1 / w, h: -1 / h } }); return o; // tấm vẽ trên chip nằm ngược chiều dọc
    }
    /* ---- vẽ ---- */
    ghi(i, sx, sy, sw, sh, ox, oy, ax, ay, bx, by, al, cong) {
      if (this.thu) { if (this.thu > 1) { const c = i.to || i, s = c[this.khoa]; if (!i._lo && (!s || s.the !== this.doiThe || c._moi || c._ban && s.ban < (i.so || c._ban)) && performance.now() > this.han) this.thieu = 1; else this.hinh(i); } return; } // diễn nháp: 1 chỉ để vẽ hạt lên tờ chung, 2 đưa các tờ lên chip
      if (al <= .004) return; if (al > 1) al = 1; let s = this.hinh(i); if (!s) return; let k = this.luot ? this.luot.indexOf(s.p) : -1;
      if (this.n >= MAX || k < 0 && this.luot && this.luot.length >= O) { this.xa(); k = -1; } if (!this.luot) this.luot = []; if (k < 0) k = this.luot.push(s.p) - 1;
      const d = this.ds; let n = this.n++ * SO; d[n++] = ox; d[n++] = oy; d[n++] = ax; d[n++] = ay; d[n++] = bx; d[n++] = by; d[n++] = s.u + sx * s.w; d[n++] = s.v + sy * s.h; d[n++] = sw * s.w; d[n++] = sh * s.h; d[n++] = al; d[n++] = cong ? 0 : 1; d[n] = k;
    }
    xa() { // đẩy những gì đã gom xuống chip
      const gl = this.gl, l = this.luot, n = this.n; this.n = 0; this.luot = null; if (!n || this.mat) return;
      l.forEach((p, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, p.t); if (p.moi) { gl.generateMipmap(gl.TEXTURE_2D); p.moi = 0; } });
      gl.bindBuffer(gl.ARRAY_BUFFER, this.b); gl.bufferData(gl.ARRAY_BUFFER, this.ds.byteLength, gl.DYNAMIC_DRAW); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.ds, 0, n * SO); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); this.veLuot++;
    }
    bat() { const { gl, canvas: c } = this; this.khung++; this.veLuot = 0; this.n = 0; this.luot = null; gl.viewport(0, 0, c.width, c.height); gl.uniform2f(this.uCo, c.width, c.height); if (this.khung % 120 === 0) for (const p of this.lon) if (this.khung - p.luc > 240) { gl.deleteTexture(p.t); this.lon.delete(p); delete p.chu[this.khoa]; } }
    dan(i, x, y, al, xoay, k, cong) { const w = i.width * k, h = i.height * k; if (xoay) { const c = Math.cos(xoay), s = Math.sin(xoay), a = c * w, b = s * w, d = -s * h, e = c * h; this.ghi(i, 0, 0, i.width, i.height, x - (a + d) / 2, y - (b + e) / 2, a, b, d, e, al, cong); } else this.ghi(i, 0, 0, i.width, i.height, x - w / 2, y - h / 2, w, 0, 0, h, al, cong); }
    drawImage(i, sx, sy, sw, sh, x, y, w, h) {
      const W = i.naturalWidth || i.width, H = i.naturalHeight || i.height; if (x === undefined) { x = sx; y = sy; w = sw === undefined ? W : sw; h = sh === undefined ? H : sh; sx = sy = 0; sw = W; sh = H; }
      const [a, b, c, d, e, f] = this.m; this.ghi(i, sx, sy, sw, sh, a * x + c * y + e, b * x + d * y + f, a * w, b * w, c * h, d * h, this.globalAlpha, this.globalCompositeOperation === "lighter");
    }
    setTransform(a, b, c, d, e, f) { this.m = [a, b, c, d, e, f]; }
    transform(a, b, c, d, e, f) { const m = this.m; this.m = [m[0] * a + m[2] * b, m[1] * a + m[3] * b, m[0] * c + m[2] * d, m[1] * c + m[3] * d, m[0] * e + m[2] * f + m[4], m[1] * e + m[3] * f + m[5]]; }
    translate(x, y) { this.transform(1, 0, 0, 1, x, y); } rotate(h) { const c = Math.cos(h), s = Math.sin(h); this.transform(c, s, -s, c, 0, 0); } scale(x, y) { this.transform(x, 0, 0, y, 0, 0); }
    save() { this.ngan.push([this.m, this.globalAlpha, this.globalCompositeOperation]); } restore() { const s = this.ngan.pop(); if (s) [this.m, this.globalAlpha, this.globalCompositeOperation] = s; }
  }
  self.VeGL = VeGL;
})();
