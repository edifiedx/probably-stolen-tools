// Water: hydroreed / purifier cycle sim with a crop check
// order matches Liquid.InitLiquid for the ones we model
const LIQ=[
 {id:'heavy_metal',name:'Heavy metal',floor:25,size:12,last:true,def:2},
 {id:'organic_waste',name:'Organic waste',floor:10,size:40,def:150},
 {id:'microplastic',name:'Microplastic',floor:18,size:25,def:40},
 {id:'microbe',name:'Microbes',floor:9,size:50,def:120},
 {id:'chemical_contaminant',name:'Chemical',floor:16,size:2,last:true,def:20},
 {id:'physical_contaminant',name:'Physical',floor:7,size:100,def:120},
 {id:'mineral',name:'Mineral',floor:7,size:30,last:true,def:48,noReed:true}];
const TRAITS={fast_grower:{GROWTH_SPEED:25},slow_grower:{GROWTH_SPEED:-25},bountiful:{HARVEST_QUANTITY:20},sparse:{HARVEST_QUANTITY:-20},
 thirsty:{WATER_USE:25},drought_resistant:{WATER_USE:-25},hardy:{SENS:-30},frail:{SENS:30},perennial:{HARVEST_QUANTITY:-25,GROWTH_SPEED:-20}};
const CROPS=[
 {n:'Nutrifruit',req:23,y:5,lvl:150,rng:100,use:50,eff:1.0,w:100,t:{fast_grower:2,bountiful:2,hardy:1,nutritious:1,infertile:10,complex_genome:2}},
 {n:'Kotton',req:32,y:9,lvl:350,rng:150,use:75,eff:1.26,w:176,t:{bountiful:3,thirsty:2,frail:2,slow_grower:1}},
 {n:'Dream Cap',req:28,y:8,lvl:250,rng:75,use:30,eff:1.01,w:100,t:{dream_cap_mush:1,weak:1,fertile:1}},
 {n:'Coffee',req:21,y:8,lvl:250,rng:75,use:30,eff:1.01,w:100,t:{caffeine:1,coffee_mush:1,potent:1}},
 {n:'Fillerweed',req:11,y:4,lvl:100,rng:100,use:75,eff:0,w:287,t:{simple_genome:2,edible:1,unappetizing:1,hardy:3,bountiful:2,fast_grower:2,thirsty:3,nutrient_poor:2}},
 {n:'Hydroreed',req:18,y:0,lvl:100,rng:100,use:25,eff:0,w:20,t:{purifying:4,dense:1,hardy:1}},
 {n:'Bloomberry',req:18,y:8,lvl:200,rng:75,use:50,eff:1.25,w:100,t:{perennial:1,edible:1},refruit:10}];
const rs=r=>r<=0?0:Math.pow(r,0.75);
function statMult(c,stat){let m=1;for(const[k,r]of Object.entries(c.t)){const p=(TRAITS[k]||{})[stat];if(p)m*=1+Math.max(-99.99,p*rs(r))/100}return Math.max(0.0001,m)}
const roundHalfEven=x=>{const f=Math.floor(x),d=x-f;if(Math.abs(d-0.5)<1e-9)return f%2===0?f:f+1;return Math.round(x)};
function cropStats(c){return{req:Math.max(1,roundHalfEven(c.req/statMult(c,'GROWTH_SPEED'))),y:Math.round(c.y*statMult(c,'HARVEST_QUANTITY')+1e-9),
 w:roundHalfEven(c.w*statMult(c,'WATER_USE')),sens:statMult(c,'SENS'),lo:c.lvl-c.rng,hi:c.lvl+c.rng}}
function dmgFor(bp){return bp<=10?0:bp<=15?15:bp<=20?20:bp<=25?30:bp<=30?40:bp<=40?60:bp<=60?80:bp<=100?160:bp<=200?320:640}

