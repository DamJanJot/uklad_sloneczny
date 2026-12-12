"use strict";
const MINUTE = 60000,
  DAY = 1440;
const earliest = Date.UTC(1900, 0, 1) / MINUTE,
  latest = Date.UTC(2150, 0, 1) / MINUTE - 1;
const slider = $("#scrub"),
  dateField = $("#date");
let cursor,
  anchor,
  playback = 0,
  frame = 0,
  lastTick = 0,
  refreshAt = 0;
const iso = (t) => new Date(t * MINUTE).toISOString().slice(0, 16);
const pad = (n) => String(n).padStart(2, "0");
function displayTime(t, short = false) {
  const d = new Date(t * MINUTE);
  const date = pad(d.getUTCDate()) + "." + pad(d.getUTCMonth() + 1) + "." + d.getUTCFullYear();
  return short ? date : date + " · " + pad(d.getUTCHours()) + ":" + pad(d.getUTCMinutes()) + " UTC";
}
function currentMoment() {
  return iso(Math.floor(Date.now() / MINUTE));
}
function message(text, error = false) {
  $("#toast").textContent = text;
  $("#toast").hidden = false;
  $("#toast").classList.toggle("error", error);
}
function setLive(value) {
  live = value;
  $("#now").classList.toggle("active", value);
  $("#now").textContent = value ? "● Obecny układ" : "Wróć do teraz";
}
function controls() {
  const disabled = !data || !!pendingMoment;
  slider.disabled = $("#span").disabled = $("#rate").disabled = disabled;
  $("#backward").disabled = disabled || cursor <= earliest;
  $("#forward").disabled = disabled || cursor >= latest;
  $("#backward").setAttribute("aria-pressed", String(playback < 0));
  $("#forward").setAttribute("aria-pressed", String(playback > 0));
  $("#pause").disabled = !playback;
}
const spanPicker = $("#span"),
  ratePicker = $("#rate");
const isLong = () => spanPicker.value.endsWith("y");
let activeSpan = spanPicker.value,
  activeRate = ratePicker.value;
