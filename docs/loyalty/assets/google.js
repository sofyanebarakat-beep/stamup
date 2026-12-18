// Google Business Profile connection: the panel in "Avis Google", the return page and the list in the Super Admin.
// Everything goes through the google-* Edge Functions. No Google token, code verifier or secret ever reaches this file.
window.StamupGoogle=(function(){
  'use strict';
  function esc(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
  function date(v){return v?new Intl.DateTimeFormat('fr-FR',{dateStyle:'medium',timeStyle:'short'}).format(new Date(v)):'—'}
  // What the shop reads. An unknown code gives the general sentence, never the code itself.
  var MESSAGES={
    invalid_state:'Cette demande de connexion a expiré. Cliquez à nouveau sur « Connecter mon compte Google ».',
    scope_missing:'L’autorisation « Gérer votre fiche d’établissement » n’a pas été cochée. Recommencez et cochez la case sur la page de Google.',
    google_unavailable:'Google ne répond pas pour le moment. Réessayez dans quelques minutes.',
    admin_policy_enforced:'L’administrateur de votre compte Google professionnel bloque cette connexion. Demandez-lui d’autoriser Stamup.',
    org_internal:'Ce compte Google n’est pas autorisé. Choisissez un autre compte.',
    configuration_required:'La connexion à Google n’est pas encore disponible. L’équipe Stamup termine la configuration.',
    feature_not_enabled:'Le module Avis Google n’est pas activé pour votre commerce.',
    owner_required:'Seul le titulaire du compte peut gérer la connexion Google.',
    sync_too_soon:'Vos établissements viennent d’être vérifiés. Réessayez dans quelques minutes.',
    google_connection_changed:'Votre connexion Google a changé entre-temps. Réessayez.',
    google_access_not_active:'La connexion à Google n’est plus active. Reconnectez votre compte.',
    google_not_connected:'Aucun compte Google n’est connecté.',
    forbidden:'Votre compte Stamup n’a pas le droit de faire cette connexion.',
    managed_by_stamup:'Votre fiche est gérée par l’équipe Stamup, qui choisit l’établissement.',
    auth_required:'Votre session Stamup a expiré. Reconnectez-vous, puis recommencez.'};
  function message(code){return MESSAGES[code]||'La connexion à Google n’a pas abouti. Réessayez, ou écrivez à contact@sbmarketing.fr.'}

  // Why the businesses could not be read although the account is connected: [badge, label, text for the shop, text for the Super Admin].
  var WAITING='Votre compte est bien connecté. Google doit encore valider l’accès de Stamup à ses services : vos établissements apparaîtront ensuite automatiquement. Vous n’avez rien à faire.';
  var SYNC={
    api_approval_pending:['configuring','En attente de Google',WAITING,'Accès à l’API en attente de validation par Google (quota à 0)'],
    api_disabled:['configuring','En attente de Google',WAITING,'API Google à activer dans Google Cloud'],
    permission_denied:['rejected','Droits insuffisants','Ce compte Google n’a pas les droits nécessaires sur une fiche d’établissement. Demandez au propriétaire de la fiche de vous ajouter comme administrateur, ou reconnectez le compte qui la gère.','Le compte Google n’a pas les droits sur la fiche'],
    google_rate_limited:['pending','Google occupé','Google reçoit trop de demandes pour le moment. Une nouvelle vérification aura lieu automatiquement.','Quota Google dépassé'],
    google_unavailable:['pending','Google ne répond pas','Google ne répond pas pour le moment. Une nouvelle vérification aura lieu automatiquement.','Google ne répondait pas']};
  function syncError(code){return code?SYNC[code]||['rejected','Erreur','Vos établissements n’ont pas pu être vérifiés. Réessayez plus tard, ou écrivez à contact@sbmarketing.fr.',ERRORS[code]||code]:null}
  function name(l){return l.title||l.address||'Établissement sans nom'}

  async function call(db,name,body){
    var r=await db.functions.invoke('google-'+name,{body:body||{}});
    if(!r.error)return r.data;
    var out=null;try{out=await r.error.context.json()}catch(x){}
    var error=new Error((out&&out.error)||'unreachable');error.code=error.message;throw error;
  }

  // ---------- Client Dashboard ----------
  var last=null,lastAt=0,shared=null,own=false,figures=null,filter='',history={},gTab=1,gPeriod='year',gCursor=null,mStar=0,mCursor=null,rules=null; // history: daily statistics read live from Google, kept only while the page is open // own: the opened shop belongs to the Super Admin's own account. shared: the shop lets Stamup see its Google reviews; null while unknown
  // Result brought back by the return page: #reviews?google=connected. Read once.
  function returned(){
    var m=/^#reviews\?google=([a-z0-9_]{1,60})$/.exec(location.hash);if(!m)return null;
    history.replaceState(null,'',location.pathname+'#reviews');last=null;
    return m[1]==='connected'?{ok:true,text:'Votre compte Google est connecté.'}:m[1]==='cancelled'?{text:'Connexion annulée. Rien n’a été modifié.'}:{error:true,text:message(m[1])};
  }
  function number(v){return new Intl.NumberFormat('fr-FR').format(v)}
  // Same bars as Analytics. x: value, known, now, future, full, short, text, lines. The scale has four equal steps.
  function plot(name,list,dense){
    var max=Math.max.apply(null,list.map(function(x){return x.value})),ten=Math.pow(10,String(Math.ceil(max/4)).length-1),unit=max<=4?1:max<=8?2:max<=20?5:max<=40?10:Math.ceil(max/4/ten*2)/2*ten,top=unit*4,short=new Intl.NumberFormat('fr-FR',{notation:top>=10000?'compact':'standard'});
    return'<div class="ov-chart" role="region" aria-label="'+esc(name)+'"><div class="ov-grid" aria-hidden="true">'+[4,3,2,1,0].map(function(i){return'<span><em>'+short.format(unit*i)+'</em></span>'}).join('')+'</div><div class="ov-bars" style="--n:'+list.length+'">'+
      list.map(function(x,i){
        var v=x.value,lines=x.lines.filter(Boolean);
        return'<button type="button"'+(x.known?' data-v="'+number(v)+'"':'')+' class="ov-bar'+(v?'':' is-zero')+(x.known?'':' is-future')+(x.now?' is-now':'')+(dense?' is-dense':'')+(i<2?' tip-l':i>=list.length-2?' tip-r':'')+'" aria-label="'+esc([x.full+' : '+x.text].concat(lines).join('. '))+'"><i style="height:'+(v?Math.max(3,v/top*100):0)+'%"></i><span class="ov-tip"><small>'+esc(x.full)+'</small><b>'+x.text+'</b>'+lines.map(function(l){return'<span>'+l+'</span>'}).join('')+'</span><em>'+esc(x.short)+'</em></button>';
      }).join('')+'</div></div>';
  }
  function mount(box,o){
    var notice=returned(),native=!!(window.Capacitor&&window.Capacitor.isNativePlatform&&window.Capacitor.isNativePlatform());
    var blocked=o.adminView?'Vous consultez l’espace de ce client. Pour connecter ou déconnecter sa fiche Google, utilisez la page « Client features » du Super Admin.':native?'Pour connecter votre compte, ouvrez stamup.app dans le navigateur de votre téléphone ou de votre ordinateur.':'';
    function button(action,label,kind){return'<button class="'+kind+'" type="button" data-google="'+action+'"'+(blocked&&action!=='choose'&&action!=='sync'?' disabled':'')+'>'+label+'</button>'}
    function draw(state){
      var s=state.status,view={
        loading:['','Vérification…','Vérification de la connexion à Google…',''],
        error:['rejected','Indisponible','Impossible de vérifier la connexion à Google pour le moment.','<button class="lp-secondary" type="button" data-google="retry">Réessayer</button>'],
        configuration_required:['configuring','Configuration requise',message('configuration_required'),'<button class="lp-primary" type="button" disabled>Connecter mon compte Google</button>'],
        not_connected:['','Non connecté','Connectez le compte Google qui gère la fiche de votre commerce. Vous choisissez le compte sur la page de Google : Stamup ne voit jamais votre mot de passe.',button('connect','Connecter mon compte Google','lp-primary')],
        connected:['active','Connecté','Votre compte Google est relié à Stamup. Vos avis sont relus toutes les heures, vos statistiques une fois par jour.',button('sync','Actualiser','lp-secondary')+button('connect','Reconnecter Google','lp-secondary')+button('disconnect','Déconnecter Google','google-quiet')],
        reconnect_required:['rejected','Autorisation expirée','Google n’accepte plus l’accès de Stamup : il a expiré ou a été retiré. Reconnectez le même compte pour continuer.',button('connect','Reconnecter Google','lp-primary')+button('disconnect','Déconnecter Google','google-quiet')]
      }[s]||null;
      if(!view)return draw({status:'error'});
      var managed=!!state.by_stamup;
      if(managed&&s==='connected')view=['active','Connecté','L’équipe Stamup a relié votre fiche avec son propre compte Google. Vous n’avez rien à faire. Vos avis sont relus toutes les heures, vos statistiques une fois par jour.',button('sync','Actualiser','lp-secondary')+button('connect','Utiliser mon compte Google','lp-secondary')+button('disconnect','Déconnecter Google','google-quiet')];
      if(managed&&s==='reconnect_required')view=['pending','À renouveler','L’équipe Stamup doit renouveler son accès à votre fiche Google. Vous pouvez aussi connecter votre propre compte.',button('connect','Utiliser mon compte Google','lp-secondary')+button('disconnect','Déconnecter Google','google-quiet')];
      var account=s==='connected'||s==='reconnect_required',problem=s==='connected'?syncError(state.sync_error):null;
      if(problem)view=[problem[0],problem[1],managed&&problem[0]==='rejected'?'La lecture de votre fiche Google a échoué. L’équipe Stamup gère cette connexion : écrivez à contact@sbmarketing.fr si cela dure.':problem[2],view[3]];
      box.setAttribute('aria-busy',String(s==='loading'));
      box.innerHTML='<section class="panel google-panel is-'+s+'"><div class="panel-head"><div><h2>'+(s==='not_connected'||s==='configuration_required'?'Reliez votre fiche Google':'Votre fiche Google')+'</h2><p>'+view[2]+'</p></div><span class="badge '+view[0]+'" data-google-status="'+s+'">'+view[1]+'</span></div>'+
        (notice?'<div class="notice'+(notice.error?' error':'')+'" role="'+(notice.error?'alert':'status')+'">'+esc(notice.text)+'</div>':'')+
        (account?facts(state):'')+(s==='not_connected'?'<ol class="google-steps"><li><b>Connectez</b> le compte Google de votre fiche</li><li><b>Choisissez</b> votre établissement</li><li><b>Suivez</b> l’état de la connexion ici</li></ol>':'')+
        (s==='connected'&&state.last_error_code&&!problem?'<p class="ws-muted">Google ne répond pas correctement en ce moment. L’équipe Stamup est informée, vous n’avez rien à faire.</p>':'')+
        (s==='connected'&&shared!=null?'<label class="switch-field google-share"><input type="checkbox" data-google-share'+(shared?' checked':'')+(o.adminView&&!own?' disabled':'')+'><span></span><b>Partager mes avis et statistiques Google avec Stamup</b><small>Notre équipe pourra les voir pour vous conseiller. Vous pouvez changer d’avis à tout moment.</small></label>':'')+
        (view[3]?'<div class="google-actions">'+view[3]+'</div>':'')+
        (blocked&&s!=='loading'&&s!=='error'?'<p class="ws-muted">'+blocked+'</p>':'')+'<p class="lp-message" role="alert" data-google-message></p></section>';
      box.querySelectorAll('[data-google]').forEach(function(b){b.onclick=function(){({connect:connect,disconnect:disconnect,retry:refresh,sync:sync,choose:choose})[b.dataset.google](b)}});
      var share=box.querySelector('[data-google-share]');if(share)share.onchange=async function(){
        share.disabled=true;var r=await o.db.rpc('save_my_google_sharing',{p_share:share.checked});
        if(r.error){share.checked=shared;box.querySelector('[data-google-message]').textContent='Votre choix n’a pas été enregistré. Réessayez.'}else shared=share.checked;
        share.disabled=false;
      };
    }
    // The business followed by Stamup: chosen alone when there is only one, otherwise by the shop.
    function facts(state){
      var list=state.locations||[],main=list.filter(function(l){return l.is_primary})[0],managed=!!state.by_stamup,none=!managed&&!list.length&&state.synced_at&&!state.sync_error;
      function fact(label,value,more){return'<div><dt>'+label+'</dt><dd>'+esc(value)+(more?'<small>'+esc(more)+'</small>':'')+'</dd></div>'}
      var html='<dl class="google-facts">'+fact('Établissement',main?name(main):managed?'En cours de choix par Stamup':list.length?'À choisir':none?'Aucun établissement trouvé':'En attente',main&&main.title?main.address:'')+
        fact('Compte Google',managed?'Géré par Stamup':state.account_email||'Compte Google','Connecté le '+date(state.connected_at))+fact('Dernière synchronisation',state.synced_at?date(state.synced_at):'Pas encore effectuée')+'</dl>';
      if(main&&!main.is_verified)html+='<p class="ws-muted">Cette fiche n’est pas validée par Google. Terminez sa validation sur business.google.com pour que vos avis puissent être lus.</p>';
      if(none)html+='<p class="ws-muted">Ce compte Google ne gère aucune fiche d’établissement. Reconnectez le compte qui gère la vôtre.</p>';
      if(list.length>1&&!managed&&state.status==='connected')html+='<div class="google-choice"><label for="google-place">'+(main?'Changer d’établissement':'Quel établissement souhaitez-vous suivre ?')+'</label><div><select id="google-place" data-google-place>'+(main?'':'<option value="">Choisir…</option>')+list.map(function(l){return'<option value="'+esc(l.id)+'"'+(l.is_primary?' selected':'')+'>'+esc(name(l)+(l.title&&l.address?' · '+l.address:''))+'</option>'}).join('')+'</select>'+button('choose','Enregistrer','lp-primary')+'</div></div>';
      return html;
    }
    // ---------- Reviews and statistics of the chosen business ----------
    var area=o.data||document.createElement('div');
    function main(){return last&&last.status==='connected'&&(last.locations||[]).filter(function(l){return l.is_primary})[0]}
    function card(label,value,more){return'<article class="stat-card"><small>'+label+'</small><strong>'+value+'</strong><span>'+more+'</span></article>'}
    function stars(n){return'<span class="google-stars" role="img" aria-label="'+n+' sur 5">'+'★★★★★'.slice(0,n)+'<i>'+'★★★★★'.slice(n)+'</i></span>'}
    // Why a part is empty. The shop has nothing to do; the opened shop space also shows the technical reason.
    function reason(job,what){
      var code=job&&job.error;
      if(!code)return job&&job.synced_at?'':'Lecture en cours chez Google. Revenez dans quelques minutes.';
      var text=code==='google_unavailable'||code==='google_rate_limited'?'Google ne répond pas pour le moment. Une nouvelle lecture aura lieu automatiquement.':code==='permission_denied'?'Google ne donne pas accès à ces données pour cette fiche. Vérifiez qu’elle est validée et que le compte relié en est administrateur.':what+' apparaîtront ici dès que Google aura ouvert cet accès à Stamup. Vous n’avez rien à faire.';
      return text+(o.adminView?' (Super Admin : '+((syncError(code)||[])[3]||code)+')':'');
    }
    function page(before){
      return o.db.rpc('google_reviews_page',{p_limit:10,p_ratings:/^[1-5]$/.test(filter)?[Number(filter)]:null,p_has_reply:filter==='open'?false:null,p_before:before?before.review_created_at:null,p_before_id:before?before.id:null});
    }
    async function load(){
      if(!main()){figures=null;return drawData()}
      if(o.adminView&&!own&&shared===false){figures={hidden:true};return drawData()}
      if(o.statsOnly){
        var rm=await o.db.from('client_google_metrics_daily').select('metric,metric_date,value').eq('client_id',o.clientId);
        figures=rm.error?{error:true}:{months:[],summary:{},reviews:[],metrics:rm.data||[]};
        drawData();if(!figures.error)loadHistory();return;
      }
      var r=await Promise.all([o.db.rpc('google_reputation_summary'),page(),o.db.from('client_google_metrics_daily').select('metric,metric_date,value').eq('client_id',o.clientId),o.db.rpc('google_reviews_by_month'),rules?null:o.db.from('client_google_review_settings').select('notify_email,auto_location_id,auto_min_rating,auto_texts').eq('client_id',o.clientId).maybeSingle()]);
      figures=r[0].error||r[1].error||r[2].error||r[3].error?{error:true}:{months:r[3].data||[],summary:r[0].data||{},reviews:r[1].data||[],metrics:r[2].data||[]};
      if(r[4]&&!r[4].error)drawRules(r[4].data);
      drawData();if(!figures.error)loadHistory();
    }
    // ---------- Statistics chart: same look and controls as Analytics ----------
    var TABS=[null,['Vues','vue','vues','Votre fiche vue dans la recherche Google et sur Maps.'],['Appels','appel','appels','Clics sur « Appeler » depuis votre fiche.'],['Site web','clic','clics','Clics vers votre site depuis votre fiche.'],['Itinéraires','demande','demandes','Demandes d’itinéraire vers votre commerce.']];
    function utc(y,m,d){return new Date(Date.UTC(y,m,d))}
    function iso(d){return d.toISOString().slice(0,10)}
    function plus(d,n){return utc(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate()+n)}
    function french(d,options){options.timeZone='UTC';return new Intl.DateTimeFormat('fr-FR',options).format(d).replace(/^1 /,'1er ')}
    function upper(v){return v.charAt(0).toUpperCase()+v.slice(1)}
    function gapLine(v,old,d){var gap=v-old;return(gap>0?'+':gap<0?'−':'=')+(gap?' '+number(Math.abs(gap)):'')+' par rapport à '+french(utc(d.getUTCFullYear()-1,d.getUTCMonth(),1),{month:'long',year:'numeric'})}
    function tabs(attr,list,on){return list.map(function(x){return'<button type="button" role="tab" aria-selected="'+(x[0]===on)+'" data-g-'+attr+'="'+x[0]+'">'+x[1]+'</button>'}).join('')}
    async function loadHistory(){
      var place=main();if(!place||history.id===place.id&&!history.failed)return;
      history={id:place.id,loading:true};drawStats();
      var mine=history;
      try{mine.days=(await call(o.db,'statistics')).days}catch(x){mine.failed=true}
      mine.loading=false;if(history===mine)drawStats();
    }
    // Google unreachable: the last 30 days, saved by Stamup, are still shown.
    function savedDays(){
      var by={};figures.metrics.forEach(function(m){var i={CALL_CLICKS:2,WEBSITE_CLICKS:3,BUSINESS_DIRECTION_REQUESTS:4}[m.metric]||1,x=by[m.metric_date]||(by[m.metric_date]=[m.metric_date,0,0,0,0]);x[i]+=Number(m.value)});
      return Object.keys(by).sort().map(function(k){return by[k]});
    }
    function drawStats(focus){
      var el=area.querySelector('[data-google-stats]');if(!el||!figures||!figures.metrics)return;
      if(history.loading){el.innerHTML='<section class="panel ov-chart-panel"><p class="ws-muted" role="status">Chargement de vos statistiques Google…</p></section>';return}
      var days=history.days||savedDays();
      if(!days.length){el.innerHTML=last.metrics&&last.metrics.error?'':'<p class="ws-muted">Google n’a pas encore de statistiques pour cette fiche.</p>';return}
      var first=days[0][0],end=days[days.length-1][0],now=new Date(),today=utc(now.getFullYear(),now.getMonth(),now.getDate()),c=gCursor||today,y=c.getUTCFullYear(),m=c.getUTCMonth(),tab=TABS[gTab],from,to,label,buckets=[];
      // Figures of the days from a to b (b excluded). Empty when Google knows none of them.
      function sum(a,b){a=iso(a);b=iso(b);var out=null;days.forEach(function(x){if(x[0]>=a&&x[0]<b){out=out||[0,0,0,0,0];for(var i=1;i<5;i++)out[i]+=x[i]}});return out}
      if(gPeriod==='week'){from=plus(c,-(c.getUTCDay()+6)%7);to=plus(from,7);label='Semaine du '+french(from,{day:'numeric',month:'short'})}
      else if(gPeriod==='month'){from=utc(y,m,1);to=utc(y,m+1,1);label=upper(french(from,{month:'long',year:'numeric'}))}
      else{from=utc(y,m-11,1);to=utc(y,m+1,1);label=upper(french(from,{month:'short',year:'numeric'}))+' – '+french(utc(y,m,1),{month:'short',year:'numeric'})}
      for(var a=from;a<to;){
        var b=gPeriod==='year'?utc(a.getUTCFullYear(),a.getUTCMonth()+1,1):plus(a,1),d=a.getUTCDate();
        buckets.push({from:a,to:b,now:a<=today&&today<b,future:iso(a)>end,
          full:upper(french(a,gPeriod==='year'?{month:'long',year:'numeric'}:{weekday:'long',day:'numeric',month:'long'})),
          short:gPeriod==='year'?upper(french(a,{month:'short'})):gPeriod==='week'?upper(french(a,{weekday:'short'}))+' '+d:d===1||d%5===0||plus(a,1)>=to&&d!==31?String(d):''});
        a=b;
      }
      // Compared with the same days one period earlier, and only when Google knows all of them.
      function before(a,b,shift){var stop=iso(b)>end?plus(new Date(end+'T00:00:00Z'),1):b,pa=shift(a),pb=shift(stop);return stop>a&&iso(pa)>=first&&iso(a)>=first?sum(pa,pb):null}
      function yearBack(d){return utc(d.getUTCFullYear()-1,d.getUTCMonth(),d.getUTCDate())}
      function back(d){return gPeriod==='week'?plus(d,-7):gPeriod==='month'?utc(d.getUTCFullYear(),d.getUTCMonth()-1,d.getUTCDate()):yearBack(d)}
      buckets.forEach(function(x){x.sum=sum(x.from,x.to);x.value=x.sum?x.sum[gTab]:0;if(gPeriod==='year'&&x.sum)x.old=before(x.from,x.to,yearBack)});
      function words(v){return number(v)+' '+tab[v>1?2:1]}
      var all=sum(from,to)||[0,0,0,0,0],old=before(from,to,back),growth=old&&old[gTab]?Math.round((all[gTab]-old[gTab])/old[gTab]*100):null;
      buckets.forEach(function(x){
        x.known=!!x.sum;x.text=x.sum?words(x.value):x.future?'Pas encore de données':'Pas de données Google';
        x.lines=[x.sum&&gPeriod==='year'&&iso(x.to)>end&&iso(x.from)<=end&&iso(plus(x.to,-1))!==end?'Jusqu’au '+french(new Date(end+'T00:00:00Z'),{day:'numeric',month:'long'}):x.sum&&iso(x.from)<first?'Depuis le '+french(new Date(first+'T00:00:00Z'),{day:'numeric',month:'long'}):'',x.old?gapLine(x.value,x.old[gTab],x.from):''];
      });
      el.innerHTML='<section class="panel ov-chart-panel"><div class="panel-head ov-chart-head"><div class="ov-tabs" role="tablist" aria-label="Statistique Google">'+tabs('tab',[1,2,3,4].map(function(i){return[i,TABS[i][0]]}),gTab)+'</div><div class="ws-an-controls"><div class="ov-tabs" role="tablist" aria-label="Période">'+tabs('period',[['week','Semaine'],['month','Mois'],['year','12 mois']],gPeriod)+'</div>'+
          '<div class="ov-year"><button type="button" data-g-step="-1" aria-label="Période précédente"'+(iso(from)<=first?' disabled':'')+'>‹</button><b>'+esc(label)+'</b><button type="button" data-g-step="1" aria-label="Période suivante"'+(to>today?' disabled':'')+'>›</button></div></div></div>'+
        '<p class="ov-total"><strong data-value="'+all[gTab]+'">'+number(all[gTab])+'</strong> '+tab[all[gTab]>1?2:1]+' · '+esc(label)+' '+(growth==null||!o.growth?'':o.growth(growth))+'</p>'+
        plot(tab[0]+' de votre fiche Google',buckets,gPeriod==='month')+
        '<p class="google-chart-note">'+tab[3]+' Google publie ces chiffres avec quelques jours de retard (dernier jour connu : '+french(new Date(end+'T00:00:00Z'),{day:'numeric',month:'long'})+').'+(history.failed?' Les mois plus anciens n’ont pas pu être lus chez Google : réessayez plus tard.':'')+'</p></section>'+
        '<div class="stats-grid">'+[1,2,3,4].map(function(i){return card(TABS[i][0],number(all[i]),esc(label))}).join('')+'</div>';
      if(o.chart)o.chart(el.querySelector('.ov-chart-panel'),'google',gPeriod==='year'?'Ce mois-ci':'Aujourd’hui');
      function bind(attr,action){el.querySelectorAll('[data-g-'+attr+']').forEach(function(b){b.onclick=function(){var v=b.getAttribute('data-g-'+attr);action(v);drawStats('[data-g-'+attr+'="'+v+'"]')}})}
      bind('tab',function(v){gTab=Number(v)});bind('period',function(v){gPeriod=v;gCursor=null});
      bind('step',function(v){var n=Number(v),next=gPeriod==='week'?plus(c,7*n):utc(y,m+(gPeriod==='month'?n:6*n),1);gCursor=next>=today||gPeriod!=='week'&&next>=utc(today.getUTCFullYear(),today.getUTCMonth(),1)?null:next});
      var again=focus&&el.querySelector(focus);if(again)again.focus({preventScroll:true});
    }
    // Reviews received each month, counted on the reviews read from Google. Stars: all, or one rating.
    function drawMonths(focus){
      var el=area.querySelector('[data-google-months]');if(!el)return;
      var now=new Date(),today=utc(now.getFullYear(),now.getMonth(),1),c=mCursor||today,y=c.getUTCFullYear(),m=c.getUTCMonth(),from=utc(y,m-11,1),to=utc(y,m+1,1),s=figures.summary,by={},read=0,first=null;
      figures.months.forEach(function(x){var k=x.month.slice(0,7),n=Number(x.total);read+=n;if(!first||k<first)first=k;if(!mStar||x.star_rating===mStar)by[k]=(by[k]||0)+n});
      function key(d){return iso(d).slice(0,7)}
      function count(a){var n=0;for(var i=0;i<12;i++)n+=by[key(utc(a.getUTCFullYear(),a.getUTCMonth()+i,1))]||0;return n}
      // Some reviews were not read: an empty month may be wrong, so nothing is compared.
      var all=read>=s.total_reviews,list=[],total=count(from),old=all?count(utc(y,m-23,1)):0,label=upper(french(from,{month:'short',year:'numeric'}))+' – '+french(c,{month:'short',year:'numeric'});
      for(var i=0;i<12;i++){
        var d=utc(y,m-11+i,1),k=key(d),before=key(utc(d.getUTCFullYear()-1,d.getUTCMonth(),1)),v=by[k]||0,known=all||k>=first;
        list.push({value:v,known:known,now:k===key(today),full:upper(french(d,{month:'long',year:'numeric'})),short:upper(french(d,{month:'short'})),text:known?number(v)+' avis':'Avis non lus',lines:[all&&before>=first?gapLine(v,by[before]||0,d):'']});
      }
      el.innerHTML='<section class="panel ov-chart-panel"><div class="panel-head ov-chart-head"><div class="ov-tabs" role="tablist" aria-label="Note des avis">'+tabs('star',[[0,'Tous'],[5,'5 ★'],[4,'4 ★'],[3,'3 ★'],[2,'2 ★'],[1,'1 ★']],mStar)+'</div><div class="ws-an-controls"><div class="ov-year"><button type="button" data-g-months="-1" aria-label="Mois précédents"'+(key(from)<=first?' disabled':'')+'>‹</button><b>'+esc(label)+'</b><button type="button" data-g-months="1" aria-label="Mois suivants"'+(c>=today?' disabled':'')+'>›</button></div></div></div>'+
        '<p class="ov-total"><strong data-value="'+total+'">'+number(total)+'</strong> avis'+(mStar?' '+mStar+' étoile'+(mStar>1?'s':''):'')+' · '+esc(label)+' '+(old&&o.growth?o.growth(Math.round((total-old)/old*100)):'')+'</p>'+plot('Avis reçus par mois',list)+
        (all?'':'<p class="google-chart-note">Calculé sur '+number(read)+' avis lus, sur '+number(s.total_reviews)+' au total.</p>')+'</section>';
      if(o.chart)o.chart(el.querySelector('.ov-chart-panel'),'google-avis','Ce mois-ci');
      function bind(attr,action){el.querySelectorAll('[data-g-'+attr+']').forEach(function(b){b.onclick=function(){var v=Number(b.getAttribute('data-g-'+attr));action(v);drawMonths('[data-g-'+attr+'="'+v+'"]')}})}
      bind('star',function(v){mStar=v});bind('months',function(v){var next=utc(y,m+6*v,1);mCursor=next>=today?null:next});
      var again=focus&&el.querySelector(focus);if(again)again.focus({preventScroll:true});
    }
    // ---------- Alerts and automatic replies ----------
    // Google only allows automatic replies with the shop's own agreement: off by default, its own texts, and never from an opened space.
    var TEXTS=['Merci {prénom} pour votre avis et votre confiance. À très bientôt !','Merci beaucoup {prénom} ! Toute l’équipe est ravie que votre visite vous ait plu.','Un grand merci {prénom} d’avoir pris le temps de nous laisser cet avis. Au plaisir de vous revoir.'];
    var RULES={text_required:'Écrivez au moins une réponse.',invalid_text:'Chaque réponse doit contenir entre 10 et 1 000 caractères.',location_required:'Choisissez d’abord votre établissement.',admin_view:'Seul le client peut autoriser les réponses automatiques, depuis son propre compte.'};
    function drawRules(saved){
      if(rules)return; // kept while the page is open: a redraw never erases a text being written
      var off=o.adminView&&!own,v=saved||{},on=!!v.auto_location_id,texts=v.auto_texts&&v.auto_texts.length?v.auto_texts:TEXTS,lock=off?' disabled':'';
      rules=document.createElement('section');rules.className='panel google-data google-rules';
      rules.innerHTML='<div class="panel-head"><div><h2>Alertes et réponses automatiques</h2><p>Stamup vérifie vos nouveaux avis toutes les heures.</p></div><span class="badge'+(on?' active':'')+'" data-rule-state>'+(on?'Réponses actives':'Réponses désactivées')+'</span></div>'+
        '<label class="switch-field"><input type="checkbox" data-rule="email"'+(v.notify_email===false?'':' checked')+lock+'><span></span><b>M’envoyer un e-mail à chaque nouvel avis</b><small>À l’adresse de votre compte Stamup. La cloche de Stamup vous prévient aussi.</small></label>'+
        '<label class="switch-field"><input type="checkbox" data-rule="auto"'+(on?' checked':'')+lock+'><span></span><b>Répondre automatiquement aux bons avis</b><small>Uniquement les nouveaux avis. Les avis de 1 à 3 étoiles ne reçoivent jamais de réponse automatique : répondez-y vous-même.</small></label>'+
        '<div class="google-rule-form" data-rule-form'+(on?'':' hidden')+'><label>Avis concernés<select data-rule="min"'+lock+'><option value="5">5 étoiles seulement</option><option value="4"'+(v.auto_min_rating===4?' selected':'')+'>4 et 5 étoiles</option></select></label>'+
          '<p class="ws-muted">Écrivez jusqu’à 3 réponses : Stamup en choisit une pour chaque avis. <b>{prénom}</b> est remplacé par le prénom du client, ou retiré s’il est inconnu.</p>'+
          [0,1,2].map(function(i){return'<label>Réponse '+(i+1)+'<textarea rows="2" maxlength="1000" data-rule-text'+lock+'>'+esc(texts[i]||'')+'</textarea></label>'}).join('')+
          '<label class="google-consent"><input type="checkbox" data-rule="consent"'+(on?' checked':'')+lock+'><span>J’autorise Stamup à publier ces réponses en mon nom sur ma fiche Google. Je peux arrêter à tout moment.</span></label></div>'+
        '<div class="google-actions"><button class="lp-primary" type="button" data-rule-save'+lock+'>Enregistrer</button></div>'+(off?'<p class="ws-muted">'+RULES.admin_view+'</p>':'')+'<p class="lp-message" role="alert"></p>';
      var el=rules,field=function(n){return el.querySelector('[data-rule="'+n+'"]')},say=el.querySelector('.lp-message'),save=el.querySelector('[data-rule-save]'),badge=el.querySelector('[data-rule-state]');
      field('auto').onchange=function(){el.querySelector('[data-rule-form]').hidden=!this.checked;if(!this.checked)field('consent').checked=false};
      save.onclick=async function(){
        var auto=field('auto').checked;say.classList.remove('is-ok');
        if(auto&&!field('consent').checked){say.textContent='Cochez l’autorisation pour activer les réponses automatiques.';field('consent').focus();return}
        save.disabled=true;say.textContent='';
        var r=await o.db.rpc('save_my_google_review_settings',{p_notify_email:field('email').checked,p_auto:auto,p_min_rating:Number(field('min').value),p_texts:[].map.call(el.querySelectorAll('[data-rule-text]'),function(x){return x.value})});
        save.disabled=false;
        if(r.error){say.textContent=RULES[r.error.message]||'Vos réglages n’ont pas été enregistrés. Réessayez.';return}
        badge.className='badge'+(auto?' active':'');badge.textContent=auto?'Réponses actives':'Réponses désactivées';say.classList.add('is-ok');
        say.textContent=auto?'Enregistré. Stamup répondra aux prochains avis, pas aux anciens.':'Enregistré. Aucune réponse automatique ne sera publiée.';
      };
    }
    // Number of reviews for each star, counted on the reviews read from Google. A row also filters the list below.
    function breakdown(s){
      var by=s.by_rating;if(!by)return'';
      var read=[1,2,3,4,5].reduce(function(n,i){return n+Number(by[i]||0)},0);if(!read)return'';
      return'<div class="google-breakdown" role="group" aria-label="Répartition des avis par note">'+[5,4,3,2,1].map(function(i){
        var n=Number(by[i]||0),share=Math.round(n/read*100),on=filter===String(i);
        return'<button type="button" data-google-star="'+i+'" aria-pressed="'+on+'"'+(n?'':' disabled')+' aria-label="'+i+' étoile'+(i>1?'s':'')+' : '+number(n)+' avis, '+share+' %"><span>'+i+' <i aria-hidden="true">★</i></span><em><b style="width:'+(n?Math.max(1,n/read*100):0)+'%"></b></em><strong>'+number(n)+'</strong><small>'+share+' %</small></button>';
      }).join('')+(read<s.total_reviews?'<p class="ws-muted">Répartition calculée sur '+number(read)+' avis lus, sur '+number(s.total_reviews)+' au total.</p>':'')+'</div>';
    }
    function drawData(){
      if(!area.isConnected)return;
      if(o.statsOnly){
        if(!figures||!main()){area.innerHTML='';return}
        if(figures.hidden||figures.error){area.innerHTML='<section class="panel google-data"><h2>Google Business Profile · Statistiques réelles</h2><p class="ws-muted">'+(figures.hidden?'Ce commerçant n’a pas activé « Partager mes avis et statistiques Google avec Stamup ». Lui seul les voit, dans son propre espace.':'Les statistiques Google n’ont pas pu être chargées.')+'</p></section>';return}
        var waitReal=reason(last.metrics,'Vos statistiques');
        area.innerHTML='<section class="google-data"><h2>Google Business Profile · Données réelles</h2><div data-google-stats></div>'+(waitReal?'<div class="notice">'+esc(waitReal)+'</div>':'')+'</section>';
        drawStats();
        return;
      }
      var f=figures,manual=document.querySelector('[data-google-manual]');
      if(manual)manual.hidden=!!(f&&f.summary&&f.summary.total_reviews!=null); // never two ratings on the same page
      if(!f||!main()){area.innerHTML='';return}
      if(f.hidden||f.error){area.innerHTML='<section class="panel google-data"><h2>Avis et statistiques</h2><p class="ws-muted">'+(f.hidden?'Ce commerçant n’a pas activé « Partager mes avis et statistiques Google avec Stamup ». Lui seul les voit, dans son propre espace.':'Les avis et statistiques n’ont pas pu être chargés. Rechargez la page.')+'</p></section>';return}
      var s=f.summary,known=s.total_reviews!=null,waitR=reason(last.reviews,'Vos avis'),waitM=reason(last.metrics,'Vos statistiques');
      area.innerHTML='<section class="google-data"><h2>Réputation</h2>'+(known?'<div class="stats-grid">'+
          card('Note Google',s.average_rating==null?'—':String(Number(s.average_rating).toFixed(1)).replace('.',',')+' <span class="rv-out">/ 5</span>','Donnée par Google')+
          card('Total des avis',number(s.total_reviews),'Sur votre fiche')+card('Nouveaux avis',number(s.new_reviews_30d||0),'30 derniers jours')+card('Sans réponse',number(s.unanswered||0),'Avis à traiter sur Google')+'</div>':'')+
        (waitR?'<div class="notice">'+esc(waitR)+'</div>':'')+'</section>'+
        '<section class="google-data"><h2>Statistiques de la fiche</h2><div data-google-stats></div>'+(waitM?'<div class="notice">'+esc(waitM)+'</div>':'')+'</section>'+
        (known&&s.total_reviews>0?'<section class="google-data"><h2>Avis reçus par mois</h2><div data-google-months></div></section><section class="panel google-data"><div class="panel-head"><div><h2>Vos avis</h2><p>Du plus récent au plus ancien.</p></div><select data-google-filter aria-label="Filtrer les avis"><option value="">Tous les avis</option><option value="open">Sans réponse</option>'+[5,4,3,2,1].map(function(n){return'<option value="'+n+'">'+n+' étoile'+(n>1?'s':'')+'</option>'}).join('')+'</select></div>'+breakdown(s)+'<div class="google-reviews">'+
          (f.reviews.map(function(x){return'<article><header>'+stars(x.star_rating)+'<b>'+esc(x.is_anonymous||!x.reviewer_name?'Utilisateur Google':x.reviewer_name)+'</b><time>'+new Intl.DateTimeFormat('fr-FR',{dateStyle:'medium'}).format(new Date(x.review_created_at))+'</time></header><p>'+(x.comment?esc(x.comment):'<em>Note sans commentaire</em>')+'</p>'+(x.reply_comment?'<blockquote><b>Votre réponse</b>'+esc(x.reply_comment)+'</blockquote>':'<a class="lp-secondary google-reply" href="https://business.google.com/reviews" target="_blank" rel="noopener noreferrer">Répondre sur Google</a>')+'</article>'}).join('')||'<p class="ws-muted">Aucun avis pour ce filtre.</p>')+
          '</div>'+(f.reviews.length&&f.reviews.length%10===0&&!f.end?'<button class="lp-secondary" type="button" data-google-more>Voir plus d’avis</button>':'')+'</section>':'');
      if(rules)area.appendChild(rules);
      drawStats();drawMonths();
      var select=area.querySelector('[data-google-filter]'),more=area.querySelector('[data-google-more]');
      async function choice(value){var old=filter;filter=value;if(select)select.disabled=true;var r=await page();if(r.error)filter=old;else{f.reviews=r.data||[];f.end=false}drawData()}
      if(select){select.value=filter;select.onchange=function(){choice(select.value)}}
      area.querySelectorAll('[data-google-star]').forEach(function(b){b.onclick=async function(){var star=b.dataset.googleStar;await choice(filter===star?'':star);var again=area.querySelector('[data-google-star="'+star+'"]');if(again)again.focus({preventScroll:true})}});
      if(more)more.onclick=async function(){more.disabled=true;var r=await page(f.reviews[f.reviews.length-1]);if(r.error){more.disabled=false;return}f.end=!(r.data||[]).length;f.reviews=f.reviews.concat(r.data||[]);drawData()};
    }
    function busy(b,label){box.querySelectorAll('[data-google]').forEach(function(x){x.disabled=true});b.classList.add('is-loading');b.textContent=label}
    function failed(x){
      if(x.code==='configuration_required'){last={status:x.code};return draw(last)}
      draw(last||{status:'not_connected'});box.querySelector('[data-google-message]').textContent=message(x.code);
    }
    async function connect(b){
      busy(b,'Ouverture de Google…');notice=null;
      try{
        var r=await call(o.db,'oauth-start');
        if(!/^https:\/\/accounts\.google\.com\//.test(r.url))throw new Error();
        location.assign(r.url);
      }catch(x){failed(x)}
    }
    async function disconnect(b){
      if(!confirm((last&&last.by_stamup?'Déconnecter votre fiche Google ?':'Déconnecter votre compte Google ?')+'\n\nStamup n’aura plus accès à votre fiche, et les données reçues de Google seront supprimées. Votre QR code, votre lien d’avis et vos réglages restent en place.'))return;
      busy(b,'Déconnexion…');
      try{
        var managed=last&&last.by_stamup,r=await call(o.db,'disconnect');last={status:'not_connected'};lastAt=Date.now();figures=null;history={};rules=null;drawData();
        notice=managed?{ok:true,text:'Votre fiche Google est déconnectée.'}:r.google_access==='failed'?{error:true,text:'Votre compte est déconnecté de Stamup, mais Google n’a pas confirmé. Retirez aussi l’accès de Stamup sur myaccount.google.com/connections.'}:{ok:true,text:'Votre compte Google est déconnecté.'};
        draw(last);
      }catch(x){failed(x)}
    }
    async function sync(b){
      if(b){busy(b,'Vérification…');notice=null;history={}}
      try{last=await call(o.db,'locations');lastAt=Date.now();if(box.isConnected){draw(last);load()}}
      catch(x){
        if(!b||!box.isConnected)return;
        if(x.code!=='sync_too_soon')return failed(x);
        notice={ok:true,text:'Vos données sont déjà à jour : elles ont été lues il y a moins de 15 minutes.'};draw(last);loadHistory(); // not an error
      }
    }
    async function choose(b){
      var id=box.querySelector('[data-google-place]').value;
      if(!id){box.querySelector('[data-google-message]').textContent='Choisissez un établissement dans la liste.';return}
      var old=(last.locations||[]).filter(function(l){return l.is_primary})[0];
      if(old&&old.id!==id&&!confirm('Changer d’établissement ?\n\nLes avis et statistiques Google déjà reçus pour « '+name(old)+' » seront retirés de Stamup. Rien ne change sur Google.'))return;
      busy(b,'Enregistrement…');
      var r=await o.db.rpc('save_my_google_locations',{p_selected:[id],p_primary:id});
      if(r.error){draw(last);box.querySelector('[data-google-message]').textContent=r.error.message==='location_already_used'?ADMIN.location_already_used:'Votre choix n’a pas été enregistré. Actualisez la page, puis réessayez.';return}
      last.locations.forEach(function(l){l.is_primary=l.is_selected=l.id===id});notice={ok:true,text:'Établissement enregistré.'};last.reviews=last.metrics=null;figures=null;rules=null;draw(last);load();sync();
    }
    async function refresh(){
      if(!last)draw({status:'loading'});
      try{last=await call(o.db,'connection-status');lastAt=Date.now()}catch(x){last=x.code==='configuration_required'?{status:x.code}:null;if(box.isConnected)draw(last||{status:'error'});return}
      if(o.adminView)own=(await o.db.rpc('is_platform_admin')).data===true;
      if(last.status==='connected'){var c=await o.db.from('client_google_connections').select('share_with_stamup').eq('client_id',o.clientId).maybeSingle();shared=c.error||!c.data?null:c.data.share_with_stamup}
      if(box.isConnected){draw(last);load()}
      // Just connected, or business just chosen: read once, without waiting for the hourly job.
      var unread=main()&&last.reviews&&!last.reviews.synced_at&&!last.reviews.error;
      if(last.status==='connected'&&(unread||!last.synced_at&&!last.sync_error)&&box.isConnected)sync();
    }
    if(last){draw(last);drawData()}
    if(!last||Date.now()-lastAt>60000)refresh(); // the page is redrawn at each scan: ask the server once a minute at most
  }

  // ---------- Super Admin ----------
  var STATES={connected:['active','Connecté'],reconnect_required:['rejected','Autorisation expirée'],revoke_pending:['pending','Suppression en cours'],not_connected:['','Non connecté']};
  var ERRORS={invalid_grant:'Accès expiré ou retiré par le client',scope_missing:'Autorisation incomplète',google_unavailable:'Google ne répondait pas',invalid_client:'Identifiants Google de Stamup refusés',unauthorized_client:'Identifiants Google de Stamup refusés'};
  var ADMIN={connected_by_shop:'Ce client a déjà connecté son propre compte Google. Sa connexion est gardée.',feature_not_enabled:'Le module Avis Google n’est pas activé pour ce client.',
    location_already_used:'Cet établissement est déjà suivi pour un autre client. Vérifiez votre choix.',location_not_found:'Cet établissement n’est plus dans la liste. Synchronisez, puis réessayez.',
    invalid_state:'Cette demande de connexion a expiré. Cliquez à nouveau sur « Connecter avec mon compte ».',cancelled:'Connexion annulée. Rien n’a été modifié.',sync_too_soon:'Déjà à jour : synchronisé il y a moins de 15 minutes.',configuration_required:'Les réglages Google de Supabase sont incomplets.',google_not_connected:'Ce client n’a plus de compte Google connecté.',google_access_not_active:'La connexion de ce client n’est plus active.'};
  // Left by the return page when the Super Admin comes back from Google. Read once.
  function adminReturned(){
    try{var x=JSON.parse(sessionStorage.getItem('stamup_google_result'));sessionStorage.removeItem('stamup_google_result');return x}catch(e){return null}
  }
  async function admin(box,db){
    var back=adminReturned();
    // Just connected: read the businesses at once, so that the right one can be chosen.
    if(back&&back.result==='connected'&&back.id){box.innerHTML='<section class="panel"><p class="ws-muted">Lecture des établissements de votre compte Google…</p></section>';await call(db,'locations',{client_id:back.id}).catch(function(){})}
    var r=await Promise.all([db.rpc('admin_google_overview'),call(db,'connection-status',{scope:'admin'}).catch(function(x){return{missing:[],unreachable:true}}),db.rpc('admin_google_locations')]);
    if(!box.isConnected)return;
    var head='<div class="panel-head"><div><h2>Connexions Google</h2><p>État envoyé par Google pour chaque client. Les avis et les accès Google du client ne sont pas visibles ici.</p></div>',config=r[1];
    if(r[0].error){
      var absent=r[0].error.code==='PGRST202'; // the function does not exist: the migrations are not applied
      box.innerHTML='<section class="panel">'+head+'<span class="badge '+(absent?'configuring':'rejected')+'">'+(absent?'Configuration requise':'Indisponible')+'</span></div><div class="notice'+(absent?'':' error')+'">'+(absent?'La base de données Google n’est pas encore installée sur ce projet.':'Impossible de charger les connexions Google. Rechargez la page.')+'</div></section>';return;
    }
    var details={};(r[2].data||[]).forEach(function(x){details[x.client_id]=x.state});
    var rows=(r[0].data||[]).filter(function(x){return x.module_enabled||x.connection_status!=='not_connected'});
    box.innerHTML='<section class="panel">'+head+'<span class="badge '+(config.configured?'active':'configuring')+'">'+(config.configured?'Configuré':'Configuration requise')+'</span></div>'+
      (config.unreachable?'<div class="notice">Les fonctions Google ne répondent pas ou ne sont pas encore installées.</div>':!config.configured?'<div class="notice">Réglages manquants dans Supabase (Edge Functions → Secrets) : '+esc(config.missing.join(', '))+'.</div>':'<p class="ws-muted">À comparer avec Google Cloud : projet n° <b>'+esc(config.project_number||'inconnu')+'</b>, adresse de retour <b>'+esc(config.redirect_uri||'—')+'</b></p>')+
      (r[2].error?'<div class="notice">Les établissements ne peuvent pas être affichés : la dernière mise à jour de la base de données Google n’est pas installée.</div>':'')+
      (rows.length?'<div class="table-wrap"><table class="data-table"><thead><tr><th>Client</th><th>Module payant</th><th>Connexion Google</th><th>Établissement</th><th>Dernière synchronisation</th><th>Erreur</th><th>Actions</th></tr></thead><tbody>'+rows.map(function(x){
        var s=STATES[x.connection_status]||STATES.not_connected,on=x.connection_status==='connected',d=details[x.client_id]||{locations:[]},main=d.locations.filter(function(l){return l.is_primary})[0];
        var managed=!!d.by_stamup,error=x.last_error_code?ERRORS[x.last_error_code]||x.last_error_code:on&&d.sync_error?syncError(d.sync_error)[3]:on?[['Avis',d.reviews],['Statistiques',d.metrics]].filter(function(j){return j[1]&&j[1].error}).map(function(j){return j[0]+' : '+syncError(j[1].error)[3]}).join(' · '):'';
        var shop=esc(x.business_name||'Commerce'),action=function(a,label,kind){return'<button class="small-btn'+(kind||'')+'" type="button" data-google-admin="'+a+'" data-id="'+esc(x.client_id)+'" data-name="'+shop+'">'+label+'</button>'};
        var actions=(on&&x.module_enabled?action('locations','Synchroniser'):'')+(x.module_enabled&&x.connection_status!=='revoke_pending'&&(!on||managed)?action('connect',managed?'Reconnecter':'Connecter avec mon compte'):'')+(!on&&!managed&&x.module_enabled&&x.connection_status!=='revoke_pending'?action('invite','Demander au client'):'')+(on||x.connection_status==='reconnect_required'?action('disconnect','Déconnecter',' danger'):'');
        return'<tr><td><strong>'+esc(x.business_name||'Commerce')+'</strong></td><td><span class="badge '+(x.module_enabled?'active':'suspended')+'">'+(x.module_enabled?'Activé':'Désactivé')+'</span></td><td><span class="badge '+s[0]+'">'+s[1]+'</span>'+(x.connected_at?'<br><small>'+(managed?'par Stamup'+(d.account_email?' ('+esc(d.account_email)+')':''):'par le client')+', le '+esc(date(x.connected_at))+'</small>':'')+'</td><td>'+(on&&x.module_enabled&&d.locations.length?
          '<div class="google-actions"><select data-google-location aria-label="Établissement de '+shop+'">'+(main?'':'<option value="">Choisir…</option>')+d.locations.map(function(l){return'<option value="'+esc(l.id)+'"'+(l.is_primary?' selected':'')+'>'+esc(name(l)+(l.title&&l.address?' · '+l.address:''))+'</option>'}).join('')+'</select>'+action('choose','Enregistrer')+'</div>'+(main?(main.is_verified?'':'<small>Fiche non validée par Google</small>'):'<small>'+(managed?'Le client ne voit rien tant que vous n’avez pas choisi.':'À choisir par vous ou par le client.')+'</small>')
          :main?esc(name(main))+(main.is_verified?'':'<br><small>Fiche non validée par Google</small>'):d.locations.length?'À choisir par le client ('+d.locations.length+')':'—')+'</td><td>'+esc(date(d.synced_at))+'</td><td>'+(esc(error)||'—')+'</td><td><div class="google-actions">'+(actions||'—')+'</div></td></tr>'}).join('')+'</tbody></table></div>':'<div class="empty-state">Aucun client n’a le module Avis Google. Activez-le dans le tableau ci-dessus.</div>')+'<p class="google-info" role="status" data-google-admin-message></p></section>';
    var info=box.querySelector('[data-google-admin-message]');
    function say(text){var m=box.querySelector('[data-google-admin-message]');if(m)m.textContent=text}
    box.querySelectorAll('[data-google-admin]').forEach(function(b){b.onclick=async function(){
      var a=b.dataset.googleAdmin;
      if(a==='invite'){
        var text='Bonjour, pour relier votre fiche Google à Stamup, ouvrez https://stamup.app/loyalty/dashboard/#reviews puis cliquez sur « Connecter mon compte Google ». Utilisez le compte Google qui gère la fiche de votre commerce.';
        try{await navigator.clipboard.writeText(text);info.textContent='Message copié : envoyez-le à '+b.dataset.name+'.'}
        catch(x){info.textContent='Envoyez ce message à '+b.dataset.name+' : '+text}
        return;
      }
      if(a==='connect'){
        if(!confirm('Connecter « '+b.dataset.name+' » avec votre compte Google ?\n\nSur la page de Google, choisissez le compte Stamup qui est administrateur de la fiche de ce client. Vous choisirez ensuite l’établissement ici. Le client ne verra pas vos autres clients.'))return;
        b.disabled=true;b.textContent='Ouverture de Google…';
        try{
          var started=await call(db,'oauth-start',{client_id:b.dataset.id});
          if(!/^https:\/\/accounts\.google\.com\//.test(started.url))throw new Error();
          sessionStorage.setItem('stamup_google_admin',JSON.stringify({id:b.dataset.id,name:b.dataset.name}));
          location.assign(started.url);
        }catch(x){await admin(box,db);say(ADMIN[x.code]||'La connexion n’a pas pu démarrer. Réessayez.')}
        return;
      }
      if(a==='choose'){
        var select=b.parentNode.querySelector('[data-google-location]'),place=select.value&&select.selectedOptions[0].text;
        if(!place){info.textContent='Choisissez un établissement dans la liste.';return}
        if(!confirm('Relier « '+place+' » à « '+b.dataset.name+' » ?\n\nVérifiez bien : ce client verra les avis et statistiques de cette fiche. Si vous changez d’établissement, les données déjà reçues pour l’ancien sont supprimées.'))return;
        b.disabled=true;
        var saved=await db.rpc('admin_save_google_location',{p_client_id:b.dataset.id,p_location_id:select.value});
        if(!saved.error)await call(db,'locations',{client_id:b.dataset.id}).catch(function(){}); // first reading of its reviews and statistics
        await admin(box,db);say(saved.error?ADMIN[saved.error.message]||'Le choix n’a pas été enregistré. Réessayez.':'« '+place+' » est relié à '+b.dataset.name+'.');
        return;
      }
      if(a==='disconnect'&&!confirm('Déconnecter le compte Google de « '+b.dataset.name+' » ?\n\nL’accès de Stamup est retiré chez Google et les données Google de ce client sont supprimées. Il faudra refaire la connexion pour la rétablir.'))return;
      b.disabled=true;b.textContent='En cours…';var result;
      try{
        var answer=await call(db,a,{client_id:b.dataset.id});
        result=a==='locations'?(answer.sync_error?'Google a refusé : '+syncError(answer.sync_error)[3]+'.':'Synchronisation terminée.'):answer.google_access==='failed'?'Déconnecté de Stamup, mais Google n’a pas confirmé. Retirez aussi l’accès sur myaccount.google.com/connections, avec le compte Google utilisé.':'Compte Google déconnecté.';
      }catch(x){result=ADMIN[x.code]||'L’action n’a pas abouti. Réessayez.'}
      if(!box.isConnected)return;
      await admin(box,db);say(result);
    }});
    if(back)say(back.result==='connected'?'« '+back.name+' » est connecté. '+((details[back.id]||{locations:[]}).locations.length?'Choisissez maintenant son établissement dans la liste.':'Google n’a pas encore donné la liste des établissements : voyez la colonne Erreur, puis cliquez sur « Synchroniser » plus tard.'):'« '+back.name+' » : '+(ADMIN[back.result]||message(back.result)));
  }

  // ---------- Return page (stamup.app/loyalty/google/callback/) ----------
  async function finish(db,answer){
    if(!(await db.auth.getSession()).data.session)return'auth_required';
    try{return(await call(db,'oauth-callback',answer)).result}catch(x){return/^[a-z0-9_]{1,60}$/.test(x.code)?x.code:'google_error'}
  }
  return{mount:mount,admin:admin,finish:finish,message:message,plot:plot};
})();
