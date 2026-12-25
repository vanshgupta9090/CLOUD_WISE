import {defaults,templates} from './config.js';
import {validate} from './engine.js';
export async function describe(text){
 if(typeof text!=='string'||text.trim().length<10||text.length>1500)throw Error('Enter a description between 10 and 1,500 characters.');
 if(process.env.HF_TOKEN && process.env.HF_MODEL){
  const response=await fetch('https://router.huggingface.co/v1/chat/completions',{
   method:'POST',headers:{Authorization:'Bearer '+process.env.HF_TOKEN,'Content-Type':'application/json'},
   signal:AbortSignal.timeout(25000),
   body:JSON.stringify({model:process.env.HF_MODEL,temperature:0,max_tokens:400,messages:[
    {role:'system',content:'Extract workload fields from the user description. Return only a JSON object with name, users (integer), storage (GB), transfer (GB/month), osControl, campus, community, productReady (booleans). Omit unknown fields. Do not include traffic.'},
    {role:'user',content:text}
   ]})
  });
  if(!response.ok)throw Error('The configured AI provider is unavailable or out of free credits.');
  const data=await response.json();
  const raw=data.choices?.[0]?.message?.content||'';
  const match=raw.match(/\{[\s\S]*\}/);
  if(!match)throw Error('AI returned an invalid response. Try a more specific description.');
  const fields=JSON.parse(match[0]);
  const allowed=Object.fromEntries(Object.entries(fields).filter(([k])=>['name','users','storage','transfer','osControl','campus','community','productReady'].includes(k)));
  return validate({...defaults,...allowed,traffic:templates[/food|delivery/i.test(text)?'Food delivery':/saas/i.test(text)?'SaaS startup':'College ERP']});
 }
 const w={...defaults};
 const template=/food|delivery/i.test(text)?'Food delivery':/saas|subscription/i.test(text)?'SaaS startup':'College ERP';
 w.name=template;w.traffic=templates[template];
 const users=text.match(/(\d[\d,]*)\s*(?:users|students|customers)/i);
 const storage=text.match(/(\d+(?:\.\d+)?)\s*GB\s*(?:of\s*)?(?:storage|stored)/i);
 const transfer=text.match(/(\d+(?:\.\d+)?)\s*GB\s*(?:of\s*)?(?:data\s*out|transfer|outbound)/i);
 if(users)w.users=Number(users[1].replaceAll(',',''));
 if(storage)w.storage=Number(storage[1]);
 if(transfer)w.transfer=Number(transfer[1]);
 if(/\bOS.control\b|root access/i.test(text))w.osControl=true;
 if(/(?:data|stay|stays|remain).*campus|on.campus/i.test(text))w.campus=true;
 if(/shared governance|community cloud/i.test(text))w.community=true;
 if(/ready.made|off.the.shelf/i.test(text))w.productReady=false;
 return validate(w);
}
