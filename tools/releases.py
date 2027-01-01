#!/usr/bin/env python3
"""Refresh releases.json, the copy of the release list the page shows before (or without) GitHub.
The page checks GitHub itself for anything newer, so this only needs a run now and then.
Needs the gh command, signed in."""
import json, pathlib, subprocess, sys, datetime
USER = "techytj"
def gh(path): return json.loads(subprocess.run(["gh", "api", path], check=True, capture_output=True, text=True).stdout)
def slim(rels):
    out = []
    for r in rels:
        if r["draft"]: continue
        # one whose installers are still being built doesn't count yet
        full = (not r["prerelease"] and not any("assets" in x for x in out)
                and any(a["name"].lower().endswith((".exe", ".dmg", ".apk", ".deb", ".rpm", ".appimage")) for a in r["assets"]))
        e = {"name": r["name"], "tag": r["tag_name"], "url": r["html_url"], "date": r["published_at"], "pre": r["prerelease"]}
        if full: e.update(body=r["body"], assets=[{"name": a["name"], "url": a["browser_download_url"], "size": a["size"]} for a in r["assets"]])
        out.append(e)
    return out
now = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
repos = {}
for r in gh(f"/users/{USER}/repos?per_page=100&type=owner&sort=pushed"):
    if r["fork"] or r["archived"] or r["private"]: continue
    rels = slim(gh(f"/repos/{USER}/{r['name']}/releases?per_page=20"))
    if rels: repos[r["name"]] = {"about": r["description"], "topics": r["topics"], "releases": rels}
out = pathlib.Path(__file__).resolve().parent.parent / "releases.json"
out.write_text(json.dumps({"checked": now, "repos": repos}, ensure_ascii=False, separators=(",", ":")) + "\n")
print(out, len(repos), "projects", out.stat().st_size // 1024, "KB")
# the project pages show the same versions and files
subprocess.run([sys.executable, str(pathlib.Path(__file__).with_name("pages.py"))], check=True)
