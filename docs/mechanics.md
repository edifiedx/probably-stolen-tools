# Probably Stolen mechanics

What the game code does, from the decompiled `Assembly-CSharp.dll` (ILSpy output in `F:\temp\ps_decomp`,
outside this repo). Each fact is marked:

- **[code]**: read straight from the decompiled source (file named).
- **[assumed]**: inferred or not yet checked in game.
- **[confirmed]**: checked in game by the player.
- **[Rev16 IL]**: new or changed in the open beta (VERSION 100-Rev16, build 26772488), read from the DLL's IL against
  the Rev13 source; not re-read in decompiled C# and not checked in game. Everything unmarked is Rev13 code that the
  comparison didn't flag. Overview: [rev16-changes.md](rev16-changes.md).

Units used by the code: liquids are stored in **µL** (1 mL = 1,000; 1 L = 1,000,000). Purity and
contaminant shares are in **basis points** (bp, 1/100 of a percent: 9,900 = 99.00 %).

---

## Appraisal

### Scoring an estimate (all items) [code: AppraisalServiceHelper, AppraisalRankHelper]

- **Grade** comes from your estimate compared with the true value (integer maths, `value * pct / 100`):
  - Perfect: 95 % – 105 %
  - Excellent: 90–95 % or 105–110 %
  - Good: 85–90 % or 110–115 %
  - Mediocre: 75–85 % or 115–125 %
  - Awful: ≤ 75 % or ≥ 125 %
- The client **refuses** an estimate under 50 % or over 150 %, or one whose grade pays 0 % at your rank.
  Each refusal adds 49 impatience, so the third refusal (at 100) makes them walk out.
- **Pay = base fee + fee % × your *estimate*** (not the true value):

  | Rank | Base fee | Perfect | Excellent | Good | Mediocre | Awful | Promote at |
  |---|---|---|---|---|---|---|---|
  | 0 Junior | 20 | 15 % | 12 % | 10 % | 8 % | 5 % | 100 progress |
  | 1 Appraiser | 40 | 18 % | 15 % | 12 % | 10 % | refused | 150 |
  | 2 Senior | 60 | 21 % | 18 % | 15 % | refused | refused | 250 |
  | 3 Master | 100 | 25 % | 21 % | refused | refused | refused | — |

  Progress per accepted estimate is 10 / 7 / 5 / 4 / 3 for perfect…awful (negative for refused grades at
  higher ranks).
- **Best estimate: the true value × 1.05 (rounded down so it stays within the band).** It's still
  Perfect and pays the most. Going higher into Excellent never pays more (e.g. rank 1: 18 % × 1.05 >
  15 % × 1.10).
- Hands unlock at rank 0, ribwiches at rank 1, plasma fuel at rank 2 (AppraisalItemRegistry).
- **Item toggles** (appraisal sign) [code: AppraisalItemRegistry.GetPool, StoreClientListAppraisal.CreateAppraisalRandom]:
  each scavenger visit picks **one type** uniformly from the allowed ones when they finish talking (so a
  toggle also applies to scavengers already queued), then brings **2–4 items** (uniform, same for every
  type). Below Master you can only block types older than your newest unlock; at Master, any. One type
  must stay allowed.
- **Expected pay per item** with perfect estimates (simulated from the spawn code, 400k items):

  | Type | Mean value | Median | 10th / 90th pct | Senior pay | Master pay |
  |---|---|---|---|---|---|
  | Hand | 210 | 160 | 50 / 425 | 106 | 155 |
  | Ribwich | 220 | 180 | 40 / 480 | 108 | 157 |
  | Plasma | 310 | 255 | 90 / 480 | 128 | 181 |

  Plasma only: about +12 % (Senior) / +10 % (Master) over leaving all three on. A visit averages 3 items.
- **How often a scavenger comes** [code: ShowcaseHelper.GetDisplayCasePrediction, AppraisalRankHelper.GetAttractionChance]:
  only while your certificate sits in the display case. Daily chance = base × (2 + days missed) / 2, capped at
  100, rolled independently of the other display-case clients; a visit resets the count. Days missed only
  count while the certificate is on display.

  | Rank | Base | After 1 miss | After 2 | After 3 | Long-run share of days | Per week |
  |---|---|---|---|---|---|---|
  | Junior | 33 % | 49 % | 66 % | 82 % | 47 % | 3.3 |
  | Appraiser | 42 % | 63 % | 84 % | 100 % | 55 % | 3.8 |
  | Senior | 48 % | 72 % | 96 % | 100 % | 60 % | 4.2 |
  | Master | 55 % | 82 % | 100 % | — | 65 % | 4.6 |

### Hand value [code: AppHandHelper.GetCorrectValue]

Start at 100, add each part, floor at 50:

| Part | Option | Value |
|---|---|---|
| Material | Aluminum alloy (steel sprite) | +0 |
| | Carbon composite | +50 |
| | Gold plated | +200 |
| Interface | EMG | +0 |
| | EMG+ | +45 |
| | Neural | +120 |
| | Unspecified | −60 |
| Condition | None | +0 |
| | Wear | −35 |
| | Damage | −85 |
| Addon | Armored | +50 |
| | Bladed | +80 |
| Set | **Tactical**: carbon + (EMG+ or neural) + no condition + armored + bladed | +100 |
| | **Deluxe**: gold + neural + no condition | +200 |

The interface *marking* (full / symbol) doesn't affect value; it's only how the interface is shown. Steel and carbon show
either text or the symbol; gold shows only the symbol [confirmed by the player]. The code rolls FULL/SYMBOL 50/50 for every
material and the gold text sprites exist, so the gold UI's "full" slots presumably point at the symbol objects in the prefab [assumed].

### Ribwich value [code: RibwichHelper.GetCorrectValue]

1. **Opened** wrap (open left or open right): **40**, nothing else counts.
2. **Counterfeit**: **40**, if any of these hold:
   - month not 1–12, or year outside **425–429** (first run) and **432–438** (second run);
   - facility number not 1–35;
   - Davre logo isn't the correct one;
   - first-run date (425–429) **with** a Ribwich logo, or second-run date (432–438) **without** the
     correct Ribwich logo;
   - production-date stamp or facility stamp missing;
   - bun and pickles mismatch: a deluxe bun needs extra pickles, a normal bun needs normal pickles.
3. Otherwise start at **150** and add:
   - double meat **+800**
   - deluxe edition (deluxe bun + extra pickles) **+300**
   - first month of the first run (1/425) or last month of the second run (12/438) **+50**
   - first production run (year 425–429) **+80**
   - facility **1, 2, 5, 8, 21, 34** → **+50**; **7, 15, 18, 26, 31** → **−50**
   - floor 40.

Spawn odds (PreBuiltItemHelper.CreateRibwichRandom): 10 % opened, then 15 % counterfeit, 5 % double
meat, 15 % deluxe, rest normal. So 13.5 % of ribwiches are counterfeit.

Which mistake a counterfeit has [code: RibwichHelper.SetRandomCounterfeitMistake, a first-hit chain]: wrong
facility number **55 %**, wrong Davre logo **19 %** (≈ 2.6 % of all ribwiches, about 1 in 40), impossible
production date 14 %, deluxe bun/pickles mismatch 5 %, date stamp missing 3.8 %, facility stamp missing 3.6 %.
**Ribwich-logo mistakes are never generated**: those branches need the "incorrect" date to fall in a real run,
but `GenerateIncorrectProductionDate` always returns month 13–15 or a year outside both runs (period 0).
The value code still checks the logo, so the page keeps the toggle.

### Plasma fuel cell value [code: PlasmaHelper.GetCorrectValue]

Base **300**, then:

| Feature | Value |
|---|---|
| Casing wear: worn / heavy | −45 / −90 |
| Cracked casing | −150 |
| Uncovered screw | −30 |
| Reinforced casing | +60 |
| Colour: high quality / poor (either of the two poor colours) | +150 / −150 |

Seal bonus (only one applies, and only if its conditions hold):

| Seal | Bonus | Needs |
|---|---|---|
| LL | +60 | standard or poor colour (nothing on high quality) |
| Zhonghua | +120 | standard colour, no wear, no crack, no uncovered screw (reinforced is fine) |
| Republic | +120 | standard colour, no crack |
| Ignition Lab | +750 | high-quality colour and a plain casing: no wear, crack, uncovered screw or reinforcement |
| None | 0 | |

**Minimum 90.** A mint Ignition Lab cell is 300 + 150 + 750 = **1,200**.

Spawn odds (PreBuiltItemHelper.CreatePlasmaRandom): 6 % mint Ignition Lab, then 25 % LL (random
condition and colour, never high quality), 20 % Republic (standard colour, never cracked), 20 % Zhonghua
(standard, clean, 25 % reinforced), rest fully random (any seal or none, any colour). The colours' looks
are in the game's fuel guide, not in code.

---

## Water

### Purity and grades [code: WaterHelper.GetWaterPurity, WaterFeatureHelper]

Purity = water ÷ total liquid (bp). Grades and sale value (base 40 credits per litre, modified by
grade) [code for the thresholds and modifiers; **[assumed]** that the modifier multiplies the 40/L base]:

| Grade | Purity | Modifier | ≈ credits / L |
|---|---|---|---|
| Pure | ≥ 99.90 % | +100 % | 80 |
| High quality | ≥ 99.00 % | +50 % | 60 |
| Base | ≥ 98.00 % | 0 | 40 |
| Ghostwater | ≥ 96.00 % | −33 % | 27 |
| Rust water | ≥ 90.00 % | −75 % | 10 |
| Gutterflow | below | −90 % | 4 |

Minerals count as contaminant here: hydroponic water with nutrient minerals in it is lower purity.

### Contaminants [code: Liquid.InitLiquid]

| Contaminant | Particle size | Purifier order | Filter catches (size ≥ 22) | Reed floor at rank 1 |
|---|---|---|---|---|
| Physical contaminant | 100 | 1st | yes, 1.5 mL per 2 durability | 0.07 % |
| Microbes | 50 | 2nd | **never** (only UV / tablet) | 0.09 % |
| Organic waste | 40 | 3rd | yes, 1 mL/durability | 0.10 % |
| Microplastic | 25 | 4th | yes, 1.5 mL per 2 durability | 0.18 % |
| Mineral | 30 | 5th (last group, first of it) | yes, 2 mL per durability | **never removed** |
| Heavy metal | 12 | 6th | no (too small) | 0.25 % |
| Chemical contaminant | 2 | 7th (very last) | no (too small) | 0.16 % |

### Water purifier machine [code: MachinePurifier.PurifyContainer]

Each machine cycle, with power and a container in its slot:

- **Budget (µL)** = (min(volume, 10 L) × 0.3 % + 25 mL) × (dirt bonus + performance % / 100) × 1.25.
- **Dirt bonus** rises as the water gets dirtier (linear between points): ≥ 98 % → 1×, 94 % → 2×,
  88.5 % → 5×, 80 % → 10×, 62.5 % → 15×, ≤ 37.5 % → 20×.
  So the purifier removes a lot per cycle from filthy water and only ~69 mL per cycle from 10 L of
  nearly clean water.
- It spends the budget **largest particles first**: physical → microbes → organic → microplastic → the
  rest; then **mineral → heavy metal → chemical**, each finished before the next starts (the
  last group is still sorted by particle size, not shared). So heavy metal is only touched once the
  minerals are gone, and adding nutrient tablets before purifying shields the metal.
- It stops at a **max purity cap** set by the machine's **quality** bonus (raw module total):

  | Quality ≥ | 0 | 15 | 25 | 50 | 75 | 100 | 200 |
  |---|---|---|---|---|---|---|---|
  | Max purity | 99.01 % | 99.16 % | 99.36 % | 99.65 % | 99.80 % | **99.91 % (Pure)** | 100 % |

  With no quality modules it can only reach high quality. **Pure water needs quality ≥ 100.** Rev13 capped quality
  100–199 at exactly 99.90 %, right on the Pure line; Rev16 gives it 0.01 % of slack (multiplier 0.1 → 0.09) [Rev16 IL].
- **Performance** adds to the dirt bonus (perf 16 → +0.16, about +16 % budget at clean water, much less
  relatively when the water is filthy). **Efficiency** only cuts power use.

### Moisture farm [code: MachineMoistureFarm]

- Each cycle with power (6 base) and a liquid container with free space in its slot: makes
  **850 mL × (100 + performance %) / 100** of water, then ÷ (1 + 0.25 × (running farms − 1)) for shared air
  (2 farms → 80 % each, 3 → 67 %, 4 → 57 %).
- Grade from the machine's total quality bonus (raw module total, not halved): **below −50 gutterflow, −50 to −1
  rustwater, 0–49 ghostwater, 50–99 base, 100–149 high quality, 150+ pure.** No modules = ghostwater.
- **Grades are steps**: quality inside a band changes nothing. Purity is rolled inside the grade's band
  (`WaterHelper.AddWater`), and for ghost / base / high quality it's rolled **near the bottom edge** (`RollNearLowerEdge`:
  sum of two exponentials, scale 8 % of the band, mean ≈ 16 % up the band): ghostwater ≈ 96.3 % on average
  (mostly 96.0–96.6), base ≈ 98.2 %, high quality ≈ 99.15 %.
- Its ghostwater uses the generic mix (`waterContaminantDistribution`: chemical 30 %, organic 20 %, microbes 15 %,
  minerals 15 %, physical 10 %, heavy metal 10 % of the dirt), not the trader's ghostwater mix. At 96.3 % that's
  ~0.55 % minerals: far less than gutter tap water (~6 %), so filter + reed can finish it.
- Value 350. Jackson always stocks one while you don't own one, 25 % per visit once you do.

### Hydroreed (and any plant with the Purifying trait) [code: PlantWaterQuality, PlantTraitList]

Hydroreed has **Purifying rank 4** innately. Once per hydroponic cycle, on the water in **its own
hydroponic's water slot**:

- For every filterable contaminant **except minerals**, it removes
  **max(1 mL, share × amount)**, where share = min(95 %, 10 % × rank^0.75) → **rank 4 = 28.3 %**
  (rank 1 10 %, 2 16.8 %, 3 22.8 %, 6 38.3 %, 8 47.6 %).
- It never takes a contaminant below its **floor** = water × (base floor ÷ rank). At rank 4 the floors
  add up to about **0.19 %** for the usual water contaminants, so the reed alone tops out at about
  **99.8 %** on mineral-free water (high quality, not pure). Higher ranks lower the floors.
- **It leaves minerals alone.** That makes it the right tool for crop water (keeps nutrients) and the
  wrong one to finish sale water when minerals are in it.
