// Cigarettes [code: InsCigaretteHelper, ItemConditionList]
// Prefab order (CigaretteUI lists in level1): index 0 is genuine. Box faults are faint tints over the box.
const CIG_LET=['letter-correct','letter-font','letter-incorrect1','letter-incorrect2','letter-incorrect3','letter-incorrect4','letter-chinese','letter-incorrect5'];
const CIG_LOGO=['logo-correct','logo-simple','logo-complexe1','logo-complexe2','logo-correct'];// 4 = the correct logo flipped upside down (player-confirmed), about its own middle
const CIG_SEAL=['seal-correct','seal-open'];
const CIG_TINT=['','rgba(255,255,255,.098)','rgba(0,0,0,.098)','rgba(255,0,0,.078)','rgba(255,157,0,.078)'];
function cigLayers(let_,logo,box,seal){return `<img src="img/cig/box_ok.png">${CIG_TINT[box]?`<div class="tint" style="background:${CIG_TINT[box]}"></div>`:''}`+
 (logo>=0?`<img src="img/cig/${CIG_LOGO[logo]}.png"${logo===4?' style="transform:scaleY(-1);transform-origin:50% 52.13%"':''}>`:'')+(let_>=0?`<img src="img/cig/${CIG_LET[let_]}.png">`:'')+(seal>=0?`<img src="img/cig/${CIG_SEAL[seal]}.png">`:'')}
function renderCigGallery(){
 const fig=(lbl,html,ok)=>`<figure class="${ok?'ok':''}"><div class="sprite" style="width:83px;aspect-ratio:83/141;margin:0">${html}</div>${lbl}</figure>`;
 const opt=id=>[...$(id).querySelectorAll('input')].map(i=>i.nextSibling.textContent);
 const row=(t,id,f)=>`<h3>${t}</h3><div class="gal">${opt(id).map((n,i)=>{const v=+$(id).querySelectorAll('input')[i].value;return fig(n,f(v),v===0)}).join('')}</div>`;
 $('c_gal').innerHTML=row('Seal','c_seal',v=>cigLayers(0,0,0,v))+row('Logo','c_logo',v=>cigLayers(0,v,0,0))+row('Lettering','c_let',v=>cigLayers(v,0,0,0))+row('Box colour','c_box',v=>cigLayers(0,0,v,0))}
// Box colour check. box_ok.png is two flat colours (cream 213,210,184 and red 133,55,55); each fault is a flat
// overlay (CIG_TINT), so the five possible on-screen colours of each area are known exactly. The EyeDropper API
// (Edge/Chrome) can sample anywhere on screen, including the game window.
const CIG_BASE={cream:[213,210,184],red:[133,55,55]},CIG_TINT_RGBA=[null,[255,255,255,.098],[0,0,0,.098],[255,0,0,.078],[255,157,0,.078]];
const CIG_BOX_NAMES=['Correct','Paler','Darker','Redder','More orange'];
function cigRef(area,box){const c=CIG_BASE[area],t=CIG_TINT_RGBA[box];return t?c.map((v,i)=>v*(1-t[3])+t[i]*t[3]):c}
function cigMatch(hex){const m=/^#?([0-9a-f]{6})$/i.exec(hex.trim());if(!m)return null;
 const rgb=[0,2,4].map(i=>parseInt(m[1].substr(i,2),16));let best=null;
 for(const area of ['cream','red'])for(let b=0;b<5;b++){const r=cigRef(area,b),d=Math.hypot(...r.map((v,i)=>v-rgb[i]));
  if(!best||d<best.d)best={area,b,d,r}}
 const near=[0,1,2,3,4].map(b=>({b,d:Math.hypot(...cigRef(best.area,b).map((v,i)=>v-rgb[i]))})).sort((x,y)=>x.d-y.d);
 return {rgb,best,near}}
function showCigPick(hex){const R=cigMatch(hex),out=$('c_pickres');if(!R){out.textContent='';return}
 $('c_sw').style.background='rgb('+R.rgb.join(',')+')';const {best,near}=R,rgbs=v=>v.map(Math.round).join(', ');
 if(best.d>12){out.innerHTML=`No close match (nearest is ${CIG_BOX_NAMES[best.b]} ${best.area}, off by ${best.d.toFixed(0)}). Pick a flat patch of the box's cream or red, away from the logo and lettering; if the game adds a screen filter, sample a known-genuine pack to compare.`;return}
 out.innerHTML=`Looks <b>${CIG_BOX_NAMES[best.b]}</b> (${best.area} area, off by ${best.d.toFixed(1)}; next ${CIG_BOX_NAMES[near[1].b]} at ${near[1].d.toFixed(1)}). Expected ${best.area} for each: `+
  [0,1,2,3,4].map(b=>`${CIG_BOX_NAMES[b]} ${rgbs(cigRef(best.area,b))}`).join(' · ');
 $('c_box').value=String(best.b);renderCig()}
