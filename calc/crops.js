// Crops tab: overview table + one calculator page per crop.
// Numbers from PlantList, PlantTraitList, HydroponicHelper, PlantHarvest, ModuleHelper, MachineHydroponic [code].
(function(){
const $=id=>document.getElementById(id);
const rhe=x=>{const f=Math.floor(x),d=x-f;if(Math.abs(d-0.5)<1e-9)return f%2===0?f:f+1;return Math.round(x)}; // C# Math.Round / Mathf.RoundToInt
const raz=x=>x<0?-Math.round(-x):Math.round(x); // MidpointRounding.AwayFromZero
const rs=r=>r<=0?0:Math.pow(r,0.75);
const rp=(p,r)=>r<=0?0:Math.max(-99.99,p*rs(r));
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const pct=(x,d=0)=>(x>=0?'+':'')+x.toFixed(d)+'%';

// ---- traits [code: PlantTraitList] ----
// pairs share an exclusive group: positive rank = first trait, negative = second
const PAIRS=[
 {g:'growth',name:'Growth',pos:['fast_grower','Fast grower',4],neg:['slow_grower','Slow grower',-3],stat:'GROWTH_SPEED',p:25},
 {g:'yield',name:'Yield',pos:['bountiful','Bountiful',4],neg:['sparse','Sparse',-3],stat:'HARVEST_QUANTITY',p:20},
 {g:'water',name:'Water',pos:['drought_resistant','Drought resistant',2],neg:['thirsty','Thirsty',-1],stat:'WATER_USE',p:-25},
 {g:'resilience',name:'Resilience',pos:['hardy','Hardy',3],neg:['frail','Frail',-2],stat:'CONTAMINANT_SENSITIVITY',p:-30},
 {g:'seeds',name:'Seeds',pos:['fertile','Fertile',2],neg:['infertile','Infertile',-1],stat:'SEED_YIELD',p:25,need:'seeds'},
 {g:'nutrition',name:'Calories',pos:['nutritious','Nutritious',3],neg:['nutrient_poor','Nutrient-poor',-2],stat:'CALORIES',p:25},
 {g:'taste',name:'Taste (price)',pos:['delicious','Delicious',3],neg:['unappetizing','Unappetizing',-2],stat:'PRICE',p:15},
 {g:'potency',name:'Potency',pos:['potent','Potent',3],neg:['weak','Weak',-2],stat:'ACTIVES',p:25,need:'actives'},
 {g:'water_quality',name:'Water quality',pos:['purifying','Purifying',3],neg:['polluting','Polluting',-2]}];
const SINGLES=[
 {id:'edible',name:'Edible',c:2,max:1},
 {id:'perennial',name:'Perennial',c:5,max:1},
 {id:'dense',name:'Dense (durability +25%)',c:3,max:10,need:'durable'},
 {id:'production_caffeine',name:'Caffeine',c:3,max:10,ml:2},
 {id:'production_coffee_mush',name:'Coffee mush',c:2,max:10,ml:10},
 {id:'production_dream_cap_mush',name:'Dream cap mush',c:4,max:10,ml:2}];
const GENOME={simple_genome:-4,complex_genome:4};
const CPX={};PAIRS.forEach(p=>{CPX[p.pos[0]]=p.pos[2];CPX[p.neg[0]]=p.neg[2]});SINGLES.forEach(s=>CPX[s.id]=s.c);
const NAME={};PAIRS.forEach(p=>{NAME[p.pos[0]]=p.pos[1];NAME[p.neg[0]]=p.neg[1]});SINGLES.forEach(s=>NAME[s.id]=s.name);NAME.simple_genome='Simple genome';NAME.complex_genome='Complex genome';

// stat % per rank for each trait
const STAT={};PAIRS.forEach(p=>{if(p.stat){STAT[p.pos[0]]={[p.stat]:p.p};STAT[p.neg[0]]={[p.stat]:-p.p}}});
STAT.drought_resistant={WATER_USE:-25};STAT.thirsty={WATER_USE:25};STAT.hardy={CONTAMINANT_SENSITIVITY:-30};STAT.frail={CONTAMINANT_SENSITIVITY:30};
STAT.perennial={HARVEST_QUANTITY:-25,GROWTH_SPEED:-20,SEED_YIELD:-50};
function mult(t,stat){let m=1;for(const[k,r]of Object.entries(t)){const p=(STAT[k]||{})[stat];if(p&&r>0)m*=1+rp(p,r)/100}return Math.max(0.000100016594,m)}

// ---- crops [code: PlantList] ----
// lvl/rng = mineral band centre/half-width in bp of the water; use = µL minerals per check; eff = contaminant effect
const CR=[
 {id:'nutrifruit',n:'Nutrifruit',req:23,y:5,lvl:150,rng:100,use:50,eff:1.0,w:100,seeds:true,
  t:{complex_genome:2,fast_grower:2,nutritious:1,bountiful:2,hardy:1,infertile:10},mod:{k:'farm_module_nutrifruit',n:'Nutrifruit modules',max:6,note:'+1 fruit each'}},
 {id:'kotton',n:'Kotton',req:32,y:9,lvl:350,rng:150,use:75,eff:1.26,w:176,seeds:true,
  t:{bountiful:3,thirsty:2,frail:2,slow_grower:1},mod:{k:'farm_module_kotton_loom',n:'Kotton loom',max:1,note:'fibre comes out as fabric'}},
 {id:'dream',n:'Dream Cap',req:28,y:8,lvl:250,rng:75,use:30,eff:1.01,w:100,seeds:true,actives:true,
  t:{production_dream_cap_mush:1,weak:1,fertile:1},mod:{k:'farm_module_dream_cap',n:'Neutralizer modules',max:6,note:'+2 caps each, comestible, no mush'},mod2:{k:'farm_module_nightmare_cap',n:'Nightmare module',max:1,note:'nightmare caps (ignored with a neutralizer)'}},
 {id:'coffee',n:'Coffee',req:21,y:8,lvl:250,rng:75,use:30,eff:1.01,w:100,seeds:false,ownSeed:true,actives:true,
  t:{production_caffeine:1,production_coffee_mush:1,potent:1}},
 {id:'fillerweed',n:'Fillerweed',req:11,y:4,lvl:100,rng:100,use:75,eff:0,w:287,seeds:true,
  t:{simple_genome:2,edible:1,unappetizing:1,hardy:3,bountiful:2,fast_grower:2,thirsty:3,nutrient_poor:2},mod:{k:'farm_module_fillerweed_production',n:'Fillerweed production module',max:1,note:'+4 weed, no seeds'}},
 {id:'hydroreed',n:'Hydroreed',req:18,y:0,lvl:100,rng:100,use:25,eff:0,w:20,seeds:true,durable:true,
  t:{purifying:4,dense:1,hardy:1},mod:{k:'farm_module_hydroreed_filter',n:'Hydroreed filter modules',max:6,note:'1 filter each per harvest'}},
 {id:'bloomberry',n:'Bloomberry',req:18,y:8,lvl:200,rng:75,use:50,eff:1.25,w:100,seeds:false,refruit:10,
  t:{perennial:1,edible:1}}];
const CONT=[0.45,0.75,2,6,20];

// ---- state ----
let S={crop:'overview',Q:0,E:0,P:0,L:20,tabs:'',health:'',traits:{},mods:{}};
try{Object.assign(S,JSON.parse(localStorage.getItem('ps_crops')||'{}'))}catch(e){}
{const m=location.hash.match(/^#crops-(\w+)/);if(m)S.crop=m[1]}
const save=()=>{try{localStorage.setItem('ps_crops',JSON.stringify(S))}catch(e){}};
const traitsOf=c=>S.traits[c.id]||{...c.t};

// ---- machine [code: ModuleHelper.ApplyBasicModuleEffect, hydro base speed 8, power 8, perf and quality ratio 2] ----
const speedAt=P=>Math.max(0,Math.trunc(8+Math.trunc(8*P/2)/100));
const powerAt=E=>Math.max(1,8-Math.trunc(8*E/100)); // no efficiency ratio on the hydro
const adjQ=Q=>Math.trunc(Q/2);

function split(count,h,reduce,huge,aq){ // PlantHarvest.SplitByHealth
 const r={small:0,normal:0,large:0,huge:0};const m=f=>rhe(count*f);
 if(h<=15){if(reduce)count=m(0.5);r.small=count}
 else if(h<=30){if(reduce)count=m(0.65);r.small=Math.trunc(count*0.7);r.normal=count-r.small}
 else if(h<=50){if(reduce)count=m(0.8);r.small=Math.trunc(count*0.3);r.normal=count-r.small}
 else if(h<=70){if(reduce)count=m(0.9);r.normal=count}
 else if(h<=80){r.normal=Math.trunc(count*0.8);r.large=count-r.normal}
 else if(h<=90){r.normal=Math.trunc(count*0.3);r.large=count-r.normal}
 else if(!huge||h<=95)r.large=count;
 else if(h<=99&&aq<=50){r.large=Math.trunc(count*0.5);r.huge=count-r.large}
 else r.huge=Math.max(count,0);
 return r}

function stats(c,t,Q){
 const g=mult(t,'GROWTH_SPEED'),per=(t.perennial||0)>0;
 const req=Math.max(1,rhe(c.req/g));
 const reBase=c.refruit||Math.max(1,rhe(c.req*50/100));const refr=per?Math.max(1,rhe(reBase/g)):0;
 const base=raz(c.y*mult(t,'HARVEST_QUANTITY'));
 const count=raz(base+base*(adjQ(Q)/100));
 return{req,refr,base,count,w:rhe(c.w*mult(t,'WATER_USE')),sens:mult(t,'CONTAMINANT_SENSITIVITY'),seed:mult(t,'SEED_YIELD'),
  cal:mult(t,'CALORIES'),lo:c.lvl-c.rng,hi:c.lvl+c.rng,per}}

// what a harvest gives: produce lines + seed outputs (each own-seed output becomes floor(m) + frac chance copies)
function harvest(c,t,st,h,Q){
 const mods=S.mods[c.id]||{},m1=+(mods.a||0),m2=+(mods.b||0),aq=adjQ(Q);const out=[];let seedOuts=0,seedOutsMax=0,seedNote='';
 const sz=(s,names)=>['small','normal','large','huge'].forEach((k,i)=>{if(s[k])out.push([s[k],names[i]])});
 if(c.id==='nutrifruit'){sz(split(st.count+m1,h,false,true,aq),['small nutrifruit (8)','nutrifruit (12)','large nutrifruit (18)','huge nutrifruit (32)']);seedOuts=seedOutsMax=3}
 else if(c.id==='kotton'){const s=split(st.count,h,true,false,aq);if(m1)out.push([s.small+s.normal+s.large,'kotton fabric']);else sz(s,['small kotton','kotton','large kotton']);
  if(h<=50){seedOuts=seedOutsMax=1}else if(h<=80){seedOuts=1.5;seedOutsMax=2;seedNote='1 or 2 (50 %)'}else seedOuts=seedOutsMax=2}
 else if(c.id==='dream'){const s=split(st.count+2*m1,h,true,false,aq);const nm=!m1&&m2;
  if(nm)out.push([s.small+s.normal+s.large,'nightmare caps']);else sz(s,m1?['small caps (comestible)','caps (comestible)','large caps (comestible)']:['small dream caps','dream caps (23)','large dream caps']);seedOuts=seedOutsMax=1}
 else if(c.id==='coffee'){let n=st.count;const f=h<=15?0.5:h<=30?0.6:h<=50?0.7:h<=70?0.8:1;if(f<1)n=rhe(n*f);n=Math.max(1,n);
  out.push([n,'coffee beans']);seedNote='none extra: the beans are the seeds'}
 else if(c.id==='fillerweed'){const n=st.count+(m1?4:0);out.push([Math.max(1,n-1),'fillerweed (11)']);out.push([1,'small fillerweed (7)']);
  if(!m1){seedOuts=1.5;seedOutsMax=2;seedNote='1, 50 % for a 2nd'}else seedNote='none with the production module'}
 else if(c.id==='hydroreed'){if(m1)out.push([m1,'hydroreed filters']);seedOuts=1.5;seedOutsMax=2;seedNote='1, 50 % for a 2nd'}
 else if(c.id==='bloomberry'){out.push([Math.max(1,st.count),'bloomberries']);seedNote='none (the plant stays)'}
 const m=st.seed,lo=Math.floor(seedOuts===1.5?1:seedOuts)*Math.floor(m),fr=m-Math.floor(m),hi=seedOutsMax*(Math.floor(m)+(fr>=0.01?1:0));
 return{out,seedExp:seedOuts*m,seedLo:lo,seedHi:Math.max(lo,hi),seedNote,m}}

// minerals + water over one grow in a container (clean water apart from minerals); refills with the same mix when it runs dry
function simulate(c,st,speed,L,tabs,nights){
 const W0=L*1e6,M0=tabs*15000;let W=W0,M=M0,dmg=0,refills=0,firstOut=0,dry=0;const w=st.w*1000;
 for(let n=1;n<=nights;n++){
  if(W+M<w){W=W0;M=M0;refills++;if(!dry)dry=n-1}
  for(let i=0;i<speed;i++){const bp=M<=0?0:W<=0?1e6:Math.trunc(M*10000/W);
   if(bp<st.lo){dmg+=1;if(!firstOut)firstOut=n}else if(bp>st.hi){dmg+=0.5;if(!firstOut)firstOut=n}M=Math.max(0,M-c.use)}
  const tot=W+M,f=Math.min(1,w/tot);W-=W*f;M-=M*f}
 return{dmg,refills,firstOut,dry:dry||Math.floor((W0+M0)/w)}}

// ---- rendering ----
function nav(){
 $('cr_nav').innerHTML=['overview',...CR.map(c=>c.id)].map(id=>{const c=CR.find(x=>x.id===id);return `<label><input type="radio" name="cr_nav" value="${id}"${S.crop===id?' checked':''}><span>${c?c.n:'Overview'}</span></label>`}).join('');
 $('cr_nav').onchange=e=>{S.crop=e.target.value;save();build()}}

function overview(){
 const tb=(c,st)=>{const L=S.L,lo=Math.max(0,Math.ceil(L*st.lo/150-1e-9)),hi=Math.floor(L*st.hi/150+1e-9),mid=Math.min(hi,Math.max(lo,Math.round(L*c.lvl/150)));
  return lo>hi?'<span class="warn">none fits</span>':`<b>${mid}</b> <span class="muted">(${lo}–${hi})</span>`};
 $('cr_body').innerHTML=`<div class="card"><div class="row"><span>Container</span><div class="radios" id="cr_L">${CONT.map(v=>`<label><input type="radio" name="cr_L" value="${v}"${S.L==v?' checked':''}><span>${v} L</span></label>`).join('')}</div></div>
 <div class="scroll"><table><tr><th>Crop</th><th>Growth</th><th>Nights @8</th><th>Yield</th><th>Water/night</th><th>Minerals OK</th><th>Tablets for ${S.L} L</th><th>Mineral use/night</th><th>1 tablet lasts</th><th>Sensitivity</th><th>Dirty-water damage</th></tr>
 ${CR.map(c=>{const st=stats(c,c.t,0),use=c.use*8;return `<tr><td>${c.n}</td><td>${st.req}${st.refr?'/'+st.refr:''}</td><td>${Math.ceil(st.req/8)}${st.refr?'/'+Math.ceil(st.refr/8):''}</td><td>${st.base}</td><td>${st.w} mL</td><td>${(st.lo/100).toFixed(2)}–${(st.hi/100).toFixed(2)}%</td><td>${tb(c,st)}</td><td>${(use/1000).toFixed(2)} mL</td><td>${Math.floor(15000/use)} nights</td><td>×${st.sens.toFixed(2)}</td><td>${c.eff?'×'+c.eff:'none'}</td></tr>`}).join('')}</table></div>
 <p class="note">Innate traits, no modules. Pick a crop above for the calculator. Tablets: one nutrient tablet adds 15 mL of minerals; the mineral % is minerals ÷ water. Sensitivity sets when dirty water starts to hurt (×1 = above 0.10 % of heavy metal, chemical, microbes or organic waste); dirty-water damage multiplies the health lost once it does.</p></div>`;
 $('cr_L').onchange=e=>{S.L=+e.target.value;save();overview()}}

function build(){
 nav();const c=CR.find(x=>x.id===S.crop);if(!c){overview();return}
 const num=(id,v,lab,extra='')=>`<label><span>${lab}</span><input type="number" id="${id}" value="${v}" step="1" ${extra}></label>`;
 const mods=S.mods[c.id]||{};
 const modRow=(m,k)=>m?(m.max===1?`<label><span>${m.n} <span class="muted" style="font-size:12px">(${m.note})</span></span><input type="checkbox" id="cr_mod${k}"${+mods[k]?' checked':''}></label>`
  :num('cr_mod'+k,mods[k]||0,`${m.n} <span class="muted" style="font-size:12px">(${m.note})</span>`,`min="0" max="${m.max}" style="width:56px"`)):'';
 $('cr_body').innerHTML=`<div class="grid"><div>
 <div class="card"><h3 style="margin-top:0">Hydroponic</h3>
  <label><span>Q / E / P</span><span><input type="number" id="cr_Q" value="${S.Q}" style="width:56px"> <input type="number" id="cr_E" value="${S.E}" style="width:56px"> <input type="number" id="cr_P" value="${S.P}" style="width:56px"></span></label>
  ${modRow(c.mod,'a')}${modRow(c.mod2,'b')}
  <p class="note">Module totals as the hydro shows them (farm modules' own stats included). The farm-module boxes only add their harvest effect.</p>
  <h3>Water</h3>
  <div class="row"><span>Container</span><div class="radios" id="cr_L">${CONT.map(v=>`<label><input type="radio" name="cr_L2" value="${v}"${S.L==v?' checked':''}><span>${v} L</span></label>`).join('')}</div></div>
  ${num('cr_tabs',S.tabs,'Nutrient tablets in it','placeholder="auto" style="width:70px" min="0"')}
  ${num('cr_h',S.health,'Health at harvest','placeholder="auto" style="width:70px" min="0" max="100"')}
  <p class="note">Leave "auto" to use the suggested tablets and the health the water sim predicts (clean water apart from minerals; dirty water: Water tab).</p>
 </div>
 <div class="card" style="margin-top:16px"><h3 style="margin-top:0">Traits <a href="#" id="cr_reset" style="color:var(--accent);font-weight:400;font-size:12px;margin-left:8px">reset to innate</a></h3><div id="cr_traits"></div></div>
 </div><div class="card" id="cr_out"></div></div>`;
 const rd=()=>{S.Q=+$('cr_Q').value||0;S.E=+$('cr_E').value||0;S.P=+$('cr_P').value||0;S.tabs=$('cr_tabs').value;S.health=$('cr_h').value;
  const md={};['a','b'].forEach(k=>{const e=$('cr_mod'+k);if(e)md[k]=e.type==='checkbox'?(e.checked?1:0):Math.max(0,+e.value||0)});S.mods[c.id]=md;save();calc(c)};
 ['cr_Q','cr_E','cr_P','cr_tabs','cr_h','cr_moda','cr_modb'].forEach(id=>{const e=$(id);if(e)e.oninput=e.onchange=rd});
 $('cr_L').onchange=e=>{S.L=+e.target.value;save();calc(c)};
 $('cr_reset').onclick=e=>{e.preventDefault();delete S.traits[c.id];save();traitsUI(c);calc(c)};
 traitsUI(c);calc(c)}

function traitsUI(c){
 const t=traitsOf(c),inn=c.t,active=Object.keys(t).some(k=>k.startsWith('production_')&&t[k]>0);
 const okNeed=n=>!n||(n==='seeds'&&c.seeds)||(n==='actives'&&active)||(n==='durable'&&c.durable);
 const lab=(k,r)=>r>0?`${NAME[k]}${r>1?' '+r:''}`:'—';
 let h='<table class="lt" style="font-size:13px;width:auto">';
 for(const p of PAIRS){if(!okNeed(p.need))continue;const v=(t[p.pos[0]]||0)-(t[p.neg[0]]||0),iv=(inn[p.pos[0]]||0)-(inn[p.neg[0]]||0);
  const cur=v>0?lab(p.pos[0],v):v<0?lab(p.neg[0],-v):'—';
  h+=`<tr><td class="muted">${p.name}</td><td><button class="act sm" data-g="${p.g}" data-d="-1">−</button> <b style="display:inline-block;min-width:125px;text-align:center">${cur}</b> <button class="act sm" data-g="${p.g}" data-d="1">+</button><div class="muted" style="font-size:11px;text-align:center">${v!==iv?'innate: '+(iv>0?lab(p.pos[0],iv):iv<0?lab(p.neg[0],-iv):'none'):''}</div></td></tr>`}
 for(const s of SINGLES){if(!okNeed(s.need))continue;const r=t[s.id]||0,ir=inn[s.id]||0;
  h+=`<tr><td class="muted">${s.name}</td><td><button class="act sm" data-s="${s.id}" data-d="-1">−</button> <b style="display:inline-block;min-width:125px;text-align:center">${r||'—'}</b> <button class="act sm" data-s="${s.id}" data-d="1">+</button><div class="muted" style="font-size:11px;text-align:center">${r!==ir?'innate: '+(ir||'none'):''}</div></td></tr>`}
 for(const k of Object.keys(GENOME))if(inn[k])h+=`<tr><td class="muted">Genome</td><td style="text-align:center">${NAME[k]} ${inn[k]} (locked)</td></tr>`;
 $('cr_traits').innerHTML=h+'</table><p class="note">− / + step through the pair: past zero it flips to the opposite trait (fast ↔ slow grower). Fertile / infertile need a crop that returns seeds; potent / weak need an active ingredient; dense only does something on hydroreed.</p>';
 $('cr_traits').onclick=e=>{const b=e.target.closest('button');if(!b)return;const t2={...traitsOf(c)},d=+b.dataset.d;
  if(b.dataset.g){const p=PAIRS.find(x=>x.g===b.dataset.g);let v=(t2[p.pos[0]]||0)-(t2[p.neg[0]]||0)+d;v=Math.max(-10,Math.min(10,v));delete t2[p.pos[0]];delete t2[p.neg[0]];if(v>0)t2[p.pos[0]]=v;if(v<0)t2[p.neg[0]]=-v}
  else{const s=SINGLES.find(x=>x.id===b.dataset.s);const v=Math.max(0,Math.min(s.max,(t2[s.id]||0)+d));if(v)t2[s.id]=v;else delete t2[s.id]}
  S.traits[c.id]=t2;save();traitsUI(c);calc(c)}}

function calc(c){
 const t=traitsOf(c),Q=S.Q,E=S.E,P=S.P,st=stats(c,t,Q),speed=speedAt(P),power=powerAt(E),L=S.L;
 const nightsFor=(req,p)=>{const s=speedAt(p);return s>0?Math.ceil(req/s):Infinity};
 const nights=nightsFor(st.req,P),rn=st.per?nightsFor(st.refr,P):0;
 // tablets
 const tLo=Math.max(0,Math.ceil(L*st.lo/150-1e-9)),tHi=Math.floor(L*st.hi/150+1e-9),tMid=Math.min(tHi,Math.max(tLo,Math.round(L*c.lvl/150)));
 const tabs=S.tabs!==''&&S.tabs!=null?Math.max(0,+S.tabs):Math.max(0,tMid);
 const sim=simulate(c,st,speed,L,tabs,nights);
 const simHealth=Math.max(0,100-Math.ceil(sim.dmg));
 const health=S.health!==''&&S.health!=null?Math.max(0,Math.min(100,+S.health)):simHealth;
 const hv=harvest(c,t,st,health,Q);
 let h=`<div class="muted">${c.n} · speed ${speed} · ${power} power/night</div>`;
 h+=`<div class="big" style="font-size:26px">${nights===Infinity?'never':nights+' night'+(nights>1?'s':'')}${st.per?` <span style="font-size:15px;font-weight:400">then every ${rn} night${rn>1?'s':''}</span>`:''}</div>`;
 h+=`<table style="margin-top:6px">`;
 const row=(k,v)=>h+=`<tr><td>${k}</td><td>${v}</td></tr>`;
 row('Progress needed',`${st.req}${st.per?' (refruit '+st.refr+')':''}`);
 row('<b>Produce</b>',hv.out.length?hv.out.map(([n,k])=>`<b>${n}</b> ${k}`).join('<br>'):'<span class="muted">none</span>');
 row('<b>Seeds</b>',hv.seedNote==='none (the plant stays)'||hv.seedNote.startsWith('none')?`<span class="muted">${hv.seedNote}</span>`:
  `<b>${hv.seedLo===hv.seedHi?hv.seedLo:hv.seedLo+'–'+hv.seedHi}</b> <span class="muted">(≈${hv.seedExp.toFixed(2)} avg${hv.seedNote?'; '+hv.seedNote:''}${Math.abs(hv.m-1)>1e-6?'; seed yield ×'+(hv.m<0.001?'0':hv.m.toFixed(2)):''})</span>`);
 row('Health at harvest',`${health}${S.health!==''&&S.health!=null?' <span class="muted">(typed)</span>':' <span class="muted">(sim)</span>'}`);
 row('Water',`${st.w} mL/night · ${nights===Infinity?'—':(st.w*nights/1000).toFixed(2)+' L per grow'}`);
 row('Minerals',`band ${(st.lo/100).toFixed(2)}–${(st.hi/100).toFixed(2)}% · ${(c.use*speed/1000).toFixed(2)} mL/night · ${(c.use*speed*Math.min(nights,999)/15000).toFixed(1)} tablets' worth per grow`);
 row('Power',`${power}/night · ${nights===Infinity?'—':power*nights+' per grow'}`);
 h+='</table>';
 // water sim
 h+=`<h3>${L} L container</h3><table>`;
 row('Tablets',tLo>tHi?'<span class="warn">no whole number fits this band</span>':`${tabs}${S.tabs!==''&&S.tabs!=null?'':' (auto)'} <span class="muted">· in band with ${tLo}–${tHi}</span>`);
 row('Lasts',`${sim.dry} night${sim.dry!==1?'s':''} of water${sim.refills?` <span class="warn">· refill ${sim.refills}× this grow</span>`:' <span class="good">· enough for the whole grow</span>'}`);
 row('Minerals in band',sim.firstOut?`<span class="warn">until night ${sim.firstOut-1}</span> · ${Math.ceil(sim.dmg)} health lost`:'<span class="good">whole grow</span>');
 h+='</table>';
 // breakpoints: performance
 const steps=(fn,from,to)=>{const r=[];let last;for(let x=from;x<=to;x++){const v=fn(x);if(v!==last){r.push([x,v]);last=v}}return r};
 const pRows=steps(p=>nightsFor(st.req,p)+(st.per?'/'+nightsFor(st.refr,p):''),0,700);
 const curN=nights+(st.per?'/'+rn:'');
 h+=`<h3>Performance → nights</h3><table><tr><th>Perf</th><th>Speed</th><th>Nights${st.per?' (first/refruit)':''}</th><th>Minerals/night</th><th>Water per grow</th></tr>`;
 const shown=pRows.slice(0,8);
 for(const[p,v]of shown){const n=nightsFor(st.req,p),on=String(v)===curN;
  h+=`<tr${on?' style="font-weight:700"':''}><td>${p}+</td><td>${speedAt(p)}</td><td>${v}</td><td>${(c.use*speedAt(p)/1000).toFixed(2)} mL</td><td>${(st.w*n/1000).toFixed(2)} L</td></tr>`}
 h+=`</table>`;
 const nextP=pRows.find(([p,v])=>p>P&&String(v)!==curN);
 h+=`<p class="note">${nextP?`Next saved night at perf <b>${nextP[0]}</b> (you have ${P}).`:'No faster step in range.'} Perf only counts in steps of 25 (speed = 8 + perf ÷ 25, truncated); negative perf costs 1 speed as soon as it's below 0, then 1 more per 25. Faster growth also runs more mineral checks per night, so the band matters more.</p>`;
 // quality
 if(c.y>0){
  const qRows=steps(q=>raz(st.base+st.base*(adjQ(q)/100)),0,400).slice(0,8);
  h+=`<h3>Quality → harvest count</h3><table><tr><th>Quality</th><th>Count</th></tr>${qRows.map(([q,v])=>`<tr${v===st.count?' style="font-weight:700"':''}><td>${q}+</td><td>${v}${c.id==='nutrifruit'&&(S.mods[c.id]||{}).a?' + '+(S.mods[c.id]||{}).a+' module':''}</td></tr>`).join('')}</table>`;
  const nq=qRows.find(([q,v])=>q>Q&&v>st.count);
  h+=`<p class="note">Base count ${st.base} (after traits). The hydro halves quality, then count = base × (1 + half ÷ 100), rounded. ${nq?`Next +1 at quality <b>${nq[0]}</b>.`:''}${c.id==='nutrifruit'?' <b>Huge:</b> at health 96–99 only half the fruit is huge unless quality ≥ 102; at 100 all are huge.':''}${c.id==='coffee'?' Every bean is also a seed.':''}</p>`}
 else h+=`<h3>Quality</h3><p class="note" style="margin-top:0">Does nothing for ${c.n} (no produce count).</p>`;
 // efficiency
 const eNext=steps(e=>powerAt(e),0,200).find(([e,v])=>e>E&&v<power);
 h+=`<p class="note"><b>Efficiency:</b> power = 8 − 8 × eff ÷ 100 (min 1); each 12.5 eff saves 1 power. ${eNext?`Next −1 power at eff <b>${eNext[0]}</b>.`:''}</p>`;
 // health table
 if(['nutrifruit','kotton','dream'].includes(c.id)){
  const H=[[100,'100'],[99,'96–99'],[95,'91–95'],[90,'81–90'],[80,'71–80'],[70,'51–70'],[50,'31–50'],[30,'16–30'],[15,'≤15']];
  const base=c.id==='nutrifruit'?st.count+(+(S.mods[c.id]||{}).a||0):c.id==='dream'?st.count+2*(+(S.mods[c.id]||{}).a||0):st.count;
  h+=`<h3>Health → sizes</h3><table><tr><th>Health</th><th>Small</th><th>Normal</th><th>Large</th>${c.id==='nutrifruit'?'<th>Huge</th>':''}</tr>`;
  for(const[hv2,lb]of H){const s=split(base,hv2,c.id!=='nutrifruit',c.id==='nutrifruit',adjQ(Q));const on=health<=hv2&&(H[H.findIndex(x=>x[0]===hv2)+1]?.[0]??-1)<health;
   h+=`<tr${on?' style="font-weight:700"':''}><td>${lb}</td><td>${s.small}</td><td>${s.normal}</td><td>${s.large}</td>${c.id==='nutrifruit'?`<td>${s.huge}</td>`:''}</tr>`}
  h+=`</table><p class="note">A night under the mineral band costs ${speed} health (1 per check), over it ${speed/2}. Contaminants above the line cost more (Water tab).</p>`}
 else if(c.id==='coffee')h+=`<p class="note"><b>Health:</b> beans ×1 above 70, ×0.8 at 51–70, ×0.7 at 31–50, ×0.6 at 16–30, ×0.5 at ≤15. No sizes.</p>`;
 else if(c.id==='bloomberry')h+=`<p class="note"><b>Health → berry condition</b> (per berry): >85: 60 % best, 40 % good; 56–85: 30 % best, 45 % good, 25 % poor; 26–55: 30 % good, 45 % poor, 25 % worst; ≤25: 45 % poor, 55 % worst.</p>`;
 else h+=`<p class="note"><b>Health:</b> doesn't change the ${c.n.toLowerCase()} harvest.</p>`;
 // trait effects
 const fx=[];const sensSafe=(()=>{let b=0;while(rhe((b+1)*st.sens)<=10&&b<100000)b++;return b})();
 if(c.eff)fx.push(`Dirty water: harmless up to <b>${(sensSafe/100).toFixed(2)}%</b> of each contaminant (sensitivity ×${st.sens.toFixed(2)}), damage ×${c.eff}`);else fx.push('Dirty water never hurts it');
 if(Math.abs(st.cal-1)>1e-6)fx.push(`Calories ×${st.cal.toFixed(2)}`);
 const taste=(t.delicious||0)?rp(15,t.delicious):(t.unappetizing||0)?-rp(15,t.unappetizing):0;if(taste)fx.push(`Sell price ${pct(Math.round(taste))} (edible produce)`);
 const pot=(t.potent||0)?rp(25,t.potent):(t.weak||0)?-rp(25,t.weak):0;
 for(const s of SINGLES)if(s.ml&&t[s.id])fx.push(`${s.name.replace(' production','')}: +${(s.ml*rs(t[s.id])).toFixed(2)} mL per item${pot?` (then ${pct(Math.round(pot))} on all actives)`:''}`);
 if(pot&&!SINGLES.some(s=>s.ml&&t[s.id]))fx.push(`Actives ${pct(Math.round(pot))}`);
 if(t.purifying)fx.push(`Purifying: removes ${(Math.min(0.95,0.1*rs(t.purifying))*100).toFixed(1)}% of each contaminant per night (min 1 mL), not minerals`);
 if(t.polluting)fx.push(`Polluting rank ${t.polluting}: fouls the water`);
 if(t.dense)fx.push(`Durability ${pct(rp(25,t.dense))}`);
 if(t.edible&&!['fillerweed','bloomberry'].includes(c.id))fx.push('Edible: produce becomes food (100 kcal if it had none)');
 let cx=0;const keys=new Set([...Object.keys(t),...Object.keys(c.t)]);
 for(const k of keys){const r=t[k]||0,ir=c.t[k]||0,d=r-ir,cc=CPX[k]||0;cx+=d<0?Math.abs(cc)*-d:cc*d;cx+=(GENOME[k]||0)*r}
 const odds=Math.max(5,Math.min(100,95-5*Math.max(0,cx)));
 fx.push(`Edit complexity <b>${cx}</b> → about <b>${odds}%</b> per DNA operation at heat 0 (+ the manipulator's quality; heat adds to complexity)`);
 if(t.perennial&&t.infertile)fx.push('<span class="bad">Perennial and infertile can\'t be on the same seed</span>');
 h+=`<h3>Traits do</h3><ul style="margin:0;padding-left:18px;font-size:13px;line-height:1.6">${fx.map(x=>`<li>${x}</li>`).join('')}</ul>`;
 $('cr_out').innerHTML=h}

window.renderCrops=build;
build();
})();
