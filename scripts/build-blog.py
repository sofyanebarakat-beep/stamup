#!/usr/bin/env python3
"""Builds the Stamup blog from blog/posts/*.html:

- docs/blog/index.html: "Dernières actualités" (featured article, trending list, categories, latest articles).
- docs/blog/<slug>/index.html: one page per article (table of contents, author, related articles, FAQ schema).
- The "Dernières actualités" section of the homepage (docs/index.html, between the blog-news markers).

A post file starts with "key: value" lines (title, seo_title, description, dek, category, date, image, image_alt),
then a line with "---", then the article HTML. Optional: featured: yes (leads among posts of the same day). Headings <h2 id="…"> make the table of contents; <details> blocks
in the "faq" section become the FAQ schema. Newest posts first (by date, then file name).

Usage: python3 scripts/build-blog.py   (then python3 scripts/seo.py for the sitemap)
"""
import glob, html, json, os, re
from datetime import date

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DOCS = os.path.join(ROOT, "docs")
HOME = "https://stamup.app"
ORG = "https://www.sbmarketing.fr/#organization"
AUTHOR = {"name": "Équipe Stamup", "role": "Fidélisation client pour les commerces de proximité",
          "bio": "Stamup est la carte de fidélité digitale gratuite des commerces de proximité. Nous accompagnons chaque jour boulangeries, restaurants, salons et boutiques pour faire revenir leurs clients.",
          "avatar": "/images/stamup-brand/icons/butterfly-yellow.svg"}
MONTHS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"]
CSS_VERSION = "2"


def esc(text):
    return html.escape(text, quote=True)


def french_date(iso):
    d = date.fromisoformat(iso)
    return f"{d.day} {MONTHS[d.month - 1]} {d.year}"


