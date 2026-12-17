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
  // Modo leve (box fraca): menos itens desenhados por vez.
  const lite = () => !!window.MG_LITE;
  // Capas do TMDB vem muitas vezes no tamanho original (1000px ou mais). Pede uma
  // versao menor, do tamanho do cartao: menos download e menos memoria de imagem.
  const TMDB_RE = /^(https?:\/\/image\.tmdb\.org\/t\/p\/)(original|w\d{3,4}(?:_and_h\d+[a-z0-9_]*)?)(\/)/i;
  function thumb(src, w) {
    if (!src || typeof src !== "string") return src;
    return src.replace(TMDB_RE, (m, a, size, b) => {
      const cur = /^w(\d+)$/i.exec(size);
      if (cur && Number(cur[1]) <= w) return m;
      return a + "w" + w + b;
    });
  }
  const PREVIEW_TIMEOUT = 3e4;
  const DECODER_FREE_MS = 300;
  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function btn(cls, text) {
    const b = el("button", cls, text);
    b.type = "button";
    return b;
  }
  function norm(s) {
    return (s || "").toString().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  }
  function b64(s) {
    if (!s) return "";
    try {
      return decodeURIComponent(escape(atob(s)));
    } catch (e) {
      return s;
    }
  }
  function hhmm(ts) {
    const d = new Date(Number(ts) * 1e3);
    if (isNaN(d)) return "";
    return d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  }
  function fmtDuration(d) {
    if (!d) return "";
    const p = String(d).split(":").map(Number);
    if (p.length < 2 || p.some(isNaN)) return String(d);
    const h = p.length === 3 ? p[0] : 0;
    const m = p.length === 3 ? p[1] : p[0];
    if (!h && !m) return "";
    return h ? `${h}h ${String(m).padStart(2, "0")}min` : `${m} min`;
  }
  function img(src, cls, alt) {
    const i = el("img", cls);
    i.loading = "lazy";
    i.decoding = "async";
    i.alt = alt || "";
    if (src) i.src = src;
    i.onerror = () => i.classList.add("mg-img-broken");
    if (!src) i.classList.add("mg-img-broken");
    return i;
  }
  function pagedRender(container, items, pageSize, renderItem) {
    container.innerHTML = "";
    let shown = 0;
    let observer = null;
    function more() {
      const old = container.querySelector(".mg-sentinel");
      if (old) old.remove();
      const frag = document.createDocumentFragment();
      const end = Math.min(shown + pageSize, items.length);
      for (let i = shown; i < end; i++) frag.appendChild(renderItem(items[i], i));
      shown = end;
      if (shown < items.length) {
        const s = btn("mg-sentinel", `Mostrar mais (${(items.length - shown).toLocaleString("pt-BR")})`);
        s.addEventListener("click", more);
        frag.appendChild(s);
      }
      container.appendChild(frag);
      if (observer) observer.disconnect();
      const sent = container.querySelector(".mg-sentinel");
      if (sent && "IntersectionObserver" in window) {
        observer = new IntersectionObserver((en) => {
          if (en.some((x) => x.isIntersecting)) {
            observer.disconnect();
            more();
          }
        }, { root: container, rootMargin: "400px" });
        observer.observe(sent);
      }
    }
    more();
  }
  function isAdultItem(x) {
    const pc = core() && core().parental;
    if (!pc || !x) return false;
    return pc.isAdult(x.group) || pc.isAdult(x.name);
  }
  function recentGet(section) {
    try {
      const all = JSON.parse(localStorage.getItem("mg_recent") || "{}");
      const list = Array.isArray(all[section]) ? all[section] : [];
      const clean = list.filter((x) => !isAdultItem(x));
      if (clean.length !== list.length) {
        all[section] = clean;
        localStorage.setItem("mg_recent", JSON.stringify(all));
      }
      return clean;
    } catch (e) {
      return [];
    }
  }
  function recentAdd(section, item) {
    if (!item || isAdultItem(item)) return;
    try {
      const all = JSON.parse(localStorage.getItem("mg_recent") || "{}");
      const list = (all[section] || []).filter((x) => x.url !== item.url);
      list.unshift(item);
      all[section] = list.slice(0, 40);
      localStorage.setItem("mg_recent", JSON.stringify(all));
    } catch (e) {
    }
  }
  const stack = [];
  function pushLayer(name) {
    stack.push(name);
  }
  function goBack() {
    const top = stack.pop();
    if (top) closeLayer(top);
    return !!top;
  }
  function closeLayer(name) {
    if (name === "player") leavePlayer();
    else if (name === "detail") closeDetail();
    else if (name === "browse") closeBrowse();
  }
  const appRoot = document.getElementById("app-root") || document.body;
  const root = el("div", "mg-browse");
  const header = el("header", "mg-bh");
  const backBtn = btn("mg-back", "");
  backBtn.innerHTML = '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>';
  backBtn.setAttribute("aria-label", "Voltar");
  const titleEl = el("h1", "mg-bh-title");
  const searchWrap = el("label", "mg-search");
  searchWrap.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>';
  const searchInput = el("input");
  searchInput.type = "search";
  searchInput.autocomplete = "off";
  searchInput.spellcheck = false;
  searchWrap.appendChild(searchInput);
  const scopeBtn = btn("mg-scope", "");
  scopeBtn.addEventListener("click", () => {
    st.scope = st.scope === "all" ? "cat" : "all";
    updateScope();
    applySearch();
  });
  const clockEl = el("div", "mg-bh-clock");
  header.append(backBtn, titleEl, searchWrap, clockEl);
  scopeBtn.dataset.dpadLeft = ".mg-bh input";
  searchInput.dataset.dpadDown = ".mg-ch, .mg-card";
  scopeBtn.dataset.dpadDown = ".mg-ch, .mg-card";
  const body = el("div", "mg-bb");
  const catsCol = el("aside", "mg-cats");
  const catSearchWrap = el("label", "mg-search mg-search-sm");
  catSearchWrap.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>';
  const catSearch = el("input");
  catSearch.type = "search";
  catSearch.placeholder = "Buscar categoria";
  catSearch.autocomplete = "off";
  catSearchWrap.appendChild(catSearch);
  const catList = el("div", "mg-cat-list");
  catsCol.append(catList);
  const chCol = el("section", "mg-ch-col");
  const chList = el("div", "mg-ch-list");
  chCol.appendChild(chList);
  const pvCol = el("section", "mg-pv-col");
  const pvBox = el("div", "mg-pv-box");
  const pvVideo = el("div", "mg-pv-video");
  const pvState = el("div", "mg-pv-state", "Selecione um canal");
  pvBox.append(pvVideo, pvState);
  const pvInfo = el("div", "mg-pv-info");
  const pvName = el("div", "mg-pv-name", "");
  const pvGroup = el("div", "mg-pv-group", "");
  pvInfo.append(pvName, pvGroup);
  const pvBtns = el("div", "mg-pv-btns");
  const pvFull = btn("mg-pv-btn", "");
  pvFull.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg><span>Tela cheia</span>';
  const pvFav = btn("mg-pv-btn", "");
  pvBtns.append(pvFull, pvFav);
  const pvEpg = el("div", "mg-epg");
  pvCol.append(pvBox, pvInfo, pvBtns, pvEpg);
  const gridCol = el("section", "mg-grid-col");
  const gridHead = el("div", "mg-grid-head");
  const grid = el("div", "mg-grid");
  gridCol.append(gridHead, grid);
  body.append(catsCol, chCol, pvCol, gridCol);
  root.append(header, body);
  appRoot.appendChild(root);
  const detail = el("div", "mg-detail");
  appRoot.appendChild(detail);
  const st = {
    section: null,
    // live | movies | series
    catKey: null,
    // "all" | "recent" | "fav" | category_id
    items: [],
    // itens da categoria atual
    view: [],
    // itens após busca
    suspended: false,
    // escondido enquanto o player cheio está aberto
    previewItem: null,
    previewTimer: null,
    detailItem: null,
    detailEpisodes: null,
    scope: "all",
    // busca: "all" (todas as categorias) | "cat" (só a categoria aberta)
    allCache: {},
    // catálogo completo por seção (carregado na 1ª busca)
    searchAll: false,
    searchTerm: ""
  };
  window.addEventListener("mg:data", () => {
    st.allCache = {};
  });
  function tickClock() {
    const d = /* @__PURE__ */ new Date();
    const wd = d.toLocaleDateString("pt-BR", { weekday: "short" }).replace(".", "");
    const mo = d.toLocaleDateString("pt-BR", { month: "short" }).replace(".", "");
    clockEl.textContent = `${wd.charAt(0).toUpperCase()}${wd.slice(1)}, ${d.getDate()} ${mo} · ` + d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  }
  setInterval(tickClock, 15e3);
  tickClock();
  function catEntries() {
    const c = core();
    const sec = st.section;
    const entries = [];
    entries.push({ key: "recent", name: "Vistos recentemente", count: recentGet(sec).length, special: true });
    const favCount = sec === "live" ? c.live().filter((x) => c.isFav(x)).length : c.favList(sec).length;
    entries.push({ key: "fav", name: "Favoritos", count: favCount, special: true });
    if (sec === "live") {
      entries.push({ key: "all", name: "Todos", count: c.live().length, special: true });
      const counts = {};
      c.live().forEach((x) => {
        counts[x.group] = (counts[x.group] || 0) + 1;
      });
      (c.cats().live || []).forEach((cat) => {
        entries.push({ key: String(cat.category_id), name: cat.category_name, count: counts[cat.category_name] || 0 });
      });
    } else {
      const cats = c.cats()[sec] || [];
      if (sec === "series" && !cats.some((x) => /lan[cç]amento/i.test(x.category_name))) {
        entries.push({ key: "latest", name: "Lançamentos", count: null, special: true });
      }
      cats.forEach((cat) => {
        entries.push({ key: String(cat.category_id), name: cat.category_name, count: null });
      });
    }
    return entries;
  }
  function renderCats() {
    const term = norm(catSearch.value);
    catList.innerHTML = "";
    const frag = document.createDocumentFragment();
    catEntries().forEach((c) => {
      if (term && !c.special && !norm(c.name).includes(term)) return;
      const locked = !c.special && core().parental && core().parental.locked() && core().parental.isAdult(c.name);
      const b = btn("mg-cat" + (c.key === st.catKey ? " active" : "") + (c.special ? " special" : "") + (locked ? " locked" : ""));
      b.dataset.key = c.key;
      const name = el("span", "mg-cat-name", c.name);
      b.appendChild(name);
      if (locked) {
        const lk = el("span", "mg-cat-lock");
        lk.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';
        b.appendChild(lk);
      }
      b.addEventListener("click", () => selectCat(c.key, c.name));
      frag.appendChild(b);
    });
    catList.appendChild(frag);
  }
  catSearch.addEventListener("input", renderCats);
  function catName(key) {
    const e = catEntries().find((x) => x.key === key);
    return e ? e.name : "";
  }
  function selectCat(key, name) {
    return __async(this, null, function* () {
      const pc = core().parental;
      const catLabel = name || catName(key);
      if (pc && pc.locked() && !["all", "fav", "recent", "latest"].includes(key) && pc.isAdult(catLabel)) {
        const ok = window.MGPin ? yield window.MGPin.unlock(`"${catLabel}" é conteúdo adulto`) : false;
        if (!ok) {
          const back = catList.querySelector(`.mg-cat[data-key="${CSS.escape(String(key))}"]`);
          if (back) back.focus({ preventScroll: true });
          return;
        }
        renderCats();
      }
      st.catKey = key;
      searchInput.value = "";
      catList.querySelectorAll(".mg-cat").forEach((b) => b.classList.toggle("active", b.dataset.key === key));
      const c = core();
      const sec = st.section;
      if (sec === "live") {
        const live = c.live();
        if (key === "all") st.items = live;
        else if (key === "fav") st.items = live.filter((x) => c.isFav(x));
        else if (key === "recent") {
          const byUrl = new Map(live.map((x) => [x.url, x]));
          st.items = recentGet("live").map((x) => byUrl.get(x.url) || x);
        } else st.items = live.filter((x) => x.group === (name || catName(key)));
        applySearch();
        return;
      }
      if (key === "fav") st.items = c.favList(sec);
      else if (key === "recent") st.items = recentGet(sec);
      else {
        gridHead.textContent = `${name || catName(key)}`;
        grid.innerHTML = '<div class="mg-empty"><div class="mg-spinner"></div>Carregando...</div>';
        try {
          const items = yield c.loadCategory(sec, key);
          if (st.catKey !== key || st.section !== sec) return;
          st.items = items;
        } catch (e) {
          if (st.catKey !== key) return;
          st.items = [];
          grid.innerHTML = '<div class="mg-empty">Não foi possível carregar esta categoria.<br>Tente de novo.</div>';
          return;
        }
      }
      applySearch();
    });
  }
  let searchTimer = null;
  let tvLastTerm = null;
  searchInput.addEventListener("input", () => {
    if (searchInput.value.trim()) return;
    clearTimeout(searchTimer);
    tvLastTerm = "";
    searchTimer = setTimeout(applySearch, 250);
  });
  function tvSubmit() {
    return __async(this, null, function* () {
      clearTimeout(searchTimer);
      const t = searchInput.value.trim();
      searchInput.blur();
      if (t === tvLastTerm) return;
      tvLastTerm = t;
      yield applySearch();
      setTimeout(() => {
        const f = root.querySelector(".mg-ch, .mg-card");
        if (f && t) f.focus();
      }, 80);
    });
  }
  searchInput.addEventListener("keydown", (e) => {
    if (e.keyCode === 13 || e.keyCode === 65376) {
      e.preventDefault();
      e.stopPropagation();
      tvSubmit();
    } else if (e.keyCode === 65385) {
      e.preventDefault();
      searchInput.blur();
    }
  });
  searchInput.addEventListener("change", () => tvSubmit());
  function updateScope() {
    const all = st.scope !== "cat";
    scopeBtn.innerHTML = all ? '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg><span>Todas as categorias</span>' : '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg><span>Nesta categoria</span>';
    scopeBtn.classList.toggle("all", all);
    scopeBtn.setAttribute("aria-label", "Buscar em: " + (all ? "todas as categorias" : "nesta categoria"));
    if (st.section) searchInput.placeholder = PLACEHOLDERS[st.section] + (all ? " em todas as categorias" : " nesta categoria");
  }
  function nameKey(x) {
    if (x._n === void 0) x._n = norm(x.name);
    return x._n;
  }
  function matches(x, words) {
    const n = nameKey(x);
    return words.every((w) => n.includes(w));
  }
  let searchSeq = 0;
  function applySearch() {
    return __async(this, null, function* () {
      const term = norm(searchInput.value).trim();
      const words = term.split(/\s+/).filter(Boolean);
      const seq = ++searchSeq;
      st.searchAll = !!(words.length && st.scope !== "cat");
      st.searchTerm = searchInput.value.trim();
      if (!words.length) st.view = st.items;
      else if (!st.searchAll) st.view = st.items.filter((x) => matches(x, words));
      else if (st.section === "live") st.view = core().live().filter((x) => matches(x, words));
      else {
        const sec = st.section;
        if (!st.allCache[sec]) {
          gridHead.innerHTML = "";
          gridHead.appendChild(el("span", "mg-grid-cat", "Buscando em todas as categorias..."));
          grid.innerHTML = '<div class="mg-empty"><div class="mg-spinner"></div>Carregando o catálogo completo (só na primeira busca)...</div>';
          try {
            st.allCache[sec] = yield core().loadCategory(sec, "__all");
          } catch (e) {
            if (seq !== searchSeq) return;
            grid.innerHTML = '<div class="mg-empty">Não foi possível buscar agora.<br>Tente de novo.</div>';
            return;
          }
          if (seq !== searchSeq || st.section !== sec) return;
        }
        st.view = st.allCache[sec].filter((x) => matches(x, words));
      }
      root.classList.toggle("mg-searching-all", st.searchAll);
      if (st.section === "live") renderChannels();
      else renderGrid();
    });
  }
  function renderChannels() {
    if (!st.view.length) {
      chList.innerHTML = "";
      chList.appendChild(el("div", "mg-empty", st.searchAll ? `Nenhum canal encontrado para "${st.searchTerm}".` : st.catKey === "fav" ? "Nenhum canal favorito ainda." : st.catKey === "recent" ? "Nenhum canal assistido ainda." : "Nenhum canal encontrado."));
      return;
    }
    const playing = core().current();
    pagedRender(chList, st.view, lite() ? 40 : 100, (item, i) => {
      const b = btn("mg-ch" + (playing && playing.url === item.url ? " playing" : ""));
      b.dataset.url = item.url;
      b.appendChild(el("span", "mg-ch-num", String(item.num || i + 1)));
      const logo = el("span", "mg-ch-logo");
      logo.appendChild(img(item.logo, "", item.name));
      b.appendChild(logo);
      b.appendChild(el("span", "mg-ch-name", item.name));
      if (core().isFav(item)) b.appendChild(el("span", "mg-ch-fav", "★"));
      b.addEventListener("click", () => onChannel(item));
      if (nativePlayer() && window.MG_TVMODE) b.addEventListener("focus", () => tvFocusChannel(item));
      return b;
    });
  }
  function markPlayingRow() {
    const cur = core().current();
    chList.querySelectorAll(".mg-ch").forEach((b) => b.classList.toggle("playing", !!cur && b.dataset.url === cur.url));
  }
  let tvFocusTimer = null;
  function tvFocusChannel(item) {
    clearTimeout(tvFocusTimer);
    tvFocusTimer = setTimeout(() => {
      st.previewItem = item;
      pvName.textContent = item.name;
      pvGroup.textContent = item.group || "";
      try {
        updatePvFav();
      } catch (e) {
      }
      setPvState("Aperte OK para assistir");
      loadEpg(item);
      clearTimeout(st.tvPvTimer);
      st.tvPvTimer = setTimeout(() => {
        if (st.previewItem === item && document.activeElement && document.activeElement.classList.contains("mg-ch")) {
          if (window.MGTVPreview) window.MGTVPreview.play(item, pvBox);
          else previewPlay(item);
        }
      }, 550);
    }, 450);
  }
  window.MGEpg = (sid) => __async(this, null, function* () {
    try {
      const d = yield core().api("get_short_epg", { stream_id: sid, limit: 3 });
      return (d && d.epg_listings || []).map((p) => ({ start: Number(p.start_timestamp), stop: Number(p.stop_timestamp), title: b64(p.title) }));
    } catch (e) {
      return [];
    }
  });
  function onChannel(item) {
    if (nativePlayer() && window.MG_TVMODE) {
      recentAdd("live", item);
      st.previewItem = item;
      openPlayer("live", st.view, item);
      return;
    }
    const cur = window.MGTVPreview ? st.nativePvItem : core().current();
    if (cur && cur.url === item.url) {
      openPlayer("live", st.view, item);
      return;
    }
    previewPlay(item);
  }
  function setPvState(text, kind) {
    pvState.textContent = text || "";
    pvState.className = "mg-pv-state" + (kind ? " " + kind : "");
    pvState.style.display = text ? "flex" : "none";
    if (kind === "loading") pvState.prepend(el("div", "mg-spinner"));
  }
  function previewPlay(item) {
    if (window.MGTVPreview) {
      st.previewItem = item;
      st.nativePvItem = item;
      recentAdd("live", item);
      pvName.textContent = item.name;
      pvGroup.textContent = item.group || "";
      updatePvFav();
      clearTimeout(st.previewTimer);
      window.MGTVPreview.play(item, pvBox);
      loadEpg(item);
      return;
    }
    st.previewItem = item;
    recentAdd("live", item);
    pvName.textContent = item.name;
    pvGroup.textContent = item.group || "";
    updatePvFav();
    setPvState("Conectando...", "loading");
    clearTimeout(st.previewTimer);
    st.previewTimer = setTimeout(() => {
      if (st.previewItem === item && core().video.paused) setPvState("Este canal não respondeu. Tente outro canal.", "error");
    }, PREVIEW_TIMEOUT);
    core().play(item);
    markPlayingRow();
    loadEpg(item);
  }
  const v = () => core().video;
  function bindVideoEvents() {
    const video = v();
    video.addEventListener("playing", () => {
      if (st.section === "live" && !st.suspended) setPvState("");
    });
    video.addEventListener("waiting", () => {
      if (st.section === "live" && !st.suspended && st.previewItem) setPvState("Carregando...", "loading");
    });
    video.addEventListener("error", () => {
      if (st.section === "live" && !st.suspended && st.previewItem && video.currentSrc) {
        setPvState("Não foi possível abrir este canal.", "error");
      }
    });
  }
  function updatePvFav() {
    const item = st.previewItem;
    const fav = item && core().isFav(item);
    pvFav.innerHTML = `<svg viewBox="0 0 24 24" width="22" height="22" fill="${fav ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2"><path d="M12 21s-7.5-4.6-9.5-9.2C1 8 3.4 4.5 7 4.5c2 0 3.6 1.1 5 3 1.4-1.9 3-3 5-3 3.6 0 6 3.5 4.5 7.3C19.5 16.4 12 21 12 21z"/></svg><span>${fav ? "Remover favorito" : "Favoritar"}</span>`;
    pvFav.classList.toggle("on", !!fav);
    pvFav.disabled = !item;
    pvFull.disabled = !item;
  }
  pvFav.addEventListener("click", () => {
    if (!st.previewItem) return;
    core().toggleFav(st.previewItem);
    updatePvFav();
    renderCats();
    const row = chList.querySelector(`.mg-ch[data-url="${CSS.escape(st.previewItem.url)}"]`);
    if (row) {
      const star = row.querySelector(".mg-ch-fav");
      if (core().isFav(st.previewItem) && !star) row.appendChild(el("span", "mg-ch-fav", "★"));
      if (!core().isFav(st.previewItem) && star) star.remove();
    }
  });
  pvFull.addEventListener("click", () => {
    if (st.previewItem) openPlayer("live", st.view, st.previewItem);
  });
  pvBox.addEventListener("click", () => {
    if (st.previewItem) openPlayer("live", st.view, st.previewItem);
  });
  function loadEpg(item) {
    return __async(this, null, function* () {
      pvEpg.innerHTML = "";
      if (!item.streamId) return;
      pvEpg.appendChild(el("div", "mg-epg-title", "Programação"));
      const box = el("div", "mg-epg-list");
      box.appendChild(el("div", "mg-epg-empty", "Carregando..."));
      pvEpg.appendChild(box);
      try {
        const data = yield core().api("get_short_epg", { stream_id: item.streamId, limit: 4 });
        if (st.previewItem !== item) return;
        const list = data && data.epg_listings || [];
        box.innerHTML = "";
        if (!list.length) {
          box.appendChild(el("div", "mg-epg-empty", "Sem programação disponível para este canal."));
          return;
        }
        const now = Date.now() / 1e3;
        list.slice(0, 4).forEach((p, i) => {
          const start = Number(p.start_timestamp);
          const stop = Number(p.stop_timestamp);
          const isNow = start <= now && now < stop;
          const row = el("div", "mg-epg-row" + (isNow ? " now" : ""));
          row.appendChild(el("span", "mg-epg-time", `${hhmm(start)} - ${hhmm(stop)}`));
          const t = el("span", "mg-epg-name", b64(p.title));
          row.appendChild(t);
          if (isNow) {
            row.appendChild(el("span", "mg-epg-tag", "AGORA"));
            const bar = el("div", "mg-epg-bar");
            const fill = el("i");
            fill.style.width = `${Math.max(0, Math.min(100, (now - start) / (stop - start) * 100))}%`;
            bar.appendChild(fill);
            row.appendChild(bar);
          } else if (i === 1 || i > 0 && start > now && !box.querySelector(".mg-epg-next")) {
            row.classList.add("mg-epg-next");
          }
          box.appendChild(row);
        });
      } catch (e) {
        if (st.previewItem === item) box.innerHTML = '<div class="mg-epg-empty">Sem programação disponível.</div>';
      }
    });
  }
  function renderGrid() {
    const label = st.searchAll ? `Resultados para "${st.searchTerm}" em todas as categorias` : st.catKey === "fav" ? "Favoritos" : st.catKey === "recent" ? "Vistos recentemente" : catName(st.catKey);
    gridHead.innerHTML = "";
    gridHead.appendChild(el("span", "mg-grid-cat", label));
    if (!st.view.length) {
      grid.innerHTML = "";
      grid.appendChild(el("div", "mg-empty", st.searchAll ? "Nenhum título encontrado. Tente outra palavra." : st.catKey === "fav" ? "Nada nos favoritos ainda." : st.catKey === "recent" ? "Nada assistido ainda." : "Nada encontrado nesta categoria."));
      return;
    }
    pagedRender(grid, st.view, lite() ? 24 : 48, (item) => {
      const b = btn("mg-card");
      const poster = el("div", "mg-card-poster");
      poster.appendChild(img(thumb(item.logo, lite() ? 185 : 342), "", item.name));
      poster.appendChild(el("div", "mg-card-fallback", (item.name || "?").slice(0, 1)));
      const r = parseFloat(item.rating);
      if (r > 0) poster.appendChild(el("span", "mg-card-rate", `★ ${r.toFixed(1)}`));
      if (core().isFav(item)) poster.appendChild(el("span", "mg-card-fav", "♥"));
      b.appendChild(poster);
      b.appendChild(el("span", "mg-card-title", item.name));
      b.addEventListener("click", () => openDetail(item));
      return b;
    });
  }
  function openDetail(item) {
    st.detailItem = item;
    st.detailEpisodes = null;
    pushLayer("detail");
    detail.innerHTML = "";
    detail.classList.add("open");
    const bg = el("div", "mg-dt-bg");
    if (item.backdrop || item.logo) bg.style.backgroundImage = `url("${thumb(item.backdrop || item.logo, lite() ? 780 : 1280)}")`;
    const shade = el("div", "mg-dt-shade");
    const top = el("div", "mg-dt-top");
    const back = btn("mg-back", "");
    back.innerHTML = backBtn.innerHTML;
    back.addEventListener("click", goBack);
    top.appendChild(back);
    const main = el("div", "mg-dt-main");
    const posterBox = el("div", "mg-dt-poster");
    posterBox.appendChild(img(thumb(item.logo, lite() ? 342 : 500), "", item.name));
    posterBox.appendChild(el("div", "mg-card-fallback", (item.name || "?").slice(0, 1)));
    const info = el("div", "mg-dt-info");
    info.appendChild(el("h2", "mg-dt-title", item.name));
    const meta = el("div", "mg-dt-meta");
    info.appendChild(meta);
    const plot = el("p", "mg-dt-plot", item.plot || "");
    info.appendChild(plot);
    const extra = el("div", "mg-dt-extra");
    info.appendChild(extra);
    const actions = el("div", "mg-dt-actions");
    const playBtn = btn("mg-dt-play", "");
    playBtn.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><path d="M7 4.5v15l12.5-7.5z"/></svg><span>Assistir</span>';
    const favBtn = btn("mg-dt-fav", "");
    const updateFav = () => {
      const on = core().isFav(item);
      favBtn.innerHTML = `<svg viewBox="0 0 24 24" width="22" height="22" fill="${on ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2"><path d="M12 21s-7.5-4.6-9.5-9.2C1 8 3.4 4.5 7 4.5c2 0 3.6 1.1 5 3 1.4-1.9 3-3 5-3 3.6 0 6 3.5 4.5 7.3C19.5 16.4 12 21 12 21z"/></svg><span>${on ? "Nos favoritos" : "Favoritar"}</span>`;
      favBtn.classList.toggle("on", on);
    };
    favBtn.addEventListener("click", () => {
      core().toggleFav(item);
      updateFav();
      renderCats();
    });
    updateFav();
    actions.append(playBtn, favBtn);
    info.appendChild(actions);
    main.append(posterBox, info);
    const seasonsWrap = el("div", "mg-dt-seasons");
    detail.append(bg, shade, top, main, seasonsWrap);
    setTimeout(() => playBtn.focus(), 30);
    const fillMeta = (parts) => {
      meta.innerHTML = "";
      parts.filter(Boolean).forEach((p) => meta.appendChild(el("span", "", p)));
    };
    const fillExtra = (rows) => {
      extra.innerHTML = "";
      rows.filter((r) => r[1]).forEach(([k, val]) => {
        const r = el("div", "mg-dt-row");
        r.appendChild(el("b", "", k));
        r.appendChild(el("span", "", val));
        extra.appendChild(r);
      });
    };
    const rating = (x) => {
      const r = parseFloat(x);
      return r > 0 ? `★ ${r.toFixed(1)}` : "";
    };
    if (st.section === "movies" || item.directPlay) {
      const sec = st.section;
      fillMeta([rating(item.rating), item.directPlay ? item.group : ""]);
      playBtn.addEventListener("click", () => {
        recentAdd(sec, item);
        openPlayer(sec === "live" ? "movies" : sec, [item], item, item.name);
      });
      if (!item.streamId) return;
      core().api("get_vod_info", { vod_id: item.streamId }).then((data) => {
        if (st.detailItem !== item || !data) return;
        const i = data.info || {};
        const bd = Array.isArray(i.backdrop_path) ? i.backdrop_path[0] : i.backdrop_path;
        if (bd) bg.style.backgroundImage = `url("${thumb(bd, lite() ? 780 : 1280)}")`;
        if (i.movie_image && !item.logo) posterBox.querySelector("img").src = i.movie_image;
        fillMeta([
          (i.releasedate || "").slice(0, 4),
          fmtDuration(i.duration),
          rating(i.rating || item.rating),
          i.genre
        ]);
        plot.textContent = i.plot || i.description || "";
        fillExtra([["Direção", i.director], ["Elenco", i.cast || i.actors]]);
      }).catch(() => {
      });
      return;
    }
    fillMeta([String(item.year || "").slice(0, 4), rating(item.rating)]);
    playBtn.disabled = true;
    seasonsWrap.appendChild(el("div", "mg-empty", "Carregando temporadas..."));
    core().api("get_series_info", { series_id: item.seriesId }).then((data) => {
      if (st.detailItem !== item) return;
      const i = data && data.info || {};
      const bd = Array.isArray(i.backdrop_path) ? i.backdrop_path[0] : i.backdrop_path;
      if (bd) bg.style.backgroundImage = `url("${thumb(bd, lite() ? 780 : 1280)}")`;
      fillMeta([String(i.releaseDate || i.release_date || item.year || "").slice(0, 4), rating(i.rating || item.rating), i.genre]);
      plot.textContent = i.plot || item.plot || "";
      fillExtra([["Elenco", i.cast], ["Direção", i.director]]);
      const base = core().streamBase("series");
      const seasons = {};
      const eps = data && data.episodes || {};
      Object.keys(eps).sort((a, b) => Number(a) - Number(b)).forEach((sn) => {
        seasons[sn] = (eps[sn] || []).map((ep) => {
          const en = String(ep.episode_num || "").padStart(2, "0");
          const s2 = String(sn).padStart(2, "0");
          const cleaned = String(ep.title || "").split(item.name).join("").replace(/S\d+\s*E\d+/gi, "").replace(/^[\s\-–:|.]+|[\s\-–:|.]+$/g, "");
          const title = cleaned || `Episódio ${Number(ep.episode_num) || ""}`;
          return {
            name: `T${s2}E${en} · ${title}`,
            shortName: title,
            epNum: en,
            logo: ep.info && ep.info.movie_image || item.logo || "",
            plot: ep.info && ep.info.plot || "",
            duration: fmtDuration(ep.info && ep.info.duration),
            group: item.name,
            url: `${base}/${ep.id}.${ep.container_extension || "mp4"}`,
            type: "series"
          };
        });
      });
      st.detailEpisodes = seasons;
      const keys = Object.keys(seasons);
      seasonsWrap.innerHTML = "";
      if (!keys.length) {
        seasonsWrap.appendChild(el("div", "mg-empty", "Esta série ainda não tem episódios."));
        return;
      }
      const tabs = el("div", "mg-dt-tabs");
      const epList = el("div", "mg-dt-eps");
      seasonsWrap.append(tabs, epList);
      const showSeason = (sn) => {
        tabs.querySelectorAll(".mg-dt-tab").forEach((t) => t.classList.toggle("active", t.dataset.sn === sn));
        epList.innerHTML = "";
        seasons[sn].forEach((ep) => {
          const b = btn("mg-ep");
          const th = el("div", "mg-ep-thumb");
          th.appendChild(img(ep.logo, "", ep.shortName));
          th.appendChild(el("span", "mg-ep-num", `E${ep.epNum}`));
          b.appendChild(th);
          const tx = el("div", "mg-ep-text");
          tx.appendChild(el("div", "mg-ep-title", ep.shortName));
          if (ep.duration) tx.appendChild(el("div", "mg-ep-dur", ep.duration));
          if (ep.plot) tx.appendChild(el("div", "mg-ep-plot", ep.plot));
          b.appendChild(tx);
          b.addEventListener("click", () => {
            recentAdd("series", item);
            openPlayer("series", seasons[sn], ep, `${item.name} · Temporada ${Number(sn)}`);
          });
          epList.appendChild(b);
        });
        playBtn.onclick = () => {
          recentAdd("series", item);
          openPlayer("series", seasons[sn], seasons[sn][0], `${item.name} · Temporada ${Number(sn)}`);
        };
      };
      keys.forEach((sn) => {
        const t = btn("mg-dt-tab", `Temporada ${Number(sn)}`);
        t.dataset.sn = sn;
        t.addEventListener("click", () => showSeason(sn));
        tabs.appendChild(t);
      });
      playBtn.disabled = false;
      showSeason(keys[0]);
    }).catch(() => {
      if (st.detailItem !== item) return;
      seasonsWrap.innerHTML = "";
      seasonsWrap.appendChild(el("div", "mg-empty", "Não foi possível carregar os episódios. Tente de novo."));
    });
  }
  function closeDetail() {
    detail.classList.remove("open");
    detail.innerHTML = "";
    st.detailItem = null;
    if (root.classList.contains("open")) {
      renderCats();
      if (st.section !== "live") renderGrid();
      const first = grid.querySelector(".mg-card");
      if (first) first.focus();
    } else if (window.MGHome) {
      window.MGHome.refreshFocus();
    }
  }
  function nativePlayer() {
    const cap = window.Capacitor;
    if (!cap || !cap.isPluginAvailable || !cap.isPluginAvailable("MGNative")) return null;
    return cap.Plugins.MGNative || (cap.registerPlugin ? cap.registerPlugin("MGNative") : null);
  }
  function openPlayer(section, list, item, ctx) {
    const native = nativePlayer();
    if (native) {
      const items = (list && list.length ? list : [item]).filter((x) => x && x.url && !x.kind);
      let idx = items.findIndex((x) => x.url === item.url);
      if (idx < 0) {
        items.unshift(item);
        idx = 0;
      }
      clearTimeout(st.previewTimer);
      core().stop();
      const pobj = {
        live: section === "live",
        index: idx,
        items: items.map((x) => ({ url: x.url, sid: x.streamId || null, title: x.name, group: section === "live" ? x.group || "" : ctx || x.group || "" }))
      };
      const vod = section !== "live" && window.MGResume;
      (vod ? window.MGResume.ask(items[idx]) : Promise.resolve(0)).then((startAt) => {
        if (startAt < 0) return Promise.reject("cancel");
        if (startAt > 0) pobj.startAt = startAt;
        return native.load({ payload: JSON.stringify(pobj) });
      }).then(() => new Promise((r) => setTimeout(r, DECODER_FREE_MS))).then(() => native.play({})).then((res) => {
        const back = items[res && res.index >= 0 ? res.index : idx];
        if (vod) window.MGResume.save(back, res);
        afterNative(section, back);
      }).catch(() => afterNative(section, item));
      return;
    }
    pushLayer("player");
    st.rootWasOpen = root.classList.contains("open");
    st.suspended = true;
    root.classList.remove("open");
    detail.classList.add("hidden-by-player");
    core().fullscreen(section, list, item, ctx);
  }
  function afterNative(section, item) {
    if (core().check4k) core().check4k();
    if (section === "live" && root.classList.contains("open") && item) {
      if (!(nativePlayer() && window.MGTVPreview)) {
        // Fire TV: espera o player nativo soltar o decodificador antes de voltar o preview.
        st.previewItem = item;
        setPvState("Carregando...", "loading");
        clearTimeout(st.tvPvTimer);
        st.tvPvTimer = setTimeout(() => {
          if (st.section === "live" && root.classList.contains("open") && st.previewItem === item) previewPlay(item);
        }, nativePlayer() ? DECODER_FREE_MS * 3 : 0);
      }
      setTimeout(() => {
        const row = chList.querySelector(`.mg-ch[data-url="${CSS.escape(item.url)}"]`);
        if (row) {
          row.focus({ preventScroll: true });
          row.scrollIntoView({ block: "nearest" });
        }
      }, 80);
      return;
    }
    const play = detail.querySelector(".mg-dt-play");
    if (detail.classList.contains("open") && play) play.focus({ preventScroll: true });
  }
  function leavePlayer() {
    st.suspended = false;
    core().home();
    detail.classList.remove("hidden-by-player");
    if (st.rootWasOpen) root.classList.add("open");
    if (st.section === "live" && st.rootWasOpen) {
      core().moveVideo(pvVideo);
      const cur = core().current();
      if (cur) {
        st.previewItem = cur;
        pvName.textContent = cur.name;
        pvGroup.textContent = cur.group || "";
        updatePvFav();
        setPvState(core().video.paused ? "Carregando..." : "", core().video.paused ? "loading" : "");
        markPlayingRow();
        loadEpg(cur);
      }
    } else {
      core().stop();
    }
  }
  const TITLES = { live: "TV ao Vivo", movies: "Filmes", series: "Séries" };
  const PLACEHOLDERS = { live: "Buscar canais", movies: "Buscar filmes", series: "Buscar séries" };
  function open(section, startCat) {
    if (root.classList.contains("open") && st.section === section) return;
    st.section = section;
    st.previewItem = null;
    root.dataset.section = section;
    titleEl.textContent = TITLES[section];
    searchInput.value = "";
    updateScope();
    catSearch.value = "";
    core().stop();
    root.classList.add("open");
    pushLayer("browse");
    if (section === "live") {
      core().moveVideo(pvVideo);
      pvName.textContent = "";
      pvGroup.textContent = "";
      pvEpg.innerHTML = "";
      setPvState("Selecione um canal");
      updatePvFav();
      const hasCats = (core().cats().live || []).length;
      st.catKey = startCat || "all";
      renderCats();
      selectCat(st.catKey);
      if (!hasCats) chList.appendChild(el("div", "mg-empty", "Carregando canais..."));
    } else {
      const cats = core().cats()[section] || [];
      const launch = cats.find((x) => /lan[cç]amento/i.test(x.category_name));
      const first = launch || (section === "series" ? { category_id: "latest", category_name: "Lançamentos" } : cats[0]);
      st.catKey = startCat || (first ? String(first.category_id) : "fav");
      renderCats();
      selectCat(st.catKey, startCat ? void 0 : first && first.category_name);
    }
    setTimeout(() => {
      const active = catList.querySelector(".mg-cat.active") || catList.querySelector(".mg-cat");
      if (active) {
        active.focus();
        active.scrollIntoView({ block: "center" });
      }
    }, 50);
  }
  function closeBrowse() {
    clearTimeout(st.previewTimer);
    core().stop();
    core().moveVideo(null);
    root.classList.remove("open");
    detail.classList.remove("open");
    detail.innerHTML = "";
    st.section = null;
    core().home();
    if (window.MGHome) window.MGHome.refreshFocus();
  }
  backBtn.addEventListener("click", goBack);
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || document.querySelector(".mg-picker")) return;
    const top = stack[stack.length - 1];
    if (top === "browse" || top === "detail") {
      e.preventDefault();
      goBack();
    }
  });
  window.mgHandleBack = function() {
    const picker = document.querySelector(".mg-picker");
    if (picker) {
      picker.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      return true;
    }
    const modal = document.getElementById("account-modal");
    if (modal && getComputedStyle(modal).display !== "none") {
      const close = document.getElementById("btn-close-account");
      if (close) close.click();
      return true;
    }
    if (goBack()) return true;
    const player = document.getElementById("player-view");
    if (player && player.classList.contains("active")) {
      const b = document.getElementById("btn-back-home");
      if (b) b.click();
      return true;
    }
    return false;
  };
  bindVideoEvents();
  window.MGBrowse = {
    open,
    // Chamado pelo botão "Voltar" do player: true se a navegação foi tratada aqui
    handlePlayerBack() {
      if (stack[stack.length - 1] === "player") {
        goBack();
        return true;
      }
      return false;
    },
    isOpen: () => root.classList.contains("open"),
    // Abre os detalhes de um filme/série direto da tela inicial
    openItem(section, item) {
      st.section = section;
      openDetail(item);
    }
  };
})();
