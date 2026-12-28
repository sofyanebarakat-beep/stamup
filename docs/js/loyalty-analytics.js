// Google Tag Manager (and optionally GA4 directly) for the public pages (FR, EN, ES, IT, DE).
// Nothing is requested from Google until the visitor accepts. Not loaded on the app (/loyalty/),
// where merchants type their password.
// Events: page_view, loyalty_cta_click (a link to the sign-up form) and
// generate_lead (a request saved by signup.js). Never send form contents.
(function () {
  "use strict";

  // SB Marketing's own GA4 measurement ID ("G-…"). Empty = no banner, no tracking.
  // Do not reuse GTM-T875CVB from the other pages: that container is set up for tourdubloc.com.
  var GA_ID = "";
  // Stamup's Google Tag Manager container. Its tags run only after consent (ad storage stays denied).
  var GTM_ID = "GTM-WBPJ4NRF";

  window.sbLoyaltyTrack = function () {};
  var useGa = /^G-[A-Z0-9]+$/.test(GA_ID), useGtm = /^GTM-[A-Z0-9]+$/.test(GTM_ID);
  if (!useGa && !useGtm) return;

  var KEY = "sb-loyalty-consent";
  var MAX_AGE = 182 * 24 * 60 * 60 * 1000; // ask again after 6 months
  var pageLanguage = (document.documentElement.lang || "fr").toLowerCase().slice(0, 2);
  // The banner is in French or English: Spanish, Italian and German pages use the English one.
  var english = pageLanguage !== "fr";
  var text = english ? {
    label: "Cookie choice",
    body: "We would like to use Google audience measurement tools (Google Tag Manager and Google Analytics) to count visits and clicks to sign up. They are only used if you accept.",
    more: "Learn more", policy: "/en/privacy/#cookies", accept: "Accept", refuse: "Refuse", manage: "Manage my cookies"
  } : {
    label: "Choix des cookies",
    body: "Nous aimerions utiliser les outils de mesure d’audience de Google (Google Tag Manager et Google Analytics) pour compter les visites et les clics vers l’inscription. Ils ne sont utilisés que si vous acceptez.",
    more: "En savoir plus", policy: "/confidentialite/#cookies", accept: "Accepter", refuse: "Refuser", manage: "Gérer mes cookies"
  };
  var choice = readChoice();
  var loaded = false;
  var banner = null;

  function readChoice() {
    try {
      var saved = JSON.parse(localStorage.getItem(KEY) || "null");
      if (saved && Date.now() - saved.at < MAX_AGE) return saved.value;
    } catch (error) {}
    return null;
  }

  function gtag() { window.dataLayer.push(arguments); }

  function start() {
    if (useGa) window["ga-disable-" + GA_ID] = false;
    if (loaded) return;
    loaded = true;
    window.dataLayer = window.dataLayer || [];
    gtag("consent", "default", { analytics_storage: "granted", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" });
    gtag("js", new Date());
    if (useGa) {
      gtag("config", GA_ID, { cookie_expires: 395 * 24 * 60 * 60, cookie_update: false, allow_google_signals: false });
      load("https://www.googletagmanager.com/gtag/js?id=" + GA_ID);
    }
    if (useGtm) {
      window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      load("https://www.googletagmanager.com/gtm.js?id=" + GTM_ID);
    }
  }

  function load(src) {
    var script = document.createElement("script");
    script.async = true;
    script.src = src;
    document.head.appendChild(script);
  }

  function stop() {
    if (useGa) window["ga-disable-" + GA_ID] = true;
    var host = window.location.hostname.split(".");
    document.cookie.split(";").map(function (c) { return c.split("=")[0].trim(); }).filter(function (name) {
      return name === "_ga" || name.indexOf("_ga_") === 0 || name === "_gid" || name === "_gat" || name.indexOf("_gcl_") === 0;
    }).forEach(function (name) {
      var expired = name + "=; Max-Age=0; path=/";
      document.cookie = expired;
      for (var i = 0; i < host.length - 1; i += 1) document.cookie = expired + "; domain=." + host.slice(i).join(".");
    });
    // Tags already started on this page cannot be unloaded: reload it without them.
    if (loaded) window.location.reload();
  }

  function decide(value) {
    choice = value;
    try { localStorage.setItem(KEY, JSON.stringify({ value: value, at: Date.now() })); } catch (error) {}
    banner.hidden = true;
    value === "granted" ? start() : stop();
  }

  window.sbLoyaltyTrack = function (name, params) {
    if (choice !== "granted") return;
    var data = Object.assign({ page_language: pageLanguage }, params);
    if (useGa) gtag("event", name, data);
    // For GTM: a dataLayer event, usable as a "Custom event" trigger.
    if (useGtm) window.dataLayer.push(Object.assign({ event: name }, data));
  };

  // Every sign-up link, including the header button, carries its position in ?source=.
  document.addEventListener("click", function (event) {
    var link = event.target.closest && event.target.closest("a[href]");
    if (!link) return;
    var url = new URL(link.href, window.location.href);
    if ((url.origin !== window.location.origin && url.origin !== "https://app.stamup.app") || url.pathname === window.location.pathname) return;
    // Sign-up happens in the app: /loyalty/…#register (older pages still link to the redirect pages).
    var signup = url.pathname === "/loyalty/" ? url.hash === "#register" : /\/(inscription|signup|registro|iscrizione|anmeldung)\/$/.test(url.pathname);
    if (!signup) return;
    // The language switch on the sign-up page also points to a sign-up form.
    if (link.closest("[data-mobile-language], [hreflang]")) return;
    window.sbLoyaltyTrack("loyalty_cta_click", { cta_source: url.searchParams.get("source") || "main-button" });
  });

  function button(label, value) {
    var element = document.createElement("button");
    element.type = "button";
    element.textContent = label;
    element.addEventListener("click", function () { decide(value); });
    return element;
  }

  function build() {
    banner = document.createElement("section");
    banner.className = "lc-consent";
    banner.setAttribute("aria-label", text.label);
    banner.hidden = choice !== null;
    var copy = document.createElement("p");
    copy.textContent = text.body + " ";
    var more = document.createElement("a");
    more.href = text.policy;
    more.textContent = text.more;
    copy.appendChild(more);
    var actions = document.createElement("div");
    actions.append(button(text.refuse, "denied"), button(text.accept, "granted"));
    banner.append(copy, actions);
    document.body.appendChild(banner);

    // The sign-up page hides its footer: the link goes under the form panel there.
    var place = document.querySelector(".signup-panel");
    var policyLink = document.querySelector('.lc-footer a[href="' + text.policy + '"]');
    if (!place && !policyLink) return;
    var manage = document.createElement("button");
    manage.type = "button";
    manage.className = "lc-consent-manage";
    manage.textContent = text.manage;
    manage.addEventListener("click", function () {
      banner.hidden = false;
      banner.querySelector("button").focus();
    });
    place ? place.append(manage) : policyLink.after(manage);
  }

  if (choice === "granted") start();
  build(); // the script is deferred, so the page is parsed
}());
