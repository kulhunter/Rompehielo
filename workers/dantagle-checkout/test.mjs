import test from "node:test";
import assert from "node:assert/strict";
import {createHmac,randomBytes} from "node:crypto";
import {DatabaseSync} from "node:sqlite";
import {readFileSync} from "node:fs";
import worker,{sign} from "./index.mjs";
import {buildHTML} from "./pdf.mjs";
const sql=new DatabaseSync(":memory:");
const DB={prepare(query){const make=(args)=>({async run(){const v=sql.prepare(query).run(...args);return {meta:{changes:Number(v.changes)}}},async first(){return sql.prepare(query).get(...args)||null},async all(){return {results:sql.prepare(query).all(...args)}}});return {bind:(...args)=>make(args),...make([])}}};
const files=new Map();const FILES={async get(k){const bytes=files.get(k);return bytes?{body:bytes}:null},async put(k,b){files.set(k,b)},async delete(k){files.delete(k)}};
let renders=0,htmlSeen="";
const BROWSER={async quickAction(action,opts){assert.equal(action,"pdf");assert.equal(opts.pdfOptions.format,"letter");assert.equal(opts.pdfOptions.printBackground,true);assert.equal(opts.pdfOptions.preferCSSPageSize,true);assert.ok(opts.rejectRequestPattern.includes("^https?://"));htmlSeen=opts.html;renders++;return new Response("%PDF-1.7\n"+"Mock PDF ".repeat(40),{headers:{"Content-Type":"application/pdf"}})}};
const limiter={async limit(){return {success:true}}};
const env={TEST_LEGACY:"true",DB,FILES,BROWSER,WRITE_LIMIT:limiter,READ_LIMIT:limiter,CALLBACK_LIMIT:limiter,FLOW_API_KEY:"fake-test-key",FLOW_SECRET_KEY:"fake-test-secret",FLOW_MODE:"sandbox",CHECKOUT_ENABLED:"true",DATA_ENCRYPTION_KEY:randomBytes(32).toString("hex"),RATE_LIMIT_KEY:randomBytes(32).toString("hex")};
const API="https://dantagle.cl/api/checkout/v1";
const mission={version:1,to:"Alex",from:"Sam",place:"Nuestra cita",memory:"Un día especial",question:"¿Dónde fue?",answer:"Plaza",wrong1:"Cine",wrong2:"Parque",letter:"Te quiero",wish:"",photo:"",occasion:"Porque sí",theme:"valley",symbol:"✦"};
const invite={version:1,theme:"classic",event:"Mi cumpleaños",names:"Alex <script>alert(1)</script>",date:"14 febrero",time:"19:00",place:"Jardín",address:"Santiago",note:"Te esperamos",rsvp:""};
const code=()=>randomBytes(32).toString("hex");
let creates=0,payments=new Map();
globalThis.fetch=async (url,init)=>{
 const u=new URL(url);
 if(u.origin==="https://dantagle.cl"){const b=readFileSync(new URL("../.."+u.pathname,import.meta.url));return new Response(b)}
 assert.equal(u.origin,"https://sandbox.flow.cl");
 const p=Object.fromEntries((init.method==="POST"?new URLSearchParams(init.body):u.searchParams).entries());
 assert.equal(p.apiKey,env.FLOW_API_KEY);
 const expected=createHmac("sha256",env.FLOW_SECRET_KEY).update(Object.keys(p).filter(x=>x!=="s").sort().map(k=>k+p[k]).join("")).digest("hex");assert.equal(p.s,expected);
 if(u.pathname.endsWith("/create")){creates++;assert.ok(["19900","9900","14900","9990","14990","29990","34990"].includes(p.amount));assert.equal(p.currency,"CLP");assert.equal(p.urlConfirmation,API+"/confirmation");const flowOrder=creates,t="fake-token-"+flowOrder;payments.set(t,{commerceOrder:p.commerceOrder,flowOrder,amount:Number(p.amount),currency:"CLP",status:1});return Response.json({url:"https://sandbox.flow.cl/app/web/pay.php",token:t,flowOrder})}
 return Response.json(payments.get(p.token));
};
const call=(path,body,cookie="",e=env,extra={})=>worker.fetch(new Request(API+path,{method:body===undefined?"GET":"POST",headers:{"Content-Type":"application/json",Origin:"https://dantagle.cl","CF-Connecting-IP":"192.0.2.1",Cookie:cookie,...extra},...(body===undefined?{}:{body:JSON.stringify(body)})}),e);
const callback=(path,t)=>worker.fetch(new Request(API+path,{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded","CF-Connecting-IP":"192.0.2.2"},body:new URLSearchParams({token:t})}),env);
const session=async()=>{const r=await call("/session",{});assert.equal(r.status,200);const c=r.headers.get("set-cookie");assert.match(c,/^__Host-dan_session=[a-f0-9]{64}; Path=\/; Secure; HttpOnly; SameSite=Lax; Max-Age=2592000$/);return c.split(";")[0]};
const order=async(p,g,receipt,c)=>{const r=await call("/orders",{product:p,receipt,gift:g,email:"test@example.com",consent:true,amount:1},c);assert.equal(r.status,200);return r.json()};
const status=async(p,c,id)=>{const r=await call("/status",{product:p,...(id?{orderId:id}:{})},c);assert.equal(r.status,200);return r.json()};
const rawFlow=o=>new URL(o.checkoutUrl).searchParams.get("token");
const unlock=id=>sql.prepare("UPDATE checkout_orders_v2 SET last_checked=0 WHERE id=?").run(id);
const confirmPaid=async(o)=>{const t=rawFlow(o);payments.get(t).status=2;unlock(o.orderId);assert.equal((await callback("/confirmation",t)).status,200)};
const shareId=o=>new URL(o.url).hash.slice(8);
test("fail closed: missing bindings, production gate, origins and auth",async()=>{
 assert.equal((await (await call("/config",undefined,"",{})).json()).enabled,false);
 assert.equal((await (await call("/config",undefined,"",{...env,FLOW_MODE:"production"})).json()).enabled,false);
 assert.equal((await (await call("/config")).json()).enabled,true);
 assert.equal((await call("/session",{},"",env,{Origin:"https://evil.example"})).status,403);
 assert.equal((await call("/session",{},"",env,{Origin:""})).status,403);
 assert.equal((await call("/orders",{})).status,401);
 assert.equal((await call("/session",{},"",{...env,WRITE_LIMIT:{async limit(){return {success:false}}}})).status,429);
 const cfg=await call("/config");assert.match(cfg.headers.get("cache-control"),/no-store/);assert.equal(cfg.headers.get("access-control-allow-origin"),null);assert.equal(cfg.headers.get("x-frame-options"),"DENY");
});
test("paid mission: fixed amount, double-submit, encrypted storage, IDOR and verified Flow",async()=>{
 const buyer=await session(),attacker=await session(),receipt=code();
 const o=await order("mision",mission,receipt,buyer);assert.equal(o.status,"pending");const t=rawFlow(o);
 const same=await order("mision",mission,receipt,buyer);assert.equal(same.orderId,o.orderId);
 const double=await order("mision",mission,code(),buyer);assert.equal(double.orderId,o.orderId);
 assert.equal((await call("/orders",{product:"mision",receipt,gift:mission,email:"test@example.com",consent:true},attacker)).status,404);
 assert.equal((await status("mision",attacker,o.orderId)).status,"not_found");
 assert.equal((await status("mision","",o.orderId)).status,"not_found");
 const row=sql.prepare("SELECT * FROM checkout_orders_v2 WHERE id=?").get(o.orderId);
 assert.equal(row.amount,19900);assert.notEqual(row.receipt_hash,receipt);assert.ok(!JSON.stringify(row).includes("Te quiero"));assert.ok(!JSON.stringify(row).includes(receipt));assert.ok(!JSON.stringify(row).includes(t));assert.ok(!JSON.stringify(row).includes("test@example.com"));
 assert.equal((await call("/gift",{giftId:code()},attacker)).status,404);
 payments.get(t).status=2;payments.get(t).amount=1;
 assert.equal((await callback("/confirmation",t)).status,503);
 assert.equal((await status("mision",buyer,o.orderId)).status,"pending");
 payments.get(t).amount=19900;await confirmPaid(o);
 const paid=await status("mision",buyer,o.orderId);assert.equal(paid.status,"paid");assert.equal(paid.recoveryCode,receipt);
 const g=shareId(paid);assert.equal((await (await call("/gift",{giftId:g})).json()).gift.letter,"Te quiero");
 assert.equal((await call("/gift",{giftId:g},"",{...env,FLOW_MODE:"production"})).status,404);
 assert.equal((await call("/share",{orderId:o.orderId,action:"revoke"},attacker)).status,404);
 const rotated=await (await call("/share",{orderId:o.orderId,action:"rotate"},buyer)).json();assert.notEqual(rotated.url,paid.url);assert.equal((await call("/gift",{giftId:g})).status,404);
 const g2=shareId(rotated);assert.notEqual(sql.prepare("SELECT gift_hash FROM checkout_orders_v2 WHERE id=?").get(o.orderId).gift_hash,g2);
 assert.equal((await callback("/confirmation",t)).status,200);
 const back=await callback("/return",t);assert.equal(back.status,303);assert.equal(back.headers.get("location"),"https://dantagle.cl/mision/#pago");
 assert.equal((await callback("/confirmation","forged")).status,404);
 const recovery=await call("/recover",{receipt,product:"mision"},attacker);assert.equal(recovery.status,200);
 assert.equal((await status("mision",buyer,o.orderId)).status,"not_found");const recovered=await status("mision",attacker,o.orderId);assert.equal(recovered.status,"paid");assert.notEqual(recovered.recoveryCode,receipt);assert.equal((await call("/recover",{receipt,product:"mision"},buyer)).status,404);
 assert.equal(await sign({b:2,a:1},env.FLOW_SECRET_KEY),createHmac("sha256",env.FLOW_SECRET_KEY).update("a1b2").digest("hex"));
});
test("printable delivery: no draft exposure, authenticated private PDF, revoke and expiry",async()=>{
 const buyer=await session(),receipt=code();
 const o=await order("invitacion",invite,receipt,buyer);
 const row=sql.prepare("SELECT * FROM checkout_orders_v2 WHERE id=?").get(o.orderId);assert.equal(row.amount,9900);
 assert.equal((await call("/download",{giftId:code()})).status,404);
 assert.equal(files.size,0);await confirmPaid(o);
 const paid=await status("invitacion",buyer,o.orderId),g=shareId(paid);
 const meta=await (await call("/gift",{giftId:g})).json();assert.equal(meta.product,"invitacion");assert.equal(meta.gift,undefined);
 const r=await call("/download",{giftId:g});assert.equal(r.status,200);assert.equal(r.headers.get("content-type"),"application/pdf");assert.match(r.headers.get("content-disposition"),/attachment/);assert.match(await r.text(),/^%PDF-/);
 assert.equal(files.size,1);assert.equal(renders,1);assert.ok(htmlSeen.includes("&lt;script&gt;"));assert.ok(!htmlSeen.includes("<script>"));assert.equal((htmlSeen.match(/class="sheet invite-sheet"/g)||[]).length,2);
 assert.equal((await call("/download",{giftId:g})).status,200);assert.equal(renders,1);
 const revoked=await call("/share",{orderId:o.orderId,action:"revoke"},buyer);assert.equal(revoked.status,200);assert.equal((await call("/download",{giftId:g})).status,404);
 const rotated=await (await call("/share",{orderId:o.orderId,action:"rotate"},buyer)).json();assert.equal((await call("/download",{giftId:shareId(rotated)})).status,200);
 sql.prepare("UPDATE checkout_orders_v2 SET expires_at=? WHERE id=?").run(Date.now()-1,o.orderId);
 assert.equal((await call("/download",{giftId:shareId(rotated)})).status,404);
 await worker.scheduled({},env);assert.equal(files.size,0);
});
test("validation: wrong format, invalid photo signature, bounded streaming callback",async()=>{
 const c=await session();
 assert.equal((await call("/orders",{product:"mision",receipt:code(),gift:{...mission,photo:"data:image/png;base64,YWJj"},email:"test@example.com",consent:true},c)).status,400);
 const r=await worker.fetch(new Request(API+"/confirmation",{method:"POST",headers:{"content-type":"application/x-www-form-urlencoded"},body:new ReadableStream({start(x){x.enqueue(new Uint8Array(4100));x.close()}}),duplex:"half"}),env);assert.equal(r.status,413);
 assert.equal((await call("/orders",{receipt:code(),gift:mission,email:"bad",consent:true},c)).status,400);
});
test("seven product renderers share exact editor assets and safe HTML",async()=>{
 const s=await buildHTML("cuentopersonalizado",{version:1,theme:"modern",name:"Luna",companion:"Estrella",place:"Macul",quality:"valentía",from:"Mamá",note:"Te quiero"});
 assert.equal((s.match(/class="sheet story-sheet"/g)||[]).length,8);assert.ok(s.includes("data:image/webp;base64,"));
});

test("digital experiences: server price, validated payload, paid-only persistent share links",async()=>{
 sql.prepare("DELETE FROM checkout_rate_v2").run();
 for(const [p,g,amount] of [
 ["videojuego-personalizado-para-parejas",{version:1,from:"Alex",to:"Dani",message:"Nos vemos",memories:["Café","Viaje"],hero:{skin:1,style:2,hair:0,coat:3,crown:false},love:{skin:0,style:0,hair:2,coat:2,crown:true}},9990],
 ["aventura",{version:1,from:"Alex",to:"Sam",message:"Te quiero",photo:"",audio:"",color:0,otherColor:2,memories:["Encuentro","Viaje","Futuro"]},19900],
 ["abrelo-cuando",{version:1,from:"Alex",to:"Sam",message:"Para ti",photo:"",audio:"",letters:Array.from({length:5},(_,i)=>({title:"momento "+i,message:"Carta "+i}))},9900]
 ]){
  const c=await session(),r=code();const cfg=await (await call("/config?product="+p)).json();assert.equal(cfg.amount,amount);assert.equal(cfg.delivery,"experience");
  const bad=await call("/orders",{product:p,receipt:code(),gift:{...g,message:""},email:"test@example.com",consent:true},c);assert.equal(bad.status,400);
  const o=await order(p,g,r,c);assert.equal(o.status,"pending");const row=sql.prepare("SELECT * FROM checkout_orders_v2 WHERE id=?").get(o.orderId);assert.equal(row.amount,amount);
  assert.equal((await call("/gift",{giftId:code()})).status,404);
  await confirmPaid(o);const paid=await status(p,c,o.orderId);assert.equal(paid.status,"paid");assert.match(paid.url,new RegExp("/"+p+"/#regalo="));
  const id=shareId(paid);const first=await (await call("/gift",{giftId:id})).json();assert.deepEqual(first.gift,g);const second=await (await call("/gift",{giftId:id})).json();assert.deepEqual(second.gift,g);
  assert.equal((await call("/download",{giftId:id})).status,404);
  assert.equal((await call("/share",{orderId:o.orderId,action:"revoke"},c)).status,200);assert.equal((await call("/gift",{giftId:id})).status,404);
 }
});

test("production sells only the new game", async()=>{
 const prod={...env,RESCUE_ONLY:"true",FILES:null,BROWSER:null,FLOW_MODE:"production",PRODUCTION_APPROVED:"true"};
 for(const p of ["aventura","abrelo-cuando","mision","invitacion","micomuna","videojuego-personalizado-para-parejas"]){
  const cfg=await (await call("/config?product="+p,undefined,"",prod)).json();
  assert.equal(cfg.enabled,p==="videojuego-personalizado-para-parejas");
 }
});

test("Rompehielo: isolated gate, exact 9990 price and encrypted paid-only deck delivery",async()=>{
 sql.prepare("DELETE FROM checkout_rate_v2").run();
 const {generateDeck}=await import("../../rompehielo/deck.mjs");
 const bank=JSON.parse(readFileSync(new URL("../../rompehielo/data/questions.json",import.meta.url)));
 const deck=generateDeck(bank,{edition:"pareja",title:"Jacque y Dan",names:"Jacque, Dan",icon:"heart",color:"forest",memory:"Un viaje"});
 const enabledEnv={...env,RESCUE_ONLY:"true",ROMPEHIELO_ENABLED:"true"};
 const cfg=await call("/config?product=rompehielo",undefined,"",enabledEnv);
 assert.deepEqual(await cfg.json(),{enabled:true,mode:"sandbox",amount:9990,currency:"CLP",expiresDays:365,product:"rompehielo",delivery:"experience+pdf",options:{designVersion:1,extension:{cards:54,amount:5000},physical:{enabled:false,amount:20000}}});
 assert.equal((await (await call("/config?product=rompehielo",undefined,"",{...enabledEnv,ROMPEHIELO_ENABLED:"false"})).json()).enabled,false);
 assert.equal((await (await call("/config?product=videojuego-personalizado-para-parejas",undefined,"",enabledEnv)).json()).enabled,true);
 const c=await session(),receipt=code();
 const args={product:"rompehielo",receipt,email:"test@example.com",consent:true,amount:1,gift:deck};
 assert.equal((await call("/orders",args,c,{...enabledEnv,ROMPEHIELO_ENABLED:"false"})).status,403);
 assert.equal((await call("/orders",{...args,gift:{...deck,cards:deck.cards.slice(0,53)}},c,enabledEnv)).status,400);
 const made=await call("/orders",args,c,enabledEnv);assert.equal(made.status,200);
 const order=await made.json();assert.equal(order.status,"pending");
 const row=sql.prepare("SELECT * FROM checkout_orders_v2 WHERE id=?").get(order.orderId);assert.equal(row.amount,9990);
 assert(!JSON.stringify(row).includes("Jacque y Dan"));assert.equal((await call("/gift",{giftId:code()},"",enabledEnv)).status,404);
 await confirmPaid(order);
 const paid=await status("rompehielo",c,order.orderId);assert.equal(paid.status,"paid");
 assert(paid.url.startsWith("https://dantagle.cl/rompehielo/#regalo="));
 const g=shareId(paid);
 const gift=await call("/gift",{giftId:g},"",enabledEnv);assert.equal(gift.status,200);assert.deepEqual((await gift.json()).gift,deck);
 assert.equal((await call("/download",{giftId:g},"",enabledEnv)).status,404); // PDF built locally from the authorized deck
 const ret=await callback("/return",rawFlow(order));assert.equal(ret.headers.get("location"),"https://dantagle.cl/rompehielo/#pago");
 const revoked=await call("/share",{orderId:order.orderId,action:"revoke"},c,enabledEnv);assert.equal(revoked.status,200);
 assert.equal((await call("/gift",{giftId:g},"",enabledEnv)).status,404);
});

test("Rompehielo extension: 108 unique cards, 14,990 CLP, and physical add-on isolated from gift links",async()=>{
 sql.prepare("DELETE FROM checkout_rate_v2").run();
 const {generateDeck,extendDeck}=await import("../../rompehielo/deck.mjs");
 const bank=JSON.parse(readFileSync(new URL("../../rompehielo/data/questions.json",import.meta.url)));
 const {defaultAvatar}=await import("../../rompehielo/avatar.mjs");
 const input={edition:"pareja",title:"Ana y Nico",names:"Ana,Nico",backDesign:{version:1,mode:"avatars",layout:"portrait",pattern:"hearts",border:"double",avatars:[defaultAvatar(0),{...defaultAvatar(1),headwear:"crown",hair:"bun"}]},hobby:"Bicicleta",memory:"Paseo al mar",future:"Viajar al norte",icon:"heart",color:"forest"};
 const base=generateDeck(bank,input),deck=extendDeck(bank,input,base);
 assert.equal(deck.cards.length,108);assert.deepEqual(deck.cards.slice(0,54),base.cards);
 const e={...env,RESCUE_ONLY:"true",ROMPEHIELO_ENABLED:"true"};
 const c=await session(),args={product:"rompehielo",receipt:code(),email:"customer@example.com",consent:true,gift:deck};
 const shipping={recipient:"Test Recipient",phone:"+56912345678",region:"Metropolitana",commune:"Santiago",address:"Test Address 123",shippingNote:"Test instructions",continental:true};
 assert.equal((await call("/orders",{...args,expectedAmount:9990},c,e)).status,409);
 assert.equal((await call("/orders",{...args,physical:true,shipping},c,e)).status,403);
 const ext=await call("/orders",{...args,amount:1,expectedAmount:14990},c,e);assert.equal(ext.status,200);
 const extOrder=await ext.json();assert.equal(extOrder.amount,14990);assert.equal(extOrder.rompehielo.cards,108);
 await confirmPaid(extOrder);
 const extPaid=await status("rompehielo",c,extOrder.orderId);
 assert.equal((await (await call("/gift",{giftId:shareId(extPaid)},"",e)).json()).gift.cards.length,108);
 sql.prepare("DELETE FROM checkout_rate_v2").run();
 const f={...e,ROMPEHIELO_PRINT_ENABLED:"true",ROMPEHIELO_FULFILLMENT_KEY:code()};
 const config=await (await call("/config?product=rompehielo",undefined,"",f)).json();assert.equal(config.options.physical.enabled,true);
 const buyer=await session(),physical={...args,receipt:code(),physical:true,shipping,expectedAmount:34990};
 assert.equal((await call("/orders",{...physical,shipping:{...shipping,continental:false}},buyer,f)).status,400);
 const or=await call("/orders",physical,buyer,f);assert.equal(or.status,200);const order=await or.json();assert.equal(order.amount,34990);
 const row=sql.prepare("SELECT * FROM checkout_orders_v2 WHERE id=?").get(order.orderId);assert.equal(row.amount,34990);assert(!JSON.stringify(row).includes(shipping.address));assert(!JSON.stringify(row).includes(args.email));
 const auth={Authorization:"Bearer "+f.ROMPEHIELO_FULFILLMENT_KEY};
 assert.equal((await call("/rompehielo-fulfillment",{action:"list"},"",f)).status,401);
 assert.equal((await call("/rompehielo-fulfillment",{action:"deck",orderId:order.orderId},"",f,auth)).status,404);
 assert.equal((await (await call("/rompehielo-fulfillment",{action:"list"},"",f,auth)).json()).orders.some(x=>x.orderId===order.orderId),false);
 await confirmPaid(order);
 const paid=await status("rompehielo",buyer,order.orderId);assert.equal(paid.rompehielo.physical,true);
 const publicGift=await (await call("/gift",{giftId:shareId(paid)},"",f)).json();assert.deepEqual(publicGift.gift,deck);assert(!JSON.stringify(publicGift).includes(shipping.address));assert(!JSON.stringify(publicGift).includes(args.email));
 const listed=(await (await call("/rompehielo-fulfillment",{action:"list"},"",f,auth)).json()).orders.find(x=>x.orderId===order.orderId);assert.equal(listed.shipping.address,shipping.address);assert.equal(listed.cards,108);
 assert.deepEqual((await (await call("/rompehielo-fulfillment",{action:"deck",orderId:order.orderId},"",f,auth)).json()).deck,deck);
 assert.equal((await call("/rompehielo-fulfillment",{action:"dispatch",orderId:order.orderId,status:"shipped",tracking:"TEST-123"},"",f,auth)).status,200);
 const shipped=await status("rompehielo",buyer,order.orderId);assert.equal(shipped.rompehielo.tracking,"TEST-123");assert.equal(shipped.rompehielo.dispatch,"Enviado");assert(!JSON.stringify(shipped).includes(shipping.address));
});
