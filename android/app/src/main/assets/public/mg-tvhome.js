(function() {
  "use strict";
  var homeView = document.getElementById("home-view");
  if (!homeView) return;
  var core = function() {
    return window.MGCore;
  };
  var browse = function() {
    return window.MGBrowse;
  };
  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }
  function btn(cls, html) {
    var b = el("button", cls, html);
    b.type = "button";
    return b;
  }
  var SV = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
  var I = {
    fav: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4L2.8 9.5l6.4-.8z"/></svg>',
    live: "<svg " + SV + '><rect x="2.5" y="7" width="19" height="13.5" rx="3"/><path d="M8 2.5l4 4.5 4-4.5"/></svg>',
    movies: "<svg " + SV + '><rect x="3" y="9" width="18" height="11.5" rx="2"/><path d="M3 9l1-4.5 17-2 .5 4.5M7.5 4l2 4.5M13 3.4l2 4.6"/></svg>',
    series: "<svg " + SV + '><circle cx="11" cy="12" r="8.5"/><circle cx="11" cy="7.5" r="1.6"/><circle cx="11" cy="16.5" r="1.6"/><circle cx="6.5" cy="12" r="1.6"/><circle cx="15.5" cy="12" r="1.6"/><path d="M19.5 12v7.5h2"/></svg>',
    recent: "<svg " + SV + '><path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4.5h4.5"/><path d="M12 8v4.5l3 2"/></svg>',
    list: "<svg " + SV + '><path d="M4 7h13l-3-3"/><path d="M20 17H7l3 3"/></svg>',
    user: "<svg " + SV + '><circle cx="12" cy="8.5" r="4"/><path d="M4.5 20.5c1.4-3.6 4.2-5.3 7.5-5.3s6.1 1.7 7.5 5.3"/></svg>',
    gear: "<svg " + SV + '><circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/></svg>',
    refresh: "<svg " + SV + '><path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/></svg>'
  };
  var old = homeView.querySelector(".mg-home");
  var root = el("div", "mg-home mg-tvh");
  if (old) {
    old.classList.remove("mg-home");
    old.classList.add("mg-home-old");
    old.style.display = "none";
  }
  var top = el("header", "mg-tvh-top");
  top.appendChild(el("div", "mg-tvh-logo", '<img src="mg-mark.png" alt=""><span>MGPLAY<b>ER</b></span>'));
  var pills = el("nav", "mg-tvh-pills");
  function pill(icon, label) {
    var b = btn("mg-tvh-pill", "<i>" + icon + "</i><span>" + label + "</span>");
    pills.appendChild(b);
    return b;
  }
  var pList = pill(I.list, "Trocar lista");
  var pAcc = pill(I.user, "Minha conta");
  var pSet = pill(I.gear, "Configurações");
  top.appendChild(pills);
  var tools = el("div", "mg-tvh-tools");
  var bRefresh = btn("mg-tvh-icon", I.refresh);
  bRefresh.setAttribute("aria-label", "Atualizar conteúdo");
  var bUser = btn("mg-tvh-icon", I.user);
  bUser.setAttribute("aria-label", "Minha conta");
  tools.appendChild(bRefresh);
  tools.appendChild(bUser);
  top.appendChild(tools);
  var cards = el("nav", "mg-tvh-cards");
  function card(key, icon, label) {
    var b = btn("mg-tvh-card", "<i>" + icon + '</i><span class="l">' + label + '</span><span class="c"></span><span class="bar"></span>');
    b.dataset.key = key;
    cards.appendChild(b);
    return b;
  }
  var cFav = card("fav", I.fav, "Favoritos");
  var cLive = card("live", I.live, "TV ao Vivo");
  cLive.classList.add("primary");
  var cMovies = card("movies", I.movies, "Filmes");
  var cSeries = card("series", I.series, "Séries");
  var cRecent = card("recent", I.recent, "Recentes");
  var foot = el("footer", "mg-tvh-foot");
  var fDev = el("div", "mg-tvh-box mg-tvh-dev");
  var fLic = el("div", "mg-tvh-lic", '<div class="t"></div><div class="bar"><i></i></div><div class="d"></div>');
  var fClock = el("div", "mg-tvh-box mg-tvh-clock", '<div class="date"></div><div class="time"></div>');
  foot.appendChild(fDev);
  foot.appendChild(fLic);
  foot.appendChild(fClock);
  root.appendChild(top);
  root.appendChild(cards);
  root.appendChild(foot);
  homeView.appendChild(root);
  var phone = document.documentElement.classList.contains("mg-phone");
  function fit() {
    if (!phone) return;
    var W = window.innerWidth, H = window.innerHeight, s = Math.min(W / 1920, H / 1080);
    var t = "translate(" + Math.round((W - 1920 * s) / 2) + "px," + Math.round((H - 1080 * s) / 2) + "px) scale(" + s + ")";
    root.style.webkitTransform = t;
    root.style.transform = t;
  }
  fit();
  window.addEventListener("resize", fit);
  var clickId = function(id) {
    var b = document.getElementById(id);
    if (b) b.click();
  };
  cLive.addEventListener("click", function() {
    browse().open("live");
  });
  cMovies.addEventListener("click", function() {
    browse().open("movies");
  });
  cSeries.addEventListener("click", function() {
    browse().open("series");
  });
  cFav.addEventListener("click", function() {
    browse().open("live", "fav");
  });
  cRecent.addEventListener("click", function() {
    browse().open("live", "recent");
  });
  pList.addEventListener("click", function() {
    if (window.MGActivation) window.MGActivation.choosePlaylist();
  });
  pAcc.addEventListener("click", function() {
    clickId("btn-user-avatar");
  });
  pSet.addEventListener("click", function() {
    clickId("btn-user-avatar");
  });
  bUser.addEventListener("click", function() {
    clickId("btn-user-avatar");
  });
  bRefresh.addEventListener("click", function() {
    bRefresh.classList.add("spin");
    Promise.resolve(core() && core().reload && core().reload()).then(function() {
      bRefresh.classList.remove("spin");
      update();
    }, function() {
      bRefresh.classList.remove("spin");
    });
  });
  var DIAS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
  var MESES = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
  function two(n) {
    return (n < 10 ? "0" : "") + n;
  }
  function clock() {
    var d = /* @__PURE__ */ new Date();
    fClock.querySelector(".date").textContent = DIAS[d.getDay()] + ", " + d.getDate() + " " + MESES[d.getMonth()] + " " + d.getFullYear();
    fClock.querySelector(".time").textContent = two(d.getHours()) + ":" + two(d.getMinutes());
  }
  function fmtN(n) {
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  }
  function update() {
    clock();
    var info = window.MGActivation && window.MGActivation.info ? window.MGActivation.info() : {};
    var id = info.identity || {}, lic = info.license || {}, d = lic.device || {};
    fDev.innerHTML = "<div><span>MAC</span><b>" + (id.mac || "—") + "</b></div><div><span>Device Key</span><b>" + (d.device_key || "—") + "</b></div><div><span>Lista</span><b>" + (info.playlist && info.playlist.name || "—") + "</b></div>";
    var t = fLic.querySelector(".t"), dd = fLic.querySelector(".d"), bar = fLic.querySelector(".bar i");
    if (d.plan === "lifetime") {
      t.textContent = "Licença";
      dd.textContent = "Vitalícia";
      bar.style.width = "100%";
    } else if (d.days_left != null) {
      t.textContent = d.status === "trial" ? "Teste grátis termina em" : "Licença vence em";
      dd.textContent = d.days_left + (d.days_left === 1 ? " dia" : " dias");
      var total = d.status === "trial" ? 7 : 365;
      bar.style.width = Math.max(3, Math.min(100, d.days_left / total * 100)) + "%";
    } else {
      t.textContent = "";
      dd.textContent = "";
      bar.style.width = "0";
    }
  }
  setInterval(clock, 15e3);
  setInterval(update, 6e4);
  function focusHome() {
    if (phone) return;
    if (!homeView.classList.contains("active")) return;
    if (document.querySelector(".mg-browse.open, .mg-detail.open, .mg-act:not([hidden]), .mg-pin:not([hidden])")) return;
    var a = document.activeElement;
    if (window.MGKbd && window.MGKbd.isOpen()) return;
    var lost = !a || a === document.body || homeView.contains(a) && !root.contains(a) || !root.contains(a) && !a.offsetParent && getComputedStyle(a).position !== "fixed";
    if (lost) cLive.focus();
  }
  new MutationObserver(function() {
    if (homeView.classList.contains("active")) setTimeout(function() {
      update();
      focusHome();
    }, 80);
  }).observe(homeView, { attributes: true, attributeFilter: ["class"] });
  setInterval(focusHome, 800);
  if (window.MGHome) window.MGHome.refreshFocus = function() {
    update();
    focusHome();
  };
  setTimeout(function() {
    update();
    focusHome();
  }, 300);
  document.addEventListener("mg:activation-ready", function() {
    setTimeout(update, 500);
  });
  var splash = document.getElementById("mg-splash"), t0 = Date.now();
  function splashCheck() {
    if (!splash) return;
    var act = document.querySelector(".mg-act");
    var actOn = act && !act.hidden && act.offsetHeight > 0 && act.getAttribute("data-mode") !== "loading";
    var homeOn = homeView.classList.contains("active") && window.MGActivation && window.MGActivation.isOpen && !window.MGActivation.isOpen();
    if (Date.now() - t0 > 700 && (actOn || homeOn) || Date.now() - t0 > 8e3) {
      splash.classList.add("out");
      var s2 = splash;
      splash = null;
      setTimeout(function() {
        if (s2.parentNode) s2.parentNode.removeChild(s2);
      }, 300);
      return;
    }
    setTimeout(splashCheck, 120);
  }
  splashCheck();
  window.MGTVHome = { update };
})();
(function() {
  var wasOpen = false;
  setInterval(function() {
    var open = !!document.querySelector(".mg-browse.open") || document.documentElement.classList.contains("mg-avp-on");
    if (wasOpen && !open) {
      try {
        var pc = window.MGCore && window.MGCore.parental;
        if (pc && pc.enabled() && !pc.locked()) pc.lock();
      } catch (e) {
      }
    }
    wasOpen = open;
  }, 700);
})();
