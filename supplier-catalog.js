'use strict';
(function(){
 const products=[
  {supplier:'Mecka Truck Parts',name:'Foton Auman 485 axle reducer housing and differential bearing cap assembly',sku:'ZL485D1-2402200',category:'Axle & chassis',fit:'Foton Auman 485',image:'https://meckatruckparts.com/wp-content/uploads/2026/11/ZL485D1-2402200.webp',url:'https://meckatruckparts.com/catalog/',price:null},
  {supplier:'Mecka Truck Parts',name:'Cylindrical roller bearing',sku:'NJ307EV-200264',category:'Axle & chassis',fit:'Universal truck application — confirm fitment',image:'https://meckatruckparts.com/wp-content/uploads/2026/11/NJ307EV-200264.webp',url:'https://meckatruckparts.com/catalog/',price:null},
  {supplier:'Mecka Truck Parts',name:'Foton 1061 / 1069 gearbox synchronizer ring',sku:'M-1701149-646-3362',category:'Transmission',fit:'Foton 1061 / 1069',image:'https://meckatruckparts.com/wp-content/uploads/2026/11/M-1701149-646-3362.webp',url:'https://meckatruckparts.com/catalog/',price:null},
  {supplier:'Mecka Truck Parts',name:'Sinotruk HOWO WD615 silicone oil cooling fan',sku:'VG1500060402',category:'Engine & cooling',fit:'Sinotruk HOWO WD615',image:'https://meckatruckparts.com/wp-content/uploads/2026/11/VG1500060402.webp',url:'https://meckatruckparts.com/catalog/',price:null},
  {supplier:'Mecka Truck Parts',name:'Foton Auman AKBZ rear axle spring slide plate',sku:'HFF2401293-4',category:'Suspension',fit:'Foton Auman AKBZ',image:'https://meckatruckparts.com/wp-content/uploads/2026/11/HFF2401293-4.webp',url:'https://meckatruckparts.com/catalog/',price:null},
  {supplier:'Mecka Truck Parts',name:'Foton Auman GTL high-mount air intake pipe',sku:'H4119102011A0',category:'Engine & air intake',fit:'Foton Auman GTL',image:'https://meckatruckparts.com/wp-content/uploads/2026/11/H4119102011A0.webp',url:'https://meckatruckparts.com/catalog/',price:null},
  {supplier:'PRINTAN Limited',name:'Fuel filter',sku:'VG1560080012',category:'Filters',fit:'HOWO models — confirm exact variant',image:'',url:'https://www.printan.co.ke/spare-parts',price:1400},
  {supplier:'PRINTAN Limited',name:'Fuel filter',sku:'1000442956',category:'Filters',fit:'HOWO models — confirm exact variant',image:'',url:'https://www.printan.co.ke/spare-parts',price:1400},
  {supplier:'PRINTAN Limited',name:'Fuel filter',sku:'1000422384',category:'Filters',fit:'HOWO models — confirm exact variant',image:'',url:'https://www.printan.co.ke/spare-parts',price:1300},
  {supplier:'PRINTAN Limited',name:'12-speed range block molded hose assembly (high gear)',sku:'WG2203250022',category:'Gearbox & powertrain',fit:'HOWO gearbox application — confirm variant',image:'',url:'https://www.printan.co.ke/spare-parts',price:800},
  {supplier:'PRINTAN Limited',name:'12-speed range block molded hose assembly (low gear)',sku:'WG2203250021',category:'Gearbox & powertrain',fit:'HOWO gearbox application — confirm variant',image:'',url:'https://www.printan.co.ke/spare-parts',price:1000},
  {supplier:'PRINTAN Limited',name:'1st and 2nd gear synchronizer assembly',sku:'6TS40-3168',category:'Gearbox & powertrain',fit:'Confirm gearbox model',image:'',url:'https://www.printan.co.ke/spare-parts',price:10000},
  {supplier:'PRINTAN Limited',name:'2-position 5-way valve with quick connector assembly',sku:'WG2209250006',category:'Brakes',fit:'Confirm truck and valve specification',image:'',url:'https://www.printan.co.ke/spare-parts',price:25000},
  {supplier:'PRINTAN Limited',name:'200L aluminium alloy fuel tank assembly',sku:'FG9704555200',category:'Fuel system',fit:'Confirm tank mounting and model',image:'',url:'https://www.printan.co.ke/spare-parts',price:40000},
  {supplier:'PRINTAN Limited',name:'20A normally-open relay',sku:'WG9725584002',category:'Electrical',fit:'Confirm electrical specification',image:'',url:'https://www.printan.co.ke/spare-parts',price:800},
  {supplier:'PRINTAN Limited',name:'28V / 70A generator',sku:'VG1095094002',category:'Electrical',fit:'Confirm engine and alternator fitment',image:'',url:'https://www.printan.co.ke/spare-parts',price:28000},
  {supplier:'PRINTAN Limited',name:'2nd and 3rd gear synchronizer assembly',sku:'DC6J65TM32-120',category:'Gearbox & powertrain',fit:'Confirm gearbox model',image:'',url:'https://www.printan.co.ke/spare-parts',price:10000},
  {supplier:'PRINTAN Limited',name:'2nd gear thrust washer',sku:'DC6J60TA-111',category:'Gearbox & powertrain',fit:'Confirm gearbox model',image:'',url:'https://www.printan.co.ke/spare-parts',price:1000},
  {supplier:'Emidern Auto Spares',name:'Dashboard / clocks — Sinotruk HOWO',sku:'Supplier part number not shown',category:'Electrical & cabin',fit:'Sinotruk HOWO — confirm variant',image:'',url:'https://emidern.co.ke/shop/',price:null},
  {supplier:'Emidern Auto Spares',name:'Combination pedal — Sinotruk HOWO',sku:'Supplier part number not shown',category:'Body & cabin',fit:'Sinotruk HOWO — confirm variant',image:'',url:'https://emidern.co.ke/shop/',price:null},
  {supplier:'Emidern Auto Spares',name:'Front bumper — Sinotruk HOWO',sku:'Supplier part number not shown',category:'Body & cabin',fit:'Sinotruk HOWO — confirm variant',image:'',url:'https://emidern.co.ke/shop/',price:null},
  {supplier:'Emidern Auto Spares',name:'Front fog light — Sinotruk',sku:'Supplier part number not shown',category:'Lighting',fit:'Sinotruk — confirm model/year',image:'',url:'https://emidern.co.ke/shop/',price:null}
 ];
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const money=n=>'KSh '+Number(n).toLocaleString('en-KE');
 function renderFeatured(){
  const root=document.getElementById('featuredTruckParts');if(!root)return;
  const start=window.__truckPartsFeaturedStart||0;
  const picks=Array.from({length:4},(_,i)=>({...products[(start+i)%products.length],index:(start+i)%products.length}));
  root.innerHTML=picks.map(p=>'<article class="featured-truck-card"><div class="featured-truck-photo">'+(p.image?'<img loading="lazy" src="'+esc(p.image)+'" alt="'+esc(p.name)+'" onerror="this.outerHTML=\'<span class=\\\'part-icon\\\'>⚙</span>\'">':'<span class="part-icon">⚙</span>')+'</div><div class="featured-truck-info"><span class="tag">'+esc(p.category)+'</span><h4>'+esc(p.name)+'</h4><div class="muted small">'+esc(p.supplier)+' · '+esc(p.sku)+'</div><div class="price">'+(p.price?money(p.price):'Request price')+'</div><button class="btn" type="button" data-catalog-request="'+p.index+'">Check availability</button></div></article>').join('');
 }
 function render(){
  const root=document.getElementById('supplierCatalogProducts');if(!root)return;
  const q=(document.getElementById('supplierCatalogSearch')?.value||'').trim().toLowerCase();
  const supplier=document.getElementById('supplierCatalogFilter')?.value||'';
  const category=document.getElementById('supplierCategoryFilter')?.value||'';
  const rows=products.map((p,index)=>({...p,index})).filter(p=>(!q||(p.name+' '+p.sku+' '+p.fit+' '+p.supplier).toLowerCase().includes(q))&&(!supplier||p.supplier===supplier)&&(!category||p.category===category));
  root.innerHTML=rows.length?rows.map(p=>'<article class="panel supplier-product"><div class="supplier-product-photo">'+(p.image?'<img loading="lazy" src="'+esc(p.image)+'" alt="'+esc(p.name)+'" onerror="this.parentElement.innerHTML=\\'<span class=\\\"photo-pending\\\">Supplier image unavailable</span>\\'">':'<span class="photo-pending">Supplier photo not supplied in this preview</span>')+'</div><div class="productbody"><div class="tag">'+esc(p.category)+'</div><div class="tag">'+esc(p.supplier)+'</div><h3>'+esc(p.name)+'</h3><div class="muted small">Part / SKU: '+esc(p.sku)+'</div><div class="muted small">Listed application: '+esc(p.fit)+'</div><div class="price">'+(p.price?money(p.price):'Request current price')+'</div><div class="muted small">'+(p.price?'Previously listed supplier price; current price and stock must be reconfirmed.':'Supplier price and stock require confirmation.')+'</div><div class="actions"><button class="btn" type="button" data-catalog-request="'+p.index+'">Request price & availability</button></div></div></article>').join(''):'<div class="panel empty">No supplier catalogue items match this search.</div>';
  const count=document.getElementById('supplierCatalogCount');if(count)count.textContent=rows.length+' catalogue entries · quote through SELLBOT';
 }
 function openRequest(index){
  const p=products[Number(index)];if(!p)return;
  const modal=document.getElementById('catalogRequestModal');if(!modal)return;
  const form=document.getElementById('catalogRequestForm');
  form.elements.product_index.value=String(index);
  document.getElementById('catalogRequestProduct').textContent=p.name+' · '+p.sku+' · '+p.supplier;
  modal.classList.remove('hidden');
  modal.scrollIntoView({behavior:'smooth',block:'center'});
 }
 async function loadOwnerRequests(){
  const root=document.getElementById('catalogOwnerRequests');if(!root||window.sellbotSalesAdmin!==true)return;
  const {data,error}=await window.sb.from('sb_supplier_catalog_requests').select('*').order('created_at',{ascending:false}).limit(100);
  if(error){root.textContent='Could not load quote requests: '+error.message;return;}
  if(!data?.length){root.textContent='No supplier-catalogue quote requests yet.';return;}
  root.innerHTML='<div class="tablewrap"><table><tr><th>Customer / contact</th><th>Requested part</th><th>Truck details</th><th>Qty</th><th>Status</th><th>Supplier cost (KES)</th><th>Customer quote (KES)</th><th>Payment</th><th>Save</th></tr>'+data.map(r=>'<tr><td>'+esc(r.customer_name)+'<br>'+esc(r.customer_phone)+'<br>'+esc(r.customer_email||'')+'</td><td><strong>'+esc(r.product_name)+'</strong><br>'+esc(r.supplier_name)+'<br>'+esc(r.part_number||'')+'</td><td>'+esc([r.truck_make,r.truck_model,r.truck_year].filter(Boolean).join(' '))+'<br>Chassis: '+esc(r.chassis_number||'Not supplied')+'<br>'+esc(r.customer_notes||'')+'</td><td>'+r.quantity+'</td><td><select data-cr-status="'+r.id+'">'+['new','supplier_contacted','quoted','confirmed','fulfilled','cancelled','unable_to_source'].map(v=>'<option value="'+v+'" '+(r.request_status===v?'selected':'')+'>'+v.replaceAll('_',' ')+'</option>').join('')+'</select></td><td><input style="width:110px" type="number" min="0" step=".01" data-cr-cost="'+r.id+'" value="'+(r.supplier_cost_kes??'')+'"></td><td><input style="width:110px" type="number" min="0" step=".01" data-cr-quote="'+r.id+'" value="'+(r.customer_quote_kes??'')+'"></td><td><select data-cr-payment="'+r.id+'">'+['not_paid','pending','paid','refunded'].map(v=>'<option value="'+v+'" '+(r.payment_status===v?'selected':'')+'>'+v.replaceAll('_',' ')+'</option>').join('')+'</select><br><span class="small muted">'+(r.realised_margin_kes==null?'Margin not realised':'Realised margin: KSh '+Number(r.realised_margin_kes).toLocaleString('en-KE'))+'</span></td><td><button class="btn alt small" data-cr-save="'+r.id+'">Save</button></td></tr>').join('')+'</table></div><p class="small muted">Margin is recognised only when status is fulfilled and payment is marked paid. Quotes and pending requests are not revenue.</p>';
 }
 document.addEventListener('DOMContentLoaded',()=>{
  ['supplierCatalogSearch','supplierCatalogFilter','supplierCategoryFilter'].forEach(id=>document.getElementById(id)?.addEventListener('input',render));
  ['supplierCatalogFilter','supplierCategoryFilter'].forEach(id=>document.getElementById(id)?.addEventListener('change',render));
  render();renderFeatured();\n  setInterval(()=>{window.__truckPartsFeaturedStart=((window.__truckPartsFeaturedStart||0)+4)%products.length;renderFeatured();},7000);
  document.addEventListener('click',async e=>{
   const request=e.target.closest('[data-catalog-request]');if(request){openRequest(request.dataset.catalogRequest);return}
   if(e.target.closest('[data-catalog-close]')){document.getElementById('catalogRequestModal')?.classList.add('hidden');return}
   const save=e.target.closest('[data-cr-save]');if(save){
    const id=save.dataset.crSave, status=document.querySelector('[data-cr-status="'+id+'"]').value,
     cost=document.querySelector('[data-cr-cost="'+id+'"]').value, quote=document.querySelector('[data-cr-quote="'+id+'"]').value,
     payment=document.querySelector('[data-cr-payment="'+id+'"]').value;
    const {error}=await window.sb.from('sb_supplier_catalog_requests').update({request_status:status,supplier_cost_kes:cost===''?null:Number(cost),customer_quote_kes:quote===''?null:Number(quote),payment_status:payment}).eq('id',id);
    if(error)alert(error.message);else{alert('Request updated.');loadOwnerRequests()} 
   }
   if(e.target.closest('[data-section="salesdesk"]'))setTimeout(loadOwnerRequests,250);
  });
  document.getElementById('catalogRequestForm')?.addEventListener('submit',async e=>{
   e.preventDefault();const form=e.currentTarget;
   const {data:{user}}=await window.sb.auth.getUser();
   if(!user){alert('Please sign in or create an account before requesting a quote.');document.getElementById('catalogRequestModal').classList.add('hidden');document.getElementById('authOpen')?.click();return}
   const f=Object.fromEntries(new FormData(form)),p=products[Number(f.product_index)];
   if(!p)return;
   const payload={customer_user_id:user.id,customer_name:f.customer_name.trim(),customer_phone:f.customer_phone.trim(),customer_email:f.customer_email||user.email||null,supplier_name:p.supplier,product_name:p.name,part_number:p.sku,category:p.category,listed_fitment:p.fit,source_url:p.url,truck_make:f.truck_make||null,truck_model:f.truck_model||null,truck_year:f.truck_year||null,chassis_number:f.chassis_number||null,quantity:Number(f.quantity||1),customer_notes:f.customer_notes||null,listed_price_kes:p.price||null};
   const btn=form.querySelector('button[type="submit"]');btn.disabled=true;
   const {error}=await window.sb.from('sb_supplier_catalog_requests').insert(payload);btn.disabled=false;
   if(error){alert('Could not submit request: '+error.message);return}
   form.reset();document.getElementById('catalogRequestModal').classList.add('hidden');alert('Request received inside SELLBOT AI. Our team will confirm supplier price, stock and fitment before sending you a quote.');
  });
 });
 window.renderSellbotSupplierCatalog=render;
})();