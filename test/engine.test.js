import test from 'node:test';
import assert from 'node:assert/strict';
import {estimate} from '../engine.js';
import {defaults,templates,config} from '../config.js';
test('templates have 24 hours and valid estimates',()=>{
 for(const traffic of Object.values(templates)){
  assert.equal(traffic.length,24);
  const e=estimate({...defaults,traffic});
  assert.equal(e.rows.length,5);
  for(const r of e.rows)assert.equal(r.total,r.compute+r.storage+r.transfer);
 }
});
test('zero traffic still provisions one instance',()=>{
 const e=estimate({...defaults,traffic:Array(24).fill(0)});
 assert.deepEqual(e.simulation.needed,Array(24).fill(config.minimum));
 assert.equal(e.simulation.waste,0);assert.equal(e.simulation.breaches.length,0);
});
test('one-hour scale-up delay produces a breach',()=>{
 const traffic=Array(24).fill(0);traffic[8]=150;
 const e=estimate({...defaults,traffic});
 assert.ok(e.simulation.breaches.includes(8));
 assert.equal(e.simulation.served[8],1);
 assert.equal(e.simulation.needed[8],3);
});
test('recommendations follow input rules',()=>{
 assert.equal(estimate({...defaults,osControl:true,campus:true}).recommendation.service,'IaaS');
 assert.equal(estimate({...defaults,osControl:true,campus:true,traffic:Array(24).fill(400)}).recommendation.deployment,'Hybrid');
 assert.equal(estimate({...defaults,campus:true,traffic:Array(24).fill(20)}).recommendation.deployment,'Private');
 assert.equal(estimate({...defaults,community:true,productReady:false}).recommendation.service,'SaaS');
 assert.equal(estimate({...defaults,community:true}).recommendation.deployment,'Community');
});
test('invalid inputs are rejected',()=>{
 for(const w of [{traffic:[]},{users:0},{storage:-1},{campus:'yes'},{traffic:Array(24).fill(NaN)}])
  assert.throws(()=>estimate(w));
});
test('mixed plan never exceeds pure on-demand compute',()=>{
 const e=estimate(defaults);assert.ok(e.mixed.compute<=e.rows[0].compute);
 assert.ok(e.simulation.savings>=0);
});