const GRADE_W=[[9990,'Pure',80],[9900,'High quality',60],[9800,'Base',40],[9600,'Ghostwater',27],[9000,'Rust',10],[-1,'Gutterflow',4]];
const gradeOf=p=>GRADE_W.find(g=>p>=g[0]);
const purity=s=>{const t=total(s);return t?Math.trunc(s.water*10000/t):0};
const total=s=>s.water+LIQ.reduce((a,l)=>a+s[l.id],0);
function dirtBonus(p){const C=[[9800,1],[9400,2],[8850,5],[8000,10],[6250,15],[3750,20]];if(p>=C[0][0])return 1;
 for(let i=1;i<C.length;i++){const[a,b]=C[i-1],[c,d]=C[i];if(p>=c)return b+(a-p)/(a-c)*(d-b)}return 20}
function purMult(q){return q>=200?0:q>=100?0.09:q>=75?0.2:q>=50?0.35:q>=25?0.65:q>=15?0.85:1}
const capOf=q=>10000-roundHalfEven(99*purMult(q));
function stepPurifier(s,q,perf){
 const t=total(s);let db=Math.max(0,dirtBonus(purity(s))+perf/100)*1.25;
 const budget=Math.trunc((Math.trunc(Math.min(t,1e7)*3/1000)+25000)*db);
 const cap=capOf(q);let left=Math.min(budget,t-s.water-Math.trunc(t*(10000-cap)/10000));if(left<=0)return 0;
 const groups={};for(const l of LIQ){if(s[l.id]>0){const k=(l.last?1e6:0)-l.size;(groups[k]=groups[k]||[]).push(l)}}
 let removed=0;
 for(const k of Object.keys(groups).map(Number).sort((a,b)=>a-b)){if(left<=0)break;const g=groups[k];
  const sum=g.reduce((a,l)=>a+s[l.id],0),take=Math.min(sum,left);let done=0;
  g.forEach((l,i)=>{let v=i===g.length-1?take-done:Math.trunc(s[l.id]*take/sum);v=Math.min(v,s[l.id]);done+=v;s[l.id]-=v});
  removed+=done;left-=done}
 s.water+=removed;return removed}
function stepReed(s,rankR,speed){
 // mineral use: 25 µL per progress point (Hydroreed), before the grow-tick purify
 s.mineral=Math.max(0,s.mineral-25*speed);
 const share=Math.min(0.95,0.1*rs(rankR)),w=s.water;let removed=0;
 for(const l of LIQ){if(l.noReed)continue;const a=s[l.id];if(a<=0)continue;
  const want=Math.max(1000,roundHalfEven(a*share));let fl=Math.trunc(w*Math.trunc(l.floor/Math.max(1,rankR))/10000);if(a<=fl)fl=a;
  const nv=Math.max(0,Math.max(fl,a-want));removed+=a-nv;s[l.id]=nv}
 s.water+=removed;return removed}
