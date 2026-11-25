# Probably Stolen game data

## Where things are

- Install: `G:\SteamLibrary\steamapps\common\Probably Stolen` (Unity, **Mono**; `Mods\` folder and
  Harmony present, so the game supports mods).
- Code: `Probably Stolen_Data\Managed\Assembly-CSharp.dll`, decompiled by ILSpy to `F:\temp\ps_decomp`.
  Most game data (items, liquids, plants, modules, ranks) is **in code**, not in asset files.
- Builds: `F:\temp\ps_decomp` is Rev13 (build 26525552). The open beta is Rev16 (build 26772488); decompile it to
  `F:\temp\ps_decomp_rev16` so Rev13 stays for comparison. The beta has an empty `beta.txt` next to the exe.
- Text: Addressables localization bundles in `Probably Stolen_Data\StreamingAssets\aa\StandaloneWindows64`
  (`localization-string-tables-english(en)_assets_all.bundle`). Not extracted yet; code uses keys like
  `item_uv_filter_name`.
- Saves: `%USERPROFILE%\AppData\LocalLow\Questing Goose Studio\Probably Stolen`. `save_N.es3` (slot N),
  `save_N_dayD_<time>.es3` (backups; serve.py reads the newest one before today for the HUD's buyout delta), `saves_index.es3` (slot previews: day, credits, start scenario),
  `SaveFile.es3` (settings), `GameLog_*.txt`, `Player.log`. Easy Save 3 JSON with `__type` keys, not
  encrypted. `storeStation.value.storeEventManager` holds the active and queued market events (see
  mechanics.md, Market events); `playerStore.value.exchangeManager.activePromotionalBarterIds` the week's
  3 exchange promotions. `playerStore.value.mainInvJSON` is a JSON string `{"saveItems": [...]}`: a flat
  list of every item in the store (machines and their contents), each with `identifier`, `uuid` (save-local),
  `uniqueId` (stable across saves), `childItems` (uuids) + `childItemInventoryNode` (which slot of the parent),
  and tags as parallel `_keys` / `_values` (valueInt/Float/Long/Double/Bool/internalValueString, `valueEnabled`).
  Liquids are `CURRENT_PART_<LIQUID>` in µL. Machines: `ITEM_TYPE_STRING` = machinery, `machinery_drawn_power`,
  `MACHINE_STATE_TAG`, `MACHINE_PROGRESS_CURRENT/TARGET_TAG`, `CURRENT_PROCESSING_SPEED_TAG`; batteries
  `power_source_item_energy/_max_energy`; converters `CURRENT_CONVERTER_TAG`. Slot numbers per machine are in
  machines.py. Saved per-module `TEMP_PERCENTAGE_*` values are stale (recomputed on load). `playerStore` holds `playerCash`, `appraiserLevel`, `appraisalProgress`, story flags.
  **Not strict JSON**: dictionaries with int keys are written bare (`{8376:{...}}`); quote them with
  `([{,])\s*(-?\d+)\s*:` → `$1"$2":` before parsing. Useful fields: `storeStation.value.dayCounter`;
  in `playerStore.value`: `nextAugSpawnDay` (pre-rolled next aug), `dayUntilRent`, `rentValue`,
  `difficultyId`, `startScenarioId`, `soldStolenOrContrabandThisRun`, `appraisalBlacklist`,
  `networkUpgrade` (id → `state`, 2 = unlocked), `startingPerks[].id`, `storeReputations[]` (amount,
  perks[].isUnlocked), `storeRequests`, `secData` (`badChemTrackerFraud`, evidence), `storeClientData`
  (story timers: `lou*`, `eleanor*`, `li*`, `isJuanMet`, `johnSmithMetDay`…), `wantedStatus` (poster id → 1 when
  closed). Recurring wanted visitors [code: StoreClientManager]: Juan (wanted7, sells) on days where
  day % 8 = 1 once met; John Smith (wanted8, buys food) every 7 days after `johnSmithMetDay` until reported.

## Text

Most UI text is in the Addressables bundles under `StreamingAssets\aa\StandaloneWindows64`
(`localization-string-tables-<lang>_assets_all.bundle`), but some tables live in `resources.assets` as
`<Table>_<lang>` + `<Table> Shared Data` MonoBehaviours, e.g. `RepPerkTable_en` (keys
`rep_perk_<ID>_name/_desc/_flavor`). No type trees: entries are `[int64 id][int32 len][utf-8][pad 4]`, and
the shared data maps the same ids to keys. `{0}` arguments come from
`StoreReputationPerk.GetDescriptionArguments`.

## Sprites

`tools/extract_sprites.py` (needs UnityPy; venv at `F:\temp\unitypy_venv`) copies the inspection sprites
from `sharedassets1.assets` into `calc/img/`. The build has no type trees, so prefab data was read from
raw MonoBehaviour bytes in `level1` (scratch scripts in `F:\temp\ps_sprites`). What's what:

- **Plasma** (all 319×124, stacked bottom to top): `color_normal` (blue) / `color_high_quality`
  (magenta) / `color_poor1` (grey) / `color_poor2` (green), `cartridge`, `condition_wear` or
  `condition_heavy_wear`, `condition_screws`, `condition_reinforced`, `condition_crack1`, `seal_ll` /
  `seal_zhong` / `seal_republic` / `seal_ignition`.
- **Cigarette** (83×141, CigaretteUI lists, index 0 = genuine): box `box_ok`; box faults are tints over
  it (pale white 9.8 %, dark black 9.8 %, red 7.8 %, orange 7.8 %); letterings `letter-correct`,
  `letter-font` (caps), `letter-incorrect1` i/y, `2` a/e, `3` no g, `4` m/w, `letter-chinese` (empty sprite, text
  in game), `letter-incorrect5` n/m [names: player]; logos `logo-correct`, `logo-simple`, `logo-complexe1`, `logo-complexe2`, upside-down
  `logo-correct` (flipped vertically [confirmed: player]); seals `seal-correct`, `seal-open` (torn).
- **Food stamp** (137×96, StampUI, all layers over `card`; index 0 = genuine): `text box` (amount is TMP
  text), seals `seal golden` (the real one, matches the guide's `example_seal`) / `seal holo` (unused by the
  code), chips `chip correct` / `color` (dark) / `damaged` / `_cracked`, logos `logo correct` + `incorrect`,
  `incorrect2..5`, letterings `letter correct` + `incorrect` (bold), `2` socal progrm, `3` no Republic,
  `4` pink, `5` font, `6` thin, `7` rebuplic, `8` squashed. The list order inside the prefab wasn't read; only
  "correct = genuine" matters.
- **Hand** (456×402, AppHandUI lists per material `1steel` / `2carbon` / `3gold`): `<m>_hand_1normal|2wear|3damage`,
  `<m>_addon_1armor|2blade`, interface full/symbol (game typos: steel `int_syml_`, carbon `int_symboll_`, gold
  `interface_` / `interface_symbol_`) × `emg|emgp|ni`; Unspecified has no interface layer. The marking (FULL /
  SYMBOL, 50/50) is cosmetic. The armour plate leaves a gap over the interface.
- **Ribwich** (265×104, RibwichUI): `bottom_bun`, meat `ribs` or `double_meat` (double replaces meat, pickles and top
  bun), `pickles` / `pickles_extra`, `top_bun_normal` / `top_bun_deluxe`, wrap `warp_normal` (sealed, game typo) /
  `wrap_open_flipped` (both open variants), `davre_logo_correct` + `incorrect1..7`, `ribwich_logo` + `incorrect1..3`,
  stamps `bar_code` (TMP text "m/ y") and `facility` (TMP "#n"). Pickles NONE (−1) is defined but never generated.
- **Immunivax** (231×39, InjectorUI): display 0 `indicator_green`, 1 expired `indicator_orange`,
  2 `indicator_missing`, 3 spent `indicator_red`; body `injector_base`, wrong colour `injector_color1/2`,
  broken `injector_dam1..3`; `cap`.

## Classes used

| Topic | Classes |
|---|---|
| Appraisal scoring and fees | `AppraisalServiceHelper`, `AppraisalRankHelper` (rank table), `AppraisalItemRegistry` |
| Hand | `AppHandHelper` (values, spawn types) |
| Ribwich | `RibwichHelper` (values, counterfeit rules, spawn), `RibwichUI`, `PreBuiltItemHelper.CreateRibwichRandom` |
| Liquids | `Liquid` (per contaminant: particle size, purifier floor, filter numbers) |
| Water | `WaterHelper` (purity, filters, UV, tablets), `WaterFeatureHelper` (grades), `ItemConditionList` (grade value modifiers) |
| Purifier | `MachinePurifier` |
| Plant purifying / polluting | `PlantWaterQuality`, `PlantTraitList` |
| Hydroponics | `MachineHydroponic`, `HydroponicHelper`, `PlantHarvest`, `PlantList` (crop stats), `PlantGeneticsHelper` |
| Modules | `ModuleDirectory` (stats), `ModuleHelper` (totals → speed/power/quality), `ModuleEffectHelper` (random effects, placement) |
| Water items | `AmenitiesItemDirectory` (UV, filters, portable purifier, pitcher), `StoreClientList` (water trader stock) |
