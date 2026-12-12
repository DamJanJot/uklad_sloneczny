"use strict";
$("#readable").onclick = () => setScale(false);
$("#physical").onclick = () => setScale(true);
function setScale(value) {
  physical = value;
  zoom = 1;
  follow(false);
  updatePresets();
  for (let [id, on] of [
    ["readable", !value],
    ["physical", value],
  ]) {
    $("#" + id).classList.toggle("active", on);
    $("#" + id).setAttribute("aria-pressed", String(on));
  }
  $("#scale-note").textContent = value
    ? "Rzeczywiste proporcje odległości · wielkości planet umowne"
    : "Odległości skompresowane · wielkości planet umowne";
  render();
}
$("#zoom-in").onclick = () => setZoom(zoom * 1.25);
$("#zoom-out").onclick = () => setZoom(zoom / 1.25);
$("#reset").onclick = () => {
  follow(false);
  zoom = 1;
  angle = 0;
  tilt = 0;
  render();
};
$("#labels").onclick = () => {
  showLabels = !showLabels;
  $("#labels").setAttribute("aria-pressed", String(showLabels));
  render();
};
$("#clean").onclick = () => {
  let on = document.body.classList.toggle("clean");
  $("#clean").setAttribute("aria-pressed", String(on));
  measureDock();
  render();
};
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    document.body.classList.remove("clean");
    $("#clean").setAttribute("aria-pressed", "false");
    measureDock();
    render();
  }
});
$("#about").onclick = () => $("#info").showModal();
$("#close-info").onclick = () => $("#info").close();
canvas.addEventListener(
  "wheel",
  (e) => {
    e.preventDefault();
    setZoom(zoom * Math.exp(-e.deltaY * 0.001));
  },
  { passive: false },
);
canvas.addEventListener("pointerdown", (e) => {
  drag = { x: e.clientX, y: e.clientY, a: angle, t: tilt };
  moved = false;
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener("pointermove", (e) => {
  if (!drag) return;
  let dx = e.clientX - drag.x,
    dy = e.clientY - drag.y;
  if (Math.abs(dx) + Math.abs(dy) > 4) moved = true;
  angle = drag.a + dx * 0.004;
  tilt = Math.max(-1.25, Math.min(1.25, drag.t + dy * 0.004));
  render();
});
canvas.addEventListener("pointerup", (e) => {
  if (!moved) {
    let nearest = points
      .map((p) => ({ ...p, d: Math.hypot(p.p[0] - e.clientX, p.p[1] - e.clientY) }))
      .sort((a, b) => a.d - b.d)[0];
    if (nearest && nearest.d < 25) {
      selected = nearest.i;
      updateDetails();
      render();
    }
  }
  drag = null;
});
canvas.addEventListener("pointercancel", () => (drag = null));
let dock = 0;
function measureDock() {
  dock = document.body.classList.contains("clean")
    ? 0
    : H - $(".bottom").getBoundingClientRect().top;
  document.documentElement.style.setProperty("--dock", dock + "px");
}
new ResizeObserver(() => {
  measureDock();
  render();
}).observe($(".bottom"));
window.addEventListener("resize", resize);
resize();
load(currentMoment(), true);
