# Probably Stolen tools

Calculators and mechanics notes for the game Probably Stolen (Questing Goose Studio), built the same way as
`F:\temp\nivalis_tools` (the user's Nivalis Nights planner): mechanics read from the game code, marked
[code] / [assumed] / [confirmed], and a plain page with no build step.

## Read first

- [docs/mechanics.md](docs/mechanics.md): appraisal (hands, ribwiches, grades and fees), water
  (purity, purifier, hydroreed, filters, UV), hydroponics (health, minerals, contaminants, crops) and
  modules. Update it when the player confirms or corrects something.
- [docs/rev16-changes.md](docs/rev16-changes.md): what the open beta changed.
- **Branches**: `main` = the released game (Rev13), `beta` = the open beta (Rev16). Keep beta-only numbers on `beta`.
- [docs/game-data.md](docs/game-data.md): where things are (install, saves, decompiled source) and which
  classes hold what.

## Layout

- **Two pages, shared modules** (vanilla JS, classic `<script>` tags so `file://` still works):
  - `calc/index.html`: the **public** page (GitHub Pages): the calculators only, no save reading.
  - `calc/hud.html`: **the player's own** page, the same tools plus `js/hud.js`; serve.py serves it at `/`.
  - `calc/js/core.js`: shared helpers, appraiser rank (header; hides item types by rank and the save's
    appraisal blacklist), `radioize()`, `tileMaker`/`decorateTiles`, and the registry: each tool file calls
    `tool({id,label,html,init,tiles,render,appraisal})`; the page calls `start()`; tab order = script order.
  - One file per tool in `calc/js/`: hand, rib, plasma (appraisal), vax, cig, stamp, water (reed / purifier
    cycle sim with crop check), crops (overview + a calculator per crop: hydro QEP, farm modules, container +
    tablets with a mineral sim, editable traits, breakpoints; `#crops-<id>` opens one), case (static
    buyer-tier reference). A new tool = a new file plus a `<script>` line in both pages.
  - `calc/js/hud.js` (HUD page only): the header HUD (incl. a Market line), Week ahead (this week's 3 exchange
    promotions, requests by faction, 14 days with the buyout price on rent days, reputation) and Machines.
    Uses `calc/perks_en.js`.
  - `calc/style.css`: shared styles. The numbers are copied from the decompiled code; keep them in step with
    docs/mechanics.md. `#tab` in the URL opens a tab (handy for headless screenshots).
  - `.github/workflows/pages.yml` publishes main's calc/ at `/` and beta's at `/beta/`, without the HUD files.
- `machines.py` (imported by serve.py): the Machines tab's check (power for tonight, replant/collect,
  hydroponic water and minerals, purifier full/finished, fish tank water/waste/feed/filters, evaporator,
  desequencer, DNA). Feed use and "purifier finished" compare against the last day backups. Rows have done
  ticks (localStorage `ps_done_<day>`, cleared when the save's day changes; ticked rows drop out of the HUD
  count). Server only: the
  page's file-picker fallback doesn't port it.
- `serve.py`: stdlib server on 127.0.0.1:8765 serving calc/ plus `/api/save` (a ~3 KB summary of the
  newest `save_N.es3`). The page polls it every 20 s; without the server it falls back to a file picker
  (`summarize()` in js/hud.js mirrors `summary()` in serve.py, so keep the two in step).
- **No dropdowns**: multiple choice is radio buttons (the user finds selects an extra click). Write
  `<select>` in the markup as usual; `radioize()` turns every select into a radio chip row at load,
  keeping the id, `.value` and handlers. Headless Edge `--screenshot` works for checking the page
  (`--dump-dom` prints nothing here).

## Working on it

- The game is a **Mono** Unity build: `Probably Stolen_Data\Managed\Assembly-CSharp.dll` decompiles to
  readable C#. The user runs ILSpy; output is in `F:\temp\ps_decomp` (one `.cs` per class, outside this
  repo). Don't run downloaded binaries yourself; ask the user to (re)decompile after a patch.
  `F:\temp\ilspycmd` holds an unpacked ilspycmd 9.1 (run with `dotnet ...\pkg\tools\net8.0\any\ilspycmd.dll -p -o F:\temp\ps_decomp -r <Managed> <Managed>\Assembly-CSharp.dll`).
- Saves are Easy Save 3 **plain JSON** (`save_N.es3`, plus day backups) in
  `%USERPROFILE%\AppData\LocalLow\Questing Goose Studio\Probably Stolen`. Not read by the tools yet.
- The user prefers Python backends and a plain page; no Node tooling in the project. To test the page,
  pull the `<script>` out and run it in Node against a stub DOM (scratch dir), as for Nivalis.
- Keep numbers honest: say what's assumed (e.g. water price per litre per grade, what a "cycle" is in
  game time).

## Open threads

- Water sale price: the grade modifiers (+100 / +50 / 0 / −33 / −75 / −90 %) on a 40/L base are from
  code; check against a real sale.
- Module grid shapes (purifier/hydroponic grid `10000010001000001110000010001000001`, 7 wide) and module
  sizes: how many modules fit. Placement effects aren't in the Modules tab.
- Selling: who buys kotton (MATERIAL), coffee (HOUSEHOLD_GOOD), fillerweed (FOOD) and how fast. The
  player says fillerweed sits for days. Customer demand code isn't mapped yet.
- Purification tablets now add 15 mL chlorine (`ChemicalHelper.HandleChlorine`: chemicals above 0.7 % first,
  then microbes). The Water tab doesn't model tablets yet; worth adding as a pre-treatment step.
- Reading more of the save (owned modules, machines, water containers, fish tanks) to fill the calculators.
- Sprites are in `calc/img/` (plasma, cigarette, Immunivax) via `tools/extract_sprites.py`, and perk
  names/descriptions in `calc/perks_en.js` via `tools/extract_perks.py`; re-run both after a patch. Hand, ribwich, plasma and stamp options
  are picture tiles cut from the sprite stacks (`tiles` class on the select; the IIFE after `radioize`).
- Wiki: the player plans to feed the official wiki (probablystolen.wiki.gg) with an automated pipeline. Plan and
  build order in [docs/wiki-plan.md](docs/wiki-plan.md); parked for now.
