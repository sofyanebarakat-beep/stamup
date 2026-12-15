#!/usr/bin/env python3
"""Builds docs/terms/index.html: the terms of service of Stamup (merchants, loyalty card customers, mobile app).

English only. Layout, footer and company details come from scripts/build-legal.py. Edit the texts below, then run:
npm run legal
"""
import importlib.util, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_spec = importlib.util.spec_from_file_location("build_legal", os.path.join(ROOT, "scripts", "build-legal.py"))
legal = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(legal)
EMAIL, COMPANY, COMPANY_NO = legal.EMAIL, legal.COMPANY, legal.COMPANY_NO
MAIL = f'<a href="mailto:{EMAIL}">{EMAIL}</a>'
URL = "/terms/"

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
        ("price", "Price", """<p>The free plan costs <b>€0</b>: no subscription, no commitment and no bank card. Merchants only pay for printing their own posters. The card is also free for customers.</p>
<p>If we offer paid options one day, you will only be charged if you expressly choose them. The current offer is on the <a href="/en/digital-loyalty-card/pricing/">pricing page</a>.</p>"""),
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


def main():
    legal.URLS["en"]["terms"] = legal.URLS["fr"]["terms"] = URL
    html = legal.legal_page("en", TERMS, "terms")
    html = re.sub(r'<link rel="alternate" hreflang="[^"]*" href="[^"]*">', "", html)  # one language only
    legal.blog.write(os.path.join(legal.DOCS, "terms", "index.html"), html)


if __name__ == "__main__":
    main()
