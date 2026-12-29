# Changelog

All notable changes to this app will be documented in this file.

The format is based on [Keep a Changelog](http://keepachangelog.com/en/1.0.0/).

## [3.0.5] - 2026-12-29

### Behoben
- Reicht der Speicherplatz für den geänderten Text nicht, sagt der Editor das jetzt. Der Text bleibt im Editor und die Datei, wie sie ist. Mit dem Kern bis 11.1.4 kam in diesem Fall „gespeichert“, obwohl nur der Anfang des Textes in der Datei stand; mit einem neueren Kern hieß es nur „Es ist ein interner Fehler aufgetreten“.

## [3.0.4] - 2026-12-08

### Behoben
- Keine Meldung „Permissions policy violation: unload is not allowed“ mehr in der Browser-Konsole der Dateiseiten. Der Hinweis auf ungespeicherte Änderungen beim Verlassen der Seite bleibt.

## [3.0.3] - 2026-11-25

### Sicherheit
- Sicherheit verbessert

## [3.0.2] - 2026-11-20

Redesign-Linie: übernimmt aus main 2.7.4.

### Behoben
- Auf Link-Seiten suchte der Editor nachgeladene Teile relativ zur Seite, z. B. `/s/worker-html.js`, und erzeugte Fehler im Server-Log. Der Pfad ist jetzt fest gesetzt, die nicht mitgelieferten Syntax-Worker sind aus.

## [3.0.1] - 2026-11-13

### Behoben
- Schreibgeschützte Dateien (Linkseite, Freigabe ohne Schreibrecht): Escape führt aus dem Textfeld zum Schließen-Knopf; vorher saß die Tastatur im Editor fest.
- Linkseite: nach dem Schließen steht der Fokus wieder auf der Datei in der Liste.
- Schließen-Knopf als runder Symbolknopf; sein Fokusring wird nicht mehr abgeschnitten.

## [3.0.0] - 2026-11-04

Eigene Versionslinie des Redesign-Zweigs.

### Behoben
- Fehler behoben.

### Geändert
- Setzt owncloud.online 11.1 voraus.

## [2.7.8] - 2026-11-04

### Behoben

- Fehler behoben.

## [2.7.7] - 2026-10-29

### Behoben

- Der Editor ist ein modaler Dialog: benannt, die Seite dahinter ist nicht
  erreichbar, nach dem Schließen steht der Fokus wieder auf der Datei.
- Tastatur: Escape führt aus dem Textfeld zum Schließen-Knopf, ein weiteres
  Escape schließt den Editor; das Textfeld trägt den Dateinamen.
- Telefone: Kopfzeile oben im Editor ohne leeren Streifen darüber.
- Statusmeldungen („gespeichert!“, „Datei ist schreibgeschützt“) lesbar.

## [2.7.6] - 2026-10-08

### Behoben

- Der Dateiname in der Kopfzeile des Editors bricht um, statt mit „…“ auf
  höchstens 218 px gekürzt zu werden. Die Kopfzeile wächst mit; Editor und
  Vorschau beginnen direkt unter ihrer tatsächlichen Unterkante
  (fitEditorToControlBar ersetzt setFilenameMaxLength). Auch der Hinweis
  „schreibgeschützt“ bricht um.

## [2.7.5] - 2026-10-07

### Fixed

- Sprache: de_DE schlug als Namen einer neuen Textdatei „Neue Textdatei file.txt“ vor; jetzt „Neue Textdatei.txt“ wie in de.
- Sprache: Der Schließen-Knopf des Editors („Close editor“, Tooltip und Sprachausgabe) und die Fehlermeldungen bei fehlender Leseberechtigung bzw. fehlendem Linkpasswort waren in keinem deutschen Katalog.
- Suchleiste (Strg+F/Strg+H): ace 1.2.6 bringt feste englische Texte mit („Search for“, „Replace with“, „All“, „Replace“, Tooltips der Optionen). Die Suchleiste setzt ihre Beschriftungen jetzt über den Katalog der App; die reinen Symbolknöpfe (Schließen, nächster/vorheriger Treffer) haben dabei einen Namen für die Sprachausgabe bekommen.
- de_CH: 23 Texte ergänzt, die de schon hatte (u. a. „Im Texteditor öffnen“, Sperr- und Schreibschutzhinweise).

## [2.7.4] - 2026-09-23

### Fixed

- Der Editor blieb leer, jeder Ladeaufruf endete mit HTTP 500 („Failed opening required …/vendor/autoload.php“), wenn das Paket ohne vendor/ ausgeliefert wurde. composer.json verlangt keine Laufzeitpakete, Firebase\JWT kommt aus dem Kern; der Autoloader wird jetzt nur geladen, wenn er da ist.

## [2.7.3] - 2026-08-13

### Changed

- README als Betriebsdokumentation neu geschrieben: Installation, Einstellungen,
  Kommandozeile und Fehlersuche; tote und fremde Verweise entfernt.

## [2.7.2] - 2026-08-13

### Changed

- Produktname, Beschreibung und uebersetzte Zeichenketten nennen owncloud.online;
  Verweise auf Fehlerbereich, Repository und Dokumentation zeigen auf das eigene
  Repository. Screenshots aus fremden Repositories entfernt.

## [Unreleased] -


## [2.7.1] - 2026-07-23

### Changed
- Performance: the ~665 KB ACE editor core is now loaded lazily the first time a
  file is opened for editing, instead of eagerly on every Files page load. This
  removes ACE from the file-list critical path (it was render-blocking on every
  Files/Files_Sharing view). Syntax modes and themes were already lazy-loaded;
  editing behaviour is unchanged.


## [2.6.2] - 2025-09-18

### Fixed

- [#416](https://github.com/owncloud/files_texteditor/pull/416) - fix: ensure password has been checked for password-protected shares and have permissions to read the file


## [2.6.1] - 2023-11-15

### Fixed

- [#406](https://github.com/owncloud/files_texteditor/pull/406) - Fix for iconv returning false
- [#412](https://github.com/owncloud/files_texteditor/pull/412) - fix: release locks on not converted files


## [2.6.0] - 2023-08-11

### Fixed

- [#401](https://github.com/owncloud/files_texteditor/pull/401) - fix: use firebase/php-jwt from core


## [2.5.2] - 2023-07-27

### Changed

- Need PHP minversion 7.1 since version 2.5.1, we bump to php minversion 7.4


## [2.5.1] - 2023-03-27

### Fixed

- [#388](https://github.com/owncloud/files_texteditor/issues/388) - [QA] dependency firebase/php-jwt is not packaged #388 


## [2.5.0] - 2023-03-03

### Added

- [#382](https://github.com/owncloud/files_texteditor/issues/382) - Implement persistent locking

### Changed

- Bump firebase/php-jwt from 5.5.1 to 6.0.0


## [2.4.1] - 2021-10-12

### FIXED
-  v2.4.0 is causing issues on ownCloud 10.8 [#361](https://github.com/owncloud/files_texteditor/issues/361)

## [2.4.0] - 2021-10-05

### Added
- Implement public link support - [#355](https://github.com/owncloud/files_texteditor/pull/355)


## [2.3.1] - 2021-04-28

### Added

- Adjusted the text shown for opening a file from "Edit" to "Open in Text Editor". - [#331](https://github.com/owncloud/files_texteditor/pull/331)
- Extra detection of codings for Chinese and Japanese character sets. [#333](https://github.com/owncloud/files_texteditor/pull/333)


## [2.3.0] - 2018-11-30

### Added
- Support for PHP 7.1 and 7.2 - [#216](https://github.com/owncloud/files_texteditor/pull/216)

### Changed
- Set max version to 10 because core platform switches to semver

### Removed
- Removed unused imports in the code - [#215](https://github.com/owncloud/files_texteditor/pull/215)

## [2.2.1] - 2017-09-15

### Fixed

#### UI Related
- Add viewBox to app icon for proper scaling in firefox [#187] (https://github.com/owncloud/files_texteditor/pull/187)
- Revert "added mime type for .htaccess files" [#200] (https://github.com/owncloud/files_texteditor/pull/200)

#### App Build and Test
- Implement automated UI test environment [#204] (https://github.com/owncloud/files_texteditor/pull/204)

### Updated
- Update ace and replace searchbox extension for search support [#196] (https://github.com/owncloud/files_texteditor/pull/196)

[Unreleased]: https://github.com/owncloud/files_texteditor/compare/v2.6.2...master
[2.6.2]: https://github.com/owncloud/files_texteditor/compare/v2.6.1...v2.6.2
[2.6.1]: https://github.com/owncloud/files_texteditor/compare/v2.6.0...v2.6.1
[2.6.0]: https://github.com/owncloud/files_texteditor/compare/v2.5.2...v2.6.0
[2.5.2]: https://github.com/owncloud/files_texteditor/compare/v2.5.1...v2.5.2
[2.5.1]: https://github.com/owncloud/files_texteditor/compare/v2.5.0...v2.5.1
[2.5.0]: https://github.com/owncloud/files_texteditor/compare/v2.4.1...v2.5.0
[2.4.1]: https://github.com/owncloud/files_texteditor/compare/v2.4.0...v2.4.1
[2.4.0]: https://github.com/owncloud/files_texteditor/compare/v2.3.2...v2.4.0
[2.3.2]: https://github.com/owncloud/files_texteditor/compare/v2.3.1...v2.3.2
[2.3.1]: https://github.com/owncloud/files_texteditor/compare/v2.3.0...v2.3.1
[2.3.0]: https://github.com/owncloud/files_texteditor/compare/v2.2.1...v2.3.0
[2.2.1]: https://github.com/owncloud/files_texteditor/compare/v2.2...v2.2.1
