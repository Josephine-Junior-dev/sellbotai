// SELLBOT AI server-side sales assistant + public-web research.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const cors={ "Access-Control-Allow-Origin":"*", "Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods":"POST, OPTIONS" };
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,"Content-Type":"application/json"}});
Deno.serve(async req=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
 if(req.method!=="POST")return json({error:"POST required"},405);
 const url=Deno.env.get("SUPABASE_URL")!;
 const anon=Deno.env.get("SUPABASE_ANON_KEY") || (()=>{try{return JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS")||"{}").default}catch{return ""}})();
 const service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || (()=>{try{return JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")||"{}").default}catch{return ""}})();
 if(!url||!anon)return json({error:"Supabase function environment is incomplete."},500);
 const auth=req.headers.get("Authorization"); if(!auth)return json({error:"Sign in required"},401);
 const userClient=createClient(url,anon,{global:{headers:{Authorization:auth}}});
 const {data:{user},error:userErr}=await userClient.auth.getUser(); if(userErr||!user)return json({error:"Invalid session"},401);
 const admin=user.app_metadata?.role==="admin";
 let body:any;try{body=await req.json()}catch{return json({error:"Invalid JSON"},400)}
 const mode=String(body.mode||"chat"), q=String(body.query||"").trim();
 if(!q||q.length>1500)return json({error:"Enter a request (maximum 1,500 characters)."},400);
 if((mode==="buyer_discovery"||mode==="supplier_discovery")&&!admin)return json({error:"Owner access required"},403);
 const groqKey=Deno.env.get("GROQ_API_KEY") || Deno.env.get("GROQ_API");
 const searchKey=Deno.env.get("SERPER_API_KEY");
 let webResults:any[]=[];
 if(mode==="buyer_discovery"||mode==="supplier_discovery"){
   if(!searchKey)return json({error:"SERPER_API_KEY is not configured in Supabase Edge Function secrets."},503);
   const country=String(body.country||"Kenya");
   const searchQuery=mode==="buyer_discovery"
    ? `public business listings truck fleet transport logistics construction companies garages ${q} ${country}`
    : `heavy truck spare parts supplier ${q} ${country} official website`;
   const sr=await fetch("https://google.serper.dev/search",{method:"POST",headers:{"X-API-KEY":searchKey,"Content-Type":"application/json"},body:JSON.stringify({q:searchQuery,num:10})});
   if(!sr.ok)return json({error:"Public search provider returned an error",status:sr.status},502);
   const data=await sr.json(); webResults=(data.organic||[]).slice(0,10).map((x:any)=>({title:x.title,url:x.link,snippet:x.snippet}));
   if(mode==="buyer_discovery"){
    if(!service)return json({error:"Supabase server-side secret key is unavailable."},500); const svc=createClient(url,service);
    const rows=webResults.map((x:any)=>({business_name:x.title,website:x.url,source_url:x.url,source_name:"Public web search",search_query:searchQuery,country, business_type:"Potential commercial buyer",fit_score:35,buying_signal:x.snippet||"Public business listing; purchasing intent not verified",review_status:"needs_review"}));
    if(rows.length)await svc.from("sb_buyer_prospects").insert(rows);
   }
 }
 if(!groqKey)return json({error:"GROQ_API_KEY is not configured in Supabase Edge Function secrets.",web_results:webResults},503);
 if(!service)return json({error:"Supabase server-side secret key is unavailable. Check the project Edge Function runtime secrets."},500);
 const system=`You are SELLBOT AI, a careful heavy commercial truck spare-parts sales assistant for Kenya. Focus on HOWO/Sinotruk, FAW, Shacman, Foton, Dongfeng, Beiben, Scania, Volvo, Mercedes-Benz Actros, Isuzu, Hino, Fuso, MAN, UD, Tata, Ashok Leyland, Iveco, Renault and DAF. Never invent stock, supplier prices, part numbers, customers, compatibility or delivery promises. Treat search snippets as unverified leads, not proof. Ask for exact model/year/chassis or OEM number when needed. Kenya payment options are cash on delivery or M-Pesa on delivery; do not claim online payment is active. State that fitment and stock require supplier confirmation. Be concise and commercially helpful.`;
 const messages=[{role:"system",content:system},{role:"user",content:mode==="chat"?q:`Task: ${mode}. Request: ${q}. Public web results (unverified): ${JSON.stringify(webResults)}. Summarize candidates and clearly identify what needs manual verification.`}];
 const model=Deno.env.get("GROQ_MODEL") || "llama-3.3-70b-versatile";
 const ai=await fetch("https://api.groq.com/openai/v1/chat/completions",{method:"POST",headers:{"Authorization":`Bearer ${groqKey}`,"Content-Type":"application/json"},body:JSON.stringify({model,messages,temperature:0.25,max_tokens:900})});
 if(!ai.ok){const detail=await ai.text();return json({error:"Groq AI request failed",provider_status:ai.status,details:detail.slice(0,500),web_results:webResults},502);}
 const result=await ai.json();const answer=result.choices?.[0]?.message?.content||"I could not prepare a response.";
 const svc=createClient(url,service);
 await svc.from("sb_ai_conversations").insert([{user_id:user.id,role:"user",message:q},{user_id:user.id,role:"assistant",message:answer}]);
 return json({answer,web_results:webResults,disclaimer:"Public search results and supplier availability are not verified until a supplier confirms them."});
});