// Original, deterministic layered cartoon portraits. No remote assets, image AI,
// user-authored SVG, or network requests. The same scene is rendered to SVG and PDF.
export const PALETTES={
 skin:{Porcelana:'#F7D8C4',Clara:'#F2BD98',Durazno:'#ECAA80',Trigueña:'#C98A60',Oliva:'#B77B51',Marrón:'#996047',Ébano:'#684438',Profunda:'#4A302B'},
 hairColor:{Negro:'#242330',Castaño:'#593A30',Chocolate:'#82523C',Rubio:'#E8B755',Cobrizo:'#AD5037',Gris:'#9BA4AA',Blanco:'#E9E4DB',Rosa:'#D76C9E',Azul:'#4274A7',Violeta:'#7965AD',Verde:'#397F72'},
 eyeColor:{Café:'#5A3C30',Miel:'#A66D31',Negro:'#252A34',Azul:'#4983A0',Verde:'#5B8460',Gris:'#87939A',Avellana:'#94914F'},
 clothingColor:{Crema:'#F3E2C5',Negro:'#343746',Rojo:'#CE5651',Rosa:'#DA8CA7',Azul:'#496FA4',Verde:'#4C927E',Violeta:'#8A76B3',Amarillo:'#EBC16A',Blanco:'#EEECE8',Naranja:'#DA8A4F',Terracota:'#AA514B'},
 accessoryColor:{Dorado:'#E5B94E',Negro:'#33313D',Plata:'#C5CED6',Rojo:'#CD5654',Rosa:'#D987A8',Azul:'#4B7BA2',Verde:'#559580',Crema:'#F4E5CE',Violeta:'#9878B7'}
};
export const AVATAR_OPTIONS={
 face:{round:'Redonda',oval:'Ovalada',square:'Cuadrada',heart:'Corazón',long:'Alargada'},
 hair:{side:'Corto de lado',crop:'Corto texturizado',curly:'Rulos',afro:'Afro',waves:'Ondas largas',long:'Liso largo',bob:'Melena',bun:'Moño alto',ponytail:'Cola de caballo',braid:'Trenza',fringe:'Flequillo',spike:'Puntas',shaved:'Rapado',bald:'Sin cabello'},
 eyes:{round:'Redondos',almond:'Almendrados',happy:'Sonrientes',wink:'Guiño',sleepy:'Relajados',wide:'Grandes'},
 mouth:{smile:'Sonrisa',grin:'Sonrisa con dientes',laugh:'Risa abierta',neutral:'Seria',kiss:'Beso',lips:'Labios pintados'},
 nose:{small:'Pequeña',round:'Redondeada',straight:'Recta',wide:'Ancha'},
 facialHair:{none:'Sin barba',stubble:'Barba corta',beard:'Barba completa',mustache:'Bigote',goatee:'Candado'},
 extras:{none:'Sin detalle',freckles:'Pecas',blush:'Rubor',piercing:'Piercing',beauty:'Lunar'},
 glasses:{none:'Sin lentes',round:'Redondos',square:'Rectangulares',sun:'De sol',heart:'Corazón'},
 clothing:{tee:'Polera',hoodie:'Polerón',sweater:'Chaleco',jacket:'Chaqueta',suit:'Traje',dress:'Blusa',sport:'Camiseta deportiva',overalls:'Overol',turtleneck:'Cuello alto'},
 headwear:{none:'Sin accesorio',cap:'Gorra',beanie:'Gorro',crown:'Corona',flower:'Flor',headband:'Cintillo',headphones:'Audífonos',cowboy:'Sombrero',bow:'Lazo'},
 gesture:{none:'Manos abajo',wave:'Saludando',peace:'Paz',heart:'Corazón',coffee:'Café',flower:'Flor',book:'Libro',guitar:'Guitarra',camera:'Cámara'}
};
export const AVATAR_GROUPS=[
 {id:'face',label:'Rostro',fields:['face','skin','eyes','eyeColor','nose','mouth','facialHair','extras']},
 {id:'hair',label:'Cabello',fields:['hair','hairColor','headwear','accessoryColor']},
 {id:'clothes',label:'Ropa',fields:['clothing','clothingColor','gesture']},
 {id:'accessories',label:'Accesorios',fields:['glasses','headwear','accessoryColor','extras']}
];
export const FIELD_LABELS={face:'Forma del rostro',skin:'Tono de piel',eyes:'Forma de ojos',eyeColor:'Color de ojos',nose:'Nariz',mouth:'Boca y expresión',facialHair:'Barba / bigote',extras:'Detalle facial',hair:'Peinado',hairColor:'Color del pelo',headwear:'Gorros y accesorios',accessoryColor:'Color del accesorio',clothing:'Ropa',clothingColor:'Color de ropa',gesture:'Manos / elemento',glasses:'Lentes'};
export const DEFAULT={face:'round',skin:'Durazno',hair:'side',hairColor:'Castaño',eyes:'round',eyeColor:'Café',nose:'small',mouth:'smile',facialHair:'none',extras:'none',glasses:'none',clothing:'tee',clothingColor:'Azul',headwear:'none',accessoryColor:'Dorado',gesture:'none'};
const fieldOptions={...AVATAR_OPTIONS,...PALETTES};
export function validateAvatar(v){if(!v||typeof v!=='object'||Array.isArray(v))throw Error('Personaje inválido.');const out={};for(const [k,options] of Object.entries(fieldOptions)){if(typeof v[k]!=='string'||!Object.hasOwn(options,v[k]))throw Error('Opción de personaje inválida: '+FIELD_LABELS[k]);out[k]=v[k]}return out}
export function defaultAvatar(i=0){const skins=Object.keys(PALETTES.skin),colors=Object.keys(PALETTES.clothingColor);return validateAvatar({...DEFAULT,skin:skins[(i+2)%skins.length],hair:['side','waves','curly','bob','afro','bun','crop','long','fringe','ponytail','braid','spike'][i%12],hairColor:['Castaño','Negro','Rubio','Chocolate','Cobrizo'][i%5],clothingColor:colors[(i+4)%colors.length]});}
export function randomAvatar(){const o={};for(const [k,v] of Object.entries(fieldOptions)){const keys=Object.keys(v);o[k]=keys[Math.floor(Math.random()*keys.length)]}return validateAvatar(o)}
export const LAYOUTS={classic:'Clásico',portrait:'Protagonistas',badge:'Sello'};
export const PATTERNS={plain:'Liso',dots:'Puntos',lines:'Rayas',stars:'Estrellas',grid:'Cuadrícula',hearts:'Corazones'};
export const BORDERS={double:'Doble',single:'Simple',none:'Sin marco'};
export const MODES={icon:'Símbolo',avatars:'Personajes',photo:'Mi foto'};
export const MAX_PHOTO_CHARS=210000;
const hexOk=c=>typeof c==='string'&&/^#[a-fA-F0-9]{6}$/.test(c);
export function validatePhoto(data){
 if(typeof data!=='string'||data.length>MAX_PHOTO_CHARS||!/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(data))throw Error('La fotografía debe ser un JPEG válido y optimizado.');
 let b;try{b=atob(data.split(',')[1])}catch{throw Error('Fotografía inválida.')}
 const at=i=>b.charCodeAt(i);if(b.length<10||at(0)!==255||at(1)!==216||at(b.length-2)!==255||at(b.length-1)!==217)throw Error('Fotografía inválida.');
 let i=2,dim=null;
 while(i+4<b.length){if(at(i)!==255)break;while(at(i)===255)i++;const mark=at(i++);if(mark===0xda||mark===0xd9)break;if(mark===0x01||mark>=0xd0&&mark<=0xd7)continue;const len=at(i)*256+at(i+1);if(len<2||i+len>b.length)break;if([0xc0,0xc1,0xc2].includes(mark)&&len>=8){dim=[at(i+5)*256+at(i+6),at(i+3)*256+at(i+4)];break}i+=len}
 if(!dim||dim[0]!==dim[1]||dim[0]<200||dim[0]>1024)throw Error('La fotografía debe ser cuadrada y tener entre 200 y 1024 píxeles.');
 return data;
}
export function validateAppearance(v,names=[]){
 if(v===undefined)return undefined; if(!v||typeof v!=='object'||Array.isArray(v)||v.version!==1||!Object.hasOwn(MODES,v.mode)||!Object.hasOwn(LAYOUTS,v.layout)||!Object.hasOwn(PATTERNS,v.pattern)||!Object.hasOwn(BORDERS,v.border))throw Error('Diseño de retiro inválido.');
 const out={version:1,mode:v.mode,layout:v.layout,pattern:v.pattern,border:v.border};
 if(v.mode==='avatars'){if(!Array.isArray(v.avatars)||v.avatars.length!==names.length||!names.length||names.length>12)throw Error('Crea un personaje por cada nombre (máximo 12).');out.avatars=v.avatars.map(validateAvatar)}
 if(v.mode==='photo')out.photo=validatePhoto(v.photo);
 return out;
}
// Scene geometry: primitives with solid colors, native paths, and strokes.
export const P=(d,f='none',s='none',w=1.6)=>({kind:'path',d,f,s,w});
export const E=(x,y,rx,ry,f,s='none',w=1.6)=>({kind:'ellipse',x,y,rx,ry,f,s,w});
export const R=(x,y,w,h,r,f,s='none',sw=1.6)=>({kind:'rect',x,y,w,h,r,f,s,sw});
export const M=(x,y)=>['M',x,y],L=(x,y)=>['L',x,y],C=(...x)=>['C',...x],Z=()=>['Z'];
const outline='#3A303A';
const blend=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');
const shadow=c=>blend(c,'#51373F',.21),light=c=>blend(c,'#FFFFFF',.2);
function avatarScene(raw){
 const a=validateAvatar(raw),skin=PALETTES.skin[a.skin],hair=PALETTES.hairColor[a.hairColor],eye=PALETTES.eyeColor[a.eyeColor],cloth=PALETTES.clothingColor[a.clothingColor],acc=PALETTES.accessoryColor[a.accessoryColor],p=[],f=(d,c,st=outline,w=1.5)=>p.push(P(d,c,st,w)),ell=(x,y,rx,ry,c,s=outline,w=1.3)=>p.push(E(x,y,rx,ry,c,s,w));
 const line=(d,color=outline,w=1.5)=>f(d,'none',color,w);
 // Hair behind the body and head.
 if(['waves','long','braid','ponytail'].includes(a.hair)){
  if(a.hair==='ponytail')f([M(68,22),C(91,15,96,37,84,47),C(96,60,86,77,72,81),L(65,50),Z()],hair);
  else f([M(26,24),C(9,31,17,60,12,77),C(10,94,30,97,43,82),L(58,81),C(69,96,92,95,88,77),C(85,57,90,30,71,21),Z()],hair);
  if(a.hair==='waves')for(let i=0;i<3;i++)line([M(21+i*4,57),C(14+i*4,68,25+i*4,76,19+i*4,89)],light(hair),1.1)
 }
 if(a.hair==='afro')for(const [x,y,r] of [[27,32,18],[39,19,20],[59,18,20],[75,32,18],[22,48,13],[78,48,13]])ell(x,y,r,r,hair,outline,1.2);
 if(a.hair==='bun')ell(51,12,14,12,hair);
 // Clothing and arms.
 f([M(35,80),C(18,82,9,96,8,115),L(92,115),C(91,96,82,82,65,80),Z()],cloth);
 line([M(25,92),L(22,115),M(75,92),L(78,115)],shadow(cloth),2);
 f([M(41,70),L(41,84),C(43,91,57,91,59,84),L(59,70),Z()],skin);
 if(a.clothing==='hoodie'){f([M(31,81),L(38,77),L(50,91),L(62,77),L(69,81),L(66,96),L(50,91),L(34,96),Z()],shadow(cloth));line([M(44,94),L(42,106),M(56,94),L(58,106)],'#F8F1E4',1.5)}
 else if(a.clothing==='jacket'||a.clothing==='suit'){f([M(38,82),L(50,98),L(62,82),L(61,115),L(39,115),Z()],'#F4EDE3');f([M(34,83),L(22,93),L(40,97),L(35,102),L(48,115),L(42,88),Z()],shadow(cloth));f([M(66,83),L(78,93),L(60,97),L(65,102),L(52,115),L(58,88),Z()],shadow(cloth));if(a.clothing==='suit')f([M(47,93),L(53,93),L(52,99),L(55,109),L(50,114),L(45,109),L(48,99),Z()],acc);}
 else if(a.clothing==='overalls'){f([M(25,83),L(34,84),L(39,101),L(61,101),L(66,84),L(75,83),L(69,115),L(31,115),Z()],shadow(cloth));ell(38,101,2,2,acc);ell(62,101,2,2,acc)}
 else if(a.clothing==='sport'){f([M(36,82),L(42,90),L(50,95),L(58,90),L(64,82),L(61,91),L(50,101),L(39,91),Z()],'#FAF3E7','none');line([M(20,90),L(26,108),M(80,90),L(74,108)],'#FAF3E7',3)}
 else if(a.clothing==='dress'){f([M(35,84),C(45,100,55,100,65,84),L(67,93),C(56,103,44,103,33,93),Z()],light(cloth),'none');ell(50,100,2,2,acc)}
 else if(a.clothing==='sweater'){line([M(37,82),C(40,96,60,96,63,82)],shadow(cloth),4);for(let y=100;y<=110;y+=5)line([M(32,y),L(68,y)],light(cloth),1.2)}
 else if(a.clothing==='turtleneck'){f([M(39,79),L(61,79),L(63,91),L(37,91),Z()],cloth);line([M(40,84),L(60,84),M(40,88),L(60,88)],shadow(cloth),1)}
 else line([M(38,81),C(39,94,61,94,62,81)],shadow(cloth),2.4);
 // Ears, head, subtle shadow.
 ell(24,52,7,10,skin);ell(76,52,7,10,skin);ell(23,52,2.4,4,shadow(skin),'none');ell(77,52,2.4,4,shadow(skin),'none');
 const faces={
 round:[M(25,37),C(25,17,75,17,75,37),L(76,58),C(74,76,62,83,50,83),C(38,83,26,76,24,58),Z()],
 oval:[M(28,35),C(28,14,72,14,72,35),C(78,59,68,84,50,84),C(32,84,22,59,28,35),Z()],
 square:[M(25,36),C(24,24,76,24,75,36),L(75,66),C(72,75,61,80,50,80),C(39,80,28,75,25,66),Z()],
 heart:[M(24,37),C(24,20,76,20,76,37),L(73,61),C(70,73,60,76,50,85),C(40,76,30,73,27,61),Z()],
 long:[M(29,33),C(29,16,71,16,71,33),L(73,63),C(71,79,61,86,50,86),C(39,86,29,79,27,63),Z()]
 };
 f(faces[a.face],skin,outline,1.7);line([M(28,59),C(31,72,39,78,47,79)],shadow(skin),1);
 // Hair in front, each silhouette deliberately distinct.
 if(a.hair==='side')f([M(25,48),C(13,29,28,13,48,16),C(63,8,84,24,77,46),L(69,33),C(58,40,42,37,33,30),L(30,48),Z()],hair);
 if(a.hair==='crop')f([M(25,44),L(22,29),L(29,23),L(33,18),L(42,21),L(48,15),L(56,20),L(64,17),L(69,23),L(77,27),L(78,45),L(68,34),C(54,29,45,35,32,33),Z()],hair);
 if(a.hair==='curly'){for(const [x,y,r] of [[28,31,11],[35,23,12],[47,21,13],[58,22,12],[69,29,12],[75,39,8]])ell(x,y,r,r,hair,outline,1.15);}
 if(a.hair==='afro'){for(const [x,y,r] of [[26,29,13],[38,22,13],[52,20,14],[66,23,13],[76,33,11]])ell(x,y,r,r,hair,outline,1.1)}
 if(['waves','long','braid'].includes(a.hair)){f([M(23,62),C(12,39,20,18,37,15),C(62,2,86,19,80,58),L(72,45),C(70,33,59,24,50,24),C(40,36,28,32,28,52),L(30,73),L(23,71),Z()],hair);if(a.hair==='braid'){for(let i=0;i<7;i++)ell(76+(i%2)*3,51+i*7,6,6,hair,outline,1.1);ell(78,99,4,2,acc)}}
 if(a.hair==='bob')f([M(24,71),C(13,50,15,21,36,16),C(59,6,86,21,83,52),L(80,72),L(69,68),L(72,43),C(55,41,47,28,44,24),C(41,39,30,45,28,51),L(32,70),Z()],hair);
 if(['bun','ponytail'].includes(a.hair))f([M(24,47),C(18,28,27,17,45,16),C(73,11,83,26,77,47),L(71,37),C(60,30,54,26,50,21),C(42,37,30,35,29,47),Z()],hair);
 if(a.hair==='fringe')f([M(24,46),C(18,17,36,13,50,16),C(74,14,83,29,76,46),L(70,38),L(63,44),L(53,37),L(43,44),L(35,38),L(29,47),Z()],hair);
 if(a.hair==='spike')f([M(24,47),L(21,26),L(30,28),L(30,12),L(42,22),L(50,8),L(57,22),L(70,13),L(72,28),L(83,25),L(76,47),L(66,35),L(34,35),Z()],hair);
 if(a.hair==='shaved')f([M(25,40),C(24,19,75,19,75,40),C(63,30,37,30,25,40),Z()],blend(hair,skin,.55),'none');
 if(!['bald','shaved','curly','afro','spike'].includes(a.hair))line([M(34,25),C(45,15,63,20,69,28)],light(hair),1.25);
 // Eyebrows and eyes.
 line([M(33,45),C(37,42,41,42,44,44),M(56,44),C(59,42,63,42,67,45)],hair,1.8);
 for(const x of [38,62]){
  if(a.eyes==='happy'||a.eyes==='wink'&&x===62){line([M(x-5,51),C(x-2,46,x+2,46,x+5,51)],outline,2.1);continue}
  if(a.eyes==='almond'||a.eyes==='sleepy'){f([M(x-6,51),C(x-3,47,x+3,47,x+6,51),C(x+2,55,x-2,55,x-6,51),Z()],'#FFF9F0',outline,1);ell(x,51,2.4,2.7,eye,outline,.7);if(a.eyes==='sleepy')line([M(x-6,50),L(x+6,50)],outline,1.6);}
  else{const ry=a.eyes==='wide'?5.6:4.1;ell(x,51,4.8,ry,'#FFF9F0',outline,1);ell(x,51,2.5,ry-1.1,eye,outline,.7)}
  ell(x+.7,49.7,1.1,1.1,'#FFFFFF','none');
 }
 if(a.nose==='wide')line([M(45,58),C(42,61,58,61,55,58)],shadow(skin),1.5);
 else if(a.nose==='straight')line([M(50,51),L(47,59),L(53,59)],shadow(skin),1.5);
 else if(a.nose==='round')ell(50,59,3.2,2.1,shadow(skin),'none');
 else line([M(49,55),L(47,59),L(51,60)],shadow(skin),1.3);
 if(a.extras==='freckles')for(const x of [31,34,37,63,66,69])ell(x,60+(x%2),.7,.7,shadow(skin),'none');
 if(a.extras==='blush'){ell(32,61,5,2.6,blend(skin,'#BD5967',.42),'none');ell(68,61,5,2.6,blend(skin,'#BD5967',.42),'none')}
 if(a.extras==='beauty')ell(65,65,.9,.9,outline,'none');
 if(a.extras==='piercing'){ell(23,60,2.4,2.4,'none',acc,1.4);ell(77,60,2.4,2.4,'none',acc,1.4)}
 if(a.facialHair==='stubble'||a.facialHair==='beard'){const c=a.facialHair==='beard'?hair:blend(skin,hair,.43);f([M(26,61),C(31,66,37,67,43,68),L(57,68),C(63,67,69,66,74,61),C(73,77,61,85,50,85),C(39,85,27,77,26,61),Z()],c,'none');}
 if(a.facialHair==='goatee')f([M(43,72),L(57,72),C(56,83,44,83,43,72),Z()],hair,'none');
 if(a.facialHair==='mustache'||a.facialHair==='beard')f([M(38,65),C(43,59,47,62,50,64),C(53,62,57,59,62,65),C(57,68,53,66,50,65),C(47,66,43,68,38,65),Z()],hair,'none');
 if(a.mouth==='smile')line([M(42,68),C(47,74,53,74,58,68)],outline,1.8);
 if(a.mouth==='grin'||a.mouth==='laugh'){f([M(40,66),C(46,69,54,69,60,66),C(59,77,41,77,40,66),Z()],'#643D43',outline,1.2);if(a.mouth==='grin')f([M(42,67),C(47,69,53,69,58,67),L(57,70),L(43,70),Z()],'#FFF5EB','none');else ell(50,73,4,1.8,'#D88B8B','none')}
 if(a.mouth==='neutral')line([M(44,69),L(56,69)],outline,1.8);
 if(a.mouth==='kiss')f([M(45,69),C(45,65,50,65,50,68),C(50,65,55,65,55,69),C(55,73,45,73,45,69),Z()],'#BD606D',outline,.8);
 if(a.mouth==='lips')f([M(40,69),C(45,66,47,66,50,67),C(53,66,55,66,60,69),C(53,74,47,74,40,69),Z()],'#BB556C',outline,.8);
 // Eyewear, hats and head accessories.
 if(a.glasses!=='none'){const g=a.glasses==='sun'?'#313543':'none',s=a.glasses==='sun'?outline:acc;for(const x of [38,62]){if(a.glasses==='round'||a.glasses==='sun')ell(x,51,10,8.5,g,s,2.2);else if(a.glasses==='square')p.push(R(x-10,43,20,16,3,g,s,2.2));else f([M(x,58),C(x-16,49,x-8,40,x,47),C(x+8,40,x+16,49,x,58),Z()],g,s,2)}line([M(48,50),C(49,48,51,48,52,50),M(28,50),L(23,48),M(72,50),L(77,48)],s,1.8)}
 if(a.headwear==='cap'){f([M(23,32),C(18,9,65,5,76,25),L(77,34),Z()],acc);f([M(24,32),C(42,27,70,27,88,34),C(84,40,55,38,24,34),Z()],shadow(acc));}
 if(a.headwear==='beanie'){f([M(22,33),C(19,5,82,5,78,33),Z()],acc);p.push(R(21,29,58,11,4,shadow(acc),outline,1.5));for(let x=28;x<76;x+=7)line([M(x,31),L(x,38)],light(acc),1);ell(50,10,6,5,acc)}
 if(a.headwear==='crown'){f([M(28,28),L(22,10),L(39,19),L(50,5),L(61,19),L(78,10),L(72,28),Z()],acc);p.push(R(28,25,44,7,2,shadow(acc),outline,1.2));for(const x of [34,50,66])ell(x,28,2,2,'#FBDF9B','none')}
 if(a.headwear==='flower'){for(const [dx,dy] of [[0,-6],[5,-2],[3,5],[-3,5],[-5,-2]])ell(73+dx,25+dy,4,4,acc,outline,.7);ell(73,25,3,3,'#F4D780',outline,.6)}
 if(a.headwear==='headband')line([M(24,39),C(26,20,74,20,76,39)],acc,4.5);
 if(a.headwear==='headphones'){line([M(19,48),C(13,1,87,1,81,48)],outline,5);line([M(19,42),C(21,10,79,10,81,42)],acc,3);p.push(R(15,40,12,26,5,acc,outline,1.6),R(73,40,12,26,5,acc,outline,1.6))}
 if(a.headwear==='cowboy'){f([M(24,24),L(28,9),C(32,8,40,10,50,16),C(60,10,68,8,72,9),L(76,24),Z()],acc);f([M(7,24),C(20,31,80,31,93,24),C(92,36,8,36,7,24),Z()],shadow(acc));}
 if(a.headwear==='bow'){f([M(50,25),L(33,12),C(27,18,29,28,33,32),L(50,27),L(67,32),C(71,28,73,18,67,12),Z()],acc);ell(50,25,4,5,light(acc))}
 // Hand poses and themed props, layered in front of clothes.
 const hand=(x,y)=>ell(x,y,6,7,skin,outline,1.1);
 if(a.gesture==='wave'||a.gesture==='peace'){f([M(80,103),L(89,87),L(96,91),L(89,111),Z()],cloth);hand(92,82);for(let j=0;j<(a.gesture==='peace'?2:4);j++){const xx=86+j*3.4;line([M(xx,82),L(xx-1,73+(j%2)*2)],outline,3.4);line([M(xx,82),L(xx-1,73+(j%2)*2)],skin,2.1)}}
 if(a.gesture==='heart'){hand(34,102);hand(66,102);f([M(50,114),C(21,96,40,82,50,96),C(60,82,79,96,50,114),Z()],'#D96872',outline,1.3);}
 if(a.gesture==='coffee'){hand(76,103);p.push(R(59,88,17,21,3,'#F3E5D0',outline,1.4));ell(78,96,5,6,'none',outline,1.3);p.push(R(57,87,20,4,1,'#755449',outline,1));line([M(65,84),C(60,80,69,77,65,73)],'#DCC6B0',1.4)}
 if(a.gesture==='flower'){hand(68,104);line([M(68,104),L(78,83)],'#4D7D57',2);for(const [dx,dy] of [[0,-5],[5,-1],[3,4],[-3,4],[-5,-1]])ell(78+dx,83+dy,4,4,acc,outline,.7);ell(78,83,2.7,2.7,'#F5CC69')}
 if(a.gesture==='book'){hand(29,102);hand(71,102);f([M(25,95),L(48,100),L(50,114),L(25,109),Z()],acc);f([M(75,95),L(52,100),L(50,114),L(75,109),Z()],light(acc));line([M(50,101),L(50,113)],outline,1.1)}
 if(a.gesture==='guitar'){ell(37,103,15,11,acc);ell(37,103,4,4,outline,'none');f([M(42,100),L(83,80),L(86,85),L(44,105),Z()],shadow(acc));hand(60,93);hand(35,104)}
 if(a.gesture==='camera'){hand(30,101);hand(70,101);p.push(R(32,90,36,22,4,'#3B3B47',outline,1.4),R(39,86,12,5,1,'#545563',outline,1));ell(50,101,9,9,'#777E91',outline,1.4);ell(50,101,5,5,'#323847',outline,1);ell(63,94,2,2,'#EEE1BB','none')}
 return p;
}
export function transformScene(scene,x,y,scale){return scene.map(s=>{if(s.kind==='path')return {...s,d:s.d.map(([op,...v])=>[op,...v.map((n,i)=>n*scale+(i%2?y:x))]),w:s.w*scale};if(s.kind==='ellipse')return {...s,x:x+s.x*scale,y:y+s.y*scale,rx:s.rx*scale,ry:s.ry*scale,w:s.w*scale};if(s.kind==='rect')return {...s,x:x+s.x*scale,y:y+s.y*scale,w:s.w*scale,h:s.h*scale,r:s.r*scale,sw:s.sw*scale};return s})}
export function avatarsScene(avatars,x,y,w,h){
 const n=avatars.length,cols=n===1?1:n===2?2:n<=4?2:n<=6?3:4,rows=Math.ceil(n/cols),out=[];
 const cw=w/cols,ch=h/rows,sc=Math.min(cw/100,ch/120)*.98;
 for(let i=0;i<n;i++){const row=Math.floor(i/cols),col=i%cols,remain=Math.min(cols,n-row*cols),offset=(w-remain*cw)/2;
  out.push(...transformScene(avatarScene(avatars[i]),x+offset+col*cw+(cw-100*sc)/2,y+row*ch+(ch-120*sc)/2,sc));}
 return out;
}
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const n=v=>Number(v.toFixed(4));
function svgShape(s){
 const f=hexOk(s.f)?s.f:'none',st=hexOk(s.s)?s.s:'none',stroke=' fill="'+f+'" stroke="'+st+'" stroke-width="'+n(s.kind==='rect'?s.sw:s.w||0)+'" stroke-linejoin="round" stroke-linecap="round"';
 if(s.kind==='path')return '<path d="'+s.d.map(([op,...v])=>op+' '+v.map(n).join(' ')).join(' ')+'"'+stroke+'/>';
 if(s.kind==='ellipse')return '<ellipse cx="'+n(s.x)+'" cy="'+n(s.y)+'" rx="'+n(s.rx)+'" ry="'+n(s.ry)+'"'+stroke+'/>';
 if(s.kind==='rect')return '<rect x="'+n(s.x)+'" y="'+n(s.y)+'" width="'+n(s.w)+'" height="'+n(s.h)+'" rx="'+n(s.r)+'"'+stroke+'/>';
 if(s.kind==='image')return '<image x="'+n(s.x)+'" y="'+n(s.y)+'" width="'+n(s.w)+'" height="'+n(s.h)+'" href="'+esc(s.data)+'" preserveAspectRatio="xMidYMid meet"/>';
 if(s.kind==='text')return '<text x="'+n(s.x)+'" y="'+n(s.y)+'" text-anchor="middle" font-family="'+(s.family==='serif'?'Georgia,serif':'Arial,Helvetica,sans-serif')+'" font-style="'+(s.italic?'italic':'normal')+'" font-weight="'+(s.bold?'800':'400')+'" font-size="'+n(s.size)+'" fill="'+f+'">'+esc(s.text)+'</text>';
 return '';
}
export function sceneSVG(scene,w,h){return '<svg viewBox="0 0 '+w+' '+h+'" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">'+scene.map(svgShape).join('')+'</svg>'}
export function avatarSVG(avatar){return sceneSVG(avatarScene(avatar),100,120)}
export function drawScenePDF(doc,scene,x=0,y=0){
 const rgb=c=>c.slice(1).match(/.{2}/g).map(v=>parseInt(v,16));
 for(const s of scene){
  if(s.kind==='image'){doc.addImage(s.data,'JPEG',x+s.x,y+s.y,s.w,s.h,'rompehielo-retro-photo','FAST');continue;}
  if(s.kind==='text'){doc.setFont(s.family==='serif'?'times':'helvetica',s.italic?'italic':s.bold?'bold':'normal');doc.setFontSize(s.size*72/25.4);doc.setTextColor(...rgb(s.f));doc.text(s.text.replace(/[^\x20-\xff]/g,'?'),x+s.x,y+s.y,{align:'center'});continue}
  const filled=hexOk(s.f),stroked=hexOk(s.s);if(!filled&&!stroked)continue;
  if(filled)doc.setFillColor(...rgb(s.f));if(stroked){doc.setDrawColor(...rgb(s.s));doc.setLineWidth(s.kind==='rect'?s.sw:s.w);doc.setLineCap('round');doc.setLineJoin('round')}
  const style=filled?(stroked?'FD':'F'):'S';
  if(s.kind==='rect')s.r?doc.roundedRect(x+s.x,y+s.y,s.w,s.h,s.r,s.r,style):doc.rect(x+s.x,y+s.y,s.w,s.h,style);
  else if(s.kind==='ellipse')doc.ellipse(x+s.x,y+s.y,s.rx,s.ry,style);
  else if(s.kind==='path'){doc.path(s.d.map(([op,...v])=>({op:op==='Z'?'h':op.toLowerCase(),c:v.map((val,i)=>val+(i%2?y:x))})));if(style==='FD')doc.fillStroke();else if(style==='F')doc.fill();else doc.stroke();}
 }
}
