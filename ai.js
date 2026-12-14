'use strict';
(function(){
 const $=s=>document.querySelector(s);
 const db=()=>window.sb;
 async function invoke(payload){
  if(!db())throw new Error('Marketplace database is not initialised.');
  const {data:{session}}=await db().auth.getSession();
  if(!session)throw new Error('Please sign in before using the AI assistant.');
  const {data,error}=await db().functions.invoke('sellbot-agent',{body:payload});
  if(error){let detail='';try{const response=error.context;if(response){const body=await response.clone().json();detail=body.error||body.message||JSON.stringify(body);if(body.provider_status)detail+=' (provider status '+body.provider_status+')';if(body.details)detail+=': '+body.details;}}catch{}throw new Error(detail||error.message||'AI service is unavailable.');}
  if(data?.error)throw new Error(data.error);
  return data;
 }
 document.addEventListener('DOMContentLoaded',()=>{
  $('#aiChatForm')?.addEventListener('submit',async e=>{
   e.preventDefault();const form=e.currentTarget,btn=form.querySelector('button'),box=$('#aiChatReply');
   btn.disabled=true;box.textContent='TruckParts AI is preparing your response…';
   try{const data=await invoke({mode:'chat',query:form.elements.query.value});const links=(data.web_results||[]).map(x=>'<div style="padding:10px 0;border-top:1px solid #e1e8ec"><strong>'+escapeHtml(x.title)+'</strong> <span class="tag">'+escapeHtml(x.country||'Public web')+'</span><div class="small">'+escapeHtml(x.snippet||'')+'</div><a href="'+escapeHtml(x.url)+'" target="_blank" rel="noopener noreferrer">Open supplier page ↗</a></div>').join('');box.innerHTML='<div style="white-space:pre-wrap">'+escapeHtml(data.answer||'')+'</div>'+(data.search_status==='completed'?'<h3>Automatic supplier search results</h3><p class="small">'+(data.web_results||[]).length+' public candidate pages found across Kenya and international markets. These are not verified stock.</p>'+links:data.search_status==='no_candidates'?'<p class="small">Automatic search ran but found no matching public pages. Try adding the OEM number or truck model.</p>':data.search_status==='search_unavailable'?'<p class="small">AI replied, but automatic supplier search is temporarily unavailable. The sales desk can retry.</p>':'')+'<p class="small">'+escapeHtml(data.disclaimer||'')+'</p>';}
   catch(err){box.textContent='AI assistant not connected: '+err.message;}
   finally{btn.disabled=false;}
  });
  $('#runProspectSearch')?.addEventListener('click',async()=>{
   const q=$('#prospectQuery').value.trim(),mode=$('#prospectMode').value,box=$('#prospectResults'),btn=$('#runProspectSearch');
   if(!q){box.textContent='Enter a truck part, truck model or buyer market to research.';return;}
   btn.disabled=true;box.textContent='Searching public web results…';
   try{
    const data=await invoke({mode,query:q,country:'Kenya'});
    const results=data.web_results||[];
    box.innerHTML='<strong>'+results.length+' public candidate result(s)</strong><br>'+results.map(x=>'<div style="margin:10px 0"><a target="_blank" rel="noopener noreferrer" href="'+encodeURI(x.url)+'">'+escapeHtml(x.title)+'</a><div class="small">'+escapeHtml(x.snippet||'')+'</div></div>').join('')+'<p class="small">AI summary: '+escapeHtml(data.answer||'')+'</p><p class="small">Candidates are unverified. Review business legitimacy, contact details and buying intent before outreach.</p>';
   }catch(err){box.textContent='Research is not connected: '+err.message;}
   finally{btn.disabled=false;}
  });
 });
 function escapeHtml(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
})();