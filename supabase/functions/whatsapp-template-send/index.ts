// Sends an approved WhatsApp template only to a customer who explicitly consented.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"};
const out=(x:unknown,s=200)=>new Response(JSON.stringify(x),{status:s,headers:{...cors,"Content-Type":"application/json"}});
Deno.serve(async req=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
 if(req.method!=="POST")return out({error:"POST required"},405);
 const auth=req.headers.get("Authorization");if(!auth)return out({error:"Sign in required"},401);
 const url=Deno.env.get("SUPABASE_URL")!,anon=Deno.env.get("SUPABASE_ANON_KEY")!,service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
 const userClient=createClient(url,anon,{global:{headers:{Authorization:auth}}});
 const {data:{user}}=await userClient.auth.getUser();if(!user||user.app_metadata?.role!=="admin")return out({error:"Owner admin access required"},403);
 const {lead_id,template_name,language_code="en"}=await req.json();
 if(!lead_id||!template_name)return out({error:"lead_id and approved template_name are required"},400);
 const token=Deno.env.get("WHATSAPP_ACCESS_TOKEN"),phoneId=Deno.env.get("WHATSAPP_PHONE_NUMBER_ID");
 if(!token||!phoneId)return out({error:"Configure WHATSAPP_ACCESS_TOKEN and WHATSAPP_PHONE_NUMBER_ID in Supabase Edge Function secrets."},503);
 const db=createClient(url,service);
 const {data:lead,error}=await db.from("sb_sales_leads").select("id,customer_name,phone,part_needed,truck_make,truck_model,contact_consent").eq("id",lead_id).single();
 if(error||!lead)return out({error:"Lead not found"},404);
 if(!lead.contact_consent)return out({error:"Customer has not consented to contact. WhatsApp message blocked."},403);
 const to=String(lead.phone).replace(/[^0-9]/g,"");
 if(to.length<10)return out({error:"Customer phone number is invalid"},400);
 const components=[{type:"body",parameters:[{type:"text",text:lead.customer_name},{type:"text",text:lead.part_needed},{type:"text",text:(lead.truck_make+" "+(lead.truck_model||"")).trim()}]}];
 const resp=await fetch("https://graph.facebook.com/v21.0/"+phoneId+"/messages",{method:"POST",headers:{"Authorization":"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify({messaging_product:"whatsapp",to,type:"template",template:{name:template_name,language:{code:language_code},components}})});
 const result=await resp.json();
 if(!resp.ok)return out({error:"WhatsApp provider rejected the message",details:result},502);
 await db.from("sb_owner_notifications").insert({notification_type:"whatsapp_sent",title:"WhatsApp message sent",message:"An approved WhatsApp template was sent to "+lead.customer_name+" about "+lead.part_needed+".",lead_id});
 return out({success:true,message_id:result.messages?.[0]?.id||null});
});