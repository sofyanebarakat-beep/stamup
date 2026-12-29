// Front-end checks of the Stamup loyalty app (docs/loyalty). The database and Edge Functions it uses are in the
// shared Supabase project, kept in the SbMarketing repo with their own tests.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../docs/', import.meta.url);
const file = async (path) => readFile(new URL(path, root), 'utf8');

test('loyalty application exposes login, client, admin and public card routes', async () => {
  for (const path of ['loyalty/index.html', 'loyalty/dashboard/index.html', 'loyalty/admin/index.html', 'loyalty/card/index.html']) {
    assert.match(await file(path), /<!doctype html>/i, path);
  }
});

test('client dashboard covers the complete loyalty workflow', async () => {
  const js = await file('loyalty/assets/client.js');
  for (const feature of ['overview', 'card', 'customers', 'visits', 'rewards', 'qr', 'settings', 'merchant_save_loyalty_card', 'data-offer']) assert.ok(js.includes(feature), feature);
  assert.match(js, /if\(!live\)await activateCard\(\)/, 'the activation click must put a new card online immediately');
  assert.doesNotMatch(js, /from\('loyalty_(programs|wallet_settings)'\)\.(update|upsert|insert)/, 'shops may not write to these tables: use the database functions');
});

test('a card with an offer goes online by itself, a suspended card does not', async () => {
  const [client, admin] = await Promise.all([file('loyalty/assets/client.js'), file('loyalty/assets/admin.js')]);
  const clientFn = client.match(/  var autoActivationTried=false;\n  async function activateReadyCard\(\)\{[\s\S]*?\n  \}/)[0];
  const adminFn = admin.match(/var autoActivationTried=\{\};\nasync function activateReadyCards\(\)\{[\s\S]*?\n\}/)[0];
  const runClient = async (status, version, owner = true) => {
    const state = { program: { status }, version }; let calls = 0;
    await new Function('state', 'ownsShop', 'activateCard', clientFn + ';return activateReadyCard()')(state, () => owner, async () => { calls++; return { status: 'active' }; });
    return [state.program.status, calls];
  };
  assert.deepEqual(await runClient('configuring', {}), ['active', 1]);
  assert.deepEqual(await runClient('suspended', {}), ['suspended', 0]);
  assert.deepEqual(await runClient('active', {}), ['active', 0]);
  assert.deepEqual(await runClient('configuring', null), ['configuring', 0]);
  assert.deepEqual(await runClient('configuring', {}, false), ['configuring', 0]);
  const saved = [], programs = [['a', 'configuring', 1], ['b', 'suspended', 1], ['c', 'active', 1], ['d', 'configuring', 0]].map(([id, status, offer]) => ({ id, status, offer }));
  await new Function('state', 'offerOf', 'saveCard', adminFn + ';return activateReadyCards()')({ programs }, (p) => p.offer, async (...a) => { saved.push(a); });
  assert.deepEqual(saved, [['a', 'active', 'automatic']]);
});

test('super admin is role protected and manages client access', async () => {
  const [js, adminHtml] = await Promise.all([file('loyalty/assets/admin.js'), file('loyalty/admin/index.html')]);
  assert.match(adminHtml, /data-route="email"/);
  for (const feature of ['is_platform_admin', 'create_client', 'send_access', 'open_dashboard', 'emailBroadcasts', 'send_custom_email', 'hi@stamup.app', 'contact@sbmarketing.fr', 'stamup-logo-animated-dark.gif', 'stamup-butterfly-yellow.png']) assert.ok(js.includes(feature), feature);
  for (const feature of ['data-lead-search', 'data-lead-filter', 'data-lead-remove', ".from('loyalty_access_leads').delete()", 'Toutes les demandes']) assert.ok(js.includes(feature), `lead organization missing: ${feature}`);
});

test('card design requests reach the super admin (shops now edit their card themselves)', async () => {
  const client = await file('loyalty/assets/client.js');
  const admin = await file('loyalty/assets/admin.js');
  assert.ok(client.includes('loyalty_card_design_requests'));
  assert.ok(admin.includes('loyalty_card_design_requests'));
  assert.ok(admin.includes('createSignedUrl'));
});

test('public card supports anonymous program lookup and enrollment', async () => {
  const js = await file('loyalty/assets/card.js');
  assert.match(js, /get_public_loyalty_program/);
  assert.match(js, /public_enroll_loyalty/);
  assert.match(js, /public_loyalty_card/);
});

test('loyalty app exposes fraud protection and visit-triggered Google reviews', async () => {
  const dashboard = await file('loyalty/assets/client.js');
  const card = await file('loyalty/assets/card.js');
  for (const feature of ['save_my_loyalty_features', 'rapid_scan_blocked', 'Avis Google', 'Protection anti-fraude']) assert.ok(dashboard.includes(feature), feature);
  assert.match(card, /google_review_url/);
});

test('client dashboard exposes all 5 modules in order with feature gating and first-login password change', async () => {
  const html = await file('loyalty/dashboard/index.html');
  const js = await file('loyalty/assets/client.js');
  const idx = ['data-route="card"', 'data-feature="analytics"', 'data-feature="seo_geo"', 'data-feature="social_media"', 'data-feature="content_calendar"', 'data-feature="credits"'].map(token => html.indexOf(token));
  assert.ok(idx[0] > 0 && idx.every((value, i) => i === 0 || idx[i - 1] < value), 'sidebar order');
  for (const token of ['featureEnabled', 'data-an-tab', 'data-an-period', 'traffic_sources', 'client_analytics_entries', 'client_credit_requests', 'client_reply_credit_request', 'kwList', 'respond_to_content_calendar', 'workspace-notifications', 'checkFirstLoginPassword', 'createSignedUrl']) {
    assert.ok(js.includes(token), `missing ${token} in client.js`);
  }
  assert.doesNotMatch(js, /sof\.barakat@gmail\.com/i, 'email must not be hardcoded in client.js');
});

test('super admin exposes Client features, Content Calendar, and SEO/Social reporting modules', async () => {
  const html = await file('loyalty/admin/index.html');
  const adminJs = await file('loyalty/assets/admin.js');
  const wsJs = await file('loyalty/assets/admin-workspace.js');
  for (const route of ['data-route="features"', 'data-route="content"', 'data-route="reports"', 'data-route="credits"']) {
    assert.ok(html.includes(route), `missing ${route} in admin/index.html`);
  }
  assert.ok(adminJs.includes('StamupAdminWorkspace'));
  assert.ok(adminJs.includes('client_credit_requests'));
  for (const token of ['client_feature_access', 'client_analytics_entries', 'client_credit_balances', 'creditRequests', 'admin_update_credit_request', 'data-seed-analytics', 'content_calendar_admin_notes', 'content_calendar_versions', 'content_calendar_audit_log', 'workspace-notifications', 'seo_geo_metrics', 'social_media_metrics']) {
    assert.ok(wsJs.includes(token), `missing ${token} in admin-workspace.js`);
  }
  assert.doesNotMatch(wsJs, /sof\.barakat@gmail\.com/i, 'email must not be hardcoded in admin-workspace.js');
});

test('reviews, ads, team and support chat are wired in the client and super admin', async () => {
  const clientJs = await file('loyalty/assets/client.js');
  for (const token of ['data-google-connect', 'adsView', 'data-ads-tab', 'teamView', 'client-team', 'staffMembership', 'chatView', 'send_support_message']) {
    assert.ok(clientJs.includes(token), `missing ${token} in client.js`);
  }
  const [wsJs, adminJs] = await Promise.all([file('loyalty/assets/admin-workspace.js'), file('loyalty/assets/admin.js')]);
  for (const token of ['google_reviews', 'client_google_reviews_metrics', 'client_ads_entries', 'data-seed-ads', 'renderChat', 'support_chat', 'StamupPacks.select', 'StamupPacks.assign']) {
    assert.ok(wsJs.includes(token), `missing ${token} in admin-workspace.js`);
  }
  assert.match(wsJs, /data-feat=/, 'individual feature toggles available in admin #features');
  assert.match(wsJs, /name="send_email"[\s\S]*action:\s*'send_custom_email'/);
  assert.match(adminJs, /invoke:\s*invoke[\s\S]*buildEmailHtml:\s*buildEmailHtml/);
});

test('manual clients discover inactive modules and activate pack modules or request activation', async () => {
  const [clientJs, css] = await Promise.all([
    file('loyalty/assets/client.js'),
    file('loyalty/assets/dashboard.css'),
  ]);
  for (const token of ['created_by_admin', 'featureIncluded', 'activated_modules', 'data-activate-module', 'featureActive', 'activationView', 'feature_activation_requested', 'Tous les services Stamup']) {
    assert.ok(clientJs.includes(token), `missing ${token} in client activation flow`);
  }
  assert.match(css, /feature-discovery-card/);
  assert.match(css, /is-feature-locked/);
  assert.match(clientJs, /initSidebarSections/);
  assert.match(clientJs, /sb-nav-seen-/);
  assert.match(css, /sbx-nav-activate/);
  assert.doesNotMatch(await file('loyalty/dashboard/index.html'), /data-route="team"/);
});

test('public pages: one canonical on stamup.app, and the sitemap lists only indexable pages', async () => {
  const sitemap = await file('sitemap.xml');
  for (const [, loc] of sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)) {
    const html = await file(new URL(loc).pathname.slice(1) + 'index.html');
    assert.equal(html.match(/rel="canonical" href="([^"]+)"/)[1], loc, loc);
    assert.doesNotMatch(html, /name="robots" content="[^"]*noindex/, loc);
  }
});

