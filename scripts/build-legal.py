#!/usr/bin/env python3
"""Builds the legal pages of stamup.app and its "page not found" page:

- docs/mentions-legales/index.html and docs/en/legal-notice/index.html: who publishes and hosts the site.
- docs/confidentialite/index.html and docs/en/privacy/index.html: privacy policy (merchants, loyalty card
  customers, cookies, processors, rights). Anchors used elsewhere: #carte-fidelite / #loyalty-card (card page),
  #cookies (cookie banner, footers), #droits / #rights, #google-business (Google's review of the app).
- docs/privacy-policy/index.html: the English privacy policy again, at the address given to the app stores
  (canonical: /en/privacy/, so it is not in the sitemap).
- docs/404.html: GitHub Pages serves it for any unknown address (status 404). It still opens short card links
  (/carte/<shop>) and sends the old SB Marketing legal addresses to these pages.

Layout and footer come from the blog (scripts/build-blog.py). Edit the texts below, then run:
python3 scripts/build-legal.py && python3 scripts/seo.py
"""
import importlib.util, json, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DOCS = os.path.join(ROOT, "docs")
_spec = importlib.util.spec_from_file_location("build_blog", os.path.join(ROOT, "scripts", "build-blog.py"))
blog = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(blog)
esc, HOME, ORG = blog.esc, blog.HOME, blog.ORG

UPDATED = {"fr": "21 décembre 2026", "en": "21 December 2026"}
UPDATED_ISO = "2026-12-21"
EMAIL = "contact@sbmarketing.fr"
COMPANY = "SB MARKETING SOLUTIONS LTD"
COMPANY_NO = "17600677"

URLS = {"fr": {"notice": "/mentions-legales/", "privacy": "/confidentialite/", "home": "/"},
        "en": {"notice": "/en/legal-notice/", "privacy": "/en/privacy/", "home": "/en/digital-loyalty-card/"}}


def footer(lang):
    """The stamup.app footer of that language, with links that work from any page."""
    if lang == "fr":
        return blog.footer()
    page = open(os.path.join(DOCS, "en", "digital-loyalty-card", "pricing", "index.html"), encoding="utf-8").read()
    start = page.index('<footer class="footer7_component">')
    foot = page[start:page.index("</footer>", start) + len("</footer>")]
    foot = re.sub(r'href="#([a-z-]+)"', r'href="/en/digital-loyalty-card/#\1"', foot)
    foot = re.sub(r'<div class="lc-footer__languages".*?</div>', "", foot, flags=re.S)
    return foot


# ---------------------------------------------------------------- texts

NOTICE = {
    "fr": {
        "title": "Mentions légales | Stamup",
        "h1": "Mentions légales",
        "dek": "Qui édite et héberge stamup.app, et comment nous joindre.",
        "description": "Mentions légales de Stamup, la carte de fidélité digitale gratuite : éditeur, contact, hébergement et propriété intellectuelle.",
        "crumb": "Mentions légales",
        "sections": [
            ("editeur", "Éditeur du site", f"""<p>Le site <b>stamup.app</b> et l’application Stamup sont édités par <b>{COMPANY}</b>, société immatriculée en Angleterre et au pays de Galles sous le numéro <b>{COMPANY_NO}</b>, qui exerce sous les marques Stamup et Sb Marketing.</p>
<ul><li>Bureaux : Londres, Royaume-Uni · Côte d’Azur (Nice, Alpes-Maritimes), France</li><li>E-mail : <a href="mailto:{EMAIL}">{EMAIL}</a></li><li>Directeur de la publication : le représentant légal de {COMPANY}</li></ul>"""),
            ("hebergement", "Hébergement", """<p>Le site est hébergé par <b>GitHub, Inc.</b> (GitHub Pages), 88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, États-Unis – <a href="https://github.com" rel="noopener">github.com</a>.</p>
<p>Les données des comptes et des cartes de fidélité sont hébergées par <b>Supabase</b> dans l’Union européenne (Irlande) – <a href="https://supabase.com" rel="noopener">supabase.com</a>.</p>"""),
            ("propriete", "Propriété intellectuelle", """<p>La marque Stamup, son logo, les textes, illustrations et le code du site sont protégés. Toute reproduction sans autorisation écrite est interdite.</p>
<p>Les logos de commerces et de marques affichés sur le site sont des exemples de secteurs : ils appartiennent à leurs propriétaires et n’indiquent pas une relation commerciale.</p>"""),
            ("donnees", "Données personnelles", """<p>La manière dont nous utilisons vos données, les cookies et vos droits sont décrits dans notre <a href="/confidentialite/">politique de confidentialité</a>.</p>"""),
            ("contact", "Nous contacter", f"""<p>Pour toute question sur le site ou le service : <a href="mailto:{EMAIL}">{EMAIL}</a>.</p>"""),
        ],
    },
    "en": {
        "title": "Legal Notice | Stamup",
        "h1": "Legal notice",
        "dek": "Who publishes and hosts stamup.app, and how to reach us.",
        "description": "Legal notice of Stamup, the free digital loyalty card: publisher, contact, hosting and intellectual property.",
        "crumb": "Legal notice",
        "sections": [
            ("publisher", "Publisher", f"""<p>The <b>stamup.app</b> website and the Stamup app are published by <b>{COMPANY}</b>, a company registered in England and Wales under number <b>{COMPANY_NO}</b>, trading as Stamup and Sb Marketing.</p>
<ul><li>Offices: London, United Kingdom · Côte d’Azur (Nice), France</li><li>Email: <a href="mailto:{EMAIL}">{EMAIL}</a></li><li>Publication director: the legal representative of {COMPANY}</li></ul>"""),
            ("hosting", "Hosting", """<p>The website is hosted by <b>GitHub, Inc.</b> (GitHub Pages), 88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, United States – <a href="https://github.com" rel="noopener">github.com</a>.</p>
<p>Account and loyalty card data is hosted by <b>Supabase</b> in the European Union (Ireland) – <a href="https://supabase.com" rel="noopener">supabase.com</a>.</p>"""),
            ("intellectual-property", "Intellectual property", """<p>The Stamup brand, its logo, the texts, illustrations and code of the website are protected. Any reproduction without written permission is prohibited.</p>
<p>Business and brand logos shown on the website are examples of sectors: they belong to their owners and do not imply a customer relationship.</p>"""),
            ("personal-data", "Personal data", """<p>How we use your data, cookies and your rights are described in our <a href="/en/privacy/">privacy policy</a>.</p>"""),
            ("contact", "Contact us", f"""<p>For any question about the website or the service: <a href="mailto:{EMAIL}">{EMAIL}</a>.</p>"""),
        ],
    },
}

