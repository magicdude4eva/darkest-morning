const test = require("node:test"), assert = require("node:assert"), fs = require("fs"), path = require("path");
const Sun = require("../site/sun.js");
const fx = (f) => fs.readFileSync(path.join(__dirname, "fixtures", f), "utf8");
const min = (s) => { const [h, m] = s.split(":"); return h * 60 + +m; };

test("sunrise, noon and sunset match the US Naval Observatory within a minute", (t) => {
  let worst = 0, n = 0;
  for (const r of JSON.parse(fx("usno.json"))) {
    const d = Sun.day(Date.parse(r.date), r);
    for (const k of ["rise", "noon", "set"]) {
      // USNO rounds to the minute, so half a minute of the difference can be theirs
      const diff = Math.abs(d[k] * 60 - min(r[k])); n++;
      worst = Math.max(worst, diff);
      assert.ok(diff <= 1, `${r.place} ${r.date} ${k}: ${diff.toFixed(2)} min`);
    }
  }
  t.diagnostic(`${n} times, largest difference ${worst.toFixed(2)} min (reference is rounded to 1 min)`);
});

test("position and equation of time match JPL Horizons all year", (t) => {
  const body = fx("horizons.txt").split("$$SOE")[1].split("$$EOE")[0].trim().split("\n");
  let wEot = 0, wDec = 0;
  for (const line of body) {
    const c = line.split(",").map((s) => s.trim());
    const s = Sun.sunAt(Date.parse(c[0].replace(/-(\w{3})-/, " $1 ") + " UTC"));
    wEot = Math.max(wEot, Math.abs(s.eot - (+c[5] - 12) * 60) * 60);
    wDec = Math.max(wDec, Math.abs(s.dec - +c[4]));
  }
  t.diagnostic(`${body.length} dates, largest difference ${wEot.toFixed(1)} s and ${wDec.toFixed(4)} degrees`);
  assert.ok(body.length > 70 && wEot < 5 && wDec < 0.01);
});

test("London's winter: sunset turns first, then the day, then sunrise", () => {
  const w = Sun.winter(2026, { lat: 51.51, lon: -0.13, tz: 0 });
  const iso = (d) => new Date(d.date).toISOString().slice(0, 10);
  t2(iso(w.earliestSunset), "2026-12-12"); t2(iso(w.shortest), "2026-12-21"); t2(iso(w.latestSunrise), "2026-12-30");
  function t2(a, b) { assert.ok(Math.abs(Date.parse(a) - Date.parse(b)) <= Sun.DAY, `${a} is not ${b}`); }
});

test("by sundial time the three dates collapse into one", () => {
  for (const lat of [10, 30, 51.5, 65, -34]) {
    const w = Sun.winter(2026, { lat, lon: 0, tz: 0 }, { drift: 0 });
    assert.ok(Math.abs(w.latestSunrise.date - w.shortest.date) <= Sun.DAY, `latitude ${lat}`);
    assert.ok(Math.abs(w.earliestSunset.date - w.shortest.date) <= Sun.DAY, `latitude ${lat}`);
  }
});

test("invented planets behave", () => {
  const ms = Date.UTC(2026, 0, 1);
  const range = (planet) => { let a = 1e9, b = -1e9; for (let i = 0; i < 366; i++) { const v = Sun.sunAt(ms + i * Sun.DAY, planet).eot; a = Math.min(a, v); b = Math.max(b, v); } return [a, b]; };
  for (const v of range({ e: 0, tilt: 0 })) assert.ok(Math.abs(v) < 0.01);
  // Mars: published range is about -51 to +40 minutes
  const [a, b] = range({ e: 0.0934, tilt: 25.19, peri: 251 });
  assert.ok(Math.abs(a + 51) < 1.5 && Math.abs(b - 40) < 1.5, `${a} ${b}`);
  assert.ok(Sun.winter(2026, { lat: 50, lon: 0, tz: 0 }, { planet: { tilt: 0 } }).flat);
  assert.ok(Sun.winter(2026, { lat: 70, lon: 0, tz: 0 }).polar);
});
