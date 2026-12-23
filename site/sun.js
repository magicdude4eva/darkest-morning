// The Sun, computed. One small model drives the real Earth and the invented planets:
// a body on an elliptical orbit (Kepler) whose spin axis is tilted.
// Mean elements for the real Earth: Jean Meeus, Astronomical Algorithms, chapter 25.
(function (root) {
  "use strict";
  const RAD = Math.PI / 180, DAY = 86400000;
  const J2000 = Date.UTC(2000, 0, 1, 12);
  const HORIZON = -0.833; // refraction plus the Sun's radius: "sunrise" is the upper edge
  const sin = (d) => Math.sin(d * RAD), cos = (d) => Math.cos(d * RAD);
  const wrap = (d) => ((d % 360) + 540) % 360 - 180;

  // Earth's elements at a moment (ms since 1970, UTC)
  function earth(ms) {
    const T = (ms - J2000) / DAY / 36525;
    const L = 280.46646 + 36000.76983 * T, M = 357.52911 + 35999.05029 * T;
    return { L, e: 0.016708634 - 0.000042037 * T, tilt: 23.43929 - 0.0130042 * T, peri: wrap(L - M) };
  }

  // Where the Sun stands. `planet` may override e, tilt and peri (longitude of the Sun
  // when the planet is closest to it). The mean longitude L always runs evenly: it is the clock.
  function sunAt(ms, planet) {
    const p = Object.assign(earth(ms), planet);
    const M = wrap(p.L - p.peri) * RAD;
    let E = M;
    for (let i = 0; i < 12; i++) E -= (E - p.e * Math.sin(E) - M) / (1 - p.e * Math.cos(E));
    const nu = 2 * Math.atan2(Math.sqrt(1 + p.e) * Math.sin(E / 2), Math.sqrt(1 - p.e) * Math.cos(E / 2));
    const lon = nu / RAD + p.peri - 0.0057; // light takes 8 minutes to get here
    const ra = Math.atan2(cos(p.tilt) * sin(lon), cos(lon)) / RAD;
    const dec = Math.asin(sin(p.tilt) * sin(lon)) / RAD;
    return {
      L: p.L, lon, ra, dec, nu: nu / RAD, r: 1 - p.e * Math.cos(E), e: p.e, tilt: p.tilt, peri: p.peri,
      // Equation of time in minutes: how far a sundial runs ahead of the clock
      eot: 4 * wrap(p.L - 0.0057 - ra),
    };
  }

  // Sunrise, solar noon and sunset in clock hours for one calendar date (ms of 00:00 UTC on that date).
  // place = {lat, lon, tz}. opts.planet changes the planet, opts.drift (1..0) fades out the noon drift.
  function day(date, place, opts) {
    const o = opts || {}, k = o.drift === undefined ? 1 : o.drift;
    const base = 12 + place.tz - place.lon / 15;
    const at = (h) => sunAt(date + (h - place.tz) * 3600000, o.planet);
    const half = (s) => {
      const c = (sin(HORIZON) - sin(place.lat) * sin(s.dec)) / (cos(place.lat) * cos(s.dec));
      return c >= 1 ? 0 : c <= -1 ? 12 : Math.acos(c) / RAD / 15;
    };
    let noon = base, rise = base - 6, set = base + 6;
    for (let i = 0; i < 4; i++) {
      noon = base - k * at(noon).eot / 60;
      let s = at(rise); rise = base - k * s.eot / 60 - half(s);
      s = at(set); set = base - k * s.eot / 60 + half(s);
    }
    const h = half(at(noon));
    const state = h === 0 ? "dark" : h === 12 ? "light" : "normal";
    return { date, noon, rise, set, length: set - rise, state, base };
  }

  // Height of the Sun in degrees at a clock hour
  function altitude(date, hour, place, opts) {
    const o = opts || {}, k = o.drift === undefined ? 1 : o.drift;
    const s = sunAt(date + (hour - place.tz) * 3600000, o.planet);
    const H = 15 * (hour - (12 + place.tz - place.lon / 15 - k * s.eot / 60));
    return Math.asin(sin(place.lat) * sin(s.dec) + cos(place.lat) * cos(s.dec) * cos(H)) / RAD;
  }

  // One winter: earliest sunset, shortest day, latest sunrise, near the solstice.
  // year = the calendar year of that winter's solstice.
  function winter(year, place, opts) {
    const mid = place.lat >= 0 ? Date.UTC(year, 11, 21) : Date.UTC(year, 5, 21);
    const days = [];
    for (let i = -120; i <= 120; i++) days.push(day(mid + i * DAY, place, opts));
    const pick = (list, f) => list.reduce((a, b) => (f(b) < f(a) ? b : a));
    const near = days.slice(45, 196), shortest = pick(near, (d) => d.length);
    const lat = Math.abs(place.lat);
    const polar = days.some((d) => d.state !== "normal");
    const lengths = days.map((d) => d.length);
    const flat = Math.max(...lengths) - Math.min(...lengths) < 3 / 60; // no seasons, or no difference to see
    return {
      days, shortest, polar, flat, lat, solstice: mid,
      // 75 days either side is enough even in the tropics, where the dates are furthest apart
      earliestSunset: pick(near, (d) => d.set), latestSunrise: pick(near, (d) => -d.rise),
    };
  }

  // Which winter to show: the one under way, or the next one
  function winterYear(ms, lat) {
    const d = new Date(ms), y = d.getUTCFullYear(), m = d.getUTCMonth();
    return lat >= 0 ? (m < 3 ? y - 1 : y) : m > 8 ? y + 1 : y;
  }

  const api = { sunAt, day, altitude, winter, winterYear, earth, wrap, DAY };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Sun = api;
})(typeof self !== "undefined" ? self : this);
