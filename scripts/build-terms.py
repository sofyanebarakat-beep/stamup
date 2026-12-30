#!/usr/bin/env python3
"""Builds docs/terms/index.html (EN) and docs/conditions/index.html (FR): the terms of service of Stamup (merchants, loyalty
card customers, mobile app). Both texts say the same thing: change them together.

Layout, footer and company details come from scripts/build-legal.py. Edit the texts below, then run:
npm run legal
"""
import importlib.util, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_spec = importlib.util.spec_from_file_location("build_legal", os.path.join(ROOT, "scripts", "build-legal.py"))
legal = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(legal)
# The terms have their own date: change it only when their text changes.
legal.UPDATED, legal.UPDATED_ISO = {"fr": "30 décembre 2026", "en": "30 December 2026"}, "2026-12-30"
EMAIL, COMPANY, COMPANY_NO = legal.EMAIL, legal.COMPANY, legal.COMPANY_NO
MAIL = f'<a href="mailto:{EMAIL}">{EMAIL}</a>'

TERMS = {
    "title": "Terms of Service | Stamup",
    "h1": "Terms of service",
    "dek": "The rules for using Stamup, for businesses that offer a loyalty card and for customers who use one.",
    "description": "Terms of service of Stamup, the free digital loyalty card: accounts, price, rewards, acceptable use, ending your account and liability.",
    "crumb": "Terms",
    "sections": [
        ("about", "About these terms", f"""<p>Stamup is a digital loyalty card service run by <b>{COMPANY}</b>, a company registered in England and Wales under number <b>{COMPANY_NO}</b> (“Stamup”, “we”). See our <a href="/en/legal-notice/">legal notice</a> for full details.</p>
<p>These terms apply to the stamup.app website, the merchant dashboard, the Stamup app for Android and iOS, and the loyalty cards opened by QR code. By creating an account or a card, you accept them. If you do not agree, please do not use the service.</p>
<p>In these terms, a <b>merchant</b> is a business that offers a Stamup card, and a <b>customer</b> is a person who holds one.</p>"""),
        ("service", "What Stamup provides", """<p>Merchants get a digital card with their branding, a QR code, posters to print and a dashboard to follow customers, visits and rewards. Customers scan the QR code and open their card in the browser, with no app to download.</p>
<p>We set up and open each merchant’s access. We may decline a request, for example if the details are wrong or the activity is unlawful.</p>"""),
        ("price", "Price", """<p>The <b>Stamp</b> pack costs <b>€0</b> and includes up to <b>50 registered customers</b>, mobile wallet cards with automatic points and stamp updates, card-related notifications, 2 Wallet campaigns per month (subject to platform capabilities), welcome emails and 50 free emails per month, the printable <b>Marketing Kit</b> (A6 poster, round Ø 60 mm sticker, 50 × 50 mm sticker, table display and all PDF/CMYK formats), 10 credits every month, email and phone support, and the upcoming iOS and Android mobile application — with no subscription, no commitment and no bank card. An optional physical kit (box with 2 NFC Stamup stamps, A5 poster, A6 flyer, stickers and welcome card) costs <b>€40 including VAT</b> plus delivery. One kit is free with the Bloom and Grow packs, with free delivery in France; outside France, the merchant pays the delivery.</p>
<p>The <b>Bloom</b> pack costs <b>€29.99</b> and the <b>Grow</b> pack <b>€59.99</b>, per month and per business, excluding tax, both with <b>unlimited registered customers</b> as well as Google reviews &amp; Magic Avis. They are optional: asking for one is free, and you are only charged after you have expressly agreed with us to start it. What each pack includes is on the <a href="/en/digital-loyalty-card/pricing/">pricing page</a>.</p>"""),
        ("merchant-account", "Merchant accounts", f"""<p>To open an account, you must be authorised to act for the business. You agree to:</p>
<ul><li>give accurate details and keep them up to date;</li><li>keep your password and sign-in links private;</li><li>tell us quickly at {MAIL} if you think someone else is using your account.</li></ul>
<p>You are responsible for what is done from your account, including by your staff.</p>"""),
        ("merchant-duties", "Merchants: your loyalty programme", """<p>You choose the reward, the number of visits and the conditions. You therefore agree to:</p>
<ul><li>describe your offer clearly and honour the rewards your customers have earned;</li><li>treat earned visits and rewards fairly if you change or stop your programme, and tell your customers beforehand;</li><li>follow the laws that apply to your business, including those on promotions, consumer rights and personal data;</li><li>use customer data only to run your loyalty programme and, where the law allows it, to send your offers;</li><li>send relevant, lawful messages, and respect customers who turn notifications off;</li><li>never offer a reward in exchange for a Google review, or ask only for positive ones.</li></ul>"""),
        ("customers", "Customers: your loyalty card", """<p>Your card is personal. Give accurate details and only collect visits you have really made. Some businesses check that you are in the shop before counting a visit.</p>
<p><b>Rewards are offered by the business, not by Stamup.</b> The business sets the conditions, hands over the reward and answers questions about its products and services. Visits and rewards have no cash value and cannot be sold or transferred, unless the business says otherwise.</p>
<p>You can stop at any time and delete your card from the card itself. Its visits and rewards are then lost for good.</p>"""),
        ("acceptable-use", "Acceptable use", """<p>You must not:</p>
<ul><li>create fake cards or visits, or get around the anti-fraud checks;</li><li>use Stamup for unlawful, misleading or offensive content, or for spam;</li><li>access someone else’s account or data, or try to;</li><li>disrupt, overload or attack the service, or extract its data in bulk;</li><li>copy or resell the service without our written permission.</li></ul>"""),
        ("content", "Content and intellectual property", """<p>The Stamup brand, website, app and code belong to us or our licensors. You may use them only as needed to use the service.</p>
<p>Merchants keep all rights to their logo, texts and images. You allow us to host, adapt and display them to run your card, posters and dashboard, for as long as you use the service. You confirm that you have the right to use them.</p>"""),
        ("personal-data", "Personal data", """<p>Our <a href="/en/privacy/">privacy policy</a> explains what data we use, why, how long we keep it and how to use your rights. Merchants are responsible for their own use of their customers’ data.</p>"""),
        ("app", "Mobile app and other services", """<p>The merchant app is available for Android and iOS. The rules of the store you download it from also apply. Apple and Google are not responsible for the app or its support.</p>
<p>Some features rely on other providers, such as Google Wallet or your phone’s notifications. Their own terms apply, and we do not control their availability.</p>"""),
        ("availability", "Availability and changes to the service", """<p>We work to keep Stamup available and secure, but we cannot promise that it will never be interrupted or free of errors. We may carry out maintenance, and add, change or remove features.</p>
<p>If we plan to close the service or remove an essential feature, we will tell merchants by email within a reasonable time beforehand, unless the law or a security problem requires us to act sooner.</p>"""),
        ("ending", "Ending your account", f"""<p>There is no commitment. Merchants can close their account at any time by writing to {MAIL}. Before closing, please tell your customers and honour the rewards they have earned.</p>
<p>We may suspend or close an account or card that seriously or repeatedly breaks these terms, puts the service or other people at risk, or is used for fraud. Except in urgent cases, we will contact you first so that you can explain or fix the problem.</p>"""),
        ("liability", "Liability", """<p>Nothing in these terms limits liability that cannot be limited by law, including for fraud, or for death or personal injury caused by negligence. Consumers keep all the rights the law gives them.</p>
<p>Subject to that:</p>
<ul><li>we are not responsible for a merchant’s products, services, offers or rewards;</li><li>we are not responsible for events outside our reasonable control, such as a network failure;</li><li>towards merchants, we are not liable for indirect losses or for loss of profit, revenue or goodwill.</li></ul>"""),
        ("changes", "Changes to these terms", """<p>We may update these terms when the service or the law changes. The date at the top of the page shows the latest version. If a change is significant, we will tell merchants by email before it applies. If you do not accept it, you can stop using the service and close your account or delete your card.</p>"""),
        ("law", "Governing law and disputes", f"""<p>If there is a problem, please write to {MAIL} first: we will try to solve it with you.</p>
<p>These terms are governed by the law of England and Wales, and its courts have jurisdiction. If you are a consumer, you keep the protection of the mandatory laws of the country where you live, and you can bring a claim before its courts.</p>"""),
        ("contact", "Contact us", f"""<p>For any question about these terms: {MAIL}.</p>"""),
    ],
}


