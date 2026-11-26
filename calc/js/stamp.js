// Food stamps [code: InsStampHelper, StampUI]
const STAMP={logo:['logo_correct','logo_incorrect','logo_incorrect2','logo_incorrect3','logo_incorrect4','logo_incorrect5'],
 let:['letter_correct','letter_incorrect','letter_incorrect2','letter_incorrect3','letter_incorrect4','letter_incorrect5','letter_incorrect6','letter_incorrect7','letter_incorrect8'],
 chip:['chip_correct','chip_color','chip_damaged','chip_cracked']};
function stampLayers(seal,logo,lt,chip){return['card','text_box',seal>=0?'seal_golden':'',STAMP.logo[logo]||'',STAMP.let[lt]||'',STAMP.chip[chip]||''].filter(Boolean)}
function renderStamp(){
 const amt=+$('s_amt').value,seal=+$('s_seal').value,logo=+$('s_logo').value,lt=+$('s_let').value,chip=+$('s_chip').value;
 $('s_img').innerHTML=`<svg viewBox="0 0 137 96" style="width:100%;display:block;image-rendering:pixelated;border-radius:6px">${stampLayers(seal,logo,lt,chip).map(n=>`<image href="img/stamp/${n}.png" width="137" height="96"/>`).join('')}<text x="35.5" y="42.6" text-anchor="middle" font-size="7" font-family="monospace" font-weight="700" fill="#e6f2f2">${amt} CREDITS</text></svg>`;
 const why=[],real=[40,80,120,160,200].includes(amt);
 if(!real)why.push(`${amt} isn't a real value (40, 80, 120, 160, 200)`);
 if(seal>=0&&amt<160)why.push('gold seal on a stamp under 160');
 if(seal<0&&amt>=160)why.push('no seal on a 160+ stamp');
 if(logo)why.push(logo<0?'logo missing':'wrong logo');
 if(lt)why.push(lt<0?'lettering missing':'wrong lettering');
 if(chip)why.push(chip<0?'chip missing':'bad chip');
 $('s_out').innerHTML=why.length
  ?`<div class="muted">Verdict</div><div class="big bad">Counterfeit</div><ul style="margin:4px 0 0;padding-left:18px">${why.map(w=>`<li>${w}</li>`).join('')}</ul><p class="note">Worth nothing at the Commissary. Base value still reads ${Math.floor(.75*amt)} until it's exposed.</p>`
  :`<div class="muted">Verdict</div><div class="big good">Genuine</div><p style="margin:4px 0 0">Redeems for <b>${amt}</b> Commissary credit. Base value ${Math.floor(.75*amt)}.</p>`}
const stile=tileMaker('stamp',137,96);
tool({id:'stamp',label:'Food stamps',
 html:`<div class="grid">
 <div class="card">
  <label><span>1. Printed value</span><select id="s_amt"><option value="40">40</option><option value="80">80</option><option value="120">120</option><option value="160">160</option><option value="200">200</option><option value="50">50</option><option value="90">90</option><option value="130">130</option><option value="170">170</option><option value="210">210</option></select></label>
  <label><span>2. Seal</span><select id="s_seal" class="tiles"><option value="-1">None</option><option value="0">Gold shield</option></select></label>
  <label><span>3. Logo</span><select id="s_logo" class="tiles"><option value="0">Correct</option><option value="1">Wrong 1</option><option value="2">Wrong 2</option><option value="3">Wrong 3</option><option value="4">Wrong 4</option><option value="5">Wrong 5</option><option value="-1">Missing</option></select></label>
  <label><span>4. Lettering</span><select id="s_let" class="tiles"><option value="0">Correct</option><option value="1">Bold</option><option value="2">Socal progrm</option><option value="3">No Republic</option><option value="4">Pink</option><option value="5">Font</option><option value="6">Thin</option><option value="7">Rebuplic</option><option value="8">Squashed</option><option value="-1">Missing</option></select></label>
  <label><span>5. Chip</span><select id="s_chip" class="tiles"><option value="0">Correct</option><option value="1">Dark</option><option value="2">Damaged</option><option value="3">Cracked</option><option value="-1">Missing</option></select></label>
  <div id="s_out" style="border-top:1px solid var(--line);margin-top:12px;padding-top:4px"></div>
 </div>
 <div class="card" style="align-self:start"><div id="s_img" style="max-width:548px"></div>
  <h3>What fakes get wrong</h3><table><tr><th>Part</th><th>Share of fakes</th><th>How</th></tr>
   <tr><td>Logo</td><td>34%</td><td>one of 5 wrong logos, or missing</td></tr>
   <tr><td>Lettering</td><td>34%</td><td>one of 8 wrong letterings, or missing</td></tr>
   <tr><td>Chip</td><td>34%</td><td>dark, damaged, cracked or missing</td></tr>
   <tr><td>Value</td><td>20%</td><td>+10: 50, 90, 130, 170, 210</td></tr>
   <tr><td>Seal</td><td>17%</td><td>gold seal on the wrong side of 160</td></tr></table>
  <p class="note">Real stamps: 40 (34%), 80, 120, 160 (17% each), 200 (15%); the seal is on exactly the 160+ ones. A real stamp redeems at the Commissary for its printed value; a fake is exposed when you try and gives nothing. Base value is 0.75 × the printed value. [code: InsStampHelper, PreBuiltItemHelper.CreateRealStamp / CreateFakeStamp]</p></div>
</div>`,
 init(){
 ['s_amt','s_seal','s_logo','s_let','s_chip'].forEach(i=>$(i).oninput=renderStamp);
},
 tiles:()=>({
 s_seal:[v=>stampLayers(+v,0,0,0),[108,50,28,28,1.8],stile],
 s_logo:[v=>stampLayers(-1,+v,0,0),[6,49,59,43,1.1],stile],
 s_let:[v=>stampLayers(-1,0,+v,0),[65,55,47,31,1.35],stile],
 s_chip:[v=>stampLayers(-1,0,0,+v),[104,27,29,25,1.8],stile]}),
 render:renderStamp});
