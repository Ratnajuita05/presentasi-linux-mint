/*
 * Presentasi web berbasis XML: Analisis Sistem Operasi Linux Mint
 * Ratna Juita (51250080), Institut Teknologi Sains Bandung.
 *
 * Membaca data/materi.xml lalu membangun:
 *   - Mode Presentasi : slide 16:9 (1600x900) beranimasi
 *   - Mode Laporan    : dokumen lengkap per bab + daftar isi + daftar pustaka
 *
 * Tombol: panah kiri/kanan, spasi, PageUp/PageDown, Home/End,
 * F layar penuh, M daftar slide, L mode laporan, geser di layar sentuh.
 */
(function () {
  "use strict";

  const XML_URL = "data/materi.xml";
  const LEBAR = 1600, TINGGI = 900;
  const dek = document.getElementById("dek");
  const stage = document.getElementById("stage");
  const viewport = document.getElementById("viewport");
  const lapIsi = document.getElementById("lap-isi");

  let slides = [];   // { el, label }
  let indeks = 0;
  let sedangPindah = false;
  const hashAwal = location.hash;

  // ---------------- Ikon garis 24x24 ----------------
  const IKON = {
    book: '<path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v17H6.5A2.5 2.5 0 0 0 4 21.5v-17z"/><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M8 7h8M8 10.5h6"/>',
    chart: '<path d="M3 21h18"/><rect x="5" y="12" width="3" height="7"/><rect x="10.5" y="7" width="3" height="12"/><rect x="16" y="3" width="3" height="16"/>',
    check: '<circle cx="12" cy="12" r="9"/><path d="m7.5 12.5 3 3 6-6.5"/>',
    linux: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4M7 9l3 2-3 2M12 13h4"/>',
    rak: '<path d="M4 4h4v16H4zM10 4h4v16h-4z"/><path d="m15.5 5.2 3.9-1 3.6 15-3.9 1z"/>',
    laptop: '<rect x="4" y="4" width="16" height="11" rx="1.5"/><path d="M2 19h20l-2-4H4l-2 4z"/>'
  };
  const ikon = function (n) { return '<svg class="ikon" viewBox="0 0 24 24" aria-hidden="true">' + (IKON[n] || IKON.check) + "</svg>"; };

  // ---------------- Muat XML ----------------
  fetch(XML_URL)
    .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.text(); })
    .then(function (t) {
      const xml = new DOMParser().parseFromString(t, "application/xml");
      if (xml.querySelector("parsererror")) throw new Error("Berkas XML tidak valid");
      bangun(xml.documentElement);
    })
    .catch(function (e) {
      dek.innerHTML = '<div class="galat"><b>Materi gagal dimuat.</b><br>' + esc(e.message) +
        '<br><br>Jika dibuka langsung dari komputer (file://), jalankan server lokal, misalnya <code>npx serve .</code>.</div>';
    });

  function bangun(akar) {
    const m = {};
    ["judul", "subjudul", "penyusun", "nim", "matakuliah", "institusi", "tanggal", "prodi", "fakultas"].forEach(function (k) { m[k] = akar.getAttribute(k) || ""; });
    document.title = m.judul + " · " + m.penyusun;

    const bab = anak(akar, "bab");
    const dp = anak(akar, "daftarpustaka")[0];
    const kelompok = dp ? anak(dp, "kelompok") : [];

    tambah(slideSampul(m), "Sampul");
    tambah(slideAgenda(bab), "Agenda");
    bab.forEach(function (b) {
      anak(b, "slide").forEach(function (s, j) {
        const el = slideIsi(s, b);
        el.dataset.bab = b.getAttribute("no");
        tambah(el, teksAnak(s, "judul"), "BAB " + b.getAttribute("no") + " · " + b.getAttribute("judul"));
      });
    });
    const dpEl = slidePustakaRingkas(kelompok);
    dpEl.dataset.bab = "DP";
    tambah(dpEl, "Daftar Pustaka", "Daftar Pustaka");
    tambah(slidePenutup(m), "Penutup");
    // setiap slide mendapat gaya masuk teks yang berbeda-beda
    const GAYA = ["naik", "kiri", "zoom", "putar", "kanan", "turun"];
    slides.forEach(function (s, i) { s.el.dataset.gaya = GAYA[i % GAYA.length]; });

    slides.forEach(function (s) { bertahap(s.el); dek.appendChild(s.el); });
    isiMenu();
    buatNomor();
    const ll = anak(akar, "laporanlengkap")[0];
    if (ll) bangunLaporanLengkap(m, ll); else bangunLaporan(m, bab, kelompok);

    const awal = parseInt((hashAwal || "").replace(/\D/g, ""), 10);
    tampilkan(isNaN(awal) ? 0 : Math.min(Math.max(awal - 1, 0), slides.length - 1), 0);
    skala();
    if (hashAwal === "#laporan") gantiMode("laporan");
  }

  function tambah(el, label, bagian) { slides.push({ el: el, label: label, bagian: bagian || label }); }

  // ---------------- Slide khusus ----------------
  function slideSampul(m) {
    const el = artikel("sampul gelap-teks");
    el.innerHTML =
      '<div class="sampul-foto"></div><div class="sampul-panel"></div><div class="sampul-garis"></div>' +
      '<img class="sampul-mint" src="assets/img/mint-logo.png" alt="">' +
      '<div class="sampul-teks">' +
      '  <div class="logo-baris rv"><span class="pil"><img src="assets/img/logo-itsb.png" alt="Logo ITSB"></span></div>' +
      '  <div class="kicker mono rv">Tugas · Mata Kuliah ' + esc(m.matakuliah) + "</div>" +
      '  <h1 class="rv">Linux Mint<em>analisis sistem operasi</em></h1>' +
      '  <p class="sampul-sub rv">' + esc(m.subjudul) + "</p>" +
      '  <div class="kartu-id rv"><div><small>Disusun oleh</small><b>' + esc(m.penyusun) + '</b><span class="mono">NIM ' + esc(m.nim) + "</span></div>" +
      "  <div><small>Institusi</small><b>ITSB</b><span>" + esc(m.institusi) + "</span></div></div>" +
      '  <div class="sampul-kaki mono rv">' + esc(m.tanggal) + "</div>" +
      "</div>";
    return el;
  }

  function slideAgenda(bab) {
    const el = artikel("isi-slide");
    let h = kepala("AGENDA", "Alur <em>presentasi</em>") + '<div class="agenda">';
    bab.forEach(function (b) {
      h += '<div class="agenda-item rv"><span class="mono">BAB ' + esc(b.getAttribute("no")) + "</span>" + ikon(b.getAttribute("ikon")) +
        "<b>" + esc(b.getAttribute("judul")) + "</b><small>" + esc(b.getAttribute("deskripsi") || "") + "</small></div>";
    });
    h += '<div class="agenda-item rv"><span class="mono">&nbsp;</span>' + ikon("rak") + "<b>Daftar Pustaka</b><small>Buku, jurnal, dokumentasi resmi, artikel</small></div></div>";
    el.innerHTML = '<div class="badan">' + h + "</div>";
    return el;
  }

  function slidePenutup(m) {
    const el = artikel("sampul penutup gelap-teks");
    el.innerHTML =
      '<div class="sampul-foto"></div><div class="sampul-panel"></div><div class="sampul-garis"></div>' +
      '<img class="sampul-mint" src="assets/img/mint-logo.png" alt="">' +
      '<div class="sampul-teks">' +
      '  <div class="logo-baris rv"><span class="pil"><img src="assets/img/logo-itsb.png" alt="Logo ITSB"></span></div>' +
      '  <h1 class="rv">Terima kasih<em>sesi tanya jawab</em></h1>' +
      '  <div class="kartu-id rv"><div><small>Penyaji</small><b>' + esc(m.penyusun) + '</b><span class="mono">NIM ' + esc(m.nim) + "</span></div>" +
      "  <div><small>Mata kuliah</small><b>" + esc(m.matakuliah) + "</b><span>" + esc(m.institusi) + "</span></div></div>" +
      "</div>";
    return el;
  }

  // satu slide daftar pustaka: semua kelompok, dua kolom, tanpa URL (URL lengkap ada di mode laporan)
  function slidePustakaRingkas(kelompok) {
    const el = artikel("isi-slide pustaka-ringkas");
    let h = '<div class="badan">' + kepala("DAFTAR PUSTAKA", "Sumber <em>referensi</em>") + '<div class="kartu-putih ref-wadah"><div class="ref-kolom">';
    kelompok.forEach(function (k) {
      h += '<section class="ref-grup rv"><h3>' + esc(k.getAttribute("judul")) + '</h3><ol class="ref">';
      anak(k, "ref").forEach(function (r) {
        h += '<li><span class="no mono">[' + esc(r.getAttribute("no")) + "]</span><span>" + inline(r) + "</span></li>";
      });
      h += "</ol></section>";
    });
    h += '</div></div><div class="sumber mono rv">Tautan lengkap setiap sumber ada di Mode Laporan (tombol L).</div></div>';
    el.innerHTML = h;
    return el;
  }

  function itemPustaka(r, kelas) {
    const li = document.createElement("li");
    if (kelas) li.className = kelas;
    li.id = kelas ? "" : "ref-" + r.getAttribute("no");
    const url = r.getAttribute("url");
    li.innerHTML = '<span class="no mono">[' + esc(r.getAttribute("no")) + "]</span><span>" + inline(r) +
      (url && /^https?:\/\//.test(url) ? ' <a href="' + esc(url) + '" target="_blank" rel="noopener">' + esc(url) + "</a>" : "") + "</span>";
    return li;
  }

  // ---------------- Slide isi dari XML ----------------
  function slideIsi(s, b) {
    const el = artikel("isi-slide" + (s.getAttribute("padat") === "ya" ? " padat" : ""));
    const kick = "BAB " + b.getAttribute("no") + " · " + (s.getAttribute("sub") || b.getAttribute("judul"));
    const badan = document.createElement("div");
    badan.className = "badan";
    badan.innerHTML = kepala(esc(kick.toUpperCase()), judulDenganAksen(teksAnak(s, "judul")));
    const isi = document.createElement("div");
    isi.className = "isi";
    const kolom = anak(s, "kolom");
    if (kolom.length) {
      isi.classList.add("kolom-dua");
      kolom.forEach(function (k) {
        const d = document.createElement("div");
        d.className = "kolom";
        isiAnak(d, k);
        isi.appendChild(d);
      });
    } else {
      isiAnak(isi, s);
    }
    isi.querySelectorAll(".kartu-grid").forEach(function (g) { g.dataset.n = g.children.length; });
    // tata letak dua kolom: teks di kiri, diagram lapisan di kanan bila keduanya ada
    if (!kolom.length && isi.querySelector(".lead, .poin") && isi.querySelector(".lapisan")) isi.classList.add("dua");
    badan.appendChild(isi);

    const sumber = anak(s, "sumber")[0];
    if (sumber) badan.appendChild(el2("div", "sumber mono rv", "Sumber: " + esc(sumber.textContent.trim())));
    el.appendChild(badan);
    return el;
  }

  function isiAnak(wadah, node) {
    let ul = null, grid = null;
    Array.from(node.children).forEach(function (c) {
      const t = c.tagName;
      if (t !== "poin") ul = null;
      if (t !== "kartu") grid = null;
      if (t === "paragraf") wadah.appendChild(el2("p", "lead rv", inline(c)));
      else if (t === "poin") {
        if (!ul) { ul = document.createElement("ul"); ul.className = "poin"; wadah.appendChild(ul); }
        ul.appendChild(el2("li", "rv", inline(c)));
      } else if (t === "kartu") {
        if (!grid) { grid = document.createElement("div"); grid.className = "kartu-grid"; wadah.appendChild(grid); }
        grid.appendChild(el2("div", "kartu rv", "<h3>" + esc(c.getAttribute("judul") || "") + "</h3><div>" + inline(c) + "</div>"));
      } else if (t === "tabel") {
        const w = document.createElement("div");
        w.className = "kartu-putih tabel-wadah rv";
        w.appendChild(tabel(c));
        wadah.appendChild(w);
      } else if (t === "kode") {
        wadah.appendChild(el2("pre", "kode rv", esc(c.textContent.trim())));
      } else if (t === "lapisan") {
        const lp = document.createElement("div");
        lp.className = "lapisan";
        anak(c, "lapis").forEach(function (l, j) {
          const d = el2("div", "lapis rv", esc(l.textContent.trim()));
          d.style.setProperty("--i", String(j));
          lp.appendChild(d);
        });
        wadah.appendChild(lp);
      } else if (t === "cluster") {
        const cl = document.createElement("div");
        cl.className = "cluster";
        anak(c, "node").forEach(function (n) {
          cl.appendChild(el2("div", "node rv", ikon("laptop") + "<small>" + esc(n.getAttribute("peran") || "") + "</small><span>" + inline(n) + "</span>"));
        });
        wadah.appendChild(cl);
      }
    });
  }

  // kata setelah titik dua atau tanda tanya diberi gaya serif miring
  function judulDenganAksen(j) {
    const i = j.indexOf(":");
    if (i > 0) return esc(j.slice(0, i + 1)) + " <em>" + esc(j.slice(i + 1).trim()) + "</em>";
    const kata = j.split(" ");
    if (kata.length > 2) { const akhir = kata.pop(); return esc(kata.join(" ")) + " <em>" + esc(akhir) + "</em>"; }
    return esc(j);
  }

  function kepala(kicker, judulHtml) {
    return '<header class="kepala"><div class="kicker mono rv">' + kicker + '</div><h2 class="rv">' + judulHtml + "</h2></header>";
  }

  function tabel(node) {
    const t = document.createElement("table");
    if (node.getAttribute("kecil") === "ya") t.className = "kecil";
    let thead = null, tbody = null;
    anak(node, "baris").forEach(function (b) {
      const kp = b.getAttribute("kepala") === "ya";
      const tr = document.createElement("tr");
      anak(b, "sel").forEach(function (s) { tr.appendChild(el2(kp ? "th" : "td", "", inline(s))); });
      if (kp) { thead = thead || t.appendChild(document.createElement("thead")); thead.appendChild(tr); }
      else { tbody = tbody || t.appendChild(document.createElement("tbody")); tbody.appendChild(tr); }
    });
    return t;
  }

  function bertahap(el) {
    Array.from(el.querySelectorAll(".rv")).forEach(function (a, j) { a.style.setProperty("--d", (Math.min(j, 18) * 75) + "ms"); });
  }

  // ---------------- Menu daftar slide ----------------
  const menu = document.getElementById("menu");
  function isiMenu() {
    const ol = document.getElementById("menu-daftar");
    slides.forEach(function (s, i) {
      const li = document.createElement("li");
      const b = document.createElement("button");
      b.type = "button";
      b.innerHTML = '<span class="mono">' + String(i + 1).padStart(2, "0") + "</span>" + esc(s.label);
      b.addEventListener("click", function () { tutupMenu(); tampilkan(i, i > indeks ? 1 : -1); });
      li.appendChild(b);
      ol.appendChild(li);
    });
  }
  function bukaMenu() {
    menu.hidden = false;
    menu.querySelectorAll("li").forEach(function (li, i) { li.classList.toggle("aktif", i === indeks); });
  }
  function tutupMenu() { menu.hidden = true; }
  document.getElementById("tombol-menu").addEventListener("click", function () { menu.hidden ? bukaMenu() : tutupMenu(); });
  document.getElementById("tutup-menu").addEventListener("click", tutupMenu);
  menu.addEventListener("click", function (e) { if (e.target === menu) tutupMenu(); });

  // ---------------- Laporan ----------------
  function bangunLaporan(m, bab, kelompok) {
    const toc = document.createElement("nav");
    toc.className = "toc";
    toc.innerHTML = "<b>Daftar Isi</b>";
    const tl = document.createElement("ol");
    toc.appendChild(tl);

    const doc = document.createElement("article");
    doc.className = "dokumen";
    doc.innerHTML =
      '<div class="lap-sampul"><div class="lap-logo"><img src="assets/img/logo-itsb.png" alt="Logo ITSB"><img src="assets/img/mint-logo.png" alt="Logo Linux Mint"></div>' +
      '<p class="kicker mono">Laporan Tugas Mata Kuliah ' + esc(m.matakuliah) + "</p><h1>" + esc(m.judul) + "</h1><p>" + esc(m.subjudul) + "</p>" +
      '<p class="lap-penyusun">Disusun oleh:<br><b>' + esc(m.penyusun) + "</b><br>NIM " + esc(m.nim) + "</p><p class='lap-inst'>" +
      esc(m.institusi).toUpperCase() + "<br>" + esc(m.tanggal) + "</p>" +
      '<p class="lap-web">Presentasi web: <a href="https://presentasi-linux-mint-ivory.vercel.app">presentasi-linux-mint-ivory.vercel.app</a></p></div>';

    bab.forEach(function (b) {
      const id = "bab-" + b.getAttribute("no");
      const sec = document.createElement("section");
      sec.className = "lap-bab";
      sec.id = id;
      sec.innerHTML = "<h2><span>BAB " + esc(b.getAttribute("no")) + "</span>" + esc(b.getAttribute("judul").toUpperCase()) + "</h2>";
      const li = document.createElement("li");
      li.innerHTML = '<a href="#' + id + '">BAB ' + esc(b.getAttribute("no")) + " " + esc(b.getAttribute("judul")) + "</a>";
      const sub = document.createElement("ol");
      const lap = anak(b, "laporan")[0];
      if (lap) anak(lap, "sub").forEach(function (s, j) {
        const sid = id + "-" + (j + 1);
        const h = el2("h3", "", esc(s.getAttribute("judul")));
        h.id = sid;
        sec.appendChild(h);
        const sli = document.createElement("li");
        sli.innerHTML = '<a href="#' + sid + '">' + esc(s.getAttribute("judul")) + "</a>";
        sub.appendChild(sli);
        let ul = null;
        Array.from(s.children).forEach(function (c) {
          if (c.tagName !== "poin") ul = null;
          if (c.tagName === "p") sec.appendChild(el2("p", "", sitasi(inline(c))));
          else if (c.tagName === "poin") {
            if (!ul) { ul = document.createElement("ul"); sec.appendChild(ul); }
            ul.appendChild(el2("li", "", sitasi(inline(c))));
          } else if (c.tagName === "tabel") {
            const w = document.createElement("div");
            w.className = "tabel-gulir";
            const t = tabel(c);
            t.querySelectorAll("td,th").forEach(function (x) { x.innerHTML = sitasi(x.innerHTML); });
            w.appendChild(t);
            sec.appendChild(w);
          }
        });
      });
      li.appendChild(sub);
      tl.appendChild(li);
      doc.appendChild(sec);
    });

    const dp = document.createElement("section");
    dp.className = "lap-bab";
    dp.id = "daftar-pustaka";
    dp.innerHTML = "<h2><span>&nbsp;</span>DAFTAR PUSTAKA</h2>";
    kelompok.forEach(function (k) {
      dp.appendChild(el2("h3", "", esc(k.getAttribute("judul"))));
      const ol = document.createElement("ol");
      ol.className = "ref";
      anak(k, "ref").forEach(function (r) { ol.appendChild(itemPustaka(r)); });
      dp.appendChild(ol);
    });
    doc.appendChild(dp);
    const li = document.createElement("li");
    li.innerHTML = '<a href="#daftar-pustaka">Daftar Pustaka</a>';
    tl.appendChild(li);

    pasangLaporan(toc, tl, doc);
  }

  // Mode laporan dari <laporanlengkap> (isi sama dengan laporan Word final)
  function bangunLaporanLengkap(m, ll) {
    const toc = document.createElement("nav");
    toc.className = "toc";
    toc.innerHTML = "<b>Daftar Isi</b>";
    const tl = document.createElement("ol");
    toc.appendChild(tl);

    const doc = document.createElement("article");
    doc.className = "dokumen";
    doc.innerHTML =
      '<div class="lap-sampul"><div class="lap-logo"><img src="assets/img/logo-itsb.png" alt="Logo ITSB"><img src="assets/img/mint-logo.png" alt="Logo Linux Mint"></div>' +
      '<p class="kicker mono">Laporan Tugas Mata Kuliah ' + esc(m.matakuliah) + "</p><h1>" + esc(m.judul) + "</h1><p>" + esc(m.subjudul) + "</p>" +
      '<p class="lap-penyusun">Disusun oleh:<br><b>' + esc(m.penyusun) + " (" + esc(m.nim) + ")</b></p><p class='lap-inst'>" +
      (m.prodi ? esc(m.prodi).toUpperCase() + "<br>" : "") + (m.fakultas ? esc(m.fakultas).toUpperCase() + "<br>" : "") +
      esc(m.institusi).toUpperCase() + "<br>" + esc(m.tanggal) + "</p>" +
      '<p class="lap-web">Presentasi web: <a href="https://presentasi-linux-mint-ivory.vercel.app">presentasi-linux-mint-ivory.vercel.app</a></p></div>';

    let nId = 0;
    function isiBlok(wadah, node) {
      let ul = null, ol = null;
      Array.from(node.children).forEach(function (c) {
        const t = c.tagName;
        if (t !== "poin") ul = null;
        if (t !== "nomor") ol = null;
        if (t === "p") wadah.appendChild(el2("p", "", sitasi(inline(c))));
        else if (t === "poin") {
          if (!ul) { ul = document.createElement("ul"); wadah.appendChild(ul); }
          ul.appendChild(el2("li", "", sitasi(inline(c))));
        } else if (t === "nomor") {
          if (!ol) { ol = document.createElement("ol"); ol.className = "lap-nomor"; wadah.appendChild(ol); }
          ol.appendChild(el2("li", "", sitasi(inline(c))));
        } else if (t === "tabel") {
          const w = document.createElement("figure");
          w.className = "tabel-gulir lap-tabel";
          if (c.getAttribute("judul")) w.appendChild(el2("figcaption", "", esc(c.getAttribute("judul"))));
          const tb = tabel(c);
          tb.querySelectorAll("td,th").forEach(function (x) { x.innerHTML = sitasi(x.innerHTML); });
          w.appendChild(tb);
          wadah.appendChild(w);
        } else if (t === "kode") {
          const pre = document.createElement("pre");
          pre.className = "lap-kode";
          pre.textContent = c.textContent.replace(/^\n+|\s+$/g, "");
          wadah.appendChild(pre);
        } else if (t === "sumber") {
          const h = esc(c.textContent.trim()).replace(/\[?(B?\d+)\]?/g, function (_, n) { return '<a class="sitasi" href="#ref-' + n + '">[' + n + "]</a>"; });
          wadah.appendChild(el2("p", "lap-sumber", "<em>Sumber: " + h + "</em>"));
        } else if (t === "tautan") {
          const u = c.getAttribute("url") || "";
          if (/^https?:\/\//.test(u)) wadah.appendChild(el2("p", "lap-tautan", '<a href="' + esc(u) + '" target="_blank" rel="noopener">' + esc(c.textContent.trim() || u) + "</a>"));
        } else if (t === "ref") {
          const li = document.createElement("li");
          li.id = "ref-" + c.getAttribute("no");
          const u = c.getAttribute("url");
          let h = inline(c);
          if (u && /^https?:\/\//.test(u)) {
            const a = '<a href="' + esc(u) + '" target="_blank" rel="noopener">' + esc(u) + "</a>";
            h = h.indexOf(esc(u)) >= 0 ? h.replace(esc(u), a) : h + " " + a;
          }
          li.innerHTML = '<span class="no mono">[' + esc(c.getAttribute("no")) + "]</span><span>" + h + "</span>";
          if (!ol || ol.className !== "ref") { ol = document.createElement("ol"); ol.className = "ref"; wadah.appendChild(ol); }
          ol.appendChild(li);
        } else if (t === "subsub") {
          const id = "lap-" + (++nId);
          const h = el2("h4", "", esc(c.getAttribute("judul")));
          h.id = id;
          wadah.appendChild(h);
          isiBlok(wadah, c);
        }
      });
    }

    function itemToc(id, teks, kelas) {
      const li = document.createElement("li");
      if (kelas) li.className = kelas;
      li.innerHTML = '<a href="#' + id + '">' + esc(teks) + "</a>";
      return li;
    }

    Array.from(ll.children).forEach(function (b) {
      const sec = document.createElement("section");
      sec.className = "lap-bab";
      if (b.tagName === "bab") {
        const id = "bab-" + b.getAttribute("no");
        sec.id = id;
        sec.innerHTML = "<h2><span>BAB " + esc(b.getAttribute("no")) + "</span>" + esc(b.getAttribute("judul").toUpperCase()) + "</h2>";
        const li = itemToc(id, "BAB " + b.getAttribute("no") + " " + b.getAttribute("judul"));
        const sub = document.createElement("ol");
        anak(b, "sub").forEach(function (s) {
          const sid = "lap-" + (++nId);
          const h = el2("h3", "", esc(s.getAttribute("judul")));
          h.id = sid;
          sec.appendChild(h);
          const sli = itemToc(sid, s.getAttribute("judul"));
          const ss = anak(s, "subsub");
          const startId = nId;
          isiBlok(sec, s);
          if (ss.length) {
            const o = document.createElement("ol");
            ss.forEach(function (x, j) { o.appendChild(itemToc("lap-" + (startId + j + 1), x.getAttribute("judul"))); });
            sli.appendChild(o);
          }
          sub.appendChild(sli);
        });
        li.appendChild(sub);
        tl.appendChild(li);
      } else if (b.tagName === "bagian") {
        const judul = b.getAttribute("judul") || "";
        const id = judul.toLowerCase().indexOf("pustaka") >= 0 ? "daftar-pustaka" : "bagian-" + judul.toLowerCase().replace(/[^a-z0-9]+/g, "-");
        sec.id = id;
        sec.innerHTML = "<h2><span>&nbsp;</span>" + esc(judul.toUpperCase()) + "</h2>";
        isiBlok(sec, b);
        tl.appendChild(itemToc(id, judul.charAt(0) + judul.slice(1).toLowerCase()));
      } else return;
      doc.appendChild(sec);
    });

    pasangLaporan(toc, tl, doc);
  }

  function pasangLaporan(toc, tl, doc) {
    // daftar isi khusus cetak, diletakkan setelah halaman sampul
    const tocCetak = document.createElement("section");
    tocCetak.className = "toc-cetak";
    tocCetak.innerHTML = "<h2>DAFTAR ISI</h2>";
    tocCetak.appendChild(tl.cloneNode(true));
    doc.querySelector(".lap-sampul").after(tocCetak);

    const cetak = el2("button", "cetak", "Cetak / simpan PDF");
    cetak.type = "button";
    cetak.addEventListener("click", function () { try { window.print(); } catch (e) { /* diabaikan */ } });
    toc.appendChild(cetak);

    toc.addEventListener("click", function (e) {
      const a = e.target.closest("a");
      if (!a) return;
      e.preventDefault();
      const t = document.getElementById(a.getAttribute("href").slice(1));
      if (t) t.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    doc.addEventListener("click", function (e) {
      const a = e.target.closest("a.sitasi");
      if (!a) return;
      e.preventDefault();
      const t = document.getElementById(a.getAttribute("href").slice(1));
      if (t) { t.scrollIntoView({ behavior: "smooth", block: "center" }); t.classList.add("sorot"); setTimeout(function () { t.classList.remove("sorot"); }, 1800); }
    });

    lapIsi.appendChild(toc);
    lapIsi.appendChild(doc);
  }

  function sitasi(h) { return h.replace(/\[(B?\d+)\]/g, function (_, n) { return '<a class="sitasi" href="#ref-' + n + '">[' + n + "]</a>"; }); }

  // ---------------- Utilitas ----------------
  function artikel(kelas) { const a = document.createElement("article"); a.className = "slide " + kelas; return a; }
  function anak(n, nama) { return Array.from(n.children).filter(function (x) { return x.tagName === nama; }); }
  function teksAnak(n, nama) { const c = anak(n, nama)[0]; return c ? c.textContent.trim() : ""; }
  function el2(tag, kelas, html) { const e = document.createElement(tag); if (kelas) e.className = kelas; e.innerHTML = html; return e; }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function inline(node) {
    let h = "";
    node.childNodes.forEach(function (n) {
      if (n.nodeType === 3) h += esc(n.nodeValue.replace(/\s+/g, " "));
      else if (n.nodeType === 1) {
        const d = inline(n);
        if (n.tagName === "b") h += "<strong>" + d + "</strong>";
        else if (n.tagName === "i") h += "<em>" + d + "</em>";
        else if (n.tagName === "kode" || n.tagName === "code") h += "<code>" + d + "</code>";
        else if (n.tagName === "br") h += "<br>";
        else h += d;
      }
    });
    return h.trim();
  }

  // ---------------- Navigasi ----------------
  // Animasi transisi berganti-ganti: setiap slide punya efek masuknya sendiri.
  // "overlay" = lapisan menutup layar, slide berganti di baliknya, lalu lapisan dibuka.
  // "langsung" = slide lama dan baru dianimasikan bersamaan.
  const EFEK = {
    pesawat:  { jenis: "overlay", el: "terbang", t1: 700, t2: 1650 },
    iris:     { jenis: "langsung", d: 950 },
    tirai:    { jenis: "overlay", el: "fx-tirai", t1: 620, t2: 1350 },
    kubus:    { jenis: "langsung", d: 1000 },
    mozaik:   { jenis: "overlay", el: "fx-mozaik", t1: 720, t2: 1500 },
    diagonal: { jenis: "langsung", d: 900 },
    roket:    { jenis: "overlay", el: "fx-roket", t1: 760, t2: 1700 },
    zoom:     { jenis: "langsung", d: 900 },
    pintu:    { jenis: "overlay", el: "fx-pintu", t1: 650, t2: 1400 }
  };
  const URUTAN = ["pesawat", "iris", "tirai", "kubus", "mozaik", "diagonal", "roket", "zoom", "pintu"];
  const dekEl = document.getElementById("dek");
  let timerPindah = [];

  // ubin mozaik dibuat sekali
  (function () {
    const mz = document.getElementById("fx-mozaik"), K = 12, B = 7;
    for (let r = 0; r < B; r++) for (let c = 0; c < K; c++) {
      const u = document.createElement("i");
      u.style.setProperty("--a", String(c + r));
      u.style.setProperty("--b", String((K - 1 - c) + r));
      mz.insertBefore(u, mz.lastElementChild);
    }
  })();

  function setKelas(el, kelas) {
    el.className = el.dataset.dasar;
    void el.offsetWidth; // mulai ulang animasi CSS
    if (kelas) el.className = el.dataset.dasar + " " + kelas;
  }
  ["terbang", "fx-tirai", "fx-mozaik", "fx-roket", "fx-pintu"].forEach(function (id) {
    const el = document.getElementById(id);
    el.dataset.dasar = el.className;
  });

  function bersihkanTransisi() {
    timerPindah.forEach(clearTimeout); timerPindah = [];
    Object.keys(EFEK).forEach(function (k) { if (EFEK[k].el) setKelas(document.getElementById(EFEK[k].el), ""); });
    slides.forEach(function (s) { s.el.className = s.el.className.replace(/\b(masuk|keluar)-\w+/g, "").replace(/\bmuncul\b/g, "").trim(); });
    dekEl.classList.remove("mundur");
  }

  function tampilkan(baru, arah) {
    if (!slides.length || baru < 0 || baru >= slides.length) return;
    if (sedangPindah && arah !== 0) return;
    const lamaI = indeks, lama = slides[lamaI].el, target = slides[baru].el;
    indeks = baru;
    if (arah === 0 || lama === target) {
      bersihkanTransisi(); sedangPindah = false;
      slides.forEach(function (s) { s.el.classList.remove("aktif"); });
      target.classList.add("aktif");
      perbaruiHud(target);
    } else {
      bersihkanTransisi();
      sedangPindah = true;
      const nama = URUTAN[(arah > 0 ? baru : lamaI) % URUTAN.length];
      const fx = EFEK[nama], mundur = arah < 0 ? " mundur" : "";
      if (fx.jenis === "overlay") {
        const lap = document.getElementById(fx.el);
        setKelas(lap, "tutup" + mundur);
        timerPindah = [
          setTimeout(function () {
            lama.classList.remove("aktif");
            target.classList.add("aktif", "muncul");
            perbaruiHud(target);
            setKelas(lap, "buka" + mundur);
          }, fx.t1),
          setTimeout(function () { sedangPindah = false; }, fx.t1 + 400),
          setTimeout(function () { setKelas(lap, ""); target.classList.remove("muncul"); }, fx.t2)
        ];
      } else {
        dekEl.classList.toggle("mundur", arah < 0);
        lama.classList.add("keluar-" + nama);
        target.classList.add("aktif", "masuk-" + nama);
        perbaruiHud(target);
        timerPindah = [setTimeout(function () {
          lama.classList.remove("aktif", "keluar-" + nama);
          target.classList.remove("masuk-" + nama);
          dekEl.classList.remove("mundur");
          sedangPindah = false;
        }, fx.d)];
      }
    }
    try { history.replaceState(null, "", "#s" + (indeks + 1)); } catch (e) { /* diabaikan */ }
  }

  function buatNomor() {
    const wadah = document.getElementById("nomor");
    slides.forEach(function (s, i) {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = String(i + 1);
      b.title = s.label;
      b.setAttribute("aria-label", "Slide " + (i + 1) + ": " + s.label);
      b.addEventListener("click", function () { if (i !== indeks) tampilkan(i, i > indeks ? 1 : -1); });
      wadah.appendChild(b);
    });
  }

  function perbaruiHud(target) {
    const n = slides.length;
    document.querySelectorAll("#nomor button").forEach(function (b, i) {
      b.classList.toggle("aktif", i === indeks);
      if (i === indeks) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current");
    });
    document.getElementById("hud-no").textContent = String(indeks + 1).padStart(2, "0") + " / " + String(n).padStart(2, "0");
    document.getElementById("isi-progres").style.transform = "scaleX(" + ((indeks + 1) / n) + ")";
    const kelasEl = target.classList;
    document.getElementById("hud").classList.toggle("sembunyi", kelasEl.contains("sampul"));
    document.getElementById("stage").classList.toggle("polos", kelasEl.contains("sampul"));
    const bab = target.dataset.bab;
    const rb = document.getElementById("rel-bab");
    rb.hidden = !bab;
    if (bab) rb.innerHTML = bab === "DP" ? "<small>DAFTAR</small><b>DP</b>" : "<small>BAB</small><b>" + esc(bab) + "</b>";
  }
  function maju() { tampilkan(indeks + 1, 1); }
  function mundur() { tampilkan(indeks - 1, -1); }
  document.getElementById("berikut").addEventListener("click", maju);
  document.getElementById("sebelum").addEventListener("click", mundur);

  document.addEventListener("keydown", function (e) {
    const lap = document.body.classList.contains("mode-laporan");
    if (e.key === "l" || e.key === "L") { gantiMode(lap ? "presentasi" : "laporan"); return; }
    if (lap) return;
    if (e.key === "Escape") { tutupMenu(); return; }
    switch (e.key) {
      case "ArrowRight": case "PageDown": case " ": e.preventDefault(); maju(); break;
      case "ArrowLeft": case "PageUp": e.preventDefault(); mundur(); break;
      case "Home": tampilkan(0, -1); break;
      case "End": tampilkan(slides.length - 1, 1); break;
      case "f": case "F": layarPenuh(); break;
      case "m": case "M": menu.hidden ? bukaMenu() : tutupMenu(); break;
    }
  });

  let xAwal = null;
  viewport.addEventListener("touchstart", function (e) { xAwal = e.touches[0].clientX; }, { passive: true });
  viewport.addEventListener("touchend", function (e) {
    if (xAwal === null) return;
    const dx = e.changedTouches[0].clientX - xAwal;
    if (Math.abs(dx) > 50) (dx < 0 ? maju : mundur)();
    xAwal = null;
  });

  // sembunyikan kontrol saat mouse diam
  let timerDiam = null;
  function aktifkanKontrol() {
    document.body.classList.remove("diam");
    clearTimeout(timerDiam);
    timerDiam = setTimeout(function () { document.body.classList.add("diam"); }, 3000);
  }
  document.addEventListener("mousemove", aktifkanKontrol);
  aktifkanKontrol();

  document.querySelectorAll(".mode-btn").forEach(function (b) {
    b.addEventListener("click", function () { gantiMode(b.dataset.mode); });
  });
  function gantiMode(mode) {
    const lap = mode === "laporan";
    document.body.classList.toggle("mode-laporan", lap);
    document.body.classList.toggle("mode-presentasi", !lap);
    document.getElementById("laporan").hidden = !lap;
    tutupMenu();
    if (lap) window.scrollTo(0, 0); else skala();
  }

  document.getElementById("tombol-layar").addEventListener("click", layarPenuh);
  function layarPenuh() {
    try {
      if (!document.fullscreenElement) document.documentElement.requestFullscreen();
      else document.exitFullscreen();
    } catch (e) { /* diabaikan */ }
  }

  function skala() {
    const s = Math.min(viewport.clientWidth / LEBAR, viewport.clientHeight / TINGGI);
    stage.style.transform = "translate(-50%, -50%) scale(" + s + ")";
  }
  window.addEventListener("resize", skala);
  document.addEventListener("fullscreenchange", skala);
})();
