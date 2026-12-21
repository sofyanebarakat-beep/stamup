(function(){
  'use strict';
  var config=window.SB_SUPABASE,content=document.querySelector('[data-content]'),state={session:null,profile:null,program:null,version:null,designRequest:null,automation:null,members:[],visits:[],repeats:[],riskEvents:[],rewards:[],features:{loyalty:true},calendar:[],notifications:[],seo:[],seoPlans:[],seoTasks:[],social:[],walletPasses:[],analytics:[],creditBalance:null,creditRequests:[],googleReviews:[],ads:[],staff:[],staffMembership:null,chatMessages:[]},dirty=false,lastData='';
  if(!config||!window.supabase)return;
  // One-time access link (#access=…). Opened from the admin (&admin=1), the shop's session stays in this tab
  // so the admin is not signed out in the others.
  var access=new URLSearchParams(location.hash.slice(1)),accessToken=access.get('access'),viewKey='sb_loyalty_admin_view',adminView=false;
  try{if(accessToken){if(access.get('admin')==='1')sessionStorage.setItem(viewKey,'1');else sessionStorage.removeItem(viewKey)}adminView=sessionStorage.getItem(viewKey)==='1'}catch(x){}
  var linkError=access.get('error_code')?'#error_code='+access.get('error_code'):''; // expired e-mail link: the login page explains it
  if(accessToken)history.replaceState(null,'',location.pathname);
  var db=window.supabase.createClient(config.url,config.key,{auth:adminView?{persistSession:true,detectSessionInUrl:false,storage:window.sessionStorage,storageKey:'sb-loyalty-admin-view'}:{persistSession:true,detectSessionInUrl:true}});
  var LINK_LOGIN='stamup_link_login'; // id of the shop that signed in from its e-mail link: no password is asked on this device
  function linkLogin(){try{return!!state.session&&localStorage.getItem(LINK_LOGIN)===state.session.user.id}catch(x){return false}}
  async function start(){
    if(accessToken){
      var r=await db.auth.verifyOtp({token_hash:accessToken,type:'magiclink'});
      if(!r.error&&!adminView)try{localStorage.setItem(LINK_LOGIN,r.data.user.id)}catch(x){}
      // Link clicked a second time on a device that is still signed in: open the dashboard anyway.
      var signedIn=r.error&&!adminView&&(await db.auth.getSession()).data.session;
      if(r.error&&!signedIn){content.classList.remove('dashboard-loading');content.removeAttribute('aria-busy');content.innerHTML='<div class="notice error">'+(adminView?'Ce lien a expiré ou a déjà été utilisé. Cliquez à nouveau sur « Ouvrir l’espace » dans l’administration.':'Ce lien a expiré ou a déjà été utilisé. <a href="/loyalty/?lang=fr">Recevez un nouveau lien par e-mail</a> ou écrivez à <a href="mailto:contact@sbmarketing.fr">contact@sbmarketing.fr</a>.')+'</div>';return}
    }
    // Before reading anything: the database then hides the Google reviews from Stamup unless the shop agreed to share them.
    if(adminView&&(await db.auth.getSession()).data.session){var marked=await db.rpc('mark_admin_view');if(marked.error){content.classList.remove('dashboard-loading');content.removeAttribute('aria-busy');content.innerHTML='<div class="notice error">L’espace de ce client n’a pas pu être ouvert. Fermez cet onglet, puis cliquez à nouveau sur « Ouvrir l’espace ».</div>';return}}
    await load();
    if(state.session)window.LoyaltyLive.watch(db,function(){return load(true)});
  }
  var labels={overview:'Vue d’ensemble',card:'Carte de fidélité',customers:'Clients',visits:'Visites',rewards:'Récompenses',qr:'Kit Marketing',email:'E-mail',geopush:'Geo Push',reviews:'Avis Google',magic:'Magic Avis',protection:'Protection anti-fraude',settings:'Paramètres',push:'Notifications push',analytics:'Analytics','seo-geo':'Visibilité & SEO','social-media':'Social Media','content-calendar':'Calendrier',credits:'Crédits',ads:'Publicité',chat:'Messagerie',pack:'Mon pack'};
  // Lucide icons used inside the pages.
  var ICONS={palette:'<path d="M12 22a10 10 0 1 1 10-10c0 2.8-2.2 4-4.5 4H15a2 2 0 0 0-1.4 3.4c.8.9.2 2.6-1.6 2.6z"/><path d="M7.5 11.5h.01M10.5 7.5h.01M15 7.5h.01"/>',tag:'<path d="M12.6 2.6A2 2 0 0 0 11.2 2H4a2 2 0 0 0-2 2v7.2c0 .5.2 1 .6 1.4l8.7 8.7a2.4 2.4 0 0 0 3.4 0l6.6-6.6a2.4 2.4 0 0 0 0-3.4z"/><path d="M7.5 7.5h.01"/>',clock:'<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',clip:'<path d="m21.4 11.1-9.2 9.2a6 6 0 0 1-8.5-8.5l8.6-8.6a4 4 0 0 1 5.6 5.7l-8.6 8.6a2 2 0 0 1-2.8-2.8l8.5-8.5"/>',mic:'<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M19 10v2a7 7 0 0 1-14 0v-2M12 19v3"/>',pencil:'<path d="M21.2 6.8a2.8 2.8 0 0 0-4-4L3.8 16.2 2 22l5.8-1.8z"/><path d="m15 5 4 4"/>',image:'<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>',trophy:'<path d="M8 4h8v5a4 4 0 0 1-8 0V4ZM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8.5 20h7M10 17h4v3h-4z"/>',repeat:'<path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>',bell:'<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',inbox:'<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',info:'<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',alert:'<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4M12 17h.01"/>',check:'<path d="M20 6 9 17l-5-5"/>',refresh:'<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',users:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',gift:'<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7M7.5 8a2.5 2.5 0 0 1 0-5C10 3 12 8 12 8s2-5 4.5-5a2.5 2.5 0 0 1 0 5"/>',qr:'<rect width="5" height="5" x="3" y="3" rx="1"/><rect width="5" height="5" x="16" y="3" rx="1"/><rect width="5" height="5" x="3" y="16" rx="1"/><path d="M21 16h-3a2 2 0 0 0-2 2v3M12 7v3a2 2 0 0 1-2 2H7M16 12h1M12 21v-1"/>',calendar:'<rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4M8 2v4M3 10h18M9 16l2 2 4-4"/>',star:'<path d="M11.5 2.3a.53.53 0 0 1 .95 0l2.31 4.68a2.12 2.12 0 0 0 1.6 1.16l5.16.76a.53.53 0 0 1 .3.9l-3.74 3.64a2.12 2.12 0 0 0-.61 1.88l.88 5.14a.53.53 0 0 1-.77.56l-4.62-2.43a2.12 2.12 0 0 0-1.97 0L6.4 21.01a.53.53 0 0 1-.77-.56l.88-5.14a2.12 2.12 0 0 0-.61-1.88L2.16 9.8a.53.53 0 0 1 .3-.91l5.16-.75a2.12 2.12 0 0 0 1.6-1.16z"/>',shield:'<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>'};
  function icon(name){return'<svg class="i" viewBox="0 0 24 24" aria-hidden="true">'+ICONS[name]+'</svg>'}
  function person(m){var n=[m.first_name,m.last_name].filter(Boolean).join(' ')||m.email||'Client';return'<span class="sbx-person"><span aria-hidden="true">'+esc(initials(n.replace(/@.*/,'')))+'</span><strong>'+esc(n)+'</strong></span>'}
  function esc(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
  function fmt(n){return new Intl.NumberFormat('fr-FR').format(Number(n)||0)}
  function date(v){return v?new Intl.DateTimeFormat('fr-FR',{dateStyle:'medium',timeStyle:'short'}).format(new Date(v)):'—'}
  function initials(v){return String(v||'SB').split(/\s+/).filter(Boolean).slice(0,2).map(function(x){return x[0].toUpperCase()}).join('')}
  function badge(v){return'<span class="badge '+esc(v)+'">'+esc(({active:'Actif',configuring:'Configuration',suspended:'Suspendu',approved:'Validée',pending:'En attente',rejected:'Refusée',available:'Disponible',redeemed:'Utilisée'}[v]||v||'—'))+'</span>'}
  async function q(p){var r=await p;if(r.error)throw r.error;return r.data||[]}
  // quiet: refresh in the background, without animation and without touching a form being filled in.
  async function load(quiet){
    quiet=quiet===true;
    var session=(await db.auth.getSession()).data.session;if(!session){location.replace('/loyalty/'+linkError);return}state.session=session;
    var uid=session.user.id;
    var staffRes=await db.from('client_staff_members').select('*').eq('staff_user_id',uid).eq('status','active').maybeSingle();
    state.staffMembership=(!staffRes.error&&staffRes.data)||null;
    var id=state.staffMembership?state.staffMembership.owner_client_id:uid;
    var all=await Promise.all([
      db.from('butcher_profiles').select('*').eq('id',id).maybeSingle(),db.from('loyalty_programs').select('*').eq('establishment_id',id).maybeSingle(),db.from('loyalty_memberships').select('*').eq('establishment_id',id).eq('is_test',false).order('enrolled_at',{ascending:false}),db.from('loyalty_visits').select('*').eq('establishment_id',id).eq('is_test',false).order('requested_at',{ascending:false}).limit(500),db.from('loyalty_audit_logs').select('id,entity_reference,created_at').eq('establishment_id',id).eq('event_type','duplicate_scan_blocked').order('created_at',{ascending:false}).limit(100),db.from('loyalty_automation_settings').select('*').eq('establishment_id',id).maybeSingle(),db.from('loyalty_audit_logs').select('id,event_type,entity_reference,metadata,created_at').eq('establishment_id',id).in('event_type',['duplicate_scan_blocked','rapid_scan_blocked','scan_limit_reached','scan_too_far','card_limit_reached']).order('created_at',{ascending:false}).limit(250),db.from('client_feature_access').select('*').eq('client_id',id).maybeSingle(),db.from('content_calendar_items').select('*,content_calendar_media(*),content_calendar_feedback(*)').eq('client_id',id).order('scheduled_at',{ascending:true}),db.from('client_notifications').select('*').eq('client_id',id).order('created_at',{ascending:false}).limit(50),db.from('seo_geo_metrics').select('*').eq('client_id',id).order('report_month',{ascending:false}),db.from('social_media_metrics').select('*').eq('client_id',id).order('report_month',{ascending:false}),db.from('loyalty_wallet_passes').select('id,membership_id,status,created_at').order('created_at',{ascending:false}),db.from('client_analytics_entries').select('*').eq('client_id',id).order('entry_date',{ascending:false}).limit(500),db.from('client_credit_balances').select('*').eq('client_id',id).maybeSingle(),db.from('client_credit_requests').select('*').eq('client_id',id).order('created_at',{ascending:false}).limit(200),db.from('client_google_reviews_metrics').select('*').eq('client_id',id).order('report_month',{ascending:false}),db.from('client_ads_entries').select('*').eq('client_id',id).order('entry_date',{ascending:false}).limit(500),db.from('client_staff_members').select('*').eq('owner_client_id',id).order('created_at',{ascending:false}),db.from('client_support_messages').select('*').eq('client_id',id).order('created_at',{ascending:false}).limit(200),db.from('seo_monthly_plans').select('*').eq('client_id',id).order('report_month',{ascending:false}),db.from('seo_client_published_tasks').select('id,client_id,report_month,pillar,title,description,priority,status,publication_status,start_date,due_date,assigned_to,expected_objective,target_url,client_notes,attachments,before_metrics,after_metrics,achieved_result,completed_at,published_at,created_at,updated_at').eq('client_id',id).eq('publication_status','published').order('report_month',{ascending:false}).order('created_at',{ascending:false})
    ]);
    for(var ai=0;ai<4;ai++)if(all[ai].error)throw all[ai].error;
    var clientFeatures=(all[7]&&!all[7].error&&all[7].data)||{loyalty:true};
    state.profile=all[0].data||{business_name:session.user.user_metadata.business_name||'Votre commerce'};state.program=all[1].data||null;state.members=all[2].data||[];state.visits=all[3].data||[];state.repeats=(all[4]&&!all[4].error&&all[4].data)||[];state.automation=(all[5]&&!all[5].error&&all[5].data)||{};state.riskEvents=(all[6]&&!all[6].error&&all[6].data)||[];state.features=state.staffMembership?{loyalty:true,pack:clientFeatures.pack}:clientFeatures;state.calendar=(all[8]&&!all[8].error&&all[8].data)||[];state.notifications=(all[9]&&!all[9].error&&all[9].data)||[];state.seo=(all[10]&&!all[10].error&&all[10].data)||[];state.social=(all[11]&&!all[11].error&&all[11].data)||[];state.walletPasses=(all[12]&&!all[12].error&&all[12].data)||[];state.analytics=(all[13]&&!all[13].error&&all[13].data)||[];state.creditBalance=(all[14]&&!all[14].error&&all[14].data)||null;state.creditRequests=(all[15]&&!all[15].error&&all[15].data)||[];state.googleReviews=(all[16]&&!all[16].error&&all[16].data)||[];state.ads=(all[17]&&!all[17].error&&all[17].data)||[];state.staff=(all[18]&&!all[18].error&&all[18].data)||[];state.chatMessages=((all[19]&&!all[19].error&&all[19].data)||[]).reverse();state.seoPlans=(all[20]&&!all[20].error&&all[20].data)||[];state.seoTasks=(all[21]&&!all[21].error&&all[21].data)||[];
    var anyFeature=false;
    syncNavVisibility();
    syncAlerts();syncCreditsBadge();var unreadChat=state.chatMessages.filter(function(x){return x.sender_role==='admin'&&!x.read_by_client}).length;document.querySelectorAll('[data-chat-count]').forEach(function(x){x.textContent=unreadChat;x.hidden=!unreadChat});checkFirstLoginPassword();
    if(state.program){var v=await db.from('loyalty_program_versions').select('*').eq('program_id',state.program.id).order('version_number',{ascending:false}).limit(1).maybeSingle();state.version=v.data||null;await activateReadyCard();var ws=await db.from('loyalty_wallet_settings').select('enabled,notify_points,notify_rewards').eq('establishment_id',id).maybeSingle();state.walletSettings=(!ws.error&&ws.data)||null;if(state.walletSettings)state.program.wallet_enabled=state.walletSettings.enabled}var design=await db.from('loyalty_card_design_requests').select('*').eq('establishment_id',id).maybeSingle();state.designRequest=design.error?null:design.data;
    if(state.members.length){var ids=state.members.map(function(x){return x.id});var rw=await db.from('loyalty_rewards').select('*').in('membership_id',ids).eq('is_test',false).order('unlocked_at',{ascending:false}).limit(500);state.rewards=rw.data||[]}
    document.querySelectorAll('[data-business]').forEach(function(e){e.textContent=state.profile.business_name});var email=session.user.email||'';document.querySelectorAll('[data-user-email]').forEach(function(e){e.textContent=email||'—'});document.querySelectorAll('[data-user-initials]').forEach(function(e){e.textContent=initials(email.split('@')[0].replace(/[._-]+/g,' '))});document.querySelectorAll('[data-initials]').forEach(function(e){e.textContent=initials(state.profile.business_name)});var locationLabel=document.querySelector('[data-location]'),statusLabel=document.querySelector('[data-program-status]');if(locationLabel)locationLabel.textContent=[state.profile.city,state.profile.postal_code].filter(Boolean).join(' · ')||'Fidélité digitale';if(statusLabel)statusLabel.textContent=state.program?({active:'Programme actif',configuring:'Configuration en cours',suspended:'Programme suspendu'}[state.program.status]||'À configurer'):'À configurer';
    window.LoyaltyLive.announce(scans());syncSupport();
    var data=JSON.stringify([state.profile,state.program,state.version,state.designRequest,state.automation,state.members,state.visits,state.riskEvents,state.rewards,state.creditBalance,state.creditRequests]),changed=data!==lastData;lastData=data;
    document.querySelectorAll('.app-nav [data-route=qr]').forEach(function(a){var locked=!state.program||state.program.status!=='active',lock=a.querySelector('[data-qr-lock]');a.classList.toggle('is-locked',locked);if(lock)lock.toggleAttribute('hidden',!locked)});
    // Posters are only redrawn when the card itself changes, not on each scan.
    var keep=route()==='settings'||route()==='push'||(route()==='qr'&&state.program&&state.program.status==='active'&&posterData===posterKey());
    if(!quiet||(changed&&!dirty&&!keep))render(quiet);
    repairMissingCard();
  }
  function head(k,title,sub,action){return'<header class="view-head"><div><h1>'+title+'</h1>'+(sub?'<p>'+sub+'</p>':'')+'</div>'+(action?'<div class="view-head-actions">'+action+'</div>':'')+'</header>'}
  function stat(label,value,hint,href){var tag=href?'a':'article',val=typeof value==='number'||/^\d+$/.test(String(value))?fmt(value):esc(String(value==null?'—':value));return'<'+tag+' class="stat-card"'+(href?' href="'+href+'"':'')+'><small>'+label+'</small><strong>'+val+'</strong><span>'+hint+'</span></'+tag+'>'}
  function buttonBusy(button,busy,label){if(!button)return;button.disabled=busy;button.classList.toggle('is-loading',busy);if(label)button.textContent=label}
  function toast(message){window.LoyaltyLive.toast(message)}
  function scans(){
    var members={},required=(state.version||{}).points_required;state.members.forEach(function(m){members[m.id]=m});
    function name(m){return m?[m.first_name,m.last_name].filter(Boolean).join(' ')||m.email||'Un client':'Un client'}
    return state.visits.map(function(v){
      var m=members[v.membership_id],prize=state.rewards.filter(function(r){return r.membership_id===v.membership_id&&Math.abs(new Date(r.unlocked_at)-new Date(v.approved_at||v.requested_at))<5000}),won=prize.length>0;
      var party=v.status==='approved'&&m?{name:name(m),count:m.points_balance,required:required,points:v.points_awarded||1,reward:won?prize.map(function(r){return(r.reward_snapshot||{}).description||'sa récompense'}).join(' + '):null,color:(state.program||{}).primary_color}:null;
      return{id:v.id,at:v.requested_at,celebrate:party,text:name(m)+' vient de scanner : '+(v.status==='pending'?'visite à valider':won?'récompense débloquée !':'visite comptée'+(m&&required?' ('+m.points_balance+'/'+required+')':''))};
    }).concat(state.repeats.map(function(x){return{id:x.id,at:x.created_at,text:name(members[x.entity_reference])+' a scanné à nouveau : visite du jour déjà comptée'}}))
      .sort(function(a,b){return new Date(b.at)-new Date(a.at)});
  }
  function enhanceMotion(quiet){var reduced=quiet||window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;content.classList.remove('dashboard-loading','is-switching');content.removeAttribute('aria-busy');content.querySelectorAll('[data-count]').forEach(function(node){var target=Number(node.dataset.count)||0;if(reduced){node.textContent=fmt(target);return}var start=performance.now();function tick(now){var progress=Math.min((now-start)/720,1),eased=1-Math.pow(1-progress,3);node.textContent=fmt(Math.round(target*eased));if(progress<1)requestAnimationFrame(tick)}requestAnimationFrame(tick)});var command=content.querySelector('.loyalty-command');if(command&&!command.querySelector('.program-ring')){var progress=(state.program?35:10)+(state.version?25:0)+(state.designRequest?20:0)+(state.program&&state.program.status==='active'?20:0),ring=document.createElement('div');ring.className='program-ring';ring.setAttribute('aria-label','Configuration du programme à '+progress+' %');ring.innerHTML='<div style="--program-progress:'+progress+'"><span>'+progress+'%</span></div><small>Programme configuré</small>';var old=command.querySelector(':scope > strong');if(old)old.replaceWith(ring);else command.appendChild(ring)}if(!quiet)requestAnimationFrame(function(){content.classList.add('is-ready')})}
  function overview(){var approved=state.visits.filter(function(x){return x.status==='approved'}).length,pending=state.visits.filter(function(x){return x.status==='pending'}).length,available=state.rewards.filter(function(x){return x.status==='available'}).length,limit=window.StamupPacks.customerLimit(state.features);content.innerHTML=head('TABLEAU DE BORD','Bonjour, '+esc(state.profile.business_name),"Voici l'activité de votre programme de fidélité digitale.",'<button class="lp-primary" data-go-card>Configurer ma carte</button>')+'<section class="stats-grid">'+stat('Clients inscrits',state.members.length,limit?'Sur '+fmt(limit)+' max (pack Stamp)':'Illimités · Total du programme')+stat('Visites validées',approved,'Toutes périodes')+stat('Actions en attente',pending,'À traiter')+stat('Récompenses disponibles',available,'Chez vos clients')+'</section><section class="panel"><div class="panel-head"><div><h2>Activité récente</h2><p>Les dernières visites enregistrées.</p></div></div>'+visitsTable(state.visits.slice(0,8))+'</section>';var b=content.querySelector('[data-go-card]');if(b)b.onclick=function(){location.hash='card'}}
  // "Ma carte digitale": the offer on the left, the real card on the right. Stamup prepares and publishes it.
  // Reward ideas: [visits, type, value, text shown on the card].
  var OFFERS=[[10,'free_product',0,'1 café offert'],[8,'percentage_discount',20,'−20 % sur votre achat'],[10,'fixed_discount',5,'5 € offerts']];
  function offerText(points,type,value){
    var amount=new Intl.NumberFormat('fr-FR').format(Number(value)||0);
    return{fixed_discount:amount+' € offerts',percentage_discount:'−'+amount+' % sur votre achat',free_product:'1 produit offert',custom:'Un avantage VIP'}[type];
  }
  function cardStatus(live,waiting){
    var r=state.designRequest,s=(state.program||{}).status;
    if(live)return['active','En ligne','Votre carte est en ligne','Chaque modification enregistrée s’applique tout de suite sur la carte de vos clients.'];
    if(waiting&&r.status==='in_progress')return['in_progress','En préparation','Nous mettons votre carte en ligne','Vous pouvez continuer à la modifier : vos changements sont enregistrés immédiatement.'];
    if(waiting)return['submitted','Demande envoyée','Votre demande est bien reçue','Stamup vérifie votre carte puis la met en ligne. Vous pouvez encore la modifier.'];
    if(s==='suspended')return['suspended','Suspendue','Votre carte est suspendue','Vérifiez votre offre, puis demandez sa remise en ligne.'];
    return null;
  }
  // Card templates: [id, name, colour, design]. Stamup can add more from the super admin.
  var TEMPLATES=[['signature','Signature SB','',{}],['clair','Clair','#FBF7EE',{accent_color:'#111827'}],['vif','Couleur vive','#1D4ED8',{background:'gradient',gradient_to:'#0F172A',accent_color:'#F1CA4B'}],['minimal','Minimal','#FFFFFF',{accent_color:'#111827',corner:'soft',empty_style:'solid',stamp_shape:'rounded'}],['nuit','Nuit dorée','#0B0B0B',{accent_color:'#D4AF37',font:'elegant',background:'lines'}],['nature','Nature','#0F3D2E',{accent_color:'#A3E635',font:'rounded',background:'dots'}],['douceur','Douceur','#FCE7F3',{accent_color:'#DB2777',font:'rounded',stamp_shape:'rounded',empty_style:'soft'}]];
  var TPL_KEYS=['font','corner','background','gradient_to','accent_color','text_color','stamp_shape','empty_style'],shopTemplates=null;
  function tplDesignOf(d){var o={};TPL_KEYS.forEach(function(k){if(d[k]!=null)o[k]=d[k]});return o}
  var SWATCHES=['#0F3D2E','#7A3E1D','#B91C1C','#EA580C','#CA8A04','#15803D','#0F766E','#1D4ED8','#7C3AED','#DB2777'];
  var STAMP_ICONS=[['star', 'Étoile', 'general fidelite'], ['check', 'Coche', 'general valide'], ['heart', 'Cœur', 'general amour'], ['smile', 'Sourire', 'general'], ['coffee', 'Café', 'cafe bar coffee shop salon de the boisson'], ['utensils', 'Couverts', 'restaurant traiteur cantine brasserie'], ['scissors', 'Ciseaux', 'coiffeur coiffure salon couture retouche'], ['bag', 'Sac', 'boutique commerce magasin shopping epicerie'], ['flower', 'Fleur', 'fleuriste fleurs jardin'], ['paw', 'Patte', 'animalerie toilettage veterinaire chien chat'], ['meat', 'Viande', 'boucherie boucher viande steak charcuterie halal'], ['drumstick', 'Volaille', 'volailler poulet rotisserie boucherie'], ['knife', 'Couteau', 'boucherie boucher charcuterie traiteur'], ['fish', 'Poisson', 'poissonnerie poisson fruits de mer sushi'], ['bread', 'Pain', 'boulangerie boulanger pain baguette'], ['croissant', 'Croissant', 'boulangerie viennoiserie patisserie petit dejeuner'], ['cake', 'Gâteau', 'patisserie gateau anniversaire boulangerie'], ['cupcake', 'Cupcake', 'patisserie cupcake dessert gouter'], ['donut', 'Donut', 'patisserie beignet donut gourmandise'], ['cookie', 'Cookie', 'biscuit cookie patisserie gouter'], ['icecream', 'Glace', 'glacier glace sorbet dessert'], ['pizza', 'Pizza', 'pizzeria pizza italien restaurant'], ['burger', 'Burger', 'burger fast food snack restaurant'], ['sandwich', 'Sandwich', 'sandwicherie snack kebab tacos traiteur'], ['chef', 'Toque', 'restaurant chef traiteur cuisine'], ['cheese', 'Fromage', 'fromagerie fromage cremerie epicerie fine'], ['apple', 'Pomme', 'primeur fruits legumes epicerie bio'], ['carrot', 'Carotte', 'primeur legumes maraicher bio marche'], ['leaf', 'Feuille', 'bio vegan nature epicerie herboriste'], ['wine', 'Vin', 'caviste cave vin bar a vin restaurant'], ['beer', 'Bière', 'bar pub biere brasserie'], ['cocktail', 'Cocktail', 'bar cocktail lounge soiree'], ['tea', 'Thé', 'salon de the the infusion epicerie'], ['basket', 'Panier', 'epicerie superette primeur marche courses'], ['comb', 'Peigne', 'coiffeur coiffure barbier salon'], ['razor', 'Rasoir', 'barbier barber rasage homme'], ['mustache', 'Moustache', 'barbier barber homme'], ['lipstick', 'Rouge à lèvres', 'maquillage maquilleuse beaute institut cosmetique'], ['nail', 'Vernis', 'onglerie ongles manucure beaute institut'], ['brush', 'Pinceau', 'maquillage beaute artiste peinture'], ['eye', 'Cils', 'extension de cils sourcils regard beaute institut'], ['mirror', 'Miroir', 'beaute coiffure esthetique salon'], ['perfume', 'Parfum', 'parfumerie parfum cosmetique beaute'], ['lotus', 'Lotus', 'spa massage bien etre yoga zen institut'], ['drop', 'Goutte', 'massage huile spa soin hammam'], ['sparkles', 'Éclat', 'beaute nettoyage pressing soin magie'], ['tooth', 'Dent', 'dentiste dentaire orthodontiste sante'], ['glasses', 'Lunettes', 'opticien lunettes vue optique'], ['pill', 'Pilule', 'pharmacie parapharmacie sante'], ['dumbbell', 'Haltère', 'salle de sport fitness musculation coach'], ['yoga', 'Yoga', 'yoga pilates bien etre danse studio'], ['bike', 'Vélo', 'velo cycle reparation sport'], ['car', 'Voiture', 'garage auto lavage auto carrosserie taxi'], ['wrench', 'Outil', 'garage reparation bricolage plombier atelier'], ['key', 'Clé', 'cordonnerie serrurier double de cles immobilier'], ['shirt', 'Vêtement', 'pret a porter vetements mode boutique friperie'], ['shoe', 'Chaussure', 'chaussures cordonnerie sneakers boutique'], ['gem', 'Bijou', 'bijouterie bijoux joaillerie horlogerie'], ['washer', 'Laverie', 'laverie pressing blanchisserie nettoyage'], ['book', 'Livre', 'librairie livre papeterie bibliotheque presse'], ['music', 'Musique', 'musique disquaire instrument cours concert'], ['camera', 'Photo', 'photographe photo studio impression'], ['phone', 'Téléphone', 'telephonie reparation smartphone informatique'], ['gamepad', 'Manette', 'jeux video console loisirs salle de jeux'], ['bone', 'Os', 'animalerie chien toilettage veterinaire'], ['plant', 'Plante', 'jardinerie plantes fleuriste deco'], ['home', 'Maison', 'immobilier decoration maison bricolage'], ['baby', 'Bébé', 'creche puericulture enfants jouets'], ['palette', 'Palette', 'art atelier peinture galerie tatouage'], ['ticket', 'Ticket', 'cinema spectacle evenement loisirs'], ['truck', 'Livraison', 'livraison demenagement transport'], ['bolt', 'Éclair', 'energie electricien rapide'], ['sun', 'Soleil', 'bronzage solarium ete plage']];
  // Stamp icon: 5 suggestions (the current icon, then icons matching the shop's name), and a search over all of them.
  function norm(v){return String(v||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase()}
  function stampSuggest(current){
    var words=norm(state.profile&&state.profile.business_name).split(/[^a-z]+/).filter(function(w){return w.length>3}),out=[current];
    STAMP_ICONS.forEach(function(x){if(words.some(function(w){return norm(x[2]).split(' ').some(function(k){return k.length>3&&(k.indexOf(w)===0||w.indexOf(k)===0)})})&&out.indexOf(x[0])<0)out.push(x[0])});
    ['star','heart','check','smile','bag','coffee'].forEach(function(k){if(out.indexOf(k)<0)out.push(k)});
    return out.slice(0,5);
  }
  function stampPick(current){
    var top=stampSuggest(current);
    return'<div class="cx-stamp-pick" data-stamp-pick><div class="cx-icon-search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input type="search" data-icon-q placeholder="Rechercher : boucherie, coiffure, pizza, ongles…" aria-label="Rechercher une icône" autocomplete="off"></div>'+
      '<div class="cx-icons" role="radiogroup" aria-label="Icône du tampon">'+STAMP_ICONS.map(function(x){return'<label title="'+esc(x[1])+'" data-k="'+esc(norm(x[1]+' '+x[2]+' '+x[0]))+'"'+(top.indexOf(x[0])<0?' hidden':'')+'><input type="radio" name="stamp_icon" value="'+x[0]+'"'+(x[0]===current?' checked':'')+'><span><svg viewBox="0 0 24 24" aria-hidden="true">'+window.LoyaltyCard.ICONS[x[0]]+'</svg><i class="sbx-sr">'+esc(x[1])+'</i></span><b>'+esc(x[1])+'</b></label>'}).join('')+
      '<button type="button" class="cx-icon-more" data-icon-more>+ '+(STAMP_ICONS.length-5)+' icônes</button></div><p class="cx-icon-empty" data-icon-empty hidden>Aucune icône trouvée. Essayez « restaurant », « beauté » ou « boutique ».</p></div>';
  }
  function bindStampPick(f){
    var box=f.querySelector('[data-stamp-pick]');if(!box)return;var q=box.querySelector('[data-icon-q]'),more=box.querySelector('[data-icon-more]'),all=false;
    function show(){
      var v=norm(q.value).trim(),cur=(f.querySelector('[name=stamp_icon]:checked')||{}).value,top=stampSuggest(cur||'star'),n=0;
      box.querySelectorAll('label[data-k]').forEach(function(l){var val=l.querySelector('input').value,ok=v?v.split(/\s+/).every(function(w){return l.dataset.k.indexOf(w)>=0}):(all||top.indexOf(val)>=0);l.hidden=!ok;if(ok)n++});
      more.hidden=!!v;more.textContent=all?'Moins d’icônes':'+ '+(STAMP_ICONS.length-5)+' icônes';box.querySelector('[data-icon-empty]').hidden=n>0;
    }
    q.addEventListener('input',show);q.addEventListener('keydown',function(ev){if(ev.key==='Enter')ev.preventDefault()});
    more.onclick=function(){all=!all;show()};
    box.addEventListener('change',function(ev){if(ev.target.name==='stamp_icon'&&q.value){q.value='';show()}});
  }
  var REWARD_ICONS=[['gift','Cadeau'],['star','Étoile'],['heart','Cœur'],['coffee','Café'],['trophy','Trophée'],['crown','Couronne']];
  function tierRow(t){t=t||{};return'<div class="cx-tier"><label>À <input type="number" min="1" max="19" inputmode="numeric" data-tier-at value="'+esc(t.at||'')+'" aria-label="Nombre de visites"> visites</label><input data-tier-desc maxlength="120" placeholder="Ex. 1 café offert" value="'+esc(t.description||'')+'" aria-label="Petite récompense"><button type="button" class="cx-tier-del" data-tier-del aria-label="Retirer cette récompense">×</button></div>'}
  function tiersOf(f){return[].slice.call(f.querySelectorAll('.cx-tier')).map(function(r){return{at:Number(r.querySelector('[data-tier-at]').value),description:r.querySelector('[data-tier-desc]').value.trim()}}).filter(function(x){return x.at&&x.description})}
  var cardStep=0,qrStep=0;
  function initSidebarSections(){
    document.querySelectorAll('.app-nav>.sbx-nav-section:not(.sbx-nav-bottom)').forEach(function(section){
      var label=section.querySelector(':scope>.sbx-nav-label');if(!label)return;
      var name=label.textContent.trim(),key=name.toLowerCase().replace(/[^a-z]+/g,'-'),header=document.createElement('div'),items=document.createElement('div'),toggle=document.createElement('button'),activate=document.createElement('a');
      header.className='sbx-nav-section-head';items.className='sbx-nav-items';toggle.className='sbx-nav-section-toggle';toggle.type='button';toggle.setAttribute('aria-expanded','true');toggle.innerHTML='<span>'+esc(name)+'</span><i aria-hidden="true">⌄</i>';activate.className='sbx-nav-activate';activate.textContent='Activer';activate.hidden=true;
      [].slice.call(section.children).forEach(function(child){if(child!==label)items.appendChild(child)});label.replaceWith(header);header.appendChild(toggle);header.appendChild(activate);section.appendChild(items);section.dataset.navSection=key;
      var collapsed=false;try{var saved=localStorage.getItem('sb-nav-'+key);collapsed=saved===null?name==='Services':saved==='closed'}catch(x){collapsed=name==='Services'}
      function set(open){section.classList.toggle('is-collapsed',!open);toggle.setAttribute('aria-expanded',String(open));try{localStorage.setItem('sb-nav-'+key,open?'open':'closed')}catch(x){}}
      set(!collapsed);toggle.onclick=function(){set(section.classList.contains('is-collapsed'))};activate.onclick=function(){set(true)};
    });
    document.querySelectorAll('.app-nav .sbx-nav-new').forEach(function(badge){if(badge.textContent.trim()!=='Nouveau')return;var link=badge.closest('[data-route]'),key=link&&link.dataset.route;if(!key)return;badge.dataset.newRoute=key;try{badge.hidden=localStorage.getItem('sb-nav-seen-'+key)==='1'}catch(x){}});
  }
  function markNavVisited(routeName){var badge=document.querySelector('.sbx-nav-new[data-new-route="'+routeName+'"]');if(!badge)return;badge.hidden=true;try{localStorage.setItem('sb-nav-seen-'+routeName,'1')}catch(x){}}
  function syncNavVisibility(){
    var anyFeature=false;
    document.querySelectorAll('.app-nav [data-route]').forEach(function(a){
      var ok=featureEnabled(a.dataset.route);
      a.hidden=!ok;
      var locked=!!featureKey(a.dataset.route)&&((customApprovalClient()&&!customFeatureActive(a.dataset.route))||(manualClient()&&!featureActive(a.dataset.route)));
      a.classList.toggle('is-feature-locked',locked);
      if(a.hasAttribute('data-feature')&&ok)anyFeature=true;
    });
    document.querySelectorAll('[data-pack-name]').forEach(function(x){x.textContent=window.StamupPacks.get(state.features.pack).name});
    var quickPush=document.querySelector('[data-quick-panel] a[href="#push"]');if(quickPush)quickPush.hidden=!featureEnabled('push');
    var reviewLock=document.querySelector('[data-reviews-lock]');if(reviewLock)reviewLock.toggleAttribute('hidden',manualClient()||state.features.google_reviews===true);
    var revGroup=document.querySelector('[data-reviews-group]');if(revGroup){var rv=revGroup.querySelector('[data-route="reviews"]');revGroup.hidden=!rv||rv.hidden}
    var revSub=document.querySelector('[data-reviews-sub]');if(revSub){var m=revSub.querySelector('[data-route="magic"]');revSub.hidden=!m||m.hidden}
    var serviceNav=document.querySelector('[data-client-services]');if(serviceNav)serviceNav.hidden=!anyFeature;
    document.querySelectorAll('.app-nav>.sbx-nav-section').forEach(function(section){var first=[].slice.call(section.querySelectorAll('a.is-feature-locked[data-route]')).find(function(a){return!a.hidden}),activate=section.querySelector(':scope>.sbx-nav-section-head>.sbx-nav-activate');section.classList.toggle('has-locked',!!first);if(activate){activate.hidden=!first;if(first)activate.href=first.getAttribute('href')}});
  }
  function syncCreditsBadge(){
    var reviewCredits=(state.creditRequests||[]).filter(function(x){return x.status==='in_review'}).length;
    var cs=creditSummary();
    document.querySelectorAll('[data-credits-count]').forEach(function(x){x.textContent=reviewCredits;x.hidden=!reviewCredits});
    document.querySelectorAll('[data-credits-free]').forEach(function(x){
      x.textContent=fmt(cs.remaining);x.title=plural(cs.remaining,'crédit disponible','crédits disponibles');
      x.hidden=!!reviewCredits;
    });
  }
  var ASK_HELP={
    logo:{title:'Pas de logo ou besoin d’aide ?',desc:'L’équipe Stamup peut créer, nettoyer ou ajouter votre logo sur la carte pour vous.',reqTitle:'Logo du commerce · Création / ajout sur la carte',category:'content_change',reqDesc:'Demande envoyée depuis Logo du commerce : merci de créer, nettoyer ou intégrer notre logo sur la carte de fidélité.'},
    card_offer:{title:'Besoin d’aide pour choisir votre offre ?',desc:'L’équipe Stamup peut configurer les tampons et la récompense idéale pour votre commerce.',reqTitle:'Carte fidélité · Aide sur l’offre et les textes',category:'content_change',reqDesc:'Demande envoyée depuis Carte de fidélité : merci de nous aider à configurer l’offre, la récompense et les textes.'},
    qr_poster:{title:'Besoin d’affiches ou de stickers sur mesure ?',desc:'Confiez la préparation de vos visuels QR code ou fichiers d’impression à l’équipe Stamup.',reqTitle:'Kit Marketing · Préparation sur mesure',category:'content_change',reqDesc:'Demande envoyée depuis Kit Marketing : merci de préparer nos affiches ou stickers QR code sur mesure.'},
    push_campaign:{title:'Pas le temps de rédiger vos offres ?',desc:'L’équipe Stamup peut rédiger et préparer votre prochaine campagne de notification.',reqTitle:'Notifications push · Rédaction de campagne',category:'content_change',reqDesc:'Demande envoyée depuis Notifications push : merci de rédiger et préparer une notification pour nos clients.'},
    email_campaign:{title:'Besoin d’envoyer une campagne e-mail sur mesure ?',desc:'Confiez la mise en forme et l’envoi de votre campagne e-mail à l’équipe Stamup.',reqTitle:'E-mail marketing · Envoi de campagne',category:'content_change',reqDesc:'Demande envoyée depuis E-mail marketing : merci de préparer et envoyer cette offre par e-mail à nos clients.'},
    protection_setup:{title:'Besoin d’aide pour la sécurité ou la position ?',desc:'L’équipe Stamup peut vérifier vos réglages anti-fraude et la géolocalisation avec vous.',reqTitle:'Protection anti-fraude · Aide à la configuration',category:'other',reqDesc:'Demande envoyée depuis Protection anti-fraude : merci de nous aider à régler la sécurité et la position du commerce.'},
    settings_setup:{title:'Besoin d’aide pour votre fiche ou position ?',desc:'Demandez à l’équipe Stamup de compléter vos informations ou de vérifier votre position.',reqTitle:'Paramètres · Mise à jour fiche commerce',category:'other',reqDesc:'Demande envoyée depuis Paramètres : merci de nous aider à configurer les informations ou la position du commerce.'}
  };
  var CREDIT_APPROVED='✓ Parfait, c’est validé pour moi !';
  function plural(n,one,many){return fmt(n)+' '+(n>1?many:one)}
  // The monthly free credits are used first; anything above the monthly quota was bought and never expires.
  function creditSummary(){
    var bal=state.creditBalance;
    var quota=bal&&bal.monthly_free!=null?Math.max(0,Number(bal.monthly_free)||0):10;
    var total=bal?Math.max(0,Number(bal.credits_total)||0):quota;
    var used=bal?Math.max(0,Number(bal.credits_used)||0):0;
    var pendingReserved=(state.creditRequests||[]).reduce(function(acc,r){
      return acc+((['pending','in_progress','in_review'].indexOf(r.status)>=0&&!r.credits_charged)?Number(r.credits_cost!=null?r.credits_cost:1):0);
    },0);
    var remaining=Math.max(0,total-used-pendingReserved),extraLeft=Math.min(Math.max(0,total-quota),remaining),renewsOn='';
    // period_start exists once the monthly refill is active in the database.
    if(bal&&bal.period_start&&quota){
      var now=new Date(),next=new Date(now.getFullYear(),now.getMonth()+1,1);
      renewsOn='1er '+new Intl.DateTimeFormat('fr-FR',{month:'long'}).format(next);
    }
    return{total:total,used:used,quota:quota,pendingReserved:pendingReserved,remaining:remaining,extraLeft:extraLeft,freeLeft:remaining-extraLeft,renewsOn:renewsOn};
  }
  function splitCreditAttachments(desc){
    var raw=String(desc||''),idx=raw.indexOf('\n\nPièces jointes :\n');
    if(idx<0)return{text:raw,files:[]};
    var text=raw.slice(0,idx),lines=raw.slice(idx+18).split('\n'),files=[];
    lines.forEach(function(l){
      var m=/^-\s+(.+?)\s+\|\s+(https?:\/\/\S+)$/.exec(l.trim());
      if(m){
        var url=m[2],name=m[1];
        var isAudio=/\.(webm|m4a|mp3|ogg|wav)(\?|$)/i.test(url)||/note\s*vocale|audio/i.test(name);
        files.push({name:name,url:url,isAudio:isAudio,isImage:!isAudio&&/\.(png|jpe?g|webp)(\?|$)/i.test(url)});
      }
    });
    return{text:text,files:files};
  }
  function formatCreditDescription(text,files){
    var clean=String(text||'').trim();
    if(!files||!files.length)return clean;
    return clean+'\n\nPièces jointes :\n'+files.map(function(f){return'- '+f.name+' | '+f.url}).join('\n');
  }
  function renderCreditAttachments(files){
    if(!files||!files.length)return'';
    return'<div class="cr-task-files">'+files.map(function(f){
      if(f.isAudio)return'<div class="cr-task-file" style="flex-wrap:wrap">'+icon('mic')+'<span>'+esc(f.name)+'</span><audio class="cr-audio-player" controls src="'+esc(f.url)+'"></audio></div>';
      return'<a class="cr-task-file" href="'+esc(f.url)+'" target="_blank" rel="noopener">'+(f.isImage?'<img src="'+esc(f.url)+'" alt="">':icon('clip'))+'<span>'+esc(f.name)+'</span></a>';
    }).join('')+'</div>';
  }
  async function uploadCreditFile(file){
    if(!/^(image\/(png|jpeg|webp)|application\/pdf|audio\/(webm|mp4|mpeg|ogg|wav|x-m4a))/.test(file.type))throw new Error('Format accepté : PNG, JPG, WebP, PDF ou audio.');
    if(file.size>8*1024*1024)throw new Error('Fichier trop lourd (8 Mo maximum).');
    var cid=(state.staffMembership?state.staffMembership.owner_client_id:state.session.user.id);
    var safe=String(file.name||'fichier').replace(/[^a-zA-Z0-9._-]+/g,'-').slice(-50);
    var path=cid+'/credits/'+Date.now()+'-'+safe;
    var up=await db.storage.from('butcher-media').upload(path,file,{contentType:file.type||'application/octet-stream',cacheControl:'31536000',upsert:false});
    if(up.error)throw up.error;
    return{name:file.name,url:db.storage.from('butcher-media').getPublicUrl(path).data.publicUrl,isImage:/^image\//.test(file.type),isAudio:/^audio\//.test(file.type)};
  }
  function parseAdminReplyPreview(reply,fallbackUrl){
    var raw=String(reply||''),lines=raw.split('\n'),cleanLines=[],imageUrl='',linkUrl='',ctaUrl='',ctaLabel='';
    lines.forEach(function(line){
      var mp=/^\s*Aperçu\s+r[ée]sultat\s*:\s*(https?:\/\/\S+)\s*$/i.exec(line);
      var ml=/^\s*Lien(?:\s*\[([^\]]+)\])?\s*:\s*(https?:\/\/\S+)\s*$/i.exec(line);
      if(mp){
        var u=mp[1];
        if(/\.(png|jpe?g|webp|gif)(\?|$)/i.test(u))imageUrl=u;
        else linkUrl=u;
      }else if(ml){
        ctaLabel=(ml[1]||'').trim();ctaUrl=ml[2];
      }else{
        cleanLines.push(line);
      }
    });
    if(!imageUrl&&!linkUrl&&!ctaUrl){
      var urls=raw.match(/https?:\/\/[^\s<>"')]+/g)||[];
      urls.forEach(function(u){
        if(!imageUrl&&/\.(png|jpe?g|webp|gif)(\?|$)/i.test(u))imageUrl=u;
        else if(!linkUrl)linkUrl=u;
      });
    }
    if(!linkUrl&&fallbackUrl&&/^https?:\/\//i.test(fallbackUrl))linkUrl=fallbackUrl;
    return{text:cleanLines.join('\n').trim(),imageUrl:imageUrl,linkUrl:linkUrl,ctaUrl:ctaUrl,ctaLabel:ctaLabel};
  }
  function openCreditPreviewModal(imageUrl,title,reqId,canApprove){
    var old=document.getElementById('ws-credit-preview');if(old)old.remove();
    var wrap=document.createElement('div');wrap.id='ws-credit-preview';
    wrap.innerHTML='<div class="ws-modal-backdrop" data-cp-close></div><article class="ws-modal" role="dialog" aria-modal="true" style="max-width:740px"><button type="button" class="ws-close" data-cp-close aria-label="Fermer">×</button><h2>'+esc(title||'Aperçu')+'</h2><div class="cr-preview-stage"><img src="'+esc(imageUrl)+'" alt="Aperçu du résultat"></div><div style="display:flex;gap:10px;justify-content:space-between;align-items:center;flex-wrap:wrap;margin-top:14px"><a class="lp-secondary" href="'+esc(imageUrl)+'" target="_blank" rel="noopener">Ouvrir en plein écran</a>'+(canApprove&&reqId?'<button type="button" class="lp-primary" data-cp-approve>C’est bon, je valide</button>':'<button type="button" class="lp-primary" data-cp-close>Fermer</button>')+'</div></article>';
    document.body.appendChild(wrap);
    function close(){wrap.remove()}
    wrap.querySelectorAll('[data-cp-close]').forEach(function(b){b.onclick=close});
    var appBtn=wrap.querySelector('[data-cp-approve]');
    if(appBtn){
      appBtn.onclick=async function(){
        appBtn.disabled=true;appBtn.textContent='Validation…';
        var r=await db.rpc('client_reply_credit_request',{p_request_id:reqId,p_feedback:CREDIT_APPROVED});
        if(r.error){appBtn.disabled=false;appBtn.textContent='C’est bon, je valide';toast('Erreur : '+r.error.message);return}
        close();toast('Résultat validé');creditsTab='follow';creditsFollowId=reqId;await load();
      };
    }
  }
  function creditFileChip(f,n){
    return'<span class="cr-file-chip">'+(f.isImage?'<img src="'+esc(f.url)+'" alt="">':icon(f.isAudio?'mic':'clip'))+'<span>'+esc(f.name)+'</span><button type="button" data-file-del="'+n+'" aria-label="Retirer '+esc(f.name)+'">×</button></span>';
  }
  function openCreditConfirmModal(opts){
    var old=document.getElementById('ws-credit-confirm');if(old)old.remove();
    var sum=creditSummary(),files=(opts.files||[]).slice(),lowSolde=sum.remaining<1;
    var wrap=document.createElement('div');wrap.id='ws-credit-confirm';
    wrap.innerHTML='<div class="ws-modal-backdrop" data-cc-close></div><article class="ws-modal" role="dialog" aria-modal="true" aria-label="'+esc(opts.title)+'" style="max-width:520px"><button type="button" class="ws-close" data-cc-close aria-label="Fermer">×</button><h2>'+esc(opts.title)+'</h2>'+
      '<div class="cr-confirm-box">'+
        '<label class="lp-field"><span>Ce que vous souhaitez</span><textarea name="cc_desc" rows="5" maxlength="3000">'+esc(opts.description||'')+'</textarea></label>'+
        '<div class="cr-attach"><label class="small-btn">'+icon('clip')+'Joindre un fichier<input type="file" class="sbx-sr" accept="image/png,image/jpeg,image/webp,application/pdf" multiple data-cc-file></label><small class="ws-muted" data-cc-upmsg role="status"></small></div>'+
        '<div class="cr-files-list" data-cc-files></div>'+
        '<p class="ws-muted">'+(lowSolde?'Vous n’avez plus de crédit'+(sum.renewsOn?' avant le '+sum.renewsOn:'')+'.':'Cette demande utilise 1 crédit sur les '+fmt(sum.remaining)+' disponibles. Il vous est rendu si la demande est annulée.')+'</p>'+
        '<p class="lp-message" data-cc-msg role="alert"></p>'+
        '<div class="cr-modal-actions"><button type="button" class="lp-secondary" data-cc-close>Annuler</button>'+(lowSolde?'':'<button type="button" class="lp-primary" data-cc-send>Envoyer la demande</button>')+'</div>'+
      '</div></article>';
    document.body.appendChild(wrap);
    function close(){wrap.remove()}
    wrap.querySelectorAll('[data-cc-close]').forEach(function(b){b.onclick=close});
    var filesEl=wrap.querySelector('[data-cc-files]'),upMsg=wrap.querySelector('[data-cc-upmsg]');
    function drawFiles(){
      filesEl.innerHTML=files.map(creditFileChip).join('');
      filesEl.querySelectorAll('[data-file-del]').forEach(function(b){b.onclick=function(){files.splice(Number(b.dataset.fileDel),1);drawFiles()}});
    }
    drawFiles();
    wrap.querySelector('[data-cc-file]').onchange=async function(){
      var list=[].slice.call(this.files||[]),failed='';this.value='';if(!list.length)return;
      upMsg.textContent='Envoi du fichier…';
      for(var i=0;i<list.length;i++){try{files.push(await uploadCreditFile(list[i]))}catch(x){failed=x.message}}
      upMsg.textContent=failed;drawFiles();
    };
    var sendBtn=wrap.querySelector('[data-cc-send]'),msgEl=wrap.querySelector('[data-cc-msg]'),descEl=wrap.querySelector('[name="cc_desc"]');
    if(sendBtn)sendBtn.onclick=async function(){
      var desc=descEl.value.trim();
      msgEl.textContent='';
      if(desc.length<3){msgEl.textContent='Ajoutez un peu plus de détails.';descEl.focus();return}
      buttonBusy(sendBtn,true,'Envoi…');
      var res=await saveCreditFollowup({title:opts.title,category:opts.category,credits_cost:1,description:formatCreditDescription(desc,files)});
      if(res.error){buttonBusy(sendBtn,false,'Envoyer la demande');msgEl.textContent=res.error.message;return}
      close();
      if(opts.onDone)opts.onDone(res.data);
    };
  }
  function askDoneHtml(){
    return'<span class="cx-ask-done">Demande envoyée</span><a class="small-btn" href="#credits" data-go-credits-track>Suivre la demande</a>';
  }
  async function saveCreditFollowup(opts){
    var cid=(state.staffMembership?state.staffMembership.owner_client_id:state.session.user.id);
    var payload={
      client_id:cid,
      created_by:state.session.user.id,
      title:opts.title,
      category:opts.category||'content_change',
      priority:opts.priority||'normal',
      page_url:opts.page_url||null,
      description:opts.description,
      status:'pending',
      credits_cost:Math.max(1,Number(opts.credits_cost)||1),
      credits_charged:false
    };
    var r=await db.from('client_credit_requests').insert(payload).select().maybeSingle();
    if(r.error){
      // Fallback insert without select() in case RLS restricts RETURNING on insert
      var r2=await db.from('client_credit_requests').insert(payload);
      if(r2.error){
        var errMsg=String(r2.error.message||'');
        if(/row-level security/i.test(errMsg)){
          if(window.console&&console.warn)console.warn('[Stamup Credits RLS]',errMsg);
          return{error:{message:'Envoi impossible pour le moment sur ce compte. Contactez l’équipe Stamup ou réessayez dans un instant.'}};
        }
        return{error:r2.error};
      }
    }
    var row=(r.data)||Object.assign({id:'tmp-'+Date.now(),created_at:new Date().toISOString()},payload);
    var fresh=await db.from('client_credit_requests').select('*').eq('client_id',cid).order('created_at',{ascending:false}).limit(200);
    if(!fresh.error&&Array.isArray(fresh.data)&&fresh.data.length){
      state.creditRequests=fresh.data;
      row=fresh.data[0];
    }else{
      state.creditRequests=[row].concat(state.creditRequests||[]);
    }
    creditsTab='follow';creditsFilter='all';creditsFollowId=row.id;creditsFlashId=row.id;
    syncNavVisibility();syncCreditsBadge();
    return{data:row};
  }
  function askStamupBox(key){
    var cfg=ASK_HELP[key];if(!cfg)return'';
    var sum=creditSummary();
    var existing=(state.creditRequests||[]).find(function(r){return r.title===cfg.reqTitle&&['pending','in_progress','in_review'].indexOf(r.status)>=0});
    return'<div class="cx-ask-box" data-ask-box="'+esc(key)+'"><div class="cx-ask-copy"><div class="cx-ask-top"><strong>'+esc(cfg.title)+'</strong><small>1 crédit sur '+fmt(sum.remaining)+'</small></div><p>'+esc(cfg.desc)+'</p></div><div class="cx-ask-actions" data-ask-actions>'+(existing?askDoneHtml():'<button type="button" class="lp-secondary" data-ask-team="'+esc(key)+'">Demander à l’équipe Stamup</button>')+'</div></div>';
  }
  function bindAskStamup(root){
    if(!root)return;
    root.querySelectorAll('[data-ask-team]').forEach(function(btn){
      btn.onclick=function(){
        var key=btn.dataset.askTeam,cfg=ASK_HELP[key];if(!cfg)return;
        var boxEl=btn.closest('[data-ask-box]'),actionsEl=boxEl&&boxEl.querySelector('[data-ask-actions]');
        var shop=state.profile&&state.profile.business_name?' ('+state.profile.business_name+')':'';
        openCreditConfirmModal({
          title:cfg.reqTitle,
          category:cfg.category,
          description:cfg.reqDesc+shop,
          onDone:function(){
            if(actionsEl)actionsEl.innerHTML=askDoneHtml();
            toast('Demande envoyée à Stamup');
          }
        });
      };
    });
    root.querySelectorAll('[data-go-credits-track]').forEach(function(a){
      a.onclick=function(){creditsTab='follow';creditsFilter='all'};
    });
  }
  function guideBox(title,text,anim,compact){
    return'<div class="cx-guide'+(compact?' is-compact':'')+'">'+(compact?'<div class="cx-guide-anim" aria-hidden="true">'+anim+'</div><div class="cx-guide-copy"><span class="cx-guide-tag">Guide</span><h3>'+title+'</h3><p>'+text+'</p></div>':'<div class="cx-guide-copy"><span class="cx-guide-tag">Guide</span><h3>'+title+'</h3><p>'+text+'</p></div><div class="cx-guide-anim" aria-hidden="true">'+anim+'</div>')+'</div>';
  }
  function walletPassSet(){
    var mIds={};(state.members||[]).forEach(function(m){mIds[m.id]=true});
    var active={};(state.walletPasses||[]).forEach(function(p){if(mIds[p.membership_id]&&p.status!=='error')active[p.membership_id]=p});
    return active;
  }
  function walletCount(){return Object.keys(walletPassSet()).length}
  function walletGeoNotice(compact){
    var walletOn=!state.program||state.program.wallet_enabled!==false;
    if(!walletOn)return'<div class="gw-status-bar is-off"><span>Google Wallet désactivé pour vos clients</span><a href="#card">Activer</a></div>';
    if(hasPosition())return'<div class="gw-status-bar is-ready"><span>Google Wallet actif · Rappels à proximité (GPS) prêts</span>'+(compact?'':'<a href="#geopush">Geo Push</a>')+'</div>';
    return'<div class="gw-status-bar is-warn"><span>Google Wallet actif · Position GPS manquante pour les rappels à proximité</span><a href="#settings">Configurer GPS</a></div>';
  }
  function walletCardPreviewHtml(opts){
    opts=opts||{};
    var shop=opts.business_name||'Votre commerce',cardName=opts.name||'Ma carte de fidélité',pts=Number(opts.points_required)||10,have=Math.min(3,Math.max(1,pts-1)),reward=opts.reward_description||'Votre récompense fidélité',logo=opts.logo||'';
    var mark=logo&&!/\.svg(\?|$)/i.test(logo)?'<img src="'+esc(logo)+'" alt="">':'<img src="/images/stamup-brand/wallet/stamup-wallet-icon.png" alt="Stamup">';
    return'<div class="gw-pass" role="img" aria-label="Aperçu Google Wallet Stamup">'+
      '<div class="gw-pass-head"><span class="gw-pass-logo">'+mark+'</span><div><small>'+esc(shop)+'</small><strong>'+esc(cardName)+'</strong></div></div>'+
      '<div class="gw-pass-row"><span><small>Tampons</small><b>'+have+' / '+pts+'</b></span><span><small>Récompense</small><b>'+esc(reward)+'</b></span></div>'+
      '<div class="gw-pass-qr"><span></span><small>Code QR membre</small></div>'+
      '<div class="gw-pass-hero"><img src="/images/stamup-brand/wallet/stamup-wallet-hero.png" alt=""></div>'+
    '</div>';
  }
  function card(){
    var p=state.program||{},v=state.version||{},r=state.designRequest,live=p.status==='active',waiting=!!r&&r.status!=='ready',status=cardStatus(live,waiting);
    var points=v.points_required||10,type=v.reward_type||'fixed_discount',value=v.id?v.reward_value:5,logo=state.profile.logo_url||'';
    var action=live?'Enregistrer les modifications':waiting?'Enregistrer':p.status==='suspended'?'Enregistrer et réactiver la carte':'Enregistrer et activer la carte';
    var STEPS=['Tampons','Récompense','Logo','Nom & règles','Parrainage'];
    if(cardStep<0||cardStep>=STEPS.length)cardStep=0;
    function step(n,title,sub){return'<div class="cx-step"><span>'+n+'</span><div><h3>'+title+'</h3><p>'+sub+'</p></div></div>'}
    function paneFoot(idx){
      return'<div class="cx-board-foot">'+(idx>0?'<button type="button" class="small-btn" data-board-go="'+(idx-1)+'">← Précédent</button>':'<span></span>')+'<span>Étape '+(idx+1)+' / '+STEPS.length+'</span>'+(idx<STEPS.length-1?'<button type="button" class="lp-secondary" data-board-go="'+(idx+1)+'">Suivant →</button>':'<span></span>')+'</div>';
    }
    var gStamps='<div class="cx-anim-stamps"><div class="cx-anim-dots"><i class="is-f">✓</i><i class="is-f">✓</i><i class="is-f">✓</i><i class="is-f">✓</i><b>'+icon('gift')+'</b></div><span class="cx-anim-caption" data-guide-stamps>'+points+' visites = 1 récompense</span></div>';
    var gReward='<div class="cx-anim-reward"><b>'+icon('gift')+'</b><span><small>Cadeau affiché sur la carte</small><strong data-guide-reward>'+esc(v.reward_description||offerText(points,type,value))+'</strong></span></div>';
    var gLogo='<div class="cx-anim-logo"><div class="cx-anim-logo-slot" data-guide-logo>'+(logo?'<img src="'+esc(logo)+'" alt="">':icon('image'))+'</div><div class="cx-anim-logo-lines"><i></i><i></i></div></div>';
    var gText='<div class="cx-anim-text"><b data-guide-title>'+esc(p.name||'Ma carte de fidélité')+'</b><small>Conditions : valable en boutique</small></div>';
    var gRef='<div class="cx-anim-ref"><span>Client</span><i></i><span>Ami</span><i></i><em>+1 tampon</em></div>';
    var hasTiers=!!(v.extra_rewards&&v.extra_rewards.length);
    var boardNav='<div class="cx-board-nav" role="tablist" aria-label="Étapes de la carte">'+STEPS.map(function(label,idx){return'<button type="button" role="tab" aria-selected="'+(cardStep===idx)+'" class="cx-board-tab'+(cardStep===idx?' is-active':'')+'" data-board-tab="'+idx+'"><i>'+(idx+1)+'</i><span>'+label+'</span></button>'}).join('')+'<button type="button" class="small-btn cx-board-preview-btn" data-go-preview>Aperçu</button></div>';
    var form='<form class="panel offer-form cx-form cx-board" data-offer-form novalidate>'+boardNav+
      '<section class="cx-board-pane'+(cardStep===0?' is-active':'')+'" data-board-pane="0"'+(cardStep===0?'':' hidden')+'>'+
        guideBox('Comment fonctionnent les tampons ?','Chaque passage validé en caisse ajoute 1 tampon. Une fois la carte remplie, votre client gagne sa récompense.',gStamps)+
        step(1,'Tampons','Combien de tampons avant la récompense ?')+
        '<div class="cx-stamps"><button type="button" class="cx-round" data-stamp="-1" aria-label="Un tampon de moins">−</button><output data-stamp-count>'+points+'</output><button type="button" class="cx-round" data-stamp="1" aria-label="Un tampon de plus">+</button><input type="range" name="points_required" min="3" max="20" step="1" value="'+points+'" aria-label="Nombre de tampons"></div>'+
        '<div class="cx-presets">'+[5,8,10,12,15].map(function(x){return'<button type="button" data-points="'+x+'">'+x+'</button>'}).join('')+'</div>'+paneFoot(0)+'</section>'+
      '<section class="cx-board-pane'+(cardStep===1?' is-active':'')+'" data-board-pane="1"'+(cardStep===1?'':' hidden')+'>'+
        guideBox('Quelle récompense choisir ?','Choisissez une offre simple qui donne envie de revenir (café offert, −20 %, 5 €…).',gReward)+
        step(2,'Récompense','Sélectionnez une idée prête ou écrivez la vôtre.')+
        '<div class="offer-ideas cx-ideas" role="group" aria-label="Idées de récompenses">'+OFFERS.map(function(o,i){return'<button type="button" data-offer="'+i+'"><strong>'+o[3]+'</strong><small>après '+o[0]+' visites</small></button>'}).join('')+'</div>'+
        '<div class="form-grid"><label class="lp-field"><span>Type de récompense</span><select name="reward_type">'+[['free_product','Produit offert'],['percentage_discount','Réduction en pourcentage'],['fixed_discount','Réduction en euros'],['custom','Sur mesure']].map(function(o){return'<option value="'+o[0]+'"'+(o[0]===type?' selected':'')+'>'+o[1]+'</option>'}).join('')+'</select></label>'+
        '<label class="lp-field" data-value-field><span data-value-label>Montant</span><input name="reward_value" type="number" min="0" step="0.01" inputmode="decimal" value="'+esc(value)+'"></label>'+
        '<label class="lp-field wide"><span>Texte de la récompense</span><input name="reward_description" required minlength="2" maxlength="300" placeholder="Ex. 1 menu du midi offert, 1 brushing offert, −15 % sur la carte…" value="'+esc(v.reward_description||offerText(points,type,value))+'"></label></div>'+
        '<details class="cx-tiers-details"'+(hasTiers?' open':'')+'><summary>Petites récompenses en chemin <em>optionnel</em></summary><div class="cx-tiers"><p class="cx-sub">Ex. un café offert à 5 visites, puis la grande récompense à la fin de la carte. 3 au maximum.</p><div data-tiers>'+(v.extra_rewards||[]).map(tierRow).join('')+'</div><button type="button" class="small-btn" data-tier-add>+ Ajouter une petite récompense</button></div></details>'+askStamupBox('card_offer')+paneFoot(1)+'</section>'+
      '<section class="cx-board-pane'+(cardStep===2?' is-active':'')+'" data-board-pane="2"'+(cardStep===2?'':' hidden')+'>'+
        guideBox('Où apparaît votre logo ?','Votre logo s’affiche en haut de la carte digitale de vos clients et sur vos affiches QR code.',gLogo)+
        step(3,'Logo du commerce','Ajoutez votre logo sur le modèle officiel Stamup.')+
        '<div class="cx-logo"><div class="cx-logo-box" data-logo-box>'+(logo?'<img src="'+esc(logo)+'" alt="Votre logo">':icon('image'))+'</div><div><b>Logo</b><p>PNG, JPG ou WebP · 3 Mo maximum · fond transparent conseillé</p><div class="cx-logo-actions"><label class="lp-secondary cx-upload">'+(logo?'Changer le logo':'Ajouter votre logo')+'<input type="file" accept="image/png,image/jpeg,image/webp" data-logo-file hidden></label><button type="button" class="small-btn" data-logo-remove'+(logo?'':' hidden')+'>Retirer</button></div></div></div>'+
        askStamupBox('logo')+
        '<input type="hidden" name="primary_color" value="#F1CA4B">'+paneFoot(2)+'</section>'+
      '<section class="cx-board-pane'+(cardStep===3?' is-active':'')+'" data-board-pane="3"'+(cardStep===3?'':' hidden')+'>'+
        guideBox('Titre et conditions de la carte','Le nom identifie votre carte en haut de l’écran. Les conditions en bas évitent toute confusion en caisse.',gText)+
        step(4,'Nom et conditions','Ce qui s’affiche en haut et en bas de la carte.')+
        '<div class="form-grid"><label class="lp-field wide"><span>Nom de la carte</span><input name="program_name" required minlength="2" maxlength="120" value="'+esc(p.name||'Ma carte de fidélité')+'"></label>'+
        '<label class="lp-field wide"><span>Conditions</span><textarea name="terms" rows="2" maxlength="500">'+esc(v.id?v.terms||'':'Valable sur le prochain achat. Non cumulable.')+'</textarea></label></div>'+paneFoot(3)+'</section>'+
      '<section class="cx-board-pane'+(cardStep===4?' is-active':'')+'" data-board-pane="4"'+(cardStep===4?'':' hidden')+'>'+
        guideBox('Comment fonctionne le parrainage ?','Un client partage son lien à un ami. Quand l’ami fait sa première vraie visite en boutique, les deux gagnent 1 tampon.',gRef)+
        step(5,'Parrainage','Vos clients font venir leurs amis.')+
        '<label class="cx-switch"><input type="checkbox" name="referral_enabled"'+(p.referral_enabled===false?'':' checked')+'><span aria-hidden="true"></span><b>Activer le parrainage</b></label><p class="cx-sub">Chaque client reçoit un lien à partager. Quand un ami s’inscrit et fait sa <b>première vraie visite</b>, les deux gagnent 1 tampon.</p>'+
        '<label class="cx-switch" style="margin-top:14px"><input type="checkbox" name="wallet_enabled"'+(p.wallet_enabled===false?'':' checked')+'><span aria-hidden="true"></span><b>Afficher « Ajouter à Google Wallet » sur la carte</b></label><p class="cx-sub">Vos clients enregistrent la carte dans Google Wallet et reçoivent leurs tampons en direct.</p>'+paneFoot(4)+'</section>'+
      '<div class="cx-save'+(live?'':' is-final')+'" data-card-save'+(live||cardStep===STEPS.length-1?'':' hidden')+'><p>'+(live?icon('check')+'Les changements s’appliquent tout de suite chez vos clients.':'Dernière étape : vérifiez l’aperçu, puis enregistrez votre carte.')+'</p><button class="lp-primary green offer-submit" type="submit">'+action+'</button></div><p class="lp-message" role="alert" data-form-message></p></form>';
    content.innerHTML=head('','Carte de fidélité','Configurez votre carte étape par étape, simplement depuis votre téléphone.')+
      (status?'<section class="panel card-request"><div><span class="badge '+status[0]+'">'+status[1]+'</span><h2>'+status[2]+'</h2><p>'+status[3]+'</p></div>'+(live?'<a class="lp-primary" href="#qr">Voir mon Kit Marketing</a>':'')+'</section>':'')+
      '<div class="offer-layout">'+form+'<aside class="phone-preview" aria-label="Aperçu de votre carte sur le téléphone d’un client"><div class="cx-prev-tabs" role="tablist" aria-label="Type d’aperçu"><button type="button" role="tab" aria-selected="true" class="is-active" data-prev-mode="web">Carte web</button><button type="button" role="tab" aria-selected="false" data-prev-mode="wallet">Google Wallet</button></div><div class="phone"><div class="phone-screen"><div class="phone-bar"><span>9:41</span><svg viewBox="0 0 26 13" aria-hidden="true"><rect x="1" y="1" width="21" height="11" rx="3"/><path d="M24.5 5v3"/><rect x="3.5" y="3.5" width="13" height="6" rx="1" fill="#fff" stroke="none"/></svg></div><div class="phone-url" data-prev-url>stamup.app</div><div data-preview></div></div></div>'+walletGeoNotice(true)+'<p class="cx-preview-note">Aperçu en direct · '+(live?'vos clients verront ces changements dès l’enregistrement':'la carte de vos clients après sa mise en ligne')+'</p></aside></div>';
    var f=content.querySelector('[data-offer-form]'),preview=content.querySelector('[data-preview]'),prevUrl=content.querySelector('[data-prev-url]'),msg=f.querySelector('[data-form-message]'),prevMode='web';
    f.dataset.logo=logo;
    function setCardStep(idx){
      cardStep=Math.max(0,Math.min(STEPS.length-1,idx));
      f.querySelectorAll('[data-board-tab]').forEach(function(b){var on=Number(b.dataset.boardTab)===cardStep;b.classList.toggle('is-active',on);b.setAttribute('aria-selected',String(on))});
      f.querySelectorAll('[data-board-pane]').forEach(function(pane){var on=Number(pane.dataset.boardPane)===cardStep;pane.hidden=!on;pane.classList.toggle('is-active',on)});
      // A card not yet online is saved from the last step only.
      f.querySelector('[data-card-save]').hidden=!live&&cardStep!==STEPS.length-1;msg.textContent='';
    }
    f.setStep=setCardStep;
    f.querySelectorAll('[data-board-tab],[data-board-go]').forEach(function(b){b.onclick=function(){setCardStep(Number(b.dataset.boardTab!=null?b.dataset.boardTab:b.dataset.boardGo))}});
    var previewBtn=f.querySelector('[data-go-preview]');
    if(previewBtn)previewBtn.onclick=function(){var pEl=content.querySelector('.phone-preview');if(pEl)pEl.scrollIntoView({behavior:'smooth',block:'start'})};
    function draw(){
      var o=Object.fromEntries(new FormData(f)),n=Number(o.points_required);
      f.querySelector('[data-stamp-count]').textContent=n;
      f.querySelectorAll('[data-points]').forEach(function(b){b.classList.toggle('selected',Number(b.dataset.points)===n)});
      var gs=f.querySelector('[data-guide-stamps]'),gr=f.querySelector('[data-guide-reward]'),gt=f.querySelector('[data-guide-title]'),gl=f.querySelector('[data-guide-logo]');
      if(gs)gs.textContent=n+' visites = 1 récompense';
      if(gr)gr.textContent=o.reward_description||'Votre récompense';
      if(gt)gt.textContent=o.program_name||'Ma carte de fidélité';
      if(gl)gl.innerHTML=f.dataset.logo?'<img src="'+esc(f.dataset.logo)+'" alt="">':icon('image');
      if(prevUrl)prevUrl.textContent=prevMode==='wallet'?'Google Wallet':'stamup.app';
      preview.innerHTML=prevMode==='wallet'?walletCardPreviewHtml({business_name:state.profile.business_name,name:o.program_name,reward_description:o.reward_description,points_required:n,logo:f.dataset.logo}):window.LoyaltyCard.html({business_name:state.profile.business_name,name:o.program_name,reward_description:o.reward_description,terms:o.terms,points_required:n,primary_color:'#171717',logo:f.dataset.logo,placeholder:true,extra_rewards:tiersOf(f)},Math.min(3,n-1),true)+'<div class="phone-visits"><b>Dernières visites</b>'+['Aujourd’hui','Mardi','Samedi'].slice(0,Math.min(3,n-1)).map(function(x){return'<span>'+x+'<em>+1 visite</em></span>'}).join('')+'</div>';
      var money=o.reward_type==='fixed_discount',percent=o.reward_type==='percentage_discount';
      f.querySelector('[data-value-field]').hidden=!money&&!percent;f.querySelector('[data-value-label]').textContent=percent?'Réduction (%)':'Montant (€)';
      f.querySelectorAll('[data-offer]').forEach(function(b){var x=OFFERS[b.dataset.offer],same=n===x[0]&&o.reward_type===x[1]&&(!(money||percent)||Number(o.reward_value)===x[2]);same=same&&o.reward_description===x[3];b.classList.toggle('selected',same);b.setAttribute('aria-pressed',same)});
    }
    content.querySelectorAll('[data-prev-mode]').forEach(function(b){b.onclick=function(){prevMode=b.dataset.prevMode;content.querySelectorAll('[data-prev-mode]').forEach(function(x){var on=x===b;x.classList.toggle('is-active',on);x.setAttribute('aria-selected',String(on))});draw()}});
    draw();
    // The reward text follows the offer until the shop writes its own.
    function auto(){return offerText(f.elements.points_required.value,f.elements.reward_type.value,f.elements.reward_value.value)}
    var text=f.elements.reward_description,last=auto();
    function sync(){if(text.value===last||!text.value.trim())text.value=auto();last=auto()}
    function setPoints(n){f.elements.points_required.value=Math.max(3,Math.min(20,n));sync();dirty=true;draw()}
    f.addEventListener('input',function(ev){if(ev.target===f.elements.reward_type&&/discount$/.test(ev.target.value)&&!Number(f.elements.reward_value.value))f.elements.reward_value.value=ev.target.value==='fixed_discount'?5:10;if(ev.target!==text)sync();draw()});
    f.addEventListener('change',draw);
    f.querySelectorAll('[data-stamp]').forEach(function(b){b.onclick=function(){setPoints(Number(f.elements.points_required.value)+Number(b.dataset.stamp))}});
    f.querySelectorAll('[data-points]').forEach(function(b){b.onclick=function(){setPoints(Number(b.dataset.points))}});
    f.querySelectorAll('[data-offer]').forEach(function(b){b.onclick=function(){var x=OFFERS[b.dataset.offer];f.elements.points_required.value=x[0];f.elements.reward_type.value=x[1];f.elements.reward_value.value=x[2];text.value=x[3];last=auto();dirty=true;draw()}});
    var tierBox=f.querySelector('[data-tiers]'),tierAdd=f.querySelector('[data-tier-add]');
    function tierState(){var rows=tierBox.querySelectorAll('.cx-tier');tierAdd.hidden=rows.length>=3;rows.forEach(function(r){r.querySelector('[data-tier-at]').max=Number(f.elements.points_required.value)-1})}
    tierAdd.onclick=function(){var used=tiersOf(f).map(function(x){return x.at}),n=Number(f.elements.points_required.value),at=Math.max(1,Math.floor(n/2));while(used.indexOf(at)>-1&&at>1)at--;tierBox.insertAdjacentHTML('beforeend',tierRow({at:at}));tierState();tierBox.lastElementChild.querySelector('[data-tier-desc]').focus();dirty=true;draw()};
    tierBox.addEventListener('click',function(ev){var del=ev.target.closest('[data-tier-del]');if(!del)return;del.closest('.cx-tier').remove();tierState();dirty=true;draw()});
    f.addEventListener('input',tierState);tierState();
    var box=f.querySelector('[data-logo-box]'),remove=f.querySelector('[data-logo-remove]'),upload=f.querySelector('.cx-upload');
    function showLogo(url){f.dataset.logo=url;box.innerHTML=url?'<img src="'+esc(url)+'" alt="Votre logo">':icon('image');remove.hidden=!url;upload.firstChild.textContent=url?'Changer le logo':'Ajouter votre logo';draw()}
    remove.onclick=function(){dirty=true;showLogo('')};
    f.querySelector('[data-logo-file]').onchange=async function(){
      var file=this.files[0];this.value='';if(!file)return;msg.textContent='';
      if(!/^image\/(png|jpeg|webp)$/.test(file.type)){msg.textContent='Choisissez une image PNG, JPG ou WebP.';return}
      if(file.size>3*1024*1024){msg.textContent='Ce fichier dépasse 3 Mo. Choisissez une image plus légère.';return}
      box.classList.add('is-loading');
      try{
        var path=state.session.user.id+'/loyalty/logo-'+Date.now()+'.'+({'image/png':'png','image/jpeg':'jpg','image/webp':'webp'}[file.type]);
        var up=await db.storage.from('butcher-media').upload(path,file,{contentType:file.type,cacheControl:'31536000',upsert:false});if(up.error)throw up.error;
        dirty=true;showLogo(db.storage.from('butcher-media').getPublicUrl(path).data.publicUrl);toast('Logo ajouté. Enregistrez pour l’appliquer à la carte.');
      }catch(x){msg.textContent='Le logo n’a pas pu être envoyé. Réessayez. ('+x.message+')'}
      box.classList.remove('is-loading');
    };
    f.tplDesign=function(){return{template:'stamup'}};
    f.onsubmit=function(ev){ev.preventDefault();if(!live&&cardStep<STEPS.length-1){setCardStep(cardStep+1);return}sendOffer(f,live,action)};
    bindAskStamup(f);
  }
  async function sendOffer(f,live,action){
    var b=f.querySelector('[type=submit]'),o=Object.fromEntries(new FormData(f)),valued=/discount$/.test(o.reward_type),msg=f.querySelector('[data-form-message]');
    msg.textContent='';
    if(String(o.program_name||'').trim().length<2){if(f.setStep)f.setStep(3);msg.textContent='Donnez un nom à votre carte.';f.elements.program_name.focus();return}
    var bad=tiersOf(f).filter(function(x){return x.at<1||x.at>=Number(o.points_required)||x.description.length<2});
    if(bad.length){if(f.setStep)f.setStep(1);msg.textContent='Chaque petite récompense doit arriver avant la '+o.points_required+'e visite, avec un texte d’au moins 2 caractères.';return}
    if(String(o.reward_description||'').trim().length<2){if(f.setStep)f.setStep(1);msg.textContent='Écrivez la récompense affichée sur la carte.';f.elements.reward_description.focus();return}
    buttonBusy(b,true,'Enregistrement…');
    try{
      var r=await db.rpc('merchant_save_loyalty_card',{p_name:o.program_name,p_points_required:Number(o.points_required),p_reward_type:o.reward_type,p_reward_value:valued?Number(o.reward_value||0):0,p_reward_description:o.reward_description,p_terms:o.terms,p_primary_color:'#F1CA4B',p_logo_url:f.dataset.logo||null,p_design:{template:'stamup'},p_extra_rewards:tiersOf(f),p_referral_enabled:!!f.elements.referral_enabled.checked});if(r.error)throw r.error;
      var walletOn=!f.elements.wallet_enabled||f.elements.wallet_enabled.checked;
      // Shops cannot write to loyalty_programs directly: the database functions activate the card and save the Wallet choice.
      if(!live)await activateCard();
      var ws=state.walletSettings||{},wallet=await db.rpc('save_my_wallet_settings',{p_enabled:walletOn,p_notify_points:ws.notify_points!==false,p_notify_rewards:ws.notify_rewards!==false});if(wallet.error)throw wallet.error;
      dirty=false;await load();toast(live?'Carte mise à jour : vos clients voient déjà les changements':'Carte activée : elle est maintenant accessible à vos clients');window.scrollTo({top:0,behavior:'smooth'});
    }catch(x){msg.textContent='Votre carte n’a pas pu être enregistrée. Réessayez. ('+x.message+')';buttonBusy(b,false,action)}
  }
  function customers(){
    var n=state.members.length,wMap=walletPassSet(),wCount=Object.keys(wMap).length,limit=window.StamupPacks.customerLimit(state.features),pack=window.StamupPacks.get(state.features.pack),pct=limit?Math.min(100,Math.round(n/limit*100)):0,full=!!limit&&n>=limit,warn=!!limit&&!full&&n>=Math.floor(limit*0.8);
    var sub=(limit?fmt(n)+' / '+fmt(limit)+' client'+(n>1?'s':'')+' inscrit'+(n>1?'s':'')+' (pack '+pack.name+')':(n?fmt(n)+' client'+(n>1?'s':'')+' inscrit'+(n>1?'s':'')+' · Clients illimités (pack '+pack.name+')':'Clients illimités (pack '+pack.name+') · les membres de votre programme.'))+(wCount?' · '+fmt(wCount)+' dans Google Wallet':'');
    var quotaBar='';
    if(!state.staffMembership&&limit){
      quotaBar='<section class="pack-limit-bar'+(full?' is-full':warn?' is-warn':'')+'"><div class="pack-limit-info"><strong>'+(full?'Limite atteinte : '+fmt(n)+' / '+fmt(limit)+' clients inscrits':'Quota du pack Stamp : '+fmt(n)+' / '+fmt(limit)+' clients inscrits')+'</strong><span>'+(full?'Les nouveaux clients ne peuvent plus s’inscrire sur le pack Stamp.':'Il vous reste '+fmt(limit-n)+' place'+((limit-n)>1?'s':'')+' avant la limite gratuite.')+(window.StamupPacks.native?'':' Les packs Bloom et Grow offrent les clients inscrits illimités.')+'</span><div class="pack-meter" aria-hidden="true"><i style="width:'+pct+'%"></i></div></div>'+(window.StamupPacks.native?'':'<a class="'+(full?'lp-primary':'lp-secondary')+'" href="#pack">'+(full?'Passer en illimité':'Voir les packs')+'</a>')+'</section>';
    }
    content.innerHTML=head('','Clients',sub)+guideBox('Comment suivre vos clients ?','Chaque client qui scanne votre QR code apparaît ici avec son nombre de tampons et son statut Google Wallet.','<span class="cx-anim-pulse">'+icon('users')+'</span>',true)+quotaBar+'<section class="panel">'+(n?'<div class="table-wrap"><table class="data-table mobile-cards"><thead><tr><th>Client</th><th>Contact</th><th>Wallet</th><th class="num">Visites</th><th>Inscription</th><th>Statut</th></tr></thead><tbody>'+state.members.map(function(x){return'<tr><td data-label="Client">'+person({first_name:x.first_name,last_name:x.last_name})+'</td><td data-label="Contact">'+(x.email||x.phone?(x.email?esc(x.email):'')+(x.phone?'<small>'+esc(x.phone)+'</small>':''):'—')+'</td><td data-label="Wallet">'+(wMap[x.id]?'<span class="gw-pill is-saved"><i aria-hidden="true"></i>Google Wallet</span>':'<span class="gw-pill">Carte web</span>')+'</td><td class="num" data-label="Visites"><strong>'+fmt(x.points_balance)+'</strong></td><td data-label="Inscription">'+date(x.enrolled_at)+'</td><td data-label="Statut">'+badge(x.status)+'</td></tr>'}).join('')+'</tbody></table></div>':'<div class="empty-state">Aucun client inscrit pour le moment.</div>')+'</section>';
  }
  function visitsTable(rows,link){return rows.length?'<div class="table-wrap"><table class="data-table mobile-cards"><thead><tr><th>Date</th><th>Client</th><th>Validation</th><th>Statut</th><th><span class="sbx-sr">Actions</span></th></tr></thead><tbody>'+rows.map(function(x){var m=state.members.find(function(y){return y.id===x.membership_id})||{};return'<tr'+(link?' class="is-link" data-href="'+link+'" tabindex="0"':'')+'><td data-label="Date">'+date(x.requested_at)+'</td><td data-label="Client">'+person(m)+'</td><td data-label="Validation">'+esc(x.validation_method==='automatic'?'Automatique':'En caisse')+'</td><td data-label="Statut">'+badge(x.status)+'</td><td class="td-actions">'+(x.status==='pending'?'<div class="sbx-actions"><button class="small-btn" data-review="reject" data-id="'+esc(x.id)+'">Refuser</button><button class="small-btn" data-review="approve" data-id="'+esc(x.id)+'">Valider</button></div>':'')+'</td></tr>'}).join('')+'</tbody></table></div>':'<div class="empty-state">Aucune visite enregistrée.</div>'}
  function visits(){var pending=state.visits.filter(function(x){return x.status==='pending'}).length;content.innerHTML=head('','Visites',pending?fmt(pending)+' visite'+(pending>1?'s':'')+' en attente de validation':'Les passages de vos clients et leur validation.')+guideBox('Validez les passages en un geste','Quand un client scanne en caisse, touchez Valider pour créditer son tampon (ou Refuser en cas d’erreur).','<span class="cx-anim-pulse">'+icon('check')+'</span>',true)+'<section class="panel">'+visitsTable(state.visits)+'</section>'}
  function rewards(){content.innerHTML=head('','Récompenses','Les récompenses débloquées par vos clients. Marquez-les comme utilisées quand vous les remettez.')+guideBox('Remettez les cadeaux en caisse','Dès qu’un client montre sa récompense, touchez « Marquer comme utilisée » pour clôturer le bon.','<span class="cx-anim-pulse">'+icon('gift')+'</span>',true)+'<section class="panel">'+(state.rewards.length?'<div class="table-wrap"><table class="data-table mobile-cards"><thead><tr><th>Date</th><th>Client</th><th>Récompense</th><th>Statut</th><th><span class="sbx-sr">Actions</span></th></tr></thead><tbody>'+state.rewards.map(function(x){var m=state.members.find(function(y){return y.id===x.membership_id})||{},snap=x.reward_snapshot||{};return'<tr><td data-label="Date">'+date(x.unlocked_at)+'</td><td data-label="Client">'+person(m)+'</td><td data-label="Récompense">'+esc(snap.description||snap.reward_description||'Récompense fidélité')+'</td><td data-label="Statut">'+badge(x.status)+'</td><td class="td-actions">'+(x.status==='available'?'<div class="sbx-actions"><button class="small-btn" data-redeem data-id="'+esc(x.id)+'">Marquer comme utilisée</button></div>':'')+'</td></tr>'}).join('')+'</tbody></table></div>':'<div class="empty-state">Aucune récompense débloquée.</div>')+'</section>'}
  // Marketing Kit (#qr): Area 1 = Free printable kit + 3-step editor; Area 2 = Paid physical kit (checkout gated until ready).
  var poster={model:'color',size:'a4',title:'Votre fidélité récompensée'},posterData='';
  var PHYSICAL_KIT={
    checkoutUrl:null, // Connect Stripe/checkout URL here when payment flow is ready.
    priceLabel:'Tarif bientôt disponible',
    items:[
      {qty:'1 unité',name:'Tampon NFC Stamup',desc:'Boîtier noir & jaune avec puce sans contact NFC et QR code gravé, prêt pour le comptoir.',kind:'nfc'},
      {qty:'1 unité · 105 × 148 mm',name:'Présentoir fidélité A6 imprimé',desc:'Affiche A6 imprimée haute qualité à vos couleurs sur support de comptoir rigide.',kind:'a6'},
      {qty:'6 stickers inclus',name:'Stickers vitrine imprimés',desc:'2 stickers ronds Ø 60 mm + 4 stickers QR 50 × 50 mm en vinyle résistant pour vitrine et caisse.',kind:'sticker'},
      {qty:'1 coffret complet',name:'Carte de bienvenue & emballage de marque',desc:'Carte de prise en main rapide et coffret officiel noir et or Stamup.',kind:'box'}
    ]
  };
  function kitIcon(kind){
    if(kind==='nfc')return'<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M9 9.5a4 4 0 0 1 0 5M12 7.5a7 7 0 0 1 0 9M15 5.5a10 10 0 0 1 0 13"/></svg>';
    if(kind==='a6')return'<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h3"/></svg>';
    if(kind==='sticker')return'<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><rect x="8.5" y="8.5" width="7" height="7" rx="1"/></svg>';
    return'<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 4 7.5v9L12 21l8-4.5v-9L12 3Z"/><path d="m4 7.5 8 4.5 8-4.5M12 12v9"/></svg>';
  }
  function physicalKitHtml(){
    var ready=!!PHYSICAL_KIT.checkoutUrl;
    return'<section class="panel km-section km-physical" data-kit-physical>'+
      '<div class="km-section-head"><div><div class="km-badges"><span class="km-badge is-dark">2. Kit physique</span><span class="km-badge is-gold">Payant</span></div><h2>Kit physique — Payant</h2><p>Recevez vos supports imprimés et votre tampon NFC Stamup personnalisés aux couleurs de votre commerce, prêts à poser.</p></div></div>'+
      '<div class="km-physical-grid">'+PHYSICAL_KIT.items.map(function(item){
        return'<article class="km-product-card"><div class="km-product-top"><span class="km-product-icon" aria-hidden="true">'+kitIcon(item.kind)+'</span><span class="km-qty-pill">'+esc(item.qty)+'</span></div><h3>'+esc(item.name)+'</h3><p>'+esc(item.desc)+'</p></article>';
      }).join('')+'</div>'+
      '<div class="km-order-box"><div class="km-order-meta"><div class="km-order-pricing"><small>Tarif &amp; commande</small><strong>'+esc(PHYSICAL_KIT.priceLabel)+'</strong><span>Inclut : 1 tampon NFC, 1 présentoir A6 imprimé, stickers vitrine imprimés, carte de bienvenue et emballage de marque Stamup.</span></div>'+
      '<label class="lp-field km-qty-field"><span>Quantité</span><select data-kit-qty aria-label="Quantité de kits physiques"><option value="1">1 kit complet</option><option value="2">2 kits complets</option><option value="3">3 kits complets</option></select></label></div>'+
      '<div class="km-order-cta"><button type="button" class="lp-primary km-order-btn" data-order-kit'+(ready?'':' disabled aria-disabled="true"')+'>Commander le kit</button><span class="km-order-status" data-order-status>'+(ready?'Paiement sécurisé prêt.':'Commande pas encore disponible — le paiement en ligne sera activé prochainement.')+'</span></div></div></section>';
  }
  function bindPhysicalKit(){
    var btn=content.querySelector('[data-order-kit]');if(!btn)return;
    btn.onclick=function(){
      if(!PHYSICAL_KIT.checkoutUrl)return;
      var qtyEl=content.querySelector('[data-kit-qty]'),qty=qtyEl?Number(qtyEl.value)||1:1;
      var sep=PHYSICAL_KIT.checkoutUrl.indexOf('?')>=0?'&':'?';
      location.href=PHYSICAL_KIT.checkoutUrl+sep+'qty='+qty;
    };
  }
  function posterKey(){return JSON.stringify([state.profile.business_name,state.profile.logo_url,state.program,state.version])}
  function lockedPosters(){
    var r=state.designRequest,sent=!!r&&r.status!=='ready',making=sent&&r.status==='in_progress',paused=(state.program||{}).status==='suspended';
    content.innerHTML=head('','Kit Marketing','Vos supports gratuits à imprimer et votre kit physique officiel, aux couleurs de votre commerce.')+
      '<section class="panel km-section"><div class="km-section-head"><div><div class="km-badges"><span class="km-badge is-gold">1. Kit à imprimer</span><span class="km-badge is-free">Gratuit</span></div><h2>Kit à imprimer — Gratuit</h2><p>Gratuit pour tous les commerçants Stamup : affiches, stickers vitrine et chevalet générés avec votre QR code.</p></div></div>'+
      '<div class="locked-page" style="max-width:none;padding-top:4px"><h3>'+(paused?'Votre carte est suspendue':'Disponible dès que votre carte est prête')+'</h3><p>'+(paused?'Vos supports à imprimer seront à nouveau disponibles quand la carte sera remise en ligne.':'Notre équipe termine d’abord votre carte. Vos supports PDF et QR codes s’ouvrent ensuite ici automatiquement.')+'</p><ol><li class="'+(sent?'done':'')+'"><i>'+(sent?'✓':'1')+'</i>Vous envoyez votre offre</li><li><i>2</i>'+(making?'Notre équipe prépare votre carte en ce moment':'Notre équipe prépare votre carte')+'</li><li><i>3</i>Vous téléchargez votre kit complet PDF</li></ol>'+(sent?'':'<a class="lp-primary" href="#card">Aller à ma carte</a>')+'</div></section>'+
      physicalKitHtml();
    bindPhysicalKit();
  }
  function qr(){
    posterData=posterKey();
    if(!state.program||state.program.status!=='active'){lockedPosters();return}
    var P=window.LoyaltyPoster,v=state.version||{},url=state.program.link_slug?location.origin+'/carte/'+state.program.link_slug:location.origin+'/loyalty/card/?token='+encodeURIComponent(state.program.public_token),shortUrl=url.replace(/^https?:\/\/(www\.)?/,'');
    var QR_STEPS=['Modèle','Format','Titre & PDF'];
    if(qrStep<0||qrStep>=QR_STEPS.length)qrStep=0;
    var QUICK_FORMATS=[
      ['a6','Affiche fidélité A6','105 × 148 mm','Idéale pour le comptoir, la caisse ou les tables.'],
      ['round60','Sticker vitrine rond','Ø 60 mm · CutContour','Autocollant pour vitrine et porte d’entrée.'],
      ['sticker5','Petit sticker QR','50 × 50 mm','Parfait sur les sacs, boîtes, gobelets ou TPE.'],
      ['tent','Chevalet de table','A6 plié en deux','Visible recto-verso sur les tables et le comptoir.']
    ];
    function choice(name,o,extra){return'<label><input type="radio" name="'+name+'" value="'+o[0]+'"'+(poster[name]===o[0]?' checked':'')+'><span class="poster-option">'+(extra||'')+'<strong>'+o[1]+'</strong><small>'+o[2]+'</small></span></label>'}
    function qrFoot(idx){return'<div class="cx-board-foot">'+(idx>0?'<button type="button" class="small-btn" data-qr-go="'+(idx-1)+'">← Précédent</button>':'<span></span>')+'<span>Étape '+(idx+1)+' / '+QR_STEPS.length+'</span>'+(idx<QR_STEPS.length-1?'<button type="button" class="lp-secondary" data-qr-go="'+(idx+1)+'">Suivant →</button>':'<span></span>')+'</div>'}
    var gQr='<div class="cx-anim-qr"><div class="cx-anim-qr-box">'+icon('qr')+'</div><span><strong>Scan client instantané</strong>Votre affiche ouvre la carte sur le téléphone du client.</span></div>';
    var qrNav='<div class="cx-board-nav" role="tablist" aria-label="Étapes de l’affiche">'+QR_STEPS.map(function(label,idx){return'<button type="button" role="tab" aria-selected="'+(qrStep===idx)+'" class="cx-board-tab'+(qrStep===idx?' is-active':'')+'" data-qr-tab="'+idx+'"><i>'+(idx+1)+'</i><span>'+label+'</span></button>'}).join('')+'<button type="button" class="small-btn cx-board-preview-btn" data-qr-preview>Aperçu</button></div>';
    var quickCards='<div class="km-print-grid">'+QUICK_FORMATS.map(function(q){
      return'<article class="km-print-card"><div class="km-print-head"><strong>'+esc(q[1])+'</strong><span class="km-dim-pill">'+esc(q[2])+'</span></div><p>'+esc(q[3])+'</p><div class="km-print-actions"><button type="button" class="small-btn" data-quick-pdf="'+q[0]+'">PDF</button><button type="button" class="small-btn" data-quick-cmyk="'+q[0]+'">CMYK</button><button type="button" class="small-btn" data-quick-preview="'+q[0]+'">Aperçu</button></div></article>';
    }).join('')+'</div>';
    var printKitBar='<div class="poster-kit km-kit-bar"><div><strong>Kit complet prêt à imprimer (PDF)</strong><p>Téléchargez tous les essentiels en un seul document avec votre logo, vos couleurs, votre commerce et votre QR code : A6, rond Ø 60 mm, sticker 50 × 50 mm, chevalet de table, A4, A5, rond 8 cm et cartes à distribuer.</p></div><div class="km-kit-actions"><button class="lp-primary" type="button" data-kit-top>Télécharger le kit (CMYK · Imprimeur)</button><button class="lp-secondary" type="button" data-kit-pdf>Kit complet (PDF standard)</button><button class="small-btn" type="button" data-all-top>Tous les formats ('+P.SIZES.length+')</button></div></div>';
    content.innerHTML=head('','Kit Marketing','Supports gratuits à imprimer avec votre QR code et kit physique officiel pour votre commerce.')+
      '<section class="panel qr-link"><span class="qr-link-icon">'+icon('qr')+'</span><div><small>Lien de votre carte</small><strong>'+esc(shortUrl)+'</strong><p>C’est l’adresse de votre QR code. Partagez-la aussi sur Instagram, WhatsApp ou votre site.</p></div><div class="qr-link-actions"><button class="small-btn" type="button" data-copy-top>Copier</button><a class="small-btn" href="'+esc(url)+'" target="_blank" rel="noopener">Ouvrir</a></div></section>'+
      walletGeoNotice(false)+
      '<section class="panel km-section" data-kit-print>'+
        '<div class="km-section-head"><div><div class="km-badges"><span class="km-badge is-gold">1. Kit à imprimer</span><span class="km-badge is-free">Gratuit</span></div><h2>Kit à imprimer — Gratuit</h2><p>Gratuit pour tous les commerçants Stamup : inclut automatiquement votre logo, vos couleurs, le nom du commerce et votre QR code unique.</p></div></div>'+
        quickCards+printKitBar+'<p class="lp-message" role="alert" data-kit-message></p>'+
        '<div class="km-editor-head"><div><h3>Personnaliser mes supports</h3><p>Choisissez votre modèle, tous vos formats d’impression ou personnalisez votre titre avant de télécharger.</p></div></div>'+
        '<div class="poster-layout"><form class="panel cx-board" data-poster style="padding:0">'+qrNav+
          '<section class="cx-board-pane'+(qrStep===0?' is-active':'')+'" data-qr-pane="0"'+(qrStep===0?'':' hidden')+'>'+
            guideBox('Choisissez le style de votre affiche','Couleur, sobre ou doré : l’affiche reprend automatiquement votre nom, votre logo et votre QR code.',gQr)+
            '<fieldset style="margin:0"><legend>Modèle</legend><div class="poster-models">'+P.MODELS.map(function(m){return choice('model',m,'<canvas data-thumb="'+m[0]+'"></canvas>')}).join('')+'</div></fieldset>'+qrFoot(0)+'</section>'+
          '<section class="cx-board-pane'+(qrStep===1?' is-active':'')+'" data-qr-pane="1"'+(qrStep===1?'':' hidden')+'>'+
            guideBox('Où allez-vous placer le QR code ?','Choisissez le format adapté à votre vitrine, votre comptoir, vos tables ou votre porte d’entrée.',gQr)+
            '<fieldset style="margin:0"><legend>Format</legend><div class="poster-sizes">'+P.SIZES.map(function(x){return choice('size',[x[0],x[1],x[2]+' · '+P.dims(x)])}).join('')+'</div><p class="poster-size-hint">Touchez un format pour voir sa taille exacte et un exemple d’utilisation.</p></fieldset>'+qrFoot(1)+'</section>'+
          '<section class="cx-board-pane'+(qrStep===2?' is-active':'')+'" data-qr-pane="2"'+(qrStep===2?'':' hidden')+'>'+
            guideBox('Personnalisez et téléchargez','Ajoutez un titre court qui donne envie de scanner, puis téléchargez votre PDF pour imprimer.',gQr)+
            '<label class="lp-field"><span>Titre de l’affiche</span><input name="title" maxlength="60" value="'+esc(poster.title)+'"></label><div class="poster-titles" aria-label="Titres prêts à l’emploi">'+P.TITLES.map(function(x){return'<button type="button" class="push-idea" data-title-preset="'+esc(x[1])+'">'+esc(x[0])+'</button>'}).join('')+'</div><div class="poster-actions"><button class="lp-primary green" type="submit">Télécharger le PDF</button><button class="lp-secondary" type="button" data-print>PDF pour imprimeur (CMYK)</button><p class="poster-print-note">Pour une imprimerie ou des stickers : couleurs CMJN, 3 mm de fonds perdus, traits de coupe. Les stickers ronds incluent la ligne de découpe « CutContour ».</p><button class="small-btn" type="button" data-all>Télécharger tous les formats (1 PDF)</button><div class="poster-kit"><strong>Kit complet prêt à imprimer</strong><p>Inclut affiche A6, rond Ø 60 mm, petit sticker 50 × 50 mm, chevalet de table, A4, A5, rond 8 cm et cartes à distribuer (CMYK avec quantités).</p><button class="lp-secondary" type="button" data-kit>Télécharger le kit (CMYK)</button></div><button class="small-btn" type="button" data-copy>Copier le lien de la carte</button></div>'+askStamupBox('qr_poster')+'<p class="lp-message" role="alert" data-form-message></p>'+qrFoot(2)+'</section>'+
        '</form><div class="poster-view"><canvas data-poster-view role="img" aria-label="Aperçu de l’affiche"></canvas></div></div>'+
      '</section>'+
      physicalKitHtml();
    var f=content.querySelector('[data-poster]'),view=content.querySelector('[data-poster-view]'),message=f.querySelector('[data-form-message]'),kitMessage=content.querySelector('[data-kit-message]'),ready=null;
    bindAskStamup(f);
    bindPhysicalKit();
    function reportErr(text){if(message)message.textContent=text;if(kitMessage)kitMessage.textContent=text}
    function clearErr(){if(message)message.textContent='';if(kitMessage)kitMessage.textContent=''}
    function setQrStep(idx){
      qrStep=Math.max(0,Math.min(QR_STEPS.length-1,idx));
      f.querySelectorAll('[data-qr-tab]').forEach(function(x){var on=Number(x.dataset.qrTab)===qrStep;x.classList.toggle('is-active',on);x.setAttribute('aria-selected',String(on))});
      f.querySelectorAll('[data-qr-pane]').forEach(function(pane){var on=Number(pane.dataset.qrPane)===qrStep;pane.hidden=!on;pane.classList.toggle('is-active',on)});
    }
    f.querySelectorAll('[data-qr-tab],[data-qr-go]').forEach(function(b){b.onclick=function(){setQrStep(Number(b.dataset.qrTab!=null?b.dataset.qrTab:b.dataset.qrGo))}});
    var qrPrevBtn=f.querySelector('[data-qr-preview]');
    if(qrPrevBtn)qrPrevBtn.onclick=function(){var pv=content.querySelector('.poster-view');if(pv)pv.scrollIntoView({behavior:'smooth',block:'start'})};
    function draw(thumbs){
      if(!ready||!view.isConnected)return;ready.title=poster.title.trim();
      var s=P.SIZES.find(function(x){return x[0]===poster.size});P.draw(view,ready,poster.model,poster.size,1100/Math.max(s[3],s[4]));
      if(thumbs)f.querySelectorAll('[data-thumb]').forEach(function(c){P.draw(c,ready,c.dataset.thumb,'a4',1.6)});
    }
    P.prepare({business:state.profile.business_name,name:state.program.name,reward:v.reward_description,required:v.points_required,color:state.program.primary_color,accent:(window.LoyaltyCard.clean(state.program.card_design)||{}).accent_color,logo:state.profile.logo_url,url:url}).then(function(d){ready=d;draw(true)}).catch(function(x){reportErr('L’aperçu n’a pas pu être créé. Rechargez la page. ('+x.message+')')});
    f.oninput=function(ev){poster[ev.target.name]=ev.target.value;draw(ev.target.name==='title')};
    f.addEventListener('click',function(ev){if(ev.target.name==='size'&&ev.target.type==='radio'&&ready)P.explain(ev.target.value,Object.assign({},ready,{title:poster.title.trim()}),poster.model)});
    f.querySelectorAll('[data-title-preset]').forEach(function(b){b.onclick=function(){f.elements.title.value=poster.title=b.dataset.titlePreset;draw(true)}});
    async function downloadCmyk(b,ids,name,qty){
      if(!ready)return;var label=b.textContent;b.disabled=true;b.textContent='Préparation (CMYK)…';clearErr();await new Promise(function(ok){setTimeout(ok,50)});
      try{await P.printPdf(ready,poster.model,ids,name+'.pdf',qty);toast('PDF imprimeur téléchargé')}catch(x){reportErr('Le PDF imprimeur n’a pas pu être créé. Réessayez. ('+x.message+')')}
      b.disabled=false;b.textContent=label;
    }
    async function download(b,ids,name){
      if(!ready)return;var label=b.textContent;b.disabled=true;b.textContent='Création du PDF…';clearErr();await new Promise(function(ok){setTimeout(ok,50)});
      try{await P.pdf(ready,poster.model,ids,name+'.pdf');toast('PDF téléchargé')}catch(x){reportErr('Le PDF n’a pas pu être créé. Réessayez. ('+x.message+')')}
      b.disabled=false;b.textContent=label;
    }
    content.querySelectorAll('[data-quick-preview]').forEach(function(b){b.onclick=function(){
      var id=b.dataset.quickPreview;poster.size=id;
      var radio=f.querySelector('input[name="size"][value="'+id+'"]');if(radio)radio.checked=true;
      draw(false);
      var pv=content.querySelector('.poster-view');if(pv)pv.scrollIntoView({behavior:'smooth',block:'nearest'});
    }});
    content.querySelectorAll('[data-quick-pdf]').forEach(function(b){b.onclick=function(){var id=b.dataset.quickPdf;download(b,[id],'affiche-fidelite-'+poster.model+'-'+id)}});
    content.querySelectorAll('[data-quick-cmyk]').forEach(function(b){b.onclick=function(){var id=b.dataset.quickCmyk;downloadCmyk(b,[id],'imprimeur-fidelite-'+poster.model+'-'+id+'-cmyk')}});
    var slugName=state.program.link_slug||'carte';
    content.querySelector('[data-kit-top]').onclick=function(){downloadCmyk(this,P.KIT.ids,'kit-fidelite-'+slugName+'-cmyk',P.KIT.qty)};
    content.querySelector('[data-kit-pdf]').onclick=function(){download(this,P.KIT.ids,'kit-fidelite-'+slugName)};
    content.querySelector('[data-all-top]').onclick=function(){download(this,P.SIZES.map(function(x){return x[0]}),'affiches-fidelite-'+poster.model)};
    f.querySelector('[data-kit]').onclick=function(){downloadCmyk(this,P.KIT.ids,'kit-fidelite-'+slugName+'-cmyk',P.KIT.qty)};
    f.onsubmit=function(ev){ev.preventDefault();download(f.querySelector('[type=submit]'),[poster.size],'affiche-fidelite-'+poster.model+'-'+poster.size)};
    f.querySelector('[data-all]').onclick=function(){download(this,P.SIZES.map(function(x){return x[0]}),'affiches-fidelite-'+poster.model)};
    f.querySelector('[data-copy]').onclick=function(){var b=this;navigator.clipboard.writeText(url).then(function(){b.textContent='Lien copié ✓'},function(){reportErr('Copie impossible. Lien : '+url)})};
    content.querySelector('[data-copy-top]').onclick=function(){var b=this;navigator.clipboard.writeText(url).then(function(){b.textContent='Copié ✓';toast('Lien copié')},function(){toast('Lien : '+url)})};
    f.querySelector('[data-print]').onclick=function(){downloadCmyk(this,[poster.size],'imprimeur-fidelite-'+poster.model+'-'+poster.size+'-cmyk')};
  }
  function featurePayload(extra){
    var p=state.program||{},a=state.automation||{},base={p_max_scans_per_day:Number(p.max_scans_per_day||3),p_rapid_scan_window_seconds:Number(p.rapid_scan_window_seconds||90),p_location_required:!!p.location_required,p_geofence_radius:Number(p.geofence_radius||100),p_google_review_enabled:!!a.google_review_enabled,p_google_review_url:state.profile.google_review_url||'',p_review_after_visits:Number(a.review_after_visits||3)};
    return Object.assign(base,extra||{});
  }
  function riskName(type){return{duplicate_scan_blocked:'Scan en double bloqué',rapid_scan_blocked:'Scan trop rapide',scan_limit_reached:'Limite quotidienne atteinte',scan_too_far:'Visite hors du commerce',card_limit_reached:'Créations de cartes inhabituelles'}[type]||type}
  // Push notifications page lives in push.js.
  function pushView(){window.LoyaltyPush.render({box:content,db:db,state:state,esc:esc,icon:icon,head:head,toast:toast,date:date,setDirty:function(v){dirty=v},askHtml:askStamupBox('push_campaign'),bindAsk:bindAskStamup})}
  // Geo Push (100 m / 330 ft) & Apple/Google Wallet + Sans Wallet prepared section — available on Stamp (free), Bloom & Grow.
  function geopushView(){
    var shop=(state.profile&&state.profile.business_name)||'Votre commerce',posReady=hasPosition(),walletOn=!state.program||state.program.wallet_enabled!==false,wTotal=walletCount();
    var defaultTitle=shop+' · À proximité',defaultMsg='Vous passez devant ? Profitez de votre carte de fidélité et de nos promotions du moment.';
    var pinSvg='<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 10c0 4.99-5.54 10.19-7.4 11.8a1 1 0 0 1-1.2 0C9.54 20.19 4 14.99 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/></svg>';
    var walletSvg='<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><rect width="20" height="14" x="2" y="5" rx="2"/><path d="M16 12h6M2 10h20"/></svg>';
    var webSvg='<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>';
    var IDEAS=[['Promo à proximité',shop+' tout près !','Vous êtes à moins de 100 m : présentez votre carte et profitez de nos offres en boutique.'],['Offre du jour',shop+' · Offre du jour','-10 % aujourd’hui en présentant votre carte Wallet en caisse.'],['Rappel carte',shop+' vous attend','Vos tampons sont prêts sur votre carte : passez nous voir !']];
    content.innerHTML=head('','Geo Push','Envoyez un message à vos clients lorsqu’ils passent à moins de 100 mètres (330 pieds) de votre point de vente.')+
      (posReady?'<div class="sbx-banner info">'+pinSvg+'<div><strong>Point de vente localisé</strong><p>Zone prête autour de votre boutique : 100 mètres (330 pieds). Aucune action supplémentaire requise sur votre position.</p></div><a class="lp-secondary" href="#settings" style="margin-left:auto">Position</a></div>':'<div class="sbx-banner warning">'+icon('alert')+'<div><strong>Position du point de vente requise pour le Geo Push</strong><p>Enregistrez l’adresse GPS de votre boutique afin de définir le rayon de 100 mètres (330 pieds).</p></div><a class="lp-primary" href="#settings" style="margin-left:auto">Configurer</a></div>')+
      '<section class="panel km-section" data-geopush-wallets>'+
        '<div class="km-section-head"><div><div class="km-badges"><span class="km-badge is-gold">Apple Wallet &amp; Google Wallet</span><span class="km-badge is-free">Inclus · Gratuit (Stamp)</span></div><h2>Une carte de fidélité digitale que vos clients gardent vraiment</h2><p>Vos clients conservent leur carte dans Apple Wallet ou Google Wallet pour recevoir automatiquement les rappels à moins de 100 mètres (330 pieds) — ou peuvent l’utiliser sans Wallet depuis leur navigateur.</p></div></div>'+
        '<div class="geo-wallet-grid">'+
          '<article class="geo-wallet-card"><div class="geo-wallet-top"><div class="geo-wallet-brand"><span class="geo-wallet-icon">'+walletSvg+'</span><strong>Apple Wallet</strong></div><span class="badge pending">Bientôt disponible</span></div><p>Carte enregistrée dans Apple Wallet sur iPhone avec notification sur l’écran verrouillé à l’approche du point de vente (100 m / 330 ft).</p></article>'+
          '<article class="geo-wallet-card"><div class="geo-wallet-top"><div class="geo-wallet-brand"><span class="geo-wallet-icon">'+walletSvg+'</span><strong>Google Wallet</strong></div><span class="badge '+(walletOn?'active':'pending')+'">'+(walletOn?'Carte prête · '+fmt(wTotal)+' active'+(wTotal>1?'s':''):'Bientôt disponible')+'</span></div><p>Carte enregistrée dans Google Wallet sur Android ('+fmt(wTotal)+' carte'+(wTotal>1?'s':'')+' active'+(wTotal>1?'s':'')+') avec mise à jour automatique des tampons et future alerte de proximité.</p></article>'+
          '<article class="geo-wallet-card"><div class="geo-wallet-top"><div class="geo-wallet-brand"><span class="geo-wallet-icon">'+webSvg+'</span><strong>Utiliser sans Wallet</strong></div><span class="badge active">Actif</span></div><p>Aucune obligation de Wallet : les clients sans Apple Wallet ou Google Wallet gardent leur carte dans le navigateur et reçoivent vos offres par <a href="#email">e-mail</a>.</p></article>'+
        '</div>'+
      '</section>'+
      '<div class="push-layout" style="margin-top:var(--s4)">'+
        '<form class="push-form" data-geopush-form novalidate>'+
          '<section class="panel"><div class="km-badges" style="margin-bottom:10px"><span class="km-badge is-dark">Rayon 100 m (330 ft)</span><span class="km-badge is-free">Section préparée</span></div><h2 class="push-step"><i>1</i>Message de proximité</h2>'+
            '<p class="push-hint" style="margin:0 0 12px">Vos clients sont à proximité ? Rappelez-leur vos promotions et invitez-les dans votre boutique.</p>'+
            '<div class="push-ideas" aria-label="Exemples de messages Geo Push">'+IDEAS.map(function(x,i){return'<button type="button" class="push-idea" data-geo-idea="'+i+'">'+esc(x[0])+'</button>'}).join('')+'</div>'+
            '<label class="lp-field"><span>Titre de l’alerte</span><input name="title" maxlength="60" value="'+esc(defaultTitle)+'"></label>'+
            '<label class="lp-field" style="margin-top:12px"><span>Message promotionnel</span><textarea name="body" maxlength="200" rows="3">'+esc(defaultMsg)+'</textarea></label>'+
            '<label class="cx-switch" style="margin-top:14px"><input type="checkbox" name="without_wallet" checked><span aria-hidden="true"></span><b>Utiliser sans Wallet (autoriser carte navigateur &amp; e-mail)</b></label>'+
          '</section>'+
          '<section class="panel"><h2 class="push-step"><i>2</i>Déclenchement autour du commerce</h2>'+
            '<div class="geo-radius-row"><div><strong>Périmètre de déclenchement</strong><p class="push-hint" style="margin:2px 0 0">Déclenche la notification Wallet quand un client entre dans la zone du point de vente.</p></div><span class="geo-radius-pill">'+pinSvg+'100 mètres (330 pieds)</span></div>'+
            '<div class="push-actions" style="margin-top:14px"><p class="lp-message" role="status" data-geo-mode-note style="color:var(--text-2)">Mode préparé : Apple Wallet, Google Wallet et utilisation sans Wallet (carte web &amp; e-mail).</p><button class="lp-primary km-order-btn" type="button" disabled aria-disabled="true">Activer le Geo Push — Bientôt disponible</button></div>'+
          '</section>'+
        '</form>'+
        '<aside class="push-side">'+
          '<p class="push-phone-label">Aperçu écran verrouillé (Wallet &lt; 100 m)</p>'+
          '<div class="push-phone" aria-label="Aperçu notification Geo Push"><span class="push-btn push-btn-a"></span><span class="push-btn push-btn-b"></span><span class="push-btn push-btn-c"></span><div class="push-screen">'+
            '<div class="push-status"><b>09:41</b><span class="push-island"></span><span class="push-icons"><i class="push-sig"><i></i><i></i><i></i><i></i></i><i class="push-wifi"></i><i class="push-bat"><i></i></i></span></div>'+
            '<div class="push-clock"><span>À proximité · 100 m</span><b>09:41</b></div>'+
            '<div class="push-notif"><span class="push-app">'+esc(initials(shop))+'</span><div><div class="push-notif-top"><b data-geo-prev-shop>'+esc(defaultTitle)+'</b><small>Wallet · &lt; 100 m</small></div><p data-geo-prev-body>'+esc(defaultMsg)+'</p></div></div>'+
            '<i class="push-home"></i></div></div>'+
        '</aside>'+
      '</div>';
    var f=content.querySelector('[data-geopush-form]'),prevTitle=content.querySelector('[data-geo-prev-shop]'),prevBody=content.querySelector('[data-geo-prev-body]'),modeNote=content.querySelector('[data-geo-mode-note]');
    function syncPreview(){
      prevTitle.textContent=f.title.value.trim()||defaultTitle;
      prevBody.textContent=f.body.value.trim()||defaultMsg;
      if(modeNote)modeNote.textContent=f.without_wallet.checked?'Mode préparé : Apple Wallet, Google Wallet et utilisation sans Wallet (carte web & e-mail).':'Mode préparé : Apple Wallet et Google Wallet uniquement (bientôt disponible).';
    }
    f.title.addEventListener('input',syncPreview);f.body.addEventListener('input',syncPreview);f.without_wallet.addEventListener('change',syncPreview);
    content.querySelectorAll('[data-geo-idea]').forEach(function(b){b.onclick=function(){var x=IDEAS[Number(b.dataset.geoIdea)];if(!x)return;f.title.value=x[1];f.body.value=x[2];syncPreview()}});
  }
  // Branded Stamup merchant-to-customer HTML email marketing template (used for preview & send).
  function buildMarketingEmailHtml(opts){
    opts=opts||{};
    var shop=(state.profile&&state.profile.business_name)||'Votre commerce',city=(state.profile&&state.profile.city)||'';
    var logo=(state.profile&&state.profile.logo_url)||'',p=state.program||{},v=state.version||{};
    var token=p.public_token||'';
    var cardUrl=token?'https://stamup.app/loyalty/card/?token='+encodeURIComponent(token):'https://stamup.app/loyalty/card/';
    var stopUrl='https://stamup.app/loyalty/stop/';
    var req=Number(v.points_required)||10,reward=v.reward_description||'Votre récompense fidélité';
    var subj=esc(opts.subject||('Une offre spéciale chez '+shop));
    var badgeTxt=esc(opts.badge||'OFFRE FIDÉLITÉ');
    var paras=String(opts.body||'').trim().split(/\n\s*\n/).filter(Boolean).map(function(para){
      return'<p style="margin:0 0 14px;font-size:15px;line-height:1.65;color:#4A473F;text-align:left;">'+esc(para).replace(/\n/g,'<br>')+'</p>';
    }).join('')||'<p style="margin:0 0 14px;font-size:15px;line-height:1.65;color:#4A473F;text-align:left;">Bonjour,<br><br>Présentez votre carte de fidélité digitale lors de votre prochaine visite en boutique et profitez de votre avantage.</p>';
    var headMark=logo?'<img src="'+esc(logo)+'" width="56" height="56" alt="'+esc(shop)+'" style="display:block;margin:0 auto 10px;width:56px;height:56px;object-fit:contain;border-radius:12px;background:#ffffff;padding:4px;">':'<img src="https://stamup.app/images/stamup-brand/email/stamup-butterfly-yellow.png" width="44" height="44" alt="" style="display:block;margin:0 auto 10px;width:44px;height:44px;border:0;">';
    return'<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+subj+'</title></head>'+
      '<body style="margin:0;padding:0;background:#F8F7F2;font-family:\'Plus Jakarta Sans\',Inter,Arial,sans-serif;">'+
      '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F8F7F2;padding:24px 12px;"><tr><td align="center">'+
      '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:580px;background:#FFFFFF;border-radius:20px;overflow:hidden;border:1px solid #EAE7DE;">'+
      '<tr><td align="center" bgcolor="#171717" style="background:#171717;padding:26px 28px 22px;">'+headMark+'<p style="margin:0;font-size:20px;line-height:1.2;font-weight:800;color:#FFFFFF;">'+esc(shop)+'</p>'+(city?'<p style="margin:4px 0 0;font-size:12px;color:#BDB8AA;">'+esc(city)+'</p>':'')+'</td></tr>'+
      '<tr><td bgcolor="#F1CA4B" style="background:#F1CA4B;height:4px;line-height:4px;font-size:0;">&nbsp;</td></tr>'+
      '<tr><td style="padding:28px 28px 20px;">'+
        '<span style="display:inline-block;padding:4px 12px;border-radius:999px;background:#FFF5CC;border:1px solid #F1CA4B;color:#634806;font-size:11px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;">'+badgeTxt+'</span>'+
        '<h1 style="margin:14px 0 14px;font-size:23px;line-height:1.25;font-weight:800;color:#171717;">'+subj+'</h1>'+
        paras+
        '<div style="margin:20px 0;padding:16px 18px;border-radius:14px;background:#FAF9F4;border:1px solid #EAE7DE;">'+
          '<p style="margin:0;font-size:11px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:#8A6200;">Votre carte de fidélité</p>'+
          '<p style="margin:6px 0 0;font-size:15px;font-weight:700;color:#171717;">'+esc(reward)+'</p>'+
          '<p style="margin:4px 0 0;font-size:13px;color:#5C5B55;">3 / '+req+' tampons</p>'+
        '</div>'+
        '<p style="margin:22px 0 4px;"><a href="'+cardUrl+'" style="display:inline-block;padding:13px 24px;border-radius:999px;background:#F1CA4B;color:#171717;font-size:14px;font-weight:800;text-decoration:none;">Ouvrir ma carte de fidélité →</a></p>'+
      '</td></tr>'+
      '<tr><td align="center" bgcolor="#F8F7F2" style="background:#F8F7F2;padding:22px 28px;border-top:1px solid #EAE7DE;">'+
        '<p style="margin:0 0 10px;font-size:12px;color:#6E6A5E;">Envoyé par <strong>'+esc(shop)+'</strong> · Propulsé par <a href="https://stamup.app/" target="_blank" rel="noopener" style="color:#171717;font-weight:700;text-decoration:underline;">Stamup</a></p>'+
        '<p style="margin:0 0 10px;"><a href="https://stamup.app/" target="_blank" rel="noopener" style="display:inline-block;text-decoration:none;"><img src="https://stamup.app/images/stamup-brand/email/stamup-logo-light.png" width="112" height="28" alt="Stamup" style="display:block;margin:0 auto;width:112px;height:auto;border:0;"></a></p>'+
        '<p style="margin:0;font-size:11px;color:#8E897D;">Vous recevez cet e-mail car vous avez accepté les e-mails de '+esc(shop)+'. <a href="'+stopUrl+'" style="color:#5C5B55;text-decoration:underline;">Se désabonner</a></p>'+
      '</td></tr>'+
      '</table></td></tr></table></body></html>';
  }
  // Email marketing (#email) — available on Free Stamp (100 emails/mo + 2 Wallet campaigns/mo) and Bloom/Grow (unlimited).
  // Allows selecting Email, Wallet (Apple/Google Wallet), or both, plus SMS (coming soon).
  var emailTab='campaign';
  function emailMarketingView(){
    var shop=(state.profile&&state.profile.business_name)||'Votre commerce',pack=window.StamupPacks.get(state.features&&state.features.pack),free=pack.id==='stamp',active=state.program&&state.program.status==='active',wTotal=walletCount();
    if(['campaign','settings','stats'].indexOf(emailTab)<0)emailTab='campaign';
    var info=null; // agreed customers of each group and e-mails of the month, counted by the database
    var IDEAS=[['Offre du moment','OFFRE FIDÉLITÉ',shop+' : une offre vous attend !','Bonjour,\n\nAujourd’hui seulement : -10 % sur votre commande en présentant votre carte de fidélité en caisse.'],['Nouveauté','NOUVEAUTÉ','Nouveau chez '+shop,'Bonjour,\n\nVenez découvrir notre nouveauté de la semaine et cumulez vos tampons à chaque passage !'],['On vous attend','RELANCE CLIENT','Vous nous manquez chez '+shop,'Bonjour,\n\nCela fait un moment… Passez nous voir cette semaine, une attention vous attend sur votre carte.']];
    function agreed(){return info?Number(info.audiences[f.audience.value])||0:0}
    function left(){return info&&info.limit!=null?Math.max(0,info.limit-info.used):null}
    var mailSvg='<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>';
    var walletSvg='<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><rect width="20" height="14" x="2" y="5" rx="2"/><path d="M16 12h6M2 10h20"/></svg>';
    var smsSvg='<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>';
    var statsHtml='<section class="stats-grid push-stats">'+
      stat('E-mails / mois',free?100:'Illimités',free?'100 gratuits inclus (Stamp)':'Illimités ('+esc(pack.name)+')')+
      stat('Campagnes Wallet / mois',free?2:'Illimitées',free?'2 / mois incluses (Stamp)':'Illimitées ('+esc(pack.name)+')')+
      '<article class="stat-card"><small>Abonnés e-mail</small><strong data-em-agreed>—</strong><span>Ont accepté vos e-mails, sur '+fmt(state.members.length)+' client'+(state.members.length>1?'s':'')+' inscrit'+(state.members.length>1?'s':'')+'</span></article>'+
      '<article class="stat-card"><small>E-mails de bienvenue</small><strong>Automatiques</strong><span>Inclus dès l’inscription</span></article>'+
    '</section>';
    var channelsHtml='<section class="panel"><h2 class="push-step"><i>1</i>Canaux d’envoi</h2>'+
      '<div class="em-channels">'+
        '<div class="em-channel"><div class="em-channel-head"><label><input type="checkbox" name="ch_email" checked><span>'+mailSvg+' E-mail</span></label><span class="badge active">Inclus</span></div><p>'+(free?'100 e-mails gratuits par mois':'E-mails illimités')+' envoyés aux clients ayant accepté vos offres.</p></div>'+
        '<div class="em-channel"><div class="em-channel-head"><label><input type="checkbox" name="ch_wallet" checked><span>'+walletSvg+' Wallet</span></label><span class="badge active">'+(free?'2 / mois':'Illimité')+'</span></div><p>Notification sur les cartes Apple Wallet &amp; Google Wallet ('+fmt(wTotal)+' enregistrée'+(wTotal>1?'s':'')+(free?' · 2 campagnes/mois sur Stamp':' · campagnes illimitées')+').</p></div>'+
        '<div class="em-channel is-soon"><div class="em-channel-head"><label><input type="checkbox" name="ch_sms" disabled aria-disabled="true"><span>'+smsSvg+' SMS</span></label><span class="badge pending">Bientôt</span></div><p>Campagnes SMS directes — bientôt disponible dans votre espace Stamup.</p></div>'+
      '</div>'+
      '<label class="cx-switch" style="margin-top:14px"><input type="checkbox" name="without_wallet" checked><span aria-hidden="true"></span><b>Utiliser sans Wallet (les clients sans Wallet reçoivent l’offre par e-mail et sur leur carte web)</b></label>'+
    '</section>';
    content.innerHTML=head('','E-mail marketing','Envoyez vos offres par e-mail et par Wallet à vos clients inscrits (inclus dans le pack '+esc(pack.name)+').')+
      '<div class="cr-main-tabs em-tabs" role="tablist" aria-label="Navigation E-mail marketing">'+
        '<button type="button" role="tab" data-em-tab="campaign" aria-selected="'+(emailTab==='campaign')+'">Public &amp; message</button>'+
        '<button type="button" role="tab" data-em-tab="settings" aria-selected="'+(emailTab==='settings')+'">Paramètres</button>'+
        '<button type="button" role="tab" data-em-tab="stats" aria-selected="'+(emailTab==='stats')+'">Statistiques</button>'+
      '</div>'+
      '<form data-email-form novalidate style="margin-top:14px">'+
        '<div data-em-pane="campaign"'+(emailTab==='campaign'?'':' hidden')+'>'+
          '<div class="push-layout">'+
            '<div class="push-form">'+
              '<section class="panel"><div class="panel-head" style="margin-bottom:10px"><h2 class="push-step" style="margin:0"><i>1</i>Public et message</h2><button type="button" class="small-btn" data-em-open-settings>Canaux : <span data-em-chan-mini>E-mail + Wallet</span></button></div>'+
                '<label class="lp-field"><span>Destinataires</span><select name="audience"><option value="all">Tous les clients abonnés</option><option value="top10">Meilleurs clients (top 10 %)</option><option value="inactive30">Clients inactifs (30 jours)</option><option value="new30">Nouveaux clients (30 jours)</option></select></label>'+
                '<div class="push-estimate" data-em-estimate>'+icon('users')+'<div><strong>Estimation des destinataires</strong><p data-em-count></p></div></div>'+
                '<div class="push-ideas" style="margin-top:14px" aria-label="Modèles e-mail prêts à l’emploi">'+IDEAS.map(function(x,i){return'<button type="button" class="push-idea" data-em-idea="'+i+'">'+esc(x[0])+'</button>'}).join('')+'</div>'+
                '<div class="form-grid"><label class="lp-field"><span>Badge du modèle</span><input name="badge" maxlength="32" value="OFFRE FIDÉLITÉ" placeholder="Ex. OFFRE FIDÉLITÉ"></label>'+
                '<label class="lp-field wide"><span>Objet de l’e-mail / Titre Wallet</span><input name="subject" maxlength="80" placeholder="Ex. Une offre spéciale chez '+esc(shop)+'"></label></div>'+
                '<label class="lp-field" style="margin-top:12px"><span>Message</span><textarea name="body" maxlength="1000" rows="5" placeholder="Bonjour,&#10;&#10;Présentez votre carte en boutique cette semaine et profitez de votre avantage !"></textarea></label>'+
              '</section>'+
              '<section class="panel"><h2 class="push-step"><i>2</i>Envoi</h2>'+
                '<p class="push-note" data-em-send-note></p>'+
                '<div class="push-actions"><p class="lp-message" data-em-msg role="alert"></p><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="lp-secondary em-mobile-preview-btn" type="button" data-em-mobile-preview>Aperçu e-mail &amp; Wallet</button><button class="lp-primary push-send" type="submit" data-em-submit>Envoyer la campagne</button></div></div>'+
                askStamupBox('email_campaign')+
              '</section>'+
            '</div>'+
            '<aside class="push-side magic-preview em-preview-aside">'+
              '<div class="em-wallet-prev" data-em-wallet-preview><div class="em-wallet-prev-head"><img src="/images/stamup-brand/wallet/stamup-wallet-icon.png" alt=""><span><small>Notification Google Wallet · '+fmt(wTotal)+' carte'+(wTotal>1?'s':'')+'</small><strong data-em-wallet-title></strong></span></div><p data-em-wallet-body></p></div>'+
              '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px"><p class="push-phone-label" style="margin:0">Template e-mail client</p><span class="badge active" data-em-prev-chan>E-mail + Wallet</span></div>'+
              '<iframe data-em-preview-frame title="Aperçu du template e-mail Stamup" sandbox style="width:100%;height:560px;border:1px solid var(--border);border-radius:14px;background:#F8F7F2"></iframe>'+
            '</aside>'+
          '</div>'+
        '</div>'+
        '<div data-em-pane="settings"'+(emailTab==='settings'?'':' hidden')+'>'+channelsHtml+'</div>'+
        '<div data-em-pane="stats"'+(emailTab==='stats'?'':' hidden')+'>'+statsHtml+'</div>'+
      '</form>';
    bindAskStamup(content);
    var EMAIL_ERRORS={empty_audience:'Aucun client de ce groupe n’a encore accepté vos e-mails. Ils peuvent l’accepter sur leur carte.',monthly_limit:'Ce groupe dépasse vos e-mails restants ce mois-ci. Choisissez un groupe plus petit, ou changez de pack.',daily_limit:'Vous avez déjà envoyé 3 campagnes en 24 heures. Réessayez demain.',already_sent:'Cette campagne vient déjà d’être envoyée.',program_not_active:'Activez d’abord votre carte de fidélité.',invalid_subject:'L’objet doit faire entre 2 et 80 caractères.',invalid_body:'Le message doit faire entre 2 et 1000 caractères.',auth_required:'Votre session a expiré. Reconnectez-vous.'};
    var busy=false,f=content.querySelector('[data-email-form]'),msg=content.querySelector('[data-em-msg]'),sub=content.querySelector('[data-em-submit]'),note=content.querySelector('[data-em-send-note]');
    var prevChan=content.querySelector('[data-em-prev-chan]'),miniChan=content.querySelector('[data-em-chan-mini]'),frame=content.querySelector('[data-em-preview-frame]'),cnt=content.querySelector('[data-em-count]'),wBox=content.querySelector('[data-em-wallet-preview]'),wTitle=content.querySelector('[data-em-wallet-title]'),wBody=content.querySelector('[data-em-wallet-body]');
    function setEmailTab(t){
      emailTab=t;
      content.querySelectorAll('[data-em-tab]').forEach(function(b){var on=b.dataset.emTab===t;b.setAttribute('aria-selected',String(on))});
      content.querySelectorAll('[data-em-pane]').forEach(function(pane){pane.hidden=pane.dataset.emPane!==t});
    }
    content.querySelectorAll('[data-em-tab]').forEach(function(b){b.onclick=function(){setEmailTab(b.dataset.emTab)}});
    var openSettingsBtn=content.querySelector('[data-em-open-settings]');
    if(openSettingsBtn)openSettingsBtn.onclick=function(){setEmailTab('settings')};
    function currentHtml(){
      return buildMarketingEmailHtml({
        badge:f.badge.value.trim()||'OFFRE FIDÉLITÉ',
        subject:f.subject.value.trim()||('Une offre spéciale chez '+shop),
        body:f.body.value.trim()
      });
    }
    function sync(){
      var useEmail=f.ch_email.checked,useWallet=f.ch_wallet.checked,noWallet=f.without_wallet.checked;
      var n=agreed(),rest=left(),none=useEmail&&info&&!n,over=useEmail&&rest!=null&&n>rest;
      if(cnt)cnt.textContent=info?n+' client'+(n>1?'s ont':' a')+' accepté vos e-mails · '+state.members.length+' carte'+(state.members.length>1?'s':'')+' au total · '+fmt(wTotal)+' sur Google Wallet.'+(rest!=null?' Il vous reste '+rest+' e-mail'+(rest>1?'s':'')+' ce mois-ci.':''):'Calcul en cours…';
      var walletTitle=(f.subject.value.trim()||('Une offre spéciale chez '+shop)).slice(0,60),walletBody=(f.body.value.trim()||'Présentez votre carte en boutique cette semaine et profitez de votre avantage !').slice(0,140);
      if(wBox){wBox.hidden=!useWallet;if(wTitle)wTitle.textContent=walletTitle;if(wBody)wBody.textContent=walletBody}
      var ch=[];if(useEmail)ch.push('E-mail');if(useWallet)ch.push('Wallet');if(noWallet)ch.push('Sans Wallet');
      var chLabel=ch.length?ch.join(' + '):'Sélectionnez un canal';
      if(prevChan)prevChan.textContent=chLabel;
      if(miniChan)miniChan.textContent=chLabel;
      if(frame)frame.srcdoc=currentHtml();
      sub.disabled=busy||!useEmail&&!useWallet||useEmail&&(!info||over||none&&!useWallet);
      if(!useEmail&&!useWallet){
        sub.textContent='Choisissez un canal';
        note.innerHTML=icon('info')+'<span>Sélectionnez E-mail et/ou Wallet dans Paramètres pour envoyer votre campagne.</span>';
      }else if(useEmail&&useWallet){
        sub.textContent='Envoyer E-mail + Wallet';
        note.innerHTML=icon('info')+'<span>Envoie l’e-mail à '+n+' client'+(n>1?'s':'')+' et la notification aux '+fmt(wTotal)+' carte'+(wTotal>1?'s':'')+' Wallet'+(free?' (100 e-mails & 2 Wallet/mois inclus)':'')+'.</span>';
      }else if(useEmail){
        sub.textContent='Envoyer l’e-mail ('+n+')';
        note.innerHTML=icon('info')+'<span>Envoie l’e-mail à '+n+' client'+(n>1?'s':'')+' ayant accepté vos e-mails'+(noWallet?' (y compris sans Wallet)':'')+'.</span>';
      }else{
        sub.textContent='Envoyer sur Wallet ('+fmt(wTotal)+')';
        note.innerHTML=icon('info')+'<span>Diffuse la campagne sur les '+fmt(wTotal)+' carte'+(wTotal>1?'s':'')+' Wallet enregistrée'+(wTotal>1?'s':'')+(free?' (2 campagnes / mois sur Stamp)':'')+'.</span>';
      }
      if(over)note.innerHTML=icon('alert')+'<span>'+EMAIL_ERRORS.monthly_limit+'</span>';
      else if(none)note.innerHTML=icon('info')+'<span>'+EMAIL_ERRORS.empty_audience+(useWallet?' Seul le message Wallet partira.':'')+'</span>';
    }
    async function count(){
      var r=await db.rpc('merchant_email_info').then(function(x){return x},function(){return{error:true}});if(!f.isConnected)return;
      if(r.error){cnt.textContent='Le nombre d’abonnés n’a pas pu être lu. Rechargez la page.';return}
      info=r.data;var agEl=content.querySelector('[data-em-agreed]');if(agEl)agEl.textContent=fmt(info.audiences.all);sync();
    }
    f.addEventListener('input',sync);f.addEventListener('change',sync);
    content.querySelectorAll('[data-em-idea]').forEach(function(b){b.onclick=function(){var x=IDEAS[Number(b.dataset.emIdea)];if(!x)return;f.badge.value=x[1];f.subject.value=x[2];f.body.value=x[3];sync()}});
    var mobPrevBtn=content.querySelector('[data-em-mobile-preview]');
    if(mobPrevBtn)mobPrevBtn.onclick=function(){
      var old=document.querySelector('dialog.em-preview-modal');if(old)old.remove();
      var useWallet=f.ch_wallet.checked,walletTitle=(f.subject.value.trim()||('Une offre spéciale chez '+shop)).slice(0,60),walletBody=(f.body.value.trim()||'Présentez votre carte en boutique cette semaine et profitez de votre avantage !').slice(0,140);
      var d=document.createElement('dialog');d.className='em-preview-modal';
      d.innerHTML='<div class="em-preview-modal-box"><div class="pack-modal-head"><div><span class="badge active">'+(miniChan?esc(miniChan.textContent):'Aperçu')+'</span><h3>Template e-mail client</h3></div><button type="button" class="pack-modal-close" aria-label="Fermer">×</button></div>'+(useWallet?'<div class="em-wallet-prev" style="margin-bottom:0"><div class="em-wallet-prev-head"><img src="/images/stamup-brand/wallet/stamup-wallet-icon.png" alt=""><span><small>Notification Google Wallet · '+fmt(wTotal)+' carte'+(wTotal>1?'s':'')+'</small><strong>'+esc(walletTitle)+'</strong></span></div><p>'+esc(walletBody)+'</p></div>':'')+'<iframe title="Aperçu e-mail client" sandbox style="width:100%;height:460px;border:1px solid var(--border);border-radius:12px;background:#F8F7F2"></iframe></div>';
      document.body.appendChild(d);
      d.querySelector('iframe').srcdoc=currentHtml();
      d.querySelector('.pack-modal-close').onclick=function(){d.close?d.close():d.remove()};
      d.addEventListener('click',function(ev){if(ev.target===d)(d.close?d.close():d.remove())});
      if(typeof d.showModal==='function')d.showModal();else d.setAttribute('open','');
    };
    f.onsubmit=async function(ev){
      ev.preventDefault();msg.textContent='';msg.style.color='';
      var useEmail=f.ch_email.checked,useWallet=f.ch_wallet.checked;
      if(!useEmail&&!useWallet)return;
      var title=f.subject.value.trim(),body=f.body.value.trim();
      if(title.length<2){msg.style.color='#c53939';msg.textContent='L’objet doit faire au moins 2 caractères.';f.subject.focus();return}
      if(body.length<2){msg.style.color='#c53939';msg.textContent='Le message doit faire au moins 2 caractères.';f.body.focus();return}
      if(useWallet&&!active){msg.style.color='#c53939';msg.textContent='Activez d’abord votre carte de fidélité pour diffuser sur Wallet.';return}
      busy=true;sub.disabled=true;sub.textContent='Envoi…';
      var results=[],errs=[];
      if(useEmail&&!agreed())useEmail=false;
      if(useWallet){
        try{
          var rw=await db.rpc('merchant_push_create',{p_title:title.slice(0,60),p_body:body.slice(0,200),p_audience:f.audience.value,p_send_at:null});
          if(rw.error)throw rw.error;
          if(rw.data&&rw.data.error)throw new Error(rw.data.error==='campaign_limit'||rw.data.error==='monthly_limit'?'Limite mensuelle de 2 campagnes Wallet atteinte sur Stamp.':rw.data.error);
          try{await db.functions.invoke('loyalty-push',{body:{action:'process'}})}catch(x){}
          results.push('Message Wallet envoyé ✓');f.ch_wallet.checked=false; // a second try for the e-mail must not send it again
        }catch(x){errs.push('Wallet : '+(x.message||x))}
      }
      if(useEmail){
        try{
          var re=await db.functions.invoke('loyalty-email',{body:{
            action:'send_campaign',
            audience:f.audience.value,
            subject:title,
            badge_label:f.badge.value.trim(),
            body:body
          }});
          var d=re.data||{};if(re.error)d=await Promise.resolve(re.error.context&&re.error.context.json?re.error.context.json():{}).catch(function(){return{}});
          if(re.error||d.error)throw new Error(EMAIL_ERRORS[d.error]||'L’e-mail n’est pas parti. Réessayez, ou écrivez à contact@sbmarketing.fr.');
          if(d.failed&&!d.sent)throw new Error('Le service d’envoi a refusé la campagne. Écrivez à contact@sbmarketing.fr.');
          results.push('E-mail envoyé à '+d.sent+' client'+(d.sent>1?'s':'')+' ✓'+(d.waiting?' ('+d.waiting+' partiront dans quelques minutes)':''));
        }catch(x){
          errs.push('E-mail : '+((x&&x.message)||x));
        }
      }
      if(results.length&&!errs.length){
        msg.style.color='#15803D';msg.textContent=results.join(' · ');
        toast(results.join(' · '));f.subject.value='';f.body.value='';
      }else if(results.length&&errs.length){
        msg.style.color='#b45309';msg.textContent=results.join(' · ')+' — '+errs.join(' · ');
        toast(results.join(' · '));
      }else{
        msg.style.color='#c53939';msg.textContent=errs.join(' · ');
      }
      if(results.length&&!errs.length)f.ch_wallet.checked=true;
      busy=false;sync();count();
    };
    sync();count();
  }
  function packView(){window.StamupPacks.render({box:content,db:db,state:state,esc:esc,icon:icon,head:head,toast:toast,reload:load,adminView:adminView})}
  // Magic Avis lives in magic.js.
  function magicView(){alertsSeen('#magic');window.StamupMagic.render({box:content,db:db,state:state,esc:esc,icon:icon,head:head,toast:toast,setDirty:function(v){dirty=v},reload:load,clientId:state.session.user.id,adminView:adminView,chart:enhanceChart})}
  function protection(){
    var p=state.program||{},events=state.riskEvents,counts={};events.forEach(function(x){counts[x.event_type]=(counts[x.event_type]||0)+1});
    var rows=events.length?'<div class="table-wrap"><table class="data-table mobile-cards"><thead><tr><th>Date</th><th>Alerte</th><th>Client</th><th>Détail</th></tr></thead><tbody>'+events.map(function(x){var m=state.members.find(function(y){return y.id===x.entity_reference})||{},meta=x.metadata||{},detail=x.event_type==='scan_too_far'&&meta.distance_m?Math.round(meta.distance_m)+' m du commerce':x.event_type==='rapid_scan_blocked'&&meta.seconds_after_visit!=null?meta.seconds_after_visit+' s après le premier scan':x.event_type==='scan_limit_reached'?'Maximum '+(meta.limit||p.max_scans_per_day||3)+' scans':'Tentative automatiquement bloquée';return'<tr><td data-label="Date">'+date(x.created_at)+'</td><td data-label="Alerte"><span class="risk-pill '+esc(x.event_type)+'">'+esc(riskName(x.event_type))+'</span></td><td data-label="Client">'+esc([m.first_name,m.last_name].filter(Boolean).join(' ')||m.email||'Appareil inconnu')+'</td><td data-label="Détail">'+esc(detail)+'</td></tr>'}).join('')+'</tbody></table></div>':'<div class="empty-state">Aucune activité suspecte détectée.</div>';
    content.innerHTML=head('','Protection anti-fraude','Les tentatives anormales sont bloquées et regroupées ici.')+guideBox('Votre programme est protégé automatiquement','Les scans en double ou trop rapides sont bloqués. Activez la position pour empêcher les scans hors du commerce.','<span class="cx-anim-pulse">'+icon('shield')+'</span>',true)+'<section class="fraud-summary"><article><span>24 h</span><strong>'+fmt(events.filter(function(x){return Date.now()-new Date(x.created_at)<86400000}).length)+'</strong><small>Alertes récentes</small></article><article><span>Doublons</span><strong>'+fmt(counts.duplicate_scan_blocked||0)+'</strong><small>Scans refusés</small></article><article><span>Distance</span><strong>'+fmt(counts.scan_too_far||0)+'</strong><small>Hors zone</small></article></section><section class="panel"><div class="panel-head"><div><h2>Règles de protection</h2><p>Les doublons restent toujours bloqués. Ajustez les seuils d’alerte et la vérification sur place.</p></div><span class="security-status"><i></i>Active</span></div>'+(state.program?'<form data-protection-form><div class="form-grid"><label class="lp-field"><span>Scans maximum par jour</span><input name="max_scans" type="number" min="1" max="20" value="'+esc(p.max_scans_per_day||3)+'"></label><label class="lp-field"><span>Alerte de scan rapide</span><select name="rapid_window">'+[[30,'Moins de 30 secondes'],[60,'Moins de 1 minute'],[90,'Moins de 1 min 30'],[180,'Moins de 3 minutes'],[300,'Moins de 5 minutes']].map(function(o){return'<option value="'+o[0]+'"'+(Number(p.rapid_scan_window_seconds||90)===o[0]?' selected':'')+'>'+o[1]+'</option>'}).join('')+'</select></label><label class="lp-field"><span>Rayon autorisé (mètres)</span><input name="radius" type="number" min="25" max="1000" value="'+esc(p.geofence_radius||100)+'"></label><label class="switch-field"><input name="location_required" type="checkbox"'+(p.location_required?' checked':'')+(state.profile.latitude==null?' disabled':'')+'><span></span><b>Vérifier la position du client</b><small>'+(state.profile.latitude==null?'Enregistrez d’abord la position du commerce dans Paramètres.':'Bloque les visites effectuées hors du rayon autorisé.')+'</small></label></div><div class="form-actions"><button class="lp-primary" type="submit">Enregistrer la protection</button></div><p class="lp-message" data-form-message></p></form>':'<div class="notice">Activez d’abord votre carte de fidélité.</div>')+askStamupBox('protection_setup')+'</section><section class="panel"><div class="panel-head"><div><h2>Journal des alertes</h2><p>Les événements les plus récents, sans conserver la position exacte du client.</p></div></div>'+rows+'</section>';
    bindAskStamup(content);
    var f=content.querySelector('[data-protection-form]');if(!f)return;f.onsubmit=async function(ev){ev.preventDefault();var d=new FormData(f),b=f.querySelector('button'),m=f.querySelector('[data-form-message]');buttonBusy(b,true,'Enregistrement…');var r=await db.rpc('save_my_loyalty_features',featurePayload({p_max_scans_per_day:Number(d.get('max_scans')),p_rapid_scan_window_seconds:Number(d.get('rapid_window')),p_location_required:d.has('location_required'),p_geofence_radius:Number(d.get('radius'))}));if(r.error){m.textContent='Erreur : '+r.error.message;buttonBusy(b,false,'Enregistrer la protection');return}await load();toast('Protection anti-fraude mise à jour')};
  }
  var REVIEWS_REQUEST='Activer le module Avis Google'; // title used by client_request_google_module()
  function reviewsLocked(){
    var asked=(state.creditRequests||[]).some(function(x){return x.title===REVIEWS_REQUEST&&['pending','in_progress','in_review'].indexOf(x.status)>=0}),offer=asked?'':window.StamupPacks.offer('google_reviews');
    if(offer){content.innerHTML=head('','Avis Google','Reliez votre fiche Google à Stamup.')+offer;return}
    content.innerHTML=head('','Avis Google','Reliez votre fiche Google à Stamup.')+'<section class="panel locked-page"><h2>'+(asked?'Votre demande est envoyée':'Ce module n’est pas encore activé')+'</h2><p>'+(asked?'L’équipe Stamup l’étudie et vous répond. Vous pouvez la suivre dans <a href="#credits">Crédits</a>.':'Il permet de relier votre fiche Google à votre espace Stamup. La demande est gratuite et ne vous engage à rien.')+'</p>'+
      (asked?'':'<div class="google-actions"><button class="lp-primary" type="button" data-ask-reviews'+(adminView?' disabled':'')+'>Demander l’activation</button></div>')+(adminView&&!asked?'<p class="ws-muted">Vous consultez l’espace de ce client. Activez le module depuis Client features.</p>':'')+'<p class="lp-message" role="alert"></p></section>';
    var b=content.querySelector('[data-ask-reviews]');
    if(b)b.onclick=async function(){
      buttonBusy(b,true,'Envoi…');var r=await db.rpc('client_request_google_module');
      if(r.error){buttonBusy(b,false,'Demander l’activation');content.querySelector('.lp-message').textContent='Votre demande n’a pas été envoyée. Réessayez, ou écrivez à contact@sbmarketing.fr.';return}
      await load();toast('Demande envoyée à Stamup');
    };
  }
  // Red counters of the menu and the bell, plus notifications dropdown. A Google review or Magic Avis alert is read once its page is opened.
  function renderNotificationsMenu(){
    var listEl=document.querySelector('[data-notif-list]');if(!listEl||!state.profile)return; // called once before the shop's data has arrived
    var items=[];
    var pendingVisits=state.visits.filter(function(x){return x.status==='pending'}).length;
    if(pendingVisits)items.push({title:pendingVisits+' visite'+(pendingVisits>1?'s':'')+' à valider',desc:'Cliquez pour confirmer ou refuser les passages en attente.',route:'visits',unread:true,at:''});
    var reviewCredits=(state.creditRequests||[]).filter(function(x){return x.status==='in_review'}).length;
    if(reviewCredits)items.push({title:reviewCredits+' demande'+(reviewCredits>1?'s':'')+' de crédits prête'+(reviewCredits>1?'s':'')+' à vérifier',desc:'Consultez la réponse de l’équipe Stamup.',route:'credits',unread:true,at:''});
    var unreadChat=(state.chatMessages||[]).filter(function(x){return x.sender_role==='admin'&&!x.read_by_client}).length;
    if(unreadChat)items.push({title:unreadChat+' nouveau'+(unreadChat>1?'x':'')+' message'+(unreadChat>1?'s':'')+' Stamup',desc:'Ouvrir votre messagerie.',route:'chat',unread:true,at:''});
    var calReady=state.calendar.filter(function(x){return x.status==='ready_for_review'}).length;
    if(calReady)items.push({title:calReady+' publication'+(calReady>1?'s':'')+' à valider',desc:'Consultez votre Content Calendar.',route:'content-calendar',unread:true,at:''});
    if(!hasPosition())items.push({title:'Position du commerce requise',desc:'Enregistrez votre adresse GPS dans Paramètres.',route:'settings',unread:true,at:''});
    (state.notifications||[]).slice(0,15).forEach(function(n){
      var rawRoute=(n.route||'overview').replace(/^#/,'');
      var target=n.content_id?'content-calendar?item='+encodeURIComponent(n.content_id):rawRoute;
      items.push({id:n.id,title:n.title||labels[rawRoute.split('?')[0]]||'Notification',desc:n.body||n.message||'',route:target,unread:!n.read_at,at:n.created_at});
    });
    var hasUnreadDb=(state.notifications||[]).some(function(x){return!x.read_at});
    listEl.innerHTML='<div class="sbx-notif-head"><strong>Notifications</strong>'+(hasUnreadDb?'<button type="button" data-notif-read-all>Tout lire</button>':'')+'</div>'+
      (items.length?items.map(function(it){
        return'<button type="button" class="sbx-notif-item'+(it.unread?' is-unread':'')+'" data-notif-go="'+esc(it.route)+'"'+(it.id?' data-notif-id="'+esc(it.id)+'"':'')+'><span class="sbx-notif-dot" aria-hidden="true"></span><span class="sbx-notif-copy"><strong>'+esc(it.title)+'</strong>'+(it.desc?'<small>'+esc(it.desc)+'</small>':'')+(it.at?'<time>'+date(it.at)+'</time>':'')+'</span></button>';
      }).join(''):'<p class="sbx-notif-empty">Aucune notification pour le moment.</p>');
    listEl.querySelectorAll('[data-notif-go]').forEach(function(btn){
      btn.onclick=function(){
        var nid=btn.dataset.notifId,target=btn.dataset.notifGo||'overview';
        var menu=btn.closest('details.sbx-menu');if(menu)menu.open=false;
        if(nid&&!adminView){
          var now=new Date().toISOString();
          var row=(state.notifications||[]).find(function(x){return x.id===nid});
          if(row&&!row.read_at){row.read_at=now;syncAlerts();db.from('client_notifications').update({read_at:now}).eq('id',nid).then(function(){},function(){})}
        }
        if(target==='chat'&&chatInWindow()){window.StamupSupport.open('messages');return}
        location.hash=target;
      };
    });
    var readAll=listEl.querySelector('[data-notif-read-all]');
    if(readAll)readAll.onclick=function(){
      var unreadDb=(state.notifications||[]).filter(function(x){return!x.read_at});
      if(!unreadDb.length||adminView)return;
      var now=new Date().toISOString();
      unreadDb.forEach(function(x){x.read_at=now});
      syncAlerts();
      db.from('client_notifications').update({read_at:now}).in('id',unreadDb.map(function(x){return x.id})).then(function(){},function(){});
    };
  }
  function syncAlerts(){
    var waiting=state.calendar.filter(function(x){return x.status==='ready_for_review'}).length,unread=state.notifications.filter(function(x){return!x.read_at}),content=unread.filter(function(x){return x.route!=='#reviews'&&x.route!=='#magic'&&!supportAlert(x)}).length;document.querySelectorAll('[data-content-count]').forEach(function(x){var c=Math.max(waiting,content);x.textContent=c;x.hidden=!c});
    var magic=unread.filter(function(x){return x.route==='#magic'}).length;document.querySelectorAll('[data-magic-count]').forEach(function(x){x.textContent=magic;x.hidden=!magic});
    var bell=document.querySelector('[data-notifications]'),pending=state.visits.filter(function(x){return x.status==='pending'}).length+unread.length;if(bell){var count=bell.querySelector('i');count.textContent=pending>9?'9+':pending;count.hidden=!pending;bell.classList.toggle('has-alert',!!pending);document.querySelectorAll('[data-position-alert]').forEach(function(e){e.hidden=state.profile.latitude!=null&&state.profile.longitude!=null});var menu=pending-unread.length+content;document.querySelectorAll('[data-pending-count]').forEach(function(e){e.textContent=menu>99?'99+':menu;e.hidden=!menu});bell.title=pending?pending+' action'+(pending>1?'s':'')+' en attente':'Aucune action en attente'}
    renderNotificationsMenu();
  }
  // Online support window (support.js). A link to #chat opens it for the shops without the full "Messagerie" page.
  var supportLink=false;
  function chatInWindow(){return!!window.StamupSupport&&window.StamupSupport.ready()&&!featureActive('chat')}
  function supportAlert(x){return x.route==='#chat'&&String(x.body||'').indexOf('[CAL_')!==0}
  function syncSupport(){
    if(!window.StamupSupport)return;
    window.StamupSupport.sync({db:db,state:state,esc:esc,toast:toast,adminView:adminView,creditsLeft:function(){return creditSummary().remaining},
      openCredit:function(id){creditsTab=id?'follow':'ask';if(id){creditsFollowId=id;creditsFilter='all'}if(route()==='credits')render();else location.hash='credits'},
      onRead:function(){document.querySelectorAll('[data-chat-count]').forEach(function(x){x.hidden=true});alertsSeen('#chat',supportAlert);renderNotificationsMenu()}});
    if(!supportLink){supportLink=true;openSupportLink()}
  }
  function openSupportLink(){if(location.hash==='#chat'&&chatInWindow()){window.StamupSupport.open('messages');return true}return false}
  function alertsSeen(route,only){
    var list=state.notifications.filter(function(x){return!x.read_at&&x.route===route&&(!only||only(x))}),now=new Date().toISOString();if(adminView||!list.length)return;
    db.from('client_notifications').update({read_at:now}).in('id',list.map(function(x){return x.id})).then(function(r){if(r.error)return;list.forEach(function(x){x.read_at=now});syncAlerts()});
  }
  function reviews(){
    if(state.features.google_reviews!==true)return reviewsLocked();
    alertsSeen('#reviews');
    var latest=state.googleReviews[0]||null,prev=state.googleReviews[1]||null;
    var rating=latest?Number(latest.rating).toFixed(1).replace('.',','):'—';
    var totalRev=latest?Number(latest.total_reviews)||0:0;
    var newMonth=latest?Number(latest.new_reviews_month)||0:0;
    var prevNew=prev?Number(prev.new_reviews_month)||0:0;
    var growthPct=prevNew?Math.round((newMonth-prevNew)/prevNew*100):(newMonth?100:0);
    var respRate=latest?Number(latest.response_rate)||0:0;
    // Figures only when Stamup has entered a monthly report: without one, zeros would look like a real result.
    var figures=latest?'<section class="stats-grid rv-stats" aria-label="Chiffres Google">'+
        '<article class="stat-card"><small>Note Google</small><strong>'+rating+' <span class="rv-out">/ 5</span></strong><span>'+(latest.notes?esc(latest.notes):'Rapport '+esc(latest.report_month.slice(0,7)))+'</span></article>'+
        stat('Total des avis',totalRev,'Rapport '+esc(latest.report_month.slice(0,7)))+
        '<article class="stat-card"><small>Nouveaux avis du mois</small><strong>'+fmt(newMonth)+'</strong><span>'+(prevNew?(growthPct>=0?'+':'')+growthPct+' % par rapport au mois précédent':'Premier rapport')+'</span></article>'+
        '<article class="stat-card"><small>Taux de réponse</small><strong>'+(latest.response_rate==null?'—':respRate+' %')+'</strong><span>Avis auxquels vous avez répondu</span></article>'+
      '</section>':'';
    content.innerHTML=head('','Avis Google','Vos avis et les chiffres de votre fiche Google.')+
      '<div data-google-data></div><div data-google-connect></div><div data-google-manual>'+figures+'</div>';
    window.StamupGoogle.mount(content.querySelector('[data-google-connect]'),{db:db,data:content.querySelector('[data-google-data]'),chart:enhanceChart,growth:growthBadge,adminView:adminView,clientId:state.session.user.id});
  }
  // The shop's position, used for on-site verification and Google Wallet nearby reminders.
  var settingsTab='position';
  function hasPosition(){return state.profile.latitude!=null&&state.profile.longitude!=null}
  function savedAddressLabel(){try{return localStorage.getItem('sb_pos_addr_'+(state.session&&state.session.user?state.session.user.id:''))||''}catch(x){return''}}
  function formatOsmAddress(a,fallback){
    a=a||{};
    var street=[a.house_number,a.road||a.pedestrian||a.footway].filter(Boolean).join(' '),city=a.city||a.town||a.village||a.municipality||'',pc=a.postcode||'';
    var line=[street,[pc,city].filter(Boolean).join(' ')].filter(Boolean).join(', ')||(fallback||'');
    return{label:line.slice(0,180),city:city,postal_code:pc};
  }
  async function reverseGeocode(lat,lng){
    try{
      var ac=typeof AbortController!=='undefined'?new AbortController():null,tm=ac?setTimeout(function(){ac.abort()},5000):null;
      var r=await fetch('https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat='+encodeURIComponent(lat)+'&lon='+encodeURIComponent(lng)+'&accept-language=fr',{signal:ac?ac.signal:undefined});
      if(tm)clearTimeout(tm);
      if(!r.ok)return null;
      var d=await r.json();
      return formatOsmAddress(d&&d.address,d&&d.display_name);
    }catch(x){return null}
  }
  async function forwardGeocode(q){
    try{
      var ac=typeof AbortController!=='undefined'?new AbortController():null,tm=ac?setTimeout(function(){ac.abort()},6000):null;
      var r=await fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=5&accept-language=fr&q='+encodeURIComponent(q),{signal:ac?ac.signal:undefined});
      if(tm)clearTimeout(tm);
      if(!r.ok)return[];
      var rows=await r.json();
      return(Array.isArray(rows)?rows:[]).map(function(row){
        var parsed=formatOsmAddress(row.address,row.display_name);
        return{lat:Number(Number(row.lat).toFixed(6)),lng:Number(Number(row.lon).toFixed(6)),addr:parsed.label||row.display_name,city:parsed.city,postal_code:parsed.postal_code};
      }).filter(function(x){return Number.isFinite(x.lat)&&Number.isFinite(x.lng)});
    }catch(x){return[]}
  }
  function miniMapHtml(lat,lng){
    var la=Number(lat),ln=Number(lng);
    if(!Number.isFinite(la)||!Number.isFinite(ln))return'';
    var d=0.0022,bbox=[ln-d,la-d,ln+d,la+d].map(function(n){return n.toFixed(6)}).join(',');
    var src='https://www.openstreetmap.org/export/embed.html?bbox='+encodeURIComponent(bbox)+'&layer=mapnik&marker='+encodeURIComponent(la.toFixed(6)+','+ln.toFixed(6));
    return'<iframe class="pos-map" title="Carte du commerce" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="'+src+'"></iframe>';
  }
  function radiusSelectHtml(attr,val){
    var cur=Number(val)||100,opts=[100,200,300];if(opts.indexOf(cur)<0)opts.push(cur);
    return'<div class="pos-radius-row"><label><span>Rayon de tolérance autour du commerce</span> <select '+attr+'>'+opts.map(function(m){return'<option value="'+m+'"'+(m===cur?' selected':'')+'>'+m+' mètres'+(m===100?' (centre-ville)':m===200?' (recommandé)':' (zone large)')+'</option>'}).join('')+'</select></label></div>';
  }
  function positionPanel(){
    var p=state.profile,known=hasPosition(),prog=state.program||{},verify=!!prog.location_required,radius=Number(prog.geofence_radius)||100,savedAddr=savedAddressLabel()||[p.postal_code,p.city].filter(Boolean).join(' ');
    return'<section class="panel position-panel '+(known?'is-verified':'is-required')+'" data-pos-panel>'+
      (known?'<div class="panel-head"><div><div class="pos-verified-tag"><span aria-hidden="true">✓</span>Position vérifiée</div><h2>Position du commerce</h2><p><strong data-pos-verified-addr>'+(savedAddr?esc(savedAddr):esc(p.latitude+', '+p.longitude))+'</strong> · <code>'+esc(p.latitude+', '+p.longitude)+'</code> · <a target="_blank" rel="noopener" href="https://www.google.com/maps?q='+esc(p.latitude+','+p.longitude)+'">Voir sur la carte</a></p><p class="pos-sub-note">'+(verify?'Vérification sur place activée · ':'Vérification sur place désactivée · ')+'Votre protection anti-fraude et Google Wallet utilisent cette position.</p></div><span class="badge active">Vérifiée ✓</span></div>'+miniMapHtml(p.latitude,p.longitude)+(state.program?radiusSelectHtml('data-pos-radius-verified',radius):'')+'<div class="position-actions"><button class="lp-secondary" type="button" data-save-position>↻ Détecter à nouveau</button><small>À refaire ou rechercher ci-dessous si vous déménagez.</small></div>'
        :'<div class="panel-head"><div><h2>Position du commerce</h2><p>Détectez automatiquement votre boutique ou recherchez son adresse, puis confirmez en un clic.</p></div><span class="badge rejected">À vérifier</span></div>'+
        '<div class="position-why"><p><strong>Pourquoi vérifier votre position ?</strong> Elle protège votre QR code contre les scans à distance et active les rappels à proximité sur Google Wallet.</p><ul><li>Seules les visites faites <strong>dans votre commerce</strong> sont comptées.</li><li>Détection GPS instantanée (sur téléphone) ou recherche d’adresse manuelle (depuis un ordinateur).</li></ul></div>'+
        '<div class="position-actions"><button class="lp-primary" type="button" data-save-position>Détecter ma position automatiquement</button></div>')+
      '<div class="pos-search-box" data-pos-search-box>'+
        '<label class="lp-field" style="margin:0"><span>Rechercher mon adresse (si vous êtes sur ordinateur ou hors boutique)</span><div class="pos-search-row"><input type="search" data-pos-search placeholder="Ex. 12 Rue de la Gare, Nice" autocomplete="street-address"><button class="lp-secondary" type="button" data-pos-search-btn>Rechercher</button></div></label>'+
        '<div class="pos-results" data-pos-results hidden></div>'+
      '</div>'+
      '<div class="pos-confirm-card" data-pos-confirm hidden>'+
        '<div class="pos-confirm-head"><span class="badge pending">À confirmer</span><strong>Adresse détectée : vérifiez le point sur la carte ci-dessous</strong></div>'+
        '<p class="pos-confirm-addr" data-pos-addr>Recherche de l’adresse…</p>'+
        '<p class="pos-confirm-meta" data-pos-meta></p>'+
        '<div data-pos-map-slot></div>'+
        (state.program?'<label class="switch-field" style="margin-top:10px"><input type="checkbox" data-position-verify checked><span></span><b>Compter uniquement les visites faites sur place</b><small>Recommandé. Bloque les scans faits en dehors du commerce.</small></label>'+radiusSelectHtml('data-pos-radius-confirm',radius):'')+
        '<div class="pos-confirm-actions"><button class="lp-primary green" type="button" data-confirm-position>✓ Oui, confirmer cette adresse</button><button class="small-btn" type="button" data-retry-position>↻ Recommencer</button></div>'+
      '</div>'+
      '<p class="lp-message" role="status" data-position-message></p></section>';
  }
  function bindPosition(){
    var panel=content.querySelector('[data-pos-panel]'),detectBtn=content.querySelector('[data-save-position]'),retryBtn=content.querySelector('[data-retry-position]'),confirmBtn=content.querySelector('[data-confirm-position]'),confirmBox=content.querySelector('[data-pos-confirm]'),addrEl=content.querySelector('[data-pos-addr]'),metaEl=content.querySelector('[data-pos-meta]'),mapSlot=content.querySelector('[data-pos-map-slot]'),msg=content.querySelector('[data-position-message]'),verify=content.querySelector('[data-position-verify]'),radiusConfirm=content.querySelector('[data-pos-radius-confirm]'),radiusVerified=content.querySelector('[data-pos-radius-verified]'),searchInput=content.querySelector('[data-pos-search]'),searchBtn=content.querySelector('[data-pos-search-btn]'),resultsBox=content.querySelector('[data-pos-results]'),verifiedAddrEl=content.querySelector('[data-pos-verified-addr]'),detected=null,searchRows=[];
    if(!detectBtn)return;
    function setBusy(on){detectBtn.disabled=on;if(retryBtn)retryBtn.disabled=on;if(confirmBtn)confirmBtn.disabled=on;if(searchBtn)searchBtn.disabled=on}
    function showCandidate(cand){
      detected=cand;
      if(addrEl)addrEl.textContent=cand.addr||('Position GPS : '+cand.lat+', '+cand.lng);
      if(metaEl)metaEl.innerHTML='Coordonnées : <code>'+esc(cand.lat+', '+cand.lng)+'</code>'+(cand.acc!=null?' · Précision ±'+cand.acc+' m':' · Adresse sélectionnée')+' · <a target="_blank" rel="noopener" href="https://www.google.com/maps?q='+esc(cand.lat+','+cand.lng)+'">Voir sur Google Maps ↗</a>'+(cand.acc>150?'<br><small class="pos-warn-note">Précision large (±'+cand.acc+' m) : vérifiez la carte ci-dessous ou utilisez la recherche d’adresse.</small>':'');
      if(mapSlot)mapSlot.innerHTML=miniMapHtml(cand.lat,cand.lng);
      if(confirmBox){confirmBox.hidden=false;confirmBox.scrollIntoView({behavior:'smooth',block:'nearest'})}
      msg.textContent='';
    }
    if(hasPosition()&&!savedAddressLabel()&&verifiedAddrEl){
      reverseGeocode(state.profile.latitude,state.profile.longitude).then(function(geo){
        if(!panel.isConnected||!geo||!geo.label)return;
        verifiedAddrEl.textContent=geo.label;
        try{localStorage.setItem('sb_pos_addr_'+state.session.user.id,geo.label)}catch(y){}
      });
    }
    if(radiusVerified&&state.program){
      radiusVerified.onchange=async function(){
        var val=Number(radiusVerified.value)||100;radiusVerified.disabled=true;
        var f=await db.rpc('save_my_loyalty_features',featurePayload({p_geofence_radius:val}));
        radiusVerified.disabled=false;
        if(f.error){msg.style.color='#c53939';msg.textContent='Erreur : '+f.error.message;return}
        state.program.geofence_radius=val;toast('Rayon mis à jour ('+val+' m) ✓');
      };
    }
    function runDetect(){
      if(!navigator.geolocation){msg.style.color='#c53939';msg.textContent='Cet appareil ne donne pas sa position. Utilisez la recherche d’adresse ci-dessous.';return}
      if(!window.confirm('Stamup va utiliser votre position précise une seule fois pour proposer l’adresse de votre commerce. Si vous confirmez l’adresse, ses coordonnées seront enregistrées avec votre compte pour la protection anti-fraude. Aucun suivi en arrière-plan n’est effectué. Continuer ?'))return;
      setBusy(true);msg.style.color='';msg.textContent='Détection de votre position en cours…';if(confirmBox)confirmBox.hidden=true;if(resultsBox)resultsBox.hidden=true;
      navigator.geolocation.getCurrentPosition(async function(x){
        var c=x.coords,lat=Number(c.latitude.toFixed(6)),lng=Number(c.longitude.toFixed(6)),acc=Math.round(c.accuracy||0);
        msg.textContent='Adresse trouvée · vérification de la rue…';
        var geo=await reverseGeocode(lat,lng);
        if(!panel.isConnected)return;
        setBusy(false);
        showCandidate({lat:lat,lng:lng,acc:acc,addr:geo?geo.label:'',city:geo?geo.city:'',postal_code:geo?geo.postal_code:''});
      },function(x){
        setBusy(false);msg.style.color='#c53939';
        msg.textContent=x.code===1?'Localisation refusée. Autorisez-la ou utilisez la recherche d’adresse ci-dessous.':'Position introuvable. Utilisez la recherche d’adresse ci-dessous.';
      },{enableHighAccuracy:true,timeout:15000,maximumAge:0});
    }
    async function runSearch(){
      var q=(searchInput&&searchInput.value||'').trim();
      if(q.length<3){msg.style.color='#c53939';msg.textContent='Saisissez au moins 3 caractères pour rechercher une adresse.';if(searchInput)searchInput.focus();return}
      setBusy(true);msg.style.color='';msg.textContent='Recherche de l’adresse…';if(resultsBox)resultsBox.hidden=true;
      searchRows=await forwardGeocode(q);
      if(!panel.isConnected)return;
      setBusy(false);
      if(!searchRows.length){msg.style.color='#c53939';msg.textContent='Aucune adresse trouvée. Essayez avec le numéro, la rue et la ville.';return}
      msg.textContent='';
      if(searchRows.length===1){showCandidate(searchRows[0]);return}
      resultsBox.innerHTML=searchRows.map(function(row,idx){return'<button type="button" class="pos-pick" data-pos-pick="'+idx+'"><strong>'+esc(row.addr)+'</strong><small>'+esc(row.lat+', '+row.lng)+'</small></button>'}).join('');
      resultsBox.hidden=false;
    }
    detectBtn.onclick=runDetect;
    if(retryBtn)retryBtn.onclick=runDetect;
    if(searchBtn)searchBtn.onclick=runSearch;
    if(searchInput)searchInput.onkeydown=function(ev){if(ev.key==='Enter'){ev.preventDefault();runSearch()}};
    if(resultsBox)resultsBox.onclick=function(ev){var b=ev.target.closest('[data-pos-pick]');if(!b)return;var row=searchRows[Number(b.dataset.posPick)];if(!row)return;resultsBox.hidden=true;showCandidate(row)};
    if(confirmBtn)confirmBtn.onclick=async function(){
      if(!detected)return;
      setBusy(true);msg.style.color='';msg.textContent='Enregistrement et vérification…';
      var patch={latitude:detected.lat,longitude:detected.lng};
      if(!state.profile.city&&detected.city)patch.city=detected.city;
      if(!state.profile.postal_code&&detected.postal_code)patch.postal_code=detected.postal_code;
      var r=await db.from('butcher_profiles').update(patch).eq('id',state.session.user.id);
      if(r.error){setBusy(false);msg.style.color='#c53939';msg.textContent='Erreur : '+r.error.message;return}
      try{if(detected.addr)localStorage.setItem('sb_pos_addr_'+state.session.user.id,detected.addr)}catch(y){}
      state.profile.latitude=detected.lat;state.profile.longitude=detected.lng;
      var rad=radiusConfirm?Number(radiusConfirm.value)||100:Number((state.program||{}).geofence_radius||100),wantNear=!!(verify&&verify.checked);
      if(state.program&&(wantNear!==!!state.program.location_required||rad!==Number(state.program.geofence_radius||100))){
        var f=await db.rpc('save_my_loyalty_features',featurePayload({p_location_required:wantNear,p_geofence_radius:rad}));
        if(f.error){await load();toast('Position enregistrée ✓');return}
      }
      await load();toast('Position du commerce vérifiée ✓');
    };
  }
  function appInfoPanel(){
    var m=window.StamupMobile,ver=(m&&m.version)||window.__STAMUP_BUNDLE_VERSION__||'Web';
    return'<section class="panel"><div class="panel-head"><div><h2>Application Stamup</h2><p>'+(m?'Alertes natives sur votre téléphone (visites à valider & récompenses débloquées) et mises à jour automatiques.':'Espace web Stamup Business.')+'</p></div><span class="badge active">v'+esc(ver)+'</span></div>'+(m?'<div class="form-actions" style="margin-top:0"><button class="lp-primary" type="button" data-native-push-test>Tester l’alerte téléphone</button></div><p class="lp-message" data-native-push-msg></p>':'')+'</section>';
  }
  function bindAppInfo(){
    var b=content.querySelector('[data-native-push-test]'),msg=content.querySelector('[data-native-push-msg]');
    if(!b||!window.StamupMobile)return;
    b.onclick=async function(){
      if(!window.confirm('Stamup souhaite vous envoyer des alertes liées à votre compte (visites à valider et récompenses). Si vous acceptez, un identifiant technique de notification sera enregistré avec votre compte et transmis au service de notification de votre téléphone. Vous pouvez retirer cette autorisation dans les réglages Android. Continuer ?'))return;
      buttonBusy(b,true,'Envoi…');msg.textContent='';
      await window.StamupMobile.registerPush();
      var res=await window.StamupMobile.sendTestAlert();
      buttonBusy(b,false,'Tester l’alerte téléphone');
      msg.style.color=res&&res.ok?'#15803D':'';
      msg.textContent=res&&res.ok?'Alerte envoyée sur votre téléphone ✓':'Activez les notifications dans les réglages du téléphone (et configurez Firebase FCM).';
    };
  }
  function privacyLegalPanel(){
    var native=!!window.StamupMobile;
    return'<section class="panel"><div class="panel-head"><div><h2>Confidentialité &amp; juridique</h2><p>Vos documents, autorisations et demandes relatives aux données.</p></div></div><div class="form-actions" style="align-items:stretch;flex-direction:column">'+
      '<a class="lp-secondary" href="https://stamup.app/confidentialite/" target="_blank" rel="noopener">Politique de confidentialité</a>'+
      '<a class="lp-secondary" href="https://stamup.app/conditions/" target="_blank" rel="noopener">Conditions générales</a>'+
      (native?'<button class="lp-secondary" type="button" data-manage-permissions>Gérer les autorisations</button>':'<p>Les autorisations se gèrent dans les réglages de votre navigateur.</p>')+
      (native?'<button class="lp-secondary" type="button" data-enable-notifications>Préférences de notifications</button>':'')+
      '<a class="lp-secondary" href="mailto:contact@sbmarketing.fr?subject=Demande%20d%27acc%C3%A8s%20%C3%A0%20mes%20donn%C3%A9es">Demander mes données personnelles</a>'+
      '<a class="lp-secondary" href="mailto:contact@sbmarketing.fr?subject=Confidentialit%C3%A9%20Stamup">Contacter le support confidentialité</a>'+
      '</div><p class="lp-message" data-privacy-message role="status"></p></section>'+
      (adminView||state.staffMembership?'':'<section class="panel"><div class="panel-head"><div><h2>Supprimer mon compte</h2><p>Supprime définitivement votre compte, votre carte de fidélité et les données de vos clients.</p></div></div><div class="form-actions" style="margin-top:0"><button class="small-btn danger" type="button" data-delete-account>Supprimer mon compte</button></div></section>');
  }
  // Google Play requires a way to delete the account inside the app. The function checks the password and deletes everything.
  var DELETE_ERRORS={wrong_password:'Mot de passe incorrect. Vous l’avez oublié ? Déconnectez-vous, puis touchez « Mot de passe oublié ».',too_many_attempts:'Trop d’essais. Patientez quelques minutes, puis recommencez.',admin_account:'Un compte administrateur ne peut pas être supprimé ici.',shared_account:'Ce compte ouvre aussi un autre service SB Marketing. Écrivez à contact@sbmarketing.fr pour le supprimer.',unauthorized:'Votre session a expiré. Reconnectez-vous, puis recommencez.'};
  function openDeleteAccount(){
    if(document.getElementById('delete-account-modal'))return;
    var wrap=document.createElement('div');wrap.id='delete-account-modal';
    wrap.innerHTML='<div class="ws-modal-backdrop" data-close></div><article class="ws-modal" role="dialog" aria-modal="true" aria-labelledby="delete-account-title"><h2 id="delete-account-title">Supprimer votre compte ?</h2><p>Seront supprimés <strong>tout de suite et définitivement</strong> :</p><ul style="margin:0 0 14px;padding-left:20px;line-height:1.6"><li>votre compte et votre commerce « '+esc(state.profile.business_name)+' »</li><li>votre carte de fidélité : le QR code affiché en boutique ne marchera plus</li><li>vos clients ('+state.members.length+'), leurs tampons et leurs récompenses</li><li>vos images, demandes, statistiques et la liaison avec Google</li></ul><p>Personne ne pourra les récupérer, même Stamup.</p>'+
      '<form><label class="lp-field"><span>Votre mot de passe</span><input name="password" type="password" autocomplete="current-password" required></label><label class="lp-field"><span>Écrivez SUPPRIMER pour confirmer</span><input name="confirm" autocomplete="off" autocapitalize="characters" spellcheck="false" required></label><p class="lp-message" role="alert"></p><div class="form-actions"><button class="lp-secondary" type="button" data-close>Annuler</button><button class="small-btn danger" type="submit" disabled>Supprimer définitivement</button></div></form></article>';
    document.body.appendChild(wrap);
    var f=wrap.querySelector('form'),msg=f.querySelector('.lp-message'),go=f.querySelector('[type=submit]'),busy=false,back=document.activeElement;
    function word(){return f.elements.confirm.value.trim().toUpperCase()==='SUPPRIMER'}
    function close(){if(busy)return;document.removeEventListener('keydown',key);wrap.remove();if(back&&back.focus)back.focus()}
    function key(ev){if(ev.key==='Escape')close()}
    document.addEventListener('keydown',key);wrap.querySelectorAll('[data-close]').forEach(function(b){b.onclick=close});
    f.oninput=function(){go.disabled=busy||!word()||!f.elements.password.value};f.elements.password.focus();
    f.onsubmit=async function(ev){
      ev.preventDefault();if(busy||!word())return;
      busy=true;msg.textContent='';buttonBusy(go,true,'Suppression…');
      var r,d={};
      try{r=await db.functions.invoke('delete-account',{body:{confirm:'SUPPRIMER',password:f.elements.password.value}});d=r.data||{};if(r.error)d=await r.error.context.json()}catch(x){}
      if(d.result==='deleted'){
        msg.style.color='#287c48';msg.textContent='Votre compte est supprimé. À bientôt !';
        try{await db.auth.signOut({scope:'local'})}catch(x){}
        setTimeout(function(){location.replace('/loyalty/')},1800);return;
      }
      busy=false;buttonBusy(go,false,'Supprimer définitivement');
      msg.textContent=d.result==='demo_protected'?'Compte de démonstration : rien n’a été supprimé, pour que ce compte reste disponible. Un compte normal est supprimé immédiatement. / Demo account: nothing was deleted, so that this login stays available. A normal account is deleted immediately.':DELETE_ERRORS[d.error]||'La suppression n’a pas abouti. Réessayez, ou écrivez à contact@sbmarketing.fr.';
    };
  }
  function bindPrivacyLegal(){
    var manage=content.querySelector('[data-manage-permissions]'),enable=content.querySelector('[data-enable-notifications]'),msg=content.querySelector('[data-privacy-message]'),del=content.querySelector('[data-delete-account]');
    if(del)del.onclick=openDeleteAccount;
    if(manage)manage.onclick=function(){msg.textContent='Ouvrez Réglages Android → Applications → Stamup → Autorisations pour modifier la position et les notifications.'};
    if(enable)enable.onclick=async function(){
      if(!window.confirm('Stamup souhaite vous envoyer des alertes liées à votre compte (visites à valider et récompenses). Si vous acceptez, un identifiant technique de notification sera enregistré avec votre compte et transmis au service de notification de votre téléphone. Vous pouvez retirer cette autorisation dans les réglages Android. Continuer ?'))return;
      var res=await window.StamupMobile.registerPush();
      msg.textContent=res&&res.ok?'Notifications activées ✓':'Notifications non autorisées. Vous pouvez les activer dans les réglages Android.';
    };
  }
  function settings(){
    var posOk=hasPosition();
    if(settingsTab!=='position'&&settingsTab!=='info'&&settingsTab!=='privacy')settingsTab='position';
    content.innerHTML=head('','Paramètres','Vérifiez la position de votre commerce et gérez vos informations.')+
      '<div class="cx-board-nav set-tabs" role="tablist" aria-label="Sections des paramètres">'+
        '<button type="button" role="tab" aria-selected="'+(settingsTab==='position')+'" class="cx-board-tab'+(settingsTab==='position'?' is-active':'')+'" data-set-tab="position"><i>1</i><span>Position du commerce</span><em class="set-tab-dot '+(posOk?'is-ok':'is-todo')+'">'+(posOk?'Vérifiée ✓':'À vérifier')+'</em></button>'+
        '<button type="button" role="tab" aria-selected="'+(settingsTab==='info')+'" class="cx-board-tab'+(settingsTab==='info'?' is-active':'')+'" data-set-tab="info"><i>2</i><span>Informations du commerce</span></button>'+
        '<button type="button" role="tab" aria-selected="'+(settingsTab==='privacy')+'" class="cx-board-tab'+(settingsTab==='privacy'?' is-active':'')+'" data-set-tab="privacy"><i>3</i><span>Confidentialité &amp; juridique</span></button>'+
      '</div>'+
      '<div data-set-pane="position"'+(settingsTab==='position'?'':' hidden')+'>'+positionPanel()+'</div>'+
      '<div data-set-pane="info"'+(settingsTab==='info'?'':' hidden')+'>'+
        '<section class="panel"><div class="panel-head"><div><h2>Informations du commerce</h2><p>Nom, coordonnées et ville affichés sur votre espace et vos supports.</p></div></div><form data-profile-form><div class="form-grid"><label class="lp-field"><span>Nom du commerce</span><input name="business_name" value="'+esc(state.profile.business_name||'')+'" required></label><label class="lp-field"><span>Téléphone</span><input name="phone" value="'+esc(state.profile.phone||'')+'"></label><label class="lp-field"><span>Ville</span><input name="city" value="'+esc(state.profile.city||'')+'"></label><label class="lp-field"><span>Code postal</span><input name="postal_code" value="'+esc(state.profile.postal_code||'')+'"></label></div><div class="form-actions"><button class="lp-primary" type="submit">Enregistrer</button></div><p class="lp-message" data-form-message></p></form>'+askStamupBox('settings_setup')+'</section>'+appInfoPanel()+
      '</div>'+
      '<div data-set-pane="privacy"'+(settingsTab==='privacy'?'':' hidden')+'>'+privacyLegalPanel()+'</div>';
    content.querySelectorAll('[data-set-tab]').forEach(function(tab){
      tab.onclick=function(){
        settingsTab=tab.dataset.setTab;
        content.querySelectorAll('[data-set-tab]').forEach(function(b){var on=b===tab;b.classList.toggle('is-active',on);b.setAttribute('aria-selected',String(on))});
        content.querySelectorAll('[data-set-pane]').forEach(function(pane){pane.hidden=pane.dataset.setPane!==settingsTab});
      };
    });
    bindPosition();bindAppInfo();bindPrivacyLegal();bindAskStamup(content);
    content.querySelector('[data-profile-form]').onsubmit=async function(e){
      e.preventDefault();var f=e.currentTarget,d=new FormData(f),r=await db.from('butcher_profiles').update({business_name:d.get('business_name'),phone:d.get('phone')||null,city:d.get('city')||null,postal_code:d.get('postal_code')||null}).eq('id',state.session.user.id);
      var m=f.querySelector('[data-form-message]');m.textContent=r.error?'Erreur : '+r.error.message:'Informations enregistrées ✓';m.style.color=r.error?'':'#287c48';
      if(!r.error)load();
    };
  }
  // Visits waiting for the shop, and rewards handed over at the till.
  content.addEventListener('click',function(ev){var row=ev.target.closest('tr[data-href]');if(row&&!ev.target.closest('button,a'))location.hash=row.dataset.href});
  content.addEventListener('keydown',function(ev){var row=ev.target.closest&&ev.target.closest('tr[data-href]');if(row&&ev.target===row&&(ev.key==='Enter'||ev.key===' ')){ev.preventDefault();location.hash=row.dataset.href}});
  content.addEventListener('click',async function(ev){
    var b=ev.target.closest('[data-review],[data-redeem]');if(!b)return;
    var approve=b.dataset.review==='approve',review=!!b.dataset.review,row=b.closest('tr');
    row.querySelectorAll('button').forEach(function(x){x.disabled=true});
    var r=review?await db.rpc('merchant_review_visit',{p_visit_id:b.dataset.id,p_approve:approve,p_reason:null}):await db.rpc('merchant_redeem_reward',{p_reward_id:b.dataset.id});
    if(r.error){toast('Action impossible : '+r.error.message);row.querySelectorAll('button').forEach(function(x){x.disabled=false});return}
    toast(!review?'Récompense marquée comme utilisée':!approve?'Visite refusée':r.data&&r.data.reward_unlocked?'Visite validée, récompense débloquée':'Visite validée');
    load().catch(function(x){toast('Actualisation impossible : '+x.message)});
  });
  function isFreePlan(){return window.StamupPacks.get(state.features&&state.features.pack).id==='stamp'}
  function featureEnabled(routeName){
    if(state.staffMembership){
      var staffAllowed=state.staffMembership.role==='manager'?['overview','customers','visits','rewards','qr','email','geopush'].concat(isFreePlan()?[]:['push']):['visits','rewards'];
      return staffAllowed.indexOf(routeName)>=0;
    }
    if(customApprovalClient()&&featureKey(routeName))return true;
    if(routeName==='push')return state.features.loyalty!==false&&!isFreePlan();
    if(routeName==='magic')return state.features.loyalty!==false&&state.features.google_reviews===true&&(!manualClient()||featureActive('reviews'));
    if(routeName==='reviews')return state.features.google_reviews===true;
    var loyaltyRoutes=['overview','card','customers','visits','rewards','qr','email','geopush','protection'];
    if(loyaltyRoutes.indexOf(routeName)>=0)return state.features.loyalty!==false;
    var key=featureKey(routeName);
    if(manualClient()&&key)return true;
    if(routeName==='credits')return true;
    return !key||state.features[key]===true;
  }
  function featureKey(routeName){return{overview:'loyalty',card:'loyalty',customers:'loyalty',visits:'loyalty',rewards:'loyalty',qr:'loyalty',email:'loyalty',geopush:'loyalty',push:'loyalty',protection:'loyalty',analytics:'analytics','seo-geo':'seo_geo','social-media':'social_media','content-calendar':'content_calendar',credits:'credits',reviews:'google_reviews',ads:'ads',chat:'support_chat'}[routeName]||''}
  function featureIncluded(routeName){var key=featureKey(routeName);return!key||state.features[key]===true}
  function customApprovalClient(){return!!(window.StamupPacks&&window.StamupPacks.isCustomShop&&window.StamupPacks.isCustomShop(state.profile&&state.profile.business_name))}
  function customFeatureActive(routeName){var key=featureKey(routeName);return!key||featureIncluded(routeName)||!!activatedMap()[key]}
  function packOf(routeName){var p=window.StamupPacks.native?null:window.StamupPacks.withModule(featureKey(routeName));return p?'Pack '+p.name:''}
  var previewActivated={};
  function adminActivatedKey(){return'sb_loyalty_admin_activated_'+(state.session&&state.session.user?state.session.user.id:'')}
  function activatedMap(){
    var meta=(state.session&&state.session.user&&state.session.user.user_metadata&&state.session.user.user_metadata.activated_modules)||{};
    if(Array.isArray(meta)){var m={};meta.forEach(function(k){m[k]=true});meta=m}
    if(adminView){
      try{return Object.assign({},meta,JSON.parse(sessionStorage.getItem(adminActivatedKey())||'{}'),previewActivated)}catch(x){return Object.assign({},meta,previewActivated)}
    }
    return meta;
  }
  async function activateModule(key){
    if(adminView){
      previewActivated[key]=true;
      try{sessionStorage.setItem(adminActivatedKey(),JSON.stringify(Object.assign({},JSON.parse(sessionStorage.getItem(adminActivatedKey())||'{}'),previewActivated)))}catch(x){}
      return null;
    }
    var next=Object.assign({},activatedMap());
    next[key]=true;
    var r=await db.auth.updateUser({data:{activated_modules:next}});
    if(r.error)return r.error;
    if(r.data&&r.data.user)state.session.user=r.data.user;
    else if(state.session&&state.session.user)state.session.user.user_metadata=Object.assign({},state.session.user.user_metadata,{activated_modules:next});
    return null;
  }
  function featureActive(routeName){
    var key=featureKey(routeName);
    if(!key)return true;
    if(customApprovalClient())return customFeatureActive(routeName);
    if(state.features[key]!==true)return false;
    if(key==='loyalty')return true;
    return!manualClient()||!!activatedMap()[key];
  }
  function manualClient(){return!state.staffMembership&&!!(state.session&&state.session.user&&state.session.user.user_metadata&&state.session.user.user_metadata.created_by_admin===true)}
  var featureCopy={
    overview:['Accueil et programme Fidélité','Retrouvez la vue d’ensemble et tous les outils de votre programme de fidélité.'],
    card:['Fidélité','Configurez votre carte, vos clients, leurs visites et leurs récompenses.'],
    customers:['Fidélité','Configurez votre carte, vos clients, leurs visites et leurs récompenses.'],
    visits:['Fidélité','Configurez votre carte, vos clients, leurs visites et leurs récompenses.'],
    rewards:['Fidélité','Configurez votre carte, vos clients, leurs visites et leurs récompenses.'],
    protection:['Fidélité','Configurez votre carte, vos clients, leurs visites et leurs récompenses.'],
    email:['Marketing','Communiquez avec vos clients grâce aux outils Marketing Stamup.'],
    geopush:['Marketing','Communiquez avec vos clients grâce aux outils Marketing Stamup.'],
    push:['Marketing','Communiquez avec vos clients grâce aux outils Marketing Stamup.'],
    qr:['Marketing','Communiquez avec vos clients grâce aux outils Marketing Stamup.'],
    analytics:['Analytics','Suivez les visiteurs, les pages vues et les sources de trafic de votre site.'],
    'seo-geo':['Visibilité & SEO','Un service complet pour booster votre visibilité : Advanced SEO, GEO (IA), AEO (réponses directes) et Local SEO.'],
    'social-media':['Social Media','Retrouvez les performances et contenus de vos réseaux sociaux.'],
    'content-calendar':['Content Calendar','Validez vos publications et suivez votre calendrier éditorial.'],
    credits:['Crédits','Demandez simplement des modifications à l’équipe Stamup.'],
    reviews:['Avis Google','Centralisez votre réputation et les performances de votre fiche Google.'],
    ads:['Publicité (Ads)','Suivez vos campagnes Google Ads et Meta Ads.'],
    chat:['Messagerie','Échangez directement avec l’équipe Stamup.']
  };
  function activationView(routeName){
    var key=featureKey(routeName),copy=featureCopy[routeName]||[labels[routeName],'Découvrez ce module Stamup.'];
    if(featureIncluded(routeName)){
      var pack=window.StamupPacks.get(state.features.pack),inPack=pack&&pack.features.indexOf(key)>=0;
      content.innerHTML=head('','Activer '+esc(copy[0]),esc(copy[1]))+
        '<section class="panel feature-activation"><span class="feature-activation-icon">'+icon('star')+'</span><div><small>'+(inPack?'INCLUS DANS VOTRE PACK '+esc(pack.name.toUpperCase()):'MODULE DISPONIBLE')+'</small><h2>'+esc(copy[0])+'</h2><p>Ce module est inclus dans votre espace. Cliquez sur « Activer » pour l’afficher et commencer à l’utiliser.</p><button class="lp-primary" type="button" data-activate-module>Activer</button><p class="lp-message" data-feature-message></p></div></section>';
      var actBtn=content.querySelector('[data-activate-module]'),actMsg=content.querySelector('[data-feature-message]');
      actBtn.onclick=async function(){
        buttonBusy(actBtn,true,'Activation…');actMsg.textContent='';
        var err=await activateModule(key);
        if(err){buttonBusy(actBtn,false,'Activer');actMsg.style.color='#c53939';actMsg.textContent='Activation impossible. Réessayez.';return}
        syncNavVisibility();render();toast(copy[0]+' activé');
      };
      return;
    }
    var offer=window.StamupPacks.offer(key);
    if(offer){content.innerHTML=head('',esc(copy[0]),esc(copy[1]))+offer;return}
    content.innerHTML=head('','Activer '+esc(copy[0]),esc(copy[1]))+
      '<section class="panel feature-activation"><span class="feature-activation-icon">'+icon('star')+'</span><div><small>MODULE DISPONIBLE SUR DEMANDE</small><h2>'+esc(copy[0])+'</h2><p>Cette fonctionnalité n’est pas encore active dans votre espace. Envoyez une demande : le Super Admin Stamup sera prévenu immédiatement.</p><button class="lp-primary" type="button" data-request-feature>Demander l’activation</button><p class="lp-message" data-feature-message></p></div></section>';
    var button=content.querySelector('[data-request-feature]'),message=content.querySelector('[data-feature-message]');
    button.onclick=async function(){
      buttonBusy(button,true,'Envoi…');message.textContent='';
      var r=await db.functions.invoke('workspace-notifications',{body:{action:'feature_activation_requested',feature:key}});
      if(r.error||!r.data||!r.data.ok){buttonBusy(button,false,"Demander l’activation");message.style.color='#c53939';message.textContent='Demande impossible. Réessayez ou écrivez à contact@sbmarketing.fr.';return}
      message.style.color='#15803D';message.textContent=r.data.active?'Le module est déjà actif. Actualisez la page.':'Demande envoyée ✓ Le Super Admin Stamup a été prévenu.';button.textContent=r.data.active?'Actualiser':'Demande envoyée';button.disabled=true;
    };
  }
  function customActivationPreview(routeName){
    var key=featureKey(routeName),copy=featureCopy[routeName]||[labels[routeName],'Découvrez ce module Stamup.'],preview=document.createElement('div');
    preview.className='custom-feature-preview';preview.setAttribute('aria-hidden','true');
    while(content.firstChild)preview.appendChild(content.firstChild);
    content.appendChild(preview);
    var gate=document.createElement('section');gate.className='panel custom-feature-gate';gate.setAttribute('role','region');gate.setAttribute('aria-label','Activation de '+copy[0]);
    gate.innerHTML='<span class="feature-activation-icon">'+icon('star')+'</span><div><small>MODULE DISPONIBLE IMMÉDIATEMENT</small><h2>Activer '+esc(copy[0])+'</h2><p>Découvrez le module en aperçu. Cliquez sur « Activer » pour le déverrouiller immédiatement dans votre espace.</p><button class="lp-primary custom-activate-button" type="button" data-request-feature>Activer</button><p class="lp-message" data-feature-message role="status"></p></div>';
    content.appendChild(gate);
    var button=gate.querySelector('[data-request-feature]'),message=gate.querySelector('[data-feature-message]');
    button.onclick=async function(){
      buttonBusy(button,true,'Activation…');message.textContent='';
      var err=await activateModule(key);
      if(err){buttonBusy(button,false,'Activer');message.style.color='#c53939';message.textContent='Activation impossible. Réessayez.';return}
      syncNavVisibility();render();toast(copy[0]+' activé');
    };
  }
  function defaultRoute(){
    if(state.staffMembership)return state.staffMembership.role==='manager'?'overview':'visits';
    if(state.features.loyalty!==false)return 'overview';
    if(state.features.analytics)return 'analytics';
    if(state.features.seo_geo)return 'seo-geo';
    if(state.features.social_media)return 'social-media';
    if(state.features.content_calendar)return 'content-calendar';
    if(state.features.credits)return 'credits';
    if(state.features.google_reviews)return 'reviews';
    if(state.features.ads)return 'ads';
    if(state.features.support_chat)return 'chat';
    return 'settings';
  }
  var anTab='visitors',anPeriod='year',anCursor=new Date();
  function analytics(){
    var now=new Date(),entries=state.analytics||[];
    var TABS=[['visitors','Visiteurs site','visiteur'],['page_views','Pages vues','page vue'],['traffic_sources','Sources de trafic','visite']];
    var tab=TABS.find(function(x){return x[0]===anTab})||TABS[0];
    function isoDay(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
    function startOfWeek(d){var x=new Date(d.getFullYear(),d.getMonth(),d.getDate());var day=(x.getDay()+6)%7;x.setDate(x.getDate()-day);return x}

    // Build buckets for Week (7 days), Month (28-31 days), or Year (12 months) + matching previous period for growth %.
    var buckets=[],periodLabel='',rangeStart,rangeEnd,prevStart,prevEnd;
    var monthsShort=['Janv.','Févr.','Mars','Avr.','Mai','Juin','Juil.','Août','Sept.','Oct.','Nov.','Déc.'];
    var monthsFull=['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre'];
    var daysShort=['Lun','Mar','Mer','Jeu','Ven','Sam','Dim'];
    if(anPeriod==='week'){
      rangeStart=startOfWeek(anCursor);rangeEnd=new Date(rangeStart);rangeEnd.setDate(rangeStart.getDate()+7);
      prevStart=new Date(rangeStart);prevStart.setDate(rangeStart.getDate()-7);prevEnd=new Date(rangeStart);
      periodLabel='Semaine du '+new Intl.DateTimeFormat('fr-FR',{day:'numeric',month:'short'}).format(rangeStart);
      for(var w=0;w<7;w++){
        var wd=new Date(rangeStart);wd.setDate(rangeStart.getDate()+w);
        var wdEnd=new Date(wd);wdEnd.setDate(wd.getDate()+1);
        buckets.push({short:daysShort[w]+' '+wd.getDate(),full:new Intl.DateTimeFormat('fr-FR',{weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(wd),start:wd,end:wdEnd,isNow:isoDay(wd)===isoDay(now),isFuture:wd>now});
      }
    }else if(anPeriod==='month'){
      var y=anCursor.getFullYear(),m=anCursor.getMonth(),dim=new Date(y,m+1,0).getDate();
      rangeStart=new Date(y,m,1);rangeEnd=new Date(y,m+1,1);
      prevStart=new Date(y,m-1,1);prevEnd=new Date(y,m,1);
      periodLabel=monthsFull[m]+' '+y;
      for(var d=1;d<=dim;d++){
        var md=new Date(y,m,d),mdEnd=new Date(y,m,d+1);
        buckets.push({short:(d===1||d===dim||d%5===0)?String(d):'',full:new Intl.DateTimeFormat('fr-FR',{day:'numeric',month:'long',year:'numeric'}).format(md),start:md,end:mdEnd,isNow:isoDay(md)===isoDay(now),isFuture:md>now});
      }
    }else{
      var yr=anCursor.getFullYear();
      rangeStart=new Date(yr,0,1);rangeEnd=new Date(yr+1,0,1);
      prevStart=new Date(yr-1,0,1);prevEnd=new Date(yr,0,1);
      periodLabel=String(yr);
      for(var mo=0;mo<12;mo++){
        var ms=new Date(yr,mo,1),me=new Date(yr,mo+1,1);
        buckets.push({short:monthsShort[mo],full:monthsFull[mo]+' '+yr,start:ms,end:me,isNow:yr===now.getFullYear()&&mo===now.getMonth(),isFuture:yr>now.getFullYear()||(yr===now.getFullYear()&&mo>now.getMonth())});
      }
    }

    function summarize(a,b){
      var sA=isoDay(a),sB=isoDay(b);
      var es=entries.filter(function(x){return x.entry_date>=sA&&x.entry_date<sB});
      var sum=function(k){return es.reduce(function(acc,x){return acc+(Number(x[k])||0)},0)};
      var visitors=sum('visitors'),page_views=sum('page_views');
      var source_search=sum('source_google'),source_social=sum('source_social'),source_direct=sum('source_direct');
      var traffic_sources=source_search+source_social+source_direct;
      var pagesPerVisit=visitors?(page_views/visitors).toFixed(1).replace('.',','):'0';
      return{visitors:visitors,page_views:page_views,source_search:source_search,source_social:source_social,source_direct:source_direct,traffic_sources:traffic_sources,pagesPerVisit:pagesPerVisit};
    }

    buckets.forEach(function(b){b.stats=summarize(b.start,b.end);b.value=b.stats[tab[0]]||0});
    var curTot=summarize(rangeStart,rangeEnd),prevTot=summarize(prevStart,prevEnd);
    var totalVal=curTot[tab[0]]||0,prevVal=prevTot[tab[0]]||0;
    var growth=prevVal?Math.round((totalVal-prevVal)/prevVal*100):(totalVal?100:0);
    var max=Math.max.apply(null,buckets.map(function(x){return x.value}).concat([0]));
    var step=max<=4?1:max<=10?2:max<=20?5:max<=50?10:max<=200?50:Math.ceil(max/400)*100;
    var top=Math.max(step*4,Math.ceil(max/step)*step);
    var grid=[4,3,2,1,0].map(function(i){return'<span><em>'+fmt(Math.round(top/4*i))+'</em></span>'}).join('');

    var bars=buckets.map(function(b,idx){
      var v=b.value,unit=tab[2]+(v>1?'s':''),label=fmt(v)+' '+unit;
      return'<button type="button" data-v="'+fmt(v)+'" class="ov-bar'+(v?'':' is-zero')+(b.isFuture?' is-future':'')+(b.isNow?' is-now':'')+(anPeriod==='month'?' is-dense':'')+(idx<2?' tip-l':idx>=buckets.length-2?' tip-r':'')+'" aria-label="'+esc(b.full)+' : '+label+'"><i style="height:'+(v?Math.max(3,v/top*100):0)+'%"></i><span class="ov-tip"><small>'+esc(b.full)+'</small><b>'+label+'</b></span><em>'+esc(b.short)+'</em></button>';
    }).join('');

    var totalSources=curTot.traffic_sources;
    var searchShare=totalSources?Math.round(curTot.source_search/totalSources*100):0;
    var otherShare=totalSources?Math.max(0,100-searchShare):0;

    content.innerHTML=head('','Analytics · Site web','Suivez simplement les visiteurs, les pages vues et les origines du trafic (Google, Bing, Facebook, Instagram…).','<button class="lp-secondary" type="button" data-export>Exporter CSV</button>')+
      '<section class="panel ov-chart-panel">'+
        '<div class="panel-head ov-chart-head">'+
          '<div class="ov-tabs" role="tablist" aria-label="Métrique site web">'+TABS.map(function(x){return'<button type="button" role="tab" aria-selected="'+(x[0]===tab[0])+'" data-an-tab="'+x[0]+'">'+x[1]+'</button>'}).join('')+'</div>'+
          '<div class="ws-an-controls">'+
            '<div class="ov-tabs" role="tablist" aria-label="Période">'+[['week','Semaine'],['month','Mois'],['year','Année']].map(function(p){return'<button type="button" role="tab" aria-selected="'+(p[0]===anPeriod)+'" data-an-period="'+p[0]+'">'+p[1]+'</button>'}).join('')+'</div>'+
            '<div class="ov-year"><button type="button" data-an-step="-1" aria-label="Période précédente">‹</button><b>'+esc(periodLabel)+'</b><button type="button" data-an-step="1" aria-label="Période suivante">›</button></div>'+
          '</div>'+
        '</div>'+
        '<p class="ov-total"><strong data-value="'+totalVal+'">'+fmt(totalVal)+'</strong> '+tab[2]+(totalVal>1?'s':'')+(tab[0]==='traffic_sources'?' (Google, Bing, Facebook…)':'')+' · '+esc(periodLabel)+' '+growthBadge(growth)+'</p>'+
        '<div class="ov-chart" role="region" aria-label="Graphique Analytics site web"><div class="ov-grid" aria-hidden="true">'+grid+'</div><div class="ov-bars" style="--n:'+buckets.length+'">'+bars+'</div></div>'+
      '</section>'+
      '<section class="stats-grid" style="margin-top:16px">'+
        stat('Visiteurs site',curTot.visitors,periodLabel)+
        stat('Pages vues',curTot.page_views,curTot.pagesPerVisit+' pages / visiteur')+
        '<article class="stat-card"><small>Recherche web</small><strong>'+searchShare+' %</strong><span>'+fmt(curTot.source_search)+' visites · Google, Bing…</span></article>'+
        '<article class="stat-card"><small>Réseaux &amp; direct</small><strong>'+otherShare+' %</strong><span>'+fmt(curTot.source_social)+' Facebook, Instagram… · '+fmt(curTot.source_direct)+' direct</span></article>'+
      '</section>';

    enhanceChart(content.querySelector('.ov-chart-panel'),'an',anPeriod==='year'?'Ce mois-ci':'Aujourd’hui');
    content.querySelectorAll('[data-an-tab]').forEach(function(b){b.onclick=function(){anTab=b.dataset.anTab;analytics()}});
    content.querySelectorAll('[data-an-period]').forEach(function(b){b.onclick=function(){anPeriod=b.dataset.anPeriod;analytics()}});
    content.querySelectorAll('[data-an-step]').forEach(function(b){b.onclick=function(){
      var dir=Number(b.dataset.anStep);
      if(anPeriod==='week')anCursor=new Date(anCursor.getFullYear(),anCursor.getMonth(),anCursor.getDate()+dir*7);
      else if(anPeriod==='month')anCursor=new Date(anCursor.getFullYear(),anCursor.getMonth()+dir,1);
      else anCursor=new Date(anCursor.getFullYear()+dir,anCursor.getMonth(),1);
      analytics();
    }});
    content.querySelector('[data-export]').onclick=function(){
      var rows=['periode,visiteurs_site,pages_vues,recherche_web,reseaux_sociaux,acces_direct'].concat(buckets.map(function(b){var s=b.stats;return'"'+b.full+'",'+s.visitors+','+s.page_views+','+s.source_search+','+s.source_social+','+s.source_direct}));
      var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([rows.join('\n')],{type:'text/csv'}));a.download='analytics-site-web-'+anPeriod+'.csv';a.click();URL.revokeObjectURL(a.href);
    };
  }
  var CREDIT_CATS=[['website_update','Site web'],['content_change','Texte, photo ou tarif'],['new_section','Promotion ou nouveauté'],['seo_update','Google'],['bug_fix','Problème technique'],['other','Autre demande']];
  var CREDIT_STATUSES={pending:'En attente',in_progress:'En cours',in_review:'Prêt à vérifier',completed:'Terminée',cancelled:'Annulée'};
  var CREDIT_IDEAS=[
    ['Logo du commerce','content_change','Créer ou ajouter le logo du commerce','Je souhaite ajouter ou améliorer mon logo sur ma carte de fidélité et mes affiches.\n• Nom du commerce : \n• Couleurs / style souhaité : ','palette','Créer, nettoyer ou intégrer'],
    ['Texte ou tarif','content_change','Mettre à jour nos tarifs et textes sur la page d’accueil','• Page concernée : \n• Texte actuel : \n• Nouveau texte souhaité : ','pencil','Modifier prix, offres ou textes'],
    ['Photo / bannière','content_change','Remplacer une photo sur le site','• Section concernée : \n• J’ai joint la nouvelle photo ci-dessous.','image','Changer un visuel ou bannière'],
    ['Ajouter une promo','new_section','Ajouter une offre promotionnelle sur le site','• Titre de la promo : \n• Offre exacte : \n• Durée / dates : ','tag','Offre week-end ou saisonnière'],
    ['Horaires & contact','website_update','Mettre à jour nos horaires ou téléphone','• Nouveaux horaires : \n• Téléphone / adresse : ','clock','Ouverture, adresse, téléphone'],
    ['Signaler un bug','bug_fix','Signaler un problème technique','• Ce qui ne fonctionne pas : \n• Sur quel appareil (iPhone, Android, PC) : \n• Page concernée : ','alert','Bouton, lien ou affichage']
  ];
  var creditsTab='ask',creditsFilter='all',creditsFollowId='',creditsFlashId='',creditDraftFiles=[];
  function analyzeCreditDraft(title,desc,url,files){
    var text=(title+' '+desc).toLowerCase();
    var suggested='website_update';
    if(/bug|erreur|marche pas|probl[eè]me|bloque|cass|affiche pas|ne s.ouvre/.test(text))suggested='bug_fix';
    else if(/google|avis|seo|maps|classement|r[eé]f[eé]rencement/.test(text))suggested='seo_update';
    else if(/promo|offre|section|nouveaut|banni[eè]re/.test(text))suggested='new_section';
    else if(/logo|photo|image|texte|tarif|prix|couleur|description/.test(text))suggested='content_change';
    var hasAudio=(files||[]).some(function(f){return f.isAudio});
    var hasDetail=desc.trim().length>=15||hasAudio;
    var hasTitle=title.trim().length>=4||desc.trim().length>=10||hasAudio;
    var hasContext=(files||[]).length>0||!!url.trim()||/(page|accueil|carte|logo|horaire|téléphone|telephone|bouton|écran|ecran|iphone|android|tarif|section|affiche|menu)/i.test(text);
    var ready=hasTitle&&hasDetail;
    var clarify=[];
    if(!hasDetail)clarify.push(['Que voulez-vous faire ?',['Modifier le texte','Changer la photo','Mettre à jour un prix','Créer un logo','Corriger un bug']]);
    if(!hasContext)clarify.push(['Où faire le changement ?',['Page d’accueil','Carte fidélité','Menu / Tarifs','Horaires & Contact','Affiche QR']]);
    var tip=!hasDetail?'Complétez en 1 clic ci-dessous ou ajoutez quelques mots / une note vocale.':!hasContext?'Optionnel : précisez l’endroit concerné en 1 clic ci-dessous ou joignez une capture (+).':'Parfait ! Cliquez sur ↑ pour vérifier les détails et confirmer.';
    return{suggested:suggested,hasTitle:hasTitle,hasDetail:hasDetail,hasContext:hasContext,ready:ready,clarify:clarify,tip:tip};
  }
  function creditsView(){
    var sum=creditSummary(),total=sum.total,used=sum.used,remaining=sum.remaining,pendingReserved=sum.pendingReserved;
    var reqs=state.creditRequests||[];
    var activeReqs=reqs.filter(function(r){return['pending','in_progress','in_review'].indexOf(r.status)>=0});
    var activeCount=activeReqs.length;
    var reviewCount=reqs.filter(function(r){return r.status==='in_review'}).length;
    var doneCount=reqs.filter(function(r){return r.status==='completed'}).length;
    if(['ask','list','follow'].indexOf(creditsTab)<0)creditsTab='ask';
    var catName=function(c){var f=CREDIT_CATS.find(function(x){return x[0]===c});return f?f[1]:c};
    function stageOf(status){return{pending:0,in_progress:1,in_review:2,completed:3}[status]}
    var STAGES=['Reçue','En cours','À vérifier','Terminée'];

    var stamps='';for(var si=0;si<Math.min(sum.quota,20);si++)stamps+='<i'+(si<sum.freeLeft?' class="is-left"':'')+'></i>';
    var plusSvg='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>';
    var micSvg='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><path d="M12 19v3"/></svg>';
    var waveSvg='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 10v4M8 7v10M12 4v16M16 7v10M20 10v4"/></svg>';
    var sendSvg='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';

    var askTabHtml='<section class="cr-full-ask" data-cr-pane="ask"'+(creditsTab==='ask'?'':' hidden')+'>'+
      '<div class="cr-gpt-wrap">'+
        '<h2 class="cr-gpt-heading">Par où commençons-nous ?</h2>'+
        '<p class="cr-gpt-sub">Écrivez ou parlez à l’équipe Stamup</p>'+
        '<div class="cr-wallet"><div class="cr-stamps" role="img" aria-label="'+sum.freeLeft+' crédits gratuits restants sur '+sum.quota+'">'+stamps+'</div><p><strong>'+plural(remaining,'crédit disponible','crédits disponibles')+'</strong>'+(sum.renewsOn?' · '+fmt(sum.quota)+' gratuits de nouveau le '+sum.renewsOn:'')+'</p></div>'+
        '<form class="cr-gpt-pill-box" data-credit-form novalidate>'+
          '<div class="cr-voice-bar" data-voice-bar hidden><div style="display:flex;align-items:center;gap:10px"><span class="cr-voice-waves"><i></i><i></i><i></i><i></i><i></i></span><span data-voice-status>Écoute en cours… Parlez maintenant</span></div><button type="button" class="small-btn" data-voice-stop>Terminer</button></div>'+
          '<div class="cr-gpt-pill" data-gpt-pill>'+
            '<button type="button" class="cr-gpt-plus" data-plus-btn aria-label="Ajouter photo ou option" aria-expanded="false">'+plusSvg+'</button>'+
            '<textarea class="cr-gpt-input" name="description" rows="1" maxlength="4000" placeholder="'+(window.innerWidth<=640?'Votre demande…':'Demandez à l’équipe Stamup (logo, texte, horaires, problème)…')+'"></textarea>'+
            '<span class="cr-gpt-tag">1 crédit</span>'+
            '<button type="button" class="cr-gpt-mic" data-mic-btn title="Dicter à la voix" aria-label="Dicter à la voix">'+micSvg+'</button>'+
            '<button type="button" class="cr-gpt-circle" data-circle-btn title="Parler en audio" aria-label="Parler en audio">'+waveSvg+'</button>'+
          '</div>'+
          '<div class="cr-plus-menu" data-plus-menu hidden>'+
            '<label>'+icon('clip')+'Ajouter photo / logo / capture<input type="file" accept="image/png,image/jpeg,image/webp,application/pdf" multiple data-cr-file hidden></label>'+
            '<button type="button" data-voice-note>'+icon('mic')+'Enregistrer une note vocale</button>'+
            '<button type="button" data-cr-assist>'+icon('pencil')+'M’aider à rédiger les détails</button>'+
          '</div>'+
          '<div class="cr-gpt-extras">'+
            '<div style="display:flex;align-items:center;justify-content:center;gap:8px;flex-wrap:wrap"><div class="cr-files-list" data-cr-files></div><small class="ws-muted" data-cr-upmsg></small></div>'+
            '<div class="cr-ai-check" data-cr-check hidden></div>'+
            '<div class="cr-clarify-box" data-cr-clarify hidden></div>'+
            '<div class="cr-action-cards">'+CREDIT_IDEAS.map(function(x,i){return'<button type="button" class="cr-action-card" data-credit-idea="'+i+'"><span class="cr-action-icon" aria-hidden="true">'+icon(x[4])+'</span><span class="cr-action-body"><strong>'+esc(x[0])+'</strong><small>'+esc(x[5])+'</small></span><em class="cr-action-cost">1 crédit</em></button>'}).join('')+'</div>'+
            '<p class="lp-message" data-credit-msg role="status" style="text-align:center"></p>'+
          '</div>'+
        '</form>'+
      '</div>'+
    '</section>';

    var filtered=reqs.filter(function(r){
      if(creditsFilter==='active')return['pending','in_progress','in_review'].indexOf(r.status)>=0;
      if(creditsFilter==='in_review')return r.status==='in_review';
      if(creditsFilter==='completed')return r.status==='completed';
      return true;
    });
    var filterBar=reqs.length?'<div class="cr-filters" role="tablist" aria-label="Filtrer les demandes">'+
      [['all','Toutes',reqs.length],['active','En cours',activeCount],['in_review','À vérifier',reviewCount],['completed','Terminées',doneCount]].map(function(f){
        return'<button type="button" role="tab" class="cr-filter" data-cr-filter="'+f[0]+'" aria-selected="'+(creditsFilter===f[0])+'">'+f[1]+' <b>'+f[2]+'</b></button>';
      }).join('')+'</div>':'';

    function renderWaCard(r){
      var parsed=splitCreditAttachments(r.description),adminPrev=parseAdminReplyPreview(r.admin_reply,r.page_url);
      var adminMediaHtml=(adminPrev.imageUrl||(adminPrev.linkUrl&&r.admin_reply)||adminPrev.ctaUrl)?'<div class="cr-task-files" style="margin-top:8px">'+(adminPrev.imageUrl?'<button type="button" class="cr-task-file" data-preview-img="'+esc(adminPrev.imageUrl)+'" data-preview-title="'+esc(r.title)+'" data-preview-req="'+esc(r.id)+'" data-preview-approve="'+(r.status==='in_review'?'1':'0')+'"><img src="'+esc(adminPrev.imageUrl)+'" alt=""><span>Voir l’aperçu</span></button>':'')+(adminPrev.linkUrl&&adminPrev.linkUrl!==r.page_url?'<a class="cr-task-file" href="'+esc(adminPrev.linkUrl)+'" target="_blank" rel="noopener"><span>Ouvrir le lien</span></a>':'')+(adminPrev.ctaUrl?'<a class="cr-task-file is-cta" href="'+esc(adminPrev.ctaUrl)+'" target="_blank" rel="noopener"><span>'+esc(adminPrev.ctaLabel||'Ouvrir le lien')+' ↗</span></a>':'')+'</div>':'';
      var quickHtml=r.status==='in_review'?'<div class="cr-quick-replies"><button type="button" class="is-ok" data-quick-reply="✓ Parfait, c’est validé pour moi !" data-req="'+esc(r.id)+'">✓ C’est parfait, je valide !</button></div>':'';
      return'<article class="cr-wa-card" data-req-id="'+esc(r.id)+'">'+
        '<div class="cr-wa-head"><div><strong>'+esc(r.title)+'</strong><small>'+esc(catName(r.category))+' · '+date(r.created_at)+' · '+fmt(r.credits_cost||1)+' crédit'+((r.credits_cost||1)>1?'s':'')+'</small></div><span class="badge '+esc(r.status)+'">'+esc(CREDIT_STATUSES[r.status]||r.status)+'</span></div>'+
        '<div class="cr-wa-thread">'+
          '<div class="cr-wa-msg is-me"><small>Vous · '+date(r.created_at)+'</small><p>'+esc(parsed.text).replace(/\n/g,'<br>')+'</p>'+(r.page_url?'<p class="cr-wa-url"><a href="'+esc(r.page_url)+'" target="_blank" rel="noopener">'+esc(r.page_url)+'</a></p>':'')+renderCreditAttachments(parsed.files)+'</div>'+
          (r.admin_reply?'<div class="cr-wa-msg is-team"><small>Équipe Stamup</small>'+(adminPrev.text?'<p>'+esc(adminPrev.text).replace(/\n/g,'<br>')+'</p>':'')+adminMediaHtml+'</div>'
            :'<div class="cr-wa-msg is-team is-waiting"><small>Équipe Stamup</small><p>Pas encore de réponse</p></div>')+
          (r.client_feedback?'<div class="cr-wa-msg is-me"><small>Votre réponse</small><p>'+esc(r.client_feedback).replace(/\n/g,'<br>')+'</p></div>':'')+
        '</div>'+
        quickHtml+
        (r.status!=='cancelled'?'<form class="cr-wa-reply" data-client-reply="'+esc(r.id)+'"><input name="feedback" maxlength="1000" placeholder="Écrire une réponse ou confirmer…" value=""><button class="lp-primary" type="submit">Envoyer</button></form>':'')+
      '</article>';
    }
    function renderCard(r,idx,withReply){
      var st=stageOf(r.status),parsed=splitCreditAttachments(r.description);
      var adminPrev=parseAdminReplyPreview(r.admin_reply,r.page_url);
      var timelineHtml=st!=null?'<div class="cr-timeline" aria-label="Progression">'+STAGES.map(function(lbl,i){
        var cls=i<st||(st===3&&i===3)?'is-done':i===st?'is-now':'';
        return'<div class="cr-step '+cls+'"><i></i><span>'+(i<st||(st===3&&i===3)?'✓ ':'')+lbl+'</span></div>';
      }).join('')+'</div>':'';
      var quickHtml=withReply&&r.status==='in_review'?'<div class="cr-quick-replies"><button type="button" class="is-ok" data-quick-reply="✓ Parfait, c’est validé pour moi !" data-req="'+esc(r.id)+'">✓ C’est parfait !</button><button type="button" data-focus-reply="'+esc(r.id)+'">Demander un ajustement</button></div>':'';
      var adminMediaHtml=(adminPrev.imageUrl||(adminPrev.linkUrl&&r.admin_reply)||adminPrev.ctaUrl)?'<div class="cr-task-files" style="margin-top:8px">'+(adminPrev.imageUrl?'<button type="button" class="cr-task-file" data-preview-img="'+esc(adminPrev.imageUrl)+'" data-preview-title="'+esc(r.title)+'" data-preview-req="'+esc(r.id)+'" data-preview-approve="'+(r.status==='in_review'?'1':'0')+'"><img src="'+esc(adminPrev.imageUrl)+'" alt=""><span>Voir l’aperçu résultat</span></button>':'')+(adminPrev.linkUrl&&adminPrev.linkUrl!==r.page_url?'<a class="cr-task-file" href="'+esc(adminPrev.linkUrl)+'" target="_blank" rel="noopener"><span>Ouvrir le lien résultat</span></a>':'')+(adminPrev.ctaUrl?'<a class="cr-task-file is-cta" href="'+esc(adminPrev.ctaUrl)+'" target="_blank" rel="noopener"><span>'+esc(adminPrev.ctaLabel||'Ouvrir le lien')+' ↗</span></a>':'')+'</div>':'';
      return'<article class="ws-task-card'+(creditsFlashId===r.id?' is-new-flash':'')+'" style="--i:'+Math.min(idx,8)+'" data-req-id="'+esc(r.id)+'">'+
        '<div class="ws-task-top"><div><strong>'+esc(r.title)+'</strong><small>'+esc(catName(r.category))+(r.priority==='urgent'?' · <b style="color:#b91c1c">Express</b>':'')+' · '+date(r.created_at)+'</small></div>'+
        '<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap"><span class="ws-credit-pill">'+fmt(r.credits_cost||1)+' crédit'+((r.credits_cost||1)>1?'s':'')+(r.status!=='cancelled'&&!r.credits_charged?' · en attente':'')+'</span><span class="badge '+esc(r.status)+'">'+esc(CREDIT_STATUSES[r.status]||r.status)+'</span></div></div>'+
        timelineHtml+
        (r.page_url?'<p class="ws-muted" style="margin:6px 0 0;font-size:12px">Page : <a href="'+esc(r.page_url)+'" target="_blank" rel="noopener">'+esc(r.page_url)+'</a></p>':'')+
        '<p class="ws-task-desc">'+esc(parsed.text).replace(/\n/g,'<br>')+'</p>'+
        renderCreditAttachments(parsed.files)+
        (r.admin_reply?'<div class="ws-reply-box"><strong>Réponse de votre équipe :</strong>'+(adminPrev.text?'<p>'+esc(adminPrev.text).replace(/\n/g,'<br>')+'</p>':'')+adminMediaHtml+'</div>':'')+
        (r.client_feedback?'<p class="ws-muted" style="margin:8px 0 0;font-size:13px"><strong>Votre retour :</strong> '+esc(r.client_feedback)+'</p>':'')+
        quickHtml+
        (withReply&&r.status!=='cancelled'?'<form class="ws-inline-reply" data-client-reply="'+esc(r.id)+'"><input name="feedback" maxlength="1000" placeholder="Ajouter une précision ou confirmer…" value="'+esc(r.client_feedback||'')+'"><button class="small-btn" type="submit">Envoyer</button></form>':(!withReply?'<div style="margin-top:10px;display:flex;justify-content:flex-end"><button type="button" class="small-btn" data-open-follow="'+esc(r.id)+'">Suivre en direct →</button></div>':''))+
      '</article>';
    }

    var listTabHtml='<section class="panel" data-cr-pane="list" style="margin-top:14px"'+(creditsTab==='list'?'':' hidden')+'>'+
      '<div class="panel-head"><div><h2>Mes demandes</h2><p>Vos messages envoyés et les réponses de l’équipe Stamup · <strong>'+plural(remaining,'crédit disponible','crédits disponibles')+'</strong> sur '+fmt(total)+'.</p></div><button type="button" class="lp-primary" data-go-ask>+ Nouvelle demande</button></div>'+
      filterBar+
      (filtered.length?'<div class="cr-wa-list">'+filtered.map(renderWaCard).join('')+'</div>':'<div class="empty-state">'+(reqs.length?'Aucune demande dans ce filtre.':'Aucune demande envoyée pour le moment.')+'<button type="button" class="lp-primary" style="margin-top:12px" data-go-ask>Écrire ma première demande</button></div>')+
    '</section>';

    var focusReq=reqs.find(function(r){return r.id===creditsFollowId})||activeReqs[0]||reqs[0]||null;
    if(focusReq)creditsFollowId=focusReq.id;
    var focusStage=focusReq&&stageOf(focusReq.status)!=null?stageOf(focusReq.status):1;
    var focusTitle=focusReq?focusReq.title:'Logo, carte, affiches ou site web';
    var focusBadge=focusReq?(CREDIT_STATUSES[focusReq.status]||focusReq.status):'Suivi en direct';
    var focusToast=focusReq?(focusReq.status==='in_review'?'Prêt à vérifier : touchez pour valider !':focusReq.status==='completed'?'Mise en ligne terminée ✓':focusReq.status==='in_progress'?'L’équipe Stamup travaille dessus':'Crédit en attente · Enregistrée'):'Chaque demande est suivie étape par étape';
    var focusPrev=focusReq?parseAdminReplyPreview(focusReq.admin_reply,focusReq.page_url):{imageUrl:'',linkUrl:''};
    var phonePreviewHtml='';
    if(focusReq&&(focusPrev.imageUrl||focusPrev.linkUrl)){
      phonePreviewHtml='<div class="cr-phone-preview">'+
        (focusPrev.imageUrl?'<button type="button" class="cr-phone-shot" data-preview-img="'+esc(focusPrev.imageUrl)+'" data-preview-title="'+esc(focusReq.title)+'" data-preview-req="'+esc(focusReq.id)+'" data-preview-approve="'+(focusReq.status==='in_review'?'1':'0')+'"><img src="'+esc(focusPrev.imageUrl)+'" alt="Aperçu résultat"><span>Agrandir l’aperçu</span></button>':'')+
        (focusPrev.linkUrl?'<a class="cr-phone-link" href="'+esc(focusPrev.linkUrl)+'" target="_blank" rel="noopener">Voir le résultat en ligne</a>':'')+
      '</div>';
    }
    var phoneApproveHtml=focusReq&&focusReq.status==='in_review'?'<button type="button" class="cr-phone-ok" data-phone-approve="'+esc(focusReq.id)+'">✓ Valider &amp; approuver</button>':'';

    var phoneHero='<div class="cr-phone-hero">'+
      '<div class="cr-phone-info">'+
        '<span class="cr-live-pill"><i></i>Suivi en direct</span>'+
        '<h3>'+(focusReq?esc(focusReq.title):'Suivez chaque demande depuis votre téléphone')+'</h3>'+
        '<p>'+(focusReq?(focusReq.status==='in_review'?'Votre modification est prête ! Vérifiez l’aperçu directement dans le téléphone et validez en 1 clic.':'Suivez l’avancement étape par étape et échangez avec votre équipe Stamup directement ici.'):'Dès qu’une demande est confirmée, suivez ici chaque étape sur téléphone.')+'</p>'+
      '</div>'+
      '<div class="cr-phone"><div class="cr-phone-screen">'+
        '<div class="cr-phone-bar"><span>9:41</span><span class="cr-phone-island"></span><span>5G</span></div>'+
        '<div class="cr-phone-card">'+
          '<div class="cr-phone-card-head"><small>'+esc(focusBadge)+'</small><span>'+(focusReq?fmt(focusReq.credits_cost||1)+' crédit'+((focusReq.credits_cost||1)>1?'s':''):'1 crédit')+'</span></div>'+
          '<strong>'+esc(focusTitle)+'</strong>'+
          '<div class="cr-phone-steps">'+['Reçue','En cours','Vérif.','En ligne'].map(function(lbl,i){
            var cls=i<focusStage?'is-done':i===focusStage?'is-now':'';
            return'<span class="'+cls+'"><i></i>'+lbl+'</span>';
          }).join('')+'</div>'+
        '</div>'+
        phonePreviewHtml+
        phoneApproveHtml+
        '<div class="cr-phone-toast"><b>'+icon('bell')+'</b><span>'+esc(focusToast)+'</span></div>'+
      '</div></div>'+
    '</div>';

    var followTabHtml='<section data-cr-pane="follow" style="margin-top:14px"'+(creditsTab==='follow'?'':' hidden')+'>'+
      (reqs.length?
        '<div class="cr-follow-split">'+
          '<aside class="panel" style="margin:0"><div class="panel-head"><div><h2>Vos demandes</h2><p>Sélectionnez pour suivre.</p></div></div><div class="cr-follow-list">'+
            reqs.map(function(r){return'<button type="button" class="cr-follow-item'+(focusReq&&focusReq.id===r.id?' is-on':'')+'" data-pick-follow="'+esc(r.id)+'"><b>'+esc(r.title)+'</b><small>'+esc(CREDIT_STATUSES[r.status]||r.status)+' · '+date(r.created_at)+'</small></button>'}).join('')+
          '</div></aside>'+
          '<section class="panel" style="margin:0"><div class="panel-head"><div><h2>Suivi de la demande</h2><p>Animation en direct et échanges avec Stamup.</p></div></div>'+phoneHero+(focusReq?renderCard(focusReq,0,true):'')+'</section>'+
        '</div>'
      :
        '<section class="panel">'+phoneHero+'<div class="empty-state">Aucune demande en cours de suivi.<button type="button" class="lp-primary" style="margin-top:12px" data-go-ask>Poser une demande</button></div></section>'
      )+
    '</section>';

    content.innerHTML=head('','Crédits','Parlez ou écrivez simplement : l’équipe Stamup s’occupe de tout.')+
      '<div class="cr-main-tabs" role="tablist" aria-label="Navigation crédits">'+
        '<button type="button" role="tab" data-cr-tab="ask" aria-selected="'+(creditsTab==='ask')+'">Demander</button>'+
        '<button type="button" role="tab" data-cr-tab="list" aria-selected="'+(creditsTab==='list')+'">Mes demandes <span class="cr-tab-pill">'+reqs.length+'</span></button>'+
        '<button type="button" role="tab" data-cr-tab="follow" aria-selected="'+(creditsTab==='follow')+'">Suivi en direct</button>'+
      '</div>'+
      askTabHtml+listTabHtml+followTabHtml;

    function switchTab(t){
      creditsTab=t;
      creditsView();
    }
    content.querySelectorAll('[data-cr-tab]').forEach(function(b){b.onclick=function(){switchTab(b.dataset.crTab)}});
    content.querySelectorAll('[data-go-ask]').forEach(function(b){b.onclick=function(){switchTab('ask')}});
    content.querySelectorAll('[data-cr-filter]').forEach(function(b){b.onclick=function(){creditsFilter=b.dataset.crFilter;creditsView()}});
    content.querySelectorAll('[data-open-follow]').forEach(function(b){b.onclick=function(){creditsFollowId=b.dataset.openFollow;switchTab('follow')}});
    content.querySelectorAll('[data-pick-follow]').forEach(function(b){b.onclick=function(){creditsFollowId=b.dataset.pickFollow;creditsView()}});

    if(creditsFlashId){
      var flashEl=content.querySelector('[data-req-id="'+creditsFlashId+'"]');
      creditsFlashId='';
      if(flashEl&&window.innerWidth<=640)setTimeout(function(){flashEl.scrollIntoView({behavior:'smooth',block:'nearest'})},120);
    }

    var form=content.querySelector('[data-credit-form]'),msg=content.querySelector('[data-credit-msg]');
    var pill=form.querySelector('[data-gpt-pill]'),descEl=form.elements.description;
    var checkBox=form.querySelector('[data-cr-check]'),clarifyBox=form.querySelector('[data-cr-clarify]'),filesBox=form.querySelector('[data-cr-files]'),upMsg=form.querySelector('[data-cr-upmsg]');
    var plusBtn=form.querySelector('[data-plus-btn]'),plusMenu=form.querySelector('[data-plus-menu]');
    var micBtn=form.querySelector('[data-mic-btn]'),circleBtn=form.querySelector('[data-circle-btn]');
    var voiceBar=form.querySelector('[data-voice-bar]'),voiceStatus=form.querySelector('[data-voice-status]'),voiceStop=form.querySelector('[data-voice-stop]');
    var catManual=false,draftTitle='',draftCategory='website_update',forceClarify=false;

    plusBtn.onclick=function(ev){
      ev.stopPropagation();
      var open=plusMenu.hidden;plusMenu.hidden=!open;plusBtn.setAttribute('aria-expanded',String(open));
    };
    document.addEventListener('click',function closeMenu(ev){
      if(!form.isConnected){document.removeEventListener('click',closeMenu);return}
      if(!plusMenu.hidden&&!ev.target.closest('[data-plus-menu],[data-plus-btn]')){plusMenu.hidden=true;plusBtn.setAttribute('aria-expanded','false')}
    });

    function autoSize(){
      descEl.style.height='auto';
      descEl.style.height=Math.min(160,Math.max(38,descEl.scrollHeight))+'px';
      pill.classList.toggle('is-multiline',descEl.scrollHeight>48||descEl.value.indexOf('\n')>=0);
    }
    function hasContent(){return descEl.value.trim().length>0||creditDraftFiles.length>0}
    function syncCircle(){
      var ready=hasContent();
      circleBtn.classList.toggle('is-send',ready&&!voiceActive);
      circleBtn.title=ready?'Vérifier et envoyer (−1 crédit)':'Parler en audio';
      circleBtn.setAttribute('aria-label',ready?'Vérifier et envoyer (−1 crédit)':'Parler en audio');
      if(!voiceActive)circleBtn.innerHTML=ready?sendSvg:waveSvg;
    }
    content.querySelectorAll('[data-preview-img]').forEach(function(b){
      b.onclick=function(){openCreditPreviewModal(b.dataset.previewImg,b.dataset.previewTitle,b.dataset.previewReq,b.dataset.previewApprove==='1')};
    });
    content.querySelectorAll('[data-phone-approve]').forEach(function(b){
      b.onclick=async function(){
        b.disabled=true;b.textContent='Validation…';
        var r=await db.rpc('client_reply_credit_request',{p_request_id:b.dataset.phoneApprove,p_feedback:CREDIT_APPROVED});
        if(r.error){b.disabled=false;b.textContent='✓ Valider & approuver';toast('Erreur : '+r.error.message);return}
        toast('Demande validée ✓');creditsTab='follow';await load();
      };
    });
    function drawDraftFiles(){
      filesBox.innerHTML=creditDraftFiles.map(function(f,i){
        return'<span class="cr-file-chip">'+(f.isImage?'<img src="'+esc(f.url)+'" alt="">':f.isAudio?icon('mic'):icon('clip'))+'<span>'+esc(f.name)+'</span><button type="button" data-draft-del="'+i+'" aria-label="Retirer">×</button></span>';
      }).join('');
      filesBox.querySelectorAll('[data-draft-del]').forEach(function(b){
        b.onclick=function(){creditDraftFiles.splice(Number(b.dataset.draftDel),1);drawDraftFiles();refreshCheck()};
      });
    }
    function refreshCheck(){
      autoSize();syncCircle();
      if(hasContent())dirty=true; // a background refresh must not erase the message
      var showCheck=hasContent()||forceClarify;
      checkBox.hidden=!showCheck;
      if(!showCheck){if(clarifyBox)clarifyBox.hidden=true;return}
      var a=analyzeCreditDraft(draftTitle,descEl.value,'',creditDraftFiles);
      if(!catManual&&descEl.value.trim())draftCategory=a.suggested;
      checkBox.innerHTML='<div class="cr-ai-head"><strong>Vérification avant envoi</strong><span class="cr-ai-badge'+(a.ready?' is-ready':'')+'">'+(a.ready?'Prêt à confirmer (1 crédit)':'Détails à compléter')+'</span></div>'+
        '<div class="cr-ai-items">'+
          '<span class="'+(a.hasTitle?'is-ok':'')+'">'+(a.hasTitle?'✓':'○')+' Sujet clair</span>'+
          '<span class="'+(a.hasDetail?'is-ok':'')+'">'+(a.hasDetail?'✓':'○')+' Détails ou audio</span>'+
          '<span class="'+(a.hasContext?'is-ok':'')+'">'+(a.hasContext?'✓':'○')+' Page ou capture</span>'+
        '</div>'+
        '<small class="ws-muted">'+esc(a.tip)+'</small>';
      if(clarifyBox){
        var showClarify=a.clarify.length>0&&(forceClarify||descEl.value.trim().length>=2);
        clarifyBox.hidden=!showClarify;
        if(showClarify){
          clarifyBox.innerHTML=a.clarify.map(function(g){
            return'<div class="cr-clarify-group"><span>'+esc(g[0])+'</span><div>'+g[1].map(function(opt){return'<button type="button" class="cr-clarify-pill" data-clarify-pill="'+esc(opt)+'">+ '+esc(opt)+'</button>'}).join('')+'</div></div>';
          }).join('');
          clarifyBox.querySelectorAll('[data-clarify-pill]').forEach(function(p){
            p.onclick=function(){
              var cur=descEl.value.trim(),add=p.dataset.clarifyPill;
              descEl.value=cur?cur+(/[.!?:\n]$/.test(cur)?' ':' · ')+add:add;
              forceClarify=false;
              refreshCheck();descEl.focus();
            };
          });
        }
      }
    }

    // Voice dictation (SpeechRecognition) + Audio recording fallback (MediaRecorder)
    var voiceActive=false,speechRec=null,mediaRec=null,mediaStream=null,recChunks=[],recTimer=null,recSec=0;
    function stopVoice(){
      voiceActive=false;
      if(recTimer){clearInterval(recTimer);recTimer=null}
      if(speechRec){try{speechRec.stop()}catch(x){}speechRec=null}
      if(mediaRec&&mediaRec.state!=='inactive'){try{mediaRec.stop()}catch(x){}}
      if(mediaStream){mediaStream.getTracks().forEach(function(t){t.stop()});mediaStream=null}
      micBtn.classList.remove('is-live');circleBtn.classList.remove('is-live');
      voiceBar.hidden=true;syncCircle();
    }
    async function startAudioRecord(){
      if(voiceActive){stopVoice();return}
      if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia||!window.MediaRecorder){
        toast('Micro indisponible sur cet appareil : écrivez votre demande ci-dessous.');
        descEl.focus();return;
      }
      try{
        mediaStream=await navigator.mediaDevices.getUserMedia({audio:true});
        recChunks=[];recSec=0;voiceActive=true;
        mediaRec=new MediaRecorder(mediaStream);
        mediaRec.ondataavailable=function(ev){if(ev.data&&ev.data.size>0)recChunks.push(ev.data)};
        mediaRec.onstop=async function(){
          if(!recChunks.length)return;
          var mime=mediaRec.mimeType||'audio/webm',ext=mime.indexOf('mp4')>=0?'m4a':mime.indexOf('ogg')>=0?'ogg':'webm';
          var blob=new Blob(recChunks,{type:mime});
          var file=new File([blob],'note-vocale-'+Math.max(1,recSec)+'s.'+ext,{type:mime});
          upMsg.textContent='Enregistrement de la note vocale…';
          try{
            creditDraftFiles.push(await uploadCreditFile(file));
            if(!descEl.value.trim())descEl.value='Demande envoyée par note vocale ('+Math.max(1,recSec)+'s).';
            toast('Note vocale ajoutée ✓');
          }catch(x){toast('Erreur audio : '+x.message)}
          upMsg.textContent='';drawDraftFiles();refreshCheck();
        };
        mediaRec.start();
        micBtn.classList.add('is-live');circleBtn.classList.add('is-live');
        voiceBar.hidden=false;voiceStatus.textContent='Enregistrement audio… 0:00';
        recTimer=setInterval(function(){recSec++;voiceStatus.textContent='Enregistrement audio… 0:'+String(recSec).padStart(2,'0');if(recSec>=60)stopVoice()},1000);
      }catch(x){
        stopVoice();
        toast('Autorisez le micro pour enregistrer votre voix.');
      }
    }
    function startVoiceDictation(){
      if(voiceActive){stopVoice();return}
      var SR=window.SpeechRecognition||window.webkitSpeechRecognition;
      if(!SR){startAudioRecord();return}
      try{
        var base=descEl.value.trim();
        speechRec=new SR();speechRec.lang='fr-FR';speechRec.interimResults=true;speechRec.continuous=true;
        voiceActive=true;micBtn.classList.add('is-live');circleBtn.classList.add('is-live');
        voiceBar.hidden=false;voiceStatus.textContent='Écoute en cours… Parlez maintenant';
        speechRec.onresult=function(ev){
          var txt='';for(var i=0;i<ev.results.length;i++)txt+=ev.results[i][0].transcript;
          descEl.value=(base?base+' ':'')+txt.trim();
          refreshCheck();
        };
        speechRec.onerror=function(ev){
          var err=ev&&ev.error;
          stopVoice();
          if(err==='not-allowed'||err==='service-not-allowed')toast('Autorisez le micro dans votre navigateur pour dicter.');
          else startAudioRecord();
        };
        speechRec.onend=function(){if(voiceActive)stopVoice()};
        speechRec.start();
      }catch(x){stopVoice();startAudioRecord()}
    }

    micBtn.onclick=startVoiceDictation;
    voiceStop.onclick=stopVoice;
    form.querySelector('[data-voice-note]').onclick=function(){plusMenu.hidden=true;startAudioRecord()};

    drawDraftFiles();refreshCheck();
    form.addEventListener('input',function(){if(!descEl.value.trim())draftTitle='';refreshCheck()});
    descEl.addEventListener('keydown',function(ev){
      if(ev.key==='Enter'&&!ev.shiftKey&&window.innerWidth>640){ev.preventDefault();form.dispatchEvent(new Event('submit',{cancelable:true}))}
    });

    form.querySelector('[data-cr-file]').onchange=async function(){
      plusMenu.hidden=true;
      var list=[].slice.call(this.files||[]);this.value='';if(!list.length)return;
      upMsg.textContent='Envoi du fichier…';
      for(var i=0;i<list.length;i++){
        try{creditDraftFiles.push(await uploadCreditFile(list[i]))}
        catch(x){upMsg.textContent=x.message}
      }
      upMsg.textContent='';drawDraftFiles();refreshCheck();
    };
    form.querySelector('[data-cr-assist]').onclick=function(){
      plusMenu.hidden=true;
      var d=descEl.value.trim();
      var a=analyzeCreditDraft(draftTitle,d,'',creditDraftFiles);
      draftCategory=a.suggested;
      if(!draftTitle&&d){draftTitle=d.split(/[\n.!?]/)[0].trim().slice(0,80)}
      else if(!draftTitle){draftTitle='Demande de modification / assistance'}
      if(!/•/.test(d)){
        descEl.value=(d?'• Ce que je souhaite :\n'+d+'\n\n':'• Ce que je souhaite :\n\n')+'• Page ou endroit concerné :\n• Texte, couleur ou résultat attendu :';
      }
      refreshCheck();descEl.focus();
      toast('Modèle structuré ajouté : complétez puis vérifiez');
    };
    content.querySelectorAll('[data-credit-idea]').forEach(function(b){
      b.onclick=function(){
        var idea=CREDIT_IDEAS[Number(b.dataset.creditIdea)];
        draftCategory=idea[1];catManual=true;
        draftTitle=idea[2];descEl.value=idea[3];
        refreshCheck();descEl.focus();
      };
    });
    function submitPrompt(){
      msg.textContent='';
      var d=descEl.value.trim();
      var t=draftTitle||(d?d.split(/[\n.!?]/)[0].trim().slice(0,72):'');
      if(!t&&creditDraftFiles.some(function(f){return f.isAudio})){t='Demande par note vocale'}
      if(t.length<4||(d.length<15&&!creditDraftFiles.some(function(f){return f.isAudio}))){
        forceClarify=true;refreshCheck();
        msg.textContent='Votre message est un peu court : choisissez une option ci-dessus ou ajoutez quelques mots / une note vocale.';
        descEl.focus();return;
      }
      forceClarify=false;
      openCreditConfirmModal({
        title:t,
        category:draftCategory,
        priority:'normal',
        credits_cost:1,
        page_url:null,
        description:d||'Note vocale jointe ci-dessous.',
        files:creditDraftFiles,
        onDone:function(){
          creditDraftFiles=[];catManual=false;draftTitle='';draftCategory='website_update';
          form.reset();dirty=false;
          toast('Demande envoyée à Stamup');
          creditsView();
        }
      });
    }
    circleBtn.onclick=function(){
      if(voiceActive){stopVoice();return}
      if(hasContent())submitPrompt();
      else startVoiceDictation();
    };
    form.onsubmit=function(ev){ev.preventDefault();submitPrompt()};
    content.querySelectorAll('[data-quick-reply]').forEach(function(b){
      b.onclick=async function(){
        var rf=content.querySelector('[data-client-reply="'+b.dataset.req+'"]');
        if(!rf)return;
        rf.elements.feedback.value=b.dataset.quickReply;
        rf.dispatchEvent(new Event('submit',{cancelable:true}));
      };
    });
    content.querySelectorAll('[data-focus-reply]').forEach(function(b){
      b.onclick=function(){
        var rf=content.querySelector('[data-client-reply="'+b.dataset.focusReply+'"]');
        if(rf&&rf.elements.feedback){rf.elements.feedback.focus()}
      };
    });
    content.querySelectorAll('[data-client-reply]').forEach(function(rf){
      rf.onsubmit=async function(ev){
        ev.preventDefault();
        var btn=rf.querySelector('button'),val=rf.elements.feedback.value.trim();
        if(!val)return;
        btn.disabled=true;btn.textContent='…';
        var r=await db.rpc('client_reply_credit_request',{p_request_id:rf.dataset.clientReply,p_feedback:val});
        btn.disabled=false;btn.textContent='Envoyer';
        if(r.error){toast('Erreur : '+r.error.message);return}
        toast('Précision envoyée ✓');
        creditsTab='follow';
        await load();
      };
    });
  }
  var adsTab='spend',adsPeriod='year',adsPlatform='',adsCursor=new Date(),adsSelected=-1;
  function adsView(){
    var now=new Date(),allEntries=state.ads||[];
    var entries=adsPlatform?allEntries.filter(function(x){return x.platform===adsPlatform}):allEntries;
    var TABS=[['spend','Budget (€)','€ dépensés'],['clicks','Clics','clic'],['leads','Leads','lead'],['cpl','Coût / Lead (€)','€ / lead']];
    var tab=TABS.find(function(x){return x[0]===adsTab})||TABS[0];
    function isoDay(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
    function startOfWeek(d){var x=new Date(d.getFullYear(),d.getMonth(),d.getDate());var day=(x.getDay()+6)%7;x.setDate(x.getDate()-day);return x}
    function eur(n){return new Intl.NumberFormat('fr-FR',{maximumFractionDigits:2}).format(Number(n)||0)+' €'}

    var buckets=[],periodLabel='',rangeStart,rangeEnd,prevStart,prevEnd;
    var monthsShort=['Janv.','Févr.','Mars','Avr.','Mai','Juin','Juil.','Août','Sept.','Oct.','Nov.','Déc.'];
    var monthsFull=['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre'];
    var daysShort=['Lun','Mar','Mer','Jeu','Ven','Sam','Dim'];
    if(adsPeriod==='week'){
      rangeStart=startOfWeek(adsCursor);rangeEnd=new Date(rangeStart);rangeEnd.setDate(rangeStart.getDate()+7);
      prevStart=new Date(rangeStart);prevStart.setDate(rangeStart.getDate()-7);prevEnd=new Date(rangeStart);
      periodLabel='Semaine du '+new Intl.DateTimeFormat('fr-FR',{day:'numeric',month:'short'}).format(rangeStart);
      for(var w=0;w<7;w++){var wd=new Date(rangeStart);wd.setDate(rangeStart.getDate()+w);var wdEnd=new Date(wd);wdEnd.setDate(wd.getDate()+1);buckets.push({short:daysShort[w]+' '+wd.getDate(),full:new Intl.DateTimeFormat('fr-FR',{weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(wd),start:wd,end:wdEnd,isNow:isoDay(wd)===isoDay(now),isFuture:wd>now})}
    }else if(adsPeriod==='month'){
      var y=adsCursor.getFullYear(),m=adsCursor.getMonth(),dim=new Date(y,m+1,0).getDate();
      rangeStart=new Date(y,m,1);rangeEnd=new Date(y,m+1,1);prevStart=new Date(y,m-1,1);prevEnd=new Date(y,m,1);
      periodLabel=monthsFull[m]+' '+y;
      for(var d=1;d<=dim;d++){var md=new Date(y,m,d),mdEnd=new Date(y,m,d+1);buckets.push({short:(d===1||d===dim||d%5===0)?String(d):'',full:new Intl.DateTimeFormat('fr-FR',{day:'numeric',month:'long',year:'numeric'}).format(md),start:md,end:mdEnd,isNow:isoDay(md)===isoDay(now),isFuture:md>now})}
    }else{
      var yr=adsCursor.getFullYear();
      rangeStart=new Date(yr,0,1);rangeEnd=new Date(yr+1,0,1);prevStart=new Date(yr-1,0,1);prevEnd=new Date(yr,0,1);
      periodLabel=String(yr);
      for(var mo=0;mo<12;mo++){var ms=new Date(yr,mo,1),me=new Date(yr,mo+1,1);buckets.push({short:monthsShort[mo],full:monthsFull[mo]+' '+yr,start:ms,end:me,isNow:yr===now.getFullYear()&&mo===now.getMonth(),isFuture:yr>now.getFullYear()||(yr===now.getFullYear()&&mo>now.getMonth())})}
    }

    function summarize(a,b){
      var sA=isoDay(a),sB=isoDay(b),es=entries.filter(function(x){return x.entry_date>=sA&&x.entry_date<sB});
      var sum=function(k){return es.reduce(function(acc,x){return acc+(Number(x[k])||0)},0)};
      var spend=Math.round(sum('spend_eur')*100)/100,clicks=sum('clicks'),impressions=sum('impressions'),leads=sum('leads');
      var cpl=leads?Math.round((spend/leads)*100)/100:0;
      var ctr=impressions?((clicks/impressions)*100).toFixed(2).replace('.',',')+' %':'0 %';
      var notes=es.filter(function(x){return x.notes}).map(function(x){return{date:x.entry_date,text:(x.platform==='meta_ads'?'Meta Ads':'Google Ads')+' · '+x.notes}});
      return{spend:spend,clicks:clicks,impressions:impressions,leads:leads,cpl:cpl,ctr:ctr,notes:notes};
    }

    buckets.forEach(function(b){b.stats=summarize(b.start,b.end);b.value=b.stats[adsTab]||0});
    var curTot=summarize(rangeStart,rangeEnd),prevTot=summarize(prevStart,prevEnd);
    var totalVal=curTot[adsTab]||0,prevVal=prevTot[adsTab]||0;
    var growth=prevVal?Math.round((totalVal-prevVal)/prevVal*100):(totalVal?100:0);
    var max=Math.max.apply(null,buckets.map(function(x){return x.value}).concat([0]));
    var step=max<=4?1:max<=10?2:max<=20?5:max<=50?10:max<=200?50:Math.ceil(max/400)*100;
    var top=Math.max(step*4,Math.ceil(max/step)*step);
    var grid=[4,3,2,1,0].map(function(i){return'<span><em>'+fmt(Math.round(top/4*i))+'</em></span>'}).join('');
    if(adsSelected>=buckets.length)adsSelected=-1;

    var bars=buckets.map(function(b,idx){
      var v=b.value,label=(adsTab==='spend'||adsTab==='cpl')?eur(v):fmt(v)+' '+tab[2]+(v>1?'s':'');
      return'<button type="button" data-ads-bar="'+idx+'" data-v="'+esc((adsTab==='spend'||adsTab==='cpl')?eur(v):fmt(v))+'" class="ov-bar'+(v?'':' is-zero')+(b.isFuture?' is-future':'')+(b.isNow?' is-now':'')+(adsSelected===idx?' is-selected':'')+(adsPeriod==='month'?' is-dense':'')+(idx<2?' tip-l':idx>=buckets.length-2?' tip-r':'')+'" aria-label="'+esc(b.full)+' : '+label+'"><i style="height:'+(v?Math.max(3,v/top*100):0)+'%"></i><span class="ov-tip"><small>'+esc(b.full)+'</small><b>'+label+'</b></span><em>'+esc(b.short)+'</em></button>';
    }).join('');

    // Group active campaigns over the selected period
    var sA=isoDay(rangeStart),sB=isoDay(rangeEnd),campMap={};
    entries.filter(function(x){return x.entry_date>=sA&&x.entry_date<sB}).forEach(function(x){
      var k=x.platform+'|'+x.campaign_name;
      if(!campMap[k])campMap[k]={platform:x.platform,name:x.campaign_name,status:x.campaign_status,spend:0,clicks:0,impressions:0,leads:0};
      campMap[k].spend+=Number(x.spend_eur)||0;campMap[k].clicks+=Number(x.clicks)||0;campMap[k].impressions+=Number(x.impressions)||0;campMap[k].leads+=Number(x.leads)||0;
      campMap[k].status=x.campaign_status;
    });
    var campaigns=Object.keys(campMap).map(function(k){return campMap[k]});
    var campRows=campaigns.length?'<div class="table-wrap"><table class="data-table"><thead><tr><th>Campagne</th><th>Plateforme</th><th>Statut</th><th>Budget</th><th>Clics</th><th>Leads</th><th>Coût / Lead</th></tr></thead><tbody>'+campaigns.map(function(c){
      var cpl=c.leads?eur(c.spend/c.leads):'—';
      return'<tr><td><strong>'+esc(c.name)+'</strong></td><td><span class="badge '+(c.platform==='meta_ads'?'in_review':'active')+'">'+(c.platform==='meta_ads'?'Meta Ads':'Google Ads')+'</span></td><td><span class="badge '+esc(c.status)+'">'+esc(({active:'Active',paused:'En pause',completed:'Terminée'}[c.status]||c.status))+'</span></td><td>'+eur(c.spend)+'</td><td>'+fmt(c.clicks)+'</td><td>'+fmt(c.leads)+'</td><td><strong>'+cpl+'</strong></td></tr>';
    }).join('')+'</tbody></table></div>':'<div class="empty-state">Aucune campagne enregistrée sur cette période.</div>';

    var detailBucket=adsSelected>=0?buckets[adsSelected]:null,ds=detailBucket?detailBucket.stats:curTot;
    var detailHtml='<section class="panel ws-detail-panel"><div class="panel-head"><div><h2>'+esc(detailBucket?'Détails publicité · '+detailBucket.full:'Détails publicité · '+periodLabel)+'</h2><p>'+(detailBucket?'Cliquez sur une autre barre pour comparer.':'Cliquez sur une barre du graphique pour voir le détail.')+'</p></div>'+(detailBucket?'<button type="button" class="small-btn" data-ads-clear>Voir toute la période</button>':'')+'</div>'+
      '<div class="ws-detail-grid">'+
        '<div class="ws-detail-box"><small>Budget dépensé</small><strong>'+eur(ds.spend)+'</strong></div>'+
        '<div class="ws-detail-box"><small>Clics</small><strong>'+fmt(ds.clicks)+'</strong></div>'+
        '<div class="ws-detail-box"><small>Leads générés</small><strong>'+fmt(ds.leads)+'</strong></div>'+
        '<div class="ws-detail-box"><small>Coût par lead (CPL)</small><strong>'+(ds.leads?eur(ds.cpl):'—')+'</strong></div>'+
        '<div class="ws-detail-box"><small>Impressions</small><strong>'+fmt(ds.impressions)+'</strong></div>'+
        '<div class="ws-detail-box"><small>Taux de clic (CTR)</small><strong>'+esc(ds.ctr)+'</strong></div>'+
      '</div>'+
      (ds.notes.length?'<ul class="ws-list">'+ds.notes.slice(0,6).map(function(x){return'<li><span>'+esc(x.text)+'</span><small class="ws-muted">'+esc(x.date)+'</small></li>'}).join('')+'</ul>':'')+
      '</section>';

    var money=adsTab==='spend'||adsTab==='cpl',totalText='<strong data-value="'+totalVal+'"'+(money?' data-fmt="eur">'+eur(totalVal):'>'+fmt(totalVal))+'</strong>'+(money?'':' '+tab[2]+(totalVal>1?'s':''));
    content.innerHTML=head('','Publicité · Google Ads & Meta Ads','Suivez votre budget, vos clics, vos leads et votre coût par lead par semaine, mois ou année.','<button class="lp-secondary" type="button" data-ads-export>Exporter CSV</button>')+
      '<section class="panel ov-chart-panel">'+
        '<div class="panel-head ov-chart-head">'+
          '<div class="ov-tabs" role="tablist" aria-label="Métrique publicité">'+TABS.map(function(x){return'<button type="button" role="tab" aria-selected="'+(x[0]===adsTab)+'" data-ads-tab="'+x[0]+'">'+x[1]+'</button>'}).join('')+'</div>'+
          '<div class="ws-an-controls">'+
            '<select class="ws-range" data-ads-plat aria-label="Plateforme"><option value=""'+(adsPlatform===''?' selected':'')+'>Google + Meta</option><option value="google_ads"'+(adsPlatform==='google_ads'?' selected':'')+'>Google Ads</option><option value="meta_ads"'+(adsPlatform==='meta_ads'?' selected':'')+'>Meta Ads</option></select>'+
            '<div class="ov-tabs" role="tablist" aria-label="Période">'+[['week','Semaine'],['month','Mois'],['year','Année']].map(function(p){return'<button type="button" role="tab" aria-selected="'+(p[0]===adsPeriod)+'" data-ads-period="'+p[0]+'">'+p[1]+'</button>'}).join('')+'</div>'+
            '<div class="ov-year"><button type="button" data-ads-step="-1" aria-label="Période précédente">‹</button><b>'+esc(periodLabel)+'</b><button type="button" data-ads-step="1" aria-label="Période suivante">›</button></div>'+
          '</div>'+
        '</div>'+
        '<p class="ov-total">'+totalText+' · '+esc(periodLabel)+' '+growthBadge(growth)+'</p>'+
        '<div class="ov-chart" role="region" aria-label="Graphique Publicité"><div class="ov-grid" aria-hidden="true">'+grid+'</div><div class="ov-bars" style="--n:'+buckets.length+'">'+bars+'</div></div>'+
      '</section>'+
      detailHtml+
      '<section class="panel" style="margin-top:16px"><div class="panel-head"><div><h2>Campagnes sur la période</h2><p>Performances par campagne Google Ads &amp; Meta Ads.</p></div></div>'+campRows+'</section>';

    enhanceChart(content.querySelector('.ov-chart-panel'),'ads',adsPeriod==='year'?'Ce mois-ci':'Aujourd’hui');
    content.querySelectorAll('[data-ads-tab]').forEach(function(b){b.onclick=function(){adsTab=b.dataset.adsTab;adsView()}});
    content.querySelectorAll('[data-ads-period]').forEach(function(b){b.onclick=function(){adsPeriod=b.dataset.adsPeriod;adsSelected=-1;adsView()}});
    content.querySelector('[data-ads-plat]').onchange=function(){adsPlatform=this.value;adsSelected=-1;adsView()};
    content.querySelectorAll('[data-ads-step]').forEach(function(b){b.onclick=function(){
      var dir=Number(b.dataset.adsStep);adsSelected=-1;
      if(adsPeriod==='week')adsCursor=new Date(adsCursor.getFullYear(),adsCursor.getMonth(),adsCursor.getDate()+dir*7);
      else if(adsPeriod==='month')adsCursor=new Date(adsCursor.getFullYear(),adsCursor.getMonth()+dir,1);
      else adsCursor=new Date(adsCursor.getFullYear()+dir,adsCursor.getMonth(),1);
      adsView();
    }});
    content.querySelectorAll('[data-ads-bar]').forEach(function(b){b.onclick=function(){var idx=Number(b.dataset.adsBar);adsSelected=(adsSelected===idx?-1:idx);adsView()}});
    var clearBtn=content.querySelector('[data-ads-clear]');if(clearBtn)clearBtn.onclick=function(){adsSelected=-1;adsView()};
    content.querySelector('[data-ads-export]').onclick=function(){
      var rows=['periode,budget_eur,clics,impressions,leads,cpl_eur'].concat(buckets.map(function(b){var s=b.stats;return'"'+b.full+'",'+s.spend+','+s.clicks+','+s.impressions+','+s.leads+','+s.cpl}));
      var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([rows.join('\n')],{type:'text/csv'}));a.download='publicite-ads-'+adsPeriod+'.csv';a.click();URL.revokeObjectURL(a.href);
    };
  }
  function teamView(){
    var staff=state.staff||[];
    var rows=staff.length?'<div class="table-wrap"><table class="data-table"><thead><tr><th>Employé</th><th>Rôle</th><th>Statut</th><th>Actions</th></tr></thead><tbody>'+staff.map(function(m){
      return'<tr><td><strong>'+esc(m.full_name)+'</strong><br><small class="ws-muted">'+esc(m.email)+'</small></td>'+
        '<td><select class="ws-range" data-staff-role="'+esc(m.id)+'" aria-label="Rôle"><option value="cashier"'+(m.role==='cashier'?' selected':'')+'>Caissier (Visites &amp; Récompenses)</option><option value="manager"'+(m.role==='manager'?' selected':'')+'>Manager (Fidélité complète)</option></select></td>'+
        '<td><span class="badge '+(m.status==='active'?'active':'suspended')+'">'+(m.status==='active'?'Actif':'Suspendu')+'</span></td>'+
        '<td style="display:flex;gap:6px;flex-wrap:wrap"><button type="button" class="small-btn" data-staff-toggle="'+esc(m.id)+'" data-next="'+(m.status==='active'?'suspended':'active')+'">'+(m.status==='active'?'Suspendre':'Réactiver')+'</button><button type="button" class="small-btn danger" data-staff-del="'+esc(m.id)+'">Retirer</button></td></tr>';
    }).join('')+'</tbody></table></div>':'<div class="empty-state">Aucun employé invité pour le moment.</div>';

    content.innerHTML=head('','Gestion d’équipe (Staff)','Invitez vos employés avec un accès limité : un caissier peut uniquement valider les scans et récompenses, sans voir Analytics, Ads, Crédits ou Paramètres.')+
      '<section class="stats-grid">'+
        stat('Membres actifs',staff.filter(function(x){return x.status==='active'}).length,'Accès ouverts')+
        '<article class="stat-card"><small>Rôle Caissier</small><strong>Visites &amp; Récompenses</strong><span>Zéro accès Analytics, Ads, Crédits</span></article>'+
        '<article class="stat-card"><small>Rôle Manager</small><strong>Fidélité complète</strong><span>Sans Paramètres ni Facturation</span></article>'+
      '</section>'+
      '<div class="ws-two" style="margin-top:16px">'+
        '<section class="panel"><div class="panel-head"><div><h2>Inviter un employé</h2><p>Un accès sécurisé est créé immédiatement pour votre employé.</p></div></div>'+
          '<form data-staff-form><div class="form-grid">'+
            '<label class="lp-field wide"><span>Nom complet *</span><input name="full_name" required minlength="2" maxlength="120" placeholder="Ex. Nadia Benali"></label>'+
            '<label class="lp-field wide"><span>Adresse e-mail *</span><input type="email" name="email" required placeholder="nadia@commerce.fr"></label>'+
            '<label class="lp-field"><span>Rôle *</span><select name="role"><option value="cashier">Caissier (Visites &amp; Récompenses uniquement)</option><option value="manager">Manager (Fidélité complète)</option></select></label>'+
            '<label class="lp-field"><span>Mot de passe temporaire (optionnel)</span><input name="password" minlength="8" placeholder="Généré automatiquement si vide"></label>'+
          '</div><div class="form-actions"><button class="lp-primary" type="submit">Créer l’accès employé</button></div><p class="lp-message" data-staff-msg role="status"></p></form>'+
          '<div data-staff-creds></div>'+
        '</section>'+
        '<section class="panel"><div class="panel-head"><div><h2>Votre équipe ('+staff.length+')</h2><p>Modifiez un rôle ou suspendez un accès en un clic.</p></div></div>'+rows+'</section>'+
      '</div>';

    var form=content.querySelector('[data-staff-form]'),msg=content.querySelector('[data-staff-msg]'),creds=content.querySelector('[data-staff-creds]');
    form.onsubmit=async function(ev){
      ev.preventDefault();
      var fd=new FormData(form),btn=form.querySelector('[type=submit]');
      btn.disabled=true;btn.textContent='Création…';msg.textContent='';creds.innerHTML='';
      var r=await db.functions.invoke('client-team',{body:{action:'invite',full_name:String(fd.get('full_name')||'').trim(),email:String(fd.get('email')||'').trim(),role:String(fd.get('role')||'cashier'),password:String(fd.get('password')||'').trim()}});
      btn.disabled=false;btn.textContent='Créer l’accès employé';
      if(r.error||(r.data&&r.data.error)){
        msg.style.color='#c53939';msg.textContent='Erreur : '+((r.data&&r.data.error)||(r.error&&r.error.message)||'Invitation impossible');
        return;
      }
      var d=r.data||{};
      msg.style.color='#15803D';msg.textContent='Accès employé créé ✓';
      if(d.temporary_password){
        creds.innerHTML='<div class="ws-reply-box" style="margin-top:12px"><strong>Identifiants à transmettre à l’employé (changement requis à la 1re connexion) :</strong><p>Lien : <a href="'+esc(d.login_url)+'" target="_blank" rel="noopener">'+esc(d.login_url)+'</a><br>E-mail : <strong>'+esc(d.staff.email)+'</strong><br>Mot de passe temporaire : <code>'+esc(d.temporary_password)+'</code></p></div>';
      }
      form.reset();toast('Employé ajouté ✓');
      await load();
    };
    content.querySelectorAll('[data-staff-role]').forEach(function(sel){
      sel.onchange=async function(){
        var m=staff.find(function(x){return x.id===sel.dataset.staffRole});
        var r=await db.functions.invoke('client-team',{body:{action:'update',id:sel.dataset.staffRole,role:sel.value,status:(m&&m.status)||'active'}});
        if(r.error||(r.data&&r.data.error)){toast('Erreur mise à jour');return}
        toast('Rôle mis à jour ✓');await load();
      };
    });
    content.querySelectorAll('[data-staff-toggle]').forEach(function(b){
      b.onclick=async function(){
        var m=staff.find(function(x){return x.id===b.dataset.staffToggle});
        var r=await db.functions.invoke('client-team',{body:{action:'update',id:b.dataset.staffToggle,role:(m&&m.role)||'cashier',status:b.dataset.next}});
        if(r.error||(r.data&&r.data.error)){toast('Erreur mise à jour');return}
        toast(b.dataset.next==='active'?'Accès réactivé ✓':'Accès suspendu ✓');await load();
      };
    });
    content.querySelectorAll('[data-staff-del]').forEach(function(b){
      b.onclick=async function(){
        if(!confirm('Retirer définitivement cet employé de votre équipe ?'))return;
        var r=await db.functions.invoke('client-team',{body:{action:'remove',id:b.dataset.staffDel}});
        if(r.error||(r.data&&r.data.error)){toast('Erreur suppression');return}
        toast('Employé retiré ✓');await load();
      };
    });
  }
  function formatSupportBody(body){
    var s=String(body||'');
    if(s.indexOf('[CAL_MEDIA]')===0)return'📅 Médias partagés (Content Calendar)\n'+s.slice(11).trim();
    if(s.indexOf('[CAL_ASK]')===0)return'📅 Question Content Calendar : '+s.slice(9).trim();
    if(s.indexOf('[CAL_REPLY]')===0)return'📅 Réponse Content Calendar : '+s.slice(11).trim();
    if(s.indexOf('[CAL_NOTIFY]')===0)return'🔔 Content Calendar — Publications prêtes : '+s.slice(12).trim();
    if(s.indexOf('[SOCIAL_IDEA]')===0)return'💡 Idée Social Media :\n'+s.slice(13).trim();
    if(s.indexOf('[SOCIAL_IDEA_REPLY]')===0)return'💡 Réponse Social Media : '+s.slice(19).trim();
    return s;
  }
  function chatView(){
    var msgs=state.chatMessages||[];
    var unread=msgs.filter(function(x){return x.sender_role==='admin'&&!x.read_by_client});
    if(unread.length){
      db.rpc('mark_support_messages_read').then(function(){
        unread.forEach(function(x){x.read_by_client=true});
        document.querySelectorAll('[data-chat-count]').forEach(function(x){x.hidden=true});
      });
    }
    var quick=['Bonjour, j’ai une question sur mon site web.','Pouvons-nous faire un point sur nos résultats ce mois-ci ?','J’ai besoin d’aide technique sur mon espace Stamup.'];
    var listHtml=msgs.length?msgs.map(function(m){
      var me=m.sender_role==='client';
      return'<div class="ws-msg '+(me?'is-me':'is-them')+'"><div class="ws-msg-meta"><strong>'+esc(me?'Vous':(m.sender_name||'Équipe Stamup'))+'</strong><span>'+date(m.created_at)+'</span></div><div>'+esc(formatSupportBody(m.body)).replace(/\n/g,'<br>')+'</div></div>';
    }).join(''):'<div class="empty-state">Démarrez votre conversation directe avec l’équipe Stamup. Tous vos échanges restent centralisés ici.</div>';

    content.innerHTML=head('','Messagerie Directe','Échangez directement avec votre équipe Stamup au même endroit, sans disperser vos messages sur WhatsApp ou par e-mail.')+
      '<section class="panel ws-chat-box">'+
        '<div class="ws-chat-list" data-chat-list>'+listHtml+'</div>'+
        '<div class="ws-chips" style="margin-bottom:10px">'+quick.map(function(q,i){return'<button type="button" class="small-btn" data-chat-quick="'+i+'">'+esc(q)+'</button>'}).join('')+'</div>'+
        '<form class="ws-chat-form" data-chat-form><textarea name="body" rows="2" required maxlength="4000" placeholder="Écrivez votre message à l’équipe Stamup… (Entrée pour envoyer)"></textarea><button class="lp-primary" type="submit">Envoyer</button></form>'+
        '<p class="lp-message" data-chat-msg role="status"></p>'+
      '</section>';

    var boxList=content.querySelector('[data-chat-list]');
    if(boxList)boxList.scrollTop=boxList.scrollHeight;
    var form=content.querySelector('[data-chat-form]'),ta=form.elements.body,msg=content.querySelector('[data-chat-msg]');
    content.querySelectorAll('[data-chat-quick]').forEach(function(b){b.onclick=function(){ta.value=quick[Number(b.dataset.chatQuick)];ta.focus()}});
    ta.addEventListener('keydown',function(ev){if(ev.key==='Enter'&&!ev.shiftKey){ev.preventDefault();form.requestSubmit()}});
    form.onsubmit=async function(ev){
      ev.preventDefault();
      var text=ta.value.trim();if(!text)return;
      var btn=form.querySelector('[type=submit]');btn.disabled=true;btn.textContent='…';msg.textContent='';
      var r=await db.rpc('send_support_message',{p_body:text});
      btn.disabled=false;btn.textContent='Envoyer';
      if(r.error){msg.style.color='#c53939';msg.textContent='Erreur : '+r.error.message;return}
      ta.value='';
      await load();
    };
  }
  function kwList(value){
    var list=Array.isArray(value)?value:[];
    if(!list.length)return'<p class="ws-muted">Aucun mot-clé suivi pour le moment.</p>';
    return'<ul class="ws-list">'+list.map(function(x){
      var cur=x.current_rank!=null?x.current_rank:x.position,prev=x.previous_rank,cn=Number(cur),pn=Number(prev),delta='';
      if(!isNaN(cn)&&!isNaN(pn)&&prev!==''&&cur!==''){var diff=pn-cn;if(diff>0)delta='<em class="ws-rank-up">↑ +'+diff+'</em>';else if(diff<0)delta='<em class="ws-rank-down">↓ '+diff+'</em>'}
      return'<li><span>'+esc(x.keyword||x.name||'Mot-clé')+'</span><b>#'+esc(cur||'—')+(prev&&prev!=='—'?' <small class="ws-muted">(av. #'+esc(prev)+')</small>':'')+delta+'</b></li>';
    }).join('')+'</ul>';
  }
  var seoActiveTab='advanced_seo',seoSelectedMonth='',seoTaskPillarFilter='',seoTaskStatusFilter='',seoChartYear=0,seoChartMetric='';
  function extractSeoPillars(x){
    var rawTasks=Array.isArray(x&&x.tasks)?x.tasks:[],meta=null;
    rawTasks.forEach(function(item){
      if(item&&item.type==='__pillars_v1'&&item.pillars)meta=item.pillars;
    });
    var src=(x&&x.pillars)||meta||{};
    return{
      advanced_seo:Object.assign({status:'',tech_score:'',top10:'',notes:'',keywords:[]},src.advanced_seo||{}),
      geo:Object.assign({status:'',citations:'',score:'',prompts_count:'',notes:'',queries:[]},src.geo||{}),
      aeo:Object.assign({status:'',snippets:'',questions_count:'',schema_status:'',notes:'',questions:[]},src.aeo||{}),
      local_seo:Object.assign({status:'',pack_rank:'',map_actions:'',notes:'',citations:[]},src.local_seo||{})
    };
  }
  function seoPairList(list,emptyMsg,leftKey,rightKey){
    var arr=Array.isArray(list)?list:[];
    if(!arr.length)return'<p class="ws-muted">'+esc(emptyMsg)+'</p>';
    return'<ul class="ws-list">'+arr.map(function(row){
      var l=row[leftKey]||row.title||row.name||'—',mid=row.engine?' <small class="ws-muted">('+esc(row.engine)+')</small>':'',r=row[rightKey]||row.status||'—';
      return'<li><span>'+esc(l)+mid+'</span><b>'+esc(r)+'</b></li>';
    }).join('')+'</ul>';
  }
  function seoDelta(cur,prev,label){
    var cn=parseFloat(String(cur==null?'':cur).replace(/[^\d.-]/g,'')),pn=parseFloat(String(prev==null?'':prev).replace(/[^\d.-]/g,''));
    if(isNaN(cn)||isNaN(pn))return'';
    var diff=Math.round((cn-pn)*10)/10;
    if(!diff)return'<span class="seo-delta">Stable '+esc(label)+'</span>';
    return'<span class="seo-delta '+(diff>0?'is-up':'is-down')+'">'+(diff>0?'↑ +':'↓ ')+diff+' '+esc(label)+'</span>';
  }
  // Shared .ov-chart-panel builder used by Visibilité & SEO and Social Media Analytics.
  function buildMonthlyChartPanel(opts){
    var reportsChrono=opts.reportsChrono||[],seriesList=opts.seriesList||[],activeKey=opts.activeKey;
    var now=new Date(),curYear=now.getFullYear(),curMonthIdx=now.getMonth();
    var yr=opts.year||curYear;
    var active=seriesList.find(function(s){return s[0]===activeKey})||seriesList[0];
    var byMonth={},prevTotal=0,hasPrev=false;
    reportsChrono.forEach(function(r){
      var rm=String(r.report_month||'').slice(0,7);
      var y=Number(rm.slice(0,4)),val=Number(active[3](r))||0;
      if(y===yr)byMonth[rm]=val;
      if(y===yr-1){prevTotal+=val;hasPrev=true}
    });
    var months=[],totalVal=0;
    for(var m=0;m<12;m++){
      var ym=yr+'-'+String(m+1).padStart(2,'0'),v=byMonth[ym]||0,isNow=yr===curYear&&m===curMonthIdx,isFuture=yr>curYear||(yr===curYear&&m>curMonthIdx);
      totalVal+=v;
      months.push({ym:ym,val:v,isNow:isNow,isFuture:isFuture,short:MONTHS_SHORT[m],full:capFirst(MONTHS_FULL[m])+' '+yr});
    }
    var max=Math.max.apply(null,months.map(function(x){return x.val}).concat([0]));
    var ten=max?Math.pow(10,Math.floor(Math.log10(Math.max(1,Math.ceil(max/4))))):1;
    var unit=max<=4?1:max<=8?2:max<=20?5:max<=40?10:Math.ceil(max/4/ten*2)/2*ten,top=unit*4;
    var grid=[4,3,2,1,0].map(function(i){return'<span><em>'+fmt(unit*i)+'</em></span>'}).join('');
    var growth=hasPrev&&prevTotal?Math.round((totalVal-prevTotal)/prevTotal*100):null;
    var unitWord=function(v){return active[2]+(v>1?'s':'')};
    var bars=months.map(function(b,idx){
      var label=fmt(b.val)+' '+unitWord(b.val);
      return'<button type="button" '+opts.barAttr+'="'+esc(b.ym)+'-01" data-v="'+fmt(b.val)+'" class="ov-bar'+(b.val?'':' is-zero')+(b.isFuture?' is-future':'')+(b.isNow?' is-now':'')+(b.val?' is-drill':'')+(idx<2?' tip-l':idx>=months.length-2?' tip-r':'')+'" aria-label="'+esc(b.full+' : '+label)+'"><i style="height:'+(b.val?Math.max(3,b.val/top*100):0)+'%"></i><span class="ov-tip"><small>'+esc(b.full)+'</small><b>'+esc(label)+'</b>'+(b.val?'<span>Cliquez pour ouvrir ce mois</span>':'')+'</span><em>'+esc(b.short)+'</em></button>';
    }).join('');
    return'<section class="panel ov-chart-panel" data-chart="">'+
      '<div class="panel-head ov-chart-head">'+
        '<div class="ov-tabs" role="tablist" aria-label="Historique mensuel">'+seriesList.map(function(s){
          return'<button type="button" role="tab" aria-selected="'+(s[0]===active[0])+'" '+opts.metricAttr+'="'+esc(s[0])+'">'+esc(s[1])+'</button>';
        }).join('')+'</div>'+
        '<div class="ws-an-controls"><div class="ov-year"><button type="button" '+opts.yearAttr+'="-1" aria-label="Année précédente">‹</button><b>'+yr+'</b><button type="button" '+opts.yearAttr+'="1" aria-label="Année suivante"'+(yr>=curYear?' disabled':'')+'>›</button></div></div>'+
      '</div>'+
      '<p class="ov-total"><strong data-value="'+totalVal+'">'+fmt(totalVal)+'</strong> '+esc(unitWord(totalVal))+' en '+yr+(growth!=null?' '+growthBadge(growth):'')+'</p>'+
      '<div class="ov-chart" role="group" aria-label="Historique mensuel · '+yr+'"><div class="ov-grid" aria-hidden="true">'+grid+'</div><div class="ov-bars" style="--n:12">'+bars+'</div></div>'+
    '</section>';
  }
  function seoHistoryChart(reportsChrono,seriesList,activeKey){
    return buildMonthlyChartPanel({reportsChrono:reportsChrono,seriesList:seriesList,activeKey:activeKey,year:seoChartYear,metricAttr:'data-seo-metric',yearAttr:'data-seo-year',barAttr:'data-seo-bar-month'});
  }
  function seoGeo(){
    var nowMonth=new Date().toISOString().slice(0,7)+'-01';
    var monthsMap={};
    monthsMap[nowMonth]=true;
    (state.seo||[]).forEach(function(r){if(r.report_month)monthsMap[r.report_month]=true});
    (state.seoTasks||[]).forEach(function(t){if(t.report_month)monthsMap[t.report_month]=true});
    (state.seoPlans||[]).forEach(function(p){if(p.report_month)monthsMap[p.report_month]=true});
    var allMonths=Object.keys(monthsMap).sort().reverse();
    if(!seoSelectedMonth||!monthsMap[seoSelectedMonth]){
      var hasCurrent=(state.seoTasks||[]).some(function(t){return t.report_month===nowMonth})||(state.seo||[]).some(function(r){return r.report_month===nowMonth});
      seoSelectedMonth=hasCurrent?nowMonth:((state.seoTasks[0]&&state.seoTasks[0].report_month)||(state.seo[0]&&state.seo[0].report_month)||nowMonth);
    }
    if(!seoChartYear)seoChartYear=Number(seoSelectedMonth.slice(0,4))||new Date().getFullYear();

    var reportsChrono=(state.seo||[]).slice().sort(function(a,b){return String(a.report_month||'').localeCompare(String(b.report_month||''))});
    var x=reportsChrono.find(function(r){return r.report_month===seoSelectedMonth})||null;
    var xIdx=x?reportsChrono.indexOf(x):-1;
    var prevX=xIdx>0?reportsChrono[xIdx-1]:null;
    var baseX=reportsChrono.length?reportsChrono[0]:null;
    var p=extractSeoPillars(x),pp=extractSeoPillars(prevX),bp=extractSeoPillars(baseX);
    var adv=p.advanced_seo,geo=p.geo,aeo=p.aeo,loc=p.local_seo;

    var curPlan=(state.seoPlans||[]).find(function(pl){return pl.report_month===seoSelectedMonth})||(state.seoPlans||[])[0]||null;
    var durationLabel=(curPlan&&curPlan.program_duration_label)||'Abonnement continu (mois par mois)';

    var publishedTasks=(state.seoTasks||[]).filter(function(t){
      return t.report_month===seoSelectedMonth&&(!t.publication_status||t.publication_status==='published');
    });
    var totalTasks=publishedTasks.length;
    var pendingCount=publishedTasks.filter(function(t){return t.status==='pending'}).length;
    var inProgCount=publishedTasks.filter(function(t){return t.status==='in_progress'}).length;
    var completedCount=publishedTasks.filter(function(t){return t.status==='completed'}).length;
    var pctOverall=totalTasks?Math.round((completedCount/totalTasks)*100):0;

    var pillarDefs=[
      ['advanced_seo','Advanced SEO'],
      ['geo','GEO (IA)'],
      ['aeo','AEO'],
      ['local_seo','Local SEO']
    ];
    var pillarName=function(k){var f=pillarDefs.find(function(d){return d[0]===k});return f?f[1]:k};

    var monthBar='<div class="seo-plan-bar"><div class="seo-plan-meta">'+
      '<span class="seo-pill">Durée : '+esc(durationLabel)+'</span>'+
      (curPlan&&curPlan.baseline_month?'<span class="seo-pill">Baseline : '+esc(String(curPlan.baseline_month).slice(0,7))+'</span>':'')+
      (curPlan&&curPlan.monthly_objective?'<span><strong>Objectif du mois :</strong> '+esc(curPlan.monthly_objective)+'</span>':'<span>Un accompagnement continu pour booster votre visibilité sur 4 piliers.</span>')+
      '</div><label style="display:flex;align-items:center;gap:8px;font-size:12.5px;font-weight:700">Mois :<select data-seo-month aria-label="Choisir le mois" style="min-height:36px;padding:0 10px;border:1px solid #d5d7de;border-radius:9px;background:#fff">'+
      allMonths.map(function(m){return'<option value="'+esc(m)+'"'+(m===seoSelectedMonth?' selected':'')+'>'+esc(m.slice(0,7))+(m===nowMonth?' (Ce mois)':'')+'</option>'}).join('')+
      '</select></label></div>';

    var tabsHtml='<div class="cr-main-tabs" role="tablist" aria-label="Visibilité & SEO" style="margin:0 0 14px">'+
      pillarDefs.map(function(pm){
        return'<button type="button" role="tab" data-seo-tab="'+pm[0]+'" aria-selected="'+(seoActiveTab===pm[0])+'">'+pm[1]+'</button>';
      }).join('')+
      '<button type="button" role="tab" data-seo-tab="tasks" aria-selected="'+(seoActiveTab==='tasks')+'">Suivi des tâches'+(totalTasks?' ('+completedCount+'/'+totalTasks+')':'')+'</button>'+
    '</div>';

    var bodyHtml='',chartActive=false;
    if(seoActiveTab==='tasks'){
      var seoCreditSum=creditSummary(),seoCreditReqs=(state.creditRequests||[]).filter(function(r){return r.category==='seo_geo'||/visibilit|seo|geo|aeo|local/i.test(String(r.title||''))});
      var seoCreditBoxHtml=featureEnabled('credits')&&!state.staffMembership?(
        '<section class="panel" style="margin-top:14px"><div class="panel-head"><div><h2>Demande spécifique · Crédits Stamup</h2><p>Besoin d’une optimisation ciblée en plus du suivi mensuel (mot-clé, fiche Google, page locale) ? Utilisez <strong>1 crédit</strong> ('+fmt(seoCreditSum.remaining)+' disponible'+(seoCreditSum.remaining>1?'s':'')+').</p></div>'+
        '<div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="lp-primary" data-seo-credit-ask>Demander une action spécifique (1 crédit)</button><a class="small-btn" href="#credits" data-go-seo-credits>Mes crédits →</a></div></div>'+
        (seoCreditReqs.length?'<ul class="seo-task-simple-list" style="margin-top:10px">'+seoCreditReqs.slice(0,4).map(function(cr){
          var parsedCr=splitCreditAttachments(cr.description||'');
          return'<li class="seo-task-row">'+
            '<div class="seo-task-row-main"><span class="seo-pill">'+esc(date(cr.created_at))+'</span><div><strong>'+esc(cr.title||'Demande Visibilité & SEO')+'</strong>'+(parsedCr.text?'<small class="seo-task-row-res" style="color:var(--muted)">'+esc(parsedCr.text.slice(0,140))+(parsedCr.text.length>140?'…':'')+'</small>':'')+(cr.admin_reply?'<small class="seo-task-row-res">Réponse Stamup : '+esc(cr.admin_reply.slice(0,140))+(cr.admin_reply.length>140?'…':'')+'</small>':'')+'</div></div>'+
            '<span class="badge '+esc(cr.status||'pending')+'">'+esc(CREDIT_STATUSES[cr.status]||cr.status||'En attente')+'</span>'+
          '</li>';
        }).join('')+'</ul>':'')+
        '</section>'
      ):'';
      if(!totalTasks){
        bodyHtml='<section class="panel"><div class="panel-head"><div><h2>Suivi des tâches · '+esc(seoSelectedMonth.slice(0,7))+'</h2><p>Plan d’action mensuel (lecture seule).</p></div></div>'+
          '<div class="empty-state" style="padding:28px">'+"Votre plan d'action pour ce mois est en cours de préparation par notre équipe Stamup."+'</div></section>'+seoCreditBoxHtml;
      }else{
        var shownTasks=publishedTasks.filter(function(t){
          if(seoTaskPillarFilter&&t.pillar!==seoTaskPillarFilter)return false;
          if(seoTaskStatusFilter&&t.status!==seoTaskStatusFilter)return false;
          return true;
        });
        var stLabel=function(v){return({pending:'En attente',in_progress:'En cours',completed:'Terminée'}[v]||v||'En attente')};
        bodyHtml='<section class="stats-grid" style="grid-template-columns:repeat(auto-fit,minmax(160px,1fr))">'+
          stat('Total du mois',totalTasks,'Tâches publiées')+
          stat('En attente',pendingCount,'Planifiées')+
          stat('En cours',inProgCount,'En production')+
          stat('Terminées',completedCount,'Validées ce mois')+
          stat('Avancement global',pctOverall+' %','Réalisation du mois')+
        '</section>'+
        '<div class="seo-progress-grid">'+pillarDefs.map(function(pm){
          var list=publishedTasks.filter(function(t){return t.pillar===pm[0]});
          var cDone=list.filter(function(t){return t.status==='completed'}).length;
          var pct=list.length?Math.round((cDone/list.length)*100):0;
          return'<div class="seo-progress-card"><div class="seo-progress-card-top"><span>'+pm[1]+'</span><b>'+cDone+' / '+list.length+'</b></div><div class="seo-progress-track"><i style="width:'+pct+'%"></i></div><small>'+pct+' % terminées</small></div>';
        }).join('')+'</div>'+
        '<section class="panel" style="margin-top:14px"><div class="panel-head"><div><h2>Tâches du mois ('+esc(seoSelectedMonth.slice(0,7))+')</h2><p>Vue synthétique : tâche et statut de progression (lecture seule).</p></div>'+
        '<div style="display:flex;gap:8px;flex-wrap:wrap">'+
          '<select data-client-task-pillar aria-label="Filtrer par pilier" style="min-height:34px;padding:0 10px;border:1px solid #d5d7de;border-radius:8px;background:#fff"><option value="">Tous les piliers</option>'+pillarDefs.map(function(d){return'<option value="'+d[0]+'"'+(seoTaskPillarFilter===d[0]?' selected':'')+'>'+d[1]+'</option>'}).join('')+'</select>'+
          '<select data-client-task-status aria-label="Filtrer par statut" style="min-height:34px;padding:0 10px;border:1px solid #d5d7de;border-radius:8px;background:#fff"><option value="">Tous les statuts</option>'+[['pending','En attente'],['in_progress','En cours'],['completed','Terminée']].map(function(s){return'<option value="'+s[0]+'"'+(seoTaskStatusFilter===s[0]?' selected':'')+'>'+s[1]+'</option>'}).join('')+'</select>'+
        '</div></div>'+
        '<ul class="seo-task-simple-list">'+(shownTasks.length?shownTasks.map(function(t){
          return'<li class="seo-task-row'+(t.status==='completed'?' is-completed':'')+'">'+
            '<div class="seo-task-row-main"><span class="seo-pill">'+esc(pillarName(t.pillar))+'</span><div><strong>'+esc(t.title)+'</strong>'+(t.achieved_result?'<small class="seo-task-row-res">✓ '+esc(t.achieved_result)+'</small>':'')+'</div></div>'+
            '<span class="badge '+esc(t.status||'pending')+'">'+esc(stLabel(t.status))+'</span>'+
          '</li>';
        }).join(''):'<li class="empty-state" style="padding:18px">Aucune tâche pour ces filtres.</li>')+'</ul></section>'+seoCreditBoxHtml;
      }
    }else if(seoActiveTab==='local_seo'){
      var locHtml='';
      if(x){
        chartActive=true;
        locHtml='<section class="stats-grid">'+
          stat('SEO local',loc.status||x.local_seo_status||'—','Visibilité zone')+
          stat('Google Business Profile',x.google_business_status||'—','Fiche établissement')+
          stat('Position Pack Local',loc.pack_rank||'—',(pp.local_seo.pack_rank?'Préc. : '+pp.local_seo.pack_rank:'Top 3 Google Maps'))+
          stat('Appels &amp; itinéraires Maps',loc.map_actions||'0',(pp.local_seo.map_actions?'Préc. : '+pp.local_seo.map_actions:'Actions locales ce mois'))+
        '</section>'+
        seoHistoryChart(reportsChrono,[['map_actions','Actions Google Maps','action locale',function(r){return parseFloat(String(extractSeoPillars(r).local_seo.map_actions||0).replace(/[^\d.-]/g,''))||0}]],seoChartMetric||'map_actions')+
        '<section class="ws-two" style="margin-top:14px"><article class="panel"><div class="panel-head"><div><h2>Local SEO &amp; annuaires (NAP)</h2><p>Google Maps, Apple Plans &amp; annuaires</p></div></div>'+seoPairList(loc.citations,'Aucun annuaire local listé ce mois-ci.','directory','status')+'</article>'+
        '<article class="panel"><div class="panel-head"><div><h2>Analyse Local SEO</h2></div></div>'+(loc.notes?'<p>'+esc(loc.notes)+'</p>':'<p class="ws-muted">Suivi de votre présence locale Google Maps.</p>')+seoDelta(loc.map_actions,pp.local_seo.map_actions,'actions Maps vs mois préc.')+'</article></section>';
      }
      // Real Google Business Profile integration (live Views, Calls, Website clicks, Directions).
      bodyHtml='<div data-local-google-data style="margin-bottom:14px"></div><div data-local-google-connect style="margin-bottom:14px"></div>'+locHtml;
    }else if(!x){
      var tplInfo={
        advanced_seo:['Advanced SEO','Suivi des mots-clés Google (Top 3 / Top 10), impressions, clics organiques et score technique de votre site.'],
        geo:['GEO · Generative Engine Optimization','Suivi des citations et recommandations de votre commerce dans ChatGPT, Gemini, Perplexity et Google AI Overviews.'],
        aeo:['AEO · Answer Engine Optimization','Extraits optimisés (Featured Snippets), questions Google (PAA), recherche vocale et données structurées Schema / JSON-LD.']
      }[seoActiveTab];
      bodyHtml='<section class="panel"><div class="panel-head"><div><h2>'+tplInfo[0]+' · '+esc(seoSelectedMonth.slice(0,7))+'</h2><p>'+tplInfo[1]+'</p></div></div><div class="empty-state" style="padding:24px">Aucune donnée de performance enregistrée pour <strong>'+esc(tplInfo[0])+'</strong> sur ce mois. Consultez l’onglet <strong>Suivi des tâches</strong> ou sélectionnez un autre mois.</div></section>';
    }else if(seoActiveTab==='advanced_seo'){
      chartActive=true;
      var kws=adv.keywords&&adv.keywords.length?adv.keywords:(Array.isArray(x.keywords)?x.keywords:[]);
      var advTop10=adv.top10!==''&&adv.top10!=null?adv.top10:kws.filter(function(k){var r=Number(k.current_rank!=null?k.current_rank:k.position);return!isNaN(r)&&r>0&&r<=10}).length;
      bodyHtml='<section class="stats-grid">'+
        stat('Impressions recherche',x.impressions,(prevX?'Préc. : '+fmt(prevX.impressions)+' · ':'')+(baseX?'Base : '+fmt(baseX.impressions):'Dernier rapport'))+
        stat('Clics recherche',x.clicks,(prevX?'Préc. : '+fmt(prevX.clicks)+' · ':'')+(baseX?'Base : '+fmt(baseX.clicks):'Depuis Google'))+
        stat('Score technique',adv.tech_score||'—',(pp.advanced_seo.tech_score?'Préc. : '+pp.advanced_seo.tech_score:'Santé & performance'))+
        stat('Mots-clés Top 10',advTop10,'Positionnés en 1ʳᵉ page')+
      '</section>'+
      '<div style="margin-top:14px">'+seoHistoryChart(reportsChrono,[['clicks','Clics recherche','clic',function(r){return r.clicks||0}],['impressions','Impressions','impression',function(r){return r.impressions||0}]],seoChartMetric||'clicks')+'</div>'+
      '<section class="ws-two" style="margin-top:14px"><article class="panel"><div class="panel-head"><div><h2>Mots-clés suivis (Advanced SEO)</h2><p>Rang actuel vs précédent</p></div></div>'+kwList(kws)+'</article>'+
      '<article class="panel"><div class="panel-head"><div><h2>Analyse Advanced SEO &amp; objectifs</h2></div></div>'+(adv.notes?'<p>'+esc(adv.notes)+'</p>':'')+(x.visibility_summary?'<h3>Vue d’ensemble</h3><p>'+esc(x.visibility_summary)+'</p>':'<p class="ws-muted">Suivi continu des positions et de la performance organique.</p>')+'</article></section>';
    }else if(seoActiveTab==='geo'){
      chartActive=true;
      bodyHtml='<section class="stats-grid">'+
        stat('Citations IA',geo.citations||'0',(pp.geo.citations?'Préc. : '+pp.geo.citations+' · ':'')+(bp.geo.citations?'Base : '+bp.geo.citations:'ChatGPT, Gemini, Perplexity'))+
        stat('Score visibilité IA',geo.score||'—',(pp.geo.score?'Préc. : '+pp.geo.score:'Part de recommandation'))+
        stat('Prompts suivis',geo.prompts_count||(geo.queries?geo.queries.length:0),'Requêtes locales testées')+
        stat('Statut GEO',geo.status||'—','Tendance mensuelle')+
      '</section>'+
      '<div style="margin-top:14px">'+seoHistoryChart(reportsChrono,[['citations','Citations IA','citation IA',function(r){return parseFloat(String(extractSeoPillars(r).geo.citations||0).replace(/[^\d.-]/g,''))||0}]],seoChartMetric||'citations')+'</div>'+
      '<section class="ws-two" style="margin-top:14px"><article class="panel"><div class="panel-head"><div><h2>Visibilité dans les moteurs IA (GEO)</h2><p>Requêtes où votre commerce est cité</p></div></div>'+seoPairList(geo.queries,'Aucune requête IA enregistrée ce mois-ci.','prompt','result')+'</article>'+
      '<article class="panel"><div class="panel-head"><div><h2>Analyse GEO &amp; recommandations</h2></div></div>'+(geo.notes?'<p>'+esc(geo.notes)+'</p>':'<p class="ws-muted">Suivi de votre présence dans les réponses génératives.</p>')+seoDelta(geo.citations,pp.geo.citations,'citations vs mois préc.')+'</article></section>';
    }else{
      chartActive=true;
      bodyHtml='<section class="stats-grid">'+
        stat('Extraits gagnés',aeo.snippets||'0',(pp.aeo.snippets?'Préc. : '+pp.aeo.snippets+' · ':'')+(bp.aeo.snippets?'Base : '+bp.aeo.snippets:'Featured Snippets'))+
        stat('Questions (PAA)',aeo.questions_count||(aeo.questions?aeo.questions.length:0),'Réponses ciblées')+
        stat('Schema / JSON-LD',aeo.schema_status||'—','Données structurées')+
        stat('Statut AEO',aeo.status||'—','État actuel')+
      '</section>'+
      '<div style="margin-top:14px">'+seoHistoryChart(reportsChrono,[['snippets','Extraits gagnés (AEO)','extrait',function(r){return parseFloat(String(extractSeoPillars(r).aeo.snippets||0).replace(/[^\d.-]/g,''))||0}]],seoChartMetric||'snippets')+'</div>'+
      '<section class="ws-two" style="margin-top:14px"><article class="panel"><div class="panel-head"><div><h2>Questions &amp; réponses directes (AEO)</h2><p>Google PAA &amp; recherche vocale</p></div></div>'+seoPairList(aeo.questions,'Aucune question AEO suivie pour le moment.','question','answer_status')+'</article>'+
      '<article class="panel"><div class="panel-head"><div><h2>Analyse AEO</h2></div></div>'+(aeo.notes?'<p>'+esc(aeo.notes)+'</p>':'<p class="ws-muted">Suivi des réponses directes et données structurées.</p>')+seoDelta(aeo.snippets,pp.aeo.snippets,'extraits vs mois préc.')+'</article></section>';
    }
    var summaryHtml=seoActiveTab!=='tasks'&&x&&(x.recommendations||x.monthly_report)?'<section class="panel" style="margin-top:16px"><div class="panel-head"><div><h2>Rapport mensuel &amp; prochaines priorités</h2><p>'+esc(x.report_month||'')+'</p></div></div>'+(x.recommendations?'<h3>Actions recommandées</h3><p>'+esc(x.recommendations)+'</p>':'')+(x.monthly_report?'<h3>Synthèse du mois</h3><p>'+esc(x.monthly_report)+'</p>':'')+'</section>':'';

    content.innerHTML=head('','Visibilité & SEO','Un seul service pour booster votre visibilité : Advanced SEO, GEO (IA), AEO, Local SEO et suivi mensuel des tâches.')+monthBar+tabsHtml+bodyHtml+summaryHtml;
    if(chartActive)enhanceChart(content.querySelector('.ov-chart-panel[data-chart]'),'seo-'+seoActiveTab+'-'+(seoChartMetric||'m')+'-'+seoChartYear,'Ce mois-ci');
    if(seoActiveTab==='local_seo'&&window.StamupGoogle&&state.session){
      window.StamupGoogle.mount(content.querySelector('[data-local-google-connect]'),{db:db,data:content.querySelector('[data-local-google-data]'),chart:enhanceChart,growth:growthBadge,adminView:adminView,clientId:state.session.user.id,statsOnly:true});
    }
    content.querySelectorAll('[data-seo-tab]').forEach(function(btn){
      btn.onclick=function(){seoActiveTab=btn.dataset.seoTab;seoChartMetric='';seoGeo()};
    });
    content.querySelectorAll('[data-seo-metric]').forEach(function(btn){
      btn.onclick=function(){seoChartMetric=btn.dataset.seoMetric;seoGeo()};
    });
    content.querySelectorAll('[data-seo-year]').forEach(function(btn){
      btn.onclick=function(){seoChartYear=(seoChartYear||new Date().getFullYear())+Number(btn.dataset.seoYear);seoGeo()};
    });
    content.querySelectorAll('[data-seo-bar-month].is-drill').forEach(function(btn){
      btn.onclick=function(){seoSelectedMonth=btn.dataset.seoBarMonth;seoGeo()};
    });
    var moSel=content.querySelector('[data-seo-month]');
    if(moSel)moSel.onchange=function(){seoSelectedMonth=this.value;seoChartYear=Number(this.value.slice(0,4))||seoChartYear;seoGeo()};
    var tpSel=content.querySelector('[data-client-task-pillar]');
    if(tpSel)tpSel.onchange=function(){seoTaskPillarFilter=this.value;seoGeo()};
    var tsSel=content.querySelector('[data-client-task-status]');
    if(tsSel)tsSel.onchange=function(){seoTaskStatusFilter=this.value;seoGeo()};
    var seoAskBtn=content.querySelector('[data-seo-credit-ask]');
    if(seoAskBtn)seoAskBtn.onclick=function(){
      openCreditConfirmModal({
        title:'Demande spécifique · Visibilité & SEO ('+seoSelectedMonth.slice(0,7)+')',
        category:'seo_update',
        description:'',
        onDone:function(){toast('Demande envoyée à l’équipe Stamup');seoGeo()}
      });
    };
    var goSeoCr=content.querySelector('[data-go-seo-credits]');
    if(goSeoCr)goSeoCr.onclick=function(){creditsTab='list';creditsFilter='all'};
  }
  function taskList(value){var list=Array.isArray(value)?value:[];return list.length?'<ul class="ws-tasks">'+list.map(function(x){return'<li><span class="badge '+esc(x.status||'todo')+'">'+esc(({todo:'À faire',in_progress:'En cours',completed:'Terminée'}[x.status]||x.status||'À faire'))+'</span><p>'+esc(x.title||x.name||'Action')+'</p></li>'}).join('')+'</ul>':'<p class="ws-muted">Aucune action en attente.</p>'}
  var smTab='stats',smPlatform='all',smMonth='',smChartMetric='reach',smChartYear=0;
  var SM_PLATFORMS=[['all','Tous réseaux'],['instagram','Instagram'],['facebook','Facebook'],['tiktok','TikTok'],['linkedin','LinkedIn'],['google_business','Google Business']];
  function extractSocialPlatforms(row){
    var raw=Array.isArray(row&&row.recent_content)?row.recent_content:[],platforms={},visible=[];
    raw.forEach(function(item){
      if(item&&item.type==='__platforms_v1'&&item.platforms)platforms=item.platforms;
      else if(item)visible.push(item);
    });
    return{platforms:platforms,visibleRecent:visible};
  }
  function socialPlatformMetrics(row,platKey){
    if(!row)return{followers:0,reach:0,impressions:0,engagement:0,posts_published:0,notes:''};
    if(!platKey||platKey==='all'){
      return{followers:Number(row.followers)||0,reach:Number(row.reach)||0,impressions:Number(row.impressions)||0,engagement:Number(row.engagement)||0,posts_published:Number(row.posts_published)||0,notes:row.summary||''};
    }
    var p=extractSocialPlatforms(row).platforms[platKey]||{};
    return{followers:Number(p.followers)||0,reach:Number(p.reach)||0,impressions:Number(p.impressions)||0,engagement:Number(p.engagement)||0,posts_published:Number(p.posts_published)||0,notes:p.notes||''};
  }
  function parseSupportMediaLines(lines){
    var note=[],files=[];
    (lines||[]).forEach(function(ln){
      var mm=/^Media:\s*(.+?)\s*\|\s*(image|video|other)\s*\|\s*(https?:\/\/\S+)\s*$/i.exec(String(ln||'').trim());
      if(mm)files.push({name:mm[1],kind:mm[2].toLowerCase(),url:mm[3]});
      else if(String(ln||'').trim())note.push(ln);
    });
    return{note:note.join('\n').trim(),files:files};
  }
  async function uploadClientMediaFiles(files,folder){
    var cid=(state.staffMembership?state.staffMembership.owner_client_id:state.session.user.id),lines=[];
    for(var i=0;i<files.length;i++){
      if(!/^(image\/(jpeg|png|webp|gif)|video\/(mp4|webm|quicktime))$/.test(files[i].type))throw new Error('Format non accepté : '+files[i].name);
      if(files[i].size>50*1024*1024)throw new Error('Fichier > 50 Mo : '+files[i].name);
    }
    for(var j=0;j<files.length;j++){
      var f=files[j],safe=String(f.name||'media').replace(/[^a-zA-Z0-9._-]+/g,'-').slice(-60);
      var path=cid+'/'+folder+'/'+Date.now()+'-'+j+'-'+safe;
      var up=await db.storage.from('butcher-media').upload(path,f,{contentType:f.type||'application/octet-stream',cacheControl:'31536000',upsert:false});
      if(up.error)throw up.error;
      var pubUrl=db.storage.from('butcher-media').getPublicUrl(path).data.publicUrl;
      lines.push('Media: '+f.name+' | '+(f.type.indexOf('video/')===0?'video':'image')+' | '+pubUrl);
    }
    return lines;
  }
  function parseSocialIdeas(){
    var ideas=[],replies=[];
    (state.chatMessages||[]).forEach(function(m){
      var b=String(m.body||'');
      if(b.indexOf('[SOCIAL_IDEA]')===0){
        var lines=b.slice(13).split('\n'),headLine=String(lines[0]||'').trim(),parts=headLine.split('|');
        var parsed=parseSupportMediaLines(lines.slice(1));
        ideas.push({id:m.id,created_at:m.created_at,title:(parts[0]||'Idée Social Media').trim(),network:(parts[1]||'Instagram').trim(),note:parsed.note,files:parsed.files});
      }else if(b.indexOf('[SOCIAL_IDEA_REPLY]')===0){
        replies.push({id:m.id,sender_role:m.sender_role,created_at:m.created_at,text:b.slice(19).trim()});
      }
    });
    return{ideas:ideas.reverse(),replies:replies};
  }
  function socialMedia(){
    if(['stats','analytics','ideas'].indexOf(smTab)<0)smTab='stats';
    var socialChrono=(state.social||[]).slice().sort(function(a,b){return String(a.report_month||'').localeCompare(String(b.report_month||''))});
    var monthsList=socialChrono.map(function(r){return r.report_month}).filter(Boolean).reverse();
    if(!smMonth||monthsList.indexOf(smMonth)<0)smMonth=monthsList[0]||'';
    if(!smChartYear)smChartYear=(smMonth?Number(smMonth.slice(0,4)):0)||new Date().getFullYear();
    var x=socialChrono.find(function(r){return r.report_month===smMonth})||state.social[0]||null;
    var xIdx=x?socialChrono.indexOf(x):-1;
    var prevX=xIdx>0?socialChrono[xIdx-1]:null;

    var upcoming=state.calendar.filter(function(i){return ['approved','scheduled'].indexOf(i.status)>-1});
    var visRecent=extractSocialPlatforms(x).visibleRecent;
    var recentHtml=visRecent.length?'<ul class="ws-list">'+visRecent.map(function(c){return'<li><span><strong>'+esc(c.title||c.name||'Publication')+'</strong><br><small class="ws-muted">'+esc(c.platform||'')+'</small></span><b>'+esc(c.metric||c.engagement||'—')+'</b></li>'}).join('')+'</ul>':'<p class="ws-muted">Aucun contenu récent enregistré.</p>';
    var smData=parseSocialIdeas();

    var tabsHtml='<div class="cr-main-tabs" role="tablist" aria-label="Social Media" style="margin:0 0 14px">'+
      '<button type="button" role="tab" data-sm-tab="stats" aria-selected="'+(smTab==='stats')+'">Performances &amp; Résultats</button>'+
      '<button type="button" role="tab" data-sm-tab="analytics" aria-selected="'+(smTab==='analytics')+'">Social Media Analytics</button>'+
      '<button type="button" role="tab" data-sm-tab="ideas" aria-selected="'+(smTab==='ideas')+'">Idées &amp; Médias ('+smData.ideas.length+')</button>'+
    '</div>';

    var statsHtml=x?'<section class="stats-grid">'+stat('Abonnés',x.followers,'Tous réseaux')+stat('Portée',x.reach,'Comptes touchés')+stat('Impressions',x.impressions,'Affichages')+stat('Engagement',x.engagement+' %','Interactions')+stat('Posts publiés',x.posts_published,'Ce mois')+stat('À venir',upcoming.length,'Contenus programmés')+'</section><section class="ws-two"><article class="panel"><div class="panel-head"><div><h2>Canaux connectés</h2></div></div><div class="ws-chips">'+(x.connected_channels||[]).map(function(c){return'<span>'+esc(c)+'</span>'}).join('')+'</div><h3>Contenus récents</h3>'+recentHtml+'</article><article class="panel"><div class="panel-head"><div><h2>Résumé mensuel</h2><p>'+esc(x.report_month)+'</p></div></div><p>'+esc(x.summary||'Rapport en préparation.')+'</p>'+(upcoming.length?'<h3>Prochaines publications</h3><ul class="ws-list">'+upcoming.slice(0,5).map(function(u){return'<li><span>'+esc(u.title)+'</span><small class="ws-muted">'+date(u.scheduled_at)+'</small></li>'}).join('')+'</ul>':'')+'</article></section>'
      :'<div class="panel empty-state"><p style="margin:0 0 12px">Votre premier rapport Social Media est en préparation.</p><button type="button" class="lp-primary" data-sm-go-ideas>Envoyer une idée ou des photos/vidéos →</button></div>';

    var platTabsHtml='<div class="cr-main-tabs" role="tablist" aria-label="Plateformes Social Media" style="margin:0 0 14px">'+
      SM_PLATFORMS.map(function(p){
        return'<button type="button" role="tab" data-sm-platform="'+p[0]+'" aria-selected="'+(smPlatform===p[0])+'">'+p[1]+'</button>';
      }).join('')+
    '</div>';
    var monthPicker=monthsList.length?'<label style="display:flex;align-items:center;gap:8px;font-size:12.5px;font-weight:700">Mois :<select data-sm-month aria-label="Mois Social Media" style="min-height:36px;padding:0 10px;border:1px solid #d5d7de;border-radius:9px;background:#fff">'+monthsList.map(function(m){return'<option value="'+esc(m)+'"'+(m===smMonth?' selected':'')+'>'+esc(m.slice(0,7))+'</option>'}).join('')+'</select></label>':'';
    var curPm=socialPlatformMetrics(x,smPlatform),prevPm=socialPlatformMetrics(prevX,smPlatform);
    var activePlatLabel=(SM_PLATFORMS.find(function(p){return p[0]===smPlatform})||['all','Tous réseaux'])[1];
    var smChartSeries=[
      ['reach','Portée','compte touché',function(r){return socialPlatformMetrics(r,smPlatform).reach}],
      ['impressions','Impressions','impression',function(r){return socialPlatformMetrics(r,smPlatform).impressions}],
      ['followers','Abonnés','abonné',function(r){return socialPlatformMetrics(r,smPlatform).followers}],
      ['posts_published','Publications','publication',function(r){return socialPlatformMetrics(r,smPlatform).posts_published}]
    ];
    var analyticsHtml='<section class="panel" style="margin-bottom:14px"><div class="panel-head" style="margin-bottom:10px"><div><h2>Social Media Analytics · '+esc(activePlatLabel)+'</h2><p>Suivez l’évolution mensuelle par réseau social (même modèle que votre tableau Analytics).</p></div>'+monthPicker+'</div>'+platTabsHtml+'</section>'+
      (x?'<section class="stats-grid">'+
        stat('Abonnés',curPm.followers,(prevX?'Préc. : '+fmt(prevPm.followers):activePlatLabel))+
        stat('Portée',curPm.reach,(prevX?'Préc. : '+fmt(prevPm.reach):'Comptes touchés'))+
        stat('Impressions',curPm.impressions,(prevX?'Préc. : '+fmt(prevPm.impressions):'Affichages'))+
        stat('Engagement',String(curPm.engagement).replace('.',',')+' %',(prevX?'Préc. : '+String(prevPm.engagement).replace('.',',')+' %':'Interactions'))+
        stat('Posts publiés',curPm.posts_published,(prevX?'Préc. : '+fmt(prevPm.posts_published):'Ce mois'))+
      '</section>'+
      '<div style="margin-top:14px">'+buildMonthlyChartPanel({reportsChrono:socialChrono,seriesList:smChartSeries,activeKey:smChartMetric,year:smChartYear,metricAttr:'data-sm-metric',yearAttr:'data-sm-year',barAttr:'data-sm-bar-month'})+'</div>'+
      (curPm.notes?'<section class="panel" style="margin-top:14px"><div class="panel-head"><div><h2>Analyse · '+esc(activePlatLabel)+'</h2><p>'+esc(smMonth.slice(0,7))+'</p></div></div><p style="margin:0">'+esc(curPm.notes).replace(/\n/g,'<br>')+'</p></section>':'')
      :'<div class="panel empty-state">Aucune donnée Social Media Analytics enregistrée pour ce réseau pour le moment.</div>');

    var ideasListHtml=smData.ideas.length?smData.ideas.map(function(it){
      var thumbs=it.files.length?'<div class="cal-gallery" style="margin-top:8px">'+it.files.map(function(f){
        var isV=f.kind==='video'||/\.(mp4|webm|mov)(\?|$)/i.test(f.url);
        return'<article class="cal-media-card"><a class="cal-media-thumb" href="'+esc(f.url)+'" target="_blank" rel="noopener">'+(isV?'<video src="'+esc(f.url)+'" muted playsinline preload="metadata" controls></video>':'<img src="'+esc(f.url)+'" alt="'+esc(f.name)+'" loading="lazy">')+'</a><div class="cal-media-meta"><strong>'+esc(f.name)+'</strong></div></article>';
      }).join('')+'</div>':'';
      return'<article class="ws-task-card"><div class="ws-task-top"><div><strong>'+esc(it.title)+'</strong><small>'+esc(it.network)+' · '+date(it.created_at)+'</small></div><span class="seo-pill">'+it.files.length+' média'+(it.files.length>1?'s':'')+'</span></div>'+(it.note?'<p class="ws-task-desc">'+esc(it.note).replace(/\n/g,'<br>')+'</p>':'')+thumbs+'</article>';
    }).join(''):'<div class="empty-state" style="padding:20px">Aucune idée partagée pour le moment. Envoyez vos premières photos, vidéos ou idées ci-dessus !</div>';

    var repliesHtml=smData.replies.length?'<section class="panel" style="margin-top:14px"><div class="panel-head"><div><h2>Réponses de votre équipe Stamup</h2></div></div><div class="cal-qa-list">'+smData.replies.map(function(rp){
      return'<div class="cal-qa-msg is-admin"><div class="cal-qa-msg-head"><strong>Équipe Stamup</strong><span>'+date(rp.created_at)+'</span></div><div>'+esc(rp.text).replace(/\n/g,'<br>')+'</div></div>';
    }).join('')+'</div></section>':'';

    var ideasHtml='<section class="panel" data-sm-ideas-panel><div class="panel-head"><div><h2>Envoyer une idée, des photos ou des vidéos</h2><p>Partagez vos nouveautés, coulisses, promos ou vidéos brutes : notre équipe Social Media les reçoit instantanément.</p></div></div>'+
      '<form class="cal-dropzone" data-sm-idea-form><div class="form-grid">'+
        '<label class="lp-field"><span>Titre de l’idée *</span><input name="title" required maxlength="140" placeholder="Ex. Nouvelle recette du week-end, coulisses…"></label>'+
        '<label class="lp-field"><span>Réseau principal</span><select name="network"><option value="Instagram">Instagram</option><option value="Facebook">Facebook</option><option value="TikTok">TikTok</option><option value="Google Business">Google Business</option><option value="Tous réseaux">Tous réseaux</option></select></label>'+
        '<label class="lp-field wide"><span>Votre idée / précisions (optionnel)</span><textarea name="note" rows="3" maxlength="2000" placeholder="Texte à mettre en avant, tarif, offre, ambiance souhaitée…"></textarea></label>'+
        '<label class="lp-field wide"><span>Photos ou vidéos (JPG, PNG, WebP, GIF, MP4, WebM, MOV · max 50 Mo)</span><input type="file" name="media" multiple accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime"></label>'+
      '</div><div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap"><button class="lp-primary green" type="submit">Envoyer à l’équipe Stamup</button><small class="ws-muted" data-sm-idea-msg role="status"></small></div></form>'+
    '</section>'+
    '<section class="panel" style="margin-top:14px"><div class="panel-head"><div><h2>Vos idées &amp; médias envoyés ('+smData.ideas.length+')</h2><p>Historique de vos partages pour vos réseaux sociaux.</p></div></div>'+ideasListHtml+'</section>'+repliesHtml;

    content.innerHTML=head('','Social Media','Suivez vos résultats, vos Analytics par plateforme et partagez vos idées, photos et vidéos.')+tabsHtml+
      '<div data-sm-pane="stats"'+(smTab==='stats'?'':' hidden')+'>'+statsHtml+'</div>'+
      '<div data-sm-pane="analytics"'+(smTab==='analytics'?'':' hidden')+'>'+analyticsHtml+'</div>'+
      '<div data-sm-pane="ideas"'+(smTab==='ideas'?'':' hidden')+'>'+ideasHtml+'</div>';

    if(smTab==='analytics'&&x){
      enhanceChart(content.querySelector('[data-sm-pane="analytics"] .ov-chart-panel[data-chart]'),'sm-'+smPlatform+'-'+smChartMetric+'-'+smChartYear,'Ce mois-ci');
    }

    content.querySelectorAll('[data-sm-tab]').forEach(function(b){
      b.onclick=function(){smTab=b.dataset.smTab;socialMedia()};
    });
    content.querySelectorAll('[data-sm-platform]').forEach(function(b){
      b.onclick=function(){smPlatform=b.dataset.smPlatform;socialMedia()};
    });
    content.querySelectorAll('[data-sm-metric]').forEach(function(b){
      b.onclick=function(){smChartMetric=b.dataset.smMetric;socialMedia()};
    });
    content.querySelectorAll('[data-sm-year]').forEach(function(b){
      b.onclick=function(){smChartYear=(smChartYear||new Date().getFullYear())+Number(b.dataset.smYear);socialMedia()};
    });
    content.querySelectorAll('[data-sm-bar-month].is-drill').forEach(function(b){
      b.onclick=function(){smMonth=b.dataset.smBarMonth;socialMedia()};
    });
    var smMonthSel=content.querySelector('[data-sm-month]');
    if(smMonthSel)smMonthSel.onchange=function(){smMonth=this.value;smChartYear=Number(this.value.slice(0,4))||smChartYear;socialMedia()};
    var goIdeas=content.querySelector('[data-sm-go-ideas]');
    if(goIdeas)goIdeas.onclick=function(){smTab='ideas';socialMedia()};

    var ideaForm=content.querySelector('[data-sm-idea-form]'),ideaMsg=content.querySelector('[data-sm-idea-msg]');
    if(ideaForm){
      ideaForm.onsubmit=async function(ev){
        ev.preventDefault();
        var title=String(ideaForm.elements.title.value||'').trim(),network=ideaForm.elements.network.value,note=String(ideaForm.elements.note.value||'').trim();
        var files=Array.from(ideaForm.elements.media.files||[]);
        if(!title){ideaMsg.style.color='#c53939';ideaMsg.textContent='Indiquez un titre pour votre idée.';return}
        var btn=ideaForm.querySelector('[type=submit]');btn.disabled=true;btn.textContent='Envoi…';ideaMsg.style.color='';ideaMsg.textContent=files.length?'Téléversement des médias…':'Envoi de votre idée…';
        try{
          var lines=files.length?await uploadClientMediaFiles(files,'social-ideas'):[];
          var body='[SOCIAL_IDEA] '+title+' | '+network+(note?'\n'+note:'')+(lines.length?'\n'+lines.join('\n'):'');
          var r=await db.rpc('send_support_message',{p_body:body});
          if(r.error)throw r.error;
          smTab='ideas';toast('Idée & médias envoyés à l’équipe Stamup ✓');await load();
        }catch(err){
          btn.disabled=false;btn.textContent='Envoyer à l’équipe Stamup';ideaMsg.style.color='#c53939';ideaMsg.textContent='Erreur : '+(err.message||'Envoi impossible');
        }
      };
    }
  }
  var calendarMode='ig',calendarDate=new Date();
  function extractCalMeta(x){
    var raw=String((x&&x.client_notes)||''),m=/\[\[ig:([^\]]+)\]\]\s*$/.exec(raw),kind='',ratio='auto',clean=raw;
    if(m){
      clean=raw.slice(0,m.index).trim();
      m[1].split('|').forEach(function(part){var kv=part.split('=');if(kv[0]==='kind'&&kv[1])kind=kv[1];if(kv[0]==='ratio'&&kv[1])ratio=kv[1]});
    }
    var files=Array.isArray(x&&x.content_calendar_media)?x.content_calendar_media:[];
    if(!kind)kind=files.length>1?'carousel':((x&&x.content_type)||'post');
    return{kind:kind,ratio:ratio,cleanNotes:clean};
  }
  function calRatioClass(ratio){return({'1:1':'is-ratio-1x1','4:5':'is-ratio-4x5','9:16':'is-ratio-9x16','16:9':'is-ratio-16x9'}[ratio]||'is-ratio-auto')}
  function calKindLabel(kind){return({post:'Post',carousel:'Carrousel',reel:'Reel',story:'Story',video:'Vidéo',article:'Article',other:'Autre'}[kind]||kind||'Post')}
  function resolveCalMediaUrl(m){
    if(!m||!m.storage_path)return Promise.resolve('');
    if(/^https?:\/\//i.test(m.storage_path))return Promise.resolve(m.storage_path);
    return db.storage.from('loyalty-content-media').createSignedUrl(m.storage_path,3600).then(function(r){return(r.data&&r.data.signedUrl)||''});
  }
  function parseCalSupport(){
    var uploads=[],qa=[];
    (state.chatMessages||[]).forEach(function(m){
      var b=String(m.body||'');
      if(b.indexOf('[CAL_MEDIA]')===0){
        var parsed=parseSupportMediaLines(b.slice(11).split('\n'));
        uploads.push({id:m.id,created_at:m.created_at,note:parsed.note,files:parsed.files});
      }else if(b.indexOf('[CAL_ASK]')===0||b.indexOf('[CAL_REPLY]')===0){
        qa.push({id:m.id,sender_role:m.sender_role,created_at:m.created_at,text:b.replace(/^\[CAL_(?:ASK|REPLY)\]\s*/,'')});
      }
    });
    return{uploads:uploads,qa:qa};
  }
  function igAvatarHtml(shopName,logoUrl){
    var init=String(shopName||'S').trim().charAt(0).toUpperCase()||'S';
    return'<div class="ig-avatar"><div class="ig-avatar-inner">'+(logoUrl?'<img src="'+esc(logoUrl)+'" alt="">':esc(init))+'</div></div>';
  }
  function igGridHtml(list,allItems){
    var shopName=(state.profile&&state.profile.business_name)||'Votre commerce',logoUrl=(state.profile&&state.profile.logo_url)||'';
    var handle='@'+shopName.toLowerCase().replace(/[^a-z0-9]+/g,'').slice(0,22);
    var shown=list.length?list:allItems;
    var carouselSvg='<svg viewBox="0 0 24 24" fill="currentColor"><path d="M18 3H8a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3V6a3 3 0 0 0-3-3Zm-14 5H2v10a4 4 0 0 0 4 4h10v-2H6a2 2 0 0 1-2-2V8Z"/></svg>';
    var videoSvg='<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>';
    var tiles=shown.map(function(x){
      var meta=extractCalMeta(x),files=Array.isArray(x.content_calendar_media)?x.content_calendar_media:[];
      var isVid=files.length?(files[0].mime_type||'').indexOf('video/')===0:(meta.kind==='reel'||meta.kind==='video');
      var badgeIcon=meta.kind==='carousel'?carouselSvg:(isVid?videoSvg:'');
      var kindTag=meta.kind==='carousel'?(badgeIcon+'<span>Carrousel · '+files.length+'</span>'):(badgeIcon+'<span>'+esc(calKindLabel(meta.kind))+'</span>');
      return'<button type="button" class="ig-tile" data-content-id="'+esc(x.id)+'" data-cal-tile="'+esc(x.id)+'">'+
        '<div class="ig-tile-media" data-cal-thumb><div class="ig-tile-empty">'+esc(x.title)+'</div></div>'+
        '<div class="ig-tile-top"><span class="ig-kind-pill">'+kindTag+'</span>'+(meta.ratio&&meta.ratio!=='auto'?'<span class="ig-ratio-pill">'+esc(meta.ratio)+'</span>':'')+'</div>'+
        '<div class="ig-tile-foot"><strong>'+esc(x.title)+'</strong><div><small>'+date(x.scheduled_at||x.approval_deadline)+'</small><span class="badge '+esc(x.status)+'">'+statusName(x.status)+'</span></div></div>'+
      '</button>';
    }).join('');
    return'<section class="panel ig-feed-panel"><div class="ig-profile-bar"><div class="ig-profile-id">'+igAvatarHtml(shopName,logoUrl)+'<div><strong>'+esc(shopName)+'</strong><small>'+esc(handle)+' · Aperçu Instagram du planning</small></div></div>'+
      '<div class="ig-profile-stats"><span><b>'+shown.length+'</b>publications</span><span><b>'+allItems.filter(function(i){return i.status==='ready_for_review'}).length+'</b>à valider</span><span><b>'+allItems.filter(function(i){return i.status==='approved'}).length+'</b>approuvées</span></div></div>'+
      (tiles?'<div class="ig-feed-grid">'+tiles+'</div>':'<div class="empty-state">Aucune publication planifiée pour le moment. Vous pouvez partager vos photos/vidéos ci-dessous !</div>')+'</section>';
  }
  function contentCalendar(){
    var platform=sessionStorage.getItem('sb-cal-platform')||'',status=sessionStorage.getItem('sb-cal-status')||'',items=state.calendar.filter(function(x){return(!platform||x.platform===platform)&&(!status||x.status===status)}),month=calendarDate.getMonth(),year=calendarDate.getFullYear(),monthItems=items.filter(function(x){var d=new Date(x.scheduled_at||x.approval_deadline||x.created_at);return d.getMonth()===month&&d.getFullYear()===year});
    var controls='<div class="ws-cal-controls"><button class="small-btn" data-prev aria-label="Mois précédent">‹</button><button class="small-btn" data-today>Aujourd’hui</button><button class="small-btn" data-next aria-label="Mois suivant">›</button><strong>'+new Intl.DateTimeFormat('fr-FR',{month:'long',year:'numeric'}).format(calendarDate)+'</strong><select data-platform><option value="">Toutes les plateformes</option>'+['instagram','facebook','linkedin','tiktok','google_business','other'].map(function(x){return'<option value="'+x+'"'+(platform===x?' selected':'')+'>'+platformName(x)+'</option>'}).join('')+'</select><select data-status><option value="">Tous les statuts</option>'+['ready_for_review','changes_requested','approved','rejected','scheduled','published'].map(function(x){return'<option value="'+x+'"'+(status===x?' selected':'')+'>'+statusName(x)+'</option>'}).join('')+'</select><button class="small-btn" data-mode="ig" aria-pressed="'+(calendarMode==='ig')+'">Feed Instagram</button><button class="small-btn" data-mode="month" aria-pressed="'+(calendarMode==='month')+'">Calendrier</button><button class="small-btn" data-mode="list" aria-pressed="'+(calendarMode==='list')+'">Liste</button></div>';
    var mainView=calendarMode==='ig'?igGridHtml(monthItems,items):(calendarMode==='month'?calendarGrid(monthItems,year,month):calendarList(items));

    var calSup=parseCalSupport();
    var galleryCards=calSup.uploads.map(function(u){
      return(u.files||[]).map(function(f){
        var isV=f.kind==='video'||/\.(mp4|webm|mov)(\?|$)/i.test(f.url);
        return'<article class="cal-media-card"><a class="cal-media-thumb" href="'+esc(f.url)+'" target="_blank" rel="noopener">'+(isV?'<video src="'+esc(f.url)+'" muted playsinline preload="metadata" controls></video>':'<img src="'+esc(f.url)+'" alt="'+esc(f.name)+'" loading="lazy">')+'</a>'+
          '<div class="cal-media-meta"><strong>'+esc(f.name)+'</strong><small>'+date(u.created_at)+'</small>'+(u.note?'<small style="color:#171717">'+esc(u.note)+'</small>':'')+'</div></article>';
      }).join('');
    }).join('');

    var qaQuick=['Pouvons-nous ajouter une offre cette semaine ?','Je souhaite changer le thème du mois prochain.','Quand prévoir le prochain tournage / shooting ?'];
    var qaHtml=calSup.qa.length?calSup.qa.map(function(q){
      var isAdm=q.sender_role==='admin';
      return'<div class="cal-qa-msg'+(isAdm?' is-admin':'')+'"><div class="cal-qa-msg-head"><strong>'+(isAdm?'Équipe Stamup':'Vous')+'</strong><span>'+date(q.created_at)+'</span></div><div>'+esc(q.text).replace(/\n/g,'<br>')+'</div></div>';
    }).join(''):'<div class="empty-state" style="padding:18px">Aucune question générale envoyée. Écrivez ici pour toute demande qui ne concerne pas la validation d’un post précis.</div>';

    var extraSections='<div class="cal-extra-grid">'+
      '<section class="panel" data-cal-media-section><div class="panel-head"><div><h2>Partager vos photos &amp; vidéos</h2><p>Vous avez des photos de produits, vitrines ou vidéos ? Envoyez-les ici pour les intégrer à vos prochains posts.</p></div></div>'+
        '<form class="cal-dropzone" data-cal-upload-form>'+
          '<label class="lp-field"><span>Images ou vidéos (JPG, PNG, WebP, GIF, MP4, WebM, MOV · max 50 Mo)</span><input type="file" name="media" multiple accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime"></label>'+
          '<label class="lp-field"><span>Note pour l’équipe (optionnel)</span><input name="note" maxlength="300" placeholder="Ex. Nouvelle vitrine du week-end, idée Reel…"></label>'+
          '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap"><button class="lp-primary" type="submit">Envoyer mes médias</button><small class="ws-muted" data-cal-upload-msg role="status"></small></div>'+
        '</form>'+
        (galleryCards?'<h3 style="margin:14px 0 6px;font-size:13.5px">Médias déjà partagés</h3><div class="cal-gallery">'+galleryCards+'</div>':'')+
      '</section>'+
      '<section class="panel" data-cal-ask-section><div class="panel-head"><div><h2>Poser une question générale</h2><p>Une idée, un changement de planning ou une question qui n’est pas liée à l’approbation d’un post.</p></div></div>'+
        '<div class="cal-qa-list" data-cal-qa-list>'+qaHtml+'</div>'+
        '<div class="ws-chips" style="margin-bottom:10px">'+qaQuick.map(function(q,i){return'<button type="button" class="small-btn" data-cal-ask-quick="'+i+'">'+esc(q)+'</button>'}).join('')+'</div>'+
        '<form class="ws-chat-form" data-cal-ask-form><textarea name="body" rows="2" required maxlength="2000" placeholder="Posez votre question générale à l’équipe Stamup…"></textarea><button class="lp-primary" type="submit">Envoyer</button></form>'+
        '<p class="lp-message" data-cal-ask-msg role="status"></p>'+
      '</section>'+
    '</div>';

    var readyCount=state.calendar.filter(function(i){return i.status==='ready_for_review'}).length;
    var latestCalNotif=(state.chatMessages||[]).slice().reverse().find(function(m){return String(m.body||'').indexOf('[CAL_NOTIFY]')===0});
    var readyBanner=readyCount?'<section class="panel cal-review-banner" style="margin-bottom:14px;border-color:#F1CA4B;background:#FFFDF3"><div class="panel-head" style="margin:0"><div><h2>🔔 '+readyCount+' publication'+(readyCount>1?'s':'')+' prête'+(readyCount>1?'s':'')+' à vérifier</h2><p>'+(latestCalNotif?esc(String(latestCalNotif.body||'').slice(12).trim()):'Votre équipe Stamup a préparé des publications à approuver ou commenter.')+'</p></div>'+(status==='ready_for_review'?'':'<button type="button" class="lp-primary" data-cal-filter-ready>Voir à valider ('+readyCount+')</button>')+'</div></section>':'';

    content.innerHTML=head('','Content Calendar','Visualisez votre planning Instagram, validez vos publications (carrousels, vidéos, images) et partagez vos propres médias.')+readyBanner+controls+mainView+extraSections+'<div data-calendar-detail></div>';
    bindCalendarControls();
    var readyBtn=content.querySelector('[data-cal-filter-ready]');
    if(readyBtn)readyBtn.onclick=function(){sessionStorage.setItem('sb-cal-status','ready_for_review');contentCalendar()};
    content.querySelectorAll('[data-content-id]').forEach(function(b){b.onclick=function(){showContent(this.dataset.contentId)}});

    if(calendarMode==='ig'){
      content.querySelectorAll('[data-cal-tile]').forEach(function(tile){
        var it=items.find(function(x){return x.id===tile.dataset.calTile}),firstM=it&&Array.isArray(it.content_calendar_media)&&it.content_calendar_media[0],holder=tile.querySelector('[data-cal-thumb]');
        if(!firstM||!holder)return;
        resolveCalMediaUrl(firstM).then(function(url){
          if(!url||!holder.isConnected)return;
          holder.innerHTML=(firstM.mime_type||'').indexOf('video/')===0?'<video muted playsinline preload="metadata" src="'+esc(url)+'"></video>':'<img src="'+esc(url)+'" alt="'+esc(it.title)+'" loading="lazy">';
        });
      });
    }

    var upForm=content.querySelector('[data-cal-upload-form]'),upMsg=content.querySelector('[data-cal-upload-msg]');
    if(upForm){
      upForm.onsubmit=async function(ev){
        ev.preventDefault();
        var files=Array.from(upForm.elements.media.files||[]),note=upForm.elements.note.value.trim();
        if(!files.length){upMsg.style.color='#c53939';upMsg.textContent='Sélectionnez au moins une image ou vidéo.';return}
        var btn=upForm.querySelector('[type=submit]');btn.disabled=true;btn.textContent='Envoi…';upMsg.style.color='';upMsg.textContent='Téléversement en cours…';
        try{
          var lines=await uploadClientMediaFiles(files,'calendar');
          var payload='[CAL_MEDIA] '+(note||'Médias envoyés pour le calendrier')+'\n'+lines.join('\n');
          var r=await db.rpc('send_support_message',{p_body:payload});
          if(r.error)throw r.error;
          toast('Médias partagés avec votre équipe ✓');
          await load();
        }catch(err){
          btn.disabled=false;btn.textContent='Envoyer mes médias';upMsg.style.color='#c53939';upMsg.textContent='Erreur : '+(err.message||'Envoi impossible');
        }
      };
    }

    var qaForm=content.querySelector('[data-cal-ask-form]'),qaMsg=content.querySelector('[data-cal-ask-msg]');
    if(qaForm){
      var qaTa=qaForm.elements.body;
      content.querySelectorAll('[data-cal-ask-quick]').forEach(function(b){b.onclick=function(){qaTa.value=qaQuick[Number(b.dataset.calAskQuick)];qaTa.focus()}});
      qaForm.onsubmit=async function(ev){
        ev.preventDefault();
        var text=qaTa.value.trim();if(!text)return;
        var btn=qaForm.querySelector('[type=submit]');btn.disabled=true;btn.textContent='…';qaMsg.textContent='';
        var r=await db.rpc('send_support_message',{p_body:'[CAL_ASK] '+text});
        btn.disabled=false;btn.textContent='Envoyer';
        if(r.error){qaMsg.style.color='#c53939';qaMsg.textContent='Erreur : '+r.error.message;return}
        qaTa.value='';toast('Question envoyée à votre équipe ✓');await load();
      };
    }

    var deep=new URLSearchParams((location.hash.split('?')[1]||'')).get('item');if(deep)showContent(deep);
  }
  function platformName(x){return({instagram:'Instagram',facebook:'Facebook',linkedin:'LinkedIn',tiktok:'TikTok',google_business:'Google Business Profile',other:'Autre'}[x]||x)}function statusName(x){return({draft:'Brouillon',ready_for_review:'Prêt pour validation',changes_requested:'Modifications demandées',approved:'Approuvé',rejected:'Refusé',scheduled:'Programmé',published:'Publié'}[x]||x)}
  function calendarList(items){return'<section class="panel ws-calendar-list">'+(items.length?items.map(function(x){var meta=extractCalMeta(x);return'<button type="button" data-content-id="'+esc(x.id)+'"><time>'+date(x.scheduled_at||x.approval_deadline)+'</time><span><b>'+esc(x.title)+'</b><small>'+platformName(x.platform)+' · '+calKindLabel(meta.kind)+(meta.ratio&&meta.ratio!=='auto'?' ('+esc(meta.ratio)+')':'')+' · v'+(x.version_number||1)+'</small></span><em class="badge '+esc(x.status)+'">'+statusName(x.status)+'</em></button>'}).join(''):'<div class="empty-state">Aucun contenu pour ces filtres.</div>')+'</section>'}
  function calendarGrid(items,year,month){var first=new Date(year,month,1),offset=(first.getDay()+6)%7,days=new Date(year,month+1,0).getDate(),cells='';for(var i=0;i<offset;i++)cells+='<div class="is-empty"></div>';for(var day=1;day<=days;day++){var list=items.filter(function(x){return new Date(x.scheduled_at||x.approval_deadline||x.created_at).getDate()===day});cells+='<div><b>'+day+'</b>'+list.map(function(x){return'<button type="button" data-content-id="'+esc(x.id)+'" class="is-'+esc(x.status)+'">'+esc(x.title)+'</button>'}).join('')+'</div>'}return'<section class="panel ws-calendar"><header>'+['Lun','Mar','Mer','Jeu','Ven','Sam','Dim'].map(function(x){return'<span>'+x+'</span>'}).join('')+'</header><div>'+cells+'</div></section>'}
  function bindCalendarControls(){content.querySelector('[data-prev]').onclick=function(){calendarDate=new Date(calendarDate.getFullYear(),calendarDate.getMonth()-1,1);contentCalendar()};content.querySelector('[data-next]').onclick=function(){calendarDate=new Date(calendarDate.getFullYear(),calendarDate.getMonth()+1,1);contentCalendar()};content.querySelector('[data-today]').onclick=function(){calendarDate=new Date();contentCalendar()};content.querySelector('[data-platform]').onchange=function(){sessionStorage.setItem('sb-cal-platform',this.value);contentCalendar()};content.querySelector('[data-status]').onchange=function(){sessionStorage.setItem('sb-cal-status',this.value);contentCalendar()};content.querySelectorAll('[data-mode]').forEach(function(b){b.onclick=function(){calendarMode=this.dataset.mode;contentCalendar()}})}
  async function showContent(id){
    var x=state.calendar.find(function(i){return i.id===id}),slot=content.querySelector('[data-calendar-detail]');if(!x||!slot)return;
    var unread=(state.notifications||[]).filter(function(n){return n.content_id===id&&!n.read_at});
    if(unread.length){db.from('client_notifications').update({read_at:new Date().toISOString()}).in('id',unread.map(function(n){return n.id})).then(function(){unread.forEach(function(n){n.read_at=new Date().toISOString()})})}
    var calMeta=extractCalMeta(x),files=Array.isArray(x.content_calendar_media)?x.content_calendar_media:[];
    var shopName=(state.profile&&state.profile.business_name)||'Votre commerce',logoUrl=(state.profile&&state.profile.logo_url)||'';
    var handle=shopName.toLowerCase().replace(/[^a-z0-9]+/g,'')||'stamup';
    var meta='<div class="ws-meta-row"><span>v'+(x.version_number||1)+'</span><span class="badge '+esc(x.status)+'">'+statusName(x.status)+'</span>'+(x.scheduled_at?'<span>Prévu : '+date(x.scheduled_at)+'</span>':'')+(x.approval_deadline?'<span>Échéance : '+date(x.approval_deadline)+'</span>':'')+'</div>';
    var notesHtml=calMeta.cleanNotes?'<div class="ws-modal-notes"><strong>Note de votre équipe Stamup :</strong><br>'+esc(calMeta.cleanNotes).replace(/\n/g,'<br>')+'</div>':'';
    var feedback=Array.isArray(x.content_calendar_feedback)?x.content_calendar_feedback:[];
    var histHtml=feedback.length?'<div><h3 style="margin:6px 0 8px;font-size:13.5px">Historique des validations</h3><ul class="ws-list">'+feedback.map(function(f){return'<li><span><strong class="badge '+esc(f.decision)+'">'+statusName(f.decision)+'</strong> (v'+f.version_number+') '+esc(f.comment||'')+'</span><small>'+date(f.created_at)+'</small></li>'}).join('')+'</ul></div>':'';
    var actions=x.status==='ready_for_review'?'<form data-decision><textarea name="comment" rows="3" placeholder="Commentaire (optionnel pour approuver, obligatoire pour demander une modification ou refuser)"></textarea><div><button class="lp-primary green" name="decision" value="approved">✓ Approuver</button><button class="lp-secondary" name="decision" value="changes_requested">✎ Demander des modifications</button><button class="small-btn danger" name="decision" value="rejected">Refuser</button></div><p class="lp-message" role="alert"></p></form>':'';

    var heartSvg='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>';
    var commentSvg='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>';
    var shareSvg='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 2 11 13M22 2l-7 20-4-9-9-4 20-7z"/></svg>';
    var saveSvg='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>';

    var igCardHtml='<div class="ig-post-card">'+
      '<div class="ig-post-head">'+igAvatarHtml(shopName,logoUrl)+'<div class="ig-post-author"><strong>'+esc(shopName)+'</strong><small>'+platformName(x.platform)+' · '+calKindLabel(calMeta.kind)+(calMeta.ratio&&calMeta.ratio!=='auto'?' · '+esc(calMeta.ratio):'')+'</small></div></div>'+
      '<div class="ig-stage '+calRatioClass(calMeta.ratio)+'" data-ig-stage><div class="ig-stage-empty">'+(files.length?'Chargement des médias…':'Aucun visuel attaché pour cette publication.')+'</div></div>'+
      '<div class="ig-actions-bar"><div class="ig-actions-left"><button type="button" class="ig-icon-btn" data-ig-like aria-label="J’aime aperçu">'+heartSvg+'</button><span class="ig-icon-btn" aria-hidden="true">'+commentSvg+'</span><span class="ig-icon-btn" aria-hidden="true">'+shareSvg+'</span></div><div class="ig-carousel-dots" data-ig-dots></div><span class="ig-icon-btn" aria-hidden="true">'+saveSvg+'</span></div>'+
      '<div class="ig-caption-box"><strong>'+esc(handle)+'</strong>'+esc(x.caption||'').replace(/\n/g,'<br>')+'</div>'+
    '</div>';

    slot.innerHTML='<div class="ws-modal-backdrop" data-close></div><article class="ws-modal ig-modal" role="dialog" aria-modal="true"><button class="ws-close" data-close aria-label="Fermer">×</button>'+
      '<div class="ig-review-wrap">'+igCardHtml+'<div class="ig-review-side"><small class="simple-access-tag">'+platformName(x.platform).toUpperCase()+' · VALIDATION</small><h2 style="margin:0">'+esc(x.title)+'</h2>'+meta+notesHtml+actions+histHtml+'</div></div></article>';
    slot.querySelectorAll('[data-close]').forEach(function(b){b.onclick=function(){slot.innerHTML='';if(location.hash.indexOf('?item=')>0)history.replaceState(null,'','#content-calendar')}});
    var likeBtn=slot.querySelector('[data-ig-like]');
    if(likeBtn)likeBtn.onclick=function(){likeBtn.classList.toggle('is-liked')};

    var stageBox=slot.querySelector('[data-ig-stage]'),dotsBox=slot.querySelector('[data-ig-dots]');
    if(files.length){
      Promise.all(files.map(function(m){return resolveCalMediaUrl(m).then(function(url){return{m:m,url:url}})})).then(function(list){
        if(!stageBox.isConnected)return;
        var valid=list.filter(function(it){return!!it.url});
        if(!valid.length){stageBox.innerHTML='<div class="ig-stage-empty">Médias indisponibles.</div>';return}
        var slidesHtml=valid.map(function(item){
          var isVid=(item.m.mime_type||'').indexOf('video/')===0;
          return'<div class="ig-carousel-slide">'+(isVid?'<video controls playsinline preload="metadata" src="'+esc(item.url)+'"></video>':'<a href="'+esc(item.url)+'" target="_blank" rel="noopener" style="display:block;width:100%;height:100%"><img src="'+esc(item.url)+'" alt="'+esc(item.m.file_name)+'" loading="lazy"></a>')+'</div>';
        }).join('');
        var isMulti=valid.length>1;
        stageBox.innerHTML='<div class="ig-carousel-track" data-ig-track>'+slidesHtml+'</div>'+
          (isMulti?'<span class="ig-carousel-count" data-ig-counter>1 / '+valid.length+'</span><button type="button" class="ig-carousel-arrow is-prev" data-ig-prev aria-label="Précédent">‹</button><button type="button" class="ig-carousel-arrow is-next" data-ig-next aria-label="Suivant">›</button>':'');
        if(isMulti&&dotsBox){
          dotsBox.innerHTML=valid.map(function(_,idx){return'<button type="button"'+(idx===0?' class="is-active"':'')+' data-ig-dot="'+idx+'" aria-label="Slide '+(idx+1)+'"></button>'}).join('');
          var track=stageBox.querySelector('[data-ig-track]'),counter=stageBox.querySelector('[data-ig-counter]'),curIdx=0;
          function goSlide(idx){
            curIdx=Math.max(0,Math.min(valid.length-1,idx));
            track.scrollTo({left:curIdx*track.clientWidth,behavior:'smooth'});
            if(counter)counter.textContent=(curIdx+1)+' / '+valid.length;
            dotsBox.querySelectorAll('button').forEach(function(d,di){d.classList.toggle('is-active',di===curIdx)});
          }
          stageBox.querySelector('[data-ig-prev]').onclick=function(){goSlide(curIdx-1)};
          stageBox.querySelector('[data-ig-next]').onclick=function(){goSlide(curIdx+1)};
          dotsBox.querySelectorAll('button').forEach(function(d){d.onclick=function(){goSlide(Number(d.dataset.igDot))}});
          track.addEventListener('scroll',function(){
            if(!track.clientWidth)return;
            var nIdx=Math.round(track.scrollLeft/track.clientWidth);
            if(nIdx!==curIdx){curIdx=nIdx;if(counter)counter.textContent=(curIdx+1)+' / '+valid.length;dotsBox.querySelectorAll('button').forEach(function(d,di){d.classList.toggle('is-active',di===curIdx)})}
          },{passive:true});
        }
      });
    }
    var f=slot.querySelector('[data-decision]');
    if(f)f.onsubmit=async function(ev){
      ev.preventDefault();var decision=ev.submitter.value,comment=f.elements.comment.value.trim(),m=f.querySelector('.lp-message');m.textContent='';
      if(decision!=='approved'&&!comment){m.textContent='Ajoutez un commentaire pour expliquer votre demande.';return}
      var confirmText=decision==='approved'?'Confirmer l’approbation de ce contenu ?':decision==='changes_requested'?'Envoyer cette demande de modifications ?':'Confirmer le refus de ce contenu ?';
      if(!confirm(confirmText))return;
      f.querySelectorAll('button').forEach(function(b){b.disabled=true});
      var r=await db.rpc('respond_to_content_calendar',{p_content_id:id,p_decision:decision,p_comment:comment||null});
      if(r.error){m.textContent='Erreur : '+r.error.message;f.querySelectorAll('button').forEach(function(b){b.disabled=false});return}
      db.functions.invoke('workspace-notifications',{body:{action:'decision_made',content_id:id,comment:comment}}).catch(function(){});
      slot.innerHTML='';await load();toast('Votre décision a été envoyée ✓');
    };
  }
  var BIZ_PRESETS=[
    ['Café / Coffee shop','cafe coffee shop salon de the espresso','coffee',8,'free_product',0,'1 café offert'],
    ['Restaurant / Brasserie','restaurant brasserie bistro diner','utensils',10,'fixed_discount',10,'10 € offerts'],
    ['Boulangerie / Bakery','boulangerie bakery pain baguette','bread',10,'free_product',0,'1 baguette ou viennoiserie offerte'],
    ['Pâtisserie / Pastry shop','patisserie pastry cake gateau dessert','cake',8,'free_product',0,'1 pâtisserie offerte'],
    ['Pizzeria','pizzeria pizza italien italian','pizza',10,'free_product',0,'1 pizza offerte'],
    ['Burger / Fast-food','burger fast food street food','burger',8,'free_product',0,'1 menu ou burger offert'],
    ['Snack / Sandwich / Tacos / Kebab','snack sandwich tacos kebab traiteur','sandwich',10,'free_product',0,'1 formule offerte'],
    ['Boucherie / Butcher shop','boucherie butcher viande meat halal charcuterie','meat',10,'fixed_discount',5,'5 € offerts'],
    ['Traiteur / Catering','traiteur catering chef plats cuisines','chef',10,'fixed_discount',10,'10 € offerts'],
    ['Glacier / Ice cream shop','glacier ice cream glace sorbet','icecream',8,'free_product',0,'1 glace offerte'],
    ['Salon de thé / Tea room','salon de the tea room bubble tea','tea',8,'free_product',0,'1 boisson offerte'],
    ['Bar / Lounge / Pub','bar lounge pub cocktail biere','cocktail',8,'free_product',0,'1 boisson offerte'],
    ['Caviste / Wine shop','caviste wine shop vin spiritueux','wine',10,'percentage_discount',15,'−15 % sur votre achat'],
    ['Coiffeur / Hair salon','coiffeur coiffure hair salon','scissors',6,'percentage_discount',20,'−20 % sur votre coupe'],
    ['Barbier / Barber shop','barbier barber shop rasage','razor',6,'percentage_discount',20,'−20 % sur votre prestation'],
    ['Institut de beauté / Beauty salon','institut beaute beauty salon esthetique','sparkles',6,'percentage_discount',15,'−15 % sur un soin'],
    ['Onglerie / Nail salon','onglerie nail salon manucure','nail',6,'percentage_discount',20,'−20 % sur votre pose'],
    ['Spa / Massage / Bien-être','spa massage bien etre wellness hammam','lotus',6,'percentage_discount',15,'−15 % sur votre soin'],
    ['Fleuriste / Florist','fleuriste florist fleurs bouquet','flower',8,'fixed_discount',5,'5 € offerts'],
    ['Boutique mode / Clothing store','boutique mode vetements clothing fashion','shirt',8,'percentage_discount',15,'−15 % sur votre achat'],
    ['Épicerie / Grocery store','epicerie grocery store superette bio','basket',10,'fixed_discount',5,'5 € offerts'],
    ['Primeur / Greengrocer','primeur greengrocer fruits legumes','apple',10,'fixed_discount',5,'5 € offerts'],
    ['Fromagerie / Cheese shop','fromagerie cheese shop cremerie','cheese',10,'fixed_discount',5,'5 € offerts'],
    ['Poissonnerie / Fishmonger','poissonnerie fishmonger poisson sushi','fish',10,'fixed_discount',5,'5 € offerts'],
    ['Pharmacie / Parapharmacie','pharmacie parapharmacie pharmacy sante','pill',10,'fixed_discount',5,'5 € offerts'],
    ['Opticien / Optician','opticien optician lunettes','glasses',5,'percentage_discount',15,'−15 % sur votre achat'],
    ['Salle de sport / Gym & Fitness','salle de sport gym fitness coach yoga','dumbbell',10,'custom',0,'1 séance offerte'],
    ['Pressing / Laverie / Dry cleaning','pressing laverie dry cleaning blanchisserie','washer',10,'free_product',0,'1 prestation offerte'],
    ['Garage / Lavage auto / Car wash','garage lavage auto car wash mecanique','car',6,'free_product',0,'1 lavage offert'],
    ['Animalerie / Toilettage / Pet grooming','animalerie toilettage pet grooming chien chat','paw',8,'percentage_discount',15,'−15 % sur votre visite'],
    ['Librairie / Bookstore','librairie bookstore papeterie livre','book',10,'fixed_discount',5,'5 € offerts'],
    ['Bijouterie / Jewelry','bijouterie jewelry montre','gem',6,'percentage_discount',15,'−15 % sur votre achat'],
    ['Photographe / Photo studio','photographe photo studio','camera',5,'percentage_discount',15,'−15 % sur une séance'],
    ['Réparation téléphone / Phone repair','reparation telephone phone repair smartphone informatique','phone',5,'percentage_discount',15,'−15 % sur une réparation'],
    ['Chocolatier / Chocolate shop','chocolatier chocolate shop confiserie bonbons candy','cake',8,'free_product',0,'1 gourmandise offerte'],
    ['Crêperie / Creperie','creperie crepe pancakes gaufre waffle','utensils',8,'free_product',0,'1 crêpe offerte'],
    ['Sushi / Japanese restaurant','sushi japonais japanese restaurant ramen poke','fish',10,'fixed_discount',10,'10 € offerts'],
    ['Food truck','food truck camion restaurant street food','burger',8,'free_product',0,'1 formule offerte'],
    ['Hôtel / Hotel','hotel hostel auberge hebergement accommodation','star',8,'percentage_discount',15,'−15 % sur un séjour'],
    ['Chambre d’hôtes / Guest house','chambre hotes guest house bed breakfast gite','star',8,'percentage_discount',15,'−15 % sur un séjour'],
    ['Concept store','concept store boutique createurs gifts cadeaux','basket',8,'percentage_discount',15,'−15 % sur votre achat'],
    ['Magasin de chaussures / Shoe store','chaussures shoe store sneakers footwear','shirt',8,'percentage_discount',15,'−15 % sur votre achat'],
    ['Magasin de sport / Sports shop','magasin sport sports shop running outdoor','dumbbell',8,'percentage_discount',15,'−15 % sur votre achat'],
    ['Jouets / Toy store','jouets toy store jeux enfants kids','star',8,'fixed_discount',5,'5 € offerts'],
    ['Décoration / Home decor','decoration home decor interieur furniture meubles','sparkles',8,'percentage_discount',15,'−15 % sur votre achat'],
    ['Quincaillerie / Hardware store','quincaillerie hardware store bricolage diy','star',10,'fixed_discount',5,'5 € offerts'],
    ['Centre esthétique / Aesthetic clinic','centre esthetique aesthetic clinic laser epilation skincare','sparkles',6,'percentage_discount',15,'−15 % sur un soin'],
    ['Maquilleur / Makeup artist','maquilleur makeup artist maquillage beaute domicile','sparkles',6,'percentage_discount',15,'−15 % sur une prestation'],
    ['Tatoueur / Tattoo studio','tatoueur tattoo studio piercing','star',6,'percentage_discount',15,'−15 % sur une séance'],
    ['Coach sportif / Personal trainer','coach sportif personal trainer fitness domicile','dumbbell',8,'custom',0,'1 séance offerte'],
    ['Professeur de yoga / Yoga teacher','professeur yoga yoga teacher pilates meditation','lotus',8,'custom',0,'1 séance offerte'],
    ['Nutritionniste / Nutritionist','nutritionniste nutritionist dieteticien dietitian','apple',6,'percentage_discount',15,'−15 % sur une consultation'],
    ['Dentiste / Dentist','dentiste dentist cabinet dentaire dental clinic','sparkles',6,'percentage_discount',10,'−10 % sur une prestation'],
    ['Kinésithérapeute / Physiotherapist','kinesitherapeute physiotherapist osteopathe osteopath physio','lotus',6,'percentage_discount',10,'−10 % sur une séance'],
    ['Vétérinaire / Veterinary clinic','veterinaire veterinary clinic vet animaux pets','paw',6,'percentage_discount',10,'−10 % sur une consultation'],
    ['Plombier / Plumber','plombier plumber plomberie depannage','star',6,'percentage_discount',10,'−10 % sur une intervention'],
    ['Électricien / Electrician','electricien electrician electricite depannage','star',6,'percentage_discount',10,'−10 % sur une intervention'],
    ['Peintre / Painter','peintre painter peinture batiment renovation','star',6,'percentage_discount',10,'−10 % sur une prestation'],
    ['Menuisier / Carpenter','menuisier carpenter bois artisan','star',6,'percentage_discount',10,'−10 % sur une prestation'],
    ['Service de nettoyage / Cleaning service','nettoyage cleaning service menage entretien','sparkles',8,'percentage_discount',15,'−15 % sur une prestation'],
    ['Agence immobilière / Real estate agency','agence immobiliere real estate agency property immobilier','star',6,'custom',0,'1 avantage offert'],
    ['Architecte / Architect','architecte architect architecture interieur design','star',6,'percentage_discount',10,'−10 % sur une prestation'],
    ['Consultant / Consulting','consultant consulting conseil freelance business','star',6,'percentage_discount',10,'−10 % sur une prestation'],
    ['Comptable / Accountant','comptable accountant accounting expert comptable','star',6,'percentage_discount',10,'−10 % sur une prestation'],
    ['Avocat / Lawyer','avocat lawyer legal juridique cabinet','star',6,'percentage_discount',10,'−10 % sur une consultation'],
    ['Traducteur / Translator','traducteur translator translation interprete','book',6,'percentage_discount',10,'−10 % sur une prestation'],
    ['Formateur / Trainer','formateur trainer formation cours education','book',8,'custom',0,'1 atelier offert'],
    ['Agence web / Web agency','agence web web agency digital marketing communication','phone',6,'percentage_discount',10,'−10 % sur une prestation'],
    ['Développeur / Developer','developpeur developer software freelance application site web','phone',6,'percentage_discount',10,'−10 % sur une prestation'],
    ['Graphiste / Graphic designer','graphiste graphic designer design logo branding','camera',6,'percentage_discount',10,'−10 % sur une prestation'],
    ['Créateur de contenu / Content creator','createur contenu content creator influenceur influencer video social media','camera',8,'custom',0,'1 avantage offert'],
    ['Boutique en ligne / Online store','boutique en ligne online store ecommerce e commerce webshop','basket',8,'percentage_discount',15,'−15 % sur votre achat'],
    ['Service en ligne / Online service','service en ligne online service saas remote distance','phone',8,'percentage_discount',10,'−10 % sur un service'],
    ['Événementiel / Event planner','evenementiel event planner wedding mariage organisation','sparkles',6,'percentage_discount',10,'−10 % sur une prestation']
  ];
  // Best preset for a typed or picked activity: exact name first, then the closest words (one typo allowed).
  var BIZ_STOP=/^(shop|store|salon|room|studio|auto|les|des|and|mon|ma)$/;
  function bizWords(v){return norm(v).split(/[^a-z0-9]+/).filter(function(w){return w.length>2&&!BIZ_STOP.test(w)})}
  function oneTypo(a,b){
    if(Math.min(a.length,b.length)<5||Math.abs(a.length-b.length)>1)return false;
    var i=0,x=a.length,y=b.length;while(i<x&&i<y&&a[i]===b[i])i++;while(x>i&&y>i&&a[x-1]===b[y-1]){x--;y--}
    return x-i<=1&&y-i<=1;
  }
  function wordScore(q,w){
    if(q===w)return 4;
    if(Math.min(q.length,w.length)>=4&&(q.indexOf(w)===0||w.indexOf(q)===0))return 3;
    return oneTypo(q,w)||(q.length>5&&w.length>5&&q.slice(0,5)===w.slice(0,5))?2:0;
  }
  function matchBizPreset(text){
    var full=norm(text).trim(),words=bizWords(text),best=null,top=0;
    var exact=BIZ_PRESETS.find(function(p){return norm(p[0])===full});if(exact)return exact;
    BIZ_PRESETS.forEach(function(p){
      var name=bizWords(p[0]),more=bizWords(p[1]),score=0;
      words.forEach(function(q,n){
        var a=Math.max.apply(null,[0].concat(name.map(function(w){return wordScore(q,w)}))),b=Math.max.apply(null,[0].concat(more.map(function(w){return wordScore(q,w)})));
        var got=Math.max(a?a+.5:0,b);if(got)score+=got+(n?0:.1);
      });
      if(score>top){top=score;best=p}
    });
    return best;
  }
  // First card of a shop, filled in from its activity. Returns false when it could not be created.
  var presetCardTried=false;
  async function createPresetCard(bizType){
    presetCardTried=true;
    var preset=matchBizPreset(bizType),shop=state.profile&&state.profile.business_name;
    try{
      var r=await db.rpc('merchant_save_loyalty_card',{
        p_name:(shop?'Carte '+shop:'Ma carte fidélité').slice(0,80),
        p_points_required:preset?preset[3]:10,
        p_reward_type:preset?preset[4]:'fixed_discount',
        p_reward_value:preset?preset[5]:5,
        p_reward_description:preset?preset[6]:'5 € offerts',
        p_terms:'',
        p_primary_color:'#F1CA4B',
        p_logo_url:null,
        p_design:{template:'stamup',stamp_icon:preset?preset[2]:'star'},
        p_extra_rewards:[],
        p_referral_enabled:false
      });
      if(r.error)throw r.error;
    }catch(x){console.warn('Carte non créée',x);return false}
    // The card exists: if this fails, the next load activates it.
    try{await activateCard()}catch(x){console.warn('Carte non activée',x)}
    return true;
  }
  async function activateCard(){var r=await db.rpc('activate_my_loyalty_program');if(r.error)throw r.error;return r.data}
  // A card with an offer goes online by itself. A suspended card stays suspended.
  var autoActivationTried=false;
  async function activateReadyCard(){
    if(autoActivationTried||!ownsShop()||!state.version||['configuring','not_activated'].indexOf(state.program.status)<0)return;
    autoActivationTried=true;
    try{state.program.status=(await activateCard()).status}catch(x){console.warn('Carte non activée',x)}
  }
  function ownsShop(){return!state.staffMembership&&state.features.loyalty!==false}
  // Shops that chose their activity while the welcome window was broken have no card: create it once.
  async function repairMissingCard(){
    var meta=(state.session.user||{}).user_metadata||{};
    if(presetCardTried||adminView||!ownsShop()||state.program||!meta.business_type||(meta.must_change_password&&!linkLogin())||document.getElementById('ws-pw-modal'))return;
    if(await createPresetCard(meta.business_type))await load(true);
  }
  function passwordError(x){
    var code=x&&x.code||'',text=String(x&&x.message||'');
    if(code==='weak_password'||/weak|easy to guess|at least|should contain/i.test(text))return'Ce mot de passe est trop simple. Ajoutez des lettres, des chiffres et un symbole.';
    if(/fetch|network|load failed/i.test(text))return'Connexion internet interrompue. Réessayez.';
    if(/session|jwt|reauth/i.test(text+code))return'Votre session a expiré. Reconnectez-vous avec un lien envoyé par e-mail.';
    return'Le mot de passe n’a pas pu être enregistré. Réessayez. ('+text+')';
  }
  var PW_RESET='stamup_new_password',passwordSaved=false; // PW_RESET is set by the login page after « Mot de passe oublié »
  function checkFirstLoginPassword(){
    if(adminView||passwordSaved||document.getElementById('ws-pw-modal'))return;
    var u=state.session&&state.session.user,reset=false;if(!u)return;
    try{reset=sessionStorage.getItem(PW_RESET)==='1'}catch(x){}
    var meta=u.user_metadata||{},first=!!meta.must_change_password;if(!first&&!reset)return;
    var needsBiz=first&&ownsShop()&&!meta.onboarding_v2;
    var noPassword=linkLogin()&&!reset;if(noPassword&&!needsBiz)return; // only the activity is still needed, to create the card
    var wrap=document.createElement('div');wrap.id='ws-pw-modal';
    var steps=needsBiz?(noPassword?2:3):1,step=1,activityMode=meta.activity_mode||'',bizType=meta.business_type||'';
    wrap.innerHTML='<div class="ws-modal-backdrop"></div><article class="ws-modal ws-onboarding" role="dialog" aria-modal="true" aria-labelledby="ws-onboarding-title"><div class="ws-onboarding-progress" data-progress></div><p class="ws-onboarding-step" data-step-label></p><h2 id="ws-onboarding-title" data-onboarding-title></h2><p class="ws-muted" data-onboarding-copy></p><form data-pw-form><div data-onboarding-body></div><button class="lp-primary" type="submit">Enregistrer et continuer</button><p class="lp-message" role="alert"></p></form></article>';
    document.body.appendChild(wrap);
    var f=wrap.querySelector('[data-pw-form]'),m=f.querySelector('.lp-message'),body=wrap.querySelector('[data-onboarding-body]'),title=wrap.querySelector('[data-onboarding-title]'),copy=wrap.querySelector('[data-onboarding-copy]');
    function activityCards(){
      var choices=[
        ['physical','<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 10h18M5 10v10h14V10M4 10l2-6h12l2 6M9 20v-6h6v6"/></svg>','Commerce physique','Magasin, restaurant, salon...'],
        ['independent','<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 7a4 4 0 1 0 0-8M2 21v-2a7 7 0 0 1 14 0v2M17 8l2 2 4-4"/></svg>','Professionnel indépendant','Freelance, artisan, prestations à domicile...'],
        ['online','<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="14" rx="2"/><path d="M8 22h8M12 18v4M8 9l3 3 5-5"/></svg>','Activité en ligne','Services à distance, e-commerce...']
      ];
      return'<div class="ws-activity-cards">'+choices.map(function(x){return'<button type="button" class="ws-activity-card'+(activityMode===x[0]?' is-selected':'')+'" data-activity="'+x[0]+'">'+x[1]+'<span><strong>'+x[2]+'</strong><small>'+x[3]+'</small></span><i aria-hidden="true">✓</i></button>'}).join('')+'</div>';
    }
    function categoryField(){return'<label class="lp-field"><span>Quelle est votre activité ? *</span><input name="business_type" required maxlength="100" autocomplete="off" value="'+esc(bizType)+'" placeholder="Ex. Boucherie, Restaurant, Coiffeur…"><div class="ws-biz-chips" data-biz-chips></div><small class="ws-muted" data-biz-preview>Votre carte fidélité sera pré-configurée automatiquement selon votre activité.</small></label>'}
    function bindCategory(){
      var bizIn=f.elements.business_type,chipsBox=wrap.querySelector('[data-biz-chips]'),prevBox=wrap.querySelector('[data-biz-preview]');
      function renderBizChips(){
        var q=norm(bizIn.value).trim();
        if(q.length<2){chipsBox.innerHTML='';chipsBox.hidden=true;prevBox.textContent='Commencez à écrire en français ou en anglais. Vous pouvez aussi saisir votre propre catégorie.';return}
        var terms=bizWords(q),list=BIZ_PRESETS.filter(function(p){var hay=norm(p[0]+' '+p[1]);return hay.indexOf(q)>=0||terms.some(function(t){return hay.split(/[^a-z0-9]+/).some(function(w){return wordScore(t,w)>=2})})}).slice(0,8);
        chipsBox.hidden=false;chipsBox.innerHTML=list.length?list.map(function(p){
          var active=norm(bizIn.value).trim()===norm(p[0]);
          return'<button type="button" class="ws-biz-chip'+(active?' is-active':'')+'" data-pick-biz="'+esc(p[0])+'"><span>'+esc(p[0])+'</span><i aria-hidden="true">→</i></button>';
        }).join(''):'<small class="ws-biz-custom"><b>Catégorie personnalisée</b>« '+esc(bizIn.value.trim())+' » sera enregistrée telle quelle.</small>';
        chipsBox.querySelectorAll('[data-pick-biz]').forEach(function(b){
          b.onclick=function(){bizIn.value=b.dataset.pickBiz;renderBizChips()};
        });
        var matched=matchBizPreset(bizIn.value);
        prevBox.textContent=matched?'Carte pré-configurée : '+matched[3]+' visites · '+matched[6]:(bizIn.value.trim()?'Carte pré-configurée : 10 visites · 5 € offerts (modifiable à tout moment)':'Votre carte fidélité sera pré-configurée automatiquement selon votre activité.');
      }
      bizIn.addEventListener('input',renderBizChips);
      renderBizChips();
    }
    function renderStep(){
      m.textContent='';wrap.querySelector('[data-step-label]').textContent=steps>1?'Étape '+step+' sur '+steps:'';
      wrap.querySelector('[data-progress]').innerHTML=Array.from({length:steps},function(_,i){return'<i class="'+(i<step?'is-active':'')+'"></i>'}).join('');
      if(needsBiz&&step===1){title.textContent='Quel est votre type d’activité ?';copy.textContent='Choisissez l’option qui correspond le mieux à votre façon de travailler.';body.innerHTML=activityCards();body.querySelectorAll('[data-activity]').forEach(function(b){b.onclick=function(){activityMode=b.dataset.activity;body.querySelectorAll('[data-activity]').forEach(function(x){x.classList.toggle('is-selected',x===b)})}})}
      else if(needsBiz&&step===2){title.textContent='Précisez votre catégorie';copy.textContent='Cette information permet à Stamup de préparer une carte fidélité adaptée.';body.innerHTML=categoryField();bindCategory();if(f.elements.business_type)f.elements.business_type.focus()}
      else{title.textContent=first?'Créez votre mot de passe':'Nouveau mot de passe';copy.textContent='Choisissez le mot de passe que vous utiliserez pour vos prochaines connexions.';body.innerHTML='<label class="lp-field"><span>Mot de passe (8 caractères minimum)</span><input type="password" name="pw1" required minlength="8" autocomplete="new-password"></label><label class="lp-field"><span>Confirmer le mot de passe</span><input type="password" name="pw2" required minlength="8" autocomplete="new-password"></label>';f.elements.pw1.focus()}
    }
    renderStep();
    f.onsubmit=async function(ev){
      ev.preventDefault();m.textContent='';
      if(needsBiz&&step===1){if(!activityMode){m.textContent='Sélectionnez votre type d’activité.';return}step++;renderStep();return}
      if(needsBiz&&step===2){bizType=String(f.elements.business_type.value||'').trim();if(bizType.length<2){m.textContent='Indiquez votre activité.';f.elements.business_type.focus();return}if(!noPassword){step++;renderStep();return}}
      var pw1=noPassword?'':f.elements.pw1.value,pw2=noPassword?'':f.elements.pw2.value;
      if(!noPassword&&pw1.length<8){m.textContent='Utilisez au moins 8 caractères.';return}
      if(pw1!==pw2){m.textContent='Les deux mots de passe ne correspondent pas.';return}
      var btn=f.querySelector('[type=submit]');if(btn.disabled)return;btn.disabled=true;btn.textContent='Configuration…';
      var data=noPassword?{business_type:bizType,activity_mode:activityMode,onboarding_v2:true}:{must_change_password:false,business_type:bizType||undefined,activity_mode:activityMode||undefined,onboarding_v2:true},r;
      try{
        r=await db.auth.updateUser(noPassword?{data:data}:{password:pw1,data:data});
        // Second try after a cut: the password is already this one, only the rest is missing.
        if(r.error&&(r.error.code==='same_password'||/different from the old/i.test(r.error.message||'')))r=await db.auth.updateUser({data:data});
      }catch(x){r={error:x}}
      if(r.error){m.textContent=passwordError(r.error);btn.disabled=false;btn.textContent='Enregistrer et continuer';return}
      if(needsBiz){var profileSave=await db.from('butcher_profiles').update({category:bizType}).eq('id',u.id);if(profileSave.error)console.warn('Catégorie non enregistrée dans le profil',profileSave.error)}
      passwordSaved=true;try{sessionStorage.removeItem(PW_RESET)}catch(x){}
      // The password is saved: a problem with the card must not keep this window open.
      var cardReady=!needsBiz||!!state.program||await createPresetCard(bizType);
      wrap.remove();toast(!cardReady?(noPassword?'Activité enregistrée.':'Mot de passe enregistré.')+' Créez votre carte dans « Carte de fidélité ».':needsBiz?'Espace et carte fidélité prêts ✓':'Mot de passe enregistré ✓');
      try{await load()}catch(x){location.reload()}
    };
  }
  function route(){var raw=(location.hash||'#overview').slice(1).split('?')[0];return labels[raw]&&featureEnabled(raw)?raw:defaultRoute()}
  // Shared motion for the bar charts (overview, site analytics, ads): hover focus with a guide line,
  // moving-average trend line, "now" marker, entrance when scrolled into view, count-up and growth badge pop.
  var chartMemory={};
  function chartFmt(v,kind){return kind==='eur'?new Intl.NumberFormat('fr-FR',{maximumFractionDigits:2}).format(v)+' €':fmt(Math.round(v))}
  function growthBadge(g){return'<span class="ws-growth '+(g>0?'up':g<0?'down':'flat')+'" title="Par rapport à la période précédente">'+(g>0?'↑':g<0?'↓':'→')+' '+Math.abs(g)+' %</span>'}
  function enhanceChart(panel,id,nowLabel){
    if(!panel)return;var chart=panel.querySelector('.ov-chart'),grid=panel.querySelector('.ov-grid'),box=panel.querySelector('.ov-bars');if(!chart||!grid||!box)return;
    var bars=[].slice.call(box.querySelectorAll('.ov-bar')),n=bars.length,mem=chartMemory[id]||(chartMemory[id]={key:'',total:0,played:false});
    var reduced=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var key=bars.map(function(b){return b.getAttribute('aria-label')+b.querySelector('i').style.height}).join('|'),animate=!reduced&&(content.classList.contains('is-switching')||key!==mem.key);mem.key=key;
    // First entrance takes 0.8 s, later switches 0.5 s so fast clicking never feels slow.
    var fast=mem.played,dur=fast?500:800,step=Math.max(fast?8:14,Math.round((fast?260:420)/Math.max(n,1))),growEnd=(n-1)*step+dur,count=fast?450:700,draw=fast?600:900;
    panel.style.setProperty('--dur',dur+'ms');panel.style.setProperty('--pop',count+'ms');panel.style.setProperty('--trend',Math.round(growEnd*.75)+'ms');panel.style.setProperty('--draw',draw+'ms');
    bars.forEach(function(b,i){b.style.setProperty('--d',i*step+'ms')});box.classList.toggle('is-crowded',n>7&&n<15);
    // "Now" bar: soft pulsing glow plus a small label above it.
    var nowBar=box.querySelector('.ov-bar.is-now');
    if(nowBar&&nowLabel){var tag=document.createElement('span');tag.className='ov-now-tag';tag.setAttribute('aria-hidden','true');tag.textContent=nowLabel;tag.style.setProperty('--h',(parseFloat(nowBar.querySelector('i').style.height)||0)/100);nowBar.appendChild(tag);chart.classList.add('has-now')}
    // Hover: the other bars fade (CSS) and a dashed line marks the hovered value across the grid.
    var guide=document.createElement('span');guide.className='ov-guide';guide.setAttribute('aria-hidden','true');guide.innerHTML='<em></em>';grid.appendChild(guide);
    function show(b){var top=b.querySelector('i').getBoundingClientRect().top-grid.getBoundingClientRect().top;guide.style.top=Math.max(0,Math.min(grid.clientHeight,top))+'px';guide.firstChild.textContent=b.dataset.v||'';guide.firstChild.hidden=!b.dataset.v;guide.classList.add('is-on')}
    function hide(){guide.classList.remove('is-on')}
    bars.forEach(function(b){b.addEventListener('mouseenter',function(){show(b)});b.addEventListener('focus',function(){show(b)})});
    box.addEventListener('mouseleave',hide);box.addEventListener('focusout',hide);
    // Trend: moving average (3 bars, or 7 days in day views) drawn over the bars, stopping at today.
    var vals=bars.map(function(b){return b.classList.contains('is-future')?null:(parseFloat(b.querySelector('i').style.height)||0)}),last=-1,first=vals.findIndex(function(v){return v!==null});vals.forEach(function(v,i){if(v!==null)last=i});
    if(last-first>=2&&vals.some(function(v){return v>0})){
      var span=n>20?7:3,svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('class','ov-trend');svg.setAttribute('aria-hidden','true');chart.appendChild(svg);
      var total=panel.querySelector('.ov-total');if(total&&!total.querySelector('.ov-trend-key'))total.insertAdjacentHTML('beforeend','<span class="ov-trend-key" title="Moyenne mobile sur '+span+(n>20?' jours':' périodes')+'">Tendance</span>');
      var paint=function(){
        if(!svg.isConnected){if(ro)ro.disconnect();return}var r=svg.getBoundingClientRect();if(!r.width||!r.height)return;var p=[];
        for(var i=first;i<=last;i++){var s=0,c=0;for(var j=Math.max(first,i-span+1);j<=i;j++){s+=vals[j];c++}var br=bars[i].getBoundingClientRect();p.push([br.left+br.width/2-r.left,r.height*(1-Math.min(100,s/c)/100)])}
        var d='M'+p[0][0].toFixed(1)+' '+p[0][1].toFixed(1);for(var k=1;k<p.length;k++){var a=p[k-2]||p[k-1],b0=p[k-1],b1=p[k],c2=p[k+1]||p[k];d+=' C'+(b0[0]+(b1[0]-a[0])/6).toFixed(1)+' '+(b0[1]+(b1[1]-a[1])/6).toFixed(1)+' '+(b1[0]-(c2[0]-b0[0])/6).toFixed(1)+' '+(b1[1]-(c2[1]-b0[1])/6).toFixed(1)+' '+b1[0].toFixed(1)+' '+b1[1].toFixed(1)}
        var e=p[p.length-1];svg.setAttribute('viewBox','0 0 '+r.width.toFixed(1)+' '+r.height.toFixed(1));svg.innerHTML='<path pathLength="1" d="'+d+'"/><circle cx="'+e[0].toFixed(1)+'" cy="'+e[1].toFixed(1)+'" r="3.5"/>';
      },ro=window.ResizeObserver?new ResizeObserver(paint):null;
      paint();if(ro)ro.observe(chart);
    }
    // Total counts up, then the growth badge pops in.
    var tot=panel.querySelector('.ov-total [data-value]'),to=tot?Number(tot.dataset.value)||0:0,from=animate?mem.total:to;mem.total=to;
    function countUp(){if(!tot)return;var kind=tot.dataset.fmt;if(from===to){tot.textContent=chartFmt(to,kind);return}var t0=performance.now();(function tick(now){var q=Math.min((now-t0)/count,1),ease=1-Math.pow(1-q,3);tot.textContent=chartFmt(from+(to-from)*ease,kind);if(q<1)requestAnimationFrame(tick)})(t0)}
    if(!animate){if(tot)tot.textContent=chartFmt(to,tot.dataset.fmt);return}
    if(tot)tot.textContent=chartFmt(from,tot.dataset.fmt);
    function start(){panel.classList.remove('is-pre');panel.classList.add('is-anim');mem.played=true;countUp();setTimeout(function(){panel.classList.remove('is-anim')},growEnd+draw+1500)}
    // Wait until the chart is on screen, so the entrance is never played below the fold.
    if(!window.IntersectionObserver){start();return}
    panel.classList.add('is-pre');var io=new IntersectionObserver(function(list){if(list.some(function(x){return x.isIntersecting})){io.disconnect();start()}},{threshold:.35});io.observe(chart);
  }
  var chartTab='signups',chartGran='year',chartCursor=new Date();
  try{var savedGran=localStorage.getItem('sb-loyalty-chart-grain');if(/^(week|month|year)$/.test(savedGran||''))chartGran=savedGran;else if(savedGran==='day')chartGran='month'}catch(x){}
  var CHART_TABS=[['signups','Inscriptions'],['stamps','Tampons'],['redemptions','Récompenses']],CHART_GRANS=[['week','Semaine'],['month','Mois'],['year','Année']];
  var MONTHS_SHORT=['Janv.','Févr.','Mars','Avr.','Mai','Juin','Juil.','Août','Sept.','Oct.','Nov.','Déc.'],MONTHS_FULL=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
  function capFirst(s){return s.charAt(0).toUpperCase()+s.slice(1)}
  function chartUnit(kind,n){var s=n>1?'s':'';return kind==='signups'?'inscription'+s:kind==='stamps'?'tampon'+s+' validé'+s:'récompense'+s+' utilisée'+s}
  // Timestamps of the chosen activity: sign-ups, approved stamps or used rewards.
  function chartDates(kind){
    var rows=kind==='signups'?state.members.map(function(x){return x.enrolled_at}):kind==='stamps'?state.visits.filter(function(x){return x.status==='approved'}).map(function(x){return x.approved_at||x.requested_at}):state.rewards.filter(function(x){return x.status==='redeemed'}).map(function(x){return x.redeemed_at||x.unlocked_at});
    return rows.filter(Boolean).map(function(t){return new Date(t).getTime()}).filter(function(t){return!isNaN(t)});
  }
  function chartWeekStart(d){var x=new Date(d.getFullYear(),d.getMonth(),d.getDate());x.setDate(x.getDate()-(x.getDay()+6)%7);return x}
  // Moves the cursor one whole window back (-1) or forward (+1).
  function chartShift(gran,c,dir){return gran==='week'?new Date(c.getFullYear(),c.getMonth(),c.getDate()+dir*7):gran==='month'?new Date(c.getFullYear(),c.getMonth()+dir,1):new Date(c.getFullYear()+dir,0,1)}
  // Bars for one window: 7 days of a week, days of a month, or 12 months of one year.
  function chartBuckets(gran,c){
    var now=new Date(),out=[],label,phrase,dm=new Intl.DateTimeFormat('fr-FR',{day:'numeric',month:'short'}),dayFull=new Intl.DateTimeFormat('fr-FR',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
    var daysShort=['Lun','Mar','Mer','Jeu','Ven','Sam','Dim'];
    function add(s,e,short,full){out.push({start:s,end:e,short:short,full:full,isNow:now>=s&&now<e,isFuture:s>now})}
    if(gran==='week'){
      var first=chartWeekStart(c);
      for(var w=0;w<7;w++){var s=new Date(first.getFullYear(),first.getMonth(),first.getDate()+w),e=new Date(s.getFullYear(),s.getMonth(),s.getDate()+1);add(s,e,daysShort[w]+' '+s.getDate(),capFirst(dayFull.format(s)))}
      var lastDay=new Date(out[6].start);
      label=dm.format(out[0].start)+' – '+dm.format(lastDay);phrase='sur la semaine';
    }else if(gran==='month'){
      var y=c.getFullYear(),m=c.getMonth(),dim=new Date(y,m+1,0).getDate();
      for(var d=1;d<=dim;d++)add(new Date(y,m,d),new Date(y,m,d+1),(d===1||d===dim||d%5===0)&&dim-d>1||d===dim?String(d):'',capFirst(dayFull.format(new Date(y,m,d))));
      label=capFirst(MONTHS_FULL[m])+' '+y;phrase='en '+MONTHS_FULL[m]+' '+y;
    }else{
      var yr=c.getFullYear();
      for(var mo=0;mo<12;mo++)add(new Date(yr,mo,1),new Date(yr,mo+1,1),MONTHS_SHORT[mo],capFirst(MONTHS_FULL[mo])+' '+yr);
      label=String(yr);phrase='en '+yr;
    }
    return{bars:out,label:label,phrase:phrase,start:out[0].start,end:out[out.length-1].end};
  }
  function chartCount(dates,a,b){var n=0;for(var i=0;i<dates.length;i++)if(dates[i]>=a&&dates[i]<b)n++;return n}
  function chartHtml(){
    var t=CHART_TABS.find(function(x){return x[0]===chartTab}),dates=chartDates(chartTab),win=chartBuckets(chartGran,chartCursor),bars=win.bars,n=bars.length,now=new Date();
    bars.forEach(function(b){b.value=chartCount(dates,b.start.getTime(),b.end.getTime())});
    var total=bars.reduce(function(a,b){return a+b.value},0),prev=chartBuckets(chartGran,chartShift(chartGran,chartCursor,-1)),prevTotal=chartCount(dates,prev.start.getTime(),prev.end.getTime());
    var growth=prevTotal?Math.round((total-prevTotal)/prevTotal*100):null;
    var max=Math.max.apply(null,bars.map(function(b){return b.value}).concat([0])),step=max<=4?1:max<=10?2:max<=20?5:max<=50?10:Math.ceil(max/50)*10,top=Math.max(1,Math.ceil(max/(step*4)))*step*4;
    var grid=[4,3,2,1,0].map(function(i){return'<span><em>'+fmt(top/4*i)+'</em></span>'}).join(''),drill=chartGran==='year';
    var html=bars.map(function(b,i){var label=fmt(b.value)+' '+chartUnit(chartTab,b.value);return'<button type="button" data-chart-bar="'+i+'" class="ov-bar'+(b.value?'':' is-zero')+(b.isFuture?' is-future':'')+(b.isNow?' is-now':'')+(n>14?' is-dense':'')+(drill&&!b.isFuture?' is-drill':'')+(i<2?' tip-l':i>=n-2?' tip-r':'')+'" data-v="'+fmt(b.value)+'" aria-label="'+esc(b.full)+' : '+label+(drill&&!b.isFuture?' — voir le détail':'')+'"><i style="height:'+(b.value?Math.max(2,b.value/top*100):0)+'%"></i><span class="ov-tip"><small>'+esc(b.full)+'</small><b>'+label+'</b>'+(drill&&!b.isFuture?'<span>Cliquez pour le détail</span>':'')+'</span><em>'+esc(b.short)+'</em></button>'}).join('');
    var nextOff=win.end>now;
    return{html:'<div class="panel-head ov-chart-head"><div class="ov-tabs" role="tablist" aria-label="Activité">'+CHART_TABS.map(function(x){return'<button type="button" role="tab" aria-selected="'+(x[0]===chartTab)+'" data-chart-tab="'+x[0]+'">'+x[1]+'</button>'}).join('')+'</div>'+
      '<div class="ws-an-controls"><div class="ov-tabs" role="tablist" aria-label="Période">'+CHART_GRANS.map(function(x){return'<button type="button" role="tab" aria-selected="'+(x[0]===chartGran)+'" data-chart-gran="'+x[0]+'">'+x[1]+'</button>'}).join('')+'</div>'+
      '<div class="ov-year"><button type="button" data-chart-step="-1" aria-label="Période précédente">‹</button><b>'+esc(win.label)+'</b><button type="button" data-chart-step="1" aria-label="Période suivante"'+(nextOff?' disabled':'')+'>›</button></div></div></div>'+
      '<p class="ov-total"><strong data-value="'+total+'">'+fmt(total)+'</strong> '+chartUnit(chartTab,total)+' '+esc(win.phrase)+(growth===null?'':' '+growthBadge(growth))+'</p>'+
      '<div class="ov-chart" role="group" aria-label="Graphique des '+t[1].toLowerCase()+' · '+esc(win.label)+'"><div class="ov-grid" aria-hidden="true">'+grid+'</div><div class="ov-bars" style="--n:'+n+'">'+html+'</div></div>'};
  }
  function bindChart(){
    var box=content.querySelector('[data-chart]');if(!box)return;box.innerHTML=chartHtml().html;
    enhanceChart(box,'overview',{week:'Aujourd’hui',month:'Aujourd’hui',year:'Ce mois-ci'}[chartGran]);
    function refocus(sel){var f=box.querySelector(sel);if(f)f.focus()}
    box.querySelectorAll('[data-chart-tab]').forEach(function(b){b.onclick=function(){chartTab=b.dataset.chartTab;bindChart();refocus('[data-chart-tab="'+chartTab+'"]')}});
    box.querySelectorAll('[data-chart-gran]').forEach(function(b){b.onclick=function(){chartGran=b.dataset.chartGran;chartCursor=new Date();try{localStorage.setItem('sb-loyalty-chart-grain',chartGran)}catch(x){}bindChart();refocus('[data-chart-gran="'+chartGran+'"]')}});
    box.querySelectorAll('[data-chart-step]').forEach(function(b){b.onclick=function(){chartCursor=chartShift(chartGran,chartCursor,Number(b.dataset.chartStep));bindChart();refocus('[data-chart-step="'+b.dataset.chartStep+'"]:not(:disabled)')}});
    // Drill down: a year opens the days of the clicked month.
    box.querySelectorAll('.ov-bar.is-drill').forEach(function(b){b.onclick=function(){var w=chartBuckets(chartGran,chartCursor).bars[Number(b.dataset.chartBar)];if(!w)return;chartCursor=new Date(w.start);chartGran='month';try{localStorage.setItem('sb-loyalty-chart-grain',chartGran)}catch(x){}bindChart()}});
  }
  // Customers ranked by approved visits: top 10 %, middle 60 %, bottom 30 %.
  function segments(approved){
    var count={};approved.forEach(function(x){count[x.membership_id]=(count[x.membership_id]||0)+1});
    var ranked=state.members.map(function(m){return count[m.id]||0}).sort(function(a,b){return b-a}),n=ranked.length,top=n?Math.max(1,Math.round(n*.1)):0,bottom=n>2?Math.round(n*.3):0,mid=n-top-bottom;
    function avg(list){return list.length?(list.reduce(function(a,b){return a+b},0)/list.length):0}
    return[[top,avg(ranked.slice(0,top))],[mid,avg(ranked.slice(top,top+mid))],[bottom,avg(ranked.slice(top+mid))]];
  }
  function adminOverview(){
    var approved=state.visits.filter(function(x){return x.status==='approved'}),pending=state.visits.filter(function(x){return x.status==='pending'}).length,available=state.rewards.filter(function(x){return x.status==='available'}).length,redeemed=state.rewards.filter(function(x){return x.status==='redeemed'}).length,month=new Date().toISOString().slice(0,7),newMembers=state.members.filter(function(x){return String(x.enrolled_at||'').slice(0,7)===month}).length,p=state.program||{},live=p.status==='active',v=state.version||{};
    var limit=state.staffMembership?null:window.StamupPacks.customerLimit(state.features),memberCount=state.members.length,limitFull=!!limit&&memberCount>=limit,limitWarn=!!limit&&!limitFull&&memberCount>=Math.floor(limit*0.8);
    var perMember={};approved.forEach(function(x){perMember[x.membership_id]=(perMember[x.membership_id]||0)+1});var loyal=Object.keys(perMember).filter(function(k){return perMember[k]>=2}).length;
    // Setup checklist: what is still missing for a complete programme.
    var steps=[[!!state.version,'Choisir votre offre','#card'],[!!state.profile.logo_url,'Ajouter votre logo','#card'],[!!state.designRequest||live,'Demander la mise en ligne','#card'],[live,'Carte mise en ligne par Stamup',''],[hasPosition(),'Enregistrer la position du commerce','#settings',true]],done=steps.filter(function(x){return x[0]}).length,pct=Math.round(done/steps.length*100);
    var banners=(!hasPosition()?'<div class="sbx-banner critical">'+icon('alert')+'<div><strong>Action obligatoire : enregistrez la position de votre commerce</strong><p>Sans elle, votre QR code peut être scanné à distance pour cumuler des visites sans venir.</p></div><a class="lp-primary" href="#settings">Enregistrer</a></div>':'')+(limitFull?'<div class="sbx-banner critical">'+icon('alert')+'<div><strong>Limite de '+fmt(limit)+' clients inscrits atteinte (pack Stamp)</strong><p>Les nouveaux clients ne peuvent plus s’inscrire sur le pack gratuit.'+(window.StamupPacks.native?'':' Passez au pack Bloom ou Grow pour obtenir des clients inscrits illimités.')+'</p></div>'+(window.StamupPacks.native?'<a class="lp-secondary" href="#pack">Voir mon pack</a>':'<a class="lp-primary" href="#pack">Passer en illimité</a>')+'</div>':limitWarn?'<div class="sbx-banner warning">'+icon('alert')+'<div><strong>'+fmt(memberCount)+' / '+fmt(limit)+' clients inscrits (pack Stamp)</strong><p>Il reste '+fmt(limit-memberCount)+' inscription'+((limit-memberCount)>1?'s':'')+' disponible'+((limit-memberCount)>1?'s':'')+' avant la limite du pack gratuit.</p></div><a class="lp-secondary" href="#pack">Voir mon pack</a></div>':'')+(!live?'<div class="sbx-banner info">'+icon('info')+'<div><strong>'+(p.status==='suspended'?'Votre carte est suspendue':state.designRequest?'Votre carte est en préparation':'Votre carte n’est pas encore en ligne')+'</strong><p>'+(state.designRequest&&p.status!=='suspended'?'Stamup met votre carte en ligne. Vous pouvez la modifier à tout moment.':'Créez votre carte : tampons, récompense, logo et couleurs.')+'</p></div><a class="lp-secondary" href="#card">Voir ma carte</a></div>':'')+(pending?'<div class="sbx-banner warning">'+icon('alert')+'<div><strong>'+fmt(pending)+' visite'+(pending>1?'s':'')+' en attente de validation</strong><p>Validez-les pour créditer les clients concernés.</p></div><a class="lp-secondary" href="#visits">Valider</a></div>':'');
    var seg=segments(approved),canPush=featureEnabled('push'),segInfo=[['trophy','Top 10 %','Vos meilleurs clients','#customers','top'],['users','Milieu 60 %','Clients réguliers','#customers','mid'],['repeat','Bas 30 %',canPush?'À relancer avec une offre':'Clients à relancer',canPush?'#push':'#customers','low']];
    var wTotal=walletCount();
    var clientsHint=(limit?fmt(memberCount)+' / '+fmt(limit)+' max · ':'Illimités · ')+fmt(newMembers)+' nouveau'+(newMembers>1?'x':'')+' ce mois'+(wTotal?' · '+fmt(wTotal)+' Google Wallet':'');
    content.innerHTML='<header class="admin-overview-head"><div><h1>Vue d’ensemble</h1><p>'+esc(state.profile.business_name||'Votre commerce')+' · mis à jour à '+new Intl.DateTimeFormat('fr-FR',{timeStyle:'short'}).format(new Date())+'</p></div><div class="view-head-actions"><button class="lp-secondary" type="button" data-refresh>'+icon('refresh')+'Actualiser</button><a class="lp-primary" href="#card">Modifier ma carte</a></div></header>'+banners+
      '<section class="stats-grid admin-kpi-grid" aria-label="Indicateurs clés">'+stat('Clients',state.members.length,clientsHint,'#customers')+stat('Tampons validés',approved.length,pending?fmt(pending)+' en attente':'Toutes périodes','#visits')+stat('Récompenses utilisées',redeemed,fmt(available)+' à remettre','#rewards')+'<a class="stat-card" href="#customers"><small>Taux de retour</small><strong>'+(state.members.length?Math.round(loyal/state.members.length*100)+' %':'—')+'</strong><span>Clients venus 2 fois ou plus</span></a></section>'+
      '<section class="panel ov-chart-panel" data-chart></section>'+
      '<section class="ov-segments-wrap"><div class="ov-section-title"><h2>Statistiques clients</h2><p>Vos clients classés selon leurs tampons validés.</p></div><div class="ov-segments">'+segInfo.map(function(x,i){return'<a class="panel ov-segment is-'+x[4]+'" href="'+x[3]+'"><span class="ov-seg-icon">'+icon(x[0])+'</span><div><small>'+x[1]+'</small><strong>'+fmt(seg[i][0])+' client'+(seg[i][0]>1?'s':'')+'</strong><span>'+x[2]+(seg[i][0]?' · '+new Intl.NumberFormat('fr-FR',{maximumFractionDigits:1}).format(seg[i][1])+' tampon'+(seg[i][1]>=2?'s':'')+' en moyenne':'')+'</span></div></a>'}).join('')+'</div></section>'+
      '<section class="overview-lower"><section class="panel"><div class="panel-head"><div><h2>Activité récente</h2><p>Les derniers passages de vos clients.</p></div><a href="#visits" class="small-btn">Tout voir</a></div>'+visitsTable(state.visits.slice(0,6),'#visits')+'</section>'+
      '<div class="overview-side">'+(done<steps.length?'<section class="panel"><div class="panel-head" style="margin-bottom:0"><div><h2>Configuration</h2><p>'+done+' étape'+(done>1?'s':'')+' sur '+steps.length+' terminée'+(done>1?'s':'')+'</p></div></div><div class="sbx-progress" role="progressbar" aria-valuenow="'+pct+'" aria-valuemin="0" aria-valuemax="100" aria-label="Configuration du programme"><i style="width:'+pct+'%"></i></div><ul class="sbx-steps">'+steps.map(function(x){return'<li class="'+(x[0]?'done':'')+'"><i>'+(x[0]?icon('check'):'')+'</i>'+(x[0]||!x[2]?'<span>'+x[1]+'</span>':'<a href="'+x[2]+'">'+x[1]+'</a>')+(x[3]&&!x[0]?'<em class="sbx-required">Obligatoire</em>':'')+'</li>'}).join('')+'</ul></section>':'')+
      '<section class="panel ov-card-summary"><div class="panel-head"><div><h2>Votre carte</h2></div>'+badge(p.status||'configuring')+'</div><div class="ov-mini-card">'+window.LoyaltyCard.html({business_name:state.profile.business_name,name:p.name||'Ma carte de fidélité',reward_description:v.reward_description||'Votre récompense',terms:'',points_required:v.points_required||10,primary_color:p.primary_color,logo:state.profile.logo_url,placeholder:true,design:p.card_design,extra_rewards:v.extra_rewards},Math.min(3,(v.points_required||10)-1),true)+'</div><a class="health-row" href="#card"><span>Tampons</span><b>'+(v.points_required?v.points_required+' visites':'—')+'</b></a><a class="health-row" href="#card"><span>Récompense</span><b>'+esc(v.reward_description||'—')+'</b></a><a class="health-row" href="#customers"><span>Google Wallet</span><b>'+(p.wallet_enabled===false?'Désactivé':fmt(wTotal)+' carte'+(wTotal>1?'s':'')+' enregistrée'+(wTotal>1?'s':''))+'</b></a><a class="lp-secondary ov-edit" href="#card">Modifier tampons, récompense ou logo</a></section>'+
      (!state.staffMembership?window.StamupPacks.summary(state.features,memberCount)+(function(){var cs=creditSummary();return'<section class="panel"><div class="panel-head"><div><h2>Crédits</h2><p>Une photo, un prix, une affiche à changer ? L’équipe Stamup s’en charge.</p></div></div><p class="ov-credits"><strong>'+fmt(cs.remaining)+'</strong> '+(cs.remaining>1?'crédits disponibles':'crédit disponible')+(cs.renewsOn?'<small>Recharge le '+cs.renewsOn+'</small>':'')+'</p><a class="lp-secondary ov-edit" href="'+(featureEnabled('credits')?'#credits':'#card')+'">'+(featureEnabled('credits')?'Faire une demande':'Demander de l’aide depuis Ma carte')+'</a></section>'}()):'')+'</div></section>';
    bindChart();
    content.querySelector('[data-refresh]').onclick=function(){var b=this;b.disabled=true;load().then(function(){toast('Données actualisées')}).catch(function(x){toast('Actualisation impossible : '+x.message);b.disabled=false})};
  }
  function dashboardExtras(routeName){
    content.querySelectorAll('.empty-state').forEach(function(empty){if(empty.querySelector('.empty-icon'))return;var art=document.createElement('span');art.className='empty-icon';art.innerHTML=icon('inbox');empty.prepend(art)});
    if(routeName!=='overview')return;
    if(manualClient()){
      var modules=Object.keys(featureCopy).filter(function(r){return r!=='reviews'||featureIncluded(r)}).map(function(routeName){var copy=featureCopy[routeName],active=featureActive(routeName),included=featureIncluded(routeName),tag=active?'ACTIF':included?'INCLUS · À ACTIVER':'À ACTIVER',cta=active?'Ouvrir':included?'Activer':packOf(routeName)||'Demander l’activation';return'<a class="feature-discovery-card'+(active?' is-active':'')+'" href="#'+routeName+'"><span>'+icon(active?'check':'star')+'</span><div><small>'+tag+'</small><h3>'+esc(copy[0])+'</h3><p>'+esc(copy[1])+'</p><b>'+cta+' →</b></div></a>'}).join('');
      content.insertAdjacentHTML('beforeend','<section class="feature-discovery"><div class="ov-section-title"><h2>Tous les services Stamup</h2><p>Découvrez chaque module et activez ceux de votre espace en un clic.</p></div><div class="feature-discovery-grid">'+modules+'</div></section>');
    }
    var grid=content.querySelector('.admin-kpi-grid');if(!grid)return;var cards=[].slice.call(grid.children),key='sb-loyalty-card-order',saved=[];try{saved=JSON.parse(localStorage.getItem(key)||'[]')}catch(x){}if(saved.length)cards.sort(function(a,b){return saved.indexOf(a.querySelector('small').textContent)-saved.indexOf(b.querySelector('small').textContent)}).forEach(function(card){grid.appendChild(card)});var moving=null;grid.querySelectorAll('.stat-card').forEach(function(card){card.draggable=true;card.title='Glissez pour réorganiser';card.addEventListener('dragstart',function(){moving=card;card.classList.add('is-dragging')});card.addEventListener('dragover',function(ev){ev.preventDefault();if(!moving||moving===card)return;var box=card.getBoundingClientRect(),after=ev.clientX>box.left+box.width/2;grid.insertBefore(moving,after?card.nextSibling:card)});card.addEventListener('dragend',function(){card.classList.remove('is-dragging');moving=null;try{localStorage.setItem(key,JSON.stringify([].slice.call(grid.children).map(function(x){return x.querySelector('small').textContent})))}catch(x){}toast('Ordre du dashboard enregistré')})})
  }
  function render(quiet){var r=route(),view={overview:adminOverview,card:card,customers:customers,visits:visits,rewards:rewards,qr:qr,email:emailMarketingView,geopush:geopushView,reviews:reviews,protection:protection,settings:settings,push:pushView,magic:magicView,analytics:analytics,'seo-geo':seoGeo,'social-media':socialMedia,'content-calendar':contentCalendar,credits:creditsView,ads:adsView,chat:chatView,pack:packView}[r];dirty=false;content.classList.remove('is-ready');if(!quiet)content.classList.add('is-switching');document.querySelector('[data-page-title]').textContent=labels[r];document.title=labels[r]+' · Stamup';document.querySelectorAll('[data-route]').forEach(function(a){a.classList.toggle('active',a.dataset.route===r);if(a.dataset.route===r){var section=a.closest('.sbx-nav-section');if(section)section.classList.remove('is-collapsed')}});markNavVisited(r);if(customApprovalClient()&&featureKey(r)&&!customFeatureActive(r)){view();customActivationPreview(r)}else if(manualClient()&&featureKey(r)&&!featureActive(r))activationView(r);else view();dashboardExtras(r);var search=document.querySelector('[data-dashboard-search]');if(search){if(quiet)search.dispatchEvent(new Event('input'));else search.value=''}if(!quiet){document.body.classList.remove('menu-open');document.querySelectorAll('.sbx-menu[open]').forEach(function(d){d.open=false})}enhanceMotion(quiet)}
  // A tab left open keeps the code it was opened with: reload it when a newer dashboard is published,
  // but never while the shop is typing, recording, reading a window or has just used the page.
  function watchVersion(){
    if(window.Capacitor&&window.Capacitor.isNativePlatform&&window.Capacitor.isNativePlatform())return; // the app has its own updates
    var KEY='stamup_dashboard_reload',lastUse=Date.now(),lastCheck=0,newer='';
    ['pointerdown','keydown','scroll'].forEach(function(t){document.addEventListener(t,function(){lastUse=Date.now()},{passive:true,capture:true})});
    function busy(){
      var el=document.activeElement;
      return dirty||creditDraftFiles.length||document.querySelector('.ws-modal,dialog[open],.is-live,.is-loading,.sp-root.is-open')||(el&&/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)&&el.value);
    }
    function apply(idle){
      if(!newer||busy()||(!document.hidden&&!idle&&Date.now()-lastUse<60000))return;
      // One try per version, so a stale cache can never cause a reload loop.
      try{if(sessionStorage.getItem(KEY)===newer)return;sessionStorage.setItem(KEY,newer)}catch(x){return}
      location.reload();
    }
    async function check(back){
      if(Date.now()-lastCheck>60000){
        lastCheck=Date.now();
        try{
          var r=await fetch('/loyalty/dashboard/',{cache:'no-store'});if(!r.ok)return;
          var files=(await r.text()).match(/\/loyalty\/assets\/[\w.-]+\?v=\d+/g)||[];
          newer=files.some(function(f){return!document.querySelector('[src="'+f+'"],[href="'+f+'"]')})?files.join():'';
        }catch(x){return}
      }
      apply(back);
    }
    setTimeout(function(){check(true)},1500); // the browser may have opened a saved copy of the page
    setInterval(function(){check(false)},300000);
    window.addEventListener('pageshow',function(ev){if(ev.persisted)check(true)});
    document.addEventListener('visibilitychange',function(){if(!document.hidden)check(true)});
  }
  initSidebarSections();watchVersion();
  content.addEventListener('input',function(ev){if(!ev.target.closest('[data-poster]'))dirty=true});window.LoyaltyLive.soundButton(document.querySelector('[data-sound]'));document.querySelectorAll('[data-nav-toggle]').forEach(function(button){button.onclick=function(){var group=button.closest('.nav-group'),open=!group.classList.contains('is-open');group.classList.toggle('is-open',open);button.setAttribute('aria-expanded',String(open))}});
  window.addEventListener('hashchange',function(){if(/^#access=/.test(location.hash))location.reload();else{render();openSupportLink()}});document.querySelectorAll('[data-menu]').forEach(function(button){button.onclick=function(){document.body.classList.toggle('menu-open')}});var collapse=document.querySelector('[data-sidebar-collapse]');function setCollapsed(value){document.body.classList.toggle('sidebar-collapsed',value);collapse.setAttribute('aria-expanded',String(!value));collapse.setAttribute('aria-label',value?'Déployer le menu':'Réduire le menu');collapse.textContent=value?'›':'‹';try{localStorage.setItem('sb-loyalty-sidebar',value?'collapsed':'open')}catch(x){}}if(collapse){try{setCollapsed(localStorage.getItem('sb-loyalty-sidebar')==='collapsed')}catch(x){}collapse.onclick=function(){setCollapsed(!document.body.classList.contains('sidebar-collapsed'))}}var quickPanel=document.querySelector('[data-quick-panel]');function quick(open){document.body.classList.toggle('quick-panel-open',open);quickPanel.setAttribute('aria-hidden',String(!open))}document.querySelectorAll('[data-quick-open]').forEach(function(b){b.onclick=function(){quick(true)}});document.querySelectorAll('[data-quick-close]').forEach(function(b){b.onclick=function(){quick(false)}});quickPanel.querySelectorAll('a[href^="#"]').forEach(function(a){a.onclick=function(){quick(false)}});document.addEventListener('keydown',function(ev){if(ev.key==='Escape'){quick(false);document.querySelectorAll('.sbx-menu[open]').forEach(function(d){d.open=false})}if(ev.key==='/'&&!/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)&&!document.activeElement.isContentEditable){var sb=document.querySelector('[data-dashboard-search]');if(sb&&sb.offsetParent){ev.preventDefault();sb.focus()}}});document.addEventListener('click',function(ev){document.querySelectorAll('.sbx-menu[open]').forEach(function(d){if(!d.contains(ev.target)||ev.target.closest('a'))d.open=false})});var dashboardSearch=document.querySelector('[data-dashboard-search]');if(dashboardSearch)dashboardSearch.addEventListener('input',function(){var term=this.value.trim().toLowerCase();content.querySelectorAll('tbody tr').forEach(function(row){row.hidden=!!term&&!row.textContent.toLowerCase().includes(term)})});renderNotificationsMenu();async function logout(){await db.auth.signOut(adminView?{scope:'local'}:undefined);try{sessionStorage.removeItem(viewKey)}catch(x){}location.replace(adminView?'/loyalty/admin/':'/loyalty/')}document.querySelector('[data-logout]').onclick=logout;var accountLogout=document.querySelector('[data-account-logout]');if(accountLogout)accountLogout.onclick=logout;start().catch(function(e){content.innerHTML='<div class="notice error">Impossible de charger votre espace : '+esc(e.message)+'</div>'});
}());
