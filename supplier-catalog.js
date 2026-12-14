'use strict';
(function(){
 const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 let products=[];
 const money=(n,c='KES')=>c==='KES'?'KSh '+Number(n).toLocaleString('en-KE'):Number(n).toLocaleString()+' '+esc(c);
 const dateLabel=v=>{if(!v)return 'Not recorded';const d=new Date(v);return Number.isNaN(d.getTime())?'Not recorded':d.toLocaleString();};
 function filtered(){
  const q=($('#supplierCatalogSearch')?.value||'').trim().toLowerCase(),supplier=$('#supplierCatalogFilter')?.value||'',category=$('#supplierCategoryFilter')?.value||'';
  return products.filter(p=>(!q||[p.part_name,p.part_number,p.truck_make,p.truck_model,p.description,p.supplier_name,p.country,p.town].join(' ').toLowerCase().includes(q))&&(!supplier||p.supplier_name===supplier)&&(!category||p.category===category));
 }
 function card(p,index){
  const photo=p.image_url?'<img loading="lazy" src="'+esc(p.image_url)+'" alt="'+esc(p.part_name)+'" onerror="this.parentElement.innerHTML=\'<span class="photo-pending">Supplier image unavailable</span>\'">':'<span class="photo-pending">No supplier photo supplied</span>';
  const price=p.price!==null&&p.price!==undefined?'<div class="price">'+money(p.price,p.currency)+'</div>':'<div class="price">Request current price</div>';
  const link=p.product_url?'<a class="small" target="_blank" rel="noopener noreferrer" href="'+esc(p.product_url)+'">Open supplier listing</a>':'';
  return '<article class="panel supplier-product"><div class="supplier-product-photo">'+photo+'</div><div class="productbody"><span class="tag">'+esc(p.truck_make)+(p.truck_model?' · '+esc(p.truck_model):'')+'</span><span class="tag">Supplier verified</span><h3>'+esc(p.part_name)+'</h3><div class="muted small">Part / OEM number: '+esc(p.part_number||'Not supplied')+'</div><div class="muted small">'+esc(p.supplier_name)+' · '+esc([p.town,p.country].filter(Boolean).join(', '))+'</div><div class="muted small">'+esc(p.item_condition||'Condition not supplied')+' · '+Number(p.quantity||0)+' confirmed unit(s)</div>'+price+'<div class="muted small">Stock checked: '+esc(dateLabel(p.last_verified_at))+'</div>'+link+'<div class="actions" style="margin-top:10px"><button class="btn" type="button" data-catalog-request="'+index+'">Request a quote</button></div></div></article>';
 }
 function render(){
  const root=$('#supplierCatalogProducts');if(!root)return;
  const rows=filtered();
  root.innerHTML=rows.length?rows.map(p=>card(p,products.indexOf(p))).join(''):'<div class="panel empty">No verified in-stock parts match this search. Request the part and TruckParts AI will search for possible suppliers.</div>';
  const count=$('#supplierCatalogCount');if(count)count.textContent=products.length+' verified stock listing(s)';
  const featured=$('#featuredTruckParts');if(featured)featured.innerHTML=products.slice(0,4).map(p=>card(p,products.indexOf(p))).join('')||'<div class="panel empty">No supplier-confirmed stock has been published yet. No sample listings are displayed.</div>';
 }
 function fillFilters(){
  const suppliers=[...new Set(products.map(p=>p.supplier_name).filter(Boolean))].sort(),categories=[...new Set(products.map(p=>p.category).filter(Boolean))].sort();
  const ss=$('#supplierCatalogFilter'),cs=$('#supplierCategoryFilter');
  if(ss)ss.innerHTML='<option value="">All verified suppliers</option>'+suppliers.map(v=>'<option value="'+esc(v)+'">'+esc(v)+'</option>').join('');
  if(cs)cs.innerHTML='<option value="">All categories</option>'+categories.map(v=>'<option value="'+esc(v)+'">'+esc(v)+'</option>').join('');
 }
 function openRequest(index){
  const p=products[Number(index)];if(!p)return;
  const modal=$('#catalogRequestModal'),form=$('#catalogRequestForm');if(!modal||!form)return;
  form.elements.product_index.value=String(index);
  $('#catalogRequestProduct').textContent=p.part_name+' · '+(p.part_number||'No part number')+' · '+p.supplier_name;
  modal.classList.remove('hidden');modal.scrollIntoView({behavior:'smooth',block:'center'});
 }
 async function loadPublicStock(){
  const root=$('#supplierCatalogProducts');if(root)root.innerHTML='<div class="empty">Loading supplier-confirmed stock…</div>';
  const {data,error}=await window.sb.rpc('sb_public_verified_parts');
  if(error){products=[];if(root)root.innerHTML='<div class="panel notice">Verified stock is temporarily unavailable. The public catalogue will not show unverified sample products. Please use Request a part while the stock connection is checked.</div>';const count=$('#supplierCatalogCount');if(count)count.textContent='Stock connection unavailable';render();return;}
  products=(data||[]).map(p=>({...p,price:p.price===null?null:Number(p.price),quantity:Number(p.quantity||0)}));
  fillFilters();render();
 }
 async function loadOwnerRequests(){
  const root=$('#catalogOwnerRequests');if(!root||window.sellbotSalesAdmin!==true)return;
  const {data,error}=await window.sb.from('sb_supplier_catalog_requests').select('*').order('created_at',{ascending:false}).limit(100);
  if(error){root.textContent='Could not load quote requests: '+error.message;return;}
  if(!data?.length){root.textContent='No supplier catalogue quote requests yet.';return;}
  root.innerHTML='<div class="tablewrap"><table><tr><th>Customer / contact</th><th>Requested part</th><th>Truck details</th><th>Qty</th><th>Status</th><th>Supplier cost (KES)</th><th>Customer quote (KES)</th><th>Payment</th><th>Save</th></tr>'+data.map(r=>'<tr><td>'+esc(r.customer_name)+'<br>'+esc(r.customer_phone)+'<br>'+esc(r.customer_email||'')+'</td><td><strong>'+esc(r.product_name)+'</strong><br>'+esc(r.supplier_name)+'<br>'+esc(r.part_number||'')+'</td><td>'+esc([r.truck_make,r.truck_model,r.truck_year].filter(Boolean).join(' '))+'<br>Chassis: '+esc(r.chassis_number||'Not supplied')+'<br>'+esc(r.customer_notes||'')+'</td><td>'+r.quantity+'</td><td><select data-cr-status="'+r.id+'">'+['new','supplier_contacted','quoted','confirmed','fulfilled','cancelled','unable_to_source'].map(v=>'<option value="'+v+'" '+(r.request_status===v?'selected':'')+'>'+v.replaceAll('_',' ')+'</option>').join('')+'</select></td><td><input style="width:110px" type="number" min="0" step=".01" data-cr-cost="'+r.id+'" value="'+(r.supplier_cost_kes??'')+'"></td><td><input style="width:110px" type="number" min="0" step=".01" data-cr-quote="'+r.id+'" value="'+(r.customer_quote_kes??'')+'"></td><td><select data-cr-payment="'+r.id+'">'+['not_paid','pending','paid','refunded'].map(v=>'<option value="'+v+'" '+(r.payment_status===v?'selected':'')+'>'+v.replaceAll('_',' ')+'</option>').join('')+'</select><br><span class="small muted">'+(r.realised_margin_kes==null?'Margin not realised':'Realised margin: KSh '+Number(r.realised_margin_kes).toLocaleString())+'</span></td><td><button class="btn alt small" data-cr-save="'+r.id+'">Save</button></td></tr>').join('')+'</table></div><p class="small muted">Margin is recognised only when status is fulfilled and payment is marked paid.</p>';
 }
 document.addEventListener('DOMContentLoaded',()=>{
  ['supplierCatalogSearch','supplierCatalogFilter','supplierCategoryFilter'].forEach(id=>{const el=document.getElementById(id);el?.addEventListener('input',render);el?.addEventListener('change',render);});
  loadPublicStock();
  document.addEventListener('click',async e=>{
   const request=e.target.closest('[data-catalog-request]');if(request){openRequest(request.dataset.catalogRequest);return;}
   if(e.target.closest('[data-catalog-close]')){$('#catalogRequestModal')?.classList.add('hidden');return;}
   const save=e.target.closest('[data-cr-save]');if(save){
    const id=save.dataset.crSave,status=document.querySelector('[data-cr-status="'+id+'"]').value,cost=document.querySelector('[data-cr-cost="'+id+'"]').value,quote=document.querySelector('[data-cr-quote="'+id+'"]').value,payment=document.querySelector('[data-cr-payment="'+id+'"]').value;
    const {error}=await window.sb.from('sb_supplier_catalog_requests').update({request_status:status,supplier_cost_kes:cost===''?null:Number(cost),customer_quote_kes:quote===''?null:Number(quote),payment_status:payment}).eq('id',id);
    if(error)alert(error.message);else{alert('Request updated.');loadOwnerRequests();}
   }
   if(e.target.closest('[data-section="salesdesk"]'))setTimeout(loadOwnerRequests,250);
  });
  $('#catalogRequestForm')?.addEventListener('submit',async e=>{
   e.preventDefault();const form=e.currentTarget,{data:{user}}=await window.sb.auth.getUser();
   if(!user){alert('Please sign in or create an account before requesting a quote.');$('#catalogRequestModal')?.classList.add('hidden');$('#authOpen')?.click();return;}
   const f=Object.fromEntries(new FormData(form)),p=products[Number(f.product_index)];if(!p)return;
   const payload={customer_user_id:user.id,customer_name:f.customer_name.trim(),customer_phone:f.customer_phone.trim(),customer_email:f.customer_email||user.email||null,supplier_name:p.supplier_name,product_name:p.part_name,part_number:p.part_number||null,category:p.category||null,listed_fitment:[p.truck_make,p.truck_model].filter(Boolean).join(' '),source_url:p.product_url||null,truck_make:f.truck_make||p.truck_make||null,truck_model:f.truck_model||p.truck_model||null,truck_year:f.truck_year||null,chassis_number:f.chassis_number||null,quantity:Number(f.quantity||1),customer_notes:f.customer_notes||null,listed_price_kes:p.currency==='KES'&&p.price!==null?p.price:null};
   const btn=form.querySelector('button[type="submit"]');btn.disabled=true;
   const {error}=await window.sb.from('sb_supplier_catalog_requests').insert(payload);btn.disabled=false;
   if(error){alert('Could not submit request: '+error.message);return;}
   form.reset();$('#catalogRequestModal')?.classList.add('hidden');alert('Quote request received. The team must reconfirm stock, price, condition, delivery and exact fitment before sending an offer.');
  });
 });
 window.renderSellbotSupplierCatalog=render;
 window.refreshSellbotPublicStock=loadPublicStock;
})();