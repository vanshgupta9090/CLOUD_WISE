import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {randomUUID} from 'node:crypto';
import {estimate} from './engine.js';
import {describe} from './describe.js';
import {config,templates,defaults} from './config.js';
const root=fileURLToPath(new URL('.',import.meta.url));
let db;
async function database(){
 if(!db){const {DatabaseSync}=await import('node:sqlite'); db=new DatabaseSync(process.env.SQLITE_PATH||root+'scenarios.db'); db.exec('CREATE TABLE IF NOT EXISTS scenarios (id TEXT PRIMARY KEY, name TEXT NOT NULL, workload TEXT NOT NULL, created_at TEXT NOT NULL)');} return db;
}
async function store(method,id,record){
 if(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_KEY){
  const url=process.env.SUPABASE_URL.replace(/\/$/,'')+'/rest/v1/scenarios'+(id&&method!=='POST'?'?id=eq.'+encodeURIComponent(id):method==='GET'?'?order=created_at.desc&limit=200':'');
  const res=await fetch(url,{method,headers:{apikey:process.env.SUPABASE_SERVICE_KEY,Authorization:'Bearer '+process.env.SUPABASE_SERVICE_KEY,'Content-Type':'application/json',Prefer:'return=representation'},...(record?{body:JSON.stringify(record)}:{})});
  if(!res.ok) throw Error('Cloud database request failed ('+res.status+'): '+await res.text());
  return await res.json();
 }
 if(process.env.VERCEL) throw Error('Configure Supabase to persist scenarios in deployment.');
 const d=await database();
 if(method==='POST'){d.prepare('INSERT INTO scenarios VALUES (?,?,?,?)').run(record.id,record.name,JSON.stringify(record.workload),record.created_at);return [record];}
 if(method==='DELETE'){d.prepare('DELETE FROM scenarios WHERE id=?').run(id);return [];}
 const rows=id?d.prepare('SELECT * FROM scenarios WHERE id=?').all(id):d.prepare('SELECT * FROM scenarios ORDER BY created_at DESC LIMIT 200').all();
 return rows.map(r=>({...r,workload:JSON.parse(r.workload)}));
}
function json(res,status,data){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(data));}
async function body(req){let s='';for await(const chunk of req){s+=chunk;if(s.length>100000)throw Error('Request is too large.');}try{return JSON.parse(s)}catch{throw Error('Invalid JSON body.')}}
function pdfReport(e){
 const lines=['CloudWise - Scenario report',e.workload.name,'','Recommendation: '+e.recommendation.service+' / '+e.recommendation.deployment,...e.recommendation.reasons,'','Monthly costs (INR)','Plan | Compute | Storage | Transfer | Total',...e.rows.map(r=>[r.name,r.compute.toFixed(2),r.storage.toFixed(2),r.transfer.toFixed(2),r.total.toFixed(2)].join(' | ')),'','Peak: '+e.peak+' requests/s','VM: '+e.vm.name,'Scaling waste: '+e.simulation.waste.toFixed(1)+'%','Monthly scaling savings: INR '+e.simulation.savings.toFixed(2),'SLA breach hours: '+(e.simulation.breaches.join(', ')||'None'),'Mixed plan: '+e.mixed.reserved+' reserved; INR '+e.mixed.total.toFixed(2),'Break-even month: '+(e.breakEvenMonth||'None')];
 const esc=s=>s.replace(/[^\x20-\x7E]/g,'-').replace(/[\\()]/g,'\\$&');
 const wrapped=lines.flatMap(l=>l.match(/.{1,78}(?:\s|$)|.{1,78}/g)||['']);
 const stream='BT /F1 11 Tf 40 790 Td 16 TL '+wrapped.map((l,i)=>(i?'T* ':'')+'('+esc(l)+') Tj').join(' ')+' ET';
 const objs=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>','<< /Length '+Buffer.byteLength(stream)+' >>\nstream\n'+stream+'\nendstream'];
 let out='%PDF-1.4\n', offsets=[0];objs.forEach((o,i)=>{offsets.push(Buffer.byteLength(out));out+=(i+1)+' 0 obj\n'+o+'\nendobj\n'});const x=Buffer.byteLength(out);out+='xref\n0 6\n0000000000 65535 f \n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+x+'\n%%EOF';return Buffer.from(out);
}
export async function handler(req,res){
 try{
 const u=new URL(req.url,'http://localhost');
 const path=(u.pathname==='/api/index'&&u.searchParams.has('path'))?'/'+u.searchParams.get('path').replace(/^\/+/,''):u.pathname;
 if(path==='/health'&&req.method==='GET')return json(res,200,{roll_no:process.env.ROLL_NO||'unconfigured',problem:2,commit:(process.env.VERCEL_GIT_COMMIT_SHA||process.env.COMMIT_SHA||'local').slice(0,7)});
 if(path==='/api/config'&&req.method==='GET')return json(res,200,{config,templates,defaults,aiConfigured:!!(process.env.HF_TOKEN&&process.env.HF_MODEL)});
 if(path==='/api/describe'&&req.method==='POST'){try{const input=await body(req);return json(res,200,await describe(input.text))}catch(e){return json(res,400,{error:e.message})}}
 if(path==='/api/estimate'&&req.method==='POST'){let w;try{w=await body(req);return json(res,200,estimate(w))}catch(e){return json(res,400,{error:e.message})}}
 if(path==='/api/report'&&req.method==='POST'){let e;try{e=estimate(await body(req))}catch(err){return json(res,400,{error:err.message})}res.writeHead(200,{'Content-Type':'application/pdf','Content-Disposition':'attachment; filename="cloudwise-report.pdf"'});return res.end(pdfReport(e))}
 if(path==='/api/scenarios'&&req.method==='GET')return json(res,200,await store('GET'));
 if(path==='/api/scenarios'&&req.method==='POST'){let e;try{e=estimate(await body(req))}catch(err){return json(res,400,{error:err.message})}const r={id:randomUUID(),name:e.workload.name,workload:e.workload,created_at:new Date().toISOString()};await store('POST',null,r);return json(res,201,r)}
 const m=path.match(/^\/api\/scenarios\/([a-f0-9-]{36})$/);
 if(m&&req.method==='GET'){const rows=await store('GET',m[1]);return json(res,rows.length?200:404,rows[0]||{error:'Scenario not found.'})}
 if(path.startsWith('/api/'))return json(res,404,{error:'Endpoint not found.'});
 if(req.method!=='GET')return json(res,405,{error:'Method not allowed.'});
 const file=path==='/app.js'?'app.js':path==='/styles.css'?'styles.css':'index.html';
 const data=await readFile(root+'public/'+file);res.writeHead(200,{'Content-Type':file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html'});res.end(data);
 }catch(e){console.error(e);json(res,500,{error:e.message||'Unexpected server error.'})}
}
export default handler;
if(process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1])http.createServer(handler).listen(process.env.PORT||3000,process.env.HOST||'127.0.0.1',()=>console.log('CloudWise running on http://localhost:'+(process.env.PORT||3000)));
