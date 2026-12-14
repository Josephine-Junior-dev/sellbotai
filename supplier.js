'use strict';
(function(){
 const $=s=>document.querySelector(s);
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const db=()=>window.sb;
 const admin=()=>window.sellbotSalesAdmin===true;
 async function refresh(){
  if(!admin()||!db())return;
  const [sup,items,leads]=await Promise.all([
   db().from('sb_suppliers').select('*').order('business_name'),
   db().from('sb_supplier_inventory').select('*,sb_suppliers(business_name,country,town,phone,website,verification_status)').order('updated_at',{ascending:false}).limit(150),
   db().from('sb_sales_leads').select('id,customer_name,truck_make,truck_model,part_needed,kenya_search_status').order('created_at',{ascending:false}).limit(100)
  ]);
  const select=$('#supplierSelect');
  if(select)select.innerHTML='<option value="">Choose supplier</option>'+(sup.data||[]).map(x=>'<option value="'+x.id+'">'+esc(x.business_name)+' · '+esc(x.country)+'</option>').join('');
  const leadSelect=$('#leadToSource');
  if(leadSelect)leadSelect.innerHTML='<option value="">Choose customer request</option>'+(leads.data||[]).map(x=>'<option value="'+x.id+'">'+esc(x.customer_name+' · '+x.truck_make+' '+(x.truck_model||'')+' · '+x.part_needed)+'</option>').join('');
  const box=$('#supplierResults');
  if(box)box.innerHTML=(sup.error||items.error)?esc((sup.error||items.error).message):(items.data?.length?'<div class="tablewrap"><table><tr><th>Part</th><th>Truck</th><th>Supplier</th><th>Price</th><th>Availability</th><th>Verified</th></tr>'+items.data.map(x=>'<tr><td>'+esc(x.part_name)+'<br>'+esc(x.part_number||'')+'</td><td>'+esc(x.truck_make+' '+(x.truck_model||''))+'</td><td>'+esc(x.sb_suppliers?.business_name||'')+' · '+esc(x.sb_suppliers?.country||'')+'<br>'+esc(x.sb_suppliers?.phone||'')+'</td><td>'+esc(x.price??'Quote required')+' '+esc(x.currency)+'</td><td>'+esc(x.availability_status)+' / '+esc(x.item_condition)+'</td><td>'+esc(x.last_verified_at?new Date(x.last_verified_at).toLocaleString():'Never')+'</td></tr>').join('')+'</table></div>':'No supplier stock recorded yet.')+'<p class="small muted">Supplier records: '+(sup.data?.length||0)+'. Private owner records only.</p>';
 }
 async function source(){
  const leadId=$('#leadToSource')?.value,scope=$('#sourceScope')?.value;
  if(!leadId)return alert('Choose a customer request.');
  const {data:lead,error:le}=await db().from('sb_sales_leads').select('*').eq('id',leadId).single();
  if(le)return alert(le.message);
  if(scope==='International'&&lead.kenya_search_status!=='not_found')return alert('First search Kenya and record no local match.');
  let q=db().from('sb_supplier_inventory').select('*,sb_suppliers(business_name,country,town,phone,website,verification_status)').ilike('truck_make','%'+lead.truck_make+'%').ilike('part_name','%'+lead.part_needed+'%');
  const {data,error}=await q.limit(100);
  if(error)return alert(error.message);
  const rows=(data||[]).filter(x=>scope==='Kenya'?String(x.sb_suppliers?.country||'').toLowerCase()==='kenya':String(x.sb_suppliers?.country||'').toLowerCase()!=='kenya');
  const matches=rows.filter(x=>x.availability_status==='in_stock'&&x.sb_suppliers?.verification_status==='verified');
  $('#leadSearchResults').innerHTML='<div class="notice"><strong>'+scope+' supplier directory search:</strong> '+rows.length+' possible record(s), '+matches.length+' verified supplier + in-stock match(es). '+(rows.length?'<div class="tablewrap"><table><tr><th>Part</th><th>Supplier</th><th>Country</th><th>Price</th><th>Status</th><th>Contact</th></tr>'+rows.map(x=>'<tr><td>'+esc(x.part_name)+'<br>'+esc(x.part_number||'')+'</td><td>'+esc(x.sb_suppliers?.business_name||'')+'</td><td>'+esc(x.sb_suppliers?.country||'')+'</td><td>'+esc(x.price??'Quote required')+' '+esc(x.currency)+'</td><td>'+esc(x.availability_status)+' · '+esc(x.sb_suppliers?.verification_status)+'</td><td>'+esc(x.sb_suppliers?.phone||'')+(x.product_url?'<br><a target="_blank" rel="noopener" href="'+esc(x.product_url)+'">Supplier page</a>':'')+'</td></tr>').join('')+'</table></div>':'No matching saved supplier record.')+'</div>';
  const user=(await db().auth.getUser()).data.user;
  await db().from('sb_sourcing_searches').insert({lead_id:leadId,query_text:lead.truck_make+' '+(lead.truck_model||'')+' '+lead.part_needed,country_scope:scope,result_count:rows.length,searched_by:user?.id||null});
  if(scope==='Kenya')await db().from('sb_sales_leads').update({kenya_search_status:rows.length?'found':'not_found'}).eq('id',leadId);
  else await db().from('sb_sales_leads').update({international_search_status:rows.length?'found':'not_found'}).eq('id',leadId);
  if(window.loadSellbotSalesDesk)window.loadSellbotSalesDesk();
 }
 document.addEventListener('DOMContentLoaded',()=>{
  $('#supplierForm')?.addEventListener('submit',async e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.currentTarget));const {error}=await db().from('sb_suppliers').insert(d);if(error)alert(error.message);else{e.currentTarget.reset();e.currentTarget.elements.country.value='Kenya';alert('Supplier saved. Verify business contact before relying on it.');refresh()}});
  $('#supplierStockForm')?.addEventListener('submit',async e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.currentTarget));d.price=d.price?Number(d.price):null;d.quantity=Number(d.quantity||0);if(d.availability_status==='in_stock')d.last_verified_at=new Date().toISOString();const {error}=await db().from('sb_supplier_inventory').insert(d);if(error)alert(error.message);else{e.currentTarget.reset();alert('Part record saved. Only mark in-stock after supplier confirmation.');refresh()}});
  $('#refreshSuppliers')?.addEventListener('click',refresh);
  $('#runSupplierSearch')?.addEventListener('click',source);
  document.addEventListener('click',e=>{if(e.target.closest('[data-section="salesdesk"]'))setTimeout(refresh,200)});
  if(window.sellbotSalesAdmin)refresh();
 });
 window.refreshSellbotSuppliers=refresh;
})();
