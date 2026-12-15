(function() {
  "use strict";
  var KEY = "mg_tv_resume";
  function all() {
    try {
      return JSON.parse(localStorage.getItem(KEY) || "{}");
    } catch (e) {
      return {};
    }
  }
  function get(u) {
    var a = all()[u];
    return a && a.p ? a : null;
  }
  function set(u, p, d) {
    var a = all();
    if (p == null) delete a[u];
    else a[u] = { p, d, t: Date.now() };
    var ks = Object.keys(a);
    if (ks.length > 300) ks.sort(function(x, y) {
      return a[x].t - a[y].t;
    }).slice(0, ks.length - 300).forEach(function(k) {
      delete a[k];
    });
    try {
      localStorage.setItem(KEY, JSON.stringify(a));
    } catch (e) {
    }
  }
  function fmt(ms) {
    if (!(ms > 0)) return "0:00";
    var s = Math.floor(ms / 1e3), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60;
    return (h ? h + ":" + (m < 10 ? "0" : "") : "") + m + ":" + (x < 10 ? "0" : "") + x;
  }
  var st = document.createElement("style");
  st.textContent = "#mg-rs{position:fixed;left:0;top:0;right:0;bottom:0;z-index:100001;background:rgba(5,5,10,.72);display:none;font-family:Inter,sans-serif;color:#fff}#mg-rs .c{position:absolute;left:50%;top:50%;width:640px;max-width:92%;-webkit-transform:translate(-50%,-50%);transform:translate(-50%,-50%);padding:34px 36px;box-sizing:border-box;border-radius:24px;background:#0E0E16;border:2px solid rgba(255,107,26,.5);text-align:center}#mg-rs h3{font:800 28px Sora,sans-serif;margin:0 0 8px}#mg-rs p{font-size:18px;color:#B9B9C6;margin:0 0 24px}#mg-rs button{display:inline-block;min-width:230px;margin:6px 8px;padding:16px 22px;border-radius:16px;background:#23232F;color:#fff;font:700 20px Inter,sans-serif;border:3px solid transparent;outline:none;cursor:pointer}#mg-rs button.on,#mg-rs button:focus{background:#FF6B1A;border-color:#fff}html.mg-phone #mg-rs .c{width:440px;padding:22px}html.mg-phone #mg-rs h3{font-size:20px}html.mg-phone #mg-rs p{font-size:14px;margin-bottom:14px}html.mg-phone #mg-rs button{min-width:170px;font-size:15px;padding:12px 14px}";
  document.head.appendChild(st);
  var box = null, choice = 1, done = null;
  function build() {
    box = document.createElement("div");
    box.id = "mg-rs";
    box.innerHTML = '<div class="c"><h3></h3><p></p><button type="button" data-r="1"></button><button type="button" data-r="0">Começar do início</button></div>';
    document.body.appendChild(box);
    Array.prototype.forEach.call(box.querySelectorAll("button"), function(b) {
      b.addEventListener("click", function() {
        finish(Number(b.getAttribute("data-r")));
      });
    });
  }
  function paint() {
    Array.prototype.forEach.call(box.querySelectorAll("button"), function(b) {
      var on = Number(b.getAttribute("data-r")) === choice;
      b.className = on ? "on" : "";
      if (on) try {
        b.focus({ preventScroll: true });
      } catch (e) {
        b.focus();
      }
    });
  }
  function finish(v) {
    if (!done) return;
    box.style.display = "none";
    var d = done;
    done = null;
    d(v);
  }
  window.addEventListener("keydown", function(e) {
    if (!done) return;
    var k = e.keyCode;
    if (k === 37 || k === 39) choice = choice ? 0 : 1, paint();
    else if (k === 13 || k === 32) finish(choice);
    else if (k === 27 || k === 8 || k === 10009 || k === 461) finish(-1);
    else return;
    e.preventDefault();
    e.stopPropagation();
    if (e.stopImmediatePropagation) e.stopImmediatePropagation();
  }, true);
  var prevBack = window.mgHandleBack;
  Object.defineProperty(window, "mgHandleBack", {
    configurable: true,
    get: function() {
      var f = prevBack;
      return function() {
        if (done) {
          finish(-1);
          return true;
        }
        return f ? f.apply(this, arguments) : false;
      };
    },
    set: function(f) {
      prevBack = f;
    }
  });
  function ask(item) {
    var saved = item && item.url ? get(item.url) : null;
    if (!saved) return Promise.resolve(0);
    if (!box) build();
    box.querySelector("h3").textContent = item.name || item.title || "";
    box.querySelector("p").textContent = "Você parou em " + fmt(saved.p) + (saved.d ? " de " + fmt(saved.d) : "") + ".";
    box.querySelector('[data-r="1"]').textContent = "Continuar de " + fmt(saved.p);
    box.style.display = "block";
    choice = 1;
    paint();
    return new Promise(function(res) {
      done = function(v) {
        if (v === 0) set(item.url, null);
        res(v === 1 ? saved.p : v === 0 ? 0 : -1);
      };
    });
  }
  function save(item, res) {
    if (!item || !item.url || !res) return;
    var p = Number(res.position), d = Number(res.duration);
    if (!(p > 0) || !(d > 0)) return;
    if (p < 6e4 || p > d - 12e4 || p / d > 0.95) set(item.url, null);
    else set(item.url, p, d);
  }
  window.MGResume = { ask, save };
})();