function shiftYears(t, delta) {
  const date = new Date(t * MINUTE);
  const month = date.getUTCMonth();
  date.setUTCFullYear(date.getUTCFullYear() + delta);
  // A leap-day anniversary falls on February 28 in a non-leap year.
  if (date.getUTCMonth() !== month) date.setUTCDate(0);
  return date.getTime() / MINUTE;
}
function setBounds(t) {
  anchor = t;
  const n = parseInt(spanPicker.value, 10);
  slider.min = Math.max(isLong() ? shiftYears(t, -n) : t - n * DAY, earliest, data.start);
  slider.max = Math.min(isLong() ? shiftYears(t, n) : t + n * DAY, latest, data.end);
  $("#from").textContent = displayTime(+slider.min, true);
  $("#to").textContent = displayTime(+slider.max, true);
}
function stop() {
  cancelAnimationFrame(frame);
  playback = 0;
  controls();
}
// The century file stores six doubles per sample, grouped by planet.
let centuryData;
function getCenturies() {
  if (centuryData) return centuryData;
  const bytes = Uint8Array.fromBase64
    ? Uint8Array.fromBase64(window.ORBITA_BASE64)
    : Uint8Array.from(atob(window.ORBITA_BASE64), (c) => c.charCodeAt(0));
  const file = new Float64Array(bytes.buffer);
  delete window.ORBITA_BASE64;
  const [jd, step, count] = file;
  const start = (jd - 2440587.5) * DAY,
    end = start + step * (count - 1) * DAY;
  if (
    start !== earliest ||
    step !== 3 ||
    !Number.isInteger(count) ||
    end < latest ||
    file.length !== 3 + 8 * 6 * count
  )
    throw Error("Niekompletne dane wieloletnie.");
  const planets = names.map((name, i) => ({
    name,
    count,
    inner: i < 4,
    values: file.subarray(3 + i * 6 * count, 3 + (i + 1) * 6 * count),
    provenance: ["NASA/JPL Horizons", "DE441", "Ekliptyka J2000"],
  }));
  centuryData = { start, end, stepHours: step * 24, planets };
  return centuryData;
}
// Four-node Hermite basis. The wider stencil resolves the high curvature
// of the fast inner orbits between three-day samples. Differentiate the
// very same polynomial to get a consistent velocity in AU/day.
function innerSample(nodes, u, step, jd) {
  const result = [jd, 0, 0, 0, 0, 0, 0];
  for (let i = 0; i < 4; i++) {
    let l = 1,
      dl = 0,
      slope = 0;
    for (let j = 0; j < 4; j++) {
      if (i === j) continue;
      const factor = (u - j) / (i - j);
      dl = dl * factor + l / (i - j);
      l *= factor;
      slope += 1 / (i - j);
    }
    for (let k = 1; k <= 3; k++) {
      const x = nodes[i][k],
        v = step * nodes[i][k + 3] - 2 * slope * x;
      const term = x + (u - i) * v;
      result[k] += l * l * term;
      result[k + 3] += (2 * l * dl * term + l * l * v) / step;
    }
  }
  return result;
}
function sample(planet, t) {
  const step = data.stepHours / 24;
  const f = (t - data.start) / (DAY * step);
  const j = Math.min(Math.floor(f), (planet.count ?? planet.rows.length) - 2);
  const u = f - j;
  const vector = (i) =>
    planet.values
      ? [2440587.5 + data.start / DAY + i * step, ...planet.values.subarray(6 * i, 6 * i + 6)]
      : planet.rows[i];
  if (planet.inner) {
    const start = Math.max(0, Math.min(j - 1, planet.count - 4));
    return innerSample(
      [0, 1, 2, 3].map((i) => vector(start + i)),
      f - start,
      step,
      2440587.5 + t / DAY,
    );
  }
  const a = vector(j),
    b = vector(j + 1);
  const row = [a[0] + u * step];
  for (let k = 1; k <= 3; k++) {
    const v = a[k + 3] * step,
      w = b[k + 3] * step,
      delta = b[k] - a[k];
    const c = 3 * delta - 2 * v - w,
      d = v + w - 2 * delta;
    row[k] = a[k] + u * (v + u * (c + u * d));
    row[k + 3] = (v + u * (2 * c + 3 * u * d)) / step;
  }
  return row;
}
function displayAt(t) {
  cursor = t;
  states = data.planets.map((p) => sample(p, t));
  paths = states.map(orbit);
  slider.value = t;
  slider.style.setProperty(
    "--progress",
    (100 * (t - slider.min)) / (slider.max - slider.min) + "%",
  );
  $("#clock").textContent = displayTime(t);
  slider.setAttribute("aria-valuetext", $("#clock").textContent);
  loadedMoment = iso(t);
  dateField.value = loadedMoment;
  $("#status").textContent =
    (live ? "Aktualizacja automatyczna" : playback ? "Odtwarzanie" : "Wybrana data") +
    " · " +
    loadedMoment.replace("T", " ") +
    " UTC";
  updateDetails();
  render();
  controls();
}
async function load(moment, automatic = false) {
  stop();
  const t = Date.parse(moment + "Z") / MINUTE,
    year = moment.slice(0, 4);
  const id = ++requestId;
  pendingMoment = moment;
  controls();
  message("Wczytuję oś czasu…");
  try {
    let result = isLong() ? null : dataCache.get(year);
    if (!isLong() && !result && window.ORBITA_API) {
      try {
        const response = await fetch("api/timeline?date=" + moment.slice(0, 10), {
          signal: AbortSignal.timeout(45000),
        });
        if (response.ok) {
          result = prepareFine(await response.json());
          dataCache.set(year, result);
          if (dataCache.size > 4) dataCache.delete(dataCache.keys().next().value);
        }
      } catch {
        // The full 250-year local table is always available without the API.
        result = null;
      }
    }
    if (!result) result = getCenturies();
    if (id !== requestId) return;
    data = result;
    setLive(automatic);
    pendingMoment = "";
    activeSpan = spanPicker.value;
    activeRate = ratePicker.value;
    $("#toast").hidden = true;
    $("#provenance").textContent =
      "Źródło dla Ziemi · " +
      data.planets[2].provenance.join(" · ") +
      " · Próbki co " +
      data.stepHours +
      " h";
    if (live) refreshAt = Date.now() + Number($("#interval").value) * 3600000;
    setBounds(t);
    displayAt(t);
  } catch (error) {
    if (id !== requestId) return;
    spanPicker.value = activeSpan;
    ratePicker.value = activeRate;
    nextRetry = Date.now() + 60000;
    message("Brakuje danych planet. Rozpakuj cały folder projektu i otwórz index.html.", true);
    if (loadedMoment) dateField.value = loadedMoment;
    $("#status").textContent = loadedMoment
      ? "Ostatni widok · " + loadedMoment.replace("T", " ") + " UTC"
      : "Brak danych JPL";
  } finally {
    if (id === requestId) {
      pendingMoment = "";
      controls();
    }
  }
}
function seek() {
  stop();
  setLive(false);
  $("#toast").hidden = true;
  displayAt(+slider.value);
}
slider.oninput = seek;
slider.onpointerdown = () => {
  if (playback) {
    stop();
    displayAt(cursor);
  }
};
function changeWindow() {
  stop();
  if (
    isLong() !== activeSpan.endsWith("y") ||
    (!isLong() &&
      (cursor - Number(spanPicker.value) * DAY < data.start ||
        cursor + Number(spanPicker.value) * DAY > data.end))
  ) {
    return load(iso(cursor), live);
  }
  activeSpan = spanPicker.value;
  activeRate = ratePicker.value;
  setBounds(cursor);
  displayAt(cursor);
}
spanPicker.onchange = () => {
  if (spanPicker.value === "100y") ratePicker.value = "1826.2125";
  else if (spanPicker.value === "10y") ratePicker.value = "365.2425";
  else if (+ratePicker.value > 30) ratePicker.value = "5";
  changeWindow();
};
ratePicker.onchange = async () => {
  if (+ratePicker.value > 30 && !isLong()) {
    const direction = playback;
    spanPicker.value = +ratePicker.value > 366 ? "100y" : "10y";
    await changeWindow();
    if (direction && !pendingMoment && isLong() && !playback) play(direction);
  } else activeRate = ratePicker.value;
};
let exactTime = 0;
function tick(now) {
  if (!playback) return;
  const elapsed = Math.min(250, now - lastTick);
  if (elapsed >= 1000 / 30) {
    lastTick = now;
    exactTime += (elapsed / 1000) * Number($("#rate").value) * DAY * playback;
    const next = Math.min(+slider.max, Math.max(+slider.min, Math.round(exactTime)));
    if ((playback > 0 && next >= +slider.max) || (playback < 0 && next <= +slider.min)) stop();
    if (next !== cursor || !playback) displayAt(next);
  }
  if (playback) frame = requestAnimationFrame(tick);
}
function play(direction) {
  stop();
  setLive(false);
  $("#toast").hidden = true;
  if ((direction > 0 && cursor >= +slider.max) || (direction < 0 && cursor <= +slider.min)) {
    // Continue beyond the current window without jumping back in time.
    if ((direction > 0 && cursor >= data.end) || (direction < 0 && cursor <= data.start)) {
      load(iso(cursor)).then(() => {
        if (!pendingMoment && cursor > data.start && cursor < data.end) play(direction);
      });
      return;
    }
    setBounds(cursor);
  }
  playback = direction;
  exactTime = cursor;
  lastTick = performance.now();
  displayAt(cursor);
  frame = requestAnimationFrame(tick);
}
$("#backward").onclick = () => play(-1);
$("#forward").onclick = () => play(1);
$("#pause").onclick = () => {
  stop();
  displayAt(cursor);
};
dateField.onfocus = () => {
  if (playback) {
    stop();
    displayAt(cursor);
  }
};
dateField.onchange = () => {
  if (!dateField.checkValidity() || !dateField.value) {
    message("Wybierz datę z lat 1900–2149.", true);
    return;
  }
  load(dateField.value);
};
$("#now").onclick = () => load(currentMoment(), true);
$("#interval").onchange = () => {
  if (live) load(currentMoment(), true);
};
function autoRefresh() {
  if (live && !pendingMoment && Date.now() >= Math.max(refreshAt, nextRetry))
    load(currentMoment(), true);
}
setInterval(autoRefresh, 30000);
document.addEventListener("visibilitychange", () => {
  if (document.hidden && playback) {
    stop();
    displayAt(cursor);
  }
  if (!document.hidden) autoRefresh();
});
controls();
