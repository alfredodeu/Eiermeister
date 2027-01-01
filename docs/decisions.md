# Entscheidungen

## Zweck
Diese Datei dokumentiert technische oder organisatorische Entscheidungen, damit sie nicht in jeder Session neu hergeleitet werden müssen.

## Vorlage
### [Titel der Entscheidung]
- Datum: [YYYY-MM-DD]
- Status: vorgeschlagen | angenommen | verworfen
- Kontext: [Welches Problem oder welche Randbedingung?]
- Entscheidung: [Was wurde festgelegt?]
- Begründung: [Warum?]
- Auswirkungen: [Was ändert sich dadurch?]

### Ei-Vermessung „auf Display legen" über Karten-Kalibrierung
- Datum: 2026-06-20
- Status: angenommen
- Kontext: Feature-Wunsch wie in nativer Konkurrenz-App: echtes Ei auf den Bildschirm legen und Umriss einpassen, um Länge/Breite zu messen. Als Web-PWA kennt der Browser die physische Bildschirm-DPI nicht (CSS-`mm` ≠ echte mm, `devicePixelRatio` liefert nur das CSS-Pixel-Verhältnis).
- Entscheidung: Einmalige Kalibrierung mit EC-/Kreditkarte (ISO/IEC 7810 ID-1: 85,6 × 53,98 mm). Daraus `pxPerMm` berechnen und in `localStorage['em_pxPerMm']` speichern. Danach Ei per zwei Reglern (Länge/Breite) in einen bottom-left-verankerten Umriss einpassen; Ergebnis wird in `eggL`/`eggB` zurückgeschrieben (geclamped auf Slider-Range 45–75 / 35–58 mm).
- Begründung: Keine zuverlässige Web-API für physische Bildschirmgröße; Referenzobjekt bekannter Größe ist der Standard-Trick solcher Tools. Kein Kamerazugriff nötig, passt in die Single-File-Architektur (`index.html`), keine neuen Abhängigkeiten.
- Auswirkungen: Lokale Vorschau via `python -m http.server 8081` (`.claude/launch.json` ergänzt). Genauigkeit hängt an sauberer Kalibrierung; „Neu kalibrieren" im Ei-Panel verfügbar.

### iOS-Alarm: Audio-Session statt Stummschalter-Hinweis
- Datum: 2026-10-29
- Status: angenommen
- Kontext: Zielplattform ist iOS. Web Audio respektiert dort den Stummschalter; nach Sperre/Anruf steht der AudioContext auf `interrupted`. JS pausiert bei gesperrtem Display komplett.
- Entscheidung: `navigator.audioSession.type = 'playback'` (iOS 17+), sonst stilles `<audio>` in Schleife (nur iOS). `ensureAudioCtx()` setzt bei jedem Zustand ≠ `running` fort; jeder `pointerdown` während einer Kochung reaktiviert Audio + Wake Lock. Benachrichtigungen über `serviceWorker.ready.showNotification` (Android kennt `new Notification` nicht), Wiederholton startet vorher.
- Begründung: Ohne Server/Push ist kein Alarm bei gesperrtem iPhone möglich; daher Fokus auf „Display an lassen" + zuverlässiger Ton im Vordergrund.
- Auswirkungen: Nur am echten iPhone prüfbar (Stummschalter, Sperren/Entsperren).

### Persistenz in localStorage
- Datum: 2026-10-29
- Status: angenommen
- Entscheidung / Schlüssel:
  - `em_eggs` – Ei-Einstellungen (max. 4, beim Laden geclamped)
  - `em_alt` – manuelle Höhe; gesetzt ⇒ GPS wird ignoriert, leeres Feld im Modal löscht sie
  - `em_session` – laufende Kochung (`timers`: egg/total/started/stopped/inserted) oder `coldStartAt`; wird nach > 1 h bzw. wenn alles gestoppt verworfen
  - `em_sync` – „Alle gleichzeitig fertig" (Einlegen-Modus, > 1 Ei; kürzere Eier mit `started` in der Zukunft, `inserted=false`)
  - `em_corr` – persönlicher Zeitfaktor aus Rückmeldung (±3 % je Klick, 0,85–1,15), wirkt in `cookSec()`
  - `em_pxPerMm` – Display-Kalibrierung (siehe oben)
- Begründung: iOS Safari beendet Hintergrund-Tabs aggressiv; Zeit wird absolut über `Date.now()` gerechnet, daher ist Wiederherstellung trivial.


