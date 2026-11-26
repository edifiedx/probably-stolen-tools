"""Machine check for the HUD: what needs touching before tonight.

Reads `mainInvJSON` (a flat list of items; children by uuid, `childItemInventoryNode` = which slot of
the parent) from a save already parsed by serve.py. Standard library only. Numbers and rules come from
the decompiled code (see docs/mechanics.md):

- Power: a machine runs a night only if its battery holds >= its draw (`machinery_drawn_power`);
  a current converter runs off the grid (cash), so only "switched off" matters.
- Hydroponic slots: 2 battery, 3 modules, 4 water, 5 seed, 6 output. Nights left =
  ceil((target - progress) / speed). Minerals in bp of the water (level ± range from the seed).
- Purifier: 4 = container. Purity cap by the quality total of its modules (MachinePurifier).
- RAS: fish die if tank water < 50 % of their stage needs (AquacultureHelper.ApplyWaterChecks) and
  take damage below 100 %; organic waste >= 8 % / wasteSensitivity kills (graft tilapia 4 %), gutter
  tilapia ignore waste. Feed use per night comes from the day backups (the dispenser's last drop).
- Evaporator: 4 = container, 5 = distillate. Desequencer: 6 = output. DNA manipulator: progress.
"""
import json
import math
import re

UL = 1000  # µL per mL; liquids are stored in µL

# FishSpecies: maxHunger, stage start days, water need per stage (mL), waste sensitivity (None = ignores waste)
FISH = {
    "FISH_TILAPIA": (700, [0, 1, 3, 5, 8, 13], [100, 100, 100, 350, 750, 1000], 1.0),
    "FISH_GUTTER_TILAPIA": (700, [0, 1, 3, 6, 10, 16], [100, 100, 100, 350, 750, 1000], None),
    "FISH_GRAFT_TILAPIA": (700, [0, 1, 3, 5, 8, 13], [100, 100, 100, 350, 750, 1000], 2.0),
    "FISH_EEL": (800, [0, 0, 0, 5, 10, 18], [0, 0, 200, 600, 1200, 2000], 1.0),
    "FISH_ELECTRIC_EEL": (1200, [0, 0, 0, 5, 10, 18], [0, 0, 200, 600, 1200, 2000], 1.0),
    "FISH_STURGEON": (800, [0, 0, 0, 10, 18, 34], [0, 0, 500, 1500, 3000, 4000], 1.0),
}
# MachinePurifier quality → max purity (docs/mechanics.md, Water purifier machine)
PURIFIER_CAP = [(200, 100.0), (100, 99.91), (75, 99.80), (50, 99.65), (25, 99.36), (15, 99.16), (0, 99.01)]
NICE = {"hydroponic": "Hydroponic", "water_purifier": "Purifier", "ras": "Fish tank", "evaporator": "Evaporator",
        "wine_rack": "Wine rack", "desequencer": "Desequencer", "plant_dna_manipulator": "DNA manipulator",
        "fridge": "Fridge", "furnace": "Furnace"}
PLANT = {"hydroreed_seed": "hydroreed", "coffee_bean": "coffee", "nutrifruit_seed": "nutrifruit",
         "bloomberry_seed": "bloomberry", "fillerweed_seed": "fillerweed", "kotton_seed": "kotton",
         "dream_cap_seed": "dream cap"}


def tags(item):
    """Enabled tags → the meaningful value (first non-empty of int/float/long/double/bool/string)."""
    out = {}
    for k, v in zip(item.get("_keys", []), item.get("_values", [])):
        if v.get("valueEnabled"):
            out[k] = next((v[f] for f in ("valueInt", "valueFloat", "valueLong", "valueDouble") if v.get(f)),
                          v.get("internalValueString") or v.get("valueBool"))
    return out


def liquids(item, t=None):
    t = t if t is not None else tags(item)
    return {k[13:].lower(): int(v) for k, v in t.items() if k.startswith("CURRENT_PART_") and isinstance(v, (int, float))}


def num(x, d=0):
    return x if isinstance(x, (int, float)) and not isinstance(x, bool) else d