- Machine modules don't change it: no performance, quality or efficiency term. It runs **once per
  cycle** (`HydroponicHelper.ContinueGrowing` calls the grow-tick hooks once, outside the speed loop),
  so speed never adds passes per night; only a turbo booster's extra cycle does. Speed only changes how
  often you replant: required progress 18 → 3 nights at speed 6–8, 2 at 9+, 4 at 5 (it isn't perennial;
  it gives back 1 seed, 50 % a second, and +1 filter per Hydroreed Filter module, so faster = more seeds
  and filters per night). The cleaning pass also runs on the harvest night.
- What it removes **turns into water** (water += removed), so the volume doesn't drop.
- Purifying rank is the only lever (DNA): higher rank, bigger share and lower floors.
- Hydroreed takes **no contaminant damage** (effect 0) and is happy with 0–2 % minerals, so it can sit
  in filthy water.
- Its harvest is seeds plus **1 hydroreed filter per Hydroreed Filter farm module** installed.

**So, compared with the purifier:**

- The reed removes a share of each contaminant per cycle; the purifier removes a fixed volume budget.
- The reed works on all contaminants at once; the purifier goes biggest particle first.
- The reed doesn't touch minerals; the purifier removes them last.
- The reed has a floor at ~99.8 %; the purifier's cap depends on its quality bonus.
- The reed's early cycles on dirty water are fast and it slows as contaminants shrink. The purifier gets
  faster on dirty water too, through the dirt bonus.
- The reed is limited by contaminant floors and the purifier by its quality cap. **Neither reaches Pure
  without quality-100 modules on the purifier.**

### One-shot treatments [code: WaterHelper, AmenitiesItemDirectory]

- **UV light** (`uv_filter`): use it on any non-empty container to remove **all microbes** instantly. It
  has **no durability and is never used up**, so one is enough unless you want it slotted in a filter
  container and also used by hand. It also works as a filter in a filter container (microbes don't
  pass); the water pitcher won't take it.
  Sources: **Dr. Jackson's stock** once the water-trader network upgrade is unlocked (20 % per visit if
  you don't own one, 10 % if you do; "own" = anywhere in your shop's inventories; his stock is
  re-rolled on every arrival, see below; also when he comes to your shop as a client, days ≥ 12 with
  day % 7 = 5) and a 15 % (luck-scaled) roll in the **service loot crate** (`FillService`). Service
  crates come only from the **thief** (black market): 30 % × BM-rep multiplier per visit for a crate
  (always with the BM_RELIABLE perk), and about a quarter of crates are service crates, so roughly 1 %
  UV per thief visit (≈ 4 % with BM_RELIABLE). **No starter kit or scenario includes one**, and
  Monday special stock doesn't roll it. Item: Davre-made, value 150, sprite `uv`.
- **Purification tablet** [code: AmenitiesItemDirectory.WaterPurificationTablet, ChemicalHelper.HandleChlorine;
  confirmed: 2nd tablet in 6 L rust water took microbes 90 → 74 mL]: it's a chem item holding **15 mL chlorine**.
  The chlorine is used up in one tick for a budget of 15 × 5.1 = **76.5 mL**, spent first on **chemical contaminant
  above 0.7 % of the volume**, the rest on microbes. In dirty water the first tablets go almost entirely to
  chemicals (the purifier's slowest part). The old `OnWaterPurificationTabletAdded` handler (−75 microbes,
  −10 chemical) is no longer called.
- **Portable water purifier**: sets the container straight to **98 % (base water)** if it's below that,
  taking dirt away from everything except chemical/heavy metal first. Costs 1 charge per 100 mL of
  container volume.
- **Filters** (when pouring *into* a filter container): each contaminant with particle size ≥ the
  filter's size (water filter / advanced / hydroreed filter = 22, Kotton fabric = 150) is stripped down
  to ~0.16–0.2 % of the amount poured, at the durability costs in the table above. They catch
  **minerals** too, and never microbes, heavy metal or chemicals. Durability: water filter 400, advanced
  400 (+50 per cycle, regenerates), hydroreed 200, Kotton 1000. The water, advanced and hydroreed
  filters filter **identically** (same size 22, same `HandleFilter` code); only durability differs.
  The advanced filter's +50 fires every night wherever it is (all owned items get the nightly tick),
  capped at 400. Value: water filter 25, dropping toward 1 as it wears; advanced 350, hydroreed 20.
  **Kotton fabric (150) catches no water contaminant** (the biggest, physical, is 100). It only
  catches the size-200 solids: plant matter, coffee mush, dream/nightmare cap mush, debris, and it
  strips those completely (no floor), 2 durability per 1000 removed. A size-22 filter would catch
  them too, so kotton first only spares the real filter when those solids are in the mix.
- **Hydroponic nutrient tablet**: +15 mL minerals.

### Trader / premade water mixes [code: WaterPremadeHelper]

Share of the dirt, by kind:

| Water | Organic | Microbes | Physical | Chemical | Mineral | Heavy metal |
|---|---|---|---|---|---|---|
| Pure / high quality / ghost (`waterContaminantDistribution`) | 20 % | 15 % | 10 % | 30 % | 15 % | 10 % |
| Ghostwater (`ghostwater…`) | 25 % | 30 % | 10 % | 15 % | 5 % | 15 % |
| Base | 20 % | 10 % | 10 % | 30 % | 15 % | 15 % |
| Rust | 22 % | 15 % | 10 % | 30 % | 15 % | 8 % |
| Gutterflow | 29.9 % | 15 % | 10 % | 30 % | 15 % | 0.1 % |

**A filter pour plus UV removes everything except chemicals and heavy metal.** So after them, purity =
1 − (chemical + heavy metal). Base water at 98.5 % → ~99.3 % (high quality) for about 7 filter durability
per litre. Pure needs chemical + heavy metal ≤ 0.10 %. Only the reed (floors 4 + 6 bp at rank 4, which
lands at ~99.89 %, just short) or a quality ≥ 100 purifier can do that. **Pure via the reed needs Purifying
rank 5+** (floors 3 + 5 bp).

For tiny amounts the filter is very cheap: each contaminant kind costs one removal step (1–2 durability)
per pour, however little of it there is.

### A sensible order [assumed, from the rules above]

1. Very dirty water: either works. The purifier's dirt bonus makes it strong here. A filter pour takes
   physical, organic and microplastic out in one go, cheaply.
2. Microbes: UV, once, free.
3. Grind down with the reed (crop water) or the purifier (sale water).
4. For Pure sale water: a purifier with quality ≥ 100 to finish. The reed can't, and heavy metal and
   chemicals are only removed by the purifier or the reed.

---

## Chemistry: heat [code: ChemicalHelper.HandleTemperatureReaction]

- **Nothing in coffee burns.** Caffeine has no boiling point and no heat reaction. Coffee mush doesn't
  burn either; heat *converts* it, each reaction tick:
  - **≥ 50 °C with alcohol**: 15 % of the mush is processed; 75 % of that becomes caffeine if there is
    ≥ 5× as much alcohol as mush processed (less, pro rata, below that); the rest becomes plant matter.
  - **≥ 80 °C with water**: 5 % processed, only 12.5 % becomes caffeine; the rest becomes plant matter.
- What heat *does* cost: evaporative liquids boil off above their boiling point at 2 % per tick
  (minimum 100): **alcohol 78.37 °C**, water 100 °C, lipobond agent 55 °C. So for alcohol extraction
  hold 50–78 °C.