PRIVACY = {
    "fr": {
        "title": "Politique de confidentialité | Stamup",
        "h1": "Politique de confidentialité",
        "dek": "Quelles données Stamup utilise, pourquoi, combien de temps, et comment exercer vos droits.",
        "description": "Politique de confidentialité de Stamup : données des commerçants et des clients de la carte de fidélité, cookies, sous-traitants, conservation et droits RGPD.",
        "crumb": "Confidentialité",
        "sections": [
            ("responsable", "Responsable du traitement", f"""<p>Stamup est un service de <b>{COMPANY}</b> (société immatriculée en Angleterre et au pays de Galles, n° {COMPANY_NO}), joignable à <a href="mailto:{EMAIL}">{EMAIL}</a>. Voir aussi les <a href="/mentions-legales/">mentions légales</a>.</p>
<p>Nous ne vendons jamais vos données et ne les utilisons pas pour de la publicité.</p>"""),
            ("commercants", "Commerçants : votre compte Stamup", """<p>Quand vous inscrivez votre commerce, nous utilisons :</p>
<ul><li>le nom de votre commerce, votre adresse e-mail, votre numéro de téléphone et votre ville ;</li><li>votre mot de passe, enregistré chiffré : personne ne peut le lire ;</li><li>les réglages de votre carte (récompense, nombre de visites, logo, couleurs) et l’historique d’utilisation ;</li><li>les demandes et messages que vous nous envoyez, avec leurs fichiers joints.</li></ul>
<p>Ces données servent à créer et faire fonctionner votre compte, vous contacter au sujet du service et vous aider. <b>Base légale :</b> exécution du contrat.</p>"""),
            ("application", "L’application Stamup pour les commerçants", """<p>L’application Android et iOS donne accès au même compte que le site et utilise les mêmes données. Elle peut aussi demander :</p>
<ul><li><b>Les notifications</b> : si vous les acceptez, nous enregistrons l’identifiant technique de votre appareil et son système (Android ou iOS) pour vous prévenir d’une visite à valider ou d’une récompense débloquée ;</li><li><b>La position</b> : uniquement quand vous touchez le bouton prévu, pour trouver votre ville à l’inscription ou enregistrer l’emplacement de votre commerce. Cette position est conservée avec votre compte. L’application ne suit jamais votre position en arrière-plan.</li></ul>
<p>Vous pouvez refuser ou retirer ces autorisations dans les réglages de votre téléphone : le reste de l’application continue de fonctionner. L’application ne contient aucune publicité. <b>Base légale :</b> consentement.</p>"""),
            ("appareil", "Identifiants de l’appareil, caméra, QR code et NFC", """<p>Si vous activez les notifications, Stamup conserve le jeton technique fourni par le service de notification du téléphone et le type de système, uniquement pour acheminer les alertes du compte.</p><p>L’application commerçant ne demande pas l’accès à la caméra et ne lit pas de données NFC. Elle génère et affiche les QR codes du programme ; les clients les scannent avec leur propre téléphone. Le kit physique NFC ouvre un lien vers la carte et ne donne pas à Stamup accès au contenu du téléphone.</p><p>Stamup n’intègre pas de SDK publicitaire, de mesure d’audience ou de rapport de plantage. Les services techniques peuvent néanmoins traiter l’adresse IP, le type d’appareil et les informations nécessaires à la livraison et à la sécurité.</p>"""),
            ("google-business", "Commerçants : votre fiche Google", """<p>Cette partie concerne les commerçants qui utilisent le module Avis Google et choisissent de relier leur fiche d’établissement (Google Business Profile). La connexion est facultative et se fait sur la page de Google : nous ne voyons jamais votre mot de passe Google.</p>
<p>Deux possibilités : vous reliez votre propre compte Google, ou vous nous confiez la gestion de votre fiche. Dans ce cas, vous ajoutez le compte Google de Stamup comme administrateur de la fiche, et notre équipe fait la connexion avec ce compte. Vous voyez alors uniquement votre établissement.</p>
<h3>Données que nous recevons de Google</h3>
<ul><li><b>Votre compte Google</b> : son identifiant et son adresse e-mail, pour vous montrer quel compte est relié ;</li><li><b>Vos établissements</b> : nom, adresse ou zone desservie, téléphone, site web, catégorie, liens Google et état de validation de la fiche ;</li><li><b>Vos avis et vos statistiques</b> : note, texte, date et nom public de l’auteur des avis, vos réponses, et les chiffres de votre fiche (affichages, appels, clics vers votre site, itinéraires) ;</li><li><b>Une autorisation d’accès</b> délivrée par Google, conservée chiffrée sur nos serveurs. Elle n’est jamais affichée ni envoyée à votre navigateur.</li></ul>
<h3>Utilisation</h3>
<p>Ces données servent uniquement à vous montrer, dans votre espace Stamup, l’état de votre connexion, votre établissement, vos avis et vos statistiques. L’autorisation de Google permet aussi de gérer une fiche : Stamup ne modifie rien et ne publie aucune réponse sans une action de votre part. Si vous activez les réponses automatiques, Stamup publie en votre nom les textes que vous avez écrits, uniquement pour les avis que vous avez choisis ; cette option est désactivée par défaut, vous seul pouvez l’activer et vous pouvez l’arrêter à tout moment. Si vous l’activez, votre note et votre nombre d’avis Google sont affichés aux clients sur la page d’inscription de votre carte. Stamup vous prévient aussi de chaque nouvel avis ; l’e-mail ne contient pas le texte de l’avis. <b>Base légale :</b> exécution du service que vous demandez ; pour les auteurs des avis, intérêt légitime du commerce à suivre sa réputation.</p>
<h3>Qui peut les voir</h3>
<p>Vous seul, dans votre espace. L’équipe Stamup voit l’état de la connexion, le compte relié et vos établissements, pour vous aider. Dans Stamup, elle ne voit vos avis et vos statistiques Google que si vous l’acceptez. Si vous nous confiez la gestion de votre fiche, notre compte administrateur y a aussi accès directement sur Google. Nous ne vendons pas ces données, ne les utilisons pas pour la publicité ni pour entraîner des modèles d’intelligence artificielle, et ne les transmettons à personne d’autre que notre hébergeur, Supabase (Irlande).</p>
<h3>Durée et suppression</h3>
<ul><li>Le compte relié et les identifiants de vos établissements sont gardés tant que la connexion existe. Les autres données sont supprimées au plus tard 30 jours après leur dernière réception de Google ;</li><li>si vous cliquez sur « Déconnecter Google » dans la page Avis Google, nous demandons à Google de retirer l’autorisation, et nous la supprimons immédiatement avec les données reçues ;</li><li>si le module est désactivé, les données sont supprimées après 7 jours environ et l’autorisation après 14 jours environ ;</li><li>le journal technique des synchronisations, sans contenu d’avis, est gardé 90 jours.</li></ul>
<p>Vous pouvez aussi retirer l’accès de Stamup à tout moment depuis <a href="https://myaccount.google.com/connections" rel="noopener">votre compte Google</a>.</p>
<p>L’utilisation par Stamup des informations reçues des API Google, et leur transfert à toute autre application, respectent les <a href="https://developers.google.com/terms/api-services-user-data-policy" rel="noopener">règles de Google sur les données utilisateur des services d’API</a>, y compris les exigences d’utilisation limitée (« Limited Use »).</p>"""),
            ("carte-fidelite", "Clients : la carte de fidélité", """<p>Cette partie concerne les clients qui créent une carte en scannant le QR code d’un commerce. Stamup fournit et gère le service pour ce commerce.</p>
<h3>Données de votre carte</h3>
<ul><li>Nom complet et adresse e-mail ; numéro de téléphone (facultatif).</li><li>Si vous activez les notifications : l’adresse technique d’envoi fournie par votre navigateur, pour recevoir les offres du commerce et une demande d’avis Google après une visite. Vous pouvez les désactiver à tout moment depuis votre carte ou les réglages du téléphone.</li><li>Si vous acceptez les e-mails du commerce (case facultative à l’inscription) : votre adresse sert à vous envoyer un message de bienvenue, l’état de vos récompenses, ses offres et une seule demande d’avis Google. Nous notons si vous avez ouvert la page d’avis, jamais ce que vous y écrivez. Vous pouvez changer d’avis à tout moment depuis votre carte. Chaque e-mail contient un lien de désinscription. <b>Base légale :</b> consentement.</li><li>Visites, points et récompenses, ainsi que les scans refusés.</li><li>Les messages que vous écrivez au commerce depuis votre carte. Ils sont supprimés avec la carte.</li></ul>
<p>Elles servent à créer votre carte, compter vos visites et vous donner vos récompenses. Le commerce et Stamup y ont accès. <b>Base légale :</b> exécution du service que vous demandez.</p>
<h3>Vérification de votre présence</h3>
<p>Certains commerces comptent uniquement les visites faites sur place. Votre navigateur vous demande alors l’autorisation d’utiliser votre position. Elle sert à calculer la distance entre votre téléphone et le commerce, puis elle n’est pas enregistrée. Si vous êtes trop loin, nous gardons seulement cette distance dans l’historique de votre carte. <b>Base légale :</b> consentement. Si vous refusez, votre carte reste accessible, mais la visite n’est pas comptée.</p>
<h3>Limite de cartes par téléphone</h3>
<p>Pour éviter les fausses cartes, nous limitons le nombre de nouvelles cartes créées chaque jour avec le même téléphone. À l’inscription, nous calculons une empreinte à partir de votre adresse IP, de votre navigateur, de sa langue et de la taille de votre écran. Elle est propre à un seul commerce et à une seule journée, n’est pas reliée à votre carte et est supprimée sous 48 heures. <b>Base légale :</b> intérêt légitime (prévention des abus).</p>
<h3>Google Wallet</h3>
<p>Si vous ajoutez votre carte à Google Wallet, le nom du commerce, votre nom et votre solde de visites sont transmis à Google pour afficher la carte dans votre portefeuille.</p>"""),
            ("cookies", "Cookies et stockage dans le navigateur", """<p>Stamup n’utilise <b>aucun cookie publicitaire</b>. La mesure d’audience ne fonctionne qu’avec votre accord. Sans consentement requis, nous utilisons seulement ce qui est nécessaire au service :</p>
<ul><li><b>Carte enregistrée sur votre téléphone</b> : un identifiant (cookie d’un an) pour retrouver votre carte au prochain scan ;</li><li><b>Session de connexion</b> des commerçants, gardée dans le stockage local du navigateur ;</li><li><b>Préférence de langue</b>, gardée dans le stockage local du navigateur.</li></ul>
<p>Les polices de caractères du site sont chargées depuis Google Fonts : votre adresse IP est alors transmise à Google. </p>
<p><b>Mesure d’audience, seulement si vous acceptez</b> : sur les pages publiques du site (pas dans l’espace commerçant ni sur les cartes de fidélité), Google Tag Manager et Google Analytics (Google Ireland Limited, avec des transferts possibles vers Google LLC aux États-Unis) comptent les visites et les clics vers l’inscription. Ils déposent des cookies <code>_ga</code>, gardés 13 mois au plus. Le bandeau vous laisse accepter ou refuser ; votre choix est gardé 6 mois et vous pouvez le changer à tout moment avec « Gérer mes cookies » en bas des pages.</p>
<p>Vous pouvez effacer ces données à tout moment depuis les réglages de votre navigateur.</p>"""),
            ("sous-traitants", "Prestataires", """<p>Nous faisons appel à ces prestataires, uniquement pour faire fonctionner le service :</p>
<ul><li><b>Supabase</b> : base de données et comptes, hébergés dans l’Union européenne (Irlande) ;</li><li><b>Resend</b> : envoi des e-mails du service (États-Unis) ;</li><li><b>GitHub</b> : hébergement du site (États-Unis) ;</li><li><b>Google</b> : polices de caractères, mesure d’audience si vous l’acceptez, Google Wallet si vous l’utilisez, et <a href="#google-business">votre fiche Google</a> si vous la reliez (États-Unis) ;</li><li><b>BigDataCloud</b> : retrouve votre ville à partir de votre position, si vous utilisez ce bouton à l’inscription ;</li><li>les services de notification de votre navigateur ou de votre téléphone (Google, Apple, Mozilla) si vous activez les notifications.</li></ul>
<p>Les transferts hors de l’Union européenne sont encadrés par des garanties prévues par le RGPD (clauses contractuelles types ou décision d’adéquation).</p>"""),
            ("conservation", "Durée de conservation", """<ul><li>Compte commerçant : jusqu’à sa suppression. Ensuite, seuls les éléments nécessaires à une obligation légale ou à un litige (factures, par exemple) sont gardés, 5 ans au plus ;</li><li>Données d’une carte de fidélité : tant que la carte existe. Vous pouvez demander leur suppression à tout moment ;</li><li>Empreinte anti-abus : 48 heures maximum ;</li><li>Données de votre fiche Google : voir <a href="#google-business">votre fiche Google</a> ;</li><li>Échanges avec nous par e-mail : 3 ans après le dernier contact.</li></ul>"""),
            ("droits", "Vos droits", f"""<p>Conformément au RGPD, vous pouvez demander l’accès à vos données, leur rectification, leur effacement, leur portabilité, la limitation du traitement ou vous y opposer. Vous pouvez aussi retirer votre consentement à tout moment.</p>
<p>Écrivez-nous à <a href="mailto:{EMAIL}">{EMAIL}</a> en précisant votre nom, l’adresse e-mail liée à votre compte ou à votre carte, le commerce concerné et votre demande. Nous répondons sous <b>30 jours</b>. Nous pouvons vous demander de justifier de votre identité. Les clients peuvent aussi s’adresser directement au commerce.</p>
<p><b>Supprimer votre compte ou votre carte :</b> commerçants, ouvrez Paramètres → Confidentialité &amp; juridique → Supprimer mon compte. Vous pouvez aussi suivre la page <a href="/delete-account/">Supprimer mon compte</a> ou envoyez « Supprimer mes données » à la même adresse, depuis l’e-mail de votre compte ou de votre carte. La suppression du compte d’un collaborateur ne supprime pas l’espace commerce partagé ni les données nécessaires aux autres utilisateurs autorisés.</p>
<p>Vous pouvez introduire une réclamation auprès de la <a href="https://www.cnil.fr" rel="noopener">CNIL</a> en France ou de l’<a href="https://ico.org.uk" rel="noopener">ICO</a> au Royaume-Uni.</p>"""),
            ("securite", "Sécurité, enfants et mises à jour", """<p>Les échanges entre l’application, le site et Supabase utilisent HTTPS. L’authentification est gérée par Supabase et la session est conservée dans le stockage local de l’appareil. Aucun système n’étant infaillible, Stamup ne garantit pas une sécurité absolue.</p><p>Stamup Business est destiné aux professionnels et aux membres autorisés de leur équipe, pas aux enfants. Le service n’est pas conçu pour permettre à un enfant de créer un compte commerçant.</p><p>Cette politique peut être mise à jour lorsque le service ou les obligations applicables changent. La date affichée en haut indique la dernière révision ; les utilisateurs concernés seront informés par un moyen approprié en cas de changement important.</p>"""),
            ("contact", "Nous contacter", f"""<p>Pour toute question sur cette politique : <a href="mailto:{EMAIL}">{EMAIL}</a>.</p>"""),
        ],
    },
    "en": {
        "title": "Privacy Policy | Stamup",
        "h1": "Privacy policy",
        "dek": "What data Stamup uses, why, for how long, and how to use your rights.",
        "description": "Stamup privacy policy: data of merchants and loyalty card customers, cookies, processors, retention and GDPR rights.",
        "crumb": "Privacy",
        "sections": [
            ("controller", "Data controller", f"""<p>Stamup is a service of <b>{COMPANY}</b> (a company registered in England and Wales, no. {COMPANY_NO}), reachable at <a href="mailto:{EMAIL}">{EMAIL}</a>. See also our <a href="/en/legal-notice/">legal notice</a>.</p>
<p>We never sell your data and never use it for advertising.</p>"""),
            ("merchants", "Merchants: your Stamup account", """<p>When you register your business, we use:</p>
<ul><li>your business name, email address, phone number and city;</li><li>your password, stored encrypted: nobody can read it;</li><li>your card settings (reward, number of visits, logo, colours) and usage history;</li><li>the requests and messages you send us, with their attachments.</li></ul>
<p>This data is used to create and run your account, contact you about the service and help you. <b>Legal basis:</b> performance of the contract.</p>"""),
            ("app", "The Stamup app for merchants", """<p>The Android and iOS app opens the same account as the website and uses the same data. It can also ask for:</p>
<ul><li><b>Notifications</b>: if you accept them, we store your device’s technical identifier and its system (Android or iOS) to tell you about a visit to approve or an unlocked reward;</li><li><b>Location</b>: only when you tap the button for it, to find your city at sign-up or to save where your business is. That position is kept with your account. The app never tracks your location in the background.</li></ul>
<p>You can refuse or withdraw these permissions in your phone settings: the rest of the app keeps working. The app contains no advertising. <b>Legal basis:</b> consent.</p>"""),
            ("device", "Device identifiers, camera, QR codes and NFC", """<p>If you enable notifications, Stamup stores the technical token supplied by the phone’s notification service and the operating-system type, only to deliver account alerts.</p><p>The merchant app does not request camera access and does not read NFC data. It generates and displays the programme’s QR codes; customers scan them with their own phone. The physical NFC kit opens a link to the card and does not give Stamup access to phone content.</p><p>Stamup does not integrate an advertising, audience analytics or crash-reporting SDK. Technical services may nevertheless process IP address, device type and information needed for delivery and security.</p>"""),
            ("google-business", "Merchants: your Google Business Profile", """<p>This part is for merchants who use the Google Reviews module and choose to connect their Google Business Profile. Connecting is optional and happens on Google’s page: we never see your Google password.</p>
<p>There are two ways: you connect your own Google account, or you ask us to manage your profile. In that case you add Stamup’s Google account as a manager of the profile, and our team connects with that account. You then only see your own business.</p>
<h3>Data we receive from Google</h3>
<ul><li><b>Your Google account</b>: its identifier and email address, to show you which account is connected;</li><li><b>Your businesses</b>: name, address or service area, phone number, website, category, Google links and whether the profile is verified;</li><li><b>Your reviews and statistics</b>: rating, text, date and public name of the reviewers, your replies, and your profile’s figures (views, calls, website clicks, direction requests);</li><li><b>An access authorisation</b> issued by Google, stored encrypted on our servers. It is never displayed or sent to your browser.</li></ul>
<h3>How we use it</h3>
<p>This data is only used to show you, in your Stamup dashboard, the state of your connection, your business, your reviews and your statistics. Google’s authorisation also allows a profile to be managed: Stamup changes nothing and publishes no reply without an action from you. If you turn on automatic replies, Stamup publishes in your name the texts you wrote, only for the reviews you chose; this option is off by default, only you can turn it on, and you can stop it at any time. If you turn it on, your Google rating and number of reviews are shown to customers on your card’s sign-up page. Stamup also alerts you to each new review; the e-mail does not contain the text of the review. <b>Legal basis:</b> performance of the service you ask for; for reviewers, the business’s legitimate interest in following its reputation.</p>
<h3>Who can see it</h3>
<p>Only you, in your dashboard. The Stamup team can see the state of the connection, the connected account and your businesses, to help you. In Stamup, it can only see your Google reviews and statistics if you agree. If you ask us to manage your profile, our manager account can also see them directly on Google. We do not sell this data, do not use it for advertising or to train artificial intelligence models, and do not pass it to anyone other than our hosting provider, Supabase (Ireland).</p>
<h3>Retention and deletion</h3>
<ul><li>The connected account and the identifiers of your businesses are kept for as long as the connection exists. Other data is deleted at most 30 days after we last received it from Google;</li><li>if you click “Déconnecter Google” (disconnect) on the Avis Google page, we ask Google to revoke the authorisation, and we immediately delete it together with the data received;</li><li>if the module is turned off, the data is deleted after about 7 days and the authorisation after about 14 days;</li><li>the technical log of synchronisations, with no review content, is kept for 90 days.</li></ul>
<p>You can also remove Stamup’s access at any time from <a href="https://myaccount.google.com/connections" rel="noopener">your Google account</a>.</p>
<p>Stamup’s use and transfer to any other app of information received from Google APIs will adhere to the <a href="https://developers.google.com/terms/api-services-user-data-policy" rel="noopener">Google API Services User Data Policy</a>, including the Limited Use requirements.</p>"""),
            ("loyalty-card", "Customers: the loyalty card", """<p>This part is for customers who create a card by scanning a business’s QR code. Stamup provides and runs the service for that business.</p>
<h3>Your card data</h3>
<ul><li>Full name and email address; phone number (optional).</li><li>If you turn on notifications: the technical delivery address provided by your browser, to receive the business’s offers and a request for a Google review after a visit. You can turn them off at any time from your card or your phone settings.</li><li>If you agree to the business’s emails (optional box when you sign up): your address is used to send you a welcome message, the state of your rewards, its offers and a single request for a Google review. We record whether you opened the review page, never what you write there. You can change your mind at any time from your card. Every email contains an unsubscribe link. <b>Legal basis:</b> consent.</li><li>Visits, points and rewards, and refused scans.</li><li>The messages you write to the business from your card. They are deleted with the card.</li></ul>
<p>It is used to create your card, count your visits and give you your rewards. The business and Stamup can see it. <b>Legal basis:</b> performance of the service you ask for.</p>
<h3>Checking that you are in the shop</h3>
<p>Some businesses only count visits made in the shop. Your browser then asks for permission to use your location. It is used to work out the distance between your phone and the business, then it is not stored. If you are too far away, we only keep that distance in your card history. <b>Legal basis:</b> consent. If you refuse, your card stays available, but the visit is not counted.</p>
<h3>Limit of cards per phone</h3>
<p>To prevent fake cards, we limit how many new cards can be created each day from the same phone. At sign-up, we compute a fingerprint from your IP address, browser, browser language and screen size. It is specific to one business and one day, is not linked to your card and is deleted within 48 hours. <b>Legal basis:</b> legitimate interest (preventing abuse).</p>
<h3>Google Wallet</h3>
<p>If you add your card to Google Wallet, the business name, your name and your visit balance are sent to Google to show the card in your wallet.</p>"""),
            ("cookies", "Cookies and browser storage", """<p>Stamup uses <b>no advertising cookies</b>. Audience measurement only runs with your consent. Without consent, we only use what the service needs:</p>
<ul><li><b>Card saved on your phone</b>: an identifier (one-year cookie) to find your card at the next scan;</li><li><b>Merchant sign-in session</b>, kept in the browser’s local storage;</li><li><b>Language preference</b>, kept in the browser’s local storage.</li></ul>
<p>The website’s fonts are loaded from Google Fonts, so your IP address is sent to Google. </p>
<p><b>Audience measurement, only if you accept</b>: on the website’s public pages (not in the merchant area or on loyalty cards), Google Tag Manager and Google Analytics (Google Ireland Limited, with possible transfers to Google LLC in the United States) count visits and clicks to sign up. They set <code>_ga</code> cookies, kept for 13 months at most. The banner lets you accept or refuse; your choice is kept for 6 months and you can change it at any time with “Manage my cookies” at the bottom of the pages.</p>
<p>You can delete this data at any time in your browser settings.</p>"""),
            ("processors", "Service providers", """<p>We use these providers, only to run the service:</p>
<ul><li><b>Supabase</b>: database and accounts, hosted in the European Union (Ireland);</li><li><b>Resend</b>: sending the service’s emails (United States);</li><li><b>GitHub</b>: website hosting (United States);</li><li><b>Google</b>: fonts, audience measurement if you accept it, Google Wallet if you use it, and <a href="#google-business">your Google Business Profile</a> if you connect it (United States);</li><li><b>BigDataCloud</b>: finds your city from your location, if you use that button at sign-up;</li><li>the notification services of your browser or phone (Google, Apple, Mozilla) if you turn on notifications.</li></ul>
<p>Transfers outside the European Union are covered by GDPR safeguards (standard contractual clauses or adequacy decisions).</p>"""),
            ("retention", "How long we keep data", """<ul><li>Merchant account: until it is deleted. After that, only what a legal obligation or a dispute requires (invoices, for example) is kept, for 5 years at most;</li><li>Loyalty card data: as long as the card exists. You can ask for deletion at any time;</li><li>Anti-abuse fingerprint: 48 hours at most;</li><li>Google Business Profile data: see <a href="#google-business">your Google Business Profile</a>;</li><li>Emails with us: 3 years after the last contact.</li></ul>"""),
            ("rights", "Your rights", f"""<p>Under the GDPR, you can ask to access, correct, delete or port your data, to restrict its processing or to object to it. You can also withdraw your consent at any time.</p>
<p>Write to <a href="mailto:{EMAIL}">{EMAIL}</a> with your name, the email address linked to your account or card, the business concerned and your request. We reply within <b>30 days</b>. We may ask you to prove your identity. Customers can also contact the business directly.</p>
<p><b>Delete your account or card:</b> merchants, open Paramètres → Confidentialité &amp; juridique → Supprimer mon compte. You can also follow the <a href="/delete-account/">Delete my account</a> page or send “Delete my data” to the same address, from the email linked to your account or card. Deleting a staff member’s account does not delete the shared business workspace or data needed by its other authorised users.</p>
<p>You can complain to the <a href="https://ico.org.uk" rel="noopener">ICO</a> in the United Kingdom or to the data protection authority of your country (in France, the <a href="https://www.cnil.fr" rel="noopener">CNIL</a>).</p>"""),
            ("security", "Security, children and policy updates", """<p>Connections between the app, website and Supabase use HTTPS. Authentication is handled by Supabase and the session is retained in local storage on the device. No system is infallible, and Stamup does not guarantee absolute security.</p><p>Stamup Business is intended for professionals and authorised members of their teams, not children. The service is not designed to allow a child to create a merchant account.</p><p>This policy may be updated when the service or applicable requirements change. The date at the top shows the latest revision; affected users will be informed by an appropriate method if a change is material.</p>"""),
            ("contact", "Contact us", f"""<p>For any question about this policy: <a href="mailto:{EMAIL}">{EMAIL}</a>.</p>"""),
        ],
    },
}

