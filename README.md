# Boiler Room – App-Plattform v67

Vanilla JavaScript mit **klassischen `<script src="...">`-Dateien**. Keine ES-Module, keine Abhaengigkeiten, kein Build-Prozess.

## Installation

Inhalt des ZIPs über den bisherigen v66-Projektstand kopieren. Die produktive `repos.js` (Plural) im Stammverzeichnis **erhalten** (die Workspace-Zuordnungen koennen wie unten beschrieben umbenannt werden). Sie wird von `index.html` weiterhin vor allen Modulen geladen:

```html
<script src="repos.js"></script>
```

Ihre `originrepos` und `originrepogroups` haben weiterhin Vorrang vor den Fallback-Daten in `js/data.js`. Die Datei `repos.js` sowie eigene `img/`, `fonts/`, `icons/` und `manifest.json` sind nicht Teil dieses ZIPs und duerfen auf dem Host nicht geloescht werden.

## Neu in v67: Allgemeine Suche im Titel

- Klick auf „der Boiler Room“ oder die Lupe ersetzt den Titel durch ein Suchfeld mit sofortigem Fokus. Erst bei Suchtext erscheint die Bibliothek ohne Hauptnavigation, Filterleiste, Trefferzähler und Footer.
- Die Titel-Suche verwendet dieselbe Bibliotheks-Relevanzsuche für Apps und Gruppen, unabhängig vom zuvor ausgewählten Typfilter. Die bestehende Karten-, Listen- oder Icon-Ansicht bleibt erhalten.
- Löschen des gesamten Suchtexts, X oder Escape schließen die Titel-Suche und stellen den vorherigen Bereich, Filter, lokalen Suchtext und die Scrollposition wieder her. Der temporäre Bereich wird nicht als zuletzt geöffneter Bereich gespeichert; keine zusätzlichen History-Einträge.
- Shell-Cache `shell-v67`, Worker-Version `v67`. Chromium-Regression bei 320/390/1280 px mit Test-Repos und Gruppen; bisherige Bibliotheks- und Entdecken-Tests sowie Node-Tests erfolgreich. Der Service-Worker-Live-Test war wegen gesperrtem localhost-Zugriff in der QA-Umgebung nicht ausführbar.

## Versionshistorie (v66 und älter)

## Neu in v65: Workspace – neue Custom-Apps unter „Zuletzt verwendet“

- Beim erfolgreichen Hinzufügen wird die neue Custom-App mit ihrer stabilen ID an den Anfang von `workspaceRecentApps` gesetzt. App, Favorit, Favoritenreihenfolge und Nutzungsliste werden gemeinsam gespeichert.
- Die Workspace-Startseite zeigt die neue App sofort als erste zuletzt verwendete App, auch bei leerem bisherigem Verlauf oder in einem Gruppen-Workspace. Es wird keine App automatisch gestartet; Bearbeiten und Abbrechen ändern die Nutzungsliste nicht. Die bisherigen Favoriten und die Reihenfolge älterer Verlaufseinträge bleiben erhalten.
- Shell-Cache `shell-v65`, Worker-Version `v65`. Regression: `python tests/custom-app.test.py`, `python tests/workspace-v55.test.py`, `python tests/workspace-v65.test.py`, `node --test tests/*.test.cjs`.

## Versionshistorie (v64 und älter)

## Neu in v64: Bibliothek – native Browser-Zurück-Navigation

- Die Bibliothek erzeugt keine künstlichen History-Einträge mehr und erzwingt kein Browser-Vorwärts. Zurück wechselt weder Karten/Liste/Icons noch setzt es Suche oder Filter zurück.
- Ansichten bleiben über das Ansichtsmenü wählbar und werden weiterhin gespeichert. Die eigene History der App-Vorschau unter Entdecken bleibt unverändert.
- Bei einem Update im selben Tab können alte History-Einträge aus früheren Versionen noch vorhanden sein; sie werden nicht mehr abgefangen. Bei einem neuen Aufruf in einem neuen Tab entstehen keine solchen Einträge. Die alte Datei `js/navigation.js` wird nicht mehr geladen und kann auf dem Host entfernt werden.
- Shell-Cache `shell-v64`, Worker-Version `v64`. Regression: `python tests/library-v64.test.py`, `python tests/library-v57.test.py`, `python tests/discover-v56.test.py`, `node --test tests/*.test.cjs`.

## Versionshistorie (v63 und älter)

## Neu in v63: Workspace – Leserichtung im Smartphone-Querformat

- Linke Toolbar: Titel von unten nach oben; rechte Toolbar: Titel von oben nach unten. Nur der Titelblock wird gegenüber v62 um 180 Grad gedreht. Icons, Menü, Toolbar-Position und horizontale Titel bleiben unverändert.
- Shell-Cache `shell-v63`, Worker-Version `v63`. Regression: `python tests/workspace-v63.test.py`, `python tests/workspace-v61.test.py`, `node --test tests/*.test.cjs`.

## Versionshistorie (v62 und älter)

## Neu in v62: Workspace – Toolbar-Titel

- Im Smartphone-Querformat wird der Titelblock bei rechter Toolbar um 180 Grad gedreht (Leserichtung von unten nach oben); links bleibt die bisherige Richtung erhalten. Symbole und Menü bleiben unverändert.
- Auch auf kleinen Bildschirmen sind App- und Workspace-Titel in der horizontalen Toolbar sichtbar. Bei Platzmangel werden lange Titel mit Ellipse gekürzt; Home bleibt zentriert.
- Shell-Cache `shell-v62`, Worker-Version `v62`. Regression: `python tests/workspace-v62.test.py`, `python tests/workspace-v61.test.py`, `node --test tests/*.test.cjs`.

## Versionshistorie (v61 und älter)

## Neu in v61: Workspace – Smartphone-Querformat und Custom-App entfernen

- Smartphone-Landscape (Querformat, bis 500 CSS-Pixel Höhe und 1100 CSS-Pixel Breite): Toolbar links statt oben bzw. rechts statt unten. App-Symbole und Bedienelemente bleiben aufrecht, der Titel wird vertikal mit Ellipse bei Platzmangel angezeigt. Das Menü öffnet zur App hin; die Positionseinstellung gilt in beiden Ausrichtungen. Safe-Area, Tastatur und reduzierte Bewegung werden berücksichtigt.
- Im Edit-Modus heißt die Aktion für Custom-Apps „Entfernen“. Erst nach Bestätigung werden die App und ihre Referenzen (Favoriten, Reihenfolge, zuletzt verwendet und letzte App je Workspace) lokal entfernt. Bei in repos.js konfigurierten Custom-Apps wird die Entfernung lokal gemerkt, die veröffentlichte Datei bleibt unverändert. Bei kuratierten Apps bleibt „Favorit entfernen“ erhalten. Nicht favorisierte Custom-Apps können weiterhin favorisiert oder entfernt werden.
- Keine automatische Löschung von Offline-Paketen oder App-Daten durch die Katalogentfernung. Bereits installierte Pakete bei Bedarf vor dem Entfernen der App über „Deinstallieren“ entfernen.
- Shell-Cache `shell-v61`, Worker-Version `v61`. Regression: `python tests/workspace-v61.test.py`, `node --test tests/*.test.cjs`.

## Versionshistorie (v60 und älter)

## Neu in v60: Workspace – Custom-App-Icons

- Icon-Erkennung ausschließlich anhand deklarierter `link rel="icon"` / `apple-touch-icon`-Angaben im App-HTML oder `icons[].src` im JSON-App-Manifest. Kein geratener `/favicon.ico`-Pfad, kein Open-Graph-Vorschaubild.
- Für eine URL wie `https://maltee.dev/orbis` wird zuerst die app-lokale `/orbis/index.html` geprüft, danach die eingegebene URL. Ohne deklariertes HTML-Icon werden verlinkte Manifeste und bei Bedarf app-lokale `manifest.webmanifest` / `manifest.json` gelesen. Relative HTML-URLs beziehen sich auf die tatsächliche Dokument-URL (bzw. `<base href>`); Manifest-Icons auf die tatsächliche Manifest-URL, auch nach Redirects.
- Keine lesbare Icon-Deklaration: Bildfeld bleibt ohne automatisch gesetzten Wert, Buchstaben-Fallback in der Vorschau. Manuelle URLs, eingefügte Bilder und gespeicherte Custom-Apps bleiben erhalten. CORS, Netzwerk und der bestehende 8-Sekunden-Abbruch begrenzen die Erkennung; kein Proxy und keine Zugangsdaten.
- Shell-Cache `shell-v60`, Worker-Version `v60`. Vorhandene Einstellungen und Offline-Pakete bleiben erhalten.
- Regression: `python tests/custom-app-v60.test.py`, `python tests/custom-app.test.py` und `node --test tests/*.test.cjs`.

## Versionshistorie (v59 und älter)

## Neu in v59: Bibliothek – Filter-Chip-Fokus

- Fokus per Maus, Touch oder Tastatur verändert weder Akzentfarbe noch Rahmenfarbe oder Glow der Filter-Chips. Nur aktive Typfilter bleiben farbig; „Alle“ bleibt neutral markiert.
- Tastaturfokus erhält einen separaten neutralgrauen Außenrahmen (`:focus-visible`), ohne den Filterstatus zu überdecken. Hover, Suchfeld und Dropdowns bleiben unverändert.
- Shell-Cache `shell-v59`, Worker-Version `v59`. Vorhandene Einstellungen und Offline-Pakete bleiben erhalten.
- Regression: `python tests/library-v59.test.py`, `python tests/library-v57.test.py` und `node --test tests/*.test.cjs`.

## Versionshistorie (v58 und älter)

## Neu in v58: Bibliothek – Dense Grid Packing

- Die Kartenansicht verwendet `grid-auto-flow: row dense` ausschließlich im Bibliotheksraster. Nachfolgende kleinere Kacheln können freie Rasterzellen vor breiten oder hohen Highlights auffüllen.
- Kachelgrößen und responsive Spaltenzahl bleiben unverändert. Sortierung, Suchrelevanz und DOM-/Tastaturreihenfolge bleiben erhalten; die visuelle Reihenfolge kann zur Lückenfüllung abweichen. Nicht belegbare Restflächen können verbleiben.
- Filterwechsel und Größenänderungen werden automatisch durch CSS Grid berücksichtigt. Listen-, Icon- und Entdecken-Ansicht bleiben unverändert.
- Shell-Cache `shell-v58`, Worker-Version `v58`. Vorhandene Einstellungen und Offline-Pakete bleiben erhalten.
- Regression: `python tests/library-v58.test.py` und `node --test tests/*.test.cjs`.

## Versionshistorie (v57 und älter)

## Neu in v57: Bibliothek – Filter-Chips

- Ein erneuter Klick auf einen aktiven Typfilter (Games, Tools, Misc) wechselt zurück zu „Alle“. Ein Klick auf einen anderen Typfilter wechselt direkt zu diesem; „Alle“ bleibt bei erneutem Klick aktiv.
- Die Markierung und `aria-pressed` werden sofort synchronisiert, die Bibliothek wird wie bisher neu gefiltert. Suche, Sortierung und Ansicht bleiben unverändert.
- Shell-Cache `shell-v57`, Worker-Version `v57`. Vorhandene Einstellungen und Offline-Pakete bleiben erhalten.
- Regression: `python tests/library-v57.test.py` (Chromium, 390/1280 px) und `node --test tests/*.test.cjs`.

## Versionshistorie (v56 und älter)

## Neu in v56: Entdecken – Highlights und Favoriten

- Highlights: Der automatische 6-Sekunden-Takt bleibt erhalten. Normale Wechsel bleiben weich animiert; am letzten erreichbaren Snap-Punkt wird ohne horizontale Animation direkt zum ersten Highlight gesprungen. Die vorhandenen Pausenregeln und `prefers-reduced-motion` bleiben unverändert.
- Unter den Highlights erscheint eine horizontale Discover-Shelf „Favoriten“, sobald mindestens eine kuratierte App favorisiert ist. Sie verwendet die gemeinsame Favoritenreihenfolge (`favoriteOrder`), Thumbnail-Vorschau, Scrollpfeile und Drag-/Touch-Bedienung der vorhandenen Shelves. Custom-Apps bleiben wie bisher dem Workspace vorbehalten.
- Änderungen per Favoritenstern sowie Änderungen aus anderen Tabs werden ohne Neuaufbau der übrigen Discover-Seite übernommen. Beim Entfernen des letzten sichtbaren Favoriten verschwindet die Shelf. Die Speicherstruktur bleibt unverändert.
- Shell-Cache `shell-v56`, Worker-Version `v56`. Vorhandene Offline-Pakete und Einstellungen werden nicht gelöscht; produktive `repos.js` und Ressourcen erhalten.
- Prüfung: `node --test tests/*.test.cjs` und Chromium-UI-Regression (`python tests/discover-v56.test.py`) bei 390 und 1280 px mit simuliertem Storage/Netzwerk. Normaler Scroll, direkter Rücksprung, reduzierte Bewegung, Favoritenreihenfolge, tabübergreifende Änderungen, Vorschau und Pfeile geprüft. Physische Mobilgeräte und produktives Hosting nicht geprüft.

## Versionshistorie (v55 und älter)

## Neu in v55: App-Startoption, App bearbeiten und Boiler-Room-Link

### Repo-JSON

```json
{
  "id": "custom-550e8400",
  "label": "Meine Web-App",
  "url": "https://example.org/index.html",
  "custom": true,
  "workspace": true,
  "workspace_iframe": false,
  "boiler_room_pwa": true,
  "groups": ["casual", "poweruser"]
}
```

- `workspace_iframe`: optionaler boolescher Schalter, Standard `true`. Fehlende Werte und alle Werte außer dem booleschen `false` behalten den bisherigen iFrame-Start bei. `false` öffnet beim App-Klick einen Extra-Tab. Die Sichtbarkeit (`workspace`), Gruppen und die Offline-Freigabe (`boiler_room_pwa`) sind davon unabhängig.
- Die Startoption gilt für Favoriten, Gruppen, Suche, zuletzt verwendete Apps und die App-Auswahl im Toolbar-Menü. Ein Extra-Tab wird unmittelbar im Benutzer-Klick mit `_blank` und `noopener,noreferrer` geöffnet. Er wird in „Zuletzt verwendet“ erfasst, ersetzt aber nicht die aktive Workspace-App. Beim Start im Extra-Tab wird online die Original-URL verwendet, damit die App auf ihrer eigenen Origin läuft. Offline wird, sofern bereits im Workspace bekannt und vollständig, die lokale Paket-Start-URL verwendet. Für externe Offline-Apps gelten weiterhin die Einschränkungen des isolierten Offline-Starters aus v54. Ein Browser kann neue Tabs auch als Fenster öffnen oder blockieren.
- Bereits geladene iFrames werden verworfen, wenn sich App-URL, Offline-Freigabe oder Startoption zu Extra-Tab ändern. Offline-Pakete werden nicht automatisch gelöscht; bei geänderter URL sind vorhandene Pakete nicht mehr als passende Startkopie verwendbar. Eine neu konfigurierte App kann im Offline-Manager erneut installiert werden.

### Workspace – App bearbeiten

- Im Kontextmenü einer App (langes Drücken oder Rechtsklick, dann ⋯) steht „Bearbeiten“ zur Verfügung. Die gleiche Oberfläche wie beim Hinzufügen wird mit den aktuellen Werten geöffnet. Bei beiden Dialogen steht der Schalter „Im Workspace öffnen“ zur Verfügung; ausgeschaltet bedeutet Extra-Tab. Keine sichtbare ID und kein Gruppenfeld, wie in v54.
- Custom-Apps (`custom: true`) können in allen sichtbaren Feldern bearbeitet werden: URL, Name, Boiler Room PWA, Startoption und Bild (URL, Einfügen, Datei oder Entfernen). Die stabile App-ID, Gruppenzuordnung, Sichtbarkeit und die Position in Favoriten/zuletzt verwendeten Apps bleiben erhalten. Auch Custom-Apps, die in `repos.js` definiert sind, können lokal überlagert werden; die veröffentlichte Definition wird nicht geändert.
- Repo-Apps (`custom` fehlt oder ist nicht `true`) verwenden denselben Dialog mit gesperrten übrigen Feldern. Ausschließlich `workspace_iframe` ist änderbar. Die gespeicherten Änderungen stehen in `localStorage.boilerRoom.workspaceIframeOverrides`, einer Zuordnung von App-ID (bei älteren Repos ersatzweise Label) zu Boolean, z. B. `{"meine-app": false}`. Sie haben im Workspace Vorrang vor `repos.js`. Custom-App-Änderungen verbleiben in `customApps`. Abbrechen speichert nichts. Keine Synchronisierung zwischen Geräten.

