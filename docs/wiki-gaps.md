# Wiki gaps: probablystolen.wiki.gg vs docs/mechanics.md

Checked 2026-11-26 against a local mirror (`python tools/wiki_mirror.py` → `wiki/`, English pages only).

**Main point:** the wiki has moved a long way since the 2026-11-21 check in [wiki-plan.md](wiki-plan.md). Most of its
"Gaps (likely)" list is now covered. A bot account, **GeorgioBot** (latest revision on 1,084 pages, active since
2026-11-22), publishes data generated from the decompiled game into `Module:Data/*.json`, and many articles have
"How it works" sections that cite `Class::Method`. So the patch → wiki pipeline we planned already partly exists
under someone else. Before building our own, contact that bot's operator (see Infrastructure).

## Size

| Namespace | Pages | Redirects |
|---|---|---|
| Main | 1,660 | 193 |
| Meta (Project) | 4 | 0 |
| Template | 199 | 38 |
| Category | 203 | 0 |
| Module | 27 | 0 |

Of the 1,467 non-redirect Main pages, 528 are subpages: 157 `/Dialogue`, 66 `/en` game-text pages, 27 `/Guide`,
plus some leftover `Probably Stolen Wiki/<lang>/…` stubs. About 380 pages are dialogue or game text. 931 Main pages
are in Category:Needs work.

## Topics

Status: **missing** = no page or section; **stub** = a description or the in-game manual text only; **partial** =
some numbers, but key mechanics are missing; **good** = code-level numbers or formulas comparable to ours.

