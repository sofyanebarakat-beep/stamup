#!/usr/bin/env python3
"""Builds the Stamup help center ("Centre d'aide") from help/guides/*.html:

- docs/aide/index.html: help center home (search, guides, categories, frequent questions, contact).
- docs/aide/<slug>/index.html: one page per guide (left navigation, table of contents, feedback,
  recommended guides, contact band).

A guide file is named "<order>-<slug>.html". It starts with "key: value" lines (title, seo_title, description,
dek, summary, icon, updated), then a line with "---", then the guide HTML. Each <h2 id="…"> is a section:
it makes the table of contents and an entry in the search. Styles: docs/css/stamup-help.css on top of
docs/css/stamup-blog.css. The footer is the one of the blog (scripts/build-blog.py).

Usage: python3 scripts/build-help.py   (then python3 scripts/seo.py for the sitemap)
"""
import glob, html, importlib.util, json, os, re
from urllib.parse import quote

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DOCS = os.path.join(ROOT, "docs")
HOME = "https://stamup.app"
ORG = "https://stamup.app/#organization"
SUPPORT_EMAIL = "contact@sbmarketing.fr"
CSS_VERSION = "1"

_spec = importlib.util.spec_from_file_location("build_blog", os.path.join(ROOT, "scripts", "build-blog.py"))
blog = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(blog)
esc, french_date = blog.esc, blog.french_date

ICONS = {
    "rocket": '<path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09Z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2Z"/><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/>',
    "calendar": '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M8 2v4M16 2v4M3 10h18M9 16l2 2 4-4"/>',
    "spark": '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9Z"/><path d="M19 15l.7 1.8 1.8.7-1.8.7L19 20l-.7-1.8-1.8-.7 1.8-.7Z"/>',
    "lifebuoy": '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="4"/><path d="m4.93 4.93 4.24 4.24M14.83 14.83l4.24 4.24M14.83 9.17l4.24-4.24M4.93 19.07l4.24-4.24"/>',
    "gift": '<path d="M20 12v9H4v-9M2 7h20v5H2zM12 21V7M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7Zm0 0h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7Z"/>',
    "users": '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
    "shield": '<path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.4 7.5 9.5 4.3-1.1 7.5-4.9 7.5-9.5V6L12 3Z"/><path d="m9 12 2 2 4-4"/>',
    "search": '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
    "mail": '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
    "chat": '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    "menu": '<path d="M4 6h16M4 12h16M4 18h16"/>',
    "up": '<path d="M7 10v11M15 5.9 14 10h5.8a2 2 0 0 1 1.9 2.6l-2.3 7A2 2 0 0 1 17.5 21H7V10l4.3-6.4A1.6 1.6 0 0 1 14.2 4c.6.5.9 1.2.8 1.9Z"/>',
    "down": '<path d="M17 14V3M9 18.1l1 -4.1H4.2a2 2 0 0 1-1.9-2.6l2.3-7A2 2 0 0 1 6.5 3H17v11l-4.3 6.4a1.6 1.6 0 0 1-2.9-.4c-.6-.5-.9-1.2-.8-1.9Z"/>',
}

# Sidebar and home categories: (name, icon, description, [(link text, guide slug, section id)]).
CATEGORIES = [
    ("Carte & récompenses", "gift", "Créer votre carte, choisir la récompense et la remettre à vos clients.",
     [("Créer votre carte", "bien-demarrer", "carte"), ("Remettre une récompense", "utilisation-quotidienne", "recompenses"),
      ("Modifier votre offre", "utilisation-quotidienne", "modifier")]),
    ("Clients & visites", "users", "Valider les visites, garder le lien et faire venir de nouveaux clients.",
     [("Valider les visites", "utilisation-quotidienne", "visites"), ("Notifications push", "aller-plus-loin", "notifications"),
      ("Parrainage", "aller-plus-loin", "parrainage")]),
    ("Compte & sécurité", "shield", "Connexion, protection contre les faux scans et données de vos clients.",
     [("Se connecter", "problemes-frequents", "connexion"), ("Protection anti-fraude", "aller-plus-loin", "anti-fraude"),
      ("Données clients", "problemes-frequents", "donnees")]),
]