class Inv:
    def __init__(self, items):
        self.by = {i["uuid"]: i for i in items}
        self.items = items

    def children(self, item, node=None):
        return [self.by[c] for c, n in zip(item.get("childItems", []), item.get("childItemInventoryNode", []))
                if c in self.by and (node is None or n == node)]


def module_total(inv, machine, key):
    return sum(num(tags(m).get(key)) for m in inv.children(machine) if "MODULE_TYPE" in tags(m))


def power(inv, machine, t, issues):
    draw = int(num(t.get("machinery_drawn_power")))
    for c in inv.children(machine):
        ct = tags(c)
        if "CURRENT_CONVERTER_TAG" in ct:
            if ct.get("CURRENT_CONVERTER_ON_BOOL") is False:
                issues.append(("bad", "converter switched off"))
                return "converter off"
            return f"grid, {draw}/night"
        if num(ct.get("power_source_item_max_energy")) > 0:
            e = int(num(ct.get("power_source_item_energy")))
            if draw and e < draw:
                issues.append(("bad", f"out of power: battery {e}, needs {draw} tonight"))
            elif draw and e < 2 * draw:
                issues.append(("warn", f"power for 1 night (battery {e}, {draw}/night)"))
            return f"battery {e}/{int(num(ct.get('power_source_item_max_energy')))}" + (f", {e // draw} nights" if draw else "")
    if draw:
        issues.append(("bad", "no power source"))
        return "none"
    return ""


def purity(liq):
    tot = sum(liq.values())
    return (100.0 * liq.get("water", 0) / tot) if tot else None


def nights_left(t):
    cur, tgt, spd = num(t.get("MACHINE_PROGRESS_CURRENT_TAG")), num(t.get("MACHINE_PROGRESS_TARGET_TAG")), num(t.get("CURRENT_PROCESSING_SPEED_TAG"))
    if tgt and spd:
        return max(1, math.ceil((tgt - cur) / spd))
    return None


def when(n):
    return "tonight" if n == 1 else f"in {n} nights"


def check_hydroponic(inv, m, t, issues, info):
    seed = next((c for c in inv.children(m, 5) if tags(c).get("ITEM_TYPE_STRING") == "SEED_ITEM_TAG" or "PLANT_ID_STRING" in tags(c)), None)
    out = inv.children(m, 6)
    water = next(iter(inv.children(m, 4)), None)
    if out:
        issues.append(("warn", f"{len(out)} item{'s' * (len(out) > 1)} to collect"))
    if seed is None:
        issues.append(("bad", "empty: replant"))
        return "empty"
    st = tags(seed)
    crop = PLANT.get(st.get("PLANT_ID_STRING"), st.get("PLANT_ID_STRING", "?"))
    n = nights_left(t)
    if n is None:  # not started yet: the seed's own target, at the machine speed
        spd = num(t.get("CURRENT_PROCESSING_SPEED_TAG"), 8) or 8
        n = max(1, math.ceil((num(st.get("PROGRESS_ITEM_TARGET_TAG"), num(st.get("REQUIRED_PROGRESS"))) - num(st.get("GROWING_PROGRESS"))) / spd))
    info.append(f"harvest {when(n)}")
    hp = num(st.get("PLANT_HEALTH_INT"), 10000) / 100
    if hp < 70:
        issues.append(("warn", f"health {hp:.0f}"))
    if water is None:
        issues.append(("bad", "no water container"))
    else:
        liq = liquids(water)
        tot = sum(liq.values())
        use = num(st.get("WATER_USE_RATE")) * UL
        if use and tot < use:
            issues.append(("bad", f"out of water ({tot / 1e6:.2f} L)"))
        elif use and tot < use * n:
            issues.append(("warn", f"water for {int(tot // use)} of {n} nights"))
        bp = 10000 * liq.get("mineral", 0) / tot if tot else 0
        lvl, rng = num(st.get("REQUIRED_NUTRIMENT_LEVEL_TAG")), num(st.get("REQUIRED_NUTRIMENT_RANGE_TAG"))
        if tot and lvl and bp < lvl - rng:
            issues.append(("warn", f"minerals low: {bp:.0f} bp, needs {lvl - rng}–{lvl + rng}"))
        elif tot and lvl and bp > lvl + rng:
            issues.append(("warn", f"minerals high: {bp:.0f} bp, needs {lvl - rng}–{lvl + rng}"))
        p = purity(liq)
        info.append(f"{tot / 1e6:.1f} L" + (f" at {p:.2f} %" if p is not None else ""))
    return crop


