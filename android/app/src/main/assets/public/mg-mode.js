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
  var h = document.documentElement;
  h.className += (h.className ? " " : "") + (tv ? "mg-tvmode" : "mg-phone");
  if (tv && !isTvOs) {
    var m = document.querySelector('meta[name="viewport"]');
    if (m) m.setAttribute("content", "width=1920, user-scalable=no");
  }
})();