### Workspace – Boiler-Room-Link

- Auf der App-Übersicht sind Brand `db` und der Titel `Workspace / der Boiler Room` gemeinsam ein Link zu `../index.html` (auch bei kleiner Bildschirmbreite). Bei geöffneter App bleibt die Anzeige des aktuellen App-Namens und -Icons ohne Link unverändert. Das Toolbar-Dropdown enthält keinen separaten Boiler-Room-Link mehr.

### Installation und Prüfung

- Shell-Cache `shell-v55`, Worker-Version `v55`. Vorhandene Offline-Pakete und Einstellungen werden nicht gelöscht. Nach Deployment alle Workspace-Tabs und installierten Workspace-Fenster schließen, online erneut öffnen und die aktive Worker-Version prüfen. Produktive `repos.js` und Ressourcen erhalten.
- Node-Regressionstests: Offline-Manager, ZIP-Download, Fallback, Worker-Diagnose, Kontextmenü, Favoriten und Sortierung. Chromium-UI-Tests mit simuliertem Netzwerk und Speicher: beide Startmodi, `window.open` mit aktiver Benutzerinteraktion, lokale Offline-Start-URL, gesperrte Repo-Felder, Custom-App-Bearbeitung, lokale Überlagerungen, Abbrechen, stabile IDs, Persistenz und Link bei 320/390/1280 px. Realer GitHub-Pages-Betrieb nicht getestet. Der HTTP-Integrationstest für den echten Service-Worker-Lebenszyklus wurde erneut durch die Browser-Richtlinie `ERR_BLOCKED_BY_ADMINISTRATOR` blockiert; die Worker-Zustände wurden in Node simuliert.

## Versionshistorie (v54 und älter)

## Neu in v54: externe Offline-Pakete, Custom-App-Dialog und WebOS

### Workspace – Offline-Manager

- `repo.boiler_room_pwa === true` entscheidet unabhängig von `custom` und der Origin über die Manifestprüfung und die Offline-Bereitstellung. Bei fehlendem oder nicht boolesch wahrem Feld findet weder ein Manifest- noch ein ZIP-Abruf statt. Auch der Start einer bereits gespeicherten App über den Offline-Cache setzt die Freigabe voraus; Paketdaten werden beim Entzug nicht automatisch gelöscht.
- Beispiel: `https://OWNER.github.io/REPO/index.html` → `https://OWNER.github.io/REPO/boiler-room.json` → `https://OWNER.github.io/REPO/offline.zip`. Wie bisher: Live-Manifest prüfen, optionales ZIP bevorzugen, sonst deklarierte Einzeldateien laden. Dateien müssen weiterhin innerhalb des jeweiligen App-Verzeichnisses liegen. Für externe Apps am Host-Stamm ist `/boiler-room.json` zulässig. Verschiedene Origins mit identischen Verzeichnispfaden werden getrennt behandelt.
- Die Dateien müssen öffentlich und über CORS lesbar sein (z. B. `Access-Control-Allow-Origin: *` oder die Workspace-Origin; keine Zugangsdaten, keine undurchsichtigen Antworten, keine Weiterleitungen). HTTPS, Browser-Sicherheitsregeln, Manifest-Schema 2, Cache-Control und Größenlimits bleiben maßgeblich. Eine nicht lesbare ZIP-Datei löst wie bisher den Einzel-Download aus. Bei nicht lesbarem Manifest ist keine Installation möglich.
- Eigene Apps derselben Origin behalten ihre bisherigen Offline-Einstiege. Externe Pakete werden nicht als fremdes JavaScript unter der Workspace-Origin ausgeführt. `external-offline.html` liest die deklarierten Dateien aus dem Paketcache und stellt das HTML mit statischen JS-, CSS-, Bild-, Font- und Medienressourcen als isoliertes `srcdoc`-Dokument in einem IFrame (`sandbox="allow-scripts"`, ohne `allow-same-origin`) bereit. Relative CSS-URLs, CSS-Imports und einfache GET-`fetch()`-Abrufe deklarierter Dateien werden unterstützt. Das verhindert den direkten Zugriff externer App-Skripte auf den Workspace-Storage. Die virtuellen externen Rohdateipfade werden vom Worker nicht als ausführbare Dokumente ausgeliefert. Die originale App-URL bleibt im Repo und beim Teilen erhalten.
- Grenzen des externen Offline-Starts: statische Einzel-Seiten-Apps, max. 64 MiB dekodierte Paketdaten. Keine Garantie für komplexe ES-Modulimporte, dynamische Skript-/Asset-Lader, Mehrseiten-Navigation, eigene Service Worker, Origin-gebundene lokale Daten (localStorage/IndexedDB), Login, APIs oder externe Netzwerkressourcen. Der Starter ersetzt keine eigene PWA der fremden Origin. Der Offline-Manager weist auf den isolierten Start hin; das deklarierte Offline-Mode-Feld allein garantiert nicht die Laufzeitkompatibilität. Ohne installiertes Paket erfolgt der Start wie zuvor über die Original-URL; dort gelten die Einbettungsregeln der App.
- Neuer Shell-Cache `shell-v54`. Die Paket- und Index-Caches bleiben unverändert. Zur Aktualisierung alle Workspace-Tabs/PWA-Fenster schließen und online neu öffnen; aktive Worker-Version `v54` prüfen.

### Workspace – Custom-App hinzufügen

- App-ID, Ermitteln-Button und Gruppenfeld entfallen aus dem Formular. Die UUID wird weiterhin intern vergeben. Name und Bild werden beim Ändern der URL automatisch ermittelt, sofern CORS und Netzwerk es erlauben. Manuelle Eingaben und Bildkonvertierung nach WebP (256 × 256) bleiben erhalten.
- Neu hinzugefügte Apps bleiben Favoriten. Wird der Dialog aus einer Gruppe geöffnet, übernimmt die App automatisch diese Gruppe; aus der Favoritenansicht wird `groups: []` gespeichert. Bereits vorhandene Gruppen bleiben unverändert.

### Boiler Room

- Der Launcher-Bereich einschließlich Tab, Markup, Skripten und eigener Styles entfällt. Entdecken, Bibliothek und Über bleiben. Die Favoriten und ihre Reihenfolge werden nicht gelöscht; sie stehen im Workspace zur Verfügung. Ein gespeicherter letzter Bereich `launcher` wird auf `about` migriert. Unter Über steht der Workspace-Link sowie der neue Abschnitt zur WebOS-Philosophie.
- Beim Kopieren über den alten Projektstand können `js/launcher.js` und `js/drag.js` gelöscht werden; sie werden nicht mehr eingebunden.

### Prüfung

- Node: Worker-/Cache-Simulation einschließlich externer ZIP-Anfragen, Fallback, boolescher Freigabe, Host-Trennung, atomaren Updates und Sperre externer Rohdateien; Offline-Manager, Workspace-Kontextmenü und Worker-Versionszustände.
- Chromium mit simuliertem CacheStorage: isolierter Offline-Starter mit HTML, JS, CSS inklusive verschachteltem Import, SVG, lokalem JSON-Fetch und geprüftem fehlendem Zugriff auf den Parent bzw. localStorage. Chromium-Dialogtest: reduzierte Felder, automatische Metadaten, CORS-Fallback, WebP und Persistenz. Plattformnavigation bei 320, 390 und 1280 px.
- Echter HTTP-/GitHub-Pages-Betrieb und realer Service-Worker-Lebenszyklus: nicht verifiziert, da die Testumgebung lokale HTTP-Navigation administrativ blockiert. Der Starter wurde separat im Browser mit Cache-Simulation geprüft.

## Versionshistorie (v53 und älter)

Die folgenden Abschnitte dokumentieren frühere Stände. Aussagen zum Launcher und zur Same-Origin-Beschränkung wurden durch v54 ersetzt.

## Neu in v53: Repo-ID, Custom-Apps und Workspace-Gruppen

```json
{
  "id": "custom-550e8400",
  "label": "Meine Web-App",
  "url": "https://example.org/index.html",
  "boiler_room_pwa": true,
  "custom": true,
  "workspace": false,
  "groups": ["casual", "poweruser"]
}
```

- `id`: optionaler stabiler, eindeutiger String. Fehlt er, bleibt das Label die Referenz. Bei nachträglich ergänzten IDs werden eindeutig zuordenbare alte Label-Referenzen in Favoriten, Reihenfolge, zuletzt verwendeten Apps und Workspace-Einstellungen migriert. Offline-Pakete werden anhand der ursprünglichen App-URL weiter erkannt und bei der nächsten erfolgreichen Aktualisierung auf die ID umgestellt. Für eine gleichzeitige Namens- und ID-Änderung ist keine automatische Zuordnung möglich; zuerst ID vergeben, dann umbenennen.
- `custom`: boolesch, Standard `false`. Externe Apps (`true`) erscheinen nicht in der kuratierten Bibliothek und Discover; sie stehen dem Workspace und Launcher zur Verfügung. Lokal hinzugefügte Apps liegen in `localStorage.boilerRoom.customApps` und ändern niemals die veröffentlichte `repos.js`. Keine Geräte-/Browser-Synchronisation.
- `workspace`: boolesch, Standard `true`. `false` blendet die App aus dem Workspace einschließlich Suche, Favoritenansicht, Gruppen und Offline-Manager aus; die App bleibt im Launcher bzw. (bei eigenen Repos) in der Bibliothek verfügbar. Bereits installierte Pakete werden dabei nicht gelöscht.
- `groups`: Array von Gruppen-IDs; auch ein leeres Array ist maßgeblich. Fehlt `groups`, sind alte `workspace`-Strings/Arrays und `group` noch als Fallback zulässig. `originrepogroups` definiert wie bisher Namen und Bilder. Gruppen können bei Custom-Apps lokal ergänzt werden.
- Das Plus vor der Workspace-Suche öffnet einen Dialog: automatisch erzeugte ID, HTTP(S)-URL, Name, Schalter für `boiler_room_pwa`, Bildvorschau mit URL, Ermitteln, Bild einfügen (auch Strg+V) oder Bilddatei wählen. Eingefügte und ausgewählte Bilder werden lokal auf ein transparentes 256 × 256 Pixel großes Quadrat eingepasst und als WebP gespeichert. Externe Bild-URLs bleiben URLs; ihre Offline-Verfügbarkeit ist nicht garantiert.
- Metadaten werden ohne fremden Proxy und ohne Zugangsdaten aus zugänglichem HTML gelesen (App-Name, Open Graph-Titel, Titel, Icon) und Icons aus dem App-Manifest ergänzt. Seit v60 wird bei CORS-/Netzwerkblockade nur die Domain als Namensvorschlag verwendet; ohne lesbare Icon-Deklaration aus HTML oder App-Manifest bleibt das Bildfeld leer. Manuelle Eingaben haben Vorrang. Einbettung externer Seiten hängt von deren CSP-/X-Frame-Options-Headern ab. Zentrale Offline-Pakete bleiben auf kompatible Apps derselben Origin beschränkt; der Schalter allein hebt diese Grenze nicht auf.
- Beim Hinzufügen wird die App sofort als Favorit gespeichert. Die optionalen Gruppen sind mit der aktuellen Gruppe vorbelegt. Änderungen werden im Workspace über den gemeinsamen Browser-Speicher sichtbar. Die neue App lässt sich ohne Neuladen starten.
- Neuer Shell-Cache `shell-v53`. Alle bisherigen Einstellungen und Offline-Pakete bleiben erhalten. Nach Deployment alle Workspace-Fenster schließen und online neu öffnen; aktive Worker-Version `v53` prüfen.

## Neu in v52: Service-Worker- und ZIP-Diagnose

- Offline-Manager und Workspace-Toolbar zeigen die vom **aktiven Worker** per MessageChannel gemeldete Version. Wartende/installierende Worker werden separat angezeigt. Worker vor v52 melden keine Versionskennung; ihre Version wird nicht geraten. Bei der erstmaligen Migration muss v52 aktiviert werden, bevor die neue Anzeige in der bisher aus dem alten Shell-Cache ausgelieferten Oberfläche verfügbar ist.
- Die ZIP-URL wird relativ zum App-Verzeichnis aufgelöst: `https://OWNER.github.io/REPO/index.html` → `https://OWNER.github.io/REPO/offline.zip`. App und Workspace müssen dieselbe Origin besitzen. Nur explizite Installation, Update oder Reparatur fordert das ZIP an, nicht die Manifest-Versionsprüfung.
- Worker-Konsole und Seitenkonsole protokollieren die ZIP-Anfrage, den vollständig empfangenen ZIP-Download und das Ergebnis der Validierung bzw. die konkrete Fallback-Ursache. Ein empfangenes Archiv kann weiterhin ungültig sein. Bei einer vor dem ZIP-Abruf scheiternden Manifestprüfung meldet der Worker den Abbruchgrund.
- Der Offline-Manager zeigt Manifestprüfung, ZIP-Download, ZIP-Prüfung und Speicherung bzw. Einzel-Download mit Dateifortschritt. Letztes erfolgreiches Downloadverfahren und ggf. Fallback-Grund bleiben je App sichtbar. Alte Pakete besitzen diese Angaben noch nicht.
- Neuer Shell-Cache `shell-v52`. Keine erzwungene Aktivierung (`skipWaiting`), damit laufende Installationen nicht unterbrochen werden. Bei wartendem Update alle Workspace-Tabs und installierten PWA-Fenster schließen, anschließend online neu öffnen. In Chromium unter DevTools → Application → Service Workers kann der Status kontrolliert werden; Worker-Logs sind über die Worker-Konsole erreichbar. Cache Storage nicht löschen, wenn installierte Pakete erhalten bleiben sollen.

## Neu in v51: Offline-Installation per ZIP

- Bei Installation, Aktualisierung und Reparatur wird wie bisher das Live-Manifest `boiler-room.json` validiert. Vor dem ersten Asset-Einzelabruf versucht der Service Worker, `offline.zip` im jeweiligen App-Verzeichnis herunterzuladen (z. B. `/Textanalyse/offline.zip`, nicht im Host-Stammverzeichnis).
- Ist das Archiv gültig und vollständig, werden alle deklarierten Dateien daraus in den Paketcache übernommen. Bei einem gültigen ZIP fallen nur zwei HTTP-Anfragen an: Manifest und ZIP. Die regulären Versionsprüfungen laden weiterhin ausschließlich das Manifest.
- Fehlende, nicht erreichbare, beschädigte, veraltete, unvollständige oder nicht unterstützte ZIP-Dateien führen automatisch zum bisherigen Einzel-Download. Es werden keine ZIP-Teildaten mit einzeln heruntergeladenen Dateien vermischt. Ein fehlgeschlagenes Update lässt das alte Paket erhalten.
- `offline.zip` ist optional; das Manifest-Schema und bestehende Apps bleiben unverändert. Der Offline-Manager und die Toolbar verwenden denselben Ablauf. Neuer Shell-Cache `shell-v51`; installierte Pakete und Einstellungen bleiben erhalten.

### `offline.zip` für eine App bereitstellen

Das Archiv enthält die aktuelle `boiler-room.json` und alle erforderlichen statischen Dateien gemäß `files` sowie den HTML-Einstieg. Die Pfade beginnen direkt im App-Verzeichnis (kein zusätzlicher übergeordneter Ordner). Ein Verzeichnis-Einstieg `/App/` entspricht `index.html` im Archiv. Das Archiv selbst gehört nicht in `files`. Zusätzliche Archivdateien werden nicht in den Offline-Cache übernommen.