function renderWater(){
 const reed=$('w_meth').value==='reed';$('w_reedopts').style.display=reed?'':'none';$('w_puropts').style.display=reed?'none':'';
 const s={water:Math.round(+$('w_water').value*1000)};LIQ.forEach(l=>s[l.id]=Math.round(+$('w_'+l.id).value*1000));
 const n=Math.min(200,Math.max(1,+$('w_n').value)),crop=$('w_crop').value===''?null:CROPS[+$('w_crop').value];
 const head=`<tr><th>Cycle</th><th>Purity</th><th>Grade</th>${LIQ.map(l=>`<th>${l.name}</th>`).join('')}<th>Removed</th>${crop?'<th>Crop dmg/cycle</th>':''}</tr>`;
 const row=(i,rem)=>{const p=purity(s),g=gradeOf(p);let dm='';
  if(crop){const cs=cropStats(crop),mb=s.water?Math.trunc(s.mineral*10000/s.water):1e6;let d=0;
   for(const id of['heavy_metal','chemical_contaminant','microbe','organic_waste']){const bp=s.water?Math.trunc(s[id]*10000/s.water):1e6;d+=Math.trunc(dmgFor(Math.min(1e6,Math.round(bp*cs.sens)))*crop.eff)}
   d+=mb<cs.lo?100:mb>cs.hi?50:0;const sp=+$('w_speed').value||8;dm=`<td class="${d?'bad':'good'}">${(d*sp/100).toFixed(2)}%</td>`}
  return `<tr><td>${i}</td><td>${(p/100).toFixed(2)}%</td><td>${g[1]}</td>${LIQ.map(l=>`<td>${(s[l.id]/1000).toFixed(1)}</td>`).join('')}<td>${rem===null?'':(rem/1000).toFixed(1)}</td>${dm}</tr>`};
 let rows=row(0,null),first=null;
 for(let i=1;i<=n;i++){const rem=reed?stepReed(s,+$('w_rank').value,+$('w_speed').value):stepPurifier(s,+$('w_q').value,+$('w_p').value);rows+=row(i,rem);
  if(first===null&&purity(s)>=9990)first=i}
 $('w_tab').innerHTML=head+rows;
 const p=purity(s),g=gradeOf(p),L=total(s)/1e6;
 let sum=`<div class="muted">After ${n} cycles</div><div class="big">${(p/100).toFixed(2)}% <span style="font-size:16px">${g[1]}</span></div>
  <div>${L.toFixed(2)} L ≈ <b>${Math.round(L*g[2])}</b> credits as ${g[1]} (≈${g[2]}/L, assumed).</div>`;
 if(reed){const rk=+$('w_rank').value,fl=LIQ.filter(l=>!l.noReed).reduce((a,l)=>a+Math.trunc(l.floor/rk),0);
  sum+=`<p class="note">Rank ${rk}: removes ${(Math.min(0.95,0.1*rs(rk))*100).toFixed(1)}% of each contaminant per cycle (min 1 mL), down to floors adding up to ${(fl/100).toFixed(2)}% of the water. It never touches minerals; ${(s.mineral/1000).toFixed(1)} mL left${crop?'':''}. Modules don't change any of this.</p>`}
 else{const cap=capOf(+$('w_q').value);sum+=`<p class="note">Quality ${+$('w_q').value} → max purity ${(cap/100).toFixed(2)}%. ${cap<9990?'Pure (99.90%) needs quality ≥ 100.':''}</p>`}
 if(crop){const cs=cropStats(crop);sum+=`<p class="note">${crop.n}: minerals OK at ${(cs.lo/100).toFixed(2)}–${(cs.hi/100).toFixed(2)}% of the water; damage starts above 0.10% of heavy metal, chemical, microbes or organic waste (×${cs.sens.toFixed(2)} sensitivity, ×${crop.eff} effect). Damage column is health lost per cycle at that water.</p>`}
 $('w_sum').innerHTML=sum}
tool({id:'water',label:'Water',
 html:`<div class="grid">
 <div class="card">
  <label><span>Method</span><select id="w_meth"><option value="reed">Hydroreed (Purifying trait)</option><option value="pur">Water purifier machine</option></select></label>
  <div id="w_reedopts"><label><span>Purifying rank</span><input type="number" id="w_rank" value="4" min="1" max="30"></label>
   <label><span>Hydroponic speed (progress/cycle)</span><input type="number" id="w_speed" value="8" min="1"></label></div>
  <div id="w_puropts" style="display:none"><label><span>Quality bonus (raw total)</span><input type="number" id="w_q" value="0"></label>
   <label><span>Performance bonus</span><input type="number" id="w_p" value="0"></label></div>
  <label><span>Cycles (nights) to show</span><input type="number" id="w_n" value="12" min="1" max="200"></label>
  <h3>Starting contents (mL)</h3>
  <label><span>Water</span><input type="number" id="w_water" value="9500" step="any"></label>
  <div id="w_conts"></div>
  <label><span>Check against crop</span><select id="w_crop"><option value="">—</option></select></label>
  <p class="note">Read the amounts off the Aqua-Scan, or type a guess. The reed sim leaves out the 20 mL/cycle the reed drinks (it takes every liquid in proportion, so purity barely changes).</p>
 </div>
 <div class="card"><div id="w_sum"></div><div class="scroll"><table id="w_tab"></table></div></div>
</div>`,
 init(){
$('w_conts').innerHTML=LIQ.map(l=>`<label><span>${l.name}${l.noReed?' (reed leaves it)':''}</span><input type="number" id="w_${l.id}" value="${l.def}" step="any"></label>`).join('');
$('w_crop').innerHTML+=CROPS.map((c,i)=>`<option value="${i}">${c.n}</option>`).join('');
document.querySelectorAll('#water input,#water select').forEach(e=>e.oninput=renderWater);
},
 render:renderWater});