def check_purifier(inv, m, t, issues, info, prev_jugs):
    """Finished = purity unchanged since yesterday's backup (same container), or at the estimated cap.
    The cap estimate sums the modules' base quality plus nodes; placement effects (side mount, receiver…)
    aren't modelled, so it can read low."""
    jug = next(iter(inv.children(m, 4)), None)
    if jug is None:
        issues.append(("warn", "empty: no container"))
        return ""
    jt = tags(jug)
    liq = liquids(jug, jt)
    tot, cap = sum(liq.values()), num(jt.get("LIQUID_CONTAINER_CAPACITY"))
    q = sum(num(tags(c).get("BONUS_PERCENTAGE_QUALITY_INT")) or num(tags(c).get("TEMP_PERCENTAGE_QUALITY_INT"))
            for c in inv.children(m) if "MODULE_TYPE" in tags(c) or "NODE" in tags(c))
    maxp = next(c for qq, c in PURIFIER_CAP if q >= qq)
    p = purity(liq)
    if not tot:
        issues.append(("warn", "container is empty"))
        return ""
    if cap and tot < 0.95 * cap:
        issues.append(("warn", f"not full: {tot / 1e6:.2f} of {cap / 1e6:.0f} L"))
    before = prev_jugs.get(jug.get("uniqueId"))
    if p is not None and before is not None and abs(p - before) < 0.0005:
        issues.append(("warn", f"finished at {p:.2f} % (no change since yesterday): swap"))
    elif p is not None and p >= maxp - 0.005:
        issues.append(("warn", f"finished at {p:.2f} % (≈ cap): swap"))
    gain = f", +{p - before:.2f} since yesterday" if p is not None and before is not None and p - before >= 0.0005 else ""
    info.append(f"{tot / 1e6:.2f}/{cap / 1e6:.0f} L at {p:.2f} %{gain}; cap ≈ {maxp:.2f} %")
    # tell the purifiers apart by their module stats, as the game shows them
    perf = module_total(inv, m, "BONUS_PERCENTAGE_PERFORMANCE_INT")
    eff = module_total(inv, m, "BONUS_PERCENTAGE_EFFICIENCY_INT")
    sig = " ".join(f"{k} {v:+d}" for k, v in (("Q", int(q)), ("P", int(perf)), ("E", int(eff))) if v)
    return sig or "no modules"