test('blog: every article has valid structured data, a canonical URL and a place on the blog page', async () => {
  const { readdir } = await import('node:fs/promises');
  const blog = await file('blog/index.html');
  const slugs = (await readdir(new URL('blog/', root), { withFileTypes: true })).filter(d => d.isDirectory()).map(d => d.name);
  assert.ok(slugs.length >= 2, 'at least two articles');
  for (const slug of slugs) {
    const html = await file(`blog/${slug}/index.html`);
    assert.match(html, new RegExp(`<link rel="canonical" href="https://stamup.app/blog/${slug}/">`), slug);
    const types = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)].flatMap(([, json]) => JSON.parse(json)['@graph'].map(n => n['@type']));
    for (const type of ['BlogPosting', 'BreadcrumbList']) assert.ok(types.includes(type), `${slug}: ${type}`);
    assert.equal((html.match(/<h1[ >]/g) || []).length, 1, `${slug}: one h1`);
    assert.ok(blog.includes(`href="/blog/${slug}/"`), `${slug} listed on /blog/`);
  }
});

test('public pages: Stamup organization, legal pages on stamup.app, and a Stamup 404 page', async () => {
  const sitemap = await file('sitemap.xml');
  for (const loc of ['/mentions-legales/', '/confidentialite/', '/en/legal-notice/', '/en/privacy/']) {
    assert.ok(sitemap.includes(`<loc>https://stamup.app${loc}</loc>`), `${loc} in sitemap`);
  }
  for (const [, loc] of sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)) {
    const html = await file(new URL(loc).pathname.slice(1) + 'index.html');
    const nodes = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)].flatMap(([, json]) => JSON.parse(json)['@graph']);
    assert.ok(nodes.some(n => n['@type'] === 'Organization' && n['@id'] === 'https://stamup.app/#organization' && n.name === 'Stamup'), `${loc}: Stamup Organization`);
    assert.doesNotMatch(html, /sbmarketing\.fr\/(en\/)?(politique-de-confidentialite|acces-aux-donnees|consentement-aux-cookies)/, `${loc}: legal links stay on stamup.app`);
  }
  const notFound = await file('404.html');
  assert.match(notFound, /noindex/);
  assert.doesNotMatch(notFound, /location\.replace\("https:\/\/www\.sbmarketing\.fr/, '404 no longer sends visitors to sbmarketing.fr');
  assert.match(await file('loyalty/assets/card.js'), /\/confidentialite\/#carte-fidelite/);
  assert.match(await file('confidentialite/index.html'), /id="carte-fidelite"[\s\S]*id="cookies"[\s\S]*id="droits"/);
  // Google's review of the app reads this section.
  for (const page of ['confidentialite', 'en/privacy', 'privacy-policy']) assert.match(await file(`${page}/index.html`), /id="google-business"[\s\S]*api-services-user-data-policy[\s\S]*Limited Use/, page);
  // Address given to the app stores.
  assert.match(await file('privacy-policy/index.html'), /rel="canonical" href="https:\/\/stamup\.app\/en\/privacy\/"[\s\S]*id="app"[\s\S]*id="rights"/);
  assert.match(await file('en/privacy/index.html'), /id="loyalty-card"[\s\S]*id="cookies"[\s\S]*id="rights"/);
});

test('Sign-up phone field keeps every digit typed one by one', async () => {
  const { readFileSync } = await import('node:fs');
  const js = readFileSync(new URL('../docs/loyalty/assets/auth.js', import.meta.url), 'utf8');
  const start = js.indexOf('var STRIP_ZERO_CC');
  const source = js.slice(start, js.indexOf('function updateFieldValid', start));
  const format = new Function(source + '; return formatLocalPhone;')();
  const type = (keys, cc) => [...keys].reduce((value, key) => format(value + key, cc), '');
  for (const cc of ['FR', 'MA', 'BE', 'CH']) {
    assert.equal(type('612345678', cc), '6 12 34 56 78');
    assert.equal(type('0612345678', cc), '6 12 34 56 78');
    assert.equal(format('06 12 34 56 78', cc), '6 12 34 56 78');
  }
  assert.equal(type('6123', 'FR'), '6 12 3');
  assert.equal(type('5551234567', 'US'), '555 123 456 7');
});

test('Supabase queries are never chained with .catch(), which they do not have', async () => {
  for (const name of ['client', 'admin', 'admin-workspace', 'auth', 'push', 'card']) {
    const js = await file(`loyalty/assets/${name}.js`);
    for (const { index } of js.matchAll(/\.rpc\(/g)) {
      let i = index + 4, depth = 0;
      do { if (js[i] === '(') depth++; else if (js[i] === ')') depth--; i++; } while (depth && i < js.length);
      assert.doesNotMatch(js.slice(i, i + 20), /^\s*\.(catch|finally)\(/, `${name}.js: ${js.slice(index, index + 60)}`);
    }
  }
});

test('Welcome window: each activity gets its own card', async () => {
  const js = await file('loyalty/assets/client.js');
  const norm = js.match(/  function norm\(.*\n/)[0];
  const source = js.slice(js.indexOf('  var BIZ_PRESETS'), js.indexOf('  // First card of a shop'));
  const { BIZ_PRESETS, match } = new Function(`${norm}${source};return { BIZ_PRESETS, match: matchBizPreset }`)();
  for (const preset of BIZ_PRESETS) assert.equal(match(preset[0]), preset, preset[0]);
  const reward = text => (match(text) || [])[0];
  assert.match(reward('Salon de coiffure'), /^Coiffeur/);
  assert.match(reward('Barbershop'), /^Barbier/);
  assert.match(reward('coufee'), /^Café/);
  assert.match(reward('Tatouage'), /^Tatoueur/);
  assert.match(reward('Electrician'), /^Électricien/);
  assert.equal(reward('Souffleur de verre'), undefined);
});

test('Google connection: shown in Avis Google and Super Admin, and the return page hides the code before loading anything', async () => {
  const [client, workspace, google, page] = await Promise.all(['loyalty/assets/client.js', 'loyalty/assets/admin-workspace.js', 'loyalty/assets/google.js', 'loyalty/google/callback/index.html'].map(file));
  assert.match(client, /StamupGoogle\.mount/); assert.match(workspace, /StamupGoogle\.admin/);
  for (const path of ['loyalty/dashboard/index.html', 'loyalty/admin/index.html']) assert.match(await file(path), /google\.js\?v=\d+/, path);
  for (const label of ['Connecter mon compte Google', 'Reconnecter Google', 'Déconnecter Google', 'Configuration requise', 'En attente de Google', 'Droits insuffisants', 'Dernière synchronisation']) assert.ok(google.includes(label), label);
  assert.match(google, /save_my_google_locations/); assert.match(google, /admin_google_locations/);
  assert.doesNotMatch(google, /refresh_token|access_token|code_verifier|client_secret/);
  assert.ok(page.indexOf('history.replaceState') > 0 && page.indexOf('history.replaceState') < page.search(/<script src=|<link /), 'address cleaned first');
  assert.match(page, /name="referrer" content="no-referrer"/); assert.match(page, /noindex/); assert.match(page, /detectSessionInUrl:false/);
});

test('mobile app: every script and style of the dashboard is in its bundle list', async () => {
  const { readFile } = await import('node:fs/promises');
  const build = await readFile(new URL('../mobile/stamup-merchant/scripts/build-web.mjs', import.meta.url), 'utf8');
  for (const [, name] of (await file('loyalty/dashboard/index.html')).matchAll(/\/loyalty\/assets\/([\w-]+\.(?:js|css))/g)) assert.ok(build.includes(`'${name}'`), `${name} missing from build-web.mjs`);
});

test('terms: both languages, linked from the footers and from every sign-up form', async () => {
  const [fr, en] = await Promise.all(['conditions/index.html', 'terms/index.html'].map(file));
  assert.equal((fr.match(/<h2 id="(?!toc)/g) || []).length, (en.match(/<h2 id="(?!toc)/g) || []).length, 'same sections');
  for (const page of [fr, en]) assert.ok(page.includes('hreflang="fr" href="https://stamup.app/conditions/"') && page.includes('hreflang="en" href="https://stamup.app/terms/"'));
  for (const page of ['index.html', 'tarifs/index.html']) assert.match(await file(page), /href="\/conditions\/"/, page);
  for (const page of ['en/digital-loyalty-card/index.html', 'es/tarjeta-fidelizacion-digital/index.html']) assert.match(await file(page), /href="\/terms\/"/, page);
  for (const page of ['loyalty/assets/auth.js', 'loyalty/assets/card.js']) { const js = await file(page); assert.match(js, /\/conditions\//); assert.match(js, /\/terms\//); assert.doesNotMatch(js, /politique-de-confidentialite/); }
});

test('Google figures: the report form never proposes a number, and the opened shop space is marked before any reading', async () => {
  const [workspace, client] = await Promise.all(['loyalty/assets/admin-workspace.js', 'loyalty/assets/client.js'].map(file));
  assert.doesNotMatch(workspace, /rev\.\w+ \|\| [\d.]+/);
  assert.ok(client.indexOf("rpc('mark_admin_view')") > 0 && client.indexOf("rpc('mark_admin_view')") < client.indexOf('async function load('));
});

test('Google connected by Stamup: the Super Admin chooses the business, and the return page goes back to the right dashboard', async () => {
  const [google, page] = await Promise.all(['loyalty/assets/google.js', 'loyalty/google/callback/index.html'].map(file));
  assert.match(google, /admin_save_google_location/); assert.match(google, /Géré par Stamup/); assert.match(google, /Demander au client/);
  assert.match(page, /stamup_google_admin[\s\S]*\/loyalty\/admin\/#features[\s\S]*\/loyalty\/dashboard\/#reviews/);
  assert.doesNotMatch(page, /setItem\([^)]*(answer|code|state)/, 'Google’s answer is never stored');
});

test('Google reviews and statistics: read through the database rules, hidden without the shop’s agreement, and never filled with invented figures', async () => {
  const google = await file('loyalty/assets/google.js');
  for (const part of ['google_reputation_summary', 'google_reviews_page', 'client_google_metrics_daily', 'Statistiques de la fiche', 'Sans réponse']) assert.ok(google.includes(part), part);
  assert.match(google, /o\.adminView&&!own&&shared===false/); assert.match(google, /esc\(x\.comment\)/); assert.match(google, /esc\(x\.reply_comment\)/);
  assert.match(await file('loyalty/assets/client.js'), /data-google-data/);
});

test('Google statistics chart: same chart as Analytics, live history, and a missing figure is never shown as zero', async () => {
  const [google, client] = await Promise.all(['loyalty/assets/google.js', 'loyalty/assets/client.js'].map(file));
  assert.match(client, /chart:enhanceChart,growth:growthBadge/);
  for (const part of ["call(o.db,'statistics')", 'ov-chart-panel', 'Semaine', '12 mois', 'Pas de données Google', 'Pas encore de données', 'dernier jour connu']) assert.ok(google.includes(part), part);
});

test('Google star breakdown: counted from the real reviews, says when some are missing, and filters the list', async () => {
  const google = await file('loyalty/assets/google.js');
  for (const part of ['by_rating', 'data-google-star', 'Répartition calculée sur', 'aria-pressed']) assert.ok(google.includes(part), part);
});

test('Google new reviews: monthly chart, reply on Google, and automatic replies only with the shop’s own agreement', async () => {
  const [google, client, fr, en] = await Promise.all(['loyalty/assets/google.js', 'loyalty/assets/client.js', 'confidentialite/index.html', 'privacy-policy/index.html'].map(file));
  for (const part of ['google_reviews_by_month', 'Avis reçus par mois', 'https://business.google.com/reviews', 'Répondre sur Google', 'J’autorise Stamup à publier ces réponses en mon nom']) assert.ok(google.includes(part), part);
  assert.match(google, /auto&&!field\('consent'\)\.checked/); assert.match(google, /off=o\.adminView&&!own/); assert.match(client, /alertsSeen\('#reviews'\);/);
  assert.match(fr, /réponses automatiques[^.]*désactivée par défaut/); assert.match(en, /automatic replies[^.]*off by default/);
});

test('Magic Avis: every customer sees both the Google and the private button, the rating is opt-in, and results are real totals', async () => {
  const [magic, google, client, card, fr, en] = await Promise.all(['loyalty/assets/magic.js', 'loyalty/assets/google.js', 'loyalty/assets/client.js', 'loyalty/assets/card.js', 'confidentialite/index.html', 'privacy-policy/index.html'].map(file));
  for (const part of ['my_magic_report', 'loyalty_customer_messages', 'p_push_enabled', 'p_goal', 'p_show_rating', 'esc(x.body)', 'Google ne dit pas qui a écrit']) assert.ok(magic.includes(part), part);
  assert.match(magic, /a\.show_google_rating\?' checked':''/); assert.match(magic, /ctx\.adminView\?' disabled'/); assert.match(google, /plot:plot/); assert.match(client, /alertsSeen\('#magic'\)/);
  for (const part of ['public_loyalty_write', 'public_loyalty_email_consent', 'public_loyalty_extras', 'reward_used_at']) assert.ok(card.includes(part), part);
  const page = card.slice(card.indexOf('data-review-link'), card.indexOf('data-write-message'));
  assert.match(page, /data-write-open/); assert.doesNotMatch(page, /rating|stars/);
  assert.match(fr, /messages que vous écrivez au commerce/); assert.match(en, /messages you write to the business/);
});

test('Magic Avis: review page on the card, e-mail only with an unticked optional box, and one-click unsubscribe', async () => {
  const [magic, client, card, page, stop, fr, en] = await Promise.all(['loyalty/assets/magic.js', 'loyalty/assets/client.js', 'loyalty/assets/card.js', 'loyalty/dashboard/index.html', 'loyalty/stop/index.html', 'confidentialite/index.html', 'privacy-policy/index.html'].map(file));
  assert.match(page, /href="#magic"/); assert.match(page, /magic\.js\?v=/); assert.match(client, /magic:magicView/);
  assert.match(page, /data-reviews-group[\s\S]*href="#reviews"[\s\S]*data-reviews-sub[\s\S]*href="#magic"/);
  assert.doesNotMatch(page.slice(page.indexOf('Marketing'), page.indexOf('data-client-services')), /href="#magic"/);
  assert.match(client, /if\(routeName==='magic'\)return state\.features\.loyalty!==false&&state\.features\.google_reviews===true/);
  assert.match(client, /if\(routeName==='reviews'\)return state\.features\.google_reviews===true/);
  for (const part of ['save_my_magic_reviews', 'Google l’interdit', 'Uniquement aux clients qui ont accepté']) assert.ok(magic.includes(part), part);
  assert.match(card, /<input type="checkbox" name="mails">/); assert.match(card, /p_email_marketing:f\.elements\.mails\.checked/); assert.match(card, /public_loyalty_review_opened/);
  assert.match(stop, /method:'POST'/); assert.match(fr, /une seule demande d’avis Google/); assert.match(en, /single request for a Google review/);
});

test('packs: same three selectable packs and prices in the dashboard and on every public page, no price in the mobile app', async () => {
  const load = async (native) => {
    const window = native ? { Capacitor: { isNativePlatform: () => true } } : {};
    new Function('window', 'document', await file('loyalty/assets/packs.js'))(window, {});
    return window.StamupPacks;
  };
  const packs = await load(false);
  assert.deepEqual(packs.LIST.map((p) => [p.id, p.price]), [['stamp', 0], ['bloom', 29.99], ['grow', 59.99]]);
  assert.equal(packs.get('stamp').maxCustomers, 100);
  assert.equal(packs.get('stamp').maxWalletCampaigns, 2);
  assert.equal(packs.get('stamp').maxEmailsPerMonth, 100);
  assert.equal(packs.get('stamp').monthlyCredits, 10);
  assert.equal(packs.get('bloom').maxCustomers, null);
  assert.equal(packs.get('grow').maxCustomers, null);
  assert.equal(packs.customerLimit({ pack: 'stamp' }), 100);
  assert.equal(packs.customerLimit({ pack: 'bloom' }), null);
  assert.equal(packs.customerLimit({ pack: 'grow' }), null);
  assert.equal(packs.isCustomShop('Boucherie de la Gare'), true);
  assert.equal(packs.isCustomShop('Une autre boucherie'), false);
  const stampItems = packs.get('stamp').items.join('\n');
  for (const part of ['100 clients inscrits', 'portefeuilles mobiles', '2 campagnes Wallet', '100 e-mails gratuits', 'bienvenue', 'Kit Marketing', 'Kit à imprimer gratuit', 'Kit physique', '10 crédits', 'iOS & Android', 'téléphone']) {
    assert.ok(stampItems.includes(part), `Stamp item missing: ${part}`);
  }
  assert.doesNotMatch(stampItems, /avis Google/i);
  const bloomItems = packs.get('bloom').items.join('\n');
  assert.match(bloomItems, /Avis Google/);
  assert.match(bloomItems, /Magic Avis/);
  // Same lists as admin_set_client_pack() in the SbMarketing repo.
  const bloom = ['analytics', 'google_reviews', 'support_chat', 'team'];
  assert.deepEqual([...packs.get('bloom').features].sort(), bloom);
  assert.deepEqual([...packs.get('grow').features].sort(), [...bloom, 'ads', 'content_calendar', 'seo_geo', 'social_media'].sort());

  for (const path of ['index.html', 'tarifs/index.html', 'conditions/index.html', 'terms/index.html', 'en/digital-loyalty-card/index.html', 'en/digital-loyalty-card/pricing/index.html',
    'es/tarjeta-fidelizacion-digital/index.html', 'it/carta-fedelta-digitale/index.html', 'de/digitale-kundenkarte/index.html']) {
    const html = await file(path);
    for (const name of ['Stamp', 'Bloom', 'Grow']) assert.ok(html.includes(name), `${path}: ${name}`);
    assert.match(html, /\b59[.,]99/, path);
    assert.match(html, /\b29[.,]99/, path);
    assert.match(html, /(?<!\d)50(?:<\/b>)? (?:clients inscrits|registered customers|clientes registrados|clienti registrati|registrierte Kunden)/, `${path}: 50 registered customers cap on Stamp`);
    assert.doesNotMatch(html, /\b100(?: |&nbsp;)(?:<b>)?(?:clients|registered|customers|clientes|clienti|registrierte|e-mails?|free|correos|kostenlose)/, `${path}: old Stamp limit`);
  }
  const [frPricing, enPricing] = await Promise.all([file('tarifs/index.html'), file('en/digital-loyalty-card/pricing/index.html')]);
  for (const token of ['mobile wallets', '2 campagnes Wallet', '50 e-mails gratuits', 'E-mails de bienvenue', 'Kit Marketing', 'Kit à imprimer gratuit', 'Kit physique', 'Magic Avis', 'iOS &amp; Android', 'e-mail et téléphone', 'id="p-tarif"', 'id="p-loyalty"', 'id="p-kit"', 'id="p-comms"', 'id="p-reviews"', 'id="p-analytics"', 'id="p-growth"', 'id="p-support"']) {
    assert.ok(frPricing.includes(token), `tarifs/index.html missing: ${token}`);
  }
  for (const token of ['Add loyalty cards to mobile wallets', 'Automatic points and stamp updates', 'Card-related notifications', '2 Wallet campaigns per month', '50 free emails per month', 'Welcome emails', 'Automatic welcome emails, with your Google review link (coming soon)', 'Marketing Kit', 'Printable Kit', 'Physical Kit', 'Magic Avis', 'iOS &amp; Android application (coming soon)', 'Email and phone support', '10 credits every month', 'Google review prompts', 'id="p-tarif"', 'id="p-loyalty"', 'id="p-kit"', 'id="p-comms"', 'id="p-reviews"', 'id="p-analytics"', 'id="p-growth"', 'id="p-support"']) {
    assert.ok(enPricing.includes(token), `pricing/index.html missing: ${token}`);
  }
  // A full Stamp shop writes to us: packs cannot be bought online yet.
  assert.equal(frPricing.split('contactez-nous pour changer de pack').length, 3);
  assert.equal(enPricing.split('contact us to upgrade').length, 3);
  assert.ok(!enPricing.includes('</tr></tr>'), 'pricing/index.html should not contain duplicate </tr>');

  const render = (api, state = { features: { pack: 'bloom' }, creditRequests: [] }) => {
    const box = { innerHTML: '', querySelectorAll: () => [] };
    api.render({ box, state, esc: String, head: () => '', icon: () => '' });
    return box.innerHTML;
  };
  assert.match(render(packs), /59,99/);
  const customPack = render(packs, { features: { pack: 'grow' }, profile: { business_name: 'Boucherie de la Gare' }, creditRequests: [] });
  assert.match(customPack, /250,00 €/);
  assert.doesNotMatch(customPack, /\b(?:HT|TTC)\b/);
  assert.match(render(packs, { features: { pack: 'stamp' }, creditRequests: [], members: new Array(100) }), /100 \/ 100/);
  assert.doesNotMatch(render(await load(true), { features: { pack: 'stamp' }, creditRequests: [], members: new Array(100) }), /€/);
  assert.match(packs.summary({ pack: 'stamp' }, 42), /42 \/ 100/);
  assert.match(packs.summary({ pack: 'bloom' }, 142), /illimit/i);
  const [client, card, dashboard] = await Promise.all(['loyalty/assets/client.js', 'loyalty/assets/card.js', 'loyalty/dashboard/index.html'].map(file));
  assert.match(client, /customerLimit\(state\.features\)/);
  assert.match(client, /customActivationPreview/);
  assert.match(client, /customFeatureActive/);
  assert.match(client, /MODULE DISPONIBLE IMMÉDIATEMENT/);
  assert.match(client, /feature_activation_requested/);
  for (const route of ['overview','card','customers','visits','rewards','qr','email','geopush','push','protection']) assert.match(client, new RegExp(route+":'loyalty'"));
  assert.match(client, /overview:\['Accueil et programme Fidélité'/);
  assert.match(client, /email:\['Marketing'/);
  assert.match(client, /Quota du pack Stamp/);
  assert.match(card, /customer_limit_reached/);
  assert.match(card, /customer_limit/);
  assert.match(dashboard, /assets\/packs\.js/);
  assert.match(dashboard, /href="#pack"/);
  assert.match(await file('loyalty/admin/index.html'), /assets\/packs\.js/);
});

test('Kit Marketing: keeps #qr route, two areas (printable free & physical paid), and both PDF download paths work', async () => {
  const [dashboard, client, admin, css, cardViewSrc, posterSrc] = await Promise.all([
    file('loyalty/dashboard/index.html'),
    file('loyalty/assets/client.js'),
    file('loyalty/assets/admin.js'),
    file('loyalty/assets/dashboard.css'),
    file('loyalty/assets/card-view.js'),
    file('loyalty/assets/poster.js'),
  ]);

  // 1. Navigation & route preservation
  assert.match(dashboard, /data-route="qr"[\s\S]*<span>Kit Marketing<\/span>/);
  assert.match(dashboard, /href="#qr">Kit Marketing<\/a>/);
  assert.match(admin, /'#qr':'Kit Marketing'/);
  assert.match(client, /qr:'Kit Marketing'/);

  // 2. Both Kit Marketing areas + preserved 3-step customization editor + disabled checkout guard
  for (const token of [
    'Kit à imprimer — Gratuit', 'Kit physique — Payant', 'Personnaliser mes supports',
    'data-kit-print', 'data-kit-physical', 'data-quick-pdf', 'data-quick-cmyk', 'data-quick-preview',
    'data-kit-top', 'data-kit-pdf', 'data-kit', 'data-print', 'data-all',
    'Tampon NFC Stamup', 'Présentoir fidélité A6 imprimé', 'Stickers vitrine imprimés',
    'Carte de bienvenue & emballage de marque', 'data-kit-qty', 'data-order-kit',
    'Commande pas encore disponible', "Modèle", "Format", "Titre & PDF", 'round60', 'sticker5',
  ]) {
    assert.ok(client.includes(token), `client.js missing: ${token}`);
  }
  assert.match(client, /checkoutUrl:null/);
  for (const cls of ['.km-section', '.km-print-grid', '.km-physical-grid', '.km-order-box']) {
    assert.ok(css.includes(cls), `dashboard.css missing: ${cls}`);
  }

  // 3. Execute poster.js and verify both PDF download paths (standard RGB pdf & CMYK printPdf)
  const pdfSaved = [];
  const printSaved = [];
  const blobs = [];
  const ctx2d = (w, h) => ({
    translate() {}, fillRect() {}, strokeRect() {}, beginPath() {}, moveTo() {}, lineTo() {}, arc() {}, arcTo() {}, closePath() {},
    fill() {}, stroke() {}, save() {}, restore() {}, clip() {}, rotate() {}, drawImage() {}, fillText() {}, setLineDash() {},
    createRadialGradient: () => ({ addColorStop() {} }),
    measureText: (t) => ({ width: String(t || '').length * 8 }),
    getImageData: (_x, _y, width, height) => ({ data: new Uint8ClampedArray((width || w || 4) * (height || h || 4) * 4) }),
  });
  const fakeDoc = () => {
    const el = {
      width: 0, height: 0, style: {}, href: '', download: '',
      getContext: () => ctx2d(el.width, el.height),
      toDataURL: () => 'data:image/jpeg;base64,test',
      click() { printSaved.push({ href: el.href, download: el.download }); },
      remove() {},
    };
    return el;
  };
  const anchor = [];
  const document = {
    head: { appendChild() {} },
    body: { appendChild(el) { anchor.push(el); } },
    createElement: () => fakeDoc(),
  };
  const rgbPages = [];
  const cmykPages = [];
  const cmykColorspaces = [];
  const window = {
    QRCode: Object.assign(function QR() {
      this._oQRCode = { getModuleCount: () => 21, isDark: (r, c) => (r + c) % 2 === 0 };
    }, { CorrectLevel: { M: 0 } }),
    jspdf: {
      jsPDF: function FakeJsPdf(opts) {
        rgbPages.push({ format: opts.format, orientation: opts.orientation });
        return {
          addPage(format, orientation) { rgbPages.push({ format, orientation }); },
          addImage() {},
          save(filename) { pdfSaved.push(filename); },
        };
      },
    },
    PDFLib: {
      StandardFonts: { Helvetica: 'Helvetica' },
      cmyk: (c, m, y, k) => ({ c, m, y, k }),
      pushGraphicsState: () => 'q',
      popGraphicsState: () => 'Q',
      concatTransformationMatrix: () => 'cm',
      drawObject: () => 'Do',
      setLineWidth: () => 'w',
      moveTo: () => 'm',
      appendBezierCurve: () => 'c',
      closePath: () => 'h',
      stroke: () => 'S',
      PDFName: { of: (n) => n },
      PDFNumber: { of: (n) => n },
      PDFOperator: { of: (op, args) => ({ op, args }) },
      PDFOperatorNames: { StrokingColorspace: 'CS', StrokingColorN: 'SCN' },
      PDFDocument: {
        async create() {
          return {
            setTitle() {}, setCreator() {}, setProducer() {},
            embedFont: async () => ({ widthOfTextAtSize: (s) => String(s || '').length * 3 }),
            context: {
              flateStream: (data, meta) => ({ data, meta }),
              obj: (v) => v,
              register: (v) => v,
            },
            addPage(dims) {
              const colorSpaces = { get: () => null, set: (k) => cmykColorspaces.push(k) };
              const resources = { lookup: (k) => (k === 'ColorSpace' ? colorSpaces : null), set() {} };
              const page = {
                getWidth: () => dims[0],
                getHeight: () => dims[1],
                node: { newXObject: (_name, ref) => ref, normalizedEntries: () => ({ Resources: resources }) },
                pushOperators() {}, setBleedBox() {}, setTrimBox() {}, setArtBox() {},
                drawLine() {}, drawText() {},
              };
              cmykPages.push({ dims });
              return page;
            },
            save: async () => new Uint8Array([37, 80, 68, 70]),
          };
        },
      },
    },
  };
  const URL = { createObjectURL: (blob) => { blobs.push(blob); return 'blob:test-pdf'; }, revokeObjectURL() {} };
  new Function('window', 'document', cardViewSrc)(window, document);
  new Function('window', 'document', 'URL', posterSrc)(window, document, URL);

  const P = window.LoyaltyPoster;
  assert.ok(P.SIZES.some((x) => x[0] === 'round60' && x[3] === 60 && x[4] === 60 && x[6] === 'round'));
  assert.equal(P.dims(P.SIZES.find((x) => x[0] === 'round60')), 'Ø 6 cm');
  for (const id of ['a6', 'round60', 'sticker5', 'tent']) assert.ok(P.KIT.ids.includes(id), `KIT missing ${id}`);

  const data = await P.prepare({
    business: 'Boucherie de la Gare',
    name: 'Carte Fidélité',
    reward: '5 € offerts',
    required: 10,
    color: '#171717',
    accent: '#F1CA4B',
    logo: '',
    url: 'https://stamup.app/carte/test',
  });

  // Path 1: Standard RGB PDF (individual A6 & complete printable kit)
  await P.pdf(data, 'color', ['a6'], 'affiche-fidelite-color-a6.pdf');
  await P.pdf(data, 'color', P.KIT.ids, 'kit-fidelite-test.pdf');
  assert.deepEqual(pdfSaved, ['affiche-fidelite-color-a6.pdf', 'kit-fidelite-test.pdf']);
  assert.equal(rgbPages.length, 1 + P.KIT.ids.length);
  assert.deepEqual(rgbPages[0].format, [105, 148]);

  // Path 2: CMYK Print-Ready PDF (individual Ø 60 mm round sticker with CutContour & complete kit)
  await P.printPdf(data, 'color', ['round60'], 'imprimeur-fidelite-color-round60-cmyk.pdf');
  await P.printPdf(data, 'color', P.KIT.ids, 'kit-fidelite-test-cmyk.pdf', P.KIT.qty);
  assert.deepEqual(printSaved.map((x) => x.download), ['imprimeur-fidelite-color-round60-cmyk.pdf', 'kit-fidelite-test-cmyk.pdf']);
  assert.equal(cmykPages.length, 1 + P.KIT.ids.length);
  assert.ok(cmykColorspaces.includes('CutContour'), 'round stickers emit CutContour separation');
  assert.equal(blobs.length, 2);
});

test('Push notifications (#push) are hidden on the free Stamp pack and kept for Bloom and Grow', async () => {
  const [dashboard, client, packs, frPricing, enPricing] = await Promise.all([
    file('loyalty/dashboard/index.html'),
    file('loyalty/assets/client.js'),
    file('loyalty/assets/packs.js'),
    file('tarifs/index.html'),
    file('en/digital-loyalty-card/pricing/index.html'),
  ]);
  assert.match(dashboard, /href="#push"\s+data-route="push"\s+hidden/);
  assert.match(dashboard, /<a href="#push" hidden>/);
  assert.match(client, /function isFreePlan\(\)\{return window\.StamupPacks\.get\(state\.features&&state\.features\.pack\)\.id==='stamp'\}/);
  assert.match(client, /if\(routeName==='push'\)return state\.features\.loyalty!==false&&!isFreePlan\(\)/);
  assert.match(client, /\[data-quick-panel\] a\[href="#push"\]/);
  assert.match(client, /canPush=featureEnabled\('push'\)/);
  assert.match(packs, /bloom[\s\S]*Notifications push/);
  assert.match(frPricing, /Notifications push \(campagnes &amp; relance automatique\)/);
  assert.match(enPricing, /Push notifications \(campaigns &amp; auto win-back\)/);
});

test('Geo Push (#geopush) and Apple/Google Wallet section is prepared and included on the free Stamp pack', async () => {
  const [dashboard, client, packs, frPricing, enPricing] = await Promise.all([
    file('loyalty/dashboard/index.html'),
    file('loyalty/assets/client.js'),
    file('loyalty/assets/packs.js'),
    file('tarifs/index.html'),
    file('en/digital-loyalty-card/pricing/index.html'),
  ]);
  assert.match(dashboard, /href="#geopush"\s+data-route="geopush"/);
  assert.match(client, /geopush:'Geo Push'/);
  assert.match(client, /var loyaltyRoutes=\[[^\]]*'geopush'[^\]]*\]/);
  assert.match(client, /geopush:geopushView/);
  assert.match(client, /100 mètres \(330 pieds\)/);
  assert.match(client, /Apple Wallet[\s\S]*Google Wallet/);
  assert.match(packs, /stamp[\s\S]*Apple Wallet & Google Wallet[\s\S]*Geo Push/);
  assert.match(frPricing, /Apple Wallet &amp; Google Wallet[\s\S]*Geo Push/);
  assert.match(enPricing, /Apple Wallet or Google Wallet[\s\S]*100 meters \(330 feet\)/);
});

test('pricing pages use Notion-style sticky comparison layout and Monthly/Yearly (save up to 20%) toggle', async () => {
  const [fr, en, css, js, packsJs] = await Promise.all([
    file('tarifs/index.html'),
    file('en/digital-loyalty-card/pricing/index.html'),
    file('css/loyalty-pricing.css'),
    file('js/loyalty-pricing.js'),
    file('loyalty/assets/packs.js'),
  ]);
  for (const html of [fr, en]) {
    assert.match(html, /lp-table--notion/);
    assert.match(html, /lp-th-cta/);
    assert.match(html, /lp-tick/);
    assert.match(html, /lp-cross/);
    assert.match(html, /lp-feat-btn/);
    assert.match(html, /lp-info-ico/);
    assert.match(html, /data-billing="monthly"/);
    assert.match(html, /data-billing="yearly"/);
    assert.match(html, /loyalty-pricing\.js/);
    assert.doesNotMatch(html, /id="compare"/);
  }
  for (const [page, title, monthly, yearly, total] of [
    [fr, 'Sur mesure', '59,99 €', '47,99 €', '575,88 €'],
    [en, 'Custom', '€59.99', '€47.99', '€575.88'],
  ]) {
    const cards = [...page.matchAll(/<article class="lp-pack(?: [^"]*)?">([\s\S]*?)<\/article>/g)];
    assert.equal(cards.length, 4);
    assert.ok(cards[2][1].includes('data-price-monthly="' + monthly + '" data-price-yearly="' + yearly + '"'));
    assert.ok(cards[2][1].includes(total));
    assert.ok(cards[3][1].includes('<h2>' + title + '</h2>'));
    assert.match(cards[3][1], /tableau de bord|dashboard/);
    assert.doesNotMatch(cards[3][1], /€|data-price-|data-note-|<button|<ul/);
    assert.match(cards[3][1], /href="mailto:contact@sbmarketing\.fr\?subject=/);
    assert.doesNotMatch(page, /\b(?:149|119)[.,]99/);
  }
  assert.match(fr, /Paiement mensuel[\s\S]*Paiement annuel[\s\S]*Économisez jusqu’à 20 %/);
  assert.match(fr, /23,99 €/);
  assert.match(fr, /47,99 €/);
  assert.match(en, /Pay monthly[\s\S]*Pay yearly[\s\S]*Save up to 20% with yearly/);
  assert.match(en, /€23\.99/);
  assert.match(en, /€47\.99/);
  assert.match(fr, /Comprend 1 établissement et 1 carte de fidélité[\s\S]*17 €\/mois/);
  assert.match(en, /Includes 1 location and 1 loyalty card[\s\S]*€17\/month\./);
  // The physical kit: 40 € and delivery with Stamp, one free kit with Bloom and Grow.
  assert.match(fr, /Option Kit physique à 40 € TTC \+ frais de livraison/);
  assert.match(en, /Optional Physical Kit for €40 incl. VAT \+ delivery/);
  assert.equal(fr.split('<b>Kit physique offert</b>').length - 1, 2);
  assert.equal(en.split('<b>Free Physical Kit</b>').length - 1, 2);
  // The free pack does not offer extra shops or cards: the box is only on Bloom and Grow.
  for (const html of [fr, en]) {
    const free = html.slice(html.indexOf('lp-pack--main'), html.indexOf('</article>', html.indexOf('lp-pack--main')));
    assert.doesNotMatch(free, /lp-pack-extra|17/);
    assert.equal(html.split('class="lp-pack-extra"').length - 1, 2);
  }
  assert.match(fr, /E-mails de bienvenue automatiques, avec votre lien d’avis Google \(bientôt disponible\)/);
  assert.match(css, /\.lp-table--notion thead th\{position:sticky;top:var\(--lp-sticky-top/);
  assert.match(css, /dialog\.lp-modal/);
  assert.match(js, /setBilling[\s\S]*syncStickyTop[\s\S]*data-feat-desc/);
  for (const token of ['COMPARE_GROUPS', 'pack-compare', 'pack-tick', 'pack-cross', 'pack-modal']) {
    assert.ok(packsJs.includes(token), `packs.js missing: ${token}`);
  }
});

test('Free plan exposes E-mail marketing (#email with Email, Wallet & SMS soon) and Geo Push allows Utiliser sans Wallet', async () => {
  const [dashboard, client, css] = await Promise.all([
    file('loyalty/dashboard/index.html'),
    file('loyalty/assets/client.js'),
    file('loyalty/assets/dashboard.css'),
  ]);
  assert.match(dashboard, /href="#email"\s+data-route="email"/);
  assert.match(client, /Utiliser sans Wallet/);
  assert.match(client, /name="without_wallet"/);
  assert.match(client, /email:'E-mail'/);
  assert.match(client, /var loyaltyRoutes=\[[^\]]*'email'[^\]]*'geopush'[^\]]*\]/);
  assert.match(client, /email:emailMarketingView/);
  assert.match(client, /name="ch_email"[\s\S]*name="ch_wallet"[\s\S]*name="ch_sms" disabled[\s\S]*Bientôt/);
  assert.match(client, /buildMarketingEmailHtml[\s\S]*data-em-tab="campaign"[\s\S]*data-em-tab="settings"[\s\S]*data-em-tab="stats"[\s\S]*data-em-mobile-preview[\s\S]*data-em-preview-frame[\s\S]*loyalty-email/);
  assert.doesNotMatch(client, /data-em-copy-html/);
  assert.match(client, /Propulsé par <a href="https:\/\/stamup\.app\/"[\s\S]*stamup-logo-light\.png/);
  assert.match(css, /\.em-channels[\s\S]*\.em-preview-modal[\s\S]*\.em-preview-aside\{display:none\}/);
});

test('notification bell opens dropdown with titles and redirects on item click', async () => {
  const [dashboard, client, css] = await Promise.all([
    file('loyalty/dashboard/index.html'),
    file('loyalty/assets/client.js'),
    file('loyalty/assets/dashboard.css'),
  ]);
  assert.match(dashboard, /sbx-notif-menu[\s\S]*data-notifications[\s\S]*data-notif-list/);
  assert.match(client, /function renderNotificationsMenu\(\)[\s\S]*data-notif-go[\s\S]*location\.hash=target/);
  assert.match(css, /\.sbx-notif-pop[\s\S]*\.sbx-notif-item/);
});

test('Dashboard start-up: the script runs to its end before any shop data has arrived, then begins loading', async () => {
  const { runInNewContext } = await import('node:vm');
  // A page where every element exists and accepts everything, so only mistakes of the script itself can stop it.
  const any = () => new Proxy(function () {}, {
    get: (o, k) => (k === Symbol.toPrimitive ? () => '' : k === Symbol.iterator ? [][Symbol.iterator].bind([]) : k === 'then' ? undefined : k === 'length' ? 0 : k in o && k !== 'name' ? o[k] : any()),
    set: () => true, apply: () => any(), construct: () => any(),
  });
  let asked = 0;
  const document = { querySelector: () => any(), querySelectorAll: () => [any()], addEventListener() {}, createElement: () => any(), body: any(), documentElement: any(), hidden: false };
  const window = { SB_SUPABASE: { url: 'x', key: 'x' }, addEventListener() {}, matchMedia: () => ({ matches: false }), LoyaltyLive: any(), StamupPacks: any(), StamupGoogle: any(), StamupMagic: any(),
    supabase: { createClient: () => ({ auth: { getSession: () => { asked++; return new Promise(() => {}); }, onAuthStateChange: () => any() }, from: () => any(), rpc: () => any(), channel: () => any() }) } };
  const storage = { getItem: () => null, setItem() {}, removeItem() {} };
  runInNewContext(await file('loyalty/assets/client.js'), { window, document, location: { hash: '', pathname: '/', search: '' }, history: { replaceState() {} }, navigator: {}, sessionStorage: storage, localStorage: storage, URLSearchParams, Intl, console, setTimeout() {}, setInterval() {}, clearTimeout() {}, requestAnimationFrame() {} });
  assert.equal(asked, 1);
});

test('E-mail marketing: agreed customers counted by the database, no HTML sent from the browser, no repeated Wallet message', async () => {
  const [client, card] = await Promise.all(['loyalty/assets/client.js', 'loyalty/assets/card.js'].map(file));
  const view = client.slice(client.indexOf('function emailMarketingView'), client.indexOf('function packView'));
  for (const part of ['merchant_email_info', "invoke('loyalty-email'", 'monthly_limit', 'empty_audience', 'f.ch_wallet.checked=false']) assert.ok(view.includes(part), part);
  assert.doesNotMatch(view, /email_marketing|html:currentHtml|non déployée/); assert.match(card, /ses offres/);
});

test('Public card renders visible Add to Google Wallet button without retired Google Pay image URL', async () => {
  const [card, css, html] = await Promise.all([
    file('loyalty/assets/card.js'),
    file('loyalty/assets/card-page.css'),
    file('loyalty/card/index.html'),
  ]);
  assert.doesNotMatch(card, /pay\.google\.com\/gp\/v\/save\/button/);
  assert.match(card, /function walletIcon\(\)[\s\S]*cp-wallet-ic[\s\S]*cp-wallet-action/);
  assert.doesNotMatch(css, /\.cp-wallet-action\{position:absolute/);
  assert.match(html, /card\.js\?v=32/);
  const { statSync } = await import('node:fs');
  assert.ok(statSync('docs/images/stamup-brand/wallet/stamup-wallet-icon.png').size > 1000);
  assert.ok(statSync('docs/images/stamup-brand/wallet/stamup-wallet-hero.png').size > 1000);
});

test('Client dashboard exposes Google Wallet tracking, reach, pass preview toggle, and GPS readiness', async () => {
  const [client, css, dashboard] = await Promise.all([
    file('loyalty/assets/client.js'),
    file('loyalty/assets/dashboard.css'),
    file('loyalty/dashboard/index.html'),
  ]);
  for (const token of ['walletPassSet', 'walletGeoNotice', 'walletCardPreviewHtml', 'data-prev-mode="wallet"', 'name="wallet_enabled"', 'gw-pill is-saved', 'data-em-wallet-preview']) {
    assert.ok(client.includes(token), token);
  }
  assert.match(css, /\.gw-pill\.is-saved[\s\S]*\.gw-pass[\s\S]*\.em-wallet-prev/);
  assert.match(dashboard, /client\.js\?v=\d+/);
});

test('Settings exposes Position du commerce and Informations du commerce tabs with auto-detect confirmation and green verified state', async () => {
  const [client, admin, cardView, css] = await Promise.all([
    file('loyalty/assets/client.js'),
    file('loyalty/assets/admin.js'),
    file('loyalty/assets/card-view.js'),
    file('loyalty/assets/dashboard.css'),
  ]);
  for (const token of ['data-set-tab="position"', 'data-set-tab="info"', 'reverseGeocode', 'forwardGeocode', 'miniMapHtml', 'data-pos-search', 'data-pos-radius-verified', 'data-pos-radius-confirm', 'data-pos-confirm', 'data-confirm-position', 'data-retry-position', 'pos-verified-tag', 'is-verified']) {
    assert.ok(client.includes(token), token);
  }
  assert.match(admin, /gps-pill is-ok[\s\S]*GPS manquant/);
  assert.match(cardView, /background:#171717!important[\s\S]*background:#F1CA4B/);
  assert.match(css, /\.set-tabs[\s\S]*\.position-panel\.is-verified[\s\S]*\.pos-confirm-card[\s\S]*\.pos-map[\s\S]*\.gps-pill\.is-miss/);
});

test('Credits expose organized messages inbox, reply templates, custom CTA link, and Header/Footer email confirmation preview', async () => {
  const [ws, client, css] = await Promise.all([
    file('loyalty/assets/admin-workspace.js'),
    file('loyalty/assets/client.js'),
    file('loyalty/assets/workspace.css'),
  ]);
  for (const token of ['REPLY_TEMPLATES', 'data-reply-tpl', 'name="cta_url"', 'name="cta_label"', 'data-admin-email-frame', 'cr-admin-inbox', 'buildReplyEmailHtml', 'Vérifier ma position', 'loyalty/dashboard/#settings']) {
    assert.ok(ws.includes(token), token);
  }
  assert.match(client, /parseAdminReplyPreview[\s\S]*ctaUrl[\s\S]*is-cta/);
  assert.match(client, /function renderWaCard[\s\S]*cr-wa-thread[\s\S]*Pas encore de réponse/);
  assert.match(css, /\.cr-admin-inbox[\s\S]*\.cr-msg-bubble[\s\S]*\.cr-email-confirm[\s\S]*\.cr-wa-card\{[^\}]*animation:none/);
});

test('Pricing Product JSON-LD passes Google Search Console Merchant listings requirements', async () => {
  for (const p of ['tarifs/index.html', 'en/digital-loyalty-card/pricing/index.html']) {
    const html = await file(p);
    const match = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
    assert.ok(match, p);
    const schema = JSON.parse(match[1]);
    const prod = schema['@graph'].find((n) => n['@type'] === 'Product');
    assert.ok(prod && Array.isArray(prod.image) && prod.image.length >= 1, `${p}: image`);
    assert.equal(prod.brand['@type'], 'Brand', `${p}: brand`);
    assert.equal(prod.offers.length, 3, `${p}: offers`);
    for (const offer of prod.offers) {
      assert.equal(offer.shippingDetails['@type'], 'OfferShippingDetails', `${p}: shippingDetails`);
      assert.equal(offer.hasMerchantReturnPolicy['@type'], 'MerchantReturnPolicy', `${p}: returnPolicy`);
    }
  }
});

test('Super Admin exposes App + Phone Access email action on businesses, simple access modal, and email templates', async () => {
  const [admin, adminHtml] = await Promise.all([
    file('loyalty/assets/admin.js'),
    file('loyalty/admin/index.html'),
  ]);
  for (const token of ['data-send-app', 'data-modal-email-app', 'data-email-tpl="app_access"', 'appAccessEmailCopy', 'sendAppAccessEmailToShop', 'Google Play · Bientôt', 'App Store · Bientôt']) {
    assert.ok(admin.includes(token), token);
  }
  assert.match(adminHtml, /admin\.js\?v=43/);
});

test('Super Admin exposes Marketing Commerce section with custom client/email composer, live preview, and open/click Tracking tab', async () => {
  const [adminHtml, admin, workspace, css, arch] = await Promise.all([
    file('loyalty/admin/index.html'),
    file('loyalty/assets/admin.js'),
    file('loyalty/assets/admin-workspace.js'),
    file('loyalty/assets/workspace.css'),
    readFile(new URL('../architecture/marketing-commerce-tracking.md', import.meta.url), 'utf8'),
  ]);
  assert.match(adminHtml, /href="#marketing" data-route="marketing"[\s\S]*Marketing Commerce/);
  assert.match(adminHtml, /admin-workspace\.js\?v=34/);
  assert.match(adminHtml, /workspace\.css\?v=40/);
  for (const token of ["marketing:'Marketing Commerce'", 'marketing_email_tracking', 'appAccessEmailCopy:appAccessEmailCopy', 'StamupAdminWorkspace.marketing(wsCtx())']) {
    assert.ok(admin.includes(token), `admin.js missing ${token}`);
  }
  for (const token of ['renderMarketing', 'data-mkt-tab="send"', 'data-mkt-tab="tracking"', 'name="client_name"', 'name="to_email"', 'data-mkt-preview', 'data-mkt-vp="mobile"', 'send_marketing_email', 'loyalty-track', 'mktTrackedHtml']) {
    assert.ok(workspace.includes(token), `admin-workspace.js missing ${token}`);
  }
  assert.match(css, /\.mkt-split[\s\S]*\.mkt-preview-frame\.is-mobile[\s\S]*\.mkt-track-pill\.is-opened/);
  assert.match(arch, /create table if not exists public\.marketing_email_tracking/);
  assert.match(arch, /Edge Function: loyalty-track/);
  assert.match(arch, /send_marketing_email/);
});

test('Visibilité & SEO keeps one generic label while detailing Advanced SEO, GEO, AEO, Local SEO across client, admin, packs and pricing', async () => {
  const [dashHtml, client, admin, workspace, packs, frPricing, enPricing, arch] = await Promise.all([
    file('loyalty/dashboard/index.html'),
    file('loyalty/assets/client.js'),
    file('loyalty/assets/admin.js'),
    file('loyalty/assets/admin-workspace.js'),
    file('loyalty/assets/packs.js'),
    file('tarifs/index.html'),
    file('en/digital-loyalty-card/pricing/index.html'),
    readFile(new URL('../architecture/visibility-tasks-management.md', import.meta.url), 'utf8'),
  ]);
  assert.match(dashHtml, /data-feature="seo_geo"[^>]*>[\s\S]*<span>Visibilité &amp; SEO<\/span>/);
  assert.match(dashHtml, /packs\.js\?v=13/);
  assert.match(dashHtml, /client\.js\?v=107/);
  assert.match(dashHtml, /google\.js\?v=15/);
  assert.match(dashHtml, /workspace\.css\?v=40/);
  for (const token of ['extractSeoPillars', 'Advanced SEO', 'GEO', 'AEO', 'Local SEO', 'Suivi des tâches', 'seo_client_published_tasks', 'data-seo-tab', 'data-seo-month', 'seoHistoryChart', 'panel ov-chart-panel', 'seo-task-row', 'statsOnly:true', 'data-local-google-connect', 'data-seo-credit-ask', 'openCreditConfirmModal', "Votre plan d'action pour ce mois est en cours de préparation par notre équipe Stamup."]) {
    assert.ok(client.includes(token), `client.js missing ${token}`);
  }
  assert.ok(!client.includes('internal_notes'), 'client.js must never query or render internal_notes');
  for (const token of ['seo_monthly_plans', 'seo_monthly_tasks', 'seo_task_activity_log', "seo:'Visibilité & SEO'", 'StamupAdminWorkspace.seo(wsCtx())']) {
    assert.ok(admin.includes(token), `admin.js missing ${token}`);
  }
  const adminHtmlFile = await file('loyalty/admin/index.html');
  assert.match(adminHtmlFile, /href="#seo" data-route="seo"[\s\S]*Visibilité &amp; SEO/);
  assert.match(adminHtmlFile, /dashboard\.css\?v=33/);
  assert.ok(!workspace.includes('data-seed-seo'), 'admin-workspace.js must NOT auto-generate or seed monthly SEO tasks');
  assert.ok(!workspace.includes('completedCount'), 'admin-workspace.js must use doneCount instead of undefined completedCount');
  for (const token of ['renderSeoWorkspace', 'Configuration Local SEO', 'data-local-config-form', 'StamupGoogle.admin', 'adminSeoPillars', 'data-admin-seo-tab', 'data-admin-seo-pane', 'data-seo-add-task', 'data-seo-task-form', 'data-task-save="draft"', 'data-task-save="published"', 'data-task-save="archived"', 'data-copy-task', 'data-move-task', 'data-complete-task', 'program_duration_label', 'monthly_objective', 'internal_notes', 'client_notes', 'before_metrics', 'after_metrics', 'achieved_result', 'En attente', 'En cours', 'Terminée', "'seo_geo', 'Visibilité & SEO'"]) {
    assert.ok(workspace.includes(token), `admin-workspace.js missing ${token}`);
  }
  for (const token of ["seo_geo:'Visibilité & SEO'", 'Advanced SEO', 'GEO', 'AEO', 'Local SEO']) {
    assert.ok(packs.includes(token), `packs.js missing ${token}`);
  }
  assert.match(frPricing, /<span class="lp-feat-label">Visibilité &amp; SEO<\/span>/);
  assert.match(frPricing, /Advanced SEO[\s\S]*GEO[\s\S]*AEO[\s\S]*Local SEO/);
  assert.match(enPricing, /<span class="lp-feat-label">Visibility &amp; SEO<\/span>/);
  assert.match(enPricing, /Advanced SEO[\s\S]*GEO[\s\S]*AEO[\s\S]*Local SEO/);
  for (const token of ['seo_monthly_plans', 'seo_monthly_tasks', 'seo_task_activity_log', 'seo_client_published_tasks', 'is_platform_admin']) {
    assert.ok(arch.includes(token), `architecture doc missing ${token}`);
  }
});

test('Super Admin businesses renders a filterable table and opens a complete status pop-up modal on click', async () => {
  const [admin, dashCss] = await Promise.all([
    file('loyalty/assets/admin.js'),
    file('loyalty/assets/dashboard.css'),
  ]);
  for (const token of ['shopStatuses', 'businessDetailModal', 'biz-detail-modal', 'data-shop-row', 'data-shop-detail', 'data-biz-search', 'data-biz-filter', 'TOUS LES STATUTS DU COMMERCE', 'BIZ_MODULES', 'Services activés', 'Protection anti-abus']) {
    assert.ok(admin.includes(token), `admin.js missing ${token}`);
  }
  assert.match(admin, /function businesses\(\)[\s\S]*data-table mobile-cards[\s\S]*businessDetailModal/);
  assert.match(dashCss, /\.biz-detail-modal[\s\S]*\.biz-status-grid[\s\S]*\.biz-modules-grid/);
});

test('Content Calendar provides Instagram feed/review UI (carousel, video, image, aspect ratios), client media uploads, and general Q&A', async () => {
  const [client, workspace, wsCss] = await Promise.all([
    file('loyalty/assets/client.js'),
    file('loyalty/assets/admin-workspace.js'),
    file('loyalty/assets/workspace.css'),
  ]);
  for (const token of ['igGridHtml', 'ig-feed-grid', 'ig-post-card', 'ig-carousel-track', 'is-ratio-1x1', 'is-ratio-4x5', 'is-ratio-9x16', 'is-ratio-16x9', 'extractCalMeta', 'data-cal-media-section', 'data-cal-upload-form', '[CAL_MEDIA]', 'data-cal-ask-section', 'data-cal-ask-form', '[CAL_ASK]', 'Feed Instagram']) {
    assert.ok(client.includes(token), `client.js missing ${token}`);
  }
  for (const token of ['ADMIN_CAL_TYPES', 'IG_RATIOS', 'data-admin-cal-tab="client_hub"', 'Grille Instagram', 'data-ig-thumb-id', 'data-use-client-media', 'data-cal-qa-reply', 'data-admin-ig-preview', '[CAL_REPLY]', 'butcher-media']) {
    assert.ok(workspace.includes(token), `admin-workspace.js missing ${token}`);
  }
  for (const token of ['.ig-feed-grid', '.ig-carousel-track', '.ig-stage.is-ratio-4x5', '.ig-stage.is-ratio-9x16', '.cal-extra-grid']) {
    assert.ok(wsCss.includes(token), `workspace.css missing ${token}`);
  }
});

test('public technical SEO: redirect stubs are noindex, hreflang is reciprocal, no duplicate landing IDs, and metadata stays within limits', async () => {
  for (const stub of ['carte-fidelite-digitale/index.html', 'carte-fidelite-digitale/tarifs/index.html', 'carte-fidelite-digitale/inscription/index.html', 'inscription/index.html']) {
    const html = await file(stub);
    assert.match(html, /<meta name="robots" content="noindex,follow">/, `${stub} must be noindex,follow`);
    assert.doesNotMatch(html, /rel="canonical"/, `${stub} redirect stub must not mix noindex and canonical`);
  }
  const enPricing = await file('en/digital-loyalty-card/pricing/index.html');
  const enBreadcrumb = enPricing.match(/<nav aria-label="Breadcrumb">[\s\S]*?<\/nav>/)[0];
  assert.doesNotMatch(enBreadcrumb, /sbmarketing\.fr/, 'EN pricing breadcrumb must stay on stamup.app');
  assert.match(enPricing, /#product/);
  const privacyAlias = await file('privacy-policy/index.html');
  assert.doesNotMatch(privacyAlias, /rel="alternate" hreflang=/, 'privacy-policy alias must not emit non-reciprocal hreflang tags');
  assert.match(privacyAlias, /"@type":"Organization","@id":"https:\/\/stamup\.app\/#organization"/, 'privacy-policy includes full Organization schema');

  const sitemap = await file('sitemap.xml');
  for (const [, loc] of sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)) {
    const html = await file(new URL(loc).pathname.slice(1) + 'index.html');
    const title = html.match(/<title>(.*?)<\/title>/s)[1].trim();
    const desc = html.match(/<meta name="description" content="([^"]*)"/)[1].trim();
    assert.ok(title.length > 0 && title.length <= 65, `${loc} title too long (${title.length})`);
    assert.ok(desc.length >= 70 && desc.length <= 160, `${loc} description length out of range (${desc.length})`);
  }
  for (const landing of ['index.html', 'en/digital-loyalty-card/index.html', 'es/tarjeta-fidelizacion-digital/index.html', 'it/carta-fedelta-digitale/index.html', 'de/digitale-kundenkarte/index.html']) {
    const html = await file(landing);
    const ids = [...html.matchAll(/[\s<]id="([^"]+)"/g)].map(m => m[1]);
    assert.equal(ids.length, new Set(ids).size, `${landing} must not contain duplicate DOM IDs`);
  }
});

test('Social Media exposes client Ideas & Media upload submenu (photos/videos) received by Super Admin', async () => {
  const [client, workspace] = await Promise.all([
    file('loyalty/assets/client.js'),
    file('loyalty/assets/admin-workspace.js'),
  ]);
  for (const token of ['data-sm-tab="stats"', 'data-sm-tab="ideas"', 'data-sm-idea-form', 'uploadClientMediaFiles', '[SOCIAL_IDEA]', 'parseSocialIdeas']) {
    assert.ok(client.includes(token), `client.js missing ${token}`);
  }
  for (const token of ['parseSocialIdeasAdmin', 'data-admin-social-ideas', 'data-admin-sm-reply', '[SOCIAL_IDEA_REPLY]', 'data-sm-idea-shop']) {
    assert.ok(workspace.includes(token), `admin-workspace.js missing ${token}`);
  }
});

test('Social Media Analytics per-platform tabs and Content Calendar batch client notifications are wired end-to-end', async () => {
  const [client, workspace, dashHtml, adminHtml] = await Promise.all([
    file('loyalty/assets/client.js'),
    file('loyalty/assets/admin-workspace.js'),
    file('loyalty/dashboard/index.html'),
    file('loyalty/admin/index.html'),
  ]);
  assert.match(dashHtml, /client\.js\?v=107/);
  assert.match(adminHtml, /admin-workspace\.js\?v=34/);
  for (const token of ['data-sm-tab="analytics"', 'data-sm-platform', 'buildMonthlyChartPanel', 'SM_PLATFORMS', 'cal-review-banner', 'data-cal-filter-ready', '[CAL_NOTIFY]']) {
    assert.ok(client.includes(token), `client.js missing ${token}`);
  }
  for (const token of ['data-admin-sm-plat', 'adminSocialPlatforms', '__platforms_v1', 'data-open-cal-notify', 'openContentNotifyModal', 'data-send-batch-notif', '[CAL_NOTIFY]']) {
    assert.ok(workspace.includes(token), `admin-workspace.js missing ${token}`);
  }
});

test('Marketing Commerce exposes Follow e-mail Marketing tab with Welcome start template and stacked email templates one behind one', async () => {
  const [adminHtml, admin, workspace, css, arch] = await Promise.all([
    file('loyalty/admin/index.html'),
    file('loyalty/assets/admin.js'),
    file('loyalty/assets/admin-workspace.js'),
    file('loyalty/assets/workspace.css'),
    readFile(new URL('../architecture/marketing-commerce-tracking.md', import.meta.url), 'utf8'),
  ]);
  assert.match(adminHtml, /admin-workspace\.js\?v=34/);
  assert.match(adminHtml, /admin\.js\?v=43/);
  assert.match(adminHtml, /workspace\.css\?v=40/);
  for (const token of ['marketingReplies', 'marketing_email_replies']) {
    assert.ok(admin.includes(token), `admin.js missing ${token}`);
  }
  for (const token of [
    'data-mkt-tab="sequence"',
    'data-mkt-tab="replies"',
    'Follow e-mail Marketing',
    'mktDefaultSequence',
    'mktShopActivation',
    'skipWhenActive',
    'seq_welcome',
    'E-mail de bienvenue commerce',
    'mkt-seq-stack',
    'mkt-seq-step',
    'mkt-seq-connector',
    'data-seq-frame=',
    'data-seq-send=',
    'data-seq-send-next',
    'data-seq-load=',
    'data-seq-add',
    'data-mkt-tpl="welcome"',
    'MKT_REPLIES_SQL',
    'MKT_INBOUND_FN',
    'loyalty-email-inbound',
    'data-rep-mkt-add-form',
    'data-rep-mkt-reply-form',
  ]) {
    assert.ok(workspace.includes(token), `admin-workspace.js missing ${token}`);
  }
  assert.match(css, /\.mkt-seq-stack[\s\S]*\.mkt-seq-step\.is-skipped[\s\S]*\.mkt-seq-step\.is-recommended[\s\S]*\.mkt-reply-card/);
  assert.match(arch, /create table if not exists public\.marketing_email_replies/);
});

test('Account deletion: inside the app, with the password and a confirmation, hidden from staff and from admins', async () => {
  const [client, page, guide] = await Promise.all([file('loyalty/assets/client.js'), file('delete-account/index.html'), readFile(new URL('../mobile/stamup-merchant/PLAY_STORE_GUIDE.md', import.meta.url), 'utf8')]);
  assert.match(client, /adminView\|\|state\.staffMembership\?''[^\n]*data-delete-account/);
  assert.match(client, /invoke\('delete-account',\{body:\{confirm:'SUPPRIMER',password:/);
  assert.match(client, /location\.replace\('\/loyalty\/'\)\},1800/, 'this exact address is adapted for the phone app');
  for (const text of ['Confidentialité &amp; juridique', 'Delete my account', 'immédiat']) assert.ok(page.includes(text), text);
  assert.ok(!/PASSWORD:|google-review@/i.test(guide), 'the reviewer login stays out of this public repository');
});

test('indexing: private pages carry noindex and are not blocked in robots.txt, legal pages have complete metadata', async () => {
  const { readdir } = await import('node:fs/promises');
  assert.doesNotMatch(await file('robots.txt'), /^Disallow: \S/m, 'a blocked page hides its noindex tag from Google');
  for (const folder of ['loyalty', 'connexion', 'dashboard', 'admin', 'email-templates'])
    for (const name of await readdir(new URL(`${folder}/`, root), { recursive: true }))
      if (name.endsWith('.html')) assert.match(await file(`${folder}/${name}`), /<meta name="robots" content="[^"]*noindex/, `${folder}/${name}`);
  const sitemap = await file('sitemap.xml');
  assert.ok(sitemap.includes('<loc>https://stamup.app/delete-account/</loc>'));
  for (const page of ['conditions', 'terms', 'confidentialite', 'en/privacy', 'mentions-legales', 'en/legal-notice', 'delete-account'])
    for (const tag of ['og:title', 'og:url', 'twitter:card', 'application/ld+json']) assert.ok((await file(`${page}/index.html`)).includes(tag), `${page} ${tag}`);
});

test('no personal Gmail address in the public files', async () => {
  for (const path of ['js/supabase-config.js', 'loyalty/assets/admin.js', 'loyalty/assets/admin-workspace.js', 'loyalty/assets/client.js', 'loyalty/assets/auth.js']) assert.doesNotMatch(await file(path), /@gmail\.com/i, path);
});

test('landing pages: sectors instead of brand logos, in the five languages', async () => {
  for (const page of ['index.html', 'en/digital-loyalty-card/index.html', 'es/tarjeta-fidelizacion-digital/index.html', 'it/carta-fedelta-digitale/index.html', 'de/digitale-kundenkarte/index.html']) {
    const html = await file(page), band = html.slice(html.indexOf('id="looping-logo"'), html.indexOf('logo-splide-blur right-side'));
    assert.equal(band.match(/logo-showcase-text">[^<]+</g).length, 16, page); assert.equal(band.match(/aria-hidden="true"/g).length, 8, page);
    assert.match(html, /lc-footer__lead"><strong lang="en"[^>]*>Stamp\. Bloom\. Grow\.<\/strong>/, page);
    assert.doesNotMatch(html, /business-logos|Intermarch|Monoprix|O'Tacos|Pitaya|Columbus|Walima/i, page);
  }
});

test('Online support: window on the dashboard, one inbox in the super admin, credits followed and resources managed', async () => {
  const [support, client, ws, admin, dash, adminHtml, css, build] = await Promise.all(['loyalty/assets/support.js', 'loyalty/assets/client.js', 'loyalty/assets/admin-workspace.js', 'loyalty/assets/admin.js', 'loyalty/dashboard/index.html', 'loyalty/admin/index.html', 'loyalty/assets/workspace.css', '../mobile/stamup-merchant/scripts/build-web.mjs'].map(file));
  assert.ok(dash.indexOf('support.js?v=') > 0 && dash.indexOf('support.js?v=') < dash.indexOf('client.js?v='), 'loaded before client.js'); assert.match(build, /'support\.js'/);
  for (const token of ['send_support_message', 'mark_support_messages_read', 'support_resources', 'creditRequests', 'staffMembership', 'aria-expanded', 'Escape']) assert.ok(support.includes(token), token);
  assert.match(client, /syncSupport\(\)/); assert.match(adminHtml, /#chat[\s\S]*Support en ligne/); assert.equal(adminHtml.split('data-route="chat"').length, 2);
  for (const token of ['Demandes de crédits', 'data-resource-form', 'watchSupport']) assert.ok(ws.includes(token), token); assert.match(admin, /watchSupport\(wsCtx,cardCount\)/); assert.match(css, /\.sp-panel/);
  // Every guide of the search opens an existing section of the help centre.
  for (const [, page, id] of support.matchAll(/'([a-z-]+)\/#([a-z-]+)'/g)) assert.ok((await file(`aide/${page}/index.html`)).includes(`id="${id}"`), `${page}#${id}`);
});
