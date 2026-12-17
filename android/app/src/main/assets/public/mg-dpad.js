(function() {
  "use strict";
  const KEYS = {
    ArrowUp: "up",
    ArrowDown: "down",
    ArrowLeft: "left",
    ArrowRight: "right",
    Up: "up",
    Down: "down",
    Left: "left",
    Right: "right"
  };
  const CODES = { 38: "up", 40: "down", 37: "left", 39: "right", 19: "up", 20: "down", 21: "left", 22: "right" };
  const FOCUSABLE = 'button:not([disabled]), input:not([type="hidden"]):not([disabled]), select:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])';
  function visible(el) {
    if (!el) return false;
    // Primeiro o teste barato (posicao): itens longe da tela saem sem consultar estilo.
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return false;
    const H = window.innerHeight, W = window.innerWidth;
    if (r.bottom < -H || r.top > H * 2 || r.right < -W || r.left > W * 2) return false;
    if (el.closest("[hidden]")) return false;
    const cs = getComputedStyle(el);
    return cs.visibility !== "hidden" && cs.display !== "none" && cs.pointerEvents !== "none";
  }
  function activeLayer() {
    const pin = document.querySelector(".mg-pin:not([hidden])");
    if (pin) return pin;
    const act = document.querySelector(".mg-act:not([hidden])");
    if (act) return act;
    const picker = document.querySelector(".mg-picker");
    if (picker) return picker;
    const modal = document.getElementById("account-modal");
    if (modal && getComputedStyle(modal).display !== "none") return modal.querySelector(".modal-card") || modal;
    const login = document.getElementById("mg-login-view");
    if (login && !login.hidden) return login;
    const detail = document.querySelector(".mg-detail.open:not(.hidden-by-player)");
    if (detail) return detail;
    const browse = document.querySelector(".mg-browse.open");
    if (browse) return browse;
    const player = document.getElementById("player-view");
    if (player && player.classList.contains("active")) return null;
    const home = document.getElementById("home-view");
    if (home && home.classList.contains("active")) return home.querySelector(".mg-home") || home;
    return null;
  }
  function candidates(layer) {
    return Array.from(layer.querySelectorAll(FOCUSABLE)).filter(visible);
  }
  function center(r) {
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }
  function pick(from, list, dir) {
    const a = from.getBoundingClientRect();
    const ca = center(a);
    const found = [];
    for (const el of list) {
      if (el === from || from.contains(el) || el.contains(from)) continue;
      const b = el.getBoundingClientRect();
      const cb = center(b);
      let gap, ortho;
      if (dir === "right" || dir === "left") {
        if (dir === "right" ? b.left < a.right - 8 : b.right > a.left + 8) continue;
        gap = dir === "right" ? Math.max(0, b.left - a.right) : Math.max(0, a.left - b.right);
        ortho = Math.max(0, Math.max(b.top, a.top) - Math.min(b.bottom, a.bottom)) + Math.abs(cb.y - ca.y) * 0.2;
      } else {
        if (dir === "down" ? b.top < a.bottom - 8 : b.bottom > a.top + 8) continue;
        gap = dir === "down" ? Math.max(0, b.top - a.bottom) : Math.max(0, a.top - b.bottom);
        ortho = Math.max(0, Math.max(b.left, a.left) - Math.min(b.right, a.right)) + Math.abs(cb.x - ca.x) * 0.2;
      }
      if (el.classList.contains("active") || el.classList.contains("playing")) ortho *= 0.1;
      found.push({ el, gap, ortho });
    }
    if (!found.length) return null;
    const minGap = Math.min(...found.map((f) => f.gap));
    const tol = Math.max(24, (dir === "up" || dir === "down" ? a.height : a.width) * 0.6);
    const line = found.filter((f) => f.gap <= minGap + tol);
    line.sort((x, y) => x.ortho - y.ortho || x.gap - y.gap);
    return line[0].el;
  }
  // Atalho para listas e grades (canais, categorias, capas, episodios): o proximo item
  // e um irmao no HTML, sem medir todos os botoes da tela a cada tecla. Em box fraca
  // a busca completa levava centenas de medicoes por clique e travava a navegacao.
  const LIST_ITEM = "mg-ch mg-cat mg-act-pl mg-picker-item".split(" ");
  const GRID_ITEM = "mg-card mg-pcard mg-ep".split(" ");
  function hasAny(el, names) {
    for (let i = 0; i < names.length; i++) if (el.classList.contains(names[i])) return true;
    return false;
  }
  function usable(el) {
    return !!el && el.tagName === "BUTTON" && !el.disabled && el.offsetParent !== null;
  }
  function stepSibling(el, back) {
    let n = back ? el.previousElementSibling : el.nextElementSibling;
    while (n && !usable(n)) n = back ? n.previousElementSibling : n.nextElementSibling;
    return n;
  }
  function quickPick(cur, dir) {
    if (!cur || !cur.classList || !cur.parentElement) return null;
    const back = dir === "up" || dir === "left";
    if (hasAny(cur, LIST_ITEM)) {
      if (dir !== "up" && dir !== "down") return null;
      const n = stepSibling(cur, back);
      // So aceita se o vizinho esta mesmo acima/abaixo (lista em coluna).
      if (n && (back ? n.offsetTop < cur.offsetTop : n.offsetTop > cur.offsetTop) && Math.abs(n.offsetLeft - cur.offsetLeft) < 4) return n;
      return null;
    }
    if (hasAny(cur, GRID_ITEM)) {
      const top = cur.offsetTop, left = cur.offsetLeft;
      if (dir === "left" || dir === "right") {
        const n = stepSibling(cur, back);
        return n && n.offsetTop === top ? n : null;
      }
      // cima/baixo: anda pelos irmaos ate a linha seguinte, na coluna mais proxima
      let n = stepSibling(cur, back), best = null, bestDx = Infinity, rowTop = null;
      for (let guard = 0; n && guard < 60; guard++) {
        const t = n.offsetTop;
        if (t !== top) {
          if (rowTop === null) rowTop = t;
          if (t !== rowTop) break;
          const dx = Math.abs(n.offsetLeft - left);
          if (dx < bestDx) {
            bestDx = dx;
            best = n;
          }
        }
        n = stepSibling(n, back);
      }
      return best;
    }
    return null;
  }
  function preferredStart(layer) {
    return layer.querySelector(".mg-tvh-card.primary, .mg-act-pl.active, .mg-act-primary, .mg-cat.active, .mg-picker-item.active, .mg-dt-play:not([disabled]), .mg-tile.primary, #mg-login-user, .modal-tab.active") || candidates(layer)[0] || null;
  }
  function focusEl(el) {
    if (!el) return;
    el.focus({ preventScroll: true });
    try {
      el.scrollIntoView({ block: "nearest", inline: "nearest" });
    } catch (e) {
      el.scrollIntoView(false);
    }
  }
  document.addEventListener("keydown", (e) => {
    const dir = KEYS[e.key] || CODES[e.keyCode];
    if (!dir || e.altKey || e.ctrlKey || e.metaKey) return;
    const layer = activeLayer();
    if (!layer) return;
    const cur = document.activeElement;
    if (cur && cur.tagName === "INPUT" && (dir === "left" || dir === "right")) {
      const v = cur.value || "";
      const pos = cur.selectionStart;
      if (v && pos != null && (dir === "left" && pos > 0 || dir === "right" && pos < v.length)) return;
    }
    e.preventDefault();
    e.stopPropagation();
    if (!cur || cur === document.body || !layer.contains(cur)) {
      focusEl(preferredStart(layer));
      return;
    }
    const hint = cur.dataset && cur.dataset["dpad" + dir[0].toUpperCase() + dir.slice(1)];
    const forced = hint && layer.querySelector(hint);
    if (forced && forced.offsetParent !== null) {
      focusEl(forced);
      return;
    }
    const quick = quickPick(cur, dir);
    if (quick) {
      focusEl(quick);
      return;
    }
    const next = pick(cur, candidates(layer), dir);
    if (next) focusEl(next);
  }, true);
  setInterval(() => {
    const layer = activeLayer();
    if (!layer) return;
    const cur = document.activeElement;
    if (!cur || cur === document.body || !layer.contains(cur)) {
      const start = preferredStart(layer);
      if (start && document.visibilityState === "visible") start.focus({ preventScroll: true });
    }
  }, 700);
})();