def check_ras(inv, m, t, issues, info, feed_use):
    fish = [c for c in inv.children(m) if tags(c).get("FISH_SPECIES_TAG")]
    tank = next((c for c in inv.children(m) if c["identifier"] == "ras_water_tank"), None)
    disp = next((c for c in inv.children(m) if c["identifier"] == "livestock_feed_dispenser"), None)
    butcher = next((c for c in inv.children(m) if c["identifier"] == "auto_butcher"), None)
    filters = [c for c in inv.children(m) if "FILTER_SIZE_TAG" in tags(c) or c["identifier"] == "uv_filter"]
    live, roe, need, hungry, species = 0, 0, 0, 0, {}
    for f in fish:
        ft = tags(f)
        sp = FISH.get(ft.get("FISH_SPECIES_TAG"))
        if "FISH_ROE_TAG" in ft:
            roe += 1
            continue
        live += 1
        species[ft.get("FISH_SPECIES_TAG")] = species.get(ft.get("FISH_SPECIES_TAG"), 0) + 1
        if sp:
            stage = 1 if "FISH_FRY_TAG" in ft else max(i for i, d in enumerate(sp[1]) if int(num(ft.get("FISH_AGE_TAG"))) >= d)
            need += sp[2][stage]
            if num(ft.get("FISH_HUNGER_TAG")) < sp[0] * 0.375:
                hungry += 1
    if tank is None:
        issues.append(("bad", "no water tank"))
    else:
        liq = liquids(tank)
        tot = sum(liq.values())
        vol = tot / UL  # total liquid volume in mL; the game's water check uses this, not clean water alone
        wml = liq.get("water", 0) / UL
        if need and vol < 0.5 * need:
            issues.append(("bad", f"tank {vol / 1000:.1f} L < half of the {need / 1000:.1f} L the fish need: they die tonight"))
        elif need and vol < need:
            issues.append(("bad", f"tank {vol / 1000:.1f} L < {need / 1000:.1f} L needed: fish take damage"))
        elif need and vol < 1.25 * need:
            issues.append(("warn", f"tank {vol / 1000:.1f} L, fish need {need / 1000:.1f} L (growing)"))
        waste = 100 * liq.get("organic_waste", 0) / tot if tot else 0
        sens = [FISH[s][3] for s in species if s in FISH and FISH[s][3]]
        if sens:
            dmg, death = 3 / max(sens), 8 / max(sens)
            if waste >= death:
                issues.append(("bad", f"organic waste {waste:.2f} % ≥ {death:.1f} %: fish die"))
            elif waste > dmg:
                issues.append(("warn", f"organic waste {waste:.2f} % > {dmg:.1f} %: fish take damage"))
        info.append(f"tank {vol / 1000:.1f} L ({wml / 1000:.1f} clean, fish need {need / 1000:.1f})")
    if hungry:
        issues.append(("bad", f"{hungry} fish starving"))
    if disp is None:
        issues.append(("warn", "no feed dispenser"))
    else:
        dt = tags(disp)
        kcal = int(num(dt.get("STORED_KCAL_TAG")))
        use = feed_use.get(disp.get("uniqueId"))
        if use:
            left = kcal / use
            if left < 1:
                issues.append(("bad", f"feed runs out tonight ({kcal} kcal, ≈{use:.0f}/night)"))
            elif left < 2:
                issues.append(("warn", f"feed for 1 night ({kcal} kcal, ≈{use:.0f}/night)"))
            info.append(f"feed {kcal} kcal ≈ {left:.1f} nights")
        else:
            info.append(f"feed {kcal} kcal")
            if kcal < 50 * max(1, live):
                issues.append(("warn", f"feed low: {kcal} kcal for {live} fish"))
    dur = sum(int(num(tags(f).get("DURABILITY_TAG"))) for f in filters if f["identifier"] != "uv_filter")
    if not filters and set(species) - {"FISH_GUTTER_TILAPIA"}:  # gutters clean their own water
        issues.append(("warn", "no filters"))
    elif filters and dur == 0 and not any(f["identifier"] == "uv_filter" for f in filters):
        issues.append(("warn", "filters worn out"))
    info.append(f"filters {len(filters)} ({dur} durability)")
    if butcher is not None:
        tray = [c for c in inv.children(butcher)]
        if tray:
            issues.append(("warn", f"butcher tray: {len(tray)} item{'s' * (len(tray) > 1)} to collect"))
    if roe:
        info.append(f"{roe} roe")
    names = {"FISH_GUTTER_TILAPIA": "gutter", "FISH_GRAFT_TILAPIA": "graft", "FISH_TILAPIA": "tilapia",
             "FISH_EEL": "eel", "FISH_ELECTRIC_EEL": "electric eel", "FISH_STURGEON": "sturgeon"}
    return ", ".join(f"{n} {names.get(s, s)}" for s, n in species.items()) or "no fish"


def check_evaporator(inv, m, t, issues, info):
    jug = next(iter(inv.children(m, 4)), None)
    dist = next(iter(inv.children(m, 5)), None)
    if jug is None:
        issues.append(("warn", "empty"))
        return ""
    liq = liquids(jug)
    evap = liq.get("water", 0) + liq.get("alcohol", 0)
    if evap == 0:
        issues.append(("warn", "done: collect"))
    else:
        rate = 300 * (1 + module_total(inv, m, "BONUS_PERCENTAGE_PERFORMANCE_INT") / 100)
        info.append(f"{evap / UL:.0f} mL to evaporate, {when(max(1, math.ceil(evap / UL / rate)))}")
    if dist is not None:
        dt = tags(dist)
        dtot, dcap = sum(liquids(dist, dt).values()), num(dt.get("LIQUID_CONTAINER_CAPACITY"))
        if dcap and dcap - dtot < min(evap, 300 * UL):
            issues.append(("warn", f"distillate nearly full ({dtot / UL:.0f}/{dcap / UL:.0f} mL)"))
    elif evap:
        issues.append(("warn", "no distillate container"))
    return ""


