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
 function render(){
  const root=document.getElementById('supplierCatalogProducts');if(!root)return;
  const q=(document.getElementById('supplierCatalogSearch')?.value||'').trim().toLowerCase();
  const supplier=document.getElementById('supplierCatalogFilter')?.value||'';
  const category=document.getElementById('supplierCategoryFilter')?.value||'';
  const rows=products.filter(p=>(!q||(p.name+' '+p.sku+' '+p.fit+' '+p.supplier).toLowerCase().includes(q))&&(!supplier||p.supplier===supplier)&&(!category||p.category===category));
  root.innerHTML=rows.length?rows.map(p=>'<article class="panel supplier-product"><a class="supplier-product-photo" href="'+esc(p.url)+'" target="_blank" rel="noopener noreferrer">'+(p.image?'<img loading="lazy" src="'+esc(p.image)+'" alt="'+esc(p.name)+'">':'<span class="photo-pending">Supplier photo not available in catalogue preview</span>')+'</a><div class="productbody"><div class="tag">'+esc(p.category)+'</div><div class="tag">'+esc(p.supplier)+'</div><h3>'+esc(p.name)+'</h3><div class="muted small">Part / SKU: '+esc(p.sku)+'</div><div class="muted small">Listed application: '+esc(p.fit)+'</div><div class="price">'+(p.price?money(p.price):'Price on request')+'</div><div class="muted small">'+(p.price?'Price displayed on supplier website when checked. Confirm current price before ordering.':'Supplier does not publish a price on this listing; request a quotation.')+'</div><div class="actions"><a class="btn" href="'+esc(p.url)+'" target="_blank" rel="noopener noreferrer">View supplier listing</a><a class="btn alt" href="https://wa.me/?text='+encodeURIComponent('Hello, I found this part on SELLBOT AI: '+p.name+' | Part number: '+p.sku+'. Please confirm current price, stock and fitment.')+'" target="_blank" rel="noopener noreferrer">Enquire</a></div></div></article>').join(''):'<div class="panel empty">No supplier catalogue items match this search.</div>';
  const count=document.getElementById('supplierCatalogCount');if(count)count.textContent=rows.length+' supplier catalogue entries';
 }
 document.addEventListener('DOMContentLoaded',()=>{
  ['supplierCatalogSearch','supplierCatalogFilter','supplierCategoryFilter'].forEach(id=>document.getElementById(id)?.addEventListener('input',render));
  ['supplierCatalogFilter','supplierCategoryFilter'].forEach(id=>document.getElementById(id)?.addEventListener('change',render));
  render();
 });
 window.renderSellbotSupplierCatalog=render;
})();