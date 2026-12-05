# Alster-Nikolaus-Bingo: Rangliste einschalten

Die Seite läuft auf GitHub Pages. Damit alle den Stand der anderen sehen und Bingo-Meldungen bekommen, braucht es eine **Google-Tabelle** als Speicher. Das dauert etwa 5 Minuten. Ohne Tabelle funktioniert das Bingo auch, dann aber nur jeder für sich.

## Google-Tabelle als Speicher

1. Auf [sheets.new](https://sheets.new) eine neue, leere Tabelle anlegen, z. B. „Nikolaus-Bingo“.
2. Menü **Erweiterungen → Apps Script**.
3. Den Code im Editor komplett löschen und den Inhalt von `google-skript/Code.gs` hineinkopieren. Speichern.
4. **Bereitstellen → Neue Bereitstellung** → Typ **Web-App**
   - **Ausführen als:** Ich
   - **Zugriff:** Jeder
   - **Bereitstellen**
5. Berechtigung erteilen (bei „Google hat diese App nicht überprüft“: **Erweitert → Zu … wechseln**).
6. Die **Web-App-URL** kopieren (endet auf `/exec`) und Claude schicken.
   Claude trägt sie in `site/data.js` ein und lädt die Seite neu hoch.

Test: Die URL im Browser öffnen. Es sollte `{"ok":true,"rows":[]}` erscheinen.

## Gut zu wissen

- **Link teilen:** Beim ersten Öffnen fragt die Seite nach dem Namen. Persönliche Links sparen das: `…/nikolaus-bingo/?ich=Anna`
- **Karte hängt am Namen:** Gleicher Name = gleiche Karte, auch auf einem anderen Handy. Groß-/Kleinschreibung ist egal.
- **Kein Netz?** Kreuze bleiben auf dem Handy gespeichert und werden nachgereicht.
- **Zurücksetzen nach dem Lauf:** In der Tabelle das Blatt „Daten“ leeren (Kopfzeile stehen lassen). Für neue Karten in `data.js` den Wert `SEED` ändern.
- **Felder ändern:** In `site/data.js` unter `FIELDS`. Die `id` nicht ändern, sonst verrutschen bereits gemischte Karten.
