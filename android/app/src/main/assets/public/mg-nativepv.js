// MG Player - preview da TV ao Vivo pelo player nativo (ExoPlayer) no Fire TV.
(function () {
  "use strict";
  var cap = window.Capacitor;
  if (!cap || !cap.isPluginAvailable || !cap.isPluginAvailable("MGNative")) return;
  var native = cap.Plugins.MGNative || (cap.registerPlugin ? cap.registerPlugin("MGNative") : null);
  if (!native || !native.previewCaps) return;

  var active = null;
  var shown = true;
  var watchTimer = null;

  function stateEl(box) {
    return box && box.querySelector(".mg-pv-state");
  }
  function setState(box, text, kind) {
    var s = stateEl(box);
    if (!s) return;
    s.textContent = text || "";
    s.className = "mg-pv-state" + (kind ? " " + kind : "");
    s.style.display = text ? "flex" : "none";
  }

  // Se um teclado, PIN ou menu cobrir a caixa do preview, o video nativo some.
  function boxVisible(box) {
    if (!box || !box.isConnected) return false;
    var r = box.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return false;
    var pts = [[0.5, 0.5], [0.1, 0.1], [0.9, 0.9]];
    for (var i = 0; i < pts.length; i++) {
      var el = document.elementFromPoint(r.left + r.width * pts[i][0], r.top + r.height * pts[i][1]);
      if (!el || !box.contains(el)) return false;
    }
    return true;
  }
  function watch() {
    clearTimeout(watchTimer);
    if (!active) return;
    var vis = boxVisible(active.box);
    if (!active.box.isConnected) {
      stop();
      return;
    }
    if (vis !== shown) {
      shown = vis;
      native.previewVisible({ visible: vis }).catch(function () {});
    }
    watchTimer = setTimeout(watch, 300);
  }

  function play(item, box) {
    if (!item || !item.url || !box) return;
    var r = box.getBoundingClientRect();
    active = { item: item, box: box };
    shown = true;
    setState(box, "Carregando (player nativo)...", "loading");
    native.previewPlay({
      url: item.url,
      x: r.left,
      y: r.top,
      w: r.width,
      h: r.height,
      vw: window.innerWidth
    }).catch(function () {
      setState(box, "Não foi possível abrir este canal.", "error");
    });
    watch();
  }

  function stop() {
    clearTimeout(watchTimer);
    if (!active) return;
    active = null;
    native.previewStop().catch(function () {});
  }

  native.addListener("previewState", function (ev) {
    if (!active) return;
    var st = ev && ev.state;
    if (st === "playing") setState(active.box, "");
    else if (st === "error") setState(active.box, "Não foi possível abrir este canal." + (ev.detail ? " (" + ev.detail + ")" : ""), "error");
    else if (st === "stopped") {
      clearTimeout(watchTimer);
      active = null;
    }
  });

  // Mede o aparelho. Guarda o resultado para a proxima abertura (mg-mode.js le no
  // inicio, antes de desenhar) e liga o modo leve ja agora se nao houver escolha manual.
  function measure() {
    if (!native.perf) return Promise.resolve();
    return native.perf().then(function (p) {
      var weak = !!(p && p.weak);
      window.MG_PERF = p;
      try {
        localStorage.setItem("mg_lite_auto", weak ? "1" : "0");
        var lp = localStorage.getItem("mg_lite");
        if (lp !== "1" && lp !== "0" && weak !== !!window.MG_LITE) {
          window.MG_LITE = weak;
          document.documentElement.classList.toggle("mg-lite", weak);
          window.dispatchEvent(new Event("mg:lite"));
        }
      } catch (e) {
      }
    }).catch(function () {});
  }

  measure().then(function () {
    return native.previewCaps({ lite: !!(window.MG_LITE && window.MG_TVMODE) });
  }).then(function (caps) {
    if (!caps || !caps.native) return;
    window.MGTVPreview = { play: play, stop: stop };
    var core = window.MGCore;
    if (core && core.stop && !core.__mgNativePv) {
      var orig = core.stop;
      core.stop = function () {
        stop();
        return orig.apply(this, arguments);
      };
      core.__mgNativePv = true;
    }
  }).catch(function () {});
})();
