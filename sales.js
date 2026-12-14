'use strict';
(function(){
 const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const isAdmin=()=>window.sellbotSalesAdmin===true,client=()=>window.sb;
 async function refreshRole(){if(!client())return;const {data:{session}}=await client().auth.getSession();window.sellbotSalesAdmin=session?.user?.app_metadata?.role==='admin';const n=$('#salesDeskNav');if(n)n.classList.toggle('hidden',!window.sellbotSalesAdmin);}
 async function submitPartRequest(e){
  e.preventDefault();const f=e.currentTarget,d=Object.fromEntries(new FormData(f));
  const rawPhone=d.phone.trim().replace(/[\\s()-]/g,'');const dial=d.phone_country_code||'+254';const phone=(dial==='+other'?'':dial)+rawPhone;
  const requestId=crypto.randomUUID();
  const p={id:requestId,customer_name:d.customer_name.trim(),phone,email:d.email||null,company_name:d.company_name||null,country:d.country||'Kenya',town:d.town||null,truck_make:d.truck_make,truck_model:d.truck_model||null,part_needed:d.part_needed.trim(),part_number:d.part_number||null,notes:d.notes||null,contact_consent:f.elements.contact_consent.checked,lead_source:'website'};
  const b=f.querySelector('button[type=submit]'),m=$('#partRequestMessage');b.disabled=true;m.textContent='Saving your request securely…';
  const {error}=await client().from('sb_sales_leads').insert(p);
  if(error){m.textContent='Could not send request: '+error.message;b.disabled=false;return;}
  try{const {data:r,error:x}=await client().functions.invoke('sellbot-agent',{body:{mode:'source_part',lead_id:requestId}});if(x)throw x;m.textContent=r?.message||'Request saved. Sourcing desk notified.';}
  catch(_){m.textContent='Your request is safely saved. The sourcing desk has been notified; automatic search needs attention.';}
  f.reset();b.disabled=false;
 }
 async function loadSalesDesk(){
  if(!isAdmin())return;
  const [L,N,F]=await Promise.all([client().from('sb_sales_leads').select('*').order('created_at',{ascending:false}).limit(100),client().from('sb_owner_notifications').select('*').is('read_at',null).order('created_at',{ascending:false}).limit(50),client().from('sb_sourcing_findings').select('*').order('checked_at',{ascending:false}).limit(150)]);
  $('#salesNotifications').innerHTML=N.error?esc(N.error.message):(N.data||[]).map(n=>'<div class="notice"><b>'+esc(n.title)+'</b><br>'+esc(n.message)+'<br><button class="btn alt small" data-alert-read="'+n.id+'">Mark read</button></div>').join('')||'No new owner notifications.';
  $('#salesLeads').innerHTML=L.error?esc(L.error.message):(L.data||[]).map(l=>{const fs=(F.data||[]).filter(x=>x.lead_id===l.id);return '<div class="panel"><div class="row"><b>'+esc(l.customer_name)+' · '+esc(l.phone)+'</b><span class="badge">'+esc(l.lead_status)+'</span></div><p>'+esc(l.truck_make+' '+(l.truck_model||''))+' — '+esc(l.part_needed)+' '+esc(l.part_number||'')+'</p><p>'+esc(l.country||'')+' · '+esc(l.town||'')+' | Kenya: '+esc(l.kenya_search_status)+' | International: '+esc(l.international_search_status)+'</p><div class="formgrid"><div class="field"><label>Sales status</label><select data-lead-status="'+l.id+'">'+['new','contacted','quoted','won','lost'].map(v=>'<option '+(v===l.lead_status?'selected':'')+'>'+v+'</option>').join('')+'</select></div><div class="field"><label>Internal notes</label><input data-lead-notes="'+l.id+'" value="'+esc(l.owner_notes||'')+'" placeholder="Supplier contacted, quote details…"></div></div><button class="btn alt small" data-lead-save="'+l.id+'">Save enquiry</button>'+fs.map(x=>'<div class="notice"><b>'+esc(x.supplier_name)+'</b> ('+esc(x.country)+')<br>'+esc(x.product_title||'')+'<br>'+esc(x.snippet||'')+'<br><a target="_blank" rel="noopener" href="'+esc(x.source_url||'#')+'">Open supplier source</a><br><b>UNVERIFIED — contact supplier to confirm stock, price and fitment.</b></div>').join('')+'</div>'}).join('')||'No customer enquiries yet.';
 }
 window.loadSellbotSalesDesk=loadSalesDesk;
 document.addEventListener('DOMContentLoaded',()=>{ $('#partRequestForm')?.addEventListener('submit',submitPartRequest);refreshRole();client().auth.onAuthStateChange(refreshRole);document.addEventListener('click',e=>{if(e.target.closest('[data-section="salesdesk"]'))setTimeout(loadSalesDesk,150);const r=e.target.closest('[data-alert-read]');if(r)client().from('sb_owner_notifications').update({read_at:new Date().toISOString()}).eq('id',r.dataset.alertRead).then(loadSalesDesk);const save=e.target.closest('[data-lead-save]');if(save){const id=save.dataset.leadSave,status=document.querySelector('[data-lead-status="'+id+'"]').value,notes=document.querySelector('[data-lead-notes="'+id+'"]').value;client().from('sb_sales_leads').update({lead_status:status,owner_notes:notes}).eq('id',id).then(r=>{if(r.error)alert(r.error.message);else loadSalesDesk();});}});});
})();