# Help center home: frequent questions (also the FAQPage schema).
FAQ = [
    ("Stamup est-il vraiment gratuit ?",
     "Oui. Le pack Stamp à 0 € comprend jusqu’à 50 clients inscrits, la carte de fidélité digitale avec portefeuilles mobiles (mobile wallets) et mise à jour automatique des points et tampons, les notifications liées à la carte, 2 campagnes Wallet par mois, 50 e-mails gratuits par mois et e-mails de bienvenue, 10 crédits chaque mois, le support par e-mail et téléphone, ainsi que le Kit Marketing à imprimer gratuit (QR code, affiche A6, rond Ø 60 mm, sticker 50 × 50 mm, chevalet), sans abonnement, sans engagement et sans carte bancaire. Les packs Bloom et Grow offrent les clients inscrits illimités, Avis Google, Magic Avis et des modules complémentaires en option payante, et le Kit physique (coffret avec 2 tampons NFC, affiche A5, flyer A6, stickers et carte de bienvenue) coûte 40 € TTC + frais de livraison avec Stamp ; un kit est offert avec Bloom et Grow, livraison gratuite en France."),
    ("Mes clients doivent-ils télécharger une application ?",
     "Non. Ils scannent votre QR code avec l’appareil photo de leur téléphone, remplissent un court formulaire et leur carte s’ouvre dans le navigateur."),
    ("Puis-je changer la récompense après avoir imprimé mes affiches ?",
     "Oui. Votre QR code est permanent : il reste identique quand vous modifiez la récompense, le nombre de tampons ou le logo. Les changements s’appliquent tout de suite sur la carte de vos clients."),
    ("Combien de visites un client peut-il faire compter par jour ?",
     "Une seule. Si le client scanne une deuxième fois le même jour, sa carte lui indique que la visite du jour est déjà enregistrée."),
    ("Un client a changé de téléphone : comment retrouver sa carte ?",
     "Sur l’écran d’inscription de votre QR code, il touche « La retrouver » et saisit l’e-mail de son inscription. Il reçoit un code à 6 chiffres qui fait réapparaître sa carte avec tous ses tampons."),
]


def icon(name, size=24):
    return (f'<svg class="sbh-icon" viewBox="0 0 24 24" width="{size}" height="{size}" fill="none" stroke="currentColor" '
            f'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{ICONS[name]}</svg>')


def plain(text):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", text))).strip()


def load_guides():
    guides = []
    for path in sorted(glob.glob(os.path.join(ROOT, "help", "guides", "*.html"))):
        raw = open(path, encoding="utf-8").read()
        head, body = raw.split("\n---\n", 1)
        g = dict(line.split(": ", 1) for line in head.strip().splitlines())
        name = os.path.splitext(os.path.basename(path))[0]
        g["order"], g["slug"] = name.split("-", 1)
        g["url"] = f"/aide/{g['slug']}/"
        g["body"] = body.strip()
        g["minutes"] = max(1, round(len(plain(body).split()) / 220))
        parts = re.split(r'(<h2 id="[^"]+">.*?</h2>)', g["body"])
        g["sections"] = []
        for i in range(1, len(parts), 2):
            sid, title = re.match(r'<h2 id="([^"]+)">(.*?)</h2>', parts[i]).groups()
            g["sections"].append({"id": sid, "title": plain(title), "text": plain(parts[i + 1])})
        guides.append(g)
    return guides


def page_head(title, description, url, schema):
    return f'''<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{esc(title)}</title>
<meta name="description" content="{esc(description)}">
<meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1">
<link rel="canonical" href="{HOME}{url}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Stamup"><meta property="og:locale" content="fr_FR">
<meta property="og:title" content="{esc(title)}"><meta property="og:description" content="{esc(description)}"><meta property="og:url" content="{HOME}{url}">
<meta property="og:image" content="{HOME}/images/stamup-touch-icon.png">
<meta name="twitter:card" content="summary"><meta name="twitter:title" content="{esc(title)}"><meta name="twitter:description" content="{esc(description)}">
<link rel="icon" type="image/png" href="/images/stamup-favicon.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap">
<link rel="stylesheet" href="/css/site-header.css?v=4">
<link rel="stylesheet" href="/carte-fidelite-digitale/css/loyalty-shell.css?v=4">
<link rel="stylesheet" href="/css/stamup-blog.css?v={blog.CSS_VERSION}">
<link rel="stylesheet" href="/css/stamup-help.css?v={CSS_VERSION}">
<script type="application/ld+json">{json.dumps(schema, ensure_ascii=False, separators=(",", ":"))}</script>
</head>
'''


