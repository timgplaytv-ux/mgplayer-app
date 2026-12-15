(function() {
  var h = document.documentElement, c = [];
  try {
    if (!(window.CSS && CSS.supports && CSS.supports("aspect-ratio", "1 / 1"))) c.push("mg-no-ar");
  } catch (e) {
    c.push("mg-no-ar");
  }
  try {
    var d = document.createElement("div");
    d.style.cssText = "display:flex;flex-direction:column;row-gap:1px;position:absolute;visibility:hidden";
    d.appendChild(document.createElement("div"));
    d.appendChild(document.createElement("div"));
    h.appendChild(d);
    if (d.scrollHeight !== 1) c.push("mg-no-fgap");
    h.removeChild(d);
  } catch (e) {
    c.push("mg-no-fgap");
  }
  if (c.length) h.className += (h.className ? " " : "") + c.join(" ");
})();
