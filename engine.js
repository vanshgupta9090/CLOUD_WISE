import {config as c, defaults} from './config.js';
export function validate(input) {
  if (!input || typeof input !== 'object') throw Error('Provide a workload object.');
  const w={...defaults,...input};
  if(typeof w.name!=='string'||!w.name.trim()||w.name.length>80) throw Error('Name must contain 1–80 characters.');
  for(const k of ['users','storage','transfer']) if(typeof w[k]!=='number'||!Number.isFinite(w[k])||w[k]<0||w[k]>1e7) throw Error(k+' must be a number between 0 and 10,000,000.');
  if(!Number.isInteger(w.users)||w.users<1) throw Error('Users must be a positive whole number.');
  if(!Array.isArray(w.traffic)||w.traffic.length!==24||w.traffic.some(v=>typeof v!=='number'||!Number.isFinite(v)||v<0||v>1e7)) throw Error('Traffic must contain 24 numbers between 0 and 10,000,000.');
  for(const k of ['osControl','campus','productReady','community']) if(typeof w[k]!=='boolean') throw Error(k+' must be true or false.');
  return w;
}
export function estimate(input) {
 const w=validate(input), peak=Math.max(...w.traffic);
 const needed=(r,cap)=>Math.max(c.minimum,Math.ceil(r/(cap*c.target)));
 const storage=w.storage*c.storage, transfer=w.transfer*c.transfer;
 // Choose the least expensive VM size for the peak and use it consistently.
 const candidates=c.sizes.map(s=>({...s, count:needed(peak,s.capacity)})).sort((a,b)=>a.count*a.rate-b.count*b.rate || a.count-b.count);
 const vm=candidates[0], counts=w.traffic.map(r=>needed(r,vm.capacity));
 const totalHours=counts.reduce((a,b)=>a+b,0)*c.days;
 const peakCount=Math.max(...counts);
 const rows=[
  ['On-demand IaaS',totalHours*vm.rate],
  ['Reserved IaaS',peakCount*vm.rate*c.hours*(1-c.discount)],
  ['PaaS',w.traffic.reduce((s,r)=>s+needed(r,c.paas.capacity),0)*c.days*c.paas.rate],
  ['SaaS',w.users*c.saas],
  ['On-premise',needed(peak,c.serverCapacity)*(c.serverCapital/c.amortization+c.upkeep)]
 ].map(([name,compute])=>({name,compute,storage,transfer,total:compute+storage+transfer}));
 // Hour zero starts with the previous day's final desired capacity. Scale-up takes one hour.
 const served=counts.map((n,i)=>Math.max(c.minimum,Math.min(n,counts[(i+24-c.delay%24)%24])));
 const breaches=w.traffic.flatMap((r,i)=>r>served[i]*vm.capacity*c.target?[i]:[]);
 const fixedHours=peakCount*24*c.days;
 const waste=fixedHours?100*(fixedHours-totalHours)/fixedHours:0;
 const mixed=[...new Set([0,...counts])].map(reserved=>{
   const demand=counts.reduce((s,n)=>s+Math.max(0,n-reserved),0)*c.days;
   return {reserved,onDemandHours:demand,compute:reserved*vm.rate*c.hours*(1-c.discount)+demand*vm.rate};
 }).sort((a,b)=>a.compute-b.compute)[0];
 const service=w.osControl?'IaaS':w.productReady?'PaaS':'SaaS';
 const deployment=w.campus?(peak>c.serverCapacity*c.target?'Hybrid':'Private'):w.community?'Community':'Public';
 const reasons=[w.osControl?'OS-level control requires IaaS.':w.productReady?'A managed application platform reduces infrastructure upkeep.':'A ready-made subscription can meet the stated need.',w.campus?(deployment==='Hybrid'?'Campus data stays private while peak demand can use public capacity.':'Campus data stays on private infrastructure.'):w.community?'Shared institutional governance supports a community cloud.':'Public cloud supports on-demand capacity without campus restrictions.'];
 const cloudMonthly=Math.min(...rows.slice(0,3).map(r=>r.total));
 const servers=needed(peak,c.serverCapacity);
 const operating=servers*c.upkeep+storage+transfer;
 const breakEvenMonth=cloudMonthly>operating?Math.ceil(servers*c.serverCapital/(cloudMonthly-operating)):null;
 return {workload:w,peak,vm:{...vm},rows, recommendation:{service,deployment,reasons},simulation:{needed:counts,served,fixed:peakCount,breaches,waste,savings:(fixedHours-totalHours)*vm.rate,scaledCompute:totalHours*vm.rate,fixedCompute:fixedHours*vm.rate},mixed:{...mixed,total:mixed.compute+storage+transfer},breakEvenMonth};
}
