import test from 'node:test';
import assert from 'node:assert/strict';
import {Readable} from 'node:stream';
import {handler} from '../server.js';
import {defaults} from '../config.js';
async function request(method,url,data){
 const req=Readable.from(data===undefined?[]:[JSON.stringify(data)]);req.method=method;req.url=url;
 const result={};const res={writeHead(status,headers){Object.assign(result,{status,headers})},end(body){result.body=body}};
 await handler(req,res);return result;
}
test('health and estimate endpoints',async()=>{
 const h=await request('GET','/health');assert.equal(h.status,200);assert.equal(JSON.parse(h.body).problem,2);
 const e=await request('POST','/api/estimate',defaults);assert.equal(e.status,200);assert.equal(JSON.parse(e.body).rows.length,5);
 const bad=await request('POST','/api/estimate',{traffic:[]});assert.equal(bad.status,400);
});
test('report returns a PDF',async()=>{
 const r=await request('POST','/api/report',defaults);
 assert.equal(r.status,200);assert.equal(r.headers['Content-Type'],'application/pdf');assert.equal(r.body.subarray(0,8).toString(),'%PDF-1.4');
});