UI = {"fr": {"home": "Accueil", "updated": "Dernière mise à jour :", "toc": "Sommaire", "crumbs": "Fil d’Ariane",
             "on_page": "Sur cette page", "locale": "fr_FR"},
      "en": {"home": "Home", "updated": "Last updated:", "toc": "Contents", "crumbs": "Breadcrumb",
             "on_page": "On this page", "locale": "en_GB"}}


# ---------------------------------------------------------------- pages

def twitter(title, description):
    return (f'<meta name="twitter:card" content="summary"><meta name="twitter:title" content="{esc(title)}">'
            f'<meta name="twitter:description" content="{esc(description)}"><meta name="twitter:image" content="{HOME}/images/stamup-touch-icon.png">')


def head(lang, doc, kind, canonical_alias=False):
    url = URLS[lang][kind]
    alternates = "" if canonical_alias else (
        "".join(f'<link rel="alternate" hreflang="{l}" href="{HOME}{URLS[l][kind]}">' for l in ("fr", "en"))
        + f'<link rel="alternate" hreflang="x-default" href="{HOME}{URLS["fr"][kind]}">'
    )
    schema = {"@context": "https://schema.org", "@graph": [
        {"@type": "WebSite", "@id": HOME + "/#website", "url": HOME + "/", "name": "Stamup", "inLanguage": lang, "publisher": {"@id": ORG}},
        {"@type": "WebPage", "@id": HOME + url + "#webpage", "url": HOME + url, "name": doc["h1"], "description": doc["description"],
         "inLanguage": lang, "dateModified": UPDATED_ISO, "isPartOf": {"@id": HOME + "/#website"}, "publisher": {"@id": ORG}},
        {"@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": UI[lang]["home"], "item": HOME + URLS[lang]["home"]},
            {"@type": "ListItem", "position": 2, "name": doc["crumb"], "item": HOME + url}]}]}
    return f'''<!doctype html>
<html lang="{lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{esc(doc["title"])}</title>
<meta name="description" content="{esc(doc["description"])}">
<meta name="robots" content="index,follow">
<link rel="canonical" href="{HOME}{url}">{alternates}
<meta property="og:type" content="website"><meta property="og:site_name" content="Stamup"><meta property="og:locale" content="{UI[lang]["locale"]}">
<meta property="og:title" content="{esc(doc["title"])}"><meta property="og:description" content="{esc(doc["description"])}"><meta property="og:url" content="{HOME}{url}">
<meta property="og:image" content="{HOME}/images/stamup-touch-icon.png">
{twitter(doc["title"], doc["description"])}
<link rel="icon" type="image/png" href="/images/stamup-favicon.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap">
<link rel="stylesheet" href="/css/site-header.css?v=4">
<link rel="stylesheet" href="/carte-fidelite-digitale/css/loyalty-shell.css?v=4">
<link rel="stylesheet" href="/css/stamup-blog.css?v={blog.CSS_VERSION}">
<script type="application/ld+json">{json.dumps(schema, ensure_ascii=False, separators=(",", ":"))}</script>
</head>
'''


