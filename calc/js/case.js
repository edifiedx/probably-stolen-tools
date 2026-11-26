// Display case: static buyer-tier reference [code: ShowcaseHelper]
tool({id:'case',label:'Display case',
 html:`
<div class="card"><h3 style="margin-top:0">Who the display case sends, by the type's total value in the case</h3>
<div class="scroll"><table class="lt">
<tr><th>Type</th><th>Tier 1 (under 145)</th><th>Tier 2 (145+)</th><th>Tier 3 (350+, day 14+)</th></tr>
<tr><td>Water</td><td>Thirsty spacer / scav</td><td>Spacer</td><td>Water stockpiler</td></tr>
<tr><td>Food</td><td>Spacer / hungry spacer / spacer cook</td><td>Expedition supplier</td><td>Private chef (upper)</td></tr>
<tr><td>Medical</td><td>Injured spacer / sick child's caretaker / low-level doctor</td><td>Nurse</td><td>Hospital supplier (upper)</td></tr>
<tr><td>Material</td><td>Repairman / scrap buyer / maintenance worker</td><td>Lower-level inventor</td><td>Station engineer</td></tr>
<tr><td>Module, tool</td><td><span class="muted">never: always tier 2+</span></td><td>Lower-level inventor</td><td>Station engineer</td></tr>
<tr><td>Household</td><td>Spacer / young spacer / lower-level parent</td><td>Citizen</td><td>Upper-level servant <b>(300+)</b></td></tr>
<tr><td>Weapon, armor, ammo</td><td>Scavenger</td><td>Self-defense enthusiast</td><td>Private security contractor</td></tr>
<tr><td>Substance</td><td>Desperate addict</td><td>Worn-out spacer</td><td>Upper-level hedonist</td></tr>
</table></div>
<p class="note">Names from the game's name keys (approximate English). One table row per type; the value is the sum of every item of that type in the case.</p></div>
<div class="grid" style="margin-top:16px">
<div class="card"><h3 style="margin-top:0">Rules</h3><ul style="margin:0;padding-left:18px;font-size:13px;line-height:1.5">
<li>Each day the case sends <b>one buyer per type</b> for its top <b>N</b> types, ranked by total value. N = 1, +1 Showcase I, +1 Showcase II, +1 Wild buyer referral.</li>
<li>Type value = each item's current value with its contents. Water containers count the water <i>and</i> the container's own price (pitcher 25, water tank 350…).</li>
<li><b>Store attractiveness 400+</b> lifts every tier-1 buyer to tier 2. It never gives tier 3.</li>
<li>Water: if most of the water is <b>Pure</b>, it's the stockpiler at any value (day 14+). Mostly <b>high quality</b> gives at least tier 2.</li>
<li><b>Items with several types count their full value toward each one.</b> A medical + luxury item adds its whole price to Medical and to Luxury. Ties keep the order the items sit in the case.</li>
<li>Energy cells count as <b>Material</b>, and water rations count as <b>Water</b>.</li>
<li>Ranked types: food, medical, material, household, substance, weapon, water, armor, tool, module, ammo. Luxury isn't ranked; it only feeds the discerning shopper.</li>
</ul></div>
<div class="card"><h3 style="margin-top:0">Discerning shopper (Upper Level perk)</h3><p style="margin:0;font-size:13px">With <b>Discerning Taste</b> unlocked and any <b>luxury</b> item in the case (fillets, caviar, master or reserve wine…), each day there's a <b>1 + Upper Level rep ÷ 5 %</b> chance of an extra discerning shopper, with a cooldown between visits. From day 14.</p>
<p class="note">Code: ShowcaseHelper.CreateClientByStockType, GetDiscerningShopperChance.</p></div>
</div>
`});
