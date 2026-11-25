# Wiki plan: Probably Stolen on wiki.gg

Drafted on 2026-11-21 (run day 78) to pick up in a later session. Nothing on the wiki side has been started.

## The idea

Put the mechanics knowledge from this repo on the game's existing wiki, not on a new site. Keep it current with a
pipeline: patch → decompile → extract → diff → update the wiki, with a human review queue for anything new or
unclear. The aim is free shared knowledge that doesn't die when one person stops playing. Not ad revenue, and not
another clone site.

## The wiki as it is (checked 2026-11-21)

- **https://probablystolen.wiki.gg/**, linked from and integrated with the studio's official Discord, so treat it
  as the official wiki. Its main page calls itself "the English community guide" and doesn't say "official".
- **Problem:** it never shows up on Google; the monetized clone wikis outrank it.
- **Size:** about 18.7k pages and 14.3k articles, most of them translation subpages (`/de /es /fr /ja /ko /pl
  /pt-br /ru /zh-hans`). About 486 item articles, 25 NPCs, 118 customer types, 844 files, 75k edits.
- **Activity:** active. Daily edits by about 5 people (Rexshadow2345, Maslak, VVars, Thesysop11, Chase), 45
  users active in the last 30 days, 5 admins, no bots.
- **Content:** items A–Z, customers, characters, factions, chemistry, crafting, sourcing, plus some guides
  (Immunivax and Hemingway identification).
- **Gaps (likely):** no visible pages for appraisal, water/purifier, reputation perks, Lou, aquaculture or wine.
  Not verified: only the main navigation and the first page of the page list were checked.
- **Licence:** CC BY-SA 4.0.
- **Tech:**
  - MediaWiki 1.43.6.
  - **Scribunto (Lua)** and ParserFunctions are installed.
  - **Not** installed: Cargo, Bucket, Semantic MediaWiki, DPL, TemplateStyles, Translate.
  - Namespaces are standard plus `Module:` (828). There's no `Data:` namespace.
  - `api.php` and Special:Export are open.

## First steps (people, before code)

1. **Talk to the wiki admins.** Offer code-level mechanics content (see `docs/mechanics.md`). Ask:
   - how they handle bot accounts (flag, edit rate, sandbox first);
   - whether generated data in `Module:` pages works for them;
   - how they handle spoilers (Lou, Eleanor and the other storylines);
   - whether wiki.gg has a way to mark a wiki as official.
2. **Ask Questing Goose (via Discord)** to:
   - link the wiki outside Discord: Steam store page, community hub, website, socials. Search engines can't see
     Discord links, so this matters most for SEO;
   - have "Official" added to the main page title and description;
   - confirm they're OK with mechanics described from the code, with publishing extracted sprites and text, and
     with a public repo of extracted data. Never publish the DLL or the decompiled source.
3. **SEO groundwork:** link the wiki when answering questions on Reddit, Steam discussions and Discord, and write
   the deep pages people search for (formulas, payouts, schedules, storylines).

## Pipeline design

```
Steam update → detect build → decompile + extract → structured data (JSON)
                                                        │
                                diff vs last build ◄────┘
                                     │
          ┌──────────────────────────┼────────────────────────────┐
   known data changed       mechanics code changed          unknown / new
          │                          │                             │
 regenerate data modules   flag mapped wiki sections        review queue → ping
          │                 "needs review"                         │
          └────────► bot pushes edits ◄──── human approves ────────┘
```

- **Detect the build:** `buildid` in `steamapps\appmanifest_<appid>.acf` changes. Run as a scheduled task on the
  local PC; the game files can't go to CI or a repo.
- **Decompile:** ilspycmd 9.1 (`F:\temp\ilspycmd`, command in CLAUDE.md) → `F:\temp\ps_decomp`. Claude doesn't run
  it; the user runs or automates it.
- **Extract:** parse the data-in-code classes into JSON. Most game data is in C#, not assets:
  `ItemDirectory`, `PlantList`, `ModuleDirectory`, `FurnitureItemDirectory`, `StoreClientListDict`,
  `NetworkUpgradeList`, `AppraisalRankHelper`, rep perks… Sprites and localization come out through UnityPy
  (`tools/extract_sprites.py` and `tools/extract_perks.py` already do this).
- **Diff structured data, not C#:** decompiler output shifts between runs, so a diff of the extracted facts gives
  clean changes ("item X value 120 → 140").
- **Map prose to code:** each wiki section records the methods it depends on, plus a hash of each method body.
  A changed hash flags that section for human review. Today's `[code: Class.Method]` tags in
  `docs/mechanics.md` are the seed of this.
- **Unknowns go to review:** new item ids, classes, localization keys or client ids open a review item (GitHub
  issue or a wiki "Needs review" page). Someone tests in game and marks it [confirmed].
- **Bot writes data only, never prose:** generated data goes in `Module:` data pages (read with `mw.loadData` /
  `mw.loadJsonData`) and templates render it. If the bot ever edits articles, keep it to marked regions, and skip
  pages a human edited since the last sync.
- **Localization:** the game's string tables cover every shipped language, so the bot can keep item and perk
  names current on the language subpages (no Translate extension; plain subpages).
- **Publishing:** pywikibot or mwclient on a separate approved bot account, with edit summaries like
  "Patch X: Bloomberry yield 14 → 16".

## Local mirror of the wiki

- **Full pull through the API:** `generator=allpages` + `prop=revisions&rvprop=content`, per namespace (Main,
  Template, Module, Category, MediaWiki). Use `list=allimages` for files.
- **Updates:** a few hundred requests for the whole wiki, then incremental through `list=recentchanges`.
- **Storage:** a git repo with one file per page, so human edits show up as diffs.
- **Etiquette:** a descriptive User-Agent and `maxlag`. Don't put personal details in the User-Agent; use a
  project name.
- **Alternatives:** Special:Export for a one-off XML dump; WikiTeam's dump tool for a full-history archive (not
  needed).

## Build order

1. **Mirror:** sync script → `wiki/` git folder. Read-only, no permission needed. Use it to check the real gaps
   against `docs/mechanics.md`.
2. **Vertical slice, perks:** extractor → `perks.json` → diff against the previous build → `Module:` data page +
   template in the user's sandbox → bot push to the sandbox.
3. **Hand-written pages for the gaps,** from `docs/mechanics.md`: appraisal, water/purifier, hydroponics,
   aquaculture, wine, reputation perks, the weekly visitor schedule, Lou (spoilered).
4. Add extractors: items → plants → modules → clients/schedules.
5. Prose-to-method hash mapping and the review queue.
6. Patch detection and the scheduled run.

## Existing material in this repo

- `docs/mechanics.md`: appraisal, water, hydroponics, modules, wine, aquaculture, Honest Merchant, fraud and
  more, tagged [code] / [assumed] / [confirmed].
- `docs/game-data.md`: install and save paths, save fields, where text and sprites live, class map.
- `tools/extract_sprites.py`, `tools/extract_perks.py`: UnityPy extractors (venv `F:\temp\unitypy_venv`).
- `calc/`: the calculator page; it could be linked from the wiki as a companion tool.
