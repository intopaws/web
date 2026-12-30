/* Dựng video MP4 từng khung một (WebCodecs), không quay lại màn hình: máy chậm thì chờ lâu hơn chứ video không giật.
   QUAY.lam({ canvas, ve(t), dai, fps, am, tien(k), huy() }) -> Blob video/mp4. am: AudioBuffer hoặc null.
   Máy không có WebCodecs thì QUAY.duoc trả null, app-cuom.js tự quay kiểu cũ. */
(function () {
  "use strict";
  const nghi = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); });

  /* ---------- gói MP4 ---------- */
  const u8 = (...v) => Uint8Array.from(v), u16 = v => u8(v >> 8 & 255, v & 255), u32 = v => u8(v >>> 24 & 255, v >>> 16 & 255, v >>> 8 & 255, v & 255), chu = s => Uint8Array.from(s, c => c.charCodeAt(0)), khong = n => new Uint8Array(n);
  const noi = ds => { const o = new Uint8Array(ds.reduce((v, e) => v + e.length, 0)); let p = 0; for (const e of ds) { o.set(e, p); p += e.length; } return o; };
  const hop = (ten, ...ds) => { const b = noi(ds); return noi([u32(b.length + 8), chu(ten), b]); }, hopF = (ten, v, co, ...ds) => hop(ten, u8(v, co >> 16 & 255, co >> 8 & 255, co & 255), ...ds);
  const bang = ds => noi([u32(ds.length), noi(ds)]), MT = noi([0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000].map(u32));
  const gom = ds => { const o = []; for (const v of ds) { const c = o[o.length - 1]; if (c && c[1] === v) c[0]++; else o.push([1, v]); } return o.map(([n, v]) => noi([u32(n), u32(v)])); };
  function goi(R, tong) { // R: các rãnh { mau: [{ d, key, pts }], nhip, dai, hinh | tieng }
    const xep = []; const con = R.map(() => 0); // xen kẽ hình và tiếng theo thời gian
    for (;;) { let j = -1, m = 1e18; R.forEach((r, i) => { if (con[i] < r.mau.length) { const t = con[i] * r.buoc / r.nhip; if (t < m) { m = t; j = i; } } }); if (j < 0) break; xep.push([j, con[j]++]); }
    const dau = hop("ftyp", chu("isom"), u32(512), chu("isomiso2avc1mp41")), lam = goc => { const vt = R.map(() => []); let p = goc; for (const [j, i] of xep) { vt[j].push(u32(p)); p += R[j].mau[i].d.length; }
      return hop("moov", hopF("mvhd", 0, 0, u32(0), u32(0), u32(1000), u32(Math.round(tong * 1000)), u32(0x10000), u16(0x100), khong(10), MT, khong(24), u32(R.length + 1)), ...R.map((r, j) => {
        const n = r.mau.length, ct = r.mau.map((m, i) => Math.round(m.pts * r.nhip) - i * r.buoc), key = r.mau.flatMap((m, i) => m.key ? [u32(i + 1)] : []), h = r.hinh, T = u32(Math.round(tong * 1000));
        const mo = h ? hop("avc1", khong(6), u16(1), khong(16), u16(h.w), u16(h.h), u32(0x480000), u32(0x480000), u32(0), u16(1), khong(32), u16(24), u16(0xffff), hop("avcC", h.avcC), hop("colr", chu("nclx"), u16(1), u16(1), u16(1), u8(0)))
          : hop("mp4a", khong(6), u16(1), khong(8), u16(r.tieng.kenh), u16(16), khong(4), u32(r.nhip * 65536), hopF("esds", 0, 0, u8(3, 25), u16(1), u8(0, 4, 17, 0x40, 0x15, 0, 0, 0), u32(192000), u32(128000), u8(5, 2), r.tieng.asc, u8(6, 1, 2)));
        return hop("trak", hopF("tkhd", 0, 3, u32(0), u32(0), u32(j + 1), u32(0), T, khong(8), u16(0), u16(h ? 0 : 1), u16(h ? 0 : 0x100), u16(0), MT, u32(h ? h.w * 65536 : 0), u32(h ? h.h * 65536 : 0)),
          hop("mdia", hopF("mdhd", 0, 0, u32(0), u32(0), u32(r.nhip), u32(n * r.buoc), u16(0x55c4), u16(0)), hopF("hdlr", 0, 0, u32(0), chu(h ? "vide" : "soun"), khong(12), chu(h ? "Video\0" : "Audio\0")),
            hop("minf", h ? hopF("vmhd", 0, 1, khong(8)) : hopF("smhd", 0, 0, khong(4)), hop("dinf", hopF("dref", 0, 0, u32(1), hopF("url ", 0, 1))),
              hop("stbl", hopF("stsd", 0, 0, u32(1), mo), hopF("stts", 0, 0, bang(gom(r.mau.map(() => r.buoc)))), ...(ct.some(v => v) ? [hopF("ctts", 1, 0, bang(gom(ct)))] : []), ...(h ? [hopF("stss", 0, 0, bang(key))] : []),
                hopF("stsc", 0, 0, u32(1), u32(1), u32(1), u32(1)), hopF("stsz", 0, 0, u32(0), bang(r.mau.map(m => u32(m.d.length)))), hopF("stco", 0, 0, bang(vt[j]))))));
      })); };
    const co = lam(0).length, than = xep.reduce((v, [j, i]) => v + R[j].mau[i].d.length, 0), goc = dau.length + co + 8;
    return new Blob([dau, lam(goc), u32(than + 8), chu("mdat"), ...xep.map(([j, i]) => R[j].mau[i].d)], { type: "video/mp4" });
  }

  /* ---------- chọn cấu hình máy làm được ---------- */
  async function duoc(w, h, fps, coTieng) {
    if (!self.VideoEncoder || !self.VideoFrame || coTieng && (!self.AudioEncoder || !self.AudioData)) return null;
    try {
      let hinh = null; for (const codec of ["avc1.64002a", "avc1.640033", "avc1.4d002a", "avc1.42002a"]) { const c = { codec, width: w, height: h, framerate: fps, bitrate: 3.4e6, avc: { format: "avc" } }; if ((await VideoEncoder.isConfigSupported(c)).supported) { hinh = c; break; } }
      if (!hinh) return null; const tieng = { codec: "mp4a.40.2", sampleRate: 48000, numberOfChannels: 2, bitrate: 128000 };
      if (coTieng && !(await AudioEncoder.isConfigSupported(tieng)).supported) return null; return { hinh, tieng, fps };
    } catch (e) { return null; }
  }

  async function lam({ cau, canvas, ve, dai, am, tien, huy }) {
    const { hinh, tieng, fps } = cau, NH = 90000, buoc = NH / fps, tong = Math.round(dai * fps), hv = [], ha = []; let loi = null, avcC = null;
    const V = new VideoEncoder({ output: (c, m) => { if (m && m.decoderConfig && m.decoderConfig.description && !avcC) { const d = m.decoderConfig.description; avcC = ArrayBuffer.isView(d) ? new Uint8Array(d.buffer, d.byteOffset, d.byteLength).slice() : new Uint8Array(d).slice(); } const d = new Uint8Array(c.byteLength); c.copyTo(d); hv.push({ d, key: c.type === "key", pts: c.timestamp / 1e6 }); }, error: e => { loi = e; } });
    try {
      V.configure(hinh);
      for (let i = 0; i < tong; i++) {
        if (loi) throw loi; if (huy()) return null; ve(i / fps); const f = new VideoFrame(canvas, { timestamp: Math.round(i * 1e6 / fps), duration: Math.round(1e6 / fps) }); V.encode(f, { keyFrame: i % (fps * 2) === 0 }); f.close();
        if (i % 6 === 0) tien(i / tong); await nghi(); for (let n = 0; V.encodeQueueSize > 5 && !loi && n < 2000; n++) await new Promise(r => setTimeout(r, 3));
      }
      await V.flush(); if (loi) throw loi; if (!avcC || hv.length !== tong) throw new Error("thiếu khung hình"); const R = [{ mau: hv, nhip: NH, buoc, hinh: { w: hinh.width, h: hinh.height, avcC } }];
      if (am) {
        const A = new AudioEncoder({ output: c => { const d = new Uint8Array(c.byteLength); c.copyTo(d); ha.push({ d, key: true, pts: ha.length * 1024 / 48000 }); }, error: e => { loi = e; } });
        try { A.configure(tieng); const L = am.getChannelData(0), P = am.getChannelData(am.numberOfChannels > 1 ? 1 : 0), K = 4800; for (let i = 0; i < L.length; i += K) { const n = Math.min(K, L.length - i), d = new Float32Array(n * 2); d.set(L.subarray(i, i + n), 0); d.set(P.subarray(i, i + n), n); const a = new AudioData({ format: "f32-planar", sampleRate: 48000, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round(i / 48000 * 1e6), data: d }); A.encode(a); a.close(); } await A.flush(); } finally { if (A.state !== "closed") A.close(); }
        if (loi) throw loi; R.push({ mau: ha, nhip: 48000, buoc: 1024, tieng: { kenh: 2, asc: u8(0x11, 0x90) } }); // AAC-LC, 48 kHz, hai kênh
      }
      return goi(R, dai);
    } finally { if (V.state !== "closed") V.close(); }
  }
  self.QUAY = { duoc, lam };
})();
