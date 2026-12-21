(function(){'use strict';var cfg=window.SB_SUPABASE,box=document.querySelector('[data-content]'),db=cfg&&window.supabase.createClient(cfg.url,cfg.key),state={profiles:[],programs:[],versions:[],members:[],visits:[],rewards:[],leads:[],designs:[],devices:[],broadcasts:[],features:[],content:[],seo:[],social:[],analytics:[],creditBalances:[],creditRequests:[],googleReviews:[],ads:[],chatMessages:[],marketingEmails:[],marketingEmailsError:'',marketingReplies:[],marketingRepliesError:'',seoPlans:[],seoTasks:[],seoTaskLogs:[],seoTasksError:''},names={overview:'Vue d’ensemble',leads:'Demandes d’accès',designs:'Cartes à préparer',businesses:'Commerces',create:'Créer un accès',activity:'Suivi des scans',push:'Notifications push',email:'Envoyer un e-mail',marketing:'Marketing Commerce',features:'Client features',content:'Content Calendar',reports:'Analytics, Social & Ads',seo:'Visibilité & SEO',credits:'Credits & Demandes',chat:'Support en ligne'};
function e(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}function n(v){return new Intl.NumberFormat('fr-FR').format(Number(v)||0)}function d(v){return v?new Intl.DateTimeFormat('fr-FR',{dateStyle:'medium',timeStyle:'short'}).format(new Date(v)):'—'}function head(k,t,s,a){return'<header class="view-head"><div><small>'+k+'</small><h1>'+t+'</h1><p>'+s+'</p></div>'+(a||'')+'</header>'}function stat(l,v,h){return'<article class="stat-card"><small>'+l+'</small><strong>'+n(v)+'</strong><span>'+h+'</span></article>'}function badge(v){return'<span class="badge '+e(v)+'">'+e(({active:'Active',not_activated:'À configurer',configuring:'À activer',no_offer:'À configurer',suspended:'Suspendue',approved:'Validée',pending:'En attente',rejected:'Refusée',repeat:'Déjà compté ce jour',limit:'Limite atteinte',far:'Trop loin',cards:'Trop de cartes',available:'Disponible',redeemed:'Utilisée',submitted:'Nouvelle demande',in_progress:'En préparation',ready:'Publiée',changes_requested:'Modifications demandées'}[v]||v||'—'))+'</span>'}
async function load(quiet){quiet=quiet===true;var s=(await db.auth.getSession()).data.session;if(!s)return location.replace('/loyalty/');var role=await db.rpc('is_platform_admin');if(role.error||role.data!==true){var email=s.user&&s.user.email||'compte inconnu';box.innerHTML='<section class="panel admin-access-error"><span>Accès administrateur</span><h1>'+(role.error?'Vérification impossible':'Ce compte n’est pas super administrateur')+'</h1><p>Vous êtes connecté avec <strong>'+e(email)+'</strong>.</p><p>'+(role.error?'La fonction d’autorisation de la base doit être mise à jour. Détail : '+e(role.error.message):'Utilisez le compte administrateur Stamup pour ouvrir cet espace.')+'</p><button class="lp-primary" data-switch-admin>Changer de compte</button></section>';box.querySelector('[data-switch-admin]').onclick=async function(){await db.auth.signOut();location.replace('/loyalty/')};return}var r=await Promise.all([db.from('butcher_profiles').select('*').order('created_at',{ascending:false}),db.from('loyalty_programs').select('*'),db.from('loyalty_memberships').select('*').eq('is_test',false).order('enrolled_at',{ascending:false}).limit(1000),db.from('loyalty_visits').select('*').eq('is_test',false).order('requested_at',{ascending:false}).limit(1000),db.from('loyalty_rewards').select('*').eq('is_test',false).order('unlocked_at',{ascending:false}).limit(1000),db.from('loyalty_access_leads').select('*').order('created_at',{ascending:false}).limit(1000),db.from('loyalty_card_design_requests').select('*').order('submitted_at',{ascending:false}),db.from('loyalty_program_versions').select('*').order('version_number',{ascending:false}),db.from('loyalty_audit_logs').select('id,establishment_id,entity_reference,event_type,metadata,created_at').in('event_type',['duplicate_scan_blocked','scan_limit_reached','scan_too_far','card_limit_reached']).order('created_at',{ascending:false}).limit(1000),db.from('loyalty_merchant_devices').select('id,establishment_id,platform,enabled,updated_at').eq('enabled',true),db.from('loyalty_merchant_broadcasts').select('*').order('created_at',{ascending:false}).limit(100),db.from('client_feature_access').select('*'),db.from('content_calendar_items').select('*,content_calendar_media(*),content_calendar_feedback(*)').order('scheduled_at',{ascending:true}),db.from('seo_geo_metrics').select('*'),db.from('social_media_metrics').select('*'),db.from('client_analytics_entries').select('*').order('entry_date',{ascending:false}).limit(500),db.from('client_credit_balances').select('*'),db.from('client_credit_requests').select('*').order('created_at',{ascending:false}).limit(300),db.from('client_google_reviews_metrics').select('*').order('report_month',{ascending:false}),db.from('client_ads_entries').select('*').order('entry_date',{ascending:false}).limit(500),db.from('client_support_messages').select('*').order('created_at',{ascending:false}).limit(1000),db.from('marketing_email_tracking').select('*').order('sent_at',{ascending:false}).limit(300),db.from('seo_monthly_plans').select('*').order('report_month',{ascending:false}),db.from('seo_monthly_tasks').select('*').order('report_month',{ascending:false}).order('created_at',{ascending:false}).limit(1000),db.from('seo_task_activity_log').select('*').order('created_at',{ascending:false}).limit(200),db.from('marketing_email_replies').select('*').order('received_at',{ascending:false}).limit(300)]);
// Optional tables must not block the whole Super Admin page.
state.designsError=r[6].error?r[6].error.message:'';state.marketingEmailsError=r[21]&&r[21].error?r[21].error.message:'';state.seoTasksError=r[23]&&r[23].error?r[23].error.message:'';state.marketingRepliesError=r[25]&&r[25].error?r[25].error.message:'';for(var i=0;i<r.length;i++)if(r[i].error&&i!==6&&i<9)throw r[i].error;state.profiles=r[0].data||[];state.programs=r[1].data||[];state.members=r[2].data||[];state.visits=r[3].data||[];state.rewards=r[4].data||[];state.leads=r[5].data||[];state.designs=r[6].data||[];state.versions=r[7].data||[];state.repeats=r[8].data||[];state.devices=r[9]&&!r[9].error?r[9].data||[]:[];state.broadcasts=r[10]&&!r[10].error?r[10].data||[]:[];state.features=r[11]&&!r[11].error?r[11].data||[]:[];state.content=r[12]&&!r[12].error?r[12].data||[]:[];state.seo=r[13]&&!r[13].error?r[13].data||[]:[];state.social=r[14]&&!r[14].error?r[14].data||[]:[];state.analytics=r[15]&&!r[15].error?r[15].data||[]:[];state.creditBalances=r[16]&&!r[16].error?r[16].data||[]:[];state.creditRequests=r[17]&&!r[17].error?r[17].data||[]:[];state.googleReviews=r[18]&&!r[18].error?r[18].data||[]:[];state.ads=r[19]&&!r[19].error?r[19].data||[]:[];state.chatMessages=r[20]&&!r[20].error?(r[20].data||[]).reverse():[];state.marketingEmails=r[21]&&!r[21].error?r[21].data||[]:[];state.seoPlans=r[22]&&!r[22].error?r[22].data||[]:[];state.seoTasks=r[23]&&!r[23].error?r[23].data||[]:[];state.seoTaskLogs=r[24]&&!r[24].error?r[24].data||[]:[];state.marketingReplies=r[25]&&!r[25].error?r[25].data||[]:[];
if(!quiet&&state.profiles.length){var missingCr=state.profiles.filter(function(p){var row=state.features.find(function(f){return f.client_id===p.id});return !row||row.credits!==true});if(missingCr.length){var nowIso=new Date().toISOString();var syncRows=missingCr.map(function(p){var cur=state.features.find(function(f){return f.client_id===p.id})||{loyalty:true};return Object.assign({},cur,{client_id:p.id,credits:true,updated_by:s.user.id,updated_at:nowIso})});db.from('client_feature_access').upsert(syncRows,{onConflict:'client_id'}).then(function(sr){if(!sr.error){syncRows.forEach(function(row){var ix=state.features.findIndex(function(x){return x.client_id===row.client_id});if(ix>=0)state.features[ix]=row;else state.features.push(row)})}})}}
await activateReadyCards();
window.LoyaltyLive.announce(scans().map(function(x){return{id:x.id,text:fullName(x.member)+' · '+((shopOf(x.shop)||{}).business_name||'Commerce')+' : '+({approved:'visite comptée',pending:'visite à valider',repeat:'visite du jour déjà comptée',limit:'limite de scans du jour atteinte',far:'scan trop loin du commerce',cards:'trop de cartes avec le même téléphone'}[x.status]||'scan')}}));
if(!watching){watching=true;window.StamupAdminWorkspace.watchSupport(wsCtx,cardCount);window.LoyaltyLive.watch(db,function(){return load(true)})}
// In the background, only the pages without a form are redrawn.
if(!quiet)return render();
cardCount();if(/^#?(overview|designs|activity)?$/.test(location.hash)&&!(document.activeElement&&document.activeElement.matches('[data-content] select')))render(true)}
var watching=false,scanFilter={q:'',shop:'',watch:''};
function cardCount(){var w=waiting().length;document.querySelectorAll('[data-card-count],[data-card-count-top]').forEach(function(c){c.textContent=w;c.hidden=!w});var cr=(state.creditRequests||[]).filter(function(x){return x.status==='pending'}).length;document.querySelectorAll('[data-admin-credits-count]').forEach(function(c){c.textContent=cr;c.hidden=!cr});var uc=(state.chatMessages||[]).filter(function(x){return x.sender_role==='client'&&!x.read_by_admin}).length;document.querySelectorAll('[data-admin-chat-count]').forEach(function(c){c.textContent=uc;c.hidden=!uc})}
function overview(){var active=state.programs.filter(function(x){return x.status==='active'}).length,newLeads=state.leads.filter(function(x){return x.status==='new'}).length;box.innerHTML=head('SUPER ADMIN','Pilotez la fidélité digitale','Les demandes restent fermées jusqu’à ce que vous décidiez de créer leur accès.','<button class="lp-primary green" data-leads>Voir les demandes</button>')+'<section class="stats-grid">'+stat('Nouvelles demandes',newLeads,'À contacter')+stat('Commerces',state.profiles.length,'Espaces ouverts')+stat('Cartes à préparer',waiting().length,'Demandées par les commerces')+stat('Programmes actifs',active,'Cartes en circulation')+'</section>'+businessList(state.profiles.slice(0,6));box.querySelector('[data-leads]').onclick=function(){location.hash='leads'}}
function offerOf(pr){return pr&&state.versions.find(function(v){return v.program_id===pr.id})}
// Protections against abuse, saved together for each shop.
function pick(name,label,list,value){return'<label class="lp-field"><span>'+label+'</span><select name="'+name+'">'+list.map(function(o){return'<option value="'+o[0]+'"'+(o[0]===value?' selected':'')+'>'+o[1]+'</option>'}).join('')+'</select></label>'}
function protection(pr){
  var p=shopOf(pr.establishment_id)||{},known=p.latitude!=null&&p.longitude!=null,radius=[50,100,200,300,500];if(radius.indexOf(pr.geofence_radius)<0)radius.push(pr.geofence_radius);
  return'<details class="protection"><summary>Protection contre les abus<small>'+(pr.location_required?'Présence vérifiée':'Présence non vérifiée')+'</small></summary><form data-protection="'+e(pr.id)+'">'+
    pick('scans','Scans maximum par client et par jour',[1,2,3,5,10,20].map(function(x){return[x,x]}),pr.max_scans_per_day)+
    pick('cards','Nouvelles cartes maximum par téléphone et par jour',[1,2,3,5,10,20].map(function(x){return[x,x]}),pr.max_cards_per_phone)+
    '<label class="check-line"><input type="checkbox" name="near"'+(pr.location_required?' checked':'')+'><span>Compter les visites seulement près du commerce</span></label>'+
    '<div data-near-fields'+(pr.location_required?'':' hidden')+'>'+pick('radius','Distance maximum',radius.map(function(x){return[x,x+' mètres']}),pr.geofence_radius)+
    '<label class="lp-field"><span>Position du commerce</span><input name="position" autocomplete="off" placeholder="43.70090, 7.26830" value="'+(known?e(p.latitude+', '+p.longitude):'')+'"></label><p class="field-help">Dans Google Maps, faites un clic droit sur le commerce, puis cliquez sur les coordonnées pour les copier.'+(known?' <a target="_blank" rel="noopener" href="https://www.google.com/maps?q='+e(p.latitude+','+p.longitude)+'">Vérifier sur la carte</a>':'')+'</p></div>'+
    '<button class="small-btn dark" type="submit">Enregistrer</button></form></details>';
}
// Accepts "43.7, 7.26" or a full Google Maps address.
function readPosition(text){
  var m=/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/.exec(text)||/(-?\d{1,2}\.\d+)\s*[,; ]\s*(-?\d{1,3}\.\d+)/.exec(text);
  return m&&Math.abs(m[1])<=90&&Math.abs(m[2])<=180?[Number(m[1]),Number(m[2])]:null;
}
function bindProtection(scope){
  scope=scope||box;
  scope.querySelectorAll('[data-protection]').forEach(function(f){
    var id=f.dataset.protection,b=f.querySelector('[type=submit]');
    f.elements.near.onchange=function(){f.querySelector('[data-near-fields]').hidden=!this.checked};
    f.onsubmit=async function(ev){
      ev.preventDefault();var near=f.elements.near.checked,text=f.elements.position.value.trim(),at=text?readPosition(text):null;
      if(near&&!at){cardMessage(id,text?'Position illisible. Collez les coordonnées, par exemple 43.70090, 7.26830.':'Ajoutez la position du commerce pour vérifier la présence.',true);f.elements.position.focus();return}
      b.disabled=true;
      var r=await db.rpc('admin_save_loyalty_protection',{p_program_id:id,p_max_scans:Number(f.elements.scans.value),p_max_cards:Number(f.elements.cards.value),p_location_required:near,p_radius:Number(f.elements.radius.value),p_latitude:at&&at[0],p_longitude:at&&at[1]});
      b.disabled=false;if(r.error){cardMessage(id,'Erreur : '+r.error.message,true);return}
      var pr=state.programs.find(function(x){return x.id===id}),p=shopOf(pr.establishment_id);Object.assign(pr,r.data);if(at){p.latitude=at[0];p.longitude=at[1]}
      f.closest('details').querySelector('summary small').textContent=near?'Présence vérifiée':'Présence non vérifiée';cardMessage(id,'Protection enregistrée ✓');
      if(scope!==box){render();cardMessage(id,'Protection enregistrée ✓')}
    };
  });
}
// Offer, visit counting mode and activation of one shop's card.
function cardControls(pr){
  var offer=offerOf(pr);
  if(!offer)return{info:'<p class="card-offer">Aucune offre enregistrée. Préparez la carte pour pouvoir la publier.</p>',buttons:''};
  var live=pr.status==='active',mode=live||pr.status==='suspended'?pr.validation_mode:'automatic';
  return{
    info:'<p class="card-offer"><strong>'+n(offer.points_required)+' visites</strong> · '+e(offer.reward_description)+'</p><label class="lp-field card-mode"><span>Comptage des visites (1 par jour)</span><select data-mode="'+e(pr.id)+'"><option value="automatic"'+(mode==='automatic'?' selected':'')+'>Automatique au scan</option><option value="merchant_approval"'+(mode==='merchant_approval'?' selected':'')+'>Validé par le commerce</option></select></label>'+protection(pr)+'',
    buttons:live?'<a class="small-btn" href="/loyalty/card/?token='+encodeURIComponent(pr.public_token)+'&amp;view=1" target="_blank" rel="noopener">Voir la carte</a><button class="small-btn danger" data-status="suspended" data-program="'+e(pr.id)+'">Suspendre</button>':'<button class="small-btn activate" data-status="active" data-program="'+e(pr.id)+'">'+(pr.status==='suspended'?'Réactiver la carte':'Activer la carte')+'</button>'
  };
}
async function saveCard(id,status,mode){
  var pr=state.programs.find(function(x){return x.id===id});
  var r=await db.rpc('admin_update_loyalty_settings',{p_program_id:id,p_validation_mode:mode,p_geofence_radius:pr.geofence_radius,p_location_accuracy_threshold:pr.location_accuracy_threshold,p_status:status});
  if(r.error)throw r.error;
  pr.status=r.data.status;pr.validation_mode=r.data.validation_mode;
}
// A card with an offer goes online by itself. Suspended cards stay suspended.
var autoActivationTried={};
async function activateReadyCards(){
  await Promise.all(state.programs.filter(function(pr){return(pr.status==='configuring'||pr.status==='not_activated')&&offerOf(pr)&&!autoActivationTried[pr.id]}).map(async function(pr){
    autoActivationTried[pr.id]=true;
    try{await saveCard(pr.id,'active','automatic')}catch(x){console.warn('Carte non activée',x)}
  }));
}
function cardMessage(id,text,error){document.querySelectorAll('[data-card-message="'+id+'"]').forEach(function(m){m.textContent=text;m.style.color=error?'':'#287c48'})}
function bindCards(scope,onChanged){
  scope=scope||box;
  scope.querySelectorAll('[data-status]').forEach(function(b){b.onclick=async function(){
    var id=b.dataset.program,status=b.dataset.status,mode=scope.querySelector('[data-mode="'+id+'"]');
    if(status==='suspended'&&!confirm('Suspendre cette carte ? Les scans ne compteront plus de visite et les nouveaux clients ne pourront plus s’inscrire.'))return;
    b.disabled=mode.disabled=true;
    try{await saveCard(id,status,mode.value);render();if(onChanged)onChanged();cardMessage(id,status==='active'?'Carte activée ✓':'Carte suspendue ✓')}
    catch(x){b.disabled=mode.disabled=false;cardMessage(id,'Erreur : '+x.message,true)}
  }});
  bindProtection(scope);
  scope.querySelectorAll('[data-mode]').forEach(function(s){s.onchange=async function(){
    var id=s.dataset.mode,pr=state.programs.find(function(x){return x.id===id});
    if(pr.status!=='active'&&pr.status!=='suspended')return; // saved with the activation
    s.disabled=true;
    try{await saveCard(id,pr.status,s.value);if(scope!==box)render();cardMessage(id,'Comptage enregistré ✓')}
    catch(x){s.value=pr.validation_mode;cardMessage(id,'Erreur : '+x.message,true)}
    finally{s.disabled=false}
  }});
}
var BIZ_MODULES=[['loyalty','Fidélité'],['analytics','Analytics'],['seo_geo','Visibilité & SEO'],['social_media','Social Media'],['content_calendar','Calendrier'],['credits','Crédits'],['google_reviews','Avis Google'],['ads','Publicité'],['team','Équipe'],['support_chat','Messagerie']];
function shopStatuses(p){
  var pr=state.programs.find(function(x){return x.establishment_id===p.id})||null;
  var offer=offerOf(pr);
  var members=state.members.filter(function(x){return x.establishment_id===p.id}).length;
  var visitsCount=state.visits.filter(function(x){return x.establishment_id===p.id}).length;
  var rewardsCount=state.rewards.filter(function(x){return x.establishment_id===p.id}).length;
  var feat=state.features.find(function(x){return x.client_id===p.id})||{loyalty:true,credits:true};
  var pk=window.StamupPacks?window.StamupPacks.get(feat.pack):null;
  var lim=pk&&pk.maxCustomers;
  var hasGps=p.latitude!=null&&p.longitude!=null;
  var cardStatus=offer?pr.status:'no_offer';
  var appDevices=state.devices.filter(function(x){return x.establishment_id===p.id&&x.enabled}).length;
  var latestSeo=(state.seo||[]).find(function(x){return x.client_id===p.id})||null;
  var pendingCredits=(state.creditRequests||[]).filter(function(x){return x.client_id===p.id&&x.status!=='completed'&&x.status!=='cancelled'}).length;
  var unreadChat=(state.chatMessages||[]).filter(function(x){return x.client_id===p.id&&x.sender_role==='client'&&!x.read_by_admin}).length;
  return{pr:pr,offer:offer,members:members,visitsCount:visitsCount,rewardsCount:rewardsCount,feat:feat,pk:pk,lim:lim,hasGps:hasGps,cardStatus:cardStatus,appDevices:appDevices,latestSeo:latestSeo,pendingCredits:pendingCredits,unreadChat:unreadChat};
}
function businessList(rows){return'<section class="panel"><div class="panel-head"><div><h2>Commerces</h2><p>Accès et état de chaque programme.</p></div></div><div class="admin-business-grid">'+(rows.length?rows.map(function(p){var s=shopStatuses(p),pr=s.pr,members=s.members,lim=s.lim,pk=s.pk,hasGps=s.hasGps,card=cardControls(pr);return'<article class="business-card"><header><div><h3>'+e(p.business_name)+'</h3><p>'+e([p.city,p.postal_code].filter(Boolean).join(' · ')||'Localisation à compléter')+'</p></div><div class="business-card-badges">'+(hasGps?'<span class="gps-pill is-ok">✓ GPS</span>':'<span class="gps-pill is-miss">GPS manquant</span>')+badge(s.cardStatus)+'</div></header><p><strong>'+n(members)+'</strong>'+(lim?' / '+lim:'')+' client'+(members>1?'s':'')+' inscrit'+(members>1?'s':'')+(pk?' · Pack '+e(pk.name)+(lim?'':' (illimités)'):'')+'</p>'+card.info+'<footer>'+card.buttons+'<a class="small-btn" href="#edit/'+e(p.id)+'">'+(s.offer?'Modifier la carte':'Préparer la carte')+'</a><a class="small-btn" href="#features/'+e(p.id)+'">Services</a><button class="small-btn dark" data-open="'+e(p.id)+'">Ouvrir l’espace</button><button class="small-btn" data-send="'+e(p.id)+'">Envoyer l’accès</button><button class="small-btn simple-access-btn" data-simple-access="'+e(p.id)+'">Créer un accès simplifié</button><button class="small-btn" data-send-app="'+e(p.id)+'">App + Accès tél.</button></footer>'+(pr?'<p class="lp-message" role="status" data-card-message="'+e(pr.id)+'"></p>':'')+'</article>'}).join(''):'<div class="empty-state">Aucun commerce créé.</div>')+'</div></section>'}
var bizFilter={q:'',status:''};
function businessDetailModal(shopId){
  var p=shopOf(shopId);if(!p)return;
  var old=document.querySelector('.biz-detail-modal');if(old)old.remove();
  var modal=document.createElement('div');modal.className='modal biz-detail-modal';
  function paint(){
    var s=shopStatuses(p),pr=s.pr,card=cardControls(pr);
    var modeLabel=pr?(pr.validation_mode==='merchant_approval'?'Validé par le commerce':'Automatique au scan'):'—';
    var gpsDetail=s.hasGps?'Vérifiée ✓ ('+e(p.latitude)+', '+e(p.longitude)+') · <a target="_blank" rel="noopener" href="https://www.google.com/maps?q='+e(p.latitude+','+p.longitude)+'">Voir Google Maps ↗</a>':'Position non renseignée';
    var modsHtml=BIZ_MODULES.map(function(m){var on=s.feat[m[0]]===true||(m[0]==='loyalty'&&s.feat[m[0]]!==false);return'<span class="biz-mod-pill'+(on?' is-on':'')+'">'+(on?'✓ ':'')+e(m[1])+'</span>'}).join('');
    modal.innerHTML='<article class="modal-card">'+
      '<div class="modal-head"><div><span class="simple-access-tag">TOUS LES STATUTS DU COMMERCE</span><h2 style="margin:.3rem 0">'+e(p.business_name||'Commerce')+'</h2><p style="margin:.2rem 0;color:var(--muted)">'+e([p.address,p.postal_code,p.city].filter(Boolean).join(', ')||'Localisation à compléter')+(p.contact_name?' · '+e(p.contact_name):'')+(p.phone?' · '+e(p.phone):'')+'</p></div>'+
      '<div style="display:flex;align-items:flex-start;gap:8px">'+(s.hasGps?'<span class="gps-pill is-ok">✓ GPS</span>':'<span class="gps-pill is-miss">GPS manquant</span>')+badge(s.cardStatus)+'<button type="button" data-close aria-label="Fermer">×</button></div></div>'+
      '<div class="biz-status-grid">'+
        '<div class="biz-status-item"><small>Statut carte</small><div>'+badge(s.cardStatus)+'</div><span class="biz-sub">Comptage : '+e(modeLabel)+'</span></div>'+
        '<div class="biz-status-item"><small>Pack &amp; Clients</small><strong>'+e(s.pk?'Pack '+s.pk.name:'Pack non défini')+'</strong><span class="biz-sub">'+n(s.members)+(s.lim?' / '+s.lim:'')+' client'+(s.members>1?'s':'')+(s.lim?'':' (illimités)')+'</span></div>'+
        '<div class="biz-status-item"><small>Localisation GPS</small><strong>'+(s.hasGps?'Position vérifiée ✓':'GPS manquant')+'</strong><span class="biz-sub">'+gpsDetail+'</span></div>'+
        '<div class="biz-status-item"><small>Protection anti-abus</small><strong>'+(pr&&pr.location_required?'Présence vérifiée ✓':'Présence non vérifiée')+'</strong><span class="biz-sub">'+(pr?n(pr.max_scans_per_day)+' scans/j · rayon '+n(pr.geofence_radius)+' m':'Carte non créée')+'</span></div>'+
        '<div class="biz-status-item"><small>Activité &amp; App mobile</small><strong>'+n(s.visitsCount)+' visite'+(s.visitsCount>1?'s':'')+' · '+n(s.rewardsCount)+' récomp.</strong><span class="biz-sub">'+n(s.appDevices)+' appareil(s) app connecté(s)</span></div>'+
        '<div class="biz-status-item"><small>Google / SEO &amp; Support</small><strong>'+(s.latestSeo&&s.latestSeo.google_business_status?e(s.latestSeo.google_business_status):'Google non renseigné')+'</strong><span class="biz-sub">'+n(s.pendingCredits)+' crédit(s) en cours · '+n(s.unreadChat)+' msg non lu(s)</span></div>'+
      '</div>'+
      '<div class="biz-modules-wrap"><h3>Services activés</h3><div class="biz-modules-grid">'+modsHtml+'</div></div>'+
      '<section class="panel" style="margin:0;padding:14px"><div class="panel-head" style="margin-bottom:8px"><div><h3 style="margin:0;font-size:14px">Carte de fidélité &amp; protection</h3></div><div style="display:flex;gap:6px;flex-wrap:wrap">'+card.buttons+'</div></div>'+card.info+(pr?'<p class="lp-message" role="status" data-card-message="'+e(pr.id)+'"></p>':'')+'</section>'+
      '<div class="biz-modal-actions">'+
        '<a class="small-btn" href="#edit/'+e(p.id)+'" data-nav-close>'+(s.offer?'Modifier la carte':'Préparer la carte')+'</a>'+
        '<a class="small-btn" href="#features/'+e(p.id)+'" data-nav-close>Services &amp; Pack</a>'+
        '<button class="small-btn dark" data-open="'+e(p.id)+'">Ouvrir l’espace</button>'+
        '<button class="small-btn" data-send="'+e(p.id)+'">Envoyer l’accès</button>'+
        '<button class="small-btn simple-access-btn" data-simple-access="'+e(p.id)+'">Créer un accès simplifié</button>'+
        '<button class="small-btn" data-send-app="'+e(p.id)+'">App + Accès tél.</button>'+
      '</div></article>';
    modal.querySelector('[data-close]').onclick=function(){modal.remove()};
    modal.querySelectorAll('[data-nav-close]').forEach(function(a){a.onclick=function(){modal.remove()}});
    bindActions(modal,paint);
  }
  modal.onclick=function(ev){if(ev.target===modal)modal.remove()};
  document.body.appendChild(modal);paint();
}
function businesses(){
  var q=bizFilter.q.trim().toLowerCase(),st=bizFilter.status;
  var rows=state.profiles.filter(function(p){
    var s=shopStatuses(p);
    if(st==='active'&&s.cardStatus!=='active')return false;
    if(st==='configuring'&&['no_offer','configuring','not_activated'].indexOf(s.cardStatus)<0)return false;
    if(st==='suspended'&&s.cardStatus!=='suspended')return false;
    if(st==='gps_miss'&&s.hasGps)return false;
    if(q){var hay=[p.business_name,p.city,p.postal_code,p.contact_name,p.phone].join(' ').toLowerCase();if(hay.indexOf(q)<0)return false}
    return true;
  });
  var bodyRows=rows.map(function(p){
    var s=shopStatuses(p);
    var offerTxt=s.offer?n(s.offer.points_required)+' visites · '+s.offer.reward_description:'Aucune offre';
    return'<tr class="is-link biz-table-row" data-shop-row="'+e(p.id)+'">'+
      '<td data-label="Commerce"><strong>'+e(p.business_name||'Commerce')+'</strong><small>'+e([p.city,p.postal_code].filter(Boolean).join(' · ')||'Localisation à compléter')+'</small></td>'+
      '<td data-label="Pack &amp; Clients"><strong>'+e(s.pk?'Pack '+s.pk.name:'—')+'</strong><small>'+n(s.members)+(s.lim?' / '+s.lim:'')+' client'+(s.members>1?'s':'')+(s.lim?'':' (illimités)')+'</small></td>'+
      '<td data-label="Offre"><span>'+e(offerTxt.slice(0,56))+(offerTxt.length>56?'…':'')+'</span></td>'+
      '<td data-label="GPS">'+(s.hasGps?'<span class="gps-pill is-ok">✓ GPS</span>':'<span class="gps-pill is-miss">GPS manquant</span>')+'</td>'+
      '<td data-label="Statut carte">'+badge(s.cardStatus)+'</td>'+
      '<td data-label="Statuts" class="td-actions"><div class="sbx-actions"><button type="button" class="small-btn dark" data-shop-detail="'+e(p.id)+'">Voir statuts</button></div></td>'+
    '</tr>';
  }).join('');
  box.innerHTML=head('GESTION','Tous les commerces','Cliquez sur un commerce pour afficher tous ses statuts et gérer ses accès.')+
    '<section class="panel"><div class="panel-head"><div><h2>Commerces ('+n(rows.length)+')</h2><p>Tableau synthétique des commerces — cliquez sur une ligne pour ouvrir la fiche complète.</p></div></div>'+
    '<div class="biz-toolbar"><div class="biz-toolbar-filters">'+
      '<input type="search" data-biz-search placeholder="Rechercher un commerce, une ville, un téléphone…" value="'+e(bizFilter.q)+'" aria-label="Rechercher un commerce">'+
      '<select data-biz-filter aria-label="Filtrer par statut">'+
        '<option value=""'+(st===''?' selected':'')+'>Tous les statuts</option>'+
        '<option value="active"'+(st==='active'?' selected':'')+'>Carte active</option>'+
        '<option value="configuring"'+(st==='configuring'?' selected':'')+'>À configurer / à activer</option>'+
        '<option value="suspended"'+(st==='suspended'?' selected':'')+'>Suspendue</option>'+
        '<option value="gps_miss"'+(st==='gps_miss'?' selected':'')+'>GPS manquant</option>'+
      '</select></div></div>'+
    (rows.length?'<div class="table-wrap"><table class="data-table mobile-cards"><thead><tr><th>Commerce</th><th>Pack &amp; Clients</th><th>Offre</th><th>GPS</th><th>Statut carte</th><th></th></tr></thead><tbody>'+bodyRows+'</tbody></table></div>':'<div class="empty-state">Aucun commerce ne correspond à votre filtre.</div>')+
    '</section>';
  var searchEl=box.querySelector('[data-biz-search]');
  if(searchEl)searchEl.oninput=function(){var pos=searchEl.selectionStart;bizFilter.q=searchEl.value;businesses();var next=box.querySelector('[data-biz-search]');if(next){next.focus();try{next.setSelectionRange(pos,pos)}catch(_e){}}};
  var filterEl=box.querySelector('[data-biz-filter]');
  if(filterEl)filterEl.onchange=function(){bizFilter.status=filterEl.value;businesses()};
  box.querySelectorAll('[data-shop-row]').forEach(function(tr){
    tr.onclick=function(ev){if(ev.target.closest('a,button,select,input')&&!ev.target.closest('[data-shop-detail]'))return;businessDetailModal(tr.dataset.shopRow)};
  });
}
function create(){box.innerHTML=head('NOUVEAU CLIENT','Créer un espace fidélité','Le commerce reçoit un accès sécurisé et peut configurer sa carte immédiatement.')+'<section class="panel"><form data-create-form><div class="admin-create"><label class="lp-field"><span>Nom du commerce *</span><input name="business_name" required></label><label class="lp-field"><span>Nom complet *</span><input name="contact_name" required></label><label class="lp-field"><span>E-mail *</span><input type="email" name="email" required></label><label class="lp-field"><span>Téléphone</span><input name="phone"></label><label class="lp-field"><span>Ville *</span><input name="city" required></label><label class="lp-field"><span>Code postal</span><input name="postal_code"></label><label class="lp-field wide"><span>Adresse</span><input name="address"></label></div><div class="form-actions"><button class="lp-primary green" type="submit">Créer et envoyer l’accès</button></div><p class="lp-message" data-message></p></form></section>';box.querySelector('form').onsubmit=createClient}
async function invoke(body){var r=await db.functions.invoke('loyalty-admin',{body:body});if(r.error){var detail='';try{if(r.error.context&&typeof r.error.context.json==='function'){var j=await r.error.context.json();detail=(j&&(j.error||j.message))||''}}catch(x){}throw new Error(detail||(r.data&&r.data.error)||r.error.message)}if(r.data&&r.data.error)throw new Error(r.data.error);return r.data}
async function createClient(ev){ev.preventDefault();var f=ev.currentTarget,b=f.querySelector('button'),m=f.querySelector('[data-message]'),o=Object.fromEntries(new FormData(f));o.action='create_client';o.send_email=true;b.disabled=true;b.textContent='Création…';try{await invoke(o);m.style.color='#287c48';m.textContent='Espace créé et accès envoyé ✓';f.reset();await load()}catch(x){m.textContent='Erreur : '+x.message}finally{b.disabled=false;b.textContent='Créer et envoyer l’accès'}}
function simpleAccessModal(data){
  var url=data.url,cid=data.client_id||'',share='Bonjour, voici votre accès privé Stamup : '+url+'\nSaisissez le numéro de téléphone associé à votre commerce. Votre appareil restera connecté.';
  var modal=document.createElement('div');modal.className='modal simple-access-modal';modal.innerHTML='<article class="modal-card"><div class="modal-head"><div><span class="simple-access-tag">ACCÈS CLIENT</span><h2>Accès simplifié · '+e(data.business_name)+'</h2><p>Envoyez le lien ou le QR code au client, ou envoyez-lui l’e-mail Télécharger l’app + Accès téléphone.</p></div><button type="button" data-close aria-label="Fermer">×</button></div><div class="simple-access-layout"><div class="simple-access-qr"><div data-access-qr></div><button class="small-btn" type="button" data-download-qr>Télécharger le QR code</button></div><div class="simple-access-share"><label class="lp-field"><span>Lien privé</span><textarea readonly rows="3">'+e(url)+'</textarea></label><div class="simple-access-actions"><button class="lp-primary" type="button" data-copy>Copier le lien</button>'+(cid?'<button class="lp-primary green" type="button" data-modal-email-app>Envoyer e-mail (App + Tél.)</button>':'')+'<a class="small-btn whatsapp" target="_blank" rel="noopener" href="https://wa.me/?text='+encodeURIComponent(share)+'">WhatsApp</a><button class="small-btn" type="button" data-share>Partager…</button></div><p class="lp-message" data-modal-email-msg role="status"></p><p class="simple-access-trust">✓ Le client restera connecté sur cet appareil jusqu’à sa déconnexion.</p><div class="simple-access-apps"><strong>Application Stamup Business</strong><p>'+(APP_STORES.androidUrl||APP_STORES.iosUrl?'Liens des stores actifs dans votre e-mail.':'Les boutons Google Play et App Store apparaîtront ici dès la publication officielle.')+'</p><button disabled>Google Play · Bientôt</button><button disabled>App Store · Bientôt</button></div></div></div></article>';
  document.body.appendChild(modal);var qrBox=modal.querySelector('[data-access-qr]');new QRCode(qrBox,{text:url,width:210,height:210,colorDark:'#171717',colorLight:'#ffffff',correctLevel:QRCode.CorrectLevel.M});
  function close(){modal.remove()}modal.querySelector('[data-close]').onclick=close;modal.onclick=function(ev){if(ev.target===modal)close()};
  modal.querySelector('[data-copy]').onclick=async function(){await navigator.clipboard.writeText(url);this.textContent='Lien copié ✓'};
  var emailBtn=modal.querySelector('[data-modal-email-app]'),emailMsg=modal.querySelector('[data-modal-email-msg]');
  if(emailBtn&&cid)emailBtn.onclick=async function(){
    emailBtn.disabled=true;emailBtn.textContent='Envoi…';emailMsg.textContent='';
    try{
      await sendAppAccessEmailToShop(cid,data.business_name,url);
      emailBtn.textContent='E-mail envoyé ✓';emailMsg.style.color='#15803D';emailMsg.textContent='E-mail App + Accès téléphone envoyé ✓';
    }catch(x){
      emailBtn.disabled=false;emailBtn.textContent='Envoyer e-mail (App + Tél.)';emailMsg.style.color='#c53939';emailMsg.textContent='Erreur : '+(x.message||'Envoi impossible');
    }
  };
  var shareBtn=modal.querySelector('[data-share]');if(!navigator.share)shareBtn.hidden=true;else shareBtn.onclick=function(){navigator.share({title:'Accès Stamup · '+data.business_name,text:'Voici votre accès privé Stamup.',url:url}).catch(function(){})};
  modal.querySelector('[data-download-qr]').onclick=function(){var canvas=qrBox.querySelector('canvas'),image=qrBox.querySelector('img'),a=document.createElement('a');a.download='acces-stamup-'+String(data.business_name||'client').toLowerCase().replace(/[^a-z0-9]+/g,'-')+'.png';a.href=canvas?canvas.toDataURL('image/png'):image.src;a.click()};
}
function bindActions(scope,onChanged){scope=scope||box;bindCards(scope,onChanged);scope.querySelectorAll('[data-send]').forEach(function(b){b.onclick=async function(){this.disabled=true;this.textContent='Envoi…';try{await invoke({action:'send_access',client_id:this.dataset.send});this.textContent='Accès envoyé ✓'}catch(x){this.textContent='Erreur';alert(x.message)}}});scope.querySelectorAll('[data-open]').forEach(function(b){b.onclick=async function(){this.disabled=true;try{var r=await invoke({action:'open_dashboard',client_id:this.dataset.open});window.open('/loyalty/dashboard/#access='+encodeURIComponent(r.hashed_token)+'&admin=1','_blank','noopener')}catch(x){alert(x.message)}finally{this.disabled=false}}});scope.querySelectorAll('[data-simple-access]').forEach(function(b){b.onclick=async function(){var label=this.textContent,cid=this.dataset.simpleAccess;this.disabled=true;this.textContent='Création…';try{var res=await invoke({action:'create_simple_access',client_id:cid});res.client_id=cid;simpleAccessModal(res)}catch(x){alert(x.message)}finally{this.disabled=false;this.textContent=label}}});scope.querySelectorAll('[data-send-app]').forEach(function(b){b.onclick=async function(){var label=this.textContent,cid=this.dataset.sendApp,shop=(shopOf(cid)||{}).business_name||'';this.disabled=true;this.textContent='Envoi…';try{var res=await invoke({action:'create_simple_access',client_id:cid});await sendAppAccessEmailToShop(cid,shop,res.url);this.textContent='App + Tél. envoyé ✓'}catch(x){this.disabled=false;this.textContent=label;alert(x.message)}}})}
// Every scan of a known customer: counted visits, plus repeat scans refused by the one-visit-a-day rule.
function scans(){
  var members={};state.members.forEach(function(m){members[m.id]=m});
  return state.visits.map(function(v){return{id:v.id,at:v.requested_at,shop:v.establishment_id,member:members[v.membership_id],status:v.status}})
    .concat(state.repeats.map(function(x){return{id:x.id,at:x.created_at,shop:x.establishment_id,member:x.event_type==='card_limit_reached'?REFUSED:members[x.entity_reference],status:EVENTS[x.event_type],distance:(x.metadata||{}).distance_m}}))
    .filter(function(x){return x.member}).sort(function(a,b){return new Date(b.at)-new Date(a.at)});
}
var EVENTS={duplicate_scan_blocked:'repeat',scan_limit_reached:'limit',scan_too_far:'far',card_limit_reached:'cards'},REFUSED={first_name:'Nouvelle carte refusée',anonymous:true};
function meters(v){return v==null?'':v<1000?Math.round(v)+' m':new Intl.NumberFormat('fr-FR',{maximumFractionDigits:1}).format(v/1000)+' km'}
function fullName(m){return[m.first_name,m.last_name].filter(Boolean).join(' ')||m.email||'Client'}
function activity(){
  var all=scans(),real=all.filter(function(x){return!x.member.anonymous}),day=new Date().toDateString(),week=Date.now()-7*864e5,recent=real.filter(function(x){return new Date(x.at)>=week}),shops=state.profiles.filter(function(p){return all.some(function(x){return x.shop===p.id})}),visits={};
  state.visits.forEach(function(v){if(v.status==='approved')visits[v.membership_id]=(visits[v.membership_id]||0)+1});
  box.innerHTML=head('ACTIVITÉ','Suivi des scans','Qui a scanné, quand et dans quel commerce. Mise à jour automatique. Cliquez sur un client pour voir tous ses scans.')+'<section class="stats-grid">'+stat('Scans aujourd’hui',real.filter(function(x){return new Date(x.at).toDateString()===day}).length,'Tous commerces')+stat('Scans sur 7 jours',recent.length,'Tous commerces')+stat('Clients sur 7 jours',new Set(recent.map(function(x){return x.member.id})).size,'Clients différents')+stat('Clients revenus',Object.keys(visits).filter(function(k){return visits[k]>1}).length,'Au moins 2 visites')+'</section><section class="panel"><div class="toolbar scan-filters"><input type="search" data-scan-search aria-label="Rechercher un client" placeholder="Nom, e-mail ou téléphone"><select data-scan-shop aria-label="Commerce"><option value="">Tous les commerces</option>'+shops.map(function(p){return'<option value="'+e(p.id)+'">'+e(p.business_name)+'</option>'}).join('')+'</select><select data-scan-watch aria-label="Résultat"><option value="">Tous les scans</option><option value="excess">Scans refusés</option><option value="blocked">Clients bloqués</option></select><span data-scan-count></span></div><div data-scan-rows></div></section>';
  var search=box.querySelector('[data-scan-search]'),shop=box.querySelector('[data-scan-shop]'),watch=box.querySelector('[data-scan-watch]'),rows=box.querySelector('[data-scan-rows]');
  search.value=scanFilter.q;shop.value=scanFilter.shop;watch.value=scanFilter.watch;
  function draw(){
    scanFilter={q:search.value,shop:shop.value,watch:watch.value};
    var q=search.value.trim().toLowerCase(),list=all.filter(function(x){var m=x.member;return(!shop.value||x.shop===shop.value)&&(!watch.value||(watch.value==='blocked'?m.status==='suspended':['repeat','limit','far','cards'].indexOf(x.status)>-1))&&(!q||[fullName(m),m.email,m.phone].join(' ').toLowerCase().includes(q))});
    box.querySelector('[data-scan-count]').textContent=n(list.length)+' scan'+(list.length>1?'s':'')+(list.length>200?' (200 affichés)':'');
    rows.innerHTML=list.length?'<div class="table-wrap"><table class="data-table"><thead><tr><th>Date</th><th>Client</th><th>Commerce</th><th>Résultat</th><th>Points actuels</th><th>Action</th></tr></thead><tbody>'+list.slice(0,200).map(function(x){var m=x.member;return'<tr><td>'+d(x.at)+'</td><td>'+(m.anonymous?'<strong>'+e(m.first_name)+'</strong><small>Même téléphone, plusieurs inscriptions</small>':'<button class="scan-client" type="button" data-client="'+e(m.email||fullName(m))+'">'+e(fullName(m))+'</button><small>'+e(m.email||m.phone||'')+'</small>')+'</td><td>'+e((shopOf(x.shop)||{}).business_name||'Commerce')+'</td><td>'+badge(x.status)+(x.distance!=null?' <small>à '+meters(x.distance)+'</small>':'')+'</td><td><strong>'+(m.anonymous?'—':n(m.points_balance))+'</strong></td><td>'+(m.anonymous?'':'<button class="small-btn'+(m.status==='suspended'?'':' danger')+'" type="button" data-block="'+e(m.id)+'">'+(m.status==='suspended'?'Débloquer':'Bloquer')+'</button>')+'</td></tr>'}).join('')+'</tbody></table></div>':'<div class="empty-state">Aucun scan à afficher.</div>';
    rows.querySelectorAll('[data-client]').forEach(function(b){b.onclick=function(){search.value=b.dataset.client;draw()}});
    rows.querySelectorAll('[data-block]').forEach(function(b){b.onclick=async function(){
      var m=state.members.find(function(x){return x.id===b.dataset.block}),block=m.status!=='suspended';
      if(block&&!confirm('Bloquer '+fullName(m)+' ? Ses scans ne compteront plus. Ses points sont conservés.'))return;
      b.disabled=true;var r=await db.rpc('admin_block_loyalty_member',{p_membership_id:m.id,p_blocked:block});
      if(r.error){b.disabled=false;window.LoyaltyLive.toast('Action impossible : '+r.error.message);return}
      m.status=r.data;draw();window.LoyaltyLive.toast(fullName(m)+(block?' est bloqué(e)':' est débloqué(e)'));
    }});
  }
  search.oninput=shop.onchange=watch.onchange=draw;draw();
}
function leads(){
  var statusOptions=[['new','Nouvelle'],['contacted','Contactée'],['qualified','Qualifiée'],['onboarding','Configuration'],['converted','Accès ouvert'],['closed','Fermée']],priority={new:0,contacted:1,qualified:2,onboarding:3,converted:4,closed:5};
  function count(status){return state.leads.filter(function(x){return x.status===status}).length}
  function stats(){return stat('Toutes les demandes',state.leads.length,'Total enregistré')+stat('Nouvelles',count('new'),'À traiter')+stat('En cours',count('contacted')+count('qualified')+count('onboarding'),'Contactées et qualifiées')+stat('Accès ouverts',count('converted'),'Prospects convertis')}
  box.innerHTML=head('ACCÈS FERMÉ','Demandes d’accès','Recherchez, filtrez et suivez chaque prospect. Les demandes actives sont affichées en premier.')+
    '<section class="stats-grid" data-lead-stats>'+stats()+'</section>'+
    '<section class="panel"><div class="toolbar scan-filters"><input type="search" data-lead-search aria-label="Rechercher une demande" placeholder="Commerce, contact, e-mail, téléphone…"><select data-lead-filter aria-label="Filtrer par statut"><option value="">Tous les statuts</option>'+statusOptions.map(function(o){return'<option value="'+o[0]+'">'+o[1]+'</option>'}).join('')+'</select><span data-lead-count></span></div><div data-lead-rows></div></section>';
  var search=box.querySelector('[data-lead-search]'),filter=box.querySelector('[data-lead-filter]'),rows=box.querySelector('[data-lead-rows]'),total=box.querySelector('[data-lead-count]');
  function draw(){
    box.querySelector('[data-lead-stats]').innerHTML=stats();
    var q=search.value.trim().toLowerCase(),list=state.leads.filter(function(x){return(!filter.value||x.status===filter.value)&&(!q||[x.business_name,x.full_name,x.email,x.phone,x.location,x.source].join(' ').toLowerCase().includes(q))}).sort(function(a,b){return(priority[a.status]||0)-(priority[b.status]||0)||new Date(b.created_at)-new Date(a.created_at)});
    total.textContent=n(list.length)+' demande'+(list.length>1?'s':'');
    rows.innerHTML=list.length?'<div class="table-wrap"><table class="data-table mobile-cards"><thead><tr><th>Date</th><th>Commerce</th><th>Contact</th><th>Localisation</th><th>Origine</th><th>Suivi</th><th>Actions</th></tr></thead><tbody>'+list.map(function(x){return'<tr><td data-label="Date">'+d(x.created_at)+'</td><td data-label="Commerce"><strong>'+e(x.business_name||'Sans nom')+'</strong><small>'+e(x.full_name||'Contact non renseigné')+'</small></td><td data-label="Contact">'+(x.email?'<a href="mailto:'+e(x.email)+'">'+e(x.email)+'</a>':'—')+'<small>'+e(x.phone||'')+'</small></td><td data-label="Localisation">'+e(x.location||'—')+'</td><td data-label="Origine">'+e(x.source||'—')+'</td><td data-label="Suivi"><select class="lead-status" data-lead-status="'+e(x.id)+'" aria-label="Statut de '+e(x.business_name||'la demande')+'">'+statusOptions.map(function(o){return'<option value="'+o[0]+'"'+(x.status===o[0]?' selected':'')+'>'+o[1]+'</option>'}).join('')+'</select></td><td data-label="Actions"><button class="small-btn danger" type="button" data-lead-remove="'+e(x.id)+'">Supprimer</button></td></tr>'}).join('')+'</tbody></table></div>':'<div class="empty-state">'+(state.leads.length?'Aucune demande ne correspond à ces filtres.':'Aucune demande d’accès pour le moment.')+'</div>';
    rows.querySelectorAll('[data-lead-status]').forEach(function(s){s.onchange=async function(){var lead=state.leads.find(function(x){return x.id===s.dataset.leadStatus}),previous=lead&&lead.status;s.disabled=true;var update={status:s.value,updated_at:new Date().toISOString()};if(s.value==='contacted')update.contacted_at=new Date().toISOString();var r=await db.from('loyalty_access_leads').update(update).eq('id',s.dataset.leadStatus);s.disabled=false;if(r.error){s.value=previous;window.LoyaltyLive.toast('Statut non enregistré : '+r.error.message);return}if(lead)lead.status=s.value;draw();window.LoyaltyLive.toast('Suivi de la demande mis à jour')}});
    rows.querySelectorAll('[data-lead-remove]').forEach(function(b){b.onclick=async function(){var lead=state.leads.find(function(x){return x.id===b.dataset.leadRemove});if(!lead)return;if(!confirm('Supprimer définitivement la demande de '+(lead.business_name||lead.email||'ce prospect')+' ?'))return;b.disabled=true;var r=await db.from('loyalty_access_leads').delete().eq('id',lead.id);if(r.error){b.disabled=false;window.LoyaltyLive.toast('Suppression impossible : '+r.error.message);return}state.leads=state.leads.filter(function(x){return x.id!==lead.id});draw();window.LoyaltyLive.toast('Demande supprimée')}});
  }
  search.oninput=filter.onchange=draw;draw();
}
function waiting(){return state.designs.filter(function(x){return x.status!=='ready'})}
function shopOf(id){return state.profiles.find(function(x){return x.id===id})}
function designs(){
  var rows=waiting().concat(state.designs.filter(function(x){return x.status==='ready'}));
  box.innerHTML=head('PRODUCTION','Cartes à préparer','Les commerces demandent leur carte. Ajoutez le logo et l’offre, puis publiez-la.')+'<section class="design-admin-grid">'+(rows.length?rows.map(function(x){
    var p=shopOf(x.establishment_id)||{};
    return'<article class="panel design-admin-card"><header><div><small>'+d(x.submitted_at)+'</small><h2>'+e(p.business_name||'Commerce')+'</h2></div><div>'+badge(x.status)+'</div></header><p>'+e(x.notes||'Aucune indication complémentaire.')+'</p><footer class="toolbar"><a class="small-btn dark" style="text-decoration:none" href="#edit/'+e(x.establishment_id)+'">'+(x.status==='ready'?'Modifier la carte':'Préparer la carte')+'</a>'+(x.asset_path?'<button class="small-btn" data-design-file="'+e(x.asset_path)+'">Télécharger '+e(x.asset_name||'le fichier')+'</button>':'')+'</footer></article>'}).join(''):'<div class="panel empty-state">'+(state.designsError?'Les demandes ne sont pas disponibles : '+e(state.designsError):'Aucune demande de carte pour le moment.')+'</div>')+'</section>';
  bindFiles();
}
function bindFiles(){box.querySelectorAll('[data-design-file]').forEach(function(b){b.onclick=async function(){var r=await db.storage.from('loyalty-card-assets').createSignedUrl(b.dataset.designFile,120,{download:true});if(r.error)return alert(r.error.message);location.href=r.data.signedUrl}})}
// Any image becomes a PNG of at most 600 px, so every logo is light and displays everywhere.
async function toLogo(file){
  var src=URL.createObjectURL(file);
  try{
    var img=new Image();img.src=src;await img.decode();
    var w=img.naturalWidth||600,h=img.naturalHeight||600,k=file.type==='image/svg+xml'?600/Math.max(w,h):Math.min(1,600/Math.max(w,h)),c=document.createElement('canvas');
    c.width=Math.max(1,Math.round(w*k));c.height=Math.max(1,Math.round(h*k));c.getContext('2d').drawImage(img,0,0,c.width,c.height);
    return await new Promise(function(ok,no){c.toBlob(function(b){b?ok(b):no(new Error('image illisible'))},'image/png')});
  }catch(x){throw new Error('Cette image ne peut pas être lue. Utilisez un fichier PNG, JPG, WebP ou SVG.')}
  finally{URL.revokeObjectURL(src)}
}
// Prepare one shop's card, with a preview, then publish it.
function editor(id){
  var p=shopOf(id);
  if(!p){box.innerHTML='<div class="notice error">Commerce introuvable.</div>';return}
  var pr=state.programs.find(function(x){return x.establishment_id===id})||{},v=offerOf(pr)||{},rq=state.designs.find(function(x){return x.establishment_id===id}),live=pr.status==='active';
  var logo=p.logo_url||'',logoBlob=null,mode=live||pr.status==='suspended'?pr.validation_mode:'automatic';
  function field(label,html,wide){return'<label class="lp-field'+(wide?' wide':'')+'"><span>'+label+'</span>'+html+'</label>'}
  function options(list,value){return list.map(function(o){return'<option value="'+o[0]+'"'+(String(o[0])===String(value)?' selected':'')+'>'+o[1]+'</option>'}).join('')}
  // Detailed design, kept in loyalty_programs.card_design.
  var dz=window.LoyaltyCard.clean(pr.card_design),color=pr.primary_color||(rq&&rq.primary_color)||'#F1CA4B';
  function group(label,html,wide){return'<div class="lp-field'+(wide?' wide':'')+'"><span>'+label+'</span>'+html+'</div>'}
  function section(title,sub){return'<div class="editor-section wide"><h3>'+title+'</h3>'+(sub?'<p>'+sub+'</p>':'')+'</div>'}
  function icons(name,list,value){return'<div class="icon-picker" role="radiogroup">'+list.map(function(k){return'<label title="'+k+'"><input type="radio" name="'+name+'" value="'+k+'"'+(k===value?' checked':'')+'><span><svg viewBox="0 0 24 24">'+window.LoyaltyCard.ICONS[k]+'</svg></span></label>'}).join('')+'</div>'}
  function check(name,label,on){return'<label class="editor-check"><input type="checkbox" name="'+name+'"'+(on?' checked':'')+'><span>'+label+'</span></label>'}
  function design(o){
    var d={background:o.d_background,stamp_icon:o.d_stamp_icon,reward_icon:o.d_reward_icon,stamp_shape:o.d_stamp_shape,empty_style:o.d_empty_style,font:o.d_font,corner:o.d_corner,header_align:o.d_header_align,logo_size:o.d_logo_size,logo_plate:o.d_logo_plate==='on',show_business_name:o.d_show_business_name==='on',tagline:o.d_tagline||''};
    if(o.d_background==='gradient')d.gradient_to=o.d_gradient_to;if(o.d_text_mode==='custom')d.text_color=o.d_text_color;if(o.d_accent_mode==='custom')d.accent_color=o.d_accent_color;
    return window.LoyaltyCard.clean(d);
  }
  box.innerHTML=head('CARTE DIGITALE',e(p.business_name),live?'Cette carte est en ligne. Vos changements seront visibles dès l’enregistrement.':'Complétez la carte, vérifiez l’aperçu, puis publiez-la.','<a class="small-btn" style="text-decoration:none" href="#designs">Retour</a>')+
    (rq?'<section class="panel editor-brief"><div class="panel-head"><div><h2>Demande du commerce</h2><p>'+d(rq.submitted_at)+'</p></div>'+badge(rq.status)+'</div><p>'+e(rq.notes||'Aucune indication complémentaire.')+'</p>'+(rq.asset_path?'<div class="toolbar"><button class="small-btn" data-design-file="'+e(rq.asset_path)+'">Télécharger '+e(rq.asset_name||'le fichier')+'</button>'+(/\.(png|jpe?g|webp|svg)$/i.test(rq.asset_path)?'<button class="small-btn" data-use-file>Utiliser comme logo</button>':'')+'</div>':'')+'</section>':'')+
    '<div class="card-editor"><section class="panel"><form data-editor><div class="form-grid">'+
    section('Identité','Logo et en-tête de la carte.')+
    field('Logo','<input type="file" name="logo" accept="image/png,image/jpeg,image/webp,image/svg+xml">')+
    field('Taille du logo','<select name="d_logo_size">'+options([['s','Petit'],['m','Moyen'],['l','Grand']],dz.logo_size||'m')+'</select>')+
    field('Alignement','<select name="d_header_align">'+options([['left','À gauche'],['center','Centré']],dz.header_align||'left')+'</select>')+
    '<div class="lp-field"><span>Affichage</span>'+check('d_logo_plate','Fond blanc derrière le logo',dz.logo_plate!==false)+check('d_show_business_name','Afficher le nom du commerce',dz.show_business_name!==false)+'</div>'+
    section('Couleurs et fond')+
    field('Couleur principale','<input type="color" name="primary_color" value="'+e(color)+'">')+
    field('Style du fond','<select name="d_background">'+options([['solid','Uni'],['gradient','Dégradé'],['dots','Points'],['lines','Rayures']],dz.background||'solid')+'</select>')+
    field('Deuxième couleur (dégradé)','<input type="color" name="d_gradient_to" value="'+e(dz.gradient_to||'#ffffff')+'">')+
    group('Couleur du texte','<div class="editor-pair"><select name="d_text_mode">'+options([['auto','Automatique (lisible)'],['custom','Personnalisée']],dz.text_color?'custom':'auto')+'</select><input type="color" name="d_text_color" value="'+e(dz.text_color||'#07110d')+'"></div>')+
    group('Couleur d’accent (tampons, récompense)','<div class="editor-pair"><select name="d_accent_mode">'+options([['auto','Comme le texte'],['custom','Personnalisée']],dz.accent_color?'custom':'auto')+'</select><input type="color" name="d_accent_color" value="'+e(dz.accent_color||'#111827')+'"></div>')+
    section('Tampons')+
    group('Icône des tampons',icons('d_stamp_icon',window.LoyaltyCard.DESIGN.stamp_icon,dz.stamp_icon||'check'),true)+
    group('Icône de la récompense',icons('d_reward_icon',window.LoyaltyCard.DESIGN.reward_icon,dz.reward_icon||'gift'),true)+
    field('Forme des tampons','<select name="d_stamp_shape">'+options([['circle','Ronds'],['rounded','Carrés arrondis'],['square','Carrés']],dz.stamp_shape||'circle')+'</select>')+
    field('Cases vides','<select name="d_empty_style">'+options([['dashed','Pointillés'],['solid','Contour plein'],['soft','Fond léger']],dz.empty_style||'dashed')+'</select>')+
    section('Textes et forme')+
    field('Nom de la carte','<input name="name" required minlength="2" maxlength="120" value="'+e(pr.name||'Ma carte de fidélité')+'">')+
    field('Phrase d’accroche','<input name="d_tagline" maxlength="80" placeholder="Ex. : Merci de votre fidélité !" value="'+e(dz.tagline||'')+'">')+
    field('Police du titre','<select name="d_font">'+options([['modern','Moderne'],['classic','Classique'],['elegant','Élégante'],['rounded','Arrondie']],dz.font||'modern')+'</select>')+
    field('Coins de la carte','<select name="d_corner">'+options([['round','Très arrondis'],['soft','Légèrement arrondis'],['sharp','Droits']],dz.corner||'round')+'</select>')+
    section('Offre fidélité')+
    field('Visites avant récompense','<select name="points_required">'+options(Array.from({length:18},function(_,i){return[i+3,i+3]}),v.points_required||10)+'</select>')+
    field('Type de récompense','<select name="reward_type">'+options([['fixed_discount','Réduction en euros'],['percentage_discount','Réduction en pourcentage'],['free_product','Produit offert'],['custom','Sur mesure']],v.reward_type||'fixed_discount')+'</select>')+
    field('Valeur (€ ou %)','<input name="reward_value" type="number" min="0" step="0.01" value="'+e(v.id?v.reward_value:5)+'">')+
    field('Récompense affichée','<input name="reward_description" required minlength="2" maxlength="300" value="'+e(v.reward_description||'10 visites = 5 € offerts')+'">',true)+
    field('Conditions','<textarea name="terms" rows="3">'+e(v.id?v.terms:'Valable sur le prochain achat. Non cumulable.')+'</textarea>',true)+
    field('Comptage des visites (1 par jour)','<select name="validation_mode">'+options([['automatic','Automatique au scan'],['merchant_approval','Validé par le commerce']],mode)+'</select>',true)+
    section('Bonus et nouvelles','Réglés par Stamup pour le commerce.')+
    field('Bonus de bienvenue','<select name="welcome_bonus">'+options([[0,'Aucun'],[1,'1 tampon offert (recommandé)'],[2,'2 tampons offerts'],[3,'3 tampons offerts']],pr.welcome_bonus_points==null?1:pr.welcome_bonus_points)+'</select>')+
    field('Nouvelles sur la carte <em data-news-count>'+(pr.news_message||'').length+' / 200</em>','<textarea name="news" rows="2" maxlength="200" placeholder="Ex. : Nouveau menu cette semaine ! (vide = rien d’affiché)">'+e(pr.news_message||'')+'</textarea>',true)+
    '</div><div class="form-actions"><button class="small-btn" type="button" data-reset-design>Style par défaut</button>'+(pr.status==='suspended'?'<button class="small-btn" type="submit" value="draft">Enregistrer sans réactiver</button>':'')+'<button class="lp-primary green" type="submit" value="publish">'+(live?'Mettre à jour la carte':pr.status==='suspended'?'Enregistrer et réactiver':'Publier la carte')+'</button></div><p class="lp-message" role="status" data-message></p></form></section>'+
    '<aside><div data-preview></div><div class="toolbar" style="margin-top:.8rem"><button class="small-btn" type="button" data-remove-logo>Retirer le logo</button></div>'+
    '<section class="panel admin-tpl"><h3>Modèles de carte</h3><p>Enregistrez ce style : le commerce (ou tous les commerces) le retrouve dans « Modèle » sur sa page Carte.</p><button class="small-btn" type="button" data-save-tpl>Enregistrer ce style comme modèle</button><div data-tpl-list></div></section>'+
    '<section class="panel admin-tpl"><h3>Affiches et stickers</h3><p>Créez des affiches sur mesure en PDF imprimeur (CMYK, fonds perdus, traits de coupe).</p>'+(pr.id?'<a class="lp-primary" style="text-decoration:none;display:inline-flex" href="#print/'+e(id)+'">Ouvrir le studio d’impression</a>':'<p><em>Disponible après le premier enregistrement de la carte.</em></p>')+'</section></aside></div>';
  var f=box.querySelector('[data-editor]'),m=f.querySelector('[data-message]'),preview=box.querySelector('[data-preview]'),remove=box.querySelector('[data-remove-logo]'),use=box.querySelector('[data-use-file]');
  function say(text,ok){m.textContent=text;m.style.color=ok?'#287c48':''}
  function draw(){var o=Object.fromEntries(new FormData(f));o.business_name=p.business_name;o.logo=logo;o.design=design(o);preview.innerHTML=window.LoyaltyCard.html(o,3,true);remove.hidden=!logo;
    f.elements.d_gradient_to.closest('.lp-field').hidden=o.d_background!=='gradient';f.elements.d_text_color.hidden=o.d_text_mode!=='custom';f.elements.d_accent_color.hidden=o.d_accent_mode!=='custom';f.querySelector('[data-news-count]').textContent=(o.news||'').length+' / 200'}
  async function setLogo(file){logoBlob=await toLogo(file);logo=URL.createObjectURL(logoBlob);say('');draw()}
  f.oninput=draw;draw();bindFiles();
  f.elements.logo.onchange=function(){var file=this.files[0];if(file)setLogo(file).catch(function(x){f.elements.logo.value='';say(x.message)})};
  remove.onclick=function(){logo='';logoBlob=null;f.elements.logo.value='';draw()};
  box.querySelector('[data-reset-design]').onclick=function(){var def={d_logo_size:'m',d_header_align:'left',d_background:'solid',d_text_mode:'auto',d_accent_mode:'auto',d_stamp_shape:'circle',d_empty_style:'dashed',d_font:'modern',d_corner:'round',d_tagline:''};Object.keys(def).forEach(function(k){f.elements[k].value=def[k]});f.elements.d_logo_plate.checked=true;f.elements.d_show_business_name.checked=true;f.querySelector('[name=d_stamp_icon][value=check]').checked=true;f.querySelector('[name=d_reward_icon][value=gift]').checked=true;draw()};
  if(use)use.onclick=async function(){use.disabled=true;try{var r=await db.storage.from('loyalty-card-assets').download(rq.asset_path);if(r.error)throw r.error;await setLogo(r.data)}catch(x){say('Erreur : '+x.message)}finally{use.disabled=false}};
  var tplList=box.querySelector('[data-tpl-list]');
  async function listTpl(){
    var r=await db.from('loyalty_card_templates').select('*').or('establishment_id.is.null,establishment_id.eq.'+id).order('created_at');if(!tplList.isConnected)return;
    var rows=r.data||[];tplList.innerHTML=rows.length?rows.map(function(t){return'<div class="admin-tpl-row"><i style="background:'+e(t.primary_color||'#111827')+'"></i><b>'+e(t.name)+'</b><small>'+(t.establishment_id?'Ce commerce':'Tous les commerces')+'</small><button class="small-btn" type="button" data-del-tpl="'+e(t.id)+'">Supprimer</button></div>'}).join(''):'<p class="admin-tpl-empty">Aucun modèle personnalisé pour l’instant.</p>';
    tplList.querySelectorAll('[data-del-tpl]').forEach(function(b){b.onclick=async function(){if(!confirm('Supprimer ce modèle ? Les cartes qui l’utilisent gardent leur style.'))return;b.disabled=true;var x=await db.rpc('admin_delete_card_template',{p_id:b.dataset.delTpl});if(x.error){say('Erreur : '+x.error.message);b.disabled=false;return}listTpl()}});
  }
  box.querySelector('[data-save-tpl]').onclick=async function(){
    var name=prompt('Nom du modèle (ex. « Boulangerie chaleureuse »)');if(!name||name.trim().length<2)return;
    var all=confirm('Proposer ce modèle à tous les commerces ?\n\nOK : tous les commerces\nAnnuler : seulement '+p.business_name);
    var o=Object.fromEntries(new FormData(f)),r=await db.rpc('admin_save_card_template',{p_name:name.trim(),p_establishment_id:all?null:id,p_primary_color:o.primary_color,p_design:design(o)});
    if(r.error){say('Erreur : '+r.error.message);return}say('Modèle « '+name.trim()+' » enregistré ✓',true);listTpl();
  };
  listTpl();
  f.onsubmit=async function(ev){
    ev.preventDefault();var publish=!ev.submitter||ev.submitter.value==='publish',o=Object.fromEntries(new FormData(f)),buttons=f.querySelectorAll('button');
    buttons.forEach(function(b){b.disabled=true});say('Enregistrement…',true);
    try{
      if(logoBlob){
        var path=id+'/loyalty-logo-'+Date.now()+'.png',up=await db.storage.from('butcher-media').upload(path,logoBlob,{contentType:'image/png'});if(up.error)throw up.error;
        logo=db.storage.from('butcher-media').getPublicUrl(path).data.publicUrl;logoBlob=null;
      }
      var r=await db.rpc('admin_save_loyalty_card',{p_establishment_id:id,p_name:o.name,p_points_required:Number(o.points_required),p_reward_type:o.reward_type,p_reward_value:Number(o.reward_value||0),p_reward_description:o.reward_description,p_terms:o.terms,p_primary_color:o.primary_color,p_logo_url:logo||null,p_validation_mode:o.validation_mode,p_publish:publish});
      if(r.error)throw r.error;
      var x=await db.rpc('admin_save_loyalty_card_extras',{p_establishment_id:id,p_design:design(o),p_welcome_bonus:Number(o.welcome_bonus),p_news:o.news||''});if(x.error)throw x.error;
      await load();m=box.querySelector('[data-message]');if(m)say(publish?'Carte en ligne ✓ Le commerce peut utiliser son QR code.':'Carte enregistrée, toujours suspendue ✓',true);
    }catch(x){say('Erreur : '+x.message);buttons.forEach(function(b){b.disabled=false})}
  };
}
// Print studio: posters and stickers made by Stamup for one shop, as a print-ready CMYK PDF.
var studio={model:'color',size:'a4'};
function printStudio(id){
  var p=shopOf(id),pr=state.programs.find(function(x){return x.establishment_id===id})||{},v=offerOf(pr)||{},P=window.LoyaltyPoster;
  if(!p||!pr.id||!P){box.innerHTML='<div class="notice error">Carte introuvable pour ce commerce.</div>';return}
  var dz=window.LoyaltyCard.clean(pr.card_design),url=location.origin+(pr.link_slug?'/carte/'+pr.link_slug:'/loyalty/card/?token='+encodeURIComponent(pr.public_token));
  function choice(name,o){return'<label><input type="radio" name="'+name+'" value="'+e(o[0])+'"'+(studio[name]===o[0]?' checked':'')+'><span class="poster-option"><strong>'+e(o[1])+'</strong><small>'+e(o[2])+'</small></span></label>'}
  function field(label,html){return'<label class="lp-field"><span>'+label+'</span>'+html+'</label>'}
  box.innerHTML=head('IMPRESSION',e(p.business_name),'Affiches et stickers sur mesure, en PDF prêt pour l’imprimeur : CMYK, 3 mm de fonds perdus, traits de coupe.','<a class="small-btn" style="text-decoration:none" href="#edit/'+e(id)+'">Retour à la carte</a>')+
    '<div class="poster-layout"><form class="panel" data-print-form>'+
    '<fieldset><legend>Modèle</legend><div class="poster-models">'+P.MODELS.map(function(m){return choice('model',m)}).join('')+'</div></fieldset>'+
    '<fieldset><legend>Format</legend><div class="poster-sizes">'+P.SIZES.map(function(x){return choice('size',[x[0],x[1],x[2]+' · '+P.dims(x)])}).join('')+'</div></fieldset>'+
    '<div class="form-grid">'+field('Titre','<input name="title" maxlength="60" value="Votre fidélité récompensée"><span style="display:flex;flex-wrap:wrap;gap:4px;margin-top:6px">'+P.TITLES.map(function(x){return'<button type="button" class="small-btn" data-title-preset="'+e(x[1])+'">'+e(x[0])+'</button>'}).join('')+'</span>')+field('Texte de la récompense','<input name="reward" maxlength="120" value="'+e(v.reward_description||'')+'">')+
    field('Couleur de fond','<input type="color" name="color" value="'+e(pr.primary_color||'#111827')+'">')+field('Couleur d’accent','<input type="color" name="accent" value="'+e(dz.accent_color||'#F1CA4B')+'">')+
    '<label class="editor-check"><input type="checkbox" name="logo"'+(p.logo_url?' checked':' disabled')+'><span>Afficher le logo'+(p.logo_url?'':' (aucun logo)')+'</span></label></div>'+
    '<div class="poster-actions"><button class="lp-primary green" type="button" data-cmyk>PDF imprimeur (CMYK) · ce format</button><button class="small-btn" type="button" data-cmyk-all>PDF imprimeur · tous les formats</button><button class="small-btn" type="button" data-rgb>PDF écran / imprimante de bureau</button><button class="small-btn" type="button" data-kit>Kit de démarrage (CMYK, avec quantités)</button></div>'+
    '<p class="lp-message" role="status" data-message></p></form>'+
    '<div class="poster-view"><canvas data-view role="img" aria-label="Aperçu"></canvas><p style="margin-top:.8rem;font-size:.8rem;color:#6b7280">QR code : '+e(url)+'</p></div></div>';
  var f=box.querySelector('[data-print-form]'),view=box.querySelector('[data-view]'),m=f.querySelector('[data-message]'),ready=null,timer;
  function data(){var o=Object.fromEntries(new FormData(f));return{business:p.business_name,name:pr.name,reward:o.reward||v.reward_description,required:v.points_required,color:o.color,accent:o.accent,logo:o.logo?p.logo_url:null,url:url,title:o.title}}
  async function refresh(){ready=await P.prepare(data());ready.title=f.elements.title.value.trim();var s=P.SIZES.find(function(x){return x[0]===studio.size});P.draw(view,ready,studio.model,studio.size,900/Math.max(s[3],s[4]))}
  f.oninput=function(ev){if(ev.target.name==='model'||ev.target.name==='size')studio[ev.target.name]=ev.target.value;clearTimeout(timer);timer=setTimeout(function(){refresh().catch(function(x){m.textContent='Aperçu impossible : '+x.message})},120)};
  async function make(b,fn){if(!ready)return;var label=b.textContent;b.disabled=true;b.textContent='Préparation…';m.textContent='';await new Promise(function(ok){setTimeout(ok,50)});try{await fn();m.textContent='PDF téléchargé ✓';m.style.color='#287c48'}catch(x){m.textContent='Erreur : '+x.message;m.style.color=''}b.disabled=false;b.textContent=label}
  f.addEventListener('click',function(ev){if(ev.target.name==='size'&&ev.target.type==='radio'&&ready)P.explain(ev.target.value,ready,studio.model)});
  f.querySelectorAll('[data-title-preset]').forEach(function(b){b.onclick=function(ev){ev.preventDefault();f.elements.title.value=b.dataset.titlePreset;f.oninput({target:f.elements.title})}});
  var slug=(pr.link_slug||'carte');
  f.querySelector('[data-kit]').onclick=function(){make(this,function(){return P.printPdf(ready,studio.model,P.KIT.ids,slug+'-kit-cmyk.pdf',P.KIT.qty)})};
  f.querySelector('[data-cmyk]').onclick=function(){make(this,function(){return P.printPdf(ready,studio.model,[studio.size],slug+'-'+studio.model+'-'+studio.size+'-cmyk.pdf')})};
  f.querySelector('[data-cmyk-all]').onclick=function(){make(this,function(){return P.printPdf(ready,studio.model,P.SIZES.map(function(x){return x[0]}),slug+'-'+studio.model+'-tous-formats-cmyk.pdf')})};
  f.querySelector('[data-rgb]').onclick=function(){make(this,function(){return P.pdf(ready,studio.model,[studio.size],slug+'-'+studio.model+'-'+studio.size+'.pdf')})};
  refresh().catch(function(x){m.textContent='Aperçu impossible : '+x.message});
}
// Stamup branded email HTML using the official header & footer template.
var APP_STORES={androidUrl:'',iosUrl:''}; // Add Play Store & App Store links here when live.
function appAccessEmailCopy(shopName,accessUrl){
  var hasStore=!!(APP_STORES.androidUrl||APP_STORES.iosUrl);
  var storeLine=hasStore
    ?'Téléchargez l’application Stamup Business :'+(APP_STORES.androidUrl?'\n• Google Play (Android) : '+APP_STORES.androidUrl:'')+(APP_STORES.iosUrl?'\n• App Store (iPhone) : '+APP_STORES.iosUrl:'')
    :'L’application mobile Stamup Business arrive très bientôt sur Google Play & App Store — en attendant, vous pouvez déjà connecter votre téléphone directement en 1 clic !';
  return{
    subject:'Téléchargez l’application Stamup & connectez votre téléphone'+(shopName?' · '+shopName:''),
    heading:'Ouvrez Stamup avec votre numéro de téléphone',
    body:'Bonjour'+(shopName?' '+shopName:'')+',\n\nVotre espace fidélité Stamup Business est prêt.\n\n1. '+storeLine+'\n\n2. Ouvrez le lien ci-dessous sur votre téléphone et saisissez simplement votre numéro de téléphone (aucun mot de passe) : votre session restera enregistrée automatiquement.',
    ctaLabel:'Connecter mon téléphone →',
    ctaUrl:accessUrl||'https://stamup.app/loyalty/',
    stores:true
  };
}
async function sendAppAccessEmailToShop(cid,shopName,accessUrl){
  var replyCc=(cfg&&cfg.adminEmail)||'hi@stamup.app';
  var copy=appAccessEmailCopy(shopName,accessUrl);
  return await invoke({
    action:'send_custom_email',
    from:'Stamup <admin@partners.sbmarketing.fr>',
    reply_to:replyCc,
    cc:[replyCc],
    target:'single_shop',
    establishment_id:cid,
    to:[],
    subject:copy.subject,
    heading:copy.heading,
    body:copy.body,
    cta_label:copy.ctaLabel,
    cta_url:copy.ctaUrl,
    html:buildEmailHtml(copy)
  });
}
function buildEmailHtml(opts){
  var subj=e(opts.subject||'Message Stamup'),title=e(opts.heading||''),ctaLabel=e(opts.ctaLabel||''),ctaUrl=e(opts.ctaUrl||'');
  var paras=String(opts.body||'').trim().split(/\n\s*\n/).filter(Boolean).map(function(p){
    return'<p style="margin:0 0 14px;font-size:15px;line-height:1.65;color:#4A473F;text-align:left;">'+e(p).replace(/\n/g,'<br>')+'</p>';
  }).join('');
  var storeBadges=opts.stores?'<p style="margin:14px 0 8px;text-align:left;">'+(APP_STORES.androidUrl?'<a href="'+e(APP_STORES.androidUrl)+'" style="display:inline-block;margin:0 8px 6px 0;padding:8px 14px;border-radius:10px;background:#171717;color:#FFFFFF;font-size:12px;font-weight:700;text-decoration:none;">Google Play ↗</a>':'<span style="display:inline-block;margin:0 8px 6px 0;padding:8px 14px;border-radius:10px;background:#F3F0E6;border:1px solid #DFDAD0;color:#6E6A5E;font-size:12px;font-weight:700;">Google Play · Bientôt</span>')+(APP_STORES.iosUrl?'<a href="'+e(APP_STORES.iosUrl)+'" style="display:inline-block;margin:0 0 6px 0;padding:8px 14px;border-radius:10px;background:#171717;color:#FFFFFF;font-size:12px;font-weight:700;text-decoration:none;">App Store ↗</a>':'<span style="display:inline-block;margin:0 0 6px 0;padding:8px 14px;border-radius:10px;background:#F3F0E6;border:1px solid #DFDAD0;color:#6E6A5E;font-size:12px;font-weight:700;">App Store · Bientôt</span>')+'</p>':'';
  var cta=ctaLabel&&/^https?:\/\//i.test(opts.ctaUrl||'')?'<p style="margin:16px 0 8px;text-align:left;"><a href="'+ctaUrl+'" style="display:inline-block;padding:12px 24px;border-radius:48px;background:#F1CA4B;color:#171717;font-size:14px;font-weight:800;text-decoration:none;">'+ctaLabel+'</a></p>':'';
  return'<!doctype html><html lang="fr"><head><meta name="robots" content="noindex"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><title>'+subj+'</title><style>a{color:#171717;}@media (max-width:620px){.st-card{border-radius:0!important;}}</style></head><body style="margin:0;padding:0;background:#F8F7F2;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F8F7F2;padding:28px 12px;"><tr><td align="center"><table role="presentation" class="st-card" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:24px;overflow:hidden;font-family:\'Plus Jakarta Sans\', Inter, Arial, Helvetica, sans-serif;border:1px solid #EAE7DE;">'+
    '<tr><td style="padding:0;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td align="center" bgcolor="#171717" style="background:#171717;padding:30px 32px 28px;"><a href="https://stamup.app" style="text-decoration:none;"><img src="https://stamup.app/images/stamup-brand/email/stamup-logo-animated-dark.gif" width="188" height="44" alt="Stamup" style="display:block;margin:0 auto;width:188px;height:44px;border:0;outline:none;text-decoration:none;color:#ffffff;font-family:Arial,sans-serif;font-size:22px;font-weight:bold;"></a></td></tr><tr><td bgcolor="#F1CA4B" style="background:#F1CA4B;height:4px;line-height:4px;font-size:0;">&nbsp;</td></tr></table></td></tr>'+
    '<tr><td style="padding:30px 0 16px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">'+(title?'<tr><td style="padding:6px 32px 14px;"><h1 style="margin:0;font-family:\'Plus Jakarta Sans\', Inter, Arial, Helvetica, sans-serif;font-size:26px;line-height:1.25;font-weight:800;color:#171717;text-align:left;">'+title+'</h1></td></tr>':'')+'</table><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td style="padding:0 32px 4px;">'+(paras||'<p style="margin:0 0 14px;font-size:15px;line-height:1.65;color:#8E897D;text-align:left;">Votre message apparaîtra ici…</p>')+storeBadges+cta+'</td></tr></table></td></tr>'+
    '<tr><td style="padding:0;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td align="center" bgcolor="#171717" style="background:#171717;padding:32px 32px 28px;font-family:\'Plus Jakarta Sans\', Inter, Arial, Helvetica, sans-serif;"><img src="https://stamup.app/images/stamup-brand/email/stamup-butterfly-yellow.png" width="40" height="40" alt="" style="display:block;margin:0 auto 10px;width:40px;height:40px;border:0;"><p style="margin:0;font-size:24px;line-height:1.1;font-weight:800;letter-spacing:-.5px;color:#ffffff;">stamup<span style="color:#F1CA4B;">.</span></p><p style="margin:8px 0 0;font-size:14px;line-height:1.5;color:#BDB8AA;">Chaque tampon fait grandir votre commerce.</p><p style="margin:18px 0 0;"><a href="https://stamup.app/loyalty/?lang=fr&amp;source=email" style="display:inline-block;padding:11px 22px;border-radius:48px;background:#F1CA4B;color:#171717;font-size:14px;font-weight:800;text-decoration:none;">Ouvrir mon espace</a></p><p style="margin:20px 0 0;font-size:13px;line-height:1.6;"><a href="https://stamup.app" style="color:#ffffff;text-decoration:none;font-weight:600;">stamup.app</a><span style="color:#5C5A54;">&nbsp;&nbsp;·&nbsp;&nbsp;</span><a href="https://stamup.app/tarifs/" style="color:#ffffff;text-decoration:none;font-weight:600;">Tarifs</a><span style="color:#5C5A54;">&nbsp;&nbsp;·&nbsp;&nbsp;</span><a href="mailto:contact@sbmarketing.fr" style="color:#ffffff;text-decoration:none;font-weight:600;">Contact</a></p></td></tr><tr><td align="center" bgcolor="#F8F7F2" style="background:#F8F7F2;padding:20px 32px 24px;font-family:\'Plus Jakarta Sans\', Inter, Arial, Helvetica, sans-serif;"><p style="margin:0;font-size:11px;line-height:1.6;color:#8E897D;">Stamup · Communication directe à nos commerçants partenaires.</p><p style="margin:8px 0 0;font-size:11px;letter-spacing:1.5px;text-transform:uppercase;font-weight:700;color:#C79D18;">Stamp. Bloom. Grow.</p></td></tr></table></td></tr>'+
    '</table></td></tr></table></body></html>';
}
// Super Admin push broadcasts to Stamup Business merchant phones.
function pushBroadcasts(){
  var activeShops={};state.devices.forEach(function(x){activeShops[x.establishment_id]=true});
  var audienceLabels={all:'Tous les commerces',inactive_14d:'Inactifs (14 jours)',missing_setup:'Configuration incomplète',single:'Un commerce'};
  var routeLabels={'#overview':'Vue d’ensemble','#push':'Notifications push','#card':'Ma carte','#qr':'Kit Marketing','#settings':'Paramètres'};
  var ideas=[
    ['Relance inactifs','Votre carte Stamup attend vos clients','Pensez à poser votre affiche QR près de la caisse pour relancer vos scans cette semaine.','#qr'],
    ['Astuce push','Faites revenir vos clients cette semaine','Envoyez une petite offre push à vos clients fidèles en 30 secondes depuis votre espace Stamup.','#push'],
    ['Nouveauté Stamup','Nouveauté disponible sur Stamup','Découvrez les dernières améliorations de votre espace commerçant Stamup Business.','#overview']
  ];
  function matching(aud,shopId){
    var list=state.devices.slice();
    if(aud==='single')list=list.filter(function(x){return x.establishment_id===shopId});
    else if(aud==='missing_setup'){var miss={};state.profiles.forEach(function(p){if(p.latitude==null||!p.logo_url)miss[p.id]=true});list=list.filter(function(x){return miss[x.establishment_id]})}
    else if(aud==='inactive_14d'){var cutoff=Date.now()-14*86400000,seen={};state.visits.forEach(function(v){if(new Date(v.requested_at).getTime()>=cutoff)seen[v.establishment_id]=true});list=list.filter(function(x){return!seen[x.establishment_id]})}
    var shops={};list.forEach(function(x){shops[x.establishment_id]=true});
    return{devices:list.length,shops:Object.keys(shops).length};
  }
  var rows=state.broadcasts.length?'<div class="table-wrap"><table class="data-table"><thead><tr><th>Date</th><th>Audience</th><th>Message</th><th>Page ouverte</th><th>Envois</th></tr></thead><tbody>'+state.broadcasts.map(function(b){
    var target=b.audience==='single'?((shopOf(b.target_establishment_id)||{}).business_name||'Commerce'):(audienceLabels[b.audience]||b.audience);
    return'<tr><td>'+d(b.created_at)+'</td><td><strong>'+e(target)+'</strong><br><small>'+n(b.targeted_shops)+' commerce'+(b.targeted_shops>1?'s':'')+'</small></td><td><strong>'+e(b.title)+'</strong><br><small>'+e(b.body)+'</small></td><td>'+e(routeLabels[b.route]||b.route)+'</td><td><span class="badge active">'+n(b.sent_count)+' envoyé'+(b.sent_count>1?'s':'')+'</span>'+(b.failed_count?' <span class="badge rejected">'+n(b.failed_count)+' échec'+(b.failed_count>1?'s':'')+'</span>':'')+'</td></tr>';
  }).join('')+'</tbody></table></div>':'<div class="empty-state">Aucune notification envoyée aux commerçants pour le moment.</div>';
  box.innerHTML=head('COMMUNICATION','Notifications push commerçants','Envoyez une alerte sur le téléphone Android ou iOS des commerçants utilisant l’application Stamup.')+
    '<section class="stats-grid">'+stat('Téléphones connectés',state.devices.length,'Android & iOS')+stat('Commerces joignables',Object.keys(activeShops).length,'Avec alertes actives')+stat('Campagnes envoyées',state.broadcasts.length,'Historique super admin')+'</section>'+
    '<section class="panel"><div class="panel-head"><div><h2>Envoyer une notification push</h2><p>Choisissez une audience, rédigez votre message et sélectionnez la page ouverte au clic.</p></div></div>'+
    '<div style="display:flex;flex-wrap:wrap;gap:.5rem;margin-bottom:1rem">'+ideas.map(function(x,i){return'<button type="button" class="small-btn" data-push-idea="'+i+'">'+e(x[0])+'</button>'}).join('')+'</div>'+
    '<form data-admin-push><div class="form-grid">'+
      '<label class="lp-field"><span>Audience</span><select name="audience"><option value="all">Tous les commerces équipés</option><option value="inactive_14d">Commerces inactifs (14 jours)</option><option value="missing_setup">Configuration incomplète (logo ou GPS)</option><option value="single">Un commerce précis</option></select></label>'+
      '<label class="lp-field" data-single-shop hidden><span>Commerce</span><select name="shop"><option value="">Choisir un commerce…</option>'+state.profiles.map(function(p){return'<option value="'+e(p.id)+'">'+e(p.business_name||'Commerce')+(activeShops[p.id]?' (app active)':'')+'</option>'}).join('')+'</select></label>'+
      '<label class="lp-field"><span>Page ouverte au clic</span><select name="route"><option value="#overview">Vue d’ensemble</option><option value="#push">Notifications push clients</option><option value="#card">Ma carte de fidélité</option><option value="#qr">Kit Marketing</option><option value="#settings">Paramètres</option></select></label>'+
      '<label class="lp-field wide"><span>Titre</span><input name="title" required minlength="2" maxlength="120" placeholder="Ex. Faites revenir vos clients ce week-end"></label>'+
      '<label class="lp-field wide"><span>Message</span><textarea name="body" rows="3" required minlength="2" maxlength="300" placeholder="Ex. Envoyez une offre push en 30 secondes depuis votre espace Stamup."></textarea></label>'+
    '</div><p class="field-help" data-push-estimate></p><div class="form-actions"><button class="lp-primary green" type="submit">Envoyer la notification</button></div><p class="lp-message" data-push-msg role="status"></p></form></section>'+
    '<section class="panel"><div class="panel-head"><div><h2>Historique des envois</h2><p>Toutes les campagnes envoyées aux commerçants Stamup.</p></div></div>'+rows+'</section>';
  var f=box.querySelector('[data-admin-push]'),singleWrap=f.querySelector('[data-single-shop]'),est=f.querySelector('[data-push-estimate]'),msg=f.querySelector('[data-push-msg]');
  function updateEst(){
    var aud=f.elements.audience.value,shopId=f.elements.shop.value;
    singleWrap.hidden=aud!=='single';
    var c=matching(aud,shopId);
    est.textContent='Destinataires estimés : '+c.shops+' commerce'+(c.shops>1?'s':'')+' ('+c.devices+' téléphone'+(c.devices>1?'s':'')+' connecté'+(c.devices>1?'s':'')+').';
  }
  f.elements.audience.onchange=updateEst;f.elements.shop.onchange=updateEst;updateEst();
  box.querySelectorAll('[data-push-idea]').forEach(function(b){b.onclick=function(){var x=ideas[Number(b.dataset.pushIdea)];f.elements.title.value=x[1];f.elements.body.value=x[2];f.elements.route.value=x[3]}});
  f.onsubmit=async function(ev){
    ev.preventDefault();msg.textContent='';msg.style.color='';
    var b=f.querySelector('[type=submit]'),aud=f.elements.audience.value,shopId=f.elements.shop.value;
    if(aud==='single'&&!shopId){msg.textContent='Sélectionnez un commerce.';return}
    b.disabled=true;b.textContent='Envoi en cours…';
    try{
      var res=await db.functions.invoke('loyalty-merchant-push',{body:{action:'broadcast',audience:aud,target_establishment_id:aud==='single'?shopId:null,title:f.elements.title.value.trim(),body:f.elements.body.value.trim(),route:f.elements.route.value}});
      if(res.error)throw new Error(res.error.message||'Envoi impossible');
      var data=res.data||{};if(data.error)throw new Error(data.error);
      msg.style.color='#15803D';msg.textContent='Notification envoyée : '+n(data.sent)+' téléphone'+(data.sent>1?'s':'')+' touché'+(data.sent>1?'s':'')+' ('+n(data.targeted_shops)+' commerce'+(data.targeted_shops>1?'s':'')+').';
      f.elements.title.value='';f.elements.body.value='';
      await load();
    }catch(x){msg.textContent='Erreur : '+(x.message||'Impossible d’envoyer la notification.')}
    b.disabled=false;b.textContent='Envoyer la notification';
  };
}
// Super Admin branded Stamup email composer (#email).
function emailBroadcasts(){
  var replyCc=(cfg&&cfg.adminEmail)||'hi@stamup.app';
  var senders=[
    ['Stamup <admin@partners.sbmarketing.fr>','Stamup <admin@partners.sbmarketing.fr>'],
    ['Stamup <hi@stamup.app>','Stamup <hi@stamup.app>'],
    ['Stamup <contact@sbmarketing.fr>','Stamup <contact@sbmarketing.fr>']
  ];
  var leadOptions=(state.leads||[]).filter(function(x){return x.email}).map(function(x){
    return'<option value="'+e(x.email)+'">'+e((x.business_name||'Prospect')+' · '+x.email)+'</option>';
  }).join('');
  var includeStores=false;
  box.innerHTML=head('COMMUNICATION','Envoyer un e-mail','Rédigez un e-mail avec l’en-tête et le pied de page officiels Stamup.')+
    '<section class="panel"><div class="panel-head"><div><h2>Composer un e-mail</h2><p>Expéditeur sélectionné automatiquement. Réponses et copie (CC) envoyées à <strong>'+e(replyCc)+'</strong>.</p></div></div>'+
    '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px"><button type="button" class="small-btn" data-email-tpl="app_access">📱 Modèle : Télécharger l’app + Accès téléphone</button></div>'+
    '<form data-admin-email><div class="form-grid">'+
      '<label class="lp-field"><span>Destinataire</span><select name="target"><option value="single_shop">Un commerce (client)</option><option value="all_shops">Tous les commerces ('+state.profiles.length+')</option><option value="lead">Une demande d’accès (prospect)</option><option value="custom">Adresse e-mail libre</option></select></label>'+
      '<label class="lp-field" data-email-shop-wrap><span>Commerce</span><select name="shop_id"><option value="">Choisir un commerce…</option>'+state.profiles.map(function(p){return'<option value="'+e(p.id)+'">'+e((p.business_name||'Commerce')+(p.city?' · '+p.city:''))+'</option>'}).join('')+'</select></label>'+
      '<label class="lp-field" data-email-lead-wrap hidden><span>Demande d’accès</span><select name="lead_email"><option value="">Choisir un prospect…</option>'+leadOptions+'</select></label>'+
      '<label class="lp-field" data-email-to-wrap hidden><span>Adresse e-mail *</span><input name="to" type="text" placeholder="client@commerce.fr (séparées par des virgules si plusieurs)"></label>'+
      '<label class="lp-field"><span>Expéditeur (automatique)</span><select name="from">'+senders.map(function(s){return'<option value="'+e(s[0])+'">'+e(s[1])+'</option>'}).join('')+'</select></label>'+
      '<label class="lp-field"><span>Réponse &amp; CC inclus</span><input name="cc" value="'+e(replyCc)+'" readonly></label>'+
      '<label class="lp-field wide"><span>Objet de l’e-mail *</span><input name="subject" required maxlength="160" placeholder="Ex. Bienvenue sur votre nouvel espace Stamup"></label>'+
      '<label class="lp-field wide"><span>Titre dans l’e-mail</span><input name="heading" maxlength="140" placeholder="Ex. Votre programme de fidélité est prêt"></label>'+
      '<label class="lp-field wide"><span>Message *</span><textarea name="body" rows="6" required maxlength="5000" placeholder="Bonjour,&#10;&#10;Écrivez votre message ici…"></textarea></label>'+
      '<label class="lp-field"><span>Bouton (optionnel)</span><input name="cta_label" maxlength="60" placeholder="Ex. Ouvrir mon espace"></label>'+
      '<label class="lp-field"><span>Lien du bouton (optionnel)</span><input name="cta_url" type="url" placeholder="https://stamup.app/loyalty/dashboard/"></label>'+
    '</div><p class="field-help">Si le destinataire répond, la réponse et une copie (CC) sont envoyées à <strong>'+e(replyCc)+'</strong>.</p>'+
    '<div class="form-actions"><button class="small-btn" type="button" data-email-copy>Copier le HTML</button><button class="lp-primary green" type="submit">Envoyer l’e-mail</button></div><p class="lp-message" data-email-msg role="status"></p></form>'+
    '<details style="margin-top:16px" open><summary style="cursor:pointer;font-weight:700;font-size:13px">Aperçu de l’e-mail (en-tête &amp; pied de page Stamup)</summary><iframe data-email-preview title="Aperçu de l’e-mail Stamup" sandbox style="width:100%;height:520px;margin-top:12px;border:1px solid #e5e7eb;border-radius:14px;background:#F8F7F2"></iframe></details></section>';
  var ef=box.querySelector('[data-admin-email]'),eMsg=ef.querySelector('[data-email-msg]'),previewFrame=box.querySelector('[data-email-preview]');
  var shopWrap=ef.querySelector('[data-email-shop-wrap]'),leadWrap=ef.querySelector('[data-email-lead-wrap]'),toWrap=ef.querySelector('[data-email-to-wrap]');
  function emailHtmlNow(){
    return buildEmailHtml({subject:ef.elements.subject.value.trim(),heading:ef.elements.heading.value.trim(),body:ef.elements.body.value,ctaLabel:ef.elements.cta_label.value.trim(),ctaUrl:ef.elements.cta_url.value.trim(),stores:includeStores});
  }
  function syncEmailTarget(){
    var t=ef.elements.target.value;
    shopWrap.hidden=t!=='single_shop';
    leadWrap.hidden=t!=='lead';
    toWrap.hidden=t!=='custom'&&t!=='lead';
    if(t==='lead'&&ef.elements.lead_email.value)ef.elements.to.value=ef.elements.lead_email.value;
  }
  function drawEmailPreview(){previewFrame.srcdoc=emailHtmlNow()}
  var tplAppBtn=box.querySelector('[data-email-tpl="app_access"]');
  if(tplAppBtn)tplAppBtn.onclick=async function(){
    var t=ef.elements.target.value,shopId=ef.elements.shop_id.value,shopObj=shopId?shopOf(shopId):null,accessUrl='';
    if(t==='single_shop'&&shopId){
      tplAppBtn.disabled=true;tplAppBtn.textContent='Génération du lien téléphone…';
      try{var acc=await invoke({action:'create_simple_access',client_id:shopId});accessUrl=acc&&acc.url||''}
      catch(x){eMsg.style.color='#b45309';eMsg.textContent=(x.message||'Lien standard utilisé.')}
      tplAppBtn.disabled=false;tplAppBtn.textContent='📱 Modèle : Télécharger l’app + Accès téléphone';
    }
    var copy=appAccessEmailCopy(shopObj?shopObj.business_name:'',accessUrl);
    includeStores=true;
    ef.elements.subject.value=copy.subject;
    ef.elements.heading.value=copy.heading;
    ef.elements.body.value=copy.body;
    ef.elements.cta_label.value=copy.ctaLabel;
    ef.elements.cta_url.value=copy.ctaUrl;
    drawEmailPreview();
  };
  ef.elements.target.onchange=syncEmailTarget;
  ef.elements.lead_email.onchange=function(){if(this.value)ef.elements.to.value=this.value};
  ef.oninput=drawEmailPreview;
  syncEmailTarget();drawEmailPreview();
  ef.querySelector('[data-email-copy]').onclick=async function(){
    try{await navigator.clipboard.writeText(emailHtmlNow());eMsg.style.color='#15803D';eMsg.textContent='Code HTML copié ✓'}
    catch(x){eMsg.style.color='#c53939';eMsg.textContent='Copie impossible.'}
  };
  ef.onsubmit=async function(ev){
    ev.preventDefault();eMsg.textContent='';eMsg.style.color='';
    var b=ef.querySelector('[type=submit]'),t=ef.elements.target.value,shopId=ef.elements.shop_id.value,toRaw=ef.elements.to.value.trim();
    if(t==='single_shop'&&!shopId){eMsg.textContent='Sélectionnez un commerce.';return}
    if((t==='custom'||t==='lead')&&!toRaw){eMsg.textContent='Saisissez au moins une adresse e-mail.';return}
    b.disabled=true;b.textContent='Envoi en cours…';
    try{
      var data=await invoke({
        action:'send_custom_email',
        from:ef.elements.from.value,
        reply_to:replyCc,
        cc:[replyCc],
        target:t,
        establishment_id:t==='single_shop'?shopId:null,
        to:t==='custom'||t==='lead'?toRaw.split(/[\s,;]+/).filter(Boolean):[],
        subject:ef.elements.subject.value.trim(),
        heading:ef.elements.heading.value.trim(),
        body:ef.elements.body.value.trim(),
        cta_label:ef.elements.cta_label.value.trim(),
        cta_url:ef.elements.cta_url.value.trim(),
        html:emailHtmlNow()
      });
      var sent=Number((data&&data.sent)!=null?data.sent:1);
      eMsg.style.color='#15803D';eMsg.textContent='E-mail envoyé ✓ ('+n(sent)+' destinataire'+(sent>1?'s':'')+', CC '+replyCc+').';
      ef.elements.subject.value='';ef.elements.heading.value='';ef.elements.body.value='';drawEmailPreview();
    }catch(x){
      eMsg.style.color='#c53939';
      eMsg.textContent='Erreur : '+(x.message||'Impossible d’envoyer l’e-mail.');
    }
    b.disabled=false;b.textContent='Envoyer l’e-mail';
  };
}
function wsCtx(){return{box:box,db:db,state:state,head:head,reload:load,invoke:invoke,buildEmailHtml:buildEmailHtml,appAccessEmailCopy:appAccessEmailCopy,APP_STORES:APP_STORES,cfg:cfg,replyCc:(cfg&&cfg.adminEmail)||'hi@stamup.app'}}
function route(){var r=(location.hash||'#overview').slice(1);return names[r]?r:'overview'}function render(quiet){quiet=quiet===true;var focus=quiet&&document.activeElement&&document.activeElement.matches('[data-scan-search]')?document.activeElement.selectionStart:null,edit=/^#edit\/([0-9a-f-]+)$/i.exec(location.hash),print=/^#print\/([0-9a-f-]+)$/i.exec(location.hash),r=edit||print?'designs':route();cardCount();document.querySelector('[data-page-title]').textContent=names[r];document.querySelectorAll('[data-route]').forEach(function(a){a.classList.toggle('active',a.dataset.route===r)});if(edit)editor(edit[1]);else if(print)printStudio(print[1]);else ({overview:overview,leads:leads,designs:designs,businesses:businesses,create:create,activity:activity,push:pushBroadcasts,email:emailBroadcasts,marketing:function(){window.StamupAdminWorkspace.marketing(wsCtx())},features:function(){window.StamupAdminWorkspace.features(wsCtx())},content:function(){window.StamupAdminWorkspace.content(wsCtx())},reports:function(){window.StamupAdminWorkspace.reports(wsCtx())},seo:function(){window.StamupAdminWorkspace.seo(wsCtx())},credits:function(){window.StamupAdminWorkspace.credits(wsCtx())},chat:function(){window.StamupAdminWorkspace.chat(wsCtx())}}[r])();if(r==='overview'||r==='businesses')bindActions();if(focus!==null){var search=box.querySelector('[data-scan-search]');if(search){search.focus();search.setSelectionRange(focus,focus)}}if(!quiet)document.body.classList.remove('menu-open')}window.LoyaltyLive.soundButton(document.querySelector('[data-sound]'));window.addEventListener('hashchange',render);document.querySelector('[data-menu]').onclick=function(){document.body.classList.toggle('menu-open')};var closer=document.querySelector('[data-menu-close]');if(closer)closer.onclick=function(){document.body.classList.remove('menu-open')};document.querySelectorAll('[data-logout],[data-logout-menu]').forEach(function(b){b.onclick=async function(){await db.auth.signOut();location.replace('/loyalty/')}});load().catch(function(x){box.innerHTML='<div class="notice error">Impossible de charger la plateforme : '+e(x.message)+'</div>'})})();