- **Alcohol needed** (alcohol isn't used up; ratio rises as mush is consumed): coffee's 5× is against
  the 15 % processed per tick, so **0.75× the mush** gives the full 75 %. Caps compare against *all*
  remaining mush: **5× the mush** for the full 50 % (dream/nightmare cap ≥ 40 °C, 10 %/tick, min 2 mL).
  Simulated total yield, coffee / caps: 0.25× 50 / 9 %, 0.5× 69 / 16 %, 1× 75 / 25 %, 2× 75 / 37 %,
  3× 75 / 45 %, 4× 75 / 48 %, 5× 75 / 50 %.
- **Lipobond agent** [code: HandleLipobondAgentSedimentation]: binds fat (oil) into **debris**, 1 part
  lipobond per **8 parts fat**, used up. Any temperature; 20 % of the bindable fat per tick (min 1 mL).
  Lipobond boils off above 55 °C, so add it cool. Debris is size 200: Kotton fabric strips it.
- **Protein + acid (or base)** [code: HandleProteinPrecipitation]: 1:1, both used up; the protein
  becomes debris, the acid just goes. Only the **net** excess of acid over base (or base over acid)
  counts, since acid and base also neutralise each other 1:1 (10 %/tick, min 1 mL). Any temperature,
  20 %/tick. A stabilizing agent in the mix also eats 5 % of the acid and base per tick.
- **Caps degrade with heat**: dream mush from 50 °C, dream extract from 60 °C, nightmare extract from
  50 °C (10 % per 2 °C over), all ~90 %+/tick at 100 °C. Extract caps at 40–49 °C.
- Only the dream/nightmare cap mush and extracts degrade (separate handlers). Organic waste at ≥ 80 °C
  breaks down (15 %/tick, all of it at ≥ 100 °C), a third of it into physical contaminant.
- Reactions and boiling tick **once a second** on every liquid container (`onOneSecondItemFunc`),
  plus once nightly. [assumed: game seconds, paused when the game is]
- **Heating plate** [code: MachineHeatingPlate]: **target is fixed** at 99 °C with no module and 160 °C
  with one; the +/− buttons only appear with **2+ modules** (then 26–160 in 5 °C steps). [confirmed: no
  buttons on a stock plate] Max 160 °C needs
  one chem module (`chem_module`, value 250; the only module the plate, blender etc. accept; it
  sticks once fitted; only the count matters, not its stats or effects). It heats by (target − current) × f / 350 + 1 °C a second, f = 10 (low) / 30 (high), ×4
  with 3 modules, ×16 with 4; volume doesn't matter. Stock plate can't pass 99 °C, so it can't boil
  water.
- **Cooling** off the plate: each second the gap to 26 °C shrinks by 125 s × 0.05 / (√volume µL + 11);
  for ~250 mL that's ~1.2 %/s (from 48 °C to 40 °C in ~37 s). Reactions keep ticking anywhere, so a
  container heated once and left to cool keeps extracting. Low heat at 44 °C adds ~2.6 °C/s.
- **Boiling water off on the plate** (module fitted, target > 100): 2 %/s of what's left, min 0.1 mL/s,
  so 1 L is gone in about 5 minutes. Caffeine and the solids stay. Compare the **evaporator**
  [code: MachineEvaporator]: 300 mL of evaporative liquid a *night* (× performance), split
  proportionally, needs a battery; it saves quality-bonus % of it as distillate, so **nothing without
  quality modules** [confirmed: empty distillate with no modules]. Solvent-recovery module (275):
  quality +50, efficiency −25 (more power), and the distillate keeps **alcohol only**, so it returns
  half the evaporated alcohol, pure. More quality from universal modules raises it (cap 100 %).
  The evaporator doesn't heat the container, so nothing degrades in it; boiling off on the plate cooks dream
  extract (degrades from 60 °C), so dry caps in the evaporator and caffeine on the plate.

### Chem machine modules [code: MachineBlender, MachineHeatingPlate, MachineChemFinisher, MachineEvaporator]

- **Blender, heating plate, chem finisher** take only `chem_module` (MODULE_TYPE_CHEM) and only count them:
  - Blender: content lost **35 / 20 / 10 / 5 / 0 %** with 0–4 modules. The loss is the same share of every
    component (`BlendInto`), so it costs yield, never purity.
  - Plate: 0 = fixed 99 °C, 1 = fixed 160 °C, 2+ = adjustable 26–160 °C; 3 / 4 heat ×4 / ×16 faster.
  - Finisher: impurity added 12 / 6 / 3 / 1 / 0 %.
- **Evaporator** takes universal + evaporator modules and uses their stats: performance = mL per night
  (300 × (1 + perf %)), quality = % of the evaporated liquid kept as distillate (0 with no quality),
  efficiency = power. Solvent recovery (+50 quality, −25 eff) keeps alcohol only.

### What removes what (cooking clean) [code: Liquid, WaterHelper.HandleFilter, ChemicalHelper]

- **Only water, alcohol and lipobond evaporate** (the only liquids with a boiling point). Heat and the
  evaporator never remove a contaminant; drying concentrates them.
- **Filters go by particle size** (removed if size ≥ filter size; 99.84 % of it, 2 durability per mL by default):
  Kotton (150) takes size 200 = cap/coffee mush, plant matter, debris. Water filters (22) take those plus
  physical (100), organic waste (40), mineral (30), microplastic (25). No filter takes heavy metal (12),
  water/alcohol (10), any extract/caffeine/protein/fat/acid (5) or chemical (2); microbes are skipped.
- **Microbes**: gone at once when alcohol is ≥ 40 % of the volume (`HandleMicrobeAlcohol`); also 100 °C,
  −20 %/tick at 70 °C, or acid/base (1 part kills 100). Nothing left behind.
- **Protein** (size 5): only acid/base turns it into debris (1:1), then filter. **Fat**: only lipobond (1:8).
  Excess acid stays in the product (base cancels it 1:1); excess lipobond evaporates.
- **Chemical contaminant and heavy metal can't be removed from a cook.** The purifier removes the biggest
  particles first and those two last (`REMOVED_LAST`), so it takes the extract first. Keep them out:
  - Acid, base, lipobond, reducing agent and fanta precursor bottles get **2–8 % dirt** (`SetImpurity`),
    split by sequential rolls: chemical ~1/2, physical ~1/4, microbe ~1/8, heavy metal ~1/8 on average.
    About 5/8 of it is permanent.
  - Spirits poured from a kit (`PourSpirit`) are cut with **base-grade water**, whose dirt is 30 % chemical
    and 15 % heavy metal. Alcohol distilled through solvent recovery is pure; the mini alcohol bottle
    (175 mL alcohol + 75 mL plain water) has none. Alcohol isn't used up, so distil once and reuse it.
- **Per cap (32.5 g)**: 27.3 mL mush, 4 water, 2 protein, 2 microbe, 2 physical, 0.5 mineral. At 5× alcohol,
  ~13.7 mL extract. Clean route: blend into clean alcohol → microbes die → acid = protein → 40–49 °C →
  water filter (or Kotton then a water filter) → evaporator → finisher. Left: the acid's chem + heavy metal,
  ~1–5 % of the acid volume, i.e. ~99.3–99.8 % purity, so lab pure is possible with 4 finisher modules.
  Skip the acid and the protein alone holds it at ~87 % (near-pharma with 1+ finisher module at best).
- **Per coffee bean (50 g base)**: 16.2 mush, 2.75 caffeine, 5 fat, 5 protein, 5 physical, 2 water. Fat and
  protein are each as big as a third of the caffeine, so lipobond (0.63 mL) and acid (5 mL) are what make
  pharma possible; the filter alone leaves ~60 %.

### Chem finisher products [code: ChemFinisherRecipe, ChemicalProductHelper.GradeProduct]

- Dream dust: **2 mL per vial**, must be **dry** (≤ 0.1 mL of water/alcohol/lipobond in the container).
  Purity = active extract ÷ everything in the vial, so solids count against it.
- Grades: ≥ 99 % lab pure, ≥ 90 pharma, ≥ 80 near-pharma, ≥ 60 street standard, ≥ 45 cut, ≥ 30 junk,
  below that starch grade. Narcotic buyers refuse junk and starch outright; pickier ones (grade 2+)
  refuse cut, grade 3+ also refuse street standard (`WillAcceptNarcotic`).
- Grade value modifiers [code: ItemConditionList]: lab pure +135 %, pharma +85, near-pharma +40, street
  0, cut −45, junk −75, starch −95. Dream dust base value 18 (MEDICAL, so a medical shortage helps).
  Value per mL of extract, cutting to each grade's floor: no module near-pharma ~13.8, street ~13.2,
  cut ~9.7; with 1 module pharma ~17.4, near-pharma ~14.8. [assumed: modValue is a % on unit value]
- **The finisher adds impurity** (`IntroduceImpurity`): it swaps a share of each vial for physical
  contaminant: 12 % with no chem module, 6 / 3 / 1 / 0 % with 1 / 2 / 3 / 4. Vial purity = container
  purity × (1 − loss), so with no module the best possible is 88 % (near-pharma); pharma needs ≥ 1
  module and ≥ 96 % in, lab pure needs 4 modules. [confirmed: 98.5 % in → near-pharma]
- **Caffeine pills**: 5 mL each, base value 10, typed MEDICAL *and* HOUSEHOLD_GOOD [code]. A coffee bean (80 g) with
  the innate traits holds **8.0 mL caffeine + 44.8 mL coffee mush** (base 4.4 + 25.84, then +2 / +10 from the
  production traits, then Potent ×1.25) [confirmed: 16 beans in save_14, day 88]; at 75 % extraction that's
  ~41.6 mL caffeine, ~8.3 pills. An earlier batch (4 beans → 19 pharma pills, player) matches the base composition
  without the traits; why isn't known, so check the next batch.
- The **upper-level servant** (household value ≥ 300 in the case) has a 500–650 + day budget and buys HOUSEHOLD_GOOD,
  with no variety rule [code: StoreClientListTier.CreateUpperMaid], so beans and caffeine pills both fit.
- Stock vials the game spawns are street standard (60–80 %), padded with phys, chem and starch.
- Cutting: add a **dry** filler (starch, plant matter, debris, phys) to stretch the extract; anything wet
  has to be evaporated again.

## Cartel (drug-dealer start) [code: StoreClientListCartel, StoreReputation]

- **Only in the drug-dealer start**: the cartel faction, handler, quotas, stipend and kits exist only
  with that start type. Other starts can unlock the chemistry side through the Retired chemist network
  upgrade: shady farmer (days with day % 7 = 3 or 6), street dealer (after day 7, day % 7 = 2 or 5),
  retired chemist (day % 7 = 2) [code: StoreClientManager]. No cartel.
- **Weekly handler** on days with day % 7 == 1 (8, 15, 22 …). He takes **every dream dust on the front
  counter** (all of it, quota or not) and destroys it. None on the counter = shot (game over).
- Quota starts at 10 vials / 40 %; each week +5 vials (no cap) and +5 % purity (cap 70 %). Handing in
  more than the quota doesn't raise next week's count.
- **Rep from the hand-in** (cartel rep, clamped −200…200, × difficulty gain/loss multiplier):
  - Count: met or exceeded → **+1 per vial handed**; short → −4 per missing vial (and no module).
  - Purity, on the *average* of the vials: ≤ quota/4 → shot. ≤ quota − 5 → −(quota − avg).
    Up to quota + 10 → **+(avg − quota)**, truncated (so +10 max). Above quota + 10 → **10 + ⌊(avg − quota − 10) / 4⌋**
    [Rev16 IL]: 50 % vs 40 gives +10, 86 % gives +19. More purity never costs rep any more (Rev13 gave only
    (avg − quota) / 4 above +10, so 51 % vs 40 dropped to +2).
- **Payout** each week: 150 cash, + **4 × cartel rep** once rep ≥ 25 (Increased stipend perk), plus 3
  dream caps + 1 common chemical. A chem module too if the quota was met and the average was above
  quota − 5.
- Mid-week check-in (day % 7 == 4): asking for ingredients gives 3 dream caps + 1 common chemical for
  −12 rep (−6 with Reliable chemist). The common chemical is a chem kit: 500 mL alcohol (70 %),
  150 mL lipobond, 250 mL acid, 250 mL base [confirmed by the player].
- Perks: rep 25 increased stipend, 50 reliable chemist, 100 authorized exit (threshold +25 per exit
  stage), −100 retired (the cartel comes for you).
- Snitching to security: −20 rep.
- **Leaving is automatic** once Authorized exit is on: at each weekly visit with rep ≥ the threshold you
  get one exit talk and the threshold rises 25 (100 → 125 → 150 → 175 → 200). After 4 talks, the next
  visit with rep ≥ 200 pays out a last time and ends it: no more quota, stipend, kits or cartel
  protection; insurance service unlocks. No choice is offered. Staying under the threshold stalls it.
- Store buyout [code: PlayerStore.GetStoreBuyPrice]: 12,000 up to day 50, then +25/day (cap +3,000) on
  the easier rules, +50/day (cap +5,000) on the default; harder ones start at 24k / 36k. A mortgage is
  the other route (down payment 20 % / 15 %).
- Achievements on owning the store [code: AchievementTracker, PlayerStore.OnStoreOwned]: Buyout (any
  day), **Prodigious only if day < 50** (so by day 49). A mortgage counts only when it's paid off.


## Market events (price ups and downs) [code: StoreEvent, StoreEventManager, EventListNormal, OperationList*, GameItem.GetCurrentValue]

- Each event's `negociationDatas` is a list of (item type, %). While it runs, the % is **added to the market
  multiplier** of every item carrying that type tag, so it moves buying and selling prices alike. Events on
  the same type add up. Commissary stock and prices read the same total (`CommissaryData`).
- Saved in `storeStation.value.storeEventManager`: `activeEvents` (startDay, totalDuration) and the queue
  `futurEvents` + `futurEventsDay` (days from today). Queued events with `IsKnown` false (secret faction
  operations) aren't on the in-game calendar. The HUD's Market line and the Week ahead list show them
  marked "not announced".
- Random normal events (blueprint weight, effect, days):
  - Water treatment breakdown (15): water and rations +50, beverages +45, purification supplies +40, 3 days.
  - Scheduled treatment maintenance (15): water and rations +35, beverages +30, purification supplies +25, 2 days.
  - Miners back from an ice asteroid (15): water and rations −25, beverages −20, purification supplies −15, 2 days.
  - Bad nutrifruit harvest (15): food +50, 3 days. Seed heist (15): food +33, seeds +50, 2 days.
  - Counterfeit medical supplies (15): medical +50, 2 days. Oxymore wave (6): medical +25, 2 days.
  - Construction project (15): material +30, 3 days. Mining expedition (15): material −25, 1 day.
  - Storeroom excavated (15): household −20, 1 day.
  - Power shortage (7): energy cells +66, 2 days. Power plant maintenance (10): energy cells +33, 1 day.
  - Blackout (4): energy cells +50, weapons and ammo +25, 2 days.
  - Mob justice (8): weapons, ammo and armour +33, 1 day.
  - Cruise ship: no price effect.
  - Meteor shower (not in the random pool): material +50, 3 days.
- Faction operations:
  - UL: medical aid (medical −25, food −10, 2 days), food drive (food −50, water and rations −20, 3 days),
    household relief (household −40, 2 days).
  - Rev: mobilization (weapons, ammo, medical and armour +40, 2 days); the secret one is weapons and ammo +25 for
    3 days. UL raid: household −30. Security raid: medical +75.
  - BM: gang war (medical +50, 3 days), illegal weapon shipment (weapons and ammo −35, 2 days).
  - LL: riot (food +30, weapons and ammo +50, 1 day), worker strike (water, rations and food +40, 3 days).
  - Sec: black-market raid (narcotics +50, weapons and ammo +40, 2 days). Patrols, crackdown and martial law
    have no price effect.

## Seller stock and a full front counter [code: PlayerStore.TryAddDirectSellingItemToTable]

- Sellers lay their stock out in a fixed order, and when the front counter can't take an item it is
  **skipped and destroyed** (Player.log: "Destroyed unplaced items: … (front counter full)"). The order puts
  the big machines first, so late items are the ones lost.
- **Retired Chemist** (Tuesdays, day % 7 = 2, with the Retired Chemist unlock or chemist start): blender,
  heating plate, evaporator, chem finisher, then (rolls) storage bay, solvent module, common chemical,
  cylinders, module extractor, filters, kotton, pitcher, then **chem module ×1 guaranteed + 50 / 50 / 25 %**,
  tablet box, chemistry guide. [confirmed: player's Player.log shows chem_module ×1–4 destroyed on many visits,
  with nothing on the counter] In the store the counter is a fixed **18×4** (`EmporiumEntry`); only Jackson's
  own shop expands it (14×21). The four machines alone crowd it out, so the player can't fix this; it
  looks like a game bug worth reporting.
- Jackson's stock and the aquafarmer's lose items the same way.

## Black lamp (display case) [code: BlackLampHelper, StoreClientList.CreateFoodThief / CreatePettyThief / CreateThief]

- A lamp in the display case invites one thief type (use it to cycle): **food thief 30 %, petty thief 20 %,
  thief 10 %** per lamp on that type, + BM rep ÷ 2, capped at 95 % a day. Value 120.
  Lamps on the same target stack (+base each) into **one** roll a day; the roll ignores the thief's 2-day cooldown and takes
  a customer slot. At BM 71: thief 45 / 55 / 65 / 75 / 85 / 95 % for 1–6 lamps. Jackson sells one while you own none, else
  15 + BM rep ÷ 2 % per visit.
- Everything they lay out is **stolen** (Honest Merchant: use it, never sell it). Stock rolls are ×
  `GetBMRepStockMult` (BM rep 40+ ×1.25, 60+ ×1.5, 80+ ×1.75, 100+ ×2.5).
- Food thief (15–20 % off): nutrifruit ×1 sure + 7 rolls (10–20 %), processed meat 4 × 10 %, processed milk
  8/8/12/10 %, galaxy blend 15/10/8 %, processed juice 10/5/5/5 %. Taking commissary items off the counter
  starts a "commissary burglary" event.
- Petty thief (10 % off): packed food 1 sure + 4 × 25 %, household 4 × 25 %, medical 2 × 25 %, red (counterfeit)
  wine yeast 3 × 25 % if the winemaker is unlocked (tables are in assets, not code).
- Thief: keycards (service 20, med 15, eng 15, sec 10, cmd 5 %), crypto chips (ser 10, med 7, eng 7, sec 5,
  cmd 2 %), random modules (perf / eff / quality 12 % each, overclock / eco / refinement 8 % each), advanced filter
  12 %, portable purifier 12 %, genuine injector 20 %, scratcher stack 15 %, perfumes 4–6 %, skincare 5 %,
  premium water 5 %, advanced turbo booster 5 %; a loot crate (always with BM_RELIABLE, else 30 %): evidence
  21 %, medical 20 %, engineering 20 %, security 15 %, service 24 %; and 3 common chemicals or 3 common
  medical (50/50) when the counter holds nothing that isn't yours.

## Fridge [code: MachineFridge]

- Each powered night: beverages (`BREVAGE` type), water rations and premium bottled water in either zone get
  **Chilled +20 %** (innate value mod; also chills chillable items inside containers). Ice cream in the freeze
  zone gets **Frozen +25 %**; nudka in the freeze zone **Ice cold +25 %** (in the chill zone, chilled).
- The bonus lasts while the item spent the night in a powered fridge; taken out, it's gone after the next
  night. Wine bottles aren't accepted. Needs a battery each night; storage and power can be upgraded 7× each.
- Zones: chill 5 × (2 + n), freeze 3 × (2 + n), n = storage upgrades (**scrap metal**, max 7 → 5×9 and 3×9).
  Power a night = 2 + 2n − 2 × power upgrades (**electronic parts**), min 2. The beer case (8×4 inside) is
  itself a beverage, so it's accepted and chills the beers inside, if its footprint fits the zone.

## Food stamps [code: InsStampHelper, PreBuiltItemHelper.CreateRealStamp / CreateFakeStamp, MiscItemDirectory.FoodStamp]

- Printed value rolls 40, then 33 % → 80, 25 % → 120, 20 % → 160, 15 % → 200 (later rolls override):
  40 34 %, 80 / 120 / 160 17 % each, 200 15 %. Base value 0.75 × printed value.
- Genuine: correct logo, lettering and chip; the gold seal **only** on 160+.
- Fake: rounds of logo 20 % (5 wrong or missing), chip 20 % (3 wrong or missing), lettering 20 % (8 wrong or
  missing), value 12 % (printed +10: 50/90/130/170/210), seal 10 % (seal flipped for its value) until at least
  one hits. Share of fakes: logo / chip / lettering 34 %, value 20 %, seal 17 %.
- Redeeming a genuine stamp adds its printed value to Commissary credit; a fake is exposed and gives nothing.
  Stamps aren't part of the appraisal ranks.

## DNA manipulator [code: MachineDnaManipulator, PlantGeneticsHelper, PlantTraitList]

- **Extract**: seed + blank disk (output slot). Picks a **random** unlocked trait of the seed (positive /
  negative filter modules or the precision module narrow it). Success writes the disk at rank 1 with uses =
  the seed's rank of that trait if it's innate to that crop, else 1. **Without the stabilizer module the
  seed is destroyed** either way; with it the seed survives, loses one rank of the trait and gains heat.
  Extracting onto a written disk of the same trait adds uses.
- **Apply**: written disk (input) + seed. Success adds the disk's rank. Heat is added either way; a use is
  spent only on success, and **the disk is destroyed when its last use is spent**.
- Success % = clamp(95 − 5 × (complexity + heat) + quality ÷ 2, 5, 100), fixed when the operation starts.
  Complexity = Σ (ranks above the crop's innate rank × trait complexity) + |complexity| × ranks below innate
  + genome offset × rank (complex genome +4 per rank: nutrifruit has 2, so +8). Heat on the seed += 2 +
  |trait complexity| per operation, and **seeds from a harvest start at heat 0** (traits inherited).
- Time: progress 20 + 4 × effective complexity, at the machine's speed per night (perf ratio 2, quality
  ratio 2), battery power 12 base.
- Trait complexity: bountiful 4, fast grower 4, potent 3, hardy 3, nutritious 3, purifying 3, dense 3,
  delicious 3, edible 2, fertile 2, drought resistant 2, perennial 5, caffeine production 3, coffee mush
  production 2; negatives: slow grower −3, sparse −3, weak −2, frail −2, unappetizing −2, nutrient poor −2,
  thirsty −1, infertile −1. Genome traits are locked (can't be extracted or applied).
- Ranks scale as rank^0.75: bountiful +20 % yield, fast grower +25 % speed, potent +25 % actives (caffeine and
  other infused liquids), caffeine production 2 mL, coffee mush production 10 mL at rank 1.
- Coffee: innate caffeine production 1, coffee mush production 1, potent 1; no genome trait, so complexity 0.
- **Fillerweed is the trait mine**: simple genome 2 → complexity −8 (success uses max(0, c + h), so 95 % and the
  minimum 20 progress = 2 nights). Innate: hardy 3, bountiful 2, fast grower 2, edible, and the negatives
  unappetizing, thirsty 3, nutrient poor 2. A pull is good 3 times in 7 (4 in 4 with the positive filter
  module), and disks come out with uses = rank: **hardy 3, bountiful 2, fast grower 2**. Compare nutrifruit:
  complex genome (+8), 55 %, 6 nights.
- **Ballast (negative filter module, 0 perf / −25 eff)**: `GetComplexity` sums complexity × (rank − innate rank)
  over all traits, so an added negative trait *lowers* complexity (`IsNegative` = complexity < 0). All the
  negatives are unlimited. For coffee, unappetizing (−2, edible produce only) and nutrient poor (−2, calories)
  cost nothing, frail (−2) barely matters on clean water, and thirsty (−1) means more water. The negative
  filter makes a blank-disk extraction pick only negative traits; fillerweed is the source. Applying one adds
  2 + |c| heat (4 for a −2 trait), so it's worse within the same generation. Do ballast one generation and
  positives the next, since heat resets at harvest. Opposites (slow grower/fast grower, frail/hardy…) share an
  exclusive group and block each other.
- Stabilizer module (−50 perf / −25 eff): the extracted seed is kept instead of destroyed, **but a successful
  extraction removes 1 rank of that trait from it** and adds heat (`FinishExtract` → `RemoveTraitRank`).
- Extraction always writes rank 1 (`WriteDisk(disk, trait, 1, uses)`); each successful apply adds the disk's rank,
  so +1 rank per apply. Stacking charges (extract onto a written disk) only adds uses.
- **Auto-repeat**: when an operation finishes, the disk is ejected only if eject is on (`DNA_MANIPULATOR_KEEP_DISK_BOOL`
  false) and the eject tray has room. Otherwise it stays in, and the next cycle in `STATE_READY` plans and starts the
  same apply again, until the disk's uses run out [confirmed: a 2-use mush disk took a coffee bean from mush I to III,
  heat 8]. Each pass adds heat (2 + |c|) and complexity, so later passes are slower and less likely to succeed.
- **Coffee's harvest is its own seed** (`PlantHarvest.Output` → `OutputOwnSeed`): every bean inherits the
  parent's traits (heat cleared), and each bean is copied `SeedCopies` times: ⌊m⌋ + a roll on the fraction,
  where m is the SEED_YIELD multiplier. **Fertile and Infertile can't be applied to coffee**
  (`RequiresCrop(returnsSeeds)` [code]; **bloomberry now counts as returning seeds**, so they can go on it [Rev16 IL]), but Perennial's −50 % seed yield does hit coffee beans (8 → about 3).
- **Potent/weak only scale liquids the seed has a production trait for** (`GetActiveLiquids` [code]), so a coffee
  bean without mush production keeps the base 25.84 mL mush unscaled, + 8 mL caffeine: ~5.5 pills (normal ~8.3,
  mush II ~9.6) [calculated]. Its complexity is +2, since a missing innate rank adds |cost|. With no production
  trait at all, Potent can't be applied and does nothing.
  Dream cap has innate fertile.

## Scavenging (dumping ground) [code: ScavHelper, VanillaAfterhourEvents, StoreClientUniqueList.CreateGeorgioAssistance]

Tools count only when **carried** in the afterhours bag (`IsAfterhourHaveOwnedItems`). Per search, in order:
1. Minor wound 5 % + 1 % per search already made tonight; else major wound 1 % + 0.25 % per search.
   **Flashlight halves both.** Each is then × (1 + event injury %). Luck % chance to dodge a wound that hits.
2. Else, negative luck = that % chance of an empty search.
3. Else loot: 1 roll on the dumping-ground table, plus independent extras: backpack find 3 % (satchel, then
   kids backpack, once each), degraded cassette 1 %, mouse trap 1 %, **screwdriver → metal nuts 10 %**,
   **wire cutter → wire 10 %**, **welder → scrap metal 10 %**, and **metal scanner → a second table roll**
   at its double chance (15 %, **+5 % per electronic part**, up to 100 %; +15 value each).
- Searches a night: 5, Proficient Scavenger +2, Careful Scavenger −2 (but no wounds at all).
- Luck: gambler's coin carried +5, liquid luck while active.
- Events: **Wednesday "fresh dump"**: junk −50 %, injuries +25 %. **Georgio's assistance** (he offers it;
  50 credits, 3 nights): no injuries and +5 searches.