def legal_page(lang, doc, kind, canonical_alias=False):
    ui = UI[lang]
    toc = "".join(f'<li><a href="#{i}">{esc(t)}</a></li>' for i, t, _ in doc["sections"])
    body = "\n".join(f'<h2 id="{i}">{esc(t)}</h2>\n{html}' for i, t, html in doc["sections"])
    return head(lang, doc, kind, canonical_alias=canonical_alias) + f'''<body class="sbb sbb-legal">
<main class="sbb-main" id="main-content"><div class="sbb-wrap">
<nav aria-label="{ui["crumbs"]}"><ol class="sbb-crumbs"><li><a href="{URLS[lang]["home"]}">{ui["home"]}</a></li><li aria-current="page">{esc(doc["crumb"])}</li></ol></nav>
<article>
<header class="sbb-post-head">
<h1>{esc(doc["h1"])}</h1>
<p class="sbb-dek">{esc(doc["dek"])}</p>
<div class="sbb-meta"><span>{ui["updated"]} <time datetime="{UPDATED_ISO}">{UPDATED[lang]}</time></span></div>
</header>
<div class="sbb-layout">
<div class="sbb-rich">
{body}
</div>
<aside class="sbb-aside" aria-label="{ui["on_page"]}">
<nav class="sbb-box sbb-toc" aria-labelledby="toc-title"><h2 id="toc-title">{ui["toc"]}</h2><ol>{toc}</ol></nav>
</aside>
</div>
</article>
</div></main>
{footer(lang)}
<script defer src="/js/site-header.js?v=9"></script>
</body>
</html>
'''


