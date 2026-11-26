"""Serve calc/ on http://127.0.0.1:8765 and expose the newest save as /api/save.

Run:  python serve.py      then open http://127.0.0.1:8765/

Standard library only. Read-only: it never writes to the save folder.
"""
import http.server
import json
import os
import re
import socketserver
from pathlib import Path

import machines

PORT = 8765
ROOT = Path(__file__).resolve().parent / "calc"
SAVE_DIR = Path(os.environ.get("USERPROFILE", "~")).expanduser() / "AppData/LocalLow/Questing Goose Studio/Probably Stolen"

# Easy Save 3 writes dictionaries with bare integer keys ({8376:{...}}), which isn't strict JSON.
BARE_KEY = re.compile(r'([{,])\s*(-?\d+)\s*:')

# Only these playerStore fields go to the page (the full save is ~3.6 MB).
KEEP = [
    "playerCash", "wildFavor", "dayUntilRent", "rentValue", "temporaryRent", "isPayingMortgage",
    "mortgageWeeklyPayment", "mortgageWeekLeft", "IsPropertyPaid", "difficultyId", "startScenarioId",
    "soldStolenOrContrabandThisRun", "appraiserLevel", "appraisalBlacklist", "networkUpgrade",
    "startingPerks", "storeReputations", "storeRequests", "secData", "nextAugSpawnDay", "isAugEnded",
    "isAugIntroduced", "augPresence", "startingRent", "isVendingMachineUnlocked", "isVendingFountainUnlocked", "healthData",
]


def newest_save():
    """The live slot file (save_N.es3), newest first; day backups are skipped."""
    saves = [p for p in SAVE_DIR.glob("save_*.es3") if re.fullmatch(r"save_\d+\.es3", p.name)]
    return max(saves, key=lambda p: p.stat().st_mtime) if saves else None


_prev_cache = {}


def previous_day(path, day):
    """Cash on the newest day backup before `day` (save_N_dayD_*.es3), cached by file."""
    slot = re.fullmatch(r"save_(\d+)\.es3", path.name).group(1)
    best = None
    for p in SAVE_DIR.glob(f"save_{slot}_day*.es3"):
        m = re.fullmatch(rf"save_{slot}_day(\d+)_.*\.es3", p.name)
        if m and int(m.group(1)) < day and (best is None or int(m.group(1)) > best[0]):
            best = (int(m.group(1)), p)
    if best is None:
        return None
    key = (best[1], best[1].stat().st_mtime)
    if key not in _prev_cache:
        d = json.loads(BARE_KEY.sub(r'\1"\2":', best[1].read_text(encoding="utf-8")))
        ps = d["playerStore"]["value"]
        _prev_cache.clear()
        _prev_cache[key] = {"day": d["storeStation"]["value"].get("dayCounter", best[0]),
                            "playerCash": ps.get("playerCash"), "IsPropertyPaid": ps.get("IsPropertyPaid")}
    return _prev_cache[key]


_hist_cache = {}


def machine_report(path, data):
    """machines.report() on the live save, with feed use from the last 3 day backups (cached by file)."""
    slot = re.fullmatch(r"save_(\d+)\.es3", path.name).group(1)
    day = data["storeStation"]["value"].get("dayCounter", 0)
    items = machines.load_items(data)
    snaps = [(day, machines.snapshot(items))]
    backups = []
    for p in SAVE_DIR.glob(f"save_{slot}_day*.es3"):
        m = re.fullmatch(rf"save_{slot}_day(\d+)_.*\.es3", p.name)
        if m and int(m.group(1)) < day:
            backups.append((int(m.group(1)), p))
    for d, p in sorted(backups, reverse=True)[:3]:
        key = (str(p), p.stat().st_mtime)
        if key not in _hist_cache:
            try:
                bd = json.loads(BARE_KEY.sub(r'\1"\2":', p.read_text(encoding="utf-8")))
                _hist_cache[key] = machines.snapshot(machines.load_items(bd))
            except Exception:  # a backup mid-write
                continue
        snaps.append((d, _hist_cache[key]))
    if len(_hist_cache) > 12:
        _hist_cache.clear()
    return machines.report(items, machines.history(snaps))


