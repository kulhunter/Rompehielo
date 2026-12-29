import {PRICE,COUNT,EDITIONS,CONTEXTS,COLORS,ICONS,clean,iconSVG,generateDeck,validateDeck} from './deck.mjs';
import {downloadPDF} from './pdf.js';
import {API_BASE,ALLOW_SANDBOX} from './config.js';
const $=id=>document.getElementById(id);
const text=(tag,cls,value)=>{const el=document.createElement(tag);el.className=cls;el.textContent=value;return el};
const demoCard={question:'¿Qué recuerdo de nosotros te gustaría revivir?',followUp:'¿Qué hizo que ese momento fuera especial?',category:'conexión',level:'medio'};
const heroDeck={edition:'Jacque y Dan',icon:'heart',color:'coral'};
let design={edition:'pareja',icon:'heart',color:'coral'},deck=null, game=null, current=0, faceDown=true,paymentReady=false,pollTimer;
const API=API_BASE.replace(/\/$/,'');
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
 $('refreshOrder').addEventListener('click',()=>checkOrder(new URLSearchParams(location.search).get('orden')));
 $('next').addEventListener('click',()=>{if(current===COUNT-1){current=0;faceDown=true;renderGame();return}current++;faceDown=true;renderGame()});
 $('flip').addEventListener('click',flipCard);$('gameCard').addEventListener('click',flipCard);$('gameCard').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();flipCard()}});
 $('resetGame').addEventListener('click',()=>{current=0;faceDown=true;renderGame()});
 $('pdf').addEventListener('click',()=>{try{downloadPDF(game);$('gameStatus').textContent='PDF generado. Imprime las 12 páginas a doble cara.'}catch(e){$('gameStatus').textContent=e.message}});
 $('share').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(location.href);$('gameStatus').textContent='Enlace copiado. Compártelo con quien quieras jugar.'}catch(e){prompt('Copia este enlace:',location.href)}});
}
async function api(path,options={}){const r=await fetch(API+path,{...options,cache:'no-store',headers:{...(options.body?{'Content-Type':'application/json'}:{}),...options.headers}});const data=await r.json().catch(()=>({}));if(!r.ok)throw Error(data.error||'No pudimos conectar con el servicio.');return data}
async function refreshAvailability(){
 const btn=$('payButton');btn.disabled=true;$('paymentStatus').textContent='Comprobando conexión segura con Flow…';
 try{const r=await api('/health',{signal:AbortSignal.timeout(6000)});paymentReady=r.ready===true&&(!r.sandbox||ALLOW_SANDBOX);if(!paymentReady)throw Error('offline');
 btn.disabled=false;$('paymentStatus').textContent=r.sandbox?'MODO DE PRUEBA · No se realiza un cobro real.':'Pago seguro a través de Flow. La entrega se activa solo cuando se confirma el pago.';
 }catch(e){paymentReady=false;btn.disabled=true;$('paymentStatus').textContent='La personalización está disponible; la compra online se habilitará cuando esté conectada la pasarela Flow.'}
}
async function checkout(e){
 e.preventDefault();if(!deck||!paymentReady)return;
 const btn=$('payButton');btn.disabled=true;$('paymentStatus').textContent='Creando orden de pago…';
 try{const result=await api('/checkout',{method:'POST',body:JSON.stringify({email:$('email').value.trim(),deck})});
  const url=new URL(result.paymentUrl);if(url.protocol!=='https:'||!/^(?:[a-z0-9-]+\.)?flow\.cl$/i.test(url.hostname))throw Error('La pasarela no entregó una URL válida.');
  try{localStorage.setItem('rh_last_order',result.orderId)}catch{}
  location.assign(url.href);
 }catch(e){$('paymentStatus').textContent=e.message||'No pudimos crear el pago.';btn.disabled=false}
}
function switchView(view){['store','orderView','gameView'].forEach(id=>$(id).hidden=id!==view);window.scrollTo(0,0)}
async function checkOrder(id){
 clearTimeout(pollTimer);if(!/^[0-9a-f-]{36}$/i.test(id||'')){$('orderHeading').textContent='Orden no encontrada';$('orderMessage').textContent='Revisa el enlace de tu compra.';return}
 $('refreshOrder').disabled=true;
 try{const r=await api('/orders/'+encodeURIComponent(id));
 if(r.status==='paid'&&r.deckId){location.replace('./?mazo='+encodeURIComponent(r.deckId));return}
 if(r.status==='failed'){$('orderHeading').textContent='El pago no se completó';$('orderMessage').textContent='Si quieres intentarlo otra vez, vuelve a personalizar tu juego. No hay entrega hasta que Flow confirme el pago.'}
 else{$('orderHeading').textContent='Estamos verificando tu pago';$('orderMessage').textContent='Flow todavía no ha confirmado el pago. Puedes dejar esta página abierta o guardar el enlace de esta orden.';pollTimer=setTimeout(()=>checkOrder(id),12000)}
 }catch(e){$('orderMessage').textContent='No pudimos consultar el estado. Usa “Consultar de nuevo” en unos minutos.'}
 finally{$('refreshOrder').disabled=false}
}
function flipCard(){faceDown=!faceDown;renderGame()}
function renderGame(){
 if(!game)return;const turn=game.names.length?' · Turno de '+game.names[current%game.names.length]:'';
 $('gameTitle').textContent='Edición '+game.edition;$('gameProgress').textContent='Carta '+(current+1)+' de '+COUNT+turn;
 if(faceDown)back($('gameCard'),game);else front($('gameCard'),game,game.cards[current],current);
 $('flip').textContent=faceDown?'Descubrir carta':'Voltear';$('next').textContent=current===COUNT-1?'Volver a empezar':'Siguiente →';
}
async function loadGame(id){
 switchView('orderView');$('orderHeading').textContent='Abriendo tu edición…';$('orderMessage').textContent='';$('refreshOrder').hidden=true;
 try{if(!/^[0-9a-f-]{36}$/i.test(id||''))throw Error('El enlace del mazo no es válido.');
 game=validateDeck((await api('/decks/'+encodeURIComponent(id))).deck);current=0;faceDown=true;switchView('gameView');renderGame();
 }catch(e){$('orderHeading').textContent='No pudimos abrir el mazo';$('orderMessage').textContent=e.message}
}
document.querySelectorAll('[data-brand-icon]').forEach(el=>el.innerHTML=iconSVG('ice'));
back(document.querySelector('[data-hero-back]'),heroDeck);front(document.querySelector('[data-hero-front]'),heroDeck,demoCard);
setup();
const params=new URLSearchParams(location.search);
try{const id=localStorage.getItem('rh_last_order');if(id){$('recoverOrder').href='./?orden='+encodeURIComponent(id);$('recoverOrder').hidden=false}}catch{}
if(params.has('pago')){$('paymentStatus').textContent='Si ya pagaste, usa Recuperar mi última compra.';}
if(params.has('mazo'))loadGame(params.get('mazo'));else if(params.has('orden')){switchView('orderView');checkOrder(params.get('orden'))}
if('serviceWorker' in navigator){navigator.serviceWorker.register('sw.js').catch(()=>{})}