## Selling seeds [code: StoreClientList, StoreClientListEvent, StoreEventManager]

- Only two clients list SEED: the **hydroponic farmer** (`farmer_standard`, budget 80–150, wholesale −15 %; a
  1-in-4 pick on day 1 and from **Seller Referral** each day; `HandleAdapativeClient` is never called) and the
  **seed heist event's farmer** (budget 100–150, wholesale −20 %, seeds +50 %). The event is retired for good once
  Nutrifruit is freed (Eleanor). The retired farmer only sells.
- The rent-day **merchant** buys any type except contraband (budget 200–300 + 3 × day).
- Freed nutrifruit seeds are worth 8 (4 with infertile) instead of 40. Others: kotton 20, dream cap 24 (contraband
  1), fillerweed 9, hydroreed 20, bloomberry 40. Coffee beans (28) are typed SEED too.

## Furnace [code: MachineFurnace, IngotPurityHelper]

- One batch a night, 8 power: 2 scrap / ore → 1 ingot (base 50); **blast module** (−100 eff): 3 → 2 ingots. Scrap is used after
  ore in the list order (the last items are taken). Input and output grids 9×6. Performance does nothing.
- Ingot purity: low (−15 %) + ⌊2 × ore ÷ inputs⌋ levels + bonus. Levels: very low −25, low −15, fair 0, high +25, very high
  +50, perfect +200 %. Bonus = quality ÷ 100 (whole), −1 with blast; **flux raises the bonus to at least 1**, so it also
  cancels blast's −1. Basic flux (4) is used per batch, advanced flux is reusable.
- So with flux: scrap → fair (50), all ore → very high (75). Ore + bonus 2 (quality 200, or 300 with blast) → perfect (150).
- **Junk module**: 6 junk → 4 scrap, only on a night with no ingot batch.
- Per night with blast + flux: 3 scrap (30) → 100; 3 ore (45) → 150. Jackson stocks a furnace (200) always while you own none,
  else 25 %; blast and junk modules 20 % each per visit. Ore: miner (3–9 by day, 15–25 % off), Miner network courier (6 or 12).
- Buyer: station engineer (material ≥ 350 in the case, day 14+): budget 750–1,000 + day.

## Power and the makeshift reactor [code: FurnitureItemDirectory.CreatePowerBlock, MachineRecharger, CurrentConverterHelper, ReactorHelper]

- Power service: (5 + day ÷ 10) × 1 (Normal) or × 2 (hard, Red Ink) a night. While the store is powered, a power block (2×2) gives **+2 to each
  adjacent battery / rechargeable machine** (+4 with Commercial Power); the recharger +3 (+6) to each battery inside. Energy credit 1×2,
  100 max. Current converter: runs its host machine for 1.5 credits a power (upgrades −0.1 each, 5 max).
- **Makeshift Reactor perk**: no grid, no power bill; the store is powered while a reactor's integrity is > 25 (so blocks and rechargers
  work). Starts 100, −18 a night. Scrap +60; junk +30 but max −5. 160 integrity lost = 1 nuclear waste. 0 integrity = game over.
- **Reactor upgrade tree** [Rev16 IL: ReactorUpgradeGraph, ReactorHelper]: each common electronic gives **1 point** (36 in all); activate the
  reactor to spend them. A node opens once a node it's connected to is full.

  | Node | Levels | Per level | Opens after |
  |---|---|---|---|
  | Integrity 1 / 2 / 3 / 4 | 5 / 5 / 5 / 3 | −1 decay (18 in all → none) | start / the one before |
  | Charge 1 / 2 / 3 | 1 each | +1 adjacent charge a night (1 → 4) | Integrity 1 / 2 / 3 |
  | Generation 1 / 2 / 3 | 3 each | +5 / +10 / +20 kJ stored a night | Charge 1 / 2 / 3 |
  | Junk Repair | 5 | −1 max integrity lost per junk repair (5 → 0) | Integrity 1 |
  | Industrial Power | 1 | power block and recharger "100 % quicker" | Integrity 4 |

- **Stored charge** [Rev16 IL]: +10 a night (up to 115 with Generation full) while the reactor provides power, max 250. An energy cell used on
  the reactor is destroyed: its max is added to the store's max (+100; extended +250) and its charge goes in. Stored charge **pays for
  Current Converters first**, costliest rate first; only the rest is billed. Converters read it only with the Makeshift Reactor perk.
- Old reactors convert on load [Rev16 IL]: upgrades fill Integrity, charge levels already earned are kept, leftovers become points.

## Exchange promotions [code: ExchangeManager.ResetPromotional, ExchangeList, PlayerStore nightly]

- 7 standard barters are always on (filter, module, dream dust, command keycard, poison, bullet, smuggler).
- **3 of the 7 promotional barters** are picked at random (unseeded `System.Random`, so not predictable) at
  the nightly step when day % 7 = 0 (Sunday), and stay all week: improved dream dust (4 dream dust, reward by
  average purity), Security crate (**3** sec keycards), Medical crate (4 med keycards), Engineering crate (4 eng
  keycards), **seed → battery** (5 of anything tagged SEED → a 100 energy credit), BM rep (1 scav token → +25 BM
  rep before multipliers), Immunivax (2 pink injectors → a genuine Immunivax). All once a night. Each has a
  3/7 ≈ 43 % chance to show in a given week. The HUD's Exchange line shows the current three.
- Command keycard barter (standard, once a night): 1 command card → 2 random cards from sec / eng / med.
- The save holds the current picks: `exchangeManager.activePromotionalBarterIds`.

## Business permit official [code: StoreClientManager (schedule), StoreClientList.CreateBusinessPermit, Difficulty]

- Comes every **Wednesday from day 38** until you own the permit. Permit price = difficulty's `vendorPermitFee`
  (cozy 500, normal 1,500, hard 2,000, **Red Ink 3,000**).
