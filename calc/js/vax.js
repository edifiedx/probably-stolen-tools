// Immunivax [code: InsInjectorHelper, ItemConditionList]
const RECALLED=[250,251,301,355,385,386,421];
const FAKE_CO=['Micheal Pharmaceutical','Carmicheal Inc.','Carmiicheal Phamaceutical','Carmicheal Pharmaceutical Ltd.','Crmichal Pharmaceutical',"Carmicheal's Meds",'Carmicheal','(blank)'];
const FAKE_MOD=['Immunivaxine','Immunovax','Imunivax','ImmuniPro','ImmuniVax 3000','Im univax','Immunivx','Immunevax','Imm nivax','(blank)'];
function serialVerdict(s){s=s.replace(/\s/g,'');if(!s)return null;
 if(!/^\d+$/.test(s))return['bad','not all digits → counterfeit'];
 if(s.length!==7)return['bad',`${s.length} digits, a real serial has 7 → counterfeit`];
 const p=+s.slice(0,3);
 if(RECALLED.includes(p))return['bad',`prefix ${p} is a recalled batch → unusable`];
 if(p<125||p>455)return['bad',`prefix ${p} is outside 125–455 → counterfeit`];
 return['good',`prefix ${p} is a good batch`]}
function renderVax(){
 const sv=serialVerdict($('v_ser').value),co=$('v_co').checked,mo=$('v_mod').checked,ind=$('v_ind').value,body=$('v_body').value;
 const issues=[];let kind='genuine';
 if(sv&&sv[0]==='bad'){issues.push('Serial: '+sv[1]);kind=sv[1].includes('recalled')?'unusable':'counterfeit'}
 if(!co){issues.push('Label: company name is off');kind='counterfeit'}
 if(!mo){issues.push('Label: model name is off');kind='counterfeit'}
 if(body.startsWith('col')){issues.push('Colour: wrong body colour');kind='counterfeit'}
 if(body.startsWith('dmg')){issues.push('Body: damaged');kind='unusable'}
 // InjectorUI: body (or a wrong-colour body), damage overlay, indicator display, cap
 $('v_img').innerHTML=[body.startsWith('col')?'injector_color'+body.slice(3):'injector_base',body.startsWith('dmg')?'injector_dam'+body.slice(3):'',
  {0:'indicator_green',1:'indicator_orange',3:'indicator_red'}[ind],'cap'].filter(Boolean).map(n=>`<img src="img/vax/${n}.png">`).join('');
 if(ind==='3'){issues.push('Indicator: unusable');kind='unusable'}
 if(ind==='1'){issues.push('Indicator: expired');kind='expired'}
 const MOD={genuine:0,expired:-50,counterfeit:-75,unusable:-90};
 const pending=kind==='genuine'&&!sv;
 $('v_out').innerHTML=`<div class="muted">Verdict</div><div class="big ${pending?'muted':kind==='genuine'?'good':'bad'}">${pending?'Check the serial':kind[0].toUpperCase()+kind.slice(1)}</div>
  <div>${pending?'Everything else looks right. Type the serial.':kind==='genuine'?'Nothing wrong found. Full value 160.':`Shown as ${MOD[kind]}%. Confront with: <b>${issues[0].split(':')[0]}</b>`}</div>
  ${issues.length?`<ul>${issues.map(i=>`<li>${i}</li>`).join('')}</ul>`:''}
  <h3>Recalled batches (first 3 digits)</h3><div style="font:600 18px ui-monospace,Consolas,monospace">${RECALLED.join(' · ')}</div>
  <p class="note">Good serial = 7 digits: a prefix from 125 to 455 that isn't recalled, then 4 digits. Fakes use 6 or 8 digits, a prefix of 100–124 or 456–999, or nothing. (421 is on the recall list but the game never actually prints it.)</p>
  <h3>Fake label spellings</h3><p class="note" style="margin-top:0">Company: ${FAKE_CO.join(' · ')}<br>Model: ${FAKE_MOD.join(' · ')}</p>
  <p class="note">A counterfeit has exactly one fault (serial 25 %, colour 25 %, model 25 %, company 25 %). An unusable one has one of indicator, body damage or a recalled serial. Confronting with the right fault lowers the price; the wrong one fails.</p>`}
tool({id:'vax',label:'Immunivax',
 html:`<div class="grid">
 <div class="card">
  <label><span>Serial</span><input type="text" id="v_ser" class="serial" inputmode="numeric" maxlength="12" placeholder="e.g. 1724583"></label>
  <label><span>Company reads exactly “Carmicheal Pharmaceutical”</span><input type="checkbox" id="v_co" checked></label>
  <label><span>Model reads exactly “Immunivax”</span><input type="checkbox" id="v_mod" checked></label>
  <label><span>Indicator</span><select id="v_ind"><option value="0">Green (OK)</option><option value="1">Orange (expired)</option><option value="3">Red (spent)</option></select></label>
  <label><span>Body</span><select id="v_body"><option value="0">Clean</option><option value="dmg1">Damaged 1</option><option value="dmg2">Damaged 2</option><option value="dmg3">Damaged 3</option><option value="col1">Wrong colour 1</option><option value="col2">Wrong colour 2</option></select></label>
  <div class="sprite" id="v_img" style="aspect-ratio:231/39;margin-top:10px"></div>
 </div>
 <div class="card" id="v_out"></div>
</div>`,
 init(){
 ['v_ser','v_co','v_mod','v_ind','v_body'].forEach(i=>$(i).oninput=renderVax);
},
 render:renderVax});
