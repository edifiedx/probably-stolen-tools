"""Read-only mirror of probablystolen.wiki.gg into wiki/ (one file per page).

    python tools/wiki_mirror.py            # English pages in Main, Template, Module, Category, Meta
    python tools/wiki_mirror.py --all-langs

Writes wiki/<namespace>/<title>.wiki and wiki/index.json (title, ns, length, last edit, categories).
Translation subpages (/de, /fr, ...) are skipped unless --all-langs.
"""
import json, re, sys, time, urllib.parse, urllib.request
from pathlib import Path

API = "https://probablystolen.wiki.gg/api.php"
UA = "ProbablyStolenToolsMirror/0.1 (read-only mirror; python urllib)"
NAMESPACES = {0: "Main", 4: "Meta", 10: "Template", 14: "Category", 828: "Module"}
LANGS = {"de", "es", "fr", "ja", "ko", "pl", "pt-br", "ru", "zh-hans", "zh-hant", "it", "tr", "uk", "cs", "hu", "nl"}
OUT = Path(__file__).resolve().parent.parent / "wiki"


def api(**params):
    params.update(format="json", formatversion="2", maxlag="5")
    url = API + "?" + urllib.parse.urlencode(params)
    for attempt in range(5):
        req = urllib.request.Request(url, headers={"User-Agent": UA})
        with urllib.request.urlopen(req, timeout=60) as r:
            data = json.load(r)
        if data.get("error", {}).get("code") == "maxlag":
            time.sleep(5 * (attempt + 1))
            continue
        return data
    raise RuntimeError("maxlag retries exhausted")


def safe(title):
    return re.sub(r'[<>:"\\|?*]', "_", title).replace("/", "%2F")


def is_translation(title):
    return "/" in title and title.rsplit("/", 1)[1].lower() in LANGS


def main():
    all_langs = "--all-langs" in sys.argv
    pages = {}  # title -> record; continuation can split one page's categories over several replies
    for ns, nsname in NAMESPACES.items():
        cont = {}
        while True:
            d = api(action="query", generator="allpages", gapnamespace=ns, gaplimit=50,
                    prop="revisions|categories|info", rvprop="content|timestamp|user", rvslots="main",
                    cllimit="max", **cont)
            for p in d.get("query", {}).get("pages", []):
                t = p["title"]
                if not all_langs and is_translation(t):
                    continue
                r = pages.setdefault(t, {"title": t, "ns": ns, "cats": []})
                r["cats"] += [c["title"].split(":", 1)[1] for c in p.get("categories", [])]
                rev = (p.get("revisions") or [None])[0]
                if rev:
                    text = rev.get("slots", {}).get("main", {}).get("content", "")
                    bare = t.split(":", 1)[1] if ns else t
                    f = OUT / nsname / (safe(bare) + ".wiki")
                    f.parent.mkdir(parents=True, exist_ok=True)
                    f.write_text(text, encoding="utf-8")
                    r.update(len=p.get("length", len(text)), redirect=bool(p.get("redirect")),
                             touched=rev.get("timestamp"), user=rev.get("user"))
            if "continue" not in d:
                break
            cont = d["continue"]
            time.sleep(0.5)
        print(f"{nsname}: {sum(1 for r in pages.values() if r['ns'] == ns)} pages", flush=True)
    index = list(pages.values())
    index.sort(key=lambda r: (r["ns"], r["title"]))
    (OUT / "index.json").write_text(json.dumps(index, indent=1, ensure_ascii=False), encoding="utf-8")


if __name__ == "__main__":
    main()