TERMS_FR = {
    "title": "Conditions d’utilisation | Stamup",
    "h1": "Conditions d’utilisation",
    "dek": "Les règles d’utilisation de Stamup, pour les commerces qui proposent une carte de fidélité et pour les clients qui en ont une.",
    "description": "Conditions d’utilisation de Stamup, la carte de fidélité digitale gratuite : comptes, prix, récompenses, usages autorisés, résiliation et responsabilité.",
    "crumb": "Conditions",
    "sections": [
        ("objet", "À propos de ces conditions", f"""<p>Stamup est un service de carte de fidélité digitale exploité par <b>{COMPANY}</b>, société immatriculée en Angleterre et au pays de Galles sous le numéro <b>{COMPANY_NO}</b> (« Stamup », « nous »). Tous les détails figurent dans nos <a href="/mentions-legales/">mentions légales</a>.</p>
<p>Ces conditions s’appliquent au site stamup.app, au tableau de bord des commerçants, à l’application Stamup pour Android et iOS et aux cartes de fidélité ouvertes par QR code. En créant un compte ou une carte, vous les acceptez. Si vous n’êtes pas d’accord, n’utilisez pas le service.</p>
<p>Dans ces conditions, un <b>commerçant</b> est un commerce qui propose une carte Stamup, et un <b>client</b> est une personne qui en possède une.</p>"""),
        ("service", "Ce que Stamup propose", """<p>Les commerçants disposent d’une carte digitale à leurs couleurs, d’un QR code, d’affiches à imprimer et d’un tableau de bord pour suivre les clients, les visites et les récompenses. Les clients scannent le QR code et ouvrent leur carte dans le navigateur, sans application à télécharger.</p>
<p>Nous préparons et ouvrons l’accès de chaque commerçant. Nous pouvons refuser une demande, par exemple si les informations sont fausses ou si l’activité est illégale.</p>"""),
        ("prix", "Prix", """<p>Le pack <b>Stamp</b> coûte <b>0 €</b> et comprend jusqu’à <b>50 clients inscrits</b>, l’ajout aux portefeuilles mobiles (mobile wallets) avec mise à jour automatique des points et des tampons, les notifications liées à la carte, 2 campagnes Wallet par mois (selon les capacités de la plateforme), les e-mails de bienvenue et 50 e-mails gratuits par mois, le <b>Kit Marketing à imprimer</b> (affiche A6, sticker rond Ø 60 mm, sticker 50 × 50 mm, chevalet de table et tous formats PDF/CMYK), 10 crédits chaque mois, le support par e-mail et téléphone, ainsi que l’application mobile iOS et Android (bientôt disponible) — sans abonnement, sans engagement et sans carte bancaire. Un Kit physique (coffret avec 2 tampons NFC Stamup, affiche A5, flyer A6, stickers et carte de bienvenue) est proposé en option à <b>40 € TTC</b>, frais de livraison en sus. Un kit est offert avec les packs Bloom et Grow, livraison gratuite en France ; hors de France, les frais de livraison sont à la charge du commerçant.</p>
<p>Le pack <b>Bloom</b> coûte <b>29,99 €</b> et le pack <b>Grow</b> <b>59,99 €</b>, par mois et par commerce, hors taxes, tous deux avec <b>clients inscrits illimités</b> ainsi que les modules Avis Google et Magic Avis. Ils sont facultatifs : la demande est gratuite, et vous ne payez qu’après avoir expressément accepté avec nous de le démarrer. Le contenu de chaque pack figure sur la <a href="/tarifs/">page des tarifs</a>.</p>"""),
        ("compte", "Compte commerçant", f"""<p>Pour ouvrir un compte, vous devez être autorisé à agir pour le commerce. Vous vous engagez à :</p>
<ul><li>donner des informations exactes et les tenir à jour ;</li><li>garder secrets votre mot de passe et vos liens de connexion ;</li><li>nous prévenir rapidement à {MAIL} si vous pensez qu’une autre personne utilise votre compte.</li></ul>
<p>Vous êtes responsable de ce qui est fait depuis votre compte, y compris par votre équipe.</p>"""),
        ("programme", "Commerçants : votre programme de fidélité", """<p>Vous choisissez la récompense, le nombre de visites et les conditions. Vous vous engagez donc à :</p>
<ul><li>décrire clairement votre offre et remettre les récompenses gagnées par vos clients ;</li><li>traiter équitablement les visites et récompenses acquises si vous modifiez ou arrêtez votre programme, et prévenir vos clients avant ;</li><li>respecter les lois applicables à votre activité, notamment sur les promotions, les droits des consommateurs et les données personnelles ;</li><li>utiliser les données des clients uniquement pour gérer votre programme de fidélité et, lorsque la loi le permet, envoyer vos offres ;</li><li>envoyer des messages utiles et conformes à la loi, et respecter les clients qui coupent les notifications ;</li><li>ne jamais offrir de récompense en échange d’un avis Google, ni demander uniquement des avis positifs.</li></ul>"""),
        ("clients", "Clients : votre carte de fidélité", """<p>Votre carte est personnelle. Donnez des informations exactes et ne cumulez que les visites que vous avez vraiment faites. Certains commerces vérifient que vous êtes sur place avant de compter une visite.</p>
<p><b>Les récompenses sont offertes par le commerce, pas par Stamup.</b> Le commerce fixe les conditions, remet la récompense et répond aux questions sur ses produits et services. Les visites et les récompenses n’ont pas de valeur monétaire et ne peuvent être ni vendues ni cédées, sauf si le commerce indique le contraire.</p>
<p>Vous pouvez arrêter à tout moment et supprimer votre carte depuis la carte elle-même. Ses visites et récompenses sont alors perdues définitivement.</p>"""),
        ("usages", "Usages autorisés", """<p>Il est interdit de :</p>
<ul><li>créer de fausses cartes ou visites, ou contourner les contrôles anti-fraude ;</li><li>utiliser Stamup pour des contenus illégaux, trompeurs ou offensants, ou pour du spam ;</li><li>accéder au compte ou aux données d’une autre personne, ou essayer de le faire ;</li><li>perturber ou surcharger le service, ou en extraire les données en masse ;</li><li>copier ou revendre le service sans notre autorisation écrite.</li></ul>"""),
        ("contenus", "Contenus et propriété intellectuelle", """<p>La marque, le site, l’application et le code de Stamup nous appartiennent ou appartiennent à nos concédants. Vous pouvez les utiliser uniquement pour vous servir du service.</p>
<p>Les commerçants conservent tous les droits sur leur logo, leurs textes et leurs images. Vous nous autorisez à les héberger, les adapter et les afficher pour faire fonctionner votre carte, vos affiches et votre tableau de bord, tant que vous utilisez le service. Vous confirmez avoir le droit de les utiliser.</p>"""),
        ("donnees", "Données personnelles", """<p>Notre <a href="/confidentialite/">politique de confidentialité</a> explique quelles données nous utilisons, pourquoi, combien de temps nous les gardons et comment exercer vos droits. Les commerçants sont responsables de leur propre utilisation des données de leurs clients.</p>"""),
        ("application", "Application mobile et autres services", """<p>L’application pour les commerçants est disponible sur Android et iOS. Les règles de la boutique où vous la téléchargez s’appliquent aussi. Apple et Google ne sont pas responsables de l’application ni de son assistance.</p>
<p>Certaines fonctions dépendent d’autres prestataires, comme Google Wallet ou les notifications de votre téléphone. Leurs propres conditions s’appliquent et nous ne maîtrisons pas leur disponibilité.</p>"""),
        ("disponibilite", "Disponibilité et évolution du service", """<p>Nous faisons le nécessaire pour que Stamup reste disponible et sûr, mais nous ne pouvons pas promettre qu’il ne sera jamais interrompu ni exempt d’erreurs. Nous pouvons effectuer des opérations de maintenance et ajouter, modifier ou retirer des fonctions.</p>
<p>Si nous prévoyons de fermer le service ou de retirer une fonction essentielle, nous préviendrons les commerçants par e-mail dans un délai raisonnable, sauf si la loi ou un problème de sécurité nous oblige à agir plus vite.</p>"""),
        ("fermeture", "Fermeture du compte", f"""<p>Il n’y a pas d’engagement. Les commerçants peuvent fermer leur compte à tout moment en écrivant à {MAIL}. Avant la fermeture, prévenez vos clients et remettez les récompenses qu’ils ont gagnées.</p>
<p>Nous pouvons suspendre ou fermer un compte ou une carte qui enfreint gravement ou de façon répétée ces conditions, met en danger le service ou d’autres personnes, ou sert à frauder. Sauf urgence, nous vous contacterons d’abord pour que vous puissiez vous expliquer ou corriger le problème.</p>"""),
        ("responsabilite", "Responsabilité", """<p>Rien dans ces conditions ne limite une responsabilité que la loi interdit de limiter, notamment en cas de fraude, ou de décès ou de dommage corporel causé par une négligence. Les consommateurs conservent tous les droits que la loi leur accorde.</p>
<p>Sous cette réserve :</p>
<ul><li>nous ne sommes pas responsables des produits, services, offres ou récompenses d’un commerçant ;</li><li>nous ne sommes pas responsables des événements échappant raisonnablement à notre contrôle, comme une panne de réseau ;</li><li>envers les commerçants, nous ne répondons pas des pertes indirectes ni des pertes de bénéfices, de chiffre d’affaires ou de clientèle.</li></ul>"""),
        ("modifications", "Modification de ces conditions", """<p>Nous pouvons mettre à jour ces conditions quand le service ou la loi évolue. La date en haut de la page indique la dernière version. Si un changement est important, nous préviendrons les commerçants par e-mail avant son application. Si vous ne l’acceptez pas, vous pouvez cesser d’utiliser le service et fermer votre compte ou supprimer votre carte.</p>"""),
        ("droit", "Droit applicable et litiges", f"""<p>En cas de problème, écrivez-nous d’abord à {MAIL} : nous essaierons de le résoudre avec vous.</p>
<p>Ces conditions sont régies par le droit de l’Angleterre et du pays de Galles, dont les tribunaux sont compétents. Si vous êtes un consommateur, vous conservez la protection des lois impératives du pays où vous vivez et vous pouvez agir devant ses tribunaux.</p>"""),
        ("contact", "Nous contacter", f"""<p>Pour toute question sur ces conditions : {MAIL}.</p>"""),
    ],
}


def main():
    legal.URLS["en"]["terms"], legal.URLS["fr"]["terms"] = "/terms/", "/conditions/"
    for lang, doc in (("en", TERMS), ("fr", TERMS_FR)):
        legal.blog.write(os.path.join(legal.DOCS, legal.URLS[lang]["terms"].strip("/"), "index.html"), legal.legal_page(lang, doc, "terms"))


if __name__ == "__main__":
    main()
