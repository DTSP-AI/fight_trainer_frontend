"""End-to-end smoke for the agent-readable site. Usage: smoke.py <base> [--follow-published]
Checks status/content type of every agent route, that every URL the documents publish
answers 200 (rewritten onto <base> unless --follow-published), JSON-LD parses, nothing private leaks."""
import json, re, sys, urllib.request, urllib.error

base = sys.argv[1].rstrip("/")
follow = "--follow-published" in sys.argv
UA = {"User-Agent": "site-smoke"}
fails = []
last_url = ""

def get(url):
    try:
        r = urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=40)
        global last_url
        last_url = r.url
        return r.status, r.headers.get("content-type", ""), r.read()
    except urllib.error.HTTPError as e:
        return e.code, e.headers.get("content-type", ""), e.read()

def check(cond, msg):
    print(("PASS " if cond else "FAIL ") + msg)
    if not cond:
        fails.append(msg)

status, ctype, body = get(base + "/agent/graph.json")
check(status == 200 and "json" in ctype, f"graph.json 200 json ({status})")
graph = json.loads(body)
origin = next(n for n in graph["nodes"] if n["id"] == "business")["url"].rstrip("/")
promo = next((n for n in graph["nodes"] if n["type"] == "Promotion"), None)
print("     origin:", origin, "| graph version:", graph["version"], "| promotion:", promo and promo["id"])

docs = {"/llms.txt": "text/plain", "/agent/home.md": "text/markdown", "/agent/about.md": "text/markdown",
        "/agent/pricing.md": "text/markdown", "/robots.txt": "text/plain", "/sitemap.xml": "xml"}
if promo:
    docs[promo["markdown_url"].replace(origin, "")] = "text/markdown"
texts = {}
for path, want in docs.items():
    s, c, b = get(base + path)
    check(s == 200 and want in c, f"{path} 200 {want} ({s} {c})")
    texts[path] = b.decode("utf-8", "replace")

for path in ["/agent/promo/no-such-offer.md", "/agent/trainer.md", "/promo/no-such-offer/image"]:
    s, _, _ = get(base + path)
    check(s == 404, f"{path} 404 ({s})")

published = set()
for t in list(texts.values()) + [json.dumps(graph)]:
    published |= set(re.findall(re.escape(origin) + r"[^\s\"')<>\]]*", t))
published = {u.rstrip(".,") for u in published}
for u in sorted(published):
    target = u if follow else base + u[len(origin):]
    s, c, _ = get(target or base + "/")
    check(s == 200, f"published URL answers 200: {u} ({s} {c.split(';')[0]})")

everything = "\n".join(texts.values()) + json.dumps(graph)
check(not re.search(r"[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}", everything), "no UUID in any agent document")
check(not re.search(r"supabase|storage/v1|venmo|zelle", everything, re.I), "no storage URL or payment handle in any agent document")
for area in ["/trainer", "/student", "/dtsp-admin"]:
    check(origin + area not in everything, f"no {area} URL published")
    check(f"Disallow: {area}/" in texts["/robots.txt"], f"robots disallows {area}/")
    s, _, _ = get(base + area)
    check("/auth/login" in last_url, f"{area} without a session lands on the login page ({last_url.replace(base, '')})")

pages = ["/", "/about", "/pricing"] + ([promo["url"].replace(origin, "")] if promo else [])
for path in pages:
    s, c, b = get(base + path)
    html = b.decode("utf-8", "replace")
    check(s == 200, f"page {path} 200")
    check('rel="canonical"' in html and 'property="og:image"' in html, f"page {path} has canonical and og:image")
    blocks = re.findall(r'<script type="application/ld\+json">(.*?)</script>', html, re.S)
    ok = bool(blocks)
    for blk in blocks:
        try:
            json.loads(blk)
        except Exception:
            ok = False
    check(ok, f"page {path} JSON-LD parses ({len(blocks)} block)")
    check("supabase.co/storage" not in html, f"page {path} prints no storage URL")
if promo:
    s, c, b = get(base + promo["url"].replace(origin, ""))
    html = b.decode("utf-8", "replace")
    check('type="email"' in html, "promotion page still renders the checkout form")
    offer = json.loads(re.findall(r'<script type="application/ld\+json">(.*?)</script>', html, re.S)[0])["offers"]
    check(offer["price"] == promo["offer"]["total_price_usd"], f"JSON-LD price equals graph price ({offer['price']})")
print("\nRESULT:", "FAIL" if fails else "PASS", f"({len(fails)} failed)")
sys.exit(1 if fails else 0)
