// HUD page only: reads the save (serve.py /api/save every 20 s, or a picked file) for the header HUD,
// the Week ahead tab and the Machines tab. Needs perks_en.js and the #hud / #show_hm markup in hud.html.
// ---------- save: HUD + week ahead ----------
const WD=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
// Difficulty.cs property rules: base, +per day after day 50, cap on the increase
const PROPERTY={cozy:[12000,25,3000],normal:[12000,50,5000],hard:[24000,50,10000],challenge:[36000,100,20000]};
// PlayerStore.RentIncrease: after every rent day, paid or missed, rentValue = (int)((float)rentValue * rentIncreaseMultiplier).
// A missed rent is added to temporaryRent, which is due on the next rent day; landlord offers (+150) can't be foreseen.
// AugHelper.OnGoodKill: clamp(100 + days since the aug intro, 100, 250), intro day 12 (Aug Menace: 1); then Convict ×0.75,
// Model Citizen ×1.5, Aug Menace ×1.25, each RNG.MultiplyAndRound (C# Math.Round, half to even).
function augBounty(S,d){const sp=id=>S.startingPerks.includes(id),men=sp('aug_menace'),
 mr=(a,m)=>{const x=a*m,f=Math.floor(x);return Math.abs(x-f-0.5)<1e-9?(f%2?f+1:f):Math.round(x)};
 let b=Math.min(250,Math.max(100,100+d-(men?1:12)));if(sp('convict'))b=mr(b,0.75);if(sp('model_citizen'))b=mr(b,1.5);if(men)b=mr(b,1.25);return b}
const RENT_MULT={cozy:1.025,normal:1.05,hard:1.1,challenge:1.1};
function rentOn(S,d){const k=Math.floor((d-S.dayCounter-S.dayUntilRent)/7),m=Math.fround(RENT_MULT[S.difficultyId]||1.05);let r=S.rentValue;
 for(let i=0;i<k;i++)r=Math.trunc(Math.fround(Math.fround(r)*m));return r+(k===0?(S.temporaryRent||0):0)}
// Rent formula, rebuilt from the start: (startingRent + perk adds) compounds once per rent day, floored each time;
// a landlord deal (+150, v = vending machine, f = water fountain) joins at whatever week it was taken, found by search.
function rentWhy(S,d){const mult=RENT_MULT[S.difficultyId]||1.05,m=Math.fround(mult),sp=id=>(S.startingPerks||[]).includes(id);
 const fl=r=>Math.trunc(Math.fround(Math.fround(r)*m)),up=(r,n)=>{for(let i=0;i<n;i++)r=fl(r);return r};
 const k=Math.max(0,Math.floor((d-S.dayCounter-S.dayUntilRent)/7)),now=S.rentValue,x=n=>n?` × ${mult}${n>1?'^'+n:''}`:'';
 const miss=k===0&&S.temporaryRent?` + ${S.temporaryRent} missed`:'',tot=rentOn(S,d);
 const base=[[S.startingRent,'']];if(sp('bad_lease'))base.push([40,' lease']);if(sp('prime_real_estate'))base.push([75,' prime']);
 const v=S.isVendingMachineUnlocked&&!sp('vending')?150:0,f=S.isVendingFountainUnlocked?150:0,s0=base.reduce((s,[a])=>s+a,0);
 const bs=base.map(([a,l])=>a+l).join(' + ');
 if(S.startingRent!=null){
  if(!v&&!f)for(let n=0;n<=80;n++)if(up(s0,n)===now)return `${tot} = (${bs} + 0v + 0f)${x(n+k)}${miss}`;
  if(!!v!==!!f){const lab=v?'150v + 0f':'0v + 150f';
   for(let a=0;a<=80;a++)for(let b=0;a+b<=80;b++)if(up(up(s0,a)+150,b)===now)return `${tot} = (${bs}${x(a)} + ${lab})${x(b+k)}${miss}`}
  if(v&&f)for(let a=0;a<=80;a++)for(let b=0;a+b<=80;b++)for(let c=0;a+b+c<=80;c++)if(up(up(up(s0,a)+150,b)+150,c)===now)
   return `${tot} = ((${bs}${x(a)} + 150)${x(b)} + 150)${x(c+k)}${miss}  (150v, 150f)`}
 return `${tot} = ${now} now${x(k)}${miss}`}
