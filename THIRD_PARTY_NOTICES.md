# Źródła zewnętrzne

## Dane astronomiczne NASA/JPL

- Efemerydy planet: [NASA/JPL Horizons](https://ssd.jpl.nasa.gov/horizons/), usługa grupy Solar System Dynamics w Jet Propulsion Laboratory.
- Dokumentacja danych: [Horizons System Manual](https://ssd.jpl.nasa.gov/horizons/manual.html).
- Parametry fizyczne planet: [JPL Planetary Physical Parameters](https://ssd.jpl.nasa.gov/planets/phys_par.html).

Plik `dane/horizons.js` zawiera lokalną reprezentację danych pobranych z Horizons. Skrypty `tools/data.py` i `server.py` przygotowują lub uzupełniają te dane. Opis układu odniesienia, jednostek, zakresu dat i interpolacji znajduje się w README oraz w aplikacji.

Licencja MIT Orbity obejmuje kod i dokumentację projektu. Nie stanowi nadania licencji MIT na zewnętrzne dane NASA/JPL ani przeniesienia praw do nazw i znaków ich dostawców. Przy dalszym udostępnianiu danych zachowaj informacje o ich pochodzeniu.

Orbita jest niezależnym projektem i nie jest oficjalną aplikacją NASA ani JPL.