- From day 45 each visit adds **25 + 10 × whole weeks** (day 45 → 85, day 52 → 95, +10 a week) to
  `businessPermitBribeAmount` (`StoreClientList.GetBribeAmount`; Security rep doesn't matter, the 40–400 formula is the
  inspector's). Unpaid bribe carries over; overpaying too, but the total is floored at 10 when the next week is added.
  She takes **goods of any type** (negotiated value) against it, and paying it covers that week. The "vendor permit"
  game-over text is never triggered in code. Permit bribes don't feed the inspector `bribeTracker`.
- **Refusing** commits `OPERATING_WITHOUT_LICENSE` crime = **50 + 20 × whole weeks elapsed** (day ÷ 7): day 73 →
  250 [confirmed: player]. It decays 20 a night like other crime and grows each week.

## Mouse trap [code: RatTrap.CreateMouseTrap onCycleEndSlotItemFunc]

- Each cycle (taken as once a night [assumed]): an **empty** trap catches a rat 1 % of the time; a trap baited
  with **processed cheese** 50 % (the cheese is eaten), else the cheese is lost 25 % of the time (12.5 % a night).
  So a cheese ends as a rat 80 % of the time (≈ 1.25 cheese per rat). Anything else in the slot stops it.
- Rat: random sex, `CreateRat(sex, 3–7)`. Plain `RNG.Roll`, so Lucky doesn't help.
- Empty traps: 6 traps for 3 weeks = 126 rolls, 28 % chance of nothing [confirmed: player caught one unbaited].
- **Rat meat** [code: HusbandryHelper butcher, AnimalSpecies.Rat, FoodItemDirectory]: the weight is cut greedily into
  raw meat per 400 g (**159**, FOOD), small raw meat per 200 g (65), morsel per 100 g (30), small morsel per 50 g
  (15, rounded up); diseased rats count 75 % of their weight. Weight curve (growth rate 1, fed): 5 g at birth, 50 by
  day 1, 200 by day 3, 350 by day 5, **450 by day 11**, then it *drops* to 400 by day 14 (stops there unless
  longevity > 1). Weight is not capped, so a higher growth-rate gene grows past 450. Below 400 hunger growth slows
  (up to −50 %); starving loses weight. Base genes: litter 3, fertility 50, hunger rate 65.
- **Rat feeding** [code: HusbandryHelper.HandleHunger / TryFeed / GetAnimalCurrentWeightChange, MachineFeedDispenser]:
  hunger max 500, drops by the hunger-rate gene (65 kcal) a night. A rat eats only when hunger < 75 % (375); a
  dispenser tops it up to its target % (default 85 % = 425, no waste), a loose food item is eaten whole (capped at
  500, excess lost). **Weight does not depend on kcal eaten**, only on hunger staying ≥ 400 (full speed), so a rat
  costs ~65 kcal a night however rich the food is (about 700 kcal to day 11 plus the first fill). Raw meat is
  1,200 kcal / 400 g (value 159), small 550, morsel 275, small morsel 140. So a day-11 rat (450 g) is ~1,340 kcal
  of meat for ~800 kcal of plant food (×1.7), and carnivore fish (sturgeon, eels) can eat that meat. Cage grid 10×3; overcrowding > 55 / 70 /
  90 % of the cells (by animal size) cuts fertility. Gestation 3 days, litter 3 ± 1, 3 matings max, mature at day 3.

## Alarm transmitter module [code: ModuleDirectory.AlarmModuleTransmitter, MachineAlarm.Operate / ToggleTransmitter, PlayerStore.HandleInsurance, StoreReputation.ModReputation]

- Alarm module (value 100, efficiency −50). Toggle cycles its target Security → Black Market → Upper Level →
  Revolution → Security. **Lower Levels can't be picked.**
- Each night the alarm is armed (it drew its power from its battery; Rev16 no longer needs the insurance service
  unlocked, nor waits out the skip-intro grace [Rev16 IL]), every faction targeted by at least one transmitter gets **+1 rep before multipliers**. Two transmitters on the
  same faction still give +1; four set to four factions give +1 each.
- Multipliers: difficulty rep gain (Red Ink ×0.5, so +0.5 a night), Blabbermouth ×0.5 on BM / Revolution,
  Sycophant ×1.25 on Upper Level.

- Rev16 clears the armed flag **every night** before anything else. Rev13 returned early under grace, cartel protection or
  the Alert perk and left it set, so the alarm stayed armed without drawing power again [Rev16 IL].

## Burglary [code: PlayerStore.HandleInsurance]

- Only once the insurance service is unlocked; none under cartel protection or with the Alert perk.
- Uninsured: chance = 33 % + 5 % per night without insurance in a row (+33 LL target perk, −16 security protection;
  security VIP: never). An armed alarm can stop it. Insured: 6 % a night, nothing lost.
- **Skip-intro grace**: 3 announced nights. Rev16 adds **2 hidden nights** where the uninsured roll is skipped (the days
  without insurance still count up), and logs when the announced part ends [Rev16 IL].

## Wild favor [code: StoreReputation.OnItemTraded, PlayerStore night, WildUIManager]

- Favor is a discount currency for network upgrades: an upgrade takes favor first, then cash for the
  rest (buyable when favor + cash ≥ cost).
- Earned **instantly on every trade** (buy or sell): |item value| × tradeFavorRate (0.1 on the
  easiest rules, 0.05 on default). Also +40 per Lower Level rep point from events/quests, 75 % (default; 15 % on Red Ink, where trades give 0) of
  the nightly cost of Wild services (insurance, referrals, fixer, criminal network) back as favor,
  and story grants (network intro 300, another 250).
- Retired farmer unlock (Hydroponic): 350. Gives an old hydroponic, the hydroponic guide, 2 fillerweed
  seeds, a nutrifruit seed and the retired farmer client. Plant DNA (needs it): 1,250.
- Dream cap [code: PlantList]: 28 progress, harvest 8 caps split small/regular/large by health, plus
  its seed back; contaminant sensitivity 1.01; traits weak, fertile. The Dream cap farm module makes
  them non-contraband but *comestible* (meal caps, no mush). Coffee: 21 progress, 8 beans (the bean
  is its own seed), fewer below 70 health.

## Security inspections [code: ContrabandHelper.StartInspection, RecursiveInspect]

- **Searched**: the shop floor/storage, front counter, back counter, display case, trash (except lazy
  inspectors), and *into every container* inside those (recursive). The poster hideout only if the
  poster is pulled.
- **Not searched**: smuggler bays (all three kinds; nothing inside is looked at), items inside a
  key-locked container, locked items.
- **Flagged**: items with a contraband level, and stolen items (each stolen item has its own found
  chance; contraband is always found). Liquids in a container aren't items: nothing tags a bottle by
  what's in it, so extract/mush in a bottle isn't contraband. [confirmed: blended caps in bottles
  got through an inspection]
- Levels: dream cap seed 1 (low), dream cap and dream dust 2 (mid), nightmare dust 3 (high).
- Outcome by the highest level found: low → warning, kept; stolen → stolen items seized; **mid →
  everything found except low is destroyed**; high → that plus a fine = the items' unit values;
  critical → arrest (or a grace upgrade). Security rep −(items found + their levels + stolen-value
  steps), max −25. Clean, with nothing concealed: +3 security rep.
- Luck stat: a luck roll can overlook everything found.
- A security customer who sees contraband on the counters or display case starts an inspection.
- Bribable (shady) inspectors offer: clamp(100 + 2 × day − 2 × security rep, 40, 400); it's logged as bribery. Paying
  skips the search. [confirmed: player, day 88, 122]
- **When a routine one comes** [code: StoreClientManager.HandleInspectionClient]: opening the shutter lowers
  `dayUntilInspection` by 1, only while trafficking + fencing crime is ≥ 50 (below that it's frozen); at 0 they come
  that day. Saves are made in the morning *before* this, so a save showing 1 means today. [confirmed: player, day 88]
  The next gap is 3–5 days at 50–149 crime (shorter above), +2 / +4 with Security Trusted. Security VIP: none.
- Type rolled at the shutter, equal thirds. Lazy skips the trash can (10×10, any owned item) and nothing else; the
  trash is emptied overnight with Janitorial Service. The shop can't close while the inspector is waiting.
- **High level fine you can't pay = arrest, game over** (unless the Security grace upgrade is owned). The fine counts the
  unit value of everything found, low items included. The rep loss is also × the difficulty's loss multiplier (Red Ink ×2).
- Smuggler bays inside: 5×5, mini 3×3, modified 8×8 (a bay + 8 Oxymore injectors at the exchange); machines aren't
  barred. Poster hideout: 2×2.
- A stolen item on display brings a normal inspector with a chance equal to its heat; contraband on display always does.
- **Crime per sale** [code: SecData.CheckSoldContraband]: only contraband or stolen items; Black Market buyers ÷2,
  Revolution ÷3, Lower Level ÷2 with Tight lips, cartel 0, everyone else in full. Clean weapons add none.
  [confirmed: player, day 92, 1,035 sold to Odin = 345]
  Types: WEAPON (guns, grenades, receivers, batons), ACCESS_CARD, SUBSTANCE = drugs (Phanta, dream dust, gloomberry
  wine), everything else contraband (ammo, zyanide, nightmare dust, caps, chips, sealed crates). Fencing = stolen items, ×
  heat, on top of the contraband type. Inspections count those five; fraud, endangerment, bribery, no license and
  manslaughter only feed the investigation.
- **Wild Fixer** [code: SecData.OnFixerUsed]: 350 / 450 / 550, then 25 / 45 / 70 a night while on; cuts 15 / 20 / 25% and
  50 / 150 / 400 from *each* crime type at night, before the usual −20 each.
- **Desequencer chips are contraband** and searched inside the machine: service, supply low; medical, engineering mid;
  security high; **command critical** (arrest without Security grace). Chip 2×1, machine 3×3.
- **Odin's budget** [code: CreateWanted4Normal, StoreClient.ApplyBudgetModifier]: base +15% of each sale (per item, rounded
  down; cap 1,500, kept between visits). On the visit, like every budgeted buyer: +50% with Security Reliable Vendor (rep
  80), +25% Top Review, +25% per endorsement tier, and store attractiveness +10/25/50/75/100% at 300/450/600/750/900.
- Opened loot crates: the box loses its stolen and contraband marks; contents are never marked stolen.

## Investigation (evidence) [code: SecData]

- Separate from inspections. **Selling** contraband adds its sale price to a crime: dream dust →
  drug trafficking, access cards → card trafficking, weapons, other contraband; stolen goods →
  fencing (× the item's stolen %). Buyer faction scales it: **cartel 0**, black market ½, revolution
  ⅓, Lower Level ½ with Tight lips; some story clients add nothing. Intimidating ×0.67, Blabbermouth
  ×1.33. The cartel hand-in isn't a sale, so it adds nothing.
- Each night every crime drops 20 (only while evidence < 80). Evidence then rises by total crime:
  < 100 → 0, < 300 → +2, < 850 → +6, < 1,200 → +9, < 1,500 → +12, < 2,500 → +20, else +33 (halved
  with Security Trusted). **Evidence never goes down** on its own. The crimes aren't hidden: they're the
  "suspected criminal activities" on the security record, and the investigation reads "n/a" while the total
  is under 100 [confirmed: player, trafficking 117 → 97 overnight, investigation 0/100 → n/a]. So keep total
  crime ≤ 120 at bedtime and it never becomes evidence.
- **Clearing evidence** [code: NetworkUpgradeList "EVIDENCE_REMOVAL"]: the Informant network upgrade sets evidence to 0
  (and the case state back to 0). 500 the first time, +100 per use, 14-day cooldown. It doesn't touch crime amounts, so
  with crime still high evidence starts climbing again the next night (the refill seen on the easy run).
- At 100 an officer is sent; sentence by total crime: < 300 fine, < 1,500 incarceration, else
  execution. The Wild fixer cuts crime amounts (not evidence).
- Inspector type: random normal / bribable / lazy, always normal once bribery crime ≥ 500. Trafficking
  ≥ 1,000 → extra inspections; contraband ≥ 1,000 → sting operations.

## Li Bei Wen (wanted6) [code: StoreClientListWanted.CreateWanted6*, StoreClientData]

- Random wanted visitor (Lower Level, bounty 400). Visit 1 *sells* you 8 nomore injectors (pink, MEDICAL,
  not contraband, not stolen) at 50 % wholesale. Needs room on the front counter or offers are skipped.
- Not reported → back in 3 days wanting chem supplies: common (50) or restricted (100) kits; his buys
  add no evidence. Gave nothing → back in 7 days to ask again. Gave some → finale in max(2, 17 − 4 ×
  common − 7 × restricted) days: Li's formula note (value 400) + 2 lab-pure (99–100 %) nomore injectors.
- Nothing checks whether you sold his injectors; no timer. **Restricted chemical is contraband (2):
  selling it to him breaks Honest Merchant.** Common kits are clean.

## Luck [code: HealthData.GetLuck / RollLuck / RollBadLuck, StartingPerkContent, LotteryHelper, LiquidLuckHelper, PreBuiltItemHelper, ScavHelper, ContrabandHelper, ScratcherHelper]

- Luck = healthData.luck (Lucky perk +15, cost 1; Unlucky −15, cost −1) + gambler's coin carried +5 + liquid luck +75
  for 3 days (Georgio: a free intro bottle, then sells it; value 100).
- Uses:
  - Security inspection: luck % chance that all found stolen/contraband is overlooked.
  - Scavenging: luck % chance to dodge a rolled minor or major wound. With negative luck, |luck| % chance of an empty search.
  - Loot crates: every item roll × (1 + luck/100), using the luck stamped at spawn. **On opening (unscanned), if your
    current luck is higher, the crate is emptied and refilled at the current luck** (`TryRefillForBetterLuck`).
  - Scratchers: each symbol's favored chance 0.2 × (1 + luck/100); unscratched tickets re-roll to the current luck if higher.
  - Lottery draw: luck % chance (plus 1 per full 100) of extra draws.
- So: drink liquid luck before opening crates and before inspection days. On a criminal run, Lucky = 15 % of busts erased.

## Lottery [code: LotteryHelper, StoreClientList.CreateLotteryRep, StoreClientManager, HealthData night, StoreEventManager.HandleLotteryEvent]

- Unlocks after day 14 (or from the start with the Gambling Addiction perk). The **lottery rep visits every Thursday**
  (day % 7 == 4): 10 tickets at 25 and 5 scratchers on offer, and each ticket you buy puts another on the table
  (`onItemSold` re-adds one [assumed: fires when she sells to you]), so supply is limited by cash only. She also buys
  winning tickets; you can redeem them yourself too (use the ticket, or "redeem all" at the commissary), paid in full.
- A ticket is 6 distinct numbers out of 49, random, no duplicates within an edition. **Draw: the night of Friday**
  (day % 7 == 5, in the sleep handler); Saturday's news event announces the number. Only tickets you own **from the
  current edition** are checked; a ticket that misses becomes an old ticket (value 1).
- Prizes: match 6 = 1,000,000 · 5 = 100,000 · 4 = 2,500 · 3 = 300 · 2 = 35 · 0–1 = nothing. Odds per ticket: 2 matches
  13.2 % · 3 = 1.77 % (1 in 57) · 4 = 0.097 % (1 in 1,032) · 5 = 1 in 54,000 · 6 = 1 in 13,983,816; 85 % pay nothing.
  **Expected value 14.27 per 25 ticket (57 %).**
- **Luck** [code: DrawWinningNumberWithLuck]: effective luck = max(your current luck, the luck stamped on any of your
  tickets when it spawned). Extra draws = ⌊luck ÷ 100⌋, plus 1 more with luck % chance. The game draws the normal
  number plus those extras and **keeps the one that pays your tickets the most in total** (negative luck keeps the
  lowest). Simulated (≥ 5-match tail added analytically): per-ticket EV with one extra draw, by tickets held:
  1 → 27.1, 5 → 25.7, 10 → 24.3, 20 → 23.0, 50 → 21.3; with two extra draws 1 → 39.3, 10 → 32.7, 50 → 26.9.
  So Lucky 15 + gambler's coin 5 (20 % chance of an extra draw) is ~65 % return; with liquid luck (+75, total 95) it is
  ~100 % at 5 tickets, ~95 % at 10, ~84 % at 50. Never clearly profitable; it is a lottery.

## Scratchers and the Lucky achievement [code: ScratcherHelper, LotteryHelper, AchievementTracker.CheckLucky]

- Price 20. 3 cells, 5 symbols, symbol 1 = nutrifruit. Cell 1 favors nutrifruit; cell 2 favors cell 1's symbol; cell 3
  favors nutrifruit if either earlier cell is one, else cell 2's symbol. Each cell takes its favored symbol with
  p = min(1, 0.2 × (1 + luck ÷ 100)), else one of the other four at random.
- Pays: 2 alike 10 (nutrifruit 30), 3 alike 75 (**3 nutrifruit 350**). 3 nutrifruit = p³.
- **ACH_LUCKY unlocks when any scratcher is worth ≥ 350** (`CheckLucky(num >= 350)`). Lottery tickets never trigger it.
- By luck (computed): 0 → p 0.20, 3 nutrifruit 1 in 125, EV 11.9 (60 %); Lucky 15 → 1 in 82, EV 14.7; Lucky + coin (20) →
  1 in 72, EV 15.7 (78 %); **liquid luck (95) → p 0.39, 1 in 17, EV 37.9 (189 %)**; luck 100 → 1 in 16, EV 39.9.
  A 350 in 10 scratchers: 8 % at luck 0, 13 % at 20, 46 % at 95; in 20: 15 % / 24 % / 71 %.
- Luck used = the luck stamped at spawn, but an **unscratched** scratcher re-rolls its symbols when you hold more luck
  than its stamp (`TryRerollForBetterLuck`): drink the luck first, then scratch. Gambler's coin (after 10 scratchers
  started, or the Gambling Addiction perk) is +5 luck and ×1.33 scratch radius.
- Supply: the lottery rep (Thursday) puts 5 on the table, **not restocked per sale** (only tickets are); others come from
  loot, a barter offer, a client and a stolen 5-stack (value 100).

## Augs: portraits and tells [code: AugHelper.SetRandomAugFaction / MakeDisguisedAug, StoreClientList.CreateAugMed / CreateAugMaterial, DialogUIManager bubble colour]

- Plain aug (`aug_med` buys MEDICAL, `aug_material` buys MATERIAL + ENERGY_CELL; budget 150–250): the display name is
  a random Upper Level citizen / Lower Levels citizen / thief, **but `clientFaction` stays "NONE"**, so the text
  box is always the default colour. A real Upper Level customer gets the purple ("upper") box and a BM one the
  dark box, so **an "Upper Level citizen" or "thief" in a default box is an aug** [confirmed: player spotted a
  non-purple Upper Level customer on aug day 107; the portrait was the stock maleUpper_7]. Lower Levels
  customers use the default box anyway, so that disguise gets no colour tell.
- Plain aug portrait: aug sprite (visible implants) with chance clamp(45 − 5·tier, 25, 40) %; otherwise at tier 2+ a
  20 % mismatch (another group's portrait); otherwise a normal portrait for its faction.
- Disguised aug (replaces an event or display-case buyer): keeps that customer's faction (correct box colour).
  Idle tell 35 % freeze, 20 % normal + aug sprite, 20 % seizure, 10 % freeze + aug sprite, 10 % seizure + mismatch,
  5 % seizure + aug sprite.

## Display case and buyer referral [code: ShowcaseHelper, StoreClientManager.HandleServiceClient]

- Each day the case sends one visitor per type for the top N types in it, **ranked by total value**.
  N = 1, +1 Showcase I (8×6 case; lost while vandalized), +1 buyer referral, +1 Showcase II (9×7).
  Ranking: `PlayerStore.GetTypesByValue` over the major types (food, medical, material, household,
  substance, weapon, water, armor, tool, module, ammo): an item with several types adds its **full** value
  to each one. Water rations also count as water, and energy cells count as material. Ties keep their
  insertion order (stable sort). Ranking uses the negotiated value; the tier threshold then uses the
  current value with events.
- A type's value = each item's current value with its contents, events included. For water containers
  that's the water (40/L × grade modifier) **plus the container's own base price** (2 L bottle 9,
  pitcher 25 + its filter, 450 mL bottle 4, water tank 350).
  Rev16 [Rev16 IL: WaterHelper.GetContainerSalePrice, GameItem.ComposeItemValue]: shabby (−75 %) and second-hand (−50 %) wear
  comes off **the container's price only**, no longer off the water; and market events scale the water but not the container
  while it holds liquid (markup still scales both). Printed bottles are now always shabby, so a printed
  2 L bottle adds about 2 instead of 9, and the water in it sells at full price.
- **Contents follow the haggle** [Rev16 IL: GameItem.GetCurrentChildValue]: items inside an item now get the parent's deal factor
  too (Rev13 only passed on the client's market modifiers).
- Water visitor tier: ≥ 350 from day 14, or mostly pure water → stockpiler; ≥ 145 → `waterSpace2`.
  Material/module/energy cell/tool: ≥ 350 from day 14 → station engineer; ≥ 145 → lower inventor.
  Same 145 / 350 tiers for food (expedition supplier / private chef), medical (clinic nurse / hospital
  admin), weapon-armor-ammo and substance (tier 2 / tier 3 pools); household is 145 / **300** (citizen /
  upper maid). Store attractiveness ≥ 400 lifts any type to tier 2; so does mostly-high-quality water.
  **Mostly-Pure water (by label, by value) brings the stockpiler at any value** from day 14 [confirmed: one
  450 mL Pure bottle as the only water in the case]. Phagimycin (Carmicheal, 25) is legal medicine; the
  unlicensed one (5) is contraband 2; Fanta pills (12) are contraband 3 narcotic. The exchange's poison trade
  only takes POISON items (zyanide), and no barter takes Fanta.
  [confirmed: pitcher 3 L + 2 L + 450 mL, all high quality, brought a stockpiler]
- **Customer slots** [code: StoreClientManager.GetNormalCustomerCount + the display-case roll]: "normal" slots =
  clamp(0 + 1 each at attractiveness 200 / 250 / 500 (not while vandalized) + LL Referral + Prime Real Estate − Poor
  Reviews − Side Street − a night out without Short Sleeper, 0, 6). Display-case extras (sign suppliers, lamp thieves,
  gun buyers, appraisal certificate) take those slots first; only the rest become random customers, which are the
  ones that roll a faction (BM, then UL, then Revolution, else LL). Display-case **buyers** and scheduled visitors
  come on top. So a low-attractiveness sign/lamp build sees almost no random customers (and so no Revolution).
  Display-case extras roll **in a fixed order** and stop when the slots are full (`ShowcaseHelper.GetDisplayCasePrediction`):
  gun buyers, scav token, black lamp, water sign, food, material, machine, medical, household signs, **appraisal
  certificate**, firearm signs. So with 2 slots the certificate (and the later signs) rarely roll [confirmed: player].
  "Night out" = any trip on the map (`MapUIManager` sets `wentToAfterhoursLastNight`), not only salvaging.
  Attractiveness sources: base 250, Renovation I / II / III +150 each (500 / 750 / 1,000), a powered mirage projector
  +100 + its quality and performance bonuses (`MachineProjector.GetAttractivenessBoost`), minus the trash penalty
  (5 % per garbage level above 2).
  Faction chances per random customer: BM 4 / 7 / 14 / 17 % (rep < 0 / 0–24 / 25–49 / 50+); UL 8 / 12 / 15 %
  (< 25 / 25+ / 50+, −3 with Tourist Trap); Revolution 2 / 3 / 6 / 9 % (< 0 / 0–24 / 25–49 / 50+, 0 if blacklisted).
  The Revolution pool is only the revolutionary fighter (buys weapons, ammo, medical; budget 150–200 + 2 × day).
  The BM "dealer" seen twice a week is the scheduled cartel dealer from the Retired Chemist unlock (Tue/Fri after day 7).
- **Signs bring suppliers, not buyers** [code: ShowcaseHelper.GetDisplayCasePrediction, StoreClientListSupplier]: each
  type sign in the case gives its supplier a 75 % daily chance (firearm 40 %, heavy firearm 25 %, scav token 20 % per
  token). Sources: Water Trader unlock (water), Gun Permit I / III (firearm / heavy), the mentor's display-case intro
  (food + household on most starts, water on the Water Merchant start, material on the Scav start), and **Jackson
  stocks every type sign you don't own** (`AddIfNotOwn`; firearm signs once the permit is owned) plus the black lamp.
  Food / material / medical / household suppliers: scavenger (weight LL rep + 25) or thief (weight BM rep); both
  wholesale at 15–25 % off, **the thief's stock is stolen**. Water sign: before Water Trader always the honest
  bad-water seller; after it, by weekday: Mon/Fri water company, Tue/Sat scav seller, Wed/Sun honest bad-water,
  Thu the dishonest scav.
- Buyer referral (Wild, 200 base, 10/night) also adds one shopper of the type you hold the most
  *items* of in the main inventory, at the tier set by the case's value for that type. Seller referral
  adds one random supplier per day.

## Rent, buyout and the landlord's vending offer [code: PlayerStore.OnRentPaid / GetStoreBuyPrice, Difficulty, StoreClientList.CreateLandlordVendingMachineClient, StoreClientManager]

- Rent is charged weekly while you neither own the store nor pay a mortgage (the mortgage payment replaces
  rent). Each payment (or miss) multiplies `rentValue` by the difficulty's rent increase: Red Ink ×1.10.
- Store price (Red Ink): 36,000 + 100 per day after day 50, capped at +20,000. Rent doesn't enter it, and the
  mortgage payment comes from the price, interest (100 %) and weeks (16) only.
- **Landlord's vending offer**: on days 43, 57, 71 and 85 (every 14 days from 43, last on 85), if the store
  isn't owned and either vending unlock is missing. Accepting gives the vending machine or the water
  fountain for free, and adds **+150 to `rentValue`** each, which then compounds with the weekly increase.
  It doesn't change the buyout price or a mortgage. The network-menu route costs 1,200 base each instead.
  Rev16 adds "Decline for good", which ends the offers.
- **Mortgage payoff** [Rev16 IL: PlayerStore.PayOffMortgage]: at a collection visit you can pay everything left at once: weeks left ×
  weekly payment, with no discount on the interest.

## Winemaking [code: WineHelper, WineDirectory, PlantList.RollBloomberryCondition, ItemConditionList]

- Wine bottle (750 mL): put ≥ 749 mL water in it, berries (+ optional yeast) in its 6×2 grid, press start.
- **Score** = Σ berry condition (a negative one counts one less bad: −2 → −1, −1 → 0) + 1 if ≥ 2 berries
  + 1 if yeast + water grade (pure / high quality +1, base 0, ghost −1, rust −2, gutterflow −3).
- Tiers: ≥ 6 master vintage (+75 %, also LUXURY), 5 reserve (+50 %, LUXURY), 3–4 production (+25 %),
  2 homebrew (0), 1 bucket brew (−15 %), ≤ 0 undrinkable (−100 %). Finished wine base value 100, typed
  SUBSTANCE + ALCOHOL. **Aging** [code: AgableHelper.OnAge, run nightly on every owned item]: +3 base value
  per night, linear, no cap; the tier % applies to the aged base, so value = (100 + 3 × nights) × tier
  [confirmed: master vintage 175 → 180 after 1 night → 191 after 3]. Counterfeit (red-yeast) wine doesn't
  age. Wine rack (MachineWineRack, sold by the inventor 33 %): with battery power, adds 1 + quality/125
  extra nights of aging per night. Base power 24 a night. It has performance and efficiency ratio 2 and
  `MACHINE_PERFORMANCE_REDUCES_POWER_TAG`, so **performance doesn't change speed (one cycle a night), it
  changes power**: power = (int)(24 − 24·eff/2/100) − (int)(24·perf/2/100), min 1 [code: MachineWineRack,
  ModuleHelper.ApplyBasicModuleEffect]. Each +1 % of either saves 0.12 power; −38 % perf costs +4.
  An uncapped neural core (+200 perf, −100 eff, +100 quality) nets −12 power *and* +100 quality there.
- Berry condition from the plant's health at harvest: ≤ 25 → −2 (45 %) / −1; ≤ 55 → −2 25 %, −1 45 %,
  +1 30 %; ≤ 85 → −1 25 %, +1 45 %, +2 30 %; > 85 → +1 40 %, +2 60 %. (No 0 berries.)
- Fermentation needs 4 points: no yeast 1/night (4 nights), yeast / bioreactor 2 (2 nights), super yeast 4
  (1 night). Red yeast makes counterfeit "gloomberry" wine: contraband 2 + endangerment, value 44.
- Winemaker unlock (200 base): 3 yeast, 3 bottles, 2 berries, water ration, magnifier, wine book.

## Stolen goods and Honest Merchant [code: StolenHelper, SoldItem]

- Heat starts at 25 / 50 / 75 / 100 by base value (< 50 / < 85 / < 140 / more; ≤ 17 is never stolen) and
  drops 18 a night (16 / 14 / 12 / 10 if also contraband low / mid / high / critical). At 0 the stolen tag is
  removed for good. Heat is also the inspection find chance.
- Honest Merchant is only lost when an item still tagged stolen or contraband is sold (counter,
  vending, requests; container contents count unless behind a lock). Cooled goods sell clean.
  Counterfeit cigarettes and stamps carry no such tag.
- What checks it [code: SoldItem.MarkStolenOrContrabandSale callers]: counter sales (SellItem), **counter
  barter clients** (BarterOffer.OnBarterAccepted → OnItemsSold), vending machines and marketplace requests.
  **The underground exchange doesn't**: ExchangeBarter.Accept just destroys the required items, so trading
  hot goods there is safe.
- Keycards are always contraband (sec 2, cmd 3; `ContrabandHelper.InitContrabandItem`), so a faction request for
  one (e.g. Revolution wanting a security card) can't be filled on an Honest Merchant run. Contraband never
  cools: only the stolen tag has heat.

## Dr. Jackson's shop [code: DrJacksonLocation, StoreClientList.PlaceInventorInventory, VanillaAfterhourEvents]

- **His stock is rolled fresh on every arrival** (`Arrive()` → `PlaceInventorInventory`, unseeded RNG).
  No daily cache: whatever was there last visit is gone. The code doesn't block a second visit the same
  night; whether the map lets you go out again is untested.
- Module rolls happen 1×, 2× or 3× per visit (`GetJacksonStockCount`: +1 per Jackson network upgrade):
  33 % each for a random performance / efficiency / quality module and a node, 16 % each for overclock /
  eco / refinement. Module bay expansion kit 20 % (another 20 % from day 20, another from day 40).
- Water stock (with the water-trader upgrade): UV 20 % (10 % if owned), advanced filter 15 %, used
  portable purifier 15 %, water tank 50 % (+50 % per Jackson upgrade), purifier.
- **His table overflows and the overflow is destroyed** [code: PlayerStore.TryAddDirectSellingItemToTable,
  GraphUtils.ReportUnplaced; confirmed in Player.log]. Stock goes onto your front counter (expanded
  to 14×21 for the visit) in list order; anything that doesn't fit is deleted and logged as
  `Destroyed unplaced items: '<id>' (front counter full)`. On day ~30+ the log shows him losing
  everything from the fridge or the modules onwards, including the water block (aquascan, portable
  purifier, **UV**, bottle printer, purifier). Clear the counter before visiting, and own the
  `AddIfNotOwn` items so they stop taking room. **Still true in Rev16**: the new stock pages need a current seller, and
  `DrJacksonLocation.Arrive` sets Jackson as the client only after placing his stock [Rev16 IL]. Owned = anywhere in `GetAllOwnedItems`. In list order:
  satchel / backpacks (by day), metal scanner, flashlight, magnifier, labeler, blue labeler, ingot book,
  toolbox, storage coordinator, water guide, aquascan, advanced filter, used portable purifier, bottle
  printer, hydroponic guide, plant analyser; then the chem modules (Retired Chemist: 50 % + 25 %, +50 % per
  Jackson I / II). A mod hook (`ModHook.FireOnPlaceInventorInventoryItemEarly`) runs before the list. Customers'
  offers during the day hit the same limit in Rev13; in Rev16 a seller's extra goods go on **stock pages** (up to 12, switched in
  the negotiation tablet) instead [Rev16 IL: StockPageHelper].
- **Out of Stock Sign** [Rev16 IL: OutOfStockSignHelper]: base value 400, stocked while you don't own one. In the display case before the
  shutter opens, it turns away what you switch off: retired merchants, random groups (food / weapon / household buyers; water /
  material / medical sellers; bulk food and general scavengers; barter customers), the info dealer, and inspectable kinds (stamps,
  cigarettes, injectors: switched off kinds also disappear from other sellers' stock). Some unique customers ignore it.
- Weekly: **Sunday −10 % prices**. **Monday closed**, or, with the Special Stock upgrade (1,250),
  Monday has rare stock at +150 % prices.

## Aquaculture [code: NetworkUpgradeList, FishSpecies, AquacultureHelper, AquacultureItems, MachineRAS, StoreClientListSpec.CreateRetiredAquafarmer]

- **Unlocks**: Aquaculture 400 (800 on Red Ink): an RAS with a tank, a fertilized tilapia roe, 2 industrial
  feed (5,000 kcal each), a rust-water jug, a knife and a marking pen. Aquaculture II 1,200 (2,400): a male
  and a female eel, and the aquafarmer starts selling 3 big fish (eel / electric eel / sturgeon) per visit.
- **Retired aquafarmer**: comes every week on **day % 7 == 2**. Sells an RAS, a feed dispenser, an auto
  butcher, a marking pen and a cleaver (each 100 % before Aquaculture II, 25 % after), a water filter,
  2 gutterflow pellets, 2 industrial feed, and 4 fertilized roe (2 tilapia, 1 gutter, 1 graft).
- **RAS**: 8×4 tank grid (up to +4 wide, +4 tall by upgrades: 12×8), 12 L water tank, 4 filter slots, 5 power a night
  (+2 per width, +3 per height, −2 per power upgrade, min 1). Cells per tilapia (from saves): roe 1, fry 4, juvenile 2,
  adolescent 4, adult / elder 6. Hatching fry, the six juveniles and new roe are destroyed if they don't fit.
- **Cutting tools**: any blade (glass shiv, skinning / combat / kitchen knife, box cutter, cleaver, machete, hatchet) gives
  the same fillets: first use kills, second fillets. A killed sturgeon gives all its full jars as caviar. Taking eggs from a live
  sturgeon needs the Surgery Toolset (200, MEDICAL).
  **Water and waste kill** (`ApplyWaterChecks`, nightly): each fish needs its stage's water (tilapia 100 / 100 /
  100 / 350 / 750 / 1000 mL from roe to elder; eels 0 / 0 / 200 / 600 / 1200 / 2000; sturgeon 0 / 0 / 500 / 1500 /
  3000 / 4000). The check is on the tank's **total liquid volume** (`GetWaterMl` → `WaterHelper.GetTotalVolume`,
  i.e. water + waste + contaminants + minerals, not clean water alone). Volume < 50 % of the total need →
  **every fish's health is set to 0**; below 100 % they lose that share of max health. Organic waste ≥ 8 % / wasteSensitivity kills, > 3 % / sensitivity damages (graft
  tilapia sensitivity 2 → 1.5 % / 4 %; gutter tilapia ignore waste).
  Filters (`TickTank` → `RunFilter`, powered nights only) run **in slot order**, each over the whole tank:
  `WaterHelper.HandleFilter` cuts each catchable contaminant to filterMinimumPurity × what it found, limited by
  durability, so stacked filters compound and the first slot wears first. Microbes pass normal filters; a UV filter
  (allowed here, unlike the pitcher) zeroes microbes with no durability use.
  The water tank is locked in its slot (`mayInventoryRemoveItemFunc` false) and has no drain button. To pour
  it out, **right-click it → Use**, then click the target container or drain; double-click doesn't work on it
  [confirmed: player]. Fish waste turns water into organic waste, so the volume never drops by itself.
