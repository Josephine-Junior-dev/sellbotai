'use strict';
const SB_TRUCKS={
"Sinotruk / HOWO":["HOWO TX 300","HOWO TX 340","HOWO TX 400","HOWO TX 440","HOWO TX 460","HOWO NX","HOWO MAX","HOWO T5G","HOWO A7","HOWO H2","HOWO H3","HOWO 6x4","HOWO 8x4"],
"Scania":["P-series","G-series","R-series","S-series","P410","G410","R450","R500"],
"Volvo Trucks":["FH","FH12","FH13","FH16","FM","FMX","FE","FL"],
"Mercedes-Benz Trucks":["Actros","Arocs","Axor","Atego"],
"Isuzu":["NPR","NQR","NMR","NPS","FRR","FSR","FTR","FVR","FVZ"],
"Mitsubishi Fuso":["Canter","Fighter","FI","FA","FE","FG","FJ"],
"Hino":["300 Series","500 Series","700 Series","Dutro","Ranger","Profia"],
"FAW":["JH6","J5P","CA3250","Tiger"],
"MAN":["TGS","TGX","TGM","TGL"],
"UD Trucks":["Quester CWE","Quester CKE","Quester GWE","Croner LKE","Croner PKE"],
"Tata":["Prima","Signa","Ultra","LPT","LPK"],
"Shacman":["X3000","X5000","F3000","L3000"],
"Foton":["Auman","Aumark","Ollin"],
"Ashok Leyland":["Boss","Ecomet","U-Truck","Partner"],
"Iveco":["Stralis","Trakker","Eurocargo"],
"Renault Trucks":["K","T","C","D"],
"DAF":["XF","CF","LF"],
"Beiben":["NG80","V3"],
"Dongfeng":["KX","KL","KR"]
};
const SB_CATEGORIES={
"Engine parts":["Engine block","Cylinder head","Pistons and rings","Crankshaft","Camshaft","Valves","Oil pump","Fuel injectors","Fuel pump","Turbocharger","Engine mounts","Gaskets and seals"],
"Gearbox & transmission":["Gearbox","Gear selectors","Clutch kit","Clutch plate","Pressure plate","Propeller shaft","Universal joints"],
"Brakes":["Brake pads","Brake shoes","Brake chambers","Air valves","ABS components","Brake drums","Discs"],
"Suspension & steering":["Leaf springs","Shock absorbers","Steering box","Power steering pump","Tie rods","Ball joints"],
"Differential & axles":["Differential","Crown wheel and pinion","Axle shafts","Wheel hubs","Bearings"],
"Electrical":["Alternator","Starter motor","Wiring harness","ECU","Sensors","Batteries","Switches"],
"Filters & service parts":["Oil filters","Fuel filters","Air filters","Water separators","Belts"],
"Cabin & interior — ALL CABIN PARTS":["Dashboard / instrument cluster","Dashboard panels","Steering wheel","Driver and passenger seats","Seat belts","Door panels","Door handles","Cabin switches and controls","Windows and windscreen","Side mirrors","Wipers and wiper motor","Cabin locks","Floor mats","Interior trims and fittings","Air-conditioning parts","Cabin wiring harness","Sleeper bunk and accessories","Complete cabin assembly","Cabin mounts","Sun visors","Glove box"],
"Body & exterior":["Bumpers","Grilles","Doors","Bonnet panels","Mudguards","Side steps","Chassis components"],
"Lights & mirrors":["Headlamps","Tail lamps","Indicator lamps","Work lights","Side mirrors"],
"Cooling system":["Radiator","Water pump","Fan","Intercooler","Thermostat","Hoses"]
};
(()=>{
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fill=(el,values,label)=>{if(el)el.innerHTML='<option value="">'+label+'</option>'+values.map(v=>'<option>'+esc(v)+'</option>').join('')};
function init(){
const makes=Object.keys(SB_TRUCKS),cats=Object.keys(SB_CATEGORIES);
fill($('#fitMake'),makes,'All makes');fill($('#productMake'),makes,'Universal / not specified');fill($('#fitCategory'),cats,'All categories');fill($('#productCategory'),cats,'Choose category');
$('#fitCoverage').textContent=makes.join(' · ');
$('#fitMake').addEventListener('change',()=>{const m=$('#fitMake').value;fill($('#fitModel'),m?SB_TRUCKS[m]:Object.values(SB_TRUCKS).flat(),'All models');search()});
['fitModel','fitCategory'].forEach(id=>$('#'+id).addEventListener('change',search));$('#fitQuery').addEventListener('input',search);
document.querySelectorAll('.nav button').forEach(b=>b.addEventListener('click',()=>{if(b.dataset.page==='parts')search()}));
}
function search(){
const store=JSON.parse(localStorage.getItem('sellbot_v1')||'{}'),products=store.products||[];
const make=$('#fitMake').value,model=$('#fitModel').value,cat=$('#fitCategory').value,q=$('#fitQuery').value.toLowerCase().trim();
const rows=products.filter(p=>(!make||p.truckMake===make)&&(!model||String(p.truckModel||'').toLowerCase().includes(model.toLowerCase()))&&(!cat||p.category===cat)&&(!q||[p.name,p.details,p.partNumber,p.truckModel].join(' ').toLowerCase().includes(q)));
$('#fitResults').innerHTML=rows.length?'<div class="tablewrap"><table><tr><th>Part</th><th>Truck</th><th>Category</th><th>Part number</th><th>Price</th><th>Stock</th></tr>'+rows.map(p=>'<tr><td><strong>'+esc(p.name)+'</strong></td><td>'+esc(p.truckMake||'Universal')+' '+esc(p.truckModel||'')+'</td><td>'+esc(p.category||'—')+'</td><td>'+esc(p.partNumber||'—')+'</td><td>KSh '+Number(['cost','transport','delivery','other','profit'].reduce((n,k)=>n+Number(p[k]||0),0)).toLocaleString('en-KE')+'</td><td>'+Number(p.stock||0)+'</td></tr>').join('')+'</table></div>':'<div class="empty">No matching parts listed yet. Sellers can add parts with truck fitment under Products.</div>';
}
document.addEventListener('DOMContentLoaded',init);
window.addEventListener('storage',search);
})();