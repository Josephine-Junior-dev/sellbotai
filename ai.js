'use strict';
(function(){
 const $=s=>document.querySelector(s), db=()=>window.sb;
 const key='truckparts_ai_conversation_v1';
 let conversationId=localStorage.getItem(key)||crypto.randomUUID();
 localStorage.setItem(key,conversationId);
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function addMessage(role,text,extra=''){
  const box=$('#aiChatThread');if(!box)return;
  const empty=box.querySelector('.empty');if(empty)empty.remove();
  const item=document.createElement('div');item.style.cssText='padding:13px;margin:10px 0;border:1px solid #30445d;border-radius:12px;background:'+(role==='user'?'#172b40':'#12283a');
  item.innerHTML='<strong>'+ (role==='user'?'You':'TruckParts AI') +'</strong><div style="white-space:pre-wrap;line-height:1.6;margin-top:7px">'+esc(text)+'</div>'+extra;
  box.appendChild(item);box.scrollTop=box.scrollHeight;
 }
 function resultMarkup(data){
  const results=data.web_results||[];
  const links=results.map(x=>'<div style="padding:10px 0;border-top:1px solid #30445d"><strong>'+esc(x.title)+'</strong> <span class="tag">'+esc(x.country||'Public web')+'</span><div class="small">'+esc(x.snippet||'')+'</div><a href="'+esc(x.url)+'" target="_blank" rel="noopener noreferrer">Open source ↗</a></div>').join('');
  if(data.search_status==='completed')return '<div style="margin-top:12px"><h4>Public supplier search · '+results.length+' candidates</h4>'+links+'</div>';
  if(data.search_status==='no_candidates')return '<p class="small">The automatic search ran but found no matching public pages.</p>';
  if(data.search_status==='search_unavailable')return '<p class="small">AI replied, but public supplier search is temporarily unavailable.</p>';
  return '';
 }
 async function invoke(payload){
  const client=db();if(!client)throw new Error('Marketplace database is not initialised.');
  const {data:{session}}=await client.auth.getSession();if(!session)throw new Error('Please sign in before using TruckParts AI.');
  const {data,error}=await client.functions.invoke('sellbot-agent',{body:payload});
  if(error){let detail='';try{const body=await error.context.clone().json();detail=body.error||body.message||JSON.stringify(body);if(body.details)detail+=': '+body.details;}catch{}throw new Error(detail||error.message||'AI service unavailable.');}
  if(data?.error)throw new Error(data.error);return data;
 }
 async function loadThread(){
  const box=$('#aiChatThread');if(!box||!db())return;
  const {data:{session}}=await db().auth.getSession();if(!session)return;
  const {data,error}=await db().from('sb_ai_conversations').select('role,message,created_at').eq('user_id',session.user.id).eq('conversation_id',conversationId).order('created_at',{ascending:true}).limit(40);
  if(error)return;
  box.innerHTML='';
  if(!data?.length){box.innerHTML='<div class="empty">Start a conversation. TruckParts AI will remember the context in this thread.</div>';return;}
  data.forEach(x=>addMessage(x.role,x.message));
 }
 document.addEventListener('DOMContentLoaded',()=>{
  $('#aiChatForm')?.addEventListener('submit',async e=>{
   e.preventDefault();const form=e.currentTarget,btn=form.querySelector('button[type="submit"]'),input=form.elements.query;
   const query=input.value.trim();if(!query)return;
   addMessage('user',query);input.value='';btn.disabled=true;btn.textContent='Thinking…';
   const pending=document.createElement('div');pending.className='small muted';pending.textContent='TruckParts AI is thinking…';$('#aiChatThread').appendChild(pending);
   try{
    const data=await invoke({mode:'chat',query,conversation_id:conversationId});
    pending.remove();if(data.conversation_id){conversationId=data.conversation_id;localStorage.setItem(key,conversationId);}
    addMessage('assistant',data.answer||'No response.',resultMarkup(data)+'<p class="small muted">'+esc(data.disclaimer||'')+'</p>');
   }catch(err){pending.remove();addMessage('assistant','I could not complete that request: '+err.message);}
   finally{btn.disabled=false;btn.textContent='Send message';input.focus();}
  });
  $('#newAiChat')?.addEventListener('click',()=>{conversationId=crypto.randomUUID();localStorage.setItem(key,conversationId);$('#aiChatThread').innerHTML='<div class="empty">New conversation. What would you like to work on?</div>';});
  loadThread();
  $('#runProspectSearch')?.addEventListener('click',async()=>{
   const q=$('#prospectQuery').value.trim(),mode=$('#prospectMode').value,box=$('#prospectResults'),btn=$('#runProspectSearch');
   if(!q){box.textContent='Enter a truck part, truck model or buyer market to research.';return;}
   btn.disabled=true;box.textContent='Searching public web results…';
   try{const data=await invoke({mode,query:q,country:'Kenya'});box.innerHTML='<strong>'+(data.web_results||[]).length+' public candidate result(s)</strong><br>'+(data.web_results||[]).map(x=>'<div style="margin:10px 0"><a target="_blank" rel="noopener noreferrer" href="'+esc(x.url)+'">'+esc(x.title)+'</a><div class="small">'+esc(x.snippet||'')+'</div></div>').join('')+'<p class="small">'+esc(data.answer||'')+'</p><p class="small">Candidates are unverified. Review business legitimacy and buying intent.</p>';}
   catch(err){box.textContent='Research is not connected: '+err.message;}finally{btn.disabled=false;}
  });
 });
})();