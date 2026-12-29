import {EXTRA} from './extra.mjs';
import {validateAppearance} from './avatar.mjs';
export const PRICE=9990, COUNT=54, EXTENSION_PRICE=5000, PRINT_PRICE=20000;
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
 black:{label:'Medianoche',hex:'#222638',ink:'#222638'},
 teal:{label:'Petróleo',hex:'#236773',ink:'#20515B'},
 plum:{label:'Ciruela',hex:'#67415C',ink:'#513448'},
 ochre:{label:'Ocre',hex:'#926124',ink:'#6C471A'},
 olive:{label:'Oliva',hex:'#596238',ink:'#414A29'},
 slate:{label:'Pizarra',hex:'#475B6D',ink:'#364756'},
 berry:{label:'Vino',hex:'#783A42',ink:'#602C34'}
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
 coffee:{label:'Café',paths:[[[3,8],[17,8],[17,14],[15,18],[5,18],[3,14],[3,8]],[[17,9],[21,9],[22,12],[20,15],[17,15]],[[3,21],[19,21]],[[7,5],[8,2]],[[12,5],[13,2]]]},
 music:{label:'Música',paths:[[[8,19],[8,4],[20,2],[20,16]],[[8,8],[20,6]]],circles:[[5,19,3],[17,16,3]]},
 paw:{label:'Mascotas',paths:[[[5,17],[7,12],[12,10],[17,12],[19,17],[17,21],[12,19],[7,21],[5,17]]],circles:[[4,8,2.5],[9,5,2.5],[15,5,2.5],[20,8,2.5]]},
 camera:{label:'Cámara',paths:[[[2,7],[7,7],[9,4],[15,4],[17,7],[22,7],[22,20],[2,20],[2,7]]],circles:[[12,13,4]]},
 plane:{label:'Viaje',paths:[[[2,10],[10,9],[12,2],[14,2],[14,9],[22,10],[22,13],[14,12],[14,19],[17,21],[17,23],[12,21],[7,23],[7,21],[10,19],[10,12],[2,13],[2,10]]]},
 book:{label:'Libro',paths:[[[12,5],[8,3],[2,3],[2,19],[8,19],[12,21],[16,19],[22,19],[22,3],[16,3],[12,5],[12,21]]]},
 tree:{label:'Árbol',paths:[[[12,2],[5,9],[8,9],[2,16],[9,16],[9,22],[15,22],[15,16],[22,16],[16,9],[19,9],[12,2]]]},
 leaf:{label:'Naturaleza',paths:[[[3,21],[8,15],[17,6]],[[4,15],[5,8],[11,4],[22,2],[20,13],[16,19],[8,19],[4,15]]]},
 flame:{label:'Llama',paths:[[[12,2],[17,9],[21,13],[21,17],[18,21],[12,23],[6,21],[3,17],[4,12],[8,10],[8,5],[12,2]],[[12,13],[16,18],[12,21],[9,18],[12,13]]]},
 lightning:{label:'Rayo',paths:[[[13,1],[3,14],[10,14],[9,23],[21,10],[14,10],[13,1]]]},
 diamond:{label:'Diamante',paths:[[[2,8],[7,2],[17,2],[22,8],[12,23],[2,8],[22,8]],[[7,2],[12,23],[17,2]]]},
 crown:{label:'Corona',paths:[[[2,6],[7,11],[12,3],[17,11],[22,6],[19,20],[5,20],[2,6]],[[5,17],[19,17]]]},
 bow:{label:'Lazo',paths:[[[12,12],[3,4],[3,20],[12,12],[21,4],[21,20],[12,12]],[[12,12],[8,23]],[[12,12],[16,23]]]},
 gift:{label:'Regalo',paths:[[[3,9],[21,9],[21,22],[3,22],[3,9]],[[2,6],[22,6],[22,10],[2,10],[2,6]],[[12,6],[12,22]],[[12,6],[6,2],[3,3],[5,6]],[[12,6],[18,2],[21,3],[19,6]]]},
 globe:{label:'Mundo',circles:[[12,12,10]],paths:[[[2,12],[22,12]],[[12,2],[8,6],[7,12],[8,18],[12,22],[16,18],[17,12],[16,6],[12,2]]]},
 chat:{label:'Conversación',paths:[[[3,3],[21,3],[21,17],[12,17],[6,22],[6,17],[3,17],[3,3]],[[7,8],[17,8]],[[7,12],[15,12]]]},
 smile:{label:'Sonrisa',circles:[[12,12,10],[8,9,1],[16,9,1]],paths:[[[7,14],[9,17],[12,18],[15,17],[17,14]]]},
 puzzle:{label:'Puzle',paths:[[[3,3],[9,3],[9,7],[12,8],[15,7],[15,3],[21,3],[21,9],[17,9],[16,12],[17,15],[21,15],[21,21],[15,21],[15,17],[12,16],[9,17],[9,21],[3,21],[3,15],[7,15],[8,12],[7,9],[3,9],[3,3]]]},
 anchor:{label:'Ancla',circles:[[12,4,3]],paths:[[[12,7],[12,22]],[[6,12],[18,12]],[[2,15],[2,19],[7,22],[12,22],[17,22],[22,19],[22,15]],[[2,15],[6,17]],[[22,15],[18,17]]]},
 planet:{label:'Planeta',circles:[[12,12,7]],paths:[[[3,17],[1,16],[2,13],[7,8],[17,4],[22,5],[23,7],[22,10],[17,14],[8,19],[3,19],[3,17]]]},
 butterfly:{label:'Mariposa',paths:[[[12,12],[8,4],[3,3],[2,9],[7,13],[2,17],[5,22],[10,18],[12,12],[14,18],[19,22],[22,17],[17,13],[22,9],[21,3],[16,4],[12,12]],[[12,8],[9,3]],[[12,8],[15,3]]]},
 ribbon:{label:'Lazo de apoyo',paths:[[[12,3],[17,5],[18,10],[6,22],[3,19],[13,8],[12,6],[10,8],[21,19],[18,22],[6,10],[7,5],[12,3]]]},
 compass:{label:'Brújula',circles:[[12,12,10]],paths:[[[16,7],[14,14],[7,17],[10,10],[16,7]]]},
 ball:{label:'Deporte',circles:[[12,12,10]],paths:[[[2,12],[22,12]],[[12,2],[12,22]],[[5,5],[9,10],[9,14],[5,19]],[[19,5],[15,10],[15,14],[19,19]]]},
 guitar:{label:'Guitarra',paths:[[[5,21],[2,17],[3,13],[7,11],[10,13],[12,11],[11,7],[15,3],[19,3],[21,6],[10,17],[10,20],[5,21]]],circles:[[7,16,2]]},
 stars:{label:'Constelación',paths:[[[5,2],[6,6],[10,7],[6,8],[5,12],[4,8],[0,7],[4,6],[5,2]],[[17,9],[19,14],[24,16],[19,17],[17,23],[15,17],[10,16],[15,14],[17,9]]]},
 cat:{label:'Gato',paths:[[[3,13],[3,3],[10,8],[14,8],[21,3],[21,13],[19,19],[12,22],[5,19],[3,13]],[[10,16],[12,18],[14,16]],[[1,15],[6,16]],[[18,16],[23,15]]],circles:[[8,13,1],[16,13,1]]},
 dog:{label:'Perro',paths:[[[5,5],[1,8],[2,17],[5,18],[7,7],[12,5],[17,7],[19,18],[22,17],[23,8],[19,5],[17,7],[19,17],[17,21],[7,21],[5,17],[7,7]],[[9,17],[12,19],[15,17]]],circles:[[8,13,1],[16,13,1],[12,16,1.3]]},
 glasses:{label:'Lentes',circles:[[6,12,5],[18,12,5]],paths:[[[11,11],[13,11]],[[1,11],[0,7]],[[23,11],[24,7]]]},
 handshake:{label:'Amistad',paths:[[[1,8],[6,4],[10,8],[7,11],[10,14],[14,10],[22,17],[17,22],[6,16],[1,8]],[[10,8],[14,5],[23,10],[22,17]],[[11,14],[17,20]],[[8,16],[14,22]]]},
 ring:{label:'Anillo',circles:[[12,15,7]],paths:[[[8,8],[7,4],[10,1],[14,1],[17,4],[16,8],[8,8]],[[7,4],[17,4]]]},
 heart2:{label:'Dos corazones',paths:[[[9,16],[1,9],[1,5],[5,3],[9,7],[13,3],[17,5],[17,9],[9,16]],[[15,22],[8,16],[8,12],[12,10],[15,13],[18,10],[23,12],[23,16],[15,22]]]},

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
 return validateDeck({version:1,backDesign:input.backDesign,edition:clean(input.title,48)||edition.label,context,icon:Object.hasOwn(ICONS,input.icon)?input.icon:edition.icon,color:Object.hasOwn(COLORS,input.color)?input.color:edition.color,names,cards});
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
 const names=Array.isArray(deck.names)?deck.names.slice(0,12).map(n=>clean(n,30)).filter(Boolean):[];
 const backDesign=validateAppearance(deck.backDesign,names);
 return {version:1,edition,context:deck.context,icon:deck.icon,color:deck.color,names,cards,...(backDesign?{backDesign}:{})};
}
