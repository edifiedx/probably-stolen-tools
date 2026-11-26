// Shared by every page: helpers, the appraiser rank, the tab registry, dropdowns -> radio chips, sprite tiles.
// Each tool file calls tool({id,label,html,init,tiles,render}); the page calls start() after loading them.
// Order in start(): sections are added, init() wires handlers, selects become radios, tiles() decorate, render().
const $=id=>document.getElementById(id);
const idiv=(a,b)=>Math.trunc(a/b);
const pct=(v,p)=>idiv(v*p,100); // RNG.CalculatePercentage
const RANKS=[
 {name:'Junior',base:20,fee:[15,12,10,8,5]},
 {name:'Appraiser',base:40,fee:[18,15,12,10,0]},
 {name:'Senior',base:60,fee:[21,18,15,0,0]},
 {name:'Master',base:100,fee:[25,21,0,0,0]}];
const GRADES=['Perfect','Excellent','Good','Mediocre','Awful'];
function grade(correct,v){
 const lo=pct(correct,95),hi=pct(correct,105);
 if(v>=lo&&v<=hi)return 1;
 if(v<lo){if(v<=pct(correct,75))return 5;if(v<=pct(correct,85))return 4;if(v<=pct(correct,90))return 3;return 2}
 if(v>=pct(correct,125))return 5;if(v>=pct(correct,115))return 4;if(v>=pct(correct,110))return 3;return 2}
// Appraiser rank is one global setting (header); the save sets it when loaded.
let rank=3,blocked=[];
const UNLOCK={hand:0,rib:1,plasma:2},TYPE_ID={hand:'hand',rib:'ribwich',plasma:'plasma_fuel'};
try{const r=localStorage.getItem('ps_rank');if(r!==null)rank=+r}catch(e){}
function setRank(r){rank=r;$('g_rank').value=r;try{localStorage.setItem('ps_rank',r)}catch(e){}applyRank();TOOLS.filter(t=>t.appraisal).forEach(t=>t.render())}
// AppraisalItemRegistry.CanBlock: below Master only types older than your newest unlock can be blocked
function canBlock(t){const u=UNLOCK[t];if(u>rank)return false;if(rank>=3)return true;return u<Math.max(...Object.values(UNLOCK).filter(x=>x<=rank))}
function applyRank(){const hidden=[];
 for(const t of Object.keys(UNLOCK)){const b=document.querySelector(`#tabs button[data-t="${t}"]`);if(!b)continue;const off=UNLOCK[t]>rank||(blocked.includes(TYPE_ID[t])&&canBlock(t));
  b.style.display=off?'none':'';if(off&&UNLOCK[t]<=rank)hidden.push(t)}
 $('rank_note').textContent=hidden.length?'Hidden (blocked on your appraisal sign): '+hidden.map(t=>({hand:'hands',rib:'ribwiches',plasma:'plasma'})[t]).join(', '):'';
 const cur=document.querySelector('#tabs button.on');if(cur&&cur.style.display==='none')document.querySelector('#tabs button:not([style*="none"])').click()}
function estimateBlock(correct){
 // You estimate true × 1.05 rounded down to the nearest 10; fall back to the exact top if that leaves Perfect.
 const R=RANKS[rank],exact=pct(correct,105),lo=pct(correct,95);
 let say=Math.floor(exact/10)*10;if(grade(correct,say)!==1)say=exact;
 const pay=R.base+pct(say,R.fee[0]);
 return `<div class="muted">True value</div><div class="big">${correct}</div>
 <div style="font-size:16px">Say <b>${say}</b> → Perfect, pays <b>${pay}</b></div>
 <div class="muted" style="font-size:12px">Perfect is ${lo}–${exact} · ${R.name}: ${R.base} + ${R.fee[0]}% of your estimate${say!==exact?` · exact top ${exact} pays ${R.base+pct(exact,R.fee[0])}`:''}</div>`}
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');