// Buyout formula (PlayerStore store price): base + min(cap, (day - 50) × per day), flat until day 50
function buyoutWhy(S,d){const r=PROPERTY[S.difficultyId]||PROPERTY.normal,p=buyoutPrice(S,d).toLocaleString(),b=r[0].toLocaleString();
 if(d<=50)return `${p} = ${b} base + 0 (flat until day 50)`;
 if((d-50)*r[1]>=r[2])return `${p} = ${b} base + ${r[2].toLocaleString()} cap`;
 return `${p} = ${b} base + (${d} − 50) × ${r[1]}`}
// Aug bounty formula, same steps as augBounty()
function augWhy(S,d){const sp=id=>S.startingPerks.includes(id),men=sp('aug_menace'),i=men?1:12,raw=100+d-i;
 let f=raw<100?`100 (min)`:raw>250?`250 (cap)`:`(100 + ${d} − ${i})`;
 if(sp('convict'))f+=' × 0.75 convict';if(sp('model_citizen'))f+=' × 1.5 citizen';if(men)f+=' × 1.25 menace';
 return `${augBounty(S,d)} = ${f}`}
// One label per value: types with the same % from the same source read "Weapons & Ammo +25%"
// HealthData: woundState 0-10 (minor +2, major +5, from scavenging). Nightly: stable → −4; bleeding → 10% +1, else 50% stabilise;
// above 10 → clamped to 10 (and if bleeding: stabilised, −1). Above 5 = seriously wounded: the store door won't let you out.
// Bandage: stabilise. Hemostatic / topical: stabilise −1. Skin graft: stabilise −2. Medical roe: stabilise −3. Items only work while bleeding.
function healthHud(S){const h=S.healthData;if(!h)return '';const w=h.woundState||0,st=h.isWoundStable,sen=S.startingPerks.includes('sentinel');
 let txt,cls,tip;
 if(w<=0){txt='no wound';cls='good';tip='woundState 0'}
 else{const ser=w>5;cls=ser?'bad':'warn';
  txt=`wound ${w}/10 · ${st?'stable':'bleeding'}${ser?' · can\'t go out':''}`;
  tip=st?`${w} − 4/night → healed in ${Math.ceil(Math.min(w,10)/4)} night${Math.ceil(Math.min(w,10)/4)>1?'s':''}${ser?`, out again in ${Math.ceil((Math.min(w,10)-5)/4)}`:''}`
   :`tonight: 10% → ${Math.min(10,w)+1}, 45% stabilise, 45% stays · bandage stabilise, hemostatic/topical −1, skin graft −2, roe −3`}
 let sx='';if(sen){const ds=h.daysSinceSentinelInjection||0,p=h.sentinelPool||0;
  sx=` <span class="${ds>=7||p>=15?'bad':ds>=6||p>0?'warn':''}" title="pool +1/night from day 7, +2 from 10, +3 from 14; death at 20">· Sentinel ${ds}d, pool ${p}/20</span>`}
 return `<span><span class="k">Health</span><span class="${cls}" title="${esc(tip)}" style="cursor:help">${txt}</span>${sx}</span>`}
