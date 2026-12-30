(function () {
  "use strict";
  const $ = s => document.querySelector(s), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const LUU = "intopaws-phao-hoa" + (self.CO_BE || "");
  const st = { be: [], ten: "", loi: TIENG.loi("nha")[0], nhom: "nha", tieng: true, buoc: "nha", qua: null };
  const nhe = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canh = new Canh($("#canh")); canh.nhe = nhe;

  /* ---------- âm thanh: xem nhac-cuom.js, không có tiếng nổ ---------- */
  let ac, thu, may;
  function moTieng(chay = true) { if (!ac) { const A = self.AudioContext || self.webkitAudioContext; if (!A) return; ac = new A(); const cuoi = ac.createGain(); cuoi.connect(ac.destination); thu = ac.createMediaStreamDestination(); cuoi.connect(thu); may = new NhacCuom(ac, cuoi); if (!st.tieng) may.tieng(false); } if (chay) ac.resume(); }
  setTimeout(() => moTieng(false), 0); // tạo sẵn tiếng chuông lúc mở trang, để bấm Bắn không bị khựng; chưa phát gì cho tới khi khách chạm
  const not = (i, tre, v) => { if (may && st.tieng) may.cham(i, tre, v); };

  /* ---------- khung hình ---------- */
  let ti = 2, truoc = 0, gio = 0, idleHen = .3;
  let rongCu = 0; const dangGo = () => /^(INPUT|TEXTAREA)$/.test((document.activeElement || {}).tagName) && document.activeElement.type !== "range";
  function coLai() {
    if (rongCu === innerWidth && dangGo()) return; rongCu = innerWidth; // bàn phím đang mở làm khung ngắn lại: giữ nguyên hình
    const w = innerWidth, h = innerHeight; ti = Math.max(1, Math.floor(Math.min(w / 180, h / 255)));
    canh.datCo(Math.ceil(w / ti), Math.ceil(h / ti)); Object.assign($("#canh").style, { width: canh.W * ti + "px", height: canh.H * ti + "px" }); vuaChu(); veKeo(); datTam(); xemTruoc(); if (gio) canh.ve(gio);
  }
  document.addEventListener("focusout", () => setTimeout(() => { if (!dangGo() && Math.ceil(innerHeight / ti) !== canh.H) coLai(); }, 250));
  function datTam() {
    const rong = innerWidth >= 860, xem = document.body.dataset.buoc === "xem";
    canh.tamX = !xem && rong ? .7 : .5; canh.tren = st.buoc !== "nha" && st.buoc !== "qua" || rong ? 14 + 40 / ti : ($("#mo").getBoundingClientRect().bottom + (innerWidth > 600 ? 104 : innerHeight < 640 ? 24 : 40)) / ti; if (innerHeight < 640 && st.buoc !== "nha" && st.buoc !== "qua" && !xem && !rong) canh.tren = 14 + 16 / ti; // máy tính bảng: chừa thêm chỗ để tia không đè lên chữ
  }
  // thiệp hiện sẵn trên màn hình khi đang sửa và sau khi bắn
  let henXem = 0, soBe = 0;
  function xemTruoc() {
    clearTimeout(henXem); if (st.buoc !== "loi" && st.buoc !== "sau" || !st.be.length) return;
    const rong = innerWidth >= 860, b = $("#to"); datTam();
    const xem = rong ? { trai: (b.offsetLeft + b.offsetWidth + 16) / ti, phai: canh.W - 4, day: canh.H - 16 / ti } : { trai: 0, phai: canh.W, day: (Math.max(innerHeight, $("#canh").clientHeight - ti) - b.offsetHeight - 28) / ti };
    const chu = ghep(), khoa = [st.be.map(s => s._so || (s._so = ++soBe)), chu, xem.trai, xem.phai, xem.day, canh.tren, canh.giay, canh.Z, canh.W, canh.H].join("|"), nay = canh.cho || canh.dien; if (nay && nay.xem && nay.khoa === khoa) return; // không có gì đổi thì để yên
    canh.banBe({ be: st.be, chu, xem }).khoa = khoa;
  }
  const xemSau = () => { clearTimeout(henXem); henXem = setTimeout(xemTruoc, 120); };
  // Chạy đều theo màn hình (60 hình/giây). Máy nào không theo kịp thì chuyển hẳn sang 30 cho đều, và thử lại 60 ở lượt bắn sau.
  let nhip = 16.7, dem2 = 0, cham30 = false, du = 0; const nhanh = () => { cham30 = false; nhip = 16.7; dem2 = 0; };
  function vong(ms) {
    requestAnimationFrame(vong); const qua = ms - truoc; if (qua < (cham30 ? 28 : 13)) return; truoc = ms; const T = cham30 ? 1000 / 30 : 1000 / 60;
    let dt = 0; if (qua > 250) { dt = T; du = 0; } else { const n = Math.max(1, Math.round((qua + du) / T)); dt = n * T; du = clamp(qua + du - dt, -T, T); } dt /= 1000; // mỗi khung đi đúng bội số của một nhịp nên chuyển động không rung
    if (qua < 250 && !dangQuay && !document.hidden) { nhip += (qua - nhip) * .03; if (++dem2 > 100) { if (!cham30 && nhip > 23) { cham30 = true; dem2 = 0; nhip = 33; } else if (cham30 && nhip > 45 && !canh.muc) { canh.muc = 1; dem2 = 0; } } } // không bao giờ giảm độ nét
    if (!dangQuay) { gio += dt; canh.ve(gio); if (st.buoc === "nha" && !CUOM.mo && !canh.dien && !canh.cho && !nhe && gio > idleHen) moiBe(); }
  }
  let dangQuay = false; // bé hiện ở trang đầu: nằm trọn giữa dòng chữ và mép khung
  function moiBe() { datTam(); const ds = st.be.length ? st.be : BEMAU; if (ds.length) canh.banBe({ be: [ds[Math.floor(gio / 7) % ds.length]], idle: true, day: innerWidth >= 860 ? 0 : $("#to").offsetTop / ti }); idleHen = gio + 9; }
  function veCu() { const co = st.be.length > 0; $("#tiep").hidden = $("#dauCu").hidden = !co; $("#mau").classList.toggle("coCu", co); if (co) Be.veNhoDan($("#tiep canvas"), st.be[0], 1); }

  /* ---------- chuyển bước ---------- */
  function sang(b) { st.buoc = b; document.body.dataset.buoc = b; document.querySelectorAll("[data-tam]").forEach(e => { e.hidden = e.dataset.tam !== b; }); $("#boQua").hidden = b !== "xem"; if (b !== "xem") { canh.dem = null; if (!(canh.dien && canh.dien.xem && (b === "loi" || b === "sau"))) canh.dien = canh.cho = null; } if (b === "nha") { idleHen = gio + .3; veCu(); } if (b === "loi") veKhay(); datTam(); xemTruoc(); }
  function the(k) { document.querySelectorAll("[data-the]").forEach(e => e.setAttribute("aria-selected", e.dataset.the === k)); document.querySelectorAll("[data-o]").forEach(e => { e.hidden = e.dataset.o !== k; }); buocNay = k; veNutBuoc(); vuaChu(); veKeo(); xemTruoc(); }
  const vuaChu = () => { const e = $("#loi"); if (!e.offsetParent) return; e.style.height = "auto"; e.style.height = e.scrollHeight + 1 + "px"; }; // ô lời chúc cao vừa đúng câu
  const cuonVai = $(".cuon"), keoV = $(".keoVai"), veKeo = () => { const W = cuonVai.scrollWidth, w = cuonVai.clientWidth, i = keoV.firstElementChild; keoV.hidden = w > 0 && W <= w + 2; if (!w) return; i.style.width = w / W * 100 + "%"; i.style.left = cuonVai.scrollLeft / W * 100 + "%"; };
  cuonVai.addEventListener("scroll", veKeo, { passive: true }); { let nam = null; keoV.addEventListener("pointerdown", e => { keoV.setPointerCapture(e.pointerId); const r = keoV.getBoundingClientRect(), k = cuonVai.scrollWidth / r.width, x = (e.clientX - r.left) * k; if (x < cuonVai.scrollLeft || x > cuonVai.scrollLeft + cuonVai.clientWidth) cuonVai.scrollLeft = x - cuonVai.clientWidth / 2; nam = { x: e.clientX, s: cuonVai.scrollLeft, k }; }); keoV.addEventListener("pointermove", e => { if (nam) cuonVai.scrollLeft = nam.s + (e.clientX - nam.x) * nam.k; }); for (const s of ["pointerup", "pointercancel"]) keoV.addEventListener(s, () => { nam = null; }); }
  let buocNay = "be"; function veNutBuoc() { const cuoi = buocNay === "nen", d = $("#dot"), t = $("#tiepBuoc"); $("#haiNut").classList.toggle("mot", cuoi); t.hidden = cuoi; d.classList.toggle("nhat", !cuoi); d.dataset.i = cuoi ? "ban" : "banLuon"; t.dataset.i = buocNay === "be" ? "tiepBe" : "tiepChu"; d.textContent = T(d.dataset.i); t.textContent = T(t.dataset.i); } // nút đậm luôn là việc nên làm tiếp
  function luu() { try { localStorage.setItem(LUU, JSON.stringify({ be: st.be.map(Be.goiBe), ten: st.ten, loi: st.loi })); } catch (e) { } }
  function bao(s) { const b = $("#bao"); b.textContent = s; b.classList.add("hien"); clearTimeout(bao.t); bao.t = setTimeout(() => b.classList.remove("hien"), 3600); }

  const chonTep = () => { $("#tep").click(); Be.chuanBi().catch(() => { }); }; // tải sẵn bộ tách nền trong lúc khách còn đang chọn ảnh
  let khayCu = ""; function veKhay() {
    const k = $("#khay"), nay = TIENG.ma + st.be.map(s => s._so || (s._so = ++soBe)); if (nay !== khayCu) { khayCu = nay; k.textContent = "";
    st.be.forEach((s, i) => { const b = document.createElement("div"), c = document.createElement("canvas"), x = document.createElement("button"); b.className = "o"; Be.veNhoDan(c, s, 1); x.type = "button"; x.className = "bo"; x.textContent = "×"; x.setAttribute("aria-label", T("boBe", { n: i + 1 })); b.append(c, x); x.onclick = () => { st.be.splice(i, 1); luu(); if (st.be.length) { veKhay(); xemTruoc(); } else sang("nha"); }; k.append(b); });
    k.classList.toggle("nho", st.be.length > 3); if (st.be.length < 5) { const b = document.createElement("button"); b.type = "button"; b.className = "o them"; b.textContent = T("themBe"); b.onclick = chonTep; k.append(b); } }
    $("#ten").value = st.ten; $("#loi").value = st.loi; dem();
    document.querySelectorAll("[data-nhom]").forEach(e => e.setAttribute("aria-pressed", e.dataset.nhom === st.nhom));
  }
  const dem = () => { $("#dem").textContent = `${st.loi.length}/90`; vuaChu(); };
  function boc(nhom) { if (nhom) st.nhom = nhom; const ds = TIENG.loi(st.nhom).filter(l => l !== st.loi); st.loi = ds[Math.floor(Math.random() * ds.length)]; veKhay(); luu(); xemTruoc(); not(4 + Math.floor(Math.random() * 5)); }

  const ghep = () => { const l = st.loi.trim(), t = st.ten.trim(); return l && t ? `${l}\n- ${t} -` : l || t; };
  function ban(luc) {
    if (!st.be.length) return; nhanh(); moTieng(); document.activeElement && document.activeElement.blur(); sang("xem"); canh.phao = [];
    const d = canh.banBe({ be: st.be, chu: ghep(), luc, dem: !nhe, lam: e => { if (may) may.phao(e); }, xong: () => { setTimeout(() => { if (st.buoc === "xem" && canh.dien === d) sang("sau"); }, 2500); } });
  }
  canh.nghe = i => { not([4, 6, 9][i], 0, .2); }; // mỗi số một tiếng chuông

  $("#dot").onclick = () => ban(.9); $("#tiepBuoc").onclick = () => { moTieng(); not(6); the(buocNay === "be" ? "chu" : "nen"); };
  $("#boQua").onclick = () => { if (may) may.ngung(.8); canh.phao = []; sang("sau"); };
  document.querySelectorAll("[data-the]").forEach(b => { b.onclick = () => the(b.dataset.the); });

  /* ---------- chạm lên trời ---------- */
  let chamCuoi = -9; // chạm liên tục thì chỉ nhận thưa ra, để không dồn nhiều pháo cùng lúc
  $("#canh").addEventListener("pointerdown", e => { moTieng(); const x = e.clientX / ti, y = e.clientY / ti; if (canh.dem) return; canh.chamTay(x, y); not(Math.floor(x / canh.W * 9) + 4, 0, .08); if (gio - chamCuoi < .18 || canh.phao.length > 9) return; chamCuoi = gio; canh.banNho(x, Math.min(y, canh.ry - 40)).len = .5; not(Math.floor(x / canh.W * 9), .5, .13); not(Math.floor(x / canh.W * 9) + 2, .57, .09); });



  /* ---------- cắt ảnh: vòng tròn đứng yên, khách kéo và phóng tấm ảnh bên dưới ---------- */
  const cat = { anh: null, mask: null, k: null, ra: null, lan: 0, tron: false }, ca = $("#catAnh"), hop = $("#hopCat"), V = 720, VR = V * .43;
  const noiCat = s => { $("#catNoi").textContent = s; }, coNho = () => Math.min(cat.anh.width, cat.anh.height);
  const rMax = () => Math.max(cat.anh.width, cat.anh.height) * .62, rMin = () => coNho() * .07, sangNac = r => Math.log(rMax() / r) / Math.log(rMax() / rMin()) * 100, sangR = v => rMax() * Math.pow(rMin() / rMax(), v / 100);
  let tachRa = null, henNho = 0;
  /* bút: mặt nạ là một canvas cỡ bằng ảnh, tô thêm thì phủ kín, xoá bớt thì đục thủng. Lưu vài bước để hoàn tác */
  const but = { kieu: "doi", net: 0, cu: [], cuoi: null, cho: null }, caMoi = () => { const c = document.createElement("canvas"); c.width = cat.anh.width; c.height = cat.anh.height; return c; };
  const lamTach = () => { const c = tachRa || (tachRa = caMoi()), q = c.getContext("2d"); q.globalCompositeOperation = "copy"; q.drawImage(cat.anh, 0, 0); q.globalCompositeOperation = "destination-in"; q.drawImage(cat.mask, 0, 0, c.width, c.height); };
  const chep = m => { const c = caMoi(); c.getContext("2d").drawImage(m, 0, 0, c.width, c.height); return c; };
  function datBut(k) { but.kieu = k; but.cuoi = but.cho = null; ca.classList.toggle("but1", k !== "doi"); document.querySelectorAll("[data-but]").forEach(b => b.setAttribute("aria-pressed", b.dataset.but === k)); $("#butLui").disabled = !but.cu.length; }
  function chonBut(k) { if (!cat.anh || hop.classList.contains("ban")) return; if (k !== "doi") { if (!cat.mask) { cat.mask = caMoi(); const g = cat.mask.getContext("2d"); g.fillRect(0, 0, cat.mask.width, cat.mask.height); tachRa = null; lamTach(); } cat.tron = false; } datBut(k); noiCat(T(k === "doi" ? "catKeo" : k === "them" ? "noiThem" : "noiXoa")); veCat(); }
  const choAnh = e => { const b = ca.getBoundingClientRect(), s = tiAnh(); return [cat.k.x + (e.clientX - b.left - b.width / 2) * s, cat.k.y + (e.clientY - b.top - b.height / 2) * s, 13 * s]; };
  function batNet(e) { but.cu.push(cat.mask); if (but.cu.length > 8) but.cu.shift(); cat.mask = chep(cat.mask); but.cuoi = null; toNet(e); }
  function toNet(e) { const [x, y, r] = choAnh(e), [x0, y0] = but.cuoi || [x, y], g = cat.mask.getContext("2d"); g.globalCompositeOperation = but.kieu === "xoa" ? "destination-out" : "source-over"; g.lineCap = "round"; g.lineWidth = r * 2; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x + .01, y); g.stroke(); but.cuoi = [x, y]; but.cho = [x, y, r]; but.moi = true; but.net++; veSau(); }
  function luiNet() { if (!but.cu.length) return; cat.mask = but.cu.pop(); but.cuoi = but.cho = null; but.net++; but.moi = true; $("#butLui").disabled = !but.cu.length; veSau(); }
  function veCat() {
    if (!cat.anh) return; const g = ca.getContext("2d"), k = cat.k, z = VR / k.r, { width: w, height: h } = cat.anh, ve = a => g.drawImage(a, 0, 0, a.width, a.height, V / 2 - k.x * z, V / 2 - k.y * z, w * z, h * z), tach = cat.mask && !cat.tron, dangTo = but.kieu !== "doi"; if (but.moi && cat.mask) { but.moi = false; lamTach(); }
    if (ca.width !== V) ca.width = ca.height = V; g.globalAlpha = 1; g.fillStyle = "#e9e6e0"; g.fillRect(0, 0, V, V); g.globalAlpha = .38; ve(cat.anh); g.globalAlpha = 1;
    g.save(); g.beginPath(); g.arc(V / 2, V / 2, VR, 0, 7); g.clip(); if (tach) { g.fillStyle = "#fbfbfa"; g.fillRect(0, 0, V, V); g.globalAlpha = dangTo ? .38 : .16; ve(cat.anh); g.globalAlpha = 1; ve(tachRa); } else ve(cat.anh); g.restore();
    g.lineWidth = 7; g.strokeStyle = "#fff"; g.beginPath(); g.arc(V / 2, V / 2, VR, 0, 7); g.stroke(); g.lineWidth = 2; g.strokeStyle = "#3e2a21"; g.beginPath(); g.arc(V / 2, V / 2, VR + 4, 0, 7); g.stroke();
    if (but.cho) { const [x, y, r] = but.cho; g.lineWidth = 3; g.strokeStyle = but.kieu === "xoa" ? "#c90f1f" : "#2f8a5f"; g.beginPath(); g.arc(V / 2 + (x - k.x) * z, V / 2 + (y - k.y) * z, r * z, 0, 7); g.stroke(); }
    $("#catCo").value = sangNac(k.r); $("#catLay").setAttribute("aria-pressed", !cat.tron); $("#catTron").setAttribute("aria-pressed", cat.tron); clearTimeout(henNho); henNho = setTimeout(veNhoCat, 160);
  }
  function veNhoCat() { clearTimeout(henNho); if (!cat.anh || hop.classList.contains("ban")) return; const khoa = [cat.lan, but.net, cat.tron, cat.k.x, cat.k.y, cat.k.r].join(); if (cat.khoa === khoa) return; cat.khoa = khoa; cat.ra = Be.thanhPixel(cat.anh, cat.tron ? null : cat.mask, cat.k); const p = $("#catXem"); if (cat.ra) Be.veNhoDan(p, cat.ra, 5); else p.getContext("2d").clearRect(0, 0, 999, 999); $("#catXong").disabled = !cat.ra || hop.classList.contains("ban"); }
  let henVe = 0; const veSau = () => { if (!henVe) henVe = requestAnimationFrame(() => { henVe = 0; veCat(); }); };
  const phong = r => { cat.k.r = clamp(r, rMin(), rMax()); veSau(); };
  async function chayTach(x, y) {
    const lan = ++cat.lan; hop.classList.add("ban"); $("#catXong").disabled = true; noiCat(T("catTim")); but.cu = []; datBut("doi");
    await new Promise(r => setTimeout(r, 60));
    try { const r = await Be.tach(cat.anh, x, y); if (lan !== cat.lan) return; if (!r.khung) throw new Error("trống"); cat.mask = r.mask; cat.tron = false; cat.k = r.khung; cat.k.r = clamp(cat.k.r * 1.06, rMin(), rMax()); tachRa = null; lamTach(); noiCat(T("catKeo")); }
    catch (e) { console.warn("Tách nền:", e); if (lan !== cat.lan) return; cat.mask = null; cat.tron = true; noiCat(T("catHong")); }
    hop.classList.remove("ban"); veCat(); veNhoCat();
  }
  async function nhanAnh(f) {
    if (!f) return; let b; try { b = await createImageBitmap(f, { imageOrientation: "from-image" }); } catch (e) { bao(T("loiAnh")); return; }
    const z = Math.min(1, 760 / Math.max(b.width, b.height)), c = document.createElement("canvas"); c.width = Math.round(b.width * z); c.height = Math.round(b.height * z); c.getContext("2d", { willReadFrequently: true }).drawImage(b, 0, 0, c.width, c.height);
    Object.assign(cat, { anh: c, mask: null, ra: null, khoa: "", tron: false, k: { x: c.width / 2, y: c.height * .45, r: Math.min(c.width, c.height) * .42 } }); if (!hop.open) hop.showModal(); { const p = $("#catXem"); p.getContext("2d").clearRect(0, 0, 999, 999); } veCat(); chayTach();
  }
  // một ngón: kéo ảnh · hai ngón hoặc con lăn: phóng to · chạm nhẹ: chỉ đúng mặt bé
  const ngon = new Map(); let keo = null;
  const tiAnh = () => cat.k.r / VR * V / ca.getBoundingClientRect().width, moc = () => { const p = [...ngon.values()]; keo = p.length ? { x: p.reduce((a, e) => a + e[0], 0) / p.length, y: p.reduce((a, e) => a + e[1], 0) / p.length, d: p.length > 1 ? Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]) : 0, di: keo ? keo.di + (p.length > 1 ? 99 : 0) : 0 } : null; };
  ca.addEventListener("pointerdown", e => { if (hop.classList.contains("ban")) return; ngon.set(e.pointerId, [e.clientX, e.clientY]); try { ca.setPointerCapture(e.pointerId); } catch (x) { } moc(); if (but.kieu !== "doi") { if (ngon.size === 1) batNet(e); else if (but.cuoi) luiNet(); } }); // đặt ngón thứ hai xuống: bỏ nét vừa chấm, chuyển sang phóng và dời ảnh
  ca.addEventListener("pointermove", e => { if (!ngon.has(e.pointerId) || !keo) return; if (but.kieu !== "doi" && ngon.size === 1) { if (but.cuoi) { ngon.set(e.pointerId, [e.clientX, e.clientY]); toNet(e); } return; } ngon.set(e.pointerId, [e.clientX, e.clientY]); const c = keo, s = tiAnh(); moc(); keo.di = c.di + Math.hypot(keo.x - c.x, keo.y - c.y); if (keo.di < 6) { keo.x = c.x; keo.y = c.y; keo.di = Math.hypot(e.clientX - c.x, e.clientY - c.y); if (keo.di < 6) return; } cat.k.x = clamp(cat.k.x - (keo.x - c.x) * s, 0, cat.anh.width); cat.k.y = clamp(cat.k.y - (keo.y - c.y) * s, 0, cat.anh.height); if (c.d && keo.d) phong(cat.k.r * c.d / keo.d); veSau(); });
  const nhac1 = (e, huy) => { if (!ngon.has(e.pointerId)) return; if (but.kieu !== "doi") { ngon.delete(e.pointerId); but.cuoi = but.cho = null; $("#butLui").disabled = !but.cu.length; veSau(); moc(); return; } const cham = !huy && ngon.size === 1 && keo && keo.di < 6; ngon.delete(e.pointerId); if (cham) { const b = ca.getBoundingClientRect(), s = tiAnh(), x = (cat.k.x + (e.clientX - b.left - b.width / 2) * s) / cat.anh.width, y = (cat.k.y + (e.clientY - b.top - b.height / 2) * s) / cat.anh.height; if (x > 0 && x < 1 && y > 0 && y < 1) chayTach(x, y); } moc(); };
  ca.addEventListener("pointerup", e => nhac1(e)); ca.addEventListener("pointercancel", e => nhac1(e, true));
  ca.addEventListener("wheel", e => { e.preventDefault(); if (!hop.classList.contains("ban")) phong(cat.k.r * Math.exp(e.deltaY * .0012)); }, { passive: false });
  $("#catCo").addEventListener("input", e => phong(sangR(+e.target.value))); $("#catNho").onclick = () => phong(cat.k.r * 1.12); $("#catTo").onclick = () => phong(cat.k.r / 1.12);
  document.querySelectorAll("[data-but]").forEach(b => { b.onclick = () => chonBut(b.dataset.but); }); $("#butLui").onclick = luiNet;
  $("#catLay").onclick = () => { cat.tron = false; if (cat.mask) { veCat(); veNhoCat(); } else chayTach(); }; $("#catTron").onclick = () => { datBut("doi"); cat.tron = true; veCat(); veNhoCat(); };
  $("#catXong").onclick = () => { veNhoCat(); if (!cat.ra) return; st.be.push(cat.ra); st.be = st.be.slice(-5); hop.close(); st.qua = null; luu(); moTieng(); not(7); sang("loi"); the("be"); };
  $("#catHuy").onclick = () => hop.close(); hop.addEventListener("close", () => { if (hop.open) return; cat.lan++; cat.anh = null; cat.mask = tachRa = null; but.cu = []; datBut("doi"); ngon.clear(); keo = null; hop.classList.remove("ban"); });
  $("#tep").addEventListener("change", e => { nhanAnh(e.target.files[0]); e.target.value = ""; });
  addEventListener("dragover", e => e.preventDefault()); addEventListener("drop", e => { e.preventDefault(); if (st.be.length < 5) nhanAnh(e.dataTransfer.files[0]); });

  /* ---------- thiệp + video, bốn khung. Số đo theo ô 6 điểm ảnh, bề ngang luôn 180 ô = 1080.
     le: mép chừa hai bên cho chữ và mặt bé, đủ để điện thoại màn dài phóng kín khung 9:16 mà không cắt mất gì. logo, chan: tâm logo và dòng chân (điểm ảnh) ---------- */
  const KHUNGS = { doc: { cao: 320, le: 18, tren: 56, day: 262, logo: [206, 190], chan: [1640, 1682] }, bai: { cao: 225, le: 12, tren: 35, day: 206, logo: [92, 164], chan: [1296] }, vuong: { cao: 180, le: 12, tren: 32, day: 163, logo: [78, 146], chan: [1032] }, dai: { cao: 390, le: 13, tren: 69, day: 328, logo: [262, 210], chan: [2064, 2108] } };
  const LUUKHUNG = "intopaws-phao-hoa-khung"; let khungNay = "doc"; try { const k = localStorage.getItem(LUUKHUNG); if (KHUNGS[k]) khungNay = k; } catch (e) { }
  const datKhung = k => { khungNay = k; document.querySelectorAll("[data-khung]").forEach(b => b.setAttribute("aria-pressed", b.dataset.khung === k)); try { localStorage.setItem(LUUKHUNG, k); } catch (e) { } }; document.querySelectorAll("[data-khung]").forEach(b => { b.onclick = () => { datKhung(b.dataset.khung); not(6, 0, .1); }; }); datKhung(khungNay);
  const RW = 180, Z = 6, cao = () => KHUNGS[khungNay].cao, coKhung = () => ({ w: RW * Z, h: cao() * Z }); let anhLogo = null, logoXong; const logoSan = Promise.race([new Promise(ok => { logoXong = ok; }), new Promise(ok => setTimeout(ok, 1500))]);
  const khungVe = document.createElement("canvas"); // dùng chung cho thiệp và video
  function canhThiep(luc, dem = false) { if (khungVe._c) khungVe._c.huy(); const c = khungVe._c = new Canh(khungVe); const K = KHUNGS[khungNay]; Object.assign(c, { tren: K.tren, le: K.le, day: K.day, the: true }); c.datCo(RW, K.cao); c.ve(0); c.d0 = c.banBe({ be: st.be, chu: ghep(), luc, dem }); return c; }
  function dongDau(g, c) { const K = KHUNGS[khungNay]; g.imageSmoothingEnabled = false; g.drawImage(c.c, 0, 0, RW * Z, K.cao * Z); g.imageSmoothingEnabled = true;
    const sang = c.giay, L = anhLogo && (sang ? anhLogo.dam : anhLogo), [y, w] = K.logo, h = w * .58; g.save(); if (!sang) { g.shadowColor = "rgba(20,10,14,.55)"; g.shadowBlur = 12; } if (L && L.naturalWidth) g.drawImage(L, 540 - w / 2, y - h / 2, w, h); // logo và chữ in thẳng lên nền, nền tối thì dùng màu sáng
    g.fillStyle = sang ? "#3e2a21" : "#fbf6ec"; const A = "italic 500 38px Lora, serif", B = "500 23px 'Roboto Mono', monospace", t = T("chan"), u = "INTOPAWS.STORE";
    if (K.chan.length > 1) { g.textAlign = "center"; g.font = A; g.fillText(t, 540, K.chan[0]); g.font = B; g.fillText(u, 540, K.chan[1]); }
    else { g.textAlign = "left"; g.font = A; const a = g.measureText(t).width; g.font = B; const b = g.measureText(u).width, x = 540 - (a + 28 + b) / 2; g.fillText(u, x + a + 28, K.chan[0] - 2); g.font = A; g.fillText(t, x, K.chan[0]); } // khung thấp: gom chân vào một dòng
    g.restore();
  }
  const khungTo = () => { const c = document.createElement("canvas"); c.width = RW * Z; c.height = cao() * Z; return c; };
  // khi trang chạy trong khung của Claude thì tải file phải đi qua chức năng riêng của khung, và link quà chưa dùng được
  let taiVe = null; if (self.claude && claude.use) { claude.use("downloads").then(d => { taiVe = d; }).catch(() => { }); }
  let raUrl = null; function moXuat(el, blob, ten, loi) { const h = $("#hopXuat"), o = $("#xuatO"); o.textContent = ""; o.append(el); $("#xuatNoi").textContent = loi; const a = $("#xuatTai"), s = $("#xuatChia"); a.hidden = s.hidden = !blob; if (blob) { if (raUrl) URL.revokeObjectURL(raUrl); raUrl = URL.createObjectURL(blob); a.href = raUrl; a.download = ten; a.onclick = e => { if (!taiVe) return; e.preventDefault(); taiVe.save({ filename: ten, data: blob }).catch(x => { if (x.code !== "declined") bao(T("taiHong")); }); }; if (el.tagName !== "CANVAS") el.src = raUrl; const f = new File([blob], ten, { type: blob.type }); s.hidden = !(navigator.canShare && navigator.canShare({ files: [f] })); s.onclick = () => navigator.share({ files: [f] }).catch(() => { }); } if (!h.open) h.showModal(); }
  $("#thiep").onclick = async () => { await logoSan; const c = canhThiep(1), den = c.d0.dep; for (let t = 0; t < den; t += .1) c.t = t; c.ve(den); const k = khungTo(); dongDau(k.getContext("2d"), c); k.toBlob(b => { const i = new Image(); i.alt = T("tieuDe"); moXuat(i, b, "phao-hoa-cua-be.jpg", T("thiepXong", coKhung())); }, "image/jpeg", .86); };
  const DEM = nhe ? 0 : 2.1; // giây đếm 3, 2, 1 ở đầu video
  async function amVideo(d, dai) { // nhạc của video dựng riêng, không cần phát ra loa
    const O = self.OfflineAudioContext || self.webkitOfflineAudioContext, o = new O(2, Math.ceil(dai * 48000), 48000), n = new NhacCuom(o, o.destination); if (!st.tieng) n.ra.gain.value = 0; if (DEM) [4, 6, 9].forEach((k, i) => n.cham(k, i * .7 + .02, .2)); n.phao(d, DEM + .02); return o.startRendering();
  }
  let dangLam = false;
  $("#video").onclick = async () => {
    if (dangLam) return; dangLam = true; try { await logoSan; moTieng();
      const c = canhThiep(.8, DEM > 0), k = khungTo(), g = k.getContext("2d"), dai = DEM + c.d0.tr + 2, bia = DEM + c.d0.dep + .4, khung = t => { c.ve(t); dongDau(g, c); if (t >= bia && !anhBia) { anhBia = "-"; k.toBlob(b => { anhBia = b ? URL.createObjectURL(b) : "-"; }, "image/jpeg", .8); } }; let huy = false, anhBia = "";
      dangQuay = true; khung(0); moXuat(k, null, "", ""); const P = $("#xuatNoi"), td = document.createElement("span"), so = document.createElement("b"), vach = document.createElement("i"), giu = document.createElement("small"); td.className = "tienDo"; giu.textContent = T("giuTrang"); so.textContent = "0%"; td.append(T("dangLam"), so, vach, giu); P.append(td); $("#hopXuat").addEventListener("close", () => { huy = true; }, { once: true });
      const ra = (b, mp4) => { const v = document.createElement("video"); v.controls = v.loop = v.playsInline = true; if (anhBia.length > 1) v.poster = anhBia; moXuat(v, b, "phao-hoa-cua-be." + (mp4 ? "mp4" : "webm"), T(mp4 ? "mp4" : "webm", coKhung())); };
      const cau = await QUAY.duoc(k.width, k.height, 60, true); let b = null;
      if (cau) try { const am = await amVideo(c.d0, dai); b = await QUAY.lam({ cau, canvas: k, ve: khung, dai, am, huy: () => huy, tien: p => { so.textContent = Math.round(p * 100) + "%"; vach.style.setProperty("--p", p * 100 + "%"); } }); } catch (e) { console.warn("Dựng video:", e); }
      if (huy) return; if (b) { ra(b, true); return; }
      await quayThuong(k, dai, ra, () => huy); // máy không dựng được từng khung thì quay trực tiếp như trước
    } finally { dangQuay = false; dangLam = false; }
  };
  async function quayThuong(k, dai, ra, huy) {
    if (!self.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) { $("#hopXuat").close(); bao(T("khongQuay")); return; }
    const c = canhThiep(.8, DEM > 0), g = k.getContext("2d"), luong = k.captureStream(30); if (thu) thu.stream.getAudioTracks().forEach(a => luong.addTrack(a)); $("#xuatNoi").textContent = T("dangQuay", { n: Math.ceil(dai) });
    const mt = ["video/mp4;codecs=avc1.640028,mp4a.40.2", "video/mp4", "video/webm;codecs=vp9,opus", "video/webm"].find(m => MediaRecorder.isTypeSupported(m)), r = new MediaRecorder(luong, { mimeType: mt, videoBitsPerSecond: 3.5e6, audioBitsPerSecond: 96e3 }), ds = [], xong = new Promise(x => { r.onstop = x; }); r.ondataavailable = e => e.data.size && ds.push(e.data);
    c.ve(0); dongDau(g, c); r.start(500); if (may) { if (DEM) [4, 6, 9].forEach((n, i) => not(n, i * .7, .2)); may.phao(c.d0, DEM); } const t0 = performance.now(); let k0 = -1;
    (function f() { if (r.state === "inactive") return; const t = (performance.now() - t0) / 1000, so = Math.floor(t * 30 + .2); if (huy() || t > dai) { r.stop(); return; } if (so !== k0) { k0 = so; c.ve(t); dongDau(g, c); } requestAnimationFrame(f); })();
    await xong; luong.getVideoTracks()[0].stop(); if (huy()) { if (may) may.ngung(.3); return; } ra(new Blob(ds, { type: mt.split(";")[0] }), mt.includes("mp4"));
  }
  $("#xuatDong").onclick = () => { $("#hopXuat").close(); document.querySelectorAll("#xuatO video").forEach(v => v.pause()); };

  /* ---------- gửi link: cả bé lẫn lời chúc nằm trong link ---------- */
  $("#link").onclick = async () => { if (self.claude && claude.use) { bao(T("linkSau")); return; } const u = location.href.split("#")[0] + "#qua=" + [st.be.map(Be.goiBe).join("~"), Be.goiChu(st.ten), Be.goiChu(st.loi)].join(".") + (self.CUOM ? CUOM.duoi() : ""); if (navigator.share && matchMedia("(pointer: coarse)").matches) try { await navigator.share({ title: T("tieuDe"), text: T("linkLoi"), url: u }); return; } catch (e) { if (e.name === "AbortError") return; } try { await navigator.clipboard.writeText(u); bao(T("chep")); } catch (e) { $("#linkTay").hidden = false; $("#linkTay").value = u; $("#linkTay").select(); bao(T("chepTay")); } };
  function docLink() { const m = location.hash.match(/^#qua=([\w~-]+)\.([\w-]*)\.([\w-]*)((?:\.[nmcbs]=\w+)*)$/); if (!m) return false; try { if (m[4]) CUOM.doc(m[4]); const be = m[1].split("~").slice(0, 5).map(Be.moBe); st.qua = { be, ten: Be.moChu(m[2]).slice(0, 14), loi: Be.moChu(m[3]).slice(0, 90) }; return true; } catch (e) { return false; } }

  /* ---------- nút còn lại ---------- */
  document.querySelectorAll("[data-chon]").forEach(b => { b.onclick = chonTep; });
  document.querySelectorAll("[data-nhom]").forEach(b => { b.onclick = () => { moTieng(); boc(b.dataset.nhom); }; });
  $("#boc").onclick = () => { moTieng(); boc(); };
  $("#ten").oninput = e => { st.ten = e.target.value.slice(0, 14); luu(); xemSau(); }; $("#loi").oninput = e => { st.loi = e.target.value.replace(/\n/g, " ").slice(0, 90); dem(); luu(); xemSau(); };
  $("#lai").onclick = () => ban(1); $("#sua").onclick = () => { sang("loi"); the("chu"); }; $("#ve").onclick = () => sang("nha");
  $("#tieng").onclick = e => { st.tieng = !st.tieng; moTieng(); if (may) may.tieng(st.tieng); e.currentTarget.setAttribute("aria-pressed", st.tieng); chuNhac(); not(4); };
  $("#moQua").onclick = () => { Object.assign(st, { be: st.qua.be, ten: st.qua.ten, loi: st.qua.loi }); ban(1); };
  $("#minh").onclick = () => { st.be = []; st.ten = ""; sang("nha"); chonTep(); };
  BEMAU = BEMAU.map(Be.moBe); BEMAU.forEach((s, i) => { const b = document.createElement("button"), c = document.createElement("canvas"); b.type = "button"; b.className = "o"; b.setAttribute("aria-label", T("beMau", { n: i + 1 })); Be.veNhoDan(c, s, 1); b.append(c); b.onclick = () => { moTieng(); st.be = [s]; sang("loi"); the("be"); }; $("#mau").append(b); });

  /* ---------- tiếng Việt, tiếng Anh ---------- */
  const chuNhac = () => { $("#tieng span").textContent = T(st.tieng ? "nhacBat" : "nhacTat"); };
  function doiTieng() { TIENG.ve(); chuNhac(); st.loi = TIENG.doiLoi(st.loi); $("#doiTieng").textContent = T("doiTieng"); $("#doiTieng").setAttribute("aria-label", T("doiTiengA")); veKhay(); datTam(); xemTruoc(); }
  $("#doiTieng").onclick = () => TIENG.dat(TIENG.ma === "vi" ? "en" : "vi") || doiTieng();

  /* ---------- cách chơi, về intoPaws ---------- */
  document.querySelectorAll("[data-mo]").forEach(b => { b.onclick = () => { if (b.dataset.mo === "#hopHuong" && !veHuong.roi) { veHuong.roi = true; veHuong(); } $(b.dataset.mo).showModal(); }; }); document.querySelectorAll("[data-dong]").forEach(b => { b.onclick = () => b.closest("dialog").close(); });
  document.querySelectorAll("#hopHuong, #hopShop").forEach(d => d.addEventListener("click", e => { if (e.target === d) d.close(); }));
  function veHuong() { // hình minh hoạ vẽ bằng chính hạt và vải của trang
    const c = n => { const e = $("#hd" + n); e.width = e.height = 240; return e.getContext("2d"); }; { const e = document.createElement("canvas"); Be.veNho(e, BEMAU[1] || BEMAU[0], 1); c(2).drawImage(e, 14, 14, 212, 212); }
    { const g = c(3); ["gam", "caro", "linen"].forEach((m, i) => { const v = VAI.dung(m, 130, 150, 2.6); g.save(); g.translate(120, 214); g.rotate((i - 1) * .42); g.shadowColor = "rgba(50,30,30,.35)"; g.shadowBlur = 10; g.shadowOffsetY = 5; g.drawImage(v, -58, -188, 116, 136); g.restore(); }); }
    { const g = c(4), K = CUOM.KIEU, ch = (k, m, x, y, s) => { const e = CUOM.charm(k, m, s, .3); g.globalAlpha = 1; CUOM.dan(g, e, x - e.width / 2, y - e.height / 2); }; ch(K.SAO5, "#ffd05a", 120, 112, 118); ch(K.TIMC, "#ff7f9a", 42, 190, 42); ch(K.PHALE, "#9fdcff", 204, 186, 40); ch(K.HOA, "#ff9cc6", 200, 40, 42); NANG.loe(g, 62, 48, 90, 1); }
  }

  /* ô chúc ở lại đủ lâu để đọc, và tới khi hạt đã chuẩn bị xong, rồi trang mới hiện ra */
  const luc0 = performance.now(); let lucMo = 0; function moTrang() {
    const t = performance.now(), dv = !nhe && st.buoc === "nha", lai = () => setTimeout(moTrang, 50);
    if (CUOM.mo) { if (dv && !canh.cho) moiBe(); if ((CUOM.conViec || canh.cho && !canh.cho.tap) && t < luc0 + 20000) return lai(); CUOM.mo = false; lucMo = t; return lai(); } // 1. chuẩn bị cho xong hết, bao lâu cũng đợi
    const d = canh.dien; if (dv && t < lucMo + 4000 && !(d && canh.t - d.t0 > d.mat[0].tb + .1) || t < 2600) return lai(); // 2. kim bay lên ngay phía sau lời chúc, bé vừa bung thì lời chúc mới mờ đi
    document.body.classList.add("xong"); setTimeout(() => $("#chao").remove(), 900); }
  function dinhDa() { // [loại, màu, ngang %, dọc %, lệch x, lệch y, cỡ]: bám mép khung nên khung cao thấp gì cũng đúng chỗ
    const K = CUOM.KIEU, o = $("#da"); [[K.SAO5, "#ffd05a", 0, 0, 3, 6, 27], [K.KIM, "#ff9ec4", 0, 0, 27, 0, 15], [K.NGOCTRAI, "#fff1f6", 0, 0, 0, 29, 11], [K.HOA, "#ff9cc6", 100, 0, -4, 3, 26], [K.PHALE, "#9fdcff", 100, 0, -29, -1, 15], [K.KIM, "#bfe9ff", 100, 0, 0, 27, 12], [K.TIMC, "#ff7f9a", 0, 58, 0, 0, 17], [K.KIM, "#ffc02e", 100, 46, 0, 0, 14], [K.PHALE, "#d6bcff", 0, 100, 3, -4, 21], [K.NGOCTRAI, "#ffe9c4", 0, 100, 24, 0, 11], [K.SAO5, "#a9f0e2", 100, 100, -4, -3, 24], [K.TIMC, "#ffb39a", 100, 100, -28, 0, 14], [K.KIM, "#ff9ec4", 100, 100, 0, -27, 11]].forEach(([k, m, x, y, dx, dy, s], i) => {
      const e = CUOM.charm(k, m, s * 3, i * 1.3), b = document.createElement("span"), c = document.createElement("canvas"); c.width = e.width; c.height = e.height; CUOM.dan(c.getContext("2d"), e, 0, 0); Object.assign(b.style, { left: `calc(${x}% + ${dx}px)`, top: `calc(${y}% + ${dy}px)`, width: s * 2 + "px", height: s * 2 + "px" }); b.style.setProperty("--t", -i * 1.27 + "s"); b.append(c); o.append(b); });
  }
  dinhDa();

  const gt = new Date(2027, 1, 6), con = Math.ceil((gt - new Date()) / 864e5);
  { const i = new Image(), s = new XMLSerializer().serializeToString($("#logo")).replace(/currentColor/g, "#f5f5f4"); i.onload = () => { anhLogo = i; i.dam.decode().then(logoXong, logoXong); }; if (self.CUOM) { i.dam = new Image(); i.dam.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(s.replace(/#f5f5f4/g, "#3e2a21")); } i.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(s); }
  const coQua = docLink();
  if (!coQua) try { const d = JSON.parse(localStorage.getItem(LUU)); if (d && d.be.length) Object.assign(st, { be: d.be.map(Be.moBe), ten: String(d.ten || ""), loi: String(d.loi || st.loi) }); } catch (e) { }
  $("#tiep").onclick = () => { sang("loi"); the("chu"); };
  const veTit = () => CUOM.tieuDe($("#tit"), TIENG.ma); new MutationObserver(veTit).observe($("#mo h1 span"), { childList: true }); addEventListener("resize", veTit); veTit();
  sang(coQua ? "qua" : "nha"); coLai(); addEventListener("resize", coLai);
  { const R = document.documentElement.style; R.setProperty("--bang", `url("${GIAYDAN.bang}")`); R.setProperty("--trang", `url("${NENTHEU.find(n => n.m === "giay").src}")`); } doiTieng();
  Promise.race([Promise.all([document.fonts.load("400 17px Handjet", "Chúc mừng năm mới ở đủ"), document.fonts.load("500 30px 'Roboto Mono'"), document.fonts.load("italic 500 42px Lora", "Tết"), document.fonts.load("600 42px Lora", "Chúc mừng năm mới"), document.fonts.load("400 42px 'Meow Script'", "Đinh Mùi")]), new Promise(r => setTimeout(r, 2500))]).finally(() => { datTam(); requestAnimationFrame(vong); moTrang(); });
  self.PHAOHOA = { st, canh, ban, sang, the, xemTruoc, nhanAnh, cat };
})();
