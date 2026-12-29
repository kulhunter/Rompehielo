import {PALETTES,AVATAR_OPTIONS,AVATAR_GROUPS,FIELD_LABELS,defaultAvatar,randomAvatar,avatarSVG,validateAppearance,validatePhoto,MAX_PHOTO_CHARS,LAYOUTS,PATTERNS,BORDERS,MODES} from './avatar.mjs';
const $=id=>document.getElementById(id);
const el=(tag,cls,text)=>{let x=document.createElement(tag);if(cls)x.className=cls;if(text!==undefined)x.textContent=text;return x};
export function namesFrom(s){return String(s||'').replace(/[\u0000-\u001f\u007f]/g,' ').replace(/\s+/g,' ').trim().slice(0,96).split(/[,;]+/).map(v=>v.trim().slice(0,30)).filter(Boolean).slice(0,12)}
export function createEditor(onChange){
 let mode='avatars',layout='portrait',pattern='plain',border='double',people=[],active=0,category='face',photo='',source=null,photoBusy=false,photoVersion=0,photoFrame=0;
 const mark=(parent,key)=>{for(const b of parent.querySelectorAll('[data-key]'))b.setAttribute('aria-pressed',String(b.dataset.key===key))};
 function button(parent,key,label,callback,cls='design-choice',child){const b=el('button',cls);b.type='button';b.dataset.key=key;b.setAttribute('aria-pressed','false');b.setAttribute('aria-label',label);if(child)b.append(child);b.append(el('span','',label));b.addEventListener('click',callback);parent.append(b);return b}
 function filterControls(){
  $('modeIcon').hidden=mode!=='icon';$('modeAvatars').hidden=mode!=='avatars';$('modePhoto').hidden=mode!=='photo';mark($('artModes'),mode);
 }
 function refresh(change=true){renderPeople();renderFace();if(change)onChange()}
 function syncNames(names){
  const labels=names.length?names:['Persona 1','Persona 2'];const old=people.slice(),used=new Set();
  people=labels.map((name,i)=>{let index=old.findIndex((p,j)=>p.name===name&&!used.has(j));if(index<0&&old.length===labels.length&&old[i]&&!used.has(i))index=i;if(index>=0){used.add(index);return{name,avatar:old[index].avatar}}return{name,avatar:defaultAvatar(i)}});
  active=Math.min(active,people.length-1);refresh(false);
 }
 function renderPeople(){
  $('avatarPeople').replaceChildren();people.forEach((p,i)=>{const b=el('button','avatar-person');b.type='button';b.dataset.person=String(i);b.setAttribute('aria-pressed',String(i===active));b.setAttribute('aria-label','Editar a '+p.name);const thumb=el('span','avatar-thumb');thumb.innerHTML=avatarSVG(p.avatar);b.append(thumb,el('span','person-label',p.name));b.onclick=()=>{active=i;renderPeople();renderFace();renderControls()};$('avatarPeople').append(b)});
  $('avatarCount').textContent=people.length+' personaje'+(people.length===1?'':'s');
 }
 function renderFace(){const p=people[active];if(!p)return;$('avatarLarge').innerHTML=avatarSVG(p.avatar);$('avatarName').textContent=p.name}
 function renderControls(){
  const p=people[active];if(!p)return;mark($('avatarTabs'),category);
  const box=$('avatarControls');box.replaceChildren();const fields=AVATAR_GROUPS.find(g=>g.id===category).fields;
  for(const field of fields){
   const wrap=el('div','avatar-control');const label=el('label','avatar-label',FIELD_LABELS[field]);wrap.append(label);
   if(PALETTES[field]){
    const palette=el('div','avatar-palette');palette.setAttribute('role','group');palette.setAttribute('aria-label',FIELD_LABELS[field]);
    Object.entries(PALETTES[field]).forEach(([key,color])=>{const b=el('button','avatar-swatch');b.type='button';b.dataset.key=key;b.dataset.field=field;b.title=key;b.setAttribute('aria-label',FIELD_LABELS[field]+': '+key);b.setAttribute('aria-pressed',String(p.avatar[field]===key));b.style.setProperty('--swatch',color);b.append(el('span','sr-only',key));b.onclick=()=>{p.avatar={...p.avatar,[field]:key};mark(palette,key);refresh()};palette.append(b)});
    wrap.append(palette,el('small','palette-choice',p.avatar[field]));palette.addEventListener('click',()=>{wrap.lastElementChild.textContent=p.avatar[field]});
   }else{
    const sel=el('select','');sel.id='av-'+field;label.htmlFor=sel.id;for(const [key,title] of Object.entries(AVATAR_OPTIONS[field]))sel.add(new Option(title,key));sel.value=p.avatar[field];
    sel.onchange=()=>{p.avatar={...p.avatar,[field]:sel.value};refresh()};wrap.append(sel);
   }box.append(wrap);
  }
 }
 function setMode(key){mode=key;filterControls();refresh()}
 function paintPhoto(){
  if(!source)return;const canvas=$('photoCanvas'),ctx=canvas.getContext('2d',{alpha:false});const size=640,iw=source.naturalWidth,ih=source.naturalHeight;canvas.width=canvas.height=size;
  const scale=Math.max(size/iw,size/ih)*Number($('photoZoom').value),dw=iw*scale,dh=ih*scale,x=(size-dw)*Number($('photoX').value)/100,y=(size-dh)*Number($('photoY').value)/100;
  ctx.fillStyle='#f6ead8';ctx.fillRect(0,0,size,size);ctx.drawImage(source,x,y,dw,dh);let q=.88,data=canvas.toDataURL('image/jpeg',q);
  while(data.length>MAX_PHOTO_CHARS&&q>.35){q-=.08;data=canvas.toDataURL('image/jpeg',q)}
  try{photo=validatePhoto(data);$('photoStatus').textContent='Foto lista · recorte cuadrado de alta resolución.'}catch(e){photo='';$('photoStatus').textContent=e.message}
  onChange();
 }
 function queuePhoto(){if(photoFrame)cancelAnimationFrame(photoFrame);photoFrame=requestAnimationFrame(()=>{photoFrame=0;paintPhoto()})}
 async function loadPhoto(file){
  const v=++photoVersion;photo='';source=null;photoBusy=true;$('photoAdjust').hidden=true;$('photoStatus').textContent='Preparando fotografía…';onChange();
  if(!file){photoBusy=false;$('photoStatus').textContent='Elige una foto para continuar.';return}
  if(file.size>12*1024*1024||!['image/jpeg','image/png','image/webp'].includes(file.type)){photoBusy=false;$('photoStatus').textContent='Usa una foto JPG, PNG o WebP de hasta 12 MB.';return}
  const url=URL.createObjectURL(file);try{const image=new Image();image.src=url;await image.decode();if(v!==photoVersion)return;if(image.naturalWidth<200||image.naturalHeight<200||image.naturalWidth*image.naturalHeight>40_000_000)throw Error('Usa una foto de al menos 200 × 200 px y hasta 40 megapíxeles.');
   source=image;$('photoZoom').value=1;$('photoX').value=50;$('photoY').value=50;$('photoAdjust').hidden=false;paintPhoto();
  }catch(e){if(v===photoVersion)$('photoStatus').textContent='No pudimos abrir la imagen. '+(e.message||'Prueba con otra foto.')}finally{URL.revokeObjectURL(url);if(v===photoVersion){photoBusy=false;onChange()}}
 }
 function getAppearance(names,strict=true){
  const base={version:1,mode,layout,pattern,border};if(mode==='avatars')base.avatars=people.map(p=>p.avatar);
  if(mode==='photo')base.photo=photo;
  return strict?validateAppearance(base,names):base;
 }
 for(const [key,label] of Object.entries(MODES)){const visual=el('span','mode-art',key==='icon'?'✧':key==='avatars'?'♟':'▣');button($('artModes'),key,label,()=>setMode(key),'mode-choice',visual)}
 for(const [key,label] of Object.entries(LAYOUTS)){const visual=el('span','layout-art layout-'+key);visual.append(el('i'),el('i'),el('i'));button($('layoutOptions'),key,label,()=>{layout=key;mark($('layoutOptions'),key);onChange()},'layout-choice',visual)}
 for(const [key,label] of Object.entries(PATTERNS)){button($('patternOptions'),key,label,()=>{pattern=key;mark($('patternOptions'),key);onChange()},'pattern-choice',el('span','pattern-art pattern-'+key))}
 for(const [key,label] of Object.entries(BORDERS)){button($('borderOptions'),key,label,()=>{border=key;mark($('borderOptions'),key);onChange()},'design-choice')}
 for(const group of AVATAR_GROUPS)button($('avatarTabs'),group.id,group.label,()=>{category=group.id;renderControls()},'avatar-tab');
 mark($('layoutOptions'),layout);mark($('patternOptions'),pattern);mark($('borderOptions'),border);filterControls();
 $('randomAvatar').addEventListener('click',()=>{people[active].avatar=randomAvatar();refresh();renderControls()});
 $('resetAvatar').addEventListener('click',()=>{people[active].avatar=defaultAvatar(active);refresh();renderControls()});
 $('photoFile').addEventListener('change',e=>loadPhoto(e.target.files[0]));
 for(const id of ['photoZoom','photoX','photoY'])$(id).addEventListener('input',queuePhoto);
 $('removePhoto').addEventListener('click',()=>{++photoVersion;source=null;photo='';photoBusy=false;if(photoFrame)cancelAnimationFrame(photoFrame);$('photoFile').value='';$('photoAdjust').hidden=true;$('photoStatus').textContent='Foto eliminada.';onChange()});
 syncNames([]);renderControls();
 return {syncNames(names){syncNames(names);renderControls()},appearance:getAppearance,mode:()=>mode,layout:()=>layout,description:()=>MODES[mode]+' · '+LAYOUTS[layout]+' · '+PATTERNS[pattern],isPhotoBusy:()=>photoBusy,refreshControls:renderControls};
}
