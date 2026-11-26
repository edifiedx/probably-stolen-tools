// Hand appraisal [code: AppHandHelper, AppHandUI]
// AppHandUI: per-material lists, all 456×402 (hand by condition, addons, interface full/symbol). Game's own names.
const H_MAT={0:'1steel',50:'2carbon',200:'3gold'},H_COND={0:'hand_1normal','-35':'hand_2wear','-85':'hand_3damage'},H_IF={0:'emg',45:'emgp',120:'ni'};
// Gold always shows the symbol in game (player-confirmed), though AppHandHelper rolls FULL/SYMBOL 50/50 for every material and
// the gold text sprites exist; the gold UI's 'full' slots presumably point at the symbol objects in the prefab.
function handLayers(mat,cond,iff,mark,arm,bla){const p=H_MAT[mat]||'1steel',i=H_IF[iff],sym=mark==='SYMBOL'||p==='3gold';
 const face=!i?'':p==='1steel'?`1steel_int_${sym?'syml':'full'}_${i}`:p==='2carbon'?`2carbon_int_${sym?'symboll':'full'}_${i}`:`3gold_interface_${sym?'symbol_':''}${i}`;
 return [`${p}_${H_COND[cond]||'hand_1normal'}`,arm?`${p}_addon_1armor`:'',bla?`${p}_addon_2blade`:'',face].filter(Boolean)}
function renderHand(){
 const mat=+$('h_mat').value,iff=+$('h_if').value,cond=+$('h_cond').value,add=+$('h_add').value,arm=!!(add&1),bla=!!(add&2);
 // exact 2× (like plasma) so every game pixel is a clean 2×2 block; cropped to the hand + blade area (x 104–306, y 38–348)
 const HS=2,CX=104,CY=38;
 $('h_img').innerHTML=`<div style="position:relative;overflow:hidden;width:${202*HS}px;height:${310*HS}px;margin:0 auto;background:#3a3b3f;border-radius:6px">${
  handLayers(mat,cond,iff,'FULL',arm,bla).map(n=>`<img src="img/hand/${n}.png" alt="" style="position:absolute;left:${-CX*HS}px;top:${-CY*HS}px;width:${456*HS}px;height:${402*HS}px;image-rendering:pixelated">`).join('')}</div>`;
 let v=100,parts=[['Base',100]];
 if(mat)parts.push([$('h_mat').selectedOptions[0].text,mat]);
 if(iff)parts.push([$('h_if').selectedOptions[0].text+' interface',iff]);
 if(cond)parts.push([$('h_cond').selectedOptions[0].text,cond]);
 if(arm)parts.push(['Armored',50]);if(bla)parts.push(['Bladed',80]);
 if(mat===50&&(iff===45||iff===120)&&cond===0&&arm&&bla)parts.push(['Tactical set',100]);
 if(mat===200&&iff===120&&cond===0)parts.push(['Deluxe set',200]);
 v=parts.reduce((a,p)=>a+p[1],0);const floored=Math.max(v,50);
 $('h_out').innerHTML=estimateBlock(floored)+`<h3>Breakdown</h3><table>${parts.map(p=>`<tr><td>${p[0]}</td><td>${p[1]>0&&p[0]!=='Base'?'+':''}${p[1]}</td></tr>`).join('')}${v<50?'<tr><td>Floor</td><td>50</td></tr>':''}</table>`}
const htile=tileMaker('hand',456,402);
tool({id:'hand',label:'Hand appraisal',appraisal:true,
 html:`<div class="grid tiled">
 <div class="card">
  <label><span>1. Material</span><select id="h_mat" class="tiles"><option value="0">Steel</option><option value="50">Carbon</option><option value="200">Gold plated</option></select></label>
  <label><span>2. Condition</span><select id="h_cond" class="tiles"><option value="0">None</option><option value="-35">Wear</option><option value="-85">Damage</option></select></label>
  <label><span>3. Interface</span><select id="h_if" class="tiles"><option value="0">EMG</option><option value="45">EMG+</option><option value="120">Neural</option><option value="-60">Unspecified</option></select></label>
  <label><span>4. Add-ons</span><select id="h_add" class="tiles"><option value="0">None</option><option value="1">Armored</option><option value="2">Bladed</option><option value="3">Both</option></select></label>
  <p class="note">Tiles are cut from the game's sprites (shown on steel). On steel and carbon each interface comes labelled as text or as a symbol (both shown); gold hands only ever show the symbol. The label doesn't change the value.</p>
 </div>
 <div class="card" style="align-self:start"><div id="h_img"></div>
  <div id="h_out" style="border-top:1px solid var(--line);margin-top:12px;padding-top:4px"></div></div>
</div>`,
 init(){
 ['h_mat','h_if','h_cond','h_add'].forEach(i=>$(i).oninput=renderHand);
},
 tiles:()=>({
 h_mat:[v=>handLayers(+v,0,0,'FULL',0,0),[150,40,160,310,.3],htile],
 h_cond:[v=>handLayers(0,+v,0,'FULL',0,0),[160,95,140,150,.45],htile],
 // interface: text label above, symbol label below (one option, two looks)
 h_if:[v=>[handLayers(0,0,+v,'FULL',0,0),+v===-60?null:handLayers(0,0,+v,'SYMBOL',0,0)],[190,242,62,38,1.4],
  (L,crop)=>htile(L[0],crop)+(L[1]?htile(L[1],crop):'')],
 h_add:[v=>handLayers(0,0,0,'FULL',!!(+v&1),!!(+v&2)),[100,35,210,310,.25],htile]}),
 render:renderHand});
