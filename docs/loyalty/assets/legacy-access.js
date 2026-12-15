(function(){
  'use strict';
  var form=document.querySelector('[data-legacy-form]'),message=document.querySelector('[data-message]'),config=window.SB_SUPABASE;
  if(!form||!config||!window.supabase)return;
  var token=new URLSearchParams(location.search).get('t')||'',db=window.supabase.createClient(config.url,config.key,{auth:{persistSession:true,detectSessionInUrl:false}}),phoneInput=form.elements.phone;
  phoneInput.addEventListener('input',function(){var raw=this.value,digits=raw.replace(/\D/g,'').slice(0,12),international=raw.trim().indexOf('+33')===0||digits.indexOf('33')===0;if(international){digits=digits.replace(/^33/,'').replace(/^0/,'').slice(0,9);this.value='+33 '+digits.replace(/(\d)(?=(\d{2})+(?!\d))/g,'$1 ').trim()}else{digits=digits.slice(0,10);this.value=digits.replace(/(\d{2})(?=\d)/g,'$1 ').trim()}});
  if(!/^[A-Za-z0-9_-]{40,80}$/.test(token)){form.hidden=true;message.textContent='Ce lien d’accès est invalide. Demandez un nouveau lien à Stamup.';return}
  form.onsubmit=async function(event){
    event.preventDefault();message.textContent='';var button=form.querySelector('button'),phone=String(form.elements.phone.value||'').trim();
    if(phone.replace(/\D/g,'').length<10){message.textContent='Saisissez votre numéro de téléphone complet.';return}
    button.disabled=true;button.firstChild.textContent='Vérification… ';
    try{
      var response=await db.functions.invoke('loyalty-legacy-access',{body:{token:token,phone:phone}});
      var data=response.data||{},error=response.error;
      if(error||data.error){
        if(data.error==='locked')message.textContent='Trop de tentatives. Réessayez dans 15 minutes.';
        else if(data.error==='expired')message.textContent='Ce lien a expiré. Demandez un nouveau lien à Stamup.';
        else message.textContent='Le numéro ne correspond pas à ce commerce.'+(data.attempts_left?' '+data.attempts_left+' tentative(s) restante(s).':'');
        return;
      }
      var verified=await db.auth.verifyOtp({token_hash:data.token_hash,type:'magiclink'});
      if(verified.error||!verified.data.user)throw verified.error||new Error('session_failed');
      try{localStorage.setItem('stamup_link_login',verified.data.user.id)}catch(_error){}
      location.replace('/loyalty/dashboard/');
    }catch(_error){message.textContent='Connexion momentanément indisponible. Réessayez.'}
    finally{button.disabled=false;button.innerHTML='Accéder à mon espace <span aria-hidden="true">→</span>'}
  };
})();

