/* TruckParts AI resilient mobile UI bootstrap.
   Keeps navigation and account access usable even if optional marketplace code fails. */
(function(){
 'use strict';
 const $=s=>document.querySelector(s);
 function openSection(id){
  const target=document.getElementById(id);if(!target)return;
  document.querySelectorAll('.section').forEach(x=>x.classList.toggle('active',x.id===id));
  document.querySelectorAll('.nav [data-section]').forEach(x=>x.classList.toggle('active',x.dataset.section===id));
  if(id==='auth')setTimeout(()=>document.querySelector('#authForm input[name="email"]')?.focus(),80);
  target.scrollIntoView({behavior:'smooth',block:'start'});
  if(id==='cart'&&typeof window.renderTruckCart==='function')window.renderTruckCart();
  if(id==='saas'&&typeof window.loadTruckPartsSaaS==='function')window.loadTruckPartsSaaS();
 }
 window.openTruckPartsSection=openSection;
 document.addEventListener('click',function(e){
  const button=e.target.closest('[data-section]');
  if(button){e.preventDefault();openSection(button.dataset.section);return}
  if(e.target.closest('#authOpen')){e.preventDefault();openSection('auth');return}
  if(e.target.closest('#signOut')){e.preventDefault();const client=window.sb;if(client)client.auth.signOut().then(({error})=>{if(error)alert(error.message);else location.reload()});return}
  if(e.target.closest('#checkoutOpen')){e.preventDefault();const client=window.sb;if(!client){alert('Account connection is unavailable. Refresh the page and try again.');return}const cart=JSON.parse(localStorage.getItem('sb_market_cart')||'[]');if(!cart.length){alert('Your cart is empty.');return}client.auth.getSession().then(({data})=>{if(!data.session){openSection('auth');alert('Please sign in before checkout.')}else{const panel=$('#checkoutPanel');if(panel)panel.classList.remove('hidden')}});return}
 },true);
 // Intercept account form in capture phase, so it still works if app.js has an unrelated runtime error.
 document.addEventListener('submit',async function(e){
  if(!e.target.matches('#authForm'))return;
  e.preventDefault();e.stopImmediatePropagation();
  const form=e.target,button=e.submitter||form.querySelector('button[type="submit"]'),message=$('#authMessage');
  const email=form.elements.email.value.trim().toLowerCase(),password=form.elements.password.value,mode=button?.value||button?.getAttribute('value')||'signin';
  if(!email||!password){message.textContent='Enter your email and password.';return}
  let client=window.sb;
  if(!client&&window.supabase&&window.SELLBOT_CONFIG){client=window.supabase.createClient(window.SELLBOT_CONFIG.SUPABASE_URL,window.SELLBOT_CONFIG.SUPABASE_ANON_KEY);window.sb=client}
  if(!client){message.textContent='Account connection could not load. Check your internet connection and refresh.';return}
  if(button)button.disabled=true;message.textContent=mode==='signup'?'Creating your account…':'Signing in…';
  try{
   const result=mode==='signup'?await client.auth.signUp({email,password,options:{emailRedirectTo:location.origin+location.pathname}}):await client.auth.signInWithPassword({email,password});
   if(result.error)throw result.error;
   if(mode==='signup'&&!result.data.session){message.textContent='Account created. Check your email and spam folder for confirmation. If no email arrives, Supabase Auth email delivery needs attention.';return}
   message.textContent='Signed in successfully.';const state=document.getElementById('userState');if(state)state.textContent=result.data.user?.email||email;
   openSection('shop');window.dispatchEvent(new CustomEvent('truckparts:auth-success',{detail:{user:result.data.user}}));
  }catch(err){message.textContent=err.message||'Sign-in failed. Please try again.'}
  finally{if(button)button.disabled=false}
 },true);
 document.addEventListener('DOMContentLoaded',function(){
  // If an earlier startup error left every section hidden, expose the home/shop section.
  if(!document.querySelector('.section.active')){const home=$('#shop')||document.querySelector('.section');if(home)home.classList.add('active')}
 });
})();