### Garzeiten praxis-kalibriert & Gewichtseingabe
- Datum: 2026-11-27
- Status: angenommen
- Kontext: Williams-Formel mit Labor-Zieltemperaturen (62/71/82 °C) lieferte zu kurze Zeiten (M-Ei aus Kühlschrank „weich" 4:12 statt ~6 min). Größe per mm ist ungenau (1 mm Breite ≈ +4,7 % Masse).
- Entscheidung: `targetTemp()` = 70 / 76 / 84 °C (weich/mittel/hart) → M-Ei 7 °C ≈ 5:49 / 7:21 / 10:08. Gewichtseingabe (g) im Ei-Panel; `dimsFromMass()` rechnet mit B/L = 0,8 auf 0,1 mm zurück. Größen-Presets = Mitte der EU-Klassen (50/58/68/76 g). Maße mit 0,5-mm-Schritten (Slider + Vermessung), Anzeige über `mm()` mit Komma.
- Begründung: Formel ignoriert Wasserabkühlung beim Einlegen und Schale; Kalibrierung an Praxiswerten statt zusätzlichem Modell. Gewicht ist die physikalisch relevante Größe und per Küchenwaage auf 1 g genau.
- Auswirkungen: `em_eggs` kann jetzt Dezimal-Maße enthalten (abwärtskompatibel). Feinjustierung pro Nutzer weiterhin über `em_corr`.
- Nachtrag Vermessung: Kalibrier-Regler `step="0.1"` (vorher 100 Stufen ≈ 3,5 px ≈ 2 % Massefehler je Stufe) plus Feintasten ‹ › (±0,3) bzw. −/+ (±0,5 mm) über `nudge()`; Buttons 44 px mit `touch-action: manipulation` gegen iOS-Doppeltipp-Zoom. Kalibrierfehler wirkt ×3 auf die Masse (L·B²) → wichtigster Hebel ohne Waage.

### Vermessung ohne Blickfehler, Gerätekalibrierung, Papierstreifen, Luftdruck
- Datum: 2026-12-23
- Status: angenommen
- Kontext: Zielgerät iPhone 17 Pro Max. Kein Drucksensor (3D Touch nur 6s bis XS), LiDAR/Barometer/Vibrationsmotor für Web-Apps nicht nutzbar, Web Bluetooth fehlt in Safari. Hauptfehler war der Blickwinkel: Der Ei-Rand liegt B/2 über dem Glas und wirkt aus 30 cm rund 8 % größer (Masse bis ca. +25 %).
- Entscheidung:
  - `parallax(B)` = 1/√(1 − B/D) mit `EYE_MM` = 300; Umriss jetzt mittig als ganze Ellipse statt Viertelbogen in der Ecke (dessen Form passte nicht zum Ei-Rand).
  - `knownPxPerMm()`: 440 × 956 pt bei DPR 3 → 460 ppi → 6,037 px/mm, Vorrang vor alten Karten-Werten. Karte dient der Kontrolle; weicht sie ≥ 1 % ab, gilt sie (`em_pxManual` = '1').
  - Papierstreifen um die dickste Stelle, einmal gefaltet: B = 2 · Streifen / π (kein Blickfehler; gefaltet passt er auf jedes Display).
  - `boilingPoint()` nutzt `surface_pressure` von Open-Meteo (Antoine), Aktualisierung beim Zurückkehren nach > 1 h. Manuelle Höhe oder Fehler → bisherige Höhenformel.
  - Vermessene Maße im 0,1-mm-Raster (vorher 0,5).
- Auswirkungen: Gemessene Eier werden leichter als vorher, Zeiten kürzer; ein mit alter Messung gelerntes `em_corr` ggf. zurücksetzen. Verglichen mit Waage am echten Gerät: noch offen.

### Wachteleier
- Datum: 2027-01-01
- Status: angenommen
- Kontext: Maßgrenzen waren fest auf Hühnereier ausgelegt (min. 45 × 35 mm); Wachteleier (ca. 11 g, 32 × 25 mm) wurden auf das Minimum hochgesetzt und damit viel zu lang gekocht.
- Entscheidung:
  - Eigene Grenzen `DIM_QUAIL` (27–40 × 20–32 mm, 6–20 g) neben `DIM_HEN`. Die Eiart wird nicht gespeichert, sondern aus der Länge abgeleitet (`isQuail()`: L < 45 mm). Gewicht < 25 g ⇒ Wachtelei.
  - `QUAIL_FACTOR` = 1,15 in `cookSec()` → 11 g, 8 °C ≈ 2:11 / 2:46 / 3:49.
  - `em_corr` gilt nur für Hühnereier; bei Wachteleiern keine Rückmeldeknöpfe. Kaltstart zeigt einen Hinweis.
- Begründung: Speicherformat von `em_eggs`/`em_session` bleibt gleich; Regler für Hühnereier bleiben so fein wie vorher.
- Auswirkungen: Der Faktor beruht auf Küchen-Richtwerten, nicht auf Messungen; nach Probekochen ggf. anpassen. Maße zwischen 40 und 45 mm sind nicht einstellbar.

## Hinweise
- Nur dauerhafte, wiederverwendbare Entscheidungen eintragen.
- Keine flüchtigen Chat-Zwischenstände hier speichern.
- Wenn eine Entscheidung Sicherheits- oder Betriebsfolgen hat, auch in `docs/rules.md` oder `docs/context.md` referenzieren.
