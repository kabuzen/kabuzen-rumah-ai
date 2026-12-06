/* Kabuzen Rumah AI · jendela pembayaran (transfer BCA → nomor HP → bukti via WhatsApp).
   Dipakai oleh beranda, halaman produk, dan halaman lain yang memuat skrip ini.

   Cara pakai: beri tombol/tautan beli atribut
     data-bayar="aplikasi “Kasir UMKM”"   (nama produk seperti yang ditulis di pesan)
     data-harga="Rp 99.000"                (teks harga yang tertera; boleh "Rp 199.000 · Institusi Rp 3,5 jt/tahun")
     data-harga-idr="99000"                (opsional: angka cadangan bila teks harga tidak terbaca)
   Klik pada elemen itu membuka jendela pembayaran. href-nya tetap dipakai bila skrip gagal dimuat.
   Halaman yang dibuka dengan #beli langsung membuka jendela untuk tombol [data-bayar] pertama.

   Data rekening ada di PAY di bawah. Untuk QRIS, simpan gambar QR di /img/site/qris.webp
   lalu isi PAY.qris = "/img/site/qris.webp". */
(function () {
  "use strict";
  var PAY = {
    bank: "BCA",
    rek: "2710738699",
    an: "Mustikasari Damajanti",
    wa: "628118102019",
    waLabel: "0811 810 2019",
    qris: ""
  };

  var fmt = function (n) { return "Rp" + Number(n).toLocaleString("id-ID"); };

  /* "Rp 199.000 · Institusi Rp 3,5 jt/tahun" → [{l:"Individu",n:199000},{l:"Institusi (per tahun)",n:3500000}] */
  function options(text, fallback) {
    var out = [];
    String(text || "").split("·").forEach(function (seg) {
      var m = seg.match(/Rp\s*([\d.,]+)\s*(jt|juta)?/i);
      if (!m) return;
      var n = m[2] ? Math.round(parseFloat(m[1].replace(/\./g, "").replace(",", ".")) * 1e6) : parseInt(m[1].replace(/\D/g, ""), 10);
      if (!n) return;
      var per = /\/\s*tahun/i.test(seg) ? ", per tahun" : "";
      var l = seg.replace(m[0], "").replace(/\/\s*tahun/i, "").replace(/\s+/g, " ").trim();
      out.push({ l: (l ? l.charAt(0).toUpperCase() + l.slice(1) : "") + per, n: n });
    });
    if (!out.length && +fallback) out.push({ l: "", n: +fallback });
    if (out.length > 1 && !out[0].l) out[0].l = "Individu";
    return out;
  }

  var CSS =
    "#kzb{position:fixed;inset:0;z-index:2147483640;background:rgba(6,4,30,.72);display:grid;place-items:center;padding:14px;overflow:auto;font:15px/1.5 'Plus Jakarta Sans',system-ui,-apple-system,'Segoe UI',Roboto,sans-serif}" +
    "#kzb[hidden]{display:none}" +
    "#kzb .bx{position:relative;background:#130C3E;color:#EEEFFF;border:1px solid rgba(150,140,255,.22);border-top:5px solid #FFD233;border-radius:18px;max-width:440px;width:100%;padding:22px 22px 20px;box-shadow:0 30px 80px rgba(0,0,0,.55)}" +
    "#kzb .x{position:absolute;right:10px;top:8px;background:none;border:0;color:#A7A3D4;font-size:26px;line-height:1;cursor:pointer;padding:6px}" +
    "#kzb .k{font:600 11px 'JetBrains Mono',ui-monospace,monospace;letter-spacing:.16em;text-transform:uppercase;color:#FFD233}" +
    "#kzb h2{font:800 19px/1.25 'Unbounded','Arial Black',system-ui,sans-serif;margin:6px 30px 4px 0}" +
    "#kzb .amt{font-weight:800;font-size:22px;color:#FFD233;margin:2px 0 10px}" +
    "#kzb .opt{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 12px}" +
    "#kzb .opt button{font-family:inherit;font-weight:700;font-size:13px;line-height:1.25;background:#0A0624;color:#EEEFFF;border:1.5px solid rgba(150,140,255,.25);border-radius:12px;padding:8px 12px;cursor:pointer;text-align:left}" +
    "#kzb .opt button small{display:block;font-weight:500;color:#A7A3D4}" +
    "#kzb .opt button[aria-pressed=true]{border-color:#FFD233;box-shadow:inset 0 0 0 1px #FFD233}" +
    "#kzb ol{margin:0;padding:0;list-style:none;counter-reset:s}" +
    "#kzb li{counter-increment:s;position:relative;padding:0 0 14px 38px}" +
    "#kzb li:before{content:counter(s);position:absolute;left:0;top:0;width:26px;height:26px;border-radius:50%;background:#FFD233;color:#1A1040;font-weight:800;display:grid;place-items:center;font-size:14px}" +
    "#kzb li>b{display:block;margin-bottom:6px}" +
    "#kzb .acct{display:flex;align-items:center;gap:10px;justify-content:space-between;background:#0A0624;border:1px dashed rgba(255,210,51,.5);border-radius:12px;padding:10px 12px}" +
    "#kzb .acct small{display:block;color:#A7A3D4;font-size:12px}#kzb .acct strong{font:700 19px 'JetBrains Mono',ui-monospace,monospace;letter-spacing:.04em}" +
    "#kzb .cp{font-family:inherit;font-weight:700;font-size:13px;background:#1B1257;color:#55EEFF;border:1px solid rgba(85,238,255,.4);border-radius:999px;padding:7px 12px;cursor:pointer;white-space:nowrap}" +
    "#kzb .qr{margin:10px 0 0;text-align:center}#kzb .qr img{width:200px;max-width:100%;background:#fff;border-radius:10px;padding:8px;margin:0 auto}" +
    "#kzb .n{color:#A7A3D4;font-size:13px;margin:6px 0 0}" +
    "#kzb input{width:100%;box-sizing:border-box;padding:12px 14px;border-radius:12px;border:1.5px solid rgba(150,140,255,.3);background:#0A0624;color:#EEEFFF;font-family:inherit;font-size:16px}" +
    "#kzb input:focus{outline:2px solid #FFD233;border-color:transparent}" +
    "#kzb .err{color:#ff9a8a;font-size:13px;min-height:1em;margin-top:6px}" +
    "#kzb .go{display:flex;justify-content:center;align-items:center;gap:8px;width:100%;box-sizing:border-box;margin-top:8px;background:#25D366;color:#06301A;font-family:inherit;font-weight:800;font-size:15px;line-height:1;text-decoration:none;padding:14px 18px;border-radius:999px}" +
    "#kzb .qi{margin-top:10px;background:#0A0624;border:1px solid rgba(150,140,255,.22);border-radius:12px;padding:12px;text-align:center}" +
    "#kzb .qi[hidden]{display:none}#kzb .qi canvas{width:168px;height:168px;background:#fff;border-radius:8px;padding:12px;image-rendering:pixelated}" +
    "#kzb .qi .n{text-align:left}#kzb .qi .cp{margin-top:8px}" +
    "#kzb .ft{color:#A7A3D4;font-size:12.5px;margin:4px 0 0;text-align:center}";

  var root, cur = { name: "", opts: [], i: 0 };

  function el(id) { return root.querySelector(id); }

  function build() {
    if (root) return;
    var st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st);
    root = document.createElement("div");
    root.id = "kzb"; root.hidden = true;
    root.setAttribute("role", "dialog"); root.setAttribute("aria-modal", "true"); root.setAttribute("aria-labelledby", "kzb-t");
    root.innerHTML =
      '<div class="bx"><button type="button" class="x" aria-label="Tutup">×</button>' +
      '<div class="k">Pembayaran</div><h2 id="kzb-t"></h2><div class="opt" id="kzb-opt"></div><div class="amt" id="kzb-amt"></div>' +
      '<ol>' +
      '<li><b>Transfer ke rekening ini</b>' +
      '<div class="acct"><div><small>Bank ' + PAY.bank + '</small><strong>' + PAY.rek + '</strong><small>a.n. ' + PAY.an + '</small></div><button type="button" class="cp" data-cp="rek">Salin</button></div>' +
      (PAY.qris ? '<div class="qr"><img src="' + PAY.qris + '" alt="Kode QRIS pembayaran"><p class="n">Atau pindai QRIS ini dari aplikasi bank atau dompet digital.</p></div>' : "") +
      '<p class="n">Transfer tepat <b id="kzb-amt2"></b>. <button type="button" class="cp" data-cp="amt" style="padding:3px 9px;font-size:12px">Salin nominal</button></p></li>' +
      '<li><b>Tulis nomor HP-mu</b><input id="kzb-hp" type="tel" inputmode="tel" autocomplete="tel" placeholder="Contoh: 0812 3456 7890"><div class="err" id="kzb-err" aria-live="polite"></div>' +
      '<div class="qi" id="kzb-qi"><canvas id="kzb-qc" width="168" height="168" role="img" aria-label="Kode QR keterangan pembayaran"></canvas>' +
      '<p class="n">Pindai kode QR ini dengan kamera HP untuk membuka WhatsApp ' + PAY.waLabel + ' dengan pesan terisi: produk, harga, rekening ' + PAY.bank + ', dan nomor HP-mu (terisi setelah kamu menulisnya). Simpan sebagai catatan pembayaran.</p>' +
      '<button type="button" class="cp" id="kzb-dl">Simpan kode QR</button></div></li>' +
      '<li><b>Kirim bukti transfer</b><p class="n" style="margin-top:0">WhatsApp terbuka dengan pesan terisi. Lampirkan tangkapan layar bukti transfer, lalu kirim ke ' + PAY.waLabel + '.</p>' +
      '<a class="go" id="kzb-go" target="_blank" rel="noopener">Kirim bukti via WhatsApp</a></li>' +
      '</ol><p class="ft">Tim KABUZEN memeriksa pembayaran dan mengirim produk lewat WhatsApp.</p></div>';
    document.body.appendChild(root);
    root.addEventListener("click", function (e) { if (e.target === root || e.target.closest(".x")) close(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !root.hidden) close(); });
    el("#kzb-hp").addEventListener("input", function () { el("#kzb-err").textContent = ""; link(); });
    el("#kzb-dl").addEventListener("click", function () { save(ctx()); });
    el("#kzb-go").addEventListener("click", function (e) {
      if (el("#kzb-hp").value.replace(/\D/g, "").length < 9) {
        e.preventDefault(); el("#kzb-err").textContent = "Tulis nomor HP-mu dulu, supaya kami bisa membalas."; el("#kzb-hp").focus();
      }
    });
    root.querySelectorAll("[data-cp]").forEach(function (b) {
      b.addEventListener("click", function () {
        var o = cur.opts[cur.i], t = b.dataset.cp === "rek" ? PAY.rek : String(o ? o.n : "");
        var done = function (ok) { var old = b.dataset.old || b.textContent; b.dataset.old = old; b.textContent = ok ? "Tersalin ✓" : "Salin manual"; setTimeout(function () { b.textContent = old; }, 1800); };
        if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { done(true); }, function () { done(false); }); else done(false);
      });
    });
  }

  /* Pesan WhatsApp yang sama dipakai tombol "Kirim bukti" dan kode QR (format sama dengan portal Kota Rezeki).
     ctx = {name, o: {l, n}, hp} */
  function prod(c) {
    var n = c.name.replace(/[“”"]/g, "");
    return n.charAt(0).toUpperCase() + n.slice(1) + (c.o && c.o.l ? " (" + c.o.l + ")" : "");
  }
  function lines(c) {
    return [
      "Produk: " + prod(c),
      "Harga: " + (c.o && c.o.n ? fmt(c.o.n) : "sesuai harga tertera"),
      "Sudah transfer ke: " + PAY.bank + " " + PAY.rek + " a.n. " + PAY.an,
      "No. HP pembeli: " + (c.hp || "")
    ];
  }
  function waUrl(c) {
    var msg = "Halo KABUZEN, saya ingin membeli:\n" + lines(c).join("\n") + "\n(Bukti transfer saya lampirkan)";
    return "https://wa.me/" + PAY.wa + "?text=" + encodeURIComponent(msg);
  }
  function ctx() { return { name: cur.name, o: cur.opts[cur.i] || { l: "", n: 0 }, hp: el("#kzb-hp").value.trim() }; }
  function link() {
    el("#kzb-go").href = waUrl(ctx());
    draw(el("#kzb-qc"), ctx(), 168);
  }

  /* ---- kode QR (dibuat di browser dengan assets/qrcode.js, tanpa layanan luar; dimuat saat dibutuhkan) ---- */
  var qrLib = null, qrQueue = [];
  function lib(cb) {
    if (qrLib) return cb(qrLib);
    qrQueue.push(cb);
    if (qrQueue.length > 1) return;
    var done = function () {
      if (!window.qrcode) return;
      qrLib = window.qrcode; qrLib.stringToBytes = qrLib.stringToBytesFuncs["UTF-8"];
      var q = qrQueue; qrQueue = []; q.forEach(function (f) { f(qrLib); });
    };
    if (window.qrcode) return done();
    var sc = document.createElement("script");
    sc.src = "/assets/qrcode.js"; sc.onload = done; sc.onerror = function () { qrQueue = []; };
    document.head.appendChild(sc);
  }
  function matrix(c) {
    var q = qrLib(0, "M");
    q.addData(waUrl(c), "Byte");
    q.make();
    return q;
  }
  function draw(cv, c, px) {
    if (!cv) return;
    lib(function () {
      var q = matrix(c), n = q.getModuleCount(), s = Math.max(2, Math.floor(px / n));
      cv.width = cv.height = n * s;
      var g = cv.getContext("2d");
      g.fillStyle = "#fff"; g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = "#0A0624";
      for (var r = 0; r < n; r++) for (var k = 0; k < n; k++) if (q.isDark(r, k)) g.fillRect(k * s, r * s, s, s);
    });
  }
  function save(c) {
    lib(function () {
      var q = matrix(c), n = q.getModuleCount(), s = 8, pad = 32, W = 720, lh = 30, top = 96, qs = n * s;
      var cv = document.createElement("canvas"), g = cv.getContext("2d");
      var font = "20px system-ui,sans-serif", rows = [];
      g.font = font;
      var info = lines(c);
      if (!c.hp) info.pop();
      info.concat(["Hubungi (WhatsApp): " + PAY.waLabel, "Pindai kode QR untuk membuka WhatsApp dengan pesan terisi."]).forEach(function (t) {
        var words = t.split(" "), line = "";
        words.forEach(function (w) {
          var tryL = line ? line + " " + w : w;
          if (line && g.measureText(tryL).width > W - pad * 2) { rows.push(line); line = "   " + w; } else line = tryL;
        });
        rows.push(line);
      });
      cv.width = W; cv.height = top + qs + 40 + rows.length * lh + 36;
      g.fillStyle = "#fff"; g.fillRect(0, 0, cv.width, cv.height);
      g.fillStyle = "#130C3E"; g.fillRect(0, 0, W, 72);
      g.fillStyle = "#FFD233"; g.font = "bold 26px system-ui,sans-serif"; g.textBaseline = "middle";
      g.fillText("KABUZEN Rumah AI · Pembayaran", pad, 36);
      var x0 = (W - qs) / 2;
      g.fillStyle = "#0A0624";
      for (var r = 0; r < n; r++) for (var k = 0; k < n; k++) if (q.isDark(r, k)) g.fillRect(x0 + k * s, top + r * s, s, s);
      g.fillStyle = "#1A1640"; g.font = font; g.textBaseline = "top";
      rows.forEach(function (t, i) { g.fillText(t, pad, top + qs + 40 + i * lh); });
      var name = "pembayaran-kabuzen-" + c.name.replace(/[^a-z0-9]+/gi, "-").toLowerCase().slice(0, 40).replace(/^-+|-+$/g, "") + ".png";
      var go = function (url) {
        var a = document.createElement("a"); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
      };
      if (cv.toBlob) cv.toBlob(function (b) { var u = URL.createObjectURL(b); go(u); setTimeout(function () { URL.revokeObjectURL(u); }, 4000); }, "image/png");
      else go(cv.toDataURL("image/png"));
    });
  }

  /* ---- kartu kode QR di halaman produk: <div data-bayar-qr="aplikasi “X”" data-harga="Rp 99.000" data-harga-idr="99000"></div> ---- */
  var CARD_CSS =
    ".kzq{display:flex;gap:18px;align-items:center;flex-wrap:wrap;margin-top:18px;background:#130C3E;border:1px solid rgba(150,140,255,.22);border-left:4px solid #25D366;border-radius:16px;padding:16px;color:#EEEFFF;font-size:14px;line-height:1.5;max-width:560px}" +
    ".kzq canvas{width:150px;height:150px;background:#fff;border-radius:10px;padding:10px;image-rendering:pixelated;flex:none}" +
    ".kzq .t{flex:1 1 220px;min-width:0}.kzq b{display:block;font-size:15px;margin-bottom:4px}.kzq p{margin:0 0 6px;color:#A7A3D4}" +
    ".kzq .rk{font-family:'JetBrains Mono',ui-monospace,monospace;color:#EEEFFF}" +
    ".kzq .os{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 8px}.kzq .os button{font-family:inherit;font-size:12px;font-weight:700;background:#0A0624;color:#EEEFFF;border:1px solid rgba(150,140,255,.3);border-radius:999px;padding:4px 10px;cursor:pointer}.kzq .os button[aria-pressed=true]{border-color:#FFD233;color:#FFD233}" +
    ".kzq .sv{font-family:inherit;font-weight:700;font-size:13px;background:#1B1257;color:#55EEFF;border:1px solid rgba(85,238,255,.4);border-radius:999px;padding:7px 12px;cursor:pointer}";
  function cards() {
    var list = document.querySelectorAll("[data-bayar-qr]:not([data-kzq])");
    if (!list.length) return;
    if (!document.getElementById("kzq-css")) { var st = document.createElement("style"); st.id = "kzq-css"; st.textContent = CARD_CSS; document.head.appendChild(st); }
    list.forEach(function (box) {
      box.setAttribute("data-kzq", "1");
      var opts = options(box.dataset.harga, box.dataset.hargaIdr);
      if (!opts.length) return;
      var c = { name: box.dataset.bayarQr, o: opts[0], hp: "" };
      box.className = (box.className + " kzq").trim();
      box.innerHTML = '<canvas role="img" aria-label="Kode QR pembayaran via WhatsApp"></canvas><div class="t"><b>Bayar cepat dengan kode QR</b>' +
        '<div class="os"></div><p>Transfer <span class="am"></span> ke ' + PAY.bank + ' <span class="rk">' + PAY.rek + '</span> a.n. ' + PAY.an +
        ', lalu pindai kode QR ini. WhatsApp ' + PAY.waLabel + ' terbuka dengan pesan terisi; tulis nomor HP-mu dan lampirkan bukti transfer.</p>' +
        '<button type="button" class="sv">Simpan kode QR</button></div>';
      var cv = box.querySelector("canvas"), os = box.querySelector(".os");
      var set = function (o) {
        c.o = o; box.querySelector(".am").textContent = fmt(o.n);
        os.querySelectorAll("button").forEach(function (b, j) { b.setAttribute("aria-pressed", opts[j] === o ? "true" : "false"); });
        draw(cv, c, 150);
      };
      if (opts.length > 1) opts.forEach(function (o) {
        var b = document.createElement("button"); b.type = "button"; b.textContent = o.l + " · " + fmt(o.n);
        b.addEventListener("click", function () { set(o); }); os.appendChild(b);
      }); else os.remove();
      box.querySelector(".sv").addEventListener("click", function () { save(c); });
      set(opts[0]);
    });
  }

  function pick(i) {
    cur.i = i;
    var o = cur.opts[i] || { n: 0 };
    el("#kzb-amt").textContent = o.n ? fmt(o.n) + (o.l && cur.opts.length < 2 ? " · " + o.l : "") : "";
    el("#kzb-amt2").textContent = o.n ? fmt(o.n) : "sesuai harga";
    root.querySelectorAll("#kzb-opt button").forEach(function (b, j) { b.setAttribute("aria-pressed", j === i ? "true" : "false"); });
    link();
  }

  var last;
  function open(name, priceText, priceIdr) {
    build();
    last = document.activeElement;
    cur = { name: name || "produk KABUZEN", opts: options(priceText, priceIdr), i: 0 };
    el("#kzb-t").textContent = "Beli " + cur.name;
    var box = el("#kzb-opt");
    box.innerHTML = "";
    if (cur.opts.length > 1) cur.opts.forEach(function (o, i) {
      var b = document.createElement("button"); b.type = "button";
      b.innerHTML = "<span></span><small></small>"; b.firstChild.textContent = o.l; b.lastChild.textContent = fmt(o.n);
      b.addEventListener("click", function () { pick(i); }); box.appendChild(b);
    });
    box.hidden = cur.opts.length < 2;
    el("#kzb-err").textContent = "";
    pick(0);
    root.hidden = false;
    document.documentElement.style.overflow = "hidden";
    setTimeout(function () { el("#kzb-hp").focus(); }, 30);
  }

  function close() {
    root.hidden = true;
    document.documentElement.style.overflow = "";
    if (last && last.focus) last.focus();
  }

  function fromEl(t) { open(t.dataset.bayar, t.dataset.harga, t.dataset.hargaIdr); }

  document.addEventListener("click", function (e) {
    var t = e.target.closest && e.target.closest("[data-bayar]");
    if (!t || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault(); fromEl(t);
  });

  function auto() {
    if (location.hash !== "#beli") return;
    var t = document.querySelector("[data-bayar]");
    if (t) fromEl(t);
  }
  function ready() { auto(); cards(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", ready); else ready();
  /* beranda menggambar ulang isinya sendiri: pasang kartu QR baru yang muncul kemudian */
  if (window.MutationObserver) new MutationObserver(function () { cards(); }).observe(document.documentElement, { childList: true, subtree: true });

  window.KZBayar = { open: open, options: options, cards: cards, PAY: PAY };
})();
