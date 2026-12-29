import {PRICE,COUNT,EDITIONS,CONTEXTS,COLORS,ICONS,clean,iconSVG,generateDeck,validateDeck} from './deck.mjs';
import {downloadPDF} from './pdf.js';
import {API_BASE,ALLOW_SANDBOX,CANONICAL,PRODUCT} from './config.js';
const $=id=>document.getElementById(id);
const text=(tag,cls,value)=>{const el=document.createElement(tag);el.className=cls;el.textContent=value;return el};
const demoCard={question:'¿Qué recuerdo de nosotros te gustaría revivir?',followUp:'¿Qué hizo que ese momento fuera especial?',category:'conexión',level:'medio'};
const heroDeck={edition:'Jacque y Dan',icon:'heart',color:'coral'};
let design={edition:'pareja',icon:'heart',color:'coral'},deck=null, game=null, current=0, faceDown=true,paymentReady=false,pollTimer;
const API=API_BASE.replace(/\/$/,'');
const tokenValid=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
const canonicalHere=location.origin===new URL(CANONICAL).origin&&location.pathname===new URL(CANONICAL).pathname;
let receipt=null;
function styleCard(el,deck){const color=COLORS[deck.color]||COLORS.coral;el.style.setProperty('--card-color',color.hex);el.style.setProperty('--card-ink',color.ink)}
function back(el,deck){styleCard(el,deck);el.classList.add('back-card');el.classList.remove('front-card');el.replaceChildren();
 const symbol=document.createElement('span');symbol.className='card-symbol';symbol.innerHTML=iconSVG(deck.icon);
 const title=text('div','back-title','ROMPE');title.append(document.createElement('br'),document.createTextNode('HIELO'));
 el.append(symbol,title,text('div','back-edition','Edición '+deck.edition));
}
function front(el,deck,card,index=0){styleCard(el,deck);el.classList.add('front-card');el.classList.remove('back-card');el.replaceChildren();
 const meta=document.createElement('div');meta.className='front-meta';meta.append(text('span','',card.category),text('span','',card.level));
 const q=text('div','front-question'+(card.question.length>190?' very-long':card.question.length>105?' long':''),card.question);
 const follow=text('div','follow'+(card.followUp.length>110?' long':''),'');follow.append(text('small','','TIRA DEL HILO'),document.createTextNode(card.followUp));
 const foot=text('div','front-index',String(index+1).padStart(2,'0')+' / '+COUNT);const lower=document.createElement('div');lower.append(follow,foot);
 el.append(meta,q,lower);
}
function stateDesign(){return {edition:clean($('title').value,48)||EDITIONS[design.edition].label,icon:design.icon,color:design.color}}
function refreshPreview(){const p=stateDesign();back($('previewBack'),p);front($('previewFront'),p,demoCard)}
function invalidate(){deck=null;$('checkoutPanel').hidden=true}
function choose(parent,key){for(const b of parent.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.key===key))}
function button(parent,key,cls,label,html,cb){const b=document.createElement('button');b.type='button';b.className=cls;b.dataset.key=key;b.title=label;b.setAttribute('aria-label',label);b.setAttribute('aria-pressed','false');b.innerHTML=html;b.addEventListener('click',cb);parent.append(b);return b}
function chooseEdition(key){design.edition=key;const v=EDITIONS[key];design.icon=v.icon;design.color=v.color;$('context').value=v.context;$('title').value=v.label;choose($('editionOptions'),key);choose($('iconOptions'),v.icon);choose($('colorOptions'),v.color);invalidate();refreshPreview()}
function setup(){
 for(const [k,v] of Object.entries(CONTEXTS)){const o=new Option(v,k);$('context').add(o)}
 for(const [k,v] of Object.entries(EDITIONS))button($('editionOptions'),k,'choice',v.label,iconSVG(v.icon)+'<span>'+v.label+'</span>',()=>chooseEdition(k));
 for(const [k,v] of Object.entries(ICONS))button($('iconOptions'),k,'icon-choice',v.label,iconSVG(k),()=>{design.icon=k;choose($('iconOptions'),k);invalidate();refreshPreview()});
 for(const [k,v] of Object.entries(COLORS)){const b=button($('colorOptions'),k,'color-choice',v.label,'<span></span>',()=>{design.color=k;choose($('colorOptions'),k);invalidate();refreshPreview()});b.style.setProperty('--swatch',v.hex)}
 chooseEdition('pareja');
 $('builderForm').addEventListener('input',()=>{invalidate();refreshPreview()});
 $('builderForm').addEventListener('submit',async e=>{
  e.preventDefault();const btn=$('generate');btn.disabled=true;btn.textContent='Preparando tu mazo…';
  try{const r=await fetch('data/questions.json');if(!r.ok)throw Error('No se pudo cargar el banco de preguntas.');const bank=await r.json();
   deck=generateDeck(bank,{...design,context:$('context').value,names:$('names').value,tone:$('tone').value,title:$('title').value,memory:$('memory').value,future:$('future').value});
   $('deckSummary').textContent='Edición '+deck.edition+' · '+COUNT+' cartas · '+CONTEXTS[deck.context]+' · $'+PRICE.toLocaleString('es-CL')+' CLP.';
   $('sampleCards').replaceChildren();
   [0,Math.floor(COUNT/2),COUNT-1].forEach(n=>{const card=document.createElement('article');front(card,deck,deck.cards[n],n);$('sampleCards').append(card)});
   $('checkoutPanel').hidden=false;$('checkoutPanel').scrollIntoView({behavior:'smooth',block:'start'});refreshAvailability();
  }catch(err){alert(err.message||'No pudimos generar el mazo. Intenta nuevamente.')}
  finally{btn.disabled=false;btn.textContent='Generar mis 54 cartas →'}
 });
 $('checkoutForm').addEventListener('submit',checkout);
 $('refreshOrder').addEventListener('click',()=>checkOrder());
 $('recoverOrder').addEventListener('click',e=>{if(!canonicalHere){e.preventDefault();location.href=CANONICAL+'#pago'}});
 $('recoverForm').addEventListener('submit',recoverOrder);
 $('copyReceipt').addEventListener('click',async()=>{try{await navigator.clipboard.writeText($('receiptCode').textContent);$('copyReceipt').textContent='Código copiado'}catch{prompt('Copia tu código privado:', $('receiptCode').textContent)}});
 $('next').addEventListener('click',()=>{if(current===COUNT-1){current=0;faceDown=true;renderGame();return}current++;faceDown=true;renderGame()});
 $('flip').addEventListener('click',flipCard);$('gameCard').addEventListener('click',flipCard);$('gameCard').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();flipCard()}});
 $('resetGame').addEventListener('click',()=>{current=0;faceDown=true;renderGame()});
 $('pdf').addEventListener('click',()=>{try{downloadPDF(game);$('gameStatus').textContent='PDF generado. Imprime las 12 páginas a doble cara.'}catch(e){$('gameStatus').textContent=e.message}});
 $('share').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(location.href);$('gameStatus').textContent='Enlace copiado. Compártelo con quien quieras jugar.'}catch(e){prompt('Copia este enlace:',location.href)}});
}
async function api(path,body,signal){
 if(!canonicalHere)throw Error('La compra se realiza en dantagle.cl.');
 const r=await fetch(API+path,{method:body===undefined?'GET':'POST',credentials:'same-origin',cache:'no-store',signal,headers:body===undefined?{}:{'Content-Type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})});
 const data=await r.json().catch(()=>({}));if(!r.ok)throw Error(data.error||'No pudimos conectar con el servicio.');return data;
}
async function refreshAvailability(){
 const btn=$('payButton');btn.disabled=true;$('canonicalCheckout').hidden=canonicalHere;
 if(!canonicalHere){paymentReady=false;$('paymentStatus').textContent='Esta es la versión de vista previa. Personaliza y compra en DanTagle.cl.';return}
 $('paymentStatus').textContent='Comprobando conexión segura con Flow…';
 try{
  const r=await api('/config?product='+PRODUCT,undefined,AbortSignal.timeout(6000));
  paymentReady=r.enabled===true&&r.amount===PRICE&&r.currency==='CLP'&&(r.mode==='production'||(ALLOW_SANDBOX&&r.mode==='sandbox'));
  if(!paymentReady)throw Error('offline');
  btn.disabled=false;$('paymentStatus').textContent=r.mode==='sandbox'?'MODO DE PRUEBA · No se realiza un cobro real.':'Pago seguro a través de Flow. La entrega se activa solo cuando se confirma el pago.';
 }catch{paymentReady=false;btn.disabled=true;$('paymentStatus').textContent='La personalización está disponible; la compra online se habilitará cuando esté conectada la pasarela Flow.'}
}
function createReceipt(){return Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('')}
function validFlow(url){try{const u=new URL(url);return u.protocol==='https:'&&!u.username&&!u.password&&(u.hostname==='flow.cl'||u.hostname.endsWith('.flow.cl'))?u.href:null}catch{return null}}
function validGift(url){try{const u=new URL(url),c=new URL(CANONICAL);return u.origin===c.origin&&u.pathname===c.pathname&&u.hash.startsWith('#regalo=')&&tokenValid(u.hash.slice(8))?u.href:null}catch{return null}}
async function checkout(e){
 e.preventDefault();if(!deck||!paymentReady)return;
 const btn=$('payButton');btn.disabled=true;$('paymentStatus').textContent='Creando orden de pago…';
 try{
  await api('/session',{});
  receipt=receipt||createReceipt();
  const result=await api('/orders',{product:PRODUCT,receipt,gift:deck,email:$('email').value.trim(),consent:true});
  history.replaceState(null,'','#pago');switchView('orderView');showOrder(result);
 }catch(e){$('paymentStatus').textContent=e.message||'No pudimos crear el pago. Si el pedido se inició, consulta Recuperar mi última compra.';btn.disabled=false}
}
function switchView(view){['store','orderView','gameView'].forEach(id=>$(id).hidden=id!==view);window.scrollTo(0,0)}
function showOrder(r){
 clearTimeout(pollTimer);
 const action=$('orderAction'),code=tokenValid(r.recoveryCode)?r.recoveryCode:null;
 $('refreshOrder').hidden=false;$('recoverForm').hidden=false;action.hidden=true;$('receiptBox').hidden=!code;
 if(code){$('receiptCode').textContent=code;$('copyReceipt').textContent='Copiar código'}
 if(r.status==='paid'){
  $('orderHeading').textContent='Tu juego está listo';
  $('orderMessage').textContent='Pago confirmado. Abre tu edición, juega online y descarga el PDF listo para imprimir.';
  const url=validGift(r.url);if(url){action.href=url;action.textContent='Abrir mi Rompehielo →';action.hidden=false}
 }else if(r.status==='pending'){
  $('orderHeading').textContent='Tu pedido está creado';$('orderMessage').textContent='Continúa a Flow o espera la confirmación de tu pago. Guarda el código de recuperación.';
  const url=validFlow(r.checkoutUrl);if(url){action.href=url;action.textContent='Continuar a Flow →';action.hidden=false}
  pollTimer=setTimeout(checkOrder,15000);
 }else if(['creating','create_uncertain'].includes(r.status)){
  $('orderHeading').textContent='Estamos verificando tu orden';$('orderMessage').textContent='No inicies otro pago mientras se verifica esta orden. Consulta nuevamente en unos minutos.';
  pollTimer=setTimeout(checkOrder,15000);
 }else if(['rejected','canceled'].includes(r.status)){
  receipt=null;$('orderHeading').textContent='El pago no se completó';$('orderMessage').textContent='Puedes volver a crear tu juego e intentar pagar de nuevo.';
 }else if(['expired','revoked','environment_mismatch'].includes(r.status)){
  $('orderHeading').textContent='Este enlace ya no está disponible';$('orderMessage').textContent='Comprueba el código de recuperación o contacta con Dan Tagle.';
 }else{
  $('orderHeading').textContent='Recupera tu compra';$('orderMessage').textContent='No encontramos una compra en este navegador. Puedes usar tu código privado de recuperación.';
 }
}
async function checkOrder(){
 clearTimeout(pollTimer);$('refreshOrder').disabled=true;
 try{await api('/session',{});showOrder(await api('/status',{product:PRODUCT}));}
 catch(e){$('orderMessage').textContent='No pudimos consultar el estado de la compra. Intenta nuevamente en unos minutos.';$('recoverForm').hidden=false}
 finally{$('refreshOrder').disabled=false}
}
async function recoverOrder(e){
 e.preventDefault();const input=$('recoveryInput'),code=input.value.trim().toLowerCase();
 if(!tokenValid(code)){$('orderMessage').textContent='El código debe tener 64 caracteres.';return}
 try{await api('/session',{});showOrder(await api('/recover',{product:PRODUCT,receipt:code}));input.value=''}
 catch(e){$('orderMessage').textContent=e.message}
}
function flipCard(){faceDown=!faceDown;renderGame()}
function renderGame(){
 if(!game)return;const turn=game.names.length?' · Turno de '+game.names[current%game.names.length]:'';
 $('gameTitle').textContent='Edición '+game.edition;$('gameProgress').textContent='Carta '+(current+1)+' de '+COUNT+turn;
 if(faceDown)back($('gameCard'),game);else front($('gameCard'),game,game.cards[current],current);
 $('flip').textContent=faceDown?'Descubrir carta':'Voltear';$('next').textContent=current===COUNT-1?'Volver a empezar':'Siguiente →';
}
async function loadGame(id){
 clearTimeout(pollTimer);switchView('orderView');$('orderHeading').textContent='Abriendo tu edición…';$('orderMessage').textContent='';$('refreshOrder').hidden=true;$('orderAction').hidden=true;$('receiptBox').hidden=true;$('recoverForm').hidden=true;
 try{
  if(!tokenValid(id))throw Error('El enlace del mazo no es válido.');
  const res=await api('/gift',{giftId:id});if(res.product!==PRODUCT)throw Error('El enlace no corresponde a Rompehielo.');
  game=validateDeck(res.gift);current=0;faceDown=true;switchView('gameView');renderGame();
 }catch(e){$('orderHeading').textContent='No pudimos abrir el mazo';$('orderMessage').textContent=e.message}
}
document.querySelectorAll('[data-brand-icon]').forEach(el=>el.innerHTML=iconSVG('ice'));
back(document.querySelector('[data-hero-back]'),heroDeck);front(document.querySelector('[data-hero-front]'),heroDeck,demoCard);
setup();
function route(){
 const hash=location.hash;
 if(hash.startsWith('#regalo=')){if(!canonicalHere){location.replace(CANONICAL+hash);return}loadGame(hash.slice(8));}
 else if(hash==='#pago'){if(!canonicalHere){location.replace(CANONICAL+hash);return}switchView('orderView');checkOrder()}
 else if(!$('store').hidden)return;
 else{clearTimeout(pollTimer);switchView('store')}
}
window.addEventListener('hashchange',route);route();
