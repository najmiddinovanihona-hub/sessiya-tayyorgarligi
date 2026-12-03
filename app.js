(function () {
  "use strict";
  var DATA = window.DATA || {}, ENC = !!window.ENC, unlocked = !ENC, ADMIN = null, SB = window.SB || null, META = window.META || {};
  var FK = {}, FRAW = {}; // ochilgan fanlar kalitlari (CryptoKey) va admin uchun xom kalitlar
  var SUBJECTS = [
    { key: "elektronika", title: "Elektronika va sxemalar 1", icon: "EL", c: "#f59e0b", c2: "#ef4444", pages: 257, mb: "4,8", desc: "Elektr zanjirlar, yarimo‘tkazgichlar, diodlar, tranzistorlar va masalalar yechimi", file: "Elektronika_va_sxemalar_1_javoblar.pdf" },
    { key: "algebra", title: "Chiziqli algebra", icon: "LA", c: "#3b82f6", c2: "#6366f1", pages: 49, mb: "1,0", desc: "Matritsalar, determinantlar, tenglamalar sistemasi, vektorlar va analitik geometriya", file: "Chiziqli_algebra_javoblar.pdf" },
    { key: "mb", title: "Ma’lumotlar bazasi", icon: "DB", c: "#10b981", c2: "#0d9488", pages: 86, mb: "0,6", desc: "Relatsion model, SQL, normallashtirish, ER-diagramma va loyihalash", file: "Malumotlar_bazasi_javoblar.pdf" },
    { key: "diskret", title: "Diskret tuzilmalar", icon: "DM", c: "#a855f7", c2: "#ec4899", pages: 51, mb: "0,3", desc: "Kombinatorika, to‘plamlar, munosabatlar va akslantirishlar", file: "Diskret_tuzilmalar_javoblar.pdf" },
    { key: "tarmoq", title: "Kompyuter tarmoqlari", icon: "NET", c: "#06b6d4", c2: "#3b82f6", pages: 152, mb: "4,1", desc: "OSI va TCP/IP, IP-manzillash, marshrutlash, VLAN, ACL, OSPF va VPN", file: "Kompyuter-tarmoqlari-100-savol-javob.pdf" }
  ];
  var app = document.getElementById("app");

  /* ---------- storage ---------- */
  var mem = {};
  function load(k, d) { try { var v = localStorage.getItem("sess:" + k); return v ? JSON.parse(v) : (k in mem ? mem[k] : d); } catch (e) { return k in mem ? mem[k] : d; } }
  function save(k, v) { mem[k] = v; try { localStorage.setItem("sess:" + k, JSON.stringify(v)); } catch (e) {} }

  /* ---------- theme ---------- */
  function isDark() {
    var t = document.documentElement.getAttribute("data-theme");
    return t !== "light";
  }
  var th = load("theme", null);
  if (th) document.documentElement.setAttribute("data-theme", th);
  document.getElementById("theme").onclick = function () {
    var n = isDark() ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", n); save("theme", n); route();
  };

  /* ---------- helpers ---------- */
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function inline(s) {
    return esc(s).replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>");
  }
  function md(src) {
    var out = [], parts = String(src || "").split("```");
    for (var i = 0; i < parts.length; i++) {
      if (i % 2) { out.push("<pre><code>" + esc(parts[i].replace(/^[a-zA-Z]*\n/, "").replace(/\n+$/, "")) + "</code></pre>"); continue; }
      var lines = parts[i].split("\n"), list = null, para = [];
      var flushP = function () { if (para.length) { out.push("<p>" + para.join("<br>") + "</p>"); para = []; } };
      var flushL = function () { if (list) { out.push("<ul>" + list.join("") + "</ul>"); list = null; } };
      lines.forEach(function (ln) {
        var m = ln.match(/^\s*(?:[•\-–*]|\d+[.)])\s+(.*)$/), isNum = /^\s*\d+[.)]\s/.test(ln);
        if (m && !isNum) { flushP(); (list = list || []).push("<li>" + inline(m[1]) + "</li>"); }
        else if (!ln.trim()) { flushP(); flushL(); }
        else { flushL(); para.push(inline(ln)); }
      });
      flushP(); flushL();
    }
    return '<div class="md">' + out.join("") + "</div>";
  }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function subj(key) { for (var i = 0; i < SUBJECTS.length; i++) if (SUBJECTS[i].key === key) return SUBJECTS[i]; return null; }
  function items(key) { return (DATA[key] && DATA[key].items) || []; }
  function isOpen(key) { return !ENC || !!DATA[key]; }
  function nOf(key) { return items(key).length || (META[key] && META[key].n) || 0; }
  function secs(key) { return (DATA[key] && DATA[key].sections) || []; }
  function secOptions(key, cur) {
    return '<option value="-1">Barcha bo‘limlar</option>' + secs(key).map(function (s, i) {
      return '<option value="' + i + '"' + (i === cur ? " selected" : "") + ">" + esc(s.name) + " (" + s.count + ")</option>";
    }).join("");
  }
  function known(key) { return load("known:" + key, {}); }
  function countKnown(key) { var k = known(key), n = 0; for (var id in k) if (k[id] === 1) n++; return n; }

  /* ---------- home ---------- */
  function home() {
    document.title = "Sessiya tayyorgarligi";
    var total = 0, knAll = 0, nOpen = 0;
    SUBJECTS.forEach(function (s) { if (isOpen(s.key)) { nOpen++; total += items(s.key).length; knAll += countKnown(s.key); } });
    var h = '<section class="hero"><div class="hero-in"><div class="hello">Xush kelibsiz</div>' +
      "<h1>Sessiyaga tayyorgarlik</h1><p>Barcha yakuniy nazorat savollari bir joyda: to‘liq javobli PDF, testlar va tushunarli savol-javob kartochkalari.</p>" +
      '<div class="hstats"><div><b>' + nOpen + (nOpen < SUBJECTS.length ? "/" + SUBJECTS.length : "") + "</b><span>" + (nOpen < SUBJECTS.length ? "fan ochiq" : "fan") + "</span></div><div><b>" + total + "</b><span>savol</span></div><div><b>" + total +
      "</b><span>test</span></div><div><b>" + knAll + "</b><span>o‘zlashtirildi</span></div></div></div>" +
      '<a class="author" href="#/portfolio"><span class="av" aria-hidden="true">NN</span><span><b>Nihona Najmiddinova</b><i>Portfolio →</i></span></a></section>' +
      (nOpen < SUBJECTS.length ? '<aside class="notice lockinfo"><span class="nl">🔒 Yopiq fanlar</span><p>' + (nOpen ? "Sizda " + nOpen + " ta fan ochiq. " : "Sizga hali birorta fan ochilmagan. ") +
        "Qolgan fanlarni ochish uchun sotuvchiga yozing — ochilgach, sahifani yangilasangiz kifoya, kod qayta so‘ralmaydi.</p></aside>" : "") +
      '<h2 class="sect">Fanlar</h2><div class="grid">';
    SUBJECTS.forEach(function (s) {
      if (!isOpen(s.key)) {
        var ln = nOf(s.key);
        h += '<a class="subj locked" href="#/' + s.key + '" style="--c:' + s.c + ";--c2:" + s.c2 + '">' +
          '<div class="subj-top"><div class="ic" aria-hidden="true">' + s.icon + '</div><span class="go">🔒 YOPIQ</span></div>' +
          "<h3>" + esc(s.title) + '</h3><p class="desc">' + esc(s.desc) + "</p>" +
          '<div class="pills"><span>' + ln + " savol</span><span>" + ln + " test</span><span>PDF · " + s.pages + " bet</span></div>" +
          '<div class="stats"><span>Bu fan sizda ochilmagan</span><span>Qanday ochiladi →</span></div></a>';
        return;
      }
      var n = items(s.key).length, kn = countKnown(s.key), best = load("best:" + s.key, null), pct = n ? Math.round(kn / n * 100) : 0;
      h += '<a class="subj" href="#/' + s.key + '/cards" style="--c:' + s.c + ";--c2:" + s.c2 + '">' +
        '<div class="subj-top"><div class="ic" aria-hidden="true">' + s.icon + '</div><span class="go" aria-hidden="true">OCHISH →</span></div>' +
        "<h3>" + esc(s.title) + '</h3><p class="desc">' + esc(s.desc) + "</p>" +
        '<div class="pills"><span>' + n + " savol</span><span>" + n + " test</span><span>PDF · " + s.pages + " bet</span></div>" +
        '<div class="bar"><i style="width:' + pct + '%"></i></div>' +
        '<div class="stats"><span>O‘zlashtirildi: ' + kn + "/" + n + "</span><span>" + (best ? "Eng yaxshi test: " + best.pct + "%" : "Test ishlanmagan") + "</span></div></a>";
    });
    app.innerHTML = h + '</div><aside class="notice"><span class="nl">Eslatma</span><p><b>Siz bu materialni o‘z mehnatingiz evaziga oldingiz.</b> Iltimos, uni boshqalarga tarqatmang — shu bilan o‘z mehnatingizni ham, saytni yaratgan inson mehnatini ham qadrlagan bo‘lasiz.</p></aside>';
  }

  /* ---------- yopiq fan ---------- */
  function lockedSubj(s) {
    document.title = s.title + " — yopiq";
    var ln = nOf(s.key);
    app.innerHTML = '<a class="crumb" href="#/">← Barcha fanlar</a><section class="lock"><div class="hello">🔒 Yopiq fan</div><h1>' + esc(s.title) + "</h1>" +
      "<p>" + esc(s.desc) + "</p>" +
      '<div class="pills" style="margin:14px 0 6px"><span>' + ln + " savol</span><span>" + ln + " test</span><span>PDF · " + s.pages + " bet</span></div>" +
      "<p>Bu fan sizning kodingizda hali ochilmagan. Uni ochish uchun sotuvchiga yozing. Ochilgandan keyin pastdagi tugmani bosing — kodni qayta kiritish shart emas.</p>" +
      '<button class="btn pri" type="button" id="ls-r">Tekshirish ↻</button><div class="lk-msg" id="ls-m" role="status"></div></section>';
    document.getElementById("ls-r").onclick = function () {
      var b = this, m = document.getElementById("ls-m"); b.disabled = true; m.textContent = "Tekshirilmoqda…";
      openWith(b64(load("k2", "")), load("kh", "")).then(function () {
        if (isOpen(s.key)) route(); else { b.disabled = false; m.textContent = "Hali ochilmagan. Sotuvchi ochgandan keyin qayta bosing."; }
      }, function () { b.disabled = false; m.textContent = "Ulanib bo‘lmadi. Internetni tekshiring."; });
    };
  }

  /* ---------- subject frame ---------- */
  function frame(s, tab, inner) {
    document.title = s.title + " — Sessiya";
    var t = [["cards", "Kartochkalar"], ["test", "Test"], ["pdf", "PDF"]];
    var n = items(s.key).length, kn = countKnown(s.key), best = load("best:" + s.key, null);
    app.innerHTML = '<a class="crumb" href="#/">← Barcha fanlar</a>' +
      '<section class="shead" style="--c:' + s.c + ";--c2:" + s.c2 + '"><div class="shead-t"><div class="ic" aria-hidden="true">' + s.icon + "</div><div><h1>" + esc(s.title) + "</h1><p>" + esc(s.desc) + "</p></div></div>" +
      '<div class="tiles"><div><b>' + n + "</b><span>ta savol</span></div><div><b>" + n + "</b><span>ta test</span></div><div><b>" + s.pages + "</b><span>bet PDF</span></div>" +
      '<div><b id="i-kn">' + kn + "/" + n + "</b><span>o‘zlashtirildi</span></div><div><b>" + (best ? best.pct + "%" : "—") + "</b><span>eng yaxshi test</span></div></div>" +
      '<div class="secs"><span class="secs-l">Bo‘limlar:</span>' + secs(s.key).map(function (x) { return "<span>" + esc(x.name) + " <b>" + x.count + "</b></span>"; }).join("") + "</div></section>" +
      '<nav class="tabs">' + t.map(function (x) { return '<a href="#/' + s.key + "/" + x[0] + '"' + (x[0] === tab ? ' class="on"' : "") + ">" + x[1] + "</a>"; }).join("") +
      '</nav><div id="view">' + (inner || "") + "</div>";
    return document.getElementById("view");
  }

  /* ---------- pdf ---------- */
  // Telefonlar PDF'ni sahifa ichida (iframe) ko'rsata olmaydi, shuning uchun u yerda pdf.js bilan bet-bet chiziladi.
  var TOUCH = window.matchMedia("(hover: none), (pointer: coarse), (max-width: 760px)").matches;
  var PDFJS = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/";
  var pdfjsP = null, pdfDocs = {};
  function loadPdfJs() {
    if (!pdfjsP) pdfjsP = new Promise(function (ok, fail) {
      var sc = document.createElement("script"); sc.src = PDFJS + "pdf.min.js";
      sc.onload = function () { window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS + "pdf.worker.min.js"; ok(window.pdfjsLib); };
      sc.onerror = function () { pdfjsP = null; fail(new Error("pdf.js")); };
      document.head.appendChild(sc);
    });
    return pdfjsP;
  }
  function pdfPages(box, key, url, start) {
    box.innerHTML = '<div class="pv"><div class="pv-bar"><button class="btn" id="pv-prev" type="button" aria-label="Oldingi bet">←</button>' +
      '<label class="pv-num"><input id="pv-in" type="number" inputmode="numeric" min="1" value="' + start + '"> / <span id="pv-tot">…</span></label>' +
      '<button class="btn" id="pv-next" type="button" aria-label="Keyingi bet">→</button></div>' +
      '<div class="pv-page" id="pv-page"><span class="muted small">Bet yuklanmoqda…</span></div></div>';
    var doc, cur = start, busy = false, want = 0;
    var $ = function (id) { return document.getElementById(id); };
    function show(n) {
      if (!doc || !$("pv-in")) return;
      n = Math.max(1, Math.min(doc.numPages, n | 0 || 1)); cur = n;
      $("pv-in").value = n; $("pv-prev").disabled = n <= 1; $("pv-next").disabled = n >= doc.numPages;
      if (busy) { want = n; return; }
      busy = true;
      doc.getPage(n).then(function (p) {
        var holder = $("pv-page"); if (!holder) return;
        var w = holder.clientWidth || 340, base = p.getViewport({ scale: 1 }), dpr = Math.min(window.devicePixelRatio || 1, 2.5);
        var vp = p.getViewport({ scale: w / base.width * dpr });
        var c = document.createElement("canvas"); c.width = vp.width; c.height = vp.height; c.style.width = "100%";
        return p.render({ canvasContext: c.getContext("2d"), viewport: vp }).promise.then(function () {
          var h = $("pv-page"); if (h) { h.innerHTML = ""; h.appendChild(c); }
        });
      }).catch(function () {
        var h = $("pv-page"); if (h) h.innerHTML = '<span class="muted small">Bu betni chizib bo‘lmadi. Yuqoridagi tugma orqali PDF’ni yuklab oling.</span>';
      }).then(function () { busy = false; var h = $("pv-page"); if (want && h) { var x = want; want = 0; show(x); } else want = 0; });
    }
    $("pv-prev").onclick = function () { show(cur - 1); window.scrollTo({ top: $("pv-page").getBoundingClientRect().top + scrollY - 70 }); };
    $("pv-next").onclick = function () { show(cur + 1); window.scrollTo({ top: $("pv-page").getBoundingClientRect().top + scrollY - 70 }); };
    $("pv-in").onchange = function () { show(+this.value); };
    swipe($("pv-page"), function (d) { show(cur + d); });
    var p = pdfDocs[key] || (pdfDocs[key] = loadPdfJs().then(function (lib) {
      return fetch(url).then(function (r) { return r.arrayBuffer(); }).then(function (b) { return lib.getDocument({ data: new Uint8Array(b) }).promise; });
    }).catch(function (e) { delete pdfDocs[key]; throw e; }));
    p.then(function (d) { doc = d; if ($("pv-tot")) { $("pv-tot").textContent = d.numPages; show(cur); } }).catch(function () {
      var h = $("pv-page"); if (h) h.innerHTML = '<span class="muted small">PDF’ni bu yerda ko‘rsatib bo‘lmadi. Yuqoridagi «PDF yuklab olish» tugmasidan foydalaning.</span>';
    });
  }
  // Barmoq bilan chapga/o'ngga surish: d = +1 keyingi, -1 oldingi.
  function swipe(el, cb) {
    if (!el) return;
    var x0 = null, y0 = 0;
    el.addEventListener("touchstart", function (e) { if (e.touches.length === 1) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; } else x0 = null; }, { passive: true });
    el.addEventListener("touchend", function (e) {
      if (x0 === null) return;
      var t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0; x0 = null;
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) { el.dataset.swiped = "1"; cb(dx < 0 ? 1 : -1); }
    }, { passive: true });
  }
  var pdfCache = {};
  function pdfUrl(key) {
    if (!ENC) return Promise.resolve("pdf/" + key + ".pdf");
    if (!pdfCache[key]) pdfCache[key] = fetchDecZ(key + ".pdf", FK[key]).then(function (buf) {
      return URL.createObjectURL(new Blob([buf], { type: "application/pdf" }));
    }).catch(function (e) { delete pdfCache[key]; throw e; });
    return pdfCache[key];
  }
  function pdfView(s, page) {
    var pg = parseInt(page, 10) > 0 ? parseInt(page, 10) : 0;
    var view = frame(s, "pdf", '<div class="panel"><div class="dl" id="p-dl"><span class="muted small">PDF tayyorlanmoqda…</span></div><div id="p-box"></div></div>');
    pdfUrl(s.key).then(function (url) {
      if (!document.body.contains(view) || !document.getElementById("p-dl")) return;
      document.getElementById("p-dl").innerHTML =
        '<a class="btn pri" href="' + url + '" download="' + esc(s.file) + '">PDF yuklab olish ↓</a>' +
        '<a class="btn" href="' + url + (pg ? "#page=" + pg : "") + '" target="_blank" rel="noopener">Yangi oynada ochish</a>' +
        '<span class="muted small">' + items(s.key).length + " ta savolning to‘liq javoblari · " + s.pages + " bet · " + s.mb + " MB" + (pg ? " · " + pg + "-bet ochildi" : "") + "</span>";
      if (TOUCH) pdfPages(document.getElementById("p-box"), s.key, url, pg || 1);
      else document.getElementById("p-box").innerHTML = '<iframe class="pdfbox" src="' + url + (pg ? "#page=" + pg : "") + '" title="' + esc(s.title) + ' PDF"></iframe>';
    }).catch(function () {
      var d = document.getElementById("p-dl"); if (d) d.innerHTML = '<span class="muted">PDF faylni yuklab bo‘lmadi. Internetni tekshirib, sahifani yangilang.</span>';
    });
  }

  /* ---------- cards ---------- */
  var cs = {}; // per-subject card state
  function cardsView(s) {
    var key = s.key, st = cs[key] = cs[key] || { sec: -1, filter: "all", mix: false, mode: "one", q: "", order: null, i: 0, back: false };
    var view = frame(s, "cards");
    function pool() {
      var k = known(key), q = st.q.trim().toLowerCase();
      return items(key).filter(function (it) {
        if (st.sec >= 0 && it.sec !== st.sec) return false;
        if (st.filter === "known" && k[it.id] !== 1) return false;
        if (st.filter === "unknown" && k[it.id] !== 0) return false;
        if (st.filter === "new" && it.id in k) return false;
        if (q && (it.q + " " + it.a).toLowerCase().indexOf(q) < 0 && String(it.n) !== q) return false;
        return true;
      });
    }
    function rebuild() { var p = pool(); st.order = (st.mix ? shuffle(p) : p).map(function (x) { return x.id; }); st.i = 0; st.back = false; }
    if (!st.order) rebuild();

    function draw() {
      var all = items(key), byId = {}; all.forEach(function (x) { byId[x.id] = x; });
      var k = known(key), kn = countKnown(key), tile = document.getElementById("i-kn");
      if (tile) tile.textContent = kn + "/" + all.length;
      var h = '<div class="tools">' +
        '<select id="c-sec" aria-label="Bo‘lim">' + secOptions(key, st.sec) + "</select>" +
        '<select id="c-fil" aria-label="Filtr">' + [["all", "Hammasi"], ["new", "Ko‘rilmagan"], ["unknown", "Bilmayman"], ["known", "Bilaman"]].map(function (o) {
          return '<option value="' + o[0] + '"' + (st.filter === o[0] ? " selected" : "") + ">" + o[1] + "</option>"; }).join("") + "</select>" +
        '<button class="btn' + (st.mix ? " on" : "") + '" id="c-mix" type="button">Aralash</button>' +
        '<button class="btn" id="c-mode" type="button">' + (st.mode === "one" ? "Ro‘yxat" : "Kartochka") + "</button>" +
        '<div class="grow"><input type="search" id="c-q" placeholder="Qidirish: so‘z yoki savol raqami" value="' + esc(st.q) + '"></div></div>' +
        '<div class="prog"><span>O‘zlashtirildi: <b>' + kn + "</b>/" + all.length + '</span><div class="bar"><i style="width:' + (all.length ? kn / all.length * 100 : 0) + '%"></i></div></div>';

      if (!st.order.length) {
        h += '<div class="panel muted">Bu filtr bo‘yicha kartochka topilmadi.</div>';
      } else if (st.mode === "list") {
        var last = -2;
        st.order.forEach(function (id) {
          var it = byId[id];
          if (!st.mix && it.sec !== last) { last = it.sec; if (secs(key)[it.sec]) h += '<div class="sec-h">' + esc(secs(key)[it.sec].name) + "</div>"; }
          // Javob matni faqat savol ochilganda chiziladi — ro'yxat telefonda ham tez ochiladi.
          h += '<details class="qa" data-id="' + esc(id) + '"><summary><span class="n">' + it.n + ".</span><span>" + esc(it.q) + (k[id] === 1 ? " ✅" : "") + '</span></summary><div class="body"></div></details>';
        });
      } else {
        if (st.i >= st.order.length) st.i = st.order.length - 1;
        var it = byId[st.order[st.i]], sn = secs(key)[it.sec], state = k[it.id];
        h += '<div class="fc-wrap"><div class="fc' + (st.back ? " back" : "") + (st.anim ? " flip" : "") + '" id="fc" tabindex="0" role="button" aria-label="Kartochkani aylantirish">' +
          '<div class="tag"><span><span class="side">' + (st.back ? "Javob" : "Savol") + "</span> &nbsp;№ " + it.n + (sn ? " · " + esc(sn.name) : "") + "</span>" +
          "<span>" + (state === 1 ? '<span class="state k">✓ Bilaman</span> · ' : state === 0 ? '<span class="state u">✗ Bilmayman</span> · ' : "") + (st.i + 1) + " / " + st.order.length + "</span></div>" +
          (st.back
            ? '<div class="qsmall">' + esc(it.q) + "</div>" + md(it.a) +
              '<p class="small" style="margin:14px 0 0"><a id="fc-pdf" href="#/' + key + "/pdf/" + it.page + '">To‘liq javob PDF’da — ' + it.page + "-bet →</a></p>"
            : '<div class="q">' + esc(it.q) + '</div><div class="hint">' + (TOUCH ? "Javobni ko‘rish uchun bosing · keyingisiga o‘tish uchun suring" : "Javobni ko‘rish uchun bosing (yoki Probel)") + "</div>") +
          "</div></div>" +
          '<div class="fc-nav"><button class="btn prev" id="c-prev" type="button"' + (st.i === 0 ? " disabled" : "") + ">← Oldingi</button>" +
          '<button class="btn bad" id="c-no" type="button">✗ Bilmayman</button><button class="btn ok" id="c-yes" type="button">✓ Bilaman</button>' +
          '<button class="btn next" id="c-next" type="button"' + (st.i >= st.order.length - 1 ? " disabled" : "") + ">Keyingi →</button></div>" +
          (TOUCH ? "" : '<p class="muted small" style="text-align:center;margin-top:10px">Klaviatura: Probel — aylantirish · ← → — o‘tish · 1 — bilmayman · 2 — bilaman</p>');
      }
      view.innerHTML = h; st.anim = false;
      if (st.mode === "list") view.querySelectorAll("details.qa").forEach(function (d) {
        d.addEventListener("toggle", function () {
          var b = d.querySelector(".body"); if (!d.open || b.firstChild) return;
          var it = byId[d.getAttribute("data-id")]; if (!it) return;
          b.innerHTML = md(it.a) + '<p class="small" style="margin:10px 0 0"><a href="#/' + key + "/pdf/" + it.page + '">To‘liq javob PDF’da — ' + it.page + "-bet →</a></p>";
        });
      });
      bind();
    }
    function go(d) { var n = st.i + d; if (n < 0 || n >= st.order.length) return; st.i = n; st.back = false; draw(); }
    function flip() { st.back = !st.back; st.anim = true; draw(); }
    function mark(v) {
      if (st.mode !== "one" || !st.order.length) return;
      var k = known(key); k[st.order[st.i]] = v; save("known:" + key, k);
      if (st.i < st.order.length - 1) { st.i++; st.back = false; }
      draw();
    }
    function bind() {
      var $ = function (id) { return document.getElementById(id); };
      $("c-sec").onchange = function () { st.sec = +this.value; rebuild(); draw(); };
      $("c-fil").onchange = function () { st.filter = this.value; rebuild(); draw(); };
      $("c-mix").onclick = function () { st.mix = !st.mix; rebuild(); draw(); };
      $("c-mode").onclick = function () { st.mode = st.mode === "one" ? "list" : "one"; draw(); };
      var q = $("c-q"), tm;
      q.oninput = function () { clearTimeout(tm); var v = this.value; tm = setTimeout(function () { st.q = v; rebuild(); draw(); var e = $("c-q"); e.focus(); e.setSelectionRange(v.length, v.length); }, 250); };
      if ($("fc")) {
        $("fc").onclick = function (e) { if (e.target.closest("a") || this.dataset.swiped) return; flip(); };
        swipe($("fc"), go);
        $("c-prev").onclick = function () { go(-1); }; $("c-next").onclick = function () { go(1); };
        $("c-no").onclick = function () { mark(0); }; $("c-yes").onclick = function () { mark(1); };
      }
    }
    keyHandler = function (e) {
      if (/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName) || st.mode !== "one") return;
      if (e.key === " " || e.key === "Enter") { if (e.target.tagName === "BUTTON" || e.target.tagName === "A") return; e.preventDefault(); flip(); }
      else if (e.key === "ArrowRight") go(1); else if (e.key === "ArrowLeft") go(-1);
      else if (e.key === "1") mark(0); else if (e.key === "2") mark(1);
    };
    draw();
  }

  /* ---------- test ---------- */
  var ts = {};
  function testView(s) {
    var key = s.key, view = frame(s, "test"), st = ts[key] = ts[key] || { phase: "setup", sec: -1, count: 20 };
    function setup() {
      var best = load("best:" + key, null), pool = items(key).filter(function (x) { return st.sec < 0 || x.sec === st.sec; }).length;
      view.innerHTML = '<div class="panel"><div class="setup">' +
        '<label>Bo‘lim<select id="t-sec">' + secOptions(key, st.sec) + "</select></label>" +
        '<label>Savollar soni<div class="chips">' + [10, 20, 30, 50, 0].map(function (n) {
          return '<button type="button" class="btn' + (st.count === n ? " on" : "") + '" data-n="' + n + '">' + (n || "Hammasi") + "</button>"; }).join("") + "</div></label>" +
        '<div><button class="btn pri" id="t-go" type="button">Testni boshlash →</button></div>' +
        '<p class="muted small" style="margin:0">Tanlangan bo‘limda ' + pool + " ta test savoli bor. Savollar va variantlar har safar aralashtiriladi, har javobdan keyin izoh ko‘rsatiladi." +
        (best ? "<br>Eng yaxshi natija: <b>" + best.right + "/" + best.total + " (" + best.pct + "%)</b>" : "") + "</p></div></div>";
      document.getElementById("t-sec").onchange = function () { st.sec = +this.value; setup(); };
      [].forEach.call(view.querySelectorAll("[data-n]"), function (b) { b.onclick = function () { st.count = +b.dataset.n; setup(); }; });
      document.getElementById("t-go").onclick = function () { start(items(key).filter(function (x) { return x.t && (st.sec < 0 || x.sec === st.sec); })); };
    }
    function start(pool) {
      var qs = shuffle(pool); if (st.count) qs = qs.slice(0, st.count);
      st.qs = qs.map(function (it) {
        var idx = shuffle([0, 1, 2, 3]);
        return { it: it, opts: idx.map(function (i) { return it.t.o[i]; }), ans: idx.indexOf(it.t.a), pick: null };
      });
      st.i = 0; st.phase = "run"; run();
    }
    function run() {
      var q = st.qs[st.i], done = q.pick !== null, right = st.qs.filter(function (x) { return x.pick !== null && x.pick === x.ans; }).length;
      var h = '<div class="prog"><span>Savol <b>' + (st.i + 1) + "</b> / " + st.qs.length + '</span><div class="bar"><i style="width:' + ((st.i + (done ? 1 : 0)) / st.qs.length * 100) + '%;background:var(--accent)"></i></div><span>✓ ' + right + "</span></div>" +
        '<div class="panel"><div class="tq">' + inline(q.it.t.q) + "</div>";
      q.opts.forEach(function (o, i) {
        var c = done ? (i === q.ans ? " right" : i === q.pick ? " wrong" : "") : "";
        h += '<button type="button" class="opt' + c + '" data-i="' + i + '"' + (done ? " disabled" : "") + '><span class="l">' + "ABCD"[i] + "</span><span>" + inline(o) + "</span></button>";
      });
      if (done) {
        h += '<div class="exp"><b>' + (q.pick === q.ans ? "✓ To‘g‘ri!" : "✗ Noto‘g‘ri.") + "</b> " + inline(q.it.t.e) +
          '<div class="small" style="margin-top:6px"><a href="#/' + key + '/cards" id="t-card">Kartochkasi: № ' + q.it.n + '</a> · <a href="#/' + key + "/pdf/" + q.it.page + '">PDF ' + q.it.page + "-bet →</a></div></div>" +
          '<button class="btn pri" id="t-next" type="button">' + (st.i === st.qs.length - 1 ? "Natijani ko‘rish" : "Keyingi savol →") + "</button>";
      }
      h += '</div><p style="margin-top:12px"><button class="btn" id="t-stop" type="button">Testni to‘xtatish</button> ' + (TOUCH ? "" : '<span class="muted small">Klaviatura: 1–4 — variant, Enter — keyingi</span>') + "</p>";
      view.innerHTML = h;
      [].forEach.call(view.querySelectorAll(".opt"), function (b) { b.onclick = function () { if (q.pick === null) { q.pick = +b.dataset.i; run(); } }; });
      var nx = document.getElementById("t-next");
      if (nx) { nx.onclick = next; nx.focus(); }
      var tc = document.getElementById("t-card");
      if (tc) tc.onclick = function () { cs[key] = { sec: -1, filter: "all", mix: false, mode: "one", q: "", order: [q.it.id], i: 0, back: true }; };
      document.getElementById("t-stop").onclick = function () {
        if (st.qs.some(function (x) { return x.pick !== null; })) { st.qs = st.qs.filter(function (x) { return x.pick !== null; }); finish(); } else { st.phase = "setup"; setup(); }
      };
    }
    function next() { if (st.i < st.qs.length - 1) { st.i++; run(); } else finish(); }
    function finish() {
      st.phase = "done";
      var total = st.qs.length, right = st.qs.filter(function (x) { return x.pick === x.ans; }).length, pct = Math.round(right / total * 100);
      var best = load("best:" + key, null);
      if (total >= 10 && (!best || pct > best.pct)) save("best:" + key, { right: right, total: total, pct: pct });
      var wrong = st.qs.filter(function (x) { return x.pick !== x.ans; });
      var h = '<div class="panel"><div class="score"><div class="big ' + (pct >= 86 ? "g" : pct >= 60 ? "m" : "b") + '">' + pct + "%</div>" +
        "<p><b>" + right + "</b> / " + total + " to‘g‘ri · " + (pct >= 86 ? "A’lo! Bu bo‘limni yaxshi bilasiz." : pct >= 71 ? "Yaxshi natija, xatolarni ko‘rib chiqing." : pct >= 60 ? "Qoniqarli. Xato savollar kartochkalarini takrorlang." : "Hali tayyorgarlik kerak — kartochkalardan boshlang.") + "</p>" +
        '<div class="chips" style="justify-content:center"><button class="btn pri" id="t-again" type="button">Yangi test</button>' +
        (wrong.length ? '<button class="btn" id="t-wrong" type="button">Xatolarni qayta ishlash (' + wrong.length + ")</button>" : "") +
        '<a class="btn" href="#/' + key + '/cards">Kartochkalarga o‘tish</a></div></div>';
      if (wrong.length) {
        h += '<div class="sec-h">Xato javoblar</div>';
        wrong.forEach(function (x) {
          h += '<div class="rev"><b>' + inline(x.it.t.q) + '</b><div class="your">Sizning javobingiz: ' + inline(x.opts[x.pick]) + '</div><div class="corr">To‘g‘ri javob: ' + inline(x.opts[x.ans]) +
            '</div><div class="small muted" style="margin-top:4px">' + inline(x.it.t.e) + "</div></div>";
        });
      }
      view.innerHTML = h;
      document.getElementById("t-again").onclick = function () { st.phase = "setup"; setup(); };
      var w = document.getElementById("t-wrong");
      if (w) w.onclick = function () { var c = st.count; st.count = 0; start(wrong.map(function (x) { return x.it; })); st.count = c; };
      window.scrollTo(0, 0);
    }
    keyHandler = function (e) {
      if (st.phase !== "run" || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return;
      var q = st.qs[st.i];
      if (/^[1-4]$/.test(e.key) && q.pick === null) { q.pick = +e.key - 1; run(); }
      else if (e.key === "Enter" && q.pick !== null && e.target.tagName !== "BUTTON" && e.target.tagName !== "A") next();
    };
    if (st.phase === "run") run(); else if (st.phase === "done") finish(); else setup();
  }

  /* ---------- portfolio (sayt ichida) ---------- */
  var PORTFOLIO_URL = "https://najmiddinovanihona-hub.github.io/portfolio.html/";
  function portfolioView() {
    document.title = "Portfolio — Nihona Najmiddinova";
    app.innerHTML = '<div class="backbar"><a class="btn pri" href="#/">← Loyihaga qaytish</a><span class="muted small">Nihona Najmiddinova — portfolio</span></div>' +
      '<iframe class="pfframe" src="' + PORTFOLIO_URL + '" title="Nihona Najmiddinova portfolio" allow="fullscreen"></iframe>';
  }

  /* ---------- kirish kodi (shifrlangan nusxa) ---------- */
  function b64(x) { var bin = atob(x), u = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; }
  function toB64(buf) { var u = new Uint8Array(buf), t = ""; for (var i = 0; i < u.length; i++) t += String.fromCharCode(u[i]); return btoa(t); }
  function importKey(raw) { return crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["decrypt"]); }
  // Siqilgan nusxani (.gz.bin) olib ochadi — kamroq internet; eski brauzerlarda oddiy .bin olinadi.
  var GZ = typeof DecompressionStream === "function";
  function fetchDecZ(name, key) {
    if (!GZ) return fetchDec("enc/" + name + ".bin", key);
    return fetchDec("enc/" + name + ".gz.bin", key).then(function (buf) {
      return new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
    });
  }
  function fetchDec(url, key) {
    return fetch(url, { cache: "no-cache" }).then(function (r) { if (!r.ok) throw new Error("net"); return r.arrayBuffer(); }).then(function (buf) {
      return crypto.subtle.decrypt({ name: "AES-GCM", iv: new Uint8Array(buf, 0, 12) }, key, new Uint8Array(buf, 12));
    });
  }
  function codeHash(code) {
    var t = new TextEncoder().encode("sessiya:" + code.toUpperCase().replace(/[^A-Z0-9]/g, ""));
    return crypto.subtle.digest("SHA-256", t).then(function (d) {
      return Array.prototype.map.call(new Uint8Array(d), function (x) { return ("0" + x.toString(16)).slice(-2); }).join("").slice(0, 32);
    });
  }
  function rpc(fn, body) {
    if (!SB) return Promise.reject(new Error("nosb"));
    var hd = { apikey: SB.key, "Content-Type": "application/json" };
    if (SB.key.indexOf("sb_") !== 0) hd.Authorization = "Bearer " + SB.key;
    // Server javob bermasa sahifa cheksiz kutib qolmasin: 10 soniyadan keyin to'xtatiladi.
    var ac = window.AbortController ? new AbortController() : null, tm = ac && setTimeout(function () { ac.abort(); }, 10000);
    return fetch(SB.url + "/rest/v1/rpc/" + fn, { method: "POST", headers: hd, body: JSON.stringify(body || {}), signal: ac ? ac.signal : undefined }).then(function (r) {
      clearTimeout(tm);
      if (!r.ok) throw new Error("sb " + r.status);
      return r.status === 204 ? null : r.json();
    }, function (e) { clearTimeout(tm); throw e && e.name === "AbortError" ? new Error("javob kelmadi") : e; });
  }
  function logVisit() {
    var h = load("kh", null); if (!SB || !h) return;
    var d = new Date().toISOString().slice(0, 10);
    if (load("klog", "") === d) return;
    rpc("log_kirish", { p_h: h, p_ism: load("name", "") || "" }).then(function () { save("klog", d); }, function () {});
  }
  var TE = new TextEncoder();
  // Qaysi fanlar ochiq: admin hammasini oladi; xaridor — Supabase'dagi o'z ruxsatlarini (kodning shaxsiy kaliti bilan ochadi).
  function grants(raw, h) {
    if (raw.length >= 64) {
      return crypto.subtle.importKey("raw", raw.slice(0, 32), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]).then(function (mk) {
        return Promise.all(SUBJECTS.map(function (s) { return crypto.subtle.sign("HMAC", mk, TE.encode("fan:" + s.key)).then(function (b) { return [s.key, b]; }); }));
      }).then(pairs);
    }
    return crypto.subtle.importKey("raw", raw.slice(0, 32), "AES-GCM", false, ["decrypt"]).then(function (wk) {
      return rpc("fan_kalitlar", { p_h: h }).then(function (rows) {
        return Promise.all((rows || []).map(function (r) {
          return crypto.subtle.decrypt({ name: "AES-GCM", iv: b64(r.iv), additionalData: TE.encode("fan:" + r.k) }, wk, b64(r.w))
            .then(function (b) { return [r.k, b]; }, function () { return null; });
        })).then(function (ps) {
          var o = pairs(ps), c = {}; Object.keys(o).forEach(function (k) { c[k] = toB64(o[k]); }); save("fk", c); return o;
        });
      }, function (e) {
        // Internet yo'q: oxirgi marta ochilgan fanlar bilan ishlayveradi.
        var c = load("fk", null), o = {}; if (!c) throw e;
        Object.keys(c).forEach(function (k) { o[k] = b64(c[k]).buffer; }); return o;
      });
    });
  }
  function pairs(ps) { var o = {}; ps.forEach(function (p) { if (p) o[p[0]] = p[1]; }); return o; }
  function openWith(raw, h) {
    raw = new Uint8Array(raw);
    return (raw.length >= 64 ? importKey(raw.slice(32, 64)) : Promise.resolve(null)).then(function (ak) {
      ADMIN = ak; return grants(raw, h);
    }).then(function (g) {
      var fk = {}, data = {};
      FRAW = ADMIN ? g : {};
      return Promise.all(Object.keys(g).filter(function (k) { return subj(k); }).map(function (k) {
        return importKey(new Uint8Array(g[k])).then(function (key) { fk[k] = key; return fetchDecZ("d-" + k, key); }).then(function (buf) {
          data[k] = JSON.parse(new TextDecoder().decode(buf));
        }).catch(function (e) { delete fk[k]; if (!(e && e.name === "OperationError")) throw e; });
      })).then(function () {
        FK = fk; DATA = data; pdfCache = {}; pdfDocs = {}; unlocked = true;
        document.getElementById("logout").hidden = false;
        document.getElementById("admin-link").hidden = !ADMIN;
        logVisit();
      });
    });
  }
  function tryCode(code) {
    var pw = new TextEncoder().encode(code.toUpperCase().replace(/[^A-Z0-9]/g, ""));
    return fetch("enc/keys.json", { cache: "no-store" }).then(function (r) { if (!r.ok) throw new Error("net"); return r.json(); }).then(function (cfg) {
      return crypto.subtle.importKey("raw", pw, "PBKDF2", false, ["deriveBits"]).then(function (base) {
        return crypto.subtle.deriveBits({ name: "PBKDF2", salt: b64(cfg.salt), iterations: cfg.iter, hash: "SHA-256" }, base, 384);
      }).then(function (bits) {
        var d = new Uint8Array(bits), e = cfg.keys[toB64(d.slice(0, 16))];
        if (!e) throw new Error("bad");
        return crypto.subtle.importKey("raw", d.slice(16), "AES-GCM", false, ["decrypt"]).then(function (wk) {
          return crypto.subtle.decrypt({ name: "AES-GCM", iv: b64(e.iv) }, wk, b64(e.w));
        }).catch(function () { throw new Error("bad"); });
      });
    });
  }
  function lockView(msg) {
    document.title = "Kirish — Sessiya tayyorgarligi";
    app.innerHTML = '<section class="lock"><div class="hello">Yopiq material</div><h1>Kirish kodi</h1>' +
      "<p>Bu sayt faqat xaridorlar uchun. Ismingizni va sizga berilgan shaxsiy kirish kodini kiriting.</p>" +
      '<form id="lk-f" autocomplete="off"><input id="lk-n" type="text" autocomplete="name" autocapitalize="words" maxlength="80" placeholder="Ism va familiyangiz" aria-label="Ism va familiya" value="' + esc(load("name", "") || "") + '">' +
      '<input id="lk-i" type="text" inputmode="text" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX" aria-label="Kirish kodi">' +
      '<button class="btn pri" type="submit" id="lk-b">Kirish →</button></form>' +
      '<div class="lk-msg" id="lk-m" role="alert">' + (msg || "") + "</div>" +
      '<p class="lk-note">Siz bu materialni o‘z mehnatingiz evaziga oldingiz. Iltimos, kodni va materialni boshqalarga tarqatmang — shu bilan o‘z mehnatingizni ham, saytni yaratgan inson mehnatini ham qadrlagan bo‘lasiz.</p></section>';
    var f = document.getElementById("lk-f"), inp = document.getElementById("lk-i"), btn = document.getElementById("lk-b"), m = document.getElementById("lk-m"), nm = document.getElementById("lk-n");
    (nm.value ? inp : nm).focus();
    f.onsubmit = function (ev) {
      ev.preventDefault();
      var name = nm.value.replace(/\s+/g, " ").trim();
      if (name.length < 2) { m.textContent = "Ism va familiyangizni yozing."; nm.focus(); return; }
      if (!inp.value.trim()) { m.textContent = "Kirish kodini kiriting."; inp.focus(); return; }
      save("name", name);
      if (!window.crypto || !crypto.subtle) { m.textContent = "Bu brauzer shifrlashni qo‘llamaydi. Chrome, Edge, Firefox yoki Safari’ning yangi versiyasida oching."; return; }
      btn.disabled = true; m.textContent = "Tekshirilmoqda…";
      var typed = inp.value;
      tryCode(typed).then(function (raw) {
        return codeHash(typed).then(function (h) { save("kh", h); save("klog", ""); save("fk", null); return openWith(raw, h); }).then(function () {
          save("k2", toB64(raw));
          try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}
          route();
        });
      })
        .catch(function (e) {
          btn.disabled = false;
          m.textContent = e && e.message === "bad" ? "Kod noto‘g‘ri. Qayta tekshirib kiriting." : "Ulanishda xato. Internetni tekshirib, qayta urinib ko‘ring.";
        });
    };
  }
  var lo = document.getElementById("logout");
  if (lo) lo.onclick = function () {
    if (!confirm("Chiqsangiz, keyingi safar kodni qayta kiritishingiz kerak bo‘ladi. Chiqasizmi?")) return;
    save("k2", null); save("kh", null); save("fk", null); location.hash = "#/"; location.reload(); };

  /* ---------- admin ---------- */
  var admData = null, admFilter = "all", admQ = "", admSrv = null, admErr = "";
  function fmtDate(t) { if (!t) return ""; var d = new Date(t); return isNaN(d) ? "" : d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2) + " " + ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2); }
  function loadServer() {
    if (!SB || !admData.token) return Promise.resolve(null);
    return rpc("admin_holat", { p_token: admData.token }).then(function (r) {
      var used = {}, marks = {};
      (r && r.kirishlar || []).forEach(function (k) { used[k.h] = k; });
      (r && r.berilgan || []).forEach(function (m) { marks[m.h] = m; });
      var fan = {}; (r && r.fanlar || []).forEach(function (f) { (fan[f.h] = fan[f.h] || {})[f.k] = 1; });
      admErr = ""; return { used: used, marks: marks, fan: fan };
    }, function (e) { admErr = "Server bilan bog‘lanib bo‘lmadi (" + e.message + "). Belgilar vaqtincha shu brauzerda saqlanadi."; return null; });
  }
  function adminView() {
    document.title = "Admin — Sessiya tayyorgarligi";
    if (!ADMIN) { location.hash = "#/"; return; }
    if (!admData) {
      app.innerHTML = '<p class="muted" style="text-align:center;padding:60px 0">Yuklanmoqda…</p>';
      fetchDec("enc/admin.bin", ADMIN).then(function (buf) {
        admData = JSON.parse(new TextDecoder().decode(buf));
        return Promise.all(admData.codes.map(function (c) { return codeHash(c.code).then(function (h) { c.h = h; }); }));
      }).then(loadServer).then(function (srv) { admSrv = srv; if (location.hash.indexOf("#/admin") === 0) adminView(); },
        function () { app.innerHTML = '<div class="panel muted">Kodlar ro‘yxatini ochib bo‘lmadi. Sahifani yangilab ko‘ring.</div>'; });
      return;
    }
    var given = load("given", {}), live = !!admSrv;
    if (live) {
      admData.codes.forEach(function (c) { var m = admSrv.marks[c.h]; if (m) given[c.code] = { name: m.ism || "", at: m.sana || "", on: m.berildi !== false }; });
    }
    admData.codes.forEach(function (c) { if (!(c.code in given) && c.label) given[c.code] = { name: c.label, at: "", on: true }; });
    // Kod bilan kirgan odam yozgan ism — admin hali ism yozmagan bo'lsa, o'shani ko'rsatamiz.
    if (live) admData.codes.forEach(function (c) {
      var u = admSrv.used[c.h];
      if (u && u.ism && !(given[c.code] && given[c.code].name)) given[c.code] = { name: u.ism, at: String(u.birinchi || "").slice(0, 10), on: true, auto: true };
    });
    function isGiven(c) { return !!(given[c.code] && given[c.code].on !== false && (given[c.code].name || given[c.code].on)); }
    function usedOf(c) { return live ? admSrv.used[c.h] || null : null; }
    function setMark(c, mark) {
      given[c.code] = mark; save("given", given);
      if (live) rpc("admin_belgila", { p_token: admData.token, p_h: c.h, p_ism: mark.name || "", p_berildi: !!mark.on }).catch(function () {
        admErr = "Belgi serverga saqlanmadi — internetni tekshiring. Hozircha shu brauzerda turibdi."; draw();
      });
      draw();
    }
    function fansOf(c) { return live ? admSrv.fan[c.h] || {} : {}; }
    function setFan(c, k, on, box) {
      box.disabled = true;
      var p = on ? crypto.subtle.importKey("raw", b64(c.w), "AES-GCM", false, ["encrypt"]).then(function (wk) {
        var iv = crypto.getRandomValues(new Uint8Array(12));
        return crypto.subtle.encrypt({ name: "AES-GCM", iv: iv, additionalData: TE.encode("fan:" + k) }, wk, FRAW[k]).then(function (ct) { return { iv: toB64(iv), w: toB64(ct) }; });
      }) : Promise.resolve({ iv: null, w: null });
      p.then(function (x) { return rpc("admin_fan", { p_token: admData.token, p_h: c.h, p_k: k, p_iv: x.iv, p_w: x.w }); }).then(function () {
        var f = admSrv.fan[c.h] = admSrv.fan[c.h] || {}; if (on) f[k] = 1; else delete f[k]; draw();
      }, function () { admErr = "Fan belgisi saqlanmadi — internetni tekshirib, qayta urinib ko‘ring."; draw(); });
    }
    function draw() {
      var all = admData.codes, g = all.filter(isGiven).length, u = all.filter(usedOf).length, q = admQ.trim().toLowerCase();
      var list = all.filter(function (c) {
        if (admFilter === "given" && !isGiven(c)) return false;
        if (admFilter === "free" && isGiven(c)) return false;
        if (admFilter === "used" && !usedOf(c)) return false;
        if (admFilter === "unused" && (usedOf(c) || !isGiven(c))) return false;
        return !q || c.code.toLowerCase().indexOf(q) >= 0 || ((given[c.code] || {}).name || "").toLowerCase().indexOf(q) >= 0;
      });
      var note = live
        ? (admErr ? '<div class="adm-note">' + esc(admErr) + "</div>" : '<div class="adm-note ok"><b>Server ulangan.</b> Belgilar hamma qurilmangizda bir xil ko‘rinadi. «Ishlatilgan» — shu kod bilan saytga kamida bir marta kirilgan.</div>')
        : '<div class="adm-note"><b>' + (SB ? "Server bilan bog‘lanib bo‘lmadi." : "«Ishlatilgan» hali kuzatilmaydi.") + "</b> " + (admErr ? esc(admErr) + " " : "") +
          "Belgilaringiz hozircha faqat shu brauzerda saqlanadi — «Zaxira nusxa» tugmasi bilan faylga saqlab qo‘ying.</div>";
      var h = '<a class="crumb" href="#/">← Saytga qaytish</a><section class="shead"><div class="shead-t"><div class="ic" aria-hidden="true">ADM</div><div><h1>Admin: kirish kodlari</h1>' +
        "<p>Bo‘sh kodni xaridorga bering va kimga berganingizni belgilab qo‘ying.</p></div></div>" +
        '<div class="tiles"><div><b>' + all.length + "</b><span>jami kod</span></div><div><b>" + g + "</b><span>berilgan</span></div><div><b>" + (all.length - g) + "</b><span>bo‘sh</span></div><div><b>" + (live ? u : "—") + "</b><span>ishlatilgan</span></div></div></section>" +
        note +
        '<div class="tools" style="margin-top:14px"><select id="a-f" aria-label="Filtr">' + [["all", "Hammasi"], ["free", "Bo‘sh"], ["given", "Berilgan"]].concat(live ? [["used", "Ishlatilgan"], ["unused", "Berilgan, lekin kirilmagan"]] : []).map(function (o) {
          return '<option value="' + o[0] + '"' + (admFilter === o[0] ? " selected" : "") + ">" + o[1] + "</option>"; }).join("") + "</select>" +
        '<div class="grow"><input type="search" id="a-q" placeholder="Kod yoki ism bo‘yicha qidirish" value="' + esc(admQ) + '"></div>' +
        (live ? '<button class="btn" id="a-ref" type="button">Yangilash ⟳</button>' : "") +
        '<button class="btn" id="a-exp" type="button">Zaxira nusxa ↓</button><label class="btn" for="a-imp">Tiklash ↑</label><input type="file" id="a-imp" accept=".json,application/json" hidden></div>' +
        '<div class="adm-list">';
      list.forEach(function (c) {
        var e = given[c.code] || {}, on = isGiven(c), us = usedOf(c);
        var names = us && us.ismlar && us.ismlar.length ? us.ismlar : (us && us.ism ? [us.ism] : []);
        var when = live ? (us ? "Kirgan: " + (names.length ? names.join(", ") + " · " : "") + fmtDate(us.oxirgi) + " · " + us.soni + " kun" : (on ? "Hali kirmagan" : "")) : (e.at || "");
        var fk = fansOf(c), nf = Object.keys(fk).length;
        var fans = '<span class="adm-fan" role="group" aria-label="Ochilgan fanlar">' + SUBJECTS.map(function (s) {
          return '<label class="fch' + (fk[s.key] ? " on" : "") + '" title="' + esc(s.title) + '"><input type="checkbox" data-f="' + s.key + '"' + (fk[s.key] ? " checked" : "") + (live ? "" : " disabled") + ">" + esc(s.title) + "</label>";
        }).join("") + '<span class="fn">' + (nf === SUBJECTS.length ? "hammasi" : nf + "/" + SUBJECTS.length) + "</span></span>";
        var warn = (live && on && !nf ? '<span class="adm-warn">⚠ Bu kodga birorta fan belgilanmagan — xaridor hech narsani ko‘ra olmaydi</span>' : "") + (names.length > 1 ? '<span class="adm-warn">⚠ Bu kod bilan ' + names.length + " xil ism kirgan — kod boshqalarga berilgan bo‘lishi mumkin</span>" : "");
        h += '<div class="adm-row' + (on ? " on" : "") + (us ? " used" : "") + '" data-c="' + esc(c.code) + '"><span class="n">' + c.n + '</span><code class="code">' + esc(c.code) + "</code>" +
          '<span class="st ' + (us ? "u" : on ? "g" : "f") + '">' + (us ? "Ishlatilgan" : on ? "Berilgan" : "Bo‘sh") + "</span>" +
          '<input class="who" type="text" placeholder="Kimga berildi (ism)" value="' + esc(e.name || "") + '" aria-label="Kimga berildi">' +
          '<span class="when" title="' + esc(us ? "Birinchi: " + fmtDate(us.birinchi) : "") + '">' + esc(when) + "</span>" + fans + warn +
          '<button class="btn sm" data-a="copy" type="button">Xabarni nusxalash</button>' +
          '<button class="btn sm" data-a="toggle" type="button">' + (on ? "Bo‘shatish" : "Berildi") + "</button></div>";
      });
      app.innerHTML = h + (list.length ? "" : '<div class="panel muted">Hech narsa topilmadi.</div>') + "</div>";
      bind();
    }
    function today() { var d = new Date(); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
    function byCode(code) { for (var i = 0; i < admData.codes.length; i++) if (admData.codes[i].code === code) return admData.codes[i]; }
    function bind() {
      document.getElementById("a-f").onchange = function () { admFilter = this.value; draw(); };
      var q = document.getElementById("a-q"), tm;
      q.oninput = function () { clearTimeout(tm); var v = this.value; tm = setTimeout(function () { admQ = v; draw(); var e = document.getElementById("a-q"); e.focus(); e.setSelectionRange(v.length, v.length); }, 250); };
      var rf = document.getElementById("a-ref");
      if (rf) rf.onclick = function () { rf.disabled = true; loadServer().then(function (srv) { if (srv) admSrv = srv; adminView(); }); };
      document.getElementById("a-exp").onclick = function () {
        var a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob([JSON.stringify(given, null, 1)], { type: "application/json" })); a.download = "kodlar-belgilari-" + today() + ".json"; a.click();
      };
      document.getElementById("a-imp").onchange = function () {
        var f = this.files[0]; if (!f) return;
        f.text().then(function (t) {
          var o = JSON.parse(t); if (!o || typeof o !== "object") return;
          Object.keys(o).forEach(function (code) { var c = byCode(code); if (c) setMark(c, o[code]); });
        }).catch(function () { alert("Fayl o‘qilmadi."); });
      };
      [].forEach.call(app.querySelectorAll(".adm-row"), function (row) {
        var c = byCode(row.dataset.c), who = row.querySelector(".who");
        who.onchange = function () {
          var v = who.value.trim(), e = given[c.code] || {};
          setMark(c, { name: v, at: v ? (e.at || today()) : "", on: !!v });
        };
        row.querySelector('[data-a="toggle"]').onclick = function () {
          setMark(c, isGiven(c) ? { name: "", at: "", on: false } : { name: who.value.trim(), at: today(), on: true });
        };
        [].forEach.call(row.querySelectorAll("[data-f]"), function (bx) { bx.onchange = function () { setFan(c, bx.dataset.f, bx.checked, bx); }; });
        row.querySelector('[data-a="copy"]').onclick = function () {
          var fk = fansOf(c), fl = SUBJECTS.filter(function (s) { return fk[s.key]; }).map(function (s) { return s.title; });
          var b = this, txt = "Sessiya tayyorgarligi\nSayt: " + admData.site + "\nKirish kodi: " + c.code + (fl.length ? "\nOchilgan fanlar: " + fl.join(", ") : "") + "\n\nIltimos, kodni boshqalarga bermang.";
          (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(function () { b.textContent = "Nusxalandi ✓"; }, function () { window.prompt("Nusxalang:", txt); });
        };
      });
    }
    draw();
  }

  /* ---------- router ---------- */
  var keyHandler = null;
  document.addEventListener("keydown", function (e) { if (keyHandler && !e.ctrlKey && !e.metaKey && !e.altKey) keyHandler(e); });
  function route() {
    keyHandler = null;
    if (!unlocked) { lockView(); return; }
    var p = location.hash.replace(/^#\/?/, "").split("/"), s = subj(p[0]);
    if (p[0] === "portfolio") { portfolioView(); return; }
    if (p[0] === "admin") { adminView(); return; }
    if (!s) { home(); return; }
    if (!isOpen(s.key)) { lockedSubj(s); return; }
    if (p[1] === "pdf") pdfView(s, p[2]); else if (p[1] === "test") testView(s); else cardsView(s);
  }
  window.addEventListener("hashchange", function () { route(); window.scrollTo(0, 0); });
  // Kod bir marta kiritilgach, shu brauzerda eslab qolinadi ("Chiqish" bosilmaguncha).
  var saved = ENC ? load("k2", null) : null, upgraded = false;
  // Eski versiyada saqlangan kalit endi ishlamaydi: bir marta kodni qayta kiritish kerak.
  if (ENC && !saved && load("k", null)) { save("k", null); upgraded = true; }
  function reopen() {
    app.innerHTML = '<p class="muted" style="text-align:center;padding:60px 0">Yuklanmoqda…</p>';
    openWith(b64(saved), load("kh", "")).then(route, function (e) {
      // Kalit eskirgan (kod bekor qilingan) bo'lsagina unutiladi; internet uzilsa kod saqlanib qoladi.
      if (e && (e.name === "OperationError" || e.name === "SyntaxError" || e.name === "DataError")) { save("k2", null); route(); return; }
      app.innerHTML = '<section class="lock"><h1>Ulanib bo‘lmadi</h1><p>Internet aloqasini tekshiring. Kodingiz saqlangan — qayta kiritish shart emas.</p>' +
        '<button class="btn pri" type="button" id="rt">Qayta urinish ↻</button></section>';
      document.getElementById("rt").onclick = reopen;
    });
  }
  if (saved && window.crypto && crypto.subtle) {
    reopen();
    // Brauzer joy tanqisligida sayt ma'lumotini o'zi o'chirib yubormasligini so'raymiz.
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}
  } else if (upgraded) lockView("Sayt yangilandi — iltimos, kodingizni bir marta qayta kiriting.");
  else route();
})();
