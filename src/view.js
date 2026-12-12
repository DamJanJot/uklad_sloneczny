"use strict";
function updateDetails() {
  let i = selected;
  showParameters(i);
  $("#planet-name").textContent = names[i];
  $("#type").textContent =
    (i < 4 ? "PLANETA SKALISTA" : i < 6 ? "GAZOWY OLBRZYM" : "LODOWY OLBRZYM") +
    " · " +
    String(i + 1).padStart(2, "0");
  $("#description").textContent = descriptions[i];
  document.querySelectorAll("#planet-list button").forEach((el, j) => {
    el.classList.toggle("active", i === j);
    el.setAttribute("aria-pressed", String(i === j));
  });
  if (!states.length) return;
  let s = states[i],
    fmt = (x, n) =>
      x.toLocaleString("pl-PL", { minimumFractionDigits: n, maximumFractionDigits: n });
  $("#distance").textContent = fmt(norm(s.slice(1, 4)), 3) + " au";
  $("#speed").textContent = fmt((norm(s.slice(4, 7)) * 149597870.7) / 86400, 2) + " km/s";
  $("#height").textContent = fmt(s[3], 4) + " au";
}
names.forEach((name, i) => {
  let b = document.createElement("button");
  b.innerHTML = '<i style="--color:' + colors[i] + '"></i>' + name;
  b.onclick = () => {
    selected = i;
    updateDetails();
    render();
  };
  $("#planet-list").append(b);
});
updateDetails();
function resize() {
  W = innerWidth;
  H = innerHeight;
  measureDock();
  dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  let seed = 38;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  stars = Array.from({ length: Math.floor((W * H) / 7000) }, () => [
    rand() * W,
    rand() * H,
    rand() * 0.65 + 0.25,
    rand() * 0.24 + 0.05,
  ]);
  render();
}
let following = false,
  offsetX = 0,
  offsetY = 0;
