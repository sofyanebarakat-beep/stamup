// Shop dashboard: "Magic Avis" (#magic). Turns loyalty card visits into Google reviews:
// 1. the customer scans, 2. the card shows a review page (opened alone when a reward is used), 3. the next day one message on the
// phone, or one e-mail, asks for a review. Customers can also write to the shop.
// Everyone is asked the same way and nothing is offered in exchange, as Google requires.
(function(){
  'use strict';
  var ERRORS={review_url_required:'Ajoutez votre lien d’avis Google pour activer Magic Avis.',invalid_google_review_url:'Ce lien n’est pas un lien Google. Il commence par https://g.page/, https://search.google.com/ ou https://maps.app.goo.gl/.',invalid_goal:'L’objectif doit être compris entre 1 et 500 avis.',invalid_message:'Votre message doit contenir entre 10 et 400 caractères.'};
  function render(ctx){
    var box=ctx.box,db=ctx.db,s=ctx.state,esc=ctx.esc,a=s.automation||{},first=!a.establishment_id,shop=(s.profile&&s.profile.business_name)||'Votre commerce';
    var v=s.version||{},goal=Number(v.points_required)||10,reward=v.reward_description||'votre récompense',url=(s.profile&&s.profile.google_review_url)||'',on=!!(url&&a.google_review_enabled),days=Math.min(7,Math.max(1,Math.round((a.review_delay_minutes||1440)/1440)));
    var standard='Merci pour votre visite chez '+shop+'. Votre avis compte beaucoup pour nous et aide les prochains clients. Il ne prend qu’une minute.';
    function option(x,label,now){return'<option value="'+x+'"'+(x===now?' selected':'')+'>'+label+'</option>'}
    var visits=first?1:Number(a.review_after_visits)||1,visitList=[1,2,3,5,10];if(visitList.indexOf(visits)<0)visitList.push(visits);visitList.sort(function(x,y){return x-y});
    box.innerHTML=ctx.head('','Magic Avis','Vos clients fidèles deviennent vos avis Google, automatiquement.')+
      (s.program&&s.program.status==='active'?'':'<div class="sbx-banner warning">'+ctx.icon('alert')+'<div><strong>Votre carte n’est pas encore en ligne</strong><p>Magic Avis démarre avec les premiers scans. Terminez d’abord votre carte de fidélité.</p></div><a class="lp-secondary" href="#card">Ma carte</a></div>')+
      '<ol class="magic-steps"><li><b>Votre client scanne</b><span>Il reçoit son tampon comme d’habitude.</span></li><li><b>Sa carte demande un avis</b><span>Une page « Donner mon avis » s’ajoute à sa carte.</span></li><li><b>Un message le remercie</b><span>Le lendemain, une seule fois : sur son téléphone, sinon par e-mail.</span></li></ol>'+
      '<div data-magic-report><section class="panel"><p class="ws-muted" role="status">Chargement de vos résultats…</p></section></div><div data-magic-messages></div>'+
      '<div class="push-layout"><form class="panel google-rules" data-magic novalidate><div class="panel-head"><div><h2>Réglages</h2><p>Les mêmes pour tous vos clients.</p></div><span class="badge'+(on?' active':'')+'">'+(on?'Activé':'Désactivé')+'</span></div>'+
        '<label class="switch-field"><input type="checkbox" name="on"'+(on?' checked':'')+'><span></span><b>Activer Magic Avis</b><small>Ajoute la page « Donner mon avis » sur la carte de vos clients.</small></label>'+
        '<label class="switch-field"><input type="checkbox" name="push"'+(a.review_push_enabled===false?'':' checked')+'><span></span><b>Envoyer une notification sur le téléphone</b><small>Aux clients qui ont activé les notifications de leur carte.</small></label>'+
        '<label class="switch-field"><input type="checkbox" name="email"'+(a.review_email_enabled===false?'':' checked')+'><span></span><b>Envoyer un e-mail</b><small>Uniquement aux clients qui ont accepté les e-mails, et que le téléphone ne peut pas prévenir. Jamais les deux.</small></label>'+
        '<label class="switch-field"><input type="checkbox" name="rating"'+(a.show_google_rating?' checked':'')+(ctx.adminView?' disabled':'')+'><span></span><b>Afficher ma note Google sur la carte</b><small>'+(ctx.adminView?'Seul le client peut rendre sa note publique.':'Les nouveaux clients voient votre note et votre nombre d’avis avant de s’inscrire. Il faut une fiche Google reliée.')+'</small></label>'+
        '<div class="google-rule-form"><label>Lien d’avis Google<input type="url" name="url" inputmode="url" placeholder="https://g.page/r/…/review" value="'+esc(url)+'"></label><p class="ws-muted" data-magic-help>Dans Google, ouvrez votre fiche, puis « Demander des avis » et copiez le lien.</p>'+
          '<label>Demander un avis à partir de<select name="visits">'+visitList.map(function(x){return option(x,x===1?'la 1re visite':'la '+x+'e visite',visits)}).join('')+'</select></label>'+
          '<label>Envoyer le message<select name="days">'+[1,2,3,4,5,6,7].map(function(x){return option(x,x===1?'1 jour après la visite':x+' jours après la visite',days)}).join('')+'</select></label>'+
          '<label>Objectif d’avis par mois<input type="number" name="goal" min="1" max="500" inputmode="numeric" placeholder="Ex. 10" value="'+esc(a.review_goal||'')+'"></label><label>Texte de l’e-mail<textarea name="text" rows="4" maxlength="400">'+esc(a.review_message||standard)+'</textarea></label><p class="ws-muted">Ne promettez pas de cadeau en échange d’un avis : Google l’interdit et peut supprimer vos avis.</p></div>'+
        '<div class="google-actions"><button class="lp-primary" type="submit">Enregistrer</button></div><p class="lp-message" role="alert"></p></form>'+
      '<aside class="panel magic-preview" aria-label="Aperçu de l’e-mail"><p class="ws-muted">Aperçu de l’e-mail</p><div class="magic-mail"><small>'+esc(shop)+'</small><h3>Merci pour votre fidélité !</h3><p>Bonjour Marie,</p><p data-magic-text></p><div class="magic-card"><small>Votre carte de fidélité</small><strong>'+Math.min(3,goal)+' / '+goal+' tampons</strong><i><b style="width:'+Math.min(100,Math.round(3/goal*100))+'%"></b></i><span>Encore '+Math.max(0,goal-3)+' pour recevoir : <b>'+esc(reward)+'</b></span></div><em>Donner mon avis sur Google</em></div></aside></div>';
    var f=box.querySelector('[data-magic]'),say=f.querySelector('.lp-message'),text=f.elements.text,save=f.querySelector('[type=submit]');
    function preview(){box.querySelector('[data-magic-text]').textContent=(text.value.trim()||standard).replace(/\{pr[ée]nom\}/gi,'Marie')}
    preview();text.oninput=preview;f.addEventListener('input',function(){ctx.setDirty(true)});f.addEventListener('change',function(){ctx.setDirty(true)});
    f.onsubmit=async function(ev){
      ev.preventDefault();say.textContent='';save.disabled=true;
      var mine=text.value.trim(),r=await db.rpc('save_my_magic_reviews',{p_enabled:f.elements.on.checked,p_url:f.elements.url.value.trim(),p_after_visits:Number(f.elements.visits.value),p_email_enabled:f.elements.email.checked,p_delay_days:Number(f.elements.days.value),p_message:mine===standard?'':mine,p_push_enabled:f.elements.push.checked,p_goal:Number(f.elements.goal.value)||0,p_show_rating:f.elements.rating.checked});
      save.disabled=false;
      if(r.error){say.textContent=ERRORS[r.error.message]||'Vos réglages n’ont pas été enregistrés. Réessayez.';if(/url/.test(r.error.message))f.elements.url.focus();if(/goal/.test(r.error.message))f.elements.goal.focus();return}
      ctx.setDirty(false);ctx.toast(f.elements.on.checked?'Magic Avis est activé':'Magic Avis est désactivé');await ctx.reload();
    };
    // ---------- Results: real figures only ----------
    function number(n){return new Intl.NumberFormat('fr-FR').format(n)}
    function monthName(k,o){o.timeZone='UTC';var x=new Intl.DateTimeFormat('fr-FR',o).format(new Date(k+'-01T00:00:00Z'));return x.charAt(0).toUpperCase()+x.slice(1)}
    function step(label,n,most,help){return'<li><span>'+label+'<small>'+help+'</small></span><i><b style="width:'+(n&&most?Math.max(2,Math.min(100,n/most*100)):0)+'%"></b></i><strong>'+(n==null?'—':number(n))+'</strong></li>'}
    function chart(title,key,word,r){
      var last=r.months.length-1,all=key!=='reviews'||r.total==null||r.read>=r.total,first=r.first_review?r.first_review.slice(0,7):'9999';
      var list=r.months.map(function(x,i){var known=all||x.month>=first,n=x[key];return{value:known?n:0,known:known,now:i===last,full:monthName(x.month,{month:'long',year:'numeric'}),short:monthName(x.month,{month:'short'}),text:known?number(n)+' '+word(n):'Avis non lus',lines:[]}});
      var sum=list.reduce(function(n,x){return n+x.value},0);
      return'<section class="panel ov-chart-panel"><h3>'+title+'</h3><p class="ov-total"><strong data-value="'+sum+'">'+number(sum)+'</strong> '+word(sum)+' sur 12 mois</p>'+window.StamupGoogle.plot(title+' par mois',list)+(all?'':'<p class="google-chart-note">Calculé sur '+number(r.read)+' avis lus, sur '+number(r.total)+' au total.</p>')+'</section>';
    }
    function report(r){
      var el=box.querySelector('[data-magic-report]');if(!el)return;
      if(!r){el.innerHTML='<section class="panel"><p class="ws-muted">Vos résultats n’ont pas pu être chargés. Rechargez la page.</p></section>';return}
      var now=r.months[r.months.length-1],got=r.google?now.reviews:null,most=Math.max(r.asked,r.opened,got||0),target=Number(a.review_goal)||0,left=target-(got||0);
      var link=ctx.adminView?'Les avis Google de ce commerce ne sont pas partagés avec Stamup.':'<a href="#reviews">Reliez votre fiche Google</a> pour compter vos avis ici.';
      el.innerHTML='<div class="magic-results"><section class="panel"><div class="panel-head"><div><h2>Ce mois-ci</h2><p>De la visite à l’avis.</p></div></div><ol class="magic-funnel">'+
          step('Clients sollicités',r.asked,most,'Sur leur carte ou par message')+step('Ont ouvert Google',r.opened,most,'Depuis la carte ou l’e-mail')+step('Nouveaux avis Google',got,most,'Tous vos avis : Google ne dit pas qui a écrit')+'</ol>'+
          '<p class="ws-muted">'+number(r.planned)+' message'+(r.planned>1?'s':'')+' programmé'+(r.planned>1?'s':'')+' · depuis le début : '+number(r.sent_push)+' notification'+(r.sent_push>1?'s':'')+' et '+number(r.sent_email)+' e-mail'+(r.sent_email>1?'s':'')+' envoyés.'+(r.google?'':' '+link)+'</p></section>'+
        '<section class="panel magic-goal"><div class="panel-head"><div><h2>Objectif du mois</h2><p>'+monthName(now.month,{month:'long',year:'numeric'})+'</p></div></div>'+
          (!r.google?'<p class="ws-muted">'+link+'</p>':!target?'<p class="ws-muted">Choisissez un nombre d’avis par mois dans les réglages. Vous recevrez une alerte quand il est atteint.</p>':
            '<p class="magic-goal-figure"><strong>'+number(got)+'</strong> / '+number(target)+' avis</p><div class="magic-bar" role="progressbar" aria-label="Objectif du mois" aria-valuemin="0" aria-valuemax="'+target+'" aria-valuenow="'+Math.min(got,target)+'"><b style="width:'+Math.min(100,got/target*100)+'%"></b></div><p class="ws-muted">'+(left>0?'Encore '+number(left)+' avis pour atteindre votre objectif.':'Objectif atteint, bravo !')+'</p>')+'</section></div>'+
        '<h2 class="magic-title">Visites et avis, mois par mois</h2><div class="magic-charts">'+chart('Visites fidélité','visits',function(n){return n>1?'visites':'visite'},r)+
          (r.google?chart('Avis Google','reviews',function(){return'avis'},r):'<section class="panel"><h3>Avis Google</h3><p class="ws-muted">'+link+'</p></section>')+'</div>';
      el.querySelectorAll('.ov-chart-panel').forEach(function(x,i){ctx.chart(x,'magic-'+i,'Ce mois-ci')});
    }
    db.rpc('my_magic_report').then(function(r){report(r.error?null:r.data)},function(){report(null)});
    // ---------- Messages of the customers ----------
    var members={};(s.members||[]).forEach(function(m){members[m.id]=m});
    db.from('loyalty_customer_messages').select('id,membership_id,body,created_at,read_at').eq('establishment_id',ctx.clientId).order('created_at',{ascending:false}).limit(20).then(function(r){
      var el=box.querySelector('[data-magic-messages]');if(!el||r.error||!(r.data||[]).length)return;
      var fresh=r.data.filter(function(x){return!x.read_at});
      el.innerHTML='<section class="panel"><div class="panel-head"><div><h2>Messages de vos clients</h2><p>Écrits depuis leur carte, avec le bouton « Écrire au commerce ».</p></div>'+(fresh.length?'<span class="badge pending">'+fresh.length+' nouveau'+(fresh.length>1?'x':'')+'</span>':'')+'</div><div class="google-reviews">'+r.data.map(function(x){
        var m=members[x.membership_id]||{},who=[m.first_name,m.last_name].filter(Boolean).join(' ')||'Client';
        return'<article><header><b>'+esc(who)+'</b><time>'+new Intl.DateTimeFormat('fr-FR',{dateStyle:'medium',timeStyle:'short'}).format(new Date(x.created_at))+'</time>'+(x.read_at?'':'<span class="badge pending">Nouveau</span>')+'</header><p>'+esc(x.body)+'</p>'+(m.email?'<a class="lp-secondary google-reply" href="mailto:'+encodeURIComponent(m.email).replace('%40','@')+'?subject='+encodeURIComponent('Votre message à '+shop)+'">Répondre par e-mail</a>':'')+'</article>';
      }).join('')+'</div></section>';
      if(fresh.length&&!ctx.adminView)db.from('loyalty_customer_messages').update({read_at:new Date().toISOString()}).in('id',fresh.map(function(x){return x.id})).then(function(){},function(){});
    });
    // Google profile connected: its own review link is proposed.
    if(!url)db.from('client_google_locations').select('review_url').eq('client_id',ctx.clientId).eq('is_primary',true).maybeSingle().then(function(r){
      var link=r&&!r.error&&r.data&&r.data.review_url;if(!link||f.elements.url.value||!f.isConnected)return;
      f.elements.url.value=link;f.querySelector('[data-magic-help]').textContent='Lien trouvé sur votre fiche Google. Enregistrez pour l’utiliser.';
    });
  }
  window.StamupMagic={render:render};
})();