function groupFx(fx){const g=[];fx.forEach(([t,v])=>{const o=g.find(x=>x[1]===v);if(o)o[0]+=' & '+tname(t);else g.push([tname(t),v])});return g}
function buyoutPrice(S,day){const r=PROPERTY[S.difficultyId]||PROPERTY.normal;return r[0]+Math.min(r[2],Math.max(0,day-50)*r[1])}
// Port of serve.py summary(), for a save picked by hand
function summarize(full){const ps=full.playerStore.value,o={};
 for(const k of['playerCash','wildFavor','dayUntilRent','rentValue','temporaryRent','isPayingMortgage','mortgageWeeklyPayment','mortgageWeekLeft','IsPropertyPaid','difficultyId','startScenarioId','soldStolenOrContrabandThisRun','appraiserLevel','appraisalBlacklist','nextAugSpawnDay','isAugEnded','isAugIntroduced','augPresence','startingRent','isVendingMachineUnlocked','isVendingFountainUnlocked','healthData'])o[k]=ps[k];
 o.networkUpgrade={};for(const[k,v]of Object.entries(ps.networkUpgrade||{}))o.networkUpgrade[k]=v.state;
 o.startingPerks=(ps.startingPerks||[]).map(p=>p.id);
 o.storeReputations=(ps.storeReputations||[]).map(r=>({factionId:r.factionId,factionDisplay:r.factionDisplay,amount:r.amount,color:r.factionColor1,
  perks:r.perks.filter(p=>p.isUnlocked).map(p=>p.perkId),thresholds:r.perks.map(p=>({id:p.perkId,t:p.perkThreshold,on:!!p.isUnlocked}))}));
 o.storeRequests=(ps.storeRequests||[]).map(q=>({title:q.title,requesterName:q.requesterName,factionId:q.factionId,duration:q.duration,requiredItem:q.requiredItem,requiredItemCount:q.requiredItemCount,creditReward:q.creditReward}));
 const csd=ps.storeClientData||{};o.clientData={isJuanMet:csd.isJuanMet,johnSmithMetDay:csd.johnSmithMetDay,johnSmithReportedDay:csd.johnSmithReportedDay};o.wantedStatus=ps.wantedStatus||{};o.exchangePromos=(ps.exchangeManager||{}).activePromotionalBarterIds||[];
 o.secData=ps.secData||{};o.dayCounter=full.storeStation.value.dayCounter;o.events=storeEvents(full.storeStation.value);return o}
// Port of serve.py store_events(): active + queued store events, cosmetic news left out
function storeEvents(ss){const m=ss.storeEventManager||{},day=ss.dayCounter||0;
 const ev=(e,start,dur,active)=>({id:e.identifier,name:e.displayName||e.newsName,kind:e.eventType,active,known:!!e.IsKnown,start,
  end:e.isPermanent?null:start+Math.max(1,dur||1)-1,effects:(e.negociationDatas||[]).filter(n=>n.value).map(n=>[n.itemType,n.value])});
 const out=(m.activeEvents||[]).map(e=>ev(e,e.startDay??day,e.totalDuration||e.duration,true));
 (m.futurEvents||[]).forEach((e,i)=>out.push(ev(e,day+(m.futurEventsDay||[])[i],e.duration,false)));
 return out.filter(e=>e.kind!==2)}
// Event price effects: each % adds to the market multiplier of items with that type tag (GameItem.GetCurrentValue),
// for buying and selling alike. Several events on one type add up.
const TYPE_NAME={FOOD:'Food',SEED:'Seeds',MEDICAL:'Medical',WATER:'Water',WATER_RATION:'Water rations',BREVAGE:'Beverages',
 WATER_PURIFICATION_SUPPLY:'Purification supplies',WEAPON:'Weapons',AMMUNITION:'Ammo',ARMOR:'Armor',HOUSEHOLD_GOOD:'Household',
 MATERIAL:'Material',ENERGY_CELL:'Energy cells',LUXURY_ITEM:'Luxury',NARCOTIC:'Narcotics'};
const tname=t=>TYPE_NAME[t]||t.toLowerCase().replace(/_/g,' ').replace(/^./,c=>c.toUpperCase());
const dayName=x=>`${WD[x%7]} (day ${x})`;
const evOn=(e,x)=>e.start<=x&&(e.end==null||e.end>=x);
// ExchangeList promotional barters (each once a night); 3 of the 7 are active, rerolled the night of day % 7 == 0
// [in, out]
const PROMO={seed_barter:['5× seed','1× battery (100 charge)'],immunivax_barter:['2× oxymore','1× Immunivax'],
 sec_crate_barter:['3× security card','1× security crate'],med_crate_barter:['4× medical card','1× medical crate'],
 eng_crate_barter:['4× engineering card','1× engineering crate'],bm_rep_barter:['1× scav token','+25 BM rep'],
 improved_dream_dust_barter:['4× dream dust','reward by purity']};
// serve.py machine check (machines.py): rows sorted bad → warn → fine
// Done ticks: per save day in localStorage (a convenience only; the next day's save starts clean)
function doneSet(S){try{const k='ps_done_'+S.dayCounter;
 for(let i=localStorage.length-1;i>=0;i--){const n=localStorage.key(i);if(n&&n.startsWith('ps_done_')&&n!==k)localStorage.removeItem(n)}
 return new Set(JSON.parse(localStorage.getItem(k)||'[]'))}catch(e){return new Set(window._doneMem||[])}}