// ---------- dropdowns -> radio buttons ----------
// Each <select> becomes a row of radio chips. The replacement keeps the id/class and a .value
// getter/setter (plus selectedOptions) so the render code above works unchanged; the select's
// oninput/onchange handlers move to the group and catch the radios' bubbling events.
let radioN=0;
function radioize(sel){
 const g=document.createElement('div');g.className=('radios '+sel.className).trim();if(sel.id)g.id=sel.id;
 const name='rg'+(radioN++),cur=sel.value;
 [...sel.options].forEach(o=>{const l=document.createElement('label'),i=document.createElement('input'),s=document.createElement('span');
  i.type='radio';i.name=name;i.value=o.value;i.checked=o.value===cur;s.textContent=o.text;l.append(i,s);g.append(l)});
 Object.defineProperty(g,'value',{get(){const c=g.querySelector('input:checked');return c?c.value:''},
  set(v){g.querySelectorAll('input').forEach(i=>i.checked=i.value===String(v))}});
 Object.defineProperty(g,'selectedOptions',{get(){const c=g.querySelector('input:checked');return c?[{text:c.nextSibling.textContent,value:c.value}]:[]}});
 g.oninput=sel.oninput;g.onchange=sel.onchange;
 const outer=sel.parentElement;
 if(outer&&outer.tagName==='LABEL'){ // a <label> around several radios would send clicks on its text to the first one
  const row=document.createElement('div');row.className='row'+(sel.options.length>5?' stack':'');
  while(outer.firstChild)row.append(outer.firstChild);outer.replaceWith(row)}
 sel.replaceWith(g)}

// ---------- picture tiles: crops of a sprite stack (layers bottom to top) ----------
const tileMaker=(dir,W,H)=>(layers,[x,y,w,h,s])=>`<span class="tile" style="width:${Math.round(w*s)}px;height:${Math.round(h*s)}px;background-image:${layers.slice().reverse().map(n=>`url(img/${dir}/${n}.png)`).join(',')};background-size:${W*s}px ${H*s}px;background-position:${-x*s}px ${-y*s}px"></span>`;
// spec: {selectId: [value -> layers, crop [x,y,w,h,scale], tile function]}
function decorateTiles(spec){Object.entries(spec).forEach(([id,[layers,crop,fn]])=>{const g=$(id);
 g.querySelectorAll('label').forEach(l=>l.querySelector('span').insertAdjacentHTML('afterbegin',fn(layers(l.querySelector('input').value),crop)));
 g.parentElement.classList.add('stack')})}

// ---------- tools and tabs ----------
const TOOLS=[];
function tool(t){TOOLS.push(t)}
function start(){
 const nav=$('tabs'),main=document.querySelector('main');
 for(const t of TOOLS){nav.insertAdjacentHTML('beforeend',`<button data-t="${t.id}">${t.label}</button>`);
  main.insertAdjacentHTML('beforeend',`<section id="${t.id}">${t.html}</section>`)}
 $('g_rank').innerHTML=RANKS.map((r,i)=>`<option value="${i}">${r.name}</option>`).join('');$('g_rank').value=rank;
 $('g_rank').onchange=function(){setRank(+this.value)};
 TOOLS.forEach(t=>t.init&&t.init());
 document.querySelectorAll('select').forEach(radioize);
 TOOLS.forEach(t=>t.tiles&&decorateTiles(t.tiles()));
 const btn=t=>t&&document.querySelector(`#tabs button[data-t="${t}"]`);
document.querySelectorAll('#tabs button').forEach(b=>b.onclick=()=>{document.querySelectorAll('#tabs button,section').forEach(e=>e.classList.remove('on'));b.classList.add('on');$(b.dataset.t).classList.add('on');try{localStorage.setItem('ps_tab',b.dataset.t)}catch(e){}});
 let want=location.hash.slice(1).split('-')[0];try{want=want||localStorage.getItem('ps_tab')}catch(e){}
 (btn(want)||btn('hand')||document.querySelector('#tabs button')).click();if(location.hash)setTimeout(()=>scrollTo(0,0));
 applyRank();TOOLS.forEach(t=>t.render&&t.render())}
