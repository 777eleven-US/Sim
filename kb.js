// The page's own keyboard, for the Home Screen app only, where the device keyboard can fail to come up.
// It types straight into the box that was tapped and sends the same input & change events, so everything saves the usual way.
(()=>{
const w=window,d=document;
const mm=q=>{try{return w.matchMedia(q).matches}catch(e){return false}};
if(!(navigator.standalone===true||mm('(display-mode: standalone)')||mm('(display-mode: fullscreen)')))return;
if(!(mm('(any-pointer: coarse)')||navigator.maxTouchPoints>0))return;
const OK='input:not([type]),input[type=text],input[type=search],input[type=number]';
const box=t=>{const e=t&&t.closest?t.closest(OK):null;return e&&!e.disabled&&!e.readOnly&&!e.closest('#kb')?e:null};
// the device keyboard stays down, so there is never a 2nd one on top of this
const hush=e=>{if(e.inputMode!=='none')e.inputMode='none'};
const hushAll=()=>d.querySelectorAll(OK).forEach(hush);
const css=d.createElement('style');
css.textContent=`#kb{position:fixed;left:0;right:0;bottom:0;z-index:90;background:#15181c;color:#f1f3f5;border-top:1px solid #343a42;padding:8px calc(6px + env(safe-area-inset-right,0px)) calc(8px + env(safe-area-inset-bottom,0px)) calc(6px + env(safe-area-inset-left,0px));font-family:-apple-system,BlinkMacSystemFont,"Helvetica Neue",Helvetica,Arial,sans-serif;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;--k:46px}
#kb[hidden]{display:none}#kb .in{max-width:820px;margin:0 auto}
#kb .top{display:flex;align-items:center;gap:10px;margin:0 3px 8px}
#kb .f{flex:0 0 auto;max-width:34%;font-size:13px;line-height:1.2;color:#a9b2bc}
#kb .v{flex:1 1 0;min-width:0;height:40px;line-height:38px;overflow:hidden;white-space:pre;font-size:17px;padding:0 12px;border:1px solid #59616b;border-radius:9px;background:#0d0f12}
#kb .v i{display:inline-block;width:2px;height:20px;margin:0 -1px;vertical-align:-4px;background:#f1f3f5;animation:kbc 1.1s steps(1) infinite}
#kb .v mark{background:#4a5562;color:inherit;border-radius:3px;padding:2px 0}
@keyframes kbc{50%{opacity:0}}@media(prefers-reduced-motion:reduce){#kb .v i{animation:none}}
#kb .r{display:flex;justify-content:center;margin-top:6px}
#kb button{flex:1 1 0;min-width:0;height:var(--k);margin:0 2.5px;padding:0;border:0;border-radius:7px;background:#3a4048;color:#f1f3f5;font:400 21px/1 inherit;font-family:inherit;font-size:21px;touch-action:none;-webkit-tap-highlight-color:transparent}
#kb button.s{background:#262b31;font-size:16px}
#kb button.dn{background:#59616b}#kb button.on{background:#f1f3f5;color:#15181c}
#kb .top button{flex:0 0 74px;height:40px;margin:0;font-size:16px;font-weight:600;background:#f1f3f5;color:#15181c}
#kb .h{flex:.5 1 0}#kb .w15{flex:1.5 1 0}#kb .w5{flex:5 1 0}#kb .w2{flex:2 1 0}
#kb .pad{max-width:420px;margin:0 auto}#kb .pad button{font-size:23px}#kb .pad button.s{font-size:16px}
#kb svg{width:24px;height:24px;vertical-align:middle;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linejoin:round;stroke-linecap:round;pointer-events:none}
@media(min-width:700px) and (min-height:700px){#kb{--k:54px}#kb .r{margin-top:8px}#kb button{margin:0 4px}}
@media(max-height:500px){#kb{--k:33px;padding-top:5px}#kb .top{margin-bottom:4px}#kb .v{height:32px;line-height:30px}#kb .top button{height:32px}#kb .r{margin-top:4px}#kb button{font-size:18px}}
html.kbo body{padding-bottom:var(--kbh,320px)!important}
html.kbo .kbt{outline:3px solid #7fb2ff;outline-offset:2px}`;
d.head.appendChild(css);
const kb=d.createElement('div');kb.id='kb';kb.hidden=true;kb.setAttribute('role','group');kb.setAttribute('aria-label','Keyboard');d.body.appendChild(kb);
let cur=null,buf='',pos=0,all=false,sent=false,mode='abc',sh=0,lastSh=0,rep=null;
const ICB='<svg viewBox="0 0 24 24"><path d="M8.5 5H20a1.5 1.5 0 0 1 1.5 1.5v11A1.5 1.5 0 0 1 20 19H8.5L2.5 12Z M11.5 9l6 6M17.5 9l-6 6"/></svg>',ICS='<svg viewBox="0 0 24 24"><path d="M12 4L4 12.5H8.5V19H15.5V12.5H20Z"/></svg>';
const isNum=()=>cur.type==='number',cap=()=>cur.getAttribute('autocapitalize')||'sentences';
const name=()=>{const l=cur.labels&&cur.labels[0];if(cur.getAttribute('aria-label'))return cur.getAttribute('aria-label').replace(/, yours$/,'');if(!l)return cur.placeholder||'';const c=l.cloneNode(true);c.querySelectorAll('input,select').forEach(x=>x.remove());return c.textContent.trim()||cur.placeholder||''};
const esc=t=>t.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
const autoSh=()=>{if(sh===2||!cur)return;const b=all?'':buf.slice(0,pos),c=cap();sh=c==='characters'||(c!=='off'&&c!=='none'&&(b===''||(c==='words'?/[\s\d(]$/.test(b):/[.?!]\s+$/.test(b))))?1:0};
const K=(k,t,c,l)=>`<button type="button" tabindex="-1" data-k="${esc(k)}"${c?` class="${c}"`:''}${l?` aria-label="${l}"`:''}>${t}</button>`;
const row=t=>[...t].map(c=>K(c,esc(c))).join('');
const nextOf=()=>{const g=cur.closest('.form,table,.elas');if(!g)return null;const L=[...g.querySelectorAll(OK)].filter(e=>!e.disabled&&!e.readOnly);return L[L.indexOf(cur)+1]||null};
function draw(){
  const U=t=>sh?t.toUpperCase():t,nx=nextOf(),ent=nx?K('next','Next','s w2'):K('done','Done','s w2');let h;
  if(mode==='num'){const side=isNum()?'':K('abc','ABC','s');
    h='<div class="pad"><div class="r">'+row('123')+'</div><div class="r">'+row('456')+'</div><div class="r">'+row('789')+'</div><div class="r">'+K('.','.')+K('0','0')+K('del',ICB,'s','Delete')+'</div><div class="r">'+side+ent+'</div></div>'}
  else if(mode==='sym')h='<div class="r">'+row('1234567890')+'</div><div class="r">'+row('-/:;()°&@"')+'</div><div class="r">'+row('.,?!\'+=%#*')+'</div><div class="r"><span class="w15"></span>'+row('_[]{}<>')+K('del',ICB,'s w15','Delete')+'</div><div class="r">'+K('abc','ABC','s w15')+K(' ','space','s w5')+ent+'</div>';
  else h='<div class="r">'+row('1234567890')+'</div><div class="r">'+row(U('qwertyuiop'))+'</div><div class="r"><span class="h"></span>'+row(U('asdfghjkl'))+'<span class="h"></span></div><div class="r">'+K('sh',ICS,'s w15'+(sh?' on':''),sh===2?'Caps lock on':'Shift')+row(U('zxcvbnm'))+K('del',ICB,'s w15','Delete')+'</div><div class="r">'+K('sym','#+=','s w15')+K(' ','space','s w5')+K('.','.','s')+ent+'</div>';
  kb.innerHTML='<div class="in"><div class="top"><span class="f">'+esc(name())+'</span><div class="v" aria-hidden="true"></div>'+K('done','Done')+'</div>'+h+'</div>';show()}
function show(){const v=kb.querySelector('.v');if(!v)return;v.innerHTML=all&&buf?'<mark>'+esc(buf)+'</mark>':esc(buf.slice(0,pos))+'<i></i>'+esc(buf.slice(pos));const c=v.querySelector('i');v.scrollLeft=c?Math.max(0,c.offsetLeft-v.offsetLeft-v.clientWidth+30):0}
function put(){const v=isNum()?buf.replace(/\.$/,''):buf;cur.value=v;sent=true;try{if(d.activeElement===cur)cur.setSelectionRange(pos,pos)}catch(e){}cur.dispatchEvent(new Event('input',{bubbles:true}))}
function type(c){if(all){buf='';pos=0;all=false}const m=cur.maxLength;if(m>0&&buf.length>=m)return;if(isNum()&&(!/[\d.]/.test(c)||(c==='.'&&buf.includes('.'))))return;buf=buf.slice(0,pos)+c+buf.slice(pos);pos+=c.length;put();const o=sh;if(sh===1)sh=0;autoSh();o!==sh&&mode==='abc'?draw():show()}
function del(){if(all){buf='';pos=0;all=false}else if(pos>0){buf=buf.slice(0,pos-1)+buf.slice(pos);pos--}else return;put();const o=sh;if(sh===1)sh=0;autoSh();o!==sh&&mode==='abc'?draw():show()}
// change is what a page hears when a box is left. It may redraw the box, so boxes are found again by id afterward
function commit(){if(cur&&sent){sent=false;cur.dispatchEvent(new Event('change',{bubbles:true}))}hushAll()}
function open(el){
  if(cur&&cur!==el){const id=el.id;cur.classList.remove('kbt');commit();if(!el.isConnected&&id)el=d.getElementById(id)||el}
  const same=cur===el;cur=el;hush(el);el.classList.add('kbt');buf=el.value;
  const stock=el.dataset.stock!=null&&el.value===el.dataset.stock;
  let p=null;try{if(d.activeElement===el)p=el.selectionStart}catch(e){}
  all=!same&&buf!==''&&(isNum()||stock);pos=all||p==null?buf.length:p;
  if(!same){mode=isNum()||el.dataset.pad==='num'?'num':'abc';sh=0}
  autoSh();kb.hidden=false;draw();d.documentElement.classList.add('kbo');
  const H=kb.offsetHeight;d.documentElement.style.setProperty('--kbh',H+20+'px');
  if(d.activeElement!==el)try{el.focus({preventScroll:true})}catch(e){}
  const r=el.getBoundingClientRect(),free=w.innerHeight-H;if(r.top<56||r.bottom>free-16)w.scrollBy(0,(r.top+r.bottom)/2-free/2)}
function close(){if(!cur)return;const e=cur;clearTimeout(rep);e.classList.remove('kbt');commit();cur=null;sent=false;kb.hidden=true;d.documentElement.classList.remove('kbo');try{if(d.activeElement&&d.activeElement.matches(OK))d.activeElement.blur()}catch(x){}}
function act(k){if(!cur)return;if(k==='del')del();else if(k==='sh'){const t=Date.now();sh=sh===2?0:sh&&t-lastSh<400?2:sh?0:1;if(sh===0&&t-lastSh<400)sh=2;lastSh=t;draw()}else if(k==='sym'||k==='abc'){mode=k;autoSh();draw()}else if(k==='done')close();else if(k==='next'){const n=nextOf();n?open(n):close()}else type(k)}
const up=()=>{clearTimeout(rep);kb.querySelectorAll('.dn').forEach(b=>b.classList.remove('dn'))};
kb.addEventListener('pointerdown',e=>{e.preventDefault();const b=e.target.closest('button');up();if(!b)return;const k=b.dataset.k;b.classList.add('dn');if(k==='done'||k==='next')return;act(k);if(k==='del'){const go=()=>{act('del');rep=setTimeout(go,75)};rep=setTimeout(go,420)}});
kb.addEventListener('pointerup',e=>{const b=e.target.closest('button'),k=b&&b.dataset.k,was=b&&b.classList.contains('dn');up();if(was&&(k==='done'||k==='next'))setTimeout(()=>act(k),0)});
['pointercancel','pointerleave'].forEach(t=>kb.addEventListener(t,up));
kb.addEventListener('touchstart',e=>e.preventDefault(),{passive:false});
kb.addEventListener('mousedown',e=>e.preventDefault());
kb.addEventListener('click',e=>{e.stopPropagation();const b=e.target.closest('button');if(b&&e.detail===0)act(b.dataset.k)});   // VoiceOver
['touchstart','pointerdown'].forEach(t=>d.addEventListener(t,e=>{const b=box(e.target);if(b)hush(b)},{capture:true,passive:true}));
d.addEventListener('click',e=>{if(kb.contains(e.target))return;const b=box(e.target);if(b)open(b);else if(cur&&!(e.target.closest&&e.target.closest('label')))close()},true);
d.addEventListener('focusin',e=>{const b=box(e.target);if(b&&b!==cur&&!kb.contains(e.target))setTimeout(()=>{if(d.activeElement===b&&cur!==b)open(b)},0)});
// a keyboard case on an iPad still types, and this follows along
d.addEventListener('input',e=>{if(e.isTrusted&&e.target===cur){buf=cur.value;all=false;sent=true;let p=null;try{p=cur.selectionStart}catch(x){}pos=p==null?buf.length:p;autoSh();draw()}});
w.addEventListener('pagehide',()=>{if(cur&&sent)cur.dispatchEvent(new Event('change',{bubbles:true}))});
w.addEventListener('resize',()=>{if(cur)d.documentElement.style.setProperty('--kbh',kb.offsetHeight+20+'px')});
hushAll();
})();
