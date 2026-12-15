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
    auth_required:'Votre session Stamup a expiré. Reconnectez-vous, puis recommencez.'};
  function message(code){return MESSAGES[code]||'La connexion à Google n’a pas abouti. Réessayez, ou écrivez à contact@sbmarketing.fr.'}

  async function call(db,name,body){
    var r=await db.functions.invoke('google-'+name,{body:body||{}});
    if(!r.error)return r.data;
    var out=null;try{out=await r.error.context.json()}catch(x){}
    var error=new Error((out&&out.error)||'unreachable');error.code=error.message;throw error;
  }

  // ---------- Client Dashboard ----------
  var last=null,lastAt=0;
  // Result brought back by the return page: #reviews?google=connected. Read once.
  function returned(){
    var m=/^#reviews\?google=([a-z0-9_]{1,60})$/.exec(location.hash);if(!m)return null;
    history.replaceState(null,'',location.pathname+'#reviews');last=null;
    return m[1]==='connected'?{ok:true,text:'Votre compte Google est connecté.'}:m[1]==='cancelled'?{text:'Connexion annulée. Rien n’a été modifié.'}:{error:true,text:message(m[1])};
  }
  function mount(box,o){
    var notice=returned(),native=!!(window.Capacitor&&window.Capacitor.isNativePlatform&&window.Capacitor.isNativePlatform());
    var blocked=o.adminView?'Vous consultez l’espace de ce client. Seul le commerçant peut connecter ou déconnecter son compte Google.':native?'Pour connecter votre compte, ouvrez stamup.app dans le navigateur de votre téléphone ou de votre ordinateur.':'';
    function button(action,label,kind){return'<button class="'+kind+'" type="button" data-google="'+action+'"'+(blocked?' disabled':'')+'>'+label+'</button>'}
    function draw(state){
      var s=state.status,view={
        loading:['','Vérification…','Vérification de la connexion à Google…',''],
        error:['rejected','Indisponible','Impossible de vérifier la connexion à Google pour le moment.','<button class="lp-secondary" type="button" data-google="retry">Réessayer</button>'],
        configuration_required:['configuring','Configuration requise',message('configuration_required'),'<button class="lp-primary" type="button" disabled>Connecter mon compte Google</button>'],
        not_connected:['','Non connecté','Connectez le compte Google qui gère la fiche de votre commerce. Vous choisissez le compte sur la page de Google : Stamup ne voit jamais votre mot de passe.',button('connect','Connecter mon compte Google','lp-primary')],
        connected:['active','Connecté','Votre compte Google est relié à Stamup. L’affichage automatique de vos avis et statistiques arrive prochainement.',button('connect','Reconnecter Google','lp-secondary')+button('disconnect','Déconnecter Google','small-btn danger')],
        reconnect_required:['rejected','Autorisation expirée','Google n’accepte plus l’accès de Stamup : il a expiré ou a été retiré. Reconnectez le même compte pour continuer.',button('connect','Reconnecter Google','lp-primary')+button('disconnect','Déconnecter Google','small-btn danger')]
      }[s]||null;
      if(!view)return draw({status:'error'});
      var account=s==='connected'||s==='reconnect_required';
      box.setAttribute('aria-busy',String(s==='loading'));
      box.innerHTML='<section class="panel google-panel"><div class="panel-head"><div><h2>Compte Google</h2><p>'+view[2]+'</p></div><span class="badge '+view[0]+'" data-google-status="'+s+'">'+view[1]+'</span></div>'+
        (notice?'<div class="notice'+(notice.error?' error':'')+'" role="'+(notice.error?'alert':'status')+'">'+esc(notice.text)+'</div>':'')+
        (account?'<div class="health-row"><span>Compte</span><b>'+esc(state.account_email||'Compte Google')+'</b></div><div class="health-row"><span>Connecté le</span><b>'+esc(date(state.connected_at))+'</b></div>':'')+
        (s==='connected'&&state.last_error_code?'<p class="ws-muted">Google ne répond pas correctement en ce moment. L’équipe Stamup est informée, vous n’avez rien à faire.</p>':'')+
        (view[3]?'<div class="google-actions">'+view[3]+'</div>':'')+
        (blocked&&s!=='loading'&&s!=='error'?'<p class="ws-muted">'+blocked+'</p>':'')+'<p class="lp-message" role="alert" data-google-message></p></section>';
      box.querySelectorAll('[data-google]').forEach(function(b){b.onclick=function(){({connect:connect,disconnect:disconnect,retry:refresh})[b.dataset.google](b)}});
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
      if(!confirm('Déconnecter votre compte Google ?\n\nStamup n’aura plus accès à votre fiche, et les données reçues de Google seront supprimées. Votre QR code, votre lien d’avis et vos réglages restent en place.'))return;
      busy(b,'Déconnexion…');
      try{
        var r=await call(o.db,'disconnect');last={status:'not_connected'};lastAt=Date.now();
        notice=r.google_access==='failed'?{error:true,text:'Votre compte est déconnecté de Stamup, mais Google n’a pas confirmé. Retirez aussi l’accès de Stamup sur myaccount.google.com/connections.'}:{ok:true,text:'Votre compte Google est déconnecté.'};
        draw(last);
      }catch(x){failed(x)}
    }
    async function refresh(){
      if(!last)draw({status:'loading'});
      try{last=await call(o.db,'connection-status');lastAt=Date.now()}catch(x){last=x.code==='configuration_required'?{status:x.code}:null;if(box.isConnected)draw(last||{status:'error'});return}
      if(box.isConnected)draw(last);
    }
    if(last)draw(last);
    if(!last||Date.now()-lastAt>60000)refresh(); // the page is redrawn at each scan: ask the server once a minute at most
  }

  // ---------- Super Admin ----------
  var STATES={connected:['active','Connecté'],reconnect_required:['rejected','Autorisation expirée'],revoke_pending:['pending','Suppression en cours'],not_connected:['','Non connecté']};
  var ERRORS={invalid_grant:'Accès expiré ou retiré par le client',scope_missing:'Autorisation incomplète',google_unavailable:'Google ne répondait pas',invalid_client:'Identifiants Google de Stamup refusés',unauthorized_client:'Identifiants Google de Stamup refusés'};
  async function admin(box,db){
    var r=await Promise.all([db.rpc('admin_google_overview'),call(db,'connection-status',{scope:'admin'}).catch(function(x){return{missing:[],unreachable:true}})]);
    if(!box.isConnected)return;
    var head='<div class="panel-head"><div><h2>Connexions Google</h2><p>État envoyé par Google pour chaque client. Les avis et les accès Google du client ne sont pas visibles ici.</p></div>',config=r[1];
    if(r[0].error){
      var absent=r[0].error.code==='PGRST202'; // the function does not exist: the migrations are not applied
      box.innerHTML='<section class="panel">'+head+'<span class="badge '+(absent?'configuring':'rejected')+'">'+(absent?'Configuration requise':'Indisponible')+'</span></div><div class="notice'+(absent?'':' error')+'">'+(absent?'La base de données Google n’est pas encore installée sur ce projet.':'Impossible de charger les connexions Google. Rechargez la page.')+'</div></section>';return;
    }
    var rows=(r[0].data||[]).filter(function(x){return x.module_enabled||x.connection_status!=='not_connected'});
    box.innerHTML='<section class="panel">'+head+'<span class="badge '+(config.configured?'active':'configuring')+'">'+(config.configured?'Configuré':'Configuration requise')+'</span></div>'+
      (config.unreachable?'<div class="notice">Les fonctions Google ne répondent pas ou ne sont pas encore installées.</div>':!config.configured?'<div class="notice">Réglages manquants dans Supabase (Edge Functions → Secrets) : '+esc(config.missing.join(', '))+'.</div>':'')+
      (rows.length?'<div class="table-wrap"><table class="data-table"><thead><tr><th>Client</th><th>Module payant</th><th>Connexion Google</th><th>Connecté le</th><th>Erreur</th></tr></thead><tbody>'+rows.map(function(x){
        var s=STATES[x.connection_status]||STATES.not_connected,error=x.last_error_code?ERRORS[x.last_error_code]||x.last_error_code:'';
        return'<tr><td><strong>'+esc(x.business_name||'Commerce')+'</strong></td><td><span class="badge '+(x.module_enabled?'active':'suspended')+'">'+(x.module_enabled?'Activé':'Désactivé')+'</span></td><td><span class="badge '+s[0]+'">'+s[1]+'</span></td><td>'+esc(date(x.connected_at))+'</td><td>'+(esc(error)||'—')+'</td></tr>'}).join('')+'</tbody></table></div>':'<div class="empty-state">Aucun client n’a le module Avis Google. Activez-le dans le tableau ci-dessus.</div>')+'</section>';
  }

  // ---------- Return page (stamup.app/loyalty/google/callback/) ----------
  async function finish(db,answer){
    if(!(await db.auth.getSession()).data.session)return'auth_required';
    try{return(await call(db,'oauth-callback',answer)).result}catch(x){return/^[a-z0-9_]{1,60}$/.test(x.code)?x.code:'google_error'}
  }
  return{mount:mount,admin:admin,finish:finish,message:message};
})();
