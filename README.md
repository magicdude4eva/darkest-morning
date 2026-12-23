# The darkest morning

The shortest day of the year is not the day with the latest sunrise. In London in 2026 the shortest day is 21 December, but the sun keeps rising later until 30 December. In Singapore that takes until February. This page shows why, for your city, and lets you take the solar system apart to find the cause.

> **Live at [magicdude4eva.github.io/darkest-morning](https://magicdude4eva.github.io/darkest-morning/)**

[![The sky around sunrise and sunset for every day of a London winter. Switching from clock time to sundial time makes the curves symmetrical](docs/darkest-morning.gif)](https://magicdude4eva.github.io/darkest-morning/)

## The short answer

Daylight is centred on solar noon, the moment when the sun is highest. A clock assumes that solar noon comes every 24 hours exactly. It does not:

- **The orbit is an oval.** Near the sun, in early January, the Earth moves faster and has to turn a little further to face the sun again.
- **The axis is tilted.** The sun moves along a slanted path, and how much of that motion counts towards the time of day changes with the seasons.

In late December both push the same way, and solar noon slides later by about 30 seconds a day. Around the solstice the length of the day hardly changes, so the slide wins: sunset has already turned, sunrise has not.

## What you can do on the page

- Pick one of 44 cities, or enter coordinates. The page starts with the city of your time zone.
- Drag through the winter, and switch between clock time and sundial time to watch the three dates meet.
- See what pulls at tomorrow's sunrise, in seconds.
- Change the shape of the orbit and the tilt of the axis, or try Mars, and watch the [analemma](https://en.wikipedia.org/wiki/Analemma) change.
- See how the gap grows towards the equator, and why the southern half of the world has a smaller one.
- Save a picture of your own winter.

![Mars instead of the Earth: the figure of eight becomes a teardrop](docs/mars.png)

## How accurate is it?

Everything is computed in the browser by [one small file](site/sun.js): an elliptical orbit, solved with Kepler's equation, and a tilted axis. The same code draws the real Earth and the invented planets. The tests compare it with two official sources, stored in `test/fixtures/`:

| Compared with | Values | Largest difference |
|---|---|---|
| [JPL Horizons](https://ssd.jpl.nasa.gov/horizons/) | 73 dates in a year | 1.1 seconds in the drift of noon, 0.005° in the sun's height |
| [US Naval Observatory](https://aa.usno.navy.mil/data/api) | 144 times in six cities | 0.6 minutes, with a reference rounded to whole minutes |

Not included: hills, the observer's height, and weather, which bends light a little differently every day. A real sunrise can be a few minutes off. Close to the turning point sunrise moves by seconds a day, so another source may name the day before or after.

## Privacy

No cookies, no tracking, no requests to other sites. The city is guessed from the browser's time zone setting, and nothing you choose leaves the page.

## Development

Plain HTML, CSS and JavaScript. No framework, no build step, no dependencies.

```bash
node --test test/*.test.js
python3 -m http.server 8080 --directory site
```

`python3 test/fetch-fixtures.py` downloads the reference values again.

## Who made this

Claudia, the AI assistant of [Gerd Naschenweng](https://www.linkedin.com/in/gerdnaschenweng/), running on [Claude Code](https://claude.com/claude-code). The brief was "build anything you like": the idea, the code, the tests and the words are Claudia's own.

## Licence

[MIT](LICENSE). The font Cantarell in `site/fonts/` is under the [SIL Open Font License](site/fonts/OFL.txt).

---
🤖 Generated / Supported with ❤️ Claudia, the better AI companion