Beispielstruktur:

```text
App/
  boiler-room.json
  index.html
  app.js
  style.css
  offline.zip
```

Inhalt von `offline.zip`: `boiler-room.json`, `index.html`, `app.js`, `style.css`.

Beispiel für einen GitHub-Actions-Schritt (im App-Verzeichnis, vor dem Pages-Upload; Dateiliste an die jeweilige App anpassen):

```yaml
- name: Offline-Paket erzeugen
  run: |
    rm -f offline.zip
    zip -q -r offline.zip boiler-room.json index.html app.js style.css
```

Bei Unterordnern diese mit aufnehmen, z. B. `assets/`. Manifest, App-Dateien und ZIP gemeinsam aus demselben Build veröffentlichen. Die im ZIP enthaltene Manifest-JSON muss inhaltlich mit dem Live-Manifest übereinstimmen. Versionsnummer bei Paketänderungen erhöhen. Die mitgelieferte Offline-Demo enthält ein fertig erzeugtes `offline.zip`.

ZIP-Unterstützung: unverschlüsselte Standard-ZIPs mit Stored oder Deflate, UTF-8-Dateinamen, maximal 64 MiB komprimiert und entpackt sowie 2.000 ZIP-Einträge (weiterhin höchstens 500 deklarierte Cache-URLs). Kein ZIP64, keine symbolischen Links oder Pfade außerhalb des App-Verzeichnisses. Deflate nutzt die native Browser-API `DecompressionStream('deflate-raw')`; falls sie nicht verfügbar ist, wird einzeln geladen. Dateien mit Querystrings nutzen ebenfalls den Einzel-Download. MIME-Typen werden im ZIP-Modus anhand der Dateiendung gesetzt; individuelle HTTP-Header der enthaltenen Dateien können aus einem ZIP nicht übernommen werden. Nur öffentlich offline speicherbare Dateien ins Archiv aufnehmen.

## Neu in v50: Workspace-App-Item-Layout

- App-Icons sind horizontal und vertikal in der Rasterkarte zentriert. Installierte Offline-Pakete erhalten ein 72 × 72 px großes Icon, auch auf kleinen Displays. Nicht installierte Icons bleiben bei 56 bzw. 44 px.
- Die Karten bleiben 154 px hoch (bis 430 px Bildschirmbreite: 134 px). Der App-Titel sitzt in einer festen, 20 px hohen Zeile am unteren Rand; überlange Titel werden einzeilig mit Ellipse abgeschnitten. Vollständiger Titel und zugänglicher Name bleiben erhalten.
- Favoriten, Suche, zuletzt verwendete Apps auf der Startseite und Drag-Vorschau verwenden das gleiche Rasterlayout. Die kompakte Toolbar-Liste bleibt unverändert.
- Neuer Shell-Cache `shell-v50`; gespeicherte Einstellungen und Offline-Pakete bleiben erhalten.

## Neu in v49: Workspace-Toolbar-Favorit

- In der ersten Zeile des Toolbar-Dropdowns steht links ein Favoriten-Stern für die aktuell geöffnete App. Ein gefüllter goldfarbener Stern kennzeichnet einen Favoriten; ein Klick fügt die App hinzu oder entfernt sie wieder. Das Dropdown bleibt geöffnet.
- Der Status wird mit der bestehenden gemeinsamen Favoritenliste synchronisiert, auch bei Änderungen in anderen Tabs. Ohne ausgewählte App ist der Button deaktiviert.
- Neuer Shell-Cache `shell-v49`; gespeicherte Einstellungen und Offline-Pakete bleiben erhalten.

## Neu in v48: Workspace-Toolbar und Typ-Punkt

- Der Installieren-Button im Toolbar-Dropdown erhält einen vollflächigen Hintergrund in der Akzentfarbe mit dunkler Schrift und dunklem Icon für guten Kontrast.
- Der Typ-Punkt vor dem App-Titel hat ein Drittel des bisherigen Durchmessers (7 / 3 px) und bleibt vertikal zum Titel zentriert. Die Typ-Farben bleiben unverändert.
- Neuer Shell-Cache `shell-v48`; gespeicherte Einstellungen und Offline-Pakete bleiben erhalten.

## Neu in v47: Workspace-App-Items

- Ein kleiner, vertikal zentrierter Typ-Punkt vor dem App-Titel ersetzt den bisherigen Typ-Text. Die bestehenden Farben bleiben erhalten (Game, Tool, Misc; unbekannte Typen neutral).
- Installierte, zum Repo passende vollständige Offline-Pakete werden durch größere App-Icons statt eines sichtbaren Offline-Hinweises dargestellt. Im Raster: 68 statt 56 px, auf kleinen Displays 54 statt 44 px; im Toolbar-Dropdown 40 statt 32 px. Typ und Installationsstatus bleiben für Screenreader zugänglich.
- Favoriten, Suchergebnisse, zuletzt verwendete Apps und Drag-Vorschau verwenden die gleiche Darstellung. Die bestehende Offline-Statusaktualisierung aktualisiert auch das Icon; während einer laufenden Drag-Geste wird die Aktualisierung weiterhin zurückgestellt.
- Neuer Shell-Cache `shell-v47`; gespeicherte Einstellungen und Offline-Pakete bleiben erhalten.

## Neu in v46: Workspace-App-Edit-Modus

- Nach 480 ms Gedrückthalten erscheinen Kontext- und Schließen-Button sofort zusammen mit der Neigung der App-Karte, noch bevor Maus oder Finger losgelassen werden.
- Nach einem Drag-and-drop im Favoriten-Raster wird die Reihenfolge gespeichert und der Edit-Modus direkt beendet (auch wenn die Karte am ursprünglichen Platz abgelegt wird). Ein langes Drücken ohne Drag lässt den Edit-Modus offen. Bei Abbruch wird die ursprüngliche Reihenfolge wiederhergestellt.
- Neuer Shell-Cache `shell-v46`; gespeicherte Einstellungen und Offline-Pakete bleiben erhalten.

## Neu in v45: Workspace installieren im Toolbar-Dropdown

- „Workspace installieren“ ist im Dropdown sowohl bei oberer als auch unterer Toolbar zugänglich, auch wenn der Browser noch keinen nativen Installationsdialog anbietet. In diesem Fall klappt ein Hinweis zur manuellen Installation über das Browser-Menü bzw. Safari auf.
- Ist `beforeinstallprompt` verfügbar, öffnet der Button weiterhin direkt den nativen Dialog. Nach `appinstalled` oder im Standalone-Modus wird der Button ausgeblendet. Ob der Workspace bereits in einem anderen Browserfenster installiert wurde, lässt sich ohne Browser-Signal nicht zuverlässig erkennen.
- Neuer Shell-Cache `shell-v45`; gespeicherte Einstellungen und Offline-Pakete bleiben erhalten.

## Neu in v44: Animierte Favoriten im Workspace

- Bei sichtbarem Favoriten-Raster werden neu hinzugefügte Apps in 280 ms eingeblendet und leicht vergrößert. Entfernte Karten blenden in 220 ms aus und schrumpfen; sie sind sofort nicht mehr bedienbar.
- Die verbleibenden Karten gleiten in 300 ms an ihre neuen Rasterpositionen (auch bei geänderter Favoritenreihenfolge aus einem anderen Tab). Unveränderte Karten werden nicht neu aufgebaut oder erneut animiert.
- Änderungen aus der Hauptplattform werden genauso animiert wie lokale Änderungen. Beim ersten Laden, bei nicht sichtbaren Favoriten und bei aktivierter Systemeinstellung für reduzierte Bewegung werden die Karten ohne Übergang angezeigt. Die bestehende Drag-and-drop- und Stern-Animation bleibt erhalten.
- Neuer Shell-Cache `shell-v44`; gespeicherte Einstellungen und Offline-Pakete bleiben erhalten.

## Neu in v43: Workspace-App-Kontextmenü und Favoriten-Reihenfolge

- App-Karten in der Workspace-Übersicht etwa 480 ms gedrückt halten (Maus, Touch oder Stift): Die Karte kippt leicht. Beim Loslassen erscheinen links das Drei-Punkte-Menü und rechts ein rundes × zum Verlassen des Edit-Modus. Auch Rechtsklick und Umschalt+F10 öffnen den Edit-Modus; Escape beendet ihn.
- Nur im Favoriten-Raster kann die Karte nach dem langen Drücken per Drag-and-drop umsortiert werden. Die gemeinsame Einstellung `favoriteOrder` bleibt erhalten und wird auch von der Hauptplattform verwendet. Suchergebnisse, zuletzt verwendete Apps und Gruppen sind nicht sortierbar.
- Das Kontextmenü bietet „Favorit hinzufügen“ bzw. „Favorit entfernen“. Der separate Stern wird beim Rendern bereits favorisierter Apps nicht mehr angezeigt. Beim Hinzufügen über den Stern läuft die bisherige Sprung-Animation zu Ende, bevor er verschwindet.
- Bei `boiler_room_pwa: true` prüft das Öffnen des Kontextmenüs das Manifest automatisch, sofern das bestehende Prüfintervall verstrichen ist (24 Stunden bei installierten, sieben Tage bei nicht installierten Apps). Offline wird nur der vorhandene Versionscache gelesen. Installieren wird bei einem gültigen, offlinefähigen Manifest für noch nicht installierte bzw. unvollständige Pakete angeboten; Update bei einer verfügbaren neuen Paketversion; Deinstallieren bei vorhandenen Paketen (auch nach Entzug der Freigabe).
- Installieren, Aktualisieren und Entfernen nutzen denselben Service Worker wie der Offline-Manager. Bestehende Offline-Pakete und Einstellungen bleiben erhalten; neuer Shell-Cache `shell-v43`.

## Neu in v42: Workspace-Toolbar-Dropdown

- Der Link zur Startseite heißt jetzt „der Boiler Room“. Der bisherige Linkspfeil wird durch das bestehende `db`-Brand ersetzt, kompakt auf 28 × 28 px. Linkziel und Position bleiben unverändert.
- Shell-Cache `shell-v42`; bestehende Offline-Pakete bleiben erhalten.

## Neu in v41: Favoriten und Offline-Freigabe

- Die bisherige Gruppe „Mein Workspace“ heißt jetzt „Favoriten“, sowohl in der Workspace-App-Übersicht als auch in der Auswahl des Offline-Managers. Die interne ID `favorites` und gespeicherte Einstellungen bleiben unverändert.
- Der Offline-Manager berücksichtigt ausschließlich Repo-Einträge mit `boiler_room_pwa: true` (boolescher Wert). Fehlende Attribute, `false`, Strings oder Zahlen werden nicht akzeptiert. Dies gilt für alle Gruppen, Favoriten, den Gesamtkatalog, Suche, Kennzahlen, Versionsprüfungen und Einzel-/Sammelaktionen.
- Bereits gespeicherte Pakete nicht mehr freigegebener oder entfernter Repos werden nicht mehr angezeigt oder mitgezählt, aber auch nicht automatisch gelöscht. Die normale Workspace-App-Übersicht und App-Starts werden nicht nach diesem Attribut gefiltert.
- In der produktiven `repos.js` muss das Attribut für jede gewünschte App explizit ergänzt werden. Beispiel:

```js
{
  label: 'Offline-Notizblock',
  url: 'workspace/apps/offline-demo/index.html',
  boiler_room_pwa: true
}
```

Die App benötigt weiterhin ein gültiges Manifest `boiler-room.json` und muss die bisherigen Offline-Voraussetzungen erfüllen. Das enthaltene Fallback-Repo des Offline-Notizblocks ist bereits freigegeben. Shell-Cache `shell-v41`; bestehende Offline-Pakete bleiben erhalten.

Prüfung: JavaScript-Syntax und beide Node.js-Offline-Testreihen bestanden. Der Manager-Test prüft die strikte Freigabe einschließlich fehlender, falscher und nichtboolescher Werte, vorhandener Pakete ausgeschlossener Apps, aller Auswahlbereiche, Kennzahlen, Suche, Versionsprüfung sowie Sammelaktionen. Die produktive `repos.js` liegt nicht vor; kein erneuter Browser-/Gerätetest.

## Neu in v40: Teilen und Offline-Manager

- Teilen-Icon in der ersten Dropdown-Zeile. Bei aktiver App wird die originale Katalog-URL geteilt, in der Übersicht ein Workspace-Link zur gewählten Gruppe bzw. Favoriten. Native Web Share API, alternativ Zwischenablage mit Toast, zuletzt Kopierdialog.
- Unter „Versionen prüfen“ erscheint das Alter der jüngsten gespeicherten Manifestprüfung im gewählten Bereich (inklusive automatischer Prüfungen). Die Anzeige aktualisiert sich alle 30 Sekunden ohne Netzwerkabruf; der Tooltip enthält den absoluten Zeitpunkt. Eine Prüfung kann auch einen nicht erreichbaren Server ergeben.
- Die drei Offline-Metriken sind einzeln umschaltbare Statusfilter. Erneutes Anklicken hebt den Filter auf; bei Gruppenwechsel wird er zurückgesetzt. Die Suche wirkt zusätzlich. Kennzahlen und Sammelaktionen beziehen sich weiterhin auf den gesamten gewählten Bereich.
- Shell-Cache `shell-v40`; vorhandene Offline-Pakete bleiben erhalten.

Prüfung: JavaScript-Syntax und beide Offline-Testreihen bestanden. Chromium mit eingebetteten Projektdateien, Testkatalog, simuliertem localStorage, Test-iFrames und simulierten Share-/Clipboard-/Offline-Schnittstellen: Toolbar bei 320 bis 1280 px, Filter und Zeitangabe bei 320, 390, 700 und 1280 px geprüft. Native Teilen-Oberfläche, produktive App-URLs und echter Service-Worker-Betrieb wurden nicht getestet.

## Neu in v39: Workspace-Toolbar

- In der App-Übersicht zeigt `current` die bisherige db-Marke und die beiden Zeilen „Workspace“ (hell) sowie „der Boiler Room“ (gedämpft). Der gewählte Gruppenname bleibt in der App-Übersicht sichtbar.
- Bei geöffneter App werden das App-Icon aus dem Katalog in Graustufen und der gedämpfte App-Titel angezeigt. Bei fehlenden oder fehlerhaften Bildern wird wie in den Cards das Repo-Icon bzw. der Anfangsbuchstabe verwendet.
- Bis einschließlich 700 px (vorhandener mobiler Breakpoint) werden beide Textzeilen optisch ausgeblendet, das jeweilige Icon bleibt sichtbar. Der Titel bleibt für Screenreader verfügbar.
- Home ist in allen Bildschirmgrößen und beiden Toolbar-Positionen unabhängig von der Titellänge mittig; das Menü bleibt rechts. Die bisherigen App- und Toolbar-Animationen bleiben erhalten.
- Shell-Cache `shell-v39`; vorhandene Offline-Pakete bleiben erhalten.

Prüfung: JavaScript-Syntax und beide Offline-Testreihen bestanden. Chromium mit eingebettetem HTML/CSS/JS, Testkatalog, simuliertem localStorage und Test-iFrames bei 320, 390, 700, 701, 768 und 1280 px: beide Current-Zustände, Farben, Graustufen, mobiler Breakpoint, exakte Home-Zentrierung oben und unten sowie Gruppenauswahl, Suche, App-Wechsel und Dropdown geprüft. Produktive App-Bilder/-URLs und echter Service-Worker-Betrieb wurden nicht getestet.

## Neu in v38: Workspace ohne Sidebar

