# Orbita

<img width="1919" height="1079" alt="image" src="https://github.com/user-attachments/assets/307225dd-bb63-4d1a-a120-819b43e1a72f" />

---

Interaktywny Układ Słoneczny dla lat 1900–2149. Projekt korzysta z HTML, CSS i zwykłego JavaScriptu z Canvas 2D. Nie wymaga instalacji bibliotek, konta ani klucza API.

## Pierwsze uruchomienie

1. Rozpakuj całe archiwum ZIP do dowolnego folderu na komputerze.
2. Otwórz plik **index.html** w aktualnej wersji Chrome, Edge, Firefox lub Safari.
3. Aby zmienić projekt, otwórz folder **Orbita** w edytorze, np. Visual Studio Code. Po zapisaniu zmiany odśwież kartę.

Zachowaj foldery **src** i **dane** obok pliku index.html. Wersja lokalna działa również bez internetu.

## Sterowanie

- Wybierz planetę na mapie albo w panelu. „Śledź” utrzymuje ją w środku widoku.
- Przeciągnij tło, aby zmienić kąt patrzenia. Kółko myszy zmienia powiększenie. W skali rzeczywistej można dojść do 128×.
- Przeciągnij suwak albo wpisz datę i godzinę UTC. Trójkąty uruchamiają odtwarzanie wstecz i do przodu. Środkowy przycisk je zatrzymuje.
- Wybierz „± 100 lat”, a następnie kierunek. Przy 5 latach na sekundę pełne stulecie trwa około 20 sekund. Przy granicach lat 1900–2149 zakres się skraca.
- „Wróć do teraz” pobiera czas z zegara komputera. Automatyczna aktualizacja działa, gdy strona jest otwarta. Po powrocie do karty aplikacja sprawdza aktualność widoku.
- T przełącza podpisy. Przycisk z narożnikami ukrywa panel, a klawisz Esc go przywraca.

## Pliki projektu

| Plik | Zawartość |
| --- | --- |
| index.html | Układ strony i polskie napisy |
| src/style.css | Kolory, typografia i układ na różnych ekranach |
| src/planets.js | Parametry planet i obliczenia orbit |
| src/timeline.js | Obsługa dat, efemeryd, interpolacji i odtwarzania |
| src/view.js | Rysowanie na Canvas, przybliżanie i panel planety |
| src/app.js | Uruchomienie aplikacji, przyciski i obsługa myszy |
| dane/horizons.js | Lokalne dane astronomiczne, plik generowany automatycznie |
| server.py | Opcjonalny serwer lokalny do pobierania gęstszych danych |
| tools/pack.py | Eksport do jednego pliku Orbita.html |
| tools/data.py | Ponowne przygotowanie danych z JPL Horizons |

Kolejność ładowania skryptów w index.html ma znaczenie. Klasyczne skrypty pozwalają otwierać projekt bez serwera.

## Dane i dokładność

Pozycje i prędkości środków ośmiu planet pochodzą z [NASA/JPL Horizons](https://ssd.jpl.nasa.gov/horizons/). Obliczenia dotyczą środka Słońca i ekliptyki J2000, bez korekty czasu przelotu światła. Tabela zawiera wektory w jednostkach astronomicznych oraz jednostkach astronomicznych na dobę. Parametry fizyczne pochodzą z [tabel JPL](https://ssd.jpl.nasa.gov/planets/phys_par.html).

Dla całego okresu są dostępne próbki co 3 dni. Dla krótkich zakresów wybranych wokół roku 2026 dołączono też próbki co 12 godzin z lat 2025–2027. Między próbkami aplikacja wyznacza przybliżone pozycje i prędkości metodą Hermite’a. Odświeżanie offline przelicza widok z zapisanych danych. Częstotliwość odświeżania nie zmienia odstępu między próbkami.

Tarcze planet są powiększone. Skala czytelna dodatkowo kompresuje odległości. Linie orbit pokazują chwilowe elipsy oskulacyjne. Przy bardzo szybkim odtwarzaniu planety wewnętrzne mogą pozornie poruszać się wstecz.

## Opcjonalne narzędzia

Wystarczy Python 3.10 lub nowszy z biblioteką standardową. Otwórz terminal w folderze projektu. Poniżej podano komendy dla macOS i Linuksa. W Windows zamiast python3 użyj py -3.

- `python3 server.py` uruchamia serwer pod adresem http://127.0.0.1:8765/ dostępnym tylko z tego komputera. Otwórz adres w przeglądarce. Przy krótkich zakresach dla innych lat aplikacja spróbuje pobrać z JPL próbki co 12 godzin i zachowa je w folderze .cache. Jeśli pobranie się nie uda, użyje lokalnych próbek co 3 dni. Serwer zatrzymasz skrótem Ctrl+C.
- `python3 tools/pack.py` tworzy w folderze projektu samodzielny plik Orbita.html z aktualnego kodu i danych. Możesz go przenieść osobno.
- `python3 tools/data.py` pobiera dane przez internet i odtwarza dane/horizons.js. Skrypt ponownie wykorzystuje próbki z .cache. Aby pobrać wszystko od początku, przed uruchomieniem zmień nazwę tego folderu i zatrzymaj serwer. Po aktualizacji danych możesz ponownie uruchomić tools/pack.py.
