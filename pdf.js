import {COLORS,ICONS,COUNT,validateDeck} from './deck.mjs';
const W=63,H=88,X=10.5,Y=16.5;
const rgb=hex=>hex.slice(1).match(/.{2}/g).map(x=>parseInt(x,16));
// Text uses PDF's built-in Latin fonts; normalize common typographic punctuation.
function latin(s){return String(s).replace(/[\u2018\u2019]/g,"'").replace(/[\u201c\u201d]/g,'"').replace(/[\u2013\u2014]/g,'-').replace(/\u2026/g,'...').replace(/[^\x20-\xff]/g,'?')}
function stroke(doc,hex){doc.setDrawColor(...rgb(hex))}
function fill(doc,hex){doc.setFillColor(...rgb(hex))}
function font(doc,face,style,size,hex){doc.setFont(face,style);doc.setFontSize(size);doc.setTextColor(...rgb(hex))}
function wrap(doc,text,width,maxHeight,start,face,style,hex){
 let size=start,lines;
 // End only after fitting both dimensions, including exceptionally long words.
 do{font(doc,face,style,size,hex);lines=doc.splitTextToSize(latin(text),width);if(lines.length*size*.35278*1.18<=maxHeight||size<=5.5)break;size-=.25}while(true);
 return {lines,size,lineH:size*.35278*1.18};
}
function centerText(doc,text,x,y,width,height,start,face,style,hex){
 const t=wrap(doc,text,width,height,start,face,style,hex);
 // y is the centre of the allocated box; jsPDF draws on baseline.
 let bas=y-(t.lines.length-1)*t.lineH/2+t.size*.35278*.30;
 t.lines.forEach((line,i)=>doc.text(line,x,bas+i*t.lineH,{align:'center'}));
}
function icon(doc,key,x,y,size,hex){
 const i=ICONS[key];stroke(doc,hex);doc.setLineWidth(.55);doc.setLineCap('round');doc.setLineJoin('round');
 for(const p of i.paths){for(let j=1;j<p.length;j++)doc.line(x+p[j-1][0]*size/24,y+p[j-1][1]*size/24,x+p[j][0]*size/24,y+p[j][1]*size/24)}
 for(const [cx,cy,r] of i.circles||[])doc.circle(x+cx*size/24,y+cy*size/24,r*size/24,'S');
}
function frame(doc,x,y,background,ink){
 fill(doc,background);doc.rect(x,y,W,H,'F');
 stroke(doc,ink);doc.setLineWidth(.22);doc.roundedRect(x+3,y+3,W-6,H-6,2.5,2.5,'S');
}
function front(doc,deck,c,index,x,y){
 const ink=COLORS[deck.color].ink;
 frame(doc,x,y,'#FBF4E8',ink);
 font(doc,'helvetica','bold',7,ink);
 doc.text(latin(c.category.toUpperCase()),x+5.5,y+9,{maxWidth:33});
 doc.text(c.level.toUpperCase(),x+57.5,y+9,{align:'right'});
 centerText(doc,c.question,x+W/2,y+33,51,37,14,'times','bold','#263342');
 stroke(doc,'#C8BBA8');doc.setLineWidth(.2);doc.line(x+9,y+55,x+54,y+55);
 font(doc,'helvetica','bold',6.5,ink);doc.text('TIRA DEL HILO',x+W/2,y+60,{align:'center'});
 centerText(doc,c.followUp,x+W/2,y+69.2,51,14,9.5,'times','normal','#263342');
 font(doc,'helvetica','bold',6.3,ink);doc.text(String(index+1).padStart(2,'0')+' / '+COUNT,x+W/2,y+82,{align:'center'});
}
function back(doc,deck,x,y){
 const c=COLORS[deck.color].hex;
 frame(doc,x,y,c,'#F9F0DF');
 stroke(doc,'#F9F0DF');doc.setLineWidth(.18);doc.roundedRect(x+4.4,y+4.4,W-8.8,H-8.8,2,2,'S');
 icon(doc,deck.icon,x+W/2-8,y+11,16,'#FFF3DD');
 font(doc,'helvetica','bold',25,'#FFF3DD');doc.text('ROMPE',x+W/2,y+41,{align:'center'});doc.text('HIELO',x+W/2,y+51,{align:'center'});
 stroke(doc,'#FFF3DD');doc.setLineWidth(.18);doc.line(x+18,y+57,x+45,y+57);
 centerText(doc,'Edición '+deck.edition,x+W/2,y+68.5,49,17,12,'times','italic','#FFF3DD');
}
function crop(doc){
 stroke(doc,'#575757');doc.setLineWidth(.16);
 for(let i=0;i<=3;i++){let x=X+i*W;doc.line(x,Y-5,x,Y-1);doc.line(x,Y+3*H+1,x,Y+3*H+5)}
 for(let i=0;i<=3;i++){let y=Y+i*H;doc.line(X-5,y,X-1,y);doc.line(X+3*W+1,y,X+3*W+5,y)}
}
export function buildPDF(raw,jsPDF){
 const deck=validateDeck(raw);
 const doc=new jsPDF({orientation:'portrait',unit:'mm',format:'a4',compress:true,putOnlyUsedFonts:true});
 doc.setProperties({title:'Rompehielo - Edición '+latin(deck.edition),subject:'54 cartas para imprimir a doble cara en A4',creator:'Rompehielo'});
 for(let sheet=0;sheet<6;sheet++){
  if(sheet>0)doc.addPage('a4','portrait');
  for(let i=0;i<9;i++){const n=sheet*9+i;front(doc,deck,deck.cards[n],n,X+(i%3)*W,Y+Math.floor(i/3)*H)}
  crop(doc);doc.addPage('a4','portrait');
  // Mirror columns for long-edge duplex. All reverses are deliberately identical.
  for(let i=0;i<9;i++)back(doc,deck,X+(2-i%3)*W,Y+Math.floor(i/3)*H);
  crop(doc);
 }
 return doc;
}
export function downloadPDF(deck){
 if(!window.jspdf?.jsPDF)throw Error('No pudimos cargar el generador PDF. Recarga e intenta otra vez.');
 const doc=buildPDF(deck,window.jspdf.jsPDF);
 const name=deck.edition.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9]+/g,'-').replace(/^-|-$/g,'').toLowerCase()||'personalizada';
 doc.save('rompehielo-edicion-'+name+'.pdf');
}
