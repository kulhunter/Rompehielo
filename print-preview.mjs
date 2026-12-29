import {buildPDF,downloadPDF,printSpec,sheetGeometry} from './pdf.js';
const $=id=>document.getElementById(id);
export function setupPrintPreview({front,back}){
 let deck=null,demo=false,sheet=0,url=null,docFormat=null,doc=null;
 const dialog=$('printDialog');
 function clearPDF(){if(url?.startsWith('blob:'))URL.revokeObjectURL(url);url=null;doc=null;docFormat=null;$('openPDF').removeAttribute('href')}
 function exactLink(){
  const format=$('paperFormat').value;
  if(docFormat===format&&url)return;
  clearPDF();
  if(demo)url='muestras/dan-y-jacque-'+format+'.pdf';
  else{if(!window.jspdf?.jsPDF)throw Error('No se pudo cargar el PDF. Recarga la página.');doc=buildPDF(deck,window.jspdf.jsPDF,format);url=URL.createObjectURL(doc.output('blob'))}
  docFormat=format;$('openPDF').href=url;
 }
 function renderPaper(el,format,reverse){
  const g=sheetGeometry(deck.cards.length,format,sheet,reverse),[pw,ph]=g.size;el.replaceChildren();
  el.style.aspectRatio=pw+' / '+ph;
  // The public sample's first sheet is rasterized straight from the actual PDF.
  if(demo&&sheet===0){
   const img=document.createElement('img');img.src='assets/preview-'+format+'-'+(reverse?'02':'01')+'.webp';img.alt=reverse?'Página 2 del PDF: nueve o seis retiros iguales':'Página 1 del PDF: preguntas y marcas de corte';img.className='exact-sheet';
   img.onerror=()=>{img.remove();drawCards()};el.append(img);return;
  }
  drawCards();
  function drawCards(){
   const place=(node,x,y,w,h)=>{Object.assign(node.style,{left:x/pw*100+'%',top:y/ph*100+'%',width:w/pw*100+'%',height:h/ph*100+'%'});el.append(node)};
   for(const slot of g.slots){const card=document.createElement('div');if(reverse)back(card,deck);else front(card,deck,deck.cards[slot.index],slot.index);card.classList.add('sheet-card');place(card,slot.x,slot.y,slot.w,slot.h)}
   for(const [x1,y1,x2,y2] of g.marks){const mark=document.createElement('i');mark.className='cut-mark '+(x1===x2?'vertical':'horizontal');place(mark,x1,y1,x2-x1,y2-y1)}
  }
 }
 function render(){
  if(!deck)return;const format=$('paperFormat').value,spec=printSpec(deck.cards.length,format);
  sheet=Math.max(0,Math.min(sheet,spec.sheets-1));
  $('printSummary').textContent=deck.cards.length+' cartas · '+spec.sheets+' hojas · '+spec.pages+' páginas';
  $('sheetStatus').textContent='Hoja '+(sheet+1)+' de '+spec.sheets+' · páginas '+(sheet*2+1)+' y '+(sheet*2+2);
  $('previousSheet').disabled=sheet===0;$('nextSheet').disabled=sheet===spec.sheets-1;
  $('printInstructions').textContent='Imprime al 100% en '+spec.label+', a doble cara y con giro por el borde largo. Verifica las marcas de corte antes de recortar. Cartas de 63 × 88 mm.';
  $('previewNote').textContent=demo&&sheet===0?'Estas dos páginas son una vista del PDF real. Navega por las siguientes hojas o abre el documento completo.':'Vista de las hojas y su distribución. La tipografía puede variar ligeramente: abre el PDF real para comprobar el archivo exacto.';
  renderPaper($('sheetFront'),format,false);renderPaper($('sheetBack'),format,true);
  try{exactLink();$('openPDF').hidden=false}catch(e){$('openPDF').hidden=true;$('printInstructions').textContent+=' '+e.message}
 }
 $('paperFormat').addEventListener('change',()=>{sheet=0;render()});
 $('previousSheet').addEventListener('click',()=>{sheet--;render()});$('nextSheet').addEventListener('click',()=>{sheet++;render()});
 $('closePrint').addEventListener('click',()=>dialog.close());
 $('pdf').addEventListener('click',()=>{try{if(!deck)return;if(demo){const a=document.createElement('a');a.href=url;a.download='dan-y-jacque-'+$('paperFormat').value+'.pdf';a.click()}else downloadPDF(deck,$('paperFormat').value)}catch(e){$('printInstructions').textContent=e.message}});
 return {open(newDeck,isDemo){clearPDF();deck=newDeck;demo=isDemo;sheet=0;$('printTitle').textContent='Edición '+deck.edition;render();if(!dialog.open)dialog.showModal();},close(){if(dialog.open)dialog.close();clearPDF();deck=null;}};
}