def breadcrumbs(items):
    return {"@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": n, "name": name, "item": HOME + url} for n, (name, url) in enumerate(items, 1)]}


def search_form(field_id):
    return (f'<form class="sbh-search" action="/aide/" method="get" role="search">'
            f'<label class="sbh-sr" for="{field_id}">Rechercher dans le centre d’aide</label>{icon("search", 20)}'
            f'<input id="{field_id}" name="q" type="search" placeholder="Rechercher un article…" autocomplete="off"></form>')


def sidebar(guides, current=None):
    here = ' aria-current="page"'
    guide_links = "".join(
        f'<li><a href="{g["url"]}"{here if g["slug"] == current else ""}>'
        f'<span class="sbh-side__icon">{icon(g["icon"], 18)}</span>{esc(g["title"])}</a></li>' for g in guides)
    cats = "".join(
        f'<div class="sbh-side__cat"><p class="sbh-side__title">{esc(name)}</p><ul>' +
        "".join(f'<li><a href="/aide/{slug}/#{sid}">{esc(text)}</a></li>' for text, slug, sid in links) + '</ul></div>'
        for name, _icon, _desc, links in CATEGORIES)
    return f'''<aside class="sbh-side" aria-label="Centre d’aide">
<button class="sbh-side__toggle" type="button" aria-expanded="false" aria-controls="sbh-side-panel">{icon("menu", 20)}<span>Menu du centre d’aide</span></button>
<div class="sbh-side__panel" id="sbh-side-panel">
{search_form("sbh-side-q")}
<nav aria-label="Guides"><p class="sbh-side__title">Guides</p><ul class="sbh-side__guides">
<li><a href="/aide/"{' aria-current="page"' if current is None else ""}><span class="sbh-side__icon">{icon("lifebuoy", 18)}</span>Centre d’aide</a></li>{guide_links}</ul></nav>
<nav aria-label="Catégories">{cats}</nav>
<div class="sbh-side__help"><p>Une question ?</p><a href="/aide/#contact">Contacter l’équipe <span aria-hidden="true">→</span></a></div>
</div>
</aside>'''


def guide_card(g, cta="Lire le guide"):
    return (f'<a class="sbh-guide" href="{g["url"]}"><span class="sbh-guide__icon">{icon(g["icon"], 26)}</span>'
            f'<span class="sbh-guide__label">Guide {int(g["order"])}</span><h3>{esc(g["title"])}</h3><p>{esc(g["summary"])}</p>'
            f'<span class="sbb-link">{cta} <span aria-hidden="true">→</span></span></a>')


def contact_band(source):
    return f'''<section class="sbb-band sbh-contact" id="contact" aria-labelledby="contact-title"><div><p class="sbb-eyebrow">Support</p><h2 id="contact-title">Vous ne trouvez pas votre réponse ?</h2>
<p>Notre équipe vous aide à configurer votre carte, vos affiches et vos réglages. Écrivez-nous, nous vous répondons par e-mail.</p></div>
<div class="sbb-band__actions"><ul><li>Une équipe basée en France</li><li>Aide à la configuration incluse</li><li>Gratuit, comme votre carte</li></ul>
<div class="sbh-contact__buttons"><a class="sbb-btn sbb-btn--yellow" href="mailto:{SUPPORT_EMAIL}?subject=Aide%20Stamup" data-help-track="email-{source}">{icon("mail", 20)}Écrire au support</a>
<a class="sbb-btn sbh-btn--ghost" href="/loyalty/?lang=fr" data-help-track="login-{source}">Ouvrir mon espace</a></div></div></section>'''


