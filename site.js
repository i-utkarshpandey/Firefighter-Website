const $=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s));
const menu=$('.toggle'),nav=$('#menu'),compactNav=matchMedia('(max-width:1000px)');
const ui=document.documentElement;
function openMenu(){
 menu.textContent='Close';
 const pos=menu.getBoundingClientRect(),area=nav.getBoundingClientRect();
 const x=pos.left+pos.width/2-area.left;
 nav.style.setProperty('--origin',x+'px');
 nav.style.setProperty('--reach',Math.ceil(Math.hypot(Math.max(x,area.width-x),area.height)+3)+'px');
 nav.inert=false;
 menu.setAttribute('aria-expanded','true')
}
function closeMenu(){
 menu.setAttribute('aria-expanded','false');menu.textContent='Menu';
 nav.inert=compactNav.matches
}
menu.onclick=()=>menu.getAttribute('aria-expanded')==='true'?closeMenu():openMenu();
function dismiss(event){
 if(menu.getAttribute('aria-expanded')==='true'&&!menu.contains(event.target)&&!nav.contains(event.target))closeMenu()
}
document.addEventListener('pointerdown',dismiss);
document.addEventListener('focusin',dismiss);
document.addEventListener('keydown',event=>{
 if(event.key==='Escape'&&menu.getAttribute('aria-expanded')==='true'){closeMenu();menu.focus()}
});
compactNav.addEventListener('change',closeMenu);
closeMenu();

// Both controls share a single moving rule. Reposition instantly after line wraps.
function guide(group,selector){
 if(!group)return ()=>{};
 const rule=document.createElement('span');
 rule.className='indicator';rule.setAttribute('aria-hidden','true');
 group.append(rule);
 let lastRow,active=null;
 function move(target,animate=true){
  if(group===nav&&compactNav.matches)return;
  active=target;
  if(!target){rule.style.setProperty('--w',0);rule.hidden=true;return}
  rule.hidden=false;
  const x=target.offsetLeft,y=target.offsetTop+target.offsetHeight-(group===nav?8:2);
  const sameRow=lastRow===y;
  rule.classList.toggle('glide',animate&&sameRow);
  if(!sameRow&&animate&&lastRow!==undefined){
   rule.style.setProperty('--w',0);
   rule.style.setProperty('--x',x+'px');
   rule.style.setProperty('--y',y+'px');
   void rule.offsetWidth;rule.classList.add('glide')
  }
  rule.style.setProperty('--x',x+'px');
  rule.style.setProperty('--y',y+'px');
  rule.style.setProperty('--w',target.offsetWidth);
  lastRow=y
 }
 const restore=()=>move(group.querySelector(selector));
 if(group===nav){
  for(const a of nav.querySelectorAll('a')){
   a.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')move(a)});
   a.addEventListener('focus',()=>move(a))
  }
  nav.addEventListener('pointerleave',()=>nav.contains(document.activeElement)?move(document.activeElement):restore());
  nav.addEventListener('focusout',e=>{if(!nav.contains(e.relatedTarget))restore()});
  compactNav.addEventListener('change',()=>{active=null;restore()})
 }
 const sync=()=>move(active||group.querySelector(selector),false);
 if('ResizeObserver' in window)new ResizeObserver(sync).observe(group);
 window.addEventListener('resize',sync);
 document.fonts?.ready.then(sync);
 group.classList.add('guided');
 sync();
 return move
}
guide(nav,'[aria-current="page"]');
const selectSector=guide($('.filters'),'button[aria-pressed="true"]');
const search=$('input[type=search]'),buttons=all('.filters button');
function filter(b){
 selectSector(b);
 buttons.forEach(c=>c.setAttribute('aria-pressed',c===b));
 const q=search.value.trim().toLowerCase();
 let n=0;all('details[data-sector]').forEach(j=>{
 const found=(b===buttons[0]||j.dataset.sector===b.textContent)&&(j.dataset.sector+' '+j.textContent).toLowerCase().includes(q);
 j.hidden=!found;if(found)n++
 });
 $('#count').textContent=n?'Showing '+n+(n===1?' project':' projects'):'No matches. Try another client or sector.';
 $('#reset').hidden=!q&&b===buttons[0];
}
if(search){
 buttons.forEach(b=>b.onclick=()=>filter(b));
 search.oninput=()=>filter($('.filters [aria-pressed=true]'));
 $('#reset').onclick=()=>{search.value='';filter(buttons[0]);search.focus()};
 filter(buttons[0])
}
function jump(){
 const el=document.getElementById(location.hash.slice(1));
 if(el?.tagName==='DETAILS'){
 if(el.hidden&&search){search.value='';filter(buttons[0])}
 el.open=true;el.scrollIntoView({block:'center'})
 }}