function toggleDone(id,on){const S=SAVE;if(!S)return;const d=doneSet(S);on?d.add(id):d.delete(id);window._doneMem=[...d];
 try{localStorage.setItem('ps_done_'+S.dayCounter,JSON.stringify([...d]))}catch(e){}renderSave()}
function machineCounts(S){const D=doneSet(S),M=(Array.isArray(S.machines)?S.machines:[]).filter(r=>!D.has(String(r.id)));
 return{bad:M.filter(r=>r.issues.some(i=>i[0]==='bad')).length,warn:M.filter(r=>r.issues.length&&!r.issues.some(i=>i[0]==='bad')).length}}
function machinesHud(S){if(!Array.isArray(S.machines))return '';const c=machineCounts(S);
 return `<span><span class="k">Machines</span><a href="#mach" onclick="document.querySelector('#tabs button[data-t=mach]').click();return false" style="color:inherit">${
  c.bad?`<b class="bad">${c.bad} urgent</b>`:''}${c.bad&&c.warn?' · ':''}${c.warn?`<span class="warn">${c.warn} to check</span>`:''}${!c.bad&&!c.warn?'<span class="good">all fine</span>':''}</a></span>`}
function renderMachines(S){const el=$('mach_out');if(!el)return;const M=S.machines;
 if(!M){el.innerHTML='<span class="muted">No machine data: run <code>python serve.py</code> (the file picker can\'t do this check).</span>';return}
 if(M.error){el.innerHTML=`<span class="bad">Machine check failed: ${esc(M.error)}</span>`;return}
 const D=doneSet(S);
 const row=r=>{const id=String(r.id),done=D.has(id);return `<tr class="${r.issues.length?'':'muted'}${done?' done':''}"><td><label style="display:flex;justify-content:flex-start;gap:6px;align-items:center;cursor:pointer;margin:0">${
  r.issues.length?`<input type="checkbox" ${done?'checked':''} onchange="toggleDone('${esc(id)}',this.checked)">`:'<span style="width:13px"></span>'}${r.name}</label></td><td>${esc(r.what||'')}</td><td class="ev">${
  r.issues.map(([l,t])=>`<span class="chip ${l}">${esc(t)}</span>`).join('')||'<span class="good">fine</span>'}</td><td class="ev muted">${esc(r.info.join(' · '))}</td><td class="muted">${esc(r.power||'')}</td></tr>`};
 // unticked first (still sorted bad → warn), ticked ones after them
 const need=M.filter(r=>r.issues.length).sort((a,b)=>D.has(String(a.id))-D.has(String(b.id))),ok=M.filter(r=>!r.issues.length);
 el.className='';el.innerHTML=`<div class="scroll"><table class="lt"><tr><th>Machine</th><th>Running</th><th>Needs</th><th>Status</th><th>Power</th></tr>${need.map(row).join('')}${
  ok.length?`<tr><td colspan="5" style="padding-top:10px" class="muted">Fine (${ok.length})</td></tr>`+ok.map(row).join(''):''}</table></div>`}
function marketHud(S){const d=S.dayCounter,E=(S.events||[]).filter(e=>e.effects.length),net={};
 E.filter(e=>evOn(e,d)).forEach(e=>e.effects.forEach(([t,v])=>{const n=net[t]=net[t]||{v:0,src:[]};n.v+=v;
  n.src.push(`${e.name} ${v>0?'+':''}${v}%, ${e.end==null?'permanent':e.end===d?'last day today':'until '+dayName(e.end)}`)}));
 const mg=[];Object.entries(net).filter(([,n])=>n.v).forEach(([t,n])=>{const k=n.v+'|'+n.src.join('|'),o=mg.find(x=>x[2]===k);
  if(o)o[0]+=' & '+tname(t);else mg.push([tname(t),n,k])});
 const now=mg.sort((a,b)=>b[1].v-a[1].v).map(([t,n])=>
  `<span class="${n.v>0?'good':'warn'}" title="${esc(n.src.join('\n')+(n.v>0?'\nSells for more (and costs more to buy)':'\nCheap to buy, sells for less'))}">${n.v>0?'▲':'▼'} ${t} ${n.v>0?'+':''}${n.v}%</span>`).join(' · ');
 const soon=E.filter(e=>e.start>d&&e.start<=d+7).sort((a,b)=>a.start-b.start).map(e=>
  `<span class="muted" title="${esc(e.name+(e.known?'':'\nNot announced: queued in the save but not on your calendar'))}">${WD[e.start%7].slice(0,3)}${e.known?'':' (not announced)'}: ${groupFx(e.effects).map(([l,v])=>`${l} ${v>0?'+':''}${v}%`).join(', ')}</span>`).join(' · ');
 return `<span><span class="k">Market</span>${now||'<span class="muted">normal prices</span>'}${soon?` <span class="k" style="margin-left:8px">next</span>${soon}`:''}</span>`}
