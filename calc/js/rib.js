// Ribwich appraisal [code: RibwichHelper, RibwichUI]
const HIGH=[1,2,5,8,21,34],LOW=[7,15,18,26,31];
// RibwichUI layers, all 265×104, bottom to top. Double meat is one sprite that replaces meat, pickles and top bun.
function ribLayers(wrap,meat,bun,pick,davre,rl,pst,fst,noWrap){
 return ['bottom_bun',...(meat?['double_meat']:['ribs',pick?'pickles_extra':'pickles',bun?'top_bun_deluxe':'top_bun_normal']),
  noWrap?'':wrap?'wrap_open_flipped':'warp_normal',davre>=0?(davre?'davre_logo_incorrect'+davre:'davre_logo_correct'):'',
  rl>=0?(rl?'ribwich_logo_incorrect'+rl:'ribwich_logo'):'',pst?'bar_code':'',fst?'facility':''].filter(Boolean)}
function renderRib(){
 const wrap=+$('r_wrap').value,meat=+$('r_meat').value,bun=+$('r_bun').value,pick=+$('r_pick').value,
  m=+$('r_m').value,y=+$('r_y').value,f=+$('r_f').value,dv=+$('r_davre').value,rlv=+$('r_rlogo').value,pst=$('r_pst').value==='1',fst=$('r_fst').value==='1';
 const davre=dv===0,rl=rlv<0?'none':rlv===0?'ok':'bad';
 // a missing stamp is a flat 40 (counterfeit), so the numbers stop mattering
 document.querySelectorAll('.r_num').forEach(e=>e.style.opacity=(pst&&fst)?'':'.35');
 // stamps carry TMP text in the game: "m/ y" beside the barcode, "#n" in the facility box
 $('r_img').innerHTML=`<svg viewBox="0 0 265 104" style="width:100%;display:block;image-rendering:pixelated;background:#3a3b3f;border-radius:6px">${
  ribLayers(wrap,meat,bun,pick,dv,rlv,pst,fst).map(n=>`<image href="img/rib/${n}.png" width="265" height="104"/>`).join('')}${
  pst?`<text x="84.5" y="90" font-size="5.5" text-anchor="middle" font-family="monospace" font-weight="700" fill="#3f3546">${m}/</text><text x="84.5" y="96" font-size="5.5" text-anchor="middle" font-family="monospace" font-weight="700" fill="#3f3546">${y}</text>`:''}${
  fst?`<text x="174" y="94.5" font-size="8" text-anchor="middle" font-family="monospace" font-weight="700" fill="#3f3546">#${f}</text>`:''}</svg>`;
 const period=(m<1||m>12)?0:(y>=425&&y<=429)?1:(y>=432&&y<=438)?2:0;
 let fake=[];
 if(period===0)fake.push('production date not a real run (months 1–12, years 425–429 or 432–438)');
 if(!(f>=1&&f<=35))fake.push('facility number outside 1–35');
 if(!davre)fake.push('wrong Davre logo');
 if(period===2&&rl!=='ok')fake.push('second-run ('+y+') ribwich needs the correct Ribwich logo');
 if(period===1&&rl!=='none')fake.push('first-run ('+y+') ribwich must have no Ribwich logo');
 if(!pst)fake.push('production-date stamp missing');
 if(!fst)fake.push('facility stamp missing');
 if(!((bun===1&&pick===1)||(bun===0&&pick===0)))fake.push(bun===1?'deluxe bun without extra pickles':'extra/no pickles on a normal bun');
 let v,parts=[];
 if(wrap){v=40;parts=[['Opened wrap: flat value',40]]}
 else if(fake.length){v=40;parts=[['Counterfeit: flat value',40]]}
 else{parts=[['Base',150]];if(meat)parts.push(['Double meat',800]);if(bun===1&&pick===1)parts.push(['Deluxe edition',300]);
  if((period===1&&m===1&&y===425)||(period===2&&m===12&&y===438))parts.push(['First/last production month',50]);
  if(period===1)parts.push(['First production run',80]);
  if(HIGH.includes(f))parts.push(['High-quality facility #'+f,50]);if(LOW.includes(f))parts.push(['Low-quality facility #'+f,-50]);
  v=Math.max(40,parts.reduce((a,p)=>a+p[1],0))}
 $('r_out').innerHTML=estimateBlock(v)+`<h3>Breakdown</h3><table>${parts.map(p=>`<tr><td>${p[0]}</td><td>${p[1]}</td></tr>`).join('')}</table>`+
  (fake.length&&!wrap?`<h3 class="bad">Counterfeit because</h3><ul>${fake.map(x=>`<li>${x}</li>`).join('')}</ul>`:'')+
  `<p class="note">Facilities: +50 at ${HIGH.join(', ')}; −50 at ${LOW.join(', ')}. Opened beats everything (40 even if double meat).</p>`}
