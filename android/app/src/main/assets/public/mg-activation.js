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
  "use strict";
  const API_DEFAULT = "https://device.mgplayer.app";
  const APP_VERSION = "1.0.2";
  const RECHECK_MS = 6 * 60 * 60 * 1e3;
  const RESUME_RECHECK_MS = 30 * 60 * 1e3;
  const OFFLINE_GRACE_MS = 3 * 24 * 60 * 60 * 1e3;
  const POLL_MS = 20 * 1e3;
  const api = () => {
    try {
      return localStorage.getItem("mg_api") || API_DEFAULT;
    } catch (e) {
      return API_DEFAULT;
    }
  };
  const core = () => window.MGCore;
  const $ = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };
  let identity = null;
  let lic = null;
  let current = null;
  let lastCheck = 0;
  let pollTimer = null;
  let mode = "hidden";
  function getIdentity() {
    return __async(this, null, function* () {
      if (identity) return identity;
      if (window.MGTV && window.MGTV.identity) {
        try {
          const t = yield window.MGTV.identity();
          if (t && t.mac && t.secret) return identity = t;
        } catch (e) {
          console.warn("identity TV falhou", e);
        }
      }
      const cap = window.Capacitor;
      if (cap && cap.isPluginAvailable && cap.isPluginAvailable("MGNative")) {
        try {
          const r = yield cap.Plugins.MGNative.identity();
          if (r && r.mac && r.secret) return identity = r;
        } catch (e) {
          console.warn("identity nativo falhou", e);
        }
      }
      let saved = null;
      try {
        saved = JSON.parse(localStorage.getItem("mg_web_identity") || "null");
      } catch (e) {
      }
      if (!saved) {
        const hex = (n) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b2) => b2.toString(16).padStart(2, "0")).join("");
        const b = crypto.getRandomValues(new Uint8Array(6));
        b[0] = b[0] & 252 | 2;
        saved = { mac: Array.from(b, (x) => x.toString(16).padStart(2, "0")).join(":").toUpperCase(), secret: hex(32), model: "Navegador", platform: "web" };
        try {
          localStorage.setItem("mg_web_identity", JSON.stringify(saved));
        } catch (e) {
        }
      }
      return identity = saved;
    });
  }
  function hello() {
    return __async(this, null, function* () {
      const id = yield getIdentity();
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 15e3);
      try {
        const res = yield fetch(api() + "/api/app/hello", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ mac: id.mac, secret: id.secret, model: id.model || "", platform: id.platform || "", app_version: APP_VERSION }),
          signal: ctrl.signal
        });
        let j = null;
        try {
          j = yield res.json();
        } catch (e) {
        }
        if (!res.ok) return { ok: false, http: res.status, error: j && j.error || "http", message: j && j.message };
        lastCheck = Date.now();
        try {
          localStorage.setItem("mg_license", JSON.stringify({ at: Date.now(), data: j }));
        } catch (e) {
        }
        return { ok: true, data: j };
      } catch (e) {
        return { ok: false, error: "network" };
      } finally {
        clearTimeout(t);
      }
    });
  }
  function cachedLicense() {
    try {
      const c = JSON.parse(localStorage.getItem("mg_license") || "null");
      if (c && c.data && Date.now() - c.at < OFFLINE_GRACE_MS) return c.data;
    } catch (e) {
    }
    return null;
  }
  const allowed = (d) => d && d.device && (d.device.status === "active" || d.device.status === "trial");
  function normalize(pl) {
    if (pl.type === "xtream") return __spreadProps(__spreadValues({}, pl), { mode: "xtream", server: pl.url.replace(/\/+$/, ""), user: pl.username, pass: pl.password });
    try {
      const u = new URL(pl.url);
      const user = u.searchParams.get("username");
      const pass = u.searchParams.get("password");
      if (/\/get\.php$/i.test(u.pathname) && user && pass) {
        return __spreadProps(__spreadValues({}, pl), { mode: "xtream", server: u.origin + u.pathname.replace(/\/get\.php$/i, ""), user, pass });
      }
    } catch (e) {
    }
    return __spreadProps(__spreadValues({}, pl), { mode: "m3u" });
  }
  const root = $("div", "mg-act");
  root.hidden = true;
  root.innerHTML = `
    <div class="mg-act-bg"></div>
    <div class="mg-act-box">
      <div class="mg-act-left">
        <div class="mg-act-brand"><img src="mg-mark.png" alt=""><span>MGPLAY<b>ER</b></span></div>
        <div class="mg-act-state"></div>
        <h1 class="mg-act-title"></h1>
        <p class="mg-act-msg"></p>
        <div class="mg-act-ids">
          <div><span>MAC</span><b class="mg-act-mac">—</b></div>
          <div><span>Device Key</span><b class="mg-act-key">—</b></div>
        </div>
        <div class="mg-act-list"></div>
        <div class="mg-act-btns"></div>
        <p class="mg-act-support"></p>
      </div>
      <div class="mg-act-right">
        <div class="mg-act-qr"></div>
        <p class="mg-act-qrtxt">Aponte a câmera do celular<br>ou acesse <b class="mg-act-url"></b></p>
      </div>
    </div>`;
  document.body.appendChild(root);
  const q = (s) => root.querySelector(s);
  function setIds(d) {
    q(".mg-act-mac").textContent = identity && identity.mac || "—";
    q(".mg-act-key").textContent = d && d.device && d.device.device_key || "—";
  }
  function portalUrl(d) {
    return (d && d.portal_url || api()).replace(/\/+$/, "");
  }
  function drawQr(d) {
    const box = q(".mg-act-qr");
    const url = `${portalUrl(d)}/?mac=${encodeURIComponent((identity && identity.mac || "").replace(/:/g, ""))}`;
    q(".mg-act-url").textContent = portalUrl(d).replace(/^https?:\/\//, "");
    box.innerHTML = "";
    if (typeof window.qrcode !== "function") return;
    try {
      const qr = window.qrcode(0, "M");
      qr.addData(url);
      qr.make();
      box.innerHTML = qr.createSvgTag({ cellSize: 6, margin: 2, scalable: true });
    } catch (e) {
    }
  }
  function button(label, primary, onClick) {
    const b = $("button", "mg-act-btn" + (primary ? " primary mg-act-primary" : ""), label);
    b.type = "button";
    b.addEventListener("click", onClick);
    return b;
  }
  function show(opts) {
    mode = opts.mode || "message";
    root.hidden = false;
    root.dataset.mode = mode;
    q(".mg-act-state").className = "mg-act-state " + (opts.state || "");
    q(".mg-act-state").textContent = opts.stateText || "";
    q(".mg-act-state").hidden = !opts.stateText;
    q(".mg-act-title").textContent = opts.title || "";
    q(".mg-act-msg").textContent = opts.msg || "";
    q(".mg-act-ids").hidden = !!opts.hideIds;
    setIds(lic);
    q(".mg-act-right").hidden = !!opts.hideQr;
    if (!opts.hideQr) drawQr(lic);
    q(".mg-act-support").textContent = opts.support || "";
    const list = q(".mg-act-list");
    list.innerHTML = "";
    (opts.list || []).forEach((it) => list.appendChild(it));
    const btns = q(".mg-act-btns");
    btns.innerHTML = "";
    (opts.buttons || []).forEach((b) => btns.appendChild(b));
    setTimeout(() => {
      const f = root.querySelector(".mg-act-list .active") || root.querySelector(".mg-act-list button") || root.querySelector(".mg-act-primary") || root.querySelector("button");
      if (f) f.focus({ preventScroll: true });
    }, 60);
  }
  function hide() {
    mode = "hidden";
    root.hidden = true;
    stopPoll();
  }
  function showLoading(text) {
    show({ mode: "loading", title: text || "Conectando...", msg: "", hideIds: true, hideQr: true, stateText: "", list: [$("div", "mg-act-spinner")] });
  }
  function stopPoll() {
    clearInterval(pollTimer);
    pollTimer = null;
  }
  function startPoll() {
    stopPoll();
    pollTimer = setInterval(() => __async(this, null, function* () {
      if (mode !== "message") return;
      const r = yield hello();
      if (r.ok && allowed(r.data) && r.data.playlists.length) {
        stopPoll();
        lic = r.data;
        proceed();
      }
    }), POLL_MS);
  }
  const retryBtn = (label = "Verificar novamente") => button(label, true, () => start());
  function start() {
    return __async(this, null, function* () {
      stopPoll();
      showLoading("Conectando ao MGPLAYER...");
      yield getIdentity();
      const r = yield hello();
      if (!r.ok) {
        if (r.error === "device_mismatch") {
          try {
            core() && core().stop();
          } catch (e) {
          }
          return show({
            state: "blocked",
            stateText: "Aparelho não liberado",
            title: "Fale com o suporte",
            msg: r.message || "Este MAC já está vinculado a outro aparelho. Informe o MAC abaixo ao suporte.",
            buttons: [retryBtn()],
            support: (cachedLicense() || {}).support || ""
          });
        }
        const cached = cachedLicense();
        if (cached && allowed(cached) && cached.playlists.length) {
          lic = cached;
          return proceed(true);
        }
        return show({
          state: "error",
          stateText: "Sem conexão",
          title: "Não foi possível conectar",
          msg: "Verifique a internet da TV e tente de novo.",
          buttons: [retryBtn("Tentar de novo")]
        });
      }
      lic = r.data;
      proceed();
    });
  }
  function stateMessage() {
    const d = lic.device;
    if (d.status === "blocked") {
      return { state: "blocked", stateText: "Bloqueado", title: "Aparelho bloqueado", msg: "Este aparelho foi bloqueado. Fale com o suporte para liberar." };
    }
    if (d.status === "expired") {
      return d.plan === "trial" ? { state: "expired", stateText: "Teste encerrado", title: "Seu teste grátis terminou", msg: "Ative o MGPLAYER para continuar assistindo. Informe o MAC abaixo ao suporte." } : { state: "expired", stateText: "Licença vencida", title: "Sua licença venceu", msg: "Renove para continuar assistindo. Informe o MAC abaixo ao suporte." };
    }
    return null;
  }
  function applyParental() {
    try {
      if (lic && lic.parental && core() && core().parental) core().parental.set(lic.parental);
    } catch (e) {
    }
  }
  function proceed(offline) {
    return __async(this, null, function* () {
      applyParental();
      const blocked = stateMessage();
      if (blocked) {
        try {
          core() && core().stop();
        } catch (e) {
        }
        return show(__spreadProps(__spreadValues({}, blocked), { buttons: [retryBtn()], support: lic.support }));
      }
      const pls = lic.playlists || [];
      if (!pls.length) {
        try {
          core() && core().stop();
        } catch (e) {
        }
        show({
          state: lic.device.status,
          stateText: statusText(),
          title: "Adicione sua lista",
          msg: "No celular ou computador, entre no portal com o MAC e a Device Key abaixo e cadastre sua lista. A TV atualiza sozinha.",
          buttons: [retryBtn()],
          support: lic.support
        });
        return startPoll();
      }
      const savedId = Number(localStorage.getItem("mg_playlist_id") || 0);
      let pl = pls.find((p) => p.id === savedId);
      if (!pl && pls.length > 1) return choosePlaylist();
      pl = pl || pls[0];
      return openPlaylist(pl, offline);
    });
  }
  function statusText() {
    const d = lic && lic.device;
    if (!d) return "";
    if (d.status === "trial") return `Teste grátis · ${d.days_left} dia(s)`;
    if (d.status === "active") return d.plan === "lifetime" ? "Ativo · Vitalício" : `Ativo · ${d.plan_label}`;
    return "";
  }
  function openPlaylist(pl, offline) {
    return __async(this, null, function* () {
      current = pl;
      try {
        localStorage.setItem("mg_playlist_id", String(pl.id));
      } catch (e) {
      }
      showLoading(`Carregando "${pl.name}"...`);
      const res = yield core().usePlaylist(normalize(pl));
      if (res !== "ok") {
        const msgs = {
          auth: "A lista não foi aceita pelo servidor (usuário/senha incorretos, lista vazia ou vencida).",
          inactive: "A assinatura desta lista não está ativa no servidor do seu provedor.",
          network: "O servidor da lista não respondeu. Verifique a internet ou tente mais tarde."
        };
        const btns = [button("Tentar de novo", true, () => openPlaylist(pl))];
        if ((lic.playlists || []).length > 1) btns.push(button("Trocar lista", false, () => choosePlaylist()));
        return show({ state: "error", stateText: "Erro na lista", title: `Não foi possível abrir "${pl.name}"`, msg: msgs[res] || msgs.network, buttons: btns, support: lic.support });
      }
      hide();
      afterOpen(offline);
    });
  }
  function afterOpen() {
    updateAccount();
    const d = lic.device;
    const notes = [];
    if (d.status === "trial") notes.push(`Teste grátis: ${d.days_left} dia(s) restante(s).`);
    else if (d.plan !== "lifetime" && d.days_left != null && d.days_left <= 5) notes.push(`Sua licença vence em ${d.days_left} dia(s).`);
    if (lic.notice) notes.push(lic.notice);
    if (notes.length) toast(notes.join(" "));
  }
  function choosePlaylist() {
    if (!lic) return start();
    const pls = lic.playlists || [];
    const list = pls.map((p) => {
      const b = $("button", "mg-act-pl" + (current && current.id === p.id ? " active" : ""));
      b.type = "button";
      b.appendChild($("span", "mg-act-pl-tag", p.type === "xtream" ? "XC" : "M3U"));
      b.appendChild($("span", "mg-act-pl-name", p.name));
      b.addEventListener("click", () => openPlaylist(p));
      return b;
    });
    const btns = [button("Atualizar", false, () => start())];
    if (current) btns.unshift(button("Voltar", false, () => hide()));
    show({ mode: "picker", stateText: statusText(), state: lic.device.status, title: "Escolha a lista", msg: "Para adicionar ou trocar listas, use o portal com o MAC e a Device Key.", list, buttons: btns, support: "" });
  }
  function recheck() {
    return __async(this, null, function* () {
      if (mode === "loading") return;
      const r = yield hello();
      if (!r.ok) return;
      lic = r.data;
      applyParental();
      updateAccount();
      if (!allowed(lic) || !(lic.playlists || []).length) return proceed();
      if (mode !== "hidden") return;
      const same = current && lic.playlists.find((p) => p.id === current.id);
      if (!same) return proceed();
      if (core().playlistChanged(same)) {
        current = same;
        core().usePlaylist(normalize(same));
      }
    });
  }
  setInterval(() => {
    if (Date.now() - lastCheck > RECHECK_MS - 1e3) recheck();
  }, 15 * 60 * 1e3);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && lastCheck && Date.now() - lastCheck > RESUME_RECHECK_MS) recheck();
  });
  function updateAccount() {
    const acc = document.querySelector("#tab-user-info .mg-acc");
    if (!acc || !lic) return;
    let card = document.getElementById("mg-lic-card");
    if (!card) {
      card = $("div", "mg-acc-card mg-lic-card");
      card.id = "mg-lic-card";
      acc.insertBefore(card, acc.firstChild);
    }
    const d = lic.device;
    const exp = d.plan === "lifetime" ? "Vitalício" : d.expires_at ? new Date(d.expires_at).toLocaleDateString("pt-BR") + ` (${d.days_left} dias)` : "—";
    card.innerHTML = "";
    [["MAC", identity && identity.mac], ["Device Key", d.device_key], ["Licença", statusText() || d.status], ["Válida até", exp], ["Lista", current ? current.name : "—"]].forEach(([k, v]) => {
      const r = $("div", "mg-lic-row");
      r.appendChild($("span", "", k));
      r.appendChild($("b", "", v || "—"));
      card.appendChild(r);
    });
    const btn = document.querySelector("#mg-btn-logout span");
    if (btn) btn.textContent = "Trocar lista";
    const oldPc = document.getElementById("mg-pc-card");
    if (oldPc) oldPc.remove();
    const lbl0 = acc.querySelector(".mg-acc-card:not(.mg-lic-card) .mg-acc-label");
    if (lbl0 && /assinatura/i.test(lbl0.textContent)) lbl0.textContent = "Validade da lista (servidor)";
    return;
    let pcard = document.getElementById("mg-pc-card");
    if (!pcard) {
      pcard = $("div", "mg-acc-card mg-pc-card");
      pcard.id = "mg-pc-card";
      card.insertAdjacentElement("afterend", pcard);
    }
    const pc = lic.parental || { enabled: true, pin: "0000" };
    pcard.innerHTML = "";
    const info = $("div", "mg-pc-info");
    info.appendChild($("span", "", "Controle parental"));
    info.appendChild($("b", "", pc.enabled ? pc.pin === "0000" ? "Ativo · PIN padrão 0000" : "Ativo" : "Desligado"));
    pcard.appendChild(info);
    const bx = $("div", "mg-pc-btns");
    const b1 = $("button", "btn-action-outline", "Trocar PIN");
    b1.type = "button";
    b1.addEventListener("click", changePin);
    const b2 = $("button", "btn-action-outline", pc.enabled ? "Desligar" : "Ligar");
    b2.type = "button";
    b2.addEventListener("click", () => toggleParental(!pc.enabled));
    bx.append(b1, b2);
    pcard.appendChild(bx);
    const lbl = acc.querySelector(".mg-acc-card:not(.mg-lic-card) .mg-acc-label");
    if (lbl && /assinatura/i.test(lbl.textContent)) lbl.textContent = "Validade da lista (servidor)";
  }
  const pinBox = $("div", "mg-pin");
  pinBox.hidden = true;
  pinBox.innerHTML = `<div class="mg-pin-card">
      <div class="mg-pin-icon"><svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg></div>
      <h2 class="mg-pin-title"></h2>
      <p class="mg-pin-msg"></p>
      <input class="mg-pin-input" type="password" inputmode="numeric" maxlength="4" autocomplete="off" aria-label="PIN">
      <p class="mg-pin-err"></p>
      <div class="mg-pin-btns"><button type="button" class="mg-act-btn mg-pin-cancel">Cancelar</button><button type="button" class="mg-act-btn primary mg-pin-ok">Confirmar</button></div>
    </div>`;
  document.body.appendChild(pinBox);
  const pinInput = pinBox.querySelector(".mg-pin-input");
  let pinResolve = null;
  pinInput.addEventListener("input", () => {
    pinInput.value = pinInput.value.replace(/\D/g, "").slice(0, 4);
    pinBox.querySelector(".mg-pin-err").textContent = "";
    if (pinInput.value.length === 4) setTimeout(() => pinBox.querySelector(".mg-pin-ok").focus(), 0);
  });
  pinInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      pinDone(pinInput.value);
    }
  });
  pinBox.querySelector(".mg-pin-ok").addEventListener("click", () => pinDone(pinInput.value));
  pinBox.querySelector(".mg-pin-cancel").addEventListener("click", () => pinDone(null));
  function pinDone(v) {
    if (v !== null && !/^\d{4}$/.test(v)) {
      pinBox.querySelector(".mg-pin-err").textContent = "Digite os 4 números do PIN.";
      pinInput.focus();
      return;
    }
    const r = pinResolve;
    pinResolve = null;
    pinBox.hidden = true;
    if (r) r(v);
  }
  function askPin(title, msg) {
    if (pinResolve) pinDone(null);
    pinBox.querySelector(".mg-pin-title").textContent = title;
    pinBox.querySelector(".mg-pin-msg").textContent = msg || "";
    pinBox.querySelector(".mg-pin-err").textContent = "";
    pinInput.value = "";
    pinBox.hidden = false;
    setTimeout(() => pinInput.focus(), 60);
    return new Promise((res) => {
      pinResolve = res;
    });
  }
  function pinError(text) {
    pinBox.querySelector(".mg-pin-err").textContent = text;
  }
  function unlockAdult(msg) {
    return __async(this, null, function* () {
      const pc = core() && core().parental;
      if (!pc || !pc.locked()) return true;
      for (let i = 0; i < 3; i++) {
        const pin = yield askPin("Controle parental", (msg || "Conteúdo adulto") + ". Digite o PIN para liberar.");
        if (pin === null) return false;
        if (pc.unlock(pin)) {
          toast("Conteúdo adulto liberado até sair da lista.");
          return true;
        }
        toast("PIN incorreto.");
      }
      return false;
    });
  }
  function sendParental(body) {
    return __async(this, null, function* () {
      const id = yield getIdentity();
      const res = yield fetch(api() + "/api/app/parental", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(__spreadValues({ mac: id.mac, secret: id.secret }, body))
      });
      let j = {};
      try {
        j = yield res.json();
      } catch (e) {
      }
      if (!res.ok) throw new Error(j.message || "Não foi possível salvar. Verifique a internet.");
      lic.parental = j.parental;
      try {
        localStorage.setItem("mg_license", JSON.stringify({ at: Date.now(), data: lic }));
      } catch (e) {
      }
      applyParental();
      updateAccount();
    });
  }
  function changePin() {
    return __async(this, null, function* () {
      const cur = yield askPin("Trocar PIN", "Digite o PIN atual (o padrão é 0000).");
      if (cur === null) return;
      if (!core().parental.check(cur)) return toast("PIN atual incorreto.");
      const n1 = yield askPin("Novo PIN", "Digite o novo PIN de 4 números.");
      if (n1 === null) return;
      const n2 = yield askPin("Confirme o novo PIN", "Digite o novo PIN de novo.");
      if (n2 === null) return;
      if (n1 !== n2) return toast("Os PINs não conferem. Tente de novo.");
      try {
        yield sendParental({ current_pin: cur, new_pin: n1 });
        toast("PIN alterado.");
      } catch (e) {
        toast(e.message);
      }
    });
  }
  function toggleParental(enable) {
    return __async(this, null, function* () {
      const cur = yield askPin(enable ? "Ligar controle parental" : "Desligar controle parental", "Digite o PIN atual.");
      if (cur === null) return;
      if (!core().parental.check(cur)) return toast("PIN incorreto.");
      try {
        yield sendParental({ current_pin: cur, enabled: enable });
        if (enable) core().parental.lock();
        toast(enable ? "Controle parental ligado." : "Controle parental desligado.");
      } catch (e) {
        toast(e.message);
      }
    });
  }
  window.MGPin = { ask: askPin, unlock: unlockAdult };
  function toast(text) {
    const t = $("div", "mg-act-toast", text);
    document.body.appendChild(t);
    setTimeout(() => t.classList.add("out"), 6500);
    setTimeout(() => t.remove(), 7200);
  }
  const prevBack = window.mgHandleBack;
  window.mgHandleBack = function() {
    if (!pinBox.hidden) {
      pinDone(null);
      return true;
    }
    if (!root.hidden) {
      if (mode === "picker" && current) {
        hide();
        return true;
      }
      return false;
    }
    return prevBack ? prevBack() : false;
  };
  window.MGActivation = {
    start,
    choosePlaylist,
    refresh: recheck,
    isOpen: () => !root.hidden,
    info: () => ({ identity, license: lic, playlist: current })
  };
  document.dispatchEvent(new Event("mg:activation-ready"));
})();
