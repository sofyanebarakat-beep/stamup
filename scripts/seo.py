#!/usr/bin/env python3
"""Search engine files of stamup.app: run after changing a public page.

- docs/sitemap.xml: the indexable pages (no noindex), with their language versions and the date each page
  last changed in git.
- JSON-LD of the public pages: they belong to the Stamup website, and breadcrumbs stay on stamup.app.

Usage: python3 scripts/seo.py
"""
import glob, json, os, re, subprocess

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DOCS = os.path.join(ROOT, "docs")
HOME = "https://stamup.app"
ORGANIZATION = "https://www.sbmarketing.fr/#organization"  # Stamup is published by SB Marketing
# Public pages, in sitemap order. Pages marked noindex are skipped in the sitemap.
PAGES = ["/", "/tarifs/", "/inscription/", "/en/digital-loyalty-card/", "/en/digital-loyalty-card/pricing/",
         "/en/digital-loyalty-card/signup/", "/es/tarjeta-fidelizacion-digital/", "/es/tarjeta-fidelizacion-digital/registro/",
         "/it/carta-fedelta-digitale/", "/it/carta-fedelta-digitale/iscrizione/", "/de/digitale-kundenkarte/",
         "/de/digitale-kundenkarte/anmeldung/"]


def public_pages():
    """The landing pages, the blog and its articles (scripts/build-blog.py), then the help center (scripts/build-help.py)."""
    def section(name):
        subpages = sorted(f"/{name}/" + os.path.basename(os.path.dirname(f)) + "/" for f in glob.glob(os.path.join(DOCS, name, "*", "index.html")))
        return ([f"/{name}/"] if os.path.isfile(page_file(f"/{name}/")) else []) + subpages
    return PAGES + section("blog") + section("aide")


def page_file(p):
    return os.path.join(DOCS, p.strip("/"), "index.html")


def fix_structured_data(html):
    def fix(m):
        data = json.loads(m.group(2))
        graph = data.get("@graph")
        if not isinstance(graph, list):
            return m.group(0)
        out = []
        for node in graph:
            if node.get("@type") == "BreadcrumbList":
                items = [i for i in node.get("itemListElement", []) if str(i.get("item", "")).startswith(HOME)]
                if len(items) < 2:
                    continue
                for n, item in enumerate(items, 1):
                    item["position"] = n
                node["itemListElement"] = items
            if node.get("@type") == "WebPage":
                node["isPartOf"] = {"@id": HOME + "/#website"}
            out.append(node)
        if not any(n.get("@type") == "WebSite" for n in out):
            lang = next((n.get("inLanguage") for n in out if n.get("inLanguage")), "fr")
            out.insert(0, {"@type": "WebSite", "@id": HOME + "/#website", "url": HOME + "/", "name": "Stamup",
                           "inLanguage": lang, "publisher": {"@id": ORGANIZATION}})
        data["@graph"] = out
        return m.group(1) + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + m.group(3)
    return re.sub(r'(<script type="application/ld\+json">)(.*?)(</script>)', fix, html, flags=re.S)


def sitemap():
    rows = []
    for p in public_pages():
        f = page_file(p)
        if not os.path.isfile(f):
            continue
        html = open(f, encoding="utf-8").read()
        robots = re.search(r'<meta name="robots" content="([^"]*)"', html)
        if robots and "noindex" in robots.group(1):
            continue
        day = subprocess.run(["git", "log", "-1", "--format=%cs", "--", f], cwd=ROOT, capture_output=True, text=True).stdout.strip()
        links = "".join(f'\n    <xhtml:link rel="alternate" hreflang="{lang}" href="{href}"/>'
                        for lang, href in re.findall(r'<link rel="alternate" hreflang="([^"]+)" href="([^"]+)">', html))
        rows.append(f"  <url>\n    <loc>{HOME}{p}</loc>" + (f"\n    <lastmod>{day}</lastmod>" if day else "") + links + "\n  </url>\n")
    return ('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" '
            'xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' + "".join(rows) + "</urlset>\n")


def main():
    for p in public_pages():
        f = page_file(p)
        if os.path.isfile(f):
            html = open(f, encoding="utf-8").read()
            new = fix_structured_data(html)
            if new != html:
                open(f, "w", encoding="utf-8").write(new)
                print("Structured data updated:", p)
    path = os.path.join(DOCS, "sitemap.xml")
    new = sitemap()
    if open(path, encoding="utf-8").read() != new:
        open(path, "w", encoding="utf-8").write(new)
        print("Sitemap updated")
    print("SEO files up to date")


if __name__ == "__main__":
    main()
