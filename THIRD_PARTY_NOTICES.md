# Third-party notices

## NASA/JPL astronomical data

- Planetary ephemerides: [NASA/JPL Horizons](https://ssd.jpl.nasa.gov/horizons/), provided by the Solar System Dynamics group at the Jet Propulsion Laboratory.
- Data documentation: [Horizons System Manual](https://ssd.jpl.nasa.gov/horizons/manual.html).
- Physical parameters: [JPL Planetary Physical Parameters](https://ssd.jpl.nasa.gov/planets/phys_par.html).

The file `dane/horizons.js` contains a local representation of data retrieved from Horizons. The `tools/data.py` and `server.py` scripts prepare or supplement this data. The reference frame, units, date range and interpolation are described in the README and in the app.

Orbita's MIT license covers the project code and documentation. It does not grant an MIT license to external NASA/JPL data or transfer rights to the providers' names or trademarks. Retain the data provenance when redistributing it.

Orbita is an independent project and is not an official NASA or JPL application.
