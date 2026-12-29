import {COLORS,ICONS,validateDeck} from './deck.mjs';
import {printBack} from './back-art.mjs';
const W=63,H=88;
export const PAPER={carta:{label:'Carta',size:[215.9,279.4],cols:3,rows:2},a4:{label:'A4',size:[210,297],cols:3,rows:3},oficio:{label:'Oficio (216 × 330 mm)',size:[215.9,330.2],cols:3,rows:3}};
export function printSpec(count,format='a4'){const p=PAPER[format];if(!p)throw Error('Tamaño de papel no admitido.');const perSheet=p.cols*p.rows;return {...p,perSheet,sheets:Math.ceil(count/perSheet),pages:Math.ceil(count/perSheet)*2}};
// Shared by the printable PDF and the on-screen sheet viewer.
export function sheetGeometry(count,format='a4',sheet=0,reverse=false){
 const spec=printSpec(count,format);
 if(!Number.isInteger(sheet)||sheet<0||sheet>=spec.sheets)throw Error('Hoja fuera de rango.');
 const x=(spec.size[0]-spec.cols*W)/2,y=(spec.size[1]-spec.rows*H)/2;
 const slots=[];
 for(let i=0;i<spec.perSheet;i++){
  const index=sheet*spec.perSheet+i;if(index>=count)continue;
  const column=reverse?spec.cols-1-i%spec.cols:i%spec.cols;
  slots.push({index,x:x+column*W,y:y+Math.floor(i/spec.cols)*H,w:W,h:H});
 }
 const marks=[];
 for(let i=0;i<=spec.cols;i++){let xx=x+i*W;marks.push([xx,y-5,xx,y-1],[xx,y+spec.rows*H+1,xx,y+spec.rows*H+5]);}
 for(let i=0;i<=spec.rows;i++){let yy=y+i*H;marks.push([x-5,yy,x-1,yy],[x+spec.cols*W+1,yy,x+spec.cols*W+5,yy]);}
 return {...spec,x,y,slots,marks};
}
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
 font(doc,'helvetica','bold',6.3,ink);doc.text(String(index+1).padStart(2,'0')+' / '+deck.cards.length,x+W/2,y+82,{align:'center'});
}
function back(doc,deck,x,y){
 if(deck.backDesign){printBack(doc,deck,x,y);return}
 const c=COLORS[deck.color].hex;
 frame(doc,x,y,c,'#F9F0DF');
 stroke(doc,'#F9F0DF');doc.setLineWidth(.18);doc.roundedRect(x+4.4,y+4.4,W-8.8,H-8.8,2,2,'S');
 icon(doc,deck.icon,x+W/2-8,y+11,16,'#FFF3DD');
 font(doc,'helvetica','bold',25,'#FFF3DD');doc.text('ROMPE',x+W/2,y+41,{align:'center'});doc.text('HIELO',x+W/2,y+51,{align:'center'});
 stroke(doc,'#FFF3DD');doc.setLineWidth(.18);doc.line(x+18,y+57,x+45,y+57);
 centerText(doc,'Edición '+deck.edition,x+W/2,y+68.5,49,17,12,'times','italic','#FFF3DD');
}
function crop(doc,{x:X,y:Y,cols,rows}){
 stroke(doc,'#575757');doc.setLineWidth(.16);
 for(let i=0;i<=cols;i++){let x=X+i*W;doc.line(x,Y-5,x,Y-1);doc.line(x,Y+rows*H+1,x,Y+rows*H+5)}
 for(let i=0;i<=rows;i++){let y=Y+i*H;doc.line(X-5,y,X-1,y);doc.line(X+cols*W+1,y,X+cols*W+5,y)}
}
export function buildPDF(raw,jsPDF,format='a4'){
 const deck=validateDeck(raw), layout=printSpec(deck.cards.length,format);
 const {size,cols,rows,sheets}=layout;
 const {x:X,y:Y}=sheetGeometry(deck.cards.length,format);
 const doc=new jsPDF({orientation:'portrait',unit:'mm',format:size,compress:true,putOnlyUsedFonts:true});
 const k=72/25.4;
 if(deck.backDesign){doc.beginFormObject(0,0,W*k,H*k,new doc.Matrix(1,0,0,1,0,0));printBack(doc,deck,0,0);doc.endFormObject('rompehielo-back');}
 doc.setProperties({title:'Rompehielo - Edición '+latin(deck.edition),subject:deck.cards.length+' cartas para imprimir a doble cara en '+layout.label,creator:'Rompehielo'});
 for(let sheet=0;sheet<sheets;sheet++){
  if(sheet>0)doc.addPage(size,'portrait');
  for(const slot of sheetGeometry(deck.cards.length,format,sheet).slots)front(doc,deck,deck.cards[slot.index],slot.index,slot.x,slot.y);
  crop(doc,{x:X,y:Y,cols,rows});doc.addPage(size,'portrait');
  // Flip on the long edge; columns are mirrored so fronts and backs align.
  for(const {x:bx,y:by} of sheetGeometry(deck.cards.length,format,sheet,true).slots){if(deck.backDesign)doc.doFormObject('rompehielo-back',new doc.Matrix(1,0,0,1,bx*k,(size[1]-by-H)*k));else back(doc,deck,bx,by)}
  crop(doc,{x:X,y:Y,cols,rows});
 }
 return doc;
}
export function downloadPDF(deck,format='a4'){
 if(!window.jspdf?.jsPDF)throw Error('No pudimos cargar el generador PDF. Recarga e intenta otra vez.');
 const doc=buildPDF(deck,window.jspdf.jsPDF,format);
 const name=deck.edition.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9]+/g,'-').replace(/^-|-$/g,'').toLowerCase()||'personalizada';
 doc.save('rompehielo-edicion-'+name+'-'+format+'.pdf');
}
