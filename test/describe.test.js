import test from 'node:test';
import assert from 'node:assert/strict';
import {describe} from '../describe.js';
test('local description populates a reviewable workload',async()=>{
 const w=await describe('Food delivery with 800 users, 200 GB storage and 50 GB data out. Data stays on campus.');
 assert.equal(w.users,800);assert.equal(w.storage,200);assert.equal(w.transfer,50);
 assert.equal(w.campus,true);assert.equal(w.traffic.length,24);
});
test('description length is validated',async()=>{
 await assert.rejects(()=>describe('hi'));
});