def deletion_page():
    """Public Google Play account-deletion request resource (FR + EN)."""
    title, url = "Supprimer un compte Stamup | Delete a Stamup account", HOME + "/delete-account/"
    description = "Comment supprimer un compte Stamup Business et ses données, dans l’application ou par e-mail. How to delete a Stamup account."
    schema = {"@context": "https://schema.org", "@graph": [
        {"@type": "WebPage", "@id": url + "#webpage", "url": url, "name": "Supprimer un compte Stamup", "description": description,
         "inLanguage": "fr", "dateModified": UPDATED_ISO, "isPartOf": {"@id": HOME + "/#website"}, "publisher": {"@id": ORG}}]}
    return f'''<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{esc(title)}</title>
<meta name="description" content="{esc(description)}"><meta name="robots" content="index,follow">
<link rel="canonical" href="{url}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Stamup"><meta property="og:locale" content="fr_FR"><meta property="og:title" content="{esc(title)}"><meta property="og:description" content="{esc(description)}"><meta property="og:url" content="{url}"><meta property="og:image" content="{HOME}/images/stamup-touch-icon.png">
{twitter(title, description)}
<script type="application/ld+json">{json.dumps(schema, ensure_ascii=False, separators=(",", ":"))}</script>
<link rel="icon" type="image/png" href="/images/stamup-favicon.png">
<link rel="stylesheet" href="/css/site-header.css?v=4"><link rel="stylesheet" href="/carte-fidelite-digitale/css/loyalty-shell.css?v=4"><link rel="stylesheet" href="/css/stamup-blog.css?v={blog.CSS_VERSION}">
</head><body class="sbb sbb-legal"><main class="sbb-main" id="main-content"><div class="sbb-wrap"><article>
<header class="sbb-post-head"><h1>Supprimer un compte Stamup</h1><p class="sbb-dek">Supprimez définitivement votre compte et les données qui lui sont associées, dans l’application ou par e-mail.</p><div class="sbb-meta"><span>Dernière mise à jour : <time datetime="{UPDATED_ISO}">{UPDATED['fr']}</time></span></div></header>
<div class="sbb-layout"><div class="sbb-rich">
<h2>Compte sur app.stamup.app ou dans la nouvelle application</h2><ol><li>Connectez-vous, puis ouvrez le menu de votre compte.</li><li>Touchez <b>Supprimer mon compte</b>, entrez votre mot de passe et écrivez DELETE.</li><li>Si vous êtes le seul propriétaire du commerce, vous pouvez demander sa fermeture dans le même écran : ses cartes s’arrêtent et les données de ses clients sont effacées.</li></ol><p>Stamup vérifie la demande (paiements, fraude, obligations légales), puis supprime le compte. Vos accès restent actifs jusque-là. Sans l’application, <a href="https://app.stamup.app/delete-account/">faites la demande ou suivez-la en ligne</a>.</p>
<h2>Ancienne application (version 1) : immédiat</h2><ol><li>Connectez-vous à Stamup avec le compte du commerce.</li><li>Ouvrez <b>Paramètres</b>, puis <b>Confidentialité &amp; juridique</b>.</li><li>Touchez <b>Supprimer mon compte</b>, entrez votre mot de passe et écrivez SUPPRIMER.</li></ol><p>Le compte, le commerce, sa carte de fidélité, les données de ses clients, ses images et la liaison avec Google sont supprimés tout de suite. Cette action est définitive. Un e-mail vous le confirme.</p>
<h2>Par e-mail : avant de demander la suppression</h2><p>Cette page concerne les comptes Stamup Business créés par les commerçants et leurs collaborateurs. La suppression met fin à votre accès et révoque vos sessions. Elle n’est pas une simple désactivation.</p>
<p>Un compte personnel peut appartenir à un espace commerce partagé. La suppression du compte d’un collaborateur ne supprime pas l’espace, les comptes des autres utilisateurs autorisés, ni les données clients dont le commerce reste responsable. Par e-mail, la suppression de tout un espace commerce nécessite une vérification séparée de l’autorité du demandeur et une confirmation explicite.</p>
<h2>Envoyer la demande</h2><ol><li>Écrivez depuis l’adresse e-mail de votre compte à <a href="mailto:{EMAIL}?subject=Suppression%20de%20mon%20compte%20Stamup">{EMAIL}</a> avec l’objet « Suppression de mon compte Stamup ».</li><li>Indiquez le nom du commerce et si vous demandez uniquement la suppression de votre compte personnel ou aussi celle de l’espace commerce.</li><li>Stamup vous enverra une étape de vérification à l’adresse du compte. Répondez avec une confirmation explicite après avoir lu les conséquences communiquées.</li></ol>
<p><a class="sbb-btn sbb-btn--yellow" href="mailto:{EMAIL}?subject=Suppression%20de%20mon%20compte%20Stamup">Demander la suppression</a></p>
<h2>Traitement de la demande</h2><p>Après vérification, Stamup supprimera le compte d’authentification et les données personnelles associées qui ne doivent pas être conservées, révoquera les sessions actives, supprimera les jetons de notification liés et traitera les connexions tierces applicables. Stamup confirmera la suppression ou expliquera le statut de la demande. Les données qui doivent être conservées pour une obligation légale ou un litige seront limitées à cette finalité ; les durées applicables sont décrites dans la <a href="/confidentialite/#conservation">politique de confidentialité</a>.</p>
<hr><section lang="en"><h2>Delete a Stamup account</h2><p>This resource covers Stamup Business accounts created by merchants and authorised staff. Deletion ends access and revokes sessions; it is not temporary deactivation.</p><h3>Account on app.stamup.app or in the new app</h3><ol><li>Sign in, then open your account menu.</li><li>Tap <b>Supprimer mon compte</b> (Delete my account), enter your password and type DELETE.</li><li>If you are the only owner of the business, you can ask to close it on the same screen: its cards stop working and its customers’ data is erased.</li></ol><p>Stamup checks the request (payments, fraud, legal duties), then deletes the account. Your access stays active until then. Without the app, <a href="https://app.stamup.app/delete-account/">make or follow the request online</a>.</p><h3>Previous app (version 1): immediate</h3><ol><li>Sign in to Stamup with the business account.</li><li>Open <b>Paramètres</b> (Settings), then <b>Confidentialité &amp; juridique</b> (Privacy).</li><li>Tap <b>Supprimer mon compte</b> (Delete my account), enter your password and type SUPPRIMER.</li></ol><p>The account, the business, its loyalty card, its customers’ data, its images and the Google connection are deleted right away. This cannot be undone. An email confirms it.</p><h3>By email</h3><p>A personal account may belong to a shared business workspace. Deleting a staff member’s account does not delete the workspace, other authorised users, or customer data for which the business remains responsible. By email, deleting a whole workspace requires separate authority checks and explicit confirmation.</p><h3>Submit your request</h3><ol><li>Email <a href="mailto:{EMAIL}?subject=Delete%20my%20Stamup%20account">{EMAIL}</a> from the address used by your account.</li><li>State the business name and whether the request concerns only your personal account or also the business workspace.</li><li>Complete the verification sent to the account email and explicitly confirm after reading the consequences.</li></ol><p>After verification, Stamup will delete the authentication account and associated personal data that need not be retained, revoke active sessions, remove linked notification tokens, handle applicable third-party connections, and confirm the result or request status. See the <a href="/en/privacy/#retention">privacy policy</a> for retention information.</p></section>
</div></div></article></div></main>{footer('fr')}<script defer src="/js/site-header.js?v=9"></script></body></html>'''