SCRIPT = '''<script>
(function () {
  var toggle = document.querySelector(".sbh-side__toggle"), side = document.querySelector(".sbh-side");
  if (toggle) toggle.addEventListener("click", function () {
    var open = toggle.getAttribute("aria-expanded") !== "true";
    toggle.setAttribute("aria-expanded", String(open)); side.classList.toggle("is-open", open);
  });
  function track(name, params) { if (window.sbLoyaltyTrack) window.sbLoyaltyTrack(name, params || {}); }
  document.addEventListener("click", function (event) {
    var link = event.target.closest("[data-help-track]");
    if (link) track("help_click", { target: link.getAttribute("data-help-track") });
  });
  var feedback = document.querySelector(".sbh-feedback");
  if (feedback) feedback.addEventListener("click", function (event) {
    var button = event.target.closest("button[data-answer]");
    if (!button) return;
    var answer = button.getAttribute("data-answer");
    feedback.setAttribute("data-state", answer);
    track("help_feedback", { guide: feedback.getAttribute("data-guide"), answer: answer });
    feedback.querySelector("[data-thanks-" + answer + "]").focus();
  });
})();
</script>
'''

SEARCH_SCRIPT = '''<script>
(function () {
  var data = JSON.parse(document.getElementById("sbh-index").textContent);
  var input = document.getElementById("sbh-q"), list = document.getElementById("sbh-results"), status = document.getElementById("sbh-status");
  function norm(s) { return s.toLowerCase().normalize("NFD").replace(/[\\u0300-\\u036f]/g, ""); }
  function esc(s) { return s.replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  data.forEach(function (d) { d.n = norm(d.t + " " + d.g + " " + d.x); d.nt = norm(d.t); });
  function excerpt(text, word) {
    var i = norm(text).indexOf(word), start = Math.max(0, i - 50);
    return (start ? "…" : "") + text.slice(start, start + 150) + (start + 150 < text.length ? "…" : "");
  }
  function run() {
    var words = norm(input.value).split(/\\s+/).filter(function (w) { return w.length > 1; });
    if (!words.length) { list.innerHTML = ""; list.hidden = true; status.textContent = ""; return; }
    var hits = data.map(function (d) {
      var score = 0;
      words.forEach(function (w) { if (d.n.indexOf(w) > -1) score += d.nt.indexOf(w) > -1 ? 3 : 1; else score -= 100; });
      return { d: d, score: score };
    }).filter(function (h) { return h.score > 0; }).sort(function (a, b) { return b.score - a.score; }).slice(0, 8);
    list.hidden = false;
    status.textContent = hits.length ? hits.length + (hits.length > 1 ? " résultats" : " résultat") : "Aucun résultat";
    list.innerHTML = hits.length ? hits.map(function (h) {
      return '<li><a href="' + h.d.u + '"><small>' + esc(h.d.g) + '</small><b>' + esc(h.d.t) + '</b><span>' + esc(excerpt(h.d.x, words[0])) + '</span></a></li>';
    }).join("") : '<li class="sbh-results__empty">Aucun article ne correspond. <a href="#contact">Posez votre question à notre équipe</a>.</li>';
  }
  input.addEventListener("input", run);
  var q = new URLSearchParams(location.search).get("q");
  if (q) { input.value = q; run(); }
})();
</script>
'''


