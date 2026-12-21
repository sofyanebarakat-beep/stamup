// Online support window of the shop dashboard: round Stamup button, home, conversation and credit requests.
// client.js calls sync() after each load; the conversation is the same one as in Super admin > Support en ligne.
window.StamupSupport=(function(){'use strict';
  var HELP='https://stamup.app/aide/',LOGO='/images/stamup-brand/icons/butterfly-';
  // Sections of the help centre, always available. Stamup adds its own resources from the super admin.
  var GUIDES=[
    ['Créer votre carte de fidélité','bien-demarrer/#carte'],['Imprimer et afficher votre QR code','bien-demarrer/#qr-code'],['Valider les visites','utilisation-quotidienne/#visites'],['Demander des avis Google','utilisation-quotidienne/#avis-google'],
    ['Découvrir votre tableau de bord','bien-demarrer/#tableau-de-bord'],['Mettre votre carte en ligne','bien-demarrer/#mise-en-ligne'],['Accueillir vos premiers clients','bien-demarrer/#premiers-clients'],
    ['Remettre une récompense','utilisation-quotidienne/#recompenses'],['Suivre vos clients','utilisation-quotidienne/#clients'],['Modifier votre offre','utilisation-quotidienne/#modifier'],
    ['Envoyer une notification push','aller-plus-loin/#notifications'],['Cibler le bon public','aller-plus-loin/#cibler'],['Activer le parrainage','aller-plus-loin/#parrainage'],['Protéger votre carte contre les faux scans','aller-plus-loin/#anti-fraude'],['L’application Stamup Business','aller-plus-loin/#application'],
    ['Je n’arrive pas à me connecter','problemes-frequents/#connexion'],['Le QR code ne s’ouvre pas chez un client','problemes-frequents/#scan'],['Position introuvable ou pas assez précise','problemes-frequents/#position'],['Un client a changé de téléphone ou perdu sa carte','problemes-frequents/#carte-perdue'],['Données clients et suppression d’une carte','problemes-frequents/#donnees']
  ].map(function(g){return{title:g[0],url:HELP+g[1]}});
  var STATUS={pending:'En attente',in_progress:'En cours',in_review:'Prêt à vérifier',completed:'Terminée',cancelled:'Annulée'};
  var P={close:'<path d="M18 6 6 18M6 6l12 12"/>',send:'<path d="M22 2 11 13M22 2l-7 20-4-9-9-4Z"/>',search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',next:'<path d="m9 18 6-6-6-6"/>',back:'<path d="m15 18-6-6 6-6"/>',home:'<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',chat:'<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',list:'<path d="M9 6h12M9 12h12M9 18h12M4 6h.01M4 12h.01M4 18h.01"/>',doc:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17h5"/>'};
  var ctx=null,root=null,panel=null,button=null,tab='home',open=false,article=null,query='',resources=null,lastUnread=null,lastList='',timer=null,sending=false;
  function ic(n){return'<svg class="i" viewBox="0 0 24 24" aria-hidden="true">'+P[n]+'</svg>'}
  function e(v){return ctx.esc(v)}
  function text(v){return e(v).replace(/https?:\/\/[^\s<]+/g,function(u){return'<a href="'+u+'" target="_blank" rel="noopener">'+u+'</a>'}).replace(/\n/g,'<br>')}
  function when(v){return new Intl.DateTimeFormat('fr-FR',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}).format(new Date(v))}
  // The calendar and Social Media pages use the same table with a [TAG]: those have their own place.
  function plain(m){return!/^\[(CAL|SOCIAL)_/.test(String(m.body||''))}
  function messages(){return(ctx.state.chatMessages||[]).filter(plain)}
  function unread(){return messages().filter(function(m){return m.sender_role==='admin'&&!m.read_by_client})}
  function requests(){return ctx.state.creditRequests||[]}
  function $(s){return panel.querySelector(s)}
  function chip(s){return'<span class="sp-chip is-'+e(s)+'">'+e(STATUS[s]||s)+'</span>'}
  function norm(v){return String(v||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’']/g,' ')}

  function build(){
    root=document.createElement('div');root.className='sp-root';
    root.innerHTML='<section class="sp-panel" id="sp-panel" role="dialog" aria-label="Support Stamup" tabindex="-1" hidden>'+
      '<div class="sp-body" data-sp-body></div>'+
      '<nav class="sp-tabs" aria-label="Support">'+[['home','home','Accueil'],['messages','chat','Messages'],['requests','list','Demandes']].map(function(t){return'<button type="button" data-sp-tab="'+t[0]+'">'+ic(t[1])+'<span>'+t[2]+'</span><b data-sp-count="'+t[0]+'" hidden></b></button>'}).join('')+'</nav></section>'+
      '<button type="button" class="sp-button" aria-label="Ouvrir le support Stamup" aria-expanded="false" aria-controls="sp-panel"><img src="'+LOGO+'black.svg" alt="" width="34" height="26">'+ic('close')+'<b data-sp-unread hidden></b></button>';
    document.body.appendChild(root);document.body.classList.add('has-support');
    panel=root.querySelector('.sp-panel');button=root.querySelector('.sp-button');
    button.onclick=function(){open?close():show(unread().length?'messages':'home')};
    panel.addEventListener('click',function(ev){
      var t=ev.target.closest('[data-sp-tab],[data-sp-close],[data-sp-back],[data-sp-article],[data-sp-credit],[data-sp-new]');if(!t)return;
      if(t.dataset.spTab){article=null;tab=t.dataset.spTab;draw();panel.focus()}
      else if(t.hasAttribute('data-sp-close'))close();
      else if(t.hasAttribute('data-sp-back')){article=null;draw()}
      else if(t.dataset.spArticle){article=(resources||[]).find(function(r){return r.id===t.dataset.spArticle})||null;draw();$('[data-sp-body]').scrollTop=0}
      else{ctx.openCredit(t.dataset.spCredit||'');if(window.innerWidth<=640)close()}
    });
    document.addEventListener('keydown',function(ev){if(ev.key==='Escape'&&open&&!document.querySelector('.ws-modal,dialog[open]'))close()});
  }
  function show(name){
    if(!root)return false;
    open=true;tab=name||'home';article=null;panel.hidden=false;root.classList.add('is-open');document.body.classList.add('support-open');
    button.setAttribute('aria-expanded','true');button.setAttribute('aria-label','Fermer le support Stamup');
    draw();panel.focus();loadResources();clearInterval(timer);timer=setInterval(poll,10000);poll();return true;
  }
  function close(){
    open=false;clearInterval(timer);panel.hidden=true;root.classList.remove('is-open');document.body.classList.remove('support-open');
    button.setAttribute('aria-expanded','false');button.setAttribute('aria-label','Ouvrir le support Stamup');button.focus();
  }
  function bar(title,sub){return'<header class="sp-bar"><img src="'+LOGO+'black.svg" alt="" width="28" height="21"><div><strong>'+title+'</strong><small>'+sub+'</small></div><button type="button" data-sp-close aria-label="Fermer">'+ic('close')+'</button></header>'}

  function draw(){
    var box=$('[data-sp-body]');panel.dataset.tab=tab;lastList='';
    panel.querySelectorAll('[data-sp-tab]').forEach(function(b){if(b.dataset.spTab===tab)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
    if(article)box.innerHTML='<header class="sp-bar"><button type="button" data-sp-back aria-label="Retour">'+ic('back')+'</button><div><strong>'+e(article.title)+'</strong></div><button type="button" data-sp-close aria-label="Fermer">'+ic('close')+'</button></header><article class="sp-article"><p>'+text(article.body)+'</p>'+(article.url?'<a class="sp-cta" href="'+e(article.url)+'" target="_blank" rel="noopener">Ouvrir le lien</a>':'')+'</article>';
    else if(tab==='messages')drawMessages(box);else if(tab==='requests')drawRequests(box);else drawHome(box);
    counts();
  }
  function drawHome(box){
    var reqs=requests(),left=ctx.creditsLeft();
    box.innerHTML='<header class="sp-hero"><div class="sp-hero-top"><span class="sp-logo"><img src="'+LOGO+'yellow.svg" alt="Stamup" width="30" height="23"></span><button type="button" data-sp-close aria-label="Fermer">'+ic('close')+'</button></div><h2>Bonjour '+e(ctx.state.profile.business_name||'')+' 👋</h2><p>Comment pouvons-nous vous aider ?</p></header>'+
      '<div class="sp-cards"><button type="button" class="sp-card sp-write" data-sp-tab="messages"><span><strong>Envoyez-nous un message</strong><small>Réponse en général en quelques heures</small></span>'+ic('send')+'</button>'+
      '<section class="sp-card"><div class="sp-card-head"><strong>Demandes de crédits</strong><small>'+e(left)+(left>1?' crédits':' crédit')+' à utiliser'+'</small></div>'+
        (reqs.length?'<div class="sp-rows">'+reqs.slice(0,3).map(function(r){return'<button type="button" class="sp-row" data-sp-tab="requests"><span>'+e(r.title)+'</span>'+chip(r.status)+'</button>'}).join('')+'</div>':'<p class="sp-note">Une photo, un prix, une affiche à changer ? L’équipe Stamup s’en charge.</p>')+
        '<button type="button" class="sp-link" '+(reqs.length?'data-sp-tab="requests">Suivre mes demandes':'data-sp-new>Faire une demande')+'</button></section>'+
      '<section class="sp-card"><div class="sp-card-head"><strong>Ressources</strong></div><label class="sp-search"><span class="sbx-sr">Rechercher un article</span><input type="search" placeholder="Rechercher un article…" value="'+e(query)+'" data-sp-search>'+ic('search')+'</label><div class="sp-rows" data-sp-results></div><a class="sp-link" href="'+HELP+'" target="_blank" rel="noopener">Toutes les ressources</a></section></div>';
    $('[data-sp-search]').oninput=function(){query=this.value;results()};results();
  }
  function results(){
    var box=$('[data-sp-results]');if(!box)return;
    var words=norm(query).split(/\s+/).filter(Boolean),own=resources||[],all=own.concat(GUIDES);
    var found=words.length?all.filter(function(r){var h=norm(r.title+' '+(r.summary||'')+' '+(r.body||''));return words.every(function(w){return h.indexOf(w)>=0})}).slice(0,8):all.slice(0,Math.max(4,Math.min(own.length,6)));
    box.innerHTML=found.map(function(r){var inner='<span>'+e(r.title)+(r.summary?'<small>'+e(r.summary)+'</small>':'')+'</span>'+ic('next');return r.body?'<button type="button" class="sp-row" data-sp-article="'+e(r.id)+'">'+inner+'</button>':'<a class="sp-row" href="'+e(r.url)+'" target="_blank" rel="noopener">'+inner+'</a>'}).join('')||'<p class="sp-note">Aucun article trouvé. Écrivez-nous, nous vous répondrons.</p>';
  }
  function drawMessages(box){
    box.innerHTML=bar('Équipe Stamup','Réponse en général en quelques heures')+'<div class="sp-thread" data-sp-thread role="log" aria-live="polite"></div>'+
      (ctx.adminView?'<p class="sp-note sp-foot">Vue administrateur : répondez depuis Super admin, « Support en ligne ».</p>':'<form class="sp-form"><label class="sbx-sr" for="sp-text">Votre message</label><textarea id="sp-text" name="body" rows="1" maxlength="4000" required placeholder="Écrivez votre message…"></textarea><button type="submit" aria-label="Envoyer">'+ic('send')+'</button><p class="sp-error" role="alert" hidden></p></form>');
    thread();
    var form=$('.sp-form');if(!form)return;
    var ta=form.elements.body;ta.value=draft();
    ta.oninput=function(){draft(ta.value);grow()};
    ta.onkeydown=function(ev){if(ev.key==='Enter'&&!ev.shiftKey&&!ev.isComposing){ev.preventDefault();form.requestSubmit()}};
    function grow(){ta.style.height='auto';ta.style.height=Math.min(ta.scrollHeight+2,120)+'px'}grow();
    form.onsubmit=async function(ev){
      ev.preventDefault();var body=ta.value.trim(),err=form.querySelector('.sp-error'),btn=form.querySelector('button');if(!body||sending)return;
      sending=true;btn.disabled=true;err.hidden=true;
      var r;try{r=await ctx.db.rpc('send_support_message',{p_body:body})}catch(x){r={error:x}}
      sending=false;btn.disabled=false;
      if(r.error){err.hidden=false;err.textContent=/too_many/.test(r.error.message)?'Trop de messages envoyés. Réessayez dans quelques minutes.':'Message non envoyé. Vérifiez votre connexion et réessayez.';return}
      if(ta.value.trim()===body){ta.value='';draft('');grow()}
      if(r.data&&r.data.id)add([r.data]);thread();await poll();
    };
  }
  var draftText='';function draft(v){if(v!==undefined)draftText=v;return draftText}
  function thread(){
    var box=$('[data-sp-thread]');if(!box)return;var list=messages(),key=list.map(function(m){return m.id}).join();
    if(key!==lastList||!box.children.length){
      lastList=key;
      box.innerHTML='<div class="sp-msg is-them"><p>Bonjour 👋 Une question, un souci, une idée ? Écrivez-nous ici, la réponse arrivera dans cette fenêtre.</p></div>'+list.map(function(m){var me=m.sender_role==='client';return'<div class="sp-msg '+(me?'is-me':'is-them')+'"><p>'+text(m.body)+'</p><time>'+(me?'':'Équipe Stamup · ')+when(m.created_at)+'</time></div>'}).join('');
      box.scrollTop=box.scrollHeight;
    }
    var news=unread();
    if(news.length&&open&&!document.hidden&&!ctx.adminView)ctx.db.rpc('mark_support_messages_read').then(function(r){if(r.error)return;(ctx.state.chatMessages||[]).forEach(function(m){m.read_by_client=true});counts();ctx.onRead()},function(){});
  }
  function drawRequests(box){
    var reqs=requests(),steps=['pending','in_progress','in_review','completed'];
    box.innerHTML=bar('Mes demandes','Suivez vos demandes de crédits')+'<div class="sp-cards sp-list">'+(reqs.length?reqs.map(function(r,i){
      var at=steps.indexOf(r.status);
      return'<details class="sp-card sp-req"'+(i===0?' open':'')+'><summary><span><strong>'+e(r.title)+'</strong><small>'+when(r.created_at)+'</small></span>'+chip(r.status)+'</summary>'+
        (at>=0?'<div class="sp-steps" role="img" aria-label="Étape '+(at+1)+' sur 4 : '+STATUS[r.status]+'">'+steps.map(function(s,n){return'<i class="'+(n<=at?'on':'')+'"></i>'}).join('')+'</div>':'')+
        (r.admin_reply?'<div class="sp-reply"><small>Réponse de l’équipe Stamup</small><p>'+text(r.admin_reply)+'</p></div>':'<p class="sp-note">Votre demande est bien arrivée. La réponse s’affichera ici.</p>')+
        '<button type="button" class="sp-link" data-sp-credit="'+e(r.id)+'">'+(r.status==='in_review'?'Vérifier et confirmer':'Voir le détail')+'</button></details>'}).join(''):'<section class="sp-card"><p class="sp-note">Aucune demande pour le moment.</p></section>')+
      '<button type="button" class="sp-cta" data-sp-new>Nouvelle demande</button></div>';
  }
  function add(rows){
    var list=ctx.state.chatMessages||(ctx.state.chatMessages=[]);
    rows.forEach(function(r){var i=list.findIndex(function(m){return m.id===r.id});if(i<0)list.push(r);else list[i]=r});
    list.sort(function(a,b){return a.created_at<b.created_at?-1:a.created_at>b.created_at?1:0});
  }
  async function poll(){
    if(!open||document.hidden||!ctx||!ctx.state.session)return;
    try{var r=await ctx.db.from('client_support_messages').select('*').eq('client_id',ctx.state.session.user.id).order('created_at',{ascending:false}).limit(50);if(!r.error&&r.data){add(r.data);thread();counts()}}catch(x){}
  }
  async function loadResources(){
    if(resources)return;
    try{var r=await ctx.db.from('support_resources').select('id,title,summary,body,url').eq('published',true).order('position').order('created_at');if(!r.error){resources=r.data||[];if(open&&tab==='home'&&!article)results()}}catch(x){}
  }
  function counts(){
    var n=unread().length,ready=requests().filter(function(r){return r.status==='in_review'}).length,all=n+ready,b=button.querySelector('[data-sp-unread]');
    function set(node,v){if(node){node.textContent=v>9?'9+':v;node.hidden=!v}}
    set(b,all);set($('[data-sp-count=messages]'),n);set($('[data-sp-count=requests]'),ready);
    if(lastUnread!==null&&n>lastUnread&&!open)ctx.toast('Nouveau message de l’équipe Stamup');lastUnread=n;
  }
  // Called after every load of the dashboard. Staff accounts have no conversation of their own.
  function sync(next){
    ctx=next;if(ctx.state.staffMembership||!ctx.state.session){if(root){root.remove();root=null;document.body.classList.remove('has-support','support-open');open=false}return}
    if(!root)build();
    counts();
    if(!open)return;
    if(tab==='messages')thread();
    else if(!article&&!panel.contains(document.activeElement.closest('input,summary,button,a'))){var box=$('[data-sp-body]'),top=box.scrollTop;if(tab==='home'){draw();box.scrollTop=top}}
  }
  return{sync:sync,open:show,close:close,ready:function(){return!!root}};
})();
