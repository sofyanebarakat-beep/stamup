// Shop dashboard: "Magic Avis" (#magic). Turns loyalty card visits into Google reviews:
// 1. the customer scans, 2. the card shows a review page, 3. the next day one thank-you e-mail shows the stamps and asks for a review.
// Everyone is asked the same way and nothing is offered in exchange, as Google requires.
(function(){
  'use strict';
  var ERRORS={review_url_required:'Ajoutez votre lien d’avis Google pour activer Magic Avis.',invalid_google_review_url:'Ce lien n’est pas un lien Google. Il commence par https://g.page/, https://search.google.com/ ou https://maps.app.goo.gl/.',invalid_message:'Votre message doit contenir entre 10 et 400 caractères.'};
  function render(ctx){
    var box=ctx.box,db=ctx.db,s=ctx.state,esc=ctx.esc,a=s.automation||{},first=!a.establishment_id,shop=(s.profile&&s.profile.business_name)||'Votre commerce';
    var v=s.version||{},goal=Number(v.points_required)||10,reward=v.reward_description||'votre récompense',url=(s.profile&&s.profile.google_review_url)||'',on=!!(url&&a.google_review_enabled),days=Math.min(7,Math.max(1,Math.round((a.review_delay_minutes||1440)/1440)));
    var standard='Merci pour votre visite chez '+shop+'. Votre avis compte beaucoup pour nous et aide les prochains clients. Il ne prend qu’une minute.';
    function option(x,label,now){return'<option value="'+x+'"'+(x===now?' selected':'')+'>'+label+'</option>'}
    function card(label,key,more){return'<article class="stat-card"><small>'+label+'</small><strong data-magic-stat="'+key+'">—</strong><span>'+more+'</span></article>'}
    var visits=first?1:Number(a.review_after_visits)||1,visitList=[1,2,3,5,10];if(visitList.indexOf(visits)<0)visitList.push(visits);visitList.sort(function(x,y){return x-y});
    box.innerHTML=ctx.head('','Magic Avis','Vos clients fidèles deviennent vos avis Google, automatiquement.')+
      (s.program&&s.program.status==='active'?'':'<div class="sbx-banner warning">'+ctx.icon('alert')+'<div><strong>Votre carte n’est pas encore en ligne</strong><p>Magic Avis démarre avec les premiers scans. Terminez d’abord votre carte de fidélité.</p></div><a class="lp-secondary" href="#card">Ma carte</a></div>')+
      '<ol class="magic-steps"><li><b>Votre client scanne</b><span>Il reçoit son tampon comme d’habitude.</span></li><li><b>Sa carte demande un avis</b><span>Une page « Donner mon avis » s’ajoute à sa carte.</span></li><li><b>Un e-mail le remercie</b><span>Le lendemain : ses tampons, sa récompense et le bouton Google.</span></li></ol>'+
      '<section class="stats-grid magic-stats" aria-label="Résultats de Magic Avis">'+card('E-mails programmés','wait','Partent automatiquement')+card('E-mails envoyés','sent','Un seul par client')+card('Clients passés sur Google','click','Depuis la carte ou l’e-mail')+'</section>'+
      '<div class="push-layout"><form class="panel google-rules" data-magic novalidate><div class="panel-head"><div><h2>Réglages</h2><p>Les mêmes pour tous vos clients.</p></div><span class="badge'+(on?' active':'')+'">'+(on?'Activé':'Désactivé')+'</span></div>'+
        '<label class="switch-field"><input type="checkbox" name="on"'+(on?' checked':'')+'><span></span><b>Activer Magic Avis</b><small>Ajoute la page « Donner mon avis » sur la carte de vos clients.</small></label>'+
        '<label class="switch-field"><input type="checkbox" name="email"'+(a.review_email_enabled===false?'':' checked')+'><span></span><b>Envoyer l’e-mail de remerciement</b><small>Uniquement aux clients qui ont accepté les e-mails en créant leur carte, et qui n’ont pas déjà ouvert la page d’avis.</small></label>'+
        '<div class="google-rule-form"><label>Lien d’avis Google<input type="url" name="url" inputmode="url" placeholder="https://g.page/r/…/review" value="'+esc(url)+'"></label><p class="ws-muted" data-magic-help>Dans Google, ouvrez votre fiche, puis « Demander des avis » et copiez le lien.</p>'+
          '<label>Demander un avis à partir de<select name="visits">'+visitList.map(function(x){return option(x,x===1?'la 1re visite':'la '+x+'e visite',visits)}).join('')+'</select></label>'+
          '<label>Envoyer l’e-mail<select name="days">'+[1,2,3,4,5,6,7].map(function(x){return option(x,x===1?'1 jour après la visite':x+' jours après la visite',days)}).join('')+'</select></label>'+
          '<label>Votre message<textarea name="text" rows="4" maxlength="400">'+esc(a.review_message||standard)+'</textarea></label><p class="ws-muted">Ne promettez pas de cadeau en échange d’un avis : Google l’interdit et peut supprimer vos avis.</p></div>'+
        '<div class="google-actions"><button class="lp-primary" type="submit">Enregistrer</button></div><p class="lp-message" role="alert"></p></form>'+
      '<aside class="panel magic-preview" aria-label="Aperçu de l’e-mail"><p class="ws-muted">Aperçu de l’e-mail</p><div class="magic-mail"><small>'+esc(shop)+'</small><h3>Merci pour votre fidélité !</h3><p>Bonjour Marie,</p><p data-magic-text></p><div class="magic-card"><small>Votre carte de fidélité</small><strong>'+Math.min(3,goal)+' / '+goal+' tampons</strong><i><b style="width:'+Math.min(100,Math.round(3/goal*100))+'%"></b></i><span>Encore '+Math.max(0,goal-3)+' pour recevoir : <b>'+esc(reward)+'</b></span></div><em>Donner mon avis sur Google</em></div></aside></div>';
    var f=box.querySelector('[data-magic]'),say=f.querySelector('.lp-message'),text=f.elements.text,save=f.querySelector('[type=submit]');
    function preview(){box.querySelector('[data-magic-text]').textContent=(text.value.trim()||standard).replace(/\{pr[ée]nom\}/gi,'Marie')}
    preview();text.oninput=preview;f.addEventListener('input',function(){ctx.setDirty(true)});f.addEventListener('change',function(){ctx.setDirty(true)});
    f.onsubmit=async function(ev){
      ev.preventDefault();say.textContent='';save.disabled=true;
      var mine=text.value.trim(),r=await db.rpc('save_my_magic_reviews',{p_enabled:f.elements.on.checked,p_url:f.elements.url.value.trim(),p_after_visits:Number(f.elements.visits.value),p_email_enabled:f.elements.email.checked,p_delay_days:Number(f.elements.days.value),p_message:mine===standard?'':mine});
      save.disabled=false;
      if(r.error){say.textContent=ERRORS[r.error.message]||'Vos réglages n’ont pas été enregistrés. Réessayez.';if(/url/.test(r.error.message))f.elements.url.focus();return}
      ctx.setDirty(false);ctx.toast(f.elements.on.checked?'Magic Avis est activé':'Magic Avis est désactivé');await ctx.reload();
    };
    // Real results only. A failed reading leaves the dash.
    function put(key,n){var el=box.querySelector('[data-magic-stat="'+key+'"]');if(el&&n!=null)el.textContent=new Intl.NumberFormat('fr-FR').format(n)}
    function count(list){return db.from('loyalty_email_events').select('id',{count:'exact',head:true}).eq('establishment_id',ctx.clientId).eq('event_type','google_review').in('status',list).then(function(r){return r.error?null:r.count})}
    count(['pending','processing','failed']).then(function(n){put('wait',n)});count(['sent']).then(function(n){put('sent',n)});
    put('click',(s.members||[]).filter(function(m){return m.review_clicked_at}).length);
    // Google profile connected: its own review link is proposed.
    if(!url)db.from('client_google_locations').select('review_url').eq('client_id',ctx.clientId).eq('is_primary',true).maybeSingle().then(function(r){
      var link=r&&!r.error&&r.data&&r.data.review_url;if(!link||f.elements.url.value||!f.isConnected)return;
      f.elements.url.value=link;f.querySelector('[data-magic-help]').textContent='Lien trouvé sur votre fiche Google. Enregistrez pour l’utiliser.';
    });
  }
  window.StamupMagic={render:render};
})();