function renderCig(){
 $('c_img').innerHTML=cigLayers(+$('c_let').value,+$('c_logo').value,+$('c_box').value,+$('c_seal').value);
 const parts=[['Seal','c_seal',10],['Logo','c_logo',20],['Lettering','c_let',30],['Box colour','c_box',20]];
 const bad=parts.filter(p=>$(p[1]).value!=='0');
 $('c_out').innerHTML=`<div class="muted">Verdict</div><div class="big ${bad.length?'bad':'good'}">${bad.length?'Counterfeit':'Genuine'}</div>
  <div>${bad.length?`Shown as −50%. Confront with: <b>${bad.map(b=>b[0]).join('</b> or <b>')}</b> (any listed fault is accepted).`:'All four match the guide. Telling the customer it\'s genuine gives +2 rep with their faction.'}</div>`}
tool({id:'cig',label:'Cigarettes',
 html:`<div class="grid">
 <div class="card">
  <label><span>Seal</span><select id="c_seal"><option value="0">Correct</option><option value="1">Torn</option><option value="-1">Missing</option></select></label>
  <label><span>Logo</span><select id="c_logo"><option value="0">Correct</option><option value="1">Simple</option><option value="2">Complex</option><option value="3">Complex 2</option><option value="4">Upside down</option><option value="-1">Missing</option></select></label>
  <label><span>Lettering</span><select id="c_let"><option value="0">Correct</option><option value="1">Font</option><option value="2">i/y</option><option value="3">a/e</option><option value="4">no g</option><option value="5">m/w</option><option value="7">n/m</option><option value="6">Chinese</option><option value="-1">Missing</option></select></label>
  <label><span>Box colour</span><select id="c_box"><option value="0">Correct</option><option value="1">Paler</option><option value="2">Darker</option><option value="3">Redder</option><option value="4">More orange</option></select></label>
  <div class="row" style="align-items:center;gap:8px;margin:-2px 0 8px"><button id="c_pick" type="button" style="background:var(--chip);color:var(--ink);border:1px solid var(--line);border-radius:6px;padding:5px 10px;font:inherit;cursor:pointer;white-space:nowrap;flex:none">🎯 Pick pack colour</button><input id="c_hex" class="serial" placeholder="#RRGGBB" maxlength="7" style="width:90px"><span id="c_sw" style="display:inline-block;width:22px;height:22px;border-radius:4px;border:1px solid var(--line)"></span></div>
  <div id="c_pickres" class="note" style="margin-top:-4px"></div>
  <div id="c_out" style="border-top:1px solid var(--line);margin-top:12px;padding-top:4px"></div>
 </div>
 <div class="card" style="align-self:start"><div class="sprite" id="c_img" style="width:249px;max-width:100%;aspect-ratio:83/141;margin:0 auto"></div>
<h3>What fakes get wrong</h3><table><tr><th>Part</th><th>Share of fakes</th><th>How</th></tr>
  <tr><td>Seal</td><td>17%</td><td>the other seal, or missing</td></tr>
  <tr><td>Logo</td><td>34%</td><td>one of 4 wrong logos, or missing</td></tr>
  <tr><td>Lettering</td><td>50%</td><td>one of 7 wrong letterings, or missing</td></tr>
  <tr><td>Box colour</td><td>34%</td><td>one of 4 wrong colours</td></tr></table>
  <p class="note">Rolls of 30/20/20/10% repeated until at least one part is wrong, so a fake can have several faults and shares add up past 100%. Anything missing is an instant tell. Check in this order: seal, logo, lettering, box colour.</p></div>
</div>
<div class="card" style="margin-top:16px"><h3 style="margin-top:0">Every variant (green outline = genuine)</h3><div id="c_gal"></div></div>
`,
 init(){
$('c_hex').oninput=e=>showCigPick(e.target.value);
$('c_pick').onclick=async()=>{if(!window.EyeDropper){$('c_pickres').textContent='This browser has no colour picker (EyeDropper works in Edge and Chrome). Type the hex instead.';return}
 try{const r=await new EyeDropper().open();$('c_hex').value=r.sRGBHex;showCigPick(r.sRGBHex)}catch(e){}};
 ['c_seal','c_logo','c_let','c_box'].forEach(i=>$(i).oninput=renderCig);
},
 render:()=>{renderCig();renderCigGallery()}});
