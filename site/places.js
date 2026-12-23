// name, latitude, longitude, clock in winter (hours from UTC), IANA zone
const PLACES = [
  ["Amsterdam", 52.37, 4.9, 1, "Europe/Amsterdam"], ["Athens", 37.98, 23.73, 2, "Europe/Athens"],
  ["Bangkok", 13.76, 100.5, 7, "Asia/Bangkok"], ["Berlin", 52.52, 13.4, 1, "Europe/Berlin"],
  ["Bogotá", 4.71, -74.07, -5, "America/Bogota"], ["Brussels", 50.85, 4.35, 1, "Europe/Brussels"],
  ["Buenos Aires", -34.6, -58.38, -3, "America/Argentina/Buenos_Aires"], ["Cape Town", -33.92, 18.42, 2, "Africa/Johannesburg"],
  ["Chicago", 41.88, -87.63, -6, "America/Chicago"], ["Copenhagen", 55.68, 12.57, 1, "Europe/Copenhagen"],
  ["Delhi", 28.61, 77.21, 5.5, "Asia/Kolkata"], ["Denver", 39.74, -104.99, -7, "America/Denver"],
  ["Dubai", 25.2, 55.27, 4, "Asia/Dubai"], ["Dublin", 53.35, -6.26, 0, "Europe/Dublin"],
  ["Helsinki", 60.17, 24.94, 2, "Europe/Helsinki"], ["Hong Kong", 22.32, 114.17, 8, "Asia/Hong_Kong"],
  ["Istanbul", 41.01, 28.98, 3, "Europe/Istanbul"], ["Klagenfurt", 46.62, 14.31, 1, "Europe/Vienna"],
  ["Lagos", 6.52, 3.38, 1, "Africa/Lagos"],
  ["Lisbon", 38.72, -9.14, 0, "Europe/Lisbon"], ["London", 51.51, -0.13, 0, "Europe/London"],
  ["Los Angeles", 34.05, -118.24, -8, "America/Los_Angeles"], ["Madrid", 40.42, -3.7, 1, "Europe/Madrid"],
  ["Melbourne", -37.81, 144.96, 10, "Australia/Melbourne"], ["Mexico City", 19.43, -99.13, -6, "America/Mexico_City"],
  ["Mumbai", 19.08, 72.88, 5.5, "Asia/Kolkata"], ["New York", 40.71, -74.01, -5, "America/New_York"],
  ["Oslo", 59.91, 10.75, 1, "Europe/Oslo"], ["Paris", 48.86, 2.35, 1, "Europe/Paris"],
  ["Prague", 50.08, 14.44, 1, "Europe/Prague"], ["Reykjavik", 64.15, -21.94, 0, "Atlantic/Reykjavik"],
  ["Rome", 41.9, 12.5, 1, "Europe/Rome"], ["São Paulo", -23.55, -46.63, -3, "America/Sao_Paulo"],
  ["Seoul", 37.57, 126.98, 9, "Asia/Seoul"], ["Singapore", 1.35, 103.82, 8, "Asia/Singapore"],
  ["Stockholm", 59.33, 18.07, 1, "Europe/Stockholm"], ["Sydney", -33.87, 151.21, 10, "Australia/Sydney"],
  ["Tokyo", 35.68, 139.69, 9, "Asia/Tokyo"], ["Toronto", 43.65, -79.38, -5, "America/Toronto"],
  ["Vancouver", 49.28, -123.12, -7, "America/Vancouver"], ["Vienna", 48.21, 16.37, 1, "Europe/Vienna"],
  ["Warsaw", 52.23, 21.01, 1, "Europe/Warsaw"], ["Wellington", -41.29, 174.78, 12, "Pacific/Auckland"],
  ["Zurich", 47.37, 8.54, 1, "Europe/Zurich"],
].map(([name, lat, lon, tz, zone]) => ({ name, lat, lon, tz, zone, id: name.normalize("NFD").replace(/[^A-Za-z ]/g, "").toLowerCase().replace(/ /g, "-") }));
// The city to start with: the one that gives the time zone its name, or any other in that zone
const placeForZone = (zone) => {
  const all = PLACES.filter((p) => p.zone === zone);
  return all.find((p) => zone.toLowerCase().replace(/_/g, "-").endsWith("/" + p.id)) || all[0];
};
if (typeof module !== "undefined" && module.exports) module.exports = { PLACES, placeForZone };
