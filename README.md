# Probably Stolen Tools

Two pages share the same tool modules (`calc/js/`):

- `calc/index.html`: the public calculators (published to GitHub Pages; no save reading).
- `calc/hud.html`: your own page, the same tools plus the save HUD, Week ahead and Machines. Run
  `python serve.py` and open http://127.0.0.1:8765/ (standard library only); it reads your newest
  `save_N.es3` every 20 s. Opening `calc/hud.html` directly still works; use the "Load save" button.

- **HUD** (top): day and weekday, cash, buyout price with progress, next aug, rent, Honest Merchant, the
  bad-chem fraud counter. The appraiser rank is a global setting (taken from the save) and hides item
  types you can't get or have blocked on your appraisal sign.
- **Week ahead**: the next 14 days of weekly visitors for your unlocks and perks, rent and the aug;
  requests, reputation and the buyout price over time.
- **Immunivax**: serial checker (recalled batches) and the label/indicator/body checklist.
- **Cigarettes**: which part fakes get wrong most often, in checking order.

- **Hand appraisal**: pick material, interface, condition and addons; get the true value, the best
  estimate (true value + 5 %, the top of the Perfect band) and what each estimate pays at your rank.
- **Ribwich appraisal**: wrap, meat, bun, pickles, date, facility number, logos and stamps; get the
  value, or why it's counterfeit.
- **Plasma appraisal**: seal, colour, wear, crack, uncovered screw, reinforced; get the value and
  which seal bonus applies (or why it doesn't).
- **Water**: cycle-by-cycle simulation of a hydroreed or a water purifier on a container, with purity,
  grade, sale value and a crop-damage check.
- **Modules & crops**: add modules to a hydroponic or purifier and see speed, power, harvest, cycles to
  harvest, or max purity. Crop table with traits applied.

How it all works, with what's from the code and what's assumed: [docs/mechanics.md](docs/mechanics.md).