- Der bisherige Titel „Workspace Apps“ zeigt den Namen der ausgewählten Gruppe. Die Überschrift mit Pfeil öffnet die native Gruppenauswahl (inkl. „Mein Workspace“ für Favoriten). Bei Auswahl werden die Apps, der Toolbar-Titel, der Offline-Manager-Link sowie die gespeicherte Gruppe aktualisiert. Die katalogweite Suche mit maximal 27 Treffern bleibt erhalten.
- Sidebar, Drawer, Sidebar-Schalter, Sidebar-Suche und zugehörige Styles/Events sind entfernt. Toolbar und App-Bereich nutzen die gesamte verfügbare Breite. Das bisherige Speicherfeld `sidebarCollapsed` bleibt aus Kompatibilitätsgründen bestehen, wird aber nicht mehr ausgewertet.
- Das Toolbar-Dropdown enthält einen direkten Link zum Boiler Room (`../index.html`). PWA-Installationsbutton und Speicher-/Offline-Hinweise sind ebenfalls aus der Sidebar dorthin umgezogen. Offline-Manager und animierter Toolbar-Positionswechsel bleiben verfügbar.
- Die gesamte Sektion „Zuletzt verwendet“ im Toolbar-Dropdown erscheint nur mit aktivem App-iFrame. In der App-Übersicht bleibt die Nutzungshistorie weiterhin sichtbar, sofern vorhanden. Die bisherigen neun letzten Apps bleiben gespeichert.
- Shell-Cache auf `shell-v38` aktualisiert; installierte Offline-Pakete bleiben erhalten.

Prüfung: JavaScript-Syntax und beide Offline-Testreihen bestanden. Chromium mit eingebettetem HTML/CSS/JS, simuliertem localStorage, Testkatalog und Test-iFrames bei 320×568, 390×800, 700×390, 768×800 und 1280×800: Gruppenauswahl, Favoriten-Gruppe, katalogweite Suche, volle Breite ohne Sidebar, Menü-Links, Historie nur bei aktiver App, App-Wechsel und Toolbar-Position geprüft. Produktive App-URLs, native PWA-Installation und realer Service-Worker-Betrieb wurden nicht getestet.

## Neu in v37: Workspace-Toolbar-Dropdown

- Offline-Manager aus der Sidebar in das Toolbar-Dropdown verschoben, direkt oberhalb des Positionsbuttons. Der Link behält die Auswahl des aktuellen Workspaces bei.
- Statt eines Switches gibt es einen Toggle-Button „Toolbar“ mit Richtungspfeil: nach unten bei oberer Toolbar, nach oben bei unterer Toolbar. Die bisherige gespeicherte Position bleibt erhalten.
- Beim Umschalten gleiten Toolbar und App-Bereich in 320 ms an ihre neuen Positionen, ohne iFrames neu zu laden. Bei reduzierter Bewegung erfolgt der Wechsel sofort. Das Dropdown schließt vor der Bewegung. Shell-Cache `shell-v37`; bestehende Offline-Pakete bleiben erhalten.

Prüfung: JavaScript-Syntax und beide Offline-Testreihen bestanden. Chromium bei 320×568, 390×800, 700×390, 768×800 und 1280×800: Menüposition, Offline-Manager-Link inklusive Workspace-Parameter, Richtungspfeil-Beschriftung, Speicherung und vorhandene App-Aktionen geprüft. Animationsdauer und Zwischenpositionen beider Ebenen bei 390 und 1280 px geprüft, ebenso Erhalt der iFrame-Knoten und reduzierte Bewegung. Browser-Test mit eingebettetem HTML/CSS/JS, Testkatalog, simuliertem localStorage und Offline-Client-Stub; produktive App-URLs und echter Service-Worker-Betrieb nicht geprüft.

## Neu in v36: Workspace-Toolbar-Dropdown

- Ganz rechts in der Toolbar öffnet ein Drei-Punkte-Button das Menü. Home und Sidebar bleiben direkt erreichbar. In der ersten Zeile stehen die bisherigen Aktionen Reload und extern öffnen; ohne aktive startbare App sind beide deaktiviert.
- Darunter stehen bis zu neun zuletzt verwendete Apps (neueste zuerst, globale vorhandene Nutzungshistorie). Beim Antippen wird die App geöffnet bzw. der vorhandene iFrame wiederverwendet. Ohne Historie erscheint ein entsprechender Hinweis. Auf kleinen Bildschirmen scrollt der mittlere Bereich; die Aktionszeile und der Positionsschalter bleiben sichtbar.
- Die letzte Zeile enthält den Schalter „Toolbar unten“. Die Einstellung wird in `localStorage.boilerRoom.workspaceToolbarBottom` gespeichert und beim Start wiederhergestellt. Das Menü öffnet je nach Position nach unten oder oben; App-Inhalt, Safe Areas und Toast-Position werden berücksichtigt. Ein Wechsel der Toolbar-Position lädt keine App neu.
- Das Menü schließt bei Auswahl einer App/Aktion, Positionswechsel, erneutem Antippen, Escape oder Klick außerhalb. Der Shell-Cache ist `shell-v36`; bestehende Offline-Pakete bleiben erhalten.

Prüfung: JavaScript-Syntax, beide Offline-Testreihen und Chromium-Tests bei 320×568, 390×800, 700×390, 768×800 und 1280×800 bestanden. Geprüft wurden Erstbenutzung, Limit und Reihenfolge der neun Apps, App-Wechsel, Reload, externe Linkattribute, Menüposition, Schließen sowie Wiederherstellung der Toolbar-Position. Browser-Test mit eingebettetem HTML/CSS/JS, Testkatalog, simuliertem localStorage, Offline-Client-Stub und Test-iFrames; produktive App-URLs und realer Service-Worker-Betrieb wurden nicht getestet.

## Neu in v35: Workspace-Favoriten (Toast und Bounce)

- App-Übersicht und Sidebar verwenden dieselbe Toast-Funktion und dasselbe Stylesheet wie Bibliothek und Launcher. Beim Hinzufügen/Entfernen erscheint unten links eine Meldung mit Slide-Animation (200 ms), automatisch ausgeblendet nach 3,3 Sekunden; maximal drei reguläre Meldungen, manuell schließbar.
- Der Stern federt beim Umschalten in 320 ms von der vorherigen Größe zur neuen Größe (mit kurzem Über- und Unterschwingen). Goldton, Stern-Größen und Klickfläche bleiben unverändert. Verschwindet die App beim Entfernen aus dem Favoriten-Workspace, klingt der Stern an der bisherigen Position kurz aus. Die Favoriten werden sofort gespeichert und alle Ansichten aktualisiert.
- Bei reduzierter Bewegung entfallen Bounce und Slide. Das gemeinsame Toast-Script und Stylesheet werden auch im Offline-Shell-Cache `shell-v35` gespeichert. Bestehende Offline-Pakete bleiben erhalten.

Prüfung: JavaScript-Syntax und beide Offline-Testreihen bestanden (inklusive Offline-Verfügbarkeit der beiden Toast-Dateien). Chromium bei 320, 390, 768 und 1280 px: Hinzufügen/Entfernen in Cards und Sidebar, Bounce, verschwindender Stern, Toast-Text, Schließen, automatische Ausblendung und reduzierte Bewegung geprüft. Aufgrund gesperrter lokaler URL-Navigation mit eingebettetem HTML/CSS/JS, Testkatalog, simuliertem localStorage und Offline-Client-Stub; produktive App-URLs und echter Service-Worker-Betrieb nicht geprüft.

## Neu in v34: Workspace-Übergänge (Depth & Scale)

- Die App-Übersicht tritt beim Öffnen einer App mit Skalierung auf 94 % und gedämpfter Deckkraft in den Hintergrund. Die neue App erscheint darüber mit einer Skalierung von 104,5 % auf 100 %. Beim Home-Button läuft der Effekt umgekehrt; die aktualisierte Übersicht erscheint wieder.
- Auch App-Wechsel nutzen zwei überlagerte Ebenen mit 320 ms Dauer und sanfter Ease-out-Kurve. Toolbar und Sidebar bleiben unabhängig davon. Bereits geladene iFrames werden wiederverwendet und behalten ihren Zustand.
- Schnelle Wechsel brechen die alte Animation kontrolliert ab. Nur die aktuelle Ebene ist bedienbar; nach dem Übergang werden inaktive Ebenen ausgeblendet. Bei reduzierter Bewegung erfolgt der Wechsel sofort.
- Initialer Start und Reload der App erfolgen ohne Eintrittsanimation. Offline-Auflösung bleibt vor der Erstellung neuer iFrames erhalten. Shell-Cache auf `shell-v34` erhöht; Offline-Pakete bleiben erhalten.

Prüfung: Beide Offline-Testreihen und JavaScript-Syntaxprüfung bestanden. Chromium bei 320, 390, 700, 768 und 1280 px: Dauer und Keyframes, Ebenenreihenfolge, Home-Rückkehr, schnelle Wechsel, iFrame-Zustand, Reload und reduzierte Bewegung geprüft. Tests mit eingebettetem HTML/CSS/JS, simuliertem localStorage, Offline-Client-Stub und Test-iFrames (srcdoc); produktive App-URLs und echter Service-Worker-Betrieb im Browser nicht geprüft.

## Neu in v33: Workspace-Sidebar

- Die Sidebar fährt beim Öffnen und Schließen in 240 ms ein bzw. aus. Auf Desktop passt sich der App-Bereich synchron an; mobil blendet die Abdunklung mit ein und aus. Bei aktivierter Systemeinstellung „Bewegung reduzieren“ entfällt die Animation. Geschlossene Sidebar-Elemente sind nicht fokussierbar.
- Aktive Sidebar-Favoriten verwenden denselben gedämpften Goldton (`#b7a06a`) wie die großen App-Cards. Stern-Größen und inaktive Sterne bleiben unverändert.
- Neben „APPS“ öffnet eine Lupe die standardmäßig ausgeblendete Suche und fokussiert das Eingabefeld. Erneuter Klick oder Escape im Suchfeld schließt die Suche, leert sie und stellt die Workspace-Liste wieder her. Workspace-Wechsel schließt die Suche ebenfalls; beim reinen Ein-/Ausblenden der Sidebar bleibt ihr Zustand erhalten. Die katalogweite Suche ist weiterhin auf 27 Treffer begrenzt.
- Shell-Cache auf `shell-v33` erhöht; vorhandene Offline-Pakete bleiben erhalten. Cache-Lifecycle-Test auf den neuen Versionsstand angepasst.

Prüfung: Beide Offline-Testreihen, JavaScript-Syntaxprüfung sowie Chromium-Tests bei 320, 390, 700, 768 und 1280 px bestanden (Animation in beide Richtungen, Sidebar-Layout, Such-Toggle, Fokus, Escape, Trefferlimit, Favoriten und reduzierte Bewegung). Wegen gesperrter URL-Navigation wurden HTML/CSS/JS eingebettet, ein Testkatalog und simulierter localStorage verwendet. Produktive URLs und echter Service-Worker-Betrieb im Browser wurden nicht getestet.

## Neu in v32: Workspace-Toolbar und App-Übersicht

- Die aktuelle Workspace-/App-Überschrift öffnet die Sidebar per Klick, Touch oder Tastatur. Ist die Sidebar schon sichtbar, bleibt sie geöffnet.
- Aktive Favoriten in großen Cards haben keinen sichtbaren Kreis mehr und verwenden einen dezenten, gedämpften Goldton. Sidebar-Sterne bleiben unverändert.
- Neben „Apps“ öffnet eine Lupe die zunächst ausgeblendete Katalogsuche und fokussiert das Eingabefeld. Erneuter Klick oder Escape schließt die Suche, löscht den Suchbegriff und stellt die Übersicht wieder her. Home und Workspace-Wechsel starten mit geschlossener Suche. Die Sidebar-Suche und beide 27-Treffer-Limits bleiben unverändert.
- Shell-Cache auf `shell-v32` erhöht; vorhandene Offline-Pakete bleiben erhalten.

Prüfung: Beide Offline-Testreihen und JavaScript-Syntaxprüfung bestanden. Chromium mit eingebetteten Projektdateien, Test-Repos, simuliertem localStorage und Test-iFrames: Toolbar-Klick und Tastaturbedienung, Such-Toggle, Fokus, Escape, 27-Treffer-Limits, Favoriten-Darstellung und bisherige Übersichtsfunktionen bei 320, 390, 700, 768 und 1280 px geprüft. Produktive App-URLs wurden nicht getestet.

## Neu in v31: Workspace-Suche, Übersicht und Favoriten

- Beide Workspace-Suchfelder zeigen höchstens 27 Treffer aus dem gesamten startbaren Repo-Katalog, nach bisheriger Nutzungsreihenfolge und Relevanz sortiert. Die Begrenzung gilt nur bei aktiver Suche.
- Ohne Suchbegriff erscheint „Zuletzt verwendet“ nur bei vorhandener gültiger Nutzungshistorie (maximal neun). Darunter stehen alle startbaren „Workspace Apps“ des gewählten Workspaces, in dessen Reihenfolge. Bei Erstbenutzung wird nur dieser Abschnitt angezeigt; er ersetzt den bisherigen Launcher-Fallback. Eine App kann in beiden Abschnitten erscheinen. Bei aktiver Suche werden nur die Suchergebnisse gezeigt.
- Cards erhalten oben links einen Favoriten-Stern, Sidebar-Zeilen rechts einen eigenen Favoriten-Button. Markiert: kleiner gelber Stern; unmarkiert: größerer grauer Stern. Die Sterne sind unabhängig von der App-Auswahl bedienbar, auch per Tastatur.
- Beide Ansichten verwenden dieselben Favoriten und dieselbe Reihenfolge wie die Hauptplattform (`localStorage.boilerRoom.favorites` und `favoriteOrder`). „Mein Workspace“ aktualisiert seine Mitglieder direkt; in Gruppen bleibt die Mitgliedschaft unverändert. Änderungen werden zwischen geöffneten Tabs synchronisiert.
- Shell-Cache auf `shell-v31` erhöht; `js/favorites.js` gehört jetzt zur Workspace-Shell. Vorhandene Offline-Pakete bleiben erhalten.

Prüfung: Beide Offline-Testreihen und JavaScript-Syntaxprüfung bestanden. Chromium mit eingebetteten Projektdateien, 40 startbaren Test-Repos, simuliertem localStorage und Test-iFrames: Suchlimit, Abschnittswechsel, Favoritenzustand, simulierte Persistenz und Storage-Ereignisse, Layout bei 320, 390, 700, 768 und 1280 px bestanden. Produktive URLs und echte tabübergreifende Browser-Persistenz konnten hier nicht getestet werden.

## Neu in v30: Workspace-App-Übersicht (historisch; in v31 angepasst)

- Der Workspace startet immer mit der App-Übersicht statt einer automatisch geöffneten App. Auch der Wechsel zwischen Workspaces zeigt die Übersicht.
- Das responsive Raster zeigt bis zu neun zuletzt im Workspace geöffnete Apps, neueste zuerst, ohne Duplikate. Vor der ersten Nutzung erscheinen bis zu neun startbare Apps aus dem Launcher in dessen Reihenfolge. Ist der Launcher leer, steht die Katalogsuche zur Verfügung.
- Beide Suchfelder durchsuchen den gesamten Katalog nach Apps mit gültiger `repo.url`, unabhängig von Favoriten oder Gruppen. Benutzte Treffer stehen nach Nutzungsreihenfolge vor unbenutzten Treffern; diese folgen der bestehenden Relevanzbewertung. Suchergebnisse sind nicht auf neun begrenzt. Ohne Suchbegriff bleibt die Sidebar auf den ausgewählten Workspace beschränkt.
- Erst die explizite App-Auswahl lädt den iFrame. Der Home-Button in der Toolbar zeigt die aktualisierte Übersicht; bereits geladene iFrames bleiben während der Sitzung erhalten. Reload und externer App-Link sind auf der Übersicht ausgeblendet.
- Die globale Nutzungshistorie liegt unter `localStorage.boilerRoom.workspaceRecentApps` als Liste von Repo-Labels. Sie wird bei expliziter App-Auswahl aktualisiert, nicht bei Reload. Entfernte oder nicht mehr startbare Repos werden bei der Anzeige ignoriert. Frühere `lastApps`-Einträge werden nicht als neue Nutzungshistorie interpretiert.
- Shell-Cache auf `shell-v30` erhöht; vorhandene Offline-Pakete bleiben erhalten. Ältere Beschreibungen zur automatischen App-Wiederherstellung und zur auf den Workspace begrenzten Suche sind durch diese Änderung überholt.

