# Projektkontext

## Projekt
- **Eiermeister**: Eieruhr als PWA. Berechnet die Kochzeit je Ei aus Größe (Länge/Breite oder Gewicht), Härtegrad, Starttemperatur und Höhe über NN. Zwei Methoden: „Einlegen" (Ei in kochendes Wasser) und „Kaltstart" (Ei ins kalte Wasser, Stoppuhr bis zum Kochen, Restzeit wird daraus berechnet).
- Hauptnutzung: iPhone, als Home-Bildschirm-App installiert.

## Aufbau
- `index.html`: komplette App in einer Datei (HTML, CSS, JS), keine Abhängigkeiten, kein Build.
  - Kochzeit: `cookSec()` mit `targetTemp()` und persönlichem Faktor `timeCorr`, Kaltstart-Restzeit: `coldStartRemaining()`.
  - Alarm: `onDone()` → `playBeepBurst()` (Web Audio, Square-Welle) + `fireTimer()` wiederholt alle `FIRE_REPEAT_MS`, danach `notify()` über den Service Worker. iOS-Audio-Details siehe `docs/decisions.md`.
  - Speicher: alle `localStorage`-Zugriffe über `lsGet`/`lsSet`/`lsDel` oder in `try/catch`. Schlüssel siehe `docs/decisions.md`.
  - Siedepunkt: GPS → Luftdruck (`api.open-meteo.com/v1/forecast`, `surface_pressure`), ersatzweise Höhe (`/v1/elevation`) oder manuelle Eingabe.
  - Ei-Vermessung (Gerätedaten oder Karten-Kalibrierung, Blickfehler-Korrektur, Papierstreifen), siehe `docs/decisions.md`.
- `sw.js`: Service Worker. HTML network-first mit Cache-Fallback (nur `res.ok` wird gespeichert), übrige Dateien cache-first. Cache-Name `eiermeister-vN`.
- `manifest.json`, `icon.svg`: PWA-Metadaten.

## Hosting und Start
- Live: GitHub Pages, https://alfredodeu.github.io/Eiermeister/ (Repo `alfredodeu/Eiermeister`, Branch `main`). Push auf `main` deployt nach 1–2 Minuten.
- Es wird von mehreren Rechnern/Sitzungen aus gearbeitet: vor jeder Änderung `git pull`.
- Lokal: `.claude/launch.json` (Python `http.server`, Port 8082) oder `start.bat` (Port 8081).

## Wichtige Randbedingungen
- Unter `alfredodeu.github.io` teilen sich alle Pages-Projekte denselben Origin, also auch Cache-Speicher und `localStorage`. Der Service Worker darf nur Caches mit Präfix `eiermeister-` anfassen, `localStorage`-Schlüssel haben das Präfix `em_`.
- Browser-APIs können auf dem iPhone fehlen oder werfen (Notification-Konstruktor, `localStorage` bei gesperrten Cookies, Wake Lock). Aufrufe absichern; der Alarm darf nie davon abhängen.
- Ohne Speicher gelten Einstellungen, Kalibrierung und laufende Kochung nur für die aktuelle Sitzung.
- Datenschutz: Die GPS-Koordinaten gehen derzeit ungerundet an open-meteo.com.

## Prüfen
- Keine automatisierten Tests. Prüfung im Browser-Preview, Fehlerfälle per JS simulieren (z. B. `window.Notification` werfen lassen, `localStorage` in einem iframe sperren).
- Danach Test auf dem iPhone: Alarm hörbar und wiederholt, Kaltstart mit App-Wechsel, Offline-Start.
