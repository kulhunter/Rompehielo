import {COLORS,ICONS} from './deck.mjs';
import {P,E,R,M,L,C,Z,avatarsScene,sceneSVG,drawScenePDF} from './avatar.mjs';
const blend=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');
const cream='#FFF3DD';
const text=(text,x,y,size,{family='sans',italic=false,bold=false,f=cream}={})=>({kind:'text',text,x,y,size,f,family,italic,bold});
function wrap(s,max=24){const words=s.split(/\s+/),lines=[];let line='';for(const word of words){if(word.length>max){if(line){lines.push(line);line=''}for(let i=0;i<word.length;i+=max)lines.push(word.slice(i,i+max));continue}if((line+' '+word).trim().length>max){if(line)lines.push(line);line=word}else line=(line+' '+word).trim()}if(line)lines.push(line);return lines.slice(0,4)}
function pattern(kind,bg){const p=[],ink=blend(bg,cream,.13);if(kind==='dots')for(let x=7;x<59;x+=7)for(let y=7;y<83;y+=7)p.push(E(x,y,.55,.55,ink));if(kind==='grid')for(let x=9;x<58;x+=8)for(let y=9;y<82;y+=8)p.push(P([M(x-1,y),L(x+1,y),M(x,y-1),L(x,y+1)],'none',ink,.28));
 if(kind==='lines')for(let i=0;i<12;i++){const x=5+i*4.8;p.push(P([M(x,5),L(x,83)],'none',ink,.38));}
 if(kind==='stars'||kind==='hearts')for(let x=9;x<57;x+=11)for(let y=9;y<83;y+=11){if(kind==='stars')p.push(P([M(x,y-1.6),L(x+.55,y-.55),L(x+1.6,y),L(x+.55,y+.55),L(x,y+1.6),L(x-.55,y+.55),L(x-1.6,y),L(x-.55,y-.55),Z()],ink));else p.push(P([M(x,y+1.6),C(x-3,y-1,x-1.6,y-2,x,y-.5),C(x+1.6,y-2,x+3,y-1,x,y+1.6),Z()],ink))}
 return p;
}
function iconScene(key,x,y,size){const i=ICONS[key]||ICONS.ice,s=size/24;return [...i.paths.map(p=>P(p.map(([a,b],j)=>[j?'L':'M',x+a*s,y+b*s]),'none',cream,.65)),...(i.circles||[]).map(([a,b,r])=>E(x+a*s,y+b*s,r*s,r*s,'none',cream,.65))]}
export function backScene(deck){
 const d=deck.backDesign||{mode:'icon',layout:'classic',pattern:'plain',border:'double'};
 const bg=(COLORS[deck.color]||COLORS.coral).hex,scene=[R(0,0,63,88,0,bg),...pattern(d.pattern,bg)];
 if(d.border!=='none'){scene.push(R(3,3,57,82,2.4,'none',cream,.25));if(d.border==='double')scene.push(R(4.4,4.4,54.2,79.2,1.8,'none',blend(bg,cream,.76),.18))}
 const set=d.layout==='badge'?{art:[6,19,51,44],logo:'top',edition:72}:d.layout==='portrait'?{art:[6,7,51,48],logo:'bottom',edition:76}:{art:[6,8,51,38],logo:'stack',edition:74};
 const [x,y,w,h]=set.art;
 if(d.mode==='avatars'&&d.avatars?.length){const art=avatarsScene(d.avatars,x,y,w,h);scene.push(...art)}
 else if(d.mode==='photo'&&d.photo){const size=Math.min(w,h)-2,px=(63-size)/2,py=y+(h-size)/2;scene.push(R(px-1,py-1,size+2,size+2,0,cream),{kind:'image',x:px,y:py,w:size,h:size,data:d.photo});}
 else{const size=Math.min(w,h, d.layout==='classic'?24:32);scene.push(...iconScene(deck.icon,(63-size)/2,y+(h-size)/2,size));}
 if(set.logo==='top'){scene.push(text('ROMPE HIELO',31.5,14.5,6.7,{bold:true}));}
 if(set.logo==='bottom'){scene.push(text('ROMPE HIELO',31.5,62,6.6,{bold:true}));}
 if(set.logo==='stack'){scene.push(text('ROMPE',31.5,54,8.1,{bold:true}),text('HIELO',31.5,62.5,8.1,{bold:true}));}
 const ly=set.logo==='top'?65:set.logo==='bottom'?66:66;
 scene.push(P([M(18,ly),L(45,ly)],'none',cream,.2));
 const lines=wrap('Edición '+deck.edition,24),size=lines.length>2?3.1:4.0,center=set.edition;
 lines.forEach((line,i)=>scene.push(text(line,31.5,center+(i-(lines.length-1)/2)*size*1.15,size,{family:'serif',italic:true})));
 return scene;
}
export function backSVG(deck){return sceneSVG(backScene(deck),63,88)}
export function printBack(doc,deck,x,y){drawScenePDF(doc,backScene(deck),x,y)}
