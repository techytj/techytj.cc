#!/usr/bin/env python3
"""Write the project pages (games/*/, apps/*/), the cards inside index.html, sitemap.xml, robots.txt and 404.html.

The list of projects is LIST in site.js, the words are tools/pages.json, versions and files are releases.json.
Run it after changing any of those (tools/releases.py runs it for you). Needs node, only to read LIST.
Pages also refresh their version and files from GitHub in the visitor's browser, so a late run does no harm."""
import datetime, hashlib, html, json, pathlib, re, subprocess
R = pathlib.Path(__file__).resolve().parent.parent
SITE = "https://techytj.cc"
e = lambda s: html.escape(str(s), quote=True)
js = (R / "site.js").read_text()
LIST = json.loads(subprocess.run(["node", "-e", "const s=require('fs').readFileSync(0,'utf8');console.log(JSON.stringify(eval(s.match(/var LIST=(\\[[\\s\\S]*?\\n\\]);/)[1])))"],
                                 input=js, check=True, capture_output=True, text=True).stdout)
WORDS = json.loads((R / "tools/pages.json").read_text())
RELS = json.loads((R / "releases.json").read_text())["repos"]
V = {n: hashlib.sha256((R / n).read_bytes()).hexdigest()[:8] for n in ("site.css", "site.js")}
LABEL = {"macOS": "Mac"}
ORDER = ["Windows", "macOS", "Linux", "Android", "Android TV"]

def kind(n, p):
    n = n.lower()
    tv = p.get("tv") or re.search(r"android-?tv", n)
    for rx, os, t, r in ((r"\.(exe|msi)$", "Windows", "Windows installer", 1), (r"win.*\.zip$", "Windows", "Windows, no install (.zip)", 2),
                         (r"\.dmg$", "macOS", "Mac", 1), (r"\.apk$", "Android TV" if tv else "Android", "Android TV" if tv else "Android phone or tablet", 1),
                         (r"\.appimage$", "Linux", "Any Linux (AppImage)", 1), (r"\.deb$", "Linux", "Debian, Ubuntu, Mint", 2), (r"\.rpm$", "Linux", "Fedora", 3),
                         (r"\.pkg\.tar\.(zst|xz)$", "Linux", "Arch", 4), (r"linux.*\.(tar\.gz|tgz|tar\.xz)$", "Linux", "Any Linux (.tar.gz)", 5)):
        if re.search(rx, n): return os, t, r
def latest(p): return next((r for r in RELS.get(p["repo"], {}).get("releases", []) if "assets" in r), None)
def files(p):
    l = latest(p)
    out = [(k, a) for a in (l["assets"] if l else []) if (k := kind(a["name"], p))]
    return sorted(out, key=lambda x: (ORDER.index(x[0][0]), x[0][2]))
def plats(p):
    have = {k[0] for k, _ in files(p)}
    return [o for o in ORDER if o in have] or p["on"]
def size(b): return f"{b/1024:.0f} KB" if b < 1 << 20 else f"{b/(1<<20):.1f} MB" if b < 100 << 20 else f"{b/(1<<20):.0f} MB" if b < 1 << 30 else f"{b/(1<<30):.1f} GB"
def day(d): t = datetime.date.fromisoformat(d[:10]); return f"{t:%b} {t.day}, {t.year}"
def shot(p, n, sizes, alt, lazy):
    b = f"/img/{p['id']}-{n}"
    return f'<img src="{b}-640.webp" srcset="{b}-640.webp 640w, {b}-1280.webp 1280w" sizes="{sizes}" width="1280" height="720" alt="{e(alt)}"{" loading=\"lazy\"" if lazy else ""}>'
