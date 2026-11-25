# Open beta changes, Rev13 → Rev16

Build 26525552 (VERSION 100-Rev13) → 26772488 (VERSION 100-Rev16, "1.0.0.16"), 2026-11-25. Found by comparing the beta DLL's metadata, strings,
constants and IL with the Rev13 source. That catches new code and changed numbers, but it can miss logic changes that reuse the same
calls and values. Nothing here is checked in game. Re-check against a Rev16 decompile. Details are in [mechanics.md](mechanics.md) ([Rev16 IL] marks).

## New

- Out of Stock Sign (400, Dr. Jackson): choose which customers stay away.
- Makeshift Reactor upgrade tree (36 points) and stored charge that pays for Current Converters.
- Stock pages for sellers' goods that don't fit the counter (12 max). Jackson's own table still overflows.
- Mortgage payoff in one go; "Decline for good" on the landlord's vending offer.
- Cancel on the printer (materials lost) and the DNA manipulator (operation cleared, seed and disks unlocked).
- Pinned items aren't sold and are skipped by transfer buttons and hoppers.

## Balance and rules

| What | Rev13 | Rev16 |
|---|---|---|
| Purifier cap, quality 100–199 | 99.90 % | 99.91 % |
| Bottle printer, normal / large | 6 / 11 power | 5 / 9 (small stays 4) |
| Printed bottles | new | shabby (container price −75 %) |
| Shabby / second-hand liquid containers | wear also cut the water's value | wear cuts the container's price only |
| Market events on a filled container | scale water and container | scale the water only |
| Items inside an item | don't get its haggle | get it |
| Cartel purity rep above quota + 10 | (excess over quota) / 4 | 10 + (excess − 10) / 4 |
| Bloomberry seeds | none | 1 × seed yield per harvest (50 % with Perennial); Fertile / Infertile allowed |
| Skip-intro burglary grace | 3 nights | 3 + 2 hidden |
| Alarm | stayed armed if the night returned early | cleared nightly; works without the insurance service |
| Gun Permit I revoked | always locks the shotgun | not during the aug threat |
| Restricted-goods markup | on the item | also on the items inside it, removed cleanly |
| Empty bottles from water buyers | stock once | bought empties are restocked [assumed: without limit] |

## Fixes

- Saves load piece by piece; damaged saves fall back to an earlier day.
- Lou's reveal waits for the current line. Trash keeps anything holding a smuggler bay. Dividends show in the night log.
- Perfect Mediator is checked with reputation. Performance work on liquids, prices and tooltips.
- Mods: endings, debug panels, window control, sound samples; stricter scanning.
