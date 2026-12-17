var __defProp = Object.defineProperty;
var __defProps = Object.defineProperties;
var __getOwnPropDescs = Object.getOwnPropertyDescriptors;
var __getOwnPropSymbols = Object.getOwnPropertySymbols;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __propIsEnum = Object.prototype.propertyIsEnumerable;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __spreadValues = (a, b) => {
  for (var prop in b || (b = {}))
    if (__hasOwnProp.call(b, prop))
      __defNormalProp(a, prop, b[prop]);
  if (__getOwnPropSymbols)
    for (var prop of __getOwnPropSymbols(b)) {
      if (__propIsEnum.call(b, prop))
        __defNormalProp(a, prop, b[prop]);
    }
  return a;
};
var __spreadProps = (a, b) => __defProps(a, __getOwnPropDescs(b));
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
  const DEFAULT_EDGE_BASE_URL = "";
  function mgServer() {
    try {
      return localStorage.getItem("mg_server") || "";
    } catch (e) {
      return "";
    }
  }
  function mgMode() {
    try {
      return localStorage.getItem("mg_mode") || "xtream";
    } catch (e) {
      return "xtream";
    }
  }
  function isPanelEdgeUrl(url) {
    return !!url && url.includes("/functions/v1/");
  }
  function resolveEdgeBaseUrl(input) {
    if (!input) return DEFAULT_EDGE_BASE_URL;
    let str = input.trim();
    if (str.includes("/get.php")) {
      str = str.split("/get.php")[0];
    } else if (str.includes("/player_api.php")) {
      str = str.split("/player_api.php")[0];
    }
    if (str.includes("/functions/v1/")) {
      return str.replace(/\/+$/, "");
    }
    const supabaseMatch = str.match(/(?:https?:\/\/)?([a-zA-Z0-9_-]+)\.supabase\.co/i);
    if (supabaseMatch && supabaseMatch[1]) {
      return `https://${supabaseMatch[1]}.supabase.co/functions/v1/xtream-api`;
    }
    if (/^[a-zA-Z0-9_-]{15,35}$/.test(str)) {
      return `https://${str}.supabase.co/functions/v1/xtream-api`;
    }
    if (!str.startsWith("http://") && !str.startsWith("https://")) {
      str = "https://" + str;
    }
    return str.replace(/\/+$/, "");
  }
  function getServerEdgeUrl() {
    const saved = localStorage.getItem("xtream_server_url");
    if (saved) return resolveEdgeBaseUrl(saved);
    return DEFAULT_EDGE_BASE_URL;
  }
  function setServerEdgeUrl(url) {
    if (!url) return "";
    const resolved = resolveEdgeBaseUrl(url);
    if (resolved) {
      localStorage.setItem("xtream_server_url", resolved);
      if (modalUserServer) modalUserServer.textContent = resolved;
    }
    return resolved;
  }
  function getStreamProxyUrl(rawUrl) {
    if (!rawUrl) return "";
    if (rawUrl.includes("/functions/v1/xtream-api") || rawUrl.includes("/functions/v1/stream-proxy")) {
      return rawUrl;
    }
    const edgeBase = getServerEdgeUrl();
    if (edgeBase && edgeBase.includes("/functions/v1/")) {
      const proxyBase = edgeBase.replace(/\/xtream-api\/?$/, "/stream-proxy");
      return `${proxyBase}?url=${encodeURIComponent(rawUrl)}`;
    }
    return rawUrl;
  }
  const homeView = document.getElementById("home-view");
  const playerView = document.getElementById("player-view");
  const liveTime = document.getElementById("live-time");
  const liveDate = document.getElementById("live-date");
  const footerExpText = document.getElementById("footer-exp-text");
  const footerUsernameText = document.getElementById("footer-username-text");
  const tileLive = document.getElementById("tile-live");
  const tileMovies = document.getElementById("tile-movies");
  const tileSeries = document.getElementById("tile-series");
  const tileCatchup = document.getElementById("tile-catchup");
  const tileSettings = document.getElementById("tile-settings");
  const countLive = document.getElementById("count-live");
  const countMovies = document.getElementById("count-movies");
  const countSeries = document.getElementById("count-series");
  const videoContainer = document.getElementById("video-container");
  const mainVideo = document.getElementById("main-video");
  const btnBackHome = document.getElementById("btn-back-home");
  const playerChannelName = document.getElementById("player-channel-name");
  const playerChannelCat = document.getElementById("player-channel-cat");
  const playerSearch = document.getElementById("player-search");
  const playerCategoryFilter = document.getElementById("player-category-filter");
  const playerChannelList = document.getElementById("player-channel-list");
  const bannerOverlay = document.getElementById("channel-banner-overlay");
  const bannerLogo = document.getElementById("banner-logo");
  const bannerTitle = document.getElementById("banner-title");
  const bannerCategory = document.getElementById("banner-category");
  const playerLoading = document.getElementById("player-loading");
  const playerLoadingMsg = document.getElementById("player-loading-msg");
  const playerError = document.getElementById("player-error");
  const playerErrorMsg = document.getElementById("player-error-msg");
  const btnPlayerRetry = document.getElementById("btn-player-retry");
  const btnFullscreen = document.getElementById("btn-fullscreen");
  const btnPip = document.getElementById("btn-pip");
  const channelSidebar = document.getElementById("channel-sidebar");
  const btnToggleSidebar = document.getElementById("btn-toggle-sidebar");
  const btnPinSidebar = document.getElementById("btn-pin-sidebar");
  const sidebarHoverTrigger = document.getElementById("sidebar-hover-trigger");
  const tabAllContent = document.getElementById("tab-all-content");
  const tabFavContent = document.getElementById("tab-fav-content");
  const badgeFavCount = document.getElementById("badge-fav-count");
  const btnPlayerFav = document.getElementById("btn-player-fav");
  const iconPlayerFavStar = document.getElementById("icon-player-fav-star");
  const ctrlBtnPlay = document.getElementById("ctrl-btn-play");
  const ctrlIconPlay = document.getElementById("ctrl-icon-play");
  const ctrlIconPause = document.getElementById("ctrl-icon-pause");
  const ctrlBtnPrev = document.getElementById("ctrl-btn-prev");
  const ctrlBtnNext = document.getElementById("ctrl-btn-next");
  const ctrlBtnMute = document.getElementById("ctrl-btn-mute");
  const ctrlIconVolOn = document.getElementById("ctrl-icon-vol-on");
  const ctrlIconVolOff = document.getElementById("ctrl-icon-vol-off");
  const ctrlVolumeSlider = document.getElementById("ctrl-volume-slider");
  const ctrlTimelineWrap = document.getElementById("controls-timeline-wrap");
  const ctrlProgressFill = document.getElementById("controls-progress-fill");
  const ctrlLiveIndicator = document.getElementById("ctrl-live-indicator");
  const ctrlTimeText = document.getElementById("ctrl-time-text");
  const ctrlBtnAspect = document.getElementById("ctrl-btn-aspect");
  const ctrlBtnPip = document.getElementById("ctrl-btn-pip");
  const ctrlBtnFullscreen = document.getElementById("ctrl-btn-fullscreen");
  const btnUserAvatar = document.getElementById("btn-user-avatar");
  const accountModal = document.getElementById("account-modal");
  const btnCloseAccount = document.getElementById("btn-close-account");
  const btnCancelAccount = document.getElementById("btn-cancel-account");
  const btnLoadListAction = document.getElementById("btn-load-list-action");
  const btnSyncNow = document.getElementById("btn-sync-now");
  const btnSwitchTabAdd = document.getElementById("btn-switch-tab-add");
  const modalUserName = document.getElementById("modal-user-name");
  const modalUserStatus = document.getElementById("modal-user-status");
  const modalUserExp = document.getElementById("modal-user-exp");
  const modalUserChannels = document.getElementById("modal-user-channels");
  const modalUserServer = document.getElementById("modal-user-server");
  const inputM3uUrl = document.getElementById("input-m3u-url");
  const inputXcServer = document.getElementById("input-xc-server");
  const inputXcUser = document.getElementById("input-xc-user");
  const inputXcPass = document.getElementById("input-xc-pass");
  let rawChannels = [];
  let liveChannels = [];
  let movieChannels = [];
  let seriesChannels = [];
  let currentCategoryList = [];
  let currentFilterList = [];
  let currentPlayingItem = null;
  let activeSection = "live";
  let mainHls = null;
  let bannerTimer = null;
  let controlsTimer = null;
  let aspectMode = 0;
  function updateClock() {
    const now = /* @__PURE__ */ new Date();
    const hours = String(now.getHours()).padStart(2, "0");
    const mins = String(now.getMinutes()).padStart(2, "0");
    liveTime.textContent = `${hours}:${mins}`;
    const months = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
    const month = months[now.getMonth()];
    const day = now.getDate();
    const year = now.getFullYear();
    liveDate.textContent = `${day} ${month}, ${year}`;
  }
  updateClock();
  setInterval(updateClock, 1e3);
  function showScreen(screen) {
    homeView.classList.remove("active");
    playerView.classList.remove("active");
    if (screen === "home") {
      homeView.classList.add("active");
      if (mainVideo) {
        mainVideo.pause();
        mainVideo.removeAttribute("src");
        mainVideo.load();
      }
      if (mainHls) {
        mainHls.destroy();
        mainHls = null;
      }
      currentPlayingItem = null;
      hidePlayerLoading();
      hidePlayerError();
    } else if (screen === "player") {
      playerView.classList.add("active");
    }
  }
  function formatExpDate(expDateVal, isTrial = false) {
    if (!expDateVal || expDateVal === "0" || expDateVal === 0 || expDateVal === "null" || expDateVal === "undefined") {
      return "Nenhuma lista carregada";
    }
    let dateObj;
    if (typeof expDateVal === "number" || !isNaN(expDateVal) && !String(expDateVal).includes("-")) {
      dateObj = new Date(parseInt(expDateVal, 10) * 1e3);
    } else {
      dateObj = new Date(expDateVal);
    }
    if (isNaN(dateObj.getTime())) {
      return "Nenhuma lista carregada";
    }
    const day = String(dateObj.getDate()).padStart(2, "0");
    const month = String(dateObj.getMonth() + 1).padStart(2, "0");
    const year = dateObj.getFullYear();
    const hours = String(dateObj.getHours()).padStart(2, "0");
    const mins = String(dateObj.getMinutes()).padStart(2, "0");
    const isExpired = dateObj.getTime() < Date.now();
    const statusLabel = isExpired ? "(Expirado)" : isTrial ? "(Teste)" : "(Ativo)";
    if (modalUserStatus) {
      modalUserStatus.textContent = isExpired ? "Expirado" : isTrial ? "Teste" : "Ativo";
      modalUserStatus.className = "status-pill " + (isExpired ? "expired" : isTrial ? "trial" : "active");
    }
    return `${day}/${month}/${year} ${hours}:${mins} ${statusLabel}`;
  }
  function parseM3uList(text, sourceUrl = "") {
    const lines = text.split(/\r?\n/);
    const items = [];
    let current = null;
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;
      if (line.startsWith("#EXTINF:")) {
        current = {
          name: "Canal",
          logo: "",
          group: "Canais Gerais",
          url: "",
          type: "live"
        };
        const tvgNameMatch = line.match(/tvg-name="([^"]+)"/i);
        const tvgLogoMatch = line.match(/tvg-logo="([^"]+)"/i);
        const groupMatch = line.match(/group-title="([^"]+)"/i);
        if (tvgLogoMatch) current.logo = tvgLogoMatch[1];
        if (groupMatch) current.group = groupMatch[1];
        const commaIdx = line.lastIndexOf(",");
        if (commaIdx !== -1) {
          const namePart = line.substring(commaIdx + 1).trim();
          if (namePart) current.name = namePart;
        } else if (tvgNameMatch) {
          current.name = tvgNameMatch[1];
        }
      } else if (!line.startsWith("#") && current) {
        current.url = line;
        const grpLower = (current.group || "").toLowerCase();
        const urlLower = current.url.toLowerCase();
        if (urlLower.includes("/movie/")) {
          current.type = "movies";
        } else if (urlLower.includes("/series/")) {
          current.type = "series";
        } else if (urlLower.includes("/live/") || /\.(m3u8|ts)(\?|$)/.test(urlLower)) {
          current.type = "live";
        } else if (grpLower.includes("filme") || grpLower.includes("movie") || grpLower.includes("vod")) {
          current.type = "movies";
        } else if (grpLower.includes("serie")) {
          current.type = "series";
        } else {
          current.type = "live";
        }
        items.push(current);
        current = null;
      }
    }
    if (items.length === 0 && sourceUrl && (sourceUrl.startsWith("http://") || sourceUrl.startsWith("https://"))) {
      items.push({
        name: "Transmissão Direta",
        logo: "",
        group: "Ao Vivo",
        url: sourceUrl,
        type: "live"
      });
    }
    return items;
  }
  function processLoadedItems(items, sourceUrl = "") {
    rawChannels = items;
    liveChannels = items.filter((i) => i.type === "live");
    movieChannels = items.filter((i) => i.type === "movies");
    seriesChannels = items.filter((i) => i.type === "series");
    countLive.textContent = `${liveChannels.length} Canais`;
    countMovies.textContent = `${movieChannels.length} Filmes`;
    countSeries.textContent = `${seriesChannels.length} Séries`;
    modalUserChannels.textContent = `${rawChannels.length} canais carregados`;
    if (sourceUrl && sourceUrl.includes("username=")) {
      try {
        const u = new URL(sourceUrl);
        const user = u.searchParams.get("username");
        const pass = u.searchParams.get("password");
        if (user) {
          footerUsernameText.textContent = user;
          modalUserName.textContent = user;
          localStorage.setItem("xtream_username", user);
        }
        if (user && pass) {
          fetchAccountDetails(u.origin + u.pathname.replace(/\/get(\.php)?$/, ""), user, pass);
        }
      } catch (e) {
      }
    }
    updateFavoritesBadge();
    try {
      if (rawChannels.length <= 2e4) localStorage.setItem("xtream_cached_channels", JSON.stringify(rawChannels));
      else localStorage.removeItem("xtream_cached_channels");
    } catch (e) {
      try {
        localStorage.removeItem("xtream_cached_channels");
      } catch (e2) {
      }
    }
    if (playerView && playerView.classList.contains("active")) {
      if (activeSection === "live") currentCategoryList = liveChannels;
      else if (activeSection === "movies") currentCategoryList = movieChannels;
      else if (activeSection === "series") currentCategoryList = seriesChannels;
      populateCategoriesDropdown();
      renderFilteredChannels();
    }
  }
  function fetchAccountDetails(baseUrl, user, pass) {
    return __async(this, null, function* () {
      try {
        modalUserServer.textContent = baseUrl;
        const apiUrl = `${baseUrl}/player_api.php?username=${encodeURIComponent(user)}&password=${encodeURIComponent(pass)}`;
        const res = yield fetch(apiUrl);
        if (!res.ok) return;
        const data = yield res.json();
        if (data && data.user_info) {
          const info = data.user_info;
          footerUsernameText.textContent = info.username || user;
          modalUserName.textContent = info.username || user;
          const formattedExp = formatExpDate(info.exp_date, info.is_trial === "1");
          footerExpText.textContent = formattedExp;
          modalUserExp.textContent = formattedExp;
          modalUserStatus.textContent = info.status === "Active" ? "Ativo" : "Expirado";
          modalUserStatus.className = "status-pill " + (info.status === "Active" ? "active" : "expired");
          localStorage.setItem("xtream_account_info", JSON.stringify(info));
        }
      } catch (err) {
        console.warn("Não foi possível carregar player_api da conta:", err);
      }
    });
  }
  function fetchM3u(url) {
    return __async(this, null, function* () {
      showLoading("Sincronizando lista do servidor...");
      try {
        let text = "";
        try {
          const res = yield fetch(url);
          if (res.ok) {
            text = yield res.text();
          }
        } catch (directErr) {
          console.warn("Fetch direto da lista falhou, tentando via Edge Proxy:", directErr);
        }
        if (!text || !text.includes("#EXT") && !text.includes("http")) {
          const proxied = getStreamProxyUrl(url);
          if (proxied && proxied !== url) {
            const pRes = yield fetch(proxied);
            if (pRes.ok) text = yield pRes.text();
          }
        }
        const items = parseM3uList(text || "", url);
        if (items.length === 0) throw new Error("Nenhum canal encontrado na lista.");
        localStorage.setItem("xtream_saved_m3u_url", url);
        processLoadedItems(items, url);
        hideLoading();
      } catch (err) {
        hideLoading();
        console.error("Erro ao carregar lista:", err);
      }
    });
  }
  function autoFetchLatestTest() {
    return __async(this, null, function* () {
      showLoading("Conectando ao servidor...");
      try {
        const edgeUrl = getServerEdgeUrl();
        const res = yield fetch(`${edgeUrl}/latest-test`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = yield res.json();
        if (data.success && data.client) {
          const client = data.client;
          footerUsernameText.textContent = client.username;
          modalUserName.textContent = client.username;
          const expStr = formatExpDate(client.exp_date, client.is_trial);
          footerExpText.textContent = expStr;
          modalUserExp.textContent = expStr;
          modalUserServer.textContent = edgeUrl;
          const playlistUrl = client.playlist_url.includes("?") ? `${client.playlist_url}&direct=1` : `${client.playlist_url}?direct=1`;
          localStorage.setItem("xtream_username", client.username);
          localStorage.setItem("xtream_saved_exp", expStr);
          localStorage.setItem("xtream_saved_m3u_url", playlistUrl);
          yield fetchM3u(playlistUrl);
        } else {
          throw new Error(data.message || "Nenhum teste ativo encontrado.");
        }
      } catch (err) {
        hideLoading();
        footerUsernameText.textContent = "Desconectado";
        modalUserName.textContent = "Desconectado";
        footerExpText.textContent = "Nenhuma lista carregada";
        modalUserExp.textContent = "Nenhuma lista carregada";
        if (modalUserStatus) {
          modalUserStatus.textContent = "Sem lista";
          modalUserStatus.className = "status-pill offline";
        }
        countLive.textContent = "0 Canais";
        countMovies.textContent = "0 Filmes";
        countSeries.textContent = "0 Séries";
        rawChannels = [];
        liveChannels = [];
        movieChannels = [];
        seriesChannels = [];
        localStorage.removeItem("xtream_cached_channels");
        localStorage.removeItem("xtream_saved_exp");
        console.warn("Nenhum teste ativo ou falha na auto-descoberta:", err);
      }
    });
  }
  let favorites = new Set(JSON.parse(localStorage.getItem("xtream_favorites") || "[]"));
  let isSidebarPinned = localStorage.getItem("xtream_sidebar_pinned") === "true";
  let sidebarCollapseTimer = null;
  let sidebarTabMode = "all";
  function getItemKey(item) {
    if (!item) return "";
    return (item.name || "").trim().toLowerCase();
  }
  function isFavorite(item) {
    return favorites.has(getItemKey(item));
  }
  function toggleFavorite(item) {
    if (!item) return;
    const key = getItemKey(item);
    const wasFav = favorites.has(key);
    if (wasFav) {
      favorites.delete(key);
    } else {
      favorites.add(key);
    }
    localStorage.setItem("xtream_favorites", JSON.stringify(Array.from(favorites)));
    mgFavSync(item, !wasFav);
    updateFavoritesBadge();
    updatePlayerFavButton();
    populateCategoriesDropdown();
    if (sidebarTabMode === "favorites" || playerCategoryFilter.value === "FAVORITES") {
      renderFilteredChannels();
    } else {
      document.querySelectorAll(".item-channel-card").forEach((card, idx) => {
        if (currentFilterList[idx] === item) {
          const btn = card.querySelector(".btn-item-fav");
          if (btn) {
            btn.classList.toggle("active", !wasFav);
            btn.title = !wasFav ? "Remover dos Favoritos" : "Adicionar aos Favoritos";
            const svg = btn.querySelector("svg");
            if (svg) {
              svg.setAttribute("fill", !wasFav ? "#fbbf24" : "none");
              svg.setAttribute("stroke", !wasFav ? "#fbbf24" : "#94a3b8");
            }
          }
        }
      });
    }
  }
  function updateFavoritesBadge() {
    if (badgeFavCount) {
      const activeFavCount = rawChannels.filter((c) => isFavorite(c)).length;
      badgeFavCount.textContent = activeFavCount;
    }
  }
  function updatePlayerFavButton() {
    if (!btnPlayerFav) return;
    const isFav = isFavorite(currentPlayingItem);
    btnPlayerFav.classList.toggle("active", isFav);
    if (iconPlayerFavStar) {
      iconPlayerFavStar.setAttribute("fill", isFav ? "#fbbf24" : "none");
      iconPlayerFavStar.setAttribute("stroke", isFav ? "#fbbf24" : "currentColor");
    }
  }
  function expandSidebar() {
    if (sidebarCollapseTimer) {
      clearTimeout(sidebarCollapseTimer);
      sidebarCollapseTimer = null;
    }
    channelSidebar.classList.remove("collapsed");
    channelSidebar.classList.add("hover-expanded");
  }
  function collapseSidebar() {
    if (isSidebarPinned) return;
    channelSidebar.classList.add("collapsed");
    channelSidebar.classList.remove("hover-expanded");
  }
  function scheduleSidebarCollapse(delay = 3500) {
    if (isSidebarPinned) return;
    if (sidebarCollapseTimer) clearTimeout(sidebarCollapseTimer);
    sidebarCollapseTimer = setTimeout(() => {
      if (!currentPlayingItem || document.querySelector(".mg-picker")) return;
      collapseSidebar();
    }, delay);
  }
  function toggleSidebarPin() {
    isSidebarPinned = !isSidebarPinned;
    localStorage.setItem("xtream_sidebar_pinned", String(isSidebarPinned));
    btnPinSidebar.classList.toggle("pinned", isSidebarPinned);
    btnPinSidebar.title = isSidebarPinned ? "Barra Lateral Fixada (Clique para desafixar e auto-recolher)" : "Fixar Barra Lateral";
    if (isSidebarPinned) {
      channelSidebar.classList.add("pinned");
      expandSidebar();
    } else {
      channelSidebar.classList.remove("pinned");
      scheduleSidebarCollapse(1500);
    }
  }
  function showScreen(screen) {
    if (screen === "player") {
      if (homeView) homeView.classList.remove("active");
      if (playerView) playerView.classList.add("active");
    } else {
      if (playerView) playerView.classList.remove("active");
      if (homeView) homeView.classList.add("active");
    }
  }
  function openSectionInPlayer(section) {
    if (mgApiMode() && window.MGBrowse) {
      window.MGBrowse.open(section);
      return;
    }
    if (mainVideo) {
      mainVideo.pause();
      mainVideo.removeAttribute("src");
      mainVideo.load();
    }
    if (mainHls) {
      mainHls.destroy();
      mainHls = null;
    }
    currentPlayingItem = null;
    hidePlayerLoading();
    hidePlayerError();
    activeSection = section;
    playerSearch.value = "";
    playerCategoryFilter.value = "ALL";
    sidebarTabMode = "all";
    tabAllContent.classList.add("active");
    tabFavContent.classList.remove("active");
    if (section === "live") {
      currentCategoryList = liveChannels;
      playerChannelName.textContent = "TV ao Vivo";
      ctrlLiveIndicator.style.display = "flex";
      ctrlTimeText.style.display = "none";
    } else if (section === "movies") {
      currentCategoryList = mgApiMode() ? [] : movieChannels;
      playerChannelName.textContent = "Filmes VOD";
      ctrlLiveIndicator.style.display = "none";
      ctrlTimeText.style.display = "inline";
    } else if (section === "series") {
      currentCategoryList = mgApiMode() ? [] : seriesChannels;
      mgSeriesShowsBackup = null;
      playerChannelName.textContent = "Séries";
      ctrlLiveIndicator.style.display = "none";
      ctrlTimeText.style.display = "inline";
    }
    updateFavoritesBadge();
    populateCategoriesDropdown();
    renderFilteredChannels();
    showScreen("player");
    if (isSidebarPinned) {
      channelSidebar.classList.add("pinned");
      expandSidebar();
    } else {
      channelSidebar.classList.remove("pinned");
      expandSidebar();
      scheduleSidebarCollapse(3500);
    }
    if (mgApiMode() && (section === "movies" || section === "series")) {
      const first = (mgCats[section] || [])[0];
      if (first) {
        playerCategoryFilter.value = `cat:${first.category_id}`;
        mgSelectCategory(section, first.category_id);
      } else {
        playerChannelList.innerHTML = '<div class="mg-list-msg">Nenhuma categoria disponível.</div>';
      }
      return;
    }
    if (currentCategoryList && currentCategoryList.length > 0) {
      playStream(currentCategoryList[0]);
    } else {
      showPlayerError(
        `Nenhum conteúdo de ${section === "live" ? "canal ao vivo" : section === "movies" ? "filme" : "série"} disponível nesta lista.`
      );
    }
  }
  function populateCategoriesDropdown() {
    if (mgApiMode() && (activeSection === "movies" || activeSection === "series")) {
      const prev = playerCategoryFilter.value;
      const favCount = mgFavList(activeSection).length;
      playerCategoryFilter.innerHTML = `<option value="FAVORITES">⭐ Meus Favoritos (${favCount})</option>`;
      (mgCats[activeSection] || []).forEach((cat) => {
        const opt = document.createElement("option");
        opt.value = `cat:${cat.category_id}`;
        opt.textContent = `📁 ${cat.category_name}`;
        playerCategoryFilter.appendChild(opt);
      });
      if (mgCtxLabel) {
        const ctx = document.createElement("option");
        ctx.value = "mg-ctx";
        ctx.textContent = `📁 ${mgCtxLabel}`;
        playerCategoryFilter.insertBefore(ctx, playerCategoryFilter.options[1] || null);
      }
      if (prev && Array.from(playerCategoryFilter.options).some((o) => o.value === prev)) playerCategoryFilter.value = prev;
      return;
    }
    const cats = /* @__PURE__ */ new Set();
    currentCategoryList.forEach((c) => {
      if (c.group) cats.add(c.group);
    });
    const favCountInSection = currentCategoryList.filter((c) => isFavorite(c)).length;
    playerCategoryFilter.innerHTML = `
      <option value="ALL">📁 Todas as Categorias</option>
      <option value="FAVORITES">⭐ Meus Favoritos (${favCountInSection})</option>
    `;
    Array.from(cats).sort().forEach((cat) => {
      const opt = document.createElement("option");
      opt.value = cat;
      opt.textContent = `📁 ${cat}`;
      playerCategoryFilter.appendChild(opt);
    });
  }
  function renderFilteredChannels() {
    mgSyncCatButton();
    const term = playerSearch.value.toLowerCase().trim();
    const selectedCat = playerCategoryFilter.value;
    const mgFavMode = mgApiMode() && (activeSection === "movies" || activeSection === "series") && (sidebarTabMode === "favorites" || selectedCat === "FAVORITES");
    const baseList = mgFavMode ? mgFavList(activeSection) : currentCategoryList;
    currentFilterList = baseList.filter((c) => {
      if (mgFavMode || selectedCat && (selectedCat.startsWith("cat:") || selectedCat === "mg-ctx")) {
        return !term || c.kind === "back" || c.name.toLowerCase().includes(term);
      }
      const matchTerm = !term || c.name.toLowerCase().includes(term) || c.group && c.group.toLowerCase().includes(term);
      const matchCat = sidebarTabMode === "favorites" || selectedCat === "FAVORITES" ? isFavorite(c) : selectedCat === "ALL" || c.group === selectedCat;
      return matchTerm && matchCat;
    });
    playerChannelList.innerHTML = "";
    if (currentFilterList.length === 0) {
      const emptyDiv = document.createElement("div");
      emptyDiv.style.padding = "32px 16px";
      emptyDiv.style.textAlign = "center";
      emptyDiv.style.color = "#94a3b8";
      emptyDiv.style.fontSize = "13px";
      emptyDiv.innerHTML = sidebarTabMode === "favorites" || selectedCat === "FAVORITES" ? "⭐ Nenhum conteúdo favoritado ainda.<br><span style='font-size:11px;color:#64748b;'>Clique na estrela ao lado de um canal para salvá-lo aqui.</span>" : "Nenhum canal encontrado nesta busca.";
      playerChannelList.appendChild(emptyDiv);
      return;
    }
    mgRenderedCount = 0;
    mgRenderNextPage();
  }
  const MG_PAGE_SIZE = 120;
  let mgRenderedCount = 0;
  let mgMoreObserver = null;
  function mgRenderNextPage() {
    const old = document.getElementById("mg-load-more");
    if (old) old.remove();
    const start = mgRenderedCount;
    const end = Math.min(start + MG_PAGE_SIZE, currentFilterList.length);
    const fragment = document.createDocumentFragment();
    const fallbackSvg = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#FF8A3D" stroke-width="2"><rect x="2" y="7" width="20" height="15" rx="2"/><polyline points="17 2 12 7 7 2"/></svg>`;
    currentFilterList.slice(start, end).forEach((channel) => {
      const card = document.createElement("div");
      card.className = "item-channel-card" + (currentPlayingItem === channel ? " active" : "");
      const logoBox = document.createElement("div");
      logoBox.className = "item-logo-box";
      if (channel.logo) {
        const img = document.createElement("img");
        img.loading = "lazy";
        img.decoding = "async";
        img.src = channel.logo;
        img.alt = channel.name;
        img.onerror = () => {
          img.remove();
          logoBox.innerHTML = fallbackSvg;
        };
        logoBox.appendChild(img);
      } else {
        logoBox.innerHTML = fallbackSvg;
      }
      const info = document.createElement("div");
      info.className = "item-channel-info-col";
      const nameEl = document.createElement("div");
      nameEl.className = "item-channel-name";
      nameEl.textContent = channel.name;
      nameEl.title = channel.name;
      const catEl = document.createElement("div");
      catEl.className = "item-channel-cat";
      catEl.textContent = channel.group || "Geral";
      info.appendChild(nameEl);
      info.appendChild(catEl);
      const isFav = isFavorite(channel);
      const favBtn = document.createElement("button");
      favBtn.className = "btn-item-fav" + (isFav ? " active" : "");
      favBtn.title = isFav ? "Remover dos Favoritos" : "Adicionar aos Favoritos";
      favBtn.innerHTML = `<svg viewBox="0 0 24 24" width="16" height="16" fill="${isFav ? "#fbbf24" : "none"}" stroke="${isFav ? "#fbbf24" : "#94a3b8"}" stroke-width="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`;
      favBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        toggleFavorite(channel);
      });
      card.appendChild(logoBox);
      card.appendChild(info);
      card.appendChild(favBtn);
      card.addEventListener("click", () => {
        playStream(channel);
      });
      fragment.appendChild(card);
    });
    mgRenderedCount = end;
    const remaining = currentFilterList.length - end;
    if (remaining > 0) {
      const more = document.createElement("button");
      more.id = "mg-load-more";
      more.type = "button";
      more.className = "mg-load-more";
      more.textContent = `Mostrar mais (${remaining.toLocaleString("pt-BR")} restantes)`;
      more.addEventListener("click", (e) => {
        e.stopPropagation();
        mgRenderNextPage();
      });
      fragment.appendChild(more);
    }
    playerChannelList.appendChild(fragment);
    if (mgMoreObserver) mgMoreObserver.disconnect();
    const moreBtn = document.getElementById("mg-load-more");
    if (moreBtn && "IntersectionObserver" in window) {
      mgMoreObserver = new IntersectionObserver((entries) => {
        if (entries.some((en) => en.isIntersecting)) {
          mgMoreObserver.disconnect();
          mgRenderNextPage();
        }
      }, { root: playerChannelList, rootMargin: "300px" });
      mgMoreObserver.observe(moreBtn);
    }
  }
  function mgNormalizeStreamUrl(url) {
    if (!url) return url;
    const liveTs = url.match(/^(.*\/live\/[^/]+\/[^/]+\/[^/?#]+)\.ts([?#].*)?$/i);
    if (liveTs) return `${liveTs[1]}.m3u8${liveTs[2] || ""}`;
    const legacy = url.match(/^(https?:\/\/[^/]+)\/([^/]+)\/([^/]+)\/(\d+)$/i);
    if (legacy && !/^(live|movie|series)$/i.test(legacy[2])) {
      return `${legacy[1]}/live/${legacy[2]}/${legacy[3]}/${legacy[4]}.m3u8`;
    }
    return url;
  }
  let mgPlayToken = 0;
  mainVideo.addEventListener("playing", () => {
    hidePlayerLoading();
    hidePlayerError();
  });
  mainVideo.addEventListener("error", () => {
    if (mainHls) return;
    const code = mainVideo.error && mainVideo.error.code;
    if (!mainVideo.currentSrc) return;
    showPlayerError(code === 4 ? "Este conteúdo está num formato que o aparelho não consegue reproduzir." : "Não foi possível abrir este conteúdo agora. Tente novamente.");
  });
  function mgUnproxyUrl(u) {
    try {
      if (u && u.indexOf("/_capacitor_http_interceptor_") > -1) {
        return new URL(u).searchParams.get("u") || u;
      }
    } catch (e) {
    }
    return u;
  }
  function mgMakeHlsLoader() {
    const Base = window.Hls && window.Hls.DefaultConfig && window.Hls.DefaultConfig.loader;
    if (!Base || !window.Capacitor) return void 0;
    return class MgLoader extends Base {
      load(context, config, callbacks) {
        const onSuccess = callbacks.onSuccess;
        const wrapped = Object.assign({}, callbacks, {
          onSuccess: (response, stats, ctx, networkDetails) => {
            if (response && typeof response.url === "string") response.url = mgUnproxyUrl(response.url);
            onSuccess(response, stats, ctx, networkDetails);
          }
        });
        super.load(context, config, wrapped);
      }
    };
  }
  function mgResolveFinalUrl(url) {
    return __async(this, null, function* () {
      const http = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.CapacitorHttp;
      if (!http || !/\.m3u8(\?|$)/i.test(url)) return url;
      try {
        const r = yield http.request({ url, method: "GET", responseType: "text", connectTimeout: 15e3, readTimeout: 15e3 });
        return r && r.url || url;
      } catch (e) {
        return url;
      }
    });
  }
  const mgLowMem = !!window.MG_TVMODE || (navigator.deviceMemory || 4) <= 2;
  let mgStallUrl = "", mgStallReloads = 0;
  function mgWatchStall(token, item) {
    let lastT = -1, stuck = 0;
    if (mgStallUrl !== item.url) {
      mgStallUrl = item.url;
      mgStallReloads = 0;
    }
    const tick = () => {
      if (token !== mgPlayToken) return;
      const v = mainVideo;
      if (!v.paused && v.readyState >= 1 && !v.ended) {
        if (v.currentTime === lastT) stuck++;
        else stuck = 0;
        lastT = v.currentTime;
        if (stuck >= 3) {
          stuck = 0;
          if (mgStallReloads < 2 && mainHls) {
            mgStallReloads++;
            if (mgStallReloads === 1) {
              mainHls.recoverMediaError();
            } else {
              playStream(item);
              return;
            }
          }
        }
      }
      setTimeout(tick, 3e3);
    };
    setTimeout(tick, 8e3);
  }
  function playStream(item) {
    if (!item || !item.url) return;
    if (item.kind === "show") {
      mgOpenSeries(item);
      return;
    }
    if (item.kind === "back") {
      mgBackToShows();
      return;
    }
    currentPlayingItem = item;
    hidePlayerError();
    showPlayerLoading(`Conectando a ${item.name}...`);
    const myToken = ++mgPlayToken;
    setTimeout(() => {
      if (myToken === mgPlayToken && playerLoading.style.display === "flex") {
        if (mainHls) {
          mainHls.destroy();
          mainHls = null;
        }
        showPlayerError("Este canal não respondeu. Tente outro canal ou tente novamente em instantes.");
      }
    }, 3e4);
    playerChannelName.textContent = item.name;
    playerChannelCat.textContent = item.group || "Geral";
    updatePlayerFavButton();
    showBannerOverlay(item);
    document.querySelectorAll(".item-channel-card").forEach((card, idx) => {
      if (currentFilterList[idx] === item) {
        card.classList.add("active");
        card.scrollIntoView({ behavior: "smooth", block: "nearest" });
      } else {
        card.classList.remove("active");
      }
    });
    if (mainHls) {
      mainHls.destroy();
      mainHls = null;
    }
    const rawUrl = mgNormalizeStreamUrl(item.url);
    const proxiedUrl = getStreamProxyUrl(rawUrl);
    const streamUrl = rawUrl;
    const isDirectMp4 = rawUrl.toLowerCase().endsWith(".mp4") || rawUrl.toLowerCase().endsWith(".mkv");
    const isHls = !isDirectMp4 || rawUrl.includes(".m3u8") || rawUrl.includes("/m3u8/") || rawUrl.includes(".txt") || rawUrl.includes(".m3u") || rawUrl.includes("output=m3u8") || rawUrl.includes("output=ts") || rawUrl.includes("/live/") || rawUrl.includes("/hls/");
    let fallbackAttempted = false;
    let mediaRecoveries = 0;
    mgWatchStall(myToken, item);
    function initHls(sourceUrl) {
      if (mainHls) {
        mainHls.destroy();
        mainHls = null;
      }
      const mgLoader = mgMakeHlsLoader();
      mainHls = new window.Hls(__spreadProps(__spreadValues({}, mgLoader ? { loader: mgLoader } : {}), {
        debug: false,
        enableWorker: true,
        // IPTV ao vivo nao e LL-HLS. Em aparelhos fracos (Fire Stick) o modo baixa
        // latencia e um buffer grande fazem o video engasgar e travar.
        lowLatencyMode: false,
        backBufferLength: mgLowMem ? 10 : 60,
        maxBufferLength: mgLowMem ? 20 : 30,
        maxBufferSize: (mgLowMem ? 30 : 60) * 1e6,
        manifestLoadingTimeOut: 25e3,
        manifestLoadingMaxRetry: 6,
        fragLoadingTimeOut: 25e3,
        fragLoadingMaxRetry: 6,
        levelLoadingTimeOut: 25e3,
        levelLoadingMaxRetry: 6
      }));
      mainHls.loadSource(sourceUrl);
      mainHls.attachMedia(mainVideo);
      mainHls.on(window.Hls.Events.MANIFEST_PARSED, () => {
        hidePlayerLoading();
        mainVideo.play().catch(() => {
        });
      });
      mainHls.on(window.Hls.Events.ERROR, (_event, data) => {
        if (data.fatal) {
          switch (data.type) {
            case window.Hls.ErrorTypes.NETWORK_ERROR:
              if (!fallbackAttempted) {
                fallbackAttempted = true;
                const altUrl = sourceUrl === rawUrl ? proxiedUrl : rawUrl;
                if (altUrl && altUrl !== sourceUrl) {
                  showPlayerLoading("Alternando rota de conexão...");
                  initHls(altUrl);
                  return;
                }
              }
              mainHls.destroy();
              mainHls = null;
              mainVideo.src = sourceUrl;
              mainVideo.load();
              mainVideo.play().then(() => hidePlayerLoading()).catch(() => {
                showPlayerError("Não foi possível abrir este canal agora.");
              });
              break;
            case window.Hls.ErrorTypes.MEDIA_ERROR:
              mediaRecoveries++;
              if (mediaRecoveries === 2) mainHls.swapAudioCodec();
              if (mediaRecoveries <= 3) {
                mainHls.recoverMediaError();
                break;
              }
              mainHls.destroy();
              mainHls = null;
              showPlayerError("Este canal não pôde ser decodificado neste aparelho.");
              break;
            default:
              showPlayerError("Erro fatal no fluxo de transmissão: " + (data.details || "Fluxo inacessível"));
              mainHls.destroy();
              break;
          }
        }
      });
    }
    if (window.Hls && window.Hls.isSupported() && isHls) {
      mgResolveFinalUrl(streamUrl).then((finalUrl) => {
        if (myToken !== mgPlayToken) return;
        initHls(finalUrl);
      });
    } else {
      if (mainHls) {
        mainHls.destroy();
        mainHls = null;
      }
      mainVideo.src = streamUrl;
      mainVideo.load();
      mainVideo.play().then(() => hidePlayerLoading()).catch((err) => {
        if (err && err.name === "AbortError") {
          mainVideo.addEventListener("canplay", () => mainVideo.play().catch(() => {
          }), { once: true });
          return;
        }
        if (!fallbackAttempted) {
          fallbackAttempted = true;
          if (proxiedUrl && proxiedUrl !== streamUrl) {
            showPlayerLoading("Tentando via Proxy...");
            initHls(proxiedUrl);
            return;
          }
        }
        showPlayerError("Falha na reprodução: " + (err.message || err));
      });
    }
  }
  function showBannerOverlay(item) {
    bannerTitle.textContent = item.name;
    bannerCategory.textContent = item.group || "Geral";
    bannerLogo.src = item.logo || "/play-on.png";
    bannerOverlay.classList.add("show");
    if (bannerTimer) clearTimeout(bannerTimer);
    bannerTimer = setTimeout(() => {
      bannerOverlay.classList.remove("show");
    }, 3500);
  }
  function showPlayerLoading(msg) {
    playerLoadingMsg.textContent = msg;
    playerLoading.style.display = "flex";
  }
  function hidePlayerLoading() {
    playerLoading.style.display = "none";
  }
  function showPlayerError(msg) {
    hidePlayerLoading();
    playerErrorMsg.textContent = msg;
    playerError.style.display = "flex";
  }
  function hidePlayerError() {
    playerError.style.display = "none";
  }
  function showLoading(msg) {
    showPlayerLoading(msg);
  }
  function hideLoading() {
    hidePlayerLoading();
  }
  function triggerVideoControls() {
    videoContainer.classList.add("controls-active");
    if (controlsTimer) clearTimeout(controlsTimer);
    controlsTimer = setTimeout(() => {
      if (!mainVideo.paused) {
        videoContainer.classList.remove("controls-active");
      }
    }, 3500);
  }
  videoContainer.addEventListener("mousemove", triggerVideoControls);
  let connectionPingTimer = null;
  function sendConnectionHeartbeat() {
    if (!currentPlayingItem || mainVideo.paused) return;
    try {
      const username = localStorage.getItem("xtream_username") || "";
      const streamUrl = currentPlayingItem.url || "";
      const streamName = currentPlayingItem.name || "Canal";
      const streamType = currentPlayingItem.type || "live";
      const pingBase = getServerEdgeUrl();
      if (!isPanelEdgeUrl(pingBase)) return;
      fetch(`${pingBase}/ping`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username,
          streamName,
          streamType,
          streamUrl
        })
      }).catch(() => {
      });
    } catch (e) {
    }
  }
  mainVideo.addEventListener("playing", () => {
    sendConnectionHeartbeat();
    if (connectionPingTimer) clearInterval(connectionPingTimer);
    connectionPingTimer = setInterval(sendConnectionHeartbeat, 15e3);
  });
  mainVideo.addEventListener("pause", () => {
    if (connectionPingTimer) {
      clearInterval(connectionPingTimer);
      connectionPingTimer = null;
    }
  });
  mainVideo.addEventListener("ended", () => {
    if (connectionPingTimer) {
      clearInterval(connectionPingTimer);
      connectionPingTimer = null;
    }
  });
  videoContainer.addEventListener("mouseenter", triggerVideoControls);
  videoContainer.addEventListener("click", (e) => {
    if (e.target.closest(".video-controls-overlay") || e.target.closest(".btn-retry")) return;
    if (mainVideo.paused) mainVideo.play();
    else mainVideo.pause();
    triggerVideoControls();
  });
  videoContainer.addEventListener("mouseleave", () => {
    if (!mainVideo.paused) {
      videoContainer.classList.remove("controls-active");
    }
  });
  mainVideo.addEventListener("play", () => {
    ctrlIconPlay.style.display = "none";
    ctrlIconPause.style.display = "block";
  });
  mainVideo.addEventListener("pause", () => {
    ctrlIconPlay.style.display = "block";
    ctrlIconPause.style.display = "none";
    videoContainer.classList.add("controls-active");
  });
  ctrlBtnPlay.addEventListener("click", (e) => {
    e.stopPropagation();
    if (mainVideo.paused) mainVideo.play();
    else mainVideo.pause();
  });
  ctrlBtnPrev.addEventListener("click", (e) => {
    e.stopPropagation();
    const idx = currentFilterList.indexOf(currentPlayingItem);
    if (idx > 0) playStream(currentFilterList[idx - 1]);
  });
  ctrlBtnNext.addEventListener("click", (e) => {
    e.stopPropagation();
    const idx = currentFilterList.indexOf(currentPlayingItem);
    if (idx < currentFilterList.length - 1) playStream(currentFilterList[idx + 1]);
  });
  ctrlVolumeSlider.addEventListener("input", (e) => {
    const val = parseFloat(e.target.value);
    mainVideo.volume = val;
    mainVideo.muted = val === 0;
    updateVolumeIcons(mainVideo.muted);
  });
  ctrlBtnMute.addEventListener("click", (e) => {
    e.stopPropagation();
    mainVideo.muted = !mainVideo.muted;
    updateVolumeIcons(mainVideo.muted);
  });
  function updateVolumeIcons(muted) {
    if (muted || mainVideo.volume === 0) {
      ctrlIconVolOn.style.display = "none";
      ctrlIconVolOff.style.display = "block";
    } else {
      ctrlIconVolOn.style.display = "block";
      ctrlIconVolOff.style.display = "none";
    }
  }
  mainVideo.addEventListener("timeupdate", () => {
    if (mainVideo.duration && isFinite(mainVideo.duration)) {
      const pct = mainVideo.currentTime / mainVideo.duration * 100;
      ctrlProgressFill.style.width = `${pct}%`;
      const curStr = formatTimeSec(mainVideo.currentTime);
      const durStr = formatTimeSec(mainVideo.duration);
      ctrlTimeText.textContent = `${curStr} / ${durStr}`;
    }
  });
  ctrlTimelineWrap.addEventListener("click", (e) => {
    e.stopPropagation();
    if (mainVideo.duration && isFinite(mainVideo.duration)) {
      const rect = ctrlTimelineWrap.getBoundingClientRect();
      const pos = (e.clientX - rect.left) / rect.width;
      mainVideo.currentTime = pos * mainVideo.duration;
    }
  });
  function formatTimeSec(sec) {
    if (!sec || isNaN(sec)) return "00:00";
    const h = Math.floor(sec / 3600);
    const m = Math.floor(sec % 3600 / 60);
    const s = Math.floor(sec % 60);
    if (h > 0) {
      return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
    }
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }
  ctrlBtnAspect.addEventListener("click", (e) => {
    e.stopPropagation();
    aspectMode = (aspectMode + 1) % 3;
    if (aspectMode === 0) mainVideo.style.objectFit = "contain";
    else if (aspectMode === 1) mainVideo.style.objectFit = "cover";
    else if (aspectMode === 2) mainVideo.style.objectFit = "fill";
  });
  ctrlBtnPip.addEventListener("click", (e) => {
    e.stopPropagation();
    if (document.pictureInPictureElement) document.exitPictureInPicture().catch(() => {
    });
    else if (mainVideo.requestPictureInPicture) mainVideo.requestPictureInPicture().catch(() => {
    });
  });
  ctrlBtnFullscreen.addEventListener("click", (e) => {
    e.stopPropagation();
    btnFullscreen.click();
  });
  function openAccountModal(tabId = "tab-user-info") {
    modalUserName.textContent = footerUsernameText.textContent || "Desconectado";
    modalUserExp.textContent = footerExpText.textContent || "Nenhuma lista carregada";
    modalUserChannels.textContent = `${rawChannels.length} canais carregados`;
    if (modalUserServer) modalUserServer.textContent = getServerEdgeUrl();
    if (inputXcServer && !inputXcServer.value) {
      inputXcServer.value = localStorage.getItem("xtream_server_url") || "";
    }
    if (rawChannels.length === 0 && modalUserStatus) {
      modalUserStatus.textContent = "Sem lista";
      modalUserStatus.className = "status-pill offline";
    }
    document.querySelectorAll(".modal-tab").forEach((t) => t.classList.remove("active"));
    document.querySelectorAll(".tab-pane").forEach((p) => p.classList.remove("active"));
    const tabBtn = document.querySelector(`.modal-tab[data-tab="${tabId}"]`);
    const tabPane = document.getElementById(tabId);
    if (tabBtn) tabBtn.classList.add("active");
    if (tabPane) tabPane.classList.add("active");
    accountModal.style.display = "flex";
  }
  function closeAccountModal() {
    accountModal.style.display = "none";
  }
  btnUserAvatar.addEventListener("click", () => openAccountModal("tab-user-info"));
  tileLive.addEventListener("click", () => openSectionInPlayer("live"));
  tileMovies.addEventListener("click", () => openSectionInPlayer("movies"));
  tileSeries.addEventListener("click", () => openSectionInPlayer("series"));
  tileCatchup.addEventListener("click", () => openSectionInPlayer("live"));
  tileSettings.addEventListener("click", () => openAccountModal("tab-add-list"));
  btnBackHome.addEventListener("click", () => showScreen("home"));
  if (btnToggleSidebar) {
    btnToggleSidebar.addEventListener("click", () => {
      if (channelSidebar.classList.contains("collapsed")) {
        expandSidebar();
      } else {
        collapseSidebar();
      }
    });
  }
  if (btnPinSidebar) {
    btnPinSidebar.addEventListener("click", toggleSidebarPin);
    if (isSidebarPinned) {
      btnPinSidebar.classList.add("pinned");
      btnPinSidebar.title = "Barra Lateral Fixada (Clique para desafixar e auto-recolher)";
    }
  }
  if (sidebarHoverTrigger) {
    sidebarHoverTrigger.addEventListener("mouseenter", expandSidebar);
  }
  if (channelSidebar) {
    channelSidebar.addEventListener("mouseenter", expandSidebar);
    channelSidebar.addEventListener("mouseleave", () => {
      scheduleSidebarCollapse(1200);
    });
  }
  if (tabAllContent) {
    tabAllContent.addEventListener("click", () => {
      sidebarTabMode = "all";
      tabAllContent.classList.add("active");
      tabFavContent.classList.remove("active");
      if (playerCategoryFilter.value === "FAVORITES") {
        playerCategoryFilter.value = "ALL";
      }
      renderFilteredChannels();
    });
  }
  if (tabFavContent) {
    tabFavContent.addEventListener("click", () => {
      sidebarTabMode = "favorites";
      tabFavContent.classList.add("active");
      tabAllContent.classList.remove("active");
      renderFilteredChannels();
    });
  }
  if (btnPlayerFav) {
    btnPlayerFav.addEventListener("click", () => {
      toggleFavorite(currentPlayingItem);
    });
  }
  const mgCatButton = document.createElement("button");
  mgCatButton.type = "button";
  mgCatButton.id = "mg-cat-button";
  mgCatButton.className = "mg-cat-button";
  playerCategoryFilter.parentNode.insertBefore(mgCatButton, playerCategoryFilter);
  playerCategoryFilter.style.display = "none";
  function mgSyncCatButton() {
    const btn = document.getElementById("mg-cat-button");
    if (!btn) return;
    const opt = playerCategoryFilter.options[playerCategoryFilter.selectedIndex];
    btn.innerHTML = "";
    const label = document.createElement("span");
    label.className = "mg-cat-label";
    label.textContent = opt ? opt.textContent : "📁 Categorias";
    const arrow = document.createElement("span");
    arrow.className = "mg-cat-arrow";
    arrow.textContent = "▾";
    btn.append(label, arrow);
  }
  function mgOpenCategoryPicker() {
    var _a, _b;
    const overlay = document.createElement("div");
    overlay.className = "mg-picker";
    const box = document.createElement("div");
    box.className = "mg-picker-box";
    const head = document.createElement("div");
    head.className = "mg-picker-head";
    head.textContent = "Categorias";
    const list = document.createElement("div");
    list.className = "mg-picker-list";
    let current = null;
    Array.from(playerCategoryFilter.options).forEach((opt) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "mg-picker-item" + (opt.value === playerCategoryFilter.value ? " active" : "");
      b.textContent = opt.textContent;
      b.addEventListener("click", () => {
        close();
        if (playerCategoryFilter.value !== opt.value) {
          playerCategoryFilter.value = opt.value;
          playerCategoryFilter.dispatchEvent(new Event("change"));
        }
      });
      if (opt.value === playerCategoryFilter.value) current = b;
      list.appendChild(b);
    });
    box.append(head, list);
    overlay.appendChild(box);
    function close() {
      overlay.remove();
      document.removeEventListener("keydown", onKey, true);
      mgCatButton.focus();
    }
    function onKey(e) {
      if (e.key === "Escape" || e.key === "Backspace" || e.key === "GoBack" || e.keyCode === 4) {
        e.preventDefault();
        e.stopPropagation();
        close();
        return;
      }
    }
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) close();
    });
    document.addEventListener("keydown", onKey, true);
    document.body.appendChild(overlay);
    (_a = current || list.firstChild) == null ? void 0 : _a.focus();
    (_b = current || list.firstChild) == null ? void 0 : _b.scrollIntoView({ block: "center" });
  }
  mgCatButton.addEventListener("click", (e) => {
    e.stopPropagation();
    mgOpenCategoryPicker();
  });
  let mgSearchTimer = null;
  playerSearch.addEventListener("input", () => {
    clearTimeout(mgSearchTimer);
    mgSearchTimer = setTimeout(() => renderFilteredChannels(), 300);
  });
  playerCategoryFilter.addEventListener("change", () => {
    const v = playerCategoryFilter.value;
    if (mgApiMode() && (activeSection === "movies" || activeSection === "series") && v.startsWith("cat:")) {
      if (sidebarTabMode === "favorites") {
        sidebarTabMode = "all";
        tabAllContent.classList.add("active");
        tabFavContent.classList.remove("active");
      }
      playerSearch.value = "";
      mgSelectCategory(activeSection, v.slice(4));
      return;
    }
    if (playerCategoryFilter.value === "FAVORITES") {
      sidebarTabMode = "favorites";
      tabFavContent.classList.add("active");
      tabAllContent.classList.remove("active");
    } else if (sidebarTabMode === "favorites") {
      sidebarTabMode = "all";
      tabAllContent.classList.add("active");
      tabFavContent.classList.remove("active");
    }
    renderFilteredChannels();
  });
  btnPlayerRetry.addEventListener("click", () => {
    if (currentPlayingItem) playStream(currentPlayingItem);
  });
  btnFullscreen.addEventListener("click", () => {
    if (!document.fullscreenElement) {
      videoContainer.requestFullscreen().catch(() => {
      });
    } else {
      document.exitFullscreen().catch(() => {
      });
    }
  });
  btnPip.addEventListener("click", () => {
    if (document.pictureInPictureElement) {
      document.exitPictureInPicture().catch(() => {
      });
    } else if (mainVideo && mainVideo.requestPictureInPicture) {
      mainVideo.requestPictureInPicture().catch(() => {
      });
    }
  });
  function openAccountModal(tabId = "tab-user-info") {
    if (!accountModal) return;
    accountModal.style.display = "flex";
    if (tabId) {
      document.querySelectorAll(".modal-tab").forEach((t) => {
        if (t.getAttribute("data-tab") === tabId) t.classList.add("active");
        else t.classList.remove("active");
      });
      document.querySelectorAll(".tab-pane").forEach((p) => {
        if (p.id === tabId) p.classList.add("active");
        else p.classList.remove("active");
      });
    }
  }
  function closeAccountModal() {
    if (accountModal) accountModal.style.display = "none";
  }
  if (tileLive) {
    tileLive.addEventListener("click", () => openSectionInPlayer("live"));
  }
  if (tileMovies) {
    tileMovies.addEventListener("click", () => openSectionInPlayer("movies"));
  }
  if (tileSeries) {
    tileSeries.addEventListener("click", () => openSectionInPlayer("series"));
  }
  if (tileCatchup) {
    tileCatchup.addEventListener("click", () => openSectionInPlayer("live"));
  }
  if (btnBackHome) {
    btnBackHome.addEventListener("click", () => {
      if (mainVideo) mainVideo.pause();
      if (mainHls) {
        mainHls.destroy();
        mainHls = null;
      }
      showScreen("home");
    });
  }
  if (btnUserAvatar) {
    btnUserAvatar.addEventListener("click", () => openAccountModal("tab-user-info"));
  }
  if (tileSettings) {
    tileSettings.addEventListener("click", () => openAccountModal("tab-user-info"));
  }
  if (accountModal) {
    accountModal.addEventListener("click", (e) => {
      if (e.target === accountModal) closeAccountModal();
    });
  }
  document.querySelectorAll(".modal-tab").forEach((tab) => {
    tab.addEventListener("click", (e) => {
      var _a;
      document.querySelectorAll(".modal-tab").forEach((t) => t.classList.remove("active"));
      document.querySelectorAll(".tab-pane").forEach((p) => p.classList.remove("active"));
      e.target.classList.add("active");
      const targetId = e.target.getAttribute("data-tab");
      (_a = document.getElementById(targetId)) == null ? void 0 : _a.classList.add("active");
    });
  });
  if (btnCloseAccount) btnCloseAccount.addEventListener("click", closeAccountModal);
  if (btnCancelAccount) btnCancelAccount.addEventListener("click", closeAccountModal);
  if (btnSyncNow) {
    btnSyncNow.addEventListener("click", () => {
      closeAccountModal();
      if (mgApiMode()) {
        mgLoadFromApi();
        return;
      }
      const savedUrl = localStorage.getItem("xtream_saved_m3u_url");
      if (savedUrl) fetchM3u(savedUrl);
      else if (isPanelEdgeUrl(getServerEdgeUrl())) autoFetchLatestTest();
      else openAccountModal("tab-add-list");
    });
  }
  if (btnSwitchTabAdd) {
    btnSwitchTabAdd.addEventListener("click", () => {
      openAccountModal("tab-add-list");
    });
  }
  function handleLoadSingleUrl() {
    if (!inputM3uUrl) return;
    const url = inputM3uUrl.value.trim();
    if (!url) {
      closeAccountModal();
      return;
    }
    setServerEdgeUrl(url);
    closeAccountModal();
    fetchM3u(url);
  }
  if (btnLoadListAction) btnLoadListAction.addEventListener("click", handleLoadSingleUrl);
  if (inputM3uUrl) {
    inputM3uUrl.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        handleLoadSingleUrl();
      }
    });
  }
  const inputM3uFile = document.getElementById("input-m3u-file");
  const btnBrowseM3u = document.getElementById("btn-browse-m3u");
  const labelFileSelected = document.getElementById("label-file-selected");
  if (btnBrowseM3u && inputM3uFile) {
    btnBrowseM3u.addEventListener("click", () => {
      inputM3uFile.click();
    });
    inputM3uFile.addEventListener("change", (e) => {
      var _a;
      const file = (_a = e.target.files) == null ? void 0 : _a[0];
      if (!file) return;
      if (labelFileSelected) {
        labelFileSelected.textContent = file.name;
      }
      const reader = new FileReader();
      reader.onload = (event) => {
        var _a2;
        const content = (_a2 = event.target) == null ? void 0 : _a2.result;
        if (typeof content === "string" && content.trim()) {
          const items = parseM3uList(content, file.name);
          if (items.length > 0) {
            closeAccountModal();
            processLoadedItems(items, file.name);
            localStorage.setItem("xtream_saved_m3u_url", file.name);
            openSectionInPlayer("live");
          } else {
            showPlayerError("Nenhum canal válido encontrado no arquivo M3U.");
          }
        }
      };
      reader.readAsText(file);
    });
  }
  window.addEventListener("keydown", (e) => {
    if (e.target.tagName === "INPUT" || e.target.tagName === "SELECT") return;
    if (!playerView.classList.contains("active") || document.querySelector(".mg-browse.open, .mg-picker")) return;
    if (e.code === "Escape" && window.MGBrowse && window.MGBrowse.handlePlayerBack()) return;
    if (e.code === "Space") {
      e.preventDefault();
      if (mainVideo.paused) mainVideo.play();
      else mainVideo.pause();
    } else if (e.code === "KeyF") {
      btnFullscreen.click();
    } else if (e.code === "KeyM") {
      mainVideo.muted = !mainVideo.muted;
      updateVolumeIcons(mainVideo.muted);
    } else if (e.code === "ArrowUp") {
      e.preventDefault();
      const idx = currentFilterList.indexOf(currentPlayingItem);
      if (idx > 0) playStream(currentFilterList[idx - 1]);
    } else if (e.code === "ArrowDown") {
      e.preventDefault();
      const idx = currentFilterList.indexOf(currentPlayingItem);
      if (idx < currentFilterList.length - 1) playStream(currentFilterList[idx + 1]);
    } else if (e.code === "Escape") {
      if (accountModal.style.display === "flex") {
        closeAccountModal();
      } else if (playerView.classList.contains("active")) {
        showScreen("home");
      }
    }
  });
  updateFavoritesBadge();
  const MG_CACHE_KEY = "mg_cache_v1";
  const mgCatCache = /* @__PURE__ */ new Map();
  let mgCats = { live: [], movies: [], series: [] };
  let mgSeriesShowsBackup = null;
  function mgCreds() {
    const user = localStorage.getItem("mg_user");
    const pass = localStorage.getItem("mg_pass");
    return user && pass ? { user, pass } : null;
  }
  function mgApiMode() {
    return mgMode() === "m3u" ? !!localStorage.getItem("mg_m3u_url") : !!(mgServer() && mgCreds());
  }
  function mgApi(_0) {
    return __async(this, arguments, function* (action, params = {}) {
      if (mgMode() === "m3u") throw new Error("m3u");
      const c = mgCreds();
      const q = new URLSearchParams({ username: c.user, password: c.pass });
      if (action) q.set("action", action);
      Object.entries(params).forEach(([k, v]) => q.set(k, v));
      const res = yield fetch(`${mgServer()}/player_api.php?${q.toString()}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const txt = yield res.text();
      return txt ? JSON.parse(txt) : null;
    });
  }
  function mgStreamBase(kind) {
    const c = mgCreds();
    return `${mgServer()}/${kind}/${encodeURIComponent(c.user)}/${encodeURIComponent(c.pass)}`;
  }
  // Indice id -> nome da categoria. Antes era uma busca na lista inteira para cada
  // canal (milhares de canais x centenas de categorias), lento em box fraca.
  const mgCatIdx = { live: null, movies: null, series: null };
  const mgCatIdxSrc = { live: null, movies: null, series: null };
  function mgCatName(section, id) {
    const list = mgCats[section] || [];
    let idx = mgCatIdx[section];
    if (!idx || mgCatIdxSrc[section] !== list) {
      idx = /* @__PURE__ */ new Map();
      list.forEach((x) => {
        const k = String(x.category_id);
        if (!idx.has(k)) idx.set(k, x.category_name);
      });
      mgCatIdx[section] = idx;
      mgCatIdxSrc[section] = list;
    }
    return idx.get(String(id)) || "";
  }
  function mgMapLive(list) {
    const base = mgStreamBase("live");
    return (Array.isArray(list) ? list : []).map((x) => ({
      name: x.name || "Canal",
      logo: x.stream_icon || "",
      group: mgCatName("live", x.category_id) || "Canais",
      url: `${base}/${x.stream_id}.m3u8`,
      streamId: x.stream_id,
      num: x.num,
      type: "live"
    }));
  }
  function mgMapMovies(list, catId) {
    const base = mgStreamBase("movie");
    const group = mgCatName("movies", catId);
    return (Array.isArray(list) ? list : []).map((x) => ({
      name: x.name || "Filme",
      logo: x.stream_icon || "",
      group: group || mgCatName("movies", x.category_id) || "Filmes",
      url: `${base}/${x.stream_id}.${x.container_extension || "mp4"}`,
      streamId: x.stream_id,
      rating: x.rating,
      added: Number(x.added) || 0,
      catId,
      type: "movies"
    }));
  }
  function mgMapShows(list, catId) {
    const fixedGroup = mgCatName("series", catId);
    return (Array.isArray(list) ? list : []).map((x) => ({
      name: x.name || "Série",
      logo: x.cover || "",
      group: fixedGroup || mgCatName("series", x.category_id) || "Séries",
      url: `mg-series:${x.series_id}`,
      seriesId: x.series_id,
      rating: x.rating,
      plot: x.plot,
      year: x.releaseDate || x.release_date || "",
      backdrop: Array.isArray(x.backdrop_path) ? x.backdrop_path[0] : "",
      added: Number(x.last_modified) || 0,
      catId,
      kind: "show",
      type: "series"
    }));
  }
  function mgUpdateHomeCounts() {
    countLive.textContent = `${liveChannels.length} Canais`;
    countMovies.textContent = `${mgCats.movies.length} Categorias`;
    countSeries.textContent = `${mgCats.series.length} Categorias`;
    modalUserChannels.textContent = `${liveChannels.length} canais ao vivo`;
  }
  const MG_4K_RE = /(^|[^a-z0-9])(4k|uhd|2160p?)(?=[^a-z0-9]|$)/i;
  let mgLastData = null;
  let mg4kAuto = true;
  try {
    if (localStorage.getItem("mg_4k_auto") === "0") mg4kAuto = false;
  } catch (e) {
  }
  function mg4kPref() {
    try {
      return localStorage.getItem("mg_show_4k");
    } catch (e) {
      return null;
    }
  }
  function mgShow4k() {
    const p = mg4kPref();
    return p === "1" ? true : p === "0" ? false : mg4kAuto;
  }
  function mgIs4k(name) {
    return MG_4K_RE.test(name || "");
  }
  function mgFilter4k(items) {
    return mgShow4k() ? items : items.filter((x) => !mgIs4k(x.name) && !mgIs4k(x.group));
  }
  function mgFilterCats(cats) {
    if (mgShow4k()) return cats;
    const f = (list) => (list || []).filter((c) => !mgIs4k(c.category_name));
    return { live: f(cats.live), movies: f(cats.movies), series: f(cats.series) };
  }
  function mgReapply4k() {
    if (mgLastData) mgApplyData(mgLastData);
    mgUpdate4kUi();
  }
  const MG_ADULT_RE = /(^|[^a-z0-9])(adult[oa]?s?|xxx|\+ ?18|18 ?\+|erotic[oa]?s?|porn[oa]?|sexy|hot)(?=[^a-z0-9]|$)/;
  let mgPc = { enabled: true, pin: "0000" };
  let mgAdultUnlocked = false;
  function mgNormTxt(s) {
    return String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  }
  const mgAdultMemo = /* @__PURE__ */ new Map();
  function mgIsAdult(name) {
    const k = String(name || "");
    let v = mgAdultMemo.get(k);
    if (v === void 0) {
      v = MG_ADULT_RE.test(mgNormTxt(k));
      if (mgAdultMemo.size > 5e3) mgAdultMemo.clear();
      mgAdultMemo.set(k, v);
    }
    return v;
  }
  function mgAdultLocked() {
    return mgPc.enabled && !mgAdultUnlocked;
  }
  function mgFilterAdult(items) {
    return mgAdultLocked() ? items.filter((x) => !mgIsAdult(x.group)) : items;
  }
  function mgAdultCat(section, catId) {
    const c = (mgCats[section] || []).find((x) => String(x.category_id) === String(catId));
    return !!(c && mgIsAdult(c.category_name));
  }
  function mgUpdate4kUi() {
    const btn = document.getElementById("mg-4k-toggle");
    const note = document.getElementById("mg-4k-note");
    if (!btn) return;
    const on = mgShow4k();
    btn.setAttribute("aria-checked", on ? "true" : "false");
    btn.classList.toggle("on", on);
    if (note) note.textContent = mg4kAuto ? "Este aparelho é compatível com 4K" : "Este aparelho não é compatível com 4K";
  }
  function mgCheck4k() {
    return __async(this, null, function* () {
      const cap = window.Capacitor;
      if (!cap || !cap.isPluginAvailable || !cap.isPluginAvailable("MGNative")) return;
      try {
        const r = yield cap.Plugins.MGNative.caps();
        const auto = !!(r && r.uhd);
        try {
          localStorage.setItem("mg_4k_auto", auto ? "1" : "0");
        } catch (e) {
        }
        if (auto !== mg4kAuto) {
          mg4kAuto = auto;
          mgReapply4k();
        } else mgUpdate4kUi();
      } catch (e) {
      }
    });
  }
  function mgApplyData(data) {
    mgLastData = data;
    mgCats = data.cats || { live: [], movies: [], series: [] };
    const allLive = data.m3u ? Object.values(data.bySection.live).flat() : mgMapLive(data.live);
    mgCats = mgFilterCats(mgCats);
    liveChannels = mgFilterAdult(mgFilter4k(allLive));
    movieChannels = [];
    seriesChannels = [];
    rawChannels = liveChannels;
    mgCatCache.clear();
    mgUpdateHomeCounts();
    updateFavoritesBadge();
    window.dispatchEvent(new Event("mg:data"));
  }
  function mgSetServerState(ok) {
    const el = document.getElementById("mg-server-state");
    if (!el) return;
    el.className = "mg-acc-state " + (ok ? "on" : "off");
    el.querySelector("b").textContent = ok ? "Conectado" : "Sem conexão";
  }
  function mgLoadFromM3u() {
    return __async(this, null, function* () {
      const url = localStorage.getItem("mg_m3u_url");
      let text;
      try {
        const res = yield fetch(url);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        text = yield res.text();
      } catch (err) {
        console.warn("Falha ao baixar a lista M3U:", err);
        mgSetServerState(false);
        return "network";
      }
      const items = parseM3uList(text, url);
      if (!items.length) return "auth";
      mgSetServerState(true);
      const data = { m3u: true, cats: { live: [], movies: [], series: [] }, bySection: { live: {}, movies: {}, series: {} } };
      const ids = { live: /* @__PURE__ */ new Map(), movies: /* @__PURE__ */ new Map(), series: /* @__PURE__ */ new Map() };
      let n = 0;
      items.forEach((it) => {
        const sec = it.type === "movies" ? "movies" : it.type === "series" ? "series" : "live";
        const g = it.group || "Outros";
        if (!ids[sec].has(g)) {
          const id = `m${sec[0]}${ids[sec].size}`;
          ids[sec].set(g, id);
          data.cats[sec].push({ category_id: id, category_name: g });
          data.bySection[sec][id] = [];
        }
        const item = { name: it.name, logo: it.logo, group: g, url: it.url, type: sec, catId: ids[sec].get(g), added: n++ };
        if (sec === "live") {
          item.url = mgNormalizeStreamUrl(item.url);
          item.num = data.bySection.live[item.catId].length + 1;
        } else item.directPlay = true;
        data.bySection[sec][item.catId].push(item);
      });
      const user = localStorage.getItem("mg_playlist_name") || "Minha lista";
      footerUsernameText.textContent = user;
      modalUserName.textContent = user;
      mgApplyData(data);
      try {
        localStorage.setItem("mg_last_refresh", String(Date.now()));
      } catch (e) {
      }
      return "ok";
    });
  }
  function mgLoadFromApi() {
    return __async(this, null, function* () {
      if (mgMode() === "m3u") return mgLoadFromM3u();
      let usedCache = false;
      try {
        const cached = JSON.parse(localStorage.getItem(MG_CACHE_KEY) || "null");
        if (cached && cached.live && cached.cats) {
          mgApplyData(cached);
          usedCache = true;
        }
      } catch (e) {
      }
      let info;
      try {
        const acc = yield mgApi("");
        info = acc && acc.user_info;
      } catch (err) {
        console.warn("Falha ao conectar na API:", err);
        mgSetServerState(false);
        return usedCache ? "ok" : "network";
      }
      mgSetServerState(true);
      if (!info || String(info.auth) !== "1") return "auth";
      if (info.status && info.status !== "Active") return "inactive";
      const c = mgCreds();
      localStorage.setItem("xtream_username", c.user);
      localStorage.setItem("xtream_account_info", JSON.stringify(info));
      const expStr = formatExpDate(info.exp_date, String(info.is_trial) === "1");
      localStorage.setItem("xtream_saved_exp", expStr);
      footerUsernameText.textContent = c.user;
      modalUserName.textContent = c.user;
      footerExpText.textContent = expStr;
      modalUserExp.textContent = expStr;
      if (modalUserStatus) {
        modalUserStatus.textContent = "Ativo";
        modalUserStatus.className = "status-pill active";
      }
      if (modalUserServer) modalUserServer.textContent = mgServer();
      try {
        const [liveCats, vodCats, serCats, live] = yield Promise.all([
          mgApi("get_live_categories"),
          mgApi("get_vod_categories"),
          mgApi("get_series_categories"),
          mgApi("get_live_streams")
        ]);
        const data = {
          cats: {
            live: Array.isArray(liveCats) ? liveCats : [],
            movies: Array.isArray(vodCats) ? vodCats : [],
            series: Array.isArray(serCats) ? serCats : []
          },
          live: (Array.isArray(live) ? live : []).map((x) => ({
            name: x.name,
            stream_icon: x.stream_icon,
            category_id: x.category_id,
            stream_id: x.stream_id,
            num: x.num
          }))
        };
        mgApplyData(data);
        try {
          localStorage.setItem(MG_CACHE_KEY, JSON.stringify(data));
        } catch (e) {
        }
        try {
          localStorage.setItem("mg_last_refresh", String(Date.now()));
        } catch (e) {
        }
        return "ok";
      } catch (err) {
        console.warn("Falha ao carregar categorias:", err);
        return usedCache ? "ok" : "network";
      }
    });
  }
  function mgLoadCategory(section, catId) {
    return __async(this, null, function* () {
      if (mgAdultLocked() && mgAdultCat(section, catId)) return [];
      return mgFilterAdult(mgFilter4k(yield mgLoadCategoryRaw(section, catId)));
    });
  }
  function mgLoadCategoryRaw(section, catId) {
    return __async(this, null, function* () {
      const key = `${section}:${catId}`;
      if (mgCatCache.has(key)) return mgCatCache.get(key);
      const p = (() => __async(this, null, function* () {
        if (mgLastData && mgLastData.m3u) {
          const by = mgLastData.bySection[section] || {};
          if (catId === "__all") return Object.values(by).flat();
          if (catId === "latest") return Object.values(by).flat().sort((a, b) => b.added - a.added).slice(0, 200);
          return by[catId] || [];
        }
        if (section === "series" && catId === "latest") {
          const all = mgMapShows(yield mgApi("get_series"), "latest");
          return all.sort((a, b) => (b.added || 0) - (a.added || 0)).slice(0, 200);
        }
        if (catId === "__all") {
          if (section === "movies") return mgMapMovies(yield mgApi("get_vod_streams"), "__all");
          if (section === "series") return mgMapShows(yield mgApi("get_series"), "__all");
          return [];
        }
        if (section === "movies") return mgMapMovies(yield mgApi("get_vod_streams", { category_id: catId }), catId);
        if (section === "series") return mgMapShows(yield mgApi("get_series", { category_id: catId }), catId);
        return [];
      }))();
      mgCatCache.set(key, p);
      p.catch(() => mgCatCache.delete(key));
      return p;
    });
  }
  function mgSelectCategory(section, catId) {
    return __async(this, null, function* () {
      mgSyncCatButton();
      playerChannelList.innerHTML = '<div class="mg-list-msg">Carregando...</div>';
      try {
        const items = yield mgLoadCategory(section, catId);
        if (activeSection !== section) return;
        mgSeriesShowsBackup = null;
        currentCategoryList = items;
        if (section === "movies") movieChannels = items;
        else seriesChannels = items;
        renderFilteredChannels();
      } catch (err) {
        console.warn("Falha ao carregar categoria:", err);
        playerChannelList.innerHTML = '<div class="mg-list-msg">Não foi possível carregar esta categoria. Tente de novo.</div>';
      }
    });
  }
  function mgOpenSeries(show) {
    return __async(this, null, function* () {
      playerChannelList.innerHTML = '<div class="mg-list-msg">Carregando episódios...</div>';
      try {
        const info = yield mgApi("get_series_info", { series_id: show.seriesId });
        const base = mgStreamBase("series");
        const eps = [];
        const seasons = info && info.episodes || {};
        Object.keys(seasons).sort((a, b) => Number(a) - Number(b)).forEach((season) => {
          (seasons[season] || []).forEach((ep) => {
            const sn = String(season).padStart(2, "0");
            const en = String(ep.episode_num || "").padStart(2, "0");
            const title = ep.title && !/^S\d+E\d+/i.test(ep.title) ? ` - ${ep.title}` : "";
            eps.push({
              name: `S${sn}E${en}${title || ` - ${show.name}`}`,
              logo: ep.info && ep.info.movie_image || show.logo || "",
              group: show.name,
              url: `${base}/${ep.id}.${ep.container_extension || "mp4"}`,
              type: "series"
            });
          });
        });
        if (!mgSeriesShowsBackup) mgSeriesShowsBackup = currentCategoryList;
        const back = { name: "← Voltar para as séries", logo: "", group: show.name, url: "mg-back", kind: "back", type: "series" };
        currentCategoryList = eps.length ? [back, ...eps] : [back];
        playerSearch.value = "";
        renderFilteredChannels();
        if (!eps.length) {
          playerChannelList.insertAdjacentHTML("beforeend", '<div class="mg-list-msg">Esta série ainda não tem episódios.</div>');
        }
      } catch (err) {
        console.warn("Falha ao carregar série:", err);
        playerChannelList.innerHTML = '<div class="mg-list-msg">Não foi possível carregar esta série. Tente de novo.</div>';
      }
    });
  }
  function mgBackToShows() {
    if (mgSeriesShowsBackup) {
      currentCategoryList = mgSeriesShowsBackup;
      mgSeriesShowsBackup = null;
      renderFilteredChannels();
    }
  }
  let mgCtxLabel = "";
  const mgVideoHome = { parent: mainVideo.parentNode, next: mainVideo.nextSibling };
  function mgMoveVideo(target) {
    const wasPlaying = !mainVideo.paused;
    if (target) target.appendChild(mainVideo);
    else mgVideoHome.parent.insertBefore(mainVideo, mgVideoHome.next);
    if (wasPlaying) mainVideo.play().catch(() => {
    });
  }
  function mgStopPlayback() {
    mgPlayToken++;
    try {
      mainVideo.pause();
    } catch (e) {
    }
    if (mainHls) {
      mainHls.destroy();
      mainHls = null;
    }
    mainVideo.removeAttribute("src");
    try {
      mainVideo.load();
    } catch (e) {
    }
    currentPlayingItem = null;
    hidePlayerLoading();
    hidePlayerError();
  }
  function mgOpenFullscreen(section, list, item, ctxLabel) {
    mgMoveVideo(null);
    activeSection = section;
    mgCtxLabel = section === "live" ? "" : ctxLabel || "";
    currentCategoryList = list && list.length ? list : [item];
    playerSearch.value = "";
    sidebarTabMode = "all";
    tabAllContent.classList.add("active");
    tabFavContent.classList.remove("active");
    populateCategoriesDropdown();
    playerCategoryFilter.value = section === "live" ? "ALL" : "mg-ctx";
    renderFilteredChannels();
    ctrlLiveIndicator.style.display = section === "live" ? "flex" : "none";
    ctrlTimeText.style.display = section === "live" ? "none" : "inline";
    showScreen("player");
    collapseSidebar();
    if (currentPlayingItem !== item) playStream(item);
    else {
      hidePlayerLoading();
      mainVideo.play().catch(() => {
      });
    }
  }
  window.MGCore = {
    apiMode: () => mgApiMode(),
    api: (action, params) => mgApi(action, params),
    streamBase: (kind) => mgStreamBase(kind),
    cats: () => mgCats,
    live: () => liveChannels,
    loadCategory: (section, id) => mgLoadCategory(section, id),
    play: (item) => playStream(item),
    current: () => currentPlayingItem,
    stop: () => mgStopPlayback(),
    moveVideo: (el) => mgMoveVideo(el),
    video: mainVideo,
    fullscreen: (section, list, item, ctx) => mgOpenFullscreen(section, list, item, ctx),
    home: () => showScreen("home"),
    isFav: (item) => isFavorite(item),
    toggleFav: (item) => toggleFavorite(item),
    favList: (section) => mgFavList(section),
    reload: () => mgLoadFromApi(),
    check4k: () => mgCheck4k(),
    // MGPLAYER: controle parental
    parental: {
      isAdult: (name) => mgIsAdult(name),
      locked: () => mgAdultLocked(),
      enabled: () => mgPc.enabled,
      check: (pin) => String(pin) === String(mgPc.pin),
      unlock: (pin) => {
        if (String(pin) !== String(mgPc.pin)) return false;
        mgAdultUnlocked = true;
        if (mgLastData) mgApplyData(mgLastData);
        return true;
      },
      lock: () => {
        if (!mgAdultUnlocked) return;
        mgAdultUnlocked = false;
        if (mgLastData) mgApplyData(mgLastData);
      },
      set: (cfg) => {
        if (!cfg) return;
        const was = mgAdultLocked();
        mgPc = { enabled: !!cfg.enabled, pin: String(cfg.pin || "0000") };
        if (was !== mgAdultLocked() && mgLastData) mgApplyData(mgLastData);
      }
    },
    // MGPLAYER: usa a lista liberada pelo painel (XC ou M3U)
    usePlaylist: (pl) => __async(this, null, function* () {
      const prevKey = localStorage.getItem("mg_playlist_key");
      const key = JSON.stringify([pl.id, pl.type, pl.url, pl.username, pl.password, pl.updated_at]);
      const set = (k, v) => {
        if (v) localStorage.setItem(k, v);
        else localStorage.removeItem(k);
      };
      set("mg_playlist_name", pl.name);
      if (pl.mode === "m3u") {
        set("mg_mode", "m3u");
        set("mg_m3u_url", pl.url);
        set("mg_server", "");
        set("mg_user", "");
        set("mg_pass", "");
      } else {
        set("mg_mode", "xtream");
        set("mg_server", pl.server);
        set("mg_user", pl.user);
        set("mg_pass", pl.pass);
        set("mg_m3u_url", "");
      }
      if (prevKey !== key) {
        localStorage.removeItem(MG_CACHE_KEY);
        mgCatCache.clear();
        localStorage.setItem("mg_playlist_key", key);
      }
      updateFavoritesBadge();
      return mgLoadFromApi();
    }),
    playlistChanged: (pl) => localStorage.getItem("mg_playlist_key") !== JSON.stringify([pl.id, pl.type, pl.url, pl.username, pl.password, pl.updated_at]),
    show4k: () => mgShow4k(),
    set4k: (on) => {
      try {
        localStorage.setItem("mg_show_4k", on ? "1" : "0");
      } catch (e) {
      }
      mgReapply4k();
    },
    onPlayerBack: null
  };
  (function() {
    const btn = document.getElementById("mg-4k-toggle");
    if (btn) btn.addEventListener("click", () => window.MGCore.set4k(!mgShow4k()));
    mgUpdate4kUi();
    mgCheck4k();
  })();
  (function() {
    // Modo leve: automatico (o app mede o aparelho) ou escolha manual aqui.
    const btn = document.getElementById("mg-lite-toggle");
    const note = document.getElementById("mg-lite-note");
    if (!btn) return;
    function paint() {
      const on = !!window.MG_LITE;
      btn.setAttribute("aria-checked", on ? "true" : "false");
      btn.classList.toggle("on", on);
      let manual = null;
      try {
        manual = localStorage.getItem("mg_lite");
      } catch (e) {
      }
      if (note) note.textContent = manual === "1" || manual === "0" ? "Escolhido por você" : on ? "Ligado sozinho: este aparelho é simples" : "Deixa o app mais rápido em aparelhos simples";
    }
    btn.addEventListener("click", () => {
      const on = !window.MG_LITE;
      try {
        localStorage.setItem("mg_lite", on ? "1" : "0");
      } catch (e) {
      }
      window.MG_LITE = on;
      paint();
      // Recarrega a tela para tudo (lista, preview, capas) seguir o novo modo.
      setTimeout(() => location.reload(), 400);
    });
    window.addEventListener("mg:lite", paint);
    paint();
  })();
  btnBackHome.addEventListener("click", (e) => {
    if (window.MGBrowse && window.MGBrowse.handlePlayerBack()) {
      e.stopImmediatePropagation();
    }
  }, true);
  function mgFavStore() {
    try {
      return JSON.parse(localStorage.getItem("mg_fav_items") || "{}");
    } catch (e) {
      return {};
    }
  }
  function mgFavSync(item, isNowFav) {
    if (!item || item.type === "live" || item.kind === "back") return;
    const store = mgFavStore();
    const key = `${item.type}|${getItemKey(item)}`;
    if (isNowFav) store[key] = item;
    else delete store[key];
    try {
      localStorage.setItem("mg_fav_items", JSON.stringify(store));
    } catch (e) {
    }
  }
  function mgFavList(section) {
    return Object.values(mgFavStore()).filter((x) => x.type === section);
  }
  const mgLoginView = document.getElementById("mg-login-view");
  const mgLoginForm = document.getElementById("mg-login-form");
  const mgLoginUser = document.getElementById("mg-login-user");
  const mgLoginPass = document.getElementById("mg-login-pass");
  const mgLoginBtn = document.getElementById("mg-login-btn");
  const mgLoginError = document.getElementById("mg-login-error");
  const mgBtnLogout = document.getElementById("mg-btn-logout");
  function mgBuildPlaylistUrl(user, pass) {
    return `${mgServer()}/get.php?username=${encodeURIComponent(user)}&password=${encodeURIComponent(pass)}&type=m3u_plus&output=m3u8`;
  }
  function mgShowLogin(errorMsg) {
    if (!mgLoginView) return;
    mgLoginView.hidden = false;
    mgSetLoginBusy(false);
    if (mgLoginError) {
      mgLoginError.hidden = !errorMsg;
      mgLoginError.textContent = errorMsg || "";
    }
    setTimeout(() => {
      var _a;
      return (_a = mgLoginUser && !mgLoginUser.value ? mgLoginUser : mgLoginPass) == null ? void 0 : _a.focus();
    }, 50);
  }
  function mgHideLogin() {
    if (mgLoginView) mgLoginView.hidden = true;
  }
  function mgSetLoginBusy(busy, label) {
    if (!mgLoginBtn) return;
    mgLoginBtn.disabled = busy;
    mgLoginBtn.textContent = busy ? label || "Entrando..." : "Entrar";
  }
  function mgDoLogin(user, pass) {
    return __async(this, null, function* () {
      mgSetLoginBusy(true, "Entrando...");
      if (mgLoginError) mgLoginError.hidden = true;
      localStorage.setItem("mg_user", user);
      localStorage.setItem("mg_pass", pass);
      localStorage.removeItem(MG_CACHE_KEY);
      mgSetLoginBusy(true, "Carregando...");
      const result = yield mgLoadFromApi();
      if (result !== "ok") {
        localStorage.removeItem("mg_user");
        localStorage.removeItem("mg_pass");
        mgShowLogin(
          result === "auth" ? "Usuário ou senha incorretos." : result === "inactive" ? "Sua assinatura não está ativa. Fale com o seu provedor para renovar." : "Não foi possível conectar ao servidor. Verifique sua internet e tente de novo."
        );
        return;
      }
      mgHideLogin();
    });
  }
  if (mgLoginForm) {
    mgLoginForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const user = ((mgLoginUser == null ? void 0 : mgLoginUser.value) || "").trim();
      const pass = ((mgLoginPass == null ? void 0 : mgLoginPass.value) || "").trim();
      if (!user || !pass) {
        mgShowLogin("Digite usuário e senha.");
        return;
      }
      mgDoLogin(user, pass);
    });
  }
  if (mgBtnLogout) {
    mgBtnLogout.addEventListener("click", () => {
      if (window.MGActivation) {
        window.MGActivation.choosePlaylist();
        return;
      }
      Object.keys(localStorage).filter((k) => k.startsWith("xtream_") && k !== "xtream_favorites" && k !== "xtream_sidebar_pinned" || k === "mg_user" || k === "mg_pass" || k === MG_CACHE_KEY).forEach((k) => localStorage.removeItem(k));
      window.location.reload();
    });
  }
  if (window.MGActivation) window.MGActivation.start();
  else document.addEventListener("mg:activation-ready", () => window.MGActivation.start(), { once: true });
})();
