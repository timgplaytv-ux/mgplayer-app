(function() {
  var ua = navigator.userAgent || "";
  var isTvOs = typeof window.tizen !== "undefined" || /web0s|webos|tizen/i.test(ua);
  var touch = (navigator.maxTouchPoints || 0) > 0 || "ontouchstart" in window;
  var tv = isTvOs || !touch;
  try {
    var f = localStorage.getItem("mg_mode");
    if (f === "tv" || f === "phone") tv = f === "tv";
  } catch (e) {
  }
  window.MG_TVMODE = tv;
  // Modo leve (box fraca): escolha manual em Minha conta (mg_lite) ou o que o app
  // mediu no aparelho na abertura anterior (mg_lite_auto). Na 1a abertura, um palpite.
  var lite = false;
  try {
    var lp = localStorage.getItem("mg_lite"), la = localStorage.getItem("mg_lite_auto");
    if (lp === "1" || lp === "0") lite = lp === "1";
    else if (la === "1" || la === "0") lite = la === "1";
    else lite = (navigator.deviceMemory || 4) <= 1 || (navigator.hardwareConcurrency || 4) <= 2;
  } catch (e) {
  }
  window.MG_LITE = lite;
  var h = document.documentElement;
  h.className += (h.className ? " " : "") + (tv ? "mg-tvmode" : "mg-phone") + (lite ? " mg-lite" : "");
  if (tv && !isTvOs) {
    var m = document.querySelector('meta[name="viewport"]');
    if (m) m.setAttribute("content", "width=1920, user-scalable=no");
  }
})();
