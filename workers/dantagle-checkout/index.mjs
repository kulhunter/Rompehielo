import {makePDF} from "./pdf.mjs";
import {validateDeck,priceFor,COUNT,MAX_COUNT,PRICE,EXTENSION_PRICE,PRINT_PRICE} from "../../rompehielo/deck.mjs";
// Dan Tagle checkout — Flow REST integration. Never expose credentials to clients.
const APP = "https://dantagle.cl";
const API = "/api/checkout/v1";
const RESCUE="videojuego-personalizado-para-parejas";
const PRODUCTS={
 rompehielo:{title:"Rompehielo",amount:PRICE,digital:true},
 [RESCUE]:{title:"Rescate en las nubes",amount:9990,digital:true},
 mision:{title:"MISIÓN",amount:19900,digital:true},
 aventura:{title:"Nuestra aventura",amount:19900,digital:true},
 "abrelo-cuando":{title:"Ábrelo cuando…",amount:9900,digital:true},
 micomuna:{title:"MI COMUNA",amount:19900,fields:{comuna:45,edition:45,players:55,dedication:110},places:true},
 juegodemesa:{title:"MI TABLERO",amount:14900,fields:{comuna:45,edition:45,players:55,dedication:110},places:true},
 invitacion:{title:"LA INVITACIÓN",amount:9900,fields:{event:45,names:55,date:45,time:25,place:65,address:85,note:150,rsvp:85}},
 "14febrero":{title:"NOSOTROS DOS",amount:9900,fields:{name:35,other:35,first:65,memory:85,inside:60,dream:85,note:140}},
 cuentopersonalizado:{title:"EL PEQUEÑO GRAN VIAJE",amount:14900,fields:{name:35,companion:35,place:55,quality:30,from:50,note:160}},
 juegopersonalizado:{title:"¿QUIÉN NOS CONOCE?",amount:9900,fields:{group:50,occasion:55,names:85,place:65,memory:85,inside:75,note:140}}
};
const productOf=v=>typeof v==="string"&&Object.hasOwn(PRODUCTS,v)?v:null;
const productPath=p=>APP+"/"+(productOf(p)||"mision")+"/";
function printableGift(v,p){
 const spec=PRODUCTS[p];if(!v||typeof v!=="object"||v.version!==1)fail(400,"Personalización inválida.");
 const gift={version:1,theme:["classic","midnight","modern"].includes(v.theme)?v.theme:"classic"};
 for(const [k,max] of Object.entries(spec.fields)){
  if(typeof v[k]!=="string"||v[k].length>max||(!v[k].trim()&&k!=="rsvp"))fail(400,"Completa los datos de tu producto.");
  gift[k]=clean(v[k]);
 }
 if(spec.places){
  if(!Array.isArray(v.places)||v.places.length!==12||v.places.some(x=>typeof x!=="string"||!x.trim()||x.length>50)||new Set(v.places.map(x=>x.trim().toLocaleLowerCase())).size!==12)fail(400,"Ingresa 12 lugares distintos.");
  gift.places=v.places.map(clean);if(new Set(gift.places.map(x=>x.toLocaleLowerCase())).size!==12)fail(400,"Ingresa 12 lugares distintos.");
 }
 return gift;
}
const encoder = new TextEncoder();
const hex = value => Array.from(new Uint8Array(value), x => x.toString(16).padStart(2,"0")).join("");
const token = () => hex(crypto.getRandomValues(new Uint8Array(32)));
const hash = async s => hex(await crypto.subtle.digest("SHA-256",encoder.encode(s)));
const tokenValid = t => typeof t==="string" && /^[a-f0-9]{64}$/.test(t);
class HTTPError extends Error { constructor(status,message){super(message);this.status=status;} }
const fail = (status,message) => {throw new HTTPError(status,message)};
const fields={to:50,from:50,place:80,memory:500,question:120,answer:80,wrong1:80,wrong2:80,letter:900,wish:120};
function validateGift(v){
  if(!v||typeof v!=="object"||v.version!==1)fail(400,"Regalo inválido.");
  const gift={version:1,step:4};
  for(const [k,max] of Object.entries(fields)){
    if(typeof v[k]!=="string"||v[k].length>max||(!v[k].trim()&&k!=="wish"))fail(400,"Completa todos los detalles de la misión.");
    gift[k]=clean(v[k]);
  }
  if(new Set([gift.answer,gift.wrong1,gift.wrong2].map(x=>x.toLocaleLowerCase())).size!==3)fail(400,"Las respuestas deben ser diferentes.");
  for(const [k,values] of Object.entries({occasion:["Porque sí","Aniversario","Cumpleaños","Una cita","Amistad","Celebración"],theme:["valley","night","dawn"],symbol:["✦","◇","☾"]})){
    if(!values.includes(v[k]))fail(400,"Personalización inválida.");gift[k]=v[k];
  }
  if(typeof v.photo!=="string"||v.photo.length>700000||(v.photo&&!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(v.photo)))fail(400,"Fotografía inválida.");
  if(v.photo)validatePhoto(v.photo);gift.photo=v.photo;return gift;
}
function experienceGift(v,p){
 if(!v||typeof v!=="object"||v.version!==1)fail(400,"Personalización inválida.");
 const str=(x,max)=>{if(typeof x!=="string"||x.length>max||!x.trim())fail(400,"Completa todos los campos.");return clean(x)};
 const gift={version:1,from:str(v.from,40),to:str(v.to,40),message:str(v.message,900)};
 if(p===RESCUE){
  if(gift.from.length>28||gift.to.length>28||!Array.isArray(v.memories)||v.memories.length!==2)fail(400,"Historia incompleta.");
  gift.memories=v.memories.map(x=>str(x,280));
  for(const role of ["hero","love"]){
   const a=v[role];
   if(!a||typeof a.crown!=="boolean")fail(400,"Personaje inválido.");
   gift[role]={crown:a.crown};
   for(const prop of ["skin","hair","style","coat"]){
    if(!Number.isInteger(a[prop])||a[prop]<0||a[prop]>3)fail(400,"Personaje inválido.");
    gift[role][prop]=a[prop];
   }
  }
  return gift;
 }
 if(typeof v.photo!=="string"||v.photo.length>490000)fail(400,"Foto inválida.");if(v.photo)validatePhoto(v.photo);gift.photo=v.photo;
 const audio=v.audio??"";if(typeof audio!=="string"||audio.length>181000)fail(400,"Audio inválido.");if(audio)validateAudio(audio);gift.audio=audio;
 if(p==="aventura"){
  if(!Number.isInteger(v.color)||v.color<0||v.color>4||!Number.isInteger(v.otherColor)||v.otherColor<0||v.otherColor>4||!Array.isArray(v.memories)||v.memories.length!==3)fail(400,"Aventura inválida.");
  gift.color=v.color;gift.otherColor=v.otherColor;gift.memories=v.memories.map(x=>str(x,280));
 }else{
  if(!Array.isArray(v.letters)||v.letters.length!==5)fail(400,"Debes escribir cinco cartas.");
  gift.letters=v.letters.map(x=>{if(!x||typeof x!=="object")fail(400,"Carta inválida.");return {title:str(x.title,65),message:str(x.message,900)}});
 }
 return gift;
}
function validateAudio(s){
 const m=/^data:audio\/(mpeg|mp4|ogg|webm|wav);base64,([A-Za-z0-9+/]+={0,2})$/.exec(s);if(!m)fail(400,"Audio inválido.");
 let b;try{b=atob(m[2])}catch{fail(400,"Audio inválido.")}
 const ok=m[1]==="mpeg"?b.startsWith("ID3")||(b.charCodeAt(0)===255&&(b.charCodeAt(1)&224)===224):m[1]==="mp4"?b.slice(4,8)==="ftyp":m[1]==="ogg"?b.startsWith("OggS"):m[1]==="webm"?b.startsWith("\x1a\x45\xdf\xa3"):b.startsWith("RIFF")&&b.slice(8,12)==="WAVE";
 if(!ok)fail(400,"Audio inválido.");
}
export async function sign(params,secret){
  const data=Object.keys(params).filter(k=>k!=="s").sort().map(k=>k+String(params[k])).join("");
  const key=await crypto.subtle.importKey("raw",encoder.encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
  return hex(await crypto.subtle.sign("HMAC",key,encoder.encode(data)));
}
async function flow(env,path,params,method="GET"){
  if(!ready(env))fail(503,"El servicio de pago no está configurado.");
  const signed={apiKey:env.FLOW_API_KEY,...params};
  signed.s=await sign(signed,env.FLOW_SECRET_KEY);
  const base=mode(env)==="production"?"https://www.flow.cl/api":"https://sandbox.flow.cl/api";
  const query=new URLSearchParams(signed);
  const signal=AbortSignal.timeout(9000);
  const r=await fetch(base+path+(method==="GET"?"?"+query:""),{method,signal,redirect:"manual",...(method==="POST"?{headers:{"Content-Type":"application/x-www-form-urlencoded"},body:query.toString()}:{})});
  if(!r.ok){
    const body=await r.json().catch(()=>null);
    const code=Number(body?.code);
    throw Object.assign(Error("Flow request failed"),{gateway:r.status,reason:Number.isSafeInteger(code)?code:0});
  }
  return r.json();
}
function checkoutURL(url,t){
  if(typeof t!=="string"||t.length<1||t.length>512)throw Error("Invalid token");
  const u=new URL(url);
  if(u.protocol!=="https:"||u.username||u.password||!(u.hostname==="flow.cl"||u.hostname.endsWith(".flow.cl")))throw Error("Invalid checkout url");
  u.searchParams.set("token",t);return u.href;
}
const now=()=>Date.now(), DAY=86400000, expiresDays=365;
const headers={"Content-Type":"application/json; charset=utf-8","Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer","Content-Security-Policy":"default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'","X-Frame-Options":"DENY","Strict-Transport-Security":"max-age=31536000","Permissions-Policy":"camera=(), microphone=(), geolocation=()","X-Robots-Tag":"noindex, nofollow, noarchive"};
const json=(v,status=200,extra={})=>new Response(JSON.stringify(v),{status,headers:{...headers,...extra}});
const mode=env=>["sandbox","production"].includes(env.FLOW_MODE)?env.FLOW_MODE:null;
const ready=env=>!!(env.DB&&(env.RESCUE_ONLY==='true'||(env.FILES&&env.BROWSER))&&env.WRITE_LIMIT&&env.READ_LIMIT&&env.CALLBACK_LIMIT&&env.FLOW_API_KEY&&env.FLOW_SECRET_KEY&&tokenValid(env.DATA_ENCRYPTION_KEY)&&tokenValid(env.RATE_LIMIT_KEY)&&mode(env));
const sellable=(env,p)=>p==="rompehielo"?env.ROMPEHIELO_ENABLED==="true":p===RESCUE||env.RESCUE_ONLY!=="true"&&mode(env)==="sandbox"&&env.TEST_LEGACY==="true";
const printEnabled=env=>env.ROMPEHIELO_PRINT_ENABLED==="true"&&tokenValid(env.ROMPEHIELO_FULFILLMENT_KEY);
const enabled=env=>ready(env)&&env.CHECKOUT_ENABLED==="true"&&(mode(env)==="sandbox"||env.PRODUCTION_APPROVED==="true");
function clean(v){const t=v.normalize("NFC").trim();if(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u.test(t))fail(400,"El texto contiene caracteres no admitidos.");return t}
function validatePhoto(s){
 const m=/^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(s);if(!m)fail(400,"Fotografía inválida.");
 let b;try{b=atob(m[2]);}catch{fail(400,"Fotografía inválida.");}
 const ok=m[1]==="jpeg"?b.startsWith("\xff\xd8\xff"):m[1]==="png"?b.startsWith("\x89PNG\r\n\x1a\n"):b.startsWith("RIFF")&&b.slice(8,12)==="WEBP";
 if(!ok)fail(400,"Fotografía inválida.");
}
const fromHex=s=>Uint8Array.from(s.match(/../g),x=>parseInt(x,16));
function b64(a){let s="";for(let i=0;i<a.length;i+=8192)s+=String.fromCharCode(...a.subarray(i,i+8192));return btoa(s)}
async function cryptKey(env){return crypto.subtle.importKey("raw",fromHex(env.DATA_ENCRYPTION_KEY),"AES-GCM",false,["encrypt","decrypt"])}
async function seal(env,id,purpose,value){const iv=crypto.getRandomValues(new Uint8Array(12));const c=await crypto.subtle.encrypt({name:"AES-GCM",iv,additionalData:encoder.encode(id+":"+purpose)},await cryptKey(env),encoder.encode(value));return hex(iv)+"."+b64(new Uint8Array(c))}
async function unseal(env,id,purpose,value){const [iv,c]=value.split(".");return new TextDecoder().decode(await crypto.subtle.decrypt({name:"AES-GCM",iv:fromHex(iv),additionalData:encoder.encode(id+":"+purpose)},await cryptKey(env),Uint8Array.from(atob(c),x=>x.charCodeAt(0))))}
const schema=[
`CREATE TABLE IF NOT EXISTS checkout_sessions_v2 (session_hash TEXT PRIMARY KEY, expires_at INTEGER NOT NULL)`,
`CREATE TABLE IF NOT EXISTS checkout_orders_v2 (
 id TEXT PRIMARY KEY, receipt_hash TEXT NOT NULL UNIQUE, receipt_enc TEXT NOT NULL,
 session_hash TEXT NOT NULL, gift_hash TEXT UNIQUE, gift_enc TEXT, payload_enc TEXT,
 product TEXT NOT NULL, mode TEXT NOT NULL, amount INTEGER NOT NULL, status TEXT NOT NULL,
 flow_hash TEXT UNIQUE, flow_enc TEXT, flow_order TEXT, created_at INTEGER NOT NULL,
 updated_at INTEGER NOT NULL,last_checked INTEGER NOT NULL DEFAULT 0,paid_at INTEGER,expires_at INTEGER,
 pdf_lock INTEGER NOT NULL DEFAULT 0
)`,
"CREATE INDEX IF NOT EXISTS checkout_owner_v2 ON checkout_orders_v2(session_hash,product,mode,created_at)",
"CREATE UNIQUE INDEX IF NOT EXISTS checkout_pending_v2 ON checkout_orders_v2(session_hash,product,mode) WHERE status IN ('creating','pending','create_uncertain')",
"CREATE INDEX IF NOT EXISTS checkout_expiry_v2 ON checkout_orders_v2(expires_at)",
"CREATE TABLE IF NOT EXISTS checkout_rate_v2 (bucket TEXT PRIMARY KEY,n INTEGER NOT NULL,expires_at INTEGER NOT NULL)",
"CREATE TABLE IF NOT EXISTS rompehielo_dispatch_v1 (order_id TEXT PRIMARY KEY,status TEXT NOT NULL,tracking TEXT NOT NULL DEFAULT '',updated_at INTEGER NOT NULL)"
];
const initializers=new WeakMap();
async function init(db){let p=initializers.get(db);if(!p){p=(async()=>{for(const q of schema)await db.prepare(q).run()})();initializers.set(db,p)}try{await p}catch(e){initializers.delete(db);throw e}}
async function readBody(req,limit,media){
 if(req.headers.get("content-type")?.split(";")[0].trim().toLowerCase()!==media)fail(415,"Formato no admitido.");
 if(Number(req.headers.get("content-length"))>limit)fail(413,"Solicitud demasiado grande.");
 const reader=req.body?.getReader();if(!reader)fail(400,"Solicitud vacía.");
 const chunks=[];let n=0;
 while(true){const {done,value}=await reader.read();if(done)break;n+=value.length;if(n>limit){await reader.cancel();fail(413,"Solicitud demasiado grande.");}chunks.push(value)}
 const bytes=new Uint8Array(n);let pos=0;for(const ch of chunks){bytes.set(ch,pos);pos+=ch.length;}
 try{return new TextDecoder("utf-8",{fatal:true}).decode(bytes)}catch{fail(400,"Codificación inválida.")}
}
async function readJSON(req,limit=740000){const body=await readBody(req,limit,"application/json");try{const v=JSON.parse(body);if(!v||typeof v!=="object"||Array.isArray(v))throw Error();return v}catch{fail(400,"Solicitud inválida.")}}
const COOKIE="__Host-dan_session";
async function session(req,env){
 const matches=(req.headers.get("cookie")||"").split(";").map(x=>x.trim()).filter(x=>x.startsWith(COOKIE+"="));
 if(matches.length!==1)return null;const raw=matches[0].slice(COOKIE.length+1);if(!tokenValid(raw))return null;
 const h=await hash(raw);const row=await env.DB.prepare("SELECT session_hash FROM checkout_sessions_v2 WHERE session_hash=? AND expires_at>?").bind(h,now()).first();return row?.session_hash||null;
}
async function requireSession(req,env){const s=await session(req,env);if(!s)fail(401,"Inicia o recupera tu sesión.");return s}
async function newSession(req,env){
 await readJSON(req,1024);const old=await session(req,env);if(old)return json({ok:true});
 const raw=token();await env.DB.prepare("INSERT INTO checkout_sessions_v2(session_hash,expires_at) VALUES(?,?)").bind(await hash(raw),now()+30*DAY).run();
 return json({ok:true},200,{"Set-Cookie":COOKIE+"="+raw+"; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=2592000"});
}
async function edgeRate(req,env,binding,scope){
 const ip=req.headers.get("CF-Connecting-IP")||"unknown";
 const key=await sign({ip,scope},env.RATE_LIMIT_KEY);
 const r=await env[binding].limit({key});if(!r?.success)fail(429,"Demasiadas solicitudes. Intenta más tarde.");
}
async function rate(req,env,scope,limit){
 const interval=600000,part=Math.floor(now()/interval),ip=req.headers.get("CF-Connecting-IP")||"unknown";
 const key=await sign({ip,scope,part},env.RATE_LIMIT_KEY);
 const r=await env.DB.prepare("INSERT INTO checkout_rate_v2(bucket,n,expires_at) VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET n=n+1 RETURNING n").bind(key,(part+2)*interval).first();
 if(Number(r?.n)>limit)fail(429,"Demasiadas solicitudes. Intenta más tarde.");
}
const byId=(db,id)=>db.prepare("SELECT * FROM checkout_orders_v2 WHERE id=?").bind(id).first();
const byReceipt=(db,h)=>db.prepare("SELECT * FROM checkout_orders_v2 WHERE receipt_hash=?").bind(h).first();
const latest=(db,s,p,m)=>db.prepare("SELECT * FROM checkout_orders_v2 WHERE session_hash=? AND product=? AND mode=? ORDER BY created_at DESC LIMIT 1").bind(s,p,m).first();
const pending=(db,s,p,m)=>db.prepare("SELECT * FROM checkout_orders_v2 WHERE session_hash=? AND product=? AND mode=? AND status IN ('creating','pending','create_uncertain')").bind(s,p,m).first();
const validId=s=>typeof s==="string"&&/^DAN-[a-f0-9-]{36}$/.test(s);
const REGIONS=["Arica y Parinacota","Tarapacá","Antofagasta","Atacama","Coquimbo","Valparaíso","Metropolitana","O'Higgins","Maule","Ñuble","Biobío","La Araucanía","Los Ríos","Los Lagos","Aysén","Magallanes"];
function shippingData(v,email){
 if(!v||typeof v!=="object"||Array.isArray(v))fail(400,"Completa los datos de despacho.");
 const out={email};
 for(const [k,max] of Object.entries({recipient:100,phone:25,region:60,commune:80,address:180,shippingNote:160})){
  if(typeof v[k]!=="string"||v[k].length>max||(!v[k].trim()&&k!=="shippingNote"))fail(400,"Completa los datos de despacho.");
  out[k]=clean(v[k]);
 }
 if(!REGIONS.includes(out.region)||!/^\+?[0-9 ()-]{8,25}$/.test(out.phone)||out.phone.replace(/\D/g,"").length<8||v.continental!==true)fail(400,"Verifica teléfono, región y dirección de despacho en Chile continental.");
 return out;
}
async function rompePayload(row,env){
 if(!row.payload_enc)return null;
 const raw=JSON.parse(await unseal(env,row.id,"payload",row.payload_enc));
 return raw.version===2&&raw.deck?raw:{version:2,deck:raw,shipping:null};
}
async function dispatchFor(db,id){
 return await db.prepare("SELECT status,tracking FROM rompehielo_dispatch_v1 WHERE order_id=?").bind(id).first();
}
const dispatchLabels={preparing:"Preparando impresión",shipped:"Enviado",delivered:"Entregado"};
async function fulfillment(req,env){
 // Private merchant operations, separate from buyer cookies and public gift links.
 if(!tokenValid(env.ROMPEHIELO_FULFILLMENT_KEY))fail(404,"No encontrado.");
 const auth=req.headers.get("Authorization")||"",candidate=auth.startsWith("Bearer ")?auth.slice(7):"";
 if(!tokenValid(candidate))fail(401,"Clave de administración inválida.");
 const a=await hash(candidate),b=await hash(env.ROMPEHIELO_FULFILLMENT_KEY);
 let diff=0;for(let i=0;i<a.length;i++)diff|=a.charCodeAt(i)^b.charCodeAt(i);
 if(diff)fail(401,"Clave de administración inválida.");
 const v=await readJSON(req,2048);
 if(v.action==="list"){
  const at=v.before?.at??Number.MAX_SAFE_INTEGER,beforeId=v.before?.id??"~";
  if(!Number.isSafeInteger(at)||at<0||typeof beforeId!=="string"||beforeId.length>48)fail(400,"Cursor inválido.");
  const {results}=await env.DB.prepare("SELECT id,amount,created_at,paid_at,payload_enc FROM checkout_orders_v2 WHERE product='rompehielo' AND mode=? AND status='paid' AND payload_enc IS NOT NULL AND amount>? AND (created_at<? OR (created_at=? AND id<?)) ORDER BY created_at DESC,id DESC LIMIT 26").bind(mode(env),PRICE+EXTENSION_PRICE,at,at,beforeId).all();
  const orders=[];
  for(const row of results.slice(0,25)){
   const payload=await rompePayload(row,env);
   if(!payload?.shipping)continue;
   const d=await dispatchFor(env.DB,row.id);
   orders.push({orderId:row.id,amount:row.amount,paidAt:row.paid_at,edition:payload.deck.edition,cards:payload.deck.cards.length,shipping:payload.shipping,status:d?.status||"preparing",tracking:d?.tracking||""});
  }
  const last=results[24];
  return json({orders,next:results.length>25?{at:last.created_at,id:last.id}:null});
 }
 if(!validId(v.orderId))fail(404,"Pedido no encontrado.");
 const row=await byId(env.DB,v.orderId);
 if(!row||row.product!=="rompehielo"||row.mode!==mode(env)||row.status!=="paid"||!row.payload_enc)fail(404,"Pedido no encontrado.");
 const payload=await rompePayload(row,env);
 if(!payload?.shipping)fail(404,"No es un pedido físico.");
 if(v.action==="deck")return json({orderId:row.id,deck:payload.deck});
 if(v.action==="dispatch"){
  if(!Object.hasOwn(dispatchLabels,v.status)||typeof v.tracking!=="string"||v.tracking.length>100)fail(400,"Estado de despacho inválido.");
  const tracking=clean(v.tracking);
  await env.DB.prepare("INSERT INTO rompehielo_dispatch_v1(order_id,status,tracking,updated_at) VALUES(?,?,?,?) ON CONFLICT(order_id) DO UPDATE SET status=excluded.status,tracking=excluded.tracking,updated_at=excluded.updated_at").bind(row.id,v.status,tracking,now()).run();
  return json({ok:true,status:v.status,tracking});
 }
 fail(400,"Acción inválida.");
}
async function ownerOrder(row,env){
 if(!row)return {status:"not_found"};
 if(row.mode!==mode(env))return {status:"environment_mismatch"};
 const out={status:row.status,orderId:row.id,product:row.product,mode:row.mode,...(row.product==="rompehielo"?{amount:row.amount}:{})};
 if(row.status==="paid"&&row.expires_at<=now())return {...out,status:"expired"};
 if(row.product==="rompehielo"&&row.payload_enc){
  const p=await rompePayload(row,env);
  out.rompehielo={cards:p.deck.cards.length,physical:!!p.shipping};
  if(p.shipping&&row.status==="paid"){const d=await dispatchFor(env.DB,row.id);out.rompehielo.dispatch=dispatchLabels[d?.status]||dispatchLabels.preparing;out.rompehielo.tracking=d?.tracking||""}
 }
 if(row.receipt_enc)out.recoveryCode=await unseal(env,row.id,"receipt",row.receipt_enc);
 if(row.status==="paid")return {...out,expiresAt:row.expires_at,url:row.gift_enc?productPath(row.product)+"#regalo="+await unseal(env,row.id,"gift",row.gift_enc):null};
 if(row.status==="pending"&&row.flow_enc)out.checkoutUrl=JSON.parse(await unseal(env,row.id,"flow",row.flow_enc)).url;
 return out;
}
async function createOrder(req,env){
 if(!enabled(env))fail(503,"La activación aún no está disponible.");
 const s=await requireSession(req,env);await rate(req,env,"create",8);const v=await readJSON(req);
 const p=productOf(v.product||"mision");if(!p)fail(400,"Producto desconocido.");const spec=PRODUCTS[p];
 if(!sellable(env,p))fail(403,"Este recurso no se vende.");
 if(!tokenValid(v.receipt))fail(400,"Código inválido.");
 const h=await hash(v.receipt),existing=await byReceipt(env.DB,h);
 if(existing){if(existing.session_hash!==s||existing.product!==p||existing.mode!==mode(env))fail(404,"Pedido no encontrado.");return json(await ownerOrder(existing,env))}
 const prior=await pending(env.DB,s,p,mode(env));if(prior)return json(await ownerOrder(prior,env));
 if(v.consent!==true)fail(400,"Autoriza el almacenamiento para continuar.");
 const email=typeof v.email==="string"?v.email.trim():"";if(email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))fail(400,"Indica un correo válido.");
 let gift,amount=spec.amount,subject=spec.title;
 if(p==="rompehielo"){
  let deck;try{deck=validateDeck(v.gift)}catch(e){fail(400,"Mazo de Rompehielo inválido.")}
  if(v.physical!==undefined&&typeof v.physical!=="boolean")fail(400,"Opción de impresión inválida.");
  const physical=v.physical===true;
  if(physical&&!printEnabled(env))fail(403,"La impresión física todavía no está disponible.");
  if(!physical&&v.shipping!==undefined)fail(400,"Los datos de envío solo se aceptan para pedidos físicos.");
  amount=priceFor(deck.cards.length,physical);
  if(v.expectedAmount!==undefined&&v.expectedAmount!==amount)fail(409,"El importe cambió. Actualiza la página y revisa el total.");
  subject=spec.title+" "+deck.cards.length+" cartas"+(physical?" + impresión y envío":"");
  gift=physical?{version:2,deck,shipping:shippingData(v.shipping,email)}:deck;
 }
 else gift=p==="mision"?validateGift(v.gift):spec.digital?experienceGift(v.gift,p):printableGift(v.gift,p);
 const id="DAN-"+crypto.randomUUID(),g=token(),created=now();
 const ins=await env.DB.prepare("INSERT OR IGNORE INTO checkout_orders_v2(id,receipt_hash,receipt_enc,session_hash,gift_hash,gift_enc,payload_enc,product,mode,amount,status,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)").bind(id,h,await seal(env,id,"receipt",v.receipt),s,await hash(g),await seal(env,id,"gift",g),await seal(env,id,"payload",JSON.stringify(gift)),p,mode(env),amount,"creating",created,created).run();
 if(!ins.meta?.changes){const row=await byReceipt(env.DB,h)||await pending(env.DB,s,p,mode(env));if(!row||row.session_hash!==s||row.product!==p||row.mode!==mode(env))fail(404,"Pedido no encontrado.");return json(await ownerOrder(row,env))}
 try{
  const f=await flow(env,"/payment/create",{commerceOrder:id,subject:subject+" - Dan Tagle",currency:"CLP",amount,email,urlConfirmation:APP+API+"/confirmation",urlReturn:APP+API+"/return",timeout:86400},"POST");
  const url=checkoutURL(f.url,f.token);if(f.flowOrder===undefined||f.flowOrder===null)throw Error("Missing order");
  await env.DB.prepare("UPDATE checkout_orders_v2 SET status='pending',flow_hash=?,flow_enc=?,flow_order=?,updated_at=? WHERE id=? AND status='creating'").bind(await hash(f.token),await seal(env,id,"flow",JSON.stringify({token:f.token,url})),String(f.flowOrder),now(),id).run();
 }catch(error){
  const kind=error?.gateway?"flow-"+error.gateway+"-"+error.reason:
   error instanceof SyntaxError?"response-format":error instanceof TypeError?"request-type":
   error?.name==="TimeoutError"?"timeout":error?.message?.startsWith("D1_ERROR")?"storage":"gateway";
  await env.DB.prepare("UPDATE checkout_orders_v2 SET status='create_uncertain',updated_at=? WHERE id=? AND status='creating'").bind(now(),id).run();return json({status:"create_uncertain",orderId:id,diagnostic:kind})}
 const result=await byId(env.DB,id);if(!result||result.session_hash!==s)fail(404,"Pedido no encontrado.");return json(await ownerOrder(result,env));
}
async function synchronize(row,env,strict=false){
 if(!row?.flow_enc||row.mode!==mode(env)||row.status==="paid"||row.status==="revoked")return row;
 const lock=await env.DB.prepare("UPDATE checkout_orders_v2 SET last_checked=? WHERE id=? AND last_checked<? AND status NOT IN ('paid','revoked')").bind(now(),row.id,now()-12000).run();
 if(!lock.meta?.changes){if(strict)fail(503,"Verificación en curso.");return row}
 try{
  const {token:t}=JSON.parse(await unseal(env,row.id,"flow",row.flow_enc));
  const f=await flow(env,"/payment/getStatus",{token:t});
  if(f.commerceOrder!==row.id||String(f.flowOrder)!==row.flow_order||f.currency!=="CLP"||Number(f.amount)!==row.amount)throw Error("Mismatch");
  const status={1:"pending",2:"paid",3:"rejected",4:"canceled"}[Number(f.status)];if(!status)throw Error("Unknown status");
  const at=now();
  if(status==="paid")await env.DB.prepare("UPDATE checkout_orders_v2 SET status='paid',paid_at=COALESCE(paid_at,?),expires_at=COALESCE(expires_at,?),updated_at=? WHERE id=? AND status NOT IN ('revoked','paid')").bind(at,at+expiresDays*DAY,at,row.id).run();
  else await env.DB.prepare("UPDATE checkout_orders_v2 SET status=?,updated_at=? WHERE id=? AND status IN ('pending','creating')").bind(status,at,row.id).run();
  return await byId(env.DB,row.id);
 }catch(e){if(strict)fail(503,"No se pudo verificar el pago.");return row}
}
async function callback(req,env,isReturn){
 const body=await readBody(req,4096,"application/x-www-form-urlencoded"),params=new URLSearchParams(body),t=params.get("token");
 if(!t||t.length>512||params.getAll("token").length!==1)fail(400,"Token inválido.");
 const row=await env.DB.prepare("SELECT * FROM checkout_orders_v2 WHERE flow_hash=?").bind(await hash(t)).first();
 if(row&&row.mode===mode(env)){try{await synchronize(row,env,!isReturn)}catch(e){if(!isReturn)throw e}}
 else if(!isReturn)fail(404,"Orden no encontrada.");
 return isReturn?new Response(null,{status:303,headers:{...headers,Location:productPath(row?.product)+"#pago"}}):json({ok:true});
}
async function status(req,env){
 const v=await readJSON(req,1024),p=productOf(v.product||"mision");if(!p)fail(400,"Producto desconocido.");
 const s=await session(req,env);if(!s)return json({status:"not_found"});
 let row=v.orderId?(validId(v.orderId)?await byId(env.DB,v.orderId):null):await latest(env.DB,s,p,mode(env));
 if(!row||row.session_hash!==s||row.product!==p)return json({status:"not_found"});
 if(row.status==="creating"&&row.updated_at<now()-60000){await env.DB.prepare("UPDATE checkout_orders_v2 SET status='create_uncertain' WHERE id=? AND status='creating'").bind(row.id).run();row=await byId(env.DB,row.id)}
 if(row.status==="pending")row=await synchronize(row,env);
 const current=await byId(env.DB,row.id);if(!current||current.session_hash!==s)return json({status:"not_found"});
 return json(await ownerOrder(current,env));
}
async function recover(req,env){
 const s=await requireSession(req,env);await rate(req,env,"recover",10);const v=await readJSON(req,1024);
 if(!tokenValid(v.receipt))fail(404,"Pedido no encontrado.");
 const row=await byReceipt(env.DB,await hash(v.receipt));
 if(!row||row.mode!==mode(env)||!row.receipt_enc||(v.product&&row.product!==v.product))fail(404,"Pedido no encontrado.");
 // Recovery transfers control of this order, not the old browser's other orders.
 if(row.session_hash!==s){if(["creating","pending","create_uncertain"].includes(row.status)&&await pending(env.DB,s,row.product,row.mode))fail(409,"Ya hay un pedido pendiente en esta sesión.");
 const next=token();
 const changed=await env.DB.prepare("UPDATE checkout_orders_v2 SET session_hash=?,receipt_hash=?,receipt_enc=? WHERE id=? AND session_hash=? AND receipt_hash=?").bind(s,await hash(next),await seal(env,row.id,"receipt",next),row.id,row.session_hash,row.receipt_hash).run();
 if(!changed.meta?.changes)fail(409,"Intenta recuperar nuevamente.");}
 const current=await byId(env.DB,row.id);if(current.session_hash!==s)fail(409,"Intenta recuperar nuevamente.");
 return json(await ownerOrder(current,env));
}
async function share(req,env){
 const s=await requireSession(req,env);await rate(req,env,"share",10);const v=await readJSON(req,1024);
 const row=validId(v.orderId)?await byId(env.DB,v.orderId):null;
 if(!row||row.session_hash!==s||row.mode!==mode(env)||row.status!=="paid"||row.expires_at<=now())fail(404,"Pedido no encontrado.");
 if(!["rotate","revoke"].includes(v.action))fail(400,"Acción inválida.");
 const g=v.action==="rotate"?token():null;
 await env.DB.prepare("UPDATE checkout_orders_v2 SET gift_hash=?,gift_enc=? WHERE id=? AND session_hash=? AND status='paid'").bind(g?await hash(g):null,g?await seal(env,row.id,"gift",g):null,row.id,s).run();
 const current=await byId(env.DB,row.id);if(current.session_hash!==s)fail(404,"Pedido no encontrado.");
 return json(await ownerOrder(current,env));
}
async function giftRow(req,env){
 const v=await readJSON(req,1024);if(!tokenValid(v.giftId))fail(404,"Regalo no encontrado.");
 const h=await hash(v.giftId);
 const row=await env.DB.prepare("SELECT * FROM checkout_orders_v2 WHERE gift_hash=? AND status='paid' AND expires_at>?").bind(h,now()).first();
 if(!row||row.mode!==mode(env)||!row.payload_enc)fail(404,"Regalo no encontrado o vencido.");return row;
}
async function gift(req,env){
 const row=await giftRow(req,env);
 if(row.product==="rompehielo"){const p=await rompePayload(row,env);return json({mode:row.mode,product:row.product,gift:p.deck})}
 return json({mode:row.mode,product:row.product,...(PRODUCTS[row.product]?.digital?{gift:JSON.parse(await unseal(env,row.id,"payload",row.payload_enc))}:{})});
}
async function download(req,env){
 const row=await giftRow(req,env);if(PRODUCTS[row.product]?.digital)fail(404,"Archivo no encontrado.");
 const key="orders/"+row.id+".pdf";let file=await env.FILES.get(key);
 if(!file){
  const lock=await env.DB.prepare("UPDATE checkout_orders_v2 SET pdf_lock=? WHERE id=? AND pdf_lock<? AND status='paid' AND gift_hash=?").bind(now(),row.id,now()-120000,row.gift_hash).run();
  if(!lock.meta?.changes)fail(429,"El PDF está en preparación. Intenta nuevamente en unos momentos.");
  try{const bytes=await makePDF(env,row.product,JSON.parse(await unseal(env,row.id,"payload",row.payload_enc)));
   await env.FILES.put(key,bytes,{httpMetadata:{contentType:"application/pdf"}});file=await env.FILES.get(key);
  }finally{await env.DB.prepare("UPDATE checkout_orders_v2 SET pdf_lock=0 WHERE id=?").bind(row.id).run()}
 }
 // Recheck after expensive generation, including revocation and expiry.
 const current=await byId(env.DB,row.id);
 if(!file||current.gift_hash!==row.gift_hash||current.status!=="paid"||current.expires_at<=now()||current.mode!==mode(env))fail(404,"Enlace no disponible.");
 return new Response(file.body,{headers:{...headers,"Content-Type":"application/pdf","Content-Disposition":'attachment; filename="dantagle-'+row.product+'.pdf"'}});
}
export default {
 async fetch(req,env){
  try{
   const u=new URL(req.url),path=u.pathname;
   if(u.origin!==APP)fail(404,"No encontrado.");
   if(path===API+"/config"&&req.method==="GET"){const p=productOf(u.searchParams.get("product")||"mision");if(!p)fail(400,"Producto desconocido.");return json({enabled:enabled(env)&&sellable(env,p),mode:mode(env),amount:PRODUCTS[p].amount,currency:"CLP",expiresDays,product:p,delivery:p==="rompehielo"?"experience+pdf":PRODUCTS[p].digital?"experience":"pdf",...(p==="rompehielo"?{options:{designVersion:1,extension:{cards:COUNT,amount:EXTENSION_PRICE},physical:{enabled:printEnabled(env)&&enabled(env)&&sellable(env,p),amount:PRINT_PRICE}}}:{})})}
   const routes={session:newSession,orders:createOrder,status,recover,share,gift,download,"rompehielo-fulfillment":fulfillment};
   const name=path.startsWith(API+"/")?path.slice(API.length+1):"",cb=name==="confirmation"||name==="return";
   if(!cb&&!Object.hasOwn(routes,name))fail(404,"No encontrado.");
   if(req.method!=="POST")fail(405,"Método no admitido.");
   if(!cb&&req.headers.get("Origin")!==APP)fail(403,"Origen no autorizado.");
   if(!ready(env))fail(503,"La activación aún no está disponible.");
   await edgeRate(req,env,cb?"CALLBACK_LIMIT":["session","orders","recover","share","download","rompehielo-fulfillment"].includes(name)?"WRITE_LIMIT":"READ_LIMIT",name);
   await init(env.DB);
   return cb?await callback(req,env,name==="return"):await routes[name](req,env);
  }catch(e){return e instanceof HTTPError?json({error:e.message},e.status):json({error:"No pudimos completar la solicitud. Intenta de nuevo."},503)}
 },
 async scheduled(_event,env){
  if(!env.DB||(!env.FILES&&env.RESCUE_ONLY!=="true"))return;await init(env.DB);const t=now();
  await env.DB.prepare("DELETE FROM checkout_rate_v2 WHERE expires_at<?").bind(t).run();
  await env.DB.prepare("DELETE FROM checkout_sessions_v2 WHERE expires_at<?").bind(t).run();
  // Leave uncertain and pending payments for merchant reconciliation; do not destroy paid gifts.
  const {results}=await env.DB.prepare("SELECT id FROM checkout_orders_v2 WHERE payload_enc IS NOT NULL AND ((status IN ('paid','revoked') AND expires_at<=?) OR (status IN ('rejected','canceled') AND created_at<?)) LIMIT 100").bind(t,t-30*DAY).all();
  for(const r of results){await env.DB.prepare("DELETE FROM rompehielo_dispatch_v1 WHERE order_id=?").bind(r.id).run();if(env.FILES)await env.FILES.delete("orders/"+r.id+".pdf");await env.DB.prepare("UPDATE checkout_orders_v2 SET payload_enc=NULL,gift_hash=NULL,gift_enc=NULL,receipt_enc='',flow_enc=NULL WHERE id=?").bind(r.id).run()}
 }
};