def store_events(ss):
    """Active and queued store events (StoreEventManager), cosmetic news left out. `effects` are the
    negociationDatas: [item type, % added to that type's market multiplier while the event runs].
    Queued events start futurEventsDay[i] days from today; `known` false = not on the in-game calendar."""
    m, day = ss.get("storeEventManager") or {}, ss.get("dayCounter") or 0

    def ev(e, start, dur, active):
        return {"id": e.get("identifier"), "name": e.get("displayName") or e.get("newsName"),
                "kind": e.get("eventType"), "active": active, "known": bool(e.get("IsKnown")), "start": start,
                "end": None if e.get("isPermanent") else start + max(1, dur or 1) - 1,
                "effects": [[n.get("itemType"), n.get("value")] for n in e.get("negociationDatas") or [] if n.get("value")]}

    out = [ev(e, e.get("startDay", day), e.get("totalDuration") or e.get("duration"), True)
           for e in m.get("activeEvents") or []]
    out += [ev(e, day + off, e.get("duration"), False)
            for e, off in zip(m.get("futurEvents") or [], m.get("futurEventsDay") or [])]
    return [e for e in out if e["kind"] != 2]


def summary():
    path = newest_save()
    if path is None:
        return {"error": f"no save_N.es3 in {SAVE_DIR}"}
    data = json.loads(BARE_KEY.sub(r'\1"\2":', path.read_text(encoding="utf-8")))
    ps = data["playerStore"]["value"]
    out = {k: ps.get(k) for k in KEEP}
    out["networkUpgrade"] = {k: v.get("state") for k, v in (ps.get("networkUpgrade") or {}).items()}
    out["startingPerks"] = [p.get("id") for p in ps.get("startingPerks") or []]
    out["storeReputations"] = [
        {"factionId": r.get("factionId"), "factionDisplay": r.get("factionDisplay"), "amount": r.get("amount"),
         "color": r.get("factionColor1"),
         "perks": [p["perkId"] for p in r.get("perks", []) if p.get("isUnlocked")],
         "thresholds": [{"id": p["perkId"], "t": p.get("perkThreshold"), "on": bool(p.get("isUnlocked"))}
                        for p in r.get("perks", [])]}
        for r in ps.get("storeReputations") or []]
    out["storeRequests"] = [
        {k: q.get(k) for k in ("title", "requesterName", "factionId", "duration", "requiredItem",
                               "requiredItemCount", "creditReward", "reputationReward")}
        for q in ps.get("storeRequests") or []]
    sec = ps.get("secData") or {}
    out["secData"] = {k: sec.get(k) for k in ("badChemTrackerFraud", "badChemTrackerEndangerment",
                                              "evidenceLevel", "dirtyWaterTracker", "mislabeledWaterTracker")}
    csd = ps.get("storeClientData") or {}
    out["clientData"] = {k: csd.get(k) for k in ("isJuanMet", "johnSmithMetDay", "johnSmithReportedDay")}
    out["wantedStatus"] = ps.get("wantedStatus") or {}
    # ExchangeManager.ResetPromotional: 3 of 7 promotional barters, rerolled the night of each day where day % 7 == 0
    out["exchangePromos"] = (ps.get("exchangeManager") or {}).get("activePromotionalBarterIds") or []
    out["dayCounter"] = data["storeStation"]["value"].get("dayCounter")
    out["events"] = store_events(data["storeStation"]["value"])
    try:
        out["machines"] = machine_report(path, data)
    except Exception as e:  # never break the HUD over the machine check
        out["machines"] = {"error": f"{type(e).__name__}: {e}"}
    try:
        out["prev"] = previous_day(path, out["dayCounter"])
    except Exception:  # a backup mid-write; the bar just shows no delta
        out["prev"] = None
    out["file"] = path.name
    out["savedAt"] = path.stat().st_mtime
    return out


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=str(ROOT), **kw)

    def do_GET(self):
        if self.path.split("?")[0] == "/":  # your page; index.html is the public one
            self.path = "/hud.html"
        if self.path.split("?")[0] == "/api/save":
            try:
                body = json.dumps(summary()).encode()
                code = 200
            except Exception as e:  # a half-written save mid-autosave, etc.
                body = json.dumps({"error": f"{type(e).__name__}: {e}"}).encode()
                code = 500
            self.send_response(code)
            self.send_header("Content-Type", "application/json")
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(body)
            return
        super().do_GET()

    def log_message(self, fmt, *args):
        if "/api/save" not in (args[0] if args else ""):
            super().log_message(fmt, *args)


if __name__ == "__main__":
    socketserver.ThreadingTCPServer.allow_reuse_address = True
    socketserver.ThreadingTCPServer.daemon_threads = True
    # threaded: the sprite galleries load dozens of images at once
    with socketserver.ThreadingTCPServer(("127.0.0.1", PORT), Handler) as httpd:
        print(f"Probably Stolen tools on http://127.0.0.1:{PORT}/  (save folder: {SAVE_DIR})")
        httpd.serve_forever()
