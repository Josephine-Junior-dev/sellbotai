// TruckParts AI — global, event-driven sourcing and authenticated AI sales assistant.
// Public customer requests trigger sourcing immediately. Public web listings are candidates,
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

 // Customer request: event-triggered autonomous global supplier discovery.
 if(b.mode==="source_part"){
  const id=clean(b.lead_id,60);
  if(!/^[0-9a-f-]{36}$/i.test(id))return out({error:"Valid request ID required"},400);
  if(!service)return out({error:"Server-side database secret unavailable"},503);
  const db=createClient(url,service);
  const {data:lead,error}=await db.from("sb_sales_leads").select("*").eq("id",id).maybeSingle();
  if(error||!lead)return out({error:"Part request not found"},404);
  const key=Deno.env.get("SERPER_API_KEY")||"";
  const partQuery=[lead.truck_make,lead.truck_model,lead.part_needed,lead.part_number||"","heavy truck spare parts supplier"].filter(Boolean).join(" ");
  const decodeHtml=(v:string)=>v.replace(/&amp;/g,"&").replace(/&quot;/g,'"').replace(/&#x27;|&#39;/g,"'").replace(/&lt;/g,"<").replace(/&gt;/g,">");
  const searchSerper=async(m:any)=>{
   const q=partQuery+" supplier "+m.country+" truck parts";
   const resp=await fetch("https://google.serper.dev/search",{method:"POST",headers:{"X-API-KEY":key,"Content-Type":"application/json"},body:JSON.stringify({q,gl:m.gl,hl:"en",num:6})});
   if(!resp.ok)throw new Error("Serper returned "+resp.status+" for "+m.country);
   const data=await resp.json();
   return (data.organic||[]).slice(0,6).map((x:any)=>({
    lead_id:id,supplier_name:clean(x.title||"Supplier candidate",200),country:m.country,
    product_title:clean(x.title,300),source_url:clean(x.link,1000)||null,
    snippet:clean(x.snippet,1000),stock_claim:"unknown",confidence:25,
    verification_status:"unverified"
   }));
  };
  // Keyless fallback: DuckDuckGo's public HTML results. This is best-effort,
  // not a contracted inventory feed; blocked/empty markets are reported as such.
  const searchDuckDuckGo=async(m:any)=>{
   const q=partQuery+" supplier "+m.country+" truck parts";
   const resp=await fetch("https://html.duckduckgo.com/html/?q="+encodeURIComponent(q),{
    headers:{"User-Agent":"Mozilla/5.0 (compatible; TruckPartsAI/1.0; +https://josephine-junior-dev.github.io/sellbotai/)","Accept":"text/html"}
   });
   if(!resp.ok)throw new Error("Public web search returned "+resp.status+" for "+m.country);
   const html=await resp.text();
   const blocks=[...html.matchAll(/<div[^>]*class="result[^"]*"[^>]*>([\\s\\S]*?)<\\/div>\\s*<\\/div>/gi)].map(x=>x[1]);
   const rows=blocks.map(block=>{
    const a=block.match(/<a[^>]*class="[^"]*result__a[^"]*"[^>]*href="([^"]+)"[^>]*>([\\s\\S]*?)<\\/a>/i);
    if(!a)return null;
    let href=decodeHtml(a[1]);
    try{const u=new URL(href);const redirected=u.searchParams.get("uddg");if(redirected)href=redirected;}catch{}
    const sn=block.match(/class="[^"]*result__snippet[^"]*"[^>]*>([\\s\\S]*?)<\\/div>/i);
    const title=clean(decodeHtml(a[2].replace(/<[^>]+>/g," ").replace(/\\s+/g," ")),300);
    if(!/^https?:\\/\\//i.test(href)||!title)return null;
    return {lead_id:id,supplier_name:title, country:m.country,product_title:title,
     source_url:clean(href,1000),snippet:clean(decodeHtml((sn?.[1]||"").replace(/<[^>]+>/g," ").replace(/\\s+/g," ")),1000),
     stock_claim:"unknown",confidence:20,verification_status:"unverified"};
   }).filter(Boolean);
   return rows.slice(0,6);
  };
  const provider=key?"serper":"duckduckgo_public_html";

  try{
   const searcher=key?searchSerper:searchDuckDuckGo;
   const results=await Promise.allSettled(MARKETS.map(searcher));
   const findings=results.flatMap((r:any)=>r.status==="fulfilled"?r.value:[]);
   const failures=results.filter((r:any)=>r.status==="rejected").length;
   if(findings.length){
    const {error:saveError}=await db.from("sb_sourcing_findings").insert(findings);
    if(saveError)throw new Error("Could not save supplier candidates: "+saveError.message);
   }
   const kenya=findings.filter((x:any)=>x.country==="Kenya").length;
   const international=findings.length-kenya;
   await db.from("sb_sales_leads").update({
    kenya_search_status:kenya?"found":"not_found",
    international_search_status:international?"found":"not_found"
   }).eq("id",id);
   await db.from("sb_owner_notifications").insert({
    notification_type:"global_sourcing_complete",
    title:"TruckParts global supplier search completed",
    message:"Request: "+lead.part_needed+" for "+lead.truck_make+" "+(lead.truck_model||"")+". "+kenya+" Kenyan and "+international+" international public supplier candidates found across "+MARKETS.length+" markets using "+provider+". "+failures+" market searches failed. All candidates are unverified; supplier confirmation is required for stock, price, condition and fitment.",
    lead_id:id
   });
   return out({status:"global_search_complete",search_provider:provider,markets_searched:MARKETS.length,kenya_candidates:kenya,international_candidates:international,total_candidates:findings.length,market_errors:failures,message:findings.length?"TruckParts AI searched public supplier listings and saved possible matches in the private Sales Desk. These are unverified leads; confirm stock, price, condition and fitment with each supplier.":"The request was processed, but the public search provider returned no usable listings. The Sales Desk has been notified; try again later or add SERPER_API_KEY for a dedicated search API."});
  }catch(e){
   await db.from("sb_owner_notifications").insert({notification_type:"sourcing_error",title:"Global sourcing needs attention",message:clean(e,500),lead_id:id});
   return out({status:"search_error",message:"The request is saved and the Sales Desk notified, but supplier discovery encountered an error.",details:clean(e,300)},200);
  }
 }

 // All other modes require a signed-in owner/admin session.
 const auth=req.headers.get("Authorization");if(!auth)return out({error:"Sign in required"},401);
 const anon=Deno.env.get("SUPABASE_ANON_KEY")||Deno.env.get("SUPABASE_PUBLISHABLE_KEY")||"";
 const client=createClient(url,anon,{global:{headers:{Authorization:auth}}});
 const {data:{user}}=await client.auth.getUser();if(!user)return out({error:"Invalid session"},401);
 if(!b.query||String(b.query).length>1500)return out({error:"Enter a request"},400);
 if(["buyer_discovery","supplier_discovery"].includes(b.mode)&&user.app_metadata?.role!=="admin")return out({error:"Owner access required"},403);
 const groq=Deno.env.get("GROQ_API_KEY")||Deno.env.get("GROQ_API")||"";
 if(!groq)return out({error:"GROQ_API_KEY is not configured"},503);
 const system="You are TruckParts AI, an international heavy-commercial vehicle spare-parts sourcing and sales assistant. Cover Kenya, East Africa and global supplier markets. Support Mercedes-Benz Actros, HOWO/Sinotruk, Scania, Volvo, MAN, DAF, Iveco, Renault Trucks, Freightliner, Isuzu, Fuso, Hino, FAW, Shacman and Dongfeng. Never invent stock, prices, part numbers, seller contacts, delivery times or compatibility. Distinguish public supplier leads from verified suppliers. Ask for chassis/VIN or OEM number when needed. Explain that live stock and fitment require supplier confirmation.";
 const ai=await fetch("https://api.groq.com/openai/v1/chat/completions",{method:"POST",headers:{"Authorization":"Bearer "+groq,"Content-Type":"application/json"},body:JSON.stringify({model:Deno.env.get("GROQ_MODEL")||"llama-3.3-70b-versatile",messages:[{role:"system",content:system},{role:"user",content:String(b.query)}],temperature:.2,max_tokens:900})});
 if(!ai.ok)return out({error:"Groq AI request failed",provider_status:ai.status,details:(await ai.text()).slice(0,300)},502);
 const j=await ai.json();return out({answer:j.choices?.[0]?.message?.content||"No response.",disclaimer:"Supplier listings are leads, not confirmed inventory. Confirm stock, price, condition, shipping and exact fitment before payment."});
});
