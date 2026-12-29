import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,copyFileSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {createRequire} from 'node:module';
import {generateDeck,extendDeck,validateDeck,CONTEXTS,COUNT,MAX_COUNT,priceFor} from '../deck.mjs';
import {buildPDF,PAPER,printSpec,sheetGeometry} from '../pdf.js';
const bank=JSON.parse(readFileSync(new URL('../data/questions.json',import.meta.url)));
const demo=JSON.parse(readFileSync(new URL('../data/demo.json',import.meta.url)));
test('all 14 contexts and 3 tones yield 54 + 54 distinct and genuinely personalized cards',()=>{
 for(const context of Object.keys(CONTEXTS))for(const tone of ['suave','balanceado','profundo']){
  const inputs={edition:'pareja',context,tone,title:'Ana y Nico',icon:'heart',color:'forest',names:'Ana, Nico',memory:'Viaje al sur',future:'Conocer Italia',hobby:'Pintar',place:'Café favorito',inside:'Nuestro chiste',occasion:'Aniversario'};
  const d=generateDeck(bank,inputs),ext=extendDeck(bank,inputs,d);
  assert.equal(d.cards.length,COUNT);assert.equal(ext.cards.length,MAX_COUNT);assert.deepEqual(ext.cards.slice(0,COUNT),d.cards);assert.equal(new Set(ext.cards.map(c=>c.question.toLowerCase())).size,MAX_COUNT);
  assert.deepEqual(ext,validateDeck(ext));for(const key of ['memory','future','hobby','place','inside','occasion']){assert(d.cards.some(c=>c.question.includes(inputs[key])));assert(ext.cards.slice(COUNT).some(c=>c.question.includes(inputs[key])))}
  assert.equal(ext.edition,'Ana y Nico');assert.equal(ext.icon,'heart');assert.equal(ext.color,'forest');
 }
 assert.throws(()=>validateDeck({...demo,cards:demo.cards.slice(0,53)}));assert.throws(()=>validateDeck({...demo,cards:Array(COUNT).fill(demo.cards[0])}));assert.throws(()=>priceFor(55));assert.equal(priceFor(54),9990);assert.equal(priceFor(108),14990);assert.equal(priceFor(54,true),29990);assert.equal(priceFor(108,true),34990);
});
test('fixed demo and paid decks have correct dimensions, pages, and complete static PDF samples',()=>{
 assert.equal(demo.edition,'Dan y Jacque');assert.deepEqual(demo.names,['Dan','Jacque']);assert.equal(validateDeck(demo).cards.length,54);
 const temp=mkdtempSync(join(tmpdir(),'rompehielo-pdf-'));
 try{const cjs=join(temp,'jspdf.cjs');copyFileSync(new URL('../vendor/jspdf.umd.min.js',import.meta.url),cjs);const {jsPDF}=createRequire(import.meta.url)(cjs);
 const extended=extendDeck(bank,{edition:'pareja',names:'Dan, Jacque'},demo);
 for(const f of Object.keys(PAPER)){
  const file=readFileSync(new URL('../muestras/dan-y-jacque-'+f+'.pdf',import.meta.url));assert.equal(file.subarray(0,5).toString(),'%PDF-');assert(file.toString('latin1').includes('/Count '+printSpec(54,f).pages));
  for(const d of [demo,extended]){const p=buildPDF(d,jsPDF,f),spec=printSpec(d.cards.length,f);assert.equal(p.getNumberOfPages(),spec.pages);assert(Math.abs(p.internal.pageSize.getWidth()-spec.size[0])<.1);assert(Math.abs(p.internal.pageSize.getHeight()-spec.size[1])<.1)}
 }
 }finally{rmSync(temp,{recursive:true,force:true})}
});

