(function() {
  "use strict";
  if (document.documentElement.classList.contains("mg-phone")) return;
  var ROWS = [
    ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"],
    ["q", "w", "e", "r", "t", "y", "u", "i", "o", "p"],
    ["a", "s", "d", "f", "g", "h", "j", "k", "l", "ç"],
    ["z", "x", "c", "v", "b", "n", "m", "-", ".", "@"],
    ["SPACE", "DEL", "CLR", "OK"]
  ];
  var ARROW = '<svg width="30" height="22" viewBox="0 0 30 22" style="vertical-align:-3px;margin-right:10px"><path d="M11 2 L2 11 L11 20 M2 11 H28" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var CHECK = '<svg width="26" height="22" viewBox="0 0 26 22" style="vertical-align:-3px;margin-right:10px"><path d="M2 12 L9 19 L24 3" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var LABEL = { SPACE: "Espaço", DEL: ARROW + "Apagar", CLR: "Limpar", OK: CHECK + "Confirmar" };
  var kb = null, txt = null, target = null, r = 0, c = 0, caps = false, skipEnter = false, closedAt = 0;
  function isText(el) {
    if (!el || el.tagName !== "INPUT") return false;
    var t = (el.type || "text").toLowerCase();
    return t === "text" || t === "search" || t === "email" || t === "url" || t === "tel" || t === "number" || t === "password";
  }
  function build() {
    var st = document.createElement("style");
    st.textContent = "#mg-kbd{position:fixed;left:0;top:auto;bottom:0;width:1920px;height:470px;z-index:100000;background:#0E0E16;border-top:3px solid #FF6B1A;font-family:Inter,sans-serif;color:#fff;display:none;padding:22px 0 0 0;box-sizing:border-box}#mg-kbd.on{display:block}#mg-kbd .tx{width:1180px;height:64px;margin:0 auto 18px;border-radius:14px;background:#1C1C28;border:2px solid #34344A;font:600 32px Inter,sans-serif;line-height:60px;padding:0 24px;box-sizing:border-box;white-space:nowrap;overflow:hidden}#mg-kbd .tx i{display:inline-block;width:3px;height:36px;background:#FF6B1A;vertical-align:middle;margin-left:2px}#mg-kbd .rw{text-align:center;height:66px;margin-bottom:8px;white-space:nowrap}#mg-kbd .k{display:inline-block;width:106px;height:62px;margin:0 4px;border-radius:12px;background:#23232F;font:600 30px Inter,sans-serif;line-height:62px;text-align:center;vertical-align:top;border:2px solid transparent;box-sizing:border-box}#mg-kbd .k.w{width:276px;font-size:24px}#mg-kbd .k.f{background:#FF6B1A;border-color:#fff;color:#fff}";
    document.head.appendChild(st);
    kb = document.createElement("div");
    kb.id = "mg-kbd";
    var h = '<div class="tx"></div>';
    for (var i = 0; i < ROWS.length; i++) {
      h += '<div class="rw">';
      for (var j = 0; j < ROWS[i].length; j++) {
        var k = ROWS[i][j];
        h += '<span class="k' + (LABEL[k] ? " w" : "") + '" data-r="' + i + '" data-c="' + j + '">' + (LABEL[k] || k) + "</span>";
      }
      h += "</div>";
    }
    kb.innerHTML = h;
    txt = kb.querySelector(".tx");
    document.body.appendChild(kb);
  }
  function keyEl(i, j) {
    return kb.querySelector('.k[data-r="' + i + '"][data-c="' + j + '"]');
  }
  function paint() {
    var f = kb.querySelector(".k.f");
    if (f) f.className = f.className.replace(" f", "");
    var e = keyEl(r, c);
    if (e) e.className += " f";
    var v = target ? target.value : "";
    if (target && target.type === "password") v = v.replace(/./g, "•");
    txt.textContent = v;
    var cur = document.createElement("i");
    txt.appendChild(cur);
  }
  function fire(type) {
    try {
      target.dispatchEvent(new Event(type, { bubbles: true }));
    } catch (e) {
      var ev = document.createEvent("Event");
      ev.initEvent(type, true, true);
      target.dispatchEvent(ev);
    }
  }
  function open(el) {
    if (!kb) build();
    target = el;
    r = 1;
    c = 0;
    kb.className = "on";
    paint();
  }
  function close(submit) {
    if (!kb || !target) return;
    kb.className = "";
    var t = target;
    target = null;
    closedAt = Date.now();
    try {
      t.focus();
    } catch (e) {
    }
    if (submit) {
      target = t;
      fire("change");
      target = null;
      if (t.type === "password") {
        skipEnter = true;
        try {
          t.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", keyCode: 13, bubbles: true }));
        } catch (e) {
        }
        skipEnter = false;
      }
    }
  }
  function press() {
    var k = ROWS[r][c], v = target.value || "";
    if (k === "OK") {
      close(true);
      return;
    }
    if (k === "DEL") v = v.slice(0, -1);
    else if (k === "CLR") v = "";
    else if (k === "SPACE") v += " ";
    else v += k;
    if (target.maxLength > 0) v = v.slice(0, target.maxLength);
    target.value = v;
    fire("input");
    paint();
  }
  function move(dr, dc) {
    if (dr) {
      var nr = r + dr;
      if (nr < 0 || nr >= ROWS.length) return;
      var ratio = (c + 0.5) / ROWS[r].length;
      c = Math.min(ROWS[nr].length - 1, Math.floor(ratio * ROWS[nr].length));
      r = nr;
    } else {
      c = (c + dc + ROWS[r].length) % ROWS[r].length;
    }
    paint();
  }
  window.addEventListener("keydown", function(e) {
    var k = e.keyCode;
    if (skipEnter) return;
    if (target) {
      var used = true;
      if (k === 37) move(0, -1);
      else if (k === 39) move(0, 1);
      else if (k === 38) move(-1, 0);
      else if (k === 40) move(1, 0);
      else if (k === 13 || k === 65376) press();
      else if (k === 10009 || k === 461 || k === 8 || k === 27 || k === 65385) close(false);
      else if (k >= 48 && k <= 57) {
        if (!(target.maxLength > 0 && target.value.length >= target.maxLength)) {
          target.value += String.fromCharCode(k);
          fire("input");
        }
        paint();
      } else used = false;
      if (used) {
        e.preventDefault();
        e.stopPropagation();
        if (e.stopImmediatePropagation) e.stopImmediatePropagation();
      }
      return;
    }
    var a = document.activeElement;
    if (k >= 48 && k <= 57 && isText(a) && a.readOnly && a.getAttribute("data-mgkbd")) {
      e.preventDefault();
      if (!(a.maxLength > 0 && a.value.length >= a.maxLength)) {
        a.value += String.fromCharCode(k);
        target = a;
        fire("input");
        target = null;
      }
      return;
    }
    if ((k === 13 || k === 65376) && isText(a)) {
      e.preventDefault();
      e.stopPropagation();
      if (e.stopImmediatePropagation) e.stopImmediatePropagation();
      open(a);
    }
  }, true);
  document.addEventListener("focusin", function(e) {
    var a = e.target;
    if (isText(a) && !a.readOnly) {
      a.readOnly = true;
      a.setAttribute("inputmode", "none");
      a.setAttribute("data-mgkbd", "1");
    }
    if (isText(a) && a.type === "password" && !target && Date.now() - closedAt > 400) setTimeout(function() {
      if (document.activeElement === a && !target && a.offsetParent) {
        open(a);
        r = 0;
        c = 0;
        paint();
      }
    }, 30);
  }, true);
  document.addEventListener("click", function(e) {
    if (!target && isText(e.target)) open(e.target);
  }, true);
  window.MGKbd = { open, close, isOpen: function() {
    return !!target;
  } };
})();