def check_progress_machine(inv, m, t, issues, info, out_node=None, idle_ok=False):
    out = inv.children(m, out_node) if out_node is not None else []
    if out:
        issues.append(("warn", f"{len(out)} to collect"))
    if t.get("MACHINE_STATE_TAG") == "STATE_WORKING":
        n = nights_left(t)
        if n:
            info.append(f"done {when(n)}")
    elif not idle_ok:
        issues.append(("warn", "idle"))
    return ""


def snapshot(items):
    """The bits of a save the day-to-day comparisons need: feed stock per dispenser, purity per purifier container."""
    inv = Inv(items)
    feed = {i.get("uniqueId"): num(tags(i).get("STORED_KCAL_TAG")) for i in items if i["identifier"] == "livestock_feed_dispenser"}
    jugs = {}
    for m in items:
        if m["identifier"] == "water_purifier":
            for j in inv.children(m, 4):
                jugs[j.get("uniqueId")] = purity(liquids(j))
    return {"feed": feed, "jugs": jugs}


def history(snapshots):
    """snapshots: [(day, snapshot)] newest first, incl. the current save.
    feed: the last nightly drop per dispenser. jugs: yesterday's purity per purifier container."""
    use = {}
    for (d1, a), (d0, b) in zip(snapshots, snapshots[1:]):
        if d1 - d0 != 1:
            continue
        for uid, now in a["feed"].items():
            if uid not in use and uid in b["feed"] and b["feed"][uid] > now:
                use[uid] = b["feed"][uid] - now
    prev = snapshots[1] if len(snapshots) > 1 and snapshots[0][0] - snapshots[1][0] == 1 else None
    return {"feed": use, "jugs": prev[1]["jugs"] if prev else {}}


def report(items, hist=None):
    inv = Inv(items)
    hist = hist or {"feed": {}, "jugs": {}}
    feed_use = hist["feed"]
    rows = []
    for m in items:
        t = tags(m)
        if t.get("ITEM_TYPE_STRING") != "machinery" or m["identifier"] not in NICE:
            continue
        issues, info = [], []
        pw = power(inv, m, t, issues)
        kind = m["identifier"]
        what = ""
        if kind == "hydroponic":
            what = check_hydroponic(inv, m, t, issues, info)
        elif kind == "water_purifier":
            what = check_purifier(inv, m, t, issues, info, hist["jugs"])
        elif kind == "ras":
            what = check_ras(inv, m, t, issues, info, feed_use)
        elif kind == "evaporator":
            what = check_evaporator(inv, m, t, issues, info)
        elif kind == "desequencer":
            what = (t.get("DESEQUENCER_TARGET_ID_TAG") or "").replace("_", " ")
            check_progress_machine(inv, m, t, issues, info, out_node=6)
        elif kind == "plant_dna_manipulator":
            what = t.get("DNA_OPERATION_STRING") or ""
            check_progress_machine(inv, m, t, issues, info)
        elif kind == "wine_rack":
            bottles = inv.children(m, 4)
            what = f"{len(bottles)} bottles"
            if not bottles:
                issues.append(("warn", "empty"))
        rows.append({"kind": kind, "name": NICE[kind], "what": what, "power": pw, "info": info, "issues": issues,
                     "id": m.get("uniqueId")})
    order = {"bad": 0, "warn": 1}
    rows.sort(key=lambda r: (min([order[l] for l, _ in r["issues"]] or [2]), list(NICE).index(r["kind"])))
    return rows


def load_items(save_json):
    return json.loads(save_json["playerStore"]["value"]["mainInvJSON"])["saveItems"]