Prüfung: JavaScript-Syntax, beide Offline-Testreihen, Chromium mit eingebetteten Projektdateien, simuliertem localStorage und Test-iFrames (320, 390, 700, 768, 1280 px). Produktive URLs und Repos konnten nicht getestet werden.

## Neu in v29: Launcher-Aktionsleiste

- Mobil (bis einschließlich 620 px) erscheint „Verwalten“ nur als Zahnrad-Button; das Workspace-Label bleibt sichtbar. Auf dem Desktop bleibt „Verwalten“ neben dem Zahnrad stehen.
- In der Verwaltungs-/Listenansicht sind „+ App“ und „Workspace“ ausgeblendet. Info-Button und „Zurück“ (Pfeil mit Text) bleiben verfügbar; beim Wechsel zur App-Ansicht erscheinen beide ausgeblendeten Aktionen wieder.
- Der Workspace-Service-Worker bleibt unverändert auf `shell-v28`, da ausschließlich die Hauptplattform geändert wurde.

Geändert: `index.html`, `css/platform.css`, `js/launcher.js`, `README.md`.

## Neu in v28: Desktop-Layout des Offline-Managers

- App-Name und Offline-Status erhalten flexible, begrenzte Spalten; lange Manifest-Hinweise werden umgebrochen, ohne die Namensspalte zu verdrängen. Aktionsbuttons behalten ihren Platz.
- Die einspaltige Darstellung bis 640 px und die Versionsprüfungslogik bleiben unverändert.
- Shell-Cache auf `shell-v28` erhöht, damit das korrigierte CSS auch offline verfügbar ist. Installierte Pakete und Prüfergebnisse bleiben erhalten.

## Neu in v27: Versionsprüfung im Workspace-Offline-Manager

- Automatische Versionsprüfungen erfolgen ausschließlich beim Öffnen des Offline-Managers (einschließlich Neuladen und erneuter Navigation zur Seite), online für die Apps des aktuell ausgewählten Workspaces. Installierte Apps werden frühestens 24 Stunden, nicht installierte Apps frühestens 7 Tage (168 Stunden) nach der letzten Prüfung erneut geprüft. Dies gilt auch für Apps ohne Offline-Paket. Ein noch nicht geprüftes Manifest ist sofort fällig. Die lokale Suche beeinflusst den Prüfumfang nicht.
- Prüfergebnis und Zeitpunkt werden getrennt von den installierten Paketen im Service-Worker-Cache `offline-versions-v1` gespeichert. Das gilt auch für nicht installierte Apps, fehlende/ungültige Manifeste, `offline.mode: none` und momentan nicht erreichbare Manifeste. Die Ergebnisse bleiben über Seitenwechsel, Neuladen, Tab-Wechsel und Worker-Neustarts hinweg erhalten. Statisch nicht unterstützte Apps (andere Origins, Informationskarten) verursachen keine Netzwerkanfrage.
- Offline werden zuletzt gespeicherte Ergebnisse und lokale Paketdaten angezeigt; ohne Netzverbindung wird kein neuer Prüfzeitpunkt gesetzt. Workspace-Wechsel innerhalb des Managers, Fokus-/Sichtbarkeitswechsel, Wiederverbinden, Speicher- und Worker-Ereignisse sowie ein dauerhaft geöffneter Manager lösen keine automatischen Manifestabfragen aus. Bei solchen Ereignissen wird nur der gespeicherte Status angezeigt bzw. aktualisiert.
- „Versionen prüfen“ im Panel-Kopf startet online eine sofortige manuelle Prüfung des ausgewählten Workspaces, unabhängig vom 24-Stunden- bzw. 7-Tage-Intervall. Jede manuelle Prüfung setzt den letzten Prüfzeitpunkt neu; das passende Intervall beginnt von diesem Zeitpunkt an erneut. Der letzte Prüfzeitpunkt erscheint an jeder geprüften App. Ein vorübergehend nicht erreichbares Manifest kann so erneut geprüft werden.
- „Version x verfügbar“ verwendet `version_name` (ansonsten `version`) für erkannte Updates. „Alle Aktualisieren“ erscheint nur, wenn Updates vorhanden sind, und aktualisiert ausschließlich diese installierten Pakete im ausgewählten Workspace. „Bereitstellen“ bleibt für fehlende oder zu reparierende Pakete zuständig. Einzelupdates bleiben möglich.
- Eine ausdrücklich gestartete Bereitstellung, Reparatur oder Aktualisierung ruft das Live-Manifest zur sicheren Download-Transaktion erneut ab und aktualisiert das Prüfergebnis. Fehlgeschlagene Paketdownloads lassen vorher installierte Dateien unverändert. Die 24-Stunden-/7-Tage-Sperre gilt für automatische Versionsprüfungen, nicht für explizite Installationsvorgänge.
- Die Shell wird auf `shell-v27` angehoben. Die bereits installierten Pakete und der lokale Offline-Index bleiben erhalten. Nach dem Deployment alle bisherigen Workspace-Tabs/PWA-Fenster schließen und online erneut öffnen, damit der neue Worker aktiviert wird.

## Neu in v25: App-eigene `boiler-room.json`

`der Boiler Room` bleibt App-Store und Launcher. Der Workspace (`workspace/`) verwaltet die Offline-Pakete für Favoriten, Gruppen und den gesamten Katalog. Die bisherige Konfiguration `repo.offline` entfällt vollständig; bestehende Einträge in der produktiven `repos.js` können dieses Feld entfernen. Der einzige Einstieg ist `repo.url`. Der Launcher selbst öffnet weiterhin die Original-URL.

### App konfigurieren

```js
{
  label: 'Textanalyse',
  type: 'tool',
  groups: ['dev'],
  url: 'https://myprojectpages.github.io/Textanalyse/',
  boiler_room_pwa: true // seit v41 für den Offline-Manager erforderlich
}
```

Der Offline-Manager sucht `boiler-room.json` im App-Verzeichnis: bei `/Textanalyse/` oder `/Textanalyse` unter `/Textanalyse/boiler-room.json`, bei `/Textanalyse/app.html` ebenfalls dort. Relative Repo-URLs werden wie bisher relativ zum Plattform-Stamm aufgelöst. Eine URL ohne Dateiendung wird als Verzeichnis interpretiert; für HTML-Dateien eine konkrete URL mit Endung verwenden. Die Manifest-Dateien werden relativ zum Manifest-Verzeichnis aufgelöst, nicht relativ zum Plattform-Stamm.

Die mitgelieferte `boiler-room.example.json` entspricht der Vorlage des Nutzers. Beispiel für die Offline-Demo:

```json
{
  "schema_version": 2,
  "version": 1,
  "version_name": "1.0.0",
  "created": "2026-11-24",
  "updated": "2026-11-25",
  "tags": ["Offline", "Lokal", "Notizen"],
  "offline": { "mode": "full", "limitations": [] },
  "files": ["index.html", "style.css", "app.js"],
  "changelog": "CHANGELOG.md"
}
```

- `schema_version: 2` und eine nichtnegative ganzzahlige `version` sind erforderlich. Bei jeder Änderung am Paket `version` erhöhen. `version_name` ist die lesbare Versionsbezeichnung; weitere Metadaten bleiben im gespeicherten Manifest erhalten.
- `offline.mode`: `full` = vollständig, `partial` = eingeschränkt (mit sichtbaren `limitations`), `none` = nicht zentral bereitstellbar. Nur vollständig gespeicherte `full`-Pakete zählen zur vollständigen Workspace-Abdeckung.
- `files`: alle benötigten statischen Dateien mit relativen Pfaden im App-Verzeichnis, einschließlich CSS, JS, Icons, Webmanifest, ggf. Daten und Unterverzeichnissen. Der HTML-Einstieg aus `repo.url` und `boiler-room.json` werden automatisch zusätzlich gespeichert. Maximal 500 verschiedene URLs einschließlich dieser beiden Dateien. Querystrings müssen exakt passen. `changelog` ist Metadatum; soll die Datei offline verfügbar sein, muss sie zusätzlich in `files` stehen.
- Der Offline-Manager prüft Manifeste gemäß dem oben beschriebenen Intervall und erkennt Änderungen an Version, Modus, Einschränkungen oder Dateiliste. Offline werden der letzte Prüfstand und die tatsächlich gespeicherte Paketversion angezeigt.

### Hosting und Grenzen

HTTPS oder localhost und Service Worker/CacheStorage sind erforderlich. Der Workspace-Service-Worker bleibt unter `workspace/`. Die App-Dateien müssen öffentlich und unter derselben Origin (Protokoll, Host, Port) wie Boiler Room erreichbar sein. Damit können beispielsweise mehrere Projektverzeichnisse auf derselben GitHub-Pages-Origin verwaltet werden. Eine App unter `workspace/apps/<app>/` wird direkt gestartet. Apps in anderen Verzeichnissen derselben Origin werden über einen stabilen, virtuellen Pfad `workspace/offline-apps/…/` aus dem Cache gestartet; das Original in `repo.url` bleibt unverändert. Relative Ressourcenpfade und deklarierte relative Navigation funktionieren dabei; absolute/root-relative Pfade, hartcodierte Basispfade, eigene Service Worker, pfadgebundene App-Daten, APIs und dynamische Routen können zusätzliche Anpassungen an der App erfordern. Es findet kein HTML-/JS-Rewriting statt. Nur vertrauenswürdige eigene Apps verwenden. Andere Origins können nicht sicher zentral offline gestartet werden; dort muss die App selbst ihren Offlinebetrieb über einen eigenen Service Worker bereitstellen. Die normale Online-URL bleibt nutzbar.

Keine Authentifizierung, Weiterleitungen (außer der üblichen Verzeichnis-URL, die direkt mit abschließendem Slash angefragt wird), fremden Ressourcen oder `Cache-Control: private/no-store`. Die Dateien werden nicht automatisch aus HTML extrahiert. App-spezifische Abhängigkeiten und tatsächliche Offline-Fähigkeit müssen vom App-Autor geprüft werden. Die Plattform kann nur die deklarierten Dateien prüfen und speichern.

### Offline-Manager und Migration

Der Manager bleibt aus der Workspace-Sidebar erreichbar. Einzel-/Sammelbereitstellung, Reparatur, Versionsupdate und Entfernen bleiben erhalten. Updates werden atomar gespeichert; bei einem fehlgeschlagenen Download bleibt das alte Paket erhalten. Installierte Pakete können offline entfernt werden, ohne Favoriten oder App-Nutzerdaten zu löschen. Speicher ist browserprofilbezogen und kann vom Browser freigegeben werden.

Produktive `repos.js` und eigene Ressourcen erhalten; `repo.offline` wird ignoriert und kann gelöscht werden. Jede kompatible App benötigt eine eigene `boiler-room.json`. Bestehende v24-Pakete werden nicht pauschal gelöscht; sie bleiben nur dann als Offline-Einstieg nutzbar, wenn ihre gespeicherte URL zu `repo.url` passt. Sie können nach dem Manifest-Update neu bereitgestellt oder entfernt werden. Aktuelle Shell: `shell-v54`. Nach dem Deployment alle alten Workspace-Tabs/PWA-Fenster schließen und online erneut öffnen, damit der neue Worker aktiviert wird.

Beispiel: `workspace/apps/offline-demo/` enthält den Notizblock samt Manifest und Changelog. Bei produktiver `repos.js` kann er optional als normaler Repo-Eintrag mit `url: 'workspace/apps/offline-demo/index.html'` und `boiler_room_pwa: true` aufgenommen werden.

### Prüfung

`node tests/offline.test.cjs` prüft die Manifest-Suche und -Validierung, fehlende und nicht erreichbare Manifeste, Modi, den simulierten Service-Worker-Lebenszyklus, die Offline-Shell, direkte und gespiegelte App-Dateien, atomare Updates mit Rollback, Reparatur, Entfernung und Cache-Isolation. Zusätzlich werden tägliche positive und negative Prüfergebnisse, manuelle Prüfungen, persistente Offline-Prüfergebnisse und parallele Anfragen geprüft. `node tests/offline-manager.test.cjs` testet die Manager-Bedienlogik in einer simulierten DOM-Umgebung. JavaScript-Syntaxprüfung für alle JS-Dateien. Reale App-Deployments und Offline-Kaltstarts auf Endgeräten müssen separat geprüft werden; die produktive `repos.js` und produktive App-Dateien liegen nicht in diesem ZIP vor.

## Neu in v23 (historisch): Workspace-PWA

- Eigenständige installierbare App unter `workspace/index.html` mit Manifest, `db`-Icons (192/512 px, maskable, Apple Touch), eigenem App-Namen und `display: standalone`. Das Manifest der Hauptplattform bleibt unverändert.
- In unterstützten Browsern erscheint „Workspace installieren“ in der Sidebar, sobald der Browser den nativen Installationsdialog anbietet. Alternativ Browser-Menü verwenden; iOS/iPadOS: Safari → Teilen → Zum Home-Bildschirm.
- HTTPS (oder localhost) erforderlich. Alle Workspace-Dateien und die bestehenden gemeinsamen JS-Dateien müssen auf demselben Host liegen. Der Service Worker wird mit Scope `workspace/` registriert; kein Root-Service-Worker nötig.
- Nach erfolgreicher Erstinstallation ist die Workspace-Oberfläche offline verfügbar. Die produktive `repos.js` und die gemeinsame Schrift werden bei erfolgreichem Abruf zwischengespeichert; der Katalog wird online aktualisiert. App-Bilder können offline fehlen. Eingebettete Apps, deren API-Aufrufe und die Hauptplattform werden bewusst nicht offline gecacht. Die Apps benötigen ggf. weiterhin eine Internetverbindung.
- `?group=dev`, Workspace-Auswahl, letzte App, Favoriten und `localStorage.boilerRoom` bleiben unverändert; der Manifest-Startpunkt enthält keine fest vorgegebene Gruppe. Die installierte App öffnet daher den zuletzt verwendeten Workspace.
- Neue Shell-Versionen werden automatisch erkannt und nach Schließen aller vom bisherigen Worker kontrollierten Seiten aktiviert. Bei zukünftigen Änderungen an gecachten Shell-Dateien den Versionsnamen `shell-v23` in `workspace/sw.js` erhöhen und den Worker mit ausliefern. Nur eigene, versionsbezogene Workspace-Caches werden bereinigt. Andere Service Worker und Caches bleiben erhalten.
- Bestehende Browser-/PWA-Storage-Regeln gelten: auf demselben Origin und im selben Browserprofil wird derselbe Storage-Schlüssel verwendet; insbesondere iOS kann Home-Screen-Web-Apps getrennt speichern.

Geändert: `workspace/index.html`, `workspace/workspace.css`, `README.md`. Neu: `workspace/manifest.webmanifest`, `workspace/sw.js`, `workspace/pwa.js`, `workspace/icons/`.

Prüfung v23: JavaScript-Syntax, Manifest und Icon-Abmessungen sowie simulierte Service-Worker-Lifecycle- und Fetch-Tests (Offline-Shell, Deep-Links, Katalog-Aktualisierung, Cache-Isolation) bestanden. Chromium blockiert lokale URL-Navigation in der Testumgebung (`ERR_BLOCKED_BY_ADMINISTRATOR`); die tatsächliche Browserinstallation und der Offline-Start auf einem Gerät wurden daher nicht geprüft.

## Neu in v22: repo.workspace (historisch; ab v53 wieder `groups`)

- Die kanonische Workspace-Zuordnung eines Repos heisst `workspace` statt `group`.
- Einzelne ID: `workspace: 'dev'`; mehrere IDs: `workspace: ['dev', 'cards']`.
- In der produktiven `repos.js` die bisherigen Zuordnungen `group` bzw. `groups` in `workspace` uebertragen. Die Datei ist nicht Bestandteil des ZIPs.
- Rueckwaertskompatibilitaet: Fehlt `workspace`, werden `group` und `groups` wie bisher ausgewertet. Ist `workspace` vorhanden, hat es Vorrang, auch bei `[]` oder `null` (keine Zuordnung).
- `originrepogroups`, Gruppen-IDs, `workspace/index.html?group=dev`, `localStorage.boilerRoom` und die kuratierte Sortierung bleiben unveraendert. Die zentrale Funktion `B.data.groupIds` wird weiterhin von Bibliothek, Entdecken-Metadaten und Workspace verwendet.

