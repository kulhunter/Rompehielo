import {EXTRA} from './extra.mjs';
export const PRICE=9990, COUNT=54, EXTENSION_PRICE=5000, PRINT_PRICE=34990;
export const MAX_COUNT=COUNT*2;
export const priceFor=(count,physical=false)=>{if(![COUNT,MAX_COUNT].includes(count))throw Error('Cantidad de cartas inválida.');return PRICE+(count===MAX_COUNT?EXTENSION_PRICE:0)+(physical?PRINT_PRICE:0)};
export const EDITIONS={
 pareja:{label:'Pareja',context:'pareja_estable',icon:'heart',color:'coral'},
 familia:{label:'Familia',context:'familia_reunion',icon:'home',color:'forest'},
 amigos:{label:'Amigos',context:'amigos_antiguos',icon:'spark',color:'violet'},
 cita:{label:'Primera cita',context:'tinder_primera_cita',icon:'heart',color:'rose'},
 personalizada:{label:'Personalizada',context:'cita_ambigua',icon:'ice',color:'blue'}
};
export const CONTEXTS={
 tinder_primera_cita:'Primera cita',cita_ambigua:'Nos estamos conociendo',cita_no_romantica:'Encuentro no romántico',
 pareja_reciente:'Pareja reciente',pareja_estable:'Pareja de tiempo',desconocidos_mesa:'Gente nueva',
 amigos_antiguos:'Amigos de siempre',amigos_recientes:'Amigos recientes',parejas_amigos:'Amigos y parejas',
 doble_cita:'Doble cita',familia_reunion:'Reunión familiar',familia_hermanos:'Hermanos',familia_primos:'Primos',carrete_fiesta:'Fiesta o previa'
};
export const COLORS={
 coral:{label:'Terracota',hex:'#A9483E',ink:'#79362F'},
 forest:{label:'Bosque',hex:'#28594C',ink:'#22463D'},
 violet:{label:'Lavanda',hex:'#67519B',ink:'#493777'},
 rose:{label:'Frambuesa',hex:'#9C315D',ink:'#76274C'},
 blue:{label:'Azul hielo',hex:'#244D70',ink:'#244D70'},
 black:{label:'Medianoche',hex:'#222638',ink:'#222638'}
};
// Geometry shared by the browser card and the PDF. Coordinates use a 24 × 24 viewbox.
export const ICONS={
 ice:{label:'Hielo',paths:[[[12,2],[21,7],[21,17],[12,22],[3,17],[3,7],[12,2]],[[3,7],[12,12],[21,7]],[[12,12],[12,22]]]},
 heart:{label:'Corazón',paths:[[[12,21],[3,12],[2,8],[4,4],[8,3],[12,7],[16,3],[20,4],[22,8],[21,12],[12,21]]]},
 home:{label:'Casa',paths:[[[2,11],[12,2],[22,11]],[[5,10],[5,22],[19,22],[19,10]],[[10,22],[10,15],[14,15],[14,22]]]},
 spark:{label:'Estrella',paths:[[[12,2],[14.8,9],[22,12],[14.8,15],[12,22],[9.2,15],[2,12],[9.2,9],[12,2]]]},
 sun:{label:'Sol',circles:[[12,12,5]],paths:[[[12,1],[12,4]],[[12,20],[12,23]],[[1,12],[4,12]],[[20,12],[23,12]],[[4,4],[6,6]],[[18,18],[20,20]],[[4,20],[6,18]],[[18,6],[20,4]]]},
 moon:{label:'Luna',paths:[[[17,2],[12,3],[8,6],[6,10],[7,15],[10,18],[15,19],[20,16],[18,20],[13,22],[7,21],[3,17],[2,12],[3,7],[7,3],[12,2],[17,2]]]},
 mountain:{label:'Montaña',paths:[[[1,21],[9,7],[13,14],[17,3],[23,21],[1,21]],[[14.5,10],[17,12],[19.5,10]]]},
 link:{label:'Infinito',paths:[[[12,12],[7,7],[3,8],[1,12],[3,16],[7,17],[12,12],[17,7],[21,8],[23,12],[21,16],[17,17],[12,12]]]},
 flower:{label:'Flor',circles:[[12,12,3],[12,5,4],[19,12,4],[12,19,4],[5,12,4]],paths:[]},
}
export function clean(s,max=100){return String(s??'').replace(/[\u0000-\u001f\u007f]/g,' ').replace(/\s+/g,' ').trim().slice(0,max)}
export function iconSVG(key){
 const i=ICONS[key]||ICONS.ice;
 return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round">'+
 i.paths.map(p=>'<polyline points="'+p.map(a=>a.join(',')).join(' ')+'"/>').join('')+
 (i.circles||[]).map(([x,y,r])=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'"/>').join('')+'</svg>';
}
function shuffle(a){a=[...a];for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function personalized(input,names,extended=false){
 const cards=[], add=(question,followUp,level='medio',category='nuestra historia')=>cards.push({question,followUp,level,category});
 const details={memory:clean(input.memory,90),future:clean(input.future,90),hobby:clean(input.hobby,80),place:clean(input.place,80),inside:clean(input.inside,80),occasion:clean(input.occasion,80)};
 if(extended){
  if(details.memory)add('¿Qué aprendimos de «'+details.memory+'» que nos gustaría llevar a otro momento?','¿Qué repetirías y qué harías diferente?');
  if(details.future)add('Imagina que ya sucedió «'+details.future+'». ¿Qué historia contaríamos de ese día?','¿Quién tomaría la primera foto?','suave','sueños');
  if(details.hobby)add('Si enseñáramos «'+details.hobby+'» a alguien más, ¿cómo sería nuestra primera clase?','¿Qué parte nos haría reír?','suave');
  if(details.place)add('¿Qué postal inventaríamos de «'+details.place+'»?','¿Qué escribirías al reverso?','suave');
  if(details.inside)add('¿Qué nueva versión de «'+details.inside+'» inventaríamos hoy?','¿Qué frase quedaría para la historia?','suave');
  if(details.occasion)add('Después de «'+details.occasion+'», ¿qué te gustaría que recordáramos de nosotros?','¿Qué detalle agradecerías?','profundo');
 }else{
  if(details.memory){add('Cuando piensas en «'+details.memory+'», ¿qué detalle te gustaría recordar siempre?','¿Qué lo hizo especial para ti?');add('¿Cómo describirías «'+details.memory+'» en tres palabras?','¿Qué palabra elegiría la otra persona?','suave')}
  if(details.future)add('Si pudiéramos hacer realidad «'+details.future+'», ¿cómo te imaginas ese día?','¿Qué pequeño paso podríamos dar para acercarnos a eso?','medio','sueños');
  if(details.hobby){add('¿Qué es lo más divertido de compartir «'+details.hobby+'»?','¿Qué reto nuevo podríamos probar juntos?','suave');add('¿Qué te gustaría descubrir del otro a través de «'+details.hobby+'»?','¿Qué nos enseñaría?')}
  if(details.place)add('Si volviéramos a «'+details.place+'», ¿qué haríamos primero?','¿Qué detalle haría especial la visita?','suave');
  if(details.inside)add('Cuando aparece «'+details.inside+'», ¿qué es lo que más gracia te da?','¿Cómo empezó ese código entre nosotros?','suave');
  if(details.occasion)add('¿Qué significa para ti «'+details.occasion+'» y qué te gustaría celebrar?','¿Qué gesto sencillo lo haría memorable?');
 }
 if(names.length){const use=names.slice(0,6);for(const n of use){
  if(extended)add('¿Qué plan elegirías si '+n+' pudiera decidir toda una tarde?','¿Qué te gustaría descubrir en ese plan?','suave');
  else add('¿Qué detalle de '+n+' te gustaría que nunca cambiara?','¿Cuándo te diste cuenta de eso?','suave');
 }}
 return cards;
}
const levels=['suave','medio','profundo'];
function selectCards(candidates,custom,tone,limit=COUNT,excluded=[]){
 const weights=tone==='suave'?[25,25,4]:tone==='profundo'?[10,24,20]:[18,21,15];
 const seen=new Set(excluded.map(c=>c.question.toLocaleLowerCase())), cards=[];
 const add=c=>{const key=c.question.toLocaleLowerCase();if(cards.length<limit&&c.question&&!seen.has(key)){seen.add(key);cards.push(c)}};
 custom.forEach(add);
 levels.forEach((level,i)=>{let rest=weights[i]-cards.filter(c=>c.level===level).length;for(const c of shuffle(candidates.filter(c=>c.level===level))){if(rest<=0)break;const n=cards.length;add(c);if(cards.length>n)rest--}});
 shuffle(candidates).forEach(add);
 return cards.sort((a,b)=>levels.indexOf(a.level)-levels.indexOf(b.level));
}
function candidatesFor(bank,context){
 const raw=bank[context];if(!Array.isArray(raw)||raw.length<COUNT)throw Error('El banco de preguntas no está disponible.');
 return raw.map(q=>({question:clean(q[0],320),level:clean(q[1],20),category:clean(q[2],30),followUp:clean(q[3],240)||'¿Qué más te gustaría contar?'}));
}
export function generateDeck(bank,input){
 const edition=Object.hasOwn(EDITIONS,input.edition)?EDITIONS[input.edition]:EDITIONS.personalizada;
 const context=Object.hasOwn(CONTEXTS,input.context)?input.context:edition.context;
 const names=clean(input.names,96).split(/[,;]+/).map(s=>clean(s,30)).filter(Boolean).slice(0,12);
 const cards=selectCards(candidatesFor(bank,context),personalized(input,names),input.tone);
 return validateDeck({version:1,edition:clean(input.title,48)||edition.label,context,icon:Object.hasOwn(ICONS,input.icon)?input.icon:edition.icon,color:Object.hasOwn(COLORS,input.color)?input.color:edition.color,names,cards});
}
export function extendDeck(bank,input,base){
 const deck=validateDeck(base);if(deck.cards.length!==COUNT)throw Error('Solo se puede ampliar un mazo base.');
 const available=[...candidatesFor(bank,deck.context),...EXTRA];
 const extra=selectCards(available,personalized(input,deck.names,true),input.tone,COUNT,deck.cards);
 return validateDeck({...deck,cards:[...deck.cards,...extra]});
}
export function validateDeck(deck){
 if(!deck||deck.version!==1||!Object.hasOwn(CONTEXTS,deck.context)||!Object.hasOwn(ICONS,deck.icon)||!Object.hasOwn(COLORS,deck.color)||!Array.isArray(deck.cards)||![COUNT,MAX_COUNT].includes(deck.cards.length))throw Error('Mazo inválido.');
 const edition=clean(deck.edition,48);if(!edition)throw Error('El nombre de edición es obligatorio.');
 const printable=s=>!/[^ -ÿ‘’“”–—…]/.test(s);
 if(!printable(edition))throw Error('Usa letras, números y signos latinos en el nombre de tu edición (el ícono se elige aparte).');
 const cards=deck.cards.map(c=>{
  if(!c||typeof c.question!=='string'||typeof c.followUp!=='string'||!['suave','medio','profundo'].includes(c.level))throw Error('Carta inválida.');
  const question=clean(c.question,320),followUp=clean(c.followUp,240);
  if(!question||!followUp)throw Error('Carta incompleta.');
  if(!printable(question)||!printable(followUp))throw Error('Para imprimir el mazo, usa letras y signos latinos en tus nombres y recuerdos.');
  return {question,followUp,level:c.level,category:clean(c.category,30)||'conexión'};
 });
 if(new Set(cards.map(c=>c.question.toLocaleLowerCase())).size!==cards.length)throw Error('Hay preguntas repetidas.');
 return {version:1,edition,context:deck.context,icon:deck.icon,color:deck.color,names:Array.isArray(deck.names)?deck.names.slice(0,12).map(n=>clean(n,30)).filter(Boolean):[],cards};
}
