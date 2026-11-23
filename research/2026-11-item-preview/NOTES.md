# Item preview: research (2026-11)

Mockup canvas: "Warsztat Anżeja — podgląd przedmiotu" (Claude Design).

Source: the Bloodwars Build Planner's embedded item database (`bwdata`, 78 bases, 298 affixes, 73 stat templates).
Not committed here; extract it from the planner page to run the scripts (`BWDATA=path/to/bwdata.json`).

- `coverage.js bwdata.json data/r21.json`: every r21 name maps to a DB entry (362 direct, 5 need aliases:
  prefixes `utwardzony`→Utwardzana, `tygrysi`/`elfi` (stored feminine in DB) and base `shurek`→Shuriken).
- `stats.js`: port of the planner's computeEntry (quality class 0..29 = tier*6 + upgrade, legendary only below 18,
  per-level lines at character level L, requirements −20% for legendary).
- `fixture.js tests/fixtures/zbrojownia-kaliguli.txt out.json`: all 158 armoury items parse and compute.
  The paste carries quality and upgrade ("Legendarna Doskonała … (+5)"); the app currently drops both.
- `gen.js`: builds the mockup's data (amulet inventory + first three Przeróbka złomu steps).

Open questions: the quality of a combine result (unknown to the app; the mockup lets the user pick it).
