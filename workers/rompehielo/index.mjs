import {validateDeck,PRICE} from '../../deck.mjs';
const STORE='https://kulhunter.github.io/Rompehielo/';
const ALLOWED_ORIGIN=new URL(STORE).origin;
const PREFIX='/rompehielo';
const FLOW_PROD='https://www.flow.cl/api', FLOW_TEST='https://sandbox.flow.cl/api';
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const headers={'content-type':'application/json; charset=utf-8','cache-control':'no-store','access-control-allow-origin':ALLOWED_ORIGIN,'access-control-allow-methods':'GET, POST, OPTIONS','access-control-allow-headers':'content-type','vary':'Origin','x-content-type-options':'nosniff'};
const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers});
const fail=(error,status=400)=>json({error},status);
const base=env=>env.FLOW_API_BASE===FLOW_TEST?FLOW_TEST:FLOW_PROD;
const configured=env=>Boolean(env.DB&&env.FLOW_API_KEY&&env.FLOW_SECRET_KEY&&env.ROMPEHIELO_ENABLED==='true');
export async function sign(params,secret){
 const msg=Object.keys(params).sort().map(key=>key+String(params[key])).join('');
 const enc=new TextEncoder();
 const key=await crypto.subtle.importKey('raw',enc.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 const sig=await crypto.subtle.sign('HMAC',key,enc.encode(msg));
 return [...new Uint8Array(sig)].map(x=>x.toString(16).padStart(2,'0')).join('');
}
async function flow(path,params,env,method='GET'){
 const body={...params,apiKey:env.FLOW_API_KEY};body.s=await sign(body,env.FLOW_SECRET_KEY);
 const form=new URLSearchParams(body);
 const result=await fetch(base(env)+path+(method==='GET'?'?'+form:''),{method,...(method==='POST'?{headers:{'content-type':'application/x-www-form-urlencoded'},body:form}:{})});
 const data=await result.json();if(!result.ok||data.code)throw Error('Flow request failed');
 return data;
}
function sameOrder(data,row){
 return String(data.commerceOrder)===row.id&&Number(data.amount)===PRICE&&String(data.currency).toUpperCase()==='CLP';
}
async function sync(token,env){
 if(typeof token!=='string'||!token||token.length>300)throw Error('Invalid token');
 // Never trust the callback's posted status, amount or order ID: ask Flow with signed API call.
 const data=await flow('/payment/getStatus',{token},env);
 const orderId=String(data.commerceOrder||'');if(!UUID.test(orderId))throw Error('Invalid order');
 const row=await env.DB.prepare('SELECT * FROM rompehielo_orders WHERE id=?').bind(orderId).first();
 if(!row||!sameOrder(data,row)||(row.flow_token&&row.flow_token!==token))throw Error('Order mismatch');
 const status=Number(data.status);
 if(status===2){
  await env.DB.prepare("UPDATE rompehielo_orders SET status='paid', flow_token=?, updated_at=datetime('now'), last_checked=datetime('now') WHERE id=?").bind(token,row.id).run();
 }else if([3,4].includes(status)){
  await env.DB.prepare("UPDATE rompehielo_orders SET status='failed', flow_token=?, updated_at=datetime('now'), last_checked=datetime('now') WHERE id=? AND status!='paid'").bind(token,row.id).run();
 }else{
  await env.DB.prepare("UPDATE rompehielo_orders SET flow_token=?, last_checked=datetime('now') WHERE id=?").bind(token,row.id).run();
 }
 return row.id;
}
async function tokenFrom(request){
 const form=await request.formData();return String(form.get('token')||form.get('token_ws')||'')
}
async function route(request,env){
 const url=new URL(request.url),path=url.pathname.slice(PREFIX.length)||'/';
 if(request.method==='OPTIONS')return new Response(null,{status:204,headers});
 if(path==='/health'&&request.method==='GET'){
  let ready=configured(env);
  if(ready){try{await env.DB.prepare('SELECT id FROM rompehielo_orders LIMIT 1').first()}catch{ready=false}}
  return json({ready,sandbox:base(env)===FLOW_TEST,service:'rompehielo'});
 }
 // Callbacks/status recovery remain available even if new checkouts are turned off.
 if(!env.DB||!env.FLOW_API_KEY||!env.FLOW_SECRET_KEY)return fail('El servicio de pagos todavía no está configurado.',503);
 if(path==='/checkout'&&request.method==='POST'){
  if(!configured(env))return fail('La compra aún no está habilitada.',503);
  if(request.headers.get('origin')!==ALLOWED_ORIGIN)return fail('Origen no permitido.',403);
  if(Number(request.headers.get('content-length'))>90000)return fail('Solicitud demasiado grande.',413);
  let input,deck,email;
  try{
   const raw=await request.text();if(raw.length>90000)return fail('Solicitud demasiado grande.',413);
   input=JSON.parse(raw);deck=validateDeck(input.deck);email=String(input.email||'').trim();
   if(email.length>160||!/^\S+@\S+\.\S+$/.test(email))throw Error('Ingresa un correo válido.');
  }catch(e){return fail(e.message||'Solicitud inválida.')}
  const id=crypto.randomUUID(),deckId=crypto.randomUUID();
  await env.DB.prepare("INSERT INTO rompehielo_orders(id,deck_id,payload,status,amount,created_at,updated_at) VALUES(?,?,?,'pending',?,datetime('now'),datetime('now'))").bind(id,deckId,JSON.stringify(deck),PRICE).run();
  const callback=url.origin+PREFIX;
  try{
   const result=await flow('/payment/create',{commerceOrder:id,subject:'Rompehielo · Mazo personalizado (54 cartas)',currency:'CLP',amount:PRICE,email,urlConfirmation:callback+'/flow/confirm',urlReturn:callback+'/flow/return'},env,'POST');
   if(!result.token||!result.url)throw Error('Missing Flow response');
   const pay=new URL(result.url);
   if(pay.protocol!=='https:'||!/^(?:[a-z0-9-]+\.)?flow\.cl$/i.test(pay.hostname))throw Error('Invalid Flow redirect');
   pay.searchParams.set('token',result.token);
   await env.DB.prepare('UPDATE rompehielo_orders SET flow_token=? WHERE id=?').bind(result.token,id).run();
   return json({orderId:id,paymentUrl:pay.href});
  }catch(e){console.error('Flow checkout failed',id);return fail('No pudimos iniciar el pago. Intenta nuevamente.',502)}
 }
 if(path==='/flow/confirm'&&request.method==='POST'){
  try{await sync(await tokenFrom(request),env);return new Response('OK',{status:200})}
  catch(e){console.error('Rompehielo confirmation failed');return new Response('Confirmation failed',{status:500})}
 }
 if(path==='/flow/return'&&(request.method==='POST'||request.method==='GET')){
  const token=request.method==='POST'?await tokenFrom(request):String(url.searchParams.get('token')||url.searchParams.get('token_ws')||'');
  let orderId;
  try{orderId=await sync(token,env)}
  catch{
   const row=await env.DB.prepare('SELECT id FROM rompehielo_orders WHERE flow_token=?').bind(token).first();
   if(row)orderId=row.id;
  }
  return Response.redirect(STORE+(orderId?'?orden='+encodeURIComponent(orderId):'?pago=pendiente'),303);
 }
 if(path.startsWith('/orders/')&&request.method==='GET'){
  const id=path.slice(8);if(!UUID.test(id))return fail('Orden no encontrada.',404);
  let row=await env.DB.prepare('SELECT status,flow_token,deck_id,last_checked FROM rompehielo_orders WHERE id=?').bind(id).first();
  if(!row)return fail('Orden no encontrada.',404);
  // If webhook is delayed, recheck at most once per minute; reserve the check in D1.
  if(row.status==='pending'&&row.flow_token){
   const claimed=await env.DB.prepare("UPDATE rompehielo_orders SET last_checked=datetime('now') WHERE id=? AND (last_checked IS NULL OR last_checked < datetime('now','-60 seconds'))").bind(id).run();
   if(claimed.meta?.changes){try{await sync(row.flow_token,env)}catch{}}
   row=await env.DB.prepare('SELECT status,deck_id FROM rompehielo_orders WHERE id=?').bind(id).first();
  }
  return json({status:row.status,...(row.status==='paid'?{deckId:row.deck_id}:{})});
 }
 if(path.startsWith('/decks/')&&request.method==='GET'){
  const id=path.slice(7);if(!UUID.test(id))return fail('Mazo no disponible.',404);
  const row=await env.DB.prepare("SELECT payload FROM rompehielo_orders WHERE deck_id=? AND status='paid'").bind(id).first();
  if(!row)return fail('Mazo no disponible. Verifica el pago o el enlace.',404);
  return json({deck:validateDeck(JSON.parse(row.payload))});
 }
 return fail('Ruta no encontrada.',404);
}
export async function handleRompehielo(request,env){
 try{return await route(request,env)}catch(e){console.error('Rompehielo request failed');return fail('No pudimos procesar la solicitud. Intenta nuevamente.',500)}
}
// Standalone Worker or import handleRompehielo in the existing tikk-checkout Worker.
export default {fetch(request,env){const p=new URL(request.url).pathname;
 if(p===PREFIX||p.startsWith(PREFIX+'/'))return handleRompehielo(request,env);
 return fail('Ruta no encontrada.',404)}};
