# Orbita

[![Version 0.1.1](https://img.shields.io/badge/version-0.1.1-blue)](https://github.com/DamJanJot/uklad_sloneczny/releases/tag/v0.1.1)
[![MIT License](https://img.shields.io/badge/license-MIT-green)](LICENSE)

![Orbita showing the Solar System with English controls](docs/screenshot.png)

An interactive Solar System for the years 1900–2149. Built with HTML, CSS and plain JavaScript using Canvas 2D. No libraries, account or API key required.

**Author:** [Damian (DamJanJot)](https://github.com/DamJanJot) · **Version:** `0.1.1` · **Code license:** MIT.

## Downloads and releases

The [v0.1.1 release](https://github.com/DamJanJot/uklad_sloneczny/releases/tag/v0.1.1) includes:

- `Orbita-0.1.1.zip` — the complete project, ready to run and edit.
- `Orbita.html` — a standalone file you can open directly in your browser.
- `SHA256SUMS.txt` — checksums for both downloads.

See [CHANGELOG.md](CHANGELOG.md) for the release history and [VERSION](VERSION) for the current version number. The standalone HTML also includes the license and data source notices.

## Getting started

1. Extract the entire ZIP archive into a folder on your computer.
2. Open **index.html** in a current version of Chrome, Edge, Firefox or Safari.
3. To edit the project, open the extracted folder in an editor such as Visual Studio Code. Save your changes and refresh the browser tab.

Keep the **src** and **dane** folders next to index.html. The local version works offline. Alternatively, download **Orbita.html** and open that single file.

## Controls

- Select a planet on the map or in the panel. **Follow** keeps it in the centre of the view.
- Drag the background to change the viewing angle. Scroll to zoom. **True scale** supports zoom levels up to 128×.
- Move the timeline slider or enter a date and time in UTC. The triangle buttons play backwards and forwards; the middle button pauses playback.
- Select **± 100 years**, then choose a playback direction. At 5 years per second, a century takes about 20 seconds. The range is shortened near the 1900–2149 boundaries.
- **Back to now** reads the current time from your computer. Automatic updates run while the page is open. When you return to the tab, the app checks whether the view needs refreshing.
- Click **T** to toggle planet labels. The fullscreen-style button hides the interface; press **Esc** to restore it.

Dates on the timeline use `YYYY-MM-DD`; times are in UTC. Numbers use English formatting, with a decimal point and comma thousands separators.

## Project files

| File | Purpose |
| --- | --- |
| index.html | Page structure and English interface text |
| src/style.css | Colours, typography and responsive layout |
| src/planets.js | Planet parameters and orbit calculations |
| src/timeline.js | Dates, ephemerides, interpolation and playback |
| src/view.js | Canvas rendering, zoom and planet details |
| src/app.js | Startup, buttons and pointer controls |
| dane/horizons.js | Local astronomical data, generated automatically |
| server.py | Optional local server for fetching more frequent samples |
| tools/pack.py | Export to a standalone Orbita.html file |
| tools/data.py | Rebuild the dataset from JPL Horizons |
| VERSION | Current version number |
| CHANGELOG.md | Release history |
| LICENSE | Full MIT license text |
| THIRD_PARTY_NOTICES.md | External data source notices |
| docs/screenshot.png | English interface preview |

The script loading order in index.html matters. Classic scripts allow the project to open without a web server.

## Data and accuracy

Positions and velocities of the centres of all eight planets come from [NASA/JPL Horizons](https://ssd.jpl.nasa.gov/horizons/). Calculations use the centre of the Sun and the J2000 ecliptic frame, without light-time correction. Vectors are expressed in astronomical units and astronomical units per day. Physical parameters come from the [JPL tables](https://ssd.jpl.nasa.gov/planets/phys_par.html).

Samples every 3 days cover the full date range. For shorter ranges around 2026, the app also includes 12-hour samples spanning 2025–2027. Between samples, positions and velocities are approximated using Hermite interpolation. Offline refresh recalculates the view from the stored data; the refresh interval does not change the sampling interval.

Planet discs are enlarged. Readable scale also compresses distances. Orbit lines show instantaneous osculating ellipses. At very high playback speeds, inner planets may appear to move backwards.

## Optional tools

Python 3.10 or later is sufficient; only the standard library is used. Open a terminal in the project folder. The commands below are for macOS and Linux. On Windows, replace `python3` with `py -3`.

- `python3 server.py` starts a server at http://127.0.0.1:8765/, accessible only from your computer. Open that address in your browser. For short ranges in other years, the app attempts to fetch 12-hour JPL samples and caches them in .cache. If the request fails, it falls back to local 3-day samples. Press Ctrl+C to stop the server.
- `python3 tools/pack.py` creates a standalone Orbita.html in the project folder using the current code and data. You can move this file independently.
- `python3 tools/data.py` downloads data and rebuilds dane/horizons.js. It reuses samples in .cache. To download everything again, stop the server and rename that folder before running the script. After updating the data, you can rerun tools/pack.py.

## Issues and contributions

Report bugs and suggestions in [Issues](https://github.com/DamJanJot/uklad_sloneczny/issues). Include the Orbita version, browser and steps to reproduce the problem. Code contributions are welcome through pull requests.

Versions use `MAJOR.MINOR.PATCH`; release tags have a `v` prefix, such as `v0.1.1`. Before a new release, update VERSION, the version in index.html, README and the changelog, then regenerate the standalone HTML.

## License and author

Copyright (c) 2026 Damian (DamJanJot).

Project code and documentation are available under the [MIT license](LICENSE). The standard license text is also available from the [Open Source Initiative](https://opensource.org/license/mit).

Astronomical data comes from NASA/JPL. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for its provenance and how it is distinguished from the code license.
