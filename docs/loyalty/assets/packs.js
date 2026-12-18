// Stamup packs. The only place of the dashboards with their names, prices and content. Two other places to change with it:
// the modules opened by admin_set_client_pack() in the database, and the public price pages (/tarifs/ and /en/…/pricing/).
window.StamupPacks=(function(){
  'use strict';
  var LIST=[
    {id:'stamp',name:'Stamp',price:0,maxCustomers:100,maxWalletCampaigns:2,maxEmailsPerMonth:100,monthlyCredits:10,text:'Votre carte de fidélité, gratuite.',features:[],items:['Carte de fidélité digitale et QR code','Jusqu’à 100 clients inscrits, visites et récompenses','Carte digitale que vos clients gardent dans les portefeuilles mobiles (Apple Wallet & Google Wallet)','Geo Push (bientôt disponible) : messages à moins de 100 m (330 pieds) de votre commerce','Mise à jour automatique des points et des tampons','Notifications liées à la carte','2 campagnes Wallet par mois (selon les capacités de la plateforme)','100 e-mails gratuits par mois + e-mails de bienvenue','Kit Marketing : Kit à imprimer gratuit (A6, Ø 60 mm, 50 × 50 mm, chevalet…)','Kit physique en option payante (tampon NFC, présentoir & stickers)','Protection anti-fraude','10 crédits par mois','Application mobile iOS & Android (bientôt disponible)','Support par e-mail et par téléphone']},
    {id:'bloom',name:'Bloom',price:29.99,maxCustomers:null,maxWalletCampaigns:null,maxEmailsPerMonth:null,monthlyCredits:10,text:'Pour suivre votre réputation et travailler en équipe.',features:['google_reviews','analytics','team','support_chat'],items:['Tout le pack Stamp','Clients inscrits illimités','Notifications push : campagnes et relance automatique des clients','Avis Google & Magic Avis : note, avis, statistiques et invitations aux avis Google','Analytics : visiteurs et sources de trafic de votre site','Équipe : un accès pour chaque employé','Messagerie avec l’équipe Stamup']},
    {id:'grow',name:'Grow',price:149.99,maxCustomers:null,maxWalletCampaigns:null,maxEmailsPerMonth:null,monthlyCredits:10,text:'Pour suivre toute votre visibilité en ligne.',features:['google_reviews','analytics','team','support_chat','seo_geo','social_media','content_calendar','ads'],items:['Tout le pack Bloom','Clients inscrits illimités','Visibilité & SEO : Advanced SEO, GEO (IA), AEO & Local SEO pour booster votre présence','Social Media : résultats de vos réseaux','Content Calendar : publications à valider','Publicité : suivi de vos campagnes Google et Meta']}
  ];
  var MODULES={google_reviews:'Avis Google',analytics:'Analytics',team:'Équipe',support_chat:'Messagerie',seo_geo:'Visibilité & SEO',social_media:'Social Media',content_calendar:'Content Calendar',ads:'Publicité (Ads)'};
  // In the Android and iOS apps: the current pack only. App stores do not allow selling it there without their own payment.
  var native=!!(window.Capacitor&&window.Capacitor.isNativePlatform&&window.Capacitor.isNativePlatform());
  function get(id){return LIST.find(function(p){return p.id===id})||LIST[0]}
  function customerLimit(features){var p=get(features&&features.pack);return p.maxCustomers||null}
  function isCustomShop(shopName){return/boucherie\s+de\s+la\s+gare/i.test(String(shopName||''))}
  function effectivePrice(p,shopName){return p&&p.id==='grow'&&isCustomShop(shopName)?250:p.price}
  function formatEur(v){return v?new Intl.NumberFormat('fr-FR',{minimumFractionDigits:2}).format(v)+' €':'0 €'}
  function price(p,shopName){return formatEur(effectivePrice(p,shopName))}
  function per(p){return p.price?'HT / mois':'/ mois'}
  // First pack that includes a module: "Inclus dans le pack Bloom".
  function withModule(key){return LIST.find(function(p){return p.features.indexOf(key)>=0})||null}
  function extras(features){var own=get(features.pack).features;return Object.keys(MODULES).filter(function(k){return features[k]===true&&own.indexOf(k)<0}).map(function(k){return MODULES[k]})}
  function asked(requests){
    var r=(requests||[]).find(function(x){return/^Passer au pack /.test(x.title)&&['pending','in_progress','in_review'].indexOf(x.status)>=0});
    return r?LIST.find(function(p){return r.title==='Passer au pack '+p.name})||null:null;
  }

  // ---------- Page "Mon pack" (#pack) ----------
  var COMPARE_GROUPS=[
    {title:'Tarifs & capacité',rows:[
      {label:'Clients inscrits',desc:'Inscrivez jusqu’à 100 clients gratuitement sur le pack Stamp. Passez à Bloom ou Grow à tout moment pour inscrire des clients sans limite.',stamp:'Jusqu’à 100',bloom:'Illimités',grow:'Illimités'},
      {label:'Établissements et cartes inclus',desc:'Chaque pack comprend 1 établissement et 1 carte de fidélité digitale. Besoin de plus ? Ajoutez tout établissement ou carte supplémentaire.',stamp:'1 + 1 inclus',bloom:'1 + 1 inclus',grow:'1 + 1 inclus',sub:native?'':'Supplémentaire : 17 €/mois'}
    ]},
    {title:'Fidélité & Geo Push',rows:[
      {label:'Portefeuilles mobiles (Apple Wallet & Google Wallet)',desc:'Vos clients gardent leur carte dans Apple Wallet, Google Wallet ou dans le navigateur (utilisation sans Wallet incluse).',stamp:true,bloom:true,grow:true},
      {label:'Geo Push (100 m / 330 pieds)',desc:'Rappel automatique sur l’écran verrouillé lorsque vos clients passent à moins de 100 mètres (330 pieds) de votre point de vente.',stamp:'Bientôt',bloom:'Bientôt',grow:'Bientôt'},
      {label:'Mise à jour automatique des points et tampons',desc:'Chaque visite validée actualise instantanément les tampons et récompenses sur la carte client et Wallet.',stamp:true,bloom:true,grow:true},
      {label:'Campagnes Wallet',desc:'Diffusez des offres directement sur les cartes Wallet enregistrées (2 campagnes/mois sur Stamp, illimitées sur Bloom et Grow).',stamp:'2 / mois*',bloom:true,grow:true},
      {label:'Notifications push (campagnes & relance auto)',desc:'Envoyez des campagnes push ciblées par segment et activez la relance automatique des clients inactifs dans Bloom et Grow.',stamp:false,bloom:true,grow:true},
      {label:'Protection anti-fraude',desc:'Doublons bloqués, alertes de scans rapides et vérification optionnelle de la position autour du commerce.',stamp:true,bloom:true,grow:true}
    ]},
    {title:'Kit Marketing',rows:[
      {label:'Kit à imprimer gratuit',desc:'Générez vos PDF prêts à imprimer (affiche A6, sticker rond Ø 60 mm, sticker 50 × 50 mm, chevalet, CMYK imprimeur avec fonds perdus et CutContour).',stamp:true,bloom:true,grow:true},
      {label:'Kit physique (NFC & présentoirs)',desc:'Coffret physique en option : tampon NFC Stamup, présentoir A6 imprimé, stickers vitrine et carte de bienvenue.',stamp:'Option',bloom:'Option',grow:'Option'}
    ]},
    {title:'E-mails & Crédits',rows:[
      {label:'E-mails gratuits par mois',desc:'100 e-mails promotionnels gratuits par mois sur Stamp et illimités sur Bloom et Grow, envoyés aux clients abonnés.',stamp:'100 / mois',bloom:true,grow:true},
      {label:'E-mails de bienvenue automatiques',desc:'Un e-mail de bienvenue aux couleurs de votre commerce est envoyé automatiquement dès l’inscription de chaque client.',stamp:true,bloom:true,grow:true},
      {label:'10 crédits chaque mois',desc:'Confiez vos demandes de design, modifications de carte ou d’affiches à l’équipe Stamup.',stamp:true,bloom:true,grow:true}
    ]},
    {title:'Avis Google, Analytics & Équipe',rows:[
      {label:'Avis Google & Magic Avis',desc:'Consultez votre fiche Google, répondez aux avis et invitez vos clients satisfaits grâce à un lien direct vers vos avis Google.',stamp:false,bloom:true,grow:true},
      {label:'Analytics',desc:'Suivez les visiteurs, pages vues et sources de trafic de votre site semaine, mois et année.',stamp:false,bloom:true,grow:true},
      {label:'Équipe',desc:'Ajoutez des comptes collaborateurs pour la caisse ou la gestion de votre programme.',stamp:false,bloom:true,grow:true},
      {label:'Messagerie',desc:'Échangez directement avec l’équipe Stamup depuis votre tableau de bord.',stamp:false,bloom:true,grow:true}
    ]},
    {title:'Visibilité en ligne & Publicité',rows:[
      {label:'Visibilité & SEO',desc:'Un seul service pour booster la visibilité de votre commerce grâce à 4 piliers suivis chaque mois : Advanced SEO (positions & technique), GEO (recommandations dans les IA : ChatGPT, Gemini, Perplexity), AEO (réponses directes & données structurées) et Local SEO (Google Maps & Pack Local).',stamp:false,bloom:false,grow:true},
      {label:'Social Media & Content Calendar',desc:'Validez vos futures publications préparées par Stamup et suivez vos résultats sociaux.',stamp:false,bloom:false,grow:true},
      {label:'Publicité (Ads)',desc:'Consultez les résultats de vos campagnes Google Ads et Meta Ads.',stamp:false,bloom:false,grow:true}
    ]}
  ];
  var yearlyBilling=false;
  function displayPrice(p,shopName){var base=effectivePrice(p,shopName);if(!base)return'0 €';var v=yearlyBilling?Math.round((base*0.8)*100)/100:base;return formatEur(v)}
  function cellHtml(val,sub,esc){
    if(val===true)return'<span class="pack-tick" role="img" aria-label="Inclus"></span>';
    if(val===false)return'<span class="pack-cross" role="img" aria-label="Non inclus"></span>';
    return esc(val)+(sub?'<small>'+esc(sub)+'</small>':'');
  }
  function cellText(val){return val===true?'Inclus ✓':val===false?'Non inclus ✕':String(val)}
  function render(ctx){
    var f=ctx.state.features||{},shopName=(ctx.state.profile&&ctx.state.profile.business_name)||'',customShop=isCustomShop(shopName),now=get(f.pack),wanted=asked(ctx.state.creditRequests),more=extras(f),rank=LIST.indexOf(now),esc=ctx.esc,limit=customerLimit(f),hasCount=Array.isArray(ctx.state.members),count=hasCount?ctx.state.members.length:null;
    var quotaNotice='';
    if(hasCount&&limit){
      quotaNotice=count>=limit
        ?'<div class="notice error" role="status"><strong>Limite atteinte ('+count+' / '+limit+' clients inscrits).</strong> Le pack Stamp permet jusqu’à '+limit+' clients inscrits.'+(native?'':' Passez au pack Bloom ou Grow pour inscrire des clients sans limite.')+'</div>'
        :count>=Math.floor(limit*0.8)
          ?'<div class="notice" role="status"><strong>'+count+' / '+limit+' clients inscrits utilisés sur votre pack Stamp.</strong> Il vous reste '+(limit-count)+' place'+((limit-count)>1?'s':'')+'.'+(native?'':' Passez à Bloom ou Grow avant d’atteindre la limite.')+'</div>'
          :'<div class="notice" role="status"><strong>'+count+' / '+limit+' clients inscrits</strong> utilisés sur votre pack Stamp.</div>';
    }else if(hasCount&&!limit){
      quotaNotice='<div class="notice" role="status"><strong>Clients inscrits illimités</strong> ('+count+' client'+(count>1?'s':'')+' inscrit'+(count>1?'s':'')+' avec le pack '+now.name+').</div>';
    }
    function card(p){
      var current=p===now,request=p===wanted,up=LIST.indexOf(p)>rank,base=effectivePrice(p,shopName),reduced=base<p.price;
      var listDisp=yearlyBilling?formatEur(Math.round((p.price*0.8)*100)/100):formatEur(p.price);
      var extra='<div class="pack-extra"><span class="pack-extra-icon" aria-hidden="true"><svg class="i" viewBox="0 0 24 24"><rect width="20" height="14" x="2" y="5" rx="2"/><path d="M2 10h20"/></svg></span><div><strong>Comprend 1 établissement et 1 carte de fidélité</strong>'+(native?'':'<p>Besoin de plus ? Ajoutez tout établissement ou carte supplémentaire pour seulement <em>17 €/mois</em>.</p>')+'</div></div>';
      return'<article class="panel pack-card'+(current?' is-current':'')+'"><div class="pack-top"><h2>'+p.name+'</h2>'+(current?'<span class="badge active">Votre pack</span>':request?'<span class="badge pending">Demande envoyée</span>':reduced?'<span class="badge active">Tarif partenaire</span>':'')+'</div><p class="pack-text">'+p.text+'</p>'+
        (native?'':'<p class="pack-price">'+(reduced?'<s style="color:#8E897D;font-size:15px;font-weight:600;margin-right:6px">'+listDisp+'</s> ':'')+'<strong>'+displayPrice(p,shopName)+'</strong> '+(p.price?(customShop?'/ mois':per(p)):'/ mois')+(reduced?' <small style="font-size:12px;font-weight:700;color:#15803D">(Tarif spécial)</small>':'')+(yearlyBilling&&p.price?' <small style="font-size:12px;font-weight:700;color:#8A6200">(−20 % annuel)</small>':'')+'</p>')+
        '<ul class="pack-items">'+p.items.map(function(x){return'<li>'+ctx.icon('check')+'<span>'+x+'</span></li>'}).join('')+'</ul>'+
        extra+
        (current||native?'':'<button class="'+(up&&!request?'lp-primary':'lp-secondary')+'" type="button" data-pack="'+p.id+'"'+(request||ctx.adminView?' disabled':'')+'>'+(request?'Demande en cours':up?'Choisir '+p.name:'Revenir à '+p.name)+'</button>')+'</article>';
    }
    var billingHtml=native?'':'<div class="pack-billing" role="group" aria-label="Fréquence de facturation"><div class="pack-toggle"><button type="button" data-pack-billing="monthly" aria-pressed="'+(!yearlyBilling)+'">Paiement mensuel</button><button type="button" data-pack-billing="yearly" aria-pressed="'+yearlyBilling+'">Paiement annuel</button></div><span class="pack-save-pill'+(yearlyBilling?' is-active':'')+'">Économisez jusqu’à 20 % à l’année</span></div>';
    var rowsHtml=COMPARE_GROUPS.map(function(g,gi){
      return'<tr><th scope="colgroup" colspan="4">'+esc(g.title)+'</th></tr>'+g.rows.map(function(row,ri){
        return'<tr><th scope="row"><button type="button" class="pack-feat-btn" data-pack-feat="'+gi+':'+ri+'"><span class="pack-feat-label">'+esc(row.label)+'</span><span class="pack-info-ico" aria-hidden="true">i</span></button></th><td>'+cellHtml(row.stamp,row.sub,esc)+'</td><td>'+cellHtml(row.bloom,row.sub,esc)+'</td><td>'+cellHtml(row.grow,row.sub,esc)+'</td></tr>';
      }).join('');
    }).join('');
    var compareHtml='<section class="panel pack-compare"><h2>Comparer les packs</h2><p>Cliquez sur une fonctionnalité pour voir le détail complet.</p><div class="pack-table-wrap"><table class="pack-table"><colgroup><col class="pack-col-feat"><col><col><col></colgroup><thead><tr><th>Fonctionnalité</th>'+LIST.map(function(p){return'<th><span class="pack-th-name">'+p.name+'</span>'+(native?'':'<span class="pack-th-price">'+displayPrice(p,shopName)+(p.price?(customShop?' / mois':' HT / mois'):' / mois')+'</span>')+'</th>'}).join('')+'</tr></thead><tbody>'+rowsHtml+'</tbody></table></div></section>';
    ctx.box.innerHTML=ctx.head('','Mon pack',native?'Ce que comprend votre espace Stamup.':'Changez de pack quand vous en avez besoin.')+
      (wanted&&!native?'<div class="notice" role="status">Votre demande pour le pack <strong>'+wanted.name+'</strong> est envoyée. L’équipe Stamup vous contacte avant toute facturation. Votre pack actuel ne change pas d’ici là.</div>':'')+
      quotaNotice+billingHtml+
      '<div class="pack-grid'+(native?' is-single':'')+'">'+(native?[now]:LIST).map(card).join('')+'</div>'+
      compareHtml+
      (more.length?'<p class="pack-note">Également actif dans votre espace : <strong>'+more.map(esc).join(', ')+'</strong>.</p>':'')+
      (native?'':'<p class="pack-note">'+(customShop?'':'Prix hors taxes. ')+'Le budget de vos publicités n’est pas compris. Aucun paiement n’est demandé ici : votre demande est gratuite, et rien n’est facturé sans votre accord.</p>')+
      (ctx.adminView&&!native?'<p class="pack-note">Vous consultez l’espace de ce client. Changez son pack depuis Client features.</p>':'')+'<p class="lp-message" role="alert"></p>';
    ctx.box.querySelectorAll('[data-pack-billing]').forEach(function(b){b.onclick=function(){yearlyBilling=b.dataset.packBilling==='yearly';render(ctx)}});
    ctx.box.querySelectorAll('[data-pack-feat]').forEach(function(b){b.onclick=function(){
      if(typeof document==='undefined'||!document.createElement)return;
      var parts=b.dataset.packFeat.split(':'),g=COMPARE_GROUPS[Number(parts[0])],row=g&&g.rows[Number(parts[1])];if(!row)return;
      var old=document.querySelector('dialog.pack-modal');if(old)old.remove();
      var d=document.createElement('dialog');d.className='pack-modal';
      d.innerHTML='<div class="pack-modal-box"><div class="pack-modal-head"><div><span class="badge active">'+esc(g.title)+'</span><h3>'+esc(row.label)+'</h3></div><button type="button" class="pack-modal-close" aria-label="Fermer">×</button></div><p style="margin:0;color:var(--text-2);font-size:14px;line-height:1.55">'+esc(row.desc)+'</p><div class="pack-modal-packs"><div><small>Stamp</small><strong>'+esc(cellText(row.stamp))+'</strong></div><div><small>Bloom</small><strong>'+esc(cellText(row.bloom))+'</strong></div><div><small>Grow</small><strong>'+esc(cellText(row.grow))+'</strong></div></div></div>';
      document.body.appendChild(d);
      d.querySelector('.pack-modal-close').onclick=function(){d.close()};
      d.addEventListener('click',function(ev){if(ev.target===d)d.close()});
      if(typeof d.showModal==='function')d.showModal();else d.setAttribute('open','');
    }});
    ctx.box.querySelectorAll('[data-pack]').forEach(function(b){b.onclick=async function(){
      var p=get(b.dataset.pack);
      if(LIST.indexOf(p)<rank&&!confirm('Demander à revenir au pack '+p.name+' ?'+(p.maxCustomers?'\n\nLe pack '+p.name+' est limité à '+p.maxCustomers+' clients inscrits.':'')+'\n\nLes modules qui ne sont pas compris dans ce pack seront désactivés après validation par Stamup.'))return;
      ctx.box.querySelectorAll('[data-pack]').forEach(function(x){x.disabled=true});b.classList.add('is-loading');b.textContent='Envoi…';
      var r=await ctx.db.rpc('client_request_pack',{p_pack:p.id});
      if(r.error){render(ctx);ctx.box.querySelector('.lp-message').textContent='Votre demande n’a pas été envoyée. Réessayez, ou écrivez à contact@sbmarketing.fr.';return}
      await ctx.reload();ctx.toast('Demande envoyée à Stamup');
    }});
  }
  // Small panel of the overview.
  function summary(features,count){
    var p=get(features&&features.pack),limit=p.maxCustomers,usage='';
    if(count!=null&&limit){
      var pct=Math.min(100,Math.round(Number(count)/limit*100)),full=Number(count)>=limit;
      usage='<div class="pack-quota'+(full?' is-full':'')+'"><div class="pack-quota-row"><span>Clients inscrits</span><b>'+new Intl.NumberFormat('fr-FR').format(count)+' / '+limit+'</b></div><div class="pack-meter" aria-hidden="true"><i style="width:'+pct+'%"></i></div></div>';
    }else if(!limit){
      usage='<p class="pack-quota-unlim">Clients inscrits <strong>illimités</strong></p>';
    }
    return'<section class="panel"><div class="panel-head"><div><h2>Votre pack</h2><p>'+p.text+'</p></div><span class="badge active">'+p.name+'</span></div>'+usage+'<a class="lp-secondary ov-edit" href="#pack">'+(native||p===LIST[LIST.length-1]?'Voir mon pack':'Voir les packs')+'</a></section>';
  }
  // Instead of a module that the pack does not include.
  function offer(key){
    var p=withModule(key);if(native||!p)return'';
    return'<section class="panel locked-page"><h2>Inclus dans le pack '+p.name+'</h2><p>'+MODULES[key]+' fait partie du pack '+p.name+' : '+price(p)+' '+per(p)+'. Demandez-le en un clic ; rien n’est facturé sans votre accord.</p><div class="google-actions"><a class="lp-primary" href="#pack">Voir les packs</a></div></section>';
  }

  // ---------- Super Admin ----------
  function select(client,features,label){return'<select data-client-pack aria-label="Pack de '+label+'">'+LIST.map(function(p){return'<option value="'+p.id+'"'+(p===get(features.pack)?' selected':'')+'>'+p.name+'</option>'}).join('')+'</select>'}
  async function assign(db,client,id,features,shop){
    var p=get(id),lost=Object.keys(MODULES).filter(function(k){return features[k]===true&&p.features.indexOf(k)<0}).map(function(k){return MODULES[k]}),added=p.features.filter(function(k){return features[k]!==true}).map(function(k){return MODULES[k]});
    var quota=p.maxCustomers?'Clients inscrits : jusqu’à '+p.maxCustomers+'\n':'Clients inscrits : illimités\n';
    if(!confirm('Donner le pack '+p.name+' ('+price(p,shop)+' '+per(p)+') à '+shop+' ?\n\n'+quota+(added.length?'Activé : '+added.join(', ')+'\n':'')+(lost.length?'Désactivé : '+lost.join(', ')+'\n':'')+'\nLe client est prévenu dans son espace. Stamup ne prélève rien automatiquement : pensez à la facture.'))return null;
    var r=await db.rpc('admin_set_client_pack',{p_client_id:client,p_pack:id});if(r.error)throw r.error;
    return Array.isArray(r.data)?r.data[0]:r.data;
  }
  return{LIST:LIST,native:native,get:get,customerLimit:customerLimit,price:price,effectivePrice:effectivePrice,isCustomShop:isCustomShop,withModule:withModule,render:render,summary:summary,offer:offer,select:select,assign:assign};
})();