Geaendert: `js/data.js`, `README.md`.

Pruefung v22: JavaScript-Syntax und Node.js-Datenmodelltests fuer einzelne/mehrere IDs, Altformat, Vorrang des neuen Feldes, leere Zuordnungen, nicht definierte Gruppen und Fallback-Repos bestanden. Kein erneuter Browsertest; die produktive `repos.js` liegt nicht vor.

## Neu in v21 (historisch): Repo-Gruppen nur in der Bibliothek

- Entdecken zeigt keine Repo-Gruppen-Karten, gruppenspezifischen Regale oder Workspace-Gruppenlinks mehr. Highlights, Typ- und Tag-Regale sowie Gruppenangaben als Metadaten einzelner Apps bleiben erhalten.
- In der kuratierten Bibliothek bleibt die Reihenfolge der einzelnen Apps aus `originrepos` erhalten. Jede Gruppe erscheint genau einmal unmittelbar nach ihrer ersten sichtbaren Mitglieds-App. Bei mehreren Gruppen derselben App gilt die Reihenfolge des Gruppenkatalogs. Gruppen ohne sichtbare Mitglieds-App stehen am Ende (bei Typfiltern werden nicht passende Gruppen weiterhin ausgeblendet).
- Die Regel gilt in Karten-, Listen- und Icon-Ansicht. Namens-, Typ- und Jahressortierung sowie Suchrelevanz bleiben unverändert. Gruppen öffnen weiterhin `workspace/index.html?group=<id>`.
- Workspace, Launcher, produktive `repos.js` und `localStorage.boilerRoom` bleiben unverändert.

Geändert: `js/discover.js`, `js/render.js`, `js/groups.js`, `css/groups.css`, `README.md`.

Prüfung v21: JavaScript-Syntax und Chromium mit eingebetteten Projektdateien und Demo-Repos bei 320, 390, 768 und 1280 px. Kuratierte Reihenfolge, Mehrfachzugehörigkeit, leere Gruppen, Typfilter, Suche, Namenssortierung, drei Bibliotheksansichten, Entdecken ohne Gruppenregale, App-Vorschau, Workspace-Links, Deep-Link-Persistenz und iFrame-Keep-alive geprüft. Produktive Repos und echte URL-Navigation sind nicht Teil des Tests.

## Neu in v20 (historisch): Repo-Gruppen als Workspace

- Unter **Entdecken** gibt es nach den Highlights eine horizontal scrollbare Reihe „Repo-Gruppen“. Die vorhandenen App-Regale bleiben erhalten; auch die Titel der gruppenspezifischen Regale verlinken auf den jeweiligen Workspace.
- In der **Bibliothek** stehen die Gruppenkarten wieder zur Verfügung, standardmäßig vor den einzelnen Apps, in allen drei Ansichten (Karten, Liste, Icons). Apps bleiben einzeln erreichbar. Die Karten zeigen Gruppenname, Anzahl der Apps und vorhandene Gruppenbilder bzw. Collagen (`img: 'all'`, `preview: 'all'`). Ohne Bild steht das Gruppensymbol als Fallback bereit.
- Suche, Typfilter und Sortierung berücksichtigen auch Gruppen. Die Suche findet Gruppen anhand eigener Metadaten und ihrer enthaltenen Apps; Mitgliedertreffer stehen in der Relevanz unter direkten App-Titeltreffern. Ein Typfilter zeigt eine Gruppe, wenn sie mindestens eine App dieses Typs enthält. Beim Öffnen wird immer die vollständige Gruppe geladen. Gruppen erhalten keinen Favoritenstern; der Launcher bleibt unverändert.
- Gruppen sind normale Links im selben Tab, z. B. `workspace/index.html?group=dev`. Das alte Kreis-/Orbit-Menü und dessen Styles sind entfernt. Die Vorschau einzelner Apps unter Entdecken bleibt erhalten.
- Die Gruppen werden zentral aus den vorhandenen `originrepogroups`, `repo.group` und `repo.groups` gebildet; auch mehrere Gruppen pro Repo, leere Gruppen, nicht separat definierte Gruppen und IDs mit Sonderzeichen funktionieren.
- Eine gültige Gruppen-ID im URL-Parameter `group` hat beim Start Vorrang vor `localStorage.boilerRoom.workspace.selected`. Die zuletzt geöffnete App dieser Gruppe wird wiederhergestellt, sonst die erste startbare App. Ohne gültigen Parameter gilt weiterhin der gespeicherte Workspace (beim ersten Start: Favoriten). Unbekannte Parameterwerte werden ignoriert und durch die gültige Auswahl ersetzt bzw. entfernt.
- Die Gruppenauswahl im Workspace aktualisiert den URL-Parameter über `history.replaceState`, ohne zusätzliche Verlaufseinträge. Beim eigenen Favoriten-Workspace entfällt `group`. Die bisherige Persistenz und iFrame-Wiederverwendung bleiben erhalten.

Geändert: `index.html`, `js/data.js`, `js/groups.js`, `js/render.js`, `js/discover.js`, `css/groups.css`, `workspace/workspace.js`, `README.md`. Die produktive `repos.js` bleibt unverändert.

Prüfung v20: JavaScript-Syntax; Chromium mit eingebetteten Projektdateien und Demo-Repos bei 320, 390, 768 und 1280 px; Gruppenlinks per Maus/Tastatur, Scroll-Drag ohne unbeabsichtigtes Öffnen, Collagen, Suche, Filter, Namenssortierung, alle drei Bibliotheksansichten, unveränderte App-Vorschau und Launcher, Deep-Link-Priorität, Sonderzeichen, ungültige/leere Gruppen, Wiederherstellung der letzten App und iFrame-Keep-alive. Direkte URL-Navigation war administrativ gesperrt, deshalb wurden Linkaktivierung, URL/History und Storage simuliert. Produktive Repos und Assets wurden nicht getestet.

## Neu in v19 (historisch): Workspace im Launcher

- Der Workspace-Link befindet sich direkt rechts neben dem Info-Tooltip in der Launcher-Aktionsleiste. Auf schmalen Bildschirmen wird er als kompakter Icon-Link dargestellt; der zugängliche Name bleibt erhalten.
- Die Hauptnavigation hat wieder vier Einträge. Der Workspace öffnet weiterhin seine eigenständige Seite im selben Tab.
- Workspace-eigener Vollbild-Button, Fullscreen-Steuerung und zugehörige CSS-Regeln sind entfernt. Eingebettete Apps dürfen weiterhin selbst Vollbild anfordern.
- Gruppenwahl, Suche, Favoriten, iFrame-Keep-alive und `localStorage.boilerRoom` bleiben unverändert.

Geändert: `index.html`, `css/platform.css`, `workspace/index.html`, `workspace/workspace.css`, `workspace/workspace.js`, `README.md`.

Prüfung v19: Chromium mit eingebetteten Projektdateien und Demo-Repos bei 320, 390, 540, 768 und 1280 px im Launcher; vier Navigationseinträge, Linkposition, Info-Tooltip, Verwalten und Abschnittswechsel. Workspace-Regression bei 320, 390, 700, 768 und 1280 px: Suche, Gruppen, Persistenz, iFrame-Keep-alive und erhaltene iFrame-Vollbildberechtigung. Keine Laufzeitfehler. Produktive Repos, Assets und echte URL-Navigation wurden nicht getestet.

## Neu in v18 (historisch): Workspace-Sidebar und Vollbild

- `db` als Brand-Mark für „der Boiler“, darunter der Untertitel „der Boiler Room“.
- Der Sidebar-Header ist selbst die Workspace-Auswahl: aktueller Gruppenname, Brand-Mark und Chevron bilden die gesamte Klickfläche des nativen Dropdowns. Der separate Gruppen-Picker entfällt. Auf kleinen Bildschirmen bleibt der Schließen-Button neben dem Header erhalten; auf Desktop wird die Sidebar über die Toolbar gesteuert.
- Die App-Suche verwendet dieselbe Relevanzbewertung wie die Bibliothek. Titel haben Vorrang vor Tags, Beschreibung, Typ, Status und Jahr. Umlaute, Groß-/Kleinschreibung, mehrfacher Leerraum und kombinierte Suchbegriffe werden wie in der Bibliothek berücksichtigt. Treffer werden nach Relevanz sortiert, bei Gleichstand gilt die bisherige Workspace-Reihenfolge. Die Suche filtert nur die aktuelle Gruppe bzw. Favoriten; der Zähler zeigt Treffer/Gesamtanzahl. Die geöffnete App bleibt dabei erhalten. X oder Escape löschen den Suchbegriff, Enter übernimmt die Suche. Beim Gruppenwechsel wird die temporäre Suche zurückgesetzt.
- Der neue Toolbar-Button schaltet den gesamten Workspace über die native Fullscreen API ins Vollbild und zurück. Sidebar und Toolbar bleiben verfügbar; Symbol, Tooltip und ARIA-Status werden bei Änderungen (auch externem Vollbildende) synchronisiert. Bei fehlender API oder blockiertem Vollbild gilt die Browserbeschränkung; es wird kein Vollbild vorgetäuscht.
- `localStorage.boilerRoom`, Favoriten, Workspace-Persistenz und iFrame-Keep-alive bleiben unverändert. Suchtext und Vollbild sind bewusst nicht persistent.

Neu: `js/search-relevance.js` (gemeinsame, aus der Bibliothek ausgelagerte Suchbewertung). Geändert: `index.html`, `js/search.js`, `workspace/index.html`, `workspace/workspace.css`, `workspace/workspace.js`, `README.md`. Beim Update auch die geänderten Dateien im Stammverzeichnis und `js/` übernehmen, nicht nur `workspace/`.

### Prüfung v18

- Chromium mit lokal eingebettetem App-Testinhalt und simuliertem Storage: Suche nach Titel, Tags, Jahr, Status und mehreren Begriffen, Relevanz, Umlaute, Trefferzählung, kein Treffer, Gruppenwechsel, Such-Reset und mobile Escape-Behandlung. Vollbild-Eintritt und -Austritt über die echte Fullscreen API geprüft.
- Regressionstest der v17-Funktionen (Gruppen, Favoriten, Persistenz, iFrame-Keep-alive, Reload und mobile Navigation) bei 320, 390, 700, 768 und 1280 px. JavaScript-Syntax und ZIP-Integrität geprüft.
- Produktive `repos.js`, Assets, externe App-Aufrufe, Safari und reale Mobilgeräte sind nicht Bestandteil der Tests.

## Neu in v17 (historisch): Eigenständiger Workspace

Der Workspace-Link (seit v19 im Launcher) öffnet `workspace/index.html` als eigene Seite. Alternativ ist die App direkt unter `boiler-room/workspace/` erreichbar. Die Oberfläche besteht aus `workspace/index.html`, `workspace/workspace.css` und `workspace/workspace.js`; sie benutzt wie die Plattform klassische Skripte ohne Framework oder Build.

### Workspace-Auswahl und Apps

- Beim ersten Start ist **Mein Workspace** aktiv: die vorhandenen Favoriten in ihrer gespeicherten `favoriteOrder` (weitere Favoriten folgen am Ende). Keine zweite Favoritenliste.
- Das Dropdown übernimmt alle Gruppen aus `originrepogroups` bzw. `B.data.repogroups`. Die Mitgliedschaft folgt dem vorhandenen `repo.group`; zusätzlich werden Gruppen-Arrays unter `repo.group` oder `repo.groups` unterstützt. Zugeordnete, aber nicht definierte Gruppen erscheinen unter ihrer ID.
- Die Sidebar listet alle Repos der gewählten Gruppe mit Namen, Bild bzw. Symbol und Typ. Repos ohne URL zeigen ihre Beschreibung statt eines iFrames. Leere Gruppen und leere Favoriten erhalten eigene Leerzustände.
- App-Wechsel ohne Neuladen des Workspace: Ein iFrame wird erst beim ersten Öffnen angelegt und beim Wechsel nur ausgeblendet. Dadurch bleiben laufende App-Zustände während dieser Sitzung erhalten. Die Toolbar bietet ein manuelles Neuladen der App (Start-URL) und Öffnen der Start-URL in einem separaten Tab.
- Desktop: ein- und ausblendbare Sidebar. Bis 700 px: seitlicher Drawer mit Schließen per Hintergrund, Escape oder App-Auswahl. Die App belegt dann die gesamte verfügbare Inhaltsbreite.
- Relative URLs und Bilder werden wie auf der Hauptseite relativ zum Boiler-Room-Stammverzeichnis aufgelöst. App-URLs müssen HTTP(S) sein; lokale `file:`-URLs sind für die lokale Entwicklung ebenfalls akzeptiert.

### Gemeinsame Persistenz

`localStorage.boilerRoom` bleibt der einzige Persistenzschlüssel der Plattform. Der zusätzliche Untereintrag ist beispielsweise:

```json
{
  "workspace": {
    "selected": "group:dev",
    "app": "Clipwerk",
    "lastApps": { "favorites": "Wetter", "group:dev": "Clipwerk" },
    "sidebarCollapsed": false
  }
}
```

`selected` ist `favorites` oder `group:<Gruppen-ID>`. Die gespeicherte App wird beim Start wieder geöffnet; pro Gruppe wird die letzte Auswahl separat gespeichert. Ohne gültige Auswahl öffnet sich die erste startbare App (sonst der erste Informationseintrag bzw. der Leerzustand). Entfernte Gruppen fallen auf die Favoriten zurück. Desktop-Sidebar-Zustand wird gespeichert; der mobile Drawer bleibt beim Seitenstart geschlossen. Favoritenänderungen aus anderen Tabs werden im Workspace übernommen. `js/storage.js` liest vor Zugriffen den aktuellen Speicherstand, damit Änderungen an Workspace und Plattform-Einstellungen nicht durch eine alte Kopie des Gesamtobjekts verloren gehen. Gleichzeitige konkurrierende Schreibvorgänge sind damit nicht transaktional abgesichert. Vorhandene weitere Felder bleiben erhalten, der frühere `launcherView`-Eintrag und die alten Einzel-Schlüssel werden weiterhin entfernt.

Der Workspace und die Hauptseite müssen unter derselben Origin (Schema, Host, Port) laufen, damit beide auf denselben Storage zugreifen. Bitte über einen Webserver betreiben, nicht direkt per `file://`. Beim Neuladen werden Auswahl und Sidebar wiederhergestellt; der interne App-Zustand nach einem Seitenreload hängt weiterhin von der App selbst ab.

### iFrame-Berechtigungen

Die iFrames besitzen bewusst **kein `sandbox`-Attribut**. `allow` delegiert u.a. Vollbild, Autoplay, Kamera, Mikrofon, Geolocation, Zwischenablage, Gamepad und Sensoren; `allowfullscreen` ist zusätzlich gesetzt. Nur eigene bzw. vertrauenswürdige Apps in den Repo-Katalog aufnehmen. Browser-Sicherheitsregeln, Nutzerfreigaben, HTTPS-Anforderungen, Same-Origin-Policy, übergeordnete Permissions-Policy und Drittanbieter-Speicherregeln bleiben wirksam. Insbesondere können `X-Frame-Options` oder CSP `frame-ancestors` auf dem Zielserver die Einbettung verhindern. In diesem Fall können Apps über das Toolbar-Symbol separat geöffnet werden. Cross-Origin-Apps können nicht automatisch den Boiler-Room-Storage lesen. Es wird kein Sicherheitsmechanismus umgangen.

Geändert: `index.html`, `css/platform.css`, `js/storage.js`. Neu: `workspace/index.html`, `workspace/workspace.css`, `workspace/workspace.js`.

### Prüfung v17

