/* Nhạc của bản cườm: chuông thuỷ tinh, đệm ngân dài, vang như trong nhà kính. Tự tổng hợp, không dùng file nhạc nào.
   Nhận được cả AudioContext thật lẫn OfflineAudioContext (để đo thử). */
self.NhacCuom = class {
  constructor(ac, dich) {
    this.ac = ac; const ep = ac.createDynamicsCompressor(); ep.threshold.value = -14; ep.ratio.value = 4; ep.attack.value = .004; ep.release.value = .3; ep.connect(dich);
    this.ra = ac.createGain(); this.ra.gain.value = .8; this.ra.connect(ep);
    const R = ac.sampleRate, mau = (dai, f, kenh = 1) => { const b = ac.createBuffer(kenh, Math.ceil(dai * R), R); for (let k = 0; k < kenh; k++) { const d = b.getChannelData(k); f(d, k); } return b; };
    // chuông: mỗi âm bội tắt dần một tốc độ khác nhau, nốt gốc là Đô 6
    const chuong = (dai, ds) => mau(dai, d => { for (const [k, v, tat] of ds) { const w = 2 * Math.PI * 1046.5 * k / R; for (let i = 0; i < d.length; i++) d[i] += Math.sin(w * i) * v * Math.exp(-i / R * tat); } const n = R * .003, m = R * .05; for (let i = 0; i < n; i++) d[i] *= i / n; for (let i = 0; i < m; i++) d[d.length - 1 - i] *= i / m; });
    this.hop = chuong(3, [[1, .62, 1.7], [1.003, .22, 1.5], [2, .2, 3], [3, .1, 5], [4.2, .05, 9]]); // hộp nhạc ấm
    this.kinh = chuong(2.2, [[1, .5, 2.2], [2.76, .24, 3.6], [5.4, .1, 6], [1.006, .2, 2]]); // thuỷ tinh chạm nhau
    this.gio = mau(2, d => { for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; });
    const vang = ac.createConvolver(); vang.buffer = mau(3.6, d => { let l = 0; for (let i = 0; i < d.length; i++) { const t = i / R, k = .25 + .6 * Math.exp(-t * 1.4); l += (Math.random() * 2 - 1 - l) * k; d[i] = l * Math.exp(-t * 1.55) * Math.min(1, t / .025); } }, 2);
    const ket = ac.createGain(); ket.gain.value = .75; this.vang = ac.createGain(); this.vang.connect(vang); vang.connect(ket); ket.connect(this.ra);
    this.bus = null;
  }
  tieng(bat) { this.ra.gain.setTargetAtTime(bat ? .8 : 0, this.ac.currentTime, .06); }
  duong() { const g = this.ac.createGain(), v = this.ac.createGain(); v.gain.value = .55; g.connect(this.ra); g.connect(v); v.connect(this.vang); return g; }
  not(bus, t, ban, v, pan = 0, kinh = false) { // ban: số nửa cung tính từ Đô 6
    const s = this.ac.createBufferSource(), g = this.ac.createGain(); s.buffer = kinh ? this.kinh : this.hop; s.playbackRate.value = Math.pow(2, ban / 12); g.gain.value = v; s.connect(g);
    if (this.ac.createStereoPanner) { const p = this.ac.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(bus); } else g.connect(bus); s.start(t);
  }
  dem(bus, t, dai, hop, v) { // đệm ngân: vào chậm, ra chậm, hơi lệch cao độ cho lung linh
    const A = this.ac, l = A.createBiquadFilter(), g = A.createGain(); l.type = "lowpass"; l.Q.value = .4; l.frequency.setValueAtTime(500, t); l.frequency.linearRampToValueAtTime(2100, t + dai * .5); l.frequency.linearRampToValueAtTime(600, t + dai + 1.4);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + Math.min(.9, dai * .45)); g.gain.setValueAtTime(v, t + dai * .8); g.gain.linearRampToValueAtTime(0, t + dai + 1.4); l.connect(g); g.connect(bus);
    hop.forEach((n, i) => [-5, 5].forEach(c => { const o = A.createOscillator(), k = A.createGain(); o.type = i ? "triangle" : "sine"; o.frequency.value = 261.63 * Math.pow(2, n / 12); o.detune.value = c + i; k.gain.value = i ? .5 : .9; o.connect(k); k.connect(l); o.start(t); o.stop(t + dai + 1.5); }));
  }
  vut(bus, t, dai, v) { const A = this.ac, s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(); s.buffer = this.gio; s.loop = true; f.type = "bandpass"; f.Q.value = 1.6; f.frequency.setValueAtTime(500, t); f.frequency.exponentialRampToValueAtTime(5200, t + dai); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + dai * .8); g.gain.linearRampToValueAtTime(0, t + dai + .25); s.connect(f); f.connect(g); g.connect(bus); s.start(t); s.stop(t + dai + .3); }
  chuoi(bus, t, n, buoc, len, v) { const T = [0, 2, 4, 6, 7, 9, 11]; for (let i = 0; i < n; i++) { const k = len ? i : n - 1 - i; this.not(bus, t + i * buoc + Math.random() * .015, T[k % 7] + 12 * Math.floor(k / 7) - 3, v * (.55 + .45 * Math.sin((i + 1) / n * Math.PI)), (k / n - .5) * 1.4, true); } } // chuông gió vuốt lên hoặc xuống
  cham(i, tre = 0, v = .16) { const b = this.le || (this.le = this.duong()), T = [0, 2, 4, 7, 9]; this.not(b, this.ac.currentTime + tre, T[((i % 5) + 5) % 5] + 12 * Math.floor(i / 5) - 12, v, (i % 5 - 2) * .2, true); }
  gon(i = 0) { const b = this.le || (this.le = this.duong()), t = this.ac.currentTime; [0, 4, 7, 11, 14, 19].forEach((n, k) => this.not(b, t + k * .055, n - 5 + i * 2, .11 * (1 - k * .1), k * .25 - .6, true)); }
  ngung(cham = .5) { const b = this.bus; if (!b) return; this.bus = null; const t = this.ac.currentTime; b.gain.cancelScheduledValues(t); b.gain.setValueAtTime(b.gain.value, t); b.gain.linearRampToValueAtTime(0, t + cham); setTimeout(() => b.disconnect(), cham * 1000 + 100); }
  phao(d, bu = .03) { // d: lịch của màn pháo hoa (canh.banBe trả về)
    this.ngung(.2); const b = this.bus = this.duong(), t0 = this.ac.currentTime + bu, H = [[-12, 0, 7, 14, 16], [-15, -3, 4, 12, 19], [-19, -7, 0, 11, 16], [-17, -5, 2, 12, 14]]; // Đô, La thứ, Fa sáng, Sol treo
    this.dem(b, t0, d.mat[0].tb - .1, H[3], .05); this.chuoi(b, t0 + .25, 16, (d.mat[0].tb - .3) / 16, true, .1);
    d.mat.forEach((m, k) => { // mỗi bé nở: hợp âm bung ra rồi bụi sao rơi
      const t = t0 + m.tb, h = H[[0, 2, 1, 0, 2][k % 5]]; this.vut(b, t - .9, .85, .035); h.slice(1).forEach((n, j) => this.not(b, t + j * .035, n - 12 + (j > 2 ? 12 : 0), .2, (j - 1.5) * .35)); this.not(b, t + .16, 19 + k, .09, .3, true);
      for (let i = 0; i < 12; i++) this.not(b, t + .3 + i * .085 + Math.random() * .04, [12, 14, 16, 19, 21, 24, 26][Math.floor(Math.random() * 7)] - (i > 7 ? 5 : 0), .055 * (1 - i / 16), Math.random() * 1.6 - .8, true);
      const het = k + 1 < d.mat.length ? d.mat[k + 1].tb : d.tc; this.dem(b, t - .05, Math.max(.5, het - m.tb), h, .06);
    });
    const G = [[4, 7, 11, 7], [4, 0, 7, 9], [11, 9, 7, 4], [2, 7, 9, 7]], B = 2.4, so = Math.max(1, Math.round((d.tr - d.tc) / B)), bar = (d.tr - d.tc) / so; // giai điệu hộp nhạc theo lời chúc
    for (let c = 0; c < so; c++) { const h = H[c % 4], t = t0 + d.tc + c * bar; this.dem(b, t, bar, h, .062); for (let i = 0; i < 8; i++) this.not(b, t + i * bar / 8, h[1 + [0, 2, 1, 3, 2, 1, 3, 2][i]] - 12, .06, i % 2 ? .4 : -.4); G[c % 4].forEach((n, i) => { this.not(b, t + i * bar / 4, n, .15, 0); if (i % 2) this.not(b, t + i * bar / 4 + bar / 8, n + 12, .04, .5, true); }); }
    const t = t0 + d.tr; this.dem(b, t, 1.8, H[0], .07); [0, 7, 12, 16, 23].forEach((n, i) => this.not(b, t + i * .07, n, .15, (i - 2) * .3)); this.chuoi(b, t + .3, 20, .085, false, .08); // hạt rơi: chuông gió vuốt xuống
  }
};