def platline(p): return '<div class="plats"><span class="sr">For </span>' + "".join(f"<span>{LABEL.get(o, o)}</span>" for o in plats(p)) + "</div>"
def ld(d): return '<script type="application/ld+json">' + json.dumps(d, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/") + "</script>"
ME = {"@type": "Organization", "@id": SITE + "/#techytj", "name": "TechyTJ", "url": SITE + "/", "logo": SITE + "/img/logo-512.png", "sameAs": ["https://github.com/techytj"]}

def app_ld(p):
    l, w = latest(p), WORDS[p["id"]]
    oss = [LABEL.get(o, o) for o in plats(p)] + (["Web browser"] if p.get("play") else [])
    d = {"@type": "SoftwareApplication" if p.get("app") else ["VideoGame", "SoftwareApplication"], "@id": SITE + p["page"] + "#app", "name": p["name"], "url": SITE + p["page"],
         "description": w["desc"], "image": f"{SITE}/img/og-{p['id']}.jpg", "operatingSystem": ", ".join(oss),
         "applicationCategory": ("SecurityApplication" if p["id"] == "whosees" else "UtilitiesApplication") if p.get("app") else "GameApplication",
         "isAccessibleForFree": True, "offers": {"@type": "Offer", "price": "0", "priceCurrency": "USD"}, "author": {"@id": ME["@id"]}, "publisher": {"@id": ME["@id"]}}
    if not p.get("app"): d["gamePlatform"] = oss
    if l: d.update(softwareVersion=l["tag"].lstrip("v"), dateModified=l["date"][:10], downloadUrl=SITE + p["page"] + "#downloads")
    if p["shots"]: d["screenshot"] = [f"{SITE}/img/{p['id']}-{n}-1280.webp" for n in range(1, p["shots"] + 1)]
    return d

def head(title, desc, path, og, extra="", index=True):
    u = SITE + path
    return f'''<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
''' + (f'''<link rel="canonical" href="{u}">
<meta name="robots" content="index, follow, max-image-preview:large">
<meta property="og:type" content="website">
<meta property="og:site_name" content="TechyTJ">
<meta property="og:title" content="{e(title)}">
<meta property="og:description" content="{e(desc)}">
<meta property="og:url" content="{u}">
<meta property="og:image" content="{SITE}/img/og-{og}.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
''' if index else '<meta name="robots" content="noindex">\n') + extra

index = (R / "index.html").read_text()
SHELL_HEAD = re.search(r"<!-- same on every page -->\n(.*?)<!-- /same -->\n", index, re.S).group(1)
HEADER = re.search(r'<header class="site">.*?</header>', index, re.S).group(0).replace('href="#', 'href="/#').replace('class="logo" href="/#play"', 'class="logo" href="/"').replace(' aria-current="true"', "")
FOOTER = re.search(r"<footer>.*?</footer>", index, re.S).group(0)
def ver(s): return re.sub(r"/(site\.(?:css|js))(?:\?v=\w+)?", lambda m: f"/{m[1]}?v={V[m[1]]}", s)
def page(path, title, desc, og, body, pid="", lds=None, index=True):
    f = R / path.strip("/") / "index.html" if index else R / path.strip("/")
    f.parent.mkdir(parents=True, exist_ok=True)
    out = ver(f'''<!DOCTYPE html>
<html lang="en"{f' data-page="{pid}"' if pid else ""}>
<!-- written by tools/pages.py: change tools/pages.json instead -->
<head>
{head(title, desc, path, og, ld({"@context": "https://schema.org", "@graph": lds}) + chr(10) if lds else "", index)}{SHELL_HEAD}</head>
<body>
<a class="skip" href="#main">Skip to the page</a>
{HEADER}
<main id="main">
{body}</main>

{FOOTER}
<dialog id="dlg" aria-labelledby="dlg-h"></dialog>
<div id="after-slot" aria-live="polite"></div>
{'<script src="/site.js"></script>' if pid else '<script>document.getElementById("yr").textContent=new Date().getFullYear();document.getElementById("theme-btn").remove();</script>'}
</body>
</html>
''')
    f.write_text(out)

def lay(name, rects):
    return f'<figure><svg viewBox="0 0 160 100" role="img" aria-label="{name} layout">' + "".join(f'<rect{" class=\"f\"" if i == 0 else ""} x="{x}" y="{y}" width="{w}" height="{h}" rx="5"/>' for i, (x, y, w, h) in enumerate(rects)) + f"</svg><figcaption>{name}</figcaption></figure>"
LAYOUTS = '<div class="lay">' + lay("Binary Tree", [(8, 8, 69, 84), (83, 8, 69, 39), (83, 53, 31, 39), (120, 53, 32, 39)]) + lay("Columns", [(8, 8, 44, 84), (58, 8, 44, 84), (108, 8, 44, 84)]) + \
    lay("Three Column", [(46, 8, 68, 84), (8, 8, 32, 39), (8, 53, 32, 39), (120, 8, 32, 39), (120, 53, 32, 39)]) + lay("Quarter", [(8, 8, 69, 39), (83, 8, 69, 39), (8, 53, 69, 39), (83, 53, 69, 39)]) + "</div>\n"

for p in LIST:
    w, l, name = WORDS[p["id"]], latest(p), e(p["name"])
    group = "Apps" if p.get("app") else "Games"
    b = f'<div class="wrap p-top">\n<nav class="crumb" aria-label="Where you are"><a href="/">TechyTJ</a><span aria-hidden="true">›</span><a href="/#{group.lower()}">{group}</a><span aria-hidden="true">›</span><span aria-current="page">{name}</span></nav>\n' \
        f'<div class="p-head"><img src="{p["icon"]}" alt="" width="96" height="96"><div><h1>{name}</h1></div><p>{e(w["head"])}</p></div>\n{platline(p)}\n<div class="p-go" id="p-go">'
    if p.get("play"): b += f'<a class="btn btn-main" href="{p["play"]}">Play now</a><a class="btn btn-line" href="/#webapps">Put it on my phone or tablet</a>'
    b += f'<a class="btn {"btn-line" if p.get("play") else "btn-main"}" href="#downloads">See the downloads</a></div>\n<p class="p-note" id="p-note"></p>\n'
    if p["shots"]:
        b += f'<div class="p-shots n{p["shots"]}">' + "".join(f"<figure>{shot(p, n, '(max-width:760px) 100vw, 860px' if p['shots'] != 2 and n == 1 else '(max-width:760px) 100vw, 553px', p['name'] + ': ' + w['alt'][n-1], n > 1)}<figcaption>{e(w['alt'][n-1])}</figcaption></figure>" for n in range(1, p["shots"] + 1)) + "</div>\n"
    if p["id"] == "lattice": b += LAYOUTS
    b += "</div>\n"
    b += f'<section class="block"><div class="wrap"><h2 class="sec-h">About {name}</h2><div class="p-words">' + "".join(f"<p>{e(x)}</p>" for x in w["about"]) + "</div>\n"
    b += '<ul class="feats">' + "".join(f"<li><h3>{e(h)}</h3><p>{e(t)}</p></li>" for h, t in w["feats"]) + "</ul></div></section>\n"
    if "keys" in w:
        k = w["keys"]
        b += f'<section class="block"><div class="wrap"><h2 class="sec-h">{"Shortcuts" if p.get("app") else "Controls"}</h2>\n<table class="keys"><thead><tr>' + "".join(f'<th scope="col">{e(c)}</th>' for c in k["cols"]) + "</tr></thead><tbody>" + \
             "".join(f'<tr><th scope="row">{e(r[0])}</th>' + "".join(f"<td>{e(c)}</td>" for c in r[1:]) + "</tr>" for r in k["rows"]) + "</tbody></table></div></section>\n"
    b += f'<section class="block" id="downloads"><div class="wrap"><h2 class="sec-h">Download {name}</h2><p class="sec-p" id="p-ver">{"Version " + e(l["tag"].lstrip("v")) + ", " + day(l["date"]) if l else ""}</p>\n<ul class="files p-files" id="p-files">'
    b += "".join(f'<li><a href="{e(a["url"])}"><b>{e(k[1])}</b><em>{size(a["size"])}</em></a></li>' for k, a in files(p)) or f'<li><a href="https://github.com/techytj/{p["repo"]}/releases/latest"><b>See the files on GitHub</b></a></li>'
    b += '</ul>\n<div class="p-under"><a href="/#install">How to install it</a>' + (f'<a href="{p["site"]}" rel="noopener">Visit {p["site"].split("//")[1]}</a>' if p.get("site") else "") + \
         f'<a href="https://github.com/techytj/{p["repo"]}/releases" rel="noopener">What’s new and earlier versions</a><a href="https://github.com/techytj/{p["repo"]}" rel="noopener">Source code</a></div></div></section>\n'
    b += '<section class="block"><div class="wrap"><h2 class="sec-h">Good to know</h2><div class="faq">' + "".join(f"<div><h3>{e(q)}</h3><p>{e(a)}</p></div>" for q, a in w["faq"]) + "</div></div></section>\n"
    b += '<section class="block p-end"><div class="wrap"><h2 class="sec-h">More from TechyTJ</h2><div class="others">' + "".join(f'<a href="{o["page"]}"><img src="{o["icon"]}" alt="" width="46" height="46" loading="lazy">{e(o["name"])}</a>' for o in LIST if o is not p) + "</div></div></section>\n"
    crumbs = {"@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "TechyTJ", "item": SITE + "/"}, {"@type": "ListItem", "position": 2, "name": p["name"], "item": SITE + p["page"]}]}
    page(p["page"], w["title"], w["desc"], p["id"], b, p["id"], [app_ld(p), crumbs, ME])

page("/404.html", "Page not found | TechyTJ", "That page isn’t here.", "", '<div class="wrap" style="padding-block:90px 120px"><h1 class="sec-h">That page isn’t here</h1><p class="sec-p">It may have moved. Everything is on the front page.</p><div class="p-go"><a class="btn btn-main" href="/">Go to the front page</a></div></div>\n', index=False)

# the front page: the same cards its script draws, already in the page
def card_go(p): return f'<div class="go"><a class="btn btn-line" href="{p["page"]}">Details and downloads<span class="sr">: {e(p["name"])}</span></a></div>'
S = "(max-width:760px) 100vw, 560px"
cards = {
 "tiles": "".join(f'<article class="tile"><a class="pic" href="{p["play"]}" tabindex="-1" aria-hidden="true">{shot(p, 1, S, "", False)}</a><div class="tile-in"><h2><a href="{p["page"]}">{e(p["name"])}</a></h2><p>{e(p["line"])}</p><div class="tile-go"><a class="btn btn-main" href="{p["play"]}">Play now<span class="sr">: {e(p["name"])}</span></a><a class="btn btn-line" href="#webapps">Put it on my phone or tablet</a></div><a class="tile-more" href="{p["page"]}">Details and computer downloads</a></div></article>' for p in LIST if p.get("play")),
 "g-games": "".join(f'<article class="game"><a class="pic" href="{p["page"]}" tabindex="-1" aria-hidden="true">{shot(p, 1, S, "", True)}</a><div class="game-in"><h4><a href="{p["page"]}">{e(p["name"])}</a></h4><p>{e(p["line"])}</p>{platline(p)}{card_go(p)}</div></article>' for p in LIST if not p.get("play") and not p.get("app")),
 "g-apps": "".join(f'<article class="app"><img src="{p["icon"]}" alt="" width="68" height="68"><div><h4><a href="{p["page"]}">{e(p["name"])}</a></h4><p>{e(p["line"])}</p>{platline(p)}</div>{card_go(p)}</article>' for p in LIST if p.get("app")),
}
for i, h in cards.items():
    index, n = re.subn(rf'(id="{i}">)(?:<!--c-->.*?<!--/c-->)?(</div>)', lambda m: f"{m[1]}<!--c-->{h}<!--/c-->{m[2]}", index, flags=re.S)
    assert n == 1, i
ttl, dsc = "TechyTJ: Free Games and Apps, No Ads, No Account", "Free games and apps by TechyTJ. Play solitaire and word search in your browser, or download more for Windows, Mac, Linux and Android. No ads, no account."
graph = [{"@type": "WebSite", "@id": SITE + "/#site", "url": SITE + "/", "name": "TechyTJ", "description": dsc, "inLanguage": "en", "publisher": {"@id": ME["@id"]}}, ME,
         {"@type": "ItemList", "name": "Free games and apps", "itemListElement": [{"@type": "ListItem", "position": n, "name": p["name"], "url": SITE + p["page"]} for n, p in enumerate(LIST, 1)]}]
index, n = re.subn(r"<head>\n.*?(<!-- same on every page -->)", lambda m: "<head>\n" + head(ttl, dsc, "/", "home", ld({"@context": "https://schema.org", "@graph": graph}) + "\n") + m[1], index, flags=re.S)
assert n == 1
(R / "index.html").write_text(ver(index))

# a page keeps its date in the site map until its contents change
sm = R / "sitemap.xml"
old = dict(re.findall(r"<loc>(.*?)</loc><lastmod>(.*?)</lastmod>", sm.read_text())) if sm.exists() else {}
def changed(path):
    f = R / path.strip("/") / "index.html"
    was = subprocess.run(["git", "-C", str(R), "show", f"HEAD:{f.relative_to(R)}"], capture_output=True).stdout
    strip = lambda b: re.sub(rb"\?v=\w+", b"", b)
    return strip(was) != strip(f.read_bytes())
today = datetime.date.today().isoformat()
urls = ["/"] + [p["play"] for p in LIST if p.get("play")] + [p["page"] for p in LIST]
sm.write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
              "".join(f"<url><loc>{SITE}{u}</loc><lastmod>{today if changed(u) or SITE + u not in old else old[SITE + u]}</lastmod></url>\n" for u in urls) + "</urlset>\n")
(R / "robots.txt").write_text(f"User-agent: *\nAllow: /\n\nSitemap: {SITE}/sitemap.xml\n")
print(len(LIST), "project pages,", len(urls), "addresses in the site map")
