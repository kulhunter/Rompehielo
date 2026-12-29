import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,copyFileSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {createRequire} from 'node:module';
import {generateDeck,extendDeck,validateDeck,CONTEXTS,COUNT,MAX_COUNT,priceFor} from '../deck.mjs';
import {buildPDF,PAPER,printSpec} from '../pdf.js';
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
 assert.throws(()=>validateDeck({...demo,cards:demo.cards.slice(0,53)}));assert.throws(()=>validateDeck({...demo,cards:Array(COUNT).fill(demo.cards[0])}));assert.throws(()=>priceFor(55));assert.equal(priceFor(54),9990);assert.equal(priceFor(108),14990);assert.equal(priceFor(54,true),44980);assert.equal(priceFor(108,true),49980);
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