- **Meat = every kcal the fish has eaten × conversion efficiency** (tilapia 0.9, gutter 0.85, graft 0.7,
  eel 0.9, electric eel 0.75, sturgeon 0.9), then broken into the largest fillets first. Upkeep calories
  count too, so a fish kept past adulthood keeps adding meat, just slowly.
  **Food in the stomach counts** [code: AquacultureHelper.AddHunger adds every kcal absorbed into the hunger
  bar to `FISH_KCAL_EATEN_TAG` at once; GetMeatKcal = eaten × efficiency]. The hunger bar holds 700 kcal, so
  topping a fish up right before the kill adds up to 630 kcal of meat. Tilapia at adult (day 8, ~570 kcal
  burned): empty stomach → 512 meat (fillet + tiny, ~70); full → ~1,140 (large + small + scrap, ~173)
  [confirmed: player, ~455 g adults gave a large fillet + scrap each]. Leftover under 100 kcal becomes fish
  scrap (≥ 25 kcal).
- **Diet**: tilapia are omnivores (any food with calories, so nutrifruit 240 kcal and fillerweed 259 kcal
  work). Eels and sturgeon are carnivores: meat only (fillets, scrap). Industrial feed: 50 kcal per credit,
  but growth runs at 75 % speed on it. Meat-fed tilapia grow 25 % faster.
