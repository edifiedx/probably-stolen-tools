r"""Push one hand-written draft to probablystolen.wiki.gg, after showing what would change.

    python tools/wiki_push.py "wiki/drafts/Winemaking.wiki"                       # dry run: diff only
    python tools/wiki_push.py "wiki/drafts/Winemaking.wiki" --title "User:Edified/Sandbox"
    python tools/wiki_push.py "wiki/drafts/Winemaking.wiki" --push --summary "New guide: winemaking"

The page title defaults to the draft's file name. Without --push nothing is written and no login happens.
Login uses a bot password from %USERPROFILE%\.ps_wiki_botpass (line 1: User@botname, line 2: password),
which is never printed. The edit is refused if the live page changed since the dry run's revision
(pass --base <revid> from the dry run output), so it can't overwrite someone else's edit unseen.
"""
import argparse, difflib, http.cookiejar, json, os, sys, urllib.parse, urllib.request
from pathlib import Path

API = "https://probablystolen.wiki.gg/api.php"
UA = "ProbablyStolenToolsPush/0.1 (hand-reviewed edits; python urllib)"
PASSFILE = Path(os.environ.get("USERPROFILE", Path.home())) / ".ps_wiki_botpass"

opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))


def api(post=None, **params):
    params.update(format="json", formatversion="2")
    if post is None:
        req = urllib.request.Request(API + "?" + urllib.parse.urlencode(params), headers={"User-Agent": UA})
    else:
        params.update(post)
        req = urllib.request.Request(API, data=urllib.parse.urlencode(params).encode(), headers={"User-Agent": UA})
    with opener.open(req, timeout=60) as r:
        return json.load(r)


def live_page(title):
    d = api(action="query", prop="revisions", titles=title, rvprop="content|ids|timestamp|user", rvslots="main")
    p = d["query"]["pages"][0]
    if p.get("missing"):
        return None
    rev = p["revisions"][0]
    return {"text": rev["slots"]["main"]["content"], "revid": rev["revid"],
            "timestamp": rev["timestamp"], "user": rev["user"]}


def login():
    lines = PASSFILE.read_text(encoding="utf-8").splitlines()
    if len(lines) < 2:
        sys.exit(f"{PASSFILE}: expected 'User@botname' on line 1 and the password on line 2")
    name, password = lines[0].strip(), lines[1].strip()
    token = api(action="query", meta="tokens", type="login")["query"]["tokens"]["logintoken"]
    r = api(post={"lgname": name, "lgpassword": password, "lgtoken": token}, action="login")
    if r.get("login", {}).get("result") != "Success":
        sys.exit("Login failed: " + r.get("login", {}).get("reason", r.get("login", {}).get("result", "?")))
    print(f"Logged in as {r['login']['lgusername']}")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("draft")
    ap.add_argument("--title", help="page to write (default: the draft's file name)")
    ap.add_argument("--summary", default="", help="edit summary")
    ap.add_argument("--push", action="store_true", help="actually save the edit")
    ap.add_argument("--base", type=int, help="revision id the dry run showed; refuse if the page moved on")
    a = ap.parse_args()
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")  # the Windows console codepage chokes on − and ×

    draft = Path(a.draft)
    text = draft.read_text(encoding="utf-8")
    title = a.title or draft.stem
    live = live_page(title)

    if live is None:
        print(f"{title}: new page ({len(text)} bytes)")
    else:
        print(f"{title}: live revision {live['revid']} by {live['user']} at {live['timestamp']}")
        diff = list(difflib.unified_diff(live["text"].splitlines(), text.splitlines(),
                                         "live", "draft", lineterm="", n=2))
        if not diff:
            print("No change.")
            return
        print("\n".join(diff))

    if not a.push:
        base = live["revid"] if live else "new"
        print(f"\nDry run. To save: --push --base {base} --summary \"...\"")
        return
    if not a.summary:
        sys.exit("--summary is required with --push")
    if live is not None and a.base != live["revid"]:
        sys.exit(f"Refusing: live revision is {live['revid']}, --base was {a.base}. Re-run the dry run.")

    login()
    csrf = api(action="query", meta="tokens")["query"]["tokens"]["csrftoken"]
    post = {"title": title, "text": text, "summary": a.summary, "token": csrf}
    if live is None:
        post["createonly"] = "1"
    else:
        post.update(nocreate="1", basetimestamp=live["timestamp"])
    r = api(post=post, action="edit")
    e = r.get("edit", {})
    if e.get("result") != "Success":
        sys.exit("Edit failed: " + json.dumps(r.get("error", r)))
    print(f"Saved {title}: revision {e.get('newrevid', '(no change)')}")
    print("https://probablystolen.wiki.gg/wiki/" + urllib.parse.quote(title.replace(" ", "_")))


if __name__ == "__main__":
    main()