function parseEs3(text){return JSON.parse(text.replace(/([{,])\s*(-?\d+)\s*:/g,'$1"$2":'))}
let SAVE=null;
function eventsFor(S,d){
 const on=id=>S.networkUpgrade&&S.networkUpgrade[id]===2,perk=id=>S.storeReputations.some(r=>r.perks.includes(id)),sp=id=>S.startingPerks.includes(id),w=d%7,ev=[];
 if(d===S.nextAugSpawnDay&&!S.isAugEnded){const b=augBounty(S,d);ev.push(['info',`Aug (bounty ≈${b})`,augWhy(S,d)])}
 if(S.dayUntilRent>=0&&(d-S.dayCounter-S.dayUntilRent)>=0&&(d-S.dayCounter-S.dayUntilRent)%7===0){
  ev.push(['bad',S.isPayingMortgage?`Mortgage ${S.mortgageWeeklyPayment}`:`Rent ${rentOn(S,d)}`,S.isPayingMortgage?'':rentWhy(S,d)]);
  // the deed can only be bought on rent day
  if(!S.IsPropertyPaid&&!S.isPayingMortgage)ev.push(['bad',`Buyout ${buyoutPrice(S,d).toLocaleString()}`,buyoutWhy(S,d)])}
 const add=(c,t)=>{if(c)ev.push(['',t])};
 if(w===1){if(sp('blackmail'))ev.push(['bad',`Blackmail +${40+d}`]);add(perk('LLRAREGOOD'),'LL rare seller (50%) / gunsmith / chemist');add(perk('BM_RELIABLE'),'BM thief')}
 if(w===2){add(on('AQUACULTURE'),'Aquafarmer');add(on('RETIRED_CHEMIST'),'Retired chemist');add(on('RETIRED_CHEMIST')&&d>7,'Cartel dealer')}
 if(w===3){add(on('WATER_TRADER'),'Water merchant');add(on('RUINED_MACHINE_UNLOCK'),'Junker');add(on('RETIRED_CHEMIST'),'Shady farmer');add(d>=50,'Flexi buyer')}
 if(w===4){add(on('RETIRED_GUNSMITH'),'Gunsmith');add(perk('SEC_REQUISITION')&&d>7,'Sec requisition officer (if no other Sec visit)');
  add(Object.keys(S.networkUpgrade||{}).some(k=>k.endsWith('_SHAREHOLDER')&&on(k)),'Shareholder dividend')}
 if(w===5){add(on('RETIRED_FARMER'),'Retired farmer');add(on('WINEMAKER'),'Winemaker');add(on('RETIRED_RANCHER'),'Rancher');
  add(perk('REV_REQUEST')&&on('MARKETPLACE_REQUESTS'),'Rev request (80%)');add(perk('REV_RAID_LOOT'),'Rev raider');add(perk('LLRAREGOOD'),'LL rare seller (50%) / gunsmith / chemist');add(on('RETIRED_CHEMIST'),'Cartel dealer')}
 if(w===6){add(true,'Flexi buyer');add(on('RETIRED_CHEMIST'),'Shady farmer')}
 if(w===0)add(perk('REV_QUARTERMASTER'),'Rev quartermaster');
 // StoreClientManager: recurring wanted visitors. A closed poster (wantedStatus 1) or a report stops them.
 // Store events from the save (active + queued): price effects as one chip per type (green up, orange down),
 // event name in the tooltip; "not announced" = queued but not on the in-game calendar
 (S.events||[]).filter(e=>evOn(e,d)).forEach(e=>{const tip=e.name+(e.known?'':' (not announced)');
  if(e.effects.length)groupFx(e.effects).forEach(([l,v])=>ev.push([v>0?'good':'warn',`${l} ${v>0?'+':''}${v}%`,tip]));
  else if(e.kind===0)ev.push(['',e.name,tip])});
 const C=S.clientData||{},W=S.wantedStatus||{};
 add(C.isJuanMet&&W.wanted7!==1&&d%8===1,'Juan (sells; wanted 125)');
 add(C.johnSmithMetDay>=0&&d>C.johnSmithMetDay&&(d-C.johnSmithMetDay)%7===0&&W.wanted8!==1&&C.johnSmithReportedDay<0,'John Smith (buys food; wanted 125)');
 return ev}
// StoreReputationPerk.GetDescriptionArguments: the numbers the game puts into {0}/{1}
const PERK_ARGS={LLREFERAL:[100,1],LLTIGHTLIPS:[0.5],LLPILLAR:[15],LLPOORREVIEWS:[100,1],LLTARGET:[2],SEC_WATCHLIST:[1.2],SEC_PRIORITY:[1.5],
 SEC_RELIABLE_VENDOR:[50],BM_HONOR:[1.5],UL_TIPS:[15],UL_HOUSEHOLD_NAME:[20,1],UL_TOP_REVIEW:[25],UL_PETITION:[2,1.5],CARTEL_RELIABLE_CHEMIST:[50]};
function perkTip(p,S){const P=(window.PERKS||{})[p.id]||{};
 let args=PERK_ARGS[p.id];if(p.id==='UL_DISCERNING_TASTE'){const ul=(S.storeReputations.find(r=>r.factionId==='FACTION_UPPER_LEVEL')||{}).amount||0;args=[1+Math.trunc(Math.max(0,ul)/5),5]}
 const desc=(P.desc||'').replace(/\{(\d)\}/g,(m,i)=>args&&args[+i]!=null?args[+i]:m);
 return esc(`${P.name||p.id}  ·  ${p.t>0?'+':''}${p.t}${p.on?'  ✓ unlocked':''}\n${desc}${P.flavor?`\n“${P.flavor}”`:''}`)}
// Buyout bar with a delta against the previous day's backup (serve.py "prev"): the part gained since then in
// green on top of yesterday's fill, or the part lost in red after today's fill.
function buyoutBar(S,frac){const P=S.prev,pc=v=>(Math.max(0,Math.min(1,v))*100).toFixed(2)+'%';
 if(!P||P.playerCash==null||P.IsPropertyPaid)return `<span class="bar" title="${(frac*100).toFixed(1)}%"><i style="width:${pc(frac)}"></i></span>`;
 const pf=Math.min(1,P.playerCash/buyoutPrice(S,P.day)),lo=Math.min(frac,pf),hi=Math.max(frac,pf),up=frac>=pf,dc=S.playerCash-P.playerCash;
 const tip=`${(frac*100).toFixed(1)}% now, ${(pf*100).toFixed(1)}% on day ${P.day} (${dc>=0?'+':''}${dc.toLocaleString()} cash)`;
 return `<span class="bar" title="${tip}"><i style="width:${pc(lo)}"></i><i class="${up?'up':'down'}" style="left:${pc(lo)};width:max(2px,${pc(hi-lo)})"></i></span>`}
function buyoutDelta(S,frac){const P=S.prev;if(!P||P.playerCash==null||P.IsPropertyPaid)return '';
 const d=frac-Math.min(1,P.playerCash/buyoutPrice(S,P.day)),up=d>=0;
 return ` <span class="delta ${up?'good':'bad'}" title="change since day ${P.day}">${up?'▲':'▼'} ${(Math.abs(d)*100).toFixed(1)} pts</span>`}
function renderSave(){const S=SAVE;if(!S)return;renderMachines(S);
 const d=S.dayCounter,price=buyoutPrice(S,d),cash=S.playerCash,frac=Math.min(1,cash/price);
 const ago=S.savedAt?Math.round((Date.now()/1000-S.savedAt)/60):null;
 const hm=!S.soldStolenOrContrabandThisRun,fraud=(S.secData||{}).badChemTrackerFraud||0;
 const aug=S.isAugEnded?'over':`day ${S.nextAugSpawnDay} (${WD[S.nextAugSpawnDay%7].slice(0,3)}, in ${S.nextAugSpawnDay-d})`;
 $('hudinfo').innerHTML=`<span class="day">Day ${d} · ${WD[d%7]}</span>
  <span><span class="k">Cash</span>${cash.toLocaleString()}</span>
  <span${S.IsPropertyPaid?'':` title="${esc(buyoutWhy(S,d))}" style="cursor:help"`}><span class="k">Buyout</span>${S.IsPropertyPaid?'<b class="good">owned</b>':`${price.toLocaleString()}${buyoutBar(S,frac)}${(frac*100).toFixed(0)}%${buyoutDelta(S,frac)} · ${(price-cash).toLocaleString()} to go`}</span>
  <span${S.isAugEnded?'':` title="${esc(augWhy(S,S.nextAugSpawnDay))}" style="cursor:help"`}><span class="k">Next aug</span>${aug}</span>
  <span${S.isPayingMortgage?'':` title="${esc(rentWhy(S,d+S.dayUntilRent))}" style="cursor:help"`}><span class="k">${S.isPayingMortgage?'Mortgage':'Rent'}</span>${S.isPayingMortgage?S.mortgageWeeklyPayment:S.rentValue} in ${S.dayUntilRent}d</span>
  ${healthHud(S)}
  ${machinesHud(S)}
  ${marketHud(S)}
  ${$('show_hm').checked?`<span><span class="k">Honest Merchant</span>${hm?'<b class="good">✓ clean</b>':'<b class="bad">✗ lost</b>'}</span>`:''}
  <span><span class="k">Bad-chem fraud</span><span class="${fraud>=200?'bad':fraud>0?'warn':''}">${fraud}/300</span></span>
  <span class="src">${S.file||'picked file'}${ago!==null?` · saved ${ago<1?'just now':ago+' min ago'}`:''}</span>`;
 if(S.appraiserLevel!=null){blocked=S.appraisalBlacklist||[];if(S.appraiserLevel!==rank)setRank(S.appraiserLevel);else applyRank()}
 // status card
 // StoreReputation clamps to ±200. Pips every 20, heavy marks every 100, perk thresholds as dots.
 const X=v=>((Math.max(-200,Math.min(200,v))+200)/400*100).toFixed(2)+'%';
 const pips=Array.from({length:21},(_,i)=>-200+i*20).map(v=>`<i class="pip${v%100===0?' big':''}" style="left:${X(v)}"></i>`).join('');
 const reps=`<div class="repaxis"><span></span><div>${[-200,-100,0,100,200].map(v=>`<span style="left:${X(v)}">${v}</span>`).join('')}</div><span></span></div>`+
  S.storeReputations.map(r=>{const a=r.amount,col=a<0?'var(--bad)':'#'+(r.color||'6fc2a8');
   const lo=Math.min(0,a),hi=Math.max(0,a),dots=(r.thresholds||[]).filter(p=>p.t!=null).map(p=>`<i class="perk${p.on?' on':''}${p.t<=-120?' edge-l':p.t>=120?' edge-r':''}" style="left:${X(p.t)}" data-tip="${perkTip(p,S)}"></i>`).join('');
   return `<div class="rep"><span>${r.factionDisplay}</span><div class="track"><div class="fill" style="left:${X(lo)};width:calc(${X(hi)} - ${X(lo)});background:${col}"></div>${pips}${dots}</div><span class="num ${a<0?'bad':''}">${a.toFixed(1)}</span></div>`}).join('');
 const fac=id=>{const r=S.storeReputations.find(r=>r.factionId===id);return r?`<span style="color:#${r.color||'ccc'}">${r.factionDisplay}</span>`:(id||'—')};
 const reqs=S.storeRequests.length?S.storeRequests.map(q=>`<tr><td>${fac(q.factionId)}</td><td>${q.requiredItemCount}× ${q.requiredItem}</td><td>${q.creditReward}</td><td>${q.duration}d</td></tr>`).join(''):'<tr><td colspan="4" class="muted">none</td></tr>';
 const P=S.exchangePromos||[],xend=d+(7-d%7)%7;
 const promos=P.length?P.map(id=>{const p=PROMO[id]||[id,''];return `<tr><td class="ev">${p[0]}</td><td class="ev">${p[1]}</td></tr>`}).join(''):'<tr><td colspan="2" class="muted">none in the save</td></tr>';
 $('cal_status').innerHTML=`<h3 style="margin-top:0">Exchange this week</h3><table><tr><th style="text-align:left">In</th><th style="text-align:left">Out</th></tr>${promos}</table>
  <p class="note">Each once a night. New set rolled the night of ${dayName(xend)}${xend===d?' (tonight)':''}.</p>
  <h3>Requests</h3><table><tr><th>Faction</th><th>Wants</th><th>Pays</th><th>Left</th></tr>${reqs}</table>
  <p class="note">Wild favor: ${S.wildFavor}</p>`;
 $('cal_rep').className='';$('cal_rep').innerHTML=reps+`<p class="note" style="margin-top:6px">Range −200 to 200, a pip every 20. Dots are perk thresholds: filled = unlocked. Hover a dot for the perk.</p>`;
 let rows='';for(let i=0;i<14;i++){const dd=d+i,ev=eventsFor(S,dd);
  rows+=`<tr${i===0?' style="font-weight:600"':''}><td>${dd}</td><td>${WD[dd%7].slice(0,3)}</td><td class="ev">${ev.map(e=>`<span class="chip ${e[0]}"${e[2]?` title="${esc(e[2])}"`:''}>${e[1]}</span>`).join('')||'<span class="muted">—</span>'}</td></tr>`}
 $('cal_tab').innerHTML=`<tr><th>Day</th><th></th><th style="text-align:left">Expected</th></tr>`+rows}
async function pollSave(){try{const r=await fetch('/api/save',{cache:'no-store'});if(!r.ok)throw 0;const S=await r.json();if(S.error)throw 0;
 SAVE=S;$('loadsave').style.display='none';renderSave()}catch(e){/* opened as a file, or the server is off: use the picker */}}
tool({id:'cal',label:'Week ahead',
 html:`<div class="grid">
 <div class="card" id="cal_status"><div class="muted">Load a save to see your status.</div></div>
 <div class="card"><h3 style="margin-top:0">Next 14 days</h3><div class="scroll"><table id="cal_tab"></table></div>
  <p class="note">Weekly visitors come from the code's schedule and only show if you have the unlock or perk. "%" entries are rolls, not certain. The aug day is the save's own pre-rolled <code>nextAugSpawnDay</code>.</p></div>
</div>
<div class="card" style="margin-top:16px"><h3 style="margin-top:0">Reputation</h3><div id="cal_rep" class="muted">Load a save.</div></div>
`,
 init(){
// Honest Merchant HUD item: off by default (achievement done); remembered per browser
try{$('show_hm').checked=localStorage.getItem('ps_show_hm')==='1'}catch(e){}
$('show_hm').onchange=function(){try{localStorage.setItem('ps_show_hm',this.checked?'1':'0')}catch(e){}if(SAVE)renderSave()};
$('savefile').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{SAVE=summarize(parseEs3(await f.text()));SAVE.file=f.name;SAVE.savedAt=f.lastModified/1000;renderSave()}catch(err){$('hudinfo').innerHTML=`<span class="bad">Couldn't read ${f.name}: ${err.message}</span>`}};
if(location.protocol.startsWith('http')){pollSave();setInterval(pollSave,20000)}
}});
tool({id:'mach',label:'Machines',
 html:`
 <div class="card"><h3 style="margin-top:0">Machines to touch</h3><div id="mach_out" class="muted">Needs <code>python serve.py</code>: the machine check runs in the server.</div>
 <p class="note">As of the last save (the game saves each morning). Power: a machine only runs a night if its battery holds at least its draw. Feed per night is the dispenser's last drop between day backups. A purifier counts as finished when its purity hasn't changed since yesterday's backup; the cap shown is an estimate that leaves out module placement effects.</p></div>
`});