window.addEventListener('hashchange',jump);jump();
const f=$('form');
function fieldError(field){
 const v=field.value.trim();
 const messages={Name:'Enter your name so we know who to contact.',Company:'Enter your company or organisation name.',Email:'Enter an email address where we can reply.',Site:'Enter the town or address of the site.'};
 if(field.required&&!v)return messages[field.name]||'Fill in this field.';
 if(field.name==='Email'&&(field.validity.typeMismatch||!/^\S+@[^\s@]+\.[^\s@]+$/.test(v)))return 'Use a complete email address such as name@company.in.';
 if(field.name==='Phone'&&v&&(!/^\+?[\d ().-]+$/.test(v)||!/^\d{7,15}$/.test(v.replace(/\D/g,''))))return 'Enter 7 to 15 digits, including the country code if needed, or leave this blank.';
 return '';
}
if(f){
 const q=new URLSearchParams(location.search),draft=$('#draft'),status=$('#form-state'),output=$('#review'),fields=all('#enquiry input');
 for(const key of ['Service','Sector']){
  const v=q.get(key.toLowerCase()),s=f.elements[key];
  if(v!==null&&/^\d+$/.test(v)&&Number(v)<s.options.length-1)s.selectedIndex=1+Number(v)
 }
 if(q.get('brief')==='tender')f.elements.Scope.value=q.has('service')?'Please share the design basis and the standards applicable to this project.':'Please share the registration documents and relevant project references for our tender.';
 function validate(field){
  const error=fieldError(field);
  field.setAttribute('aria-invalid',String(!!error));
  document.getElementById(field.getAttribute('aria-describedby')).textContent=error;
  return !error
 }
 function say(text,bad=false){
  status.classList.toggle('invalid',bad);status.textContent=text
 }
 function report(){
  const invalid=fields.filter(field=>field.getAttribute('aria-invalid')==='true');
  if(invalid.length)say(invalid.length===1?'Please correct the highlighted field.':'Please correct the '+invalid.length+' highlighted fields.',true);
  else if(status.classList.contains('invalid'))say('Corrections saved in this form. Prepare your draft when ready.');
  return invalid
 }
 for(const field of fields)field.onblur=()=>{if(field.value.trim()||field.getAttribute('aria-invalid')==='true'){validate(field);report()}};
 f.oninput=e=>{
  if(!draft.hidden){draft.hidden=true;output.value='';$('#draft a').removeAttribute('href');say('Your details changed. Prepare the draft again to include them.')}
  if(e.target.getAttribute('aria-invalid')==='true'){validate(e.target);report()}
 };
 f.onsubmit=e=>{
  e.preventDefault();
  fields.forEach(validate);
  const bad=report();
  if(bad.length){draft.hidden=true;bad[0].focus();return}
  const text=Array.from(new FormData(f)).filter(([,v])=>v.trim()).map(([k,v])=>k+': '+v.trim()).join('\n');
  draft.hidden=false;output.value=text;
  $('#draft a').href='mailto:info@firefighter.co.in?subject=Site%20survey%20request&body='+encodeURIComponent(text);
  say('Draft prepared for review. Nothing has been sent.');
  $('#draft p').textContent='Send the draft from your email app or copy it into WhatsApp.';
  output.focus({preventScroll:true});draft.scrollIntoView({block:'center'})
 };
 $('#draft button').onclick=async()=>{
  try{await navigator.clipboard.writeText(output.value);$('#draft p').textContent='Draft copied. Paste it into your email or WhatsApp.'}
  catch{output.select();$('#draft p').textContent='The draft is selected. Use your device’s copy command.'}
 };
 f.noValidate=true;
 f.querySelector('button[type=submit]').disabled=false;
}
const walk=$('.walk'),timeline=$('.timeline'),motion=$('#motion'),reduced=matchMedia('(prefers-reduced-motion: reduce)'),narrow=matchMedia('(max-width:767px)');
const nativeScroll=typeof CSS!=='undefined'&&CSS.supports('animation-timeline:view()');
const clamp=x=>Math.max(0,Math.min(x,1));
let stop=false,waiting=false;
try{stop=localStorage.getItem('motion')==='off'}catch{}
function paint(){
 waiting=false;
 if(stop||reduced.matches)return;
 const height=innerHeight;
 if(walk){
  const compact=narrow.matches;
  const selected=compact?-1:all('.walk article').reduce((n,a,i)=>a.getBoundingClientRect().top<height*.56?i:n,0);
  if(!nativeScroll){
   const box=(compact?$('.blueprint'):walk).getBoundingClientRect();
   const ratio=clamp((height*.88-box.top)/(box.height*.91));
   walk.style.setProperty('--crop',(1-ratio)*100+'%')
  }
  all('.layer').forEach(el=>el.classList.toggle('on',compact||el.classList.contains('layer'+selected)))
 }
 if(timeline&&!nativeScroll){
  const box=timeline.getBoundingClientRect();
  timeline.style.setProperty('--progress',clamp((height*.68-box.top)/$('.rail').offsetHeight))
 }
}
function repaint(){if(!waiting){waiting=true;requestAnimationFrame(paint)}}
function settings(){
 ui.classList.toggle('still-ui',stop);
 if(walk){
  walk.classList.toggle('still',stop||reduced.matches);
  motion.hidden=reduced.matches;motion.textContent=stop?'Turn on motion':'Turn off motion';
  motion.setAttribute('aria-pressed',String(stop))
 }
 syncMountain();
 paint()
}
if(motion)motion.onclick=()=>{stop=!stop;try{localStorage.setItem('motion',stop?'off':'on')}catch{}settings()};
if(walk||(timeline&&!nativeScroll)){addEventListener('scroll',repaint,{passive:true});addEventListener('resize',repaint)}
// The still image owns the layout. Only decode the filmstrip near the story.
const mountain=$('.mountain');
let syncMountain=()=>{};
if(mountain&&'IntersectionObserver' in window){
 const section=mountain.closest('.origins'),poster=mountain.querySelector('img');
 const canvas=mountain.querySelector('canvas'),ctx=canvas.getContext('2d');
 const frames=new Image();
 let near=false,visible=false,ready=false,armed=true,frameId=0,exitY=null;
 const enabled=()=>ctx&&!stop&&!reduced.matches;
 function finish(){
  cancelAnimationFrame(frameId);
  frameId=0;canvas.hidden=true;poster.style.visibility=''
 }
 function play(){
  if(!enabled()||!ready||!visible||!armed)return;
  armed=false;
  let start,last=-1;
  ctx.imageSmoothingQuality='high';
  function draw(now){
   start??=now;
   // GIF timing: 120 ms opening frame, then 40 ms per drawing step.
   const i=Math.max(0,1+Math.floor((now-start-120)/40));
   if(i>=34){finish();return}
   if(i!==last){
    ctx.drawImage(frames,0,i*110,512,110,0,0,canvas.width,canvas.height);
    canvas.hidden=false;last=i
   }
   frameId=requestAnimationFrame(draw)
  }
  frameId=requestAnimationFrame(draw)
 }
 syncMountain=()=>{
  if(!enabled()){
   finish();
   if(visible)armed=false;
   return
  }
  if(near&&!frames.src){
   frames.src='assets/images/range-frames.webp';
   Promise.all([frames.decode(),poster.decode()]).then(()=>{ready=true;syncMountain()}).catch(finish)
  }
  if(ready&&(armed||exitY!==null)&&!visible)poster.style.visibility='hidden';
  play()
 };
 new IntersectionObserver(entries=>{
  near=entries[entries.length-1].isIntersecting;
  syncMountain()
 },{rootMargin:'650px 0px'}).observe(section);
 // Only a full departure beyond the story can arm another pass.
 new IntersectionObserver(entries=>{
  for(const e of entries){
   if(!e.isIntersecting){
    exitY=scrollY;finish();syncMountain()
   }
  }
 },{rootMargin:'32px 0px'}).observe(section);
 new IntersectionObserver(entries=>{
  for(const e of entries){
   visible=e.intersectionRatio>=.3;
   if(visible&&exitY!==null){
    if(Math.abs(scrollY-exitY)>40)armed=true;
    else if(!armed)finish()
    exitY=null
   }
   syncMountain()
  }
 },{threshold:.3}).observe(mountain)
}
// Keep the final text in the layout and accessibility tree throughout the count.
const figures=$('.numbers ul');
if(figures&&!stop&&!reduced.matches&&!matchMedia('(forced-colors: active)').matches&&'IntersectionObserver' in window){
 const counters=all('.numbers strong').map(el=>{
  const value=parseInt(el.textContent,10),suffix=el.textContent.slice(String(value).length);
  const display=document.createElement('span');
  display.setAttribute('aria-hidden','true');
  // The local DM subset has proportional digits. Reserve each position.
  const slots=Array.from(el.textContent,()=>display.appendChild(document.createElement('i')));
  function render(n){
   const text=(n+suffix).padStart(slots.length);
   slots.forEach((slot,i)=>{
    const digit=text[i].trim();
    if(slot.textContent!==digit)slot.textContent=digit
   })
  }
  render(0);
  el.append(display);
  el.classList.add('counting');
  return {display,value,render}
 });
 let frame,start;
 const observer=new IntersectionObserver(entries=>{
  if(!entries.some(entry=>entry.intersectionRatio>=.15))return;
  observer.disconnect();
  frame=requestAnimationFrame(tick)
 },{threshold:.15});
 function finishCount(){
  observer.disconnect();
  cancelAnimationFrame(frame);
  counters.forEach(({display})=>{display.parentNode.classList.remove('counting');display.remove()});
  reduced.removeEventListener('change',finishCount);
  motion.removeEventListener('click',finishCount)
 }
 function tick(now){
  start??=now;
  const elapsed=now-start;
  if(stop||reduced.matches||elapsed>=1290){finishCount();return}
  counters.forEach(({render,value},i)=>{
   const t=clamp((elapsed-i*30)/1200);
   render(Math.round(value*(1-(1-t)**2)))
  });
  frame=requestAnimationFrame(tick)
 }
 observer.observe(figures);
 reduced.addEventListener('change',finishCount);
 motion.addEventListener('click',finishCount)
}
reduced.addEventListener('change',settings);settings();
const processSection=$('#handover');
if(processSection){
 const replay=$('#replay'),steps=all('.sequence li');
 let entry;
 function syncMotion(){
  entry?.disconnect();
  replay.hidden=stop||reduced.matches;
  processSection.classList.remove('play');
  steps.forEach(el=>el.classList.remove('arrived'));
  if(replay.hidden||!('IntersectionObserver' in window))return;
  const stacked=matchMedia('(max-width:950px)').matches;
  entry=new IntersectionObserver(items=>{
   for(const item of items){
    if(!item.isIntersecting)continue;
    entry.unobserve(item.target);
    if(stacked)item.target.classList.add('arrived');
    else processSection.classList.add('play')
   }
  },{rootMargin:'0px 0px -12% 0px'});
  if(stacked)steps.forEach(el=>entry.observe(el));
  else entry.observe(processSection.querySelector('.sequence'))
 }
 replay.onclick=()=>{
  entry?.disconnect();
  steps.forEach(el=>el.classList.remove('arrived'));
  processSection.classList.remove('play');
  if(stop||reduced.matches)return;
  void processSection.offsetWidth;
  processSection.classList.add('play')
 };
 syncMotion();
 reduced.addEventListener('change',syncMotion);
 matchMedia('(max-width:950px)').addEventListener('change',syncMotion);
}