function follow(on) {
  following = on;
  $("#follow").setAttribute("aria-pressed", String(on));
  $("#follow").textContent = on ? "Przestań śledzić" : "Śledź";
}
$("#follow").onclick = () => {
  follow(!following);
  render();
};
function zoomLimit() {
  return physical ? 128 : 8;
}
function updatePresets() {
  const picker = $("#zoom-presets");
  picker.replaceChildren();
  for (const n of [0.5, 1, 2, 4, 8, 16, 32, 64, 128]) {
    if (n <= zoomLimit()) picker.add(new Option(n.toLocaleString("pl-PL") + "×", n));
  }
}
function setZoom(next) {
  zoom = Math.min(zoomLimit(), Math.max(0.35, next));
  render();
}
function updateZoom() {
  const value = zoom.toLocaleString("pl-PL", { maximumFractionDigits: zoom < 1 ? 2 : 1 }) + "×";
  $("#zoom-value").textContent = value;
  $("#zoom-presets").value = String(zoom);
  $("#zoom-in").disabled = zoom >= zoomLimit();
  $("#zoom-out").disabled = zoom <= 0.35;
}
$("#zoom-presets").onchange = (e) => setZoom(Number(e.target.value));
updatePresets();
function project(v) {
  let r = norm(v),
    f = r ? (physical ? r : Math.pow(r, 0.48)) / r : 0;
  let x = v[0] * f,
    y = v[1] * f,
    z = v[2] * f;
  let xx = x * Math.cos(angle) - y * Math.sin(angle),
    yy = x * Math.sin(angle) + y * Math.cos(angle);
  const mobile = W < 721,
    clean = dock === 0;
  const top = clean ? 0 : mobile ? 74 : 77;
  const bottom = H - dock - (clean ? 0 : mobile ? H * 0.22 + 10 : 10);
  const cy = (top + bottom) / 2;
  const radius =
    Math.min(mobile ? W * 0.37 : (W - 340) * 0.46, Math.max(50, (bottom - top) * 0.47)) * zoom;
  const k = radius / (physical ? 31 : Math.pow(31, 0.48));
  return [
    (clean ? W * 0.5 : mobile ? W * 0.44 : W * 0.61) + offsetX + xx * k,
    cy + offsetY - (yy * Math.cos(tilt) - z * Math.sin(tilt)) * k,
  ];
}
function glow(x, y, r, color) {
  let g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, "transparent");
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
}
function render() {
  updateZoom();
  offsetX = offsetY = 0;
  if (following && states.length) {
    const center = project([0, 0, 0]),
      target = project(states[selected].slice(1, 4));
    offsetX = center[0] - target[0];
    offsetY = center[1] - target[1];
  }
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = "#080b0f";
  ctx.fillRect(0, 0, W, H);
  for (let [x, y, r, a] of stars) {
    ctx.fillStyle = "rgba(190,207,225," + a + ")";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  let sun = project([0, 0, 0]);
  glow(sun[0], sun[1], Math.min(W, H) * 0.55, "#30445b0b");
  if (!states.length) return;
  paths.forEach((path, i) => {
    ctx.beginPath();
    path.forEach((p, j) => {
      let q = project(p);
      j ? ctx.lineTo(...q) : ctx.moveTo(...q);
    });
    ctx.closePath();
    ctx.strokeStyle = i === selected ? colors[i] + "65" : "#91a7bd25";
    ctx.lineWidth = i === selected ? 1.1 : 0.7;
    ctx.stroke();
  });
  glow(...sun, 85, "#dca45616");
  glow(...sun, 32, "#ffb85e28");
  let g = ctx.createRadialGradient(sun[0] - 2, sun[1] - 2, 0, ...sun, 9);
  g.addColorStop(0, "#fff9df");
  g.addColorStop(0.6, "#ffe2a2");
  g.addColorStop(1, "#e7a443");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(...sun, 9, 0, Math.PI * 2);
  ctx.fill();
  if (showLabels && sun[0] >= 0 && sun[0] <= W && sun[1] >= 0 && sun[1] <= H) {
    ctx.fillStyle = "#b8a78c";
    ctx.font = "10px system-ui";
    ctx.fillText("Słońce", sun[0] + 15, sun[1] + 4);
  }
  points = states.map((s, i) => ({ i, p: project(s.slice(1, 4)) }));
  points.forEach(({ i, p }) => {
    let [x, y] = p,
      r = sizes[i] * (W < 721 ? 0.83 : 1);
    if (i === selected) {
      glow(x, y, 40, colors[i] + "13");
      ctx.strokeStyle = colors[i] + "90";
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.arc(x, y, r + 6, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (i === 5) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(-0.4);
      ctx.strokeStyle = "#c9b58e65";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.9, r * 0.58, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    let dx = sun[0] - x,
      dy = sun[1] - y,
      d = Math.hypot(dx, dy) || 1;
    let shading = ctx.createRadialGradient(
      x + (dx / d) * r * 0.55,
      y + (dy / d) * r * 0.55,
      0,
      x + (dx / d) * r * 0.15,
      y + (dy / d) * r * 0.15,
      r * 1.2,
    );
    shading.addColorStop(0, colors[i]);
    shading.addColorStop(0.5, colors[i]);
    shading.addColorStop(1, "#141a23");
    ctx.fillStyle = shading;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    if (i === 4 || i === 5) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.clip();
      ctx.strokeStyle = "#533d322a";
      ctx.lineWidth = 2;
      for (let j = -2; j < 3; j++) {
        ctx.beginPath();
        ctx.ellipse(x, y + j * r * 0.3, r * 1.2, r * 0.18, 0, 0, Math.PI);
        ctx.stroke();
      }
      ctx.restore();
    }
    if (i === 2) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = "#5e948a88";
      ctx.beginPath();
      ctx.ellipse(x - 1, y - 2, 2, 4, -0.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  });
  if (showLabels) drawNames(sun);
}

function drawNames([sx, sy]) {
  const reserved = [[sx - 12, sy - 13, sx + 53, sy + 13]];
  const edge = W < 721 ? W - 54 : W - 8;
  for (const {
    p: [x, y],
    i,
  } of points) {
    const radius = sizes[i] + (i === selected ? 7 : 2);
    const half = i === 5 ? 23 : radius;
    reserved.push([x - half, y - radius, x + half, y + radius]);
  }
  ctx.save();
  ctx.font = "11px system-ui";
  ctx.lineWidth = 0.6;
  const offsets = [0, -16, 16, -32, 32, -48, 48, -64, 64];
  for (const {
    i,
    p: [x, y],
  } of [...points].sort((a, b) => (b.i === selected) - (a.i === selected))) {
    if (x < 0 || y < 0 || x > W || y > H - dock) continue;
    const width = ctx.measureText(names[i]).width;
    const gap = (i === 5 ? 23 : sizes[i]) + 10;
    let found = false;
    for (const dy of offsets) {
      for (const side of [1, -1]) {
        const left = side > 0 ? x + gap : x - gap - width;
        const top = y + dy - 7;
        const right = left + width,
          bottom = top + 14;
        if (left < 6 || right > edge || top < 4 || bottom > H - dock - 3) continue;
        if (
          reserved.some(
            ([a, b, c, d]) => left < c + 3 && right > a - 3 && top < d + 2 && bottom > b - 2,
          )
        )
          continue;
        reserved.push([left, top, right, bottom]);
        if (dy) {
          const angle = Math.atan2(dy, side * (gap - 3));
          ctx.strokeStyle = "#8d9ba982";
          ctx.beginPath();
          ctx.moveTo(x + (sizes[i] + 3) * Math.cos(angle), y + (sizes[i] + 3) * Math.sin(angle));
          ctx.lineTo(x + side * (gap - 3), y + dy);
          ctx.stroke();
        }
        ctx.fillStyle = i === selected ? "#e1edf6" : "#9daebb";
        ctx.fillText(names[i], left, y + dy + 4);
        found = true;
        break;
      }
      if (found) break;
    }
  }
  ctx.restore();
}