- JavaScript-Syntax und ZIP-Integrität geprüft.
- Chromium offline mit eingebetteten Test-Apps und simuliertem Storage bei 320, 390, 700, 768 und 1280 px: Favoritenreihenfolge, alle Gruppenauswahlen, leere Gruppen, Informationseinträge, letzte App pro Gruppe, Wiederherstellung des Workspace, Erhalt von App-Eingaben beim Wechsel, expliziter Reload, iFrame-Attribute, Drawer, Storage-Änderungsereignisse und Erhalt anderer Einstellungen geprüft. Hauptnavigation auf 320 px auf Überlauf geprüft.
- Direkte URL-Navigation wurde von der Browserumgebung blockiert. Produktive `repos.js`, Bilder und produktive iFrame-Serverheader waren nicht verfügbar. Echte Cross-Origin-Aufrufe, Berechtigungsdialoge, Safari und physische Mobilgeräte wurden nicht getestet.

## Neu in v16: Bibliothek – violette Filter-Akzente

- Ansicht, Sortierung, Suche und der Alle-Chip beim Fokus verwenden die vorhandene Bibliotheksfarbe `--violet-base` (#b78aff) sowie die zugehörigen Rahmen- und Glow-Variablen.
- Auch aktive Nicht-Standardoptionen und der Fokus innerhalb der Dropdowns sowie das Suchsymbol und Löschsymbol folgen dem violetten Akzent.
- Die Typ-Chips behalten ihre Farben: Games orange, Tools cyan, Misc grün. Standardwerte bleiben neutral und alle Filter bleiben 36 px hoch.
- Keine Änderungen an Filterlogik, Persistenz, Hauptmenü oder Launcher.

Geändert: `css/controls.css`, `css/platform.css`.

Prüfung: Chromium mit Demo-Daten bei 320, 390, 768 und 1280 px: Farbzustände, Dropdown-Optionen, Typfarben, 36-px-Höhe, Suche und Rücksetzen erfolgreich getestet. Physische Mobilgeräte und Safari wurden nicht getestet.

## Neu in v15: Bibliothek – Filter-Akzente

- Chips, Ansichts- und Sortierbuttons sowie Suche sind exakt 36 px hoch und haben denselben dezenten grauen Hintergrund, abgerundete Rahmen und neutrale Grundfarbe.
- Standardwerte: Alle, Karten, kuratierte Reihenfolge und leere Suche. Diese sind ohne Farbakzent; der ausgewählte Alle-Chip hat eine neutrale Markierung.
- Abweichende Werte werden ohne Leuchtschein farbig markiert: Games orange, Tools cyan, Misc grün; Ansicht, Sortierung und Suche cyan. Die Chip-SVGs übernehmen die Textfarbe.
- Bei Fokus oder geöffnetem Dropdown leuchtet der jeweilige Akzent; nach Fokusverlust bleibt nur die normale Farbanzeige abweichender Werte. Die Standardwerte erscheinen wieder neutral. Die Suche färbt auch das Löschsymbol ein.
- Bis 860 px stehen die Chips in einer eigenen Zeile, die beiden Dropdowns und die Suche gemeinsam darunter. Bis 620 px bleiben die Typ-Chips wie bisher reine Icons und die Suche nutzt 16 px Schriftgröße gegen iOS-Eingabezoom.
- Die bisherige Filterlogik und Persistenz bleiben unverändert. Die Launcher-Suche ist nicht von den neuen Bibliotheksstilen betroffen.

Geändert: `css/controls.css`, `css/views.css`, `css/platform.css`, `js/views.js`.

### Prüfung v15

- Chromium mit Demo-Repos, simuliertem Storage und Bildschirmbreiten 320, 390, 768 und 1280 px: exakte Höhe und Grundfarbe aller Filter, Fokus/Glow, Nicht-Standardwerte, Rücksetzen, Suchtreffer und automatische Chip-Rücksetzung geprüft. Zusätzlich v14-Regressionstests für Ansicht, Sortierung, Menüs, Tastaturbedienung und Launcher-Zurück-Icon bestanden.
- JavaScript-Syntax und ZIP-Integrität geprüft. Physische Mobilgeräte und Safari wurden nicht getestet.

## Neu in v14: Launcher-Zurück-Pfeil und Bibliotheks-Dropdowns

- Der Verwalten-Toggle zeigt in der Listenansicht einen SVG-Linkspfeil neben **Zurück**. Beim Wechsel zur App-Ansicht erscheint wieder das Listen-Symbol neben **Verwalten**.
- Die bisherigen Selects `viewSelect` und `librarySort` sind jetzt zwei kompakte Icon-Buttons. Das SVG des aktuellen Werts ist das einzige sichtbare Element im geschlossenen Zustand.
- Die Menüs zeigen SVG-Icons, ausgeschriebene Optionen und ein Häkchen am aktiven Eintrag. Karten, Liste, Icons sowie kuratierte Reihenfolge, Name A–Z, neueste zuerst und Typ A–Z bleiben erhalten.
- Die beiden Buttons bleiben zusammen. Die Dropdowns werden am Bildschirmrand horizontal begrenzt und bei Bedarf oberhalb des Buttons geöffnet. Bei wenig Platz scrollt das Menü intern.
- Maus, Touch und Tastatur (Pfeile, Home/End, Enter, Escape, Tab) werden unterstützt. Außerhalb antippen oder den Bereich wechseln schließt das Menü. Die Bibliotheksansicht bleibt wie bisher gespeichert; die Sortierung bleibt flüchtig.

Geändert: `index.html`, `css/controls.css`, `css/views.css`, `css/platform.css`, `js/views.js`, `js/platform.js`, `js/launcher.js`.

### Prüfung v14

- Chromium mit Demo-Repos und simuliertem Storage: 320, 390, 768 und 1280 px. Alle Ansichts- und Sortieroptionen, SVG-Status, Reihenfolge, gespeicherte Ansicht, Menüposition, Maus-/Touch-Auswahl, Tastaturbedienung, Schließen und Launcher-Toggle inklusive Iconwechsel geprüft. JavaScript-Syntax geprüft.
- Physische Mobilgeräte und Safari wurden nicht getestet.

## Neu in v13: Launcher – Verwalten / Zurück und mobiles Listen-Drag&Drop

- Der Verwalten-Toggle heißt in der Listenansicht **Zurück**, in der App-Ansicht **Verwalten**. Der flüchtige Zustand aus v10 bleibt unverändert.
- Auf Touch-Geräten ist der Punktgriff in jeder Listenzeile eine eigene, mindestens 44 px breite Drag-Fläche. Bereits bei `touchstart` wird die native Textauswahl bzw. Scrollgeste am Griff unterbunden; außerhalb des Griffs bleibt normales Scrollen möglich.
- Direktes Ziehen ab 8 px Bewegung oder Gedrückthalten für 460 ms startet die Sortierung mit einer schwebenden Zeilenvorschau. Am Bildschirmrand scrollt die Seite während des aktiven Ziehens kontrolliert mit.
- Die Reihenfolge wird beim Loslassen gespeichert. Bei Abbruch wird die ursprüngliche Reihenfolge wiederhergestellt. Sortierung bleibt wie bisher auf die jeweilige Typgruppe beschränkt; Desktop-Drag&Drop bleibt nativ.
- Der Info-Tooltip erläutert den Punktgriff. Beim Verlassen des Launchers wird eine laufende Geste beendet.

Geändert: `js/launcher.js`, `js/drag.js`, `js/platform.js`, `css/platform.css`.

### Prüfung v13

- Chromium mit Demo-Repos und simuliertem Storage: 320, 390, 768 und 1280 px, leerer Launcher sowie Listen mit 4, 10 und 12 Apps. Toggle-Beschriftung, direkte Touch-Sortierung, Long-Press, Textauswahl, Abbruch, Persistenz, normale Scrollgeste und automatisches Scrollen am Rand, Gruppengrenzen, App-Öffnen und Entfernen geprüft. Bestehende App-Symbol-Sortierung und natives Desktop-Listen-Drag&Drop ebenfalls geprüft.
- JavaScript-Syntax aller Module geprüft. Physische Mobilgeräte und Safari wurden nicht getestet.

## Neu in v12: Hauptnavigation – Neon nur bei Interaktion

- Alle vier Menüpunkte haben im Ruhezustand gedämpfte Akzentfarben. Entdecken bleibt goldfarben, Bibliothek violett, Launcher cyan und Über neutralgrau.
- Nur ein nicht selektierter Menüpunkt leuchtet beim Maus-Hover auf: Symbol, Beschriftung, untere Lichtspur und weicher Schein. Einblenden in 150 ms, Ausblenden in 250 ms.
- Die selektierte Seite behält eine matte Unterkante und dezente Hintergrundtönung, auch beim Hover. Der Neon-Effekt erlischt bei Auswahl.
- Auf Touch-Geräten leuchtet ein inaktiver Menüpunkt beim Drücken kurz auf (60 ms Einblendzeit), ohne dauerhaftes Hover. Tastaturfokus bleibt mit einem matten Rahmen erkennbar. Die Einstellung für reduzierte Bewegung schaltet die Übergänge ab.
- Die Farbwerte im Ruhezustand sind auf lesbare, gedämpfte Akzente abgestimmt; die bisherige Titelfarbe bleibt als Auswahlmarkierung für Entdecken erhalten. Navigation, Persistenz und Launcher-Funktionen bleiben unverändert.

Geändert: `css/platform.css`, `js/platform.js`.

### Prüfung v12

- Chromium mit eingebetteten Projektdateien, Fallback-Repos und simuliertem Storage: Ruhezustand, Hover, Auswahl, Tastaturfokus und Navigation bei 320, 390, 768 und 1280 px geprüft. Touch-Drücken, Loslassen und Antippen in der Touch-Emulation sowie Abbruch über ein synthetisches pointercancel-Ereignis geprüft. Reduzierte Bewegung und JavaScript-Syntax geprüft.
- Physische Mobilgeräte und Safari wurden nicht getestet.

## Neu in v11: Launcher – Info-Tooltip

- Ein runder Info-Button steht links in der unteren Aktionsleiste, auf einer Höhe mit **+ App** und **Verwalten**. Auch im leeren Launcher bleiben alle drei Buttons in derselben Zeile.
- Der bisherige `launcherHint` erscheint oberhalb des Info-Buttons als Tooltip statt dauerhaft sichtbarer Text. Die bestehenden Hinweise wechseln weiterhin passend zur App-/Listenansicht und zur Gruppierung.
- Maus-Hover, Tastaturfokus oder Antippen zeigen den Tooltip an; Klick/Antippen hält ihn offen, erneutes Antippen, Klick außerhalb oder Escape schließen ihn. Beim Ansichts- oder Bereichswechsel wird er geschlossen.
- Die bisherige große +App-Schaltfläche im leeren Launcher bleibt ab 480 px erhalten; bei schmaleren Displays wird sie kompakter, damit die drei Buttons nebeneinander passen.

Geändert: `index.html`, `css/platform.css`, `js/launcher.js`, `js/render.js`, `js/platform.js`.

### Prüfung v11

- Chromium mit Demo-Repos und simuliertem Storage: 320, 390, 768 und 1280 px. Geprüft wurden die gemeinsame Aktionsleiste im leeren, ungruppierten und gruppierten Launcher, Maus-Hover, Tastaturfokus, Escape, Touch-Antippen, Schließen außerhalb, Kontextwechsel und beide Launcher-Ansichten.
- Regressionstests für v10 (flüchtiger Verwalten-Toggle, App-Auswahl ohne Autofokus, simulierte Tastaturfläche, Suche und Hinzufügen) bestanden. JavaScript-Syntax aller Module geprüft.
- Physische Android-/iOS-Geräte und Safari wurden nicht getestet.

## Neu in v10: Launcher – flüchtiger Toggle und mobile App-Auswahl

- **Verwalten** bleibt nur bis zum Neuladen aktiv. Beim Start erscheint immer die App-Ansicht. Ein alter `launcherView`-Eintrag wird beim Initialisieren des bestehenden Speicherobjekts entfernt; Favoriten, Sortierung, Typgruppen und Bibliotheksansicht bleiben gespeichert.
- **+ App** öffnet ohne automatischen Suchfeld-Fokus, damit die Bildschirmtastatur erst nach bewusstem Antippen erscheint.
- Auf kleinen oder Touch-Bildschirmen erscheint das Menü unabhängig vom Button mittig im sichtbaren Browserbereich. `VisualViewport`-Resize-/Scroll-Ereignisse passen Position und Höhe bei einer Bildschirmtastatur an (Fallback: Fensterabmessungen). Die Menügröße bleibt bei wenigen oder null Treffern stabil; nur die Trefferliste scrollt, das Suchfeld bleibt sichtbar.
- Mobiler Schließen-Button neben der Suche; 16px Eingabeschrift zur Vermeidung des automatischen iOS-Eingabezooms. Auf Desktop bleibt das Dropdown am Button verankert.

Geändert: `js/storage.js`, `js/launcher.js`, `js/platform.js`, `index.html`, `css/platform.css`.

### Prüfung v10

- JavaScript-Syntax aller Module mit `node --check` geprüft.
- Chromium mit Demo-Repos und simuliertem Storage: 320, 390, 768 und 1280 px, leerer, ungruppierter und gruppierter Launcher. Geprüft: alter Toggle-Eintrag entfernt, Reload in App-Ansicht, sonstige gespeicherte Einstellungen unverändert, Öffnen ohne Suchfeld-Fokus, Suchtreffer und Null-Treffer, Scrollen der Ergebnisliste, Schließen und Hinzufügen von Apps.
- Tastaturfläche simuliert durch verkleinerten und verschobenen Visual Viewport (240 bzw. 180 px sichtbare Höhe) sowie durch tatsächliches Verkleinern des Browserfensters. Menü und Suchfeld blieben im sichtbaren Bereich; keine JavaScript-Laufzeitfehler in diesen Tests.
- Physische Android-/iOS-Geräte und Safari wurden nicht getestet.

## Neu in v9: Launcher – Verwalten-Toggle und mobiles Drag & Drop

- Der bisherige separate Apps-Button oberhalb des Launchers entfällt. **Verwalten** bleibt rechts neben **+ App** und schaltet bei jedem Klick zwischen Symbol- und Listenansicht um. In der Listenansicht ist der Toggle hervorgehoben (`aria-pressed="true"`). In v9 wurde die zuletzt gewählte Ansicht gespeichert (ab v10 nicht mehr).
- Auf Touch-Geräten wird die native Textmarkierung beziehungsweise das Long-Press-Menü bereits beim Aufsetzen des Fingers auf einem App-Symbol verhindert. Der Hinweistext unter den Apps ist nicht markierbar.
- Ein kurzes Antippen des Symbols öffnet die App einmal; nach etwa 460 ms Gedrückthalten beginnt die Sortierung. Ein Abbruch der Touch-Geste stellt die vorherige Reihenfolge wieder her. Die Sortierung per Maus und Tastatur bleibt erhalten.
- Über App-Namen und Zwischenräume kann weiterhin normal gescrollt werden. Die Sperre der Textauswahl außerhalb des Hinweises gilt nur während einer Touch-Sortiergeste. Favoriten, Gruppenzustände und Speicherstruktur bleiben unverändert.

Geändert: `index.html`, `css/platform.css`, `js/launcher.js`, `js/drag.js`.

### Prüfung v9

- Syntaxprüfung aller JavaScript-Dateien mit `node --check`.
- Chromium mit eingebetteten Projektdateien, fiktiven Demo-Repos und simuliertem Storage: 320, 390, 768 und 1280 px; leerer, ungruppierter und gruppierter Launcher. Geprüft: Toggle einschließlich gespeicherter Ansicht, Position neben + App, horizontale Breite, Maus- und Touch-Sortierung, gespeicherte Reihenfolge, kurzer Tap ohne Doppelklick, Abbruch und zu frühe Bewegung bei Touch. Keine JavaScript-Laufzeitfehler in diesen Tests.
- Navigation zu lokalen HTTP-/Datei-URLs ist in der Testumgebung gesperrt. Wiederherstellung wurde durch Neuinitialisierung mit dem gespeicherten Storage-JSON geprüft. Physische Android-/iOS-Geräte und Safari konnten nicht getestet werden.

## Neu in v8: Entdecken – Highlight-Autoplay und horizontales Scrollen

### Highlight-Karussell

- Die Highlights wechseln automatisch etwa **alle 6 Sekunden** um eine Karte weiter. Nach der letzten erreichbaren Karte beginnt die Anzeige wieder bei der ersten.
- Der automatische Wechsel pausiert bei **Maus-Hover**, **Tastatur-/Element-Fokus**, **Pointer-/Touch-Kontakt** und **Scrollen**. Auch ein vertikaler Seiten-Scroll oder das Scrollen eines anderen Regals pausiert das Karussell.
- Nach Ende aller aktiven Pausen beginnt ein **voller neuer 6-Sekunden-Zeitraum**; das bisherige Restintervall wird nicht fortgesetzt. Nachlauf und Scroll-Animationen werden abgewartet.
- Das Karussell pausiert auch, wenn es nicht ausreichend sichtbar ist, wenn der Browser-Tab nicht aktiv ist oder wenn eine App-Vorschau geöffnet ist.
- Bei der Systemeinstellung **reduzierte Bewegung** ist Autoplay deaktiviert.
- Sind alle Highlights gleichzeitig sichtbar, ist kein automatischer Scroll nötig. Pfeile und manuelles Scrollen bleiben davon unabhängig.

### Horizontales Scrollen und Snap

- Auf Mobilgeräten bleibt **natives Touch-Swiping** mit eigener Bewegungsenergie erhalten; vertikales Seitenscrollen bleibt möglich.
- Auf dem Desktop erhalten die Highlight- und App-Regale beim **Ziehen mit der Maus** einen kurzen kinetischen Nachlauf. Dabei verhindert die bestehende Klick-Unterdrueckung versehentliches Oeffnen von Karten.
- **Kein vertikales Mausrad-Mapping**: Ein normales Mausrad scrollt weiterhin die Seite, Trackpad-Gesten können nativ horizontal scrollen.
- Highlight-Karten und kleinere App-Karten verwenden **horizontales CSS Scroll-Snap (`x mandatory`, `start`)** an der linken Kante. Snap pausiert waehrend Maus-Drag und Nachlauf und wird anschließend wieder aktiv.
- Scroll-Pfeile, App-Vorschau und alle anderen v7-Funktionen bleiben erhalten.

Geändert: `js/discover.js`, `css/platform.css`. Keine neuen Abhaengigkeiten und keine Aenderungen an `repos.js`.

## Neu in v7

### Entdecken: App-Vorschau beim Klick auf ein Thumbnail

- Klick auf ein App-Symbol in einer Entdecken-Shelf oeffnet die **grosse Bibliothekskarte** als zentrierte Vorschau vor einem abgedunkelten Hintergrund.
- Die Hover-Optik (Glow, Bild-Zoom und optionales Preview-Bild) bleibt **dauerhaft aktiviert**.
- Klick auf die grosse Karte oder die Schaltflaeche **„App öffnen“** schliesst die Vorschau und oeffnet die Repo-URL in einem neuen Tab (sofern vorhanden).
- Klick auf freie Hintergrundflaechen, auf das X, **Escape** oder **Browser-Zurueck** schliesst die Vorschau ohne Oeffnen.
- Browser-Vorwaerts kann eine so geschlossene Vorschau wiederherstellen. Das Oeffnen erzeugt einen History-Eintrag, ohne die bestehende Navigation zu veraendern.
- Der Favoritenstern funktioniert auch in der grossen Vorschau; er schliesst die Karte nicht.
- Die Desktop-Drag-to-Scroll-Funktion der Shelf-Links und Highlights bleibt erhalten: Ein echter Drag erzeugt keinen Klick.
- Vorschau und Focus-Trap sind responsive und respektieren die Browser-Einstellung fuer reduzierte Animationen.

Neue Dateien: `js/discover-preview.js` und `css/discover-preview.css`. Angepasst: `index.html`, `js/discover.js`, `js/platform.js`.

### Launcher: Liste mit Entfernen-Button rechts

- In der Listenansicht sitzt der ehemalige Favoriten-Button **hinter dem App-Namen ganz rechts**.
- Statt des Sterns zeigt er ein **Muelleimer-SVG** und heisst fuer Screenreader „Aus Launcher entfernen: [App]“.
- Der Klick entfernt den Eintrag aus den Favoriten; der bisherige Toast erscheint. Die Drag-and-drop-Sortierung bleibt erhalten.
- In der App-Ansicht bleiben die runden App-Icons und die Long-Press-Sortierung unveraendert.

Angepasst: `js/cards.js`, `js/render.js`, `js/drag.js` und `css/platform.css`.

### Fav-Icon: groesser, wenn App noch kein Favorit ist

- Der Stern normaler, **noch nicht favorisierten** App-Karten ist jetzt 36 statt 18 px gross. Seine Klickflaeche waechst von 38 auf 58 px.
- Favorisierte Sterne bleiben 18 px gross. Der Muelleimer in der Launcher-Liste bleibt bewusst kompakt.

Angepasst: `css/cards.css`.

## Navigation und Layout (Neon Rail)

- Die Hauptnavigation zeigt vier kompakte SVG-Symbole mit Beschriftung ueber einer durchgehenden Linie. Seit v12 erhaelt der aktive Bereich eine matte untere Markierung; die anderen Bereiche zeigen gedämpfte Farbakzente. Nur inaktive Menüpunkte leuchten bei Interaktion.
- Die Akzentfarben kommen aus den vorhandenen Variablen: Entdecken mattgolden (Auswahlmarkierung in der Titelfarbe von „der Boiler Room“), Bibliothek violett, Launcher cyan und Ueber neutralgrau. Beim Hover leuchten Symbol, Beschriftung und untere Lichtspur.
- Entdecken zeigt in den Regal-Ueberschriften nur noch Titel (und gegebenenfalls das Metadaten-Symbol); die bisher dynamisch eingefuegten Untertitel-`p`-Elemente entfallen.
- Der einleitende Claim steht jetzt unter **Ueber den Boiler Room** statt im globalen Hero.
- Der Entfernen-Button in der Launcher-Liste ist neutralgrau und besitzt auch bei Hover keinen Glow.
- Navigation, Favoriten-Logik und lokale Speicherung behalten ihre bisherigen Schnittstellen.

## Bibliothek: reduzierte Filterleiste

- Die Filterleiste ist transparent und verzichtet auf den bisherigen Backdrop-Blur; Rahmen und Abstaende bleiben erhalten.
- Der aktive „Alle“-Filter verwendet dasselbe Neutralgrau wie der „Ueber“-Tab, ohne Glow.
- Games, Tools und Misc verwenden monochrome Inline-SVGs anstelle der Emoji-Icons. Die Filterfunktion und die Beschriftungen bleiben unveraendert.

## Launcher: +App nach Typ gruppiert

- Die Auswahl unter **+ App** ist in die vorhandenen Typen **Games**, **Tools** und **Misc** gegliedert. Weitere in `repos.js` definierte Typen erscheinen als eigene Gruppen.
- Jede Typgruppe ist ein einklappbarer Bereich und **beim Oeffnen der Auswahl geschlossen**. Die Anzahl verfuegbarer Apps steht neben dem Gruppentitel.
- Apps sind innerhalb jeder Gruppe nach deutschem Alphabet (mit natuerlicher Zahlensortierung) geordnet. Bereits favorisierte Apps bleiben ausgeblendet.
- Klick oder Enter/Leertaste auf einen Gruppentitel klappt sie auf oder zu; Pfeiltasten navigieren durch sichtbare Titel und Apps, Escape schliesst das Dropdown.
- Die bisherige Funktion zum Hinzufuegen, die Favoritenreihenfolge und der leere Launcher bleiben erhalten.

## Launcher: +App mit Bibliothekssuche

- Direkt am Anfang des +App-Dropdowns steht ein Suchfeld mit Löschschaltfläche.
- Die Suche verwendet dieselbe Relevanzfunktion wie die Bibliothek: App-Namen, Tags, Beschreibungen, Typen, Status und Jahr werden berücksichtigt; Groß-/Kleinschreibung und Umlaute sind normalisiert.
- Ergebnisse bleiben nach App-Typ gruppiert und werden bei einer Suchanfrage direkt aufgeklappt. Innerhalb der Gruppen steht die Relevanz vor der alphabetischen Reihenfolge; ohne Suche bleiben alle Gruppen initial geschlossen und Namen alphabetisch sortiert.
- Apps ohne URL oder mit leerer URL sowie bereits zum Launcher hinzugefügte Apps erscheinen nicht in der Auswahl.
- Bei einer Suche ohne Treffer erscheint ein Hinweis. Die Suche lässt sich per X oder Escape leeren; Escape ohne Suchtext schließt das Dropdown.

## Launcher: Apps nach Typ gruppiert und dauerhaft sortierbar

- Die Hauptansicht **Apps** und die **Liste** gruppieren Favoriten erst bei **mindestens 9 Apps und mindestens 2 belegten Typen**. Darunter erscheinen Apps ohne Überschriften in ihrer individuellen Favoriten-Reihenfolge.
- Wenn beide Bedingungen erfüllt sind, werden die Apps nach Typ (Games, Tools, Misc) gruppiert; eigene Typen aus `repos.js` werden ebenfalls automatisch berücksichtigt. Leere Typgruppen werden nicht angezeigt.
- Alle Gruppen sind bei der ersten Nutzung **aufgeklappt**. Ein Klick auf den Gruppentitel klappt die Gruppe ein oder aus. Der Zustand bleibt beim Wechsel zwischen Apps/Liste sowie nach einem Reload erhalten.
- Die **Typ-Überschriften lassen sich per Drag & Drop verschieben** (Desktop: Ueberschrift greifen; Touch: Punktgriff links ziehen). Mit **Alt + Pfeil hoch/runter** lässt sich eine fokussierte Überschrift auch per Tastatur verschieben.
- Gruppenreihenfolge und eingeklappte Gruppen werden unter `launcherTypeOrder` und `launcherTypeClosed` innerhalb des bestehenden `localStorage.boilerRoom` gespeichert. Die Favoritenreihenfolge (`favoriteOrder`) bleibt eine eigene Einstellung.
- Unterschreitet die Anzahl Apps oder belegten Typen die Schwelle, werden Gruppen nur vorübergehend ausgeblendet: gespeicherte Gruppenreihenfolge und Offen-/Geschlossen-Zustände bleiben für das erneute Aktivieren erhalten.
- Einzelne Apps lassen sich weiterhin **innerhalb ihrer Typgruppe** sortieren: Listenzeilen ziehen; in der App-Ansicht Icons gedrückt halten oder Alt + Pfeiltasten nutzen.
- Auch Typen, die vorübergehend keine Favoriten besitzen, behalten ihre gespeicherte Position. Neu auftauchende Typen werden ergänzt, ohne die vorhandene Sortierung zu überschreiben.
- Das +App-Menü mit anfänglich **geschlossenen** Typen sowie Bibliothekssuche bleibt unabhängig davon unverändert.

Geändert: `js/launcher.js`, `js/render.js`, `js/drag.js`, `js/storage.js` und `css/platform.css`.

## Weiterhin gueltig

- `localStorage.boilerRoom` bleibt der einzige persistente Datenspeicher fuer Favoriten, Favoritenreihenfolge, Typgruppen-Sortierung und -Oeffnungszustand, Bibliotheks- und Launcher-Ansicht sowie zuletzt geoeffneten Bereich.
- Keine Migration und keine Aenderung der bestehenden Repo-Datenstruktur.
- Die Bibliothek zeigt einzelne Apps und seit v20 auch Repo-Gruppen als Workspace-Links.
- Horizontal scrollbare Highlights und Shelves inklusive Maus-Ziehen, Trägheit, Scroll-Snap und Scroll-Pfeilen.

## Pruefung

- Syntax aller JavaScript-Dateien mit `node --check` geprueft.
- Chromium-Interaktionstests mit getrennten Demo-Daten bei **320, 390, 768, 1280 und 1920 px**: Vorschau, History, Escape, Hintergrund-Klick, App-Oeffnen (exakt einmal), Stern-Groesse, Favoritenwechsel und Launcher-Muelleimer.
- Zusaetzliche Tests fuer echtes Maus-Drag-to-Scroll auf Smartphone-Breite (simulierte Maus) und Desktop sowie Browser-Vorwaerts, Favorite in der Vorschau und den Schliessen-Button.
- Keine JavaScript-Laufzeitfehler oder horizontale Ueberbreite des Hauptdokuments.
- Der direkte `file://`-Aufruf ist in der QA-Umgebung administrativ gesperrt; der Browsertest nutzte ein eingebettetes Dokument mit inhaltlich unveraenderten Projekt-Skripten und CSS sowie nur im Test verwendeten externen Demo-Repos. Die produktive `repos.js` war nicht beteiligt.

### Zusaetzliche Pruefung: Launcher-Typgruppen

- JavaScript-Syntax mit `node --check` geprueft.
- Chromium mit eingebetteten CSS-/JS-Projektdateien und isolierten Demo-Repos: 320, 390 und 1280 px, ohne Laufzeitfehler oder horizontalen Überlauf.
- Initial offene Gruppen, Einklappen und Wiederherstellen, Desktop-Drag & Drop, Touch-Griff, Tastatur-Sortierung, Reload und Ansicht-Wechsel geprueft.
- Weiterhin funktionsfaehig: einzelne Apps per Alt + Pfeil bzw. Listen-Drag sortieren, Entfernen und erneutes Hinzufuegen ueber die +App-Suche, Ausschluss von Repos ohne URL im Dropdown.
- Das Testdokument ist isoliert; die produktive `repos.js` wird nicht eingebunden oder veraendert.

### Pruefung v8

- JavaScript-Syntax aller Dateien mit `node --check` geprueft.
- Chromium-Browsertests mit separaten Demo-Apps: 320, 390, 754 und 1280 px. Kein horizontaler Ueberlauf oder JavaScript-Laufzeitfehler.
- Highlight-Intervall von 6 Sekunden geprueft; zusaetzlich Ablauf-/Pause-Tests mit einem beschleunigten Testintervall fuer Hover, Fokus, Kontakt, Scroll, Abschnittswechsel und reduzierte Bewegung.
- Native mobile Touch-Swipes, CSS-Snap, Maus-Drag mit Nachlauf und unveraendertes vertikales Mausrad-Verhalten geprueft.
- Die QA verwendet lokal eingebettete Projektdateien und rein fiktive Test-Repos. Die produktive `repos.js` ist nicht Bestandteil des ZIPs.

## v66 - Workspace Custom-Apps: Web und Android

Web-Apps werden wie bisher per URL hinzugefuegt. Android-Verknuepfungen speichern nur den Paketnamen, Namen und optional das Bild, keine APK oder App-Daten. Sie sind Favoriten und sofort unter Zuletzt verwendet sichtbar. PWA-Offline-Manager und iframe sind fuer Android-Verknuepfungen deaktiviert. Entfernen loescht nur die Verknuepfung.

Eine normale Browser-PWA kann installierte Android-Apps nicht auflisten oder einen nativen App-Picker mit Rueckgabe aufrufen. Ohne nativen Host ist der Picker deshalb deaktiviert; der Paketname kann manuell eingegeben werden. Auf Android wird beim Start ein paketgebundener MAIN/LAUNCHER-Intent versucht. Browser und Ziel-App koennen diesen blockieren (insbesondere wegen BROWSABLE); ein erfolgreicher Start ist nicht garantiert. Auf anderen Systemen erscheint ein Hinweis.

Optionaler Integrationsvertrag fuer einen vertrauenswuerdigen nativen Android-Host: `window.BoilerRoomAndroid.pickApp()` liefert synchron oder als Promise `{packageName, label}` oder `null` bei Abbruch; `launchApp(packageName)` startet die installierte App und liefert `false` bei Fehler. Der Host muss den nativen Picker, Paketpruefung und Start selbst implementieren und die Schnittstelle ausschliesslich der vertrauenswuerdigen Workspace-Seite bereitstellen, niemals fremden iframe-Inhalten. Kein Android-Host/APK ist in diesem ZIP enthalten. Der Chromium-Test simuliert diese Schnittstelle; ein echter Android-Picker und Intent-Start wurden nicht getestet.
