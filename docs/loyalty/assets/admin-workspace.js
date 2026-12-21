// Super Admin modules for Stamup: Client Features, Content Calendar, and SEO/GEO & Social Media reporting.
window.StamupAdminWorkspace = (function () {
  'use strict';
  var PLATFORMS = [
    ['instagram', 'Instagram'],
    ['facebook', 'Facebook'],
    ['linkedin', 'LinkedIn'],
    ['tiktok', 'TikTok'],
    ['google_business', 'Google Business Profile'],
    ['other', 'Autre'],
  ];
  var TYPES = [
    ['post', 'Post'],
    ['story', 'Story'],
    ['reel', 'Reel'],
    ['video', 'Vidéo'],
    ['article', 'Article'],
    ['other', 'Autre'],
  ];
  var STATUSES = [
    ['draft', 'Brouillon'],
    ['ready_for_review', 'Prêt pour validation'],
    ['changes_requested', 'Modifications demandées'],
    ['approved', 'Approuvé'],
    ['rejected', 'Refusé'],
    ['scheduled', 'Programmé'],
    ['published', 'Publié'],
  ];
  var ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/webm', 'video/quicktime'];
  var MAX_FILE_BYTES = 50 * 1024 * 1024;
  var ADMIN_CAL_TYPES = [
    ['post', 'Post (Image)'],
    ['carousel', 'Carrousel (Multi-slides)'],
    ['reel', 'Reel'],
    ['story', 'Story'],
    ['video', 'Vidéo'],
    ['article', 'Article'],
    ['other', 'Autre'],
  ];
  var IG_RATIOS = [
    ['auto', 'Auto (selon média)'],
    ['1:1', 'Carré 1:1 (Post IG)'],
    ['4:5', 'Portrait 4:5 (Feed IG)'],
    ['9:16', 'Vertical 9:16 (Reel / Story)'],
    ['16:9', 'Paysage 16:9'],
  ];
  var SM_PLATFORMS = [
    ['instagram', 'Instagram'],
    ['facebook', 'Facebook'],
    ['tiktok', 'TikTok'],
    ['linkedin', 'LinkedIn'],
    ['google_business', 'Google Business'],
  ];

  function adminSocialPlatforms(soc) {
    var list = Array.isArray(soc && soc.recent_content) ? soc.recent_content : [];
    var meta = null, visible = [];
    list.forEach(function (c) {
      if (c && c.type === '__platforms_v1' && c.platforms && typeof c.platforms === 'object') meta = c.platforms;
      else if (c) visible.push(c);
    });
    var platforms = {};
    SM_PLATFORMS.forEach(function (p) {
      var cur = meta && meta[p[0]] ? meta[p[0]] : {};
      platforms[p[0]] = {
        followers: Number(cur.followers) || 0,
        reach: Number(cur.reach) || 0,
        impressions: Number(cur.impressions) || 0,
        engagement: Number(cur.engagement) || 0,
        posts_published: Number(cur.posts_published) || 0,
        notes: String(cur.notes || ''),
      };
    });
    return { platforms: platforms, visibleRecent: visible };
  }

  function extractCalMeta(item) {
    var raw = String((item && item.client_notes) || '');
    var m = /\[\[ig:([^\]]+)\]\]\s*$/.exec(raw);
    var kind = '', ratio = 'auto', clean = raw;
    if (m) {
      clean = raw.slice(0, m.index).trim();
      m[1].split('|').forEach(function (part) {
        var kv = part.split('=');
        if (kv[0] === 'kind' && kv[1]) kind = kv[1];
        if (kv[0] === 'ratio' && kv[1]) ratio = kv[1];
      });
    }
    var mediaCount = Array.isArray(item && item.content_calendar_media) ? item.content_calendar_media.length : 0;
    if (!kind) kind = mediaCount > 1 ? 'carousel' : ((item && item.content_type) || 'post');
    return { kind: kind, ratio: ratio, cleanNotes: clean };
  }
  function formatCalNotes(cleanNotes, kind, ratio) {
    var c = String(cleanNotes || '').trim();
    if ((!kind || kind === 'post') && (!ratio || ratio === 'auto')) return c || null;
    var tag = '[[ig:kind=' + (kind || 'post') + '|ratio=' + (ratio || 'auto') + ']]';
    return c ? (c + '\n' + tag) : tag;
  }
  function ratioCssClass(ratio) {
    return ({ '1:1': 'is-ratio-1x1', '4:5': 'is-ratio-4x5', '9:16': 'is-ratio-9x16', '16:9': 'is-ratio-16x9' }[ratio] || 'is-ratio-auto');
  }
  function resolveMediaUrl(db, m) {
    if (!m || !m.storage_path) return Promise.resolve('');
    if (/^https?:\/\//i.test(m.storage_path)) return Promise.resolve(m.storage_path);
    return db.storage.from('loyalty-content-media').createSignedUrl(m.storage_path, 3600).then(function (r) {
      return (r.data && r.data.signedUrl) || '';
    });
  }
  function parseMediaLines(lines) {
    var noteLines = [], files = [];
    (lines || []).forEach(function (ln) {
      var mm = /^Media:\s*(.+?)\s*\|\s*(image|video|other)\s*\|\s*(https?:\/\/\S+)\s*$/i.exec(String(ln || '').trim());
      if (mm) files.push({ name: mm[1], kind: mm[2].toLowerCase(), url: mm[3] });
      else if (String(ln || '').trim()) noteLines.push(ln);
    });
    return { note: noteLines.join('\n').trim(), files: files };
  }
  function parseCalMessages(allMsgs, clientId) {
    var uploads = [], qa = [];
    (allMsgs || []).forEach(function (m) {
      if (clientId && m.client_id !== clientId) return;
      var body = String(m.body || '');
      if (body.indexOf('[CAL_MEDIA]') === 0) {
        var parsed = parseMediaLines(body.slice(11).split('\n'));
        uploads.push({ id: m.id, client_id: m.client_id, created_at: m.created_at, note: parsed.note, files: parsed.files });
      } else if (body.indexOf('[CAL_ASK]') === 0 || body.indexOf('[CAL_REPLY]') === 0) {
        var clean = body.replace(/^\[CAL_(?:ASK|REPLY)\]\s*/, '');
        qa.push({ id: m.id, client_id: m.client_id, sender_role: m.sender_role, sender_name: m.sender_name, created_at: m.created_at, text: clean });
      }
    });
    return { uploads: uploads, qa: qa };
  }
  function parseSocialIdeasAdmin(allMsgs, clientId) {
    var ideas = [], replies = [], byClientCount = {};
    (allMsgs || []).forEach(function (m) {
      var body = String(m.body || '');
      if (body.indexOf('[SOCIAL_IDEA]') === 0) {
        byClientCount[m.client_id] = (byClientCount[m.client_id] || 0) + 1;
        if (clientId && m.client_id !== clientId) return;
        var lines = body.slice(13).split('\n'), headParts = String(lines[0] || '').trim().split('|');
        var parsed = parseMediaLines(lines.slice(1));
        ideas.push({ id: m.id, client_id: m.client_id, created_at: m.created_at, title: (headParts[0] || 'Idée Social Media').trim(), network: (headParts[1] || 'Instagram').trim(), note: parsed.note, files: parsed.files });
      } else if (body.indexOf('[SOCIAL_IDEA_REPLY]') === 0) {
        if (clientId && m.client_id !== clientId) return;
        replies.push({ id: m.id, client_id: m.client_id, sender_role: m.sender_role, created_at: m.created_at, text: body.slice(19).trim() });
      }
    });
    return { ideas: ideas.reverse(), replies: replies, byClientCount: byClientCount };
  }
  function formatSupportText(body) {
    var s = String(body || '');
    if (s.indexOf('[CAL_MEDIA]') === 0) return '📅 Médias partagés (Content Calendar)\n' + s.slice(11).trim();
    if (s.indexOf('[CAL_ASK]') === 0) return '📅 Question Content Calendar : ' + s.slice(9).trim();
    if (s.indexOf('[CAL_REPLY]') === 0) return '📅 Réponse Content Calendar : ' + s.slice(11).trim();
    if (s.indexOf('[CAL_NOTIFY]') === 0) return '🔔 Content Calendar — Publications prêtes : ' + s.slice(12).trim();
    if (s.indexOf('[SOCIAL_IDEA]') === 0) return '💡 Idée Social Media :\n' + s.slice(13).trim();
    if (s.indexOf('[SOCIAL_IDEA_REPLY]') === 0) return '💡 Réponse Social Media : ' + s.slice(19).trim();
    return s;
  }

  function e(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function labelOf(list, val) {
    var f = list.find(function (x) { return x[0] === val; });
    return f ? f[1] : val || '—';
  }
  function fmtDate(v) {
    return v ? new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(v)) : '—';
  }
  function toLocalInput(v) {
    if (!v) return '';
    var d = new Date(v);
    if (isNaN(d.getTime())) return '';
    var pad = function (n) { return String(n).padStart(2, '0'); };
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }
  function monthStart(date) {
    var d = date || new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-01';
  }

  // ---------- 1. Client Features ----------
  function renderFeatures(ctx) {
    var box = ctx.box, db = ctx.db, state = ctx.state;
    var byClient = {};
    (state.features || []).forEach(function (f) { byClient[f.client_id] = f; });
    var cols = [
      ['loyalty', 'Loyalty'],
      ['analytics', 'Analytics'],
      ['seo_geo', 'Visibilité & SEO'],
      ['social_media', 'Social Media'],
      ['content_calendar', 'Content Calendar'],
      ['credits', 'Crédits'],
      ['google_reviews', 'Avis Google'],
      ['ads', 'Publicité'],
      ['team', 'Équipe'],
      ['support_chat', 'Messagerie'],
    ];
    var rows = (state.profiles || []).map(function (p) {
      var f = byClient[p.id] || { loyalty: true, analytics: false, seo_geo: false, social_media: false, content_calendar: false, credits: true, google_reviews: false, ads: false, team: false, support_chat: false };
      var isSpecialGrow = /boucherie\s+de\s+la\s+gare/i.test(String(p.business_name || ''));
      return '<tr data-client-id="' + e(p.id) + '"><td><strong>' + e(p.business_name || 'Commerce') + '</strong><br><small>' + e(p.city || p.contact_name || p.id.slice(0, 8)) + '</small>' + (isSpecialGrow ? '<br><small style="color:#15803D;font-weight:700">Tarif Grow spécial : 100 € HT / mois</small>' : '') + '</td><td>' + window.StamupPacks.select(p.id, f, e(p.business_name || 'Commerce')) + '</td>' +
        cols.map(function (c) {
          var on = c[0] === 'loyalty' || c[0] === 'credits' ? f[c[0]] !== false : !!f[c[0]];
          return '<td style="text-align:center"><label class="ws-switch"><input type="checkbox" data-feat="' + c[0] + '"' + (on ? ' checked' : '') + ' aria-label="' + e(c[1]) + ' pour ' + e(p.business_name || '') + '"><span></span></label></td>';
        }).join('') +
        '<td><span class="ws-muted" data-feat-status>—</span></td></tr>';
    }).join('');

    box.innerHTML = ctx.head('ACCÈS CLIENTS', 'Client features', 'Choisissez le pack de chaque client : Stamp (gratuit, jusqu’à 100 clients inscrits), Bloom (29,99 € HT / mois, clients illimités) ou Grow (149,99 € HT / mois, clients illimités). Les boutons ajoutent ou retirent un seul module.') +
      '<section class="panel"><div class="table-wrap"><table class="data-table"><thead><tr><th>Client</th><th>Pack</th>' +
      cols.map(function (c) { return '<th style="text-align:center">' + e(c[1]) + '</th>'; }).join('') +
      '<th>Statut</th></tr></thead><tbody>' + (rows || '<tr><td colspan="13"><div class="empty-state">Aucun client.</div></td></tr>') + '</tbody></table></div></section><div data-google-overview style="margin-top:16px"></div>';
    var googleBox = box.querySelector('[data-google-overview]');
    window.StamupGoogle.admin(googleBox, db);

    box.querySelectorAll('tr[data-client-id]').forEach(function (tr) {
      tr.addEventListener('change', async function (ev) {
        var cid = tr.dataset.clientId;
        var st = tr.querySelector('[data-feat-status]');
        if (ev.target.matches('[data-client-pack]')) {
          var before = byClient[cid] || { pack: 'stamp' }, shop = (state.profiles.find(function (x) { return x.id === cid; }) || {}).business_name || 'ce commerce';
          try {
            var row = await window.StamupPacks.assign(db, cid, ev.target.value, before, shop);
            if (!row) { ev.target.value = window.StamupPacks.get(before.pack).id; return; }
            var at = state.features.findIndex(function (x) { return x.client_id === cid; });
            if (at >= 0) state.features[at] = row; else state.features.push(row);
            renderFeatures(ctx);
            st = box.querySelector('tr[data-client-id="' + cid + '"] [data-feat-status]');
            st.textContent = 'Pack enregistré ✓'; st.style.color = '#15803D';
          } catch (x) {
            ev.target.value = window.StamupPacks.get(before.pack).id;
            st.textContent = 'Erreur : ' + x.message; st.style.color = '#c53939';
          }
          return;
        }
        var payload = { client_id: cid, updated_at: new Date().toISOString() };
        cols.forEach(function (c) { payload[c[0]] = !!tr.querySelector('[data-feat="' + c[0] + '"]').checked; });
        var sess = (await db.auth.getSession()).data.session;
        if (sess && sess.user) payload.updated_by = sess.user.id;
        st.textContent = 'Enregistrement…';
        var r = await db.from('client_feature_access').upsert(payload, { onConflict: 'client_id' });
        if (r.error) {
          st.textContent = 'Erreur : ' + r.error.message;
          st.style.color = '#c53939';
          return;
        }
        st.textContent = 'Enregistré ✓';
        st.style.color = '#15803D';
        payload = byClient[cid] = Object.assign({}, byClient[cid], payload); // keeps the pack
        var idx = state.features.findIndex(function (x) { return x.client_id === cid; });
        if (idx >= 0) state.features[idx] = payload; else state.features.push(payload);
        if (ev.target.dataset.feat === 'google_reviews') window.StamupGoogle.admin(googleBox, db);
      });
    });
  }

  // ---------- 2. Super Admin Content Calendar ----------
  var calState = { tab: 'plan', mode: 'ig', date: new Date(), client: '', platform: '', status: '', preAttach: null };

  function renderContent(ctx) {
    var box = ctx.box, db = ctx.db, state = ctx.state;
    var items = (state.content || []).filter(function (x) {
      return (!calState.client || x.client_id === calState.client) &&
        (!calState.platform || x.platform === calState.platform) &&
        (!calState.status || x.status === calState.status);
    });
    var month = calState.date.getMonth(), year = calState.date.getFullYear();
    var monthItems = items.filter(function (x) {
      var dt = new Date(x.scheduled_at || x.approval_deadline || x.created_at);
      return dt.getMonth() === month && dt.getFullYear() === year;
    });
    var shopName = function (id) {
      var s = (state.profiles || []).find(function (p) { return p.id === id; });
      return (s && s.business_name) || 'Client';
    };
    var calSocial = parseCalMessages(state.chatMessages || [], calState.client);
    var hubCount = calSocial.uploads.length + calSocial.qa.filter(function (q) { return q.sender_role === 'client'; }).length;

    var topTabs = '<div class="cr-main-tabs" role="tablist" aria-label="Content Calendar" style="margin:0 0 14px">' +
      '<button type="button" role="tab" data-admin-cal-tab="plan" aria-selected="' + (calState.tab === 'plan') + '">Planning &amp; Feed Instagram (' + items.length + ')</button>' +
      '<button type="button" role="tab" data-admin-cal-tab="client_hub" aria-selected="' + (calState.tab === 'client_hub') + '">Médias clients &amp; Questions (' + hubCount + ')</button>' +
      '</div>';

    var controls = '<div class="ws-cal-controls">' +
      '<button class="small-btn" type="button" data-prev aria-label="Mois précédent">‹</button>' +
      '<button class="small-btn" type="button" data-today>Aujourd’hui</button>' +
      '<button class="small-btn" type="button" data-next aria-label="Mois suivant">›</button>' +
      '<strong>' + new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' }).format(calState.date) + '</strong>' +
      '<select data-f-client aria-label="Client"><option value="">Tous les clients</option>' +
      (state.profiles || []).map(function (p) { return '<option value="' + e(p.id) + '"' + (calState.client === p.id ? ' selected' : '') + '>' + e(p.business_name || 'Client') + '</option>'; }).join('') + '</select>' +
      '<select data-f-platform aria-label="Plateforme"><option value="">Toutes plateformes</option>' +
      PLATFORMS.map(function (p) { return '<option value="' + p[0] + '"' + (calState.platform === p[0] ? ' selected' : '') + '>' + e(p[1]) + '</option>'; }).join('') + '</select>' +
      '<select data-f-status aria-label="Statut"><option value="">Tous statuts</option>' +
      STATUSES.map(function (s) { return '<option value="' + s[0] + '"' + (calState.status === s[0] ? ' selected' : '') + '>' + e(s[1]) + '</option>'; }).join('') + '</select>' +
      '<button class="small-btn" type="button" data-mode="ig" aria-pressed="' + (calState.mode === 'ig') + '">Grille Instagram</button>' +
      '<button class="small-btn" type="button" data-mode="month" aria-pressed="' + (calState.mode === 'month') + '">Calendrier</button>' +
      '<button class="small-btn" type="button" data-mode="list" aria-pressed="' + (calState.mode === 'list') + '">Liste</button>' +
      '</div>';

    var body = '';
    if (calState.tab === 'client_hub') {
      var uploadsHtml = calSocial.uploads.length ? '<div class="cal-gallery">' + calSocial.uploads.map(function (u) {
        var sName = shopName(u.client_id);
        return (u.files || []).map(function (f) {
          var isVid = f.kind === 'video' || /\.(mp4|webm|mov)(\?|$)/i.test(f.url);
          var thumb = isVid
            ? '<video src="' + e(f.url) + '" muted playsinline preload="metadata" controls></video>'
            : '<img src="' + e(f.url) + '" alt="' + e(f.name) + '" loading="lazy">';
          return '<article class="cal-media-card"><a class="cal-media-thumb" href="' + e(f.url) + '" target="_blank" rel="noopener">' + thumb + '</a>' +
            '<div class="cal-media-meta"><strong>' + e(sName) + '</strong><small>' + e(f.name) + '</small><small>' + fmtDate(u.created_at) + '</small>' +
            (u.note ? '<small style="color:#171717">' + e(u.note) + '</small>' : '') +
            '<button type="button" class="small-btn dark" style="margin-top:4px" data-use-client-media="' + e(u.client_id) + '" data-media-url="' + e(f.url) + '" data-media-name="' + e(f.name) + '" data-media-mime="' + (isVid ? 'video/mp4' : 'image/jpeg') + '">+ Créer un post</button>' +
            '</div></article>';
        }).join('');
      }).join('') + '</div>' : '<div class="empty-state">Aucun média partagé par les clients pour le moment.</div>';

      var qaClientList = calState.client ? [calState.client] : Array.from(new Set(calSocial.qa.map(function (q) { return q.client_id; })));
      var qaHtml = qaClientList.length ? qaClientList.map(function (cid) {
        var msgs = calSocial.qa.filter(function (q) { return q.client_id === cid; });
        if (!msgs.length && calState.client) msgs = [];
        return '<article class="panel" style="margin-bottom:12px"><div class="panel-head"><div><h3>' + e(shopName(cid)) + '</h3><p>Questions générales (hors validation d’un post)</p></div></div>' +
          '<div class="cal-qa-list">' + (msgs.length ? msgs.map(function (q) {
            var isAdm = q.sender_role === 'admin';
            return '<div class="cal-qa-msg' + (isAdm ? ' is-admin' : '') + '"><div class="cal-qa-msg-head"><strong>' + e(isAdm ? 'Équipe Stamup' : shopName(cid)) + '</strong><span>' + fmtDate(q.created_at) + '</span></div><div>' + e(q.text).replace(/\n/g, '<br>') + '</div></div>';
          }).join('') : '<p class="ws-muted">Aucune question générale posée par ce client.</p>') + '</div>' +
          '<form class="ws-chat-form" data-cal-qa-reply="' + e(cid) + '"><textarea name="body" rows="2" required maxlength="2000" placeholder="Répondre à la question Content Calendar…"></textarea><button class="lp-primary green" type="submit">Répondre</button></form>' +
          '<p class="lp-message" data-cal-qa-msg="' + e(cid) + '"></p></article>';
      }).join('') : '<div class="empty-state">Aucune question générale envoyée depuis Content Calendar.</div>';

      body = '<div class="cal-extra-grid">' +
        '<section class="panel"><div class="panel-head"><div><h2>Médias envoyés par les clients</h2><p>Photos et vidéos ajoutées depuis leur espace Content Calendar.</p></div></div>' + uploadsHtml + '</section>' +
        '<section class="panel"><div class="panel-head"><div><h2>Questions générales Content Calendar</h2><p>Messages non liés à l’approbation d’un post.</p></div></div>' + qaHtml + '</section>' +
      '</div>';
    } else if (calState.mode === 'ig') {
      var gridTiles = (monthItems.length ? monthItems : items.slice(0, 12)).map(function (x) {
        var meta = extractCalMeta(x), files = Array.isArray(x.content_calendar_media) ? x.content_calendar_media : [];
        var isVid = files.length && (files[0].mime_type || '').indexOf('video/') === 0;
        var kindBadge = meta.kind === 'carousel' ? ('Carrousel (' + files.length + ')') : (isVid || meta.kind === 'reel' || meta.kind === 'video' ? labelOf(ADMIN_CAL_TYPES, meta.kind) : labelOf(ADMIN_CAL_TYPES, meta.kind));
        return '<button type="button" class="ig-tile" data-edit-item="' + e(x.id) + '" data-ig-thumb-id="' + e(x.id) + '">' +
          '<div class="ig-tile-media" data-ig-thumb-media><div class="ig-tile-empty">' + e(x.title) + '</div></div>' +
          '<div class="ig-tile-top"><span class="ig-kind-pill">' + e(kindBadge) + '</span>' + (meta.ratio && meta.ratio !== 'auto' ? '<span class="ig-ratio-pill">' + e(meta.ratio) + '</span>' : '') + '</div>' +
          '<div class="ig-tile-foot"><strong>' + e(x.title) + '</strong><div><small>' + e(shopName(x.client_id)) + '</small><span class="badge ' + e(x.status) + '">' + e(labelOf(STATUSES, x.status)) + '</span></div></div>' +
        '</button>';
      }).join('');
      body = '<section class="panel ig-feed-panel"><div class="ig-profile-bar"><div class="ig-profile-id"><div class="ig-avatar"><div class="ig-avatar-inner">IG</div></div><div><strong>' + e(calState.client ? shopName(calState.client) : 'Planning Instagram Clients') + '</strong><small>Aperçu visuel du feed · Cliquez sur une tuile pour éditer, ajouter photos/vidéos ou soumettre</small></div></div><div class="ig-profile-stats"><span><b>' + (monthItems.length || items.length) + '</b>publications</span><span><b>' + items.filter(function (x) { return x.status === 'ready_for_review'; }).length + '</b>à valider</span><span><b>' + items.filter(function (x) { return x.status === 'approved'; }).length + '</b>approuvées</span></div></div>' +
        (gridTiles ? '<div class="ig-feed-grid">' + gridTiles + '</div>' : '<div class="empty-state">Aucun contenu pour ces filtres. Cliquez sur « + Nouveau contenu ».</div>') +
        '</section>';
    } else if (calState.mode === 'month') {
      var first = new Date(year, month, 1), offset = (first.getDay() + 6) % 7, days = new Date(year, month + 1, 0).getDate(), cells = '';
      for (var i = 0; i < offset; i++) cells += '<div class="is-empty"></div>';
      for (var day = 1; day <= days; day++) {
        var dayItems = monthItems.filter(function (x) { return new Date(x.scheduled_at || x.approval_deadline || x.created_at).getDate() === day; });
        cells += '<div><b>' + day + '</b>' + dayItems.map(function (x) {
          return '<button type="button" data-edit-item="' + e(x.id) + '" class="is-' + e(x.status) + '">' + e(x.title) + '</button>';
        }).join('') + '</div>';
      }
      body = '<section class="panel ws-calendar"><header>' + ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'].map(function (d) { return '<span>' + d + '</span>'; }).join('') + '</header><div>' + cells + '</div></section>';
    } else {
      body = '<section class="panel ws-calendar-list">' + (items.length ? items.map(function (x) {
        var meta = extractCalMeta(x);
        return '<button type="button" data-edit-item="' + e(x.id) + '"><time>' + fmtDate(x.scheduled_at || x.approval_deadline) + '</time>' +
          '<span><b>' + e(x.title) + '</b><small>' + e(shopName(x.client_id)) + ' · ' + e(labelOf(PLATFORMS, x.platform)) + ' · ' + e(labelOf(ADMIN_CAL_TYPES, meta.kind)) + (meta.ratio && meta.ratio !== 'auto' ? ' (' + e(meta.ratio) + ')' : '') + ' · v' + (x.version_number || 1) + '</small></span>' +
          '<em class="badge ' + e(x.status) + '">' + e(labelOf(STATUSES, x.status)) + '</em></button>';
      }).join('') : '<div class="empty-state">Aucun contenu pour ces filtres. Cliquez sur « + Nouveau contenu ».</div>') + '</section>';
    }

    var notifyEligible = (state.content || []).filter(function (x) {
      return (!calState.client || x.client_id === calState.client) && (x.status === 'draft' || x.status === 'ready_for_review');
    }).length;
    box.innerHTML = ctx.head(
      'CONTENT CALENDAR',
      'Calendrier de contenu',
      'Préparez le planning mensuel (images, vidéos, carrousels, formats IG), recevez les médias des clients et répondez à leurs questions.',
      '<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="small-btn dark" type="button" data-open-cal-notify>🔔 Notifier le client' + (notifyEligible ? ' (' + notifyEligible + ')' : '') + '</button><button class="lp-secondary" type="button" data-remind-due>Rappeler les échéances</button><button class="lp-primary green" type="button" data-new-item>+ Nouveau contenu</button></div>'
    ) + topTabs + controls + body + '<div data-admin-cal-modal></div>';

    if (calState.tab === 'plan' && calState.mode === 'ig') {
      box.querySelectorAll('[data-ig-thumb-id]').forEach(function (tile) {
        var item = items.find(function (x) { return x.id === tile.dataset.igThumbId; });
        var firstM = item && Array.isArray(item.content_calendar_media) && item.content_calendar_media[0];
        var holder = tile.querySelector('[data-ig-thumb-media]');
        if (!firstM || !holder) return;
        resolveMediaUrl(db, firstM).then(function (url) {
          if (!url || !holder.isConnected) return;
          holder.innerHTML = (firstM.mime_type || '').indexOf('video/') === 0
            ? '<video muted playsinline preload="metadata" src="' + e(url) + '"></video>'
            : '<img src="' + e(url) + '" alt="' + e(item.title) + '" loading="lazy">';
        });
      });
    }

    box.querySelectorAll('[data-admin-cal-tab]').forEach(function (b) {
      b.onclick = function () { calState.tab = b.dataset.adminCalTab; renderContent(ctx); };
    });
    box.querySelector('[data-prev]').onclick = function () { calState.date = new Date(year, month - 1, 1); renderContent(ctx); };
    box.querySelector('[data-next]').onclick = function () { calState.date = new Date(year, month + 1, 1); renderContent(ctx); };
    box.querySelector('[data-today]').onclick = function () { calState.date = new Date(); renderContent(ctx); };
    box.querySelector('[data-f-client]').onchange = function () { calState.client = this.value; renderContent(ctx); };
    box.querySelector('[data-f-platform]').onchange = function () { calState.platform = this.value; renderContent(ctx); };
    box.querySelector('[data-f-status]').onchange = function () { calState.status = this.value; renderContent(ctx); };
    box.querySelectorAll('[data-mode]').forEach(function (b) { b.onclick = function () { calState.tab = 'plan'; calState.mode = b.dataset.mode; renderContent(ctx); }; });
    box.querySelector('[data-open-cal-notify]').onclick = function () { openContentNotifyModal(ctx, calState.client); };
    box.querySelector('[data-new-item]').onclick = function () { openContentModal(ctx, null); };
    box.querySelector('[data-remind-due]').onclick = async function () {
      var b = this; b.disabled = true; b.textContent = 'Envoi…';
      var r = await db.functions.invoke('workspace-notifications', { body: { action: 'remind_due' } });
      b.disabled = false; b.textContent = r.error ? 'Erreur rappel' : 'Rappels envoyés (' + ((r.data && r.data.reminded) || 0) + ')';
    };
    box.querySelectorAll('[data-edit-item]').forEach(function (b) {
      b.onclick = function () {
        var item = (state.content || []).find(function (x) { return x.id === b.dataset.editItem; });
        if (item) openContentModal(ctx, item);
      };
    });
    box.querySelectorAll('[data-use-client-media]').forEach(function (b) {
      b.onclick = function () {
        calState.client = b.dataset.useClientMedia;
        openContentModal(ctx, null, {
          preAttach: [{ url: b.dataset.mediaUrl, name: b.dataset.mediaName || 'media-client', mime_type: b.dataset.mediaMime || 'image/jpeg' }]
        });
      };
    });
    box.querySelectorAll('[data-cal-qa-reply]').forEach(function (f) {
      f.onsubmit = async function (ev) {
        ev.preventDefault();
        var cid = f.dataset.calQaReply, ta = f.elements.body, text = ta.value.trim(), msgEl = box.querySelector('[data-cal-qa-msg="' + cid + '"]');
        if (!text) return;
        var btn = f.querySelector('[type=submit]'); btn.disabled = true; msgEl.textContent = '';
        var r = await db.rpc('send_support_message', { p_body: '[CAL_REPLY] ' + text, p_client_id: cid });
        btn.disabled = false;
        if (r.error) { msgEl.style.color = '#c53939'; msgEl.textContent = 'Erreur : ' + r.error.message; return; }
        ta.value = '';
        await ctx.reload();
      };
    });
  }

  function openContentNotifyModal(ctx, initialClientId) {
    var box = ctx.box, db = ctx.db, state = ctx.state, slot = box.querySelector('[data-admin-cal-modal]');
    var profiles = state.profiles || [];
    var cid = initialClientId || (profiles[0] && profiles[0].id) || '';

    function buildNotifyDialog() {
      var shopNameOf = function (id) {
        var found = profiles.find(function (p) { return p.id === id; });
        return found ? found.business_name : 'Client';
      };
      var clientOpts = profiles.map(function (p) {
        return '<option value="' + e(p.id) + '"' + (cid === p.id ? ' selected' : '') + '>' + e(p.business_name || 'Client') + '</option>';
      }).join('');
      var clientItems = (state.content || []).filter(function (x) { return x.client_id === cid; });
      var readyOrDraft = clientItems.filter(function (x) { return x.status === 'draft' || x.status === 'ready_for_review' || x.status === 'changes_requested'; });
      var listItems = readyOrDraft.length ? readyOrDraft : clientItems.slice(0, 12);
      var listHtml = listItems.length ? '<div style="display:grid;gap:8px;max-height:240px;overflow:auto;margin:8px 0 12px;padding:2px">' + listItems.map(function (x) {
        var checked = (x.status === 'draft' || x.status === 'ready_for_review') ? ' checked' : '';
        return '<label style="display:flex;align-items:center;gap:10px;padding:10px 12px;border:1px solid #e5e5e0;border-radius:10px;background:#fafaf8;cursor:pointer">' +
          '<input type="checkbox" name="notify_items" value="' + e(x.id) + '"' + checked + '>' +
          '<span style="flex:1;min-width:0"><strong>' + e(x.title) + '</strong><small style="display:block;color:#737373">' + e(labelOf(PLATFORMS, x.platform)) + ' · ' + e(fmtDate(x.scheduled_at || x.created_at)) + '</small></span>' +
          '<span class="badge ' + e(x.status) + '">' + e(labelOf(STATUSES, x.status)) + '</span>' +
        '</label>';
      }).join('') + '</div>' : '<p class="ws-muted">Aucun post créé pour ce client pour le moment.</p>';

      var defaultCheckedCount = listItems.filter(function (x) { return x.status === 'draft' || x.status === 'ready_for_review'; }).length || listItems.length;
      var defaultMsg = defaultCheckedCount > 1
        ? (defaultCheckedCount + ' nouvelles publications sont prêtes pour validation dans votre Content Calendar (' + shopNameOf(cid) + ').')
        : (defaultCheckedCount === 1 ? '1 nouvelle publication est prête pour validation dans votre Content Calendar.' : 'De nouveaux contenus sont disponibles dans votre Content Calendar.');

      slot.innerHTML = '<div class="ws-modal-backdrop" data-close></div><article class="ws-modal" role="dialog" aria-modal="true" style="width:min(640px,calc(100% - 28px))">' +
        '<button class="ws-close" type="button" data-close aria-label="Fermer">×</button>' +
        '<small>NOTIFICATION GROUPÉE</small>' +
        '<h2>Notifier le client · Content Calendar</h2>' +
        '<p class="ws-muted" style="margin-top:4px">Sélectionnez les publications prêtes (ex. 3 ou 4 posts) : les brouillons cochés passeront automatiquement en « Prêt pour validation » et le client recevra une alerte dans sa cloche, son tableau de bord et par e-mail.</p>' +
        '<form data-batch-notify-form>' +
          '<label class="lp-field"><span>Commerce *</span><select name="client_id" data-notify-client required>' + clientOpts + '</select></label>' +
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:12px">' +
            '<strong style="font-size:13px">Publications à notifier (' + listItems.length + ')</strong>' +
            '<div style="display:flex;gap:6px"><button type="button" class="small-btn" data-notify-all="1">Tout cocher</button><button type="button" class="small-btn" data-notify-all="0">Décocher</button></div>' +
          '</div>' +
          listHtml +
          '<label class="lp-field wide"><span>Message envoyé au client *</span><textarea name="message" rows="3" required maxlength="1000">' + e(defaultMsg) + '</textarea></label>' +
          '<div class="form-actions"><button class="lp-secondary" type="button" data-close>Annuler</button><button class="lp-primary green" type="submit" data-send-batch-notif>Envoyer la notification client</button></div>' +
          '<p class="lp-message" data-batch-notify-msg></p>' +
        '</form>' +
      '</article>';

      slot.querySelectorAll('[data-close]').forEach(function (b) { b.onclick = function () { slot.innerHTML = ''; }; });
      slot.querySelector('[data-notify-client]').onchange = function () { cid = this.value; buildNotifyDialog(); };
      slot.querySelectorAll('[data-notify-all]').forEach(function (b) {
        b.onclick = function () {
          var check = b.dataset.notifyAll === '1';
          slot.querySelectorAll('input[name="notify_items"]').forEach(function (cb) { cb.checked = check; });
        };
      });
      slot.querySelector('[data-batch-notify-form]').onsubmit = async function (ev) {
        ev.preventDefault();
        var form = ev.currentTarget, msg = form.querySelector('[data-batch-notify-msg]'), btn = form.querySelector('[data-send-batch-notif]');
        var checkedIds = Array.from(form.querySelectorAll('input[name="notify_items"]:checked')).map(function (cb) { return cb.value; });
        var noteText = String(form.elements.message.value || '').trim();
        if (!cid || !noteText) return;
        btn.disabled = true; msg.style.color = '#737373'; msg.textContent = 'Envoi de la notification…';
        try {
          var nowIso = new Date().toISOString();
          var sess = (await db.auth.getSession()).data.session;
          var checkedObjs = checkedIds.map(function (id) { return (state.content || []).find(function (x) { return x.id === id; }); }).filter(Boolean);
          var draftsToPromote = checkedObjs.filter(function (x) { return x.status === 'draft'; }).map(function (x) { return x.id; });
          if (draftsToPromote.length) {
            var upRes = await db.from('content_calendar_items').update({ status: 'ready_for_review', submitted_at: nowIso, updated_at: nowIso }).in('id', draftsToPromote);
            if (upRes.error) throw upRes.error;
            await db.from('content_calendar_audit_log').insert(draftsToPromote.map(function (id) {
              return { content_id: id, client_id: cid, actor_id: sess && sess.user ? sess.user.id : null, action: 'submitted_for_review', details: { batch_notify: true } };
            }));
          }
          try {
            await db.from('client_notifications').insert({
              client_id: cid, route: '#content-calendar', content_id: checkedIds[0] || null,
              title: checkedIds.length > 1 ? (checkedIds.length + ' publications à valider') : 'Nouveau contenu à valider',
              body: noteText,
            });
          } catch (_) {}
          if (checkedIds.length) {
            try { await db.functions.invoke('workspace-notifications', { body: { action: 'submitted_for_review', content_id: checkedIds[0] } }); } catch (_) {}
          }
          var titlesSummary = checkedObjs.slice(0, 4).map(function (x) { return x.title; }).join(', ');
          var fullAlert = noteText + (titlesSummary ? ' (' + titlesSummary + (checkedObjs.length > 4 ? '…' : '') + ')' : '');
          var sr = await db.rpc('send_support_message', { p_body: '[CAL_NOTIFY] ' + fullAlert, p_client_id: cid });
          if (sr.error) throw sr.error;
          msg.style.color = '#15803D';
          msg.textContent = 'Notification envoyée au client ✓' + (draftsToPromote.length ? ' (' + draftsToPromote.length + ' brouillon(s) soumis)' : '');
          setTimeout(async function () { slot.innerHTML = ''; await ctx.reload(); }, 650);
        } catch (err) {
          btn.disabled = false;
          msg.style.color = '#c53939';
          msg.textContent = 'Erreur : ' + (err && err.message ? err.message : 'envoi impossible');
        }
      };
    }

    buildNotifyDialog();
  }

  async function openContentModal(ctx, item, opts) {
    var box = ctx.box, db = ctx.db, state = ctx.state, slot = box.querySelector('[data-admin-cal-modal]');
    var isNew = !item;
    var adminNotes = '', feedback = [], audit = [], media = [];
    var extraAttach = (opts && Array.isArray(opts.preAttach)) ? opts.preAttach.slice() : [];
    if (!isNew) {
      var extra = await Promise.all([
        db.from('content_calendar_admin_notes').select('notes').eq('content_id', item.id).maybeSingle(),
        db.from('content_calendar_feedback').select('*').eq('content_id', item.id).order('created_at', { ascending: false }),
        db.from('content_calendar_audit_log').select('*').eq('content_id', item.id).order('created_at', { ascending: false }).limit(20),
        db.from('content_calendar_media').select('*').eq('content_id', item.id).order('sort_order'),
      ]);
      adminNotes = (extra[0].data && extra[0].data.notes) || '';
      feedback = extra[1].data || [];
      audit = extra[2].data || [];
      media = extra[3].data || [];
    }
    var meta = extractCalMeta(item || { client_notes: '' });
    var selectedClientId = (item ? item.client_id : calState.client) || (state.profiles[0] && state.profiles[0].id) || '';
    var clientUploads = parseCalMessages(state.chatMessages || [], selectedClientId).uploads;

    var clientOpts = (state.profiles || []).map(function (p) {
      return '<option value="' + e(p.id) + '"' + (selectedClientId === p.id ? ' selected' : '') + '>' + e(p.business_name || 'Client') + '</option>';
    }).join('');

    var mediaHtml = media.length ? '<div class="ws-media-grid">' + media.map(function (m) {
      return '<div class="ws-media-chip" data-media-id="' + e(m.id) + '"><span>' + e(m.file_name) + '</span><button type="button" data-del-media="' + e(m.id) + '" data-path="' + e(m.storage_path) + '" aria-label="Supprimer">×</button></div>';
    }).join('') + '</div>' : '<p class="ws-muted" data-no-media-msg>Aucun média attaché pour le moment.</p>';

    var clientPoolBtns = clientUploads.length ? '<div style="margin:8px 0"><small class="ws-muted" style="display:block;margin-bottom:6px">Médias partagés par ce client (clic pour attacher) :</small><div style="display:flex;flex-wrap:wrap;gap:6px">' + clientUploads.slice(0, 6).map(function (u) {
      return (u.files || []).map(function (f) {
        var mime = f.kind === 'video' ? 'video/mp4' : 'image/jpeg';
        return '<button type="button" class="small-btn" data-attach-url="' + e(f.url) + '" data-attach-name="' + e(f.name) + '" data-attach-mime="' + mime + '">+ ' + e(f.name) + '</button>';
      }).join('');
    }).join('') + '</div></div>' : '';

    var feedbackHtml = feedback.length ? '<h3>Décisions et commentaires du client</h3><ul class="ws-list">' + feedback.map(function (f) {
      return '<li><span><strong class="badge ' + e(f.decision) + '">' + e(labelOf(STATUSES, f.decision)) + '</strong> (v' + f.version_number + ') ' + e(f.comment || '') + '</span><small>' + fmtDate(f.created_at) + '</small></li>';
    }).join('') + '</ul>' : '';

    var auditHtml = audit.length ? '<details style="margin-top:14px"><summary style="cursor:pointer;font-weight:600">Historique d’audit (' + audit.length + ')</summary><ul class="ws-list">' + audit.map(function (a) {
      return '<li><span>' + e(a.action) + '</span><small>' + fmtDate(a.created_at) + '</small></li>';
    }).join('') + '</ul></details>' : '';

    slot.innerHTML = '<div class="ws-modal-backdrop" data-close></div><article class="ws-modal" role="dialog" aria-modal="true" style="width:min(820px,calc(100% - 28px))">' +
      '<button class="ws-close" type="button" data-close aria-label="Fermer">×</button>' +
      '<small>' + (isNew ? 'Nouveau contenu' : 'Version ' + (item.version_number || 1) + ' · ' + labelOf(STATUSES, item.status)) + '</small>' +
      '<h2>' + (isNew ? 'Créer un contenu' : e(item.title)) + '</h2>' +
      '<form data-cal-form><div class="form-grid">' +
        '<label class="lp-field"><span>Client *</span><select name="client_id" required>' + clientOpts + '</select></label>' +
        '<label class="lp-field"><span>Plateforme *</span><select name="platform">' + PLATFORMS.map(function (p) { return '<option value="' + p[0] + '"' + ((item && item.platform === p[0]) ? ' selected' : '') + '>' + e(p[1]) + '</option>'; }).join('') + '</select></label>' +
        '<label class="lp-field"><span>Format / Type *</span><select name="ig_kind">' + ADMIN_CAL_TYPES.map(function (t) { return '<option value="' + t[0] + '"' + (meta.kind === t[0] ? ' selected' : '') + '>' + e(t[1]) + '</option>'; }).join('') + '</select></label>' +
        '<label class="lp-field"><span>Taille / Ratio Instagram</span><select name="ig_ratio">' + IG_RATIOS.map(function (rt) { return '<option value="' + rt[0] + '"' + (meta.ratio === rt[0] ? ' selected' : '') + '>' + e(rt[1]) + '</option>'; }).join('') + '</select></label>' +
        '<label class="lp-field"><span>Statut</span><select name="status">' + STATUSES.map(function (s) { return '<option value="' + s[0] + '"' + (((item && item.status) || 'draft') === s[0] ? ' selected' : '') + '>' + e(s[1]) + '</option>'; }).join('') + '</select></label>' +
        '<label class="lp-field"><span>Titre *</span><input name="title" required maxlength="180" value="' + e(item ? item.title : '') + '"></label>' +
        '<label class="lp-field"><span>Date &amp; heure prévue</span><input type="datetime-local" name="scheduled_at" value="' + e(item ? toLocalInput(item.scheduled_at) : '') + '"></label>' +
        '<label class="lp-field"><span>Date limite de validation</span><input type="datetime-local" name="approval_deadline" value="' + e(item ? toLocalInput(item.approval_deadline) : '') + '"></label>' +
        '<label class="lp-field wide"><span>Légende (caption)</span><textarea name="caption" rows="4" maxlength="5000">' + e(item ? item.caption : '') + '</textarea></label>' +
        '<label class="lp-field wide"><span>Notes visibles par le client</span><textarea name="client_notes" rows="2" maxlength="3000">' + e(meta.cleanNotes) + '</textarea></label>' +
        '<label class="lp-field wide"><span>Notes internes Super Admin (jamais visibles par le client)</span><textarea name="admin_notes" rows="2" maxlength="5000">' + e(adminNotes) + '</textarea></label>' +
        '<label class="lp-field wide"><span>Images ou vidéos (Carrousel multi-slides possible · JPG, PNG, WebP, GIF, MP4, WebM, MOV · max 50 Mo)</span><input type="file" name="media_files" multiple accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime"></label>' +
      '</div>' + mediaHtml + clientPoolBtns + '<div class="cr-files-list" data-extra-attach></div>' +
      '<div class="admin-ig-preview" data-admin-ig-preview hidden></div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px">' +
        '<button class="lp-primary" type="submit" name="intent" value="save">Enregistrer</button>' +
        '<button class="lp-primary green" type="submit" name="intent" value="submit_review">' + (item && item.status === 'changes_requested' ? 'Créer nouvelle version & soumettre' : 'Soumettre au client') + '</button>' +
        (!isNew ? '<button class="lp-secondary" type="submit" name="intent" value="duplicate">Dupliquer</button>' : '') +
        (!isNew && item.status === 'draft' ? '<button class="small-btn danger" type="button" data-delete-item>Supprimer brouillon</button>' : '') +
      '</div><p class="lp-message" data-cal-msg role="alert"></p></form>' +
      feedbackHtml + auditHtml + '</article>';

    var extraAttachListEl = slot.querySelector('[data-extra-attach]');
    var igPreviewBox = slot.querySelector('[data-admin-ig-preview]');
    var existingResolved = [];

    function renderExtraChips() {
      extraAttachListEl.innerHTML = extraAttach.map(function (a, ix) {
        return '<span class="cr-file-chip"><span>' + e(a.name) + '</span><button type="button" data-del-extra="' + ix + '" aria-label="Retirer">×</button></span>';
      }).join('');
      extraAttachListEl.querySelectorAll('[data-del-extra]').forEach(function (b) {
        b.onclick = function () { extraAttach.splice(Number(b.dataset.delExtra), 1); renderExtraChips(); renderIgPreview(); };
      });
    }

    function renderIgPreview() {
      var formEl = slot.querySelector('[data-cal-form]');
      var ratioVal = (formEl && formEl.elements.ig_ratio.value) || 'auto';
      var kindVal = (formEl && formEl.elements.ig_kind.value) || 'post';
      var pendingFiles = Array.from((formEl && formEl.elements.media_files.files) || []).map(function (f) {
        return { url: URL.createObjectURL(f), mime: f.type, name: f.name };
      });
      var slides = existingResolved.concat(extraAttach.map(function (a) { return { url: a.url, mime: a.mime_type, name: a.name }; }), pendingFiles);
      if (!slides.length) { igPreviewBox.hidden = true; igPreviewBox.innerHTML = ''; return; }
      igPreviewBox.hidden = false;
      var ratioCls = ratioCssClass(ratioVal);
      igPreviewBox.innerHTML = '<small class="ws-muted" style="display:block;margin-bottom:8px;font-weight:700">Aperçu Instagram client (' + e(labelOf(ADMIN_CAL_TYPES, slides.length > 1 ? 'carousel' : kindVal)) + ' · ' + e(ratioVal) + ' · ' + slides.length + ' média(s))</small>' +
        '<div class="ig-stage ' + ratioCls + '" style="max-width:340px;border-radius:12px">' +
        '<div class="ig-carousel-track">' + slides.map(function (sl) {
          var isV = (sl.mime || '').indexOf('video/') === 0;
          return '<div class="ig-carousel-slide">' + (isV ? '<video controls muted playsinline src="' + e(sl.url) + '"></video>' : '<img src="' + e(sl.url) + '" alt="' + e(sl.name || '') + '">') + '</div>';
        }).join('') + '</div>' +
        (slides.length > 1 ? '<span class="ig-carousel-count">1 / ' + slides.length + ' (glisser / carrousel)</span>' : '') +
        '</div>';
    }

    if (media.length) {
      Promise.all(media.map(function (m) {
        return resolveMediaUrl(db, m).then(function (u) { return { url: u, mime: m.mime_type, name: m.file_name }; });
      })).then(function (res) {
        existingResolved = res.filter(function (r) { return !!r.url; });
        if (igPreviewBox.isConnected) renderIgPreview();
      });
    }
    renderExtraChips();
    renderIgPreview();

    slot.querySelectorAll('[data-attach-url]').forEach(function (b) {
      b.onclick = function () {
        extraAttach.push({ url: b.dataset.attachUrl, name: b.dataset.attachName || 'media-client', mime_type: b.dataset.attachMime || 'image/jpeg' });
        renderExtraChips();
        renderIgPreview();
      };
    });

    slot.querySelectorAll('[data-close]').forEach(function (b) { b.onclick = function () { slot.innerHTML = ''; }; });
    slot.querySelectorAll('[data-del-media]').forEach(function (b) {
      b.onclick = async function () {
        if (!/^https?:\/\//i.test(b.dataset.path)) {
          await db.storage.from('loyalty-content-media').remove([b.dataset.path]);
        }
        await db.from('content_calendar_media').delete().eq('id', b.dataset.delMedia);
        b.closest('.ws-media-chip').remove();
        existingResolved = existingResolved.filter(function (r) { return r.name !== (b.previousElementSibling && b.previousElementSibling.textContent); });
        renderIgPreview();
      };
    });

    var delBtn = slot.querySelector('[data-delete-item]');
    if (delBtn) {
      delBtn.onclick = async function () {
        if (!confirm('Supprimer ce brouillon définitivement ?')) return;
        await db.from('content_calendar_items').delete().eq('id', item.id);
        slot.innerHTML = '';
        await ctx.reload();
      };
    }

    var form = slot.querySelector('[data-cal-form]'), msg = slot.querySelector('[data-cal-msg]');
    if (form.elements.media_files) form.elements.media_files.onchange = function () {
      if (form.elements.media_files.files && form.elements.media_files.files.length > 1) form.elements.ig_kind.value = 'carousel';
      renderIgPreview();
    };
    if (form.elements.ig_ratio) form.elements.ig_ratio.onchange = renderIgPreview;
    if (form.elements.ig_kind) form.elements.ig_kind.onchange = renderIgPreview;

    form.onsubmit = async function (ev) {
      ev.preventDefault();
      msg.textContent = '';
      var intent = (ev.submitter && ev.submitter.value) || 'save';
      var fd = new FormData(form);
      var files = Array.from(form.elements.media_files.files || []);
      for (var i = 0; i < files.length; i++) {
        if (ALLOWED_MIME.indexOf(files[i].type) < 0) { msg.textContent = 'Format non autorisé : ' + files[i].name; return; }
        if (files[i].size > MAX_FILE_BYTES) { msg.textContent = 'Fichier trop lourd (> 50 Mo) : ' + files[i].name; return; }
      }
      var sess = (await db.auth.getSession()).data.session;
      var uid = sess && sess.user ? sess.user.id : null;
      var nextVersion = item ? item.version_number : 1;
      var status = fd.get('status') || 'draft';
      if (intent === 'submit_review') {
        if (item && (item.status === 'changes_requested' || item.status === 'rejected')) nextVersion += 1;
        status = 'ready_for_review';
      }
      if (intent === 'duplicate') {
        status = 'draft';
        nextVersion = 1;
      }

      var igKind = String(fd.get('ig_kind') || 'post');
      var igRatio = String(fd.get('ig_ratio') || 'auto');
      var dbContentType = igKind === 'carousel' ? 'post' : igKind;

      var row = {
        client_id: fd.get('client_id'),
        title: String(fd.get('title') || '').trim() + (intent === 'duplicate' ? ' (copie)' : ''),
        caption: String(fd.get('caption') || '').trim(),
        platform: fd.get('platform'),
        content_type: dbContentType,
        scheduled_at: fd.get('scheduled_at') ? new Date(fd.get('scheduled_at')).toISOString() : null,
        approval_deadline: fd.get('approval_deadline') ? new Date(fd.get('approval_deadline')).toISOString() : null,
        client_notes: formatCalNotes(fd.get('client_notes'), igKind, igRatio),
        status: status,
        version_number: nextVersion,
        updated_at: new Date().toISOString(),
      };
      if (intent === 'submit_review') row.submitted_at = new Date().toISOString();

      form.querySelectorAll('button').forEach(function (b) { b.disabled = true; });
      try {
        var saved;
        if (isNew || intent === 'duplicate') {
          row.created_by = uid;
          var ins = await db.from('content_calendar_items').insert(row).select('*').single();
          if (ins.error) throw ins.error;
          saved = ins.data;
        } else {
          var upd = await db.from('content_calendar_items').update(row).eq('id', item.id).select('*').single();
          if (upd.error) throw upd.error;
          saved = upd.data;
        }

        // Save private Super Admin notes separately (never readable by client).
        var priv = String(fd.get('admin_notes') || '').trim();
        await db.from('content_calendar_admin_notes').upsert({ content_id: saved.id, notes: priv || null, updated_at: new Date().toISOString() });

        // Attach pre-selected client media URLs.
        var sortIdx = media.length;
        for (var k = 0; k < extraAttach.length; k++) {
          var ex = extraAttach[k];
          await db.from('content_calendar_media').insert({
            content_id: saved.id, storage_path: ex.url, file_name: ex.name, mime_type: ex.mime_type || 'image/jpeg', file_size: 0, sort_order: sortIdx++,
          });
        }

        // Upload new media files.
        for (var j = 0; j < files.length; j++) {
          var f = files[j];
          var safe = f.name.replace(/[^a-zA-Z0-9._-]+/g, '_').slice(0, 80);
          var path = saved.client_id + '/' + saved.id + '/' + Date.now() + '-' + safe;
          var up = await db.storage.from('loyalty-content-media').upload(path, f, { contentType: f.type });
          if (up.error) throw up.error;
          await db.from('content_calendar_media').insert({
            content_id: saved.id, storage_path: path, file_name: f.name, mime_type: f.type, file_size: f.size, sort_order: sortIdx++,
          });
        }

        // Snapshot version + audit log.
        await db.from('content_calendar_versions').upsert({
          content_id: saved.id,
          version_number: saved.version_number,
          snapshot: { title: saved.title, caption: saved.caption, platform: saved.platform, content_type: saved.content_type, scheduled_at: saved.scheduled_at, client_notes: saved.client_notes },
          created_by: uid,
        }, { onConflict: 'content_id,version_number' });

        await db.from('content_calendar_audit_log').insert({
          content_id: saved.id,
          client_id: saved.client_id,
          actor_id: uid,
          action: intent === 'submit_review' ? 'submitted_for_review' : intent === 'duplicate' ? 'duplicated' : isNew ? 'created' : 'updated',
          metadata: { status: saved.status, version: saved.version_number },
        });

        if (intent === 'submit_review') {
          await db.functions.invoke('workspace-notifications', { body: { action: 'submitted_for_review', content_id: saved.id } }).catch(function () {});
        }

        slot.innerHTML = '';
        await ctx.reload();
      } catch (err) {
        msg.textContent = 'Erreur : ' + (err.message || 'Enregistrement impossible');
        form.querySelectorAll('button').forEach(function (b) { b.disabled = false; });
      }
    };
  }

  // ---------- 3. Super Admin Analytics (Visiteurs), Visibilité & SEO (Performances + Tâches manuelles) & Social Media Reports ----------
  var repState = {
    client: '',
    month: monthStart(new Date()),
    entryDate: new Date().toISOString().slice(0, 10),
    seoSection: 'tasks',
    seoTab: 'advanced_seo',
    taskPillar: '',
    taskStatus: '',
    taskPub: '',
    editingTaskId: '',
    taskAttachments: [],
    seoNotice: null,
    smPlat: 'instagram'
  };

  var SEO_PILLARS = [
    ['advanced_seo', 'Advanced SEO'],
    ['geo', 'GEO (IA)'],
    ['aeo', 'AEO'],
    ['local_seo', 'Local SEO']
  ];
  var SEO_TASK_STATUSES = [
    ['pending', 'En attente'],
    ['in_progress', 'En cours'],
    ['completed', 'Terminée']
  ];
  var SEO_TASK_PRIORITIES = [
    ['low', 'Basse'],
    ['medium', 'Normale'],
    ['high', 'Haute'],
    ['urgent', 'Urgente']
  ];
  var SEO_TASK_PUBS = [
    ['draft', 'Brouillon'],
    ['published', 'Publiée'],
    ['archived', 'Archivée']
  ];

  var SEO_TASKS_SQL = [
    'create table if not exists public.seo_monthly_plans (',
    '  id uuid primary key default gen_random_uuid(), client_id uuid not null references public.butcher_profiles(id) on delete cascade,',
    '  report_month date not null, monthly_objective text, program_duration_label text not null default \'Abonnement continu (mois par mois)\',',
    '  baseline_month date, notes text, created_by uuid, updated_by uuid, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),',
    '  unique (client_id, report_month));',
    'create table if not exists public.seo_monthly_tasks (',
    '  id uuid primary key default gen_random_uuid(), client_id uuid not null references public.butcher_profiles(id) on delete cascade,',
    '  report_month date not null, pillar text not null check (pillar in (\'advanced_seo\',\'geo\',\'aeo\',\'local_seo\')),',
    '  title text not null, description text, priority text not null default \'medium\', status text not null default \'pending\',',
    '  publication_status text not null default \'draft\', start_date date, due_date date, assigned_to text, expected_objective text,',
    '  target_url text, internal_notes text, client_notes text, attachments jsonb not null default \'[]\'::jsonb,',
    '  before_metrics text, after_metrics text, achieved_result text, completed_at timestamptz, published_at timestamptz, archived_at timestamptz,',
    '  created_by uuid, updated_by uuid, created_at timestamptz not null default now(), updated_at timestamptz not null default now());',
    'create table if not exists public.seo_task_activity_log (',
    '  id uuid primary key default gen_random_uuid(), task_id uuid references public.seo_monthly_tasks(id) on delete set null,',
    '  client_id uuid not null references public.butcher_profiles(id) on delete cascade, actor_id uuid, actor_email text, action text not null,',
    '  details jsonb not null default \'{}\'::jsonb, created_at timestamptz not null default now());',
    'create or replace view public.seo_client_published_tasks as select id,client_id,report_month,pillar,title,description,priority,status,publication_status,start_date,due_date,assigned_to,expected_objective,target_url,client_notes,attachments,before_metrics,after_metrics,achieved_result,completed_at,published_at,created_at,updated_at from public.seo_monthly_tasks where publication_status=\'published\' and client_id=auth.uid();',
    'grant select on public.seo_client_published_tasks to authenticated;'
  ].join('\n');

  function adminSeoPillars(seo) {
    var rawTasks = Array.isArray(seo && seo.tasks) ? seo.tasks : [], meta = null;
    rawTasks.forEach(function (t) {
      if (t && t.type === '__pillars_v1' && t.pillars) meta = t.pillars;
    });
    var src = (seo && seo.pillars) || meta || {};
    return {
      advanced_seo: Object.assign({ status: '', tech_score: '', top10: '', notes: '', keywords: [] }, src.advanced_seo || {}),
      geo: Object.assign({ status: '', citations: '', score: '', prompts_count: '', notes: '', queries: [] }, src.geo || {}),
      aeo: Object.assign({ status: '', snippets: '', questions_count: '', schema_status: '', notes: '', questions: [] }, src.aeo || {}),
      local_seo: Object.assign({ status: '', pack_rank: '', map_actions: '', notes: '', citations: [] }, src.local_seo || {})
    };
  }

  function renderSeoWorkspace(ctx) {
    var box = ctx.box, db = ctx.db, state = ctx.state;
    if (!repState.client && state.profiles && state.profiles.length) repState.client = state.profiles[0].id;
    var seo = (state.seo || []).find(function (x) { return x.client_id === repState.client && x.report_month === repState.month; }) ||
      (state.seo || []).find(function (x) { return x.client_id === repState.client; }) || {};
    var curShop = (state.profiles || []).find(function (p) { return p.id === repState.client; }) || {};
    var ap = adminSeoPillars(seo), adv = ap.advanced_seo, geoP = ap.geo, aeoP = ap.aeo, locP = ap.local_seo;
    var advKws = adv.keywords && adv.keywords.length ? adv.keywords : (Array.isArray(seo.keywords) ? seo.keywords : []);
    var kwLines = advKws.map(function (k) {
      return [k.keyword || '', k.current_rank != null ? k.current_rank : (k.position || ''), k.previous_rank != null ? k.previous_rank : ''].join(' | ');
    }).join('\n');
    var geoQueryLines = (Array.isArray(geoP.queries) ? geoP.queries : []).map(function (q) {
      return [q.prompt || '', q.engine || 'ChatGPT', q.result || ''].join(' | ');
    }).join('\n');
    var aeoQuestionLines = (Array.isArray(aeoP.questions) ? aeoP.questions : []).map(function (q) {
      return [q.question || '', q.answer_status || ''].join(' | ');
    }).join('\n');
    var locCitationLines = (Array.isArray(locP.citations) ? locP.citations : []).map(function (c) {
      return [c.directory || '', c.status || ''].join(' | ');
    }).join('\n');

    var curPlan = (state.seoPlans || []).find(function (x) { return x.client_id === repState.client && x.report_month === repState.month; }) ||
      (state.seoPlans || []).find(function (x) { return x.client_id === repState.client; }) || {};
    var monthTasksAll = (state.seoTasks || []).filter(function (t) { return t.client_id === repState.client && t.report_month === repState.month; });
    var publishedCount = monthTasksAll.filter(function (t) { return t.publication_status === 'published'; }).length;
    var draftCount = monthTasksAll.filter(function (t) { return t.publication_status === 'draft'; }).length;
    var pendingCount = monthTasksAll.filter(function (t) { return t.status === 'pending' && t.publication_status !== 'archived'; }).length;
    var inProgCount = monthTasksAll.filter(function (t) { return t.status === 'in_progress' && t.publication_status !== 'archived'; }).length;
    var doneCount = monthTasksAll.filter(function (t) { return t.status === 'completed' && t.publication_status !== 'archived'; }).length;
    var activeTaskCount = pendingCount + inProgCount + doneCount;
    var overallPct = activeTaskCount ? Math.round((doneCount / activeTaskCount) * 100) : 0;

    var filteredTasks = monthTasksAll.filter(function (t) {
      if (repState.taskPillar && t.pillar !== repState.taskPillar) return false;
      if (repState.taskStatus && t.status !== repState.taskStatus) return false;
      if (repState.taskPub && t.publication_status !== repState.taskPub) return false;
      return true;
    });
    var editingTask = repState.editingTaskId === 'new'
      ? { id: '', pillar: repState.taskPillar || repState.seoTab || 'advanced_seo', report_month: repState.month, priority: 'medium', status: 'pending', publication_status: 'draft', attachments: [] }
      : (monthTasksAll.concat(state.seoTasks || []).find(function (t) { return t.id === repState.editingTaskId; }) || null);

    var clientLogs = (state.seoTaskLogs || []).filter(function (l) { return l.client_id === repState.client; }).slice(0, 30);
    var seoCreditAsks = (state.creditRequests || []).filter(function (r) {
      return r.client_id === repState.client && (r.category === 'seo_geo' || /visibilit|seo|geo|aeo|local/i.test(String(r.title || '')));
    });

    var tasksAdminHtml = '';
    if (state.seoTasksError) {
      tasksAdminHtml += '<div class="panel mkt-setup-card" style="margin:0 0 14px"><div class="panel-head"><div><h3>Tables Visibilité &amp; SEO à activer sur Supabase</h3><p>Exécutez le script SQL dans Supabase pour enregistrer les tâches manuelles, plans mensuels et le journal d’activité (' + e(state.seoTasksError) + ').</p></div><button type="button" class="small-btn dark" data-copy-seo-sql>Copier le SQL</button></div><details><summary style="cursor:pointer;font-size:12.5px;font-weight:700">Voir le script SQL (ou consultez architecture/visibility-tasks-management.md)</summary><pre class="mkt-code">' + e(SEO_TASKS_SQL) + '</pre></details></div>';
    }
    tasksAdminHtml += '<div class="stats-grid" style="margin-bottom:12px">' +
      '<article class="stat-card"><small>Total du mois</small><strong>' + monthTasksAll.length + '</strong><span>' + publishedCount + ' publiée(s) · ' + draftCount + ' brouillon(s)</span></article>' +
      '<article class="stat-card"><small>En attente</small><strong>' + pendingCount + '</strong><span>Planifiées manuellement</span></article>' +
      '<article class="stat-card"><small>En cours</small><strong>' + inProgCount + '</strong><span>En production</span></article>' +
      '<article class="stat-card"><small>Terminées</small><strong>' + doneCount + ' <small style="font-size:13px">(' + overallPct + '%)</small></strong><span>Avancement du mois</span></article>' +
    '</div>' +
    '<div class="seo-progress-grid" style="margin-bottom:14px">' + SEO_PILLARS.map(function (pm) {
      var list = monthTasksAll.filter(function (t) { return t.pillar === pm[0] && t.publication_status !== 'archived'; });
      var cDone = list.filter(function (t) { return t.status === 'completed'; }).length;
      var pct = list.length ? Math.round((cDone / list.length) * 100) : 0;
      return '<div class="seo-progress-card"><div class="seo-progress-card-top"><span>' + pm[1] + '</span><b>' + cDone + ' / ' + list.length + '</b></div><div class="seo-progress-track"><i style="width:' + pct + '%"></i></div><small>' + pct + ' % terminées · reco. ~6/mois</small></div>';
    }).join('') + '</div>' +
    '<div class="ws-cal-controls" style="margin-bottom:10px">' +
      '<select data-admin-task-pillar aria-label="Filtrer par pilier"><option value="">Tous les piliers</option>' + SEO_PILLARS.map(function (p) { return '<option value="' + p[0] + '"' + (repState.taskPillar === p[0] ? ' selected' : '') + '>' + p[1] + '</option>'; }).join('') + '</select>' +
      '<select data-admin-task-status aria-label="Filtrer par statut"><option value="">Tous les statuts</option>' + SEO_TASK_STATUSES.map(function (s) { return '<option value="' + s[0] + '"' + (repState.taskStatus === s[0] ? ' selected' : '') + '>' + s[1] + '</option>'; }).join('') + '</select>' +
      '<select data-admin-task-pub aria-label="Filtrer par publication"><option value="">Toutes publications</option>' + SEO_TASK_PUBS.map(function (s) { return '<option value="' + s[0] + '"' + (repState.taskPub === s[0] ? ' selected' : '') + '>' + s[1] + '</option>'; }).join('') + '</select>' +
      '<button type="button" class="lp-primary green" data-seo-add-task>+ Ajouter une tâche</button>' +
    '</div>' +
    '<p class="field-help" style="margin:0 0 12px">Création 100 % manuelle : aucune tâche n’est générée ni reportée automatiquement au changement de mois. Recommandation indicative : ~6 tâches par pilier et par mois (sans limite).</p>';

    if (editingTask) {
      var taskAtts = repState.taskAttachments && repState.taskAttachments.length ? repState.taskAttachments : (Array.isArray(editingTask.attachments) ? editingTask.attachments : []);
      var attChips = taskAtts.map(function (a, ix) {
        return '<span class="cr-file-chip"><a href="' + e(a.url) + '" target="_blank" rel="noopener">' + e(a.name || a.url) + '</a><button type="button" data-del-task-att="' + ix + '" aria-label="Retirer">×</button></span>';
      }).join('');
      tasksAdminHtml += '<form class="panel" style="margin:0 0 14px;border:1.5px solid #171717;background:#FAF9F5" data-seo-task-form>' +
        '<div class="panel-head"><div><h3>' + (editingTask.id ? 'Modifier la tâche' : 'Nouvelle tâche manuelle') + '</h3><p>Seuls le commerce, le mois, le pilier et le titre sont obligatoires.</p></div><button type="button" class="small-btn" data-seo-task-cancel>Fermer</button></div>' +
        '<div class="form-grid">' +
          '<label class="lp-field"><span>Commerce *</span><input value="' + e(curShop.business_name || 'Commerce') + '" readonly></label>' +
          '<label class="lp-field"><span>Mois et année *</span><input type="month" name="report_month" required value="' + e(String(editingTask.report_month || repState.month).slice(0, 7)) + '"></label>' +
          '<label class="lp-field"><span>Pilier d’optimisation *</span><select name="pillar" required>' + SEO_PILLARS.map(function (p) { return '<option value="' + p[0] + '"' + (editingTask.pillar === p[0] ? ' selected' : '') + '>' + p[1] + '</option>'; }).join('') + '</select></label>' +
          '<label class="lp-field"><span>Priorité</span><select name="priority">' + SEO_TASK_PRIORITIES.map(function (p) { return '<option value="' + p[0] + '"' + ((editingTask.priority || 'medium') === p[0] ? ' selected' : '') + '>' + p[1] + '</option>'; }).join('') + '</select></label>' +
          '<label class="lp-field wide"><span>Titre de la tâche *</span><input name="title" required maxlength="200" value="' + e(editingTask.title || '') + '" placeholder="Ex. Optimiser les balises Title et H1 des pages locales"></label>' +
          '<label class="lp-field wide"><span>Description de la tâche</span><textarea name="description" rows="2" placeholder="Détail de l’intervention prévue…">' + e(editingTask.description || '') + '</textarea></label>' +
          '<label class="lp-field"><span>Statut</span><select name="status">' + SEO_TASK_STATUSES.map(function (s) { return '<option value="' + s[0] + '"' + ((editingTask.status || 'pending') === s[0] ? ' selected' : '') + '>' + s[1] + '</option>'; }).join('') + '</select></label>' +
          '<label class="lp-field"><span>Membre assigné</span><input name="assigned_to" maxlength="100" value="' + e(editingTask.assigned_to || '') + '" placeholder="Ex. Équipe SEO Stamup"></label>' +
          '<label class="lp-field"><span>Date de début</span><input type="date" name="start_date" value="' + e(editingTask.start_date || '') + '"></label>' +
          '<label class="lp-field"><span>Échéance</span><input type="date" name="due_date" value="' + e(editingTask.due_date || '') + '"></label>' +
          '<label class="lp-field wide"><span>Objectif attendu</span><input name="expected_objective" maxlength="300" value="' + e(editingTask.expected_objective || '') + '" placeholder="Ex. Entrer dans le Top 3 Google Maps sur la requête principale"></label>' +
          '<label class="lp-field wide"><span>URL cible (si applicable)</span><input type="url" name="target_url" value="' + e(editingTask.target_url || '') + '" placeholder="https://…"></label>' +
          '<label class="lp-field"><span>Métriques avant</span><input name="before_metrics" maxlength="200" value="' + e(editingTask.before_metrics || '') + '" placeholder="Ex. Position #8 · 120 clics"></label>' +
          '<label class="lp-field"><span>Métriques après</span><input name="after_metrics" maxlength="200" value="' + e(editingTask.after_metrics || '') + '" placeholder="Ex. Position #2 · 310 clics"></label>' +
          '<label class="lp-field wide"><span>Notes internes (Super Admin uniquement — masquées au client)</span><textarea name="internal_notes" rows="2">' + e(editingTask.internal_notes || '') + '</textarea></label>' +
          '<label class="lp-field wide"><span>Notes visibles par le client</span><textarea name="client_notes" rows="2">' + e(editingTask.client_notes || '') + '</textarea></label>' +
          '<div class="lp-field wide"><span>Pièces jointes (fichiers ou liens)</span><div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><label class="small-btn" style="cursor:pointer;margin:0">Importer un fichier<input type="file" data-task-att-upload hidden></label><input type="url" name="att_url" placeholder="https://… (lien justificatif)" style="flex:1;min-width:180px"><input name="att_name" placeholder="Nom (optionnel)" style="width:150px"><button type="button" class="small-btn" data-task-att-add>Ajouter lien</button></div><div class="cr-files-list" style="margin-top:6px" data-task-att-list>' + attChips + '</div></div>' +
          '<label class="lp-field"><span>Date d’achèvement (si Terminée)</span><input type="date" name="completed_at" value="' + e(editingTask.completed_at ? String(editingTask.completed_at).slice(0, 10) : '') + '"></label>' +
          '<label class="lp-field"><span>Résultat obtenu (visible client si Terminée)</span><input name="achieved_result" maxlength="300" value="' + e(editingTask.achieved_result || '') + '" placeholder="Ex. +38 % de clics et passage en position #2"></label>' +
        '</div>' +
        '<div class="form-actions" style="flex-wrap:wrap">' +
          '<button type="button" class="small-btn dark" data-task-save="draft">Enregistrer en brouillon</button>' +
          '<button type="button" class="lp-primary green" data-task-save="published">Publier au client</button>' +
          (editingTask.id ? '<button type="button" class="small-btn" data-task-save="archived">Archiver</button>' : '') +
        '</div><p class="lp-message" data-seo-task-msg></p></form>';
    }

    var adminTaskCards = filteredTasks.length ? filteredTasks.map(function (t) {
      var attHtml = Array.isArray(t.attachments) && t.attachments.length
        ? '<div class="cr-task-files">' + t.attachments.map(function (a) { return '<a class="cr-task-file" href="' + e(a.url) + '" target="_blank" rel="noopener">' + e(a.name || a.url) + '</a>'; }).join('') + '</div>'
        : '';
      return '<article class="seo-task-item' + (t.status === 'completed' ? ' is-completed' : '') + '" data-seo-task-card="' + e(t.id) + '">' +
        '<div class="seo-task-head"><div class="seo-task-badges">' +
          '<span class="seo-pill">' + e(labelOf(SEO_PILLARS, t.pillar)) + '</span>' +
          '<span class="seo-pill is-' + e(t.publication_status || 'draft') + '">' + e(labelOf(SEO_TASK_PUBS, t.publication_status || 'draft')) + '</span>' +
          '<span class="badge ' + e(t.status || 'pending') + '">' + e(labelOf(SEO_TASK_STATUSES, t.status || 'pending')) + '</span>' +
          (t.priority === 'urgent' || t.priority === 'high' ? '<span class="seo-pill is-prio-' + e(t.priority) + '">' + e(labelOf(SEO_TASK_PRIORITIES, t.priority)) + '</span>' : '') +
        '</div>' +
        '<select data-quick-task-status="' + e(t.id) + '" aria-label="Changer le statut" style="min-height:30px;padding:0 8px;border:1px solid #d5d7de;border-radius:8px">' + SEO_TASK_STATUSES.map(function (s) { return '<option value="' + s[0] + '"' + (t.status === s[0] ? ' selected' : '') + '>' + s[1] + '</option>'; }).join('') + '</select></div>' +
        '<h4 class="seo-task-title">' + e(t.title) + '</h4>' +
        (t.description ? '<p class="seo-task-desc">' + e(t.description).replace(/\n/g, '<br>') + '</p>' : '') +
        '<div class="seo-task-facts">' +
          (t.assigned_to ? '<div><small>Responsable</small><strong>' + e(t.assigned_to) + '</strong></div>' : '') +
          (t.start_date || t.due_date ? '<div><small>Période</small><strong>' + e((t.start_date || '—') + ' → ' + (t.due_date || '—')) + '</strong></div>' : '') +
          (t.expected_objective ? '<div><small>Objectif attendu</small><strong>' + e(t.expected_objective) + '</strong></div>' : '') +
          (t.before_metrics || t.after_metrics ? '<div><small>Avant / Après</small><strong>' + e((t.before_metrics || '—') + ' → ' + (t.after_metrics || '—')) + '</strong></div>' : '') +
          (t.target_url ? '<div><small>URL cible</small><strong><a href="' + e(t.target_url) + '" target="_blank" rel="noopener">' + e(t.target_url) + '</a></strong></div>' : '') +
        '</div>' +
        (t.client_notes ? '<p class="ws-muted" style="margin:0;font-size:12.5px"><strong>Note client :</strong> ' + e(t.client_notes) + '</p>' : '') +
        (t.internal_notes ? '<div class="seo-task-internal"><strong>Note interne :</strong> ' + e(t.internal_notes) + '</div>' : '') +
        attHtml +
        (t.achieved_result ? '<div class="seo-task-result"><strong>Résultat obtenu' + (t.completed_at ? ' (' + e(String(t.completed_at).slice(0, 10)) + ')' : '') + ' :</strong> ' + e(t.achieved_result) + '</div>' : '') +
        '<div class="seo-task-actions">' +
          '<button type="button" class="small-btn" data-edit-task="' + e(t.id) + '">Modifier</button>' +
          (t.publication_status !== 'published' ? '<button type="button" class="small-btn dark" data-pub-task="' + e(t.id) + '" data-pub-val="published">Publier</button>' : '<button type="button" class="small-btn" data-pub-task="' + e(t.id) + '" data-pub-val="draft">Passer en brouillon</button>') +
          (t.status !== 'completed' ? '<button type="button" class="small-btn" data-complete-task="' + e(t.id) + '">✓ Terminer</button>' : '') +
          '<input type="month" data-transfer-month="' + e(t.id) + '" value="' + e(repState.month.slice(0, 7)) + '" aria-label="Mois cible" style="min-height:30px;padding:0 6px;border:1px solid #d5d7de;border-radius:8px;font-size:12px">' +
          '<button type="button" class="small-btn" data-copy-task="' + e(t.id) + '">Copier</button>' +
          '<button type="button" class="small-btn" data-move-task="' + e(t.id) + '">Déplacer</button>' +
          '<button type="button" class="small-btn danger" data-del-task="' + e(t.id) + '">Supprimer</button>' +
        '</div></article>';
    }).join('') : '<div class="empty-state" style="padding:20px">Aucune tâche manuelle pour ce mois et ces filtres. Cliquez sur « + Ajouter une tâche » pour créer le plan du mois.</div>';

    var logsHtml = '<details style="margin-top:14px"><summary style="cursor:pointer;font-size:13px;font-weight:700">Journal d’activité administrateur (' + clientLogs.length + ')</summary>' +
      (clientLogs.length ? '<div class="table-wrap" style="margin-top:8px"><table class="data-table"><thead><tr><th>Date</th><th>Admin</th><th>Action</th><th>Détails</th></tr></thead><tbody>' + clientLogs.map(function (lg) {
        return '<tr><td>' + fmtDate(lg.created_at) + '</td><td>' + e(lg.actor_email || 'Admin') + '</td><td><strong>' + e(lg.action) + '</strong></td><td><small>' + e((lg.details && (lg.details.title || lg.details.target_month)) || '—') + '</small></td></tr>';
      }).join('') + '</tbody></table></div>' : '<p class="ws-muted" style="margin-top:8px">Aucune activité enregistrée pour ce commerce.</p>') + '</details>';

    var seoCreditsHtml = seoCreditAsks.length ? '<section class="panel" style="margin-top:14px;border-color:#F3E5B1;background:#FFFDF6"><div class="panel-head"><div><h3>Demandes crédits spécifiques Visibilité &amp; SEO (' + seoCreditAsks.length + ')</h3><p>Envoyées par le client depuis son onglet « Suivi des tâches ».</p></div><a class="small-btn dark" href="#credits">Traiter dans Crédits →</a></div><ul class="ws-list">' + seoCreditAsks.slice(0, 6).map(function (cr) {
      return '<li><span><strong>' + e(cr.title) + '</strong><br><small>' + fmtDate(cr.created_at) + '</small></span><span class="badge ' + e(cr.status) + '">' + e(cr.status) + '</span></li>';
    }).join('') + '</ul></section>' : '';

    tasksAdminHtml += '<div class="seo-task-list">' + adminTaskCards + '</div>' + seoCreditsHtml + logsHtml;

    var hasGps = curShop.latitude != null && curShop.longitude != null;
    var localConfigHtml = '<section class="panel" style="margin:0 0 14px"><div class="panel-head"><div><h3>Fiche établissement &amp; Local SEO (' + e(curShop.business_name || 'Commerce') + ')</h3><p>Configurez la position locale, le lien d’avis Google et les indicateurs Local SEO.</p></div><span class="badge ' + (hasGps ? 'active' : 'pending') + '">' + (hasGps ? 'GPS vérifié ✓' : 'GPS manquant') + '</span></div>' +
      '<div class="seo-task-facts" style="margin-bottom:14px">' +
        '<div><small>Adresse</small><strong>' + e([curShop.address, curShop.postal_code, curShop.city].filter(Boolean).join(', ') || 'À compléter') + '</strong></div>' +
        '<div><small>Téléphone</small><strong>' + e(curShop.phone || '—') + '</strong></div>' +
        '<div><small>Coordonnées GPS</small><strong>' + (hasGps ? e(curShop.latitude + ', ' + curShop.longitude) : 'Non renseignées') + '</strong></div>' +
        '<div><small>Statut Google Business</small><strong>' + e(seo.google_business_status || '—') + '</strong></div>' +
      '</div>' +
      '<form data-local-config-form><div class="form-grid">' +
        '<label class="lp-field wide"><span>Lien d’avis Google (Google Business Profile)</span><input type="url" name="google_review_url" value="' + e(curShop.google_review_url || '') + '" placeholder="https://g.page/r/…/review"></label>' +
        '<label class="lp-field"><span>Statut Local SEO</span><input name="local_seo_status" value="' + e(locP.status || seo.local_seo_status || '') + '" placeholder="Ex. Top 3 Pack Local"></label>' +
        '<label class="lp-field"><span>Google Business Profile</span><input name="google_business_status" value="' + e(seo.google_business_status || '') + '" placeholder="Ex. Vérifié · 4.9★"></label>' +
        '<label class="lp-field"><span>Position Pack Local Maps</span><input name="loc_pack_rank" value="' + e(locP.pack_rank || '') + '" placeholder="Ex. #1 Maps"></label>' +
        '<label class="lp-field"><span>Appels &amp; itinéraires Maps</span><input name="loc_map_actions" value="' + e(locP.map_actions || '') + '" placeholder="Ex. 154"></label>' +
        '<label class="lp-field wide"><span>Annuaires locaux / NAP (1 par ligne : annuaire | statut)</span><textarea name="loc_citations" rows="3" placeholder="Google Maps | Vérifié ✓">' + e(locCitationLines) + '</textarea></label>' +
        '<label class="lp-field wide"><span>Note Local SEO</span><input name="loc_notes" value="' + e(locP.notes || '') + '"></label>' +
      '</div><div class="form-actions"><button type="submit" class="lp-primary green">Enregistrer Configuration Local SEO</button><a class="small-btn" href="#businesses">Modifier GPS / commerce</a></div><p class="lp-message" data-local-config-msg></p></form></section>' +
      '<div data-seo-google-overview></div>';

    box.innerHTML = ctx.head('VISIBILITÉ & SEO', 'Visibilité & SEO · ' + e(curShop.business_name || 'Commerce'), 'Section dédiée pour configurer Local SEO, saisir les données des 4 piliers et gérer manuellement Suivi des tâches (' + doneCount + '/' + monthTasksAll.length + ').') +
      '<section class="panel"><div class="ws-cal-controls" style="margin:0">' +
        '<select data-rep-client aria-label="Client">' + (state.profiles || []).map(function (p) { return '<option value="' + e(p.id) + '"' + (repState.client === p.id ? ' selected' : '') + '>' + e(p.business_name || 'Client') + '</option>'; }).join('') + '</select>' +
        '<input class="ws-range" type="month" data-rep-month value="' + e(repState.month.slice(0, 7)) + '" aria-label="Mois du rapport">' +
      '</div></section>' +
      '<section class="panel">' +
        '<form data-seo-plan-form style="margin-bottom:14px;padding:12px;border:1px solid #EAE6DC;border-radius:12px;background:#FAF9F5"><div class="form-grid">' +
          '<label class="lp-field"><span>Durée du programme (libre, sans plafond 8 mois)</span><input name="program_duration_label" value="' + e(curPlan.program_duration_label || 'Abonnement continu (mois par mois)') + '" placeholder="Ex. Abonnement continu (mois par mois)"></label>' +
          '<label class="lp-field"><span>Mois de référence (baseline)</span><input type="month" name="baseline_month" value="' + e(curPlan.baseline_month ? String(curPlan.baseline_month).slice(0, 7) : '') + '"></label>' +
          '<label class="lp-field wide"><span>Objectif mensuel du commerce (' + e(repState.month.slice(0, 7)) + ')</span><input name="monthly_objective" value="' + e(curPlan.monthly_objective || '') + '" placeholder="Ex. Gagner 5 mots-clés Top 3 locaux et renforcer les citations ChatGPT/Gemini"></label>' +
        '</div><div class="form-actions"><button type="submit" class="small-btn dark">Enregistrer le programme &amp; l’objectif</button></div><p class="lp-message" data-seo-plan-msg></p></form>' +
        '<div class="cr-main-tabs" role="tablist" aria-label="Workspace Visibilité & SEO" style="margin:0 0 14px">' +
          '<button type="button" role="tab" data-admin-seo-sec="tasks" aria-selected="' + (repState.seoSection === 'tasks') + '">Suivi des tâches (' + doneCount + '/' + monthTasksAll.length + ')</button>' +
          '<button type="button" role="tab" data-admin-seo-sec="perf" aria-selected="' + (repState.seoSection === 'perf') + '">Performances (4 piliers)</button>' +
          '<button type="button" role="tab" data-admin-seo-sec="local_config" aria-selected="' + (repState.seoSection === 'local_config') + '">Configuration Local SEO</button>' +
        '</div>' +
        '<div data-admin-seo-sec-pane="tasks"' + (repState.seoSection === 'tasks' ? '' : ' hidden') + '>' + tasksAdminHtml + '</div>' +
        '<div data-admin-seo-sec-pane="perf"' + (repState.seoSection === 'perf' ? '' : ' hidden') + '>' +
          '<div class="cr-main-tabs" role="tablist" aria-label="Piliers Visibilité & SEO" style="margin:0 0 14px">' +
            SEO_PILLARS.map(function (t) {
              return '<button type="button" role="tab" data-admin-seo-tab="' + t[0] + '" aria-selected="' + (repState.seoTab === t[0]) + '">' + t[1] + '</button>';
            }).join('') +
          '</div>' +
          '<form data-seo-form>' +
            '<div class="form-grid" data-admin-seo-pane="advanced_seo"' + (repState.seoTab === 'advanced_seo' ? '' : ' hidden') + '>' +
              '<label class="lp-field"><span>Statut Advanced SEO</span><input name="adv_status" placeholder="Ex. Top 3 Google · +18 %" value="' + e(adv.status || '') + '"></label>' +
              '<label class="lp-field"><span>Score technique SEO</span><input name="adv_tech_score" placeholder="Ex. 94 / 100" value="' + e(adv.tech_score || '') + '"></label>' +
              '<label class="lp-field"><span>Impressions recherche</span><input type="number" min="0" name="impressions" value="' + e(seo.impressions || 0) + '"></label>' +
              '<label class="lp-field"><span>Clics recherche</span><input type="number" min="0" name="clicks" value="' + e(seo.clicks || 0) + '"></label>' +
              '<label class="lp-field"><span>Mots-clés Top 10</span><input name="adv_top10" placeholder="Ex. 12" value="' + e(adv.top10 || '') + '"></label>' +
              '<label class="lp-field wide"><span>Mots-clés suivis (1 par ligne : mot-clé | rang actuel | rang précédent)</span><textarea name="keywords" rows="3" placeholder="boucherie nice | 2 | 5">' + e(kwLines) + '</textarea></label>' +
              '<label class="lp-field wide"><span>Note de performance Advanced SEO</span><input name="adv_notes" value="' + e(adv.notes || '') + '"></label>' +
            '</div>' +
            '<div class="form-grid" data-admin-seo-pane="geo"' + (repState.seoTab === 'geo' ? '' : ' hidden') + '>' +
              '<label class="lp-field"><span>Statut GEO (IA)</span><input name="geo_status" placeholder="Ex. Recommandé IA" value="' + e(geoP.status || '') + '"></label>' +
              '<label class="lp-field"><span>Citations IA (ce mois)</span><input name="geo_citations" placeholder="Ex. 18" value="' + e(geoP.citations || '') + '"></label>' +
              '<label class="lp-field"><span>Score visibilité IA</span><input name="geo_score" placeholder="Ex. 82 %" value="' + e(geoP.score || '') + '"></label>' +
              '<label class="lp-field"><span>Prompts suivis</span><input name="geo_prompts" placeholder="Ex. 12" value="' + e(geoP.prompts_count || '') + '"></label>' +
              '<label class="lp-field wide"><span>Requêtes IA suivies (1 par ligne : prompt | moteur | résultat)</span><textarea name="geo_queries" rows="3" placeholder="Meilleur artisan | ChatGPT | Cité Top 3">' + e(geoQueryLines) + '</textarea></label>' +
              '<label class="lp-field wide"><span>Note de performance GEO</span><input name="geo_notes" value="' + e(geoP.notes || '') + '"></label>' +
            '</div>' +
            '<div class="form-grid" data-admin-seo-pane="aeo"' + (repState.seoTab === 'aeo' ? '' : ' hidden') + '>' +
              '<label class="lp-field"><span>Statut AEO</span><input name="aeo_status" placeholder="Ex. Optimisé" value="' + e(aeoP.status || '') + '"></label>' +
              '<label class="lp-field"><span>Extraits gagnés (Snippets)</span><input name="aeo_snippets" placeholder="Ex. 6" value="' + e(aeoP.snippets || '') + '"></label>' +
              '<label class="lp-field"><span>Questions (PAA) couvertes</span><input name="aeo_questions_count" placeholder="Ex. 14" value="' + e(aeoP.questions_count || '') + '"></label>' +
              '<label class="lp-field"><span>Schema / JSON-LD</span><input name="aeo_schema" placeholder="Ex. Actif ✓" value="' + e(aeoP.schema_status || '') + '"></label>' +
              '<label class="lp-field wide"><span>Questions directes suivies (1 par ligne : question | résultat)</span><textarea name="aeo_questions" rows="3" placeholder="Horaires ? | Réponse directe #1">' + e(aeoQuestionLines) + '</textarea></label>' +
              '<label class="lp-field wide"><span>Note de performance AEO</span><input name="aeo_notes" value="' + e(aeoP.notes || '') + '"></label>' +
            '</div>' +
            '<div class="form-grid" data-admin-seo-pane="local_seo"' + (repState.seoTab === 'local_seo' ? '' : ' hidden') + '>' +
              '<label class="lp-field"><span>Statut Local SEO</span><input name="local_seo_status" placeholder="Ex. Top 3 Pack Local" value="' + e(locP.status || seo.local_seo_status || '') + '"></label>' +
              '<label class="lp-field"><span>Google Business Profile</span><input name="google_business_status" placeholder="Ex. Vérifié · 4.9★" value="' + e(seo.google_business_status || '') + '"></label>' +
              '<label class="lp-field"><span>Position Pack Local</span><input name="loc_pack_rank" placeholder="Ex. #1 Maps" value="' + e(locP.pack_rank || '') + '"></label>' +
              '<label class="lp-field"><span>Appels &amp; itinéraires Maps</span><input name="loc_map_actions" placeholder="Ex. 142" value="' + e(locP.map_actions || '') + '"></label>' +
              '<label class="lp-field wide"><span>Annuaires locaux / NAP (1 par ligne : annuaire | statut)</span><textarea name="loc_citations" rows="3" placeholder="Google Maps | Vérifié ✓">' + e(locCitationLines) + '</textarea></label>' +
              '<label class="lp-field wide"><span>Note de performance Local SEO</span><input name="loc_notes" value="' + e(locP.notes || '') + '"></label>' +
            '</div>' +
            '<div class="form-grid" style="margin-top:12px;padding-top:12px;border-top:1px solid #EAE6DC">' +
              '<label class="lp-field wide"><span>Résumé global de performances</span><textarea name="visibility_summary" rows="2">' + e(seo.visibility_summary || '') + '</textarea></label>' +
              '<label class="lp-field wide"><span>Actions recommandées</span><textarea name="recommendations" rows="2">' + e(seo.recommendations || '') + '</textarea></label>' +
              '<label class="lp-field wide"><span>Rapport mensuel de performances</span><textarea name="monthly_report" rows="2">' + e(seo.monthly_report || '') + '</textarea></label>' +
            '</div>' +
          '<div class="form-actions"><button class="lp-primary" type="submit">Enregistrer les performances</button></div><p class="lp-message" data-seo-msg></p></form>' +
        '</div>' +
        '<div data-admin-seo-sec-pane="local_config"' + (repState.seoSection === 'local_config' ? '' : ' hidden') + '>' + localConfigHtml + '</div>' +
      '</section>';

    var seoGoogleBox = box.querySelector('[data-seo-google-overview]');
    if (seoGoogleBox && window.StamupGoogle) window.StamupGoogle.admin(seoGoogleBox, db);

    box.querySelector('[data-rep-client]').onchange = function () { repState.client = this.value; renderSeoWorkspace(ctx); };
    box.querySelector('[data-rep-month]').onchange = function () { if (this.value) { repState.month = this.value + '-01'; renderSeoWorkspace(ctx); } };

    async function logSeoTaskActivity(taskId, action, details) {
      var sess = (await db.auth.getSession()).data.session;
      await db.from('seo_task_activity_log').insert({
        task_id: taskId || null,
        client_id: repState.client,
        actor_id: sess && sess.user ? sess.user.id : null,
        actor_email: (sess && sess.user && sess.user.email) || null,
        action: action,
        details: details || {}
      });
    }

    var copySqlSeoBtn = box.querySelector('[data-copy-seo-sql]');
    if (copySqlSeoBtn) copySqlSeoBtn.onclick = async function () {
      await navigator.clipboard.writeText(SEO_TASKS_SQL);
      this.textContent = 'SQL copié ✓';
    };

    var planForm = box.querySelector('[data-seo-plan-form]');
    if (planForm) planForm.onsubmit = async function (ev) {
      ev.preventDefault();
      var fd = new FormData(planForm), pMsg = planForm.querySelector('[data-seo-plan-msg]');
      var sess = (await db.auth.getSession()).data.session;
      var baseMo = String(fd.get('baseline_month') || '').trim();
      var r = await db.from('seo_monthly_plans').upsert({
        client_id: repState.client,
        report_month: repState.month,
        program_duration_label: String(fd.get('program_duration_label') || '').trim() || 'Abonnement continu (mois par mois)',
        baseline_month: baseMo ? baseMo + '-01' : null,
        monthly_objective: String(fd.get('monthly_objective') || '').trim() || null,
        updated_by: sess && sess.user ? sess.user.id : null,
        updated_at: new Date().toISOString()
      }, { onConflict: 'client_id,report_month' });
      pMsg.style.color = r.error ? '#c53939' : '#15803D';
      pMsg.textContent = r.error ? 'Erreur : ' + r.error.message : 'Programme & objectif mensuel enregistrés ✓';
      if (!r.error) await ctx.reload();
    };

    box.querySelectorAll('[data-admin-seo-sec]').forEach(function (sb) {
      sb.onclick = function () {
        repState.seoSection = sb.dataset.adminSeoSec;
        box.querySelectorAll('[data-admin-seo-sec]').forEach(function (b) { b.setAttribute('aria-selected', String(b === sb)); });
        box.querySelectorAll('[data-admin-seo-sec-pane]').forEach(function (p) { p.hidden = p.dataset.adminSeoSecPane !== repState.seoSection; });
      };
    });

    var addTaskBtn = box.querySelector('[data-seo-add-task]');
    if (addTaskBtn) addTaskBtn.onclick = function () { repState.editingTaskId = 'new'; repState.taskAttachments = []; renderSeoWorkspace(ctx); };
    var cancelTaskBtn = box.querySelector('[data-seo-task-cancel]');
    if (cancelTaskBtn) cancelTaskBtn.onclick = function () { repState.editingTaskId = ''; repState.taskAttachments = []; renderSeoWorkspace(ctx); };
    var pillarSel = box.querySelector('[data-admin-task-pillar]');
    if (pillarSel) pillarSel.onchange = function () { repState.taskPillar = this.value; renderSeoWorkspace(ctx); };
    var stSel = box.querySelector('[data-admin-task-status]');
    if (stSel) stSel.onchange = function () { repState.taskStatus = this.value; renderSeoWorkspace(ctx); };
    var pubSel = box.querySelector('[data-admin-task-pub]');
    if (pubSel) pubSel.onchange = function () { repState.taskPub = this.value; renderSeoWorkspace(ctx); };

    var taskForm = box.querySelector('[data-seo-task-form]');
    if (taskForm) {
      var attMsg = taskForm.querySelector('[data-seo-task-msg]');
      var syncTaskAtts = function () {
        var list = taskForm.querySelector('[data-task-att-list]');
        if (!list) return;
        list.innerHTML = repState.taskAttachments.map(function (a, ix) {
          return '<span class="cr-file-chip"><a href="' + e(a.url) + '" target="_blank" rel="noopener">' + e(a.name || a.url) + '</a><button type="button" data-del-task-att="' + ix + '" aria-label="Retirer">×</button></span>';
        }).join('');
        list.querySelectorAll('[data-del-task-att]').forEach(function (b) {
          b.onclick = function () { repState.taskAttachments.splice(Number(b.dataset.delTaskAtt), 1); syncTaskAtts(); };
        });
      };
      taskForm.querySelectorAll('[data-del-task-att]').forEach(function (b) {
        b.onclick = function () { repState.taskAttachments.splice(Number(b.dataset.delTaskAtt), 1); syncTaskAtts(); };
      });
      var upAttInp = taskForm.querySelector('[data-task-att-upload]');
      if (upAttInp) upAttInp.onchange = async function () {
        var f = this.files && this.files[0]; this.value = ''; if (!f) return;
        attMsg.style.color = '#5C5B55'; attMsg.textContent = 'Import du fichier…';
        var safe = String(f.name || 'piece-jointe').replace(/[^a-zA-Z0-9._-]+/g, '-').slice(-50);
        var path = repState.client + '/seo-tasks/' + Date.now() + '-' + safe;
        var up = await db.storage.from('butcher-media').upload(path, f, { contentType: f.type || 'application/octet-stream', cacheControl: '31536000', upsert: false });
        if (up.error) { attMsg.style.color = '#c53939'; attMsg.textContent = 'Erreur upload : ' + up.error.message; return; }
        repState.taskAttachments.push({ name: f.name, url: db.storage.from('butcher-media').getPublicUrl(path).data.publicUrl });
        syncTaskAtts();
        attMsg.style.color = '#15803D'; attMsg.textContent = 'Pièce jointe ajoutée ✓';
      };
      var addAttLinkBtn = taskForm.querySelector('[data-task-att-add]');
      if (addAttLinkBtn) addAttLinkBtn.onclick = function () {
        var u = taskForm.elements.att_url.value.trim(), nm = taskForm.elements.att_name.value.trim();
        if (!/^https?:\/\//i.test(u)) { attMsg.style.color = '#c53939'; attMsg.textContent = 'Saisissez une URL valide (https://…).'; return; }
        repState.taskAttachments.push({ name: nm || u, url: u });
        taskForm.elements.att_url.value = ''; taskForm.elements.att_name.value = '';
        syncTaskAtts();
      };
      taskForm.querySelectorAll('[data-task-save]').forEach(function (saveBtn) {
        saveBtn.onclick = async function () {
          if (!taskForm.reportValidity()) return;
          var fd = new FormData(taskForm), pubMode = saveBtn.dataset.taskSave, stVal = String(fd.get('status') || 'pending');
          var rawMonth = String(fd.get('report_month') || '').trim(), rMonth = rawMonth ? rawMonth + '-01' : repState.month;
          var rawComp = String(fd.get('completed_at') || '').trim(), compIso = stVal === 'completed' ? (rawComp ? rawComp + 'T12:00:00Z' : new Date().toISOString()) : null;
          var nowIso = new Date().toISOString(), sess = (await db.auth.getSession()).data.session, uid = sess && sess.user ? sess.user.id : null;
          var payload = {
            client_id: repState.client, report_month: rMonth, pillar: String(fd.get('pillar') || 'advanced_seo'),
            title: String(fd.get('title') || '').trim(), description: String(fd.get('description') || '').trim() || null,
            priority: String(fd.get('priority') || 'medium'), status: stVal, publication_status: pubMode,
            start_date: String(fd.get('start_date') || '').trim() || null, due_date: String(fd.get('due_date') || '').trim() || null,
            assigned_to: String(fd.get('assigned_to') || '').trim() || null, expected_objective: String(fd.get('expected_objective') || '').trim() || null,
            target_url: String(fd.get('target_url') || '').trim() || null, internal_notes: String(fd.get('internal_notes') || '').trim() || null,
            client_notes: String(fd.get('client_notes') || '').trim() || null, attachments: repState.taskAttachments || [],
            before_metrics: String(fd.get('before_metrics') || '').trim() || null, after_metrics: String(fd.get('after_metrics') || '').trim() || null,
            achieved_result: String(fd.get('achieved_result') || '').trim() || null, completed_at: compIso,
            published_at: pubMode === 'published' ? (editingTask.published_at || nowIso) : (editingTask.published_at || null),
            archived_at: pubMode === 'archived' ? nowIso : null, updated_by: uid, updated_at: nowIso
          };
          saveBtn.disabled = true;
          var res = editingTask && editingTask.id
            ? await db.from('seo_monthly_tasks').update(payload).eq('id', editingTask.id).select().single()
            : await db.from('seo_monthly_tasks').insert(Object.assign(payload, { created_by: uid })).select().single();
          saveBtn.disabled = false;
          if (res.error) { attMsg.style.color = '#c53939'; attMsg.textContent = 'Erreur : ' + res.error.message; return; }
          await logSeoTaskActivity(res.data && res.data.id, (editingTask && editingTask.id ? 'updated_' : 'created_') + pubMode, { title: payload.title, pillar: payload.pillar, target_month: rMonth });
          repState.month = rMonth; repState.editingTaskId = ''; repState.taskAttachments = [];
          await ctx.reload();
        };
      });
    }

    box.querySelectorAll('[data-edit-task]').forEach(function (b) {
      b.onclick = function () {
        var found = (state.seoTasks || []).find(function (t) { return t.id === b.dataset.editTask; });
        repState.editingTaskId = b.dataset.editTask;
        repState.taskAttachments = found && Array.isArray(found.attachments) ? found.attachments.slice() : [];
        renderSeoWorkspace(ctx);
      };
    });
    box.querySelectorAll('[data-quick-task-status]').forEach(function (sel) {
      sel.onchange = async function () {
        var tid = sel.dataset.quickTaskStatus, st = sel.value, nowIso = new Date().toISOString();
        var sess = (await db.auth.getSession()).data.session;
        var r = await db.from('seo_monthly_tasks').update({ status: st, completed_at: st === 'completed' ? nowIso : null, updated_by: sess && sess.user ? sess.user.id : null, updated_at: nowIso }).eq('id', tid);
        if (!r.error) {
          var t = (state.seoTasks || []).find(function (x) { return x.id === tid; });
          await logSeoTaskActivity(tid, 'status_' + st, { title: t && t.title });
          await ctx.reload();
        }
      };
    });
    box.querySelectorAll('[data-complete-task]').forEach(function (b) {
      b.onclick = async function () {
        var tid = b.dataset.completeTask, t = (state.seoTasks || []).find(function (x) { return x.id === tid; });
        var resultText = prompt('Résultat obtenu pour "' + (t ? t.title : 'cette tâche') + '" (optionnel, visible par le client si publiée) :', (t && t.achieved_result) || '');
        if (resultText === null) return;
        var nowIso = new Date().toISOString(), sess = (await db.auth.getSession()).data.session;
        var r = await db.from('seo_monthly_tasks').update({
          status: 'completed', completed_at: nowIso,
          achieved_result: resultText.trim() || (t && t.achieved_result) || null,
          updated_by: sess && sess.user ? sess.user.id : null, updated_at: nowIso
        }).eq('id', tid);
        if (!r.error) { await logSeoTaskActivity(tid, 'completed', { title: t && t.title, achieved_result: resultText.trim() }); await ctx.reload(); }
      };
    });
    box.querySelectorAll('[data-pub-task]').forEach(function (b) {
      b.onclick = async function () {
        var tid = b.dataset.pubTask, pv = b.dataset.pubVal, nowIso = new Date().toISOString(), sess = (await db.auth.getSession()).data.session;
        var r = await db.from('seo_monthly_tasks').update({
          publication_status: pv, published_at: pv === 'published' ? nowIso : undefined,
          updated_by: sess && sess.user ? sess.user.id : null, updated_at: nowIso
        }).eq('id', tid);
        if (!r.error) {
          var t = (state.seoTasks || []).find(function (x) { return x.id === tid; });
          await logSeoTaskActivity(tid, pv === 'published' ? 'published' : 'set_draft', { title: t && t.title });
          await ctx.reload();
        }
      };
    });
    box.querySelectorAll('[data-copy-task],[data-move-task]').forEach(function (b) {
      b.onclick = async function () {
        var isMove = b.hasAttribute('data-move-task'), tid = isMove ? b.dataset.moveTask : b.dataset.copyTask;
        var moInp = box.querySelector('[data-transfer-month="' + tid + '"]'), targetMo = moInp && moInp.value ? moInp.value + '-01' : '';
        if (!targetMo) return;
        var t = (state.seoTasks || []).find(function (x) { return x.id === tid; }); if (!t) return;
        var sess = (await db.auth.getSession()).data.session, uid = sess && sess.user ? sess.user.id : null, nowIso = new Date().toISOString();
        if (isMove) {
          var mr = await db.from('seo_monthly_tasks').update({ report_month: targetMo, updated_by: uid, updated_at: nowIso }).eq('id', tid);
          if (!mr.error) { await logSeoTaskActivity(tid, 'moved_month', { title: t.title, target_month: targetMo }); await ctx.reload(); }
        } else {
          var cr = await db.from('seo_monthly_tasks').insert({
            client_id: t.client_id, report_month: targetMo, pillar: t.pillar, title: t.title,
            description: t.description, priority: t.priority, status: 'pending', publication_status: 'draft',
            assigned_to: t.assigned_to, expected_objective: t.expected_objective, target_url: t.target_url,
            internal_notes: t.internal_notes, client_notes: t.client_notes, attachments: t.attachments || [],
            before_metrics: t.before_metrics, created_by: uid, updated_by: uid
          }).select().single();
          if (!cr.error) { await logSeoTaskActivity(cr.data && cr.data.id, 'copied_month', { title: t.title, target_month: targetMo }); await ctx.reload(); }
        }
      };
    });
    box.querySelectorAll('[data-del-task]').forEach(function (b) {
      b.onclick = async function () {
        if (!confirm('Supprimer définitivement cette tâche ?')) return;
        var tid = b.dataset.delTask, t = (state.seoTasks || []).find(function (x) { return x.id === tid; });
        await logSeoTaskActivity(null, 'deleted', { title: t && t.title, report_month: t && t.report_month });
        await db.from('seo_monthly_tasks').delete().eq('id', tid);
        await ctx.reload();
      };
    });

    box.querySelectorAll('[data-admin-seo-tab]').forEach(function (tb) {
      tb.onclick = function () {
        repState.seoTab = tb.dataset.adminSeoTab;
        box.querySelectorAll('[data-admin-seo-tab]').forEach(function (b) { b.setAttribute('aria-selected', String(b === tb)); });
        box.querySelectorAll('[data-admin-seo-pane]').forEach(function (p) { p.hidden = p.dataset.adminSeoPane !== repState.seoTab; });
      };
    });

    var seoForm = box.querySelector('[data-seo-form]');
    if (seoForm) seoForm.onsubmit = async function (ev) {
      ev.preventDefault();
      var fd = new FormData(seoForm), msg = seoForm.querySelector('[data-seo-msg]');
      var keywords = String(fd.get('keywords') || '').split('\n').map(function (l) {
        var p = l.split('|').map(function (s) { return s.trim(); });
        return p[0] ? { keyword: p[0], current_rank: p[1] || '—', previous_rank: p[2] || '—' } : null;
      }).filter(Boolean);
      var geoQueries = String(fd.get('geo_queries') || '').split('\n').map(function (l) {
        var p = l.split('|').map(function (s) { return s.trim(); });
        return p[0] ? { prompt: p[0], engine: p[1] || 'ChatGPT', result: p[2] || '—' } : null;
      }).filter(Boolean);
      var aeoQuestions = String(fd.get('aeo_questions') || '').split('\n').map(function (l) {
        var p = l.split('|').map(function (s) { return s.trim(); });
        return p[0] ? { question: p[0], answer_status: p[1] || 'Suivi' } : null;
      }).filter(Boolean);
      var locCitations = String(fd.get('loc_citations') || '').split('\n').map(function (l) {
        var p = l.split('|').map(function (s) { return s.trim(); });
        return p[0] ? { directory: p[0], status: p[1] || 'Vérifié' } : null;
      }).filter(Boolean);
      var pillarsPayload = {
        advanced_seo: { status: String(fd.get('adv_status') || '').trim(), tech_score: String(fd.get('adv_tech_score') || '').trim(), top10: String(fd.get('adv_top10') || '').trim(), notes: String(fd.get('adv_notes') || '').trim(), keywords: keywords },
        geo: { status: String(fd.get('geo_status') || '').trim(), citations: String(fd.get('geo_citations') || '').trim(), score: String(fd.get('geo_score') || '').trim(), prompts_count: String(fd.get('geo_prompts') || '').trim(), notes: String(fd.get('geo_notes') || '').trim(), queries: geoQueries },
        aeo: { status: String(fd.get('aeo_status') || '').trim(), snippets: String(fd.get('aeo_snippets') || '').trim(), questions_count: String(fd.get('aeo_questions_count') || '').trim(), schema_status: String(fd.get('aeo_schema') || '').trim(), notes: String(fd.get('aeo_notes') || '').trim(), questions: aeoQuestions },
        local_seo: { status: String(fd.get('local_seo_status') || '').trim(), pack_rank: String(fd.get('loc_pack_rank') || '').trim(), map_actions: String(fd.get('loc_map_actions') || '').trim(), notes: String(fd.get('loc_notes') || '').trim(), citations: locCitations }
      };
      var sess = (await db.auth.getSession()).data.session;
      var r = await db.from('seo_geo_metrics').upsert({
        client_id: repState.client, report_month: repState.month,
        local_seo_status: String(fd.get('local_seo_status') || '').trim() || null,
        google_business_status: String(fd.get('google_business_status') || '').trim() || null,
        impressions: Number(fd.get('impressions')) || 0, clicks: Number(fd.get('clicks')) || 0,
        visibility_summary: String(fd.get('visibility_summary') || '').trim() || null,
        keywords: keywords, tasks: [{ type: '__pillars_v1', pillars: pillarsPayload }],
        recommendations: String(fd.get('recommendations') || '').trim() || null,
        monthly_report: String(fd.get('monthly_report') || '').trim() || null,
        updated_by: sess && sess.user ? sess.user.id : null, updated_at: new Date().toISOString(),
      }, { onConflict: 'client_id,report_month' });
      msg.style.color = r.error ? '#c53939' : '#15803D';
      msg.textContent = r.error ? 'Erreur : ' + r.error.message : 'Performances enregistrées ✓';
      if (!r.error) await ctx.reload();
    };

    var locCfgForm = box.querySelector('[data-local-config-form]');
    if (locCfgForm) locCfgForm.onsubmit = async function (ev) {
      ev.preventDefault();
      var fd = new FormData(locCfgForm), msg = locCfgForm.querySelector('[data-local-config-msg]');
      var urlVal = String(fd.get('google_review_url') || '').trim();
      var rUrl = await db.rpc('admin_set_google_review_url', { p_client_id: repState.client, p_url: urlVal });
      if (rUrl.error) { msg.style.color = '#c53939'; msg.textContent = 'Erreur lien Google : ' + rUrl.error.message; return; }
      var locCitations = String(fd.get('loc_citations') || '').split('\n').map(function (l) {
        var p = l.split('|').map(function (s) { return s.trim(); });
        return p[0] ? { directory: p[0], status: p[1] || 'Vérifié' } : null;
      }).filter(Boolean);
      var updatedPillars = Object.assign({}, ap, {
        local_seo: {
          status: String(fd.get('local_seo_status') || '').trim(),
          pack_rank: String(fd.get('loc_pack_rank') || '').trim(),
          map_actions: String(fd.get('loc_map_actions') || '').trim(),
          notes: String(fd.get('loc_notes') || '').trim(),
          citations: locCitations
        }
      });
      var sess = (await db.auth.getSession()).data.session;
      var r = await db.from('seo_geo_metrics').upsert({
        client_id: repState.client, report_month: repState.month,
        local_seo_status: String(fd.get('local_seo_status') || '').trim() || null,
        google_business_status: String(fd.get('google_business_status') || '').trim() || null,
        impressions: Number(seo.impressions) || 0, clicks: Number(seo.clicks) || 0,
        visibility_summary: seo.visibility_summary || null,
        keywords: advKws, tasks: [{ type: '__pillars_v1', pillars: updatedPillars }],
        recommendations: seo.recommendations || null, monthly_report: seo.monthly_report || null,
        updated_by: sess && sess.user ? sess.user.id : null, updated_at: new Date().toISOString(),
      }, { onConflict: 'client_id,report_month' });
      msg.style.color = r.error ? '#c53939' : '#15803D';
      msg.textContent = r.error ? 'Erreur : ' + r.error.message : 'Configuration Local SEO enregistrée ✓';
      if (!r.error) await ctx.reload();
    };
  }

  function renderReports(ctx) {
    var box = ctx.box, db = ctx.db, state = ctx.state;
    if (!repState.client && state.profiles && state.profiles.length) repState.client = state.profiles[0].id;
    var soc = (state.social || []).find(function (x) { return x.client_id === repState.client && x.report_month === repState.month; }) ||
      (state.social || []).find(function (x) { return x.client_id === repState.client; }) || {};
    var clientAnalytics = (state.analytics || []).filter(function (x) { return x.client_id === repState.client; });
    var curEntry = clientAnalytics.find(function (x) { return x.entry_date === repState.entryDate; }) || {};

    var analyticsRows = clientAnalytics.slice(0, 20).map(function (a) {
      return '<tr><td><strong>' + e(a.entry_date) + '</strong></td><td>' + (a.visitors || 0) + '</td><td>' + (a.page_views || 0) + '</td><td>' + ((a.calls || 0) + (a.directions || 0) + (a.leads || 0)) + '</td><td><small>' + e(a.notes || '—') + '</small></td><td><button type="button" class="small-btn" data-edit-an="' + e(a.entry_date) + '">Modifier</button> <button type="button" class="small-btn danger" data-del-an="' + e(a.id) + '">×</button></td></tr>';
    }).join('');

    var socMeta = adminSocialPlatforms(soc);
    var curSmPlat = SM_PLATFORMS.some(function (p) { return p[0] === repState.smPlat; }) ? repState.smPlat : 'instagram';
    var recentLines = socMeta.visibleRecent.map(function (c) {
      return [c.platform || 'Instagram', c.title || '', c.metric || ''].join(' | ');
    }).join('\n');
    var rev = (state.googleReviews || []).find(function (x) { return x.client_id === repState.client && x.report_month === repState.month; }) || {};
    var curShop = (state.profiles || []).find(function (p) { return p.id === repState.client; }) || {};
    var smIdeas = parseSocialIdeasAdmin(state.chatMessages || [], repState.client);
    var ideasClientsBar = Object.keys(smIdeas.byClientCount).length ? '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">' + Object.keys(smIdeas.byClientCount).map(function (cid) {
      var shop = (state.profiles || []).find(function (p) { return p.id === cid; }) || {};
      return '<button type="button" class="small-btn' + (cid === repState.client ? ' dark' : '') + '" data-sm-idea-shop="' + e(cid) + '">' + e(shop.business_name || 'Client') + ' (' + smIdeas.byClientCount[cid] + ')</button>';
    }).join('') + '</div>' : '';
    var adminSocialIdeasHtml = (smIdeas.ideas.length ? smIdeas.ideas.map(function (it) {
      var filesHtml = it.files.length ? '<div class="cal-gallery" style="margin-top:8px">' + it.files.map(function (f) {
        var isV = f.kind === 'video' || /\.(mp4|webm|mov)(\?|$)/i.test(f.url);
        return '<article class="cal-media-card"><a class="cal-media-thumb" href="' + e(f.url) + '" target="_blank" rel="noopener">' + (isV ? '<video src="' + e(f.url) + '" muted playsinline preload="metadata" controls></video>' : '<img src="' + e(f.url) + '" alt="' + e(f.name) + '" loading="lazy">') + '</a><div class="cal-media-meta"><strong>' + e(f.name) + '</strong><a class="small-btn dark" style="margin-top:4px;text-align:center" href="' + e(f.url) + '" target="_blank" rel="noopener">Ouvrir</a></div></article>';
      }).join('') + '</div>' : '';
      return '<article class="ws-task-card"><div class="ws-task-top"><div><strong>' + e(it.title) + '</strong><small>' + e(it.network) + ' · ' + fmtDate(it.created_at) + '</small></div><span class="seo-pill">' + it.files.length + ' média(s)</span></div>' + (it.note ? '<p class="ws-task-desc">' + e(it.note).replace(/\n/g, '<br>') + '</p>' : '') + filesHtml + '</article>';
    }).join('') : '<p class="ws-muted">Aucune idée / média Social Media envoyé par ce client.</p>') +
    (smIdeas.replies.length ? '<div class="cal-qa-list" style="margin-top:10px">' + smIdeas.replies.map(function (rp) {
      return '<div class="cal-qa-msg is-admin"><div class="cal-qa-msg-head"><strong>Équipe Stamup</strong><span>' + fmtDate(rp.created_at) + '</span></div><div>' + e(rp.text).replace(/\n/g, '<br>') + '</div></div>';
    }).join('') + '</div>' : '') +
    '<form class="ws-chat-form" style="margin-top:10px" data-admin-sm-reply><textarea name="body" rows="2" required maxlength="2000" placeholder="Répondre au client à propos de son idée Social Media…"></textarea><button class="lp-primary green" type="submit">Répondre</button></form><p class="lp-message" data-admin-sm-reply-msg></p>';
    var clientAds = (state.ads || []).filter(function (x) { return x.client_id === repState.client; }).slice(0, 12);
    var adsRows = clientAds.map(function (x) {
      return '<tr><td>' + e(x.entry_date) + '</td><td>' + (x.platform === 'meta_ads' ? 'Meta Ads' : 'Google Ads') + '</td><td><strong>' + e(x.campaign_name) + '</strong></td><td>' + e(x.spend_eur) + ' €</td><td>' + (x.clicks || 0) + '</td><td>' + (x.leads || 0) + '</td><td><button type="button" class="small-btn danger" data-del-ads="' + e(x.id) + '">×</button></td></tr>';
    }).join('');

    box.innerHTML = ctx.head('RAPPORTS CLIENTS', 'Analytics, Social Media & Publicité', 'Pilotez Analytics site web, Social Media, Avis Google et Ads. Visibilité & SEO dispose de sa propre section dédiée.') +
      '<section class="panel"><div class="ws-cal-controls" style="margin:0">' +
        '<select data-rep-client aria-label="Client">' + (state.profiles || []).map(function (p) { return '<option value="' + e(p.id) + '"' + (repState.client === p.id ? ' selected' : '') + '>' + e(p.business_name || 'Client') + '</option>'; }).join('') + '</select>' +
        '<input class="ws-range" type="month" data-rep-month value="' + e(repState.month.slice(0, 7)) + '" aria-label="Mois du rapport">' +
        '<a class="small-btn dark" href="#seo">Ouvrir Visibilité &amp; SEO →</a>' +
      '</div></section>' +
      '<section class="panel"><div class="panel-head"><div><h2>Analytics · Site web (Visiteurs &amp; trafic)</h2><p>Ajoutez les statistiques du site web par jour ou par mois : le client les suit par Semaine / Mois / Année et clique sur chaque barre pour voir le détail.</p></div><button class="small-btn" type="button" data-seed-analytics>Générer un exemple site web</button></div>' +
      '<form data-analytics-form><div class="form-grid">' +
        '<label class="lp-field"><span>Date *</span><input type="date" name="entry_date" required value="' + e(repState.entryDate) + '"></label>' +
        '<label class="lp-field"><span>Visiteurs *</span><input type="number" min="0" name="visitors" value="' + e(curEntry.visitors || 0) + '"></label>' +
        '<label class="lp-field"><span>Vues de pages</span><input type="number" min="0" name="page_views" value="' + e(curEntry.page_views || 0) + '"></label>' +
        '<label class="lp-field"><span>Appels</span><input type="number" min="0" name="calls" value="' + e(curEntry.calls || 0) + '"></label>' +
        '<label class="lp-field"><span>Itinéraires (Maps)</span><input type="number" min="0" name="directions" value="' + e(curEntry.directions || 0) + '"></label>' +
        '<label class="lp-field"><span>Demandes / Leads</span><input type="number" min="0" name="leads" value="' + e(curEntry.leads || 0) + '"></label>' +
        '<label class="lp-field"><span>Source Google</span><input type="number" min="0" name="source_google" value="' + e(curEntry.source_google || 0) + '"></label>' +
        '<label class="lp-field"><span>Source Réseaux sociaux</span><input type="number" min="0" name="source_social" value="' + e(curEntry.source_social || 0) + '"></label>' +
        '<label class="lp-field"><span>Source Direct</span><input type="number" min="0" name="source_direct" value="' + e(curEntry.source_direct || 0) + '"></label>' +
        '<label class="lp-field wide"><span>Note visible au clic dans Analytics</span><input name="notes" maxlength="2000" placeholder="Ex. Pic de visites suite au post Instagram de vendredi" value="' + e(curEntry.notes || '') + '"></label>' +
      '</div><div class="form-actions"><button class="lp-primary green" type="submit">Enregistrer les visiteurs</button></div><p class="lp-message" data-an-msg></p></form>' +
      (analyticsRows ? '<div class="table-wrap" style="margin-top:16px"><table class="data-table"><thead><tr><th>Date</th><th>Visiteurs</th><th>Vues</th><th>Contacts</th><th>Note</th><th></th></tr></thead><tbody>' + analyticsRows + '</tbody></table></div>' : '<p class="ws-muted" style="margin-top:12px">Aucune entrée visiteurs enregistrée pour ce client.</p>') +
      '</section>' +
      '<div class="ws-two" style="margin-top:16px">' +

        '<section class="panel"><div class="panel-head"><div><h2>Social Media &amp; Analytics par plateforme</h2><p>Performances mensuelles globales + onglets par réseau social affichés sur le dashboard client.</p></div></div>' +
        '<form data-social-form><div class="form-grid">' +
          '<label class="lp-field wide"><span>Canaux connectés (séparés par virgule)</span><input name="connected_channels" placeholder="Instagram, Facebook, TikTok, LinkedIn, Google Business" value="' + e((soc.connected_channels || []).join(', ')) + '"></label>' +
          '<label class="lp-field"><span>Abonnés (global)</span><input type="number" min="0" name="followers" value="' + e(soc.followers || 0) + '"></label>' +
          '<label class="lp-field"><span>Portée / Reach (global)</span><input type="number" min="0" name="reach" value="' + e(soc.reach || 0) + '"></label>' +
          '<label class="lp-field"><span>Impressions (global)</span><input type="number" min="0" name="impressions" value="' + e(soc.impressions || 0) + '"></label>' +
          '<label class="lp-field"><span>Engagement % (global)</span><input type="number" step="0.01" min="0" name="engagement" value="' + e(soc.engagement || 0) + '"></label>' +
          '<label class="lp-field"><span>Posts publiés (global)</span><input type="number" min="0" name="posts_published" value="' + e(soc.posts_published || 0) + '"></label>' +
        '</div>' +
        '<div style="margin:14px 0 8px"><strong style="font-size:13px">Analytics par plateforme (onglets client)</strong></div>' +
        '<div class="cr-main-tabs" role="tablist" aria-label="Plateforme Social Media" style="margin:0 0 12px">' +
          SM_PLATFORMS.map(function (p) {
            return '<button type="button" role="tab" data-admin-sm-plat="' + p[0] + '" aria-selected="' + (curSmPlat === p[0]) + '">' + e(p[1]) + '</button>';
          }).join('') +
        '</div>' +
        SM_PLATFORMS.map(function (p) {
          var pm = socMeta.platforms[p[0]] || {};
          return '<div class="form-grid" data-admin-sm-pane="' + p[0] + '"' + (curSmPlat === p[0] ? '' : ' hidden') + '>' +
            '<label class="lp-field"><span>Abonnés (' + e(p[1]) + ')</span><input type="number" min="0" name="sm_p_' + p[0] + '_followers" value="' + e(pm.followers || 0) + '"></label>' +
            '<label class="lp-field"><span>Portée / Reach</span><input type="number" min="0" name="sm_p_' + p[0] + '_reach" value="' + e(pm.reach || 0) + '"></label>' +
            '<label class="lp-field"><span>Impressions</span><input type="number" min="0" name="sm_p_' + p[0] + '_impressions" value="' + e(pm.impressions || 0) + '"></label>' +
            '<label class="lp-field"><span>Engagement (%)</span><input type="number" step="0.01" min="0" name="sm_p_' + p[0] + '_engagement" value="' + e(pm.engagement || 0) + '"></label>' +
            '<label class="lp-field"><span>Posts publiés</span><input type="number" min="0" name="sm_p_' + p[0] + '_posts" value="' + e(pm.posts_published || 0) + '"></label>' +
            '<label class="lp-field wide"><span>Note plateforme (' + e(p[1]) + ')</span><input name="sm_p_' + p[0] + '_notes" placeholder="Ex. Reel boucherie : forte portée locale" value="' + e(pm.notes || '') + '"></label>' +
          '</div>';
        }).join('') +
        '<div class="form-grid" style="margin-top:12px">' +
          '<label class="lp-field wide"><span>Contenus récents (1 par ligne : plateforme | titre | résultat)</span><textarea name="recent_content" rows="3" placeholder="Instagram | Reel préparation | 4 200 vues">' + e(recentLines) + '</textarea></label>' +
          '<label class="lp-field wide"><span>Résumé mensuel</span><textarea name="summary" rows="3">' + e(soc.summary || '') + '</textarea></label>' +
        '</div><div class="form-actions"><button class="lp-primary" type="submit">Enregistrer Social Media</button></div><p class="lp-message" data-social-msg></p></form></section>' +
        '<section class="panel" data-admin-social-ideas><div class="panel-head"><div><h2>Idées &amp; Médias clients (Social Media · ' + smIdeas.ideas.length + ')</h2><p>Photos, vidéos et idées envoyées par le client depuis son onglet « Idées &amp; Médias ».</p></div></div>' + ideasClientsBar + adminSocialIdeasHtml + '</section>' +
      '</div>' +
      '<div class="ws-two" style="margin-top:16px">' +
        '<section class="panel"><div class="panel-head"><div><h2>Avis Google · Réputation</h2><p>Recopiez les chiffres de la fiche Google du client. Laissez-les vides pour enregistrer seulement le lien.</p></div></div>' +
        '<form data-reviews-form><div class="form-grid">' +
          '<label class="lp-field wide"><span>Lien d’avis Google (Google Business Profile)</span><input type="url" name="google_review_url" placeholder="https://g.page/r/…/review" value="' + e(curShop.google_review_url || '') + '"></label>' +
          '<label class="lp-field"><span>Note Google (sur 5)</span><input type="number" step="0.1" min="0" max="5" name="rating" value="' + e(rev.rating == null ? '' : rev.rating) + '"></label>' +
          '<label class="lp-field"><span>Total avis Google</span><input type="number" min="0" name="total_reviews" value="' + e(rev.total_reviews == null ? '' : rev.total_reviews) + '"></label>' +
          '<label class="lp-field"><span>Nouveaux avis ce mois</span><input type="number" min="0" name="new_reviews_month" value="' + e(rev.new_reviews_month == null ? '' : rev.new_reviews_month) + '"></label>' +
          '<label class="lp-field"><span>Taux de réponse (%)</span><input type="number" min="0" max="100" name="response_rate" value="' + e(rev.response_rate == null ? '' : rev.response_rate) + '"></label>' +
          '<label class="lp-field wide"><span>Note / synthèse</span><input name="notes" placeholder="Ex. +14 avis 5★ grâce au QR code comptoir" value="' + e(rev.notes || '') + '"></label>' +
        '</div><div class="form-actions"><button class="lp-primary" type="submit">Enregistrer Avis Google</button></div><p class="lp-message" data-rev-msg></p></form></section>' +

        '<section class="panel"><div class="panel-head"><div><h2>Publicité · Google Ads &amp; Meta Ads</h2><p>Budget, clics, leads et campagnes actives.</p></div><button class="small-btn" type="button" data-seed-ads>Générer un exemple Ads</button></div>' +
        '<form data-ads-form><div class="form-grid">' +
          '<label class="lp-field"><span>Date *</span><input type="date" name="entry_date" required value="' + e(repState.entryDate) + '"></label>' +
          '<label class="lp-field"><span>Plateforme *</span><select name="platform"><option value="google_ads">Google Ads</option><option value="meta_ads">Meta Ads</option></select></label>' +
          '<label class="lp-field wide"><span>Nom de la campagne *</span><input name="campaign_name" required placeholder="Ex. Google Search · Local" value="Google Search · Local"></label>' +
          '<label class="lp-field"><span>Statut</span><select name="campaign_status"><option value="active">Active</option><option value="paused">En pause</option><option value="completed">Terminée</option></select></label>' +
          '<label class="lp-field"><span>Budget dépensé (€)</span><input type="number" step="0.01" min="0" name="spend_eur" value="0"></label>' +
          '<label class="lp-field"><span>Clics</span><input type="number" min="0" name="clicks" value="0"></label>' +
          '<label class="lp-field"><span>Impressions</span><input type="number" min="0" name="impressions" value="0"></label>' +
          '<label class="lp-field"><span>Leads</span><input type="number" min="0" name="leads" value="0"></label>' +
          '<label class="lp-field wide"><span>Note campagne</span><input name="notes" placeholder="Ex. Mots-clés locaux haute intention"></label>' +
        '</div><div class="form-actions"><button class="lp-primary green" type="submit">Enregistrer Publicité</button></div><p class="lp-message" data-ads-msg></p></form>' +
        (adsRows ? '<div class="table-wrap" style="margin-top:14px"><table class="data-table"><thead><tr><th>Date</th><th>Régie</th><th>Campagne</th><th>Budget</th><th>Clics</th><th>Leads</th><th></th></tr></thead><tbody>' + adsRows + '</tbody></table></div>' : '') +
        '</section>' +
      '</div>';

    box.querySelector('[data-rep-client]').onchange = function () { repState.client = this.value; renderReports(ctx); };
    box.querySelector('[data-rep-month]').onchange = function () { if (this.value) { repState.month = this.value + '-01'; renderReports(ctx); } };
    var anForm = box.querySelector('[data-analytics-form]');
    anForm.elements.entry_date.onchange = function () { if (this.value) { repState.entryDate = this.value; renderReports(ctx); } };
    anForm.onsubmit = async function (ev) {
      ev.preventDefault();
      var fd = new FormData(anForm), msg = anForm.querySelector('[data-an-msg]');
      var sess = (await db.auth.getSession()).data.session;
      var payload = {
        client_id: repState.client,
        entry_date: String(fd.get('entry_date') || repState.entryDate),
        visitors: Number(fd.get('visitors')) || 0,
        page_views: Number(fd.get('page_views')) || 0,
        calls: Number(fd.get('calls')) || 0,
        directions: Number(fd.get('directions')) || 0,
        leads: Number(fd.get('leads')) || 0,
        source_google: Number(fd.get('source_google')) || 0,
        source_social: Number(fd.get('source_social')) || 0,
        source_direct: Number(fd.get('source_direct')) || 0,
        notes: String(fd.get('notes') || '').trim() || null,
        updated_by: sess && sess.user ? sess.user.id : null,
        updated_at: new Date().toISOString(),
      };
      var r = await db.from('client_analytics_entries').upsert(payload, { onConflict: 'client_id,entry_date' });
      msg.style.color = r.error ? '#c53939' : '#15803D';
      msg.textContent = r.error ? 'Erreur : ' + r.error.message : 'Données visiteurs enregistrées ✓';
      if (!r.error) { repState.entryDate = payload.entry_date; await ctx.reload(); }
    };
    box.querySelectorAll('[data-edit-an]').forEach(function (b) {
      b.onclick = function () { repState.entryDate = b.dataset.editAn; renderReports(ctx); };
    });
    box.querySelectorAll('[data-del-an]').forEach(function (b) {
      b.onclick = async function () {
        if (!confirm('Supprimer cette entrée ?')) return;
        await db.from('client_analytics_entries').delete().eq('id', b.dataset.delAn);
        await ctx.reload();
      };
    });
    var seedBtn = box.querySelector('[data-seed-analytics]');
    if (seedBtn) {
      seedBtn.onclick = async function () {
        if (!confirm('Ajouter des données d’exemple site web (année en cours + cette semaine) pour ce client ?')) return;
        seedBtn.disabled = true; seedBtn.textContent = 'Création…';
        var sess = (await db.auth.getSession()).data.session;
        var uid = sess && sess.user ? sess.user.id : null;
        var now = new Date(), yr = now.getFullYear(), rows = [];
        var iso = function (d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
        var monthlySeed = [
          [180, 490, 8, 12, 6, 110, 45, 25, 'Lancement du suivi site web'],
          [215, 580, 10, 15, 8, 130, 55, 30, 'Optimisation page d’accueil'],
          [260, 710, 12, 18, 11, 160, 68, 32, 'Nouvelle section services en ligne'],
          [295, 820, 14, 21, 13, 185, 72, 38, 'Campagne Google locale'],
          [340, 950, 17, 25, 16, 215, 82, 43, 'Pic de visites suite aux avis Google'],
          [385, 1090, 19, 29, 18, 245, 92, 48, 'Offre d’été mise en avant'],
          [410, 1160, 21, 32, 20, 260, 98, 52, 'Trafic organique en hausse'],
          [365, 1020, 18, 28, 15, 230, 88, 47, 'Période estivale stable'],
          [445, 1280, 24, 35, 22, 290, 102, 53, 'Rentrée : forte demande formulaire'],
          [490, 1410, 27, 39, 26, 320, 112, 58, 'Articles SEO indexés sur Google'],
          [535, 1560, 31, 44, 29, 350, 120, 65, 'Promo automne · meilleur taux de conversion'],
          [580, 1710, 34, 48, 33, 380, 130, 70, 'Fêtes de fin d’année : record de visiteurs']
        ];
        for (var mo = 0; mo <= now.getMonth(); mo++) {
          var s = monthlySeed[mo];
          rows.push({
            client_id: repState.client,
            entry_date: yr + '-' + String(mo + 1).padStart(2, '0') + '-15',
            visitors: s[0], page_views: s[1], calls: s[2], directions: s[3], leads: s[4],
            source_google: s[5], source_social: s[6], source_direct: s[7], notes: s[8],
            updated_by: uid, updated_at: new Date().toISOString()
          });
        }
        // Also seed the last 7 days so "Semaine" and "Mois" views show rich daily bars immediately.
        var dailyNotes = ['Trafic Google Maps', 'Visites mobiles', 'Pic formulaire contact', 'Partage Instagram', 'Recherche locale', 'Visites week-end', 'Activité du jour'];
        for (var d = 6; d >= 0; d--) {
          var dt = new Date(now.getFullYear(), now.getMonth(), now.getDate() - d);
          var v = 24 + ((6 - d) * 5) + (d % 2 === 0 ? 7 : 0);
          rows.push({
            client_id: repState.client,
            entry_date: iso(dt),
            visitors: v, page_views: Math.round(v * 2.8), calls: Math.max(1, Math.round(v / 14)), directions: Math.max(2, Math.round(v / 10)), leads: Math.max(1, Math.round(v / 12)),
            source_google: Math.round(v * 0.62), source_social: Math.round(v * 0.24), source_direct: Math.max(1, v - Math.round(v * 0.62) - Math.round(v * 0.24)),
            notes: dailyNotes[6 - d], updated_by: uid, updated_at: new Date().toISOString()
          });
        }
        var r = await db.from('client_analytics_entries').upsert(rows, { onConflict: 'client_id,entry_date' });
        seedBtn.disabled = false; seedBtn.textContent = r.error ? 'Erreur' : 'Exemple ajouté ✓';
        if (!r.error) await ctx.reload();
      };
    }

    box.querySelectorAll('[data-admin-sm-plat]').forEach(function (b) {
      b.onclick = function () {
        repState.smPlat = b.dataset.adminSmPlat;
        box.querySelectorAll('[data-admin-sm-plat]').forEach(function (t) {
          t.setAttribute('aria-selected', t.dataset.adminSmPlat === repState.smPlat ? 'true' : 'false');
        });
        box.querySelectorAll('[data-admin-sm-pane]').forEach(function (pane) {
          pane.hidden = pane.dataset.adminSmPane !== repState.smPlat;
        });
      };
    });

    box.querySelector('[data-social-form]').onsubmit = async function (ev) {
      ev.preventDefault();
      var f = ev.currentTarget, fd = new FormData(f), msg = f.querySelector('[data-social-msg]');
      var channels = String(fd.get('connected_channels') || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean);
      var recent = String(fd.get('recent_content') || '').split('\n').map(function (l) {
        var p = l.split('|').map(function (s) { return s.trim(); });
        return p[0] ? { platform: p[0], title: p[1] || p[0], metric: p[2] || '' } : null;
      }).filter(Boolean);
      var platPayload = {};
      SM_PLATFORMS.forEach(function (p) {
        var k = p[0];
        platPayload[k] = {
          followers: Number(fd.get('sm_p_' + k + '_followers')) || 0,
          reach: Number(fd.get('sm_p_' + k + '_reach')) || 0,
          impressions: Number(fd.get('sm_p_' + k + '_impressions')) || 0,
          engagement: Number(fd.get('sm_p_' + k + '_engagement')) || 0,
          posts_published: Number(fd.get('sm_p_' + k + '_posts')) || 0,
          notes: String(fd.get('sm_p_' + k + '_notes') || '').trim(),
        };
      });
      recent.push({ type: '__platforms_v1', platforms: platPayload });
      var sess = (await db.auth.getSession()).data.session;
      var r = await db.from('social_media_metrics').upsert({
        client_id: repState.client,
        report_month: repState.month,
        connected_channels: channels,
        followers: Number(fd.get('followers')) || 0,
        reach: Number(fd.get('reach')) || 0,
        impressions: Number(fd.get('impressions')) || 0,
        engagement: Number(fd.get('engagement')) || 0,
        posts_published: Number(fd.get('posts_published')) || 0,
        recent_content: recent,
        summary: String(fd.get('summary') || '').trim() || null,
        updated_by: sess && sess.user ? sess.user.id : null,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'client_id,report_month' });
      msg.style.color = r.error ? '#c53939' : '#15803D';
      msg.textContent = r.error ? 'Erreur : ' + r.error.message : 'Rapport Social Media enregistré ✓';
      if (!r.error) await ctx.reload();
    };

    box.querySelectorAll('[data-sm-idea-shop]').forEach(function (b) {
      b.onclick = function () { repState.client = b.dataset.smIdeaShop; renderReports(ctx); };
    });
    var smReplyForm = box.querySelector('[data-admin-sm-reply]');
    if (smReplyForm) {
      smReplyForm.onsubmit = async function (ev) {
        ev.preventDefault();
        var ta = smReplyForm.elements.body, text = ta.value.trim(), msgEl = box.querySelector('[data-admin-sm-reply-msg]');
        if (!text) return;
        var btn = smReplyForm.querySelector('[type=submit]'); btn.disabled = true; msgEl.textContent = '';
        var r = await db.rpc('send_support_message', { p_body: '[SOCIAL_IDEA_REPLY] ' + text, p_client_id: repState.client });
        btn.disabled = false;
        if (r.error) { msgEl.style.color = '#c53939'; msgEl.textContent = 'Erreur : ' + r.error.message; return; }
        ta.value = '';
        await ctx.reload();
      };
    }

    box.querySelector('[data-reviews-form]').onsubmit = async function (ev) {
      ev.preventDefault();
      var f = ev.currentTarget, fd = new FormData(f), msg = f.querySelector('[data-rev-msg]');
      var sess = (await db.auth.getSession()).data.session;
      var figures = ['rating', 'total_reviews', 'new_reviews_month', 'response_rate'], filled = figures.filter(function (k) { return String(fd.get(k) || '').trim() !== ''; });
      if (filled.length && filled.length < figures.length) { msg.style.color = '#c53939'; msg.textContent = 'Remplissez les 4 chiffres, ou laissez-les tous vides.'; return; }
      var urlVal = String(fd.get('google_review_url') || '').trim();
      var rUrl = await db.rpc('admin_set_google_review_url', { p_client_id: repState.client, p_url: urlVal });
      if (rUrl.error) { msg.style.color = '#c53939'; msg.textContent = 'Erreur lien : ' + rUrl.error.message; return; }
      if (!filled.length) { msg.style.color = '#15803D'; msg.textContent = 'Lien enregistré ✓ Aucun chiffre ajouté.'; await ctx.reload(); return; }
      var r = await db.from('client_google_reviews_metrics').upsert({
        client_id: repState.client,
        report_month: repState.month,
        rating: Number(fd.get('rating')) || 0,
        total_reviews: Number(fd.get('total_reviews')) || 0,
        new_reviews_month: Number(fd.get('new_reviews_month')) || 0,
        response_rate: Number(fd.get('response_rate')) || 0,
        notes: String(fd.get('notes') || '').trim() || null,
        updated_by: sess && sess.user ? sess.user.id : null,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'client_id,report_month' });
      msg.style.color = r.error ? '#c53939' : '#15803D';
      msg.textContent = r.error ? 'Erreur : ' + r.error.message : 'Avis Google enregistrés ✓';
      if (!r.error) await ctx.reload();
    };

    box.querySelector('[data-ads-form]').onsubmit = async function (ev) {
      ev.preventDefault();
      var f = ev.currentTarget, fd = new FormData(f), msg = f.querySelector('[data-ads-msg]');
      var sess = (await db.auth.getSession()).data.session;
      var r = await db.from('client_ads_entries').upsert({
        client_id: repState.client,
        entry_date: String(fd.get('entry_date') || repState.entryDate),
        platform: String(fd.get('platform') || 'google_ads'),
        campaign_name: String(fd.get('campaign_name') || 'Campagne').trim(),
        campaign_status: String(fd.get('campaign_status') || 'active'),
        spend_eur: Number(fd.get('spend_eur')) || 0,
        clicks: Number(fd.get('clicks')) || 0,
        impressions: Number(fd.get('impressions')) || 0,
        leads: Number(fd.get('leads')) || 0,
        notes: String(fd.get('notes') || '').trim() || null,
        updated_by: sess && sess.user ? sess.user.id : null,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'client_id,entry_date,platform,campaign_name' });
      msg.style.color = r.error ? '#c53939' : '#15803D';
      msg.textContent = r.error ? 'Erreur : ' + r.error.message : 'Données Publicité enregistrées ✓';
      if (!r.error) await ctx.reload();
    };

    box.querySelectorAll('[data-del-ads]').forEach(function (b) {
      b.onclick = async function () {
        if (!confirm('Supprimer cette entrée publicité ?')) return;
        await db.from('client_ads_entries').delete().eq('id', b.dataset.delAds);
        await ctx.reload();
      };
    });

    var seedAdsBtn = box.querySelector('[data-seed-ads]');
    if (seedAdsBtn) {
      seedAdsBtn.onclick = async function () {
        if (!confirm('Générer un exemple Google Ads & Meta Ads (année en cours + cette semaine) pour ce client ?')) return;
        seedAdsBtn.disabled = true; seedAdsBtn.textContent = 'Création…';
        var sess = (await db.auth.getSession()).data.session;
        var uid = sess && sess.user ? sess.user.id : null;
        var now = new Date(), yr = now.getFullYear(), rows = [];
        var iso = function (d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
        for (var mo = 0; mo <= now.getMonth(); mo++) {
          var dt = yr + '-' + String(mo + 1).padStart(2, '0') + '-15';
          rows.push({ client_id: repState.client, entry_date: dt, platform: 'google_ads', campaign_name: 'Google Search · Local', campaign_status: 'active', spend_eur: 220 + mo * 15, clicks: 185 + mo * 18, impressions: 4200 + mo * 350, leads: 14 + mo * 2, notes: 'Mots-clés locaux', updated_by: uid, updated_at: new Date().toISOString() });
          rows.push({ client_id: repState.client, entry_date: dt, platform: 'meta_ads', campaign_name: 'Meta · Offre Découverte', campaign_status: 'active', spend_eur: 150 + mo * 10, clicks: 260 + mo * 22, impressions: 9800 + mo * 700, leads: 11 + mo, notes: 'Instagram & Facebook', updated_by: uid, updated_at: new Date().toISOString() });
        }
        for (var d = 6; d >= 0; d--) {
          var ddt = new Date(yr, now.getMonth(), now.getDate() - d);
          rows.push({ client_id: repState.client, entry_date: iso(ddt), platform: 'google_ads', campaign_name: 'Google Search · Local', campaign_status: 'active', spend_eur: 14 + (d % 3) * 3, clicks: 16 + (6 - d) * 2, impressions: 340 + (6 - d) * 25, leads: 2 + (d % 2), notes: 'Recherche locale', updated_by: uid, updated_at: new Date().toISOString() });
          rows.push({ client_id: repState.client, entry_date: iso(ddt), platform: 'meta_ads', campaign_name: 'Meta · Offre Découverte', campaign_status: 'active', spend_eur: 11 + (d % 2) * 3, clicks: 24 + (6 - d) * 3, impressions: 820 + (6 - d) * 60, leads: 1 + ((6 - d) % 3), notes: 'Stories & Reels', updated_by: uid, updated_at: new Date().toISOString() });
        }
        var r = await db.from('client_ads_entries').upsert(rows, { onConflict: 'client_id,entry_date,platform,campaign_name' });
        seedAdsBtn.disabled = false; seedAdsBtn.textContent = r.error ? 'Erreur' : 'Exemple Ads ajouté ✓';
        if (!r.error) await ctx.reload();
      };
    }
  }

  // ---------- 4. Super Admin Credits & Client Requests ----------
  var crState = { client: '', status: '', q: '', selectedId: '' };
  var CREDIT_CATS = { website_update: 'Modification site web', content_change: 'Texte / Photo / Tarif', new_section: 'Nouvelle section / Promo', seo_update: 'SEO / Google Business', bug_fix: 'Correction / Technique', other: 'Autre demande' };
  var CREDIT_STATUSES = [
    ['pending', 'En attente'],
    ['in_progress', 'En cours'],
    ['in_review', 'Prêt à vérifier'],
    ['completed', 'Terminée'],
    ['cancelled', 'Annulée'],
  ];
  var REPLY_TEMPLATES = [
    { key: 'ready', label: '✓ Prêt à vérifier', status: 'in_review', ctaLabel: 'Vérifier & confirmer', text: 'Votre demande est prête ! Vérifiez l’aperçu et confirmez directement depuis votre espace Crédits.' },
    { key: 'wip', label: '⏳ Prise en charge', status: 'in_progress', ctaLabel: 'Suivre ma demande', text: 'Nous avons bien reçu votre message. Notre équipe travaille actuellement sur votre demande.' },
    { key: 'done', label: '✓ Confirmée & en ligne', status: 'completed', ctaLabel: 'Voir le résultat', text: 'Votre demande est terminée et mise en ligne ✓ Merci pour votre confiance !' },
    { key: 'ask', label: '? Précision demandée', status: 'in_progress', ctaLabel: 'Répondre à l’équipe', text: 'Pour finaliser cette demande au mieux, pourriez-vous nous confirmer ou préciser ce point ?' },
    { key: 'gps', label: '📍 Vérifier la position', status: 'in_review', ctaLabel: 'Vérifier ma position', ctaUrl: 'https://stamup.app/loyalty/dashboard/#settings', text: 'Bonjour,\n\nMerci de vous rendre dans les paramètres de votre tableau de bord :\nhttps://stamup.app/loyalty/dashboard/#settings\n\nVeuillez vérifier si l’adresse et la localisation de votre commerce sont correctes. Dans le cas contraire, cliquez sur « ↻ Détecter à nouveau ».\n\n⚠️ Important : vous devez être physiquement présent dans votre commerce au moment de la détection pour obtenir une localisation précise.\n\nN’hésitez pas à nous contacter si vous avez besoin d’aide.\n\nL’équipe Stamup' }
  ];

  function renderCredits(ctx) {
    var box = ctx.box, db = ctx.db, state = ctx.state;
    var firstClient = (state.profiles && state.profiles[0] && state.profiles[0].id) || '';
    var walletClient = crState.client || firstClient;
    var bal = (state.creditBalances || []).find(function (b) { return b.client_id === walletClient; }) || { credits_total: 10, credits_used: 0, plan_label: '10 crédits offerts' };
    var remaining = Math.max(0, (Number(bal.credits_total) || 0) - (Number(bal.credits_used) || 0));
    var shopName = function (id) {
      var s = (state.profiles || []).find(function (p) { return p.id === id; });
      return (s && s.business_name) || 'Client';
    };
    var baseItems = (state.creditRequests || []).filter(function (x) {
      return !crState.client || x.client_id === crState.client;
    });
    var qNorm = (crState.q || '').trim().toLowerCase();
    var countOf = function (st) {
      return baseItems.filter(function (x) { return !st || x.status === st; }).length;
    };
    var items = baseItems.filter(function (x) {
      if (crState.status && x.status !== crState.status) return false;
      if (qNorm) {
        var hay = [x.title, x.description, x.admin_reply, x.client_feedback, shopName(x.client_id)].join(' ').toLowerCase();
        if (!hay.includes(qNorm)) return false;
      }
      return true;
    });
    var activeReq = items.find(function (x) { return x.id === crState.selectedId; }) || items[0] || null;
    if (activeReq) crState.selectedId = activeReq.id;

    var renderDescWithFiles = function (raw) {
      var str = String(raw || ''), idx = str.indexOf('\n\nPièces jointes :\n');
      if (idx < 0) return '<p class="ws-task-desc">' + e(str).replace(/\n/g, '<br>') + '</p>';
      var txt = str.slice(0, idx), files = str.slice(idx + 18).split('\n').map(function (l) {
        var m = /^-\s+(.+?)\s+\|\s+(https?:\/\/\S+)$/.exec(l.trim());
        if (!m) return '';
        var name = m[1], url = m[2];
        var isAudio = /\.(webm|m4a|mp3|ogg|wav)(\?|$)/i.test(url) || /note\s*vocale|audio/i.test(name);
        if (isAudio) return '<div class="cr-task-file" style="flex-wrap:wrap"><span>' + e(name) + '</span><audio class="cr-audio-player" controls src="' + e(url) + '"></audio></div>';
        var isImg = /\.(png|jpe?g|webp)(\?|$)/i.test(url);
        return '<a class="cr-task-file" href="' + e(url) + '" target="_blank" rel="noopener">' + (isImg ? '<img src="' + e(url) + '" alt="">' : '') + '<span>' + e(name) + '</span></a>';
      }).filter(Boolean).join('');
      return '<p class="ws-task-desc">' + e(txt).replace(/\n/g, '<br>') + '</p>' + (files ? '<div class="cr-task-files">' + files + '</div>' : '');
    };
    var splitAdminPreview = function (raw) {
      var str = String(raw || ''), lines = str.split('\n'), clean = [], url = '', ctaUrl = '', ctaLabel = '';
      lines.forEach(function (line) {
        var mp = /^\s*Aperçu\s+r[ée]sultat\s*:\s*(https?:\/\/\S+)\s*$/i.exec(line);
        var ml = /^\s*Lien(?:\s*\[([^\]]+)\])?\s*:\s*(https?:\/\/\S+)\s*$/i.exec(line);
        if (mp) url = mp[1];
        else if (ml) { ctaLabel = (ml[1] || '').trim(); ctaUrl = ml[2]; }
        else clean.push(line);
      });
      return { text: clean.join('\n').trim(), previewUrl: url, ctaUrl: ctaUrl, ctaLabel: ctaLabel };
    };
    var buildReplyPayload = function (replyText, prevUrl, ctaUrl, ctaLabel) {
      var parts = [];
      if (replyText) parts.push(replyText);
      if (prevUrl) parts.push('Aperçu résultat : ' + prevUrl);
      if (ctaUrl && ctaUrl !== prevUrl && ctaUrl !== 'https://stamup.app/loyalty/dashboard/#credits') {
        parts.push('Lien' + (ctaLabel ? ' [' + ctaLabel + ']' : '') + ' : ' + ctaUrl);
      }
      return parts.join('\n\n');
    };
    var emailSubjectOf = function (req) {
      return 'Réponse à votre demande : ' + (req.title || 'Votre demande');
    };
    var buildReplyEmailHtml = function (req, statusCode, replyText, prevUrl, ctaUrl, ctaLabel) {
      if (!ctx.buildEmailHtml) return '';
      var stLabel = labelOf(CREDIT_STATUSES, statusCode);
      var reqTitle = req.title || 'Votre demande';
      var body = 'Statut : ' + stLabel + '\n\n' +
        (replyText || 'Votre demande a été mise à jour par l’équipe Stamup.') +
        (prevUrl ? '\n\nAperçu : ' + prevUrl : '');
      var finalUrl = ctaUrl || 'https://stamup.app/loyalty/dashboard/#credits';
      var finalLabel = ctaLabel || 'Voir & confirmer';
      return ctx.buildEmailHtml({ subject: emailSubjectOf(req), heading: reqTitle, body: body, ctaLabel: finalLabel, ctaUrl: finalUrl });
    };

    var listItemsHtml = items.length ? items.map(function (r) {
      var on = activeReq && activeReq.id === r.id;
      return '<button type="button" class="cr-msg-list-item' + (on ? ' is-on' : '') + '" data-cr-pick="' + e(r.id) + '">' +
        '<div class="cr-msg-list-top"><strong>' + e(shopName(r.client_id)) + '</strong><span class="badge ' + e(r.status) + '">' + e(labelOf(CREDIT_STATUSES, r.status)) + '</span></div>' +
        '<span class="cr-msg-list-title">' + e(r.title) + '</span>' +
        '<small>' + fmtDate(r.created_at) + (r.client_feedback ? ' · ✓ Retour client' : r.admin_reply ? ' · Répondu' : ' · À traiter') + '</small>' +
      '</button>';
    }).join('') : '<div class="empty-state" style="padding:20px">Aucun message pour ces filtres.</div>';

    var detailHtml = '';
    if (activeReq) {
      var r = activeReq;
      var ap = splitAdminPreview(r.admin_reply);
      var defCtaUrl = ap.ctaUrl || 'https://stamup.app/loyalty/dashboard/#credits';
      var defCtaLabel = ap.ctaLabel || 'Voir & confirmer';
      var replyCc = ctx.replyCc || 'hi@stamup.app';
      detailHtml = '<article class="cr-msg-card" data-admin-req="' + e(r.id) + '" data-client-id="' + e(r.client_id) + '">' +
        '<div class="ws-task-top"><div><h3>' + e(r.title) + '</h3><small>' + e(shopName(r.client_id)) + ' · ' + e(CREDIT_CATS[r.category] || r.category) + (r.priority === 'urgent' ? ' · <b style="color:#b91c1c">Express</b>' : '') + ' · ' + fmtDate(r.created_at) + '</small></div>' +
        '<span class="badge ' + e(r.status) + '">' + e(labelOf(CREDIT_STATUSES, r.status)) + '</span></div>' +
        '<div class="cr-msg-thread">' +
          '<div class="cr-msg-bubble is-client"><strong>Message du client · ' + e(shopName(r.client_id)) + '</strong>' +
            (r.page_url ? '<p class="ws-muted" style="margin:4px 0 6px;font-size:12px">Page concernée : <a href="' + e(r.page_url) + '" target="_blank" rel="noopener">' + e(r.page_url) + '</a></p>' : '') +
            renderDescWithFiles(r.description) +
          '</div>' +
          (r.admin_reply ? '<div class="cr-msg-bubble is-admin"><strong>Réponse envoyée par Stamup</strong>' + (ap.text ? '<p>' + e(ap.text).replace(/\n/g, '<br>') + '</p>' : '') +
            (ap.previewUrl ? '<p style="margin-top:6px"><a href="' + e(ap.previewUrl) + '" target="_blank" rel="noopener">Ouvrir l’aperçu résultat ↗</a></p>' : '') +
            (ap.ctaUrl ? '<p style="margin-top:4px"><a href="' + e(ap.ctaUrl) + '" target="_blank" rel="noopener">' + e(ap.ctaLabel || 'Lien joint') + ' ↗</a></p>' : '') +
          '</div>' : '') +
          (r.client_feedback ? '<div class="cr-msg-bubble is-feedback"><strong>Confirmation / retour du client</strong><p>' + e(r.client_feedback).replace(/\n/g, '<br>') + '</p></div>' : '') +
        '</div>' +
        '<form data-req-update="' + e(r.id) + '" class="cr-reply-form">' +
          '<div class="cr-reply-tpls"><span>Modèles rapides :</span>' + REPLY_TEMPLATES.map(function (tpl, i) {
            return '<button type="button" class="small-btn" data-reply-tpl="' + i + '">' + e(tpl.label) + '</button>';
          }).join('') + '</div>' +
          '<div class="form-grid">' +
            '<label class="lp-field"><span>Statut</span><select name="status">' + CREDIT_STATUSES.map(function (s) { return '<option value="' + s[0] + '"' + (r.status === s[0] ? ' selected' : '') + '>' + e(s[1]) + '</option>'; }).join('') + '</select></label>' +
            '<label class="lp-field"><span>Coût (crédits)</span><input type="number" min="0" name="credits_cost" value="' + e(r.credits_cost != null ? r.credits_cost : 1) + '"></label>' +
            '<label class="lp-field wide"><span>Réponse (Dashboard &amp; E-mail)</span><textarea name="admin_reply" rows="3" placeholder="Écrivez votre réponse ou choisissez un modèle ci-dessus…">' + e(ap.text) + '</textarea></label>' +
            '<label class="lp-field"><span>Lien à joindre (e-mail &amp; dashboard)</span><input type="url" name="cta_url" value="' + e(defCtaUrl) + '" placeholder="https://stamup.app/..."><span class="cr-link-presets"><button type="button" class="small-btn" data-cta-preset="https://stamup.app/loyalty/dashboard/#credits">Dashboard Crédits</button>' + (r.page_url ? '<button type="button" class="small-btn" data-cta-preset="' + e(r.page_url) + '">Page du client</button>' : '') + '</span></label>' +
            '<label class="lp-field"><span>Texte du bouton</span><input name="cta_label" maxlength="50" value="' + e(defCtaLabel) + '" placeholder="Voir &amp; confirmer"></label>' +
            '<label class="lp-field wide"><span>Aperçu résultat (capture ou lien)</span><div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><input type="url" name="preview_url" value="' + e(ap.previewUrl) + '" placeholder="https://… (lien ou image ci-contre)" style="flex:1;min-width:200px"><label class="small-btn" style="cursor:pointer;margin:0">Envoyer image<input type="file" accept="image/png,image/jpeg,image/webp" data-admin-preview-up hidden></label></div></label>' +
            '<label class="check-line wide" style="margin:2px 0 4px"><input type="checkbox" name="send_email" checked><span>Envoyer aussi par e-mail avec en-tête &amp; pied de page Stamup (copie à ' + e(replyCc) + ')</span></label>' +
          '</div>' +
          '<details class="cr-email-confirm"><summary>Confirmer l’aperçu e-mail (en-tête, bouton &amp; pied de page Stamup)</summary><div class="cr-email-confirm-body"><iframe class="cr-admin-frame" data-admin-email-frame title="Aperçu e-mail réponse crédit" sandbox></iframe></div></details>' +
          '<div class="form-actions"><button class="lp-primary" type="submit">✓ Confirmer &amp; envoyer (Dashboard + E-mail)</button></div>' +
          '<p class="lp-message" data-req-msg></p>' +
        '</form>' +
      '</article>';
    } else {
      detailHtml = '<div class="empty-state">Sélectionnez un message client pour consulter le fil et répondre.</div>';
    }

    var missingCredits = (state.profiles || []).filter(function (p) {
      var row = (state.features || []).find(function (f) { return f.client_id === p.id; });
      return !row || row.credits !== true;
    });

    box.innerHTML = ctx.head('CRÉDITS', 'Messages & demandes crédits', 'Organisez les demandes par statut, répondez dans le dashboard et envoyez la confirmation par e-mail avec en-tête, lien et pied de page Stamup.') +
      (missingCredits.length ? '<section class="panel" style="border-color:#F3E5B1;background:#FFFDF6"><div class="panel-head" style="margin-bottom:0"><div><h2>' + missingCredits.length + ' commerce' + (missingCredits.length > 1 ? 's' : '') + ' sans accès aux crédits</h2><p>Si un client voit une erreur RLS en envoyant une demande, cliquez ici pour activer l’accès.</p></div><button class="lp-primary green" type="button" data-enable-all-credits>Activer pour tous (' + missingCredits.length + ')</button></div><p class="lp-message" data-enable-credits-msg style="margin-top:8px"></p></section>' : '') +
      '<section class="panel"><div class="ws-cal-controls" style="margin:0;flex-wrap:wrap">' +
        '<select data-cr-client aria-label="Client"><option value="">Tous les clients</option>' +
        (state.profiles || []).map(function (p) { return '<option value="' + e(p.id) + '"' + (crState.client === p.id ? ' selected' : '') + '>' + e(p.business_name || 'Client') + '</option>'; }).join('') + '</select>' +
        '<input type="search" data-cr-search value="' + e(crState.q) + '" placeholder="Rechercher un message ou client…" style="flex:1;min-width:200px">' +
      '</div>' +
      '<div class="cr-filters" role="tablist" aria-label="Filtrer par statut" style="margin-top:12px">' +
        [['', 'Toutes', countOf('')], ['pending', 'À traiter', countOf('pending')], ['in_progress', 'En cours', countOf('in_progress')], ['in_review', 'À vérifier', countOf('in_review')], ['completed', 'Terminées', countOf('completed')]].map(function (f) {
          return '<button type="button" role="tab" class="cr-filter" data-cr-status-tab="' + f[0] + '" aria-selected="' + (crState.status === f[0]) + '">' + f[1] + ' <b>' + f[2] + '</b></button>';
        }).join('') +
      '</div></section>' +
      '<section class="panel"><div class="panel-head"><div><h2>Messages crédits (' + items.length + ')</h2><p>Sélectionnez une demande à gauche pour répondre, joindre un lien et confirmer l’envoi e-mail + dashboard.</p></div></div>' +
        '<div class="cr-admin-inbox"><div class="cr-admin-list">' + listItemsHtml + '</div><div class="cr-admin-detail">' + detailHtml + '</div></div>' +
      '</section>' +
      (walletClient ? '<section class="panel"><details><summary style="cursor:pointer;font-weight:700">Solde crédits · ' + e(shopName(walletClient)) + ' — Restants : ' + remaining + ' / ' + (bal.credits_total || 0) + '</summary><div style="margin-top:14px"><div class="panel-head"><div><p>Restants : <strong>' + remaining + '</strong> · Utilisés : ' + (bal.credits_used || 0) + ' / ' + (bal.credits_total || 0) + '</p></div><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="small-btn" type="button" data-add-credits="5">+5 crédits</button><button class="small-btn" type="button" data-add-credits="10">+10 crédits</button></div></div>' +
        '<form data-balance-form><div class="form-grid">' +
          '<label class="lp-field"><span>Total crédits alloués</span><input type="number" min="0" name="credits_total" value="' + e(bal.credits_total || 0) + '"></label>' +
          '<label class="lp-field"><span>Crédits utilisés</span><input type="number" min="0" name="credits_used" value="' + e(bal.credits_used || 0) + '"></label>' +
          (bal.monthly_free != null ? '<label class="lp-field"><span>Crédits gratuits chaque mois</span><input type="number" min="0" name="monthly_free" value="' + e(bal.monthly_free) + '"></label>' : '') +
          '<label class="lp-field"><span>Nom du pack</span><input name="plan_label" value="' + e(bal.plan_label || 'Pack Crédits') + '"></label>' +
        '</div><div class="form-actions"><button class="lp-primary green" type="submit">Enregistrer le solde</button></div><p class="lp-message" data-bal-msg></p></form></div></details></section>' : '');

    var enableAllBtn = box.querySelector('[data-enable-all-credits]');
    if (enableAllBtn) {
      enableAllBtn.onclick = async function () {
        var msg = box.querySelector('[data-enable-credits-msg]');
        enableAllBtn.disabled = true; enableAllBtn.textContent = 'Activation…';
        var sess = (await db.auth.getSession()).data.session;
        var uid = sess && sess.user ? sess.user.id : null, now = new Date().toISOString();
        var rows = missingCredits.map(function (p) {
          var cur = (state.features || []).find(function (f) { return f.client_id === p.id; }) || { loyalty: true };
          return Object.assign({}, cur, { client_id: p.id, credits: true, updated_by: uid, updated_at: now });
        });
        var r = await db.from('client_feature_access').upsert(rows, { onConflict: 'client_id' });
        if (r.error) {
          enableAllBtn.disabled = false; enableAllBtn.textContent = 'Réessayer';
          if (msg) { msg.style.color = '#c53939'; msg.textContent = 'Erreur : ' + r.error.message; }
          return;
        }
        if (msg) { msg.style.color = '#15803D'; msg.textContent = 'Accès aux crédits activé pour tous les commerces ✓'; }
        await ctx.reload();
      };
    }
    box.querySelector('[data-cr-client]').onchange = function () { crState.client = this.value; crState.selectedId = ''; renderCredits(ctx); };
    var srch = box.querySelector('[data-cr-search]');
    if (srch) srch.oninput = function () { crState.q = this.value; renderCredits(ctx); var el = box.querySelector('[data-cr-search]'); if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } };
    box.querySelectorAll('[data-cr-status-tab]').forEach(function (b) {
      b.onclick = function () { crState.status = b.dataset.crStatusTab; crState.selectedId = ''; renderCredits(ctx); };
    });
    box.querySelectorAll('[data-cr-pick]').forEach(function (b) {
      b.onclick = function () { crState.selectedId = b.dataset.crPick; renderCredits(ctx); };
    });
    var balForm = box.querySelector('[data-balance-form]');
    if (balForm) {
      // Changing the monthly quota also shifts this month's total, so bought credits stay the same.
      var saveBalance = async function (total, used, label, monthly) {
        var quota = bal.monthly_free != null && monthly != null ? { monthly_free: Math.max(0, Number(monthly) || 0) } : {};
        if (quota.monthly_free != null) total = (Number(total) || 0) + quota.monthly_free - bal.monthly_free;
        var msg = balForm.querySelector('[data-bal-msg]');
        var sess = (await db.auth.getSession()).data.session;
        var r = await db.from('client_credit_balances').upsert(Object.assign(quota, {
          client_id: walletClient,
          credits_total: Math.max(0, Number(total) || 0),
          credits_used: Math.max(0, Number(used) || 0),
          plan_label: String(label || 'Pack Crédits').trim() || 'Pack Crédits',
          updated_by: sess && sess.user ? sess.user.id : null,
          updated_at: new Date().toISOString()
        }), { onConflict: 'client_id' });
        msg.style.color = r.error ? '#c53939' : '#15803D';
        msg.textContent = r.error ? 'Erreur : ' + r.error.message : 'Solde enregistré ✓';
        if (!r.error) await ctx.reload();
      };
      balForm.onsubmit = function (ev) {
        ev.preventDefault();
        var fd = new FormData(balForm);
        saveBalance(fd.get('credits_total'), fd.get('credits_used'), fd.get('plan_label'), fd.get('monthly_free'));
      };
      box.querySelectorAll('[data-add-credits]').forEach(function (b) {
        b.onclick = function () {
          var add = Number(b.dataset.addCredits) || 0;
          saveBalance((Number(bal.credits_total) || 0) + add, bal.credits_used || 0, bal.plan_label);
        };
      });
    }
    box.querySelectorAll('[data-admin-preview-up]').forEach(function (inp) {
      inp.onchange = async function () {
        var f = this.files && this.files[0]; this.value = ''; if (!f) return;
        var card = inp.closest('[data-admin-req]'), form = inp.closest('form');
        var msg = form && form.querySelector('[data-req-msg]'), urlInp = form && form.elements.preview_url;
        var cid = (card && card.dataset.clientId) || 'admin';
        if (msg) { msg.style.color = '#5C5B55'; msg.textContent = 'Envoi de l’aperçu…'; }
        var safe = String(f.name || 'apercu.png').replace(/[^a-zA-Z0-9._-]+/g, '-').slice(-50);
        var path = cid + '/credits/result-' + Date.now() + '-' + safe;
        var up = await db.storage.from('butcher-media').upload(path, f, { contentType: f.type || 'image/png', cacheControl: '31536000', upsert: false });
        if (up.error) { if (msg) { msg.style.color = '#c53939'; msg.textContent = 'Erreur upload : ' + up.error.message; } return; }
        if (urlInp) urlInp.value = db.storage.from('butcher-media').getPublicUrl(path).data.publicUrl;
        if (form && form.syncEmailPreview) form.syncEmailPreview();
        if (msg) { msg.style.color = '#15803D'; msg.textContent = 'Aperçu prêt ✓ Cliquez sur « Confirmer & envoyer ».'; }
      };
    });
    box.querySelectorAll('[data-req-update]').forEach(function (rf) {
      var reqId = rf.dataset.reqUpdate;
      var reqRow = (state.creditRequests || []).find(function (x) { return x.id === reqId; }) || {};
      var emailFrame = rf.querySelector('[data-admin-email-frame]');
      var syncEmailPreview = function () {
        if (!emailFrame) return;
        emailFrame.srcdoc = buildReplyEmailHtml(
          reqRow,
          rf.elements.status.value,
          rf.elements.admin_reply.value.trim(),
          rf.elements.preview_url.value.trim(),
          rf.elements.cta_url.value.trim(),
          rf.elements.cta_label.value.trim()
        );
      };
      rf.syncEmailPreview = syncEmailPreview;
      syncEmailPreview();
      rf.addEventListener('input', syncEmailPreview);
      rf.addEventListener('change', syncEmailPreview);
      rf.querySelectorAll('[data-reply-tpl]').forEach(function (btn) {
        btn.onclick = function () {
          var tpl = REPLY_TEMPLATES[Number(btn.dataset.replyTpl)];
          if (!tpl) return;
          rf.elements.status.value = tpl.status;
          rf.elements.admin_reply.value = tpl.text;
          rf.elements.cta_label.value = tpl.ctaLabel;
          rf.elements.cta_url.value = tpl.ctaUrl || 'https://stamup.app/loyalty/dashboard/#credits';
          syncEmailPreview();
        };
      });
      rf.querySelectorAll('[data-cta-preset]').forEach(function (btn) {
        btn.onclick = function () {
          rf.elements.cta_url.value = btn.dataset.ctaPreset;
          syncEmailPreview();
        };
      });
      rf.onsubmit = async function (ev) {
        ev.preventDefault();
        var fd = new FormData(rf), msg = rf.querySelector('[data-req-msg]'), btn = rf.querySelector('[type=submit]');
        var card = rf.closest('[data-admin-req]');
        var cid = card && card.dataset.clientId;
        var replyText = String(fd.get('admin_reply') || '').trim();
        var prevUrl = String(fd.get('preview_url') || '').trim();
        var ctaUrl = String(fd.get('cta_url') || '').trim() || 'https://stamup.app/loyalty/dashboard/#credits';
        var ctaLabel = String(fd.get('cta_label') || '').trim() || 'Voir & confirmer';
        var statusCode = String(fd.get('status') || 'pending');
        var fullReply = buildReplyPayload(replyText, prevUrl, ctaUrl, ctaLabel);
        var wantEmail = fd.has('send_email');
        btn.disabled = true; btn.textContent = 'Enregistrement…';
        var r = await db.rpc('admin_update_credit_request', {
          p_request_id: reqId,
          p_status: statusCode,
          p_credits_cost: Number(fd.get('credits_cost')) || 0,
          p_admin_reply: fullReply
        });
        if (r.error) {
          btn.disabled = false; btn.textContent = '✓ Confirmer & envoyer (Dashboard + E-mail)';
          msg.style.color = '#c53939'; msg.textContent = 'Erreur : ' + r.error.message;
          return;
        }
        var emailNote = 'Réponse enregistrée dans le dashboard ✓', emailColor = '#15803D';
        if (wantEmail && cid && ctx.invoke && ctx.buildEmailHtml) {
          btn.textContent = 'Envoi e-mail…';
          try {
            var stLabel = labelOf(CREDIT_STATUSES, statusCode);
            var reqTitle = reqRow.title || 'Votre demande';
            var subj = emailSubjectOf(reqRow);
            var emailBody = 'Statut : ' + stLabel + '\n\n' +
              (replyText || 'Votre demande a été mise à jour par l’équipe Stamup.') +
              (prevUrl ? '\n\nAperçu : ' + prevUrl : '');
            var replyCc = ctx.replyCc || 'hi@stamup.app';
            await ctx.invoke({
              action: 'send_custom_email',
              from: 'Stamup <contact@sbmarketing.fr>',
              reply_to: replyCc,
              cc: [replyCc],
              target: 'single_shop',
              establishment_id: cid,
              to: [],
              subject: subj,
              heading: reqTitle,
              body: emailBody,
              cta_label: ctaLabel,
              cta_url: ctaUrl,
              html: buildReplyEmailHtml(reqRow, statusCode, replyText, prevUrl, ctaUrl, ctaLabel)
            });
            emailNote = 'Réponse envoyée dans le dashboard & par e-mail ✓';
          } catch (ex) {
            emailColor = '#b45309';
            emailNote = 'Dashboard mis à jour ✓ (e-mail non envoyé : ' + (ex.message || 'erreur') + ')';
          }
        }
        btn.disabled = false; btn.textContent = '✓ Confirmer & envoyer (Dashboard + E-mail)';
        await ctx.reload();
        var savedCard = box.querySelector('[data-admin-req="' + reqId + '"] [data-req-msg]');
        if (savedCard) { savedCard.style.color = emailColor; savedCard.textContent = emailNote; }
      };
    });
  }

  // ---------- 5. Super Admin Direct Messaging (Support / Chat) ----------
  var chatState = { client: '', drafts: {} };

  function renderChat(ctx) {
    var box = ctx.box, db = ctx.db, state = ctx.state;
    var allMsgs = state.chatMessages || [];
    var byClient = {};
    allMsgs.forEach(function (m) {
      if (!byClient[m.client_id]) byClient[m.client_id] = [];
      byClient[m.client_id].push(m);
    });
    var clients = (state.profiles || []).slice().sort(function (a, b) {
      var ma = byClient[a.id] || [], mb = byClient[b.id] || [];
      var ua = ma.filter(function (x) { return x.sender_role === 'client' && !x.read_by_admin; }).length;
      var ub = mb.filter(function (x) { return x.sender_role === 'client' && !x.read_by_admin; }).length;
      if (ub !== ua) return ub - ua;
      var ta = ma.length ? new Date(ma[ma.length - 1].created_at).getTime() : 0;
      var tb = mb.length ? new Date(mb[mb.length - 1].created_at).getTime() : 0;
      return tb - ta;
    });
    if (!chatState.client && clients[0]) chatState.client = clients[0].id;
    var activeShop = clients.find(function (p) { return p.id === chatState.client; }) || clients[0] || null;
    var msgs = activeShop ? (byClient[activeShop.id] || []) : [];

    var unreadActive = msgs.filter(function (x) { return x.sender_role === 'client' && !x.read_by_admin; });
    if (activeShop && unreadActive.length) {
      db.rpc('mark_support_messages_read', { p_client_id: activeShop.id }).then(function () {
        unreadActive.forEach(function (x) { x.read_by_admin = true; });
        var rem = allMsgs.filter(function (x) { return x.sender_role === 'client' && !x.read_by_admin; }).length;
        document.querySelectorAll('[data-admin-chat-count]').forEach(function (c) { c.textContent = rem; c.hidden = !rem; });
      });
    }

    var threadsHtml = clients.map(function (p) {
      var list = byClient[p.id] || [];
      var last = list[list.length - 1];
      var unread = list.filter(function (x) { return x.sender_role === 'client' && !x.read_by_admin; }).length;
      return '<button type="button" class="ws-chat-thread' + (activeShop && activeShop.id === p.id ? ' is-active' : '') + '" data-chat-client="' + e(p.id) + '">' +
        '<span><strong>' + e(p.business_name || 'Client') + '</strong><small>' + e(last ? formatSupportText(last.body) : 'Aucun message') + '</small></span>' +
        (unread ? '<span class="ws-chat-badge">' + unread + '</span>' : '') + '</button>';
    }).join('');

    var quickReplies = ['Bien reçu, notre équipe s’en occupe !', 'C’est mis en ligne, pouvez-vous vérifier ?', 'On peut s’appeler aujourd’hui si vous voulez en discuter.'];
    var msgsHtml = msgs.length ? msgs.map(function (m) {
      var me = m.sender_role === 'admin';
      return '<div class="ws-msg ' + (me ? 'is-me' : 'is-them') + '"><div class="ws-msg-meta"><strong>' + e(me ? 'Équipe Stamup' : (m.sender_name || (activeShop && activeShop.business_name) || 'Client')) + '</strong><span>' + fmtDate(m.created_at) + '</span></div><div>' + e(formatSupportText(m.body)).replace(/\n/g, '<br>') + '</div></div>';
    }).join('') : '<div class="empty-state">Aucun message avec ce client. Envoyez un message de bienvenue !</div>';

    box.innerHTML = ctx.head('MESSAGERIE DIRECTE', 'Support & Chat clients', 'Un fil de conversation unique avec chaque client directement dans Stamup.') +
      '<div class="ws-chat-inbox">' +
        '<section class="panel"><div class="panel-head"><div><h2>Conversations</h2></div></div><div class="ws-chat-threads">' + (threadsHtml || '<div class="empty-state">Aucun client.</div>') + '</div></section>' +
        (activeShop ? '<section class="panel ws-chat-box"><div class="panel-head"><div><h2>' + e(activeShop.business_name || 'Client') + '</h2><p>' + e(activeShop.city || 'Fil direct client') + '</p></div></div>' +
          '<div class="ws-chat-list" data-admin-chat-list>' + msgsHtml + '</div>' +
          '<div class="ws-chips" style="margin-bottom:10px">' + quickReplies.map(function (q, i) { return '<button type="button" class="small-btn" data-admin-quick="' + i + '">' + e(q) + '</button>'; }).join('') + '</div>' +
          '<form class="ws-chat-form" data-admin-chat-form><textarea name="body" rows="2" required maxlength="4000" placeholder="Répondre au client… (Entrée pour envoyer)"></textarea><button class="lp-primary green" type="submit">Envoyer</button></form>' +
          '<p class="lp-message" data-admin-chat-msg></p></section>' : '<section class="panel"><div class="empty-state">Sélectionnez un client.</div></section>') +
      '</div>';

    box.querySelectorAll('[data-chat-client]').forEach(function (b) {
      b.onclick = function () { chatState.client = b.dataset.chatClient; renderChat(ctx); };
    });
    var listEl = box.querySelector('[data-admin-chat-list]');
    if (listEl) listEl.scrollTop = listEl.scrollHeight;
    var form = box.querySelector('[data-admin-chat-form]');
    if (form && activeShop) {
      var ta = form.elements.body, msgEl = box.querySelector('[data-admin-chat-msg]');
      ta.value = chatState.drafts[activeShop.id] || '';
      ta.addEventListener('input', function () { chatState.drafts[activeShop.id] = ta.value; });
      box.querySelectorAll('[data-admin-quick]').forEach(function (b) {
        b.onclick = function () { ta.value = chatState.drafts[activeShop.id] = quickReplies[Number(b.dataset.adminQuick)]; ta.focus(); };
      });
      ta.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' && !ev.shiftKey) { ev.preventDefault(); form.requestSubmit(); } });
      form.onsubmit = async function (ev) {
        ev.preventDefault();
        var text = ta.value.trim(); if (!text) return;
        var btn = form.querySelector('[type=submit]'); btn.disabled = true; btn.textContent = '…'; msgEl.textContent = '';
        var r = await db.rpc('send_support_message', { p_body: text, p_client_id: activeShop.id });
        btn.disabled = false; btn.textContent = 'Envoyer';
        if (r.error) { msgEl.style.color = '#c53939'; msgEl.textContent = 'Erreur : ' + r.error.message; return; }
        ta.value = ''; delete chatState.drafts[activeShop.id];
        await ctx.reload();
      };
    }
  }

  // ---------- 5 bis. Online support: messages, credit requests and resources on one page ----------
  var supState = { tab: 'messages', body: null, sig: '', edit: null, resources: null, note: '' };
  function supportSig(state) { return (state.chatMessages || []).map(function (m) { return m.id; }).join(); }
  function renderSupport(ctx) {
    var box = ctx.box, state = ctx.state;
    // The same element is kept, so the credit tab can still show its message after a reload.
    var body = supState.body || (supState.body = document.createElement('div'));
    var unread = (state.chatMessages || []).filter(function (m) { return m.sender_role === 'client' && !m.read_by_admin; }).length;
    var waiting = (state.creditRequests || []).filter(function (r) { return r.status === 'pending'; }).length;
    var tabs = [['messages', 'Messages', unread], ['requests', 'Demandes de crédits', waiting], ['resources', 'Ressources', 0]];
    box.innerHTML = ctx.head('SUPPORT', 'Support en ligne', 'Répondez aux messages, suivez les demandes de crédits et gérez les ressources de la fenêtre d’aide des commerces.') +
      '<div class="cr-filters" role="tablist" aria-label="Support en ligne">' + tabs.map(function (t) {
        return '<button type="button" role="tab" class="cr-filter" data-support-tab="' + t[0] + '" aria-selected="' + (supState.tab === t[0]) + '">' + t[1] + (t[2] ? ' <b>' + t[2] + '</b>' : '') + '</button>';
      }).join('') + '</div>';
    box.appendChild(body);
    box.querySelectorAll('[data-support-tab]').forEach(function (b) { b.onclick = function () { supState.tab = b.dataset.supportTab; supState.edit = null; supState.note = ''; renderSupport(ctx); }; });
    var inner = Object.assign({}, ctx, { box: body, head: function () { return ''; } });
    supState.sig = supportSig(state);
    if (supState.tab === 'requests') renderCredits(inner);
    else if (supState.tab === 'resources') renderResources(inner);
    else renderChat(inner);
  }

  function renderResources(ctx) {
    var box = ctx.box, db = ctx.db, list = supState.resources;
    if (!list) {
      box.innerHTML = '<div class="empty-state">Chargement des ressources…</div>';
      db.from('support_resources').select('*').order('position').order('created_at').then(function (r) {
        if (r.error) { box.innerHTML = '<div class="notice error">Ressources indisponibles : ' + e(r.error.message) + '</div>'; return; }
        supState.resources = r.data || [];
        if (supState.tab === 'resources') renderResources(ctx);
      });
      return;
    }
    var x = supState.edit || {};
    box.innerHTML = '<section class="panel"><div class="panel-head"><div><h2>' + (x.id ? 'Modifier la ressource' : 'Ajouter une ressource') + '</h2><p>Elle apparaît dans la fenêtre d’aide de tous les commerces. Mettez un texte, un lien, ou les deux.</p></div></div>' +
      '<form data-resource-form><div class="form-grid">' +
        '<label class="lp-field"><span>Titre</span><input name="title" required minlength="2" maxlength="120" value="' + e(x.title || '') + '" placeholder="Comment changer votre récompense"></label>' +
        '<label class="lp-field"><span>Lien (page, PDF, vidéo)</span><input type="url" name="url" maxlength="500" pattern="https?://.+" value="' + e(x.url || '') + '" placeholder="https://…"></label>' +
        '<label class="lp-field wide"><span>Petite description (facultatif)</span><input name="summary" maxlength="200" value="' + e(x.summary || '') + '"></label>' +
        '<label class="lp-field wide"><span>Texte de l’article (facultatif si vous mettez un lien)</span><textarea name="body" rows="6" maxlength="8000">' + e(x.body || '') + '</textarea></label>' +
        '<label class="lp-field"><span>Ordre d’affichage</span><input type="number" name="position" min="0" max="999" value="' + e(x.id ? x.position : list.length + 1) + '"></label>' +
        '<label class="check-line"><input type="checkbox" name="published"' + (x.id && !x.published ? '' : ' checked') + '><span>Visible par les commerces</span></label>' +
      '</div><div class="form-actions"><button class="lp-primary" type="submit">' + (x.id ? 'Enregistrer' : 'Ajouter la ressource') + '</button>' + (x.id ? '<button class="lp-secondary" type="button" data-resource-cancel>Annuler</button>' : '') + '</div><p class="lp-message" data-resource-msg role="status" style="color:#15803D">' + e(supState.note) + '</p></form></section>' +
      '<section class="panel"><div class="panel-head"><div><h2>Vos ressources (' + list.length + ')</h2><p>Les guides du centre d’aide Stamup s’affichent déjà à la suite.</p></div></div>' +
      (list.length ? '<div class="sp-admin-list">' + list.map(function (r) {
        return '<div class="sp-admin-row"><div><strong>' + e(r.title) + '</strong><small>' + e(r.summary || r.url || String(r.body || '').slice(0, 90)) + '</small></div>' +
          '<span class="badge ' + (r.published ? 'completed' : 'pending') + '">' + (r.published ? 'Visible' : 'Masquée') + '</span>' +
          '<button type="button" class="small-btn" data-resource-edit="' + e(r.id) + '">Modifier</button><button type="button" class="small-btn" data-resource-delete="' + e(r.id) + '">Supprimer</button></div>';
      }).join('') + '</div>' : '<div class="empty-state">Aucune ressource ajoutée pour le moment.</div>') + '</section>';
    var form = box.querySelector('[data-resource-form]'), msg = box.querySelector('[data-resource-msg]');
    var again = function (note) { supState.resources = null; supState.edit = null; supState.note = note; renderResources(ctx); };
    var fail = function (err) { msg.style.color = '#c53939'; msg.textContent = 'Erreur : ' + err.message; };
    form.onsubmit = async function (ev) {
      ev.preventDefault();
      var fd = new FormData(form), val = function (k) { return String(fd.get(k) || '').trim() || null; }, btn = form.querySelector('[type=submit]');
      var row = { title: val('title'), url: val('url'), summary: val('summary'), body: val('body'), position: Number(fd.get('position')) || 0, published: fd.has('published'), updated_at: new Date().toISOString() };
      if (!row.url && !row.body) return fail({ message: 'mettez un lien ou un texte.' });
      btn.disabled = true;
      var r = x.id ? await db.from('support_resources').update(row).eq('id', x.id) : await db.from('support_resources').insert(row);
      btn.disabled = false;
      if (r.error) return fail(r.error);
      again(x.id ? 'Ressource enregistrée ✓' : 'Ressource ajoutée ✓');
    };
    var cancel = box.querySelector('[data-resource-cancel]');
    if (cancel) cancel.onclick = function () { supState.edit = null; supState.note = ''; renderResources(ctx); };
    var find = function (id) { return list.find(function (r) { return r.id === id; }); };
    box.querySelectorAll('[data-resource-edit]').forEach(function (b) { b.onclick = function () { supState.edit = find(b.dataset.resourceEdit); supState.note = ''; renderResources(ctx); box.scrollIntoView({ block: 'start' }); }; });
    box.querySelectorAll('[data-resource-delete]').forEach(function (b) {
      b.onclick = async function () {
        var row = find(b.dataset.resourceDelete);
        if (!row || !window.confirm('Supprimer « ' + row.title + ' » ?')) return;
        var r = await db.from('support_resources').delete().eq('id', row.id);
        if (r.error) return fail(r.error);
        again('Ressource supprimée ✓');
      };
    });
  }

  // New messages arrive without reloading the page; a reply being typed is kept.
  function watchSupport(getCtx, updateCounts) {
    var last = 0;
    setInterval(async function () {
      var here = location.hash === '#chat';
      if (document.hidden || Date.now() - last < (here ? 9000 : 55000)) return;
      last = Date.now();
      var ctx = getCtx(), r;
      try { r = await ctx.db.from('client_support_messages').select('*').order('created_at', { ascending: false }).limit(1000); } catch (x) { return; }
      if (r.error || !r.data) return;
      ctx.state.chatMessages = r.data.reverse();
      updateCounts();
      if (location.hash !== '#chat' || supState.tab !== 'messages' || supportSig(ctx.state) === supState.sig) return;
      var active = document.activeElement, typing = active && active.closest && active.closest('[data-admin-chat-form]') ? active.selectionStart : null;
      renderSupport(ctx);
      var ta = typing === null ? null : ctx.box.querySelector('[data-admin-chat-form] textarea');
      if (ta) { ta.focus(); ta.setSelectionRange(typing, typing); }
    }, 10000);
  }

  // ---------- 6. Marketing Commerce & Email Tracking ----------
  var mktState = {
    tab: 'send',
    previewMode: 'desktop',
    tpl: 'app_access',
    clientId: '',
    clientName: '',
    toEmail: '',
    subject: '',
    heading: '',
    body: '',
    ctaLabel: '',
    ctaUrl: '',
    includeStores: true,
    trackEnabled: true,
    from: 'Stamup <admin@partners.sbmarketing.fr>',
    q: '',
    filter: 'all',
    lastNotice: null,
    seqSteps: null,
    seqNotice: null,
    forceActive: false,
    repQ: '',
    repFilter: 'all',
    repAddOpen: false,
    repOpenReplyId: '',
    repNotice: null,
    useInboundReplyTo: false,
    inboundAddress: 'reponses@partners.sbmarketing.fr',
    initialized: false
  };
  var MKT_SEQ_STORAGE = 'stamup_mkt_seq_v1';

  function mktDefaultSequence() {
    return [
      {
        id: 'seq_welcome',
        dayLabel: 'Jour 0 · Bienvenue',
        title: 'E-mail de bienvenue commerce',
        badge: 'Démarrage',
        skipWhenActive: false,
        subject: 'Bienvenue chez Stamup · {{commerce}} — votre carte de fidélité est prête',
        heading: 'Bienvenue dans la famille Stamup',
        body: 'Bonjour {{commerce}},\n\nToute l’équipe Stamup vous souhaite la bienvenue !\n\nVotre espace fidélité est désormais prêt. Voici tout ce qui vous attend dès aujourd’hui :\n\n• Votre carte de fidélité digitale compatible Apple Wallet & Google Wallet\n• Votre Kit Marketing à imprimer (affiche A6 et stickers QR code)\n• Votre accès rapide sur téléphone ou tablette sans mot de passe\n\nOuvrez votre tableau de bord ci-dessous pour découvrir votre carte.',
        ctaLabel: 'Ouvrir mon espace Stamup →',
        ctaUrl: 'https://stamup.app/loyalty/',
        stores: true
      },
      {
        id: 'seq_setup',
        dayLabel: 'Jour +2 · Mise en route',
        title: 'Kit QR & vérification de la fiche',
        badge: 'Si non actif',
        skipWhenActive: true,
        subject: 'Posez votre QR code en caisse en 2 minutes · {{commerce}}',
        heading: 'Votre Kit Marketing prêt à imprimer',
        body: 'Bonjour {{commerce}},\n\nAvez-vous déjà téléchargé votre affiche de caisse et vos stickers QR code ?\n\n1. Imprimez votre affiche A6 depuis l’onglet « Kit Marketing »\n2. Vérifiez l’adresse et la position GPS de votre boutique dans « Paramètres » (indispensable pour les notifications à 100 m)\n\nBesoin d’un coup de main pour l’installation ? Répondez directement à cet e-mail.',
        ctaLabel: 'Télécharger mon Kit Marketing →',
        ctaUrl: 'https://stamup.app/loyalty/dashboard/#qr',
        stores: false
      },
      {
        id: 'seq_first_clients',
        dayLabel: 'Jour +5 · Premiers clients',
        title: 'Premiers scans & Avis Google',
        badge: 'Suivi #3',
        skipWhenActive: false,
        subject: 'La phrase simple pour récolter vos 20 premiers clients fidèles · {{commerce}}',
        heading: 'Transformez chaque passage en habitué',
        body: 'Bonjour {{commerce}},\n\nLes commerces qui performent le plus utilisent simplement cette phrase au moment du paiement :\n\n« Scannez ici pour votre carte fidélité sur téléphone, votre 1er tampon est offert ! »\n\nEn plus, chaque client satisfait peut être invité automatiquement à laisser un avis 5★ sur votre fiche Google.',
        ctaLabel: 'Voir mes statistiques & avis →',
        ctaUrl: 'https://stamup.app/loyalty/dashboard/#overview',
        stores: false
      },
      {
        id: 'seq_campaigns',
        dayLabel: 'Jour +10 · Campagnes',
        title: 'Première campagne E-mail & Wallet',
        badge: 'Suivi #4',
        skipWhenActive: false,
        subject: 'Faites revenir vos clients cette semaine · {{commerce}}',
        heading: 'Lancez votre 1re offre client en 30 secondes',
        body: 'Bonjour {{commerce}},\n\nVos premiers clients ont ajouté leur carte ? Profitez-en pour leur envoyer une offre ciblée (nouveau produit, week-end spécial ou avantage VIP) directement par e-mail et notification Apple / Google Wallet.\n\nUn message court envoyé le jeudi ou le vendredi booste immédiatement les visites du week-end.',
        ctaLabel: 'Créer une campagne e-mail →',
        ctaUrl: 'https://stamup.app/loyalty/dashboard/#email',
        stores: false
      },
      {
        id: 'seq_checkin',
        dayLabel: 'Jour +18 · Bilan',
        title: 'Bilan personnalisé & croissance',
        badge: 'Suivi #5',
        skipWhenActive: false,
        subject: 'Votre bilan Stamup — besoin d’un coup de main · {{commerce}} ?',
        heading: 'Faisons le point sur vos résultats',
        body: 'Bonjour {{commerce}},\n\nCela fait déjà quelques semaines que votre programme fidélité est lancé.\n\nSouhaitez-vous que l’on ajuste le design de votre carte, que l’on active Geo Push ou que l’on regarde vos statistiques ensemble (Bloom / Grow : SEO local, réseaux sociaux, calendrier éditorial) ?\n\nRépondez simplement à ce message, je m’en occupe avec vous.',
        ctaLabel: 'Ouvrir mon tableau de bord →',
        ctaUrl: 'https://stamup.app/loyalty/dashboard/#overview',
        stores: false
      }
    ];
  }

  function mktLoadSequence() {
    if (Array.isArray(mktState.seqSteps) && mktState.seqSteps.length) return mktState.seqSteps;
    try {
      var raw = window.localStorage && window.localStorage.getItem(MKT_SEQ_STORAGE);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length) {
          mktState.seqSteps = parsed.map(function (st) {
            if (st && st.id === 'seq_setup' && st.skipWhenActive == null) st.skipWhenActive = true;
            return st;
          });
          return mktState.seqSteps;
        }
      }
    } catch (_) {}
    mktState.seqSteps = mktDefaultSequence();
    return mktState.seqSteps;
  }

  function mktShopActivation(state, clientId) {
    if (!clientId) {
      return { hasShop: false, isProgramActive: mktState.forceActive, hasGps: mktState.forceActive, visitsCount: 0, membersCount: 0, isReady: !!mktState.forceActive };
    }
    var p = (state.profiles || []).find(function (x) { return x.id === clientId; }) || null;
    var pr = (state.programs || []).find(function (x) { return x.establishment_id === clientId; }) || null;
    var visitsCount = (state.visits || []).filter(function (v) { return v.establishment_id === clientId; }).length;
    var membersCount = (state.members || []).filter(function (m) { return m.establishment_id === clientId; }).length;
    var isProgramActive = !!(pr && pr.status === 'active');
    var hasGps = !!(p && p.latitude != null && p.longitude != null);
    var isReady = !!(isProgramActive && (hasGps || visitsCount > 0));
    return { hasShop: true, isProgramActive: isProgramActive, hasGps: hasGps, visitsCount: visitsCount, membersCount: membersCount, isReady: isReady };
  }

  function mktSaveSequence() {
    try {
      if (window.localStorage && Array.isArray(mktState.seqSteps)) {
        window.localStorage.setItem(MKT_SEQ_STORAGE, JSON.stringify(mktState.seqSteps));
      }
    } catch (_) {}
  }

  function mktRenderTokens(text, shopName) {
    var cleanShop = String(shopName || '').trim();
    var out = String(text || '');
    out = out.replace(/\s*[·•-]\s*\{\{commerce\}\}/g, cleanShop ? (' · ' + cleanShop) : '');
    out = out.replace(/Bonjour\s+\{\{commerce\}\}/g, cleanShop ? ('Bonjour ' + cleanShop) : 'Bonjour');
    out = out.replace(/\{\{commerce\}\}/g, cleanShop || 'votre commerce');
    return out;
  }

  function mktPersonalizeStep(step, shopName) {
    return {
      subject: mktRenderTokens(step.subject, shopName),
      heading: mktRenderTokens(step.heading, shopName),
      body: mktRenderTokens(step.body, shopName),
      ctaLabel: mktRenderTokens(step.ctaLabel, shopName),
      ctaUrl: String(step.ctaUrl || 'https://stamup.app/loyalty/').trim(),
      stores: !!step.stores
    };
  }

  function mktFindSeqLog(logs, stepId, clientId, toEmail) {
    var emailNorm = String(toEmail || '').trim().toLowerCase();
    return (logs || []).find(function (row) {
      if (row.template_key !== stepId) return false;
      if (clientId && row.establishment_id === clientId) return true;
      if (emailNorm && String(row.to_email || '').trim().toLowerCase() === emailNorm) return true;
      return !clientId && !emailNorm;
    }) || null;
  }

  var MKT_SQL_SETUP = [
    'create table if not exists public.marketing_email_tracking (',
    '  id uuid primary key default gen_random_uuid(),',
    '  tracking_token text unique not null,',
    '  client_name text not null,',
    '  to_email text not null,',
    '  establishment_id uuid references public.butcher_profiles(id) on delete set null,',
    '  subject text not null,',
    '  cta_url text,',
    '  template_key text default \'custom\',',
    '  html_preview text,',
    '  sent_at timestamptz not null default now(),',
    '  open_count integer not null default 0,',
    '  first_opened_at timestamptz,',
    '  last_opened_at timestamptz,',
    '  click_count integer not null default 0,',
    '  first_clicked_at timestamptz,',
    '  last_clicked_at timestamptz,',
    '  last_clicked_url text',
    ');',
    'alter table public.marketing_email_tracking enable row level security;',
    'drop policy if exists "Admin read marketing email tracking" on public.marketing_email_tracking;',
    'create policy "Admin read marketing email tracking" on public.marketing_email_tracking for select to authenticated using (public.is_platform_admin());'
  ].join('\n');

  var MKT_TRACK_FN = [
    '// Edge Function: loyalty-track (Verify JWT = OFF)',
    'import { createClient } from "npm:@supabase/supabase-js@2";',
    'const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });',
    'const GIF = Uint8Array.from(atob("R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"), (c) => c.charCodeAt(0));',
    'Deno.serve(async (req) => {',
    '  const u = new URL(req.url), openTok = u.searchParams.get("open") || "", clickTok = u.searchParams.get("click") || "", dest = u.searchParams.get("u") || "https://stamup.app";',
    '  const safeDest = /^https?:\\/\\//i.test(dest) ? dest : "https://stamup.app";',
    '  const now = new Date().toISOString();',
    '  if (openTok) {',
    '    const { data: row } = await db.from("marketing_email_tracking").select("open_count,first_opened_at").eq("tracking_token", openTok).maybeSingle();',
    '    if (row) await db.from("marketing_email_tracking").update({ open_count: (row.open_count || 0) + 1, first_opened_at: row.first_opened_at || now, last_opened_at: now }).eq("tracking_token", openTok);',
    '    return new Response(GIF, { headers: { "Content-Type": "image/gif", "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0" } });',
    '  }',
    '  if (clickTok) {',
    '    const { data: row } = await db.from("marketing_email_tracking").select("click_count,first_clicked_at").eq("tracking_token", clickTok).maybeSingle();',
    '    if (row) await db.from("marketing_email_tracking").update({ click_count: (row.click_count || 0) + 1, first_clicked_at: row.first_clicked_at || now, last_clicked_at: now, last_clicked_url: safeDest }).eq("tracking_token", clickTok);',
    '    return Response.redirect(safeDest, 302);',
    '  }',
    '  return new Response("ok");',
    '});'
  ].join('\n');

  var MKT_REPLIES_SQL = [
    'create table if not exists public.marketing_email_replies (',
    '  id uuid primary key default gen_random_uuid(),',
    '  resend_email_id text unique,',
    '  from_email text not null,',
    '  from_name text,',
    '  to_email text,',
    '  subject text not null,',
    '  body_text text,',
    '  body_html text,',
    '  establishment_id uuid references public.butcher_profiles(id) on delete set null,',
    '  tracking_id uuid references public.marketing_email_tracking(id) on delete set null,',
    '  is_read boolean not null default false,',
    '  replied_at timestamptz,',
    '  received_at timestamptz not null default now()',
    ');',
    'alter table public.marketing_email_replies enable row level security;',
    'drop policy if exists "Admin manage marketing email replies" on public.marketing_email_replies;',
    'create policy "Admin manage marketing email replies" on public.marketing_email_replies for all to authenticated using (public.is_platform_admin()) with check (public.is_platform_admin());'
  ].join('\n');

  var MKT_INBOUND_FN = [
    '// Edge Function: loyalty-email-inbound (Verify JWT = OFF)',
    '// Dans Resend -> Webhooks -> Add Endpoint -> event "email.received" -> URL de cette fonction.',
    'import { createClient } from "npm:@supabase/supabase-js@2";',
    'const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });',
    'const cleanEmail = (v: string) => { const m = /<([^>]+)>/.exec(v || ""); return (m ? m[1] : v || "").trim().toLowerCase(); };',
    'const cleanName = (v: string) => { const m = /^([^<]+)</.exec(v || ""); return m ? m[1].replace(/["\']/g, "").trim() : ""; };',
    'Deno.serve(async (req) => {',
    '  if (req.method !== "POST") return new Response("ok");',
    '  const payload = await req.json().catch(() => ({}));',
    '  const ev = payload.data && typeof payload.data === "object" ? payload.data : payload;',
    '  const emailId = String(ev.email_id || ev.id || "").trim();',
    '  let text = String(ev.text || ev.body_text || ""), html = String(ev.html || ev.body_html || "");',
    '  const resendKey = Deno.env.get("RESEND_API_KEY") || "";',
    '  if (emailId && !text && !html && resendKey) {',
    '    const r = await fetch("https://api.resend.com/emails/receiving/" + encodeURIComponent(emailId), { headers: { Authorization: "Bearer " + resendKey } });',
    '    if (r.ok) { const full = await r.json(); text = String(full.text || ""); html = String(full.html || ""); }',
    '  }',
    '  const fromRaw = String(ev.from || ev.from_email || ""), fromEmail = cleanEmail(fromRaw);',
    '  if (!fromEmail) return new Response(JSON.stringify({ ok: false, error: "missing_from" }), { status: 400 });',
    '  const toRaw = Array.isArray(ev.to) ? ev.to[0] : (ev.to || ev.to_email || "");',
    '  const { data: tracked } = await db.from("marketing_email_tracking").select("id,establishment_id").ilike("to_email", fromEmail).order("sent_at", { ascending: false }).limit(1).maybeSingle();',
    '  const { error } = await db.from("marketing_email_replies").upsert({',
    '    resend_email_id: emailId || ("in_" + Date.now()),',
    '    from_email: fromEmail,',
    '    from_name: cleanName(fromRaw) || String(ev.from_name || "") || null,',
    '    to_email: cleanEmail(String(toRaw)) || null,',
    '    subject: String(ev.subject || "(Sans objet)").slice(0, 240),',
    '    body_text: text.slice(0, 20000) || null,',
    '    body_html: html.slice(0, 40000) || null,',
    '    establishment_id: tracked?.establishment_id || null,',
    '    tracking_id: tracked?.id || null,',
    '    received_at: String(ev.created_at || payload.created_at || new Date().toISOString())',
    '  }, { onConflict: "resend_email_id" });',
    '  return new Response(JSON.stringify({ ok: !error, error: error?.message }), { headers: { "Content-Type": "application/json" } });',
    '});'
  ].join('\n');

  function mktTemplateCopy(ctx, key, shopName, accessUrl) {
    var sName = String(shopName || '').trim();
    if (key === 'welcome') {
      var wStep = mktLoadSequence()[0] || mktDefaultSequence()[0];
      return mktPersonalizeStep(wStep, sName);
    }
    if (key === 'app_access' && ctx.appAccessEmailCopy) {
      return ctx.appAccessEmailCopy(sName, accessUrl);
    }
    if (key === 'pitch') {
      return {
        subject: 'Votre carte de fidélité digitale sur Google & Apple Wallet' + (sName ? ' · ' + sName : ''),
        heading: 'Transformez vos visites en clients fidèles',
        body: 'Bonjour' + (sName ? ' ' + sName : '') + ',\n\nAvec Stamup, vos clients ajoutent leur carte de fidélité directement dans Apple Wallet ou Google Wallet en 1 scan, sans télécharger d’application compliquée.\n\n• Notifications géolocalisées à 100 m de votre commerce\n• Campagnes e-mail & Wallet personnalisées\n• Récolte automatique d’avis Google\n\nSouhaitez-vous que je vous prépare une démo personnalisée gratuite ?',
        ctaLabel: 'Découvrir Stamup →',
        ctaUrl: 'https://stamup.app/carte-fidelite-digitale/',
        stores: false
      };
    }
    if (key === 'followup') {
      return {
        subject: 'Toujours intéressé pour activer votre carte' + (sName ? ' · ' + sName : '') + ' ?',
        heading: 'On active votre espace en 2 minutes ?',
        body: 'Bonjour' + (sName ? ' ' + sName : '') + ',\n\nJe voulais simplement m’assurer que vous avez bien reçu votre accès Stamup.\n\nVotre carte et vos supports imprimables sont prêts : répondez simplement à cet e-mail ou ouvrez votre espace ci-dessous pour finaliser la mise en ligne.',
        ctaLabel: 'Ouvrir mon espace →',
        ctaUrl: accessUrl || 'https://stamup.app/loyalty/',
        stores: true
      };
    }
    return {
      subject: 'Votre espace fidélité Stamup' + (sName ? ' · ' + sName : ''),
      heading: 'Ouvrez Stamup avec votre numéro de téléphone',
      body: 'Bonjour' + (sName ? ' ' + sName : '') + ',\n\nVotre espace fidélité Stamup Business est prêt.',
      ctaLabel: 'Connecter mon téléphone →',
      ctaUrl: accessUrl || 'https://stamup.app/loyalty/',
      stores: true
    };
  }

  function mktNewToken() {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') {
      return window.crypto.randomUUID().replace(/-/g, '');
    }
    return 'mkt_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  }

  function mktTrackBase(ctx) {
    var base = (ctx.cfg && ctx.cfg.url) || (window.SB_SUPABASE && window.SB_SUPABASE.url) || 'https://juoyoqcmpqkcwsdtanhv.supabase.co';
    return base.replace(/\/+$/, '') + '/functions/v1/loyalty-track';
  }

  function mktTrackedHtml(cleanHtml, ctaUrl, token, trackBase) {
    if (!token || !trackBase) return cleanHtml;
    var out = String(cleanHtml || '');
    if (ctaUrl && /^https?:\/\//i.test(ctaUrl)) {
      var encodedPlain = ctaUrl.replace(/&/g, '&amp;');
      var trackedHref = trackBase + '?click=' + encodeURIComponent(token) + '&u=' + encodeURIComponent(ctaUrl);
      var trackedAttr = trackedHref.replace(/&/g, '&amp;');
      out = out.split('href="' + encodedPlain + '"').join('href="' + trackedAttr + '"');
    }
    var pixel = '<img src="' + trackBase + '?open=' + encodeURIComponent(token) + '" width="1" height="1" alt="" style="display:block;width:1px;height:1px;border:0;margin:0;padding:0;opacity:0;">';
    return out.indexOf('</body>') >= 0 ? out.replace('</body>', pixel + '</body>') : (out + pixel);
  }

  function mktSyncGreetingName(text, newName) {
    var str = String(text || '');
    if (!/^Bonjour[^\n,]*,/i.test(str)) return str;
    return str.replace(/^Bonjour[^\n,]*,/i, 'Bonjour' + (newName ? ' ' + newName : '') + ',');
  }

  async function mktSendMailItem(ctx, opts) {
    var replyCc = ctx.replyCc || 'hi@stamup.app';
    var replyTarget = opts.replyTo || (mktState.useInboundReplyTo && mktState.inboundAddress) || replyCc;
    var cleanHtml = ctx.buildEmailHtml(opts.copy);
    var hasCustomEmail = !!opts.toEmail;
    var token = opts.trackEnabled ? mktNewToken() : '';
    var trackedHtml = opts.trackEnabled ? mktTrackedHtml(cleanHtml, opts.copy.ctaUrl, token, mktTrackBase(ctx)) : cleanHtml;
    async function sendStandard() {
      return await ctx.invoke({
        action: 'send_custom_email',
        from: opts.from,
        reply_to: replyTarget,
        cc: [replyCc],
        target: hasCustomEmail ? 'custom' : 'single_shop',
        establishment_id: hasCustomEmail ? null : opts.clientId,
        to: hasCustomEmail ? [opts.toEmail] : [],
        subject: opts.copy.subject,
        heading: opts.copy.heading,
        body: opts.copy.body,
        cta_label: opts.copy.ctaLabel,
        cta_url: opts.copy.ctaUrl,
        html: cleanHtml
      });
    }
    if (opts.trackEnabled) {
      try {
        await ctx.invoke({
          action: 'send_marketing_email',
          tracking_token: token,
          client_name: opts.clientName,
          template_key: opts.templateKey || 'custom',
          from: opts.from,
          reply_to: replyTarget,
          cc: [replyCc],
          target: hasCustomEmail ? 'custom' : 'single_shop',
          establishment_id: opts.clientId || null,
          to: hasCustomEmail ? [opts.toEmail] : [],
          subject: opts.copy.subject,
          heading: opts.copy.heading,
          body: opts.copy.body,
          cta_label: opts.copy.ctaLabel,
          cta_url: opts.copy.ctaUrl,
          html: trackedHtml,
          html_preview: cleanHtml
        });
        return { tracked: true, fallback: false };
      } catch (trackErr) {
        if (!/Action inconnue/i.test(String(trackErr && trackErr.message || ''))) throw trackErr;
        await sendStandard();
        return { tracked: false, fallback: true };
      }
    }
    await sendStandard();
    return { tracked: false, fallback: false };
  }

  function renderMarketing(ctx) {
    var box = ctx.box, state = ctx.state;
    var replyCc = ctx.replyCc || 'hi@stamup.app';
    if (!mktState.initialized) {
      var firstCopy = mktTemplateCopy(ctx, mktState.tpl, mktState.clientName, '');
      mktState.subject = firstCopy.subject;
      mktState.heading = firstCopy.heading;
      mktState.body = firstCopy.body;
      mktState.ctaLabel = firstCopy.ctaLabel;
      mktState.ctaUrl = firstCopy.ctaUrl;
      mktState.includeStores = !!firstCopy.stores;
      mktState.initialized = true;
    }

    var logs = state.marketingEmails || [];
    var totalSent = logs.length;
    var openedRows = logs.filter(function (x) { return (Number(x.open_count) || 0) > 0; });
    var clickedRows = logs.filter(function (x) { return (Number(x.click_count) || 0) > 0; });
    var openRate = totalSent ? Math.round((openedRows.length / totalSent) * 100) : 0;
    var clickRate = totalSent ? Math.round((clickedRows.length / totalSent) * 100) : 0;
    var totalOpenHits = logs.reduce(function (s, x) { return s + (Number(x.open_count) || 0); }, 0);
    var totalClickHits = logs.reduce(function (s, x) { return s + (Number(x.click_count) || 0); }, 0);

    var senders = [
      'Stamup <admin@partners.sbmarketing.fr>',
      'Stamup <hi@stamup.app>',
      'Stamup <contact@sbmarketing.fr>'
    ];
    var prefillOpts = ['<option value="">Saisie libre (nouveau client / prospect)</option>']
      .concat((state.profiles || []).map(function (p) {
        return '<option value="shop:' + e(p.id) + '">' + e('Commerce · ' + (p.business_name || 'Commerce') + (p.city ? ' (' + p.city + ')' : '')) + '</option>';
      }))
      .concat((state.leads || []).filter(function (l) { return l.email; }).map(function (l) {
        return '<option value="lead:' + e(l.id) + '">' + e('Prospect · ' + (l.business_name || l.contact_name || 'Demande') + ' (' + l.email + ')') + '</option>';
      })).join('');

    var qNorm = (mktState.q || '').trim().toLowerCase();
    var filteredLogs = logs.filter(function (x) {
      var opens = Number(x.open_count) || 0, clicks = Number(x.click_count) || 0;
      if (mktState.filter === 'opened' && opens === 0) return false;
      if (mktState.filter === 'clicked' && clicks === 0) return false;
      if (mktState.filter === 'unopened' && opens > 0) return false;
      if (qNorm) {
        var hay = [x.client_name, x.to_email, x.subject, x.last_clicked_url].join(' ').toLowerCase();
        if (!hay.includes(qNorm)) return false;
      }
      return true;
    });

    var trackingTableRows = filteredLogs.length ? filteredLogs.map(function (row) {
      var opens = Number(row.open_count) || 0, clicks = Number(row.click_count) || 0;
      var openPill = opens > 0
        ? '<span class="mkt-track-pill is-opened">✓ Ouvert (' + opens + '×)</span><small>' + fmtDate(row.last_opened_at || row.first_opened_at) + '</small>'
        : '<span class="mkt-track-pill is-pending">Non ouvert</span>';
      var clickPill = clicks > 0
        ? '<span class="mkt-track-pill is-clicked">✓ Cliqué (' + clicks + '×)</span><small>' + fmtDate(row.last_clicked_at || row.first_clicked_at) + '</small>'
        : '<span class="ws-muted">—</span>';
      return '<tr>' +
        '<td><strong>' + e(row.client_name || 'Client') + '</strong><small>' + e(row.to_email || '—') + '</small></td>' +
        '<td><strong>' + e(row.subject || '—') + '</strong>' + (row.cta_url ? '<small>' + e(row.cta_url) + '</small>' : '') + '</td>' +
        '<td>' + fmtDate(row.sent_at) + '</td>' +
        '<td>' + openPill + '</td>' +
        '<td>' + clickPill + '</td>' +
        '<td><div style="display:flex;gap:6px;flex-wrap:wrap">' +
          (row.html_preview ? '<button type="button" class="small-btn" data-mkt-view="' + e(row.id) + '">Aperçu</button>' : '') +
          '<button type="button" class="small-btn dark" data-mkt-resend="' + e(row.id) + '">Renvoyer</button>' +
        '</div></td>' +
      '</tr>';
    }).join('') : '<tr><td colspan="6"><div class="empty-state">Aucun e-mail Marketing Commerce suivi pour le moment.</div></td></tr>';

    var setupNotice = state.marketingEmailsError ? (
      '<section class="panel mkt-setup-card" style="margin-top:14px">' +
        '<div class="panel-head"><div><h2>Activer le Tracking dans Supabase (1 étape)</h2><p>La table <code>marketing_email_tracking</code> n’est pas encore détectée (' + e(state.marketingEmailsError) + '). Les envois fonctionnent déjà, et ce script active l’enregistrement des ouvertures &amp; clics.</p></div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="small-btn" data-copy-sql>Copier SQL Table</button><button type="button" class="small-btn dark" data-copy-track-fn>Copier Edge Function loyalty-track</button></div></div>' +
        '<details><summary style="cursor:pointer;font-size:13px;font-weight:700">Afficher le SQL &amp; le code Supabase</summary>' +
        '<pre class="mkt-code">' + e(MKT_SQL_SETUP) + '</pre>' +
        '<pre class="mkt-code">' + e(MKT_TRACK_FN) + '</pre>' +
        '<p class="field-help" style="margin-top:8px">Déployez la fonction <code>loyalty-track</code> avec <strong>Verify JWT = OFF</strong>, puis ajoutez l’action <code>send_marketing_email</code> dans <code>loyalty-admin</code> (voir <code>architecture/marketing-commerce-tracking.md</code>).</p>' +
        '</details>' +
      '</section>'
    ) : '';

    var seqSteps = mktLoadSequence();
    var replies = state.marketingReplies || [];
    var unreadReplies = replies.filter(function (x) { return !x.is_read; }).length;
    var tabsHtml = '<div class="cr-main-tabs" role="tablist" aria-label="Marketing Commerce">' +
      '<button type="button" role="tab" data-mkt-tab="send" aria-selected="' + (mktState.tab === 'send') + '">✉️ Envoyer un e-mail</button>' +
      '<button type="button" role="tab" data-mkt-tab="sequence" aria-selected="' + (mktState.tab === 'sequence') + '">🔁 Follow e-mail Marketing (' + seqSteps.length + ')</button>' +
      '<button type="button" role="tab" data-mkt-tab="tracking" aria-selected="' + (mktState.tab === 'tracking') + '">📊 Tracking' + (totalSent ? ' (' + totalSent + ')' : '') + '</button>' +
      '<button type="button" role="tab" data-mkt-tab="replies" aria-selected="' + (mktState.tab === 'replies') + '">📥 Réponses' + (unreadReplies ? ' (' + unreadReplies + ' non lue' + (unreadReplies > 1 ? 's' : '') + ')' : (replies.length ? ' (' + replies.length + ')' : '')) + '</button>' +
    '</div>';

    var sendPaneHtml = '<div class="mkt-split" data-mkt-pane="send"' + (mktState.tab === 'send' ? '' : ' hidden') + '>' +
      '<section class="panel">' +
        '<div class="panel-head"><div><h2>Composer un e-mail client</h2><p>Renseignez le nom du client et son e-mail, personnalisez le message et vérifiez le rendu en direct à droite.</p></div></div>' +
        '<div class="mkt-tpl-row">' +
          '<button type="button" class="small-btn" data-mkt-tpl="welcome" aria-pressed="' + (mktState.tpl === 'welcome') + '">👋 E-mail de bienvenue</button>' +
          '<button type="button" class="small-btn" data-mkt-tpl="app_access" aria-pressed="' + (mktState.tpl === 'app_access') + '">📱 App + Accès téléphone</button>' +
          '<button type="button" class="small-btn" data-mkt-tpl="pitch" aria-pressed="' + (mktState.tpl === 'pitch') + '">✨ Prospection Stamup</button>' +
          '<button type="button" class="small-btn" data-mkt-tpl="followup" aria-pressed="' + (mktState.tpl === 'followup') + '">🔄 Relance commerce</button>' +
        '</div>' +
        '<form data-mkt-form><div class="form-grid">' +
          '<label class="lp-field wide"><span>Pré-remplir depuis un commerce ou prospect (optionnel)</span><select data-mkt-prefill>' + prefillOpts + '</select></label>' +
          '<label class="lp-field"><span>Nom du client / commerce *</span><input name="client_name" required maxlength="120" value="' + e(mktState.clientName) + '" placeholder="Ex. Boucherie de la Gare"></label>' +
          '<label class="lp-field"><span>Adresse e-mail *</span><input name="to_email" type="email" maxlength="200" value="' + e(mktState.toEmail) + '" placeholder="client@commerce.fr"></label>' +
          '<label class="lp-field"><span>Expéditeur</span><select name="from">' + senders.map(function (s) { return '<option value="' + e(s) + '"' + (mktState.from === s ? ' selected' : '') + '>' + e(s) + '</option>'; }).join('') + '</select></label>' +
          '<label class="lp-field"><span>Réponse &amp; CC inclus</span><input value="' + e(replyCc) + '" readonly></label>' +
          '<label class="lp-field wide"><span>Objet de l’e-mail *</span><input name="subject" required maxlength="160" value="' + e(mktState.subject) + '"></label>' +
          '<label class="lp-field wide"><span>Titre principal (H1)</span><input name="heading" maxlength="140" value="' + e(mktState.heading) + '"></label>' +
          '<label class="lp-field wide"><span>Message *</span><textarea name="body" rows="7" required maxlength="5000">' + e(mktState.body) + '</textarea></label>' +
          '<label class="lp-field"><span>Texte du bouton CTA</span><input name="cta_label" maxlength="60" value="' + e(mktState.ctaLabel) + '"></label>' +
          '<label class="lp-field"><span>Lien du bouton CTA</span><input name="cta_url" type="url" value="' + e(mktState.ctaUrl) + '" placeholder="https://stamup.app/loyalty/"></label>' +
        '</div>' +
        '<div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin:10px 0">' +
          '<label class="check-line"><input type="checkbox" name="include_stores"' + (mktState.includeStores ? ' checked' : '') + '><span>Afficher les badges Google Play &amp; App Store</span></label>' +
          '<label class="check-line"><input type="checkbox" name="track_enabled"' + (mktState.trackEnabled ? ' checked' : '') + '><span>Activer le tracking (ouvertures &amp; clics)</span></label>' +
          '<button type="button" class="small-btn" data-mkt-gen-access hidden>Générer lien Accès téléphone</button>' +
        '</div>' +
        '<p class="field-help" data-mkt-shop-note>' + (mktState.clientId ? 'Commerce sélectionné : si l’e-mail est vide, son e-mail de compte sera utilisé automatiquement.' : 'Saisissez le nom du client et son adresse e-mail pour personnaliser et envoyer.') + '</p>' +
        '<div class="form-actions"><button class="small-btn" type="button" data-mkt-copy-html>Copier le HTML</button><button class="lp-primary green" type="submit">Envoyer l’e-mail</button></div>' +
        '<p class="lp-message" data-mkt-msg role="status"></p></form>' +
      '</section>' +
      '<section class="panel mkt-preview-panel">' +
        '<div class="mkt-preview-head"><div><h2>Aperçu en direct</h2><p>Modifiez les champs à gauche pour voir le rendu instantanément.</p></div>' +
          '<div class="mkt-mode-btns"><button type="button" data-mkt-vp="desktop" aria-pressed="' + (mktState.previewMode === 'desktop') + '">Bureau</button><button type="button" data-mkt-vp="mobile" aria-pressed="' + (mktState.previewMode === 'mobile') + '">Mobile 360px</button></div>' +
        '</div>' +
        '<div class="mkt-preview-meta"><strong data-mkt-prev-subj>' + e(mktState.subject) + '</strong><span data-mkt-prev-to>À : ' + e((mktState.clientName ? mktState.clientName + ' ' : '') + (mktState.toEmail ? '<' + mktState.toEmail + '>' : '(e-mail à saisir)')) + '</span></div>' +
        '<div class="mkt-preview-stage"><iframe class="mkt-preview-frame' + (mktState.previewMode === 'mobile' ? ' is-mobile' : '') + '" data-mkt-preview title="Aperçu e-mail Marketing Commerce" sandbox></iframe></div>' +
      '</section>' +
    '</div>';

    var shopAct = mktShopActivation(state, mktState.clientId);
    var firstUnsentIdx = -1;
    var stepMetaList = seqSteps.map(function (st, idx) {
      var sentRow = mktFindSeqLog(logs, st.id, mktState.clientId, mktState.toEmail);
      var isSkipped = !!(st.skipWhenActive && shopAct.isReady && !sentRow);
      if (firstUnsentIdx === -1 && !sentRow && !isSkipped) firstUnsentIdx = idx;
      return { st: st, idx: idx, sentRow: sentRow, isSkipped: isSkipped };
    });
    var nextRecMeta = firstUnsentIdx >= 0 ? stepMetaList[firstUnsentIdx] : null;
    var skippedToFive = stepMetaList.some(function (m) { return m.st.id === 'seq_setup' && m.isSkipped; });

    var activationBarHtml = '<div class="mkt-act-bar">' +
      '<div class="mkt-act-pills">' +
        '<strong>Statut commerce :</strong>' +
        (shopAct.hasShop
          ? ('<span class="seo-pill' + (shopAct.isProgramActive ? '" style="background:#DCFCE7;color:#15803D">✓ Carte active' : ' is-draft">Carte non activée') + '</span>' +
             '<span class="seo-pill' + (shopAct.hasGps ? '" style="background:#DCFCE7;color:#15803D">✓ GPS vérifié' : ' is-draft">GPS manquant') + '</span>' +
             '<span class="seo-pill">' + shopAct.visitsCount + ' scan' + (shopAct.visitsCount > 1 ? 's' : '') + ' · ' + shopAct.membersCount + ' client' + (shopAct.membersCount > 1 ? 's' : '') + '</span>' +
             (skippedToFive ? '<span class="mkt-track-pill is-clicked">⚡ Jour +2 ignoré → Jour +5 recommandé</span>' : ''))
          : ('<label class="check-line"><input type="checkbox" data-seq-force-active' + (mktState.forceActive ? ' checked' : '') + '><span>Commerce déjà actif (carte &amp; GPS OK) → ignorer Jour +2 et envoyer Jour +5</span></label>')) +
      '</div>' +
      (nextRecMeta
        ? '<button type="button" class="lp-primary green" data-seq-send-next="' + e(nextRecMeta.st.id) + '">✉️ Envoyer l’étape recommandée (Étape ' + (nextRecMeta.idx + 1) + ' · ' + e(nextRecMeta.st.dayLabel) + ')</button>'
        : '<span class="mkt-track-pill is-opened">✓ Toute la série a été envoyée</span>') +
    '</div>';

    var sequenceProgressHtml = '<div class="mkt-seq-progress">' + stepMetaList.map(function (meta) {
      var st = meta.st, idx = meta.idx, sentRow = meta.sentRow;
      var opens = sentRow ? (Number(sentRow.open_count) || 0) : 0;
      var isNext = nextRecMeta && nextRecMeta.st.id === st.id;
      var cls = meta.isSkipped ? ' is-skipped' : (opens > 0 ? ' is-opened' : (sentRow ? ' is-sent' : (isNext ? ' is-next' : '')));
      var stateIcon = meta.isSkipped ? '↷ Ignoré · ' : (opens > 0 ? '✓ Ouvert · ' : (sentRow ? '✓ Envoyé · ' : (isNext ? '⭐ ' : '')));
      return (idx > 0 ? '<span class="mkt-seq-arrow" aria-hidden="true">→</span>' : '') +
        '<button type="button" class="mkt-seq-pill' + cls + '" data-seq-jump="' + e(st.id) + '">' +
          '<span>' + stateIcon + 'Étape ' + (idx + 1) + ' : ' + e(st.dayLabel) + '</span>' +
        '</button>';
    }).join('') + '</div>';

    var sequenceStackHtml = '<div class="mkt-seq-stack">' + stepMetaList.map(function (meta) {
      var st = meta.st, idx = meta.idx, sentRow = meta.sentRow, isSkipped = meta.isSkipped;
      var isRecommended = !!(nextRecMeta && nextRecMeta.st.id === st.id);
      var opens = sentRow ? (Number(sentRow.open_count) || 0) : 0;
      var clicks = sentRow ? (Number(sentRow.click_count) || 0) : 0;
      var statusPill = isSkipped
        ? '<span class="mkt-track-pill is-pending">↷ Ignoré automatiquement (commerce déjà actif)</span>'
        : (sentRow
          ? (opens > 0
            ? '<span class="mkt-track-pill is-opened">✓ Envoyé le ' + fmtDate(sentRow.sent_at) + ' · Ouvert ' + opens + '×' + (clicks ? ' · Cliqué ' + clicks + '×' : '') + '</span>'
            : '<span class="mkt-track-pill is-pending">✓ Envoyé le ' + fmtDate(sentRow.sent_at) + ' · Non ouvert</span>')
          : (isRecommended ? '<span class="mkt-track-pill is-clicked">⭐ Prochaine étape recommandée</span>' : '<span class="mkt-track-pill is-pending">Pas encore envoyé à ce commerce</span>'));
      var personalized = mktPersonalizeStep(st, mktState.clientName);
      var connector = idx > 0
        ? '<div class="mkt-seq-connector" aria-hidden="true"><span>↓ ' + (isSkipped ? 'Sautée si actif · ' : 'Ensuite · ') + e(st.dayLabel) + '</span></div>'
        : '';
      var stageHtml = '<div class="mkt-seq-stage"><iframe class="mkt-seq-iframe' + (mktState.previewMode === 'mobile' ? ' is-mobile' : '') + '" data-seq-frame="' + e(st.id) + '" title="Template e-mail : ' + e(st.title) + '" sandbox></iframe></div>';
      var cardBody = isSkipped
        ? '<div class="ws-muted" style="padding:10px 12px;border-radius:10px;background:#F3F0E6;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">' +
            '<span>Ce commerce a déjà sa carte active et sa fiche prête : n’envoyez pas l’étape « Mise en route ». Passez directement à <strong>Étape 3 (Jour +5 · Premiers scans &amp; Avis Google)</strong>.</span>' +
            '<button type="button" class="small-btn dark" data-seq-jump="seq_first_clients">Aller à Jour +5 ↓</button>' +
          '</div>' +
          '<details class="mkt-seq-edit"><summary>Voir l’aperçu ignoré / envoyer quand même</summary>' + stageHtml + '</details>'
        : stageHtml;
      return connector +
        '<article class="mkt-seq-step' + (isSkipped ? ' is-skipped' : (isRecommended ? ' is-recommended' : '')) + '" data-seq-step-card="' + e(st.id) + '">' +
          '<div class="mkt-seq-head">' +
            '<div class="mkt-seq-title">' +
              '<div class="mkt-seq-num">' + (idx + 1) + '</div>' +
              '<div style="min-width:0">' +
                '<div class="mkt-seq-badges"><span class="mkt-seq-day">' + e(st.dayLabel) + '</span>' + (st.badge ? '<span class="seo-pill">' + e(st.badge) + '</span>' : '') + statusPill + '</div>' +
                '<h3>' + e(st.title) + '</h3>' +
                '<p data-seq-subj-label="' + e(st.id) + '">Objet : <strong>' + e(personalized.subject) + '</strong></p>' +
              '</div>' +
            '</div>' +
            '<div class="mkt-seq-actions">' +
              '<button type="button" class="small-btn" data-seq-load="' + e(st.id) + '">✏️ Ouvrir dans Envoyer</button>' +
              '<button type="button" class="' + (isSkipped ? 'small-btn' : 'lp-primary green') + '" data-seq-send="' + e(st.id) + '">' + (isSkipped ? 'Envoyer quand même' : '✉️ Envoyer l’étape ' + (idx + 1)) + '</button>' +
            '</div>' +
          '</div>' +
          cardBody +
          '<details class="mkt-seq-edit">' +
            '<summary>Modifier ce modèle (Étape ' + (idx + 1) + ' · ' + e(st.title) + ')</summary>' +
            '<div class="form-grid" data-seq-edit-grid="' + e(st.id) + '">' +
              '<label class="lp-field"><span>Délai / moment</span><input data-seq-field="dayLabel" value="' + e(st.dayLabel) + '"></label>' +
              '<label class="lp-field"><span>Nom de l’étape</span><input data-seq-field="title" value="' + e(st.title) + '"></label>' +
              '<label class="lp-field wide"><span>Objet de l’e-mail (utilisez {{commerce}} pour le nom du client)</span><input data-seq-field="subject" value="' + e(st.subject) + '"></label>' +
              '<label class="lp-field wide"><span>Titre principal (H1)</span><input data-seq-field="heading" value="' + e(st.heading) + '"></label>' +
              '<label class="lp-field wide"><span>Contenu du message</span><textarea rows="5" data-seq-field="body">' + e(st.body) + '</textarea></label>' +
              '<label class="lp-field"><span>Texte bouton CTA</span><input data-seq-field="ctaLabel" value="' + e(st.ctaLabel) + '"></label>' +
              '<label class="lp-field"><span>Lien bouton CTA</span><input data-seq-field="ctaUrl" type="url" value="' + e(st.ctaUrl) + '"></label>' +
              '<label class="check-line wide"><input type="checkbox" data-seq-field="stores"' + (st.stores ? ' checked' : '') + '><span>Afficher les badges Google Play &amp; App Store</span></label>' +
              '<label class="check-line wide"><input type="checkbox" data-seq-field="skipWhenActive"' + (st.skipWhenActive ? ' checked' : '') + '><span>Ignorer automatiquement si le commerce est déjà actif (passer directement à l’étape suivante)</span></label>' +
            '</div>' +
            '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">' +
              '<button type="button" class="small-btn" data-seq-copy="' + e(st.id) + '">Copier le HTML</button>' +
              (idx > 0 ? '<button type="button" class="small-btn danger" data-seq-remove="' + e(st.id) + '">Supprimer cette étape</button>' : '') +
            '</div>' +
          '</details>' +
          '<p class="lp-message" data-seq-msg="' + e(st.id) + '" role="status"></p>' +
        '</article>';
    }).join('') + '</div>';

    var sequencePaneHtml = '<div data-mkt-pane="sequence"' + (mktState.tab === 'sequence' ? '' : ' hidden') + '>' +
      '<section class="panel" style="margin-top:16px">' +
        '<div class="panel-head"><div><h2>Série d’e-mails Follow Commerce</h2><p>Visualisez tous vos modèles les uns à la suite des autres — si un commerce est déjà actif, <strong>Jour +2</strong> est automatiquement sauté au profit de <strong>Jour +5</strong> puis <strong>Jour +10</strong>.</p></div>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">' +
            '<div class="mkt-mode-btns"><button type="button" data-seq-vp="desktop" aria-pressed="' + (mktState.previewMode === 'desktop') + '">Bureau</button><button type="button" data-seq-vp="mobile" aria-pressed="' + (mktState.previewMode === 'mobile') + '">Mobile 360px</button></div>' +
            '<button type="button" class="small-btn dark" data-seq-add>+ Ajouter une étape</button>' +
            '<button type="button" class="small-btn" data-seq-reset>Réinitialiser</button>' +
          '</div>' +
        '</div>' +
        '<div class="form-grid">' +
          '<label class="lp-field wide"><span>Commerce ou prospect cible (pré-remplir)</span><select data-seq-prefill>' + prefillOpts + '</select></label>' +
          '<label class="lp-field"><span>Nom du commerce *</span><input type="text" data-seq-client-name value="' + e(mktState.clientName) + '" placeholder="Ex. Boucherie de la Gare"></label>' +
          '<label class="lp-field"><span>Adresse e-mail *</span><input type="email" data-seq-to-email value="' + e(mktState.toEmail) + '" placeholder="client@commerce.fr"></label>' +
          '<label class="lp-field"><span>Expéditeur</span><select data-seq-from>' + senders.map(function (s) { return '<option value="' + e(s) + '"' + (mktState.from === s ? ' selected' : '') + '>' + e(s) + '</option>'; }).join('') + '</select></label>' +
          '<label class="lp-field" style="justify-content:end"><span class="check-line" style="margin-top:22px"><input type="checkbox" data-seq-track' + (mktState.trackEnabled ? ' checked' : '') + '><span>Activer le tracking (ouvertures &amp; clics)</span></span></label>' +
        '</div>' +
        activationBarHtml +
        (mktState.seqNotice ? '<p class="lp-message" role="status" style="color:' + e(mktState.seqNotice.color) + '">' + e(mktState.seqNotice.text) + '</p>' : '') +
        sequenceProgressHtml +
      '</section>' +
      sequenceStackHtml +
    '</div>';

    var trackingPaneHtml = '<div data-mkt-pane="tracking"' + (mktState.tab === 'tracking' ? '' : ' hidden') + '>' +
      '<section class="stats-grid" style="margin-top:16px">' +
        '<article class="stat-card"><small>E-mails envoyés</small><strong>' + totalSent + '</strong><span>Marketing Commerce</span></article>' +
        '<article class="stat-card"><small>Ouverts</small><strong>' + openedRows.length + ' <small style="font-size:14px">(' + openRate + '%)</small></strong><span>' + totalOpenHits + ' ouverture' + (totalOpenHits > 1 ? 's' : '') + ' au total</span></article>' +
        '<article class="stat-card"><small>Cliqués</small><strong>' + clickedRows.length + ' <small style="font-size:14px">(' + clickRate + '%)</small></strong><span>' + totalClickHits + ' clic' + (totalClickHits > 1 ? 's' : '') + ' au total</span></article>' +
        '<article class="stat-card"><small>En attente d’ouverture</small><strong>' + Math.max(0, totalSent - openedRows.length) + '</strong><span>Pas encore ouverts</span></article>' +
      '</section>' +
      setupNotice +
      '<section class="panel"><div class="panel-head"><div><h2>Suivi des envois, ouvertures &amp; clics</h2><p>Cliquez sur « Actualiser » pour récupérer les dernières ouvertures et clics enregistrés.</p></div>' +
        '<button type="button" class="small-btn dark" data-mkt-refresh>↻ Actualiser</button></div>' +
        '<div class="ws-cal-controls" style="margin-bottom:12px">' +
          '<input type="search" data-mkt-search value="' + e(mktState.q) + '" placeholder="Rechercher par client, e-mail ou objet…" style="flex:1;min-width:220px">' +
        '</div>' +
        '<div class="cr-filters" role="tablist" aria-label="Filtrer les envois">' +
          [['all', 'Tous', logs.length], ['opened', 'Ouverts', openedRows.length], ['clicked', 'Cliqués', clickedRows.length], ['unopened', 'Non ouverts', Math.max(0, logs.length - openedRows.length)]].map(function (f) {
            return '<button type="button" role="tab" class="cr-filter" data-mkt-filter="' + f[0] + '" aria-selected="' + (mktState.filter === f[0]) + '">' + f[1] + ' <b>' + f[2] + '</b></button>';
          }).join('') +
        '</div>' +
        '<div class="table-wrap"><table class="data-table"><thead><tr><th>Client &amp; E-mail</th><th>Objet &amp; Lien CTA</th><th>Envoyé le</th><th>Ouverture</th><th>Clics</th><th>Actions</th></tr></thead><tbody>' + trackingTableRows + '</tbody></table></div>' +
      '</section>' +
    '</div>';

    var repliesQ = (mktState.repQ || '').trim().toLowerCase();
    var repliedCount = replies.filter(function (x) { return !!x.replied_at; }).length;
    var identifiedCount = replies.filter(function (x) { return !!x.establishment_id; }).length;
    var filteredReplies = replies.filter(function (x) {
      if (mktState.repFilter === 'unread' && x.is_read) return false;
      if (mktState.repFilter === 'replied' && !x.replied_at) return false;
      if (repliesQ) {
        var hay = [x.from_name, x.from_email, x.subject, x.body_text].join(' ').toLowerCase();
        if (!hay.includes(repliesQ)) return false;
      }
      return true;
    });

    var repliesSetupHtml = '<section class="panel mkt-setup-card" style="margin-top:14px">' +
      '<div class="panel-head"><div><h2>Recevoir automatiquement les réponses e-mail ici (Resend Receiving)</h2>' +
        '<p>' + (state.marketingRepliesError
          ? 'La table <code>marketing_email_replies</code> n’est pas encore détectée (' + e(state.marketingRepliesError) + '). Créez-la et branchez Resend Inbound pour recevoir chaque réponse directement dans cet onglet.'
          : 'Table <code>marketing_email_replies</code> connectée ✓ · Activez Resend Receiving / Webhook <code>email.received</code> sur <code>loyalty-email-inbound</code> pour recevoir les réponses clients automatiquement.') + '</p></div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="small-btn" data-copy-replies-sql>Copier SQL Réponses</button><button type="button" class="small-btn dark" data-copy-inbound-fn>Copier Edge Function loyalty-email-inbound</button></div>' +
      '</div>' +
      '<details' + (state.marketingRepliesError ? ' open' : '') + '><summary style="cursor:pointer;font-size:13px;font-weight:700">Configuration réception directe (SQL + Edge Function + Resend Inbound)</summary>' +
        '<pre class="mkt-code">' + e(MKT_REPLIES_SQL) + '</pre>' +
        '<pre class="mkt-code">' + e(MKT_INBOUND_FN) + '</pre>' +
        '<p class="field-help" style="margin-top:8px">1. Exécutez le SQL ci-dessus. 2. Déployez <code>loyalty-email-inbound</code> avec <strong>Verify JWT = OFF</strong>. 3. Dans Resend → Webhooks, ajoutez l’URL de <code>loyalty-email-inbound</code> sur l’événement <code>email.received</code> (et activez Receiving sur <code>partners.sbmarketing.fr</code>).</p>' +
      '</details>' +
    '</section>';

    var replyCardsHtml = filteredReplies.length ? '<div class="mkt-replies-list">' + filteredReplies.map(function (rp) {
      var shop = rp.establishment_id ? ((state.profiles || []).find(function (p) { return p.id === rp.establishment_id; }) || null) : null;
      var senderLabel = (rp.from_name ? rp.from_name + ' · ' : '') + (rp.from_email || '');
      var bodyPreview = rp.body_text ? e(rp.body_text) : '(Voir le contenu HTML ou aperçu vide)';
      var isReplyOpen = mktState.repOpenReplyId === String(rp.id);
      return '<article class="mkt-reply-card' + (!rp.is_read ? ' is-unread' : '') + '" data-mkt-reply-card="' + e(rp.id) + '">' +
        '<div class="mkt-reply-head">' +
          '<div style="min-width:0">' +
            '<div class="mkt-reply-meta">' +
              (!rp.is_read ? '<span class="mkt-track-pill is-clicked">Nouveau</span>' : '<span class="seo-pill">Lu</span>') +
              (rp.replied_at ? '<span class="mkt-track-pill is-opened">✓ Répondu le ' + fmtDate(rp.replied_at) + '</span>' : '') +
              (shop ? '<span class="seo-pill">' + e(shop.business_name) + '</span>' : '') +
              '<span>Reçu le ' + fmtDate(rp.received_at) + '</span>' +
            '</div>' +
            '<h3 style="margin:6px 0 2px">' + e(rp.subject || '(Sans objet)') + '</h3>' +
            '<div class="mkt-reply-meta"><strong>De : ' + e(senderLabel) + '</strong>' + (rp.to_email ? '<span>→ ' + e(rp.to_email) + '</span>' : '') + '</div>' +
          '</div>' +
          '<div class="mkt-seq-actions">' +
            '<button type="button" class="small-btn" data-rep-mkt-read="' + e(rp.id) + '">' + (rp.is_read ? 'Marquer non lu' : '✓ Marquer lu') + '</button>' +
            '<button type="button" class="lp-primary green" data-rep-mkt-toggle-reply="' + e(rp.id) + '">↩️ Répondre</button>' +
          '</div>' +
        '</div>' +
        '<div class="mkt-reply-body">' + bodyPreview + '</div>' +
        (isReplyOpen
          ? '<form class="mkt-reply-compose" data-rep-mkt-reply-form="' + e(rp.id) + '">' +
              '<label class="lp-field"><span>Objet *</span><input name="subject" required maxlength="180" value="' + e(/^re:/i.test(rp.subject || '') ? rp.subject : ('Re: ' + (rp.subject || 'Votre message Stamup'))) + '"></label>' +
              '<label class="lp-field"><span>Votre réponse à ' + e(rp.from_email) + ' *</span><textarea name="body" rows="4" required maxlength="5000" placeholder="Bonjour' + (shop ? ' ' + e(shop.business_name) : '') + ',\n\nMerci pour votre retour..."></textarea></label>' +
              '<div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="small-btn" data-rep-mkt-cancel-reply>Annuler</button><button type="submit" class="lp-primary green">Envoyer la réponse</button></div>' +
              '<p class="lp-message" data-rep-mkt-reply-msg="' + e(rp.id) + '" role="status"></p>' +
            '</form>'
          : '') +
      '</article>';
    }).join('') + '</div>' : '<div class="empty-state">Aucune réponse e-mail reçue pour ce filtre pour le moment.</div>';

    var repliesPaneHtml = '<div data-mkt-pane="replies"' + (mktState.tab === 'replies' ? '' : ' hidden') + '>' +
      '<section class="stats-grid" style="margin-top:16px">' +
        '<article class="stat-card"><small>Réponses reçues</small><strong>' + replies.length + '</strong><span>Boîte Marketing Commerce</span></article>' +
        '<article class="stat-card"><small>Non lues</small><strong>' + unreadReplies + '</strong><span>À traiter</span></article>' +
        '<article class="stat-card"><small>Répondues</small><strong>' + repliedCount + '</strong><span>Échanges suivis</span></article>' +
        '<article class="stat-card"><small>Commerces identifiés</small><strong>' + identifiedCount + '</strong><span>Rapprochés automatiquement</span></article>' +
      '</section>' +
      repliesSetupHtml +
      '<section class="panel"><div class="panel-head"><div><h2>Boîte de réception · Réponses e-mail</h2><p>Toutes les réponses des commerces à vos campagnes et séquences Follow e-mail Marketing.</p></div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="small-btn" data-rep-mkt-add>+ Enregistrer une réponse</button><button type="button" class="small-btn dark" data-rep-mkt-refresh>↻ Actualiser</button></div></div>' +
        (mktState.repAddOpen
          ? '<form class="mkt-reply-compose" style="margin-bottom:14px" data-rep-mkt-add-form><div class="form-grid">' +
              '<label class="lp-field"><span>E-mail de l’expéditeur *</span><input name="from_email" type="email" required placeholder="client@commerce.fr"></label>' +
              '<label class="lp-field"><span>Nom / Commerce</span><input name="from_name" placeholder="Ex. Boucherie de la Gare"></label>' +
              '<label class="lp-field wide"><span>Objet *</span><input name="subject" required placeholder="Re: Bienvenue chez Stamup"></label>' +
              '<label class="lp-field wide"><span>Message reçu *</span><textarea name="body_text" rows="3" required placeholder="Collez ici la réponse reçue par e-mail…"></textarea></label>' +
            '</div><div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="small-btn" data-rep-mkt-add-cancel>Annuler</button><button type="submit" class="lp-primary green">Enregistrer dans Réponses</button></div><p class="lp-message" data-rep-mkt-add-msg role="status"></p></form>'
          : '') +
        (mktState.repNotice ? '<p class="lp-message" role="status" style="color:' + e(mktState.repNotice.color) + '">' + e(mktState.repNotice.text) + '</p>' : '') +
        '<div class="ws-cal-controls" style="margin-bottom:12px">' +
          '<input type="search" data-rep-mkt-search value="' + e(mktState.repQ) + '" placeholder="Rechercher par commerce, e-mail, objet ou message…" style="flex:1;min-width:220px">' +
        '</div>' +
        '<div class="cr-filters" role="tablist" aria-label="Filtrer les réponses">' +
          [['all', 'Toutes', replies.length], ['unread', 'Non lues', unreadReplies], ['replied', 'Répondues', repliedCount]].map(function (f) {
            return '<button type="button" role="tab" class="cr-filter" data-rep-mkt-filter="' + f[0] + '" aria-selected="' + (mktState.repFilter === f[0]) + '">' + f[1] + ' <b>' + f[2] + '</b></button>';
          }).join('') +
        '</div>' +
        replyCardsHtml +
      '</section>' +
    '</div>';

    box.innerHTML = ctx.head('MARKETING COMMERCE', 'Marketing Commerce', 'Personnalisez le nom du client, son e-mail et le message, pilotez votre série Follow e-mail Marketing, suivez les clics et gérez vos réponses.') +
      tabsHtml + sendPaneHtml + sequencePaneHtml + trackingPaneHtml + repliesPaneHtml;

    // Bind Tabs
    box.querySelectorAll('[data-mkt-tab]').forEach(function (btn) {
      btn.onclick = function () { mktState.tab = btn.dataset.mktTab; renderMarketing(ctx); };
    });

    // Bind Setup Copy Buttons
    var copySqlBtn = box.querySelector('[data-copy-sql]');
    if (copySqlBtn) copySqlBtn.onclick = async function () {
      await navigator.clipboard.writeText(MKT_SQL_SETUP);
      this.textContent = 'SQL copié ✓';
    };
    var copyFnBtn = box.querySelector('[data-copy-track-fn]');
    if (copyFnBtn) copyFnBtn.onclick = async function () {
      await navigator.clipboard.writeText(MKT_TRACK_FN);
      this.textContent = 'Code loyalty-track copié ✓';
    };
    var copyRepliesSqlBtn = box.querySelector('[data-copy-replies-sql]');
    if (copyRepliesSqlBtn) copyRepliesSqlBtn.onclick = async function () {
      await navigator.clipboard.writeText(MKT_REPLIES_SQL);
      this.textContent = 'SQL Réponses copié ✓';
    };
    var copyInboundFnBtn = box.querySelector('[data-copy-inbound-fn]');
    if (copyInboundFnBtn) copyInboundFnBtn.onclick = async function () {
      await navigator.clipboard.writeText(MKT_INBOUND_FN);
      this.textContent = 'Code loyalty-email-inbound copié ✓';
    };

    // Bind Composer
    var form = box.querySelector('[data-mkt-form]');
    var previewFrame = box.querySelector('[data-mkt-preview]');
    var prevSubj = box.querySelector('[data-mkt-prev-subj]');
    var prevTo = box.querySelector('[data-mkt-prev-to]');
    var prefillSel = box.querySelector('[data-mkt-prefill]');
    var genAccessBtn = box.querySelector('[data-mkt-gen-access]');
    var msgEl = box.querySelector('[data-mkt-msg]');
    var shopNote = box.querySelector('[data-mkt-shop-note]');

    function currentHtmlClean() {
      return ctx.buildEmailHtml({
        subject: mktState.subject,
        heading: mktState.heading,
        body: mktState.body,
        ctaLabel: mktState.ctaLabel,
        ctaUrl: mktState.ctaUrl,
        stores: mktState.includeStores
      });
    }

    function syncPreview() {
      if (!form) return;
      mktState.clientName = form.elements.client_name.value.trim();
      mktState.toEmail = form.elements.to_email.value.trim();
      mktState.from = form.elements.from.value;
      mktState.subject = form.elements.subject.value;
      mktState.heading = form.elements.heading.value;
      mktState.body = form.elements.body.value;
      mktState.ctaLabel = form.elements.cta_label.value;
      mktState.ctaUrl = form.elements.cta_url.value;
      mktState.includeStores = !!form.elements.include_stores.checked;
      mktState.trackEnabled = !!form.elements.track_enabled.checked;
      if (prevSubj) prevSubj.textContent = mktState.subject || '(Sans objet)';
      if (prevTo) prevTo.textContent = 'À : ' + (mktState.clientName ? mktState.clientName + ' ' : '') + (mktState.toEmail ? '<' + mktState.toEmail + '>' : (mktState.clientId ? '(e-mail du compte commerce)' : '(e-mail à saisir)'));
      if (previewFrame) previewFrame.srcdoc = currentHtmlClean();
      if (genAccessBtn) genAccessBtn.hidden = !mktState.clientId;
      if (shopNote) shopNote.textContent = mktState.clientId
        ? 'Commerce inscrit sélectionné : laissez l’e-mail vide pour envoyer sur son compte, ou saisissez une autre adresse.'
        : 'Saisissez le nom du client et son adresse e-mail pour personnaliser et envoyer.';
    }

    if (form) {
      form.elements.client_name.addEventListener('input', function () {
        var newName = this.value.trim();
        var updatedBody = mktSyncGreetingName(form.elements.body.value, newName);
        if (updatedBody !== form.elements.body.value) form.elements.body.value = updatedBody;
        syncPreview();
      });
      form.addEventListener('input', function (ev) {
        if (ev.target !== form.elements.client_name) syncPreview();
      });
      form.addEventListener('change', syncPreview);

      if (prefillSel) {
        prefillSel.onchange = async function () {
          var v = this.value;
          mktState.clientId = '';
          if (!v) {
            form.elements.client_name.value = '';
            form.elements.to_email.value = '';
          } else if (v.indexOf('shop:') === 0) {
            var sid = v.slice(5);
            var sp = (state.profiles || []).find(function (p) { return p.id === sid; });
            mktState.clientId = sid;
            form.elements.client_name.value = (sp && sp.business_name) || '';
            form.elements.to_email.value = '';
          } else if (v.indexOf('lead:') === 0) {
            var lid = v.slice(5);
            var ld = (state.leads || []).find(function (l) { return l.id === lid; });
            form.elements.client_name.value = (ld && (ld.business_name || ld.contact_name)) || '';
            form.elements.to_email.value = (ld && ld.email) || '';
          }
          var copy = mktTemplateCopy(ctx, mktState.tpl, form.elements.client_name.value.trim(), '');
          form.elements.subject.value = copy.subject;
          form.elements.heading.value = copy.heading;
          form.elements.body.value = copy.body;
          form.elements.cta_label.value = copy.ctaLabel;
          form.elements.cta_url.value = copy.ctaUrl;
          form.elements.include_stores.checked = !!copy.stores;
          syncPreview();
        };
      }

      if (genAccessBtn) {
        genAccessBtn.onclick = async function () {
          if (!mktState.clientId) return;
          genAccessBtn.disabled = true; genAccessBtn.textContent = 'Génération…';
          try {
            var acc = await ctx.invoke({ action: 'create_simple_access', client_id: mktState.clientId });
            if (acc && acc.url) {
              form.elements.cta_url.value = acc.url;
              syncPreview();
              msgEl.style.color = '#15803D'; msgEl.textContent = 'Lien d’accès téléphone généré ✓';
            }
          } catch (x) {
            msgEl.style.color = '#c53939'; msgEl.textContent = 'Erreur : ' + (x.message || 'Impossible de générer le lien.');
          } finally {
            genAccessBtn.disabled = false; genAccessBtn.textContent = 'Générer lien Accès téléphone';
          }
        };
      }

      box.querySelectorAll('[data-mkt-tpl]').forEach(function (btn) {
        btn.onclick = function () {
          mktState.tpl = btn.dataset.mktTpl;
          var copy = mktTemplateCopy(ctx, mktState.tpl, form.elements.client_name.value.trim(), '');
          form.elements.subject.value = copy.subject;
          form.elements.heading.value = copy.heading;
          form.elements.body.value = copy.body;
          form.elements.cta_label.value = copy.ctaLabel;
          form.elements.cta_url.value = copy.ctaUrl;
          form.elements.include_stores.checked = !!copy.stores;
          box.querySelectorAll('[data-mkt-tpl]').forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
          syncPreview();
        };
      });

      box.querySelectorAll('[data-mkt-vp]').forEach(function (btn) {
        btn.onclick = function () {
          mktState.previewMode = btn.dataset.mktVp;
          if (previewFrame) previewFrame.classList.toggle('is-mobile', mktState.previewMode === 'mobile');
          box.querySelectorAll('[data-mkt-vp]').forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
        };
      });

      var copyHtmlBtn = box.querySelector('[data-mkt-copy-html]');
      if (copyHtmlBtn) copyHtmlBtn.onclick = async function () {
        try { await navigator.clipboard.writeText(currentHtmlClean()); msgEl.style.color = '#15803D'; msgEl.textContent = 'Code HTML copié ✓'; }
        catch (x) { msgEl.style.color = '#c53939'; msgEl.textContent = 'Copie impossible.'; }
      };

      form.onsubmit = async function (ev) {
        ev.preventDefault();
        syncPreview();
        mktState.lastNotice = null;
        msgEl.textContent = ''; msgEl.style.color = '';
        if (!mktState.clientName) { msgEl.style.color = '#c53939'; msgEl.textContent = 'Saisissez le nom du client ou commerce.'; return; }
        if (!mktState.toEmail && !mktState.clientId) { msgEl.style.color = '#c53939'; msgEl.textContent = 'Saisissez une adresse e-mail ou sélectionnez un commerce.'; return; }
        var btn = form.querySelector('[type=submit]');
        btn.disabled = true; btn.textContent = 'Envoi en cours…';
        try {
          var res = await mktSendMailItem(ctx, {
            clientId: mktState.clientId,
            clientName: mktState.clientName,
            toEmail: mktState.toEmail,
            from: mktState.from,
            templateKey: mktState.tpl,
            trackEnabled: mktState.trackEnabled,
            copy: {
              subject: mktState.subject.trim(),
              heading: mktState.heading.trim(),
              body: mktState.body.trim(),
              ctaLabel: mktState.ctaLabel.trim(),
              ctaUrl: mktState.ctaUrl.trim(),
              stores: mktState.includeStores
            }
          });
          if (res.tracked) {
            mktState.lastNotice = {
              color: '#15803D',
              text: 'E-mail envoyé avec tracking ✓ (' + mktState.clientName + ', suivi actif dans l’onglet Tracking).'
            };
            await ctx.reload();
            return;
          }
          if (res.fallback) {
            msgEl.style.color = '#b45309';
            msgEl.textContent = 'E-mail envoyé ✓ (sans tracking pour cet envoi : activez le script dans l’onglet Tracking pour suivre ouvertures & clics).';
          } else {
            msgEl.style.color = '#15803D';
            msgEl.textContent = 'E-mail envoyé ✓ (' + mktState.clientName + ').';
          }
        } catch (x) {
          msgEl.style.color = '#c53939';
          msgEl.textContent = 'Erreur : ' + (x.message || 'Impossible d’envoyer l’e-mail.');
        } finally {
          if (document.body.contains(btn)) {
            btn.disabled = false; btn.textContent = 'Envoyer l’e-mail';
          }
        }
      };

      syncPreview();
      if (mktState.lastNotice) {
        msgEl.style.color = mktState.lastNotice.color;
        msgEl.textContent = mktState.lastNotice.text;
        mktState.lastNotice = null;
      }
    }

    // Bind Follow e-mail Marketing (Sequence) Controls
    function syncAllSequenceFrames() {
      seqSteps.forEach(function (st) {
        var copy = mktPersonalizeStep(st, mktState.clientName);
        var frame = box.querySelector('[data-seq-frame="' + st.id + '"]');
        var subjLbl = box.querySelector('[data-seq-subj-label="' + st.id + '"]');
        if (subjLbl) subjLbl.innerHTML = 'Objet : <strong>' + e(copy.subject) + '</strong>';
        if (frame) {
          frame.classList.toggle('is-mobile', mktState.previewMode === 'mobile');
          frame.srcdoc = ctx.buildEmailHtml(copy);
        }
      });
    }
    syncAllSequenceFrames();
    mktState.seqNotice = null;

    var seqPrefill = box.querySelector('[data-seq-prefill]');
    var seqClientName = box.querySelector('[data-seq-client-name]');
    var seqToEmail = box.querySelector('[data-seq-to-email]');
    var seqFrom = box.querySelector('[data-seq-from]');
    var seqTrack = box.querySelector('[data-seq-track]');
    if (seqPrefill) {
      if (mktState.clientId) seqPrefill.value = 'shop:' + mktState.clientId;
      seqPrefill.onchange = function () {
        var v = this.value;
        mktState.clientId = '';
        if (!v) {
          mktState.clientName = ''; mktState.toEmail = '';
        } else if (v.indexOf('shop:') === 0) {
          var sp = (state.profiles || []).find(function (p) { return p.id === v.slice(5); });
          mktState.clientId = v.slice(5);
          mktState.clientName = (sp && sp.business_name) || '';
          mktState.toEmail = '';
        } else if (v.indexOf('lead:') === 0) {
          var ld = (state.leads || []).find(function (l) { return l.id === v.slice(5); });
          mktState.clientName = (ld && (ld.business_name || ld.contact_name)) || '';
          mktState.toEmail = (ld && ld.email) || '';
        }
        renderMarketing(ctx);
      };
    }
    if (seqClientName) seqClientName.oninput = function () {
      mktState.clientName = this.value.trim();
      syncAllSequenceFrames();
    };
    if (seqToEmail) seqToEmail.oninput = function () { mktState.toEmail = this.value.trim(); };
    if (seqFrom) seqFrom.onchange = function () { mktState.from = this.value; };
    if (seqTrack) seqTrack.onchange = function () { mktState.trackEnabled = !!this.checked; };

    var seqForceActive = box.querySelector('[data-seq-force-active]');
    if (seqForceActive) seqForceActive.onchange = function () {
      mktState.forceActive = !!this.checked;
      renderMarketing(ctx);
    };
    var seqSendNextBtn = box.querySelector('[data-seq-send-next]');
    if (seqSendNextBtn) seqSendNextBtn.onclick = function () {
      var targetBtn = box.querySelector('[data-seq-send="' + seqSendNextBtn.dataset.seqSendNext + '"]');
      if (targetBtn) targetBtn.click();
    };
    box.querySelectorAll('[data-seq-vp]').forEach(function (btn) {
      btn.onclick = function () {
        mktState.previewMode = btn.dataset.seqVp;
        box.querySelectorAll('[data-seq-vp]').forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
        syncAllSequenceFrames();
      };
    });

    box.querySelectorAll('[data-seq-jump]').forEach(function (btn) {
      btn.onclick = function () {
        var card = box.querySelector('[data-seq-step-card="' + btn.dataset.seqJump + '"]');
        if (card && typeof card.scrollIntoView === 'function') card.scrollIntoView({ behavior: 'smooth', block: 'start' });
      };
    });

    var seqAddBtn = box.querySelector('[data-seq-add]');
    if (seqAddBtn) seqAddBtn.onclick = function () {
      var n = seqSteps.length + 1;
      seqSteps.push({
        id: 'seq_custom_' + Date.now().toString(36),
        dayLabel: 'Jour +' + (n * 5) + ' · Relance',
        title: 'E-mail de suivi #' + n,
        badge: 'Suivi #' + n,
        subject: 'Un point rapide sur votre programme Stamup · {{commerce}}',
        heading: 'Nous restons à vos côtés',
        body: 'Bonjour {{commerce}},\n\nJe reviens vers vous pour voir comment se passe l’utilisation de votre carte Stamup avec vos clients.\n\nN’hésitez pas à me répondre si vous souhaitez activer de nouvelles fonctionnalités ou personnaliser votre offre.',
        ctaLabel: 'Ouvrir mon espace →',
        ctaUrl: 'https://stamup.app/loyalty/',
        stores: false
      });
      mktSaveSequence();
      renderMarketing(ctx);
    };

    var seqResetBtn = box.querySelector('[data-seq-reset]');
    if (seqResetBtn) seqResetBtn.onclick = function () {
      if (!confirm('Rétablir les 5 modèles par défaut de la série Follow e-mail Marketing ?')) return;
      mktState.seqSteps = mktDefaultSequence();
      mktSaveSequence();
      renderMarketing(ctx);
    };

    seqSteps.forEach(function (st) {
      var grid = box.querySelector('[data-seq-edit-grid="' + st.id + '"]');
      if (grid) {
        grid.addEventListener('input', function (ev) {
          var field = ev.target && ev.target.dataset && ev.target.dataset.seqField;
          if (!field) return;
          st[field] = ev.target.type === 'checkbox' ? !!ev.target.checked : ev.target.value;
          mktSaveSequence();
          var card = box.querySelector('[data-seq-step-card="' + st.id + '"]');
          if (card) {
            var h3 = card.querySelector('.mkt-seq-head h3');
            var day = card.querySelector('.mkt-seq-day');
            if (field === 'title' && h3) h3.textContent = st.title;
            if (field === 'dayLabel' && day) day.textContent = st.dayLabel;
          }
          syncAllSequenceFrames();
        });
        grid.addEventListener('change', function (ev) {
          var field = ev.target && ev.target.dataset && ev.target.dataset.seqField;
          if (!field || ev.target.type !== 'checkbox') return;
          st[field] = !!ev.target.checked;
          mktSaveSequence();
          syncAllSequenceFrames();
        });
      }

      var copyBtn = box.querySelector('[data-seq-copy="' + st.id + '"]');
      if (copyBtn) copyBtn.onclick = async function () {
        var msg = box.querySelector('[data-seq-msg="' + st.id + '"]');
        try {
          await navigator.clipboard.writeText(ctx.buildEmailHtml(mktPersonalizeStep(st, mktState.clientName)));
          if (msg) { msg.style.color = '#15803D'; msg.textContent = 'HTML copié ✓'; }
        } catch (_) {
          if (msg) { msg.style.color = '#c53939'; msg.textContent = 'Copie impossible.'; }
        }
      };

      var removeBtn = box.querySelector('[data-seq-remove="' + st.id + '"]');
      if (removeBtn) removeBtn.onclick = function () {
        mktState.seqSteps = seqSteps.filter(function (x) { return x.id !== st.id; });
        mktSaveSequence();
        renderMarketing(ctx);
      };

      var loadBtn = box.querySelector('[data-seq-load="' + st.id + '"]');
      if (loadBtn) loadBtn.onclick = function () {
        var copy = mktPersonalizeStep(st, mktState.clientName);
        mktState.tab = 'send';
        mktState.tpl = st.id;
        mktState.subject = copy.subject;
        mktState.heading = copy.heading;
        mktState.body = copy.body;
        mktState.ctaLabel = copy.ctaLabel;
        mktState.ctaUrl = copy.ctaUrl;
        mktState.includeStores = !!copy.stores;
        renderMarketing(ctx);
      };

      var sendBtn = box.querySelector('[data-seq-send="' + st.id + '"]');
      if (sendBtn) sendBtn.onclick = async function () {
        var msg = box.querySelector('[data-seq-msg="' + st.id + '"]');
        if (msg) { msg.textContent = ''; msg.style.color = ''; }
        if (!mktState.clientName) { if (msg) { msg.style.color = '#c53939'; msg.textContent = 'Saisissez ou choisissez le nom du commerce en haut de la section.'; } return; }
        if (!mktState.toEmail && !mktState.clientId) { if (msg) { msg.style.color = '#c53939'; msg.textContent = 'Saisissez une adresse e-mail ou sélectionnez un commerce inscrit.'; } return; }
        var origLabel = sendBtn.textContent;
        sendBtn.disabled = true; sendBtn.textContent = 'Envoi…';
        try {
          var res = await mktSendMailItem(ctx, {
            clientId: mktState.clientId,
            clientName: mktState.clientName,
            toEmail: mktState.toEmail,
            from: mktState.from,
            templateKey: st.id,
            trackEnabled: mktState.trackEnabled,
            copy: mktPersonalizeStep(st, mktState.clientName)
          });
          if (res.tracked) {
            mktState.seqNotice = {
              color: '#15803D',
              text: 'Étape « ' + st.title + ' » envoyée avec tracking à ' + mktState.clientName + ' ✓'
            };
            await ctx.reload();
            return;
          }
          if (msg) {
            msg.style.color = res.fallback ? '#b45309' : '#15803D';
            msg.textContent = res.fallback
              ? 'Étape envoyée ✓ (sans tracking pour cet envoi : activez loyalty-track dans l’onglet Tracking).'
              : 'Étape envoyée ✓ à ' + mktState.clientName + '.';
          }
        } catch (err) {
          if (msg) { msg.style.color = '#c53939'; msg.textContent = 'Erreur : ' + (err && err.message ? err.message : 'envoi impossible'); }
        } finally {
          if (document.body.contains(sendBtn)) {
            sendBtn.disabled = false; sendBtn.textContent = origLabel;
          }
        }
      };
    });

    // Bind Tracking Tab Controls
    var refreshBtn = box.querySelector('[data-mkt-refresh]');
    if (refreshBtn) refreshBtn.onclick = async function () {
      refreshBtn.disabled = true; refreshBtn.textContent = 'Actualisation…';
      await ctx.reload();
      mktState.tab = 'tracking';
      renderMarketing(ctx);
    };
    var searchInp = box.querySelector('[data-mkt-search]');
    if (searchInp) searchInp.oninput = function () {
      mktState.q = this.value;
      renderMarketing(ctx);
      var el = box.querySelector('[data-mkt-search]');
      if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
    };
    box.querySelectorAll('[data-mkt-filter]').forEach(function (b) {
      b.onclick = function () { mktState.filter = b.dataset.mktFilter; renderMarketing(ctx); };
    });
    box.querySelectorAll('[data-mkt-view]').forEach(function (b) {
      b.onclick = function () {
        var row = logs.find(function (x) { return String(x.id) === String(b.dataset.mktView); });
        if (!row || !row.html_preview) return;
        var back = document.createElement('div'); back.className = 'ws-modal-backdrop';
        var dlg = document.createElement('div'); dlg.className = 'ws-modal';
        dlg.innerHTML = '<button type="button" class="ws-close" aria-label="Fermer">×</button><small class="ws-muted">' + e(row.client_name + ' · ' + row.to_email) + '</small><h2>' + e(row.subject) + '</h2><iframe sandbox style="width:100%;height:520px;border:1px solid #EAE6DC;border-radius:12px;background:#F8F7F2"></iframe>';
        document.body.appendChild(back); document.body.appendChild(dlg);
        dlg.querySelector('iframe').srcdoc = row.html_preview;
        function close() { back.remove(); dlg.remove(); }
        back.onclick = close; dlg.querySelector('.ws-close').onclick = close;
      };
    });
    box.querySelectorAll('[data-mkt-resend]').forEach(function (b) {
      b.onclick = function () {
        var row = logs.find(function (x) { return String(x.id) === String(b.dataset.mktResend); });
        if (!row) return;
        mktState.tab = 'send';
        mktState.clientId = row.establishment_id || '';
        mktState.clientName = row.client_name || '';
        mktState.toEmail = row.to_email || '';
        mktState.subject = row.subject || mktState.subject;
        mktState.ctaUrl = row.cta_url || mktState.ctaUrl;
        mktState.body = mktSyncGreetingName(mktState.body, mktState.clientName);
        renderMarketing(ctx);
      };
    });

    // Bind Réponses (Inbox) Tab Controls
    mktState.repNotice = null;
    var repRefreshBtn = box.querySelector('[data-rep-mkt-refresh]');
    if (repRefreshBtn) repRefreshBtn.onclick = async function () {
      repRefreshBtn.disabled = true; repRefreshBtn.textContent = 'Actualisation…';
      await ctx.reload();
      mktState.tab = 'replies';
      renderMarketing(ctx);
    };
    var repSearchInp = box.querySelector('[data-rep-mkt-search]');
    if (repSearchInp) repSearchInp.oninput = function () {
      mktState.repQ = this.value;
      renderMarketing(ctx);
      var el = box.querySelector('[data-rep-mkt-search]');
      if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
    };
    box.querySelectorAll('[data-rep-mkt-filter]').forEach(function (b) {
      b.onclick = function () { mktState.repFilter = b.dataset.repMktFilter; renderMarketing(ctx); };
    });
    var repAddBtn = box.querySelector('[data-rep-mkt-add]');
    if (repAddBtn) repAddBtn.onclick = function () { mktState.repAddOpen = !mktState.repAddOpen; renderMarketing(ctx); };
    var repAddCancel = box.querySelector('[data-rep-mkt-add-cancel]');
    if (repAddCancel) repAddCancel.onclick = function () { mktState.repAddOpen = false; renderMarketing(ctx); };
    var repAddForm = box.querySelector('[data-rep-mkt-add-form]');
    if (repAddForm) repAddForm.onsubmit = async function (ev) {
      ev.preventDefault();
      var fd = new FormData(repAddForm), msg = repAddForm.querySelector('[data-rep-mkt-add-msg]'), btn = repAddForm.querySelector('[type=submit]');
      var fromEmail = String(fd.get('from_email') || '').trim().toLowerCase();
      var matchedTrack = (state.marketingEmails || []).find(function (m) { return String(m.to_email || '').toLowerCase() === fromEmail; });
      btn.disabled = true; msg.textContent = '';
      var ins = await ctx.db.from('marketing_email_replies').insert({
        resend_email_id: 'manual_' + Date.now(),
        from_email: fromEmail,
        from_name: String(fd.get('from_name') || '').trim() || null,
        subject: String(fd.get('subject') || '').trim(),
        body_text: String(fd.get('body_text') || '').trim(),
        establishment_id: (matchedTrack && matchedTrack.establishment_id) || null,
        tracking_id: (matchedTrack && matchedTrack.id) || null,
        is_read: false,
        received_at: new Date().toISOString()
      });
      btn.disabled = false;
      if (ins.error) { msg.style.color = '#c53939'; msg.textContent = 'Erreur : ' + ins.error.message; return; }
      mktState.repAddOpen = false;
      mktState.repNotice = { color: '#15803D', text: 'Réponse enregistrée dans la boîte de réception ✓' };
      await ctx.reload();
    };
    box.querySelectorAll('[data-rep-mkt-read]').forEach(function (b) {
      b.onclick = async function () {
        var row = replies.find(function (x) { return String(x.id) === String(b.dataset.repMktRead); });
        if (!row) return;
        await ctx.db.from('marketing_email_replies').update({ is_read: !row.is_read }).eq('id', row.id);
        await ctx.reload();
      };
    });
    box.querySelectorAll('[data-rep-mkt-toggle-reply]').forEach(function (b) {
      b.onclick = function () {
        var id = String(b.dataset.repMktToggleReply);
        mktState.repOpenReplyId = mktState.repOpenReplyId === id ? '' : id;
        renderMarketing(ctx);
      };
    });
    var repCancelReply = box.querySelector('[data-rep-mkt-cancel-reply]');
    if (repCancelReply) repCancelReply.onclick = function () { mktState.repOpenReplyId = ''; renderMarketing(ctx); };
    box.querySelectorAll('[data-rep-mkt-reply-form]').forEach(function (f) {
      f.onsubmit = async function (ev) {
        ev.preventDefault();
        var id = String(f.dataset.repMktReplyForm), row = replies.find(function (x) { return String(x.id) === id; });
        if (!row) return;
        var msg = f.querySelector('[data-rep-mkt-reply-msg]'), btn = f.querySelector('[type=submit]');
        var fd = new FormData(f);
        var shop = row.establishment_id ? ((state.profiles || []).find(function (p) { return p.id === row.establishment_id; }) || null) : null;
        btn.disabled = true; btn.textContent = 'Envoi…'; msg.textContent = '';
        try {
          await mktSendMailItem(ctx, {
            clientId: row.establishment_id || '',
            clientName: (shop && shop.business_name) || row.from_name || row.from_email,
            toEmail: row.from_email,
            from: mktState.from,
            templateKey: 'reply',
            trackEnabled: mktState.trackEnabled,
            copy: {
              subject: String(fd.get('subject') || '').trim(),
              heading: 'Réponse de l’équipe Stamup',
              body: String(fd.get('body') || '').trim(),
              ctaLabel: 'Ouvrir mon espace Stamup →',
              ctaUrl: 'https://stamup.app/loyalty/',
              stores: false
            }
          });
          await ctx.db.from('marketing_email_replies').update({ is_read: true, replied_at: new Date().toISOString() }).eq('id', row.id);
          mktState.repOpenReplyId = '';
          mktState.repNotice = { color: '#15803D', text: 'Réponse envoyée à ' + row.from_email + ' ✓' };
          await ctx.reload();
        } catch (err) {
          btn.disabled = false; btn.textContent = 'Envoyer la réponse';
          msg.style.color = '#c53939'; msg.textContent = 'Erreur : ' + (err && err.message ? err.message : 'envoi impossible');
        }
      };
    });
  }

  return { features: renderFeatures, content: renderContent, reports: renderReports, seo: renderSeoWorkspace, credits: renderCredits, chat: renderSupport, watchSupport: watchSupport, marketing: renderMarketing };
})();
