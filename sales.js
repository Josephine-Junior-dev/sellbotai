'use strict';
(function(){
 const $=s=>document.querySelector(s), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const isAdmin=()=>window.sellbotSalesAdmin===true;const client=()=>window.sb;
 async function refreshRole(){
  if(!client()) return;
  const {data:{session}}=await client().auth.getSession();
  const yes=session?.user?.app_metadata?.role==='admin';
  window.sellbotSalesAdmin=yes;
  const nav=$('#salesDeskNav'); if(nav)nav.classList.toggle('hidden',!yes);
 }
 async function submitPartRequest(e){
  e.preventDefault();
  const form=e.currentTarget, data=Object.fromEntries(new FormData(form));
  const payload={
   customer_name:data.customer_name.trim(),phone:data.phone.trim(),email:data.email||null,
   company_name:data.company_name||null,town:data.town||null,truck_make:data.truck_make,
   truck_model:data.truck_model||null,part_needed:data.part_needed.trim(),
   part_number:data.part_number||null,notes:data.notes||null,
   contact_consent:form.elements.contact_consent.checked,lead_source:'website'
  };
  const btn=form.querySelector('button[type=submit]');btn.disabled=true;
  const {error}=await client().from('sb_sales_leads').insert(payload);
  btn.disabled=false;
  if(error){alert('Could not send request: '+error.message);return}
  form.reset();$('#partRequestMessage').textContent='Request received. Our sales desk will review it and contact you using the details provided.';
 }
 async function loadSalesDesk(){
  if(!isAdmin())return;
  const [leads,alerts]=await Promise.all([
   client().from('sb_sales_leads').select('*').order('created_at',{ascending:false}).limit(100),
   client().from('sb_owner_notifications').select('*').is('read_at',null).order('created_at',{ascending:false}).limit(50)
  ]);
  $('#salesNotifications').innerHTML=alerts.error?esc(alerts.error.message):alerts.data?.length?alerts.data.map(n=>'<div class="notice" style="margin:8px 0"><strong>'+esc(n.title)+'</strong><br>'+esc(n.message)+'<div class="small muted">'+new Date(n.created_at).toLocaleString()+'</div><button class="btn alt small" data-alert-read="'+n.id+'">Mark read</button></div>').join(''):'No new owner notifications.';
  $('#salesLeads').innerHTML=leads.error?esc(leads.error.message):leads.data?.length?'<div class="tablewrap"><table><tr><th>Customer</th><th>Truck / part</th><th>Contact</th><th>Kenya</th><th>International</th><th>Lead status</th><th>Notes</th></tr>'+leads.data.map(l=>'<tr><td>'+esc(l.customer_name)+'<br>'+esc(l.company_name||'')+'<br>'+esc(l.town||'')+'</td><td>'+esc(l.truck_make+' '+(l.truck_model||''))+'<br><strong>'+esc(l.part_needed)+'</strong><br>'+esc(l.part_number||'')+'<br><span class="small muted">'+esc(l.notes||'')+'</span></td><td><a href="tel:'+esc(l.phone)+'">'+esc(l.phone)+'</a><br>'+esc(l.email||'')+'<br><span class="small muted">'+(l.contact_consent?'Contact consent recorded':'No consent')+'</span></td><td><select data-lead-field="kenya_search_status" data-lead-id="'+l.id+'">'+['not_checked','found','not_found'].map(v=>'<option value="'+v+'" '+(v===l.kenya_search_status?'selected':'')+'>'+v.replace('_',' ')+'</option>').join('')+'</select></td><td><select data-lead-field="international_search_status" data-lead-id="'+l.id+'">'+['not_checked','found','not_found'].map(v=>'<option value="'+v+'" '+(v===l.international_search_status?'selected':'')+'>'+v.replace('_',' ')+'</option>').join('')+'</select></td><td><select data-lead-field="lead_status" data-lead-id="'+l.id+'">'+['new','contacted','quoted','won','lost'].map(v=>'<option value="'+v+'" '+(v===l.lead_status?'selected':'')+'>'+v+'</option>').join('')+'</select></td><td><input data-lead-field="owner_notes" data-lead-id="'+l.id+'" value="'+esc(l.owner_notes||'')+'" placeholder="Internal notes"><button class="btn alt small" data-save-note="'+l.id+'">Save</button></td></tr>').join('')+'</table></div>':'No customer enquiries yet.';
 }
 window.loadSellbotSalesDesk=loadSalesDesk;
 document.addEventListener('DOMContentLoaded',()=>{
  $('#partRequestForm')?.addEventListener('submit',submitPartRequest);
  refreshRole();
  client().auth.onAuthStateChange(()=>refreshRole());
  document.addEventListener('click',e=>{
   if(e.target.closest('[data-section="salesdesk"]'))setTimeout(loadSalesDesk,100);
   const read=e.target.closest('[data-alert-read]');
   if(read){client().from('sb_owner_notifications').update({read_at:new Date().toISOString()}).eq('id',read.dataset.alertRead).then(({error})=>{if(error)alert(error.message);else loadSalesDesk()})}
   const save=e.target.closest('[data-save-note]');
   if(save){const input=document.querySelector('[data-lead-field="owner_notes"][data-lead-id="'+save.dataset.saveNote+'"]');client().from('sb_sales_leads').update({owner_notes:input.value}).eq('id',save.dataset.saveNote).then(({error})=>{if(error)alert(error.message);else alert('Internal note saved.')})}
  });
  document.addEventListener('change',e=>{
   const el=e.target.closest('[data-lead-field]');if(!el||el.dataset.leadField==='owner_notes')return;
   client().from('sb_sales_leads').update({[el.dataset.leadField]:el.value}).eq('id',el.dataset.leadId).then(({error})=>{if(error)alert(error.message);else if(el.dataset.leadField==='kenya_search_status'&&el.value==='not_found')loadSalesDesk()});
  });
 });
})();
