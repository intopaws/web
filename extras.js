/* ============================================================
   intoPaws Studio — PHẦN THÊM (nạp SAU app.js)
   1. Dải "ảnh thật khách gửi" dưới nút Thêm vào giỏ
      (<div class="proof-row" data-fb="1,5,9" data-name="…">, ảnh ở images/feedback/fb-<số>.webp)
   2. Video: bấm vào khung mới tải video (đỡ tốn mạng), chỉ 1 video chạy một lúc
   ============================================================ */
(function () {
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---- 1. ảnh feedback ---- */
  $$(".proof-row").forEach(function (row) {
    var nums = (row.dataset.fb || "").split(",").map(function (n) { return n.trim(); }).filter(Boolean);
    var big = nums.map(function (n) { return "images/feedback/fb-" + n + ".webp"; });
    var name = row.dataset.name || "Ảnh khách gửi";
    // lưới 4 cột đều nhau, tối đa 2 hàng; ô cuối hiện "+N" nếu còn ảnh
    var MAX = 8, shown = big.slice(0, MAX), more = big.length - MAX;
    row.style.setProperty("--n", Math.min(shown.length, MAX));
    row.innerHTML = shown.map(function (src, i) {
      var plus = (more > 0 && i === MAX - 1) ? '<span class="proof-more">+' + (more + 1) + '</span>' : "";
      return '<button type="button" class="proof-ph" data-i="' + i + '" aria-label="Xem ảnh khách gửi ' + (i + 1) + '">' +
        '<img src="' + src + '" alt="" loading="lazy" decoding="async">' + plus + '</button>';
    }).join("");
    row.addEventListener("click", function (e) {
      var b = e.target.closest(".proof-ph"); if (!b) return;
      if (window.ipLightbox) window.ipLightbox(big, +b.dataset.i, name);
      if (window.ipTrack) window.ipTrack("xem-anh-feedback", "Xem ảnh feedback");
    });
  });

  /* ---- 2. video ---- */
  $$("video.vid").forEach(function (v) {
    v.addEventListener("play", function () {
      $$("video.vid").forEach(function (o) { if (o !== v) o.pause(); });
      if (!v._counted && window.ipTrack) { v._counted = true; window.ipTrack("xem-video-" + (v.dataset.name || "video"), "Xem video: " + (v.dataset.title || "")); }
    });
  });
})();