- **Loose food wastes calories** [code: AquacultureHelper.TryFeed / AddHunger]: a fish only eats when hunger < 75 %
  of max. From the **dispenser** (and loose pellets, industrial feed, carcasses) it draws just enough to reach the
  target, no waste. A **loose food item** in the tank is eaten whole and hunger is capped at max, so the excess is
  deleted (tilapia at 500/700 eating a 960 kcal huge nutrifruit keeps 200, loses 760). Feed whole food through the
  dispenser, which blends items into a kcal pool (40,000 max).
- Skin grafts come **on top of** the meat (graft tilapia: meat at 70 % plus 1 graft per 200 g).
- **Fillets** (kcal → value): large 900 → 143 (LUXURY), fillet 400 → 57, small 200 → 26, tiny 100 → 13;
  eel fillet 500 → 136 and small eel 250 → 68 (LUXURY). Caviar jar 240, sturgeon roe jar 120 (both
  LUXURY + FOOD).
- **Fully fed totals** (simulated from the growth curve, **empty stomach**; a full one adds 700 kcal eaten):

  | Fish | Adult at | Elder at | Old age | Water as adult | Feed to elder | Fillet value at elder |
  |---|---|---|---|---|---|---|
  | Tilapia | day 8 | day 13 | 27 | 1,000 mL | ~800 kcal | ~96 |
  | Gutter tilapia | 10 | 16 | 33 | 1,000 mL | ~815 kcal | ~83–96 |
  | Eel | 10 | 18 | 36 | 2,000 mL | ~3,360 kcal | ~816 |
  | Sturgeon | 18 | 34 | 80 | 4,000 mL | ~7,350 kcal | ~1,040 |

- **Sturgeon eggs**: adults grow 40 g of eggs a night (2.5 kcal/g) up to 15 % of body weight (525 g adult,
  750 g elder); a jar is 100 g. Egg surgery: the fish's first 10 jars come out as caviar, the next 6 alternate
  caviar / roe, then roe only; costs 20 % of max health (more if stripped early) and eggs only regrow above
  90 % health. Killing a fish turns all the eggs it carries into caviar.