def load_posts():
    posts = []
    for path in glob.glob(os.path.join(ROOT, "blog", "posts", "*.html")):
        raw = open(path, encoding="utf-8").read()
        head, body = raw.split("\n---\n", 1)
        post = dict(line.split(": ", 1) for line in head.strip().splitlines())
        post["slug"] = os.path.splitext(os.path.basename(path))[0]
        post["body"] = body.strip()
        post["url"] = f"/blog/{post['slug']}/"
        words = len(re.sub(r"<[^>]+>", " ", body).split())
        post["minutes"] = max(1, round(words / 220))
        post["toc"] = [(i, re.sub(r"<[^>]+>", "", t)) for i, t in re.findall(r'<h2 id="([^"]+)">(.*?)</h2>', body)]
        post["faq"] = [(re.sub(r"<[^>]+>", "", q), re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", a)).strip())
                       for q, a in re.findall(r"<details><summary>(.*?)</summary><div>(.*?)</div></details>", body, re.S)]
        posts.append(post)
    # Newest first; on the same day, a post marked "featured: yes" leads.
    posts.sort(key=lambda p: (p["date"], p.get("featured") == "yes", p["slug"]), reverse=True)
    return posts


def footer():
    """The stamup.app footer, taken from the pricing page, with links that work from the blog."""
    page = open(os.path.join(DOCS, "tarifs", "index.html"), encoding="utf-8").read()
    start = page.index('<footer class="footer7_component">')
    foot = page[start:page.index("</footer>", start) + len("</footer>")]
    for anchor in ("avantages", "comment-ca-marche", "details", "faq", "commerces"):
        foot = foot.replace(f'href="#{anchor}"', f'href="/#{anchor}"')
    extra = ('' if 'href="/tarifs/">Tarifs</a>' in foot else '<li><a href="/tarifs/">Tarifs</a></li>') + \
            ('' if 'href="/blog/">Blog</a>' in foot else '<li><a href="/blog/">Blog</a></li>')
    foot = foot.replace('<li><a href="/#faq">Questions fréquentes</a></li>', '<li><a href="/#faq">Questions fréquentes</a></li>' + extra, 1)
    foot = re.sub(r'<div class="lc-footer__languages".*?</div>', "", foot, flags=re.S)
    return foot


def head(title, description, url, image, kind, schema):
    return f'''<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{esc(title)}</title>
<meta name="description" content="{esc(description)}">
<meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1">
<link rel="canonical" href="{HOME}{url}">
<meta property="og:type" content="{kind}"><meta property="og:site_name" content="Stamup"><meta property="og:locale" content="fr_FR">
<meta property="og:title" content="{esc(title)}"><meta property="og:description" content="{esc(description)}"><meta property="og:url" content="{HOME}{url}">
<meta property="og:image" content="{HOME}{image}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="{esc(title)}"><meta name="twitter:description" content="{esc(description)}"><meta name="twitter:image" content="{HOME}{image}">
<link rel="alternate" type="application/rss+xml" title="Blog Stamup" href="{HOME}/blog/rss.xml">
<link rel="icon" type="image/png" href="/images/stamup-favicon.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap">
<link rel="stylesheet" href="/css/site-header.css?v=3">
<link rel="stylesheet" href="/carte-fidelite-digitale/css/loyalty-shell.css?v=4">
<link rel="stylesheet" href="/css/stamup-blog.css?v={CSS_VERSION}">
<script type="application/ld+json">{json.dumps(schema, ensure_ascii=False, separators=(",", ":"))}</script>
</head>
'''


def tail(extra_script=""):
    return f'''{footer()}
{extra_script}<script defer src="/js/loyalty-analytics.js?v=2"></script>
<script defer src="/js/site-header.js?v=9"></script>
</body>
</html>
'''


def card(p, heading="h3", lazy=True):
    loading = ' loading="lazy"' if lazy else ""
    return (f'<a class="sbb-card" href="{p["url"]}" data-category="{esc(p["category"])}">'
            f'<div class="sbb-card__img"><img src="{p["image"]}" alt="{esc(p["image_alt"])}" width="640" height="400"{loading}></div>'
            f'<div class="sbb-card__top"><span class="sbb-tag">{esc(p["category"])}</span><div class="sbb-meta"><time datetime="{p["date"]}">{french_date(p["date"])}</time><span>{p["minutes"]} min de lecture</span></div></div>'
            f'<{heading}>{esc(p["title"])}</{heading}><p>{esc(p["description"])}</p></a>')


def blog_index(posts):
    featured, rest = posts[0], posts[1:]
    categories = sorted({p["category"] for p in posts})
    trending = "".join(
        f'<li><a class="sbb-trend" href="{p["url"]}"><div class="sbb-trend__img"><img src="{p["image"]}" alt="" width="96" height="96" loading="lazy"></div>'
        f'<div><h3>{esc(p["title"])}</h3><div class="sbb-meta"><time datetime="{p["date"]}">{french_date(p["date"])}</time><span>{p["minutes"]} min</span></div></div></a></li>'
        for p in posts[:4])
    schema = {"@context": "https://schema.org", "@graph": [
        {"@type": "WebSite", "@id": HOME + "/#website", "url": HOME + "/", "name": "Stamup", "inLanguage": "fr", "publisher": {"@id": ORG}},
        {"@type": "Blog", "@id": HOME + "/blog/#blog", "url": HOME + "/blog/", "name": "Blog Stamup : dernières actualités",
         "description": "Conseils pour fidéliser vos clients : carte de fidélité, récompenses, avis Google et idées par type de commerce.",
         "inLanguage": "fr", "isPartOf": {"@id": HOME + "/#website"}, "publisher": {"@id": ORG},
         "blogPost": [{"@type": "BlogPosting", "headline": p["title"], "url": HOME + p["url"], "datePublished": p["date"], "image": HOME + p["image"]} for p in posts]},
        {"@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "Accueil", "item": HOME + "/"},
            {"@type": "ListItem", "position": 2, "name": "Blog", "item": HOME + "/blog/"}]}]}
    page = head("Blog Stamup : dernières actualités sur la fidélisation client",
                "Conseils concrets pour fidéliser vos clients : carte de fidélité, récompenses, avis Google et idées pour restaurants, boulangeries, salons et boutiques.",
                "/blog/", featured["image"], "website", schema)
    page += f'''<body class="sbb">
<main class="sbb-main" id="main-content">
<section class="sbb-hero"><div class="sbb-wrap">
<nav aria-label="Fil d’Ariane"><ol class="sbb-crumbs"><li><a href="/">Accueil</a></li><li aria-current="page">Blog</li></ol></nav>
<div class="sbb-hero__head"><div><p class="sbb-eyebrow">Blog Stamup</p><h1>Dernières actualités</h1>
<p class="sbb-hero__intro">Des conseils concrets pour faire revenir vos clients : carte de fidélité, récompenses, avis Google et idées adaptées à chaque commerce.</p></div>
<div class="sbb-hero__actions"><a class="sbb-btn" href="/loyalty/?lang=fr&source=blog-header#register">Créer ma carte gratuite</a><a class="sbb-btn sbb-btn--light" href="#articles">Tous les articles</a></div></div>
<div class="sbb-featured">
{card(featured, "h2", lazy=False)}
<aside class="sbb-trending" aria-labelledby="trending-title"><h2 id="trending-title">À lire en ce moment</h2><ol>{trending}</ol>
<div class="sbb-trending__cta"><p>Votre carte de fidélité digitale, gratuite et sans application.</p><a class="sbb-btn sbb-btn--yellow" href="/loyalty/?lang=fr&source=blog-trending#register">Créer ma carte</a></div></aside>
</div></div></section>
<section class="sbb-latest" id="articles"><div class="sbb-wrap">
<div class="sbb-section-head"><h2>Derniers articles</h2><a class="sbb-link" href="/">Découvrir Stamup <span aria-hidden="true">→</span></a></div>
<div class="sbb-cats" role="group" aria-label="Filtrer par catégorie"><button type="button" data-filter="" aria-pressed="true">Tous</button>{"".join(f'<button type="button" data-filter="{esc(c)}" aria-pressed="false">{esc(c)}</button>' for c in categories)}</div>
<div class="sbb-grid">{"".join(card(p) for p in posts)}</div>
<section class="sbb-band" aria-labelledby="band-title"><div><h2 id="band-title">Faites revenir vos clients, dès cette semaine</h2><p>Une carte de fidélité digitale à votre logo, un QR code permanent et un tableau de bord pour suivre vos visites.</p></div>
<div class="sbb-band__actions"><ul><li>Création gratuite, sans engagement</li><li>Aucune application à télécharger</li><li>Configurée par notre équipe</li></ul><a class="sbb-btn sbb-btn--yellow" href="/loyalty/?lang=fr&source=blog-band#register">Créer ma carte gratuite</a></div></section>
</div></section>
</main>
'''
    filter_js = '''<script>
document.querySelectorAll("[data-filter]").forEach(function (button) {
  button.addEventListener("click", function () {
    var value = button.getAttribute("data-filter");
    document.querySelectorAll("[data-filter]").forEach(function (b) { b.setAttribute("aria-pressed", String(b === button)); });
    document.querySelectorAll(".sbb-grid .sbb-card").forEach(function (c) { c.hidden = !!value && c.getAttribute("data-category") !== value; });
  });
});
</script>
'''
    return page + tail(filter_js)


