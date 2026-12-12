"use strict";
const $ = (s) => document.querySelector(s),
  canvas = $("#space"),
  ctx = canvas.getContext("2d");
const colors = [
  "#aa9c88",
  "#dbbd8d",
  "#77b6c4",
  "#cf8868",
  "#d4ad8c",
  "#d6c29a",
  "#96c7c8",
  "#6b94cc",
];
const sizes = [3.5, 5.5, 6, 4.5, 13, 11, 8, 7.5];
const descriptions = [
  "The smallest planet. It orbits the Sun in about 88 days.",
  "A world hidden beneath a dense atmosphere and bright clouds.",
  "Our home. The third planet from the Sun, with oceans on its surface.",
  "A rocky world with rust-red deserts and polar ice caps.",
  "The largest planet. A gas giant with a turbulent atmosphere.",
  "A gas giant surrounded by an extensive ring system.",
  "An ice giant whose rotation axis lies almost in its orbital plane.",
  "The most distant of the eight planets. One orbit takes about 165 years.",
];
const names = ["Mercury", "Venus", "Earth", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune"];
// NASA/JPL Planetary Physical Parameters: equatorial radius (km),
// signed sidereal rotation period (days), orbital period (Julian years).
const parameters = [
  [2440.53, 58.6462, 0.2408467],
  [6051.8, -243.018, 0.61519726],
  [6378.1366, 0.99726968, 1.0000174],
  [3396.19, 1.02595676, 1.8808476],
  [71492, 0.41354, 11.862615],
  [60268, 0.44401, 29.447498],
  [25559, -0.71833, 84.016846],
  [24764, 0.67125, 164.79132],
];
function showParameters(i) {
  const [radius, period, years] = parameters[i];
  const minutes = Math.round(Math.abs(period) * 1440);
  const formatNumber = (x, n) => x.toLocaleString("en-GB", { maximumFractionDigits: n });
  $("#spin").textContent =
    minutes >= 2880
      ? formatNumber(Math.abs(period), 2) + " days"
      : Math.floor(minutes / 60) + " h " + (minutes % 60) + " min";
  $("#direction").textContent = period < 0 ? "Retrograde" : "Prograde";
  $("#direction").title =
    period < 0 ? "Opposite to the direction of orbit around the Sun" : "In the same direction as the orbit around the Sun";
  $("#equator-speed").textContent =
    formatNumber((2 * Math.PI * radius) / (Math.abs(period) * 24), 0) + " km/h";
  $("#year").textContent = i < 4 ? formatNumber(years * 365.25, 2) + " days" : formatNumber(years, 2) + " years";
  $("#diameter").textContent = formatNumber(2 * radius, 0) + " km";
}
const massRatios = [
  1.6601e-7, 2.4478e-6, 3.0035e-6, 3.2272e-7, 0.00095479, 0.00028589, 0.00004366, 0.00005151,
];
let W = 0,
  H = 0,
  dpr = 1,
  data = null,
  states = [],
  paths = [],
  selected = 2,
  physical = false,
  showLabels = true,
  zoom = 1,
  angle = -0.18,
  tilt = 0.12,
  live = true,
  loadedMoment = "",
  requestId = 0,
  pendingMoment = "",
  nextRetry = 0,
  points = [],
  drag = null,
  moved = false,
  stars = [];
function prepareFine(block) {
  if (block.planets?.length !== 8 || block.stepHours !== 12) throw Error("Incomplete JPL data.");
  block.start = Date.parse(block.date + "T00:00Z") / 60000;
  block.end = block.start + (block.planets[0].rows.length - 1) * block.stepHours * 60;
  return block;
}
const dataCache = new Map([["2026", prepareFine(window.ORBITA_FINE)]]);
delete window.ORBITA_FINE;
const norm = (v) => Math.hypot(...v),
  dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0),
  cross = (a, b) => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ],
  mul = (v, s) => v.map((x) => x * s),
  sub = (a, b) => a.map((v, i) => v - b[i]);
function orbit(s, i) {
  const r = s.slice(1, 4),
    v = s.slice(4, 7),
    mu = 0.0002959122082855911 * (1 + massRatios[i]),
    h = cross(r, v),
    evec = sub(mul(cross(v, h), 1 / mu), mul(r, 1 / norm(r))),
    e = norm(evec),
    u = mul(evec, 1 / e),
    n = mul(h, 1 / norm(h)),
    q = cross(n, u),
    p = dot(h, h) / mu;
  return Array.from({ length: 361 }, (_, j) => {
    let f = (j * Math.PI) / 180,
      rr = p / (1 + e * Math.cos(f));
    return u.map((x, k) => rr * (x * Math.cos(f) + q[k] * Math.sin(f)));
  });
}