test('each participant retains their own appearance and all modes are bounded and validated',async()=>{
 const {defaultAvatar,validateAppearance,validateAvatar,avatarSVG,AVATAR_OPTIONS,PALETTES,LAYOUTS,PATTERNS,BORDERS}=await import('../avatar.mjs');
 const {backScene,backSVG}=await import('../back-art.mjs');
 const names=Array.from({length:12},(_,i)=>'Amigo '+(i+1)),avatars=names.map((_,i)=>defaultAvatar(i));
 const bs={version:1,mode:'avatars',layout:'portrait',pattern:'stars',border:'double',avatars};
 // Names and appearance must have the same length, no arbitrary rendering properties.
 assert.equal(validateAppearance(bs,names).avatars.length,12);
 assert.throws(()=>validateAppearance({...bs,avatars:avatars.slice(0,2)},names));
 assert.throws(()=>validateAppearance({...bs,avatars:[{...avatars[0],hair:'<script>'},...avatars.slice(1)]},names));
 assert.throws(()=>validateAppearance({version:1,mode:'photo',layout:'portrait',pattern:'plain',border:'double',photo:'data:image/svg+xml;base64,PHN2Zz4='},['A']));
 for(const [field,options] of Object.entries({...AVATAR_OPTIONS,...PALETTES}))for(const key of Object.keys(options)){const a=validateAvatar({...defaultAvatar(0),[field]:key});assert(avatarSVG(a).startsWith('<svg'))}
 for(const layout of Object.keys(LAYOUTS))for(const pattern of Object.keys(PATTERNS))for(const border of Object.keys(BORDERS)){
  const deck={...demo,backDesign:{...bs,layout,pattern,border},names};assert(backScene(deck).length>10);assert(backSVG(deck).includes('Edición'));
 }
 const inp={edition:'amigos',context:'amigos_antiguos',title:'La banda',names:'Ana,Nico,Tere',memory:'Una tarde',backDesign:{...bs,avatars:avatars.slice(0,3)}};
 const d=generateDeck(bank,inp),e=extendDeck(bank,inp,d);assert.deepEqual(d.backDesign,e.backDesign);assert.equal(e.backDesign.avatars.length,3);
});

test('photo design produces an embedded image and survives validation and extension',async()=>{
 const {PHOTO_TEST}=await import('./photo-fixture.mjs');
 const {backSVG}=await import('../back-art.mjs');
 const deck=validateDeck({...demo,backDesign:{version:1,mode:'photo',layout:'portrait',pattern:'plain',border:'double',photo:PHOTO_TEST}});
 assert.equal(deck.backDesign.photo,PHOTO_TEST);assert(backSVG(deck).includes(PHOTO_TEST));
 assert.equal(extendDeck(bank,{edition:'pareja',names:'Dan, Jacque'},deck).backDesign.photo,PHOTO_TEST);
 const temp=mkdtempSync(join(tmpdir(),'rompehielo-photo-'));
 try{const cjs=join(temp,'jspdf.cjs');copyFileSync(new URL('../vendor/jspdf.umd.min.js',import.meta.url),cjs);const {jsPDF}=createRequire(import.meta.url)(cjs);
 const pdf=buildPDF(deck,jsPDF,'a4');assert.equal(pdf.getNumberOfPages(),12);assert(pdf.output().includes('/Subtype /Image'));
 }finally{rmSync(temp,{recursive:true,force:true})}
});

test('web print preview and PDF share sheet geometry, mirrored slots and crop marks',()=>{
 for(const n of [54,108])for(const f of Object.keys(PAPER)){
  const spec=printSpec(n,f);
  for(let i=0;i<spec.sheets;i++){
   const a=sheetGeometry(n,f,i,false),b=sheetGeometry(n,f,i,true);
   assert.equal(a.slots.length,b.slots.length);assert.deepEqual(a.marks,b.marks);
   a.slots.forEach((slot,j)=>{const mirror=b.slots[j];assert.equal(slot.index,mirror.index);assert.equal(slot.y,mirror.y);assert(Math.abs(slot.x+mirror.x+slot.w-spec.size[0])<.001)})
  }
 }
});
