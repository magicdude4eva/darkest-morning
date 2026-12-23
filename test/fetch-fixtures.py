"""Download the reference values the tests compare against.

Usage: python3 fetch-fixtures.py [usno|horizons]   (both when omitted)
Sources: US Naval Observatory (sunrise, sunset, transit) and NASA/JPL Horizons
(apparent right ascension, declination and local apparent solar time)."""
import json, pathlib, sys, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor

OUT = pathlib.Path(__file__).parent / "fixtures"
PLACES = {"London": (51.51, -0.13, 0), "Vienna": (48.21, 16.37, 1), "New York": (40.71, -74.01, -5),
          "Reykjavik": (64.15, -21.94, 0), "Singapore": (1.35, 103.82, 8), "Sydney": (-33.87, 151.21, 10)}
DATES = ["2026-03-01", "2026-06-10", "2026-07-02", "2026-11-03", "2026-12-12", "2026-12-21", "2026-12-31", "2027-01-15"]


def get(url, params):
    req = urllib.request.Request(url + "?" + urllib.parse.urlencode(params, safe=",'@"), headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=20) as r:
        return r.read().decode()


def usno_day(job):
    name, (lat, lon, tz), d = job
    j = json.loads(get("https://aa.usno.navy.mil/api/rstt/oneday", {"date": d, "coords": f"{lat},{lon}", "tz": tz}))
    sun = j["properties"]["data"]["sundata"]
    if any(x["time"] is None for x in sun):
        print("missing time:", name, d, sun, file=sys.stderr)
    t = {x["phen"]: x["time"][:5] for x in sun if x["time"]}
    return dict(place=name, lat=lat, lon=lon, tz=tz, date=d, rise=t.get("Rise"), noon=t.get("Upper Transit"), set=t.get("Set"))


def usno():
    jobs = [(n, p, d) for n, p in PLACES.items() for d in DATES]
    with ThreadPoolExecutor(4) as ex:  # stay polite: four requests at a time
        rows = list(ex.map(usno_day, jobs))
    (OUT / "usno.json").write_text("[\n" + ",\n".join(json.dumps(r) for r in rows) + "\n]\n")


def horizons():
    (OUT / "horizons.txt").write_text(get("https://ssd.jpl.nasa.gov/api/horizons.api", {
        "format": "text", "COMMAND": "'10'", "OBJ_DATA": "'NO'", "MAKE_EPHEM": "'YES'", "EPHEM_TYPE": "'OBSERVER'",
        "CENTER": "'coord@399'", "COORD_TYPE": "'GEODETIC'", "SITE_COORD": "'0,51.4779,0'",
        "START_TIME": "'2026-07-01 12:00'", "STOP_TIME": "'2027-06-30 12:00'", "STEP_SIZE": "'5 d'",
        "QUANTITIES": "'2,34'", "ANG_FORMAT": "'DEG'", "CSV_FORMAT": "'YES'"}))


for f in ([globals()[a] for a in sys.argv[1:] if a in ("usno", "horizons")] or [usno, horizons]):
    f()
