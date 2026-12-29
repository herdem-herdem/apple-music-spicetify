// Apple Music Spicetify — Apple Music düzenine yakın Spicetify teması (yardımcı betik)
// Görevleri:
//  * Çalma/duraklatma, karıştırma, tekrar ve sessiz durumunu <html> üzerine yazar,
//    böylece CSS doğru özgün simgeyi gösterir.
//  * Çalan şarkının kapağını, adını ve sanatçısını CSS değişkenlerine koyar.
//  * Kenar çubuğuna Apple düzeninde arama alanı ve gezinme listesi ekler
//    (Ana Sayfa, Yeni, Kitaplık bölümü, Çalma Listeleri) ve altta ayarlar düğmesi.
//  * İçerik alanının sol üstüne geri/ileri okları ekler.
//  * Sözler sayfasında satırları işaretler (etkin / geçmiş / sıradaki) ve
//    solda kapak + şarkı bilgisi gösterir.
//  * Açık renk şeması seçildiyse <html>'e mel-light sınıfını ekler.
//  * (v5) Kenar çubuğunda "Çalma Listeleri" altında sade, 28px'lik kendi listesini kurar;
//    Spotify'ın kitaplık listesi yalnızca bir Kitaplık öğesi seçiliyken görünür.
//  * (v5) Araç çubuğu ekranının ikinci satırına albüm adını ekler ("Sanatçı — Albüm").
//  * (v5) Tam ekran sözlerde kaydırıcıyı ve sağ üst düğmeleri işaretler (CSS soldurma ve buzlu düğmeler).
// Her şey savunmacı yazıldı: bir öğe bulunamazsa sessizce bekler, hiçbir zaman hata fırlatmaz.
(function appleMusicSpicetify() {
  const S = window.Spicetify;
  if (!S || !S.Player || !S.Player.addEventListener || !S.Player.getRepeat || !S.Platform || !document.body) {
    setTimeout(appleMusicSpicetify, 300);
    return;
  }

  const root = document.documentElement;
  const safe = (fn) => function () {
    try { return fn.apply(this, arguments); } catch (e) { /* Apple Music Spicetify: sessizce geç */ }
  };
  const $ = (sel, el) => { try { return (el || document).querySelector(sel); } catch (e) { return null; } };
  const $$ = (sel, el) => { try { return Array.from((el || document).querySelectorAll(sel)); } catch (e) { return []; } };

  function cssString(text) {
    return '"' + String(text || "").replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\n/g, " ") + '"';
  }

  function imageUrl(uri) {
    if (!uri) return "";
    if (uri.startsWith("spotify:image:")) return "https://i.scdn.co/image/" + uri.slice("spotify:image:".length);
    if (uri.startsWith("spotify:mosaic:")) {
      const id = uri.slice("spotify:mosaic:".length).split(/[:,]/)[0];
      return "https://i.scdn.co/image/" + id;
    }
    return uri;
  }

  // ---------- Dil ----------
  const TEXTS = {
    en: {
      search: "Search", home: "Home", browse: "New", library: "Library", recent: "Recently Added",
      artists: "Artists", albums: "Albums", songs: "Songs", playlists: "Playlists", allPlaylists: "All Playlists",
      settings: "Settings", back: "Back", forward: "Forward", play: "Play", shuffle: "Shuffle",
    },
    tr: {
      search: "Ara", home: "Ana Sayfa", browse: "Yeni", library: "Kitaplık", recent: "Son Eklenenler",
      artists: "Sanatçılar", albums: "Albümler", songs: "Şarkılar", playlists: "Çalma Listeleri", allPlaylists: "Tüm Çalma Listeleri",
      settings: "Ayarlar", back: "Geri", forward: "İleri", play: "Çal", shuffle: "Karıştır",
    },
    de: { search: "Suchen", home: "Home", browse: "Neu", library: "Mediathek", recent: "Zuletzt hinzugefügt", artists: "Künstler:innen", albums: "Alben", songs: "Titel", playlists: "Playlists", allPlaylists: "Alle Playlists", settings: "Einstellungen", back: "Zurück", forward: "Vor", play: "Wiedergeben", shuffle: "Zufällig" },
    fr: { search: "Rechercher", home: "Accueil", browse: "Nouveautés", library: "Bibliothèque", recent: "Ajouts récents", artists: "Artistes", albums: "Albums", songs: "Morceaux", playlists: "Playlists", allPlaylists: "Toutes les playlists", settings: "Réglages", back: "Retour", forward: "Suivant", play: "Lecture", shuffle: "Aléatoire" },
    es: { search: "Buscar", home: "Inicio", browse: "Novedades", library: "Biblioteca", recent: "Añadido recientemente", artists: "Artistas", albums: "Álbumes", songs: "Canciones", playlists: "Playlists", allPlaylists: "Todas las playlists", settings: "Ajustes", back: "Atrás", forward: "Adelante", play: "Reproducir", shuffle: "Aleatorio" },
  };
  let T = TEXTS.en;
  const updateLocale = safe(function () {
    const lang = ((S.Locale && S.Locale.getLocale && S.Locale.getLocale()) || navigator.language || "en").toLowerCase().slice(0, 2);
    T = Object.assign({}, TEXTS.en, TEXTS[lang] || {});
    root.style.setProperty("--mel-txt-play", cssString(T.play));
    root.style.setProperty("--mel-txt-shuffle", cssString(T.shuffle));
    root.style.setProperty("--mel-txt-home", cssString(T.home));
  });

  // ---------- Çalan şarkı ----------
  // (v10) Spicetify.Player.data ilk oynatıcı olayına kadar boş kalabiliyor (ör. sayfa yenilenince,
  // müzik duraklatılmışken). O zaman şarkıyı doğrudan Spotify'ın PlayerAPI durumundan oku.
  const currentItem = () => {
    const d = S.Player.data;
    const it = d && (d.item || d.track);
    if (it) return it;
    try {
      const P = S.Platform && S.Platform.PlayerAPI;
      const st = P && (P.getState ? P.getState() : P._state);
      return (st && st.item) || null;
    } catch (e) { return null; }
  };
  let lastKey = null;
  let npvWatchUntil = 0;
  const updateTrack = safe(function () {
    const item = currentItem();
    const meta = (item && item.metadata) || {};
    const img = imageUrl(meta.image_xlarge_url || meta.image_large_url || meta.image_url ||
      (item && item.images && item.images[0] && item.images[0].url));
    const key = (item && item.uri) + "|" + img;
    if (key === lastKey) return;
    // Şarkı değişince Spotify sağdaki "Şu an çalan" panelini kendiliğinden açabiliyor: birkaç saniye izle
    if (lastKey !== null) npvWatchUntil = Date.now() + 5000;
    if (img) lastKey = key;
    root.style.setProperty("--mel-cover", img ? 'url("' + img + '")' : "none");
    const title = meta.title || (item && item.name) || "";
    const artist = meta.artist_name || (item && item.artists && item.artists.map((a) => a.name).join(", ")) || "";
    root.style.setProperty("--mel-title", cssString(title));
    root.style.setProperty("--mel-artist", cssString(artist));
    lyricSide.update(img, title, artist);
  });

  const updateState = safe(function () {
    root.classList.toggle("mel-playing", !!S.Player.isPlaying());
    root.classList.toggle("mel-shuffle", !!S.Player.getShuffle());
    root.dataset.melRepeat = String(S.Player.getRepeat() || 0);
    root.classList.toggle("mel-muted", !!S.Player.getMute() || S.Player.getVolume() === 0);
  });

  const updateScheme = safe(function () {
    const scheme = (S.Config && S.Config.color_scheme) || "";
    root.classList.toggle("mel-light", /light/i.test(scheme));
  });

  // ---------- Gezinme yardımcıları ----------
  const History = () => S.Platform && S.Platform.History;
  const go = safe(function (path) {
    const H = History();
    if (H && H.push) H.push(path);
  });
  const currentPath = () => {
    const H = History();
    return (H && H.location && H.location.pathname) || "/";
  };

  // Spotify'ın (gizli) kitaplık süzgeç çipleri
  const CHIP = {
    playlists: /playlist|çalma|wiedergabe|liste de lecture|listas/i,
    albums: /album|albüm|álbum/i,
    artists: /artist|sanatçı|künstler|artiste/i,
  };
  const chipOptions = () => $$('#Desktop_LeftSidebar_Id [role="listbox"] [role="option"]');
  const selectedChip = () => {
    const sel = $('#Desktop_LeftSidebar_Id [role="listbox"] [aria-checked="true"]');
    if (!sel) return null;
    const txt = sel.textContent || "";
    for (const k of Object.keys(CHIP)) if (CHIP[k].test(txt)) return k;
    return "other";
  };
  const clickChip = (re) => {
    const opt = chipOptions().find((o) => re.test(o.textContent || ""));
    if (opt) { opt.click(); return true; }
    return false;
  };
  const setFilter = safe(function (name) {
    const cur = selectedChip();
    if (cur === name) return;
    if (cur) {
      // önce mevcut süzgeci kaldır, sonra yenisini seç
      clickChip(cur === "other" ? /./ : CHIP[cur]);
      if (name) setTimeout(safe(() => clickChip(CHIP[name])), 350);
    } else if (name) {
      clickChip(CHIP[name]);
    }
    setTimeout(updateNavActive, 500);
  });

  // ---------- Kenar çubuğu: arama + gezinme ----------
  const NAV_ID = "mel-sidenav";
  const navItems = () => [
    { id: "home", label: T.home, icon: "home", act: () => go("/"), active: (p) => p === "/" },
    { id: "browse", label: T.browse, icon: "browse", act: () => go("/search"), active: (p) => p === "/search" },
    { header: T.library },
    { id: "recent", label: T.recent, icon: "recent", act: () => setFilter(null), active: (p, f) => !f },
    { id: "artists", label: T.artists, icon: "artists", act: () => setFilter("artists"), active: (p, f) => f === "artists" },
    { id: "albums", label: T.albums, icon: "albums", act: () => setFilter("albums"), active: (p, f) => f === "albums" },
    { id: "songs", label: T.songs, icon: "songs", act: () => go("/collection/tracks"), active: (p) => p.startsWith("/collection/tracks") },
    { header: T.playlists, create: true },
    { id: "playlists", label: T.allPlaylists, icon: "playlists", act: () => setFilter("playlists"), active: (p, f) => f === "playlists" },
  ];

  let searchTimer = null;
  // Kullanıcı arama alanında yazmak istiyor mu? (başka yere tıklama / Esc / Tab ile kapanır)
  let searchWanted = false;
  const searchInput = () => $("#" + NAV_ID + " .mel-search input");
  const searchGo = safe(function () {
    clearTimeout(searchTimer);
    const input = searchInput();
    const q = input ? input.value.trim() : "";
    const path = q ? "/search/" + encodeURIComponent(q) : "/search";
    const H = History();
    if (!H) return;
    const cur = currentPath();
    if (cur === path || decodeURIComponent(cur) === decodeURIComponent(path)) return;
    // arama sayfasındayken her harf geçmişe yeni kayıt eklemesin
    if (cur.startsWith("/search") && H.replace) H.replace(path); else go(path);
  });
  const isOurSearch = (el) => !!el && el.closest && !!el.closest("#" + NAV_ID + " .mel-search");
  // Başka yere tıklanınca odağı geri getirmeyi bırak
  document.addEventListener("pointerdown", (e) => { if (!isOurSearch(e.target)) searchWanted = false; else searchIntentAt = Date.now(); }, true);
  // (v8) Odak kullanıcıdan mı geldi? (tıklama, Tab ya da ⌘L/K/F). Spotify bir menüyü kapatıp odağı
  // kendiliğinden arama alanına geri verirse sayfa /search'e atlamasın.
  let searchIntentAt = 0;
  document.addEventListener("keydown", (e) => { if (e.key === "Tab") searchIntentAt = Date.now(); }, true);
  // Pencerenin yakalama aşamasında, Spotify'ın kısayol dinleyicilerinden önce:
  // odak bizim arama alanımızdaysa değiştirici tuşsuz tüm tuşları burada durdur.
  const searchKeys = safe(function (e) {
    const input = searchInput();
    if (!input || e.target !== input) return;
    if (e.metaKey || e.ctrlKey) return; // ⌘A/C/V/X/Z ve ⌘L/K/F olduğu gibi kalsın
    e.stopPropagation();
    if (e.type !== "keydown") return;
    if (e.key === "Enter" && !e.isComposing) {
      e.preventDefault();
      searchGo();
    } else if (e.key === "Escape") {
      e.preventDefault();
      clearTimeout(searchTimer);
      searchWanted = false;
      input.value = "";
      if (currentPath().startsWith("/search/")) searchGo(); // URL eşitlemesi metni geri yazmasın
      input.blur();
    } else if (e.key === "Tab") {
      searchWanted = false;
    }
  });
  for (const t of ["keydown", "keyup", "keypress"]) window.addEventListener(t, searchKeys, true);
  // Odak bekçisi: kullanıcı aramada yazarken (tıklama/Tab/Esc olmadan) odak başka bir
  // yere giderse bu Spotify'ın programlı odak taşımasıdır; odağı ve imleci geri ver.
  let searchSel = null;
  const restoreSearchFocus = safe(function () {
    const input = searchInput();
    if (!input || !searchWanted || !document.hasFocus() || document.activeElement === input) return;
    const a = document.activeElement;
    if (a && a !== document.body && a.matches && a.matches("input, textarea, select, [contenteditable]:not([contenteditable=false])")) { searchWanted = false; return; }
    input.focus({ preventScroll: true });
    if (searchSel) { try { input.setSelectionRange(searchSel[0], searchSel[1]); } catch (e) { /* yok say */ } }
  });
  document.addEventListener("focusin", (e) => {
    if (!searchWanted || isOurSearch(e.target)) return;
    restoreSearchFocus(); // hemen (bir sonraki tuş kaçmasın)
    setTimeout(restoreSearchFocus, 0); // Spotify ardından tekrar taşırsa
  }, true);
  document.addEventListener("focusout", (e) => { if (searchWanted && isOurSearch(e.target) && !e.relatedTarget) setTimeout(restoreSearchFocus, 0); }, true);
  const buildNav = () => {
    const nav = document.createElement("div");
    nav.id = NAV_ID;
    nav.setAttribute("role", "navigation");

    const box = document.createElement("label");
    box.className = "mel-search";
    const input = document.createElement("input");
    input.type = "search";
    input.placeholder = T.search;
    input.setAttribute("aria-label", T.search);
    input.spellcheck = false;
    input.autocomplete = "off";
    input.addEventListener("input", safe(() => {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(searchGo, 300);
    }));
    // Tuşlar Spotify'ın genel kısayollarına (Boşluk = çal/duraklat, oklar…) ulaşmasın.
    // preventDefault yok: yazma, silme, kopyala/yapıştır normal çalışır.
    for (const t of ["keydown", "keyup", "keypress"]) input.addEventListener(t, (e) => e.stopPropagation());
    input.addEventListener("focus", safe(() => {
      const intended = Date.now() - searchIntentAt < 1500;
      if (!intended) return;
      searchWanted = true;
      if (!input.value && !currentPath().startsWith("/search")) searchGo();
    }));
    // Spotify sayfa değişince odağı ana alana (main) taşıyor: bkz. aşağıdaki focusin bekçisi.
    input.addEventListener("blur", safe(() => {
      if (!searchWanted) return;
      searchSel = [input.selectionStart, input.selectionEnd];
    }));
    box.appendChild(input);
    nav.appendChild(box);

    for (const it of navItems()) {
      if (it.header) {
        const h = document.createElement("div");
        h.className = "mel-nav-header";
        h.textContent = it.header;
        if (it.create) h.dataset.melCreate = "1";
        nav.appendChild(h);
        continue;
      }
      const b = document.createElement("button");
      b.type = "button";
      b.className = "mel-nav-item";
      b.dataset.mel = it.id;
      const ic = document.createElement("span");
      ic.className = "mel-nav-icon mel-ico-" + it.icon;
      ic.setAttribute("aria-hidden", "true");
      const tx = document.createElement("span");
      tx.className = "mel-nav-label";
      tx.textContent = it.label;
      b.append(ic, tx);
      b.addEventListener("click", safe(function () {
        // Kitaplık süzgeçleri yalnızca tıklandığı sayfada vurgulansın (Apple'daki gibi tek seçili öğe)
        if (!["home", "browse", "songs"].includes(it.id)) {
          filterPath = currentPath();
          // Spotify'ın kitaplık listesi yalnızca bir Kitaplık öğesi seçiliyken görünür
          setLibOpen(true);
        } else {
          filterPath = null; // (v10) eski sayfaya dönünce Kitaplık süzgeci yanlışlıkla seçili görünmesin
          setLibOpen(false);
        }
        it.act();
      }));
      nav.appendChild(b);
    }
    return nav;
  };

  let filterPath = null;
  const updateNavActive = safe(function () {
    const nav = document.getElementById(NAV_ID);
    if (!nav) return;
    const p = currentPath();
    const f = selectedChip();
    for (const it of navItems()) {
      if (it.header) continue;
      const b = nav.querySelector('[data-mel="' + it.id + '"]');
      if (!b) continue;
      const isPage = ["home", "browse", "songs"].includes(it.id);
      const on = isPage ? it.active(p, f) && filterPath !== p : filterPath === p && it.active(p, f);
      b.classList.toggle("mel-active", !!on);
    }
    const input = nav.querySelector(".mel-search input");
    if (input && document.activeElement !== input && !searchWanted) {
      const m = p.match(/^\/search\/([^/]+)/);
      input.value = m ? decodeURIComponent(m[1]) : "";
    }
    // "+" (Oluştur) düğmesini Çalma Listeleri başlığının hizasına taşı
    const h = nav.querySelector("[data-mel-create]");
    if (h) {
      const r = h.getBoundingClientRect();
      root.style.setProperty("--mel-create-top", Math.round(r.top + r.height / 2) + "px");
    }
  });

  let navEl = null;
  const ensureNav = safe(function () {
    const host = $("#Desktop_LeftSidebar_Id .main-navBar-mainNav") || $("#Desktop_LeftSidebar_Id nav");
    if (!host) return;
    let nav = document.getElementById(NAV_ID) || navEl;
    if (nav && nav.parentElement === host && nav === host.firstElementChild) return;
    if (nav) {
      // Aynı öğeyi taşı (yeniden kurma): arama metni korunur, odak geri verilir
      const input = nav.querySelector(".mel-search input");
      const had = input && document.activeElement === input;
      const s = had ? input.selectionStart : 0, en = had ? input.selectionEnd : 0;
      host.insertBefore(nav, host.firstChild);
      if (had) { input.focus({ preventScroll: true }); try { input.setSelectionRange(s, en); } catch (e) { /* yok say */ } }
      updateNavActive();
      return;
    }
    nav = navEl = buildNav();
    host.insertBefore(nav, host.firstChild);
    root.classList.add("mel-has-nav");
    updateNavActive();
  });

  // Kenar çubuğunun altında ayarlar düğmesi (profil, bildirimler ve arkadaşlar
  // Spotify'ın kendi düğmeleriyle aynı satırda kalır)
  const ensureFooter = safe(function () {
    if (document.getElementById("mel-settings")) return;
    const b = document.createElement("button");
    b.id = "mel-settings";
    b.type = "button";
    b.title = T.settings;
    b.setAttribute("aria-label", T.settings);
    b.addEventListener("click", safe(() => go("/preferences")));
    document.body.appendChild(b);
  });

  // ---------- Geri / ileri okları ----------
  const ensureHistory = safe(function () {
    const mv = $(".Root__main-view");
    if (!mv) return;
    let box = document.getElementById("mel-history");
    if (box && box.parentElement === mv) return;
    if (box) box.remove();
    box = document.createElement("div");
    box.id = "mel-history";
    const mk = (dir, label, fn) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "mel-hist mel-hist-" + dir;
      b.setAttribute("aria-label", label);
      b.title = label;
      b.addEventListener("click", safe(fn));
      return b;
    };
    box.append(
      mk("back", T.back, () => { const H = History(); if (H && H.goBack) H.goBack(); }),
      mk("fwd", T.forward, () => { const H = History(); if (H && H.goForward) H.goForward(); })
    );
    mv.appendChild(box);
    updateHistory();
  });
  const updateHistory = safe(function () {
    const H = History();
    const box = document.getElementById("mel-history");
    if (!H || !box) return;
    const canBack = H.canGo ? H.canGo(-1) : true;
    const canFwd = H.canGo ? H.canGo(1) : true;
    box.querySelector(".mel-hist-back").disabled = !canBack;
    box.querySelector(".mel-hist-fwd").disabled = !canFwd;
  });

  // ---------- Sözler: satır işaretleme + sol taraf ----------
  const lyricSide = {
    el: null,
    img: "", title: "", artist: "",
    ensure: safe(function (host) {
      const mv = host || $(".Root__main-view");
      if (!mv) return null;
      if (this.el && this.el.parentElement === mv) return this.el;
      if (this.el) this.el.remove();
      const el = document.createElement("div");
      el.id = "mel-lyric-side";
      el.setAttribute("aria-hidden", "true");
      const im = document.createElement("img");
      im.alt = "";
      im.draggable = false;
      const t = document.createElement("div");
      t.className = "mel-ls-title";
      const a = document.createElement("div");
      a.className = "mel-ls-artist";
      el.append(im, t, a);
      mv.appendChild(el);
      this.el = el;
      this.render();
      return el;
    }),
    update(img, title, artist) {
      this.img = img || ""; this.title = title || ""; this.artist = artist || "";
      this.render();
    },
    render: safe(function () {
      if (!this.el) return;
      const im = this.el.querySelector("img");
      if (this.img && im.getAttribute("src") !== this.img) im.src = this.img;
      im.style.visibility = this.img ? "visible" : "hidden";
      this.el.querySelector(".mel-ls-title").textContent = this.title;
      this.el.querySelector(".mel-ls-artist").textContent = this.artist;
    }),
  };

  const parseAlpha = (c) => {
    const m = /rgba?\(([^)]+)\)/.exec(c || "");
    if (!m) return 1;
    const p = m[1].split(",").map((x) => parseFloat(x));
    return p.length > 3 ? p[3] : 1;
  };
  let lyricWrap = null;
  const markLyrics = safe(function () {
    // İki yer: ana görünümdeki sözler sayfası ya da tam ekran ("sinema") sözler katmanı
    let box = $('.Root__main-view [style*="--lyrics-color-active"]');
    let host = box ? $(".Root__main-view") : null;
    if (!box) {
      const cin = $('[style*="--cinema-mode-bg-color-from"]');
      const cbox = cin && cin.querySelector('[style*="--lyrics-color-active"]');
      if (cbox) {
        let top = cin;
        while (top.parentElement && !top.parentElement.classList.contains("Root__top-container")) top = top.parentElement;
        if (top.parentElement) { box = cbox; host = top; }
      }
    }
    const cinema = !!box && host && !host.classList.contains("Root__main-view");
    root.classList.toggle("mel-lyrics-open", !!box);
    root.classList.toggle("mel-cinema", cinema);
    for (const h of $$(".mel-lyr-host")) if (h !== host) h.classList.remove("mel-lyr-host");
    if (!box) { lyricWrap = null; return; }
    host.classList.add("mel-lyr-host");
    lyricSide.ensure(host);
    // satır kabı: en çok doğrudan çocuğa sahip öğe
    if (!lyricWrap || !box.contains(lyricWrap)) {
      let best = null, n = 0;
      for (const d of box.querySelectorAll("div")) {
        if (d.children.length > n) { n = d.children.length; best = d; }
      }
      lyricWrap = n >= 3 ? best : null;
      if (lyricWrap) lyricWrap.classList.add("mel-lyr-wrap");
    }
    if (!lyricWrap) return;
    const lines = Array.from(lyricWrap.children).filter((l) => !l.querySelector("p"));
    // Etkin satır tam opak beyaz; geçmiş satırlar 0.3, sıradakiler 0.35 saydamlıkta (CSS'te ayarlı)
    let active = -1;
    const alphas = lines.map((l) => parseAlpha(getComputedStyle(l.firstElementChild || l).color));
    alphas.forEach((a, i) => { if (a > 0.95 && active < 0) active = i; });
    let ref = active;
    if (ref < 0) { ref = alphas.findIndex((a) => a > 0.32); if (ref < 0) ref = lines.length; }
    lines.forEach((l, i) => {
      l.classList.add("mel-lyr-line");
      l.classList.toggle("mel-lyr-active", i === active);
      l.classList.toggle("mel-lyr-past", i < ref && i !== active);
      l.classList.toggle("mel-lyr-next", i > ref || (active < 0 && i === ref));
      const d = Math.min(4, Math.abs(i - ref));
      if (l.dataset.melDist !== String(d)) l.dataset.melDist = String(d);
    });
  });

  // ---------- Sağ panel: Apple'da "Şu an çalan" görünümü yok ----------
  let npvLastClick = 0;
  const closeNowPlayingViewOnce = safe(function () {
    if (Date.now() - npvLastClick < 1500) return;
    const panel = $("#Desktop_PanelContainer_Id");
    if (!panel) return;
    const label = panel.getAttribute("aria-label") || "";
    const isNpv = /now playing|şu an çal|wiedergabe|en cours|reproduciendo/i.test(label) || !!panel.querySelector('[data-testid="lyrics-npv-section"]');
    if (!isNpv) return;
    // Panel gerçekten açık ve görünürse kapat; aksi halde dokunma (yeniden açmasın)
    const side = panel.closest(".Root__right-sidebar") || $(".Root__right-sidebar");
    if (!side || side.getBoundingClientRect().width < 50) return;
    const toggle = $('[data-testid="control-button-npv"]');
    if (toggle) {
      if (toggle.getAttribute("aria-pressed") !== "false") { npvLastClick = Date.now(); toggle.click(); }
      return;
    }
    // (v5) Panelin kendi "Gizle" düğmesi önce denenir; bu sürümde npv düğmesi yok
    const close = panel.querySelector('button[aria-label*="hide" i][aria-label*="view" i], button[aria-label*="gizle" i], button[aria-label*="close" i], button[aria-label*="kapat" i]');
    if (close) { npvLastClick = Date.now(); close.click(); return; }
    const cover = $('[data-testid="now-playing-widget-v2"] [data-testid="cover-art-button"]') ||
      $('.Root__now-playing-bar [data-testid="cover-art-button"]');
    if (cover) { npvLastClick = Date.now(); cover.click(); }
  });

  // ---------- Albüm sayfası: şarkı sayısı ve süre listenin altında ----------
  const updateAlbumMeta = safe(function () {
    const page = $('section[data-testid="album-page"]');
    if (!page) return;
    const md = page.querySelector(".main-entityHeader-metaData");
    if (!md) return;
    const parts = Array.from(md.querySelectorAll(':scope > div:last-child > span:not([class*="divider"])'))
      // (v9) Ayraç span'ları ("," "•") sınıf adında "divider" taşımıyor; yalnız noktalama olanları at
      .map((s) => (s.textContent || "").trim()).filter((t) => t && !/^[,•·|]+$/.test(t));
    root.style.setProperty("--mel-album-meta", cssString(parts.join(", ")));
  });

  // ---------- v5: Kenar çubuğunda sade çalma listesi listesi (Apple düzeni) ----------
  // Spotify'ın 63px'lik kitaplık satırları yerine 28px'lik satırlar: küçük kapak + ad.
  // Klasörler küçük bir okla açılıp kapanır. Veri RootlistAPI'den gelir.
  let libOpen = false;
  const setLibOpen = safe(function (on) {
    libOpen = !!on;
    root.classList.toggle("mel-lib-open", libOpen);
    if (!libOpen && selectedChip()) setFilter(null);
    renderPlaylistsActive();
  });

  const PL_ID = "mel-pllist";
  const pl = { items: [], open: {}, sig: "", loading: false };
  try { pl.open = JSON.parse(localStorage.getItem("mel-folders-open") || "{}") || {}; } catch (e) { pl.open = {}; }
  const saveOpen = safe(() => localStorage.setItem("mel-folders-open", JSON.stringify(pl.open)));

  const thumbUrl = (item) => {
    const imgs = (item && item.images) || [];
    // en küçük görsel yeterli (20px gösteriliyor)
    const sorted = imgs.slice().sort((a, b) => (a.width || a.size || 999) - (b.width || b.size || 999));
    const u = (sorted[0] && sorted[0].url) || "";
    if (u.startsWith("spotify:mosaic:")) {
      const ids = u.slice("spotify:mosaic:".length).split(/[:,]/).filter(Boolean);
      return ids.length >= 4 ? "https://mosaic.scdn.co/60/" + ids.slice(0, 4).join("") : imageUrl(u);
    }
    return imageUrl(u);
  };
  const idOf = (uri) => String(uri || "").split(":").pop();
  const pathOf = (item) => {
    const u = String(item.uri || "");
    if (u.includes(":folder:")) return "/folder/" + idOf(u);
    if (u.includes(":playlist:")) return "/playlist/" + idOf(u);
    return null;
  };

  const loadPlaylists = safe(async function () {
    const R = S.Platform && S.Platform.RootlistAPI;
    if (!R || !R.getContents || pl.loading) return;
    pl.loading = true;
    try {
      const c = await R.getContents();
      const clean = (arr) => (arr || [])
        .filter((i) => i && (i.type === "playlist" || i.type === "folder"))
        .map((i) => ({ type: i.type, uri: i.uri, name: i.name || "", img: i.type === "playlist" ? thumbUrl(i) : "", items: i.type === "folder" ? clean(i.items) : null }));
      const items = clean(c && c.items);
      const sig = JSON.stringify(items);
      if (sig !== pl.sig) { pl.sig = sig; pl.items = items; renderPlaylists(); }
    } catch (e) { /* bir sonraki denemede */ }
    pl.loading = false;
  });

  const renderPlaylists = safe(function () {
    const box = document.getElementById(PL_ID);
    if (!box) return;
    const frag = document.createDocumentFragment();
    const add = (items, depth) => {
      for (const it of items) {
        const row = document.createElement("button");
        row.type = "button";
        row.className = "mel-pl-row" + (it.type === "folder" ? " mel-pl-folder" : "");
        row.style.setProperty("--mel-depth", String(depth));
        row.dataset.path = pathOf(it) || "";
        row.title = it.name;
        if (it.type === "folder") {
          const open = !!pl.open[it.uri];
          row.classList.toggle("mel-open", open);
          row.setAttribute("aria-expanded", String(open));
          const ch = document.createElement("span");
          ch.className = "mel-pl-chev";
          ch.setAttribute("aria-hidden", "true");
          row.appendChild(ch);
        }
        const th = document.createElement("span");
        th.className = "mel-pl-thumb";
        th.setAttribute("aria-hidden", "true");
        if (it.img) {
          const im = document.createElement("img");
          im.alt = "";
          im.draggable = false;
          im.loading = "lazy";
          im.src = it.img;
          im.addEventListener("error", safe(() => {
            // mozaik açılmazsa ilk kapağı dene, o da olmazsa kendi simgemiz
            const first = it.img.startsWith("https://mosaic.scdn.co/") ? it.img.split("/").pop().slice(0, 40) : "";
            if (first && !im.dataset.retry) { im.dataset.retry = "1"; im.src = "https://i.scdn.co/image/" + first; return; }
            im.remove(); th.classList.add("mel-pl-glyph");
          }));
          th.appendChild(im);
        } else {
          th.classList.add(it.type === "folder" ? "mel-pl-glyph-folder" : "mel-pl-glyph");
        }
        const nm = document.createElement("span");
        nm.className = "mel-pl-name";
        nm.textContent = it.name;
        row.append(th, nm);
        row.addEventListener("click", safe(function () {
          if (it.type === "folder") {
            pl.open[it.uri] = !pl.open[it.uri];
            if (!pl.open[it.uri]) delete pl.open[it.uri];
            saveOpen();
            renderPlaylists();
            return;
          }
          filterPath = null;
          setLibOpen(false);
          if (row.dataset.path) go(row.dataset.path);
        }));
        frag.appendChild(row);
        if (it.type === "folder" && pl.open[it.uri] && it.items) add(it.items, depth + 1);
      }
    };
    add(pl.items, 0);
    box.replaceChildren(frag);
    renderPlaylistsActive();
  });

  const renderPlaylistsActive = safe(function () {
    const box = document.getElementById(PL_ID);
    if (!box) return;
    const p = currentPath();
    for (const r of box.children) r.classList.toggle("mel-active", !libOpen && !!r.dataset.path && p.startsWith(r.dataset.path));
  });

  const ensurePlaylists = safe(function () {
    const nav = document.getElementById(NAV_ID);
    if (!nav || !nav.parentElement) return;
    let box = document.getElementById(PL_ID);
    if (box && box.previousElementSibling === nav) return;
    if (!box) {
      box = document.createElement("div");
      box.id = PL_ID;
      box.setAttribute("role", "list");
    }
    nav.after(box);
    root.classList.add("mel-has-pllist");
    if (pl.items.length) renderPlaylists(); else loadPlaylists();
  });

  // Çalma listesi değişince (ekleme, silme, yeniden adlandırma) listeyi yenile
  const watchRootlist = safe(function () {
    const R = S.Platform && S.Platform.RootlistAPI;
    const ev = R && R.getEvents && R.getEvents();
    if (!ev) return;
    const onUpd = safe(() => setTimeout(loadPlaylists, 300));
    if (ev.addListener) ev.addListener("update", onUpd);
    else if (ev._emitter && ev._emitter.addListener) ev._emitter.addListener("update", onUpd);
  });

  // ---------- v5: Sayfa türü (CSS kapsamı için) ----------
  const updatePageClass = safe(function () {
    const p = currentPath();
    root.classList.toggle("mel-search-page", p.startsWith("/search"));
  });

  // ---------- v5: Araç çubuğu ekranı ikinci satır "Sanatçı — Albüm" ----------
  const updateNpAlbum = safe(function () {
    const by = $('.Root__now-playing-bar [data-testid="now-playing-widget-v2-byline"]') ||
      $('[data-testid="now-playing-widget-v2-byline"]');
    if (!by) return;
    const item = currentItem();
    const meta = (item && item.metadata) || {};
    const name = meta.album_title || (item && item.album && item.album.name) || "";
    const uri = meta.album_uri || (item && item.album && item.album.uri) || "";
    const isTrack = String((item && item.uri) || "").startsWith("spotify:track:");
    let el = by.querySelector(":scope > .mel-np-album");
    if (!name || !isTrack) { if (el) el.remove(); return; }
    if (!el) {
      el = document.createElement("span");
      el.className = "mel-np-album";
      const sep = document.createElement("span");
      sep.className = "mel-np-sep";
      sep.textContent = " — ";
      const a = document.createElement("a");
      a.draggable = false;
      a.addEventListener("click", safe((e) => {
        e.preventDefault();
        e.stopPropagation();
        const u = a.dataset.uri || "";
        if (u.startsWith("spotify:album:")) go("/album/" + idOf(u));
      }));
      el.append(sep, a);
    }
    const a = el.querySelector("a");
    if (a.textContent !== name) a.textContent = name;
    if (a.dataset.uri !== uri) {
      a.dataset.uri = uri;
      if (uri.startsWith("spotify:album:")) a.setAttribute("href", "/album/" + idOf(uri)); else a.removeAttribute("href");
    }
    if (el.parentElement !== by || el !== by.lastElementChild) by.appendChild(el);
  });

  // ---------- v5: Tam ekran sözler: kaydırıcıyı ve üst düğme çubuğunu işaretle ----------
  const tagCinema = safe(function () {
    // (v8) Kapak / sanatçı görseli kipinde de aynı buzlu düğmeler: katmanın kendisi de kabul edilir
    const host = $(".mel-lyr-host:not(.Root__main-view)") || $(".mel-ovl");
    if (!host) return;
    const box = host.querySelector('[style*="--lyrics-color-active"]');
    if (box) {
      let e = box.parentElement;
      while (e && e !== host) {
        const oy = getComputedStyle(e).overflowY;
        if (oy === "auto" || oy === "scroll") { e.classList.add("mel-lyr-scroller"); break; }
        e = e.parentElement;
      }
    }
    // sağ üstteki düğmeler: sözler kaydırıcısının dışındaki, üstte duran düğme grubu
    for (const b of host.querySelectorAll("button")) {
      if (b.closest(".mel-lyr-scroller") || b.closest("#mel-lyric-side")) continue;
      const r = b.getBoundingClientRect();
      if (r.width === 0 || r.top > 140) continue;
      b.classList.add("mel-cin-btn");
      const grp = b.parentElement && b.parentElement.parentElement;
      if (grp) grp.classList.add("mel-cin-btns");
    }
  });

  // ---------- Kısayollar: ⌘L / ⌘K / ⌘F arama alanına odaklanır ----------
  document.addEventListener("keydown", safe((e) => {
    if (!(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey) return;
    const k = (e.key || "").toLowerCase();
    if (k !== "l" && k !== "k" && k !== "f") return;
    const input = $("#" + NAV_ID + " .mel-search input");
    if (!input) return;
    e.preventDefault();
    e.stopPropagation();
    searchIntentAt = Date.now();
    input.focus();
    input.select();
  }), true);

  // ---------- (v6) macOS pencere düğmeleri: sol üst 84×52'lik bölgeyi boş tut ----------
  // Pencerenin sol üstünü kaplayan bir katman (tam ekran sözler, Şimdi Çalıyor) varsa
  // onun üst satırına .mel-tl-row verilir; CSS soldan boşluk bırakır.
  // Araç çubuğu pencerenin sol kenarına dayanırsa (kenar çubuğu gizli) <html>'e mel-tl-toolbar eklenir.
  const markTopLeft = safe(function () {
    const top = $(".Root__top-container");
    const rows = new Set();
    const ovl = new Set();
    if (top) {
      for (const c of top.children) {
        const cl = c.classList;
        if (cl.contains("Root__nav-bar") || cl.contains("Root__main-view") || cl.contains("Root__now-playing-bar") ||
            cl.contains("Root__right-sidebar") || cl.contains("Root__globalNav")) continue;
        const r = c.getBoundingClientRect();
        // (v7) Pencerenin solunu kaplayan katman (sözler, Şimdi Çalıyor): araç çubuğunun altına alınır
        if (r.x <= 2 && r.width >= 300 && r.height >= 200 && c.children.length && getComputedStyle(c).pointerEvents !== "none") ovl.add(c);
        if (r.x > 2 || r.y > 2 || r.width < 300 || r.height < 200) continue;
        for (const k of c.children) {
          const kr = k.getBoundingClientRect();
          if (kr.x <= 2 && kr.y <= 2 && kr.height > 0 && kr.height <= 120 && kr.width > 200) { rows.add(k); break; }
        }
      }
    }
    for (const el of $$(".mel-tl-row")) if (!rows.has(el)) el.classList.remove("mel-tl-row");
    rows.forEach((el) => el.classList.add("mel-tl-row"));
    for (const el of $$(".mel-ovl")) if (!ovl.has(el)) el.classList.remove("mel-ovl");
    ovl.forEach((el) => el.classList.add("mel-ovl"));
    root.classList.toggle("mel-overlay", ovl.size > 0);
    // (v7) Kenar çubuğu daraltılmış ya da ekran dışındaysa alt bilgi de gizlenir
    const sb = $("#Desktop_LeftSidebar_Id");
    let sbHidden = true;
    if (sb) { const sr = sb.getBoundingClientRect(); sbHidden = sr.width < 160 || sr.right < 160 || sr.x < -2; }
    root.classList.toggle("mel-sb-hidden", sbHidden);
    const bar = $(".Root__now-playing-bar");
    let tb = false;
    if (bar) { const br = bar.getBoundingClientRect(); tb = br.width > 0 && br.x < 90 && br.y < 52; }
    root.classList.toggle("mel-tl-toolbar", tb);
    // (v8) Ana alan darsa (dar pencere ya da sağ panel açık) başlık düzeni küçülür
    const mv = $(".Root__main-view");
    if (mv) { const w = mv.getBoundingClientRect().width; root.classList.toggle("mel-main-narrow", w > 0 && w < 720); }
  });

  // ---------- Olaylar ve döngüler ----------
  S.Player.addEventListener("songchange", safe(() => { updateTrack(); updateState(); }));
  S.Player.addEventListener("onplaypause", updateState);
  try {
    const H = History();
    if (H && H.listen) H.listen(safe(() => { updateNavActive(); updateHistory(); updatePageClass(); renderPlaylistsActive(); setTimeout(updateAlbumMeta, 600); }));
  } catch (e) { /* döngü yeter */ }

  setInterval(safe(() => { updateState(); updateTrack(); updateNpAlbum(); }), 700);
  setInterval(safe(() => { ensureNav(); ensurePlaylists(); ensureFooter(); ensureHistory(); updateNavActive(); updateHistory(); updateAlbumMeta(); updatePageClass(); renderPlaylistsActive(); }), 1000);
  setInterval(markLyrics, 250);
  setInterval(tagCinema, 500);
  setInterval(markTopLeft, 400);
  // (v9) Dar ana alan sınıfı yalnız 400 ms'lik döngüye bağlı kalmasın: açılışta hemen,
  // pencere ya da sağ panel boyut değiştirdiğinde de anında yeniden hesaplanır (iki yönde de).
  setTimeout(markTopLeft, 0);
  window.addEventListener("resize", markTopLeft);
  try {
    const ro = new ResizeObserver(markTopLeft);
    let roTarget = null;
    setInterval(safe(function () {
      const mv = $(".Root__main-view");
      if (mv && mv !== roTarget) { if (roTarget) ro.unobserve(roTarget); ro.observe(mv); roTarget = mv; }
    }), 1000);
  } catch (e) { /* döngü yeter */ }
  // olay dinleyicisi çalışmazsa yedek: liste dakikada bir yenilenir
  setInterval(loadPlaylists, 60000);
  setTimeout(closeNowPlayingViewOnce, 2500);
  setInterval(safe(function () { if (Date.now() < npvWatchUntil) closeNowPlayingViewOnce(); }), 500);

  // Kenar çubuğu yeniden çizilirse hemen geri ekle
  try {
    const mo = new MutationObserver(safe(() => { if (!document.getElementById(NAV_ID)) ensureNav(); if (!document.getElementById(PL_ID)) ensurePlaylists(); }));
    const watch = safe(() => {
      const sb = $("#Desktop_LeftSidebar_Id");
      if (sb) mo.observe(sb, { childList: true, subtree: true });
      else setTimeout(watch, 500);
    });
    watch();
  } catch (e) { /* aralıklı kontrol yeter */ }

  updateLocale();
  updateScheme();
  updateTrack();
  updateState();
  ensureNav();
  ensurePlaylists();
  ensureFooter();
  ensureHistory();
  updatePageClass();
  watchRootlist();
  loadPlaylists();
})();
