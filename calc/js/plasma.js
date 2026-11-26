// Plasma appraisal [code: PlasmaHelper.GetCorrectValue]
function renderPlasma(){
 const seal=$('p_seal').value,colRaw=$('p_col').value,col=colRaw==='POOR2'?'POOR':colRaw,wear=$('p_wear').value,crack=$('p_crack').value==='1',unc=$('p_unc').value==='1',reinf=$('p_reinf').value==='1';
 // sprite layers, bottom to top (all 319×124 in the game)
 const L=[{STANDARD:'color_normal',HIGH_QUALITY:'color_high_quality',POOR:'color_poor1',POOR2:'color_poor2'}[colRaw],'cartridge',
  wear==='WEAR'?'condition_wear':wear==='WEAR_HEAVY'?'condition_heavy_wear':'',unc?'condition_screws':'',reinf?'condition_reinforced':'',crack?'condition_crack1':'',
  {LL:'seal_ll',ZHONGHUA:'seal_zhong',REPUBLIC:'seal_republic',IGNITION_LAB:'seal_ignition'}[seal]||''].filter(Boolean);
 $('p_img').innerHTML=L.map(n=>`<img src="img/plasma/${n}.png" alt="">`).join('');
 const parts=[['Base',300]];
 if(wear==='WEAR')parts.push(['Worn casing',-45]);if(wear==='WEAR_HEAVY')parts.push(['Heavy wear',-90]);
 if(crack)parts.push(['Cracked casing',-150]);if(unc)parts.push(['Uncovered screw',-30]);if(reinf)parts.push(['Reinforced casing',60]);
 if(col==='POOR')parts.push(['Poor colour',-150]);if(col==='HIGH_QUALITY')parts.push(['High-quality colour',150]);
 const clean=wear==='NONE'&&!crack&&!unc;let why='';
 if(seal==='LL'){if(col!=='HIGH_QUALITY')parts.push(['LL seal',60]);else why='the LL seal gives nothing on high-quality colour.'}
 else if(seal==='ZHONGHUA'){if(clean&&col==='STANDARD')parts.push(['Zhonghua seal',120]);else why='Zhonghua +120 needs standard colour and no wear, crack or uncovered screw (reinforced is fine).'}
 else if(seal==='REPUBLIC'){if(!crack&&col==='STANDARD')parts.push(['Republic seal',120]);else why='Republic +120 needs standard colour and no crack (wear, screw and reinforcement are fine).'}
 else if(seal==='IGNITION_LAB'){if(clean&&!reinf&&col==='HIGH_QUALITY')parts.push(['Ignition Lab seal',750]);else why='Ignition Lab +750 needs high-quality colour and a plain casing: no wear, crack, uncovered screw or reinforcement.'}
 const v=parts.reduce((a,p)=>a+p[1],0),fl=Math.max(v,90);
 $('p_out').innerHTML=estimateBlock(fl)+`<h3>Breakdown</h3><table>${parts.map(p=>`<tr><td>${p[0]}</td><td>${p[1]>0&&p[0]!=='Base'?'+':''}${p[1]}</td></tr>`).join('')}${v<90?'<tr><td>Floor</td><td>90</td></tr>':''}</table>`+
  (why?`<p class="note warn">No seal bonus: ${why}</p>`:'')+
  `<p class="note">Seal bonuses: LL +60 (standard or poor colour), Zhonghua +120, Republic +120, Ignition Lab +750 (a mint lab cell is 1,200). Minimum value 90.</p>`}
const base=['color_normal','cartridge'];
const COL={STANDARD:'color_normal',HIGH_QUALITY:'color_high_quality',POOR:'color_poor1',POOR2:'color_poor2'};
const SEAL={LL:'seal_ll',ZHONGHUA:'seal_zhong',REPUBLIC:'seal_republic',IGNITION_LAB:'seal_ignition'};
const WEAR={WEAR:'condition_wear',WEAR_HEAVY:'condition_heavy_wear'};
const tile=tileMaker('plasma',319,124);
tool({id:'plasma',label:'Plasma appraisal',appraisal:true,
 html:`<div class="grid tiled">
 <div class="card">
  <label><span>1. Plasma colour</span><select id="p_col" class="tiles"><option value="STANDARD">Standard</option><option value="HIGH_QUALITY">High quality</option><option value="POOR">Poor (grey)</option><option value="POOR2">Poor (green)</option></select></label>
  <label><span>2. Seal</span><select id="p_seal" class="tiles"><option value="LL">LL</option><option value="ZHONGHUA">Zhonghua</option><option value="REPUBLIC">Republic</option><option value="IGNITION_LAB">Ignition Lab</option><option value="NONE">None</option></select></label>
  <label><span>3. Casing wear</span><select id="p_wear" class="tiles"><option value="NONE">None</option><option value="WEAR">Worn</option><option value="WEAR_HEAVY">Heavy</option></select></label>
  <label><span>4. Corner screws</span><select id="p_unc" class="tiles"><option value="0">Covered</option><option value="1">Uncovered</option></select></label>
  <label><span>5. Casing</span><select id="p_reinf" class="tiles"><option value="0">Plain</option><option value="1">Reinforced</option></select></label>
  <label><span>6. Crack</span><select id="p_crack" class="tiles"><option value="0">None</option><option value="1">Cracked</option></select></label>
  <p class="note">In the order you see them. Tiles are cut from the game's sprites; the two poor colours are worth the same.</p>
 </div>
 <div class="card" style="align-self:start"><div class="sprite" id="p_img" style="aspect-ratio:319/124;max-width:638px;margin:0"></div>
  <div id="p_out" style="border-top:1px solid var(--line);margin-top:12px;padding-top:4px;max-width:638px"></div></div>
</div>`,
 init(){
 ['p_seal','p_col','p_wear','p_crack','p_unc','p_reinf'].forEach(i=>$(i).oninput=renderPlasma);
},
 tiles:()=>({
 p_col:[v=>[COL[v],'cartridge'],[110,14,100,96,.55],tile],
 p_seal:[v=>SEAL[v]?[...base,SEAL[v]]:base,[228,50,70,54,1],tile],
 p_wear:[v=>WEAR[v]?[...base,WEAR[v]]:base,[0,0,46,48,1.15],tile],
 p_unc:[v=>v==='1'?[...base,'condition_screws']:base,[12,12,27,27,2],tile],
 p_reinf:[v=>v==='1'?[...base,'condition_reinforced']:base,[74,0,44,36,1.5],tile],
 p_crack:[v=>v==='1'?[...base,'condition_crack1']:base,[45,70,80,54,1],tile]}),
 render:renderPlasma});
