import {PRICE,COUNT,MAX_COUNT,EXTENSION_PRICE,PRINT_PRICE,priceFor,EDITIONS,CONTEXTS,COLORS,ICONS,clean,iconSVG,generateDeck,extendDeck,validateDeck} from './deck.mjs';
import {setupPrintPreview} from './print-preview.mjs';
import {backSVG} from './back-art.mjs';
import {createEditor,namesFrom} from './editor.mjs';
import {API_BASE,ALLOW_SANDBOX,CANONICAL,PRODUCT} from './config.js';
const $=id=>document.getElementById(id);
const text=(tag,cls,value)=>{const el=document.createElement(tag);el.className=cls;el.textContent=value;return el};
const demoCard={question:'¿Qué recuerdo de nosotros te gustaría revivir?',followUp:'¿Qué hizo que ese momento fuera especial?',category:'conexión',level:'medio'};
const heroDeck={edition:'Dan y Jacque',icon:'heart',color:'coral'};
let wizardStep=0,editor=null,titleEdited=false;
const STEPS=['Las personas','Su historia','El estilo','El diseño','La revelación'];
let design={edition:'pareja',icon:'heart',color:'coral'},deck=null, extendedDeck=null, game=null, current=0, faceDown=true,paymentReady=false,printReady=false,pollTimer,gameDemo=false,routeVersion=0;
const API=API_BASE.replace(/\/$/,'');
const tokenValid=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
const canonicalHere=location.origin===new URL(CANONICAL).origin&&location.pathname===new URL(CANONICAL).pathname;
let receipt=null,welcomeStep=0,printViewer=null,demoPromise=null;
const demoData=()=>demoPromise||(demoPromise=fetch('data/demo.json').then(r=>{if(!r.ok)throw Error('No pudimos cargar el mazo de ejemplo.');return r.json()}).then(validateDeck).catch(e=>{demoPromise=null;throw e}));
function styleCard(el,deck){const color=COLORS[deck.color]||COLORS.coral;el.style.setProperty('--card-color',color.hex);el.style.setProperty('--card-ink',color.ink)}
function back(el,deck){styleCard(el,deck);el.classList.add('back-card');el.classList.remove('front-card');el.replaceChildren();el.classList.toggle('custom-back',!!deck.backDesign);
 if(deck.backDesign){el.innerHTML=backSVG(deck);el.setAttribute('aria-label',(el.id==='gameCard'?'Voltear carta. ':'')+'Retiro de la edición '+deck.edition);return}el.setAttribute('aria-label',(el.id==='gameCard'?'Voltear carta. ':'')+'Retiro de la edición '+deck.edition);
 const symbol=document.createElement('span');symbol.className='card-symbol';symbol.innerHTML=iconSVG(deck.icon);
 const title=text('div','back-title','ROMPE');title.append(document.createElement('br'),document.createTextNode('HIELO'));
 el.append(symbol,title,text('div','back-edition','Edición '+deck.edition));
}
function front(el,deck,card,index=0){styleCard(el,deck);el.classList.add('front-card');el.classList.remove('back-card','custom-back');if(el.id==='gameCard')el.setAttribute('aria-label','Voltear carta');else el.removeAttribute('aria-label');el.replaceChildren();
 const meta=document.createElement('div');meta.className='front-meta';meta.append(text('span','',card.category),text('span','',card.level));
 const q=text('div','front-question'+(card.question.length>190?' very-long':card.question.length>105?' long':''),card.question);
 const follow=text('div','follow'+(card.followUp.length>110?' long':''),'');follow.append(text('small','','TIRA DEL HILO'),document.createTextNode(card.followUp));
 const foot=text('div','front-index',String(index+1).padStart(2,'0')+' / '+(deck.cards?.length||COUNT));const lower=document.createElement('div');lower.append(follow,foot);
 el.append(meta,q,lower);
}
function invalidate(){deck=null;extendedDeck=null;$('checkoutPanel').hidden=true}
function wizardMessage(message=''){const el=$('wizardError');el.hidden=!message;el.textContent=message}
function titleSuggestion(){const names=namesFrom($('names').value);let value=names.length===2?names.join(' y '):names.length===1?names[0]:names.join(', ');if(!titleEdited)$('title').value=value&&value.length<=48?value:EDITIONS[design.edition].label}
function syncNames(){const names=namesFrom($('names').value);$('nameChips').replaceChildren(...names.map(n=>text('span','',n)));titleSuggestion();editor?.syncNames(names)}
function showStep(i,{scroll=true}={}){
 wizardStep=Math.max(0,Math.min(4,i));$('wizardShell').hidden=false;wizardMessage();
 document.querySelectorAll('.wizard-step').forEach(n=>n.hidden=Number(n.dataset.step)!==wizardStep);
 $('stepNumber').textContent='Paso '+(wizardStep+1)+' de 5';$('stepLabel').textContent=STEPS[wizardStep];$('stepProgress').style.width=((wizardStep+1)*20)+'%';
 document.querySelector('.progress-track').setAttribute('aria-valuenow',String(wizardStep+1));
 document.querySelectorAll('.wizard-steps li').forEach((n,j)=>{n.classList.toggle('done',j<wizardStep);if(j===wizardStep)n.setAttribute('aria-current','step');else n.removeAttribute('aria-current')});
 $('stepBack').hidden=wizardStep===0;$('stepNext').hidden=wizardStep===4;$('generate').hidden=wizardStep!==4;
 if(wizardStep===3){editor.syncNames(namesFrom($('names').value));editor.refreshControls()}
 if(wizardStep===4){$('revealTitle').textContent='Edición '+clean($('title').value,48);$('revealSummary').textContent=namesFrom($('names').value).join(' · ')+' · '+editor.description()}
 if(scroll){$('wizardShell').scrollIntoView({behavior:'smooth',block:'start'});const legend=document.querySelector('.wizard-step:not([hidden]) legend');legend.tabIndex=-1;legend.focus({preventScroll:true})}
}
function validateStep(i){
 const names=namesFrom($('names').value);
 if(i===0){if(!names.length)throw Error('Escribe al menos un nombre.');if($('names').value.split(/[,;]+/).filter(x=>x.trim()).length>12)throw Error('Puedes crear hasta 12 participantes.');syncNames()}
 if(i===1&& !['memory','future','hobby','place','inside','occasion'].some(k=>$(k).value.trim()))throw Error('Cuéntanos al menos un recuerdo, sueño o detalle para crear preguntas de verdad personalizadas.');
 if(i===2&&!$('title').value.trim())throw Error('Escribe el nombre de tu edición.');
 if(i===3){if(editor.isPhotoBusy())throw Error('Espera un momento mientras preparamos la foto.');editor.appearance(names,true)}
}
function nextStep(){try{validateStep(wizardStep);showStep(wizardStep+1)}catch(e){wizardMessage(e.message)}}
function choose(parent,key){for(const b of parent.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.key===key))}
function button(parent,key,cls,label,html,cb){const b=document.createElement('button');b.type='button';b.className=cls;b.dataset.key=key;b.title=label;b.setAttribute('aria-label',label);b.setAttribute('aria-pressed','false');b.innerHTML=html;b.addEventListener('click',cb);parent.append(b);return b}
function chooseEdition(key){design.edition=key;const v=EDITIONS[key];design.icon=v.icon;design.color=v.color;$('context').value=v.context;titleSuggestion();choose($('editionOptions'),key);choose($('iconOptions'),v.icon);choose($('colorOptions'),v.color);invalidate()}
function setup(){
 for(const [k,v] of Object.entries(CONTEXTS)){const o=new Option(v,k);$('context').add(o)}
 for(const [k,v] of Object.entries(EDITIONS))button($('editionOptions'),k,'choice',v.label,iconSVG(v.icon)+'<span>'+v.label+'</span>',()=>chooseEdition(k));
 for(const [k,v] of Object.entries(ICONS))button($('iconOptions'),k,'icon-choice',v.label,iconSVG(k),()=>{design.icon=k;choose($('iconOptions'),k);invalidate()});
 for(const [k,v] of Object.entries(COLORS)){const b=button($('colorOptions'),k,'color-choice',v.label,'<span></span>',()=>{design.color=k;choose($('colorOptions'),k);invalidate()});b.style.setProperty('--swatch',v.hex)}
 editor=createEditor(()=>{invalidate();wizardMessage()});
 chooseEdition('pareja');syncNames();showStep(0,{scroll:false});
 $('names').addEventListener('input',syncNames);$('title').addEventListener('input',()=>{titleEdited=true});
 $('builderForm').addEventListener('input',()=>{invalidate();wizardMessage()});
 $('stepNext').addEventListener('click',nextStep);$('stepBack').addEventListener('click',()=>showStep(wizardStep-1));
 $('editDesign').addEventListener('click',()=>{invalidate();showStep(3)});
 $('builderForm').addEventListener('submit',async e=>{
  e.preventDefault();if(wizardStep!==4){nextStep();return}const btn=$('generate');btn.disabled=true;btn.textContent='Creando tu mazo…';wizardMessage();
  try{for(let i=0;i<4;i++)validateStep(i);const r=await fetch('data/questions.json');if(!r.ok)throw Error('No se pudo cargar el banco de preguntas.');const bank=await r.json();
   const inputs={...design,context:$('context').value,names:$('names').value,tone:$('tone').value,title:$('title').value,memory:$('memory').value,future:$('future').value,hobby:$('hobby').value,place:$('place').value,inside:$('inside').value,occasion:$('occasion').value,backDesign:editor.appearance(namesFrom($('names').value),true)};
   if(!inputs.names.split(/[,;]+/).some(n=>n.trim())||![inputs.memory,inputs.future,inputs.hobby,inputs.place,inputs.inside,inputs.occasion].some(x=>x.trim()))throw Error("Ingresa los nombres y al menos un recuerdo, sueño o detalle para personalizar tus preguntas.");
   deck=generateDeck(bank,inputs);extendedDeck=extendDeck(bank,inputs,deck);
   $('extension').checked=false;$('physical').checked=false;receipt=null;
   $('deckSummary').textContent='Edición '+deck.edition+' · '+CONTEXTS[deck.context]+' · preguntas únicas inspiradas en tus respuestas.';
   $('sampleCards').replaceChildren();
   back($('previewBack'),deck);front($('previewFront'),deck,deck.cards[0],0);
   const first=deck.cards.findIndex(c=>c.question.includes(deck.names[0]));
   [...new Set([first>=0?first:0,Math.floor(COUNT/2),COUNT-1])].forEach(n=>{const card=document.createElement('article');front(card,deck,deck.cards[n],n);$('sampleCards').append(card)});
   renderCart();
   $('wizardShell').hidden=true;$('checkoutPanel').hidden=false;$('checkoutPanel').scrollIntoView({behavior:'smooth',block:'start'});refreshAvailability();
  }catch(err){wizardMessage(err.message||'No pudimos generar el mazo. Intenta nuevamente.')}
  finally{btn.disabled=false;btn.textContent='Revelar mi mazo ✦'}
 });
 $('checkoutForm').addEventListener('submit',checkout);
 $('extension').addEventListener('change',renderCart);$('physical').addEventListener('change',renderCart);
 printViewer=setupPrintPreview({front,back});
 $('previewPDF').addEventListener('click',()=>{if(game)printViewer.open(game,gameDemo)});
 $('previewSample').addEventListener('click',async()=>{const b=$('previewSample');b.disabled=true;try{const d=await demoData();printViewer.open(d,true)}catch(e){b.textContent=e.message}finally{b.disabled=false}});
 for(const id of ['showBoxSample','showBoxGame'])$(id).addEventListener('click',()=>{$('boxDialog').showModal()});
 $('closeBox').addEventListener('click',()=>$('boxDialog').close());
 $('boxCreate').addEventListener('click',()=>$('boxDialog').close());
 $('helpGame').addEventListener('click',showWelcome);
 $('skipWelcome').addEventListener('click',closeWelcome);
 $('welcomeJump').addEventListener('click',closeWelcome);
 $('welcomePrev').addEventListener('click',()=>renderWelcome(welcomeStep-1));
 $('welcomeNext').addEventListener('click',()=>welcomeStep===2?closeWelcome():renderWelcome(welcomeStep+1));
 $('welcomeCreate').addEventListener('click',closeWelcome);
 $('refreshOrder').addEventListener('click',()=>checkOrder());
 $('recoverOrder').addEventListener('click',e=>{if(!canonicalHere){e.preventDefault();location.href=CANONICAL+'#pago'}});
 $('recoverForm').addEventListener('submit',recoverOrder);
 $('copyReceipt').addEventListener('click',async()=>{try{await navigator.clipboard.writeText($('receiptCode').textContent);$('copyReceipt').textContent='Código copiado'}catch{prompt('Copia tu código privado:', $('receiptCode').textContent)}});
 $('next').addEventListener('click',()=>{if(!game)return;current=(current+1)%game.cards.length;faceDown=true;renderGame()});
 $('flip').addEventListener('click',flipCard);$('gameCard').addEventListener('click',flipCard);$('gameCard').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();flipCard()}});
 $('resetGame').addEventListener('click',()=>{current=0;faceDown=true;renderGame()});
 $('share').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(location.href);$('gameStatus').textContent='Enlace copiado. Compártelo con quien quieras jugar.'}catch(e){prompt('Copia este enlace:',location.href)}});
}
async function api(path,body,signal){
 if(!canonicalHere)throw Error('La compra se realiza en dantagle.cl.');
 const r=await fetch(API+path,{method:body===undefined?'GET':'POST',credentials:'same-origin',cache:'no-store',signal,headers:body===undefined?{}:{'Content-Type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})});
 const data=await r.json().catch(()=>({}));if(!r.ok)throw Error(data.error||'No pudimos conectar con el servicio.');return data;
}
const money=n=>'$'+Number(n).toLocaleString('es-CL');
function renderCart(){
 const count=$('extension').checked?MAX_COUNT:COUNT,physical=$('physical').checked;
 const total=priceFor(count,physical);
 $('physicalPrice').textContent='+'+money(PRINT_PRICE);
 $('physicalDescription').textContent='Impresión física de las '+count+' cartas y envío incluido en Chile continental.';
 $('totalPrice').textContent=money(total);$('totalDescription').textContent=count+' cartas · juego y PDF'+(physical?' + impresión y envío':'');
 $('payButton').textContent='Pagar '+money(total)+' con Flow →';
 $('payButton').disabled=!paymentReady||(physical&&!printReady);
 $('physicalNotice').hidden=!physical||printReady;
 $('shippingFields').hidden=!physical||!printReady;
 for(const id of ['recipient','phone','region','commune','address']){$(id).required=physical&&printReady;$(id).disabled=!physical||!printReady}
 $('shippingNote').disabled=!physical||!printReady;$('continental').disabled=!physical||!printReady;$('continental').required=physical&&printReady;
}
async function refreshAvailability(){
 paymentReady=false;printReady=false;renderCart();$('canonicalCheckout').hidden=canonicalHere;
 if(!canonicalHere){$('paymentStatus').textContent='Esta es la versión de vista previa. Personaliza y compra en DanTagle.cl.';return}
 $('paymentStatus').textContent='Comprobando conexión segura con Flow…';
 try{
  const r=await api('/config?product='+PRODUCT,undefined,AbortSignal.timeout(6000));
  paymentReady=r.enabled===true&&r.amount===PRICE&&r.currency==='CLP'&&r.options?.extension?.amount===EXTENSION_PRICE&&r.options?.extension?.cards===COUNT&&r.options?.physical?.amount===PRINT_PRICE&&r.options?.designVersion===1&&(r.mode==='production'||(ALLOW_SANDBOX&&r.mode==='sandbox'));
  printReady=paymentReady&&r.options.physical.enabled===true;
  if(!paymentReady)throw Error('offline');
  $('paymentStatus').textContent=r.mode==='sandbox'?'MODO DE PRUEBA · No se realiza un cobro real.':'Pago seguro a través de Flow. La entrega se activa solo cuando se confirma el pago.';
 }catch{paymentReady=false;printReady=false;$('paymentStatus').textContent='La personalización y los ejemplos están disponibles; la compra online se habilitará cuando esté conectada la pasarela Flow.'}
 renderCart();
}
function createReceipt(){return Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('')}
function validFlow(url){try{const u=new URL(url);return u.protocol==='https:'&&!u.username&&!u.password&&(u.hostname==='flow.cl'||u.hostname.endsWith('.flow.cl'))?u.href:null}catch{return null}}
function validGift(url){try{const u=new URL(url),c=new URL(CANONICAL);return u.origin===c.origin&&u.pathname===c.pathname&&u.hash.startsWith('#regalo=')&&tokenValid(u.hash.slice(8))?u.href:null}catch{return null}}
async function checkout(e){
 e.preventDefault();if(!deck||!paymentReady||($('physical').checked&&!printReady))return;
 const btn=$('payButton');btn.disabled=true;$('paymentStatus').textContent='Creando orden de pago…';
 try{
  await api('/session',{});
  receipt=receipt||createReceipt();
  const chosen=$('extension').checked?extendedDeck:deck,physical=$('physical').checked;
  const shipping=physical?{...Object.fromEntries(['recipient','phone','region','commune','address','shippingNote'].map(id=>[id,$(id).value.trim()])),continental:$('continental').checked}:undefined;
  const result=await api('/orders',{product:PRODUCT,receipt,gift:chosen,email:$('email').value.trim(),consent:true,physical,shipping,expectedAmount:priceFor(chosen.cards.length,physical)});
  if(result.amount&&result.amount!==priceFor(chosen.cards.length,physical))$('paymentStatus').textContent='Ya existe un pedido anterior. Verifica su importe antes de pagar.';
  history.replaceState(null,'','#pago');switchView('orderView');showOrder(result);
 }catch(e){$('paymentStatus').textContent=e.message||'No pudimos crear el pago. Si el pedido se inició, consulta Recuperar mi última compra.';btn.disabled=false}
}
function switchView(view){['store','orderView','gameView'].forEach(id=>$(id).hidden=id!==view);window.scrollTo(0,0)}
function showOrder(r){
 clearTimeout(pollTimer);
 const action=$('orderAction'),code=tokenValid(r.recoveryCode)?r.recoveryCode:null;
 $('orderDetails').hidden=!Number.isInteger(r.amount);
 if(Number.isInteger(r.amount))$('orderDetails').textContent='Importe de este pedido: '+money(r.amount)+(r.rompehielo?' · '+r.rompehielo.cards+' cartas'+(r.rompehielo.physical?' · impresión y envío'+(r.rompehielo.dispatch?' · '+r.rompehielo.dispatch:'')+(r.rompehielo.tracking?' · seguimiento: '+r.rompehielo.tracking:''):''):'');
 $('refreshOrder').hidden=false;$('recoverForm').hidden=false;action.hidden=true;$('receiptBox').hidden=!code;
 if(code){$('receiptCode').textContent=code;$('copyReceipt').textContent='Copiar código'}
 if(r.status==='paid'){
  $('orderHeading').textContent='Tu juego está listo';
  $('orderMessage').textContent='Pago confirmado. Abre tu edición, juega online y descarga los PDF listos para imprimir.'+(r.rompehielo?.physical?' También recibimos tu pedido de impresión y despacho.':'');receipt=null;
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
function turnAt(index){return game?.names.length?game.names[index%game.names.length]:null}
function closeWelcome(){if($('welcomeDialog').open)$('welcomeDialog').close()}
function renderWelcome(step){
 welcomeStep=Math.max(0,Math.min(2,step));
 document.querySelectorAll('[data-welcome-step]').forEach(el=>el.hidden=Number(el.dataset.welcomeStep)!==welcomeStep);
 $('welcomeCounter').textContent=(welcomeStep+1)+' de 3';
 document.querySelectorAll('#welcomeProgress i').forEach((el,i)=>el.classList.toggle('active',i<=welcomeStep));
 $('welcomePrev').hidden=welcomeStep===0;$('welcomeNext').textContent=['Cómo se juega →','¡Entendido! →','Iniciar juego →'][welcomeStep];
 $('welcomeJump').hidden=welcomeStep===2;
 $('welcomeDialog').setAttribute('aria-label',['Bienvenida a Rompehielo','Una carta, una conversación','Ahora es su turno'][welcomeStep]);
 $('welcomeDialog').removeAttribute('aria-labelledby');
}
function showWelcome(){
 if(!game)return;
 $('welcomeKicker').textContent=gameDemo?'JUEGO DE PRUEBA':'SU ROMPEHIELO PERSONALIZADO';
 $('welcomeTitle').textContent=gameDemo?'Edición Dan y Jacque':'Edición '+game.edition;
 $('welcomeDescription').textContent=gameDemo?'Estás a punto de jugar con un mazo de prueba de 54 cartas pensado para Dan y Jacque. Descubre cómo se juega y, si te gusta, crea una edición con tu propia historia.':'Este es su juego de '+game.cards.length+' cartas únicas, creado con su historia y su diseño. Pueden jugar aquí y descargar su PDF para imprimirlo.';
 back($('welcomeBack'),game);front($('welcomeFront'),game,game.cards[0],0);
 const players=$('welcomePlayers');players.replaceChildren();
 const names=game.names.length?game.names:['Tú'];
 for(const [i,n] of names.slice(0,4).entries()){const item=text('span','welcome-player',n);item.prepend(text('b','',String(i+1)));players.append(item)}
 if(names.length>4)players.append(text('span','welcome-player','+'+(names.length-4)));
 const turn=turnAt(current),next=turnAt((current+1)%game.cards.length);
 $('welcomeTurnText').textContent=turn?'Parte '+turn+(next&&next!==turn?'; después sigue '+next:'.'):'Voltea la primera carta para comenzar.';
 $('welcomeLastText').textContent=gameDemo?'Es un ejemplo. Tu propia edición puede llevar sus nombres, personajes o fotos y preguntas inspiradas en ustedes.':'Se van alternando en el orden indicado por el botón de cada turno. Disfruten la conversación, sin prisa.';
 $('welcomeCreate').hidden=!gameDemo;
 renderWelcome(0);if(!$('welcomeDialog').open)$('welcomeDialog').showModal();
}
function flipCard(){if(!game)return;faceDown=!faceDown;renderGame()}
function renderGame(){
 if(!game)return;
 $('gameEyebrow').textContent=(gameDemo?'Juego de prueba: ':'')+'Edición '+game.edition;
 $('demoCTA').textContent=gameDemo?'Crea el tuyo aquí ↗':'Crea otra edición ↗';
 const turn=turnAt(current),nextTurn=turnAt((current+1)%game.cards.length),progress='Carta '+(current+1)+' de '+game.cards.length;
 $('gameTitle').textContent=turn?'Turno de '+turn+' · '+progress:progress;$('gameProgress').textContent=progress+(turn?' · Turno de '+turn:'');
 if(faceDown)back($('gameCard'),game);else front($('gameCard'),game,game.cards[current],current);
 $('flip').textContent='VOLTEAR CARTA';$('flip').setAttribute('aria-pressed',String(!faceDown));
 $('next').textContent=nextTurn?'Turno de '+nextTurn+' →':current===game.cards.length-1?'Volver a empezar →':'Siguiente carta →';
 $('next').setAttribute('aria-label',(current===game.cards.length-1?'Reiniciar mazo. ':'')+$('next').textContent);
}
async function loadDemo(version){
 clearTimeout(pollTimer);switchView('orderView');$('orderHeading').textContent='Preparando Dan y Jacque…';$('orderMessage').textContent='';$('orderDetails').hidden=true;$('refreshOrder').hidden=true;$('orderAction').hidden=true;$('receiptBox').hidden=true;$('recoverForm').hidden=true;
 try{const d=await demoData();if(version!==routeVersion)return;game=d;gameDemo=true;current=0;faceDown=true;$('gameStatus').textContent='';switchView('gameView');renderGame();showWelcome()}catch(e){if(version!==routeVersion)return;$('orderHeading').textContent='No pudimos abrir la muestra';$('orderMessage').textContent=e.message}
}
async function loadGame(id,version){
 clearTimeout(pollTimer);switchView('orderView');$('orderHeading').textContent='Abriendo tu edición…';$('orderMessage').textContent='';$('orderDetails').hidden=true;$('refreshOrder').hidden=true;$('orderAction').hidden=true;$('receiptBox').hidden=true;$('recoverForm').hidden=true;
 try{
  if(!tokenValid(id))throw Error('El enlace del mazo no es válido.');
  const res=await api('/gift',{giftId:id});if(res.product!==PRODUCT)throw Error('El enlace no corresponde a Rompehielo.');
  if(version!==routeVersion)return;game=validateDeck(res.gift);gameDemo=false;current=0;faceDown=true;$('gameStatus').textContent='';switchView('gameView');renderGame();showWelcome();
 }catch(e){if(version!==routeVersion)return;$('orderHeading').textContent='No pudimos abrir el mazo';$('orderMessage').textContent=e.message}
}
document.querySelectorAll('[data-brand-icon]').forEach(el=>el.innerHTML=iconSVG('ice'));
back(document.querySelector('[data-hero-back]'),heroDeck);front(document.querySelector('[data-hero-front]'),heroDeck,demoCard);
demoData().then(d=>{if(!d)return;const demo=d;back(document.querySelector('[data-hero-back]'),demo);front(document.querySelector('[data-hero-front]'),demo,demo.cards[0],0)}).catch(()=>{});
setup();
function route(){
 const hash=location.hash,version=++routeVersion;
 closeWelcome();printViewer?.close();if($('boxDialog').open)$('boxDialog').close();
 if(hash.startsWith('#regalo=')){if(!canonicalHere){location.replace(CANONICAL+hash);return}loadGame(hash.slice(8),version);}
 else if(hash==='#demo'){loadDemo(version)}
 else if(hash==='#pago'){if(!canonicalHere){location.replace(CANONICAL+hash);return}switchView('orderView');checkOrder()}
 else if(!$('store').hidden)return;
 else{clearTimeout(pollTimer);switchView('store');if(hash==='#crear'||hash==='#prueba')requestAnimationFrame(()=>document.querySelector(hash)?.scrollIntoView());}
}
window.addEventListener('hashchange',route);route();