def article(p, posts):
    others = [o for o in posts if o is not p]
    related = sorted(others, key=lambda o: o["category"] != p["category"])[:3]
    toc = "".join(f'<li><a href="#{i}">{esc(t)}</a></li>' for i, t in p["toc"])
    popular = "".join(f'<a class="sbb-mini" href="{o["url"]}"><b>{esc(o["title"])}</b><span>{french_date(o["date"])} · {o["minutes"]} min de lecture</span></a>' for o in others[:3])
    graph = [
        {"@type": "WebSite", "@id": HOME + "/#website", "url": HOME + "/", "name": "Stamup", "inLanguage": "fr", "publisher": {"@id": ORG}},
        {"@type": "BlogPosting", "@id": HOME + p["url"] + "#article", "mainEntityOfPage": HOME + p["url"], "headline": p["title"],
         "description": p["description"], "image": HOME + p["image"], "datePublished": p["date"], "dateModified": p.get("updated", p["date"]),
         "inLanguage": "fr", "articleSection": p["category"], "wordCount": len(re.sub(r"<[^>]+>", " ", p["body"]).split()),
         "author": {"@type": "Organization", "name": AUTHOR["name"], "url": HOME + "/"}, "publisher": {"@id": ORG},
         "isPartOf": {"@id": HOME + "/blog/#blog"}},
        {"@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "Accueil", "item": HOME + "/"},
            {"@type": "ListItem", "position": 2, "name": "Blog", "item": HOME + "/blog/"},
            {"@type": "ListItem", "position": 3, "name": p["title"], "item": HOME + p["url"]}]}]
    if p["faq"]:
        graph.append({"@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in p["faq"]]})
    page = head(p["seo_title"], p["description"], p["url"], p["image"], "article", {"@context": "https://schema.org", "@graph": graph})
    page = page.replace('<link rel="alternate" type="application/rss+xml"',
                        f'<meta property="article:published_time" content="{p["date"]}"><meta property="article:section" content="{esc(p["category"])}">\n<link rel="alternate" type="application/rss+xml"')
    page += f'''<body class="sbb">
<div class="sbb-progress" aria-hidden="true"></div>
<main class="sbb-main" id="main-content"><div class="sbb-wrap">
<nav aria-label="Fil d’Ariane"><ol class="sbb-crumbs"><li><a href="/">Accueil</a></li><li><a href="/blog/">Blog</a></li><li aria-current="page">{esc(p["category"])}</li></ol></nav>
<article>
<div class="sbb-post-top">
<header class="sbb-post-head">
<div class="sbb-card__top"><a class="sbb-tag" href="/blog/#articles">{esc(p["category"])}</a><div class="sbb-meta"><time datetime="{p["date"]}">{french_date(p["date"])}</time><span>{p["minutes"]} min de lecture</span></div></div>
<h1>{esc(p["title"])}</h1>
<p class="sbb-dek">{esc(p["dek"])}</p>
<div class="sbb-byline"><div class="sbb-author"><img src="{AUTHOR["avatar"]}" alt="" width="40" height="40"><span>par <b>{AUTHOR["name"]}</b></span></div></div>
</header>
<aside class="sbb-signup" aria-labelledby="signup-title">
<div class="sbb-signup__logo" data-stamup-animated-logo data-lang="fr"></div>
<h2 id="signup-title">Créez votre compte gratuit</h2>
<p>Votre carte de fidélité digitale prête en quelques minutes : vos clients scannent, vous récompensez.</p>
<ul><li>Gratuit, sans engagement</li><li>Sans application pour vos clients</li><li>QR code et affiches inclus</li></ul>
<a class="sbb-btn" href="/loyalty/?lang=fr&source=blog-hero#register">Créer mon compte <span aria-hidden="true">→</span></a>
<a class="sbb-signup__login" href="/loyalty/?lang=fr">Déjà inscrit ? Se connecter</a>
</aside>
</div>
<figure class="sbb-cover"><img src="{p["image"]}" alt="{esc(p["image_alt"])}" width="640" height="400"></figure>
<div class="sbb-layout">
<div class="sbb-rich">
{p["body"]}
<section class="sbb-author-box" aria-label="À propos de l’auteur"><img src="{AUTHOR["avatar"]}" alt="" width="64" height="64"><div><h2>{AUTHOR["name"]}</h2><small>{AUTHOR["role"]}</small><p>{AUTHOR["bio"]}</p></div></section>
</div>
<aside class="sbb-aside" aria-label="Sur cette page">
<nav class="sbb-box sbb-toc" aria-labelledby="toc-title"><h2 id="toc-title">Sommaire</h2><ol>{toc}</ol></nav>
<div class="sbb-box sbb-box--dark"><h2>Votre carte de fidélité gratuite</h2><p>QR code permanent, sans application. Notre équipe la configure pour vous.</p><a class="sbb-btn sbb-btn--yellow" href="/loyalty/?lang=fr&source=blog-aside#register">Créer ma carte</a></div>
{f'<div class="sbb-box"><h2>Articles populaires</h2>{popular}</div>' if popular else ""}
</aside>
</div>
</article>
{f'<section class="sbb-related" aria-labelledby="related-title"><div class="sbb-section-head"><h2 id="related-title">Articles similaires</h2><a class="sbb-link" href="/blog/">Tous les articles <span aria-hidden="true">→</span></a></div><div class="sbb-grid">{"".join(card(o) for o in related)}</div></section>' if related else ""}
<section class="sbb-band" aria-labelledby="band-title"><div><h2 id="band-title">Prêt à fidéliser vos clients ?</h2><p>Créez votre carte de fidélité digitale gratuite : vos clients scannent un QR code, vous récompensez leurs visites.</p></div>
<div class="sbb-band__actions"><ul><li>Création gratuite, sans engagement</li><li>Aucune application à télécharger</li><li>Configurée par notre équipe</li></ul><a class="sbb-btn sbb-btn--yellow" href="/loyalty/?lang=fr&source=blog-band#register">Créer ma carte gratuite</a></div></section>
</div></main>
'''
    toc_js = '''<script>
(function () {
  var bar = document.querySelector(".sbb-progress"), article = document.querySelector(".sbb-rich");
  var links = Array.prototype.slice.call(document.querySelectorAll(".sbb-toc a"));
  var heads = links.map(function (a) { return document.getElementById(a.getAttribute("href").slice(1)); });
  function update() {
    var r = article.getBoundingClientRect(), total = r.height - window.innerHeight;
    bar.style.transform = "scaleX(" + Math.min(1, Math.max(0, -r.top / (total > 0 ? total : 1))) + ")";
    var current = 0;
    heads.forEach(function (h, i) { if (h && h.getBoundingClientRect().top < 140) current = i; });
    links.forEach(function (a, i) { a.setAttribute("aria-current", String(i === current)); });
  }
  window.addEventListener("scroll", update, { passive: true }); update();
})();
</script>
'''
    logo_js = '<script defer src="/js/gsap.min.js"></script><script defer src="/loyalty/assets/stamup-animated-logo.js?v=2"></script>\n'
    return page + tail(logo_js + toc_js)


def home_section(posts):
    return ('<!-- blog-news:start (built by scripts/build-blog.py) -->\n'
            '<section class="sbb sbb-home-news" aria-labelledby="home-news-title"><div class="sbb-wrap">'
            '<div class="sbb-section-head"><h2 id="home-news-title">Dernières actualités</h2><a class="sbb-link" href="/blog/">Tous les articles <span aria-hidden="true">→</span></a></div>'
            f'<div class="sbb-grid">{"".join(card(p) for p in posts[:3])}</div></div></section>\n'
            '<!-- blog-news:end -->')


def rss(posts):
    items = "".join(f'''
  <item><title>{esc(p["title"])}</title><link>{HOME}{p["url"]}</link><guid>{HOME}{p["url"]}</guid><pubDate>{date.fromisoformat(p["date"]).strftime("%a, %d %b %Y")} 08:00:00 +0000</pubDate><description>{esc(p["description"])}</description></item>''' for p in posts)
    return f'''<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel><title>Blog Stamup</title><link>{HOME}/blog/</link><description>Conseils pour fidéliser vos clients</description><language>fr</language>{items}
</channel></rss>
'''


def write(path, text):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    old = open(path, encoding="utf-8").read() if os.path.exists(path) else None
    if old != text:
        open(path, "w", encoding="utf-8").write(text)
        print("Built", os.path.relpath(path, ROOT))


def main():
    posts = load_posts()
    write(os.path.join(DOCS, "blog", "index.html"), blog_index(posts))
    write(os.path.join(DOCS, "blog", "rss.xml"), rss(posts))
    for p in posts:
        write(os.path.join(DOCS, "blog", p["slug"], "index.html"), article(p, posts))
    # Homepage: news section before the footer, and the blog stylesheet in its <head>.
    home_path = os.path.join(DOCS, "index.html")
    home = open(home_path, encoding="utf-8").read()
    section = home_section(posts)
    if "<!-- blog-news:start" in home:
        home = re.sub(r"<!-- blog-news:start.*?<!-- blog-news:end -->", lambda m: section, home, flags=re.S)
    else:
        home = home.replace('<footer class="footer7_component">', section + '\n<footer class="footer7_component">', 1)
    link = f'<link rel="stylesheet" href="/css/stamup-blog.css?v={CSS_VERSION}">'
    home = re.sub(r'<link rel="stylesheet" href="/css/stamup-blog\.css\?v=\d+">', link, home)
    if link not in home:
        home = home.replace("</head>", link + "\n</head>", 1)
    write(home_path, home)


if __name__ == "__main__":
    main()
