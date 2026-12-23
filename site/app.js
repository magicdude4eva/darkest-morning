"use strict";
{
const $ = (id) => document.getElementById(id);
const DAY = Sun.DAY, NOW = Date.now(), calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const MONTHS = "January February March April May June July August September October November December".split(" ");
const dm = (ms) => { const d = new Date(ms); return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`; };
const short = (ms) => { const d = new Date(ms); return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()].slice(0, 3)}`; };
const hm = (h, s) => { const t = Math.round(((h + 24) % 24) * (s ? 3600 : 60)), u = s ? t : t * 60, p = (v) => String(v).padStart(2, "0"); return `${p(Math.floor(u / 3600) % 24)}:${p(Math.floor(u / 60) % 60)}` + (s ? `:${p(u % 60)}` : ""); };
const len = (h) => { const m = Math.round(h * 60); return `${Math.floor(m / 60)} h ${m % 60} min`; };
const days = (n) => `${n} day${n === 1 ? "" : "s"}`;
const gap = (a, b) => Math.round((b.date - a.date) / DAY);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const t0 = new Date(NOW), today = Date.UTC(t0.getFullYear(), t0.getMonth(), t0.getDate()); // the viewer's own date

// ---------- state ----------
let place, W, drift = 1, sel = 0, first = 0, last = 0;

// ---------- sky ----------
const SKY = [[-14, 11, 26, 37], [-8, 20, 48, 66], [-4.5, 62, 96, 120], [-2, 196, 138, 138], [-0.8, 243, 168, 138], [1, 252, 214, 150], [4, 226, 236, 230], [9, 176, 215, 232], [20, 140, 196, 222]];
function sky(alt) {
  let i = 1; while (i < SKY.length - 1 && alt > SKY[i][0]) i++;
  const a = SKY[i - 1], b = SKY[i], t = clamp((alt - a[0]) / (b[0] - a[0]), 0, 1);
  return [1, 2, 3].map((k) => a[k] + (b[k] - a[k]) * t);
}
// Paint one block of sky: columns are days d0..d1, rows are clock hours h0..h1
const buf = document.createElement("canvas");
function paintSky(c, x, y, w, h, d0, d1, h0, h1) {
  const cols = Math.round((d1 - d0) * 2) + 1, rows = 110;
  buf.width = cols; buf.height = rows;
  const b = buf.getContext("2d"), img = b.createImageData(cols, rows), R = Math.PI / 180;
  const sl = Math.sin(place.lat * R), cl = Math.cos(place.lat * R);
  for (let i = 0; i < cols; i++) {
    const date = W.days[0].date + (d0 + i / 2) * DAY, s = Sun.sunAt(date + ((h0 + h1) / 2 - place.tz) * 3600000);
    const noon = W.days[0].base - drift * s.eot / 60, sd = sl * Math.sin(s.dec * R), cd = cl * Math.cos(s.dec * R);
    for (let j = 0; j < rows; j++) {
      const hour = h0 + (h1 - h0) * j / (rows - 1);
      const rgb = sky(Math.asin(sd + cd * Math.cos(15 * (hour - noon) * R)) / R), k = (j * cols + i) * 4;
      img.data[k] = rgb[0]; img.data[k + 1] = rgb[1]; img.data[k + 2] = rgb[2]; img.data[k + 3] = 255;
    }
  }
  b.putImageData(img, 0, 0);
  c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high";
  c.drawImage(buf, 0.5, 0.5, cols - 1, rows - 1, x, y, w, h);
}

// The chart: morning above, evening below, the middle of the day cut out. Used for the page and the picture.
let layout;
function drawCarpet(c, x, y, w, h, o) {
  const f = o.font, cut = f * 2.6, bh = (h - cut) / 2, D = W.days;
  const xs = (i) => x + (i - first) / (last - first) * w;
  const rise = D.slice(first, last + 1).map((d) => d.rise), set = D.slice(first, last + 1).map((d) => d.set);
  // both bands use the same number of hours, so slopes can be compared
  const span = Math.max(Math.max(...rise) - Math.min(...rise), Math.max(...set) - Math.min(...set)) + 1.0;
  const m0 = (Math.max(...rise) + Math.min(...rise)) / 2 - span * 0.56, e0 = (Math.max(...set) + Math.min(...set)) / 2 - span * 0.44;
  const ym = (t) => y + (t - m0) / span * bh, ye = (t) => y + bh + cut + (t - e0) / span * bh;
  paintSky(c, x, y, w, bh + 1, first, last, m0, m0 + span);
  paintSky(c, x, y + bh + cut - 1, w, bh + 1, first, last, e0, e0 + span);
  // the cut
  c.fillStyle = "#b0d7e8"; c.fillRect(x, y + bh, w, cut);
  const F = (size, bold) => `${bold ? 800 : 500} ${size}px Cantarell, "Segoe UI", system-ui, sans-serif`;
  c.textBaseline = "middle"; c.textAlign = "center"; c.fillStyle = "#10222e"; c.font = F(f);
  c.fillText(o.cutText || "daylight, cut short to fit", x + w / 2, y + bh + cut / 2);
  // sunrise and sunset lines
  c.lineWidth = o.lw * 2; c.strokeStyle = "#fff"; c.lineJoin = "round";
  for (const [k, fy] of [["rise", ym], ["set", ye]]) {
    c.beginPath(); for (let i = first; i <= last; i++) c.lineTo(xs(i), fy(D[i][k])); c.stroke();
  }
  // hour marks
  c.textAlign = "left"; c.font = F(f * 0.95);
  const step = span > 3 ? 1 : 0.5;
  for (const [a, fy, y0] of [[m0, ym, y], [e0, ye, y + bh + cut]]) {
    for (let t = Math.ceil(a / step) * step; t < a + span; t += step) {
      const yy = fy(t); if (yy < y0 + f || yy > y0 + bh - f) continue;
      if (Math.abs(yy - fy(W.days[first][a === m0 ? "rise" : "set"])) < f * 1.1) continue; // the line runs through it
      const near = a === m0 ? t < W.days[first].rise : t > W.days[first].set;
      c.fillStyle = near ? "#ffffffd0" : "#10222ed0";
      c.fillText(hm(t), x + f * 0.6, yy);
    }
  }
  if (o.sel !== undefined) {
    const X = xs(o.sel);
    c.fillStyle = "#fff"; c.fillRect(X - o.lw / 2, y, o.lw, h);
    for (const Y of [ym(D[o.sel].rise), ye(D[o.sel].set)]) { c.beginPath(); c.arc(X, Y, f * 0.36, 0, 7); c.fillStyle = "#fff"; c.fill(); }
  }
  // months
  c.textAlign = "left";
  for (let i = first; i <= last; i++) {
    const d = new Date(D[i].date); if (d.getUTCDate() !== 1) continue;
    c.fillStyle = "#ffffff50"; c.fillRect(xs(i), y, o.lw, bh); c.fillRect(xs(i), y + bh + cut, o.lw, bh);
    if (xs(i) < x + w - f * 6 && xs(i) > x + f * 3) { c.fillStyle = "#ffffffd0"; c.fillText(MONTHS[d.getUTCMonth()], xs(i) + f * 0.4, y + h - f); }
  }
  // the three dates
  const mark = (d, fy, k, title, above) => {
    const X = xs(D.indexOf(d)), Y = fy(d[k]);
    c.beginPath(); c.arc(X, Y, f * 0.5, 0, 7); c.fillStyle = "#ffd25e"; c.fill(); c.lineWidth = o.lw * 1.5; c.strokeStyle = "#10222e"; c.stroke();
    c.font = F(f * 1.12, true); const w1 = c.measureText(title).width; c.font = F(f * 1.12);
    const sub = `${short(d.date)}, ${hm(d[k])}`, half = Math.max(w1, c.measureText(sub).width) / 2 + 4;
    const tx = clamp(X, x + half + f * 4, x + w - half), ty = Y + (above ? -f * 3 : f * 1.9);
    c.textAlign = "center"; c.fillStyle = "#fff";
    c.font = F(f * 1.12, true); c.fillText(title, tx, ty); c.font = F(f * 1.12); c.fillText(sub, tx, ty + f * 1.35);
  };
  const sh = xs(D.indexOf(W.shortest));
  c.setLineDash([o.lw * 4, o.lw * 4]); c.strokeStyle = "#10222e"; c.lineWidth = o.lw * 1.5;
  c.beginPath(); c.moveTo(sh, ym(W.shortest.rise)); c.lineTo(sh, y + bh - f * 1.9); c.moveTo(sh, y + bh + cut); c.lineTo(sh, ye(W.shortest.set)); c.stroke(); c.setLineDash([]);
  c.textAlign = "center"; c.fillStyle = "#10222e"; c.font = F(f * 1.05, true);
  const lab = `Shortest day ${short(W.shortest.date)}`, lw = c.measureText(lab).width / 2 + 4;
  c.fillText(lab, clamp(sh, x + lw, x + w - lw), y + bh - f);
  mark(W.latestSunrise, ym, "rise", "Latest sunrise", true);
  mark(W.earliestSunset, ye, "set", "Earliest sunset", false);
}

function drawMain() {
  const cv = $("carpet"), r = cv.getBoundingClientRect(), k = Math.min(devicePixelRatio || 1, 2);
  if (!r.width) return;
  if (cv.width !== Math.round(r.width * k) || cv.height !== Math.round(r.height * k)) { cv.width = Math.round(r.width * k); cv.height = Math.round(r.height * k); }
  const c = cv.getContext("2d"); c.setTransform(k, 0, 0, k, 0, 0);
  layout = r; drawCarpet(c, 0, 0, r.width, r.height, { font: r.width < 560 ? 13 : 14.5, lw: 1.3, sel });
}

// ---------- words ----------
function words() {
  const { shortest: b, latestSunrise: z } = real, name = place.name; // dates in the text are always clock dates
  const n = gap(b, z), left = Math.round((z.date - today) / DAY), since = Math.round((today - b.date) / DAY);
  let s;
  if (left === 0) s = `Today is the darkest morning of this winter in ${name}. From tomorrow, sunrise gets earlier.`;
  else if (left > 0 && since > 0) s = `The shortest day was ${since === 1 ? "yesterday" : days(since) + " ago"}. But ${place.id ? "in" : "at"} ${name} the sun keeps rising later for another ${days(left)}, until ${dm(z.date)}.`;
  else if (left > 0) s = `${place.id ? "In" : "At"} ${name} the shortest day is ${dm(b.date)}. The sun keeps rising later until ${dm(z.date)}, ${days(n)} after that.`;
  else s = `${place.id ? "In" : "At"} ${name} the shortest day was ${dm(b.date)}. The sun kept rising later until ${dm(z.date)}, ${days(n)} after that.`;
  $("lede").textContent = s;
  $("cap").textContent = drift > 0.5
    ? `Each column is one day, coloured like the sky at that hour. The evenings turn first, ${days(gap(real.earliestSunset, b))} before the solstice; the mornings turn last, ${days(n)} after it.`
    : "On a sundial, noon is always when the sun is highest. The curves become symmetrical and all three dates meet at the solstice, give or take a day. The puzzle is in the clock.";
}
function readout() {
  const d = W.days[sel], p = W.days[sel + 1], secs = (v) => { const s = Math.round(v * 3600); return s === 0 ? "the same" : `${Math.abs(s)} s ${s > 0 ? "later" : "earlier"}`; };
  $("read").innerHTML = `<b>${dm(d.date)}${d.date === today ? ", today" : ""}</b><br>Sunrise ${hm(d.rise)}, sunset ${hm(d.set)}. The next day: ${secs(p.rise - d.rise)} and ${secs(p.set - d.set)}.`;
  $("date").setAttribute("aria-valuetext", `${dm(d.date)}, sunrise ${hm(d.rise)}, sunset ${hm(d.set)}`);
  tug();
}

// ---------- the two forces ----------
let real; // the same winter in clock time, whatever the toggle says
function forces(i) {
  const a = real.days[i], b = real.days[i + 1];
  return { noon: (b.noon - a.noon) * 3600, half: (b.length - a.length) * 1800, date: a.date };
}
function tug() {
  const f = forces(sel), net = f.noon - f.half, m = 1.1 * Math.max(Math.abs(f.noon), Math.abs(f.half), Math.abs(net), 30);
  const row = (name, v, cls) => {
    const r = Math.round(v), w = Math.abs(v) / m * 50;
    return `<div class="tug ${cls || ""}"><span>${name}</span><div><i style="width:${w}%;${v > 0 ? "left:50%" : `right:50%`}"></i></div><span>${r === 0 ? "no change" : Math.abs(r) + " s " + (r > 0 ? "later" : "earlier")}</span></div>`;
  };
  $("tug").innerHTML = `<h3>From ${dm(f.date)} to the next morning</h3>` + row("Noon slides", f.noon) + row(f.half >= 0 ? "Day grows" : "Day shrinks", -f.half) + row("Sunrise moves", net, "net");
  raceDot();
}
let race;
function drawRace() {
  const svg = $("race"), w = svg.clientWidth, h = svg.clientHeight; if (!w) return;
  svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
  const L = 44, R = 12, T = 26, B = 32, pts = []; for (let i = first; i <= last; i++) pts.push(forces(i));
  const m = Math.max(...pts.map((p) => Math.max(Math.abs(p.half), Math.abs(p.noon)))) * 1.12;
  const X = (i) => L + (i - first) / (last - first) * (w - L - R), Y = (v) => T + (m - v) / (2 * m) * (h - T - B);
  const path = (f) => pts.map((p, i) => `${i ? "L" : "M"}${X(first + i).toFixed(1)} ${Y(f(p)).toFixed(1)}`).join("");
  const back = pts.map((p, i) => [X(first + i), Y(-p.noon)]).reverse().map(([a, b]) => `L${a.toFixed(1)} ${b.toFixed(1)}`).join("");
  const step = m > 130 ? 60 : m > 65 ? 30 : m > 32 ? 15 : 10; let s = "";
  for (let v = -Math.floor(m / step) * step; v <= m; v += step) s += `<path d="M${L} ${Y(v)}H${w - R}" stroke="#fff" opacity="${v ? 0.18 : 0.7}"/><text x="${L - 8}" y="${Y(v) + 5}" text-anchor="end">${v > 0 ? "+" : ""}${v}</text>`;
  for (let i = first; i <= last; i++) if (new Date(real.days[i].date).getUTCDate() === 1 && X(i) < w - 50) s += `<text x="${X(i)}" y="${h - 8}">${MONTHS[new Date(real.days[i].date).getUTCMonth()].slice(0, 3)}</text><path d="M${X(i)} ${h - B}v8" stroke="#fff"/>`;
  s += `<path d="${path((p) => p.noon)}${back}Z" fill="#ffd25e" opacity=".3"/><path d="${path((p) => p.half)}" fill="none" stroke="#fff" stroke-width="3"/>`;
  const evs = [[real.earliestSunset, "Earliest sunset", "start", 1], [real.shortest, "Shortest day", "start", 1], [real.latestSunrise, "Latest sunrise", "end", -1]];
  for (const [d, t, anchor, side] of evs) {
    const i = real.days.indexOf(d), x = X(i), y = Y(forces(i).half);
    s += `<circle cx="${x}" cy="${y}" r="6" fill="#ffd25e" stroke="#10222e" stroke-width="1.5"/><text x="${x + side * 13}" y="${y + (side > 0 ? 18 : -8)}" text-anchor="${anchor}" font-weight="800">${t}</text>`;
  }
  s += `<text x="${L + 8}" y="${T - 10}">Seconds per day</text><g id="raceSel"></g>`;
  svg.innerHTML = s; race = { X, Y, T, b: h - B }; raceDot();
}
function raceDot() {
  if (!race || !$("raceSel")) return;
  $("raceSel").innerHTML = `<path d="M${race.X(sel)} ${race.T}V${race.b}" stroke="#fff" stroke-dasharray="3 4"/><circle cx="${race.X(sel)}" cy="${race.Y(forces(sel).half)}" r="4.500" fill="#fff"/>`;
}

// ---------- place ----------
function compute() { W = Sun.winter(year, place, { drift }); }
let year;
function setPlace(p, keep) {
  place = p; year = Sun.winterYear(today, p.lat);
  real = Sun.winter(year, p); W = drift === 1 ? real : Sun.winter(year, p, { drift });
  const ix = (d) => real.days.indexOf(d), a = ix(real.earliestSunset), z = ix(real.latestSunrise);
  const pad = Math.max(20, Math.round((z - a) * 0.35));
  first = Math.max(1, a - pad); last = Math.min(real.days.length - 2, z + pad);
  const t = Math.round((today - real.days[0].date) / DAY);
  sel = t >= first && t <= last ? t : ix(real.shortest) + 3;
  $("date").min = first; $("date").max = last; $("date").value = sel;
  $("slide").textContent = Math.round(forces(ix(real.shortest)).noon);
  words(); readout(); drawMain(); drawRace(); drawCard(); bench(); 
  $("glassLat").value = Math.round(p.lat); glassMark();
  if (!keep) try { history.replaceState(null, "", "#" + p.id); } catch (e) { /* sandboxed page */ }
}
$("place").innerHTML = PLACES.map((p) => `<option value="${p.id}">${p.name}</option>`).join("") + `<option value="custom">Somewhere else</option>`;
$("place").onchange = () => {
  const p = PLACES.find((q) => q.id === $("place").value);
  $("custom").hidden = !!p;
  if (p) setPlace(p); else { $("lat").value = place.lat; $("lon").value = place.lon; $("tz").value = place.tz; $("lat").focus(); }
};
$("custom").oninput = () => {
  const v = ["lat", "lon", "tz"].map((i) => $(i).valueAsNumber);
  if (v.every(Number.isFinite) && Math.abs(v[0]) <= 65 && Math.abs(v[1]) <= 180 && Math.abs(v[2]) <= 14) setPlace({ name: "your place", id: "", lat: v[0], lon: v[1], tz: v[2] }, true);
};
$("custom").onchange = () => { const e = $("lat"); if (Math.abs(e.valueAsNumber) > 65) { e.value = clamp(e.valueAsNumber, -65, 65); $("custom").oninput(); } };

// ---------- hero controls ----------
$("date").oninput = () => { sel = +$("date").value; readout(); drawMain(); };
const drag = (ev) => { sel = clamp(Math.round(first + (ev.clientX - layout.left) / layout.width * (last - first)), first, last); $("date").value = sel; readout(); drawMain(); };
$("carpet").onpointerdown = (ev) => { layout = $("carpet").getBoundingClientRect(); $("carpet").setPointerCapture(ev.pointerId); drag(ev); };
$("carpet").onpointermove = (ev) => { if (ev.buttons) drag(ev); };
let fade;
function setDrift(to) {
  $("clock").setAttribute("aria-pressed", to === 1); $("dial").setAttribute("aria-pressed", to === 0);
  cancelAnimationFrame(fade); const from = drift, start = performance.now(), ms = calm ? 0 : 1100;
  const tick = (now) => {
    const t = ms ? clamp((now - start) / ms, 0, 1) : 1, k = t * t * (3 - 2 * t);
    drift = from + (to - from) * k; compute(); drawMain();
    if (t < 1) fade = requestAnimationFrame(tick); else { words(); readout(); }
  };
  fade = requestAnimationFrame(tick);
}
$("clock").onclick = () => setDrift(1); $("dial").onclick = () => setDrift(0);

// ---------- the workbench ----------
const E0 = Sun.earth(Date.UTC(2026, 6, 1)), EARTH = { e: +E0.e.toFixed(4), tilt: +E0.tilt.toFixed(2), peri: (E0.peri + 360) % 360 };
const PRESETS = [["Earth", EARTH], ["Round orbit", { e: 0 }], ["Upright axis", { tilt: 0 }], ["Round and upright", { e: 0, tilt: 0 }], ["Mars", { e: 0.0934, tilt: 25.19, peri: 251 }], ["Egg-shaped", { e: 0.25 }], ["Tipped over", { tilt: 50 }]];
let planet = { ...EARTH }, phase = 355, ana = [], running = !calm;
const y0 = () => Date.UTC(2026, 0, 1), at = (d) => Sun.sunAt(y0() + d * DAY, planet);
$("presets").innerHTML = PRESETS.map((p, i) => `<button data-i="${i}">${p[0]}</button>`).join("");
$("presets").onclick = (ev) => { const b = ev.target.closest("button"); if (b) { planet = { ...EARTH, ...PRESETS[b.dataset.i][1] }; bench(); } };
for (const k of ["e", "tilt", "peri"]) $(k).oninput = () => { planet = { ...planet, [k]: +$(k).value }; bench(); };
const pol = (cx, cy, r, a) => [cx + r * Math.cos(a), cy - r * Math.sin(a)];

function bench() {
  for (const k of ["e", "tilt", "peri"]) $(k).value = planet[k];
  const same = (p) => ["e", "tilt", "peri"].every((k) => Math.abs({ ...EARTH, ...p }[k] - planet[k]) < 1e-6);
  [...$("presets").children].forEach((b, i) => b.setAttribute("aria-pressed", same(PRESETS[i][1])));
  $("eOut").textContent = planet.e < 0.0005 ? "none, a circle" : `${(planet.e * 100).toFixed(1)}% off centre`;
  $("tiltOut").textContent = `${planet.tilt.toFixed(1)}°`;
  const dist = Sun.wrap(planet.peri - Sun.earth(y0()).L); $("periOut").textContent = dm(y0() + ((dist + 360) % 360) / 360 * 365.25 * DAY);
  ana = []; for (let d = 0; d <= 365; d++) ana.push(at(d));
  // verdict for the chosen latitude
  const w = Sun.winter(year, place, { planet }), v = $("verdict"), eots = ana.map((a) => a.eot), swing = Math.max(...eots) - Math.min(...eots);
  const lat = `At the latitude of ${place.name}`;
  if (swing < 0.1 && planet.tilt < 0.1) v.textContent = "Clock and sundial agree for ever. There are no seasons, no shortest day and nothing to explain.";
  else if (planet.tilt < 0.1) v.textContent = `Without tilt there are no seasons and no shortest day. The sun still runs early or late by up to ${Math.round(Math.max(...eots.map(Math.abs)))} minutes, from the oval orbit alone.`;
  else if (w.polar) v.textContent = `${lat}, this planet has days when the sun never rises or never sets. The darkest morning is a whole season.`;
  else if (w.flat) v.textContent = `${lat}, every day is about the same length, so the drift of noon decides nearly everything.`;
  else {
    const b = gap(w.earliestSunset, w.shortest), n = gap(w.shortest, w.latestSunrise);
    const say = (k, a, z) => k === 0 ? "on the same day" : `${days(Math.abs(k))} ${k > 0 ? a : z}`;
    v.textContent = `${lat}, the darkest morning comes ${say(n, "after", "before")}${n ? " the shortest day" : " as the shortest day"}, and the earliest sunset ${b ? say(b, "before", "after") + " it" : "falls on that day too"}.` +
      (planet.e < 0.0005 ? " Tilt alone is enough to split them." : same(PRESETS[4][1]) ? " (Mars's orbit and tilt, with the year squeezed into 365 days.)" : "");
  }
  $("anaText").textContent = swing < 0.1 ? "At clock noon the sun is always in the same direction." : `At clock noon the sun is up to ${Math.max(...eots.map(Math.abs)).toFixed(0)} minutes ahead or behind. Traced over a year it draws this shape, the analemma.`;
  drawAna(); drawPhase();
}
let anaScale;
function drawAna() {
  const m = Math.max(20, ...ana.map((a) => Math.abs(a.eot) * 1.12)), dmax = Math.max(26, planet.tilt * 1.1);
  const X = (e) => 170 + e / m * 145, Y = (d) => 210 - d / dmax * 175; anaScale = { X, Y };
  let s = `<path d="M170 20V400M20 210H320" stroke="#fff" opacity=".35"/><g fill="#fff"><text x="164" y="34" text-anchor="end" fill="#fff" style="fill:#fff">higher</text><text x="164" y="404" text-anchor="end" style="fill:#fff">lower</text><text x="20" y="404" style="fill:#fff">sun late</text><text x="320" y="404" text-anchor="end" style="fill:#fff">sun early</text></g>`;
  s += `<path d="${ana.map((a, i) => `${i ? "L" : "M"}${X(a.eot).toFixed(1)} ${Y(a.dec).toFixed(1)}`).join("")}" fill="none" stroke="#f4c3b2" stroke-width="2.500"/>`;
  for (let k = 0; k < 12; k++) { const a = ana[Math.round((Date.UTC(2026, k, 1) - y0()) / DAY)]; s += `<circle cx="${X(a.eot)}" cy="${Y(a.dec)}" r="4" fill="#f4c3b2"/>`; }
  // dates of the current winter's extremes would crowd the figure, so only the ends are named
  $("ana").innerHTML = s + `<g id="anaDot"></g>`;
}
function drawPhase() {
  const s = at(phase), p = planet, a = 118;
  $("phase").value = phase; $("phaseOut").textContent = dm(y0() + Math.min(phase, 364) * DAY);
  // orbit from above: the Sun sits at a focus, dots are ten days apart. Closest approach is drawn on the right.
  const b = a * Math.sqrt(1 - p.e * p.e), fx = 170 + a * p.e, pt = (q) => pol(fx, 150, a * q.r, q.nu * Math.PI / 180);
  let o = `<ellipse cx="170" cy="150" rx="${a}" ry="${b}" fill="none" stroke="#221a26" opacity=".35"/>`;
  for (let d = 0; d < 365; d += 10) { const [x, y] = pt(ana[d]); o += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.500" fill="#221a26" opacity=".55"/>`; }
  const wedge = []; for (let k = -15; k <= 15; k += 3) wedge.push(pt(at(phase + k)).map((v) => v.toFixed(1)).join(" "));
  o += `<path d="M${fx} 150L${wedge.join("L")}Z" fill="#b3243f" opacity=".28"/>`;
  const [px, py] = pt(s);
  o += `<circle cx="170" cy="150" r="2.500" fill="none" stroke="#221a26"/><circle cx="${fx}" cy="150" r="13" fill="#ffd25e" stroke="#221a26" stroke-width="1.5"/><circle cx="${px}" cy="${py}" r="9" fill="#24506b" stroke="#fff" stroke-width="2"/>`;
  $("orbit").innerHTML = o;
  const speed = (Sun.wrap(at(phase + 0.5).nu - at(phase - 0.5).nu) * 365.25 / 360 - 1) * 100;
  $("orbitText").textContent = p.e < 0.0005 ? "On a round orbit the planet moves at one steady speed. This cause is switched off." :
    `Dots are ten days apart. Nearer the sun the planet runs faster: right now ${Math.abs(speed).toFixed(1)}% ${speed >= 0 ? "faster" : "slower"} than average. It then has to turn ${speed >= 0 ? "further" : "less far"} to face the sun again.`;
  // the sky as a globe, seen from slightly above
  const R = 125, v = 22 * Math.PI / 180, spin = -((s.ra) * Math.PI / 180) - 0.35, rad = Math.PI / 180;
  const pr = (ra, dec) => { const A = ra * rad + spin, D = dec * rad, x = Math.cos(D) * Math.sin(A), z = Math.cos(D) * Math.cos(A), y = Math.sin(D); return [170 + R * x, 150 - R * (y * Math.cos(v) - z * Math.sin(v)), z * Math.cos(v) + y * Math.sin(v)]; };
  const line = (pts, col, w) => { let f = "", bk = ""; for (let i = 1; i < pts.length; i++) { const A = pts[i - 1], B = pts[i], seg = `M${A[0].toFixed(1)} ${A[1].toFixed(1)}L${B[0].toFixed(1)} ${B[1].toFixed(1)}`; if (B[2] >= 0) f += seg; else bk += seg; } return `<path d="${bk}" stroke="${col}" stroke-width="${w}" opacity=".22" fill="none"/><path d="${f}" stroke="${col}" stroke-width="${w}" stroke-linecap="round" fill="none"/>`; };
  const range = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
  const ecl = (l) => pr(Math.atan2(Math.cos(p.tilt * rad) * Math.sin(l), Math.cos(l)) / rad, Math.asin(Math.sin(p.tilt * rad) * Math.sin(l)) / rad);
  let g = `<circle cx="170" cy="150" r="${R}" fill="#fff" opacity=".32"/>`;
  g += line(range(90, (t) => pr(t * 360, 0)), "#221a26", 1.5) + line(range(90, (t) => ecl(t * 2 * Math.PI)), "#b3243f", 2.5);
  g += line(range(12, (t) => pr(s.ra, s.dec * t)), "#221a26", 1.2) + line(range(12, (t) => pr(s.ra + s.eot / 4 * t, 0)), "#b3243f", 7);
  const S = pr(s.ra, s.dec), C = pr(s.ra + s.eot / 4, 0);
  g += `<circle cx="${C[0]}" cy="${C[1]}" r="7" fill="#24506b" stroke="#fff" stroke-width="2"/><circle cx="${S[0]}" cy="${S[1]}" r="10" fill="#ffd25e" stroke="#221a26" stroke-width="1.5"/>`;
  const up = s.dec >= 0 ? -1 : 1;
  g += `<text x="${S[0]}" y="${S[1] + up * 20 + 5}" text-anchor="middle" font-weight="800">sun</text><text x="${C[0]}" y="${C[1] - up * 20 + 5}" text-anchor="middle" font-weight="800">clock</text>`;
  $("sphere").innerHTML = g;
  const e = Math.abs(s.eot);
  $("sphereText").textContent = (p.tilt < 0.1 ? "With no tilt, the sun's path lies on the equator. This cause is switched off. " : "Time is counted along the equator, but the sun travels on a slanted path. Where the path is steep the sun falls behind; at the solstices, where it runs level but nearer the pole, it gains. ") +
    (e < 0.5 ? "Right now sun and clock agree." : `Right now the sun is ${e.toFixed(0)} min ${s.eot > 0 ? "ahead of" : "behind"} the clock.`);
  if (anaScale) $("anaDot").innerHTML = `<circle cx="${anaScale.X(s.eot)}" cy="${anaScale.Y(s.dec)}" r="11" fill="#ffd25e" stroke="#10222e" stroke-width="1.5"/>`;
}
const playLabel = () => { $("play").textContent = running ? "Pause the year" : "Play the year"; };
$("play").onclick = () => { running = !running; playLabel(); if (running) loop(); };
$("phase").oninput = () => { running = false; playLabel(); phase = +$("phase").value; drawPhase(); };
let prev = 0, visible = false, raf = 0;
function loop() { cancelAnimationFrame(raf); prev = 0; if (running && visible) raf = requestAnimationFrame(step); }
function step(now) { if (prev) { phase = (phase + Math.min(now - prev, 100) * 0.018) % 365; drawPhase(); } prev = now; if (running && visible) raf = requestAnimationFrame(step); }
const io = new IntersectionObserver((en) => { visible = en[0].isIntersecting; loop(); }); io.observe($("planet"));

// ---------- latitude ----------
let glass = null, gs;
function glassData() {
  if (glass) return glass; glass = [];
  for (let lat = 65; lat >= -65; lat--) {
    if (Math.abs(lat) < 2) continue; // too close to the equator for a meaningful shortest day
    const w = Sun.winter(Sun.winterYear(today, lat), { lat, lon: 0, tz: 0 });
    // between two days, so that the outline is smooth: the top of a parabola through three points
    const fine = (d, k) => { const i = w.days.indexOf(d), [p, q, r] = [i - 1, i, i + 1].map((j) => w.days[j][k]); return i + (p - r) / (2 * (p - 2 * q + r)); };
    const mid = fine(w.shortest, "length");
    glass.push({ lat, a: fine(w.earliestSunset, "set") - mid, z: fine(w.latestSunrise, "rise") - mid, w });
  }
  return glass;
}
function drawGlass() {
  const svg = $("glass"), w = svg.clientWidth, h = svg.clientHeight; if (!w) return;
  svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
  const D = glassData(), L = 46, T = 44, B = 34, X = (d) => L + (d + 62) / 124 * (w - L - 10), Y = (l) => T + (65 - l) / 130 * (h - T - B);
  const half = (north) => { const q = D.filter((d) => (d.lat > 0) === north); return `M${q.map((d) => `${X(d.a).toFixed(1)} ${Y(d.lat).toFixed(1)}`).join("L")}L${q.slice().reverse().map((d) => `${X(d.z).toFixed(1)} ${Y(d.lat).toFixed(1)}`).join("L")}Z`; };
  let s = `<path d="${half(true)}" fill="#24506b"/><path d="${half(false)}" fill="#24506b" opacity=".72"/>`;
  for (const l of [60, 40, 20, 0, -20, -40, -60]) s += `<path d="M${L} ${Y(l)}H${w - 10}" stroke="#221a26" opacity=".18"/><text x="${L - 8}" y="${Y(l) + 5}" text-anchor="end">${Math.abs(l)}°${l > 0 ? "N" : l < 0 ? "S" : ""}</text>`;
  s += `<path d="M${X(0)} ${T}V${h - B}" stroke="#ffe08a" stroke-width="2" stroke-dasharray="5 5"/>`;
  for (const d of [-60, -30, 30, 60]) s += `<text x="${X(d)}" y="${h - 10}" text-anchor="${d === 60 ? "end" : d === -60 ? "start" : "middle"}">${d > 0 ? "+" : "−"}${Math.abs(d)} days</text>`;
  s += `<g font-weight="800"><text x="${L}" y="20">Earliest sunset</text><text x="${X(0)}" y="38" text-anchor="middle">Shortest day</text><text x="${w - 10}" y="20" text-anchor="end">Latest sunrise</text></g><g id="glassSel"></g>`;
  svg.innerHTML = s; gs = { X, Y, L, w }; glassMark();
}
function glassMark() {
  let l = +$("glassLat").value; if (Math.abs(l) < 2) l = l < 0 ? -2 : 2;
  const d = glassData().find((q) => q.lat === l);
  $("glassOut").textContent = `${Math.abs(l)}° ${l > 0 ? "north" : "south"}`;
  $("glassText").textContent = `Earliest sunset ${dm(d.w.earliestSunset.date)}, shortest day ${dm(d.w.shortest.date)}, latest sunrise ${dm(d.w.latestSunrise.date)}. ${days(gap(d.w.earliestSunset, d.w.latestSunrise))} from first to last.`;
  if (gs && $("glassSel")) { const y = gs.Y(l); $("glassSel").innerHTML = `<path d="M${gs.X(d.a)} ${y}H${gs.X(d.z)}" stroke="#ffe08a" stroke-width="3"/>` + [d.a, 0, d.z].map((v) => `<circle cx="${gs.X(v)}" cy="${y}" r="7" fill="#b3243f" stroke="#fff" stroke-width="2"/>`).join(""); }
}
$("glassLat").oninput = glassMark;

// ---------- the picture ----------
function drawCard() {
  const cv = $("card"), c = cv.getContext("2d"), keepW = W, keepD = drift; W = real; drift = 1;
  const w = cv.width, h = cv.height, F = (n, b) => `${b ? 800 : 500} ${n}px Cantarell, "Segoe UI", system-ui, sans-serif`;
  c.fillStyle = "#10222e"; c.fillRect(0, 0, w, h);
  c.textAlign = "left"; c.textBaseline = "alphabetic"; c.fillStyle = "#eaf3f7";
  const title = place.id ? `The darkest morning in ${place.name}` : "The darkest morning"; let n = 64;
  do { c.font = F(n--, true); } while (c.measureText(title).width > w - 120);
  c.fillText(title, 60, 120);
  const y = new Date(real.latestSunrise.date);
  c.font = F(38); c.fillText(`is ${dm(y)} ${y.getUTCFullYear()}, ${days(gap(real.shortest, real.latestSunrise))} after the shortest day.`, 60, 184);
  drawCarpet(c, 0, 240, w, 980, { font: 27, lw: 2.5, cutText: "daylight, cut short to fit" });
  c.textAlign = "left"; c.textBaseline = "alphabetic"; c.fillStyle = "#eaf3f7"; c.font = F(28);
  c.fillText("Each column is one day, coloured like the sky.", 60, 1296);
  W = keepW; drift = keepD;
}
$("save").onclick = () => $("card").toBlob((b) => {
  const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = `darkest-morning-${place.id || "here"}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
});
// claude.ai blocks downloads from pages; the picture itself can still be copied there
if (/claude/.test(location.hostname) || window.claude) $("save").parentElement.textContent = "Right-click or long-press the picture to save it.";

// ---------- start ----------
playLabel();
const fromHash = () => PLACES.find((p) => "#" + p.id === location.hash);
let zone = ""; try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) { /* fall back to London */ }
const start = fromHash() || PLACES.find((p) => p.zone === zone) || PLACES.find((p) => p.id === "london");
$("place").value = start.id; setPlace(start, true); drawGlass();
addEventListener("hashchange", () => { const p = fromHash(); if (p) { $("place").value = p.id; $("custom").hidden = true; setPlace(p, true); } });
const ro = new ResizeObserver(() => { drawMain(); drawRace(); drawGlass(); }); ["carpet", "race", "glass"].forEach((i) => ro.observe($(i)));
if (document.fonts) document.fonts.load('800 16px Cantarell').then(() => { drawMain(); drawCard(); });
}