def help_home(guides):
    index = [{"t": s["title"], "g": g["title"], "u": f'{g["url"]}#{s["id"]}', "x": s["text"]} for g in guides for s in g["sections"]]
    index += [{"t": q, "g": "Questions fréquentes", "u": "/aide/#faq", "x": a} for q, a in FAQ]
    schema = {"@context": "https://schema.org", "@graph": [
        {"@type": "WebSite", "@id": HOME + "/#website", "url": HOME + "/", "name": "Stamup", "inLanguage": "fr", "publisher": {"@id": ORG}},
        {"@type": "WebPage", "@id": HOME + "/aide/#webpage", "url": HOME + "/aide/", "name": "Centre d’aide Stamup",
         "inLanguage": "fr", "isPartOf": {"@id": HOME + "/#website"},
         "hasPart": [{"@type": "TechArticle", "headline": g["title"], "url": HOME + g["url"]} for g in guides]},
        breadcrumbs([("Accueil", "/"), ("Centre d’aide", "/aide/")]),
        {"@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in FAQ]}]}
    page = page_head("Centre d’aide Stamup : guides carte fidélité digitale",
                     "Guides pratiques Stamup : créez votre carte de fidélité digitale, validez les visites, remettez les récompenses et contactez notre support.",
                     "/aide/", schema)
    def cat_links(links):
        return "".join(f'<li><a href="/aide/{slug}/#{sid}">{esc(text)}</a></li>' for text, slug, sid in links)
    cats = "".join(
        f'<article class="sbh-cat"><span class="sbh-cat__icon">{icon(ic, 28)}</span><div><h3>{esc(name)}</h3><p>{esc(desc)}</p>'
        f'<ul>{cat_links(links)}</ul></div></article>'
        for name, ic, desc, links in CATEGORIES)
    index_json = json.dumps(index, ensure_ascii=False).replace("</", "<\\/")
    faq = "".join(f'<details><summary>{esc(q)}</summary><div><p>{esc(a)}</p></div></details>' for q, a in FAQ)
    page += f'''<body class="sbb sbh">
<main class="sbb-main" id="main-content"><div class="sbb-wrap sbh-shell">
{sidebar(guides)}
<div class="sbh-content">
<nav aria-label="Fil d’Ariane"><ol class="sbb-crumbs"><li><a href="/">Accueil</a></li><li aria-current="page">Centre d’aide</li></ol></nav>
<header class="sbh-hero">
<img class="sbh-hero__mark" src="/images/stamup-brand/icons/butterfly-yellow.svg" alt="" width="56" height="56">
<p class="sbb-eyebrow">Centre d’aide</p>
<h1>Comment pouvons-nous vous aider ?</h1>
<p class="sbh-hero__intro">Guides pas à pas, réponses aux questions fréquentes et contact avec notre équipe : tout pour faire vivre votre carte de fidélité digitale.</p>
<form class="sbh-search sbh-search--hero" action="/aide/" method="get" role="search" onsubmit="return false">
<label class="sbh-sr" for="sbh-q">Rechercher dans le centre d’aide</label>{icon("search", 22)}
<input id="sbh-q" name="q" type="search" placeholder="Ex. : QR code, récompense, notification…" autocomplete="off" aria-describedby="sbh-status" aria-controls="sbh-results">
</form>
<p class="sbh-sr" id="sbh-status" role="status" aria-live="polite"></p>
<ul class="sbh-results" id="sbh-results" hidden></ul>
<p class="sbh-hero__popular"><span>Populaire :</span><a href="/aide/bien-demarrer/#qr-code">Imprimer mon QR code</a><a href="/aide/utilisation-quotidienne/#recompenses">Remettre une récompense</a><a href="/aide/problemes-frequents/#carte-perdue">Carte perdue</a></p>
</header>
<section class="sbh-section" aria-labelledby="guides-title">
<div class="sbb-section-head"><div><h2 id="guides-title">Guides</h2><p class="sbh-section__intro">Le point de départ pour bien utiliser Stamup, de l’inscription aux fonctions avancées.</p></div></div>
<div class="sbh-guides">{"".join(guide_card(g) for g in guides)}</div>
</section>
<section class="sbh-section" aria-labelledby="cats-title">
<div class="sbb-section-head"><div><h2 id="cats-title">Catégories</h2><p class="sbh-section__intro">Allez directement au sujet qui vous intéresse.</p></div></div>
<div class="sbh-cats">{cats}</div>
</section>
<section class="sbh-section" id="faq" aria-labelledby="faq-title">
<div class="sbb-section-head"><h2 id="faq-title">Questions fréquentes</h2><a class="sbb-link" href="/#faq">Toutes les questions <span aria-hidden="true">→</span></a></div>
<div class="sbb-rich sbh-faq">{faq}</div>
</section>
{contact_band("home")}
</div>
</div></main>
<script type="application/json" id="sbh-index">{index_json}</script>
'''
    return page + blog.tail(SCRIPT + SEARCH_SCRIPT)


def guide_page(g, guides):
    n = guides.index(g)
    prev_g, next_g = (guides[n - 1] if n else None), (guides[n + 1] if n + 1 < len(guides) else None)
    recommended = [x for x in guides if x is not g][:4]
    recommended = ([next_g] if next_g else []) + [x for x in recommended if x is not next_g]
    schema = {"@context": "https://schema.org", "@graph": [
        {"@type": "WebSite", "@id": HOME + "/#website", "url": HOME + "/", "name": "Stamup", "inLanguage": "fr", "publisher": {"@id": ORG}},
        {"@type": "TechArticle", "@id": HOME + g["url"] + "#article", "mainEntityOfPage": HOME + g["url"], "headline": g["title"],
         "description": g["description"], "dateModified": g["updated"], "inLanguage": "fr",
         "author": {"@type": "Organization", "name": "Équipe Stamup", "url": HOME + "/"}, "publisher": {"@id": ORG},
         "isPartOf": {"@id": HOME + "/aide/#webpage"}},
        breadcrumbs([("Accueil", "/"), ("Centre d’aide", "/aide/"), (g["title"], g["url"])])]}
    toc = "".join(f'<li><a href="#{s["id"]}">{esc(s["title"])}</a></li>' for s in g["sections"])
    pager = '<nav class="sbh-pager" aria-label="Guides précédent et suivant">' + \
        (f'<a class="sbh-pager__prev" href="{prev_g["url"]}"><small>← Guide précédent</small><b>{esc(prev_g["title"])}</b></a>' if prev_g else '<span></span>') + \
        (f'<a class="sbh-pager__next" href="{next_g["url"]}"><small>Guide suivant →</small><b>{esc(next_g["title"])}</b></a>' if next_g else '<span></span>') + '</nav>'
    page = page_head(g["seo_title"] + " | Stamup", g["description"], g["url"], schema)
    page += f'''<body class="sbb sbh">
<div class="sbb-progress" aria-hidden="true"></div>
<main class="sbb-main" id="main-content"><div class="sbb-wrap sbh-shell">
{sidebar(guides, g["slug"])}
<div class="sbh-content">
<nav aria-label="Fil d’Ariane"><ol class="sbb-crumbs"><li><a href="/">Accueil</a></li><li><a href="/aide/">Centre d’aide</a></li><li aria-current="page">{esc(g["title"])}</li></ol></nav>
<article class="sbh-article">
<header class="sbh-article__head">
<div class="sbb-card__top"><span class="sbb-tag">Guide {int(g["order"])} sur {len(guides)}</span><div class="sbb-meta"><span>Mis à jour le <time datetime="{g["updated"]}">{french_date(g["updated"])}</time></span><span>{g["minutes"]} min de lecture</span></div></div>
<h1>{esc(g["title"])}</h1>
<p class="sbb-dek">{esc(g["dek"])}</p>
</header>
<nav class="sbh-toc" aria-labelledby="toc-title"><h2 id="toc-title">Sommaire</h2><ol>{toc}</ol></nav>
<div class="sbb-rich">
{g["body"]}
</div>
<section class="sbh-feedback" data-guide="{g["slug"]}" aria-labelledby="feedback-title">
<div class="sbh-feedback__ask"><h2 id="feedback-title">Ce guide vous a-t-il aidé ?</h2><div><button type="button" data-answer="yes">{icon("up", 18)}Oui</button><button type="button" data-answer="no">{icon("down", 18)}Non</button></div></div>
<p class="sbh-feedback__thanks" data-thanks-yes tabindex="-1">Merci pour votre retour !</p>
<p class="sbh-feedback__thanks" data-thanks-no tabindex="-1">Merci. Dites-nous ce qui manque : <a href="mailto:{SUPPORT_EMAIL}?subject={quote("Centre d’aide : " + g["title"])}">écrire à l’équipe Stamup</a>.</p>
</section>
{pager}
</article>
<section class="sbh-section sbh-related" aria-labelledby="related-title">
<div class="sbb-section-head"><h2 id="related-title">Guides recommandés</h2><a class="sbb-link" href="/aide/">Centre d’aide <span aria-hidden="true">→</span></a></div>
<div class="sbh-guides sbh-guides--two">{"".join(guide_card(x) for x in recommended[:2])}</div>
</section>
{contact_band(g["slug"])}
</div>
</div></main>
'''
    progress = '''<script>
(function () {
  var bar = document.querySelector(".sbb-progress"), article = document.querySelector(".sbh-article");
  function update() {
    var r = article.getBoundingClientRect(), total = r.height - window.innerHeight;
    bar.style.transform = "scaleX(" + Math.min(1, Math.max(0, -r.top / (total > 0 ? total : 1))) + ")";
  }
  window.addEventListener("scroll", update, { passive: true }); update();
})();
</script>
'''
    return page + blog.tail(SCRIPT + progress)


def main():
    guides = load_guides()
    blog.write(os.path.join(DOCS, "aide", "index.html"), help_home(guides))
    for g in guides:
        blog.write(os.path.join(DOCS, "aide", g["slug"], "index.html"), guide_page(g, guides))


if __name__ == "__main__":
    main()
