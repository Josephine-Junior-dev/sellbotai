// TruckParts AI — global, event-driven sourcing and authenticated AI sales assistant.
// Public customer requests use Serper API search. Public web listings are candidates,
// never proof of stock, price, seller legitimacy, or vehicle fitment.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization,x-client-info,apikey,content-type","Access-Control-Allow-Methods":"POST,OPTIONS"};
const out=(x:any,s=200)=>new Response(JSON.stringify(x),{status:s,headers:{...cors,"Content-Type":"application/json"}});
const clean=(v:any,n=300)=>String(v??"").trim().slice(0,n);
const MARKETS=[
 {country:"Kenya",gl:"ke"},{country:"Tanzania",gl:"tz"},{country:"Uganda",gl:"ug"},
 {country:"South Africa",gl:"za"},{country:"United Arab Emirates",gl:"ae"},
 {country:"China",gl:"cn"},{country:"Germany",gl:"de"},{country:"Turkey",gl:"tr"},
 {country:"India",gl:"in"},{country:"United Kingdom",gl:"gb"},{country:"United States",gl:"us"}
];
Deno.serve(async req=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
 if(req.method!=="POST")return out({error:"POST required"},405);
 let b:any;try{b=await req.json()}catch{return out({error:"Invalid JSON"},400)}
 const url=Deno.env.get("SUPABASE_URL")||"";
 const service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||Deno.env.get("SUPABASE_SECRET_KEY")||"";
 if(!url)return out({error:"Supabase URL missing"},500);

 // Customer request: real search-provider-backed supplier discovery.
 if(b.mode==="source_part"){
  const id=clean(b.lead_id,60);
  if(!/^[0-9a-f-]{36}$/i.test(id))return out({error:"Valid request ID required"},400);
  if(!service)return out({error:"Server-side database secret unavailable"},503);
  const db=createClient(url,service);
  const {data:lead,error}=await db.from("sb_sales_leads").select("*").eq("id",id).maybeSingle();
  if(error||!lead)return out({error:"Part request not found"},404);
  const key=Deno.env.get("SERPER_API_KEY")||"";
  if(!key){
   const message="Your request is saved, but automatic supplier web search is not connected yet. Add SERPER_API_KEY under Supabase Edge Function secrets; no supplier results have been invented or shown.";
   await db.from("sb_owner_notifications").insert({notification_type:"sourcing_provider_missing",title:"Supplier search provider not configured",message,lead_id:id});
   return out({status:"provider_not_configured",message,required_secret:"SERPER_API_KEY"});
  }
  const partQuery=[lead.truck_make,lead.truck_model,lead.part_needed,lead.part_number||"","heavy commercial truck spare parts supplier"].filter(Boolean).join(" ");
  const searchOne=async(m:any)=>{
   const q=partQuery+" supplier "+m.country+" truck parts";
   const resp=await fetch("https://google.serper.dev/search",{method:"POST",headers:{"X-API-KEY":key,"Content-Type":"application/json"},body:JSON.stringify({q,gl:m.gl,hl:"en",num:8})});
   if(!resp.ok)throw new Error("Serper returned "+resp.status+" for "+m.country);
   const data=await resp.json();
   return (data.organic||[]).slice(0,8).map((x:any)=>({
    lead_id:id,supplier_name:clean(x.title||"Public supplier search result",200),country:m.country,
    product_title:clean(x.title,300),source_url:clean(x.link,1000)||null,
    snippet:clean(x.snippet,1000),stock_claim:"unknown",confidence:20,
    verification_status:"unverified"
   })).filter((x:any)=>x.source_url&&/^https?:\/\//i.test(x.source_url));
  };
  try{
   const results=await Promise.allSettled(MARKETS.map(searchOne));
   const failures=results.filter((r:any)=>r.status==="rejected").length;
   const found=results.flatMap((r:any)=>r.status==="fulfilled"?r.value:[]);
   const unique=[...new Map(found.map((x:any)=>[x.source_url,x])).values()];
   if(unique.length){
    const {error:saveError}=await db.from("sb_sourcing_findings").insert(unique);
    if(saveError)throw new Error("Could not save public supplier search results: "+saveError.message);
   }
   const kenya=unique.filter((x:any)=>x.country==="Kenya").length,international=unique.length-kenya;
   await db.from("sb_sales_leads").update({kenya_search_status:kenya?"found":"not_found",international_search_status:international?"found":"not_found"}).eq("id",id);
   const message="Public web search completed across "+MARKETS.length+" markets. "+kenya+" Kenyan and "+international+" international candidate pages were found. These are NOT verified suppliers or stock. Contact each business and confirm stock, price, condition, fitment and delivery.";
   await db.from("sb_owner_notifications").insert({notification_type:"global_sourcing_complete",title:"Supplier web search completed",message,lead_id:id});
   return out({status:"global_search_complete",search_provider:"Serper",markets_searched:MARKETS.length,kenya_candidates:kenya,international_candidates:international,total_candidates:unique.length,market_errors:failures,message});
  }catch(e){
   const message="The request is saved, but the supplier web search failed: "+clean(e,350);
   await db.from("sb_owner_notifications").insert({notification_type:"sourcing_error",title:"Supplier web search failed",message,lead_id:id});
   return out({status:"search_error",message,details:clean(e,350)});
  }
 }

 // Authenticated AI chat and research modes.
 const auth=req.headers.get("Authorization");if(!auth)return out({error:"Sign in required"},401);
 const anon=Deno.env.get("SUPABASE_ANON_KEY")||Deno.env.get("SUPABASE_PUBLISHABLE_KEY")||"";
 const client=createClient(url,anon,{global:{headers:{Authorization:auth}}});
 const {data:{user}}=await client.auth.getUser();if(!user)return out({error:"Invalid session"},401);
 const query=clean(b.query,4000);if(!query)return out({error:"Enter a request"},400);
 const conversationId=/^[0-9a-f-]{36}$/i.test(String(b.conversation_id||""))?String(b.conversation_id):crypto.randomUUID();
 const {data:priorRows,error:historyError}=await client.from("sb_ai_conversations").select("role,message,created_at").eq("user_id",user.id).eq("conversation_id",conversationId).order("created_at",{ascending:true}).limit(30);
 if(historyError)return out({error:"Could not load this conversation: "+historyError.message},500);
 const history=(priorRows||[]).filter((x:any)=>x.role==="user"||x.role==="assistant").slice(-20).map((x:any)=>({role:x.role,content:x.message}));
 const admin=user.app_metadata?.role==="admin";
 if(["buyer_discovery","supplier_discovery","prospect_search"].includes(b.mode)&&!admin)return out({error:"Owner access required"},403);
 const groq=Deno.env.get("GROQ_API_KEY")||Deno.env.get("GROQ_API")||"";
 if(!groq)return out({error:"GROQ_API_KEY is not configured"},503);
 const system="You are TruckParts AI, a capable general-purpose conversational assistant with specialist heavy commercial vehicle, spare-parts sourcing and commercial sales expertise. Answer general knowledge, writing, planning, explanation, analysis and research questions as well as truck questions. Maintain context from the conversation. Cover Kenya, East Africa and global markets. Support Mercedes-Benz Actros, HOWO/Sinotruk, Scania, Volvo, MAN, DAF, Iveco, Renault Trucks, Freightliner, Isuzu, Fuso, Hino, FAW, Shacman and Dongfeng. Be clear, practical and structured. Never invent stock, prices, part numbers, seller contacts, delivery times or compatibility. Distinguish public supplier leads from verified suppliers. Ask concise clarifying questions only when essential. For fitment, request chassis/VIN, engine and OEM number when useful. State uncertainty honestly.";
 const callGroq=async(messages:any[])=>{
  const headers={"Authorization":"Bearer "+groq,"Content-Type":"application/json"};
  const preferred=Deno.env.get("GROQ_MODEL")||"openai/gpt-oss-20b";
  const request=(model:string)=>fetch("https://api.groq.com/openai/v1/chat/completions",{method:"POST",headers,body:JSON.stringify({model,messages,temperature:.2,max_tokens:900})});
  let ai=await request(preferred);
  // Recover automatically if an old/decommissioned GROQ_MODEL secret causes a 404.
  if(ai.status===404&&preferred!=="openai/gpt-oss-20b")ai=await request("openai/gpt-oss-20b");
  if(!ai.ok){
   const detail=clean(await ai.text(),350);
   throw new Error("Groq AI request failed ("+ai.status+"): "+detail);
  }
  const j=await ai.json();return j.choices?.[0]?.message?.content||"No response.";
 };
 const publicSearch=async(q:string)=>{
  const key=Deno.env.get("SERPER_API_KEY")||"";
  if(!key)throw new Error("SERPER_API_KEY is not configured in Supabase Edge Function secrets.");
  const resp=await fetch("https://google.serper.dev/search",{method:"POST",headers:{"X-API-KEY":key,"Content-Type":"application/json"},body:JSON.stringify({q,hl:"en",num:8})});
  if(!resp.ok)throw new Error("Serper public web search failed ("+resp.status+").");
  const data=await resp.json();
  return (data.organic||[]).slice(0,8).map((x:any)=>({title:clean(x.title,240),url:clean(x.link,1000),snippet:clean(x.snippet,500)})).filter((x:any)=>x.title&&/^https?:\/\//i.test(x.url));
 }
 try{
  if(["buyer_discovery","supplier_discovery","prospect_search"].includes(b.mode)){
   const country=clean(b.country||"Kenya",80);
   const searches=await Promise.allSettled([publicSearch(query+" truck fleet operator buyer "+country),publicSearch(query+" truck parts importer distributor "+country)]);
   const results=searches.flatMap((r:any)=>r.status==="fulfilled"?r.value:[]);
   const unique=[...new Map(results.map((x:any)=>[x.url,x])).values()].slice(0,12);
   const answer=await callGroq([{role:"system",content:system+" Summarize research leads conservatively. Never claim that a company is actively buying unless the source explicitly says so."},{role:"user",content:"Research query: "+query+"; focus country: "+country+". Public search candidates: "+JSON.stringify(unique)}]);
   if(unique.length){
    const rows=unique.map((x:any)=>({business_name:x.title,website:x.url,source_url:x.url,source_name:"Serper public web search",search_query:query,country,business_type:b.mode==="supplier_discovery"?"parts_supplier":"truck buyer / fleet prospect",fit_score:20,buying_signal:"Not verified; review source manually",review_status:"needs_review",contact_consent:false}));
    const {error}=await client.from("sb_buyer_prospects").insert(rows);
    if(error)throw new Error("Research completed but prospects could not be saved: "+error.message);
   }
   return out({answer,web_results:unique,results_saved:unique.length,disclaimer:"Public web results are unverified research leads, not confirmed buyers, suppliers, stock or permission to contact."});
  }
  const answer=await callGroq([{role:"system",content:system+" When a customer asks you to find, locate, source, buy or price a specific part, do not stop at asking follow-up questions. Use the details already provided to begin public supplier discovery immediately. Ask only for missing details needed for final fitment verification, and explain that search leads are not verified stock."},...history,{role:"user",content:query}]);
  // Automatically search the web when the customer is trying to find/source a part.
  const wantsPartSearch=/(find|locate|source|looking for|need|want to buy|where can i buy|supplier|price|availability|search for|get me|help me get)/i.test(query)
    && /(turbo|engine|gearbox|clutch|brake|filter|cabin|door|mirror|dashboard|axle|differential|radiator|alternator|starter|injector|pump|truck|spare part|part number|oem)/i.test(query);
  let web_results:any[]=[];let search_status="not_needed";
  if(wantsPartSearch){
   try{
    const key=Deno.env.get("SERPER_API_KEY")||"";
    if(!key)throw new Error("SERPER_API_KEY is not configured.");
    const found=await Promise.allSettled(MARKETS.map(async(m:any)=>{
     const resp=await fetch("https://google.serper.dev/search",{method:"POST",headers:{"X-API-KEY":key,"Content-Type":"application/json"},body:JSON.stringify({q:query+" truck spare parts supplier "+m.country,gl:m.gl,hl:"en",num:5})});
     if(!resp.ok)throw new Error("Search failed for "+m.country+" ("+resp.status+")");
     const j=await resp.json();
     return (j.organic||[]).slice(0,5).map((x:any)=>({title:clean(x.title,240),url:clean(x.link,1000),snippet:clean(x.snippet,500),country:m.country})).filter((x:any)=>x.title&&/^https?:\/\//i.test(x.url));
    }));
    web_results=[...new Map(found.flatMap((r:any)=>r.status==="fulfilled"?r.value:[]).map((x:any)=>[x.url,x])).values()].slice(0,20);
    search_status=web_results.length?"completed":"no_candidates";
   }catch(e){search_status="search_unavailable";}
  }
  const {error:saveChatError}=await client.from("sb_ai_conversations").insert([{user_id:user.id,conversation_id:conversationId,role:"user",message:query},{user_id:user.id,conversation_id:conversationId,role:"assistant",message:answer}]);
  if(saveChatError)throw new Error("AI replied but conversation could not be saved: "+saveChatError.message);
  return out({answer,conversation_id:conversationId,web_results,search_status,disclaimer:"Public search results are unverified supplier leads, not confirmed inventory. Confirm seller identity, stock, price, condition, shipping and exact fitment before payment."});
 }catch(e){return out({error:clean(e,500)},502);}
});
