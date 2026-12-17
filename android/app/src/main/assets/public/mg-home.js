var __async = (__this, __arguments, generator) => {
  return new Promise((resolve, reject) => {
    var fulfilled = (value) => {
      try {
        step(generator.next(value));
      } catch (e) {
        reject(e);
      }
    };
    var rejected = (value) => {
      try {
        step(generator.throw(value));
      } catch (e) {
        reject(e);
      }
    };
    var step = (x) => x.done ? resolve(x.value) : Promise.resolve(x.value).then(fulfilled, rejected);
    step((generator = generator.apply(__this, __arguments)).next());
  });
};
(function() {
  "use strict";
  const core = () => window.MGCore;
  const browse = () => window.MGBrowse;
  const HERO_INTERVAL = 9e3;
  const ROW_SIZE = 20;
  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function btn(cls, html) {
    const b = el("button", cls);
    b.type = "button";
    if (html) b.innerHTML = html;
    return b;
  }
  const ICONS = {
    live: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="6.5" width="19" height="14" rx="3"/><path d="M8 2.5l4 4 4-4"/><path d="M10 11l5 2.5-5 2.5z" fill="currentColor"/></svg>',
    movies: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="8" width="18" height="12.5" rx="2"/><path d="M3 8l2.5-4.5h3L6 8M10 8l2.5-4.5h3L13 8M17 8l2.5-4.5H21V8"/></svg>',
    series: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="3" width="15" height="13" rx="2.5"/><path d="M3 7v11.5A2.5 2.5 0 0 0 5.5 21H17"/><path d="M11.5 7l4 2.5-4 2.5z" fill="currentColor"/></svg>',
    fav: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 21s-7.5-4.6-9.5-9.2C1 8 3.4 4.5 7 4.5c2 0 3.6 1.1 5 3 1.4-1.9 3-3 5-3 3.6 0 6 3.5 4.5 7.3C19.5 16.4 12 21 12 21z"/></svg>',
    account: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="10" r="3.2"/><path d="M6 18.5c1.4-2.2 3.5-3.3 6-3.3s4.6 1.1 6 3.3"/></svg>',
    logout: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h13l-3-3"/><path d="M20 17H7l3 3"/></svg>',
    refresh: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/></svg>',
    gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15l12.5-7.5z"/></svg>'
  };
  const homeView = document.getElementById("home-view");
  if (!homeView) return;
  homeView.classList.add("mg-home-on");
  const home = el("div", "mg-home");
  const top = el("header", "mg-hh");
  const logo = el("div", "mg-hh-logo");
  const logoImg = el("img");
  logoImg.src = "mg-mark.png";
  logoImg.alt = "";
  const brand = el("div", "mg-hh-brand");
  brand.innerHTML = "MGPLAY<span>ER</span>";
  logo.append(logoImg, brand);
  const tools = el("div", "mg-hh-tools");
  const bRefresh = btn("mg-icon-btn", ICONS.refresh);
  bRefresh.setAttribute("aria-label", "Atualizar lista");
  const bAccount = btn("mg-icon-btn", ICONS.account);
  bAccount.setAttribute("aria-label", "Minha conta");
  const bSettings = btn("mg-icon-btn", ICONS.gear);
  bSettings.setAttribute("aria-label", "Ajustes");
  const clock = el("div", "mg-hh-clock");
  tools.append(bRefresh, bAccount, bSettings, clock);
  top.append(logo, tools);
  const hero = el("section", "mg-hero");
  const heroBg = el("div", "mg-hero-bg");
  const heroBg2 = el("div", "mg-hero-bg");
  const heroShade = el("div", "mg-hero-shade");
  const heroText = el("div", "mg-hero-text");
  const heroKicker = el("div", "mg-hero-kicker", "Lançamento");
  const heroTitle = el("h2", "mg-hero-title", "");
  const heroSub = el("div", "mg-hero-sub", "");
  const heroBtns = el("div", "mg-hero-btns");
  const heroPlay = btn("mg-hero-play", `${ICONS.play}<span>Assistir agora</span>`);
  heroBtns.appendChild(heroPlay);
  const heroDots = el("div", "mg-hero-dots");
  heroText.append(heroKicker, heroTitle, heroSub, heroBtns, heroDots);
  const favPill = btn("mg-hero-favpill", `${ICONS.fav}<span>Canais favoritos</span>`);
  hero.append(heroBg, heroBg2, heroShade, heroText, favPill);
  const tiles = el("nav", "mg-tiles");
  function tile(key, icon, label, cls) {
    const b = btn("mg-tile" + (cls ? " " + cls : ""), `<span class="mg-tile-ico">${icon}</span><span class="mg-tile-label">${label}</span><span class="mg-tile-count"></span>`);
    b.dataset.key = key;
    tiles.appendChild(b);
    return b;
  }
  const tLive = tile("live", ICONS.live, "TV ao Vivo", "primary");
  const tMovies = tile("movies", ICONS.movies, "Filmes");
  const tSeries = tile("series", ICONS.series, "Séries");
  const tFav = tile("fav", ICONS.fav, "Favoritos");
  const tAccount = tile("account", ICONS.account, "Minha conta");
  const tLogout = tile("logout", ICONS.logout, "Trocar lista");
  const rows = el("div", "mg-rows");
  function row(title) {
    const r = el("section", "mg-row");
    const h = el("h3", "mg-row-title", title);
    const track = el("div", "mg-row-track");
    r.append(h, track);
    rows.appendChild(r);
    return { r, track };
  }
  const rowMovies = row("Últimos filmes adicionados");
  const rowSeries = row("Últimas séries adicionadas");
  const foot = el("footer", "mg-home-foot");
  home.append(top, hero, tiles, rows, foot);
  homeView.appendChild(home);
  const clickHidden = (id) => {
    const b = document.getElementById(id);
    if (b) b.click();
  };
  tLive.addEventListener("click", () => browse().open("live"));
  tMovies.addEventListener("click", () => browse().open("movies"));
  tSeries.addEventListener("click", () => browse().open("series"));
  tFav.addEventListener("click", () => browse().open("live", "fav"));
  favPill.addEventListener("click", () => browse().open("live", "fav"));
  tAccount.addEventListener("click", () => clickHidden("btn-user-avatar"));
  bAccount.addEventListener("click", () => clickHidden("btn-user-avatar"));
  bSettings.addEventListener("click", () => clickHidden("btn-user-avatar"));
  tLogout.addEventListener("click", () => {
    if (window.MGActivation) window.MGActivation.choosePlaylist();
  });
  bRefresh.addEventListener("click", () => __async(this, null, function* () {
    bRefresh.classList.add("spinning");
    try {
      yield core().reload();
    } catch (e) {
    }
    bRefresh.classList.remove("spinning");
  }));
  let logoutArmed = 0;
  function confirmLogout() {
    const now = Date.now();
    if (now - logoutArmed < 4e3) return true;
    logoutArmed = now;
    tLogout.querySelector(".mg-tile-label").textContent = "Confirmar saída?";
    setTimeout(() => {
      tLogout.querySelector(".mg-tile-label").textContent = "Sair da conta";
    }, 4e3);
    return false;
  }
  function tick() {
    const d = /* @__PURE__ */ new Date();
    clock.textContent = d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
    const user = localStorage.getItem("xtream_username") || "";
    const exp = localStorage.getItem("xtream_saved_exp") || "";
    foot.textContent = [user && `Usuário: ${user}`, exp && `Vencimento: ${exp}`, "mgplayer.app"].filter(Boolean).join("  ·  ");
  }
  setInterval(tick, 15e3);
  tick();
  function updateCounts() {
    return;
    const c = core();
    if (!c) return;
    const cats = c.cats() || {};
    const live = c.live() || [];
    tLive.querySelector(".mg-tile-count").textContent = live.length ? `${live.length.toLocaleString("pt-BR")} canais` : "";
    tMovies.querySelector(".mg-tile-count").textContent = (cats.movies || []).length ? `${cats.movies.length} categorias` : "";
    tSeries.querySelector(".mg-tile-count").textContent = (cats.series || []).length ? `${cats.series.length} categorias` : "";
    const favs = live.filter((x) => c.isFav(x)).length + c.favList("movies").length + c.favList("series").length;
    tFav.querySelector(".mg-tile-count").textContent = favs ? `${favs} ${favs === 1 ? "item" : "itens"}` : "";
  }
  function pickLatestCat(section) {
    const cats = (core().cats() || {})[section] || [];
    const hit = cats.find((c) => /lan[cç]amento|novidade|recente|adicionad/i.test(c.category_name));
    if (hit) return hit;
    if (section === "series") return { category_id: "latest", category_name: "Lançamentos" };
    return cats[0];
  }
  function posterCard(section, item) {
    const b = btn("mg-pcard");
    const p = el("div", "mg-pcard-poster");
    const fb = el("div", "mg-pcard-fallback", (item.name || "?").slice(0, 1));
    p.appendChild(fb);
    if (item.logo) {
      const im = el("img");
      im.loading = "lazy";
      im.decoding = "async";
      im.alt = "";
      im.src = item.logo;
      im.onerror = () => im.remove();
      p.appendChild(im);
    }
    const r = parseFloat(item.rating);
    if (r > 0) p.appendChild(el("span", "mg-pcard-rate", `★ ${r.toFixed(1)}`));
    b.append(p, el("span", "mg-pcard-title", item.name));
    b.addEventListener("click", () => browse().openItem(section, item));
    return b;
  }
  function fillRow(section, target) {
    return __async(this, null, function* () {
      const cat = pickLatestCat(section);
      if (!cat) {
        target.r.style.display = "none";
        return [];
      }
      target.r.style.display = "";
      target.track.innerHTML = '<div class="mg-row-empty">Carregando...</div>';
      try {
        const items = yield core().loadCategory(section, cat.category_id);
        const latest = items.slice().sort((a, b) => (b.added || 0) - (a.added || 0)).slice(0, ROW_SIZE);
        target.track.innerHTML = "";
        latest.forEach((it) => target.track.appendChild(posterCard(section, it)));
        if (!latest.length) target.r.style.display = "none";
        return latest;
      } catch (e) {
        target.track.innerHTML = '<div class="mg-row-empty">Não foi possível carregar.</div>';
        return [];
      }
    });
  }
  const heroState = { list: [], i: 0, timer: null, backdrops: /* @__PURE__ */ new Map(), front: heroBg };
  function backdropFor(entry) {
    return __async(this, null, function* () {
      const key = entry.item.url;
      if (heroState.backdrops.has(key)) return heroState.backdrops.get(key);
      let url = entry.item.backdrop || "";
      if (!url && entry.section === "movies" && entry.item.streamId) {
        try {
          const data = yield core().api("get_vod_info", { vod_id: entry.item.streamId });
          const i = data && data.info || {};
          url = (Array.isArray(i.backdrop_path) ? i.backdrop_path[0] : i.backdrop_path) || "";
          if (i.plot) entry.plot = i.plot;
          if (i.genre) entry.genre = i.genre;
        } catch (e) {
        }
      }
      heroState.backdrops.set(key, url);
      return url;
    });
  }
  function showHero(idx) {
    return __async(this, null, function* () {
      const list = heroState.list;
      if (!list.length) return;
      heroState.i = (idx + list.length) % list.length;
      const entry = list[heroState.i];
      const it = entry.item;
      heroKicker.textContent = entry.section === "movies" ? "Filme em destaque" : "Série em destaque";
      heroTitle.textContent = it.name;
      heroSub.textContent = it.group || "";
      heroDots.querySelectorAll("i").forEach((d, k) => d.classList.toggle("on", k === heroState.i));
      heroPlay.onclick = () => browse().openItem(entry.section, it);
      const bd = yield backdropFor(entry);
      if (list[heroState.i] !== entry) return;
      const isWide = !!bd;
      const url = bd || it.logo || "";
      heroSub.textContent = [entry.genre || "", it.group || ""].filter(Boolean)[0] || "";
      const back = heroState.front === heroBg ? heroBg2 : heroBg;
      back.style.backgroundImage = url ? `url("${url}")` : "";
      back.classList.toggle("poster", !isWide);
      back.classList.add("show");
      heroState.front.classList.remove("show");
      heroState.front = back;
    });
  }
  function startHero(entries) {
    heroState.list = entries.filter((e) => e.item.logo || e.item.backdrop).slice(0, 6);
    heroDots.innerHTML = "";
    heroState.list.forEach((_, k) => {
      const d = el("i");
      d.addEventListener("click", () => showHero(k));
      heroDots.appendChild(d);
    });
    hero.classList.toggle("empty", !heroState.list.length);
    clearInterval(heroState.timer);
    if (!heroState.list.length) {
      heroKicker.textContent = "Bem-vindo";
      heroTitle.textContent = "MGPLAYER";
      heroSub.textContent = "Canais ao vivo, filmes e séries";
      heroPlay.onclick = () => browse().open("live");
      return;
    }
    showHero(0);
    heroState.timer = setInterval(() => {
      if (homeView.classList.contains("active") && !document.querySelector(".mg-browse.open, .mg-detail.open")) {
        showHero(heroState.i + 1);
      }
    }, HERO_INTERVAL);
  }
  let loadTimer = null;
  function scheduleLoad() {
    clearTimeout(loadTimer);
    loadTimer = setTimeout(load, 800);
  }
  function load() {
    return __async(this, null, function* () {
      updateCounts();
      tick();
      setTimeout(refreshFocus, 60);
      const c = core();
      if (!c || !c.apiMode()) return;
      // A tela inicial em cartoes (mg-tvhome) esconde esta. Sem isso ela seguia baixando
      // o catalogo de series inteiro e os destaques sem ninguem ver (pesado em box fraca).
      if (home.classList.contains("mg-home-old")) return;
      const focusInRows = rows.contains(document.activeElement);
      const [movies, series] = yield Promise.all([fillRow("movies", rowMovies), fillRow("series", rowSeries)]);
      const entries = [];
      for (let k = 0; k < 6; k++) {
        if (movies[k]) entries.push({ section: "movies", item: movies[k] });
        if (series[k] && k < 2) entries.push({ section: "series", item: series[k] });
      }
      startHero(entries);
      if (focusInRows) {
        const first = rows.querySelector(".mg-pcard");
        if (first) first.focus({ preventScroll: true });
      }
    });
  }
  window.addEventListener("mg:data", scheduleLoad);
  const AUTO_REFRESH_MS = 2 * 60 * 60 * 1e3;
  let autoPending = false;
  let autoRunning = false;
  function isIdleOnHome() {
    return homeView.classList.contains("active") && !document.querySelector(".mg-browse.open, .mg-detail.open, .mg-picker, .mg-login:not([hidden])") && !document.getElementById("player-view").classList.contains("active") && getComputedStyle(document.getElementById("account-modal")).display === "none";
  }
  function maybeAutoRefresh() {
    return __async(this, null, function* () {
      const c = core();
      if (!c || !c.apiMode() || autoRunning) return;
      const last = Number(localStorage.getItem("mg_last_refresh") || 0);
      if (Date.now() - last < AUTO_REFRESH_MS) return;
      if (!isIdleOnHome()) {
        autoPending = true;
        return;
      }
      autoPending = false;
      autoRunning = true;
      bRefresh.classList.add("spinning");
      try {
        yield c.reload();
      } catch (e) {
      }
      bRefresh.classList.remove("spinning");
      autoRunning = false;
    });
  }
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") setTimeout(maybeAutoRefresh, 1500);
  });
  window.addEventListener("focus", () => setTimeout(maybeAutoRefresh, 1500));
  setInterval(maybeAutoRefresh, 10 * 60 * 1e3);
  function refreshFocus() {
    updateCounts();
    if (homeView.classList.contains("active") && !document.querySelector(".mg-browse.open, .mg-detail.open, .mg-login:not([hidden])")) {
      tLive.focus({ preventScroll: true });
    }
  }
  new MutationObserver(() => {
    if (homeView.classList.contains("active")) setTimeout(refreshFocus, 50);
  }).observe(homeView, { attributes: true, attributeFilter: ["class"] });
  setInterval(() => {
    if (autoPending && isIdleOnHome()) maybeAutoRefresh();
  }, 5e3);
  window.MGHome = { refreshFocus, reload: load };
  setTimeout(() => {
    load();
    refreshFocus();
  }, 100);
})();
