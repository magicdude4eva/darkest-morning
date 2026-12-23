const test = require("node:test"), assert = require("node:assert");
const { PLACES, placeForZone } = require("../site/places.js"), Sun = require("../site/sun.js");
test("every city has the right winter clock and a full set of dates", () => {
  for (const p of PLACES) {
    const w = Sun.winter(2026, p);
    // the zone's real offset on the day of the latest sunrise, from the time zone database
    const at = new Date(w.latestSunrise.date + 12 * 3600000);
    const s = new Intl.DateTimeFormat("en", { timeZone: p.zone, timeZoneName: "longOffset" }).format(at).match(/GMT([+-]\d+)?(?::(\d+))?/);
    const off = (+s[1] || 0) + Math.sign(+s[1] || 1) * (+s[2] || 0) / 60;
    assert.equal(p.tz, off, p.name);
    assert.ok(w.earliestSunset.date < w.shortest.date && w.shortest.date < w.latestSunrise.date, p.name);
    assert.ok(!w.polar && !w.flat, p.name);
  }
  assert.equal(new Set(PLACES.map((p) => p.id)).size, PLACES.length);
});
test("a time zone starts with the city it is named after", () => {
  assert.equal(placeForZone("Europe/Vienna").name, "Vienna"); // not Klagenfurt, which comes first in the list
  assert.equal(placeForZone("America/New_York").name, "New York");
  assert.equal(placeForZone("Asia/Kolkata").name, "Delhi");
  assert.equal(placeForZone("Mars/Olympus"), undefined);
});