- Breeding: tilapia only (15 % chance, needs half-full hunger). Eels never breed.
- **Roe** [code: AquacultureHelper.TryBreed / AgeOne / HatchRoe, AquacultureItems.Roe]: breeding drops
  *unfertilized* roe (tilapia 30, gutter 15, graft 60 medical; FOOD, 60 kcal). A night in the tank with a fed
  adult male of the same species (hunger ≥ 350) fertilizes it; it then ages only in a powered tank and
  hatches the next night into 6 fry (destroyed if there's no room). Unfertilized roe never hatches.
- **Eel** (non-electric) [code: FishSpecies.Eel]: bought small at day 0 (100); adolescent 5, adult 10, elder 18,
  old age 36; 150 / 600 / 1,400 / 2,400 g; water 200 / 600 / 1,200 / 2,000 mL; upkeep 3 kcal/100 g (≈ 72 a
  night at elder, 36 after the elder halving); meat 90 %; hunger 800; health 120; waste 2 mL/100 g/night;
  meat only; no breeding. Simulated fully fed (empty → full stomach): day 10 ≈ 1,725 kcal eaten → 410 → 612;
  day 18 ≈ 3,360 → **816 → 980**; day 36 ≈ 4,000 → 965 → 1,160. Eel fillets (500 kcal 136, small 250 kcal
  68) are LUXURY and pay ≈ 0.27 a meat kcal against 0.16 for a large fish fillet.
- **Gutter tilapia clean their tank** [code: AquacultureHelper.RunRemediation, FishSpecies.GutterTilapia]:
  each night, per live gutter, 0.5 mL per 100 g of body weight is removed from **each** of heavy metal,
  chemical and physical contaminant (separate budgets), and turns into water. Floors are the purifier's
  quality-0 floors: **chemical 0.16 %, heavy metal 0.25 %, physical 0.07 %**, so they can't make crop-safe
  water on their own. They add 0.5 mL/100 g of organic waste a night and ignore waste themselves. No other
  species remediates.
- **Graft tilapia** [code: FishSpecies.GraftTilapia, AquacultureItems.InitMedicalRoe / TilapiaSkinGraft]: tilapia
  growth (adult 8, elder 13, old age 27) but meat at 70 %, twice the waste (1 mL/100 g/night) and waste
  sensitivity 2 (water-quality thresholds halved). Butchering gives 1 skin graft per 200 g (2 at a 450 g
  adult, 3 at a 600 g elder): MEDICAL, value 24, counts as a bandage, stabilizes the wound and −2 wound.
  Their **unfertilized roe** is MEDICAL + FOOD, value 60, and when used stabilizes the wound and −3 (better
  than a graft); fertilized roe can't be used.
- **Auto butcher, Tank tab** [code: MachineAutoButcher.RunTank / PickKeepers, runs at the very end of the
  night, after the RAS tick has fed the fish from the dispenser up to its target]:
  - Harvest: off / carcasses only / by weight / by age. A max slider at the end means no upper limit.
  - Only fish inside the range are candidates. Of those, it keeps marked or named fish, then the **youngest**
    *keep females* and *keep males* per species, and butchers the rest. Fish below the range are never counted
    as keepers, so with an elder-only range the breeders rotate: each night the newest elders become the
    breeders and the older ones are cut. "Count protected" lets marked fish outside the range fill the quota.
  - **Collect roe** takes *unfertilized* roe into the tray the same night it's laid, before a male can
    fertilize it: **off** in a breeding tank.
  - **Cuts to dispenser** blends every fillet (not caviar or roe) into the RAS's feed dispenser, up to 40,000
    kcal: off unless you're feeding carnivores.
  - Fillet carcasses: also cuts fish that died (old age, water). Spare egg layers: sturgeon carrying eggs.
- **Electric eels make power** [code: FishSpecies.ElectricEel, AquacultureHelper.GeneratePower, MachineRAS
  onCycleEndEarly]: 1 / 2 / 3 / 3 a night as small (day 0) / adolescent (5) / adult (10) / elder (18). Early in
  each night the tank's total goes to the RAS's own battery **and, in full, to every adjacent battery
  (`power_source_item`) or rechargeable machine** — each neighbour gets the whole amount, not a share. The
  RAS charges itself before it draws its own cycle power. Costs: upkeep 5.25 kcal/100 g (≈126 a night at
  2.4 kg), meat at 75 %, 2 L water each as elder, no breeding (buy juveniles).
- **Big-fish stock** [code: StoreClientListSpec.SpawnBigFishForSale]: with Aquaculture II the aquafarmer (Tuesdays,
  day % 7 = 2) lays out 3 big fish, each rolled 1/3 eel (100) / electric eel (100) / sturgeon (500); eels
  alternate male, female, male by slot. So about 1 electric eel a week on average, none 30 % of weeks.
  Starving or dead eels make no power.
- **Sturgeon**: one species, always female, no breeding; bought as adolescents (500). Sturgeon roe is
  unfertilized: a sale jar only. The auto butcher doesn't count caviar or roe as fish meat. Gutterflow-pellet
  feeding makes the jars trash grade. Caviar (240) and
  sturgeon roe (120) jars are FOOD + LUXURY and count as meat (225 kcal), so carnivores will eat them.
- **Predation** [code: AquacultureHelper.TryFeed / TryPredation / CanPreyOn]: each night a fish drains hunger, then
  feeds from the dispenser (to its target %), then eats carcasses and loose food. Only if hunger is **still below
  75 %** does it eat a live neighbour (omnivores and carnivores both): the **smallest** live fish, fry or roe
  weighing ≤ 20 % of the predator. A sturgeon (500 g at day 0, 1,500 at 10, 3,500 at 18) can take a 450 g tilapia from
  ~2,250 g (~day 14). A carnivore draws only meat from the dispenser, so a dispenser holding only nutrifruit leaves
  it hungry, and then its tankmates are the food. A dispenser feeds the whole gap in one night, so sturgeon stay safe
  while the dispenser holds more meat kcal than their nightly drain (estimate: ~350 a night at peak growth, days
  10–18, ~170 laying).
- **Sprites catch up** [code: AquacultureHelper.TickTank → WanderStock / TryGrowIntoRoom]: weight, feed
  and value follow age, not the sprite. At the end of each night, every fish whose sprite is behind its
  stage tries to take the bigger sprite, first where it is, then anywhere it fits in the tank. A fish whose
  sprite is behind doesn't wander that night. If the tank has no free cell at all, the check is skipped for
  everyone.

## Hydroponics

**A machine cycle is one night** [code: PlayerStore, the sleep handler calls every item's
`onCycleEndSlotItemFunc` once]. That covers hydroponics, the purifier and the hydroreed's cleaning. A
**turbo booster** (35 credits, single use; the advanced and hypertech ones recharge) runs one extra cycle
on a hydroponic or purifier right away [code: ToolDirectory, MachineTurboBoosterAdv].

**No water = the night is skipped** [code: MachineHydroponic, CanWater]. Each night the hydroponic needs
at least the crop's water use (Kotton 250 mL) in the water slot, and power. If it doesn't have both, it
does nothing that night: no growth, no health checks, no damage, no power drawn. A seed left in the slot
without water hasn't started yet, so nothing is lost but time.

**Tap water** [code: WaterPremadeHelper, WaterHelper.AddWater, NetworkUpgradeList]: gutterflow
(35–90 % purity) or rust water (90–96 %) after the network upgrade. Its dirt splits about 30 % chemical,
22–30 % organic, 15 % microbes, 15 % minerals, 10 % physical, and 8 % (rust) or 0.1 % (gutterflow) heavy
metal. That kills every crop except fillerweed and hydroreed, which have contaminant effect 0.

### Crop economics (per hydroponic, clean water, no modules) [code values; selling is open]

| Crop | Nights to harvest | Sells per harvest | Seed back | Credits / night |
|---|---|---|---|---|
| Kotton | 6 | 13 × 60 (large, health > 90) = 780 | 2 at health > 80 (1 if ≤ 50) | ≈ 133 |
| Nutrifruit | 2 | 7 × 32 (huge, health 100) or × 18 (large) | **0** (infertile 10 wipes its 3) | 92 / 43 after a 40 seed |
| Coffee | 3 | 8 beans × 28, keep 1 to replant | beans are the seed | ≈ 65 |
| Fillerweed | 1 | 4 × 11 + 1 × 7 = 51 | 1, 50 % a 2nd | ≈ 55 |
| Bloomberry | 3, then 2 per refruit | 6 wine berries × 14 | perennial (never replant); Rev16: 1 seed × the seed-yield stat, so 50 % a harvest with Perennial's −50 % | ≈ 42 (raw berries; wine not mapped) |

- **Freed nutrifruit** [code: StoreClientUniqueList Eleanor8 "leak" choice → StoreClientManager.HandleEleanorLeak
  → PlantList.FreeNutrifruit; HydroponicDirectory nutrifruit seed]: choosing to leak Eleanor's drive frees the
  strain the next day. Only seeds **created after that** get infertile 0 (3 seeds back per harvest, value 8);
  seeds you already own keep infertile 10 (value drops to 4). The seed-shortage event is retired. Huge fruit
  still works (health > 95 → half huge, 100 → all). For DNA, a freed seed counts 10 ranks off its innate
  infertile as +10 complexity (plus complex genome +8), so edits sit near the 5 % floor.
- **Hydroreed harvest** [code: PlantList.HarvestHydroreed]: filters = the number of `farm_module_hydroreed_filter`
  modules in that hydroponic (0 perf, −15 eff, value 105, the inventor sells it on a 25 % roll), plus 1 seed and
  50 % a 2nd. Quality / harvest count does nothing for reeds. Speed = 8 + ⌊perf / 25⌋ (ratio 2, any negative perf
  → 7): 18 progress takes 3 nights at speed 7–8 and 2 at speed 9–17, so +25 perf is the only breakpoint (fast
  grower 1 should do the same).
- Kotton seed value 20; seeds come from loot (PreBuiltItemHelper ~989), not a vendor list.
- Speed steps: Kotton needs 43 progress. Speed 9 (+25 perf) → 5 nights (160/night), speed 11 (+75) → 4
  nights (200/night). Coffee drops to 2 nights at speed 11; bloomberry refruits in 1 night at speed 12.
- Kotton loom: 65 per fabric instead of 60, but −50 perf takes speed to 6 → 8 nights. Not worth it
  without other performance.
- Nutrient tablet +15 mL minerals (value 5); purification tablet 15 mL chlorine (value 6, see One-shot
  treatments).

### A hydroponic cycle [code: MachineHydroponic, HydroponicHelper]

Each cycle, with power and enough water (≥ the crop's water use in mL):

- Progress += **speed** (base 8). The crop is done when progress ≥ its required progress, so cycles to
  harvest = ⌈required ÷ speed⌉.
- The crop's health checks run **speed times per cycle** (once per progress point):
  - **Minerals** (bp of the water): below (level − range) costs 1 health point per check, above
    (level + range) costs 0.5. Each check also **uses minerals** (the crop's mineral use, in µL).
  - **Contaminants**: heavy metal, chemical, microbes, organic waste, acid, base. Each one's share of the
    water (bp) × the crop's sensitivity → damage per check (in 1/100 health):

    | Share (bp) | ≤ 10 | 11–15 | 16–20 | 21–25 | 26–30 | 31–40 | 41–60 | 61–100 | 101–200 | > 200 |
    |---|---|---|---|---|---|---|---|---|---|---|
    | Damage | 0 | 15 | 20 | 30 | 40 | 60 | 80 | 160 | 320 | 640 |

    × the crop's contaminant effect. **Under 0.10 % of each listed contaminant does nothing.** Microplastic
    and physical contaminants don't hurt crops at all.
    **Hardy / Frail scale the share before the bracket** [code: HydroponicHelper.ApplyContaminantEffect, `round(bp ×
    sensitivity)`]: sensitivity = Π (1 ± 30 % × rank^0.75). Hardy 1 ×0.70 (safe up to 0.15 %), Hardy 2 ×0.50 (~0.20 %),
    Hardy 3 ×0.32 (~0.31 %); Frail 2 (innate on kotton) ×1.50, so **kotton's safe line is ~0.07 %, not 0.10 %**.
- After the checks, water use (mL) is drained **proportionally** (`WaterHelper.RemoveMl`): every liquid
  leaves in its share, so contaminant and mineral % don't change from draining. Only the crop's mineral
  use moves the mineral %: it falls by (mineral use × checks) ÷ water volume each night, e.g. 400 µL a night
  into 1 L is −0.04 % a night. Bigger reservoirs drift slower; topping up with plain water dilutes.
- Mineral % is minerals ÷ *water* (not total volume). A nutrient tablet adds 15 mL of minerals, so **1 tablet
  per litre ≈ 1.5 %** (tablets per litre ≈ target % × 0.67).
- **Size from health at harvest** [code: PlantHarvest.SplitByHealth]: 100 all huge; 96–99 half huge, or all
  huge if the hydro's *adjusted* quality (raw ÷ 2, truncated) is > 50, i.e. raw quality ≥ 102; 91–95 all large; 81–90 70 % large / 30 % normal; 71–80 20 %
  large / 80 % normal; 51–70 normal, count ×0.9; 31–50 70 % normal / 30 % small, ×0.8; 16–30 mostly small,
  ×0.65; ≤ 15 small, ×0.5. One night below the mineral range costs speed × 1 health.
- **Coffee doesn't size-split; health cuts the bean count** [code: PlantList.HarvestCoffeeBean]: health > 70 ×1,
  51–70 ×0.8, 31–50 ×0.7, 16–30 ×0.6, ≤ 15 ×0.5 (min 1). Fixing dirty water can double a coffee harvest
  [confirmed: player].
- Health starts at the crop's starting health and only goes down. At harvest, health sets the size mix
  (≤ 15 small … > 95 large / huge) for crops that split by size, and bloomberry condition.

### Crops [code: PlantList]

| Crop | Required progress | Yield | Minerals OK (bp) | Mineral use / check | Contaminant effect | Water / cycle | Innate traits |
|---|---|---|---|---|---|---|---|
| Nutrifruit | 23 | 5 | 50–250 | 50 µL | 1.0 | 100 mL | fast grower 2, bountiful 2, hardy, nutritious, infertile 10, complex genome 2 |
| Kotton | 32 | 9 | 200–500 | 75 | 1.26 | 176 | bountiful 3, thirsty 2, frail 2, slow grower |
| Dream Cap | 28 | 8 | 175–325 | 30 | 1.01 | 100 | dream-cap-mush production, weak, fertile |
| Coffee | 21 | 8 | 175–325 | 30 | 1.01 | 100 | caffeine, coffee mush, potent |
| Fillerweed | 11 | 4 | 0–200 | 75 | 0 | 287 | hardy 3, bountiful 2, fast grower 2, thirsty 3, … |
| Hydroreed | 18 | 0 (seeds + filters) | 0–200 | 25 | 0 | 20 | purifying 4, dense, hardy |
| Bloomberry | 18 (refruit 10) | 8 | 125–275 | 50 | 1.25 | 100 | perennial, edible |

Trait percentages scale with rank^0.75 and multiply together (fast grower +25 %, bountiful +20 %,
thirsty +25 %, hardy −30 % sensitivity, frail +30 %, …). Base numbers above are before traits.

---

## Modules

### Three stats [code: ModuleHelper, ModuleDirectory]

Names here are the in-game English names. The code calls Refinement `fineness`, and the chem module is
"Chemical Equipment Module" in game.

Every module has **performance**, **efficiency** and **quality** percentages. The machine adds up its
modules' *current* values:

- **Performance → speed.** Hydroponic: speed = 8 + 8 × perf ÷ 2 ÷ 100, **truncated to a whole number**.
  So **+24 % performance does nothing**: you need +25 for speed 9, +50 for 10, +100 for 12.
  **Negative performance always costs a full step**: the int cast truncates 8 − 0.04 to 7, so −1 to −25 %
  gives speed 7, −26 to −50 gives 6 [code: ModuleHelper.ApplyBasicModuleEffect, `(int)(8 + (8·perf/2)/100f)`].
  In short: speed = 8 + floor(perf ÷ 25).
  Purifier: + perf/100 to the dirt bonus.
- **Efficiency → power.** Power use = base − base × eff ÷ 100 (min 1). Negative efficiency costs more power.
- **Quality.** Hydroponic: count = round(base + base × ⌊quality ÷ 2⌋ ÷ 100), halves away from zero, where
  base = crop yield × trait multipliers, rounded [code: HydroponicHelper.GetHarvestCount, ModuleHelper.GetAjustedQuality;
  hydro quality ratio 2]. So +8 quality on a yield-5 crop is 5 × 1.04 = 5.2 → still 5; it takes +20 for 6.
  **Nutrifruit** (5 × bountiful 2 = 5 × 1.336 → base 7): raw quality **16 → 8, 44 → 9, 72 → 10, 100 → 11,
  130 → 12**; 102 also makes 96–99 health all huge. The Nutrifruit farm module adds +1 after this (flat). **Purifier: the raw total
  sets the max purity cap** (table above). Module grid shapes and module sizes aren't mapped yet, so how
  many fit is open.

| Module | Perf | Eff | Qual | Notes |
|---|---|---|---|---|
| Performance | +16 | | | |
| Efficiency | | +16 | | |
| Quality | | | +8 | |
| Overclock | +36 | −44 | | |
| Eco | −16 | +32 | | |
| Streamlining | +8 | +25 | −16 | |
| Refinement (code: `system_module_fineness`) | −8 | −15 | +25 | |
| Corrupted | −8 | −5 | | |
| Ruined / blank | 0 | 0 | 0 | |
| Capped neural core | +100 | −100 | +50 | |
| Uncapped neural core | +200 | −100 | +100 | |
| Farm: Hydroreed filter | | −15 | | +1 hydroreed filter per reed harvest |
| Farm: Nutrifruit | −10 | −10 | | +1 nutrifruit yield |
| Farm: Fillerweed production | | −25 | | fillerweed output |
| Farm: Dream cap neutralizer | +15 | +15 | | |
| Farm: Nightmare cap | −33 | −50 | | converts dream cap mush |
| Farm: Kotton loom | −50 | −100 | | kotton → fabric |
| Farm: Smuggler | | | | clears contraband status |

### Module shapes change stats [code: PreBuiltItemHelper.SetBasicModuleShape / SetAdvancedModuleShape]

Randomly spawned modules roll a shape (sprite suffix), and the shape scales **all** stats, negatives too:

- **Basic** (Performance, Efficiency, Quality): `_l` or `_t` (≈ 25 % each) ×1 stats, value ×0.92; `_c`
  (≈ 25 %) **×0.75** stats, value ×0.85; plain (≈ 24 %) ×1.
- **Advanced** (Overclock, Eco, Refinement): `_s` or `_h` (≈ 33 % each) **×1.25** stats, value ×1.15; plain
  (≈ 33 %) ×1. So a 114-value Overclock is a ×1.25 one: +45 / −55 [confirmed: Learning Overclock at −55 eff].
- Trait multipliers (Premium, Overcharged…) stack on top; Learning's cap is 2× the shaped stats.
- Footprints: a plain (×1) Refinement is 2×2 [confirmed: player]. The `_s` / `_h` footprints aren't mapped yet.

### Module effects (random, 0–2 per module, only from day 21) [code: ModuleEffectHelper, ModuleHelper.SetBaseStatMult]

A **use** is one machine cycle (`MachineHelper.OnMachineActioned`), so **once a night** on the hydroponic,
purifier, wine rack, evaporator and others, plus once per turbo boost. **Stat multipliers scale every stat,
negatives too** (an Overcharged Refinement is −16 perf / −30 eff / +50 quality), truncated toward zero.
In-game names from the player where they differ from the code.

- **Premium** ×1.2 stats, value +40 × tier. **Inferior** ×0.8, value −40 × tier.
- **Overcharged** (code: overvolted) ×2 stats; 10 % chance per use (per night) to become a Ruined module.
- **Degrading** ×2 stats, then each positive stat −1 per use (floor 0); negatives stay.
- **Learning Algorithm**: each *positive* stat starts at 0 and gains +1 per use, up to 2× the module's base
  (Refinement: quality 0 → 50 over 50 nights; Quality: 0 → 16 over 16). Negatives apply in full from the
  start. Can't combine with Premium, Inferior, Overcharged, Degrading or Negative Feedback.
- **Negative Feedback** ×1.25 stats, and gains ¼ of the negative stats of every adjacent module (temporary).
- **Top mount / Side mount**: +20 % (temporary, of base) while touching the top / left edge of the grid.
- **Receiver**: +10 % per adjacent node.
- **Support node** (nodes only): gives the machine ⅕ of the base stats of each adjacent module.

### What helps what [from the rules above]

- **Crop yield:** quality on the hydroponic (Quality / Refinement / neural cores). Performance only helps
  in steps of 25 %.
- **Hydroreed cleaning:** no module helps. Performance *hurts* (fewer cycles per seed). Use the
  Hydroreed Filter farm module if you want the filters.
- **Purifier to Pure:** quality ≥ 100 (e.g. 4 Refinement, or a capped neural core + 2 Refinement, or an
  uncapped core). Performance adds throughput.