const rtile=tileMaker('rib',265,104),RB=(o)=>{const d={wrap:0,meat:0,bun:0,pick:0,dv:0,rl:-1,pst:1,fst:1,nw:0,...o};return ribLayers(d.wrap,d.meat,d.bun,d.pick,d.dv,d.rl,d.pst,d.fst,d.nw)};
tool({id:'rib',label:'Ribwich appraisal',appraisal:true,
 html:`<div class="grid tiled">
 <div class="card">
  <label><span>1. Wrap</span><select id="r_wrap" class="tiles"><option value="0">Sealed</option><option value="1">Opened</option></select></label>
  <label><span>2. Bun</span><select id="r_bun" class="tiles"><option value="0">Normal</option><option value="1">Deluxe</option></select></label>
  <label><span>3. Pickles</span><select id="r_pick" class="tiles"><option value="0">Normal</option><option value="1">Extra</option></select></label>
  <label><span>4. Meat</span><select id="r_meat" class="tiles"><option value="0">Normal</option><option value="1">Double</option></select></label>
  <div class="row" style="gap:18px;flex-wrap:wrap;align-items:flex-end;justify-content:flex-start">
   <label><span>5. Date stamp</span><select id="r_pst" class="tiles"><option value="1">Present</option><option value="0">Missing</option></select></label>
   <label class="r_num"><span>Month</span><input type="number" id="r_m" value="6" min="0" max="20" style="width:60px"></label>
   <label class="r_num"><span>Year</span><input type="number" id="r_y" value="435" min="400" max="460" style="width:70px"></label></div>
  <div class="row" style="gap:18px;flex-wrap:wrap;align-items:flex-end;justify-content:flex-start">
   <label><span>6. Facility stamp</span><select id="r_fst" class="tiles"><option value="1">Present</option><option value="0">Missing</option></select></label>
   <label class="r_num"><span>Facility #</span><input type="number" id="r_f" value="10" min="0" max="60" style="width:60px"></label></div>
  <label><span>7. Ribwich logo</span><select id="r_rlogo" class="tiles"><option value="-1">None</option><option value="0" selected>Correct</option><option value="1">✗1</option><option value="2">✗2</option><option value="3">✗3</option></select></label>
  <label><span>8. Davre logo</span><select id="r_davre" class="tiles"><option value="0">Correct</option><option value="1">✗1</option><option value="2">✗2</option><option value="3">✗3</option><option value="4">✗4</option><option value="5">✗5</option><option value="6">✗6</option><option value="7">✗7</option></select></label>
  <p class="note">In the order you see them. Tiles are cut from the game's sprites; ✗ = a wrong logo (any of them makes it counterfeit). Double meat hides the bun and pickles. The game never makes a ribwich without pickles.</p>
 </div>
 <div class="card" style="align-self:start"><div id="r_img" style="width:530px;max-width:100%;margin:0 auto"></div>
  <div id="r_out" style="border-top:1px solid var(--line);margin-top:12px;padding-top:4px"></div></div>
</div>`,
 init(){
 ['r_wrap','r_meat','r_bun','r_pick','r_m','r_y','r_f','r_davre','r_rlogo','r_pst','r_fst'].forEach(i=>$(i).oninput=renderRib);
},
 tiles:()=>({
 r_wrap:[v=>RB({wrap:+v}),[0,0,265,104,.32],rtile],
 r_meat:[v=>RB({meat:+v,nw:1,pst:0,fst:0,dv:-1}),[92,54,58,50,1.3],rtile],
 r_bun:[v=>RB({bun:+v,nw:1,pst:0,fst:0,dv:-1}),[24,0,216,66,.37],rtile],
 r_pick:[v=>RB({pick:+v,nw:1,pst:0,fst:0,dv:-1}),[92,40,58,50,1.3],rtile],
 r_davre:[v=>RB({dv:+v}),[166,27,35,33,1.3],rtile],
 r_rlogo:[v=>RB({rl:+v,dv:-1}),[109,32,46,27,1.3],rtile],
 r_pst:[v=>RB({pst:+v,fst:0}),[42,76,52,26,1.3],rtile],
 r_fst:[v=>RB({fst:+v,pst:0}),[148,79,52,24,1.3],rtile]}),
 render:renderRib});
