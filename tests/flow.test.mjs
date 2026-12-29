import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {generateDeck} from '../deck.mjs';
import worker,{sign} from '../workers/rompehielo/index.mjs';
import {createHmac} from 'node:crypto';
const bank=JSON.parse(readFileSync(new URL('../data/questions.json',import.meta.url)));
test('HMAC signing follows alphabetical parameter order',async()=>{
 const params={z:'second',a:'first'};
 assert.equal(await sign(params,'secret'),createHmac('sha256','secret').update('afirstzsecond').digest('hex'));
});
test('Mock Flow checkout charges exactly 9990, verifies status, and refuses unpaid deck',async()=>{
 const db=new DatabaseSync(':memory:');db.exec(readFileSync(new URL('../workers/rompehielo/schema.sql',import.meta.url),'utf8'));
 const DB={prepare(sql){return{bind(...args){return{first:async()=>db.prepare(sql).get(...args)??null,run:async()=>({meta:{changes:db.prepare(sql).run(...args).changes}})}},first:async()=>db.prepare(sql).get()??null}}};
 const env={DB,FLOW_API_KEY:'test',FLOW_SECRET_KEY:'test',ROMPEHIELO_ENABLED:'true',FLOW_API_BASE:'https://sandbox.flow.cl/api'};
 let commerceOrder,amount=9990,status=1,currency='CLP';
 const original=globalThis.fetch;
 globalThis.fetch=async (url,options)=>{
  if(url.endsWith('/payment/create')){const params=options.body;assert.equal(params.get('amount'),'9990');assert.equal(params.get('currency'),'CLP');assert.equal(params.get('apiKey'),'test');assert(params.get('s'));commerceOrder=params.get('commerceOrder');
   return Response.json({url:'https://sandbox.flow.cl/app/web/pay.php',token:'valid-test-token'});
  }
  if(url.includes('/payment/getStatus?'))return Response.json({commerceOrder,amount,currency,status});
  throw Error('Unexpected external call');
 };
 const req=(path,method='GET',body,origin='https://kulhunter.github.io')=>new Request('https://api.tikk.cl/rompehielo'+path,{method,headers:{origin,...(body?{'Content-Type':typeof body==='string'?'application/x-www-form-urlencoded':'application/json'}:{})},...(body?{body:typeof body==='string'?body:JSON.stringify(body)}:{})});
 try{
  const health=await worker.fetch(req('/health'),env);assert.equal((await health.json()).ready,true);
  const d=generateDeck(bank,{edition:'pareja',title:'Jacque y Dan',names:'Jacque, Dan'});
  const refused=await worker.fetch(req('/checkout','POST',{email:'test@example.com',deck:d},'https://example.com'),env);assert.equal(refused.status,403);
  const created=await worker.fetch(req('/checkout','POST',{email:'test@example.com',deck:d,amount:1}),env);
  assert.equal(created.status,200);const order=await created.json();const row=db.prepare('SELECT * FROM rompehielo_orders WHERE id=?').get(order.orderId);
  assert.equal(row.amount,9990);assert.equal(row.status,'pending');
  const before=await worker.fetch(req('/decks/'+row.deck_id),env);assert.equal(before.status,404);
  const pending=await worker.fetch(req('/orders/'+order.orderId),env);assert.equal((await pending.json()).status,'pending');
  status=2;amount=1;const fake=await worker.fetch(req('/flow/confirm','POST','token=valid-test-token'),env);assert.equal(fake.status,500);
  assert.equal(db.prepare('SELECT status FROM rompehielo_orders WHERE id=?').get(order.orderId).status,'pending');
  amount=9990;const ok=await worker.fetch(req('/flow/confirm','POST','token=valid-test-token'),env);assert.equal(ok.status,200);
  const paid=await worker.fetch(req('/orders/'+order.orderId),env);assert.deepEqual(await paid.json(),{status:'paid',deckId:row.deck_id});
  const game=await worker.fetch(req('/decks/'+row.deck_id),env);assert.deepEqual((await game.json()).deck,d);
  const returned=await worker.fetch(req('/flow/return','POST','token=valid-test-token'),env);assert.equal(returned.status,303);assert.match(returned.headers.get('location'),new RegExp(order.orderId));
  status=4;await worker.fetch(req('/flow/confirm','POST','token=valid-test-token'),env);
  assert.equal(db.prepare('SELECT status FROM rompehielo_orders WHERE id=?').get(order.orderId).status,'paid');
 }finally{globalThis.fetch=original;db.close()}
});
