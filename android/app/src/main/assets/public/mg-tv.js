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
  var isTizen = typeof window.tizen !== "undefined";
  var isWebOS = !isTizen && (typeof window.PalmServiceBridge !== "undefined" || /web0s|webos/i.test(navigator.userAgent));
  var platform = isTizen ? "tizen" : isWebOS ? "webos" : "web";
  var APP_ID = isTizen ? "MGPlayer01.mgplayer" : "app.mgplayer.tv";
  function sha256(ascii) {
    function rr(v, n) {
      return v >>> n | v << 32 - n;
    }
    var K = [1116352408, 1899447441, 3049323471, 3921009573, 961987163, 1508970993, 2453635748, 2870763221, 3624381080, 310598401, 607225278, 1426881987, 1925078388, 2162078206, 2614888103, 3248222580, 3835390401, 4022224774, 264347078, 604807628, 770255983, 1249150122, 1555081692, 1996064986, 2554220882, 2821834349, 2952996808, 3210313671, 3336571891, 3584528711, 113926993, 338241895, 666307205, 773529912, 1294757372, 1396182291, 1695183700, 1986661051, 2177026350, 2456956037, 2730485921, 2820302411, 3259730800, 3345764771, 3516065817, 3600352804, 4094571909, 275423344, 430227734, 506948616, 659060556, 883997877, 958139571, 1322822218, 1537002063, 1747873779, 1955562222, 2024104815, 2227730452, 2361852424, 2428436474, 2756734187, 3204031479, 3329325298];
    var H = [1779033703, 3144134277, 1013904242, 2773480762, 1359893119, 2600822924, 528734635, 1541459225];
    var bytes = unescape(encodeURIComponent(ascii));
    var l = bytes.length, words = [], i, j;
    for (i = 0; i < l; i++) words[i >> 2] |= (bytes.charCodeAt(i) & 255) << 24 - i % 4 * 8;
    words[l >> 2] |= 128 << 24 - l % 4 * 8;
    words[((l + 8 >> 6) + 1) * 16 - 1] = l * 8;
    for (i = 0; i < words.length; i += 16) {
      var w = [], a = H[0], b2 = H[1], c = H[2], d2 = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
      for (j = 0; j < 64; j++) {
        if (j < 16) w[j] = words[i + j] | 0;
        else {
          var s0 = rr(w[j - 15], 7) ^ rr(w[j - 15], 18) ^ w[j - 15] >>> 3;
          var s1 = rr(w[j - 2], 17) ^ rr(w[j - 2], 19) ^ w[j - 2] >>> 10;
          w[j] = w[j - 16] + s0 + w[j - 7] + s1 | 0;
        }
        var t1 = h + (rr(e, 6) ^ rr(e, 11) ^ rr(e, 25)) + (e & f ^ ~e & g) + K[j] + w[j] | 0;
        var t2 = (rr(a, 2) ^ rr(a, 13) ^ rr(a, 22)) + (a & b2 ^ a & c ^ b2 & c) | 0;
        h = g;
        g = f;
        f = e;
        e = d2 + t1 | 0;
        d2 = c;
        c = b2;
        b2 = a;
        a = t1 + t2 | 0;
      }
      H[0] = H[0] + a | 0;
      H[1] = H[1] + b2 | 0;
      H[2] = H[2] + c | 0;
      H[3] = H[3] + d2 | 0;
      H[4] = H[4] + e | 0;
      H[5] = H[5] + f | 0;
      H[6] = H[6] + g | 0;
      H[7] = H[7] + h | 0;
    }
    var out = [];
    for (i = 0; i < 8; i++) for (j = 3; j >= 0; j--) out.push(H[i] >>> j * 8 & 255);
    return out;
  }
  function hex(b2) {
    return b2.map(function(x) {
      return (x < 16 ? "0" : "") + x.toString(16);
    }).join("");
  }
  function fromId(id, model) {
    var m = sha256("mgplayer-mac:" + id);
    m[0] = m[0] & 252 | 2;
    var mac = m.slice(0, 6).map(function(x) {
      return (x < 16 ? "0" : "") + x.toString(16).toUpperCase();
    }).join(":");
    return { mac, secret: hex(sha256("mgplayer-secret:" + id + ":" + APP_ID)), model: model || "", platform };
  }
  function savedId() {
    var k = "mg_tv_devid", v = null;
    try {
      v = localStorage.getItem(k);
    } catch (e) {
    }
    if (!v) {
      v = "";
      for (var i = 0; i < 32; i++) v += Math.floor(Math.random() * 16).toString(16);
      try {
        localStorage.setItem(k, v);
      } catch (e) {
      }
    }
    return v;
  }
  function luna(uri, params) {
    return new Promise(function(resolve) {
      try {
        var bridge = new window.PalmServiceBridge();
        var done = false;
        bridge.onservicecallback = function(msg) {
          if (done) return;
          done = true;
          try {
            resolve(JSON.parse(msg));
          } catch (e) {
            resolve(null);
          }
        };
        bridge.call(uri, JSON.stringify(params || {}));
        setTimeout(function() {
          if (!done) {
            done = true;
            resolve(null);
          }
        }, 4e3);
      } catch (e) {
        resolve(null);
      }
    });
  }
  var identityPromise = null;
  function identity() {
    if (identityPromise) return identityPromise;
    identityPromise = function() {
      return __async(this, null, function* () {
        if (isTizen) {
          var gp = function(n2) {
            return new Promise(function(r2) {
              try {
                window.tizen.systeminfo.getPropertyValue(n2, function(v) {
                  r2(v);
                }, function() {
                  r2(null);
                });
              } catch (e) {
                r2(null);
              }
              setTimeout(function() {
                r2(null);
              }, 3e3);
            });
          };
          var eth = yield gp("ETHERNET_NETWORK"), wifi = yield gp("WIFI_NETWORK"), build = yield gp("BUILD");
          var hw = eth && eth.macAddress || wifi && wifi.macAddress || "";
          var tid = "";
          try {
            tid = window.tizen.systeminfo.getCapability("http://tizen.org/system/tizenid");
          } catch (e) {
          }
          var model = "Samsung " + (build && build.model || "TV");
          window.MGTV_MODEL = build && build.model || "";
          return fromId(hw ? hw.toLowerCase() : tid || savedId(), model);
        }
        if (isWebOS) {
          var r = yield luna("luna://com.webos.service.sm/deviceid/getIDs", { idType: ["LGUDID"] });
          var lid = r && r.idList && r.idList[0] && r.idList[0].idValue;
          if (!lid) {
            var n = yield luna("luna://com.webos.service.connectionmanager/getinfo", {});
            lid = n && (n.wiredInfo && n.wiredInfo.macAddress || n.wifiInfo && n.wifiInfo.macAddress);
          }
          var info = yield luna("luna://com.webos.service.tv.systemproperty/getSystemInfo", { keys: ["modelName"] });
          return fromId(lid || savedId(), "LG " + (info && info.modelName || "webOS TV"));
        }
        return null;
      });
    }();
    return identityPromise;
  }
  function exitApp() {
    try {
      if (isTizen) {
        window.tizen.application.getCurrentApplication().exit();
        return;
      }
    } catch (e) {
    }
    try {
      if (isWebOS) {
        window.close();
        return;
      }
    } catch (e) {
    }
  }
  var BACK = { 10009: 1, 461: 1 };
  var MEDIA = {
    10252: "Space",
    415: "Space",
    19: "Space",
    // Play/Pause
    427: "ArrowUp",
    428: "ArrowDown",
    33: "ArrowUp",
    34: "ArrowDown"
    // Canal +/-
  };
  if (isTizen) {
    try {
      var want = ["MediaPlayPause", "MediaPlay", "MediaPause", "MediaStop", "ChannelUp", "ChannelDown"];
      want.forEach(function(k) {
        try {
          window.tizen.tvinputdevice.registerKey(k);
        } catch (e) {
        }
      });
    } catch (e) {
    }
  }
  function key(type, code, key2) {
    var ev = new KeyboardEvent(type, { key: key2, code, bubbles: true, cancelable: true });
    (document.activeElement || document.body).dispatchEvent(ev);
    return ev;
  }
  function handleBack() {
    if (key("keydown", "", "GoBack").defaultPrevented) return;
    var pin = document.querySelector(".mg-pin:not([hidden])");
    if (pin) {
      var c = pin.querySelector(".mg-pin-cancel");
      if (c) c.click();
      return;
    }
    if (window.mgHandleBack && window.mgHandleBack()) return;
    exitApp();
  }
  document.addEventListener("keydown", function(e) {
    if (!e.isTrusted) return;
    if (BACK[e.keyCode]) {
      var t = e.target;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA") && isTizen) {
        t.blur();
        e.preventDefault();
        return;
      }
      e.preventDefault();
      e.stopPropagation();
      handleBack();
      return;
    }
    var code = MEDIA[e.keyCode];
    if (code) {
      e.preventDefault();
      e.stopPropagation();
      var ev = new KeyboardEvent("keydown", { key: code === "Space" ? " " : code, code, bubbles: true, cancelable: true });
      window.dispatchEvent(ev);
    }
  }, true);
  function isUhd(model) {
    var m = String(model || "").toUpperCase();
    if (!m) return true;
    if (isTizen) return /^(QN|Q\d|LS)/.test(m) || /^[A-Z]{2}\d{2}[A-Z]U/.test(m) || /^(UN|UE|UA|HG)\d{2}(KS|JS|HU|JU)/.test(m);
    return /(UHD|OLED|NANO|QNED|UQ|UR|UT|UN|UP|UM|UK|SK|SM)/.test(m);
  }
  window.MGTV = { platform, identity, exit: exitApp, isUhd };
  var TM = /(image\.tmdb\.org\/t\/p\/)(w\d+|original)(_and_h\d+_bestv2)?\//;
  try {
    var d = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, "src");
    Object.defineProperty(HTMLImageElement.prototype, "src", {
      configurable: true,
      enumerable: d.enumerable,
      get: d.get,
      set: function(v) {
        d.set.call(this, typeof v === "string" ? v.replace(TM, "$1w185/") : v);
      }
    });
  } catch (e) {
  }
  try {
    var b = Object.getOwnPropertyDescriptor(CSSStyleDeclaration.prototype, "backgroundImage");
    if (b && b.set) Object.defineProperty(CSSStyleDeclaration.prototype, "backgroundImage", {
      configurable: true,
      enumerable: b.enumerable,
      get: b.get,
      set: function(v) {
        b.set.call(this, typeof v === "string" ? v.replace(TM, "$1w780/") : v);
      }
    });
  } catch (e) {
  }
})();