| Topic | Wiki status | Wiki page(s) | What we could add from mechanics.md |
|---|---|---|---|
| Appraisal: scoring, grades, fees | partial | Appraiser Board Member (rank fees, progress thresholds 100/150/250, certificate reissue), Difficulty (entry fee, progress) | Grade bands (95–105 % Perfect…), pay = base fee + fee % × *estimate* table per rank, progress per grade, refusals and impatience, best estimate = true × 1.05, item unlocks per rank, the appraisal sign's item toggles, scavenger visit chance per rank. **Biggest gap.** |
| Hand value | stub (manual) | Cybernetic hand appraisal guide (in-game text with numbers), Cybernetic Hand Appraisal Guide (item) | Confirms the manual matches the code; adds that the marking doesn't count, plus spawn odds and expected pay per item |
| Ribwich value | stub (manual) | Ribwich appraisal guide | Full counterfeit rules (bun/pickles mismatch both ways, missing stamps), spawn odds, which mistakes are generated (Ribwich-logo mistakes never are) |
| Plasma value | stub (manual) | Fuel guide (in-game text), Plasma Cartridge Appraisal Guide (item) | Seal bonus conditions, minimum 90, spawn odds, mint Ignition Lab = 1,200 |
| Appraiser rank | partial | Appraiser Board Member | Attraction chance per rank and the days-missed ramp |
| Water purity and grades | good | Water trading guide (grade table plus a note on limits), Water (chemical component) | — |
| Water sale price per grade | **missing** | — | The +100/+50/0/−33/−75/−90 % modifiers on 40/L (still [assumed] for us; check against a sale first) |
| Contaminants | good | Chemical component pages (Microbes, Heavy Metal, Mineral…): sources, removal, properties | Purifier order, reed floors per contaminant |
| Water purifier | good | Water Purifier (budget formula, dirt-factor table, quality → max-purity table) | Nothing new for Rev13; Rev16's 99.91 % cap is already on Open beta |
| Moisture farm | good | Moisture Farm (output, shared air, water quality) | The near-lower-edge purity roll, which mix its ghostwater uses |
| Hydroreed / Purifying trait | partial | Hydroponic System §Purifying plants (28 % at rank 4, leaves minerals), Hydroreed Filter, Hydroreed Seed | Share formula min(95 %, 10 % × rank^0.75), floors and the ≈ 99.8 % ceiling, once per cycle (speed doesn't add passes), comparison with the purifier |
| Filters | good | Water Filter, Hydroreed Filter, Advanced Water Filter (size 22, durability per mL) | — |
| UV lamp | partial | UV Lamp (item stub); Microbes page covers removal | Not used up, also works as a filter, sources and odds |
| Purification tablets / chlorine | partial | Chlorine (sources, reactions, removal), Water Purification Tablet (stub) | 15 mL chlorine per tablet, chemicals above 0.7 % first, then microbes |
| Hydroponics: power, water, growth | good | Hydroponic System (13 kB: power and water, growing time, nutrients, contaminants, health → harvest size, seeds, modules, genetics), Hydroponics guide | No-water nights are skipped (likely covered), turbo booster |
| Crops | partial | Hydroponic System, Nutrifruit, Fillerweed, Dream Cap, Kotton Fiber, *Seed pages | Per-crop economics table (yield × value per night), crop calculators. Selling (who buys kotton/coffee/fillerweed) is open on our side too |
| Modules: stats, shapes, effects | **missing** | Only item stubs (Performance Module etc.), the Machines table and drop sources that mention random effects | Three stats, perf → speed truncation (+24 % does nothing), shape → stat changes, random effects from day 21, what helps what |
| Module grid / bay sizes | stub | Machines, Module Bay Expansion Kit, Cryptographic Desequencer ("max 49 tiles?") | Grid shapes (open on our side too) |
| Aquaculture / fish tanks | good | Recirculating Aquaculture System (10 kB: power, upgrades, water, waste, fish, feeding, breeding, caviar, butchering), Auto Butcher, Retired Aquafarmer, Aquaculture I/II | Compare species numbers; probably little to add |
| Wine | stub | BloomBerry Wine Fermenting Guide / Wine appraisal guide (manual + one code note on water score), Retired Winemaker, Wine Bottle (empty), Yeast | WineHelper scoring, berry conditions (PlantList.RollBloomberryCondition), Rev16 Bloomberry seeds |
| DNA manipulator | good | DNA Manipulator (power, speed, modules, success and time, heat, apply, extract, disks) | Trait list and ranks (PlantTraitList) |
| Desequencer | good | Cryptographic Desequencer + chip pages | — |
| Reputation perks | good | Reputation perks (table with thresholds and code notes), 48 per-perk pages (some under 500 bytes) | Fill the short perk pages |
| Factions / requests | good | Factions, faction pages, Faction statuses, Marketplace Requests, Station events (requests per event) | — |
| Exchange promotions | good | Underground Exchange (permanent + promotional barters, 3 a week, priorities, crate contents) | — |
| Rent, buyout, mortgage | good | Difficulty (rent increase, property price, mortgage), The Landlord (+/Guide), Loan Shark | Check the buyout price formula against GetStoreBuyPrice |
| Display case buyer tiers | good | Display case (size, attractiveness, customers per day, value tiers 145/350, signs), Customers | — |
| Black lamp | partial | Display case §Signs, Thief / Petty Thief / Food Thief, Black Lamp (stub) | BlackLampHelper odds per BM rep |
| Immunivax | stub | Immunivax Assessment Guide (in-game paper), Immunivax Injector, Sentinel Collapse Disorder | The calc's Immunivax check rules and values (mechanics.md has no section yet either) |
| Cigarettes | stub | Hemingway Identification Guide (in-game paper), Pack of Hemingway Cigarettes | Counterfeit rules and values (from the calc page) |
| Food stamps | stub | Food Stamp Identification Handbook (in-game paper), Food Stamp | InsStampHelper: real vs fake generation, value |
| Lou | good | Lou, Lou/Guide, Lou/Dialogue (visits table with triggers) | — |
| Other storylines | good | Eleanor (+Guide, Dialogue), Li Bei Wen, Georgio, The Mentor, Dr. Jackson, Wanted criminals | Eleanor leak → nutrifruit is covered |
| Weekly visitor schedule | partial | Spread over character pages ("every Monday from day 8"), network upgrade dividends | **No single weekly calendar page.** Our Week-ahead data could be one |
| Market events | good | Station events (12 kB: start chances, weights, durations, cooldowns, price effects, customers, requests) | Queued/secret events (futurEvents, IsKnown) |
| Business permit official | partial | Business Permit, Trade Board Official, Crime (bribery points) | The corrected bribe formula and schedule (commit aa8ffa5) |
| Crime, inspections, evidence | good | Crime (15 kB), Security inspectors, Evidence Removal, Security Department Evidence Locker | RecursiveInspect details |
| Burglary / alarm / insurance | partial | Alarm System (incl. transmitter), Joe Wild, Uninsurable | Uninsured burglary chance 33 % + 5 %/night, perk modifiers |
| Luck, lottery, scratchers | good / partial | Luck (good), Lottery Ticket, Lottery Representative, Scratcher Ticket | Scratch radius and Lucky achievement |
| Chemistry heat, chem finisher | good | Chemistry, Chem Finisher, Chemical finishing recipes, Heating Plate | — |
| Cartel | good | Sector 13 Cartel, Cartel Handler, Chemist | Rev16 purity rep change |
| Furnace, fridge, power, reactor | good | Furnace, Fridge, Makeshift Micro Nuclear Reactor, PowerBloc, Recharger, Current Converter | — |
| Mouse trap | stub | Mouse Trap (363 B) | Mouse trap rules |
| Selling seeds | missing | — | Who buys seeds and when |
| Augs | partial | Aug Menace, Customer portraits, Difficulty §Augs | Portrait tells (clientFaction stays NONE, 20 % mismatch) |

## Infrastructure

- **Lua data modules (Scribunto):** `Module:Data` with `items.json` (250 kB), `sources.json` (391 kB),
  `route-index.json`, `refs.json`, `characters.json`, `labels.json`, `loot.json`, `types.json`, all marked
  "generated, do not edit"; `Module:Strings/<lang>/Item.json` for the game's own strings is mentioned but not in the
  mirror. Accessors: `data.item/title/link/name/routes/stock/ref/lootTable`. Other modules: `Item`, `Catalog`,
  `Character`, `Nav`, `PageNav`, `Languages`, `Infobox`, `Navbox`, `Main page`.
- **Templates:** `Item infobox` (driven by the item id), `Obtaining`/`Usage` (render the routes from data),
  `Route`/`Route item` (stock and source entries with `code=` citations), `Customer infobox`, `GameInfobox`,
  `StartingSpecialization infobox`, `ReputationPerkInfo`, `Customer list`, `Stock`, `CatalogCard`/`ItemCard`,
  `Annotated image`/`Annotation` (in-game papers redrawn), `Beta` (beta-only marker), `Spoiler`, navboxes. 810
  pages use DRUID infoboxes.
- **Meta:Data review** lists unused or internal definitions the generator skipped. That's where to contact the
  bot's operator.
- So the plan's step 2 (perks as `Module:` data) overlaps existing work. Better to send our mechanics into the
  articles' "How it works" sections and our data to the existing generator than to run a parallel bot.

## Stubs

- 366 non-redirect Main pages are under 500 bytes (not counting the `/<lang>/` leftovers): 296 items, 23
  organizations, 10 reputation perks, 2 faction statuses, and 35 others (dialogue index pages, category-like hubs).
- Byte size understates item pages: most are `{{Item infobox|id}}` + `{{Obtaining|id}}` + `{{Usage|id}}`, which
  render from Module:Data. They are stubs in prose ("How it works" is missing), not in data.
- Stubs that match our notes: UV Lamp, Water Purification Tablet, Black Lamp, Mouse Trap, Wine Bottle, Performance /
  Quality / Efficiency and other module pages, Plasma Cartridge Appraisal Guide.

## Recency and version

- Every current revision is from 2026-10-20 (the import, user ARTIFICER) to 2026-11-26. 1,666 are from November:
  very active, with GeorgioBot doing most of it since 11-22. Other editors: Chase, Victorp1811, JustLeafy.
- The wiki **describes Rev13** (public build). Rev16 (1.0.0.16) content is marked `{{Beta}}` (25 pages in
  Category:Beta content), and **Open beta** lists the changes, which match our rev16-changes.md (purifier
  0.10 → 0.09, bottle printer power, Out of Stock Sign, reactor tree, stock pages, mortgage payoff).

## What the wiki has that we don't

- Items A–Z (559 in Category:Items) with value, tags, sprites and generated obtaining routes, plus item lists by tag.
- 120 customer types, 26 NPCs with visit tables, and ~380 pages of dialogue and game text (incl. translations).
- 55 network upgrade pages, 49 starting perks, 13 starting specializations, 11 faction statuses.
- Locations (Dumping Grounds, Commissary, Dr. Jackson's shop), Suppliers and sourcing (28 kB), Tutorial,
  Achievements, Difficulty (very thorough), Crime, Gun mods, Chemistry recipes, organizations/lore.
- In-game manuals transcribed (hand, ribwich, fuel, ingot, wine, water, hydroponics, Immunivax, Hemingway, stamps),
  some with "the in-game guide is wrong here" notes from code.

## Mirror notes

- On Windows, titles that differ only by case write to the same file. Six pairs collide, so one page of each is
  missing from `wiki/`: Main "Cybernetic Hand/hand Appraisal Guide", "Ribwich Appraisal/appraisal Guide",
  "Chemical Supplies/supplies" (both redirects), and Template "License/fairuse", "TOC limit", "TOC right". The
  lowercase guide pages (the manual text) are the ones kept. `index.json` still lists both.
- `is_translation()` only checks the last path part, so `Probably Stolen Wiki/<lang>/about` etc. are mirrored.
