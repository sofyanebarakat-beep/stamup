// Stamup packs. The only place of the dashboards with their names, prices and content. Two other places to change with it:
// the modules opened by admin_set_client_pack() in the database, and the public price pages (/tarifs/ and /en/…/pricing/).
window.StamupPacks=(function(){
  'use strict';
  var LIST=[
    {id:'stamp',name:'Stamp',price:0,maxCustomers:100,maxWalletCampaigns:2,maxEmailsPerMonth:100,monthlyCredits:10,text:'Votre carte de fidélité, gratuite.',features:[],items:['Carte de fidélité digitale et QR code','Jusqu’à 100 clients inscrits, visites et récompenses','Carte digitale que vos clients gardent dans les portefeuilles mobiles (Apple Wallet & Google Wallet)','Geo Push (bientôt disponible) : messages à moins de 100 m (330 pieds) de votre commerce','Mise à jour automatique des points et des tampons','Notifications liées à la carte','2 campagnes Wallet par mois (selon les capacités de la plateforme)','100 e-mails gratuits par mois + e-mails de bienvenue','Kit Marketing : Kit à imprimer gratuit (A6, Ø 60 mm, 50 × 50 mm, chevalet…)','Kit physique en option payante (tampon NFC, présentoir & stickers)','Protection anti-fraude','10 crédits par mois','Application mobile iOS & Android (bientôt disponible)','Support par e-mail et par téléphone']},
    {id:'bloom',name:'Bloom',price:29.99,maxCustomers:null,maxWalletCampaigns:null,maxEmailsPerMonth:null,monthlyCredits:10,text:'Pour suivre votre réputation et travailler en équipe.',features:['google_reviews','analytics','team','support_chat'],items:['Tout le pack Stamp','Clients inscrits illimités','Notifications push : campagnes et relance automatique des clients','Avis Google & Magic Avis : note, avis, statistiques et invitations aux avis Google','Analytics : visiteurs et sources de trafic de votre site','Équipe : un accès pour chaque employé','Messagerie avec l’équipe Stamup']},
    {id:'grow',name:'Grow',price:149.99,maxCustomers:null,maxWalletCampaigns:null,maxEmailsPerMonth:null,monthlyCredits:10,text:'Pour suivre toute votre visibilité en ligne.',features:['google_reviews','analytics','team','support_chat','seo_geo','social_media','content_calendar','ads'],items:['Tout le pack Bloom','Clients inscrits illimités','SEO / GEO : suivi de votre visibilité locale','Social Media : résultats de vos réseaux','Content Calendar : publications à valider','Publicité : suivi de vos campagnes Google et Meta']}
  ];
  var MODULES={google_reviews:'Avis Google',analytics:'Analytics',team:'Équipe',support_chat:'Messagerie',seo_geo:'SEO / GEO',social_media:'Social Media',content_calendar:'Content Calendar',ads:'Publicité (Ads)'};
  // In the Android and iOS apps: the current pack only. App stores do not allow selling it there without their own payment.
  var native=!!(window.Capacitor&&window.Capacitor.isNativePlatform&&window.Capacitor.isNativePlatform());
  function get(id){return LIST.find(function(p){return p.id===id})||LIST[0]}
  function customerLimit(features){var p=get(features&&features.pack);return p.maxCustomers||null}
  function price(p){return p.price?new Intl.NumberFormat('fr-FR',{minimumFractionDigits:2}).format(p.price)+' €':'0 €'}
  function per(p){return p.price?'HT / mois':'/ mois'}
  // First pack that includes a module: "Inclus dans le pack Bloom".
  function withModule(key){return LIST.find(function(p){return p.features.indexOf(key)>=0})||null}
  function extras(features){var own=get(features.pack).features;return Object.keys(MODULES).filter(function(k){return features[k]===true&&own.indexOf(k)<0}).map(function(k){return MODULES[k]})}
  function asked(requests){
    var r=(requests||[]).find(function(x){return/^Passer au pack /.test(x.title)&&['pending','in_progress','in_review'].indexOf(x.status)>=0});
    return r?LIST.find(function(p){return r.title==='Passer au pack '+p.name})||null:null;
  }

  // ---------- Page "Mon pack" (#pack) ----------
  function render(ctx){
    var f=ctx.state.features||{},now=get(f.pack),wanted=asked(ctx.state.creditRequests),more=extras(f),rank=LIST.indexOf(now),esc=ctx.esc,limit=customerLimit(f),hasCount=Array.isArray(ctx.state.members),count=hasCount?ctx.state.members.length:null;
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
      var current=p===now,request=p===wanted,up=LIST.indexOf(p)>rank;
      var extra='<div class="pack-extra"><span class="pack-extra-icon" aria-hidden="true"><svg class="i" viewBox="0 0 24 24"><rect width="20" height="14" x="2" y="5" rx="2"/><path d="M2 10h20"/></svg></span><div><strong>Comprend 1 établissement et 1 carte de fidélité</strong>'+(native?'':'<p>Besoin de plus ? Ajoutez tout établissement ou carte supplémentaire pour seulement <em>17 €/mois</em>.</p>')+'</div></div>';
      return'<article class="panel pack-card'+(current?' is-current':'')+'"><div class="pack-top"><h2>'+p.name+'</h2>'+(current?'<span class="badge active">Votre pack</span>':request?'<span class="badge pending">Demande envoyée</span>':'')+'</div><p class="pack-text">'+p.text+'</p>'+
        (native?'':'<p class="pack-price"><strong>'+price(p)+'</strong> '+per(p)+'</p>')+
        '<ul class="pack-items">'+p.items.map(function(x){return'<li>'+ctx.icon('check')+'<span>'+x+'</span></li>'}).join('')+'</ul>'+
        extra+
        (current||native?'':'<button class="'+(up&&!request?'lp-primary':'lp-secondary')+'" type="button" data-pack="'+p.id+'"'+(request||ctx.adminView?' disabled':'')+'>'+(request?'Demande en cours':up?'Choisir '+p.name:'Revenir à '+p.name)+'</button>')+'</article>';
    }
    ctx.box.innerHTML=ctx.head('','Mon pack',native?'Ce que comprend votre espace Stamup.':'Changez de pack quand vous en avez besoin.')+
      (wanted&&!native?'<div class="notice" role="status">Votre demande pour le pack <strong>'+wanted.name+'</strong> est envoyée. L’équipe Stamup vous contacte avant toute facturation. Votre pack actuel ne change pas d’ici là.</div>':'')+
      quotaNotice+
      '<div class="pack-grid'+(native?' is-single':'')+'">'+(native?[now]:LIST).map(card).join('')+'</div>'+
      (more.length?'<p class="pack-note">Également actif dans votre espace : <strong>'+more.map(esc).join(', ')+'</strong>.</p>':'')+
      (native?'':'<p class="pack-note">Prix hors taxes. Le budget de vos publicités n’est pas compris. Aucun paiement n’est demandé ici : votre demande est gratuite, et rien n’est facturé sans votre accord.</p>')+
      (ctx.adminView&&!native?'<p class="pack-note">Vous consultez l’espace de ce client. Changez son pack depuis Client features.</p>':'')+'<p class="lp-message" role="alert"></p>';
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
    if(!confirm('Donner le pack '+p.name+' ('+price(p)+' '+per(p)+') à '+shop+' ?\n\n'+quota+(added.length?'Activé : '+added.join(', ')+'\n':'')+(lost.length?'Désactivé : '+lost.join(', ')+'\n':'')+'\nLe client est prévenu dans son espace. Stamup ne prélève rien automatiquement : pensez à la facture.'))return null;
    var r=await db.rpc('admin_set_client_pack',{p_client_id:client,p_pack:id});if(r.error)throw r.error;
    return Array.isArray(r.data)?r.data[0]:r.data;
  }
  return{LIST:LIST,native:native,get:get,customerLimit:customerLimit,price:price,withModule:withModule,render:render,summary:summary,offer:offer,select:select,assign:assign};
})();
