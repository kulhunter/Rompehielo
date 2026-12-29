import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {generateDeck,validateDeck,CONTEXTS,COUNT} from '../deck.mjs';
const bank=JSON.parse(readFileSync(new URL('../data/questions.json',import.meta.url)));
test('All 14 scenarios produce 54 unique questions with followups and a fully personalized design',()=>{
 for(const context of Object.keys(CONTEXTS)){
  for(const tone of ['suave','balanceado','profundo']){
   const d=generateDeck(bank,{edition:'pareja',context,tone,title:'Jacque y Dan',icon:'heart',color:'forest',names:'Jacque, Dan',memory:'Viaje al sur',future:'Conocer Italia'});
   assert.equal(d.edition,'Jacque y Dan');assert.equal(d.cards.length,COUNT);assert.equal(new Set(d.cards.map(c=>c.question)).size,COUNT);
   assert(d.cards.every(c=>c.question&&c.followUp));assert(d.cards.some(c=>c.question.includes('Viaje al sur')));
   assert(d.cards.some(c=>c.question.includes('Conocer Italia')));assert.deepEqual(d.names,['Jacque','Dan']);
   assert.deepEqual(d,validateDeck(d));
  }
 }
});
test('reject invalid deck and repeated cards',()=>{
 const d=generateDeck(bank,{edition:'familia',title:'Familia'});
 assert.throws(()=>validateDeck({...d,icon:'bad'}));
 assert.throws(()=>validateDeck({...d,cards:d.cards.slice(0,53)}));
 assert.throws(()=>validateDeck({...d,cards:Array(54).fill(d.cards[0])}));
});
