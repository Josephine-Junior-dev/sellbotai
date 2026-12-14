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
   try{const data=await invoke({mode:'chat',query:form.elements.query.value});box.textContent=data.answer+'\n\n'+(data.disclaimer||'');}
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