def not_found():
    return f'''<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<title>Page introuvable | Stamup</title>
<link rel="icon" type="image/png" href="/images/stamup-favicon.png">
<script>
  // Short card links /carte/<shop> open the shop's card; old SB Marketing legal addresses open the Stamup pages.
  // Any other address shows this page (HTTP status 404).
  (function () {{
    var p = location.pathname, m = p.match(/^\\/carte\\/([a-z0-9-]{{1,60}})\\/?$/i);
    var moved = {{
      "/politique-de-confidentialite/": "/confidentialite/", "/acces-aux-donnees/": "/confidentialite/#droits",
      "/consentement-aux-cookies/": "/confidentialite/#cookies", "/en/politique-de-confidentialite/": "/en/privacy/",
      "/en/acces-aux-donnees/": "/en/privacy/#rights", "/en/consentement-aux-cookies/": "/en/privacy/#cookies"
    }}[p.replace(/\\/?$/, "/")];
    if (m) location.replace("/loyalty/card/?shop=" + m[1].toLowerCase() + location.search.replace(/^\\?/, "&"));
    else if (/^\\/carte\\/?$/i.test(p)) location.replace("/");
    else if (moved) location.replace(moved);
  }}());
</script>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap">
<link rel="stylesheet" href="/css/site-header.css?v=4">
<link rel="stylesheet" href="/carte-fidelite-digitale/css/loyalty-shell.css?v=4">
<link rel="stylesheet" href="/css/stamup-blog.css?v={blog.CSS_VERSION}">
</head>
<body class="sbb sbb-404">
<main class="sbb-main" id="main-content"><div class="sbb-wrap">
<section class="sbb-notfound" aria-labelledby="nf-title">
<p class="sbb-notfound__code" aria-hidden="true">404</p>
<h1 id="nf-title">Cette page est introuvable</h1>
<p class="sbb-dek">L’adresse a peut-être changé ou contient une faute de frappe. <span lang="en">This page could not be found.</span></p>
<div class="sbb-notfound__actions"><a class="sbb-btn sbb-btn--yellow" href="/">Retour à l’accueil</a><a class="sbb-btn sbb-btn--light" href="/en/digital-loyalty-card/" lang="en">English home page</a></div>
<ul class="sbb-notfound__links">
<li><a href="/tarifs/"><b>Tarifs</b><span>Stamp gratuit, Bloom et Grow</span></a></li>
<li><a href="/blog/"><b>Blog</b><span>Conseils pour fidéliser vos clients</span></a></li>
<li><a href="/aide/"><b>Centre d’aide</b><span>Guides pas à pas</span></a></li>
<li><a href="/loyalty/?lang=fr&source=404#register"><b>Créer ma carte</b><span>Inscription gratuite en 2 minutes</span></a></li>
</ul>
</section>
</div></main>
{footer("fr")}
<script defer src="/js/site-header.js?v=9"></script>
</body>
</html>
'''


def main():
    for lang in ("fr", "en"):
        for kind, doc in (("notice", NOTICE[lang]), ("privacy", PRIVACY[lang])):
            blog.write(os.path.join(DOCS, URLS[lang][kind].strip("/"), "index.html"), legal_page(lang, doc, kind))
    blog.write(os.path.join(DOCS, "privacy-policy", "index.html"), legal_page("en", PRIVACY["en"], "privacy", canonical_alias=True))
    blog.write(os.path.join(DOCS, "delete-account", "index.html"), deletion_page())
    blog.write(os.path.join(DOCS, "404.html"), not_found())


if __name__ == "__main__":
    main()
