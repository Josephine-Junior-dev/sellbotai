// SELLBOT AI sourcing agent and authenticated Groq assistant.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization,x-client-info,apikey,content-type","Access-Control-Allow-Methods":"POST,OPTIONS"};
const out=(x:any,s=200)=>new Response(JSON.stringify(x),{status:s,headers:{...cors,"Content-Type":"application/json"}});
Deno.serve(async req=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
 if(req.method!=="POST")return out({error:"POST required"},405);
 let b:any;try{b=await req.json()}catch{return out({error:"Invalid JSON"},400)}
 const url=Deno.env.get("SUPABASE_URL")||"",service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||Deno.env.get("SUPABASE_SECRET_KEY")||"";
 if(!url)return out({error:"Supabase URL missing"},500);
 if(b.mode==="source_part"){
  const id=String(b.lead_id||"");if(!/^[0-9a-f-]{36}$/i.test(id))return out({error:"Valid request ID required"},400);
  if(!service)return out({error:"Server-side database secret unavailable"},503);
  const db=createClient(url,service),{data:lead,error}=await db.from("sb_sales_leads").select("*").eq("id",id).maybeSingle();
  if(error||!lead)return out({error:"Part request not found"},404);
  const key=Deno.env.get("SERPER_API_KEY")||"";
  if(!key){await db.from("sb_owner_notifications").insert({notification_type:"sourcing_setup_needed",title:"External supplier search needs setup",message:"Request saved for "+lead.part_needed+". Configure SERPER_API_KEY in Edge Function secrets.",lead_id:id});return out({status:"queued",message:"Request saved. The sourcing desk was notified; external search is awaiting configuration."});}
  const term=[lead.truck_make,lead.truck_model,lead.part_needed,lead.part_number||"","truck spare parts supplier"].join(" ");
  const search=async(region:string)=>{const q=term+(region==="Kenya"?" Kenya":" international supplier");const r=await fetch("https://google.serper.dev/search",{method:"POST",headers:{"X-API-KEY":key,"Content-Type":"application/json"},body:JSON.stringify({q,num:8})});if(!r.ok)throw new Error("Search provider status "+r.status);const j=await r.json();return (j.organic||[]).slice(0,8).map((x:any)=>({lead_id:id,supplier_name:String(x.title||"Supplier listing").slice(0,200),country:region,product_title:String(x.title||"").slice(0,300),source_url:x.link||null,snippet:String(x.snippet||"").slice(0,1000),stock_claim:"unknown",confidence:20,verification_status:"unverified"}));};
  try{
   const local=await search("Kenya");
   if(local.length){await db.from("sb_sourcing_findings").insert(local);await db.from("sb_sales_leads").update({kenya_search_status:"found"}).eq("id",id);await db.from("sb_owner_notifications").insert({notification_type:"kenya_possible_matches",title:"Possible Kenyan suppliers found",message:local.length+" public listings for "+lead.part_needed+". All are unverified; contact suppliers to confirm stock, price and fitment.",lead_id:id});return out({status:"kenya_possible",message:"Possible Kenyan supplier leads found. Our sourcing desk will verify stock, price and truck fitment before sending a quotation."});}
   await db.from("sb_sales_leads").update({kenya_search_status:"not_found"}).eq("id",id);
   const foreign=await search("International");if(foreign.length)await db.from("sb_sourcing_findings").insert(foreign);
   await db.from("sb_sales_leads").update({international_search_status:foreign.length?"found":"not_found"}).eq("id",id);
   await db.from("sb_owner_notifications").insert({notification_type:"international_sourcing",title:"International sourcing discovery",message:"No Kenyan public listing found for "+lead.part_needed+". "+foreign.length+" international candidates found. All require manual verification.",lead_id:id});
   return out({status:"international_possible",message:"No Kenyan public supplier listing was found. SELLBOT AI has searched internationally and notified the sourcing desk. Stock is not confirmed."});
  }catch(e){await db.from("sb_owner_notifications").insert({notification_type:"sourcing_error",title:"Automatic sourcing needs attention",message:String(e).slice(0,300),lead_id:id});return out({status:"queued",message:"Request saved and sourcing desk notified. Automatic search needs attention."});}
 }
 const auth=req.headers.get("Authorization");if(!auth)return out({error:"Sign in required"},401);
 const anon=Deno.env.get("SUPABASE_ANON_KEY")||Deno.env.get("SUPABASE_PUBLISHABLE_KEY")||"";
 const client=createClient(url,anon,{global:{headers:{Authorization:auth}}});
 const {data:{user}}=await client.auth.getUser();if(!user)return out({error:"Invalid session"},401);
 if(!b.query||String(b.query).length>1500)return out({error:"Enter a request"},400);
 if(["buyer_discovery","supplier_discovery"].includes(b.mode)&&user.app_metadata?.role!=="admin")return out({error:"Owner access required"},403);
 const groq=Deno.env.get("GROQ_API_KEY")||Deno.env.get("GROQ_API")||"";if(!groq)return out({error:"GROQ_API_KEY is not configured"},503);
 const ai=await fetch("https://api.groq.com/openai/v1/chat/completions",{method:"POST",headers:{"Authorization":"Bearer "+groq,"Content-Type":"application/json"},body:JSON.stringify({model:Deno.env.get("GROQ_MODEL")||"llama-3.3-70b-versatile",messages:[{role:"system",content:"You are SELLBOT AI, a heavy truck parts assistant. Never invent stock, prices or fitment. Public listings are unverified."},{role:"user",content:String(b.query)}],temperature:.25,max_tokens:800})});
 if(!ai.ok)return out({error:"Groq AI request failed",provider_status:ai.status,details:(await ai.text()).slice(0,300)},502);
 const j=await ai.json();return out({answer:j.choices?.[0]?.message?.content||"No response.",disclaimer:"Stock, price and compatibility require supplier confirmation."});
});
