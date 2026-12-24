# Building Seif's Cut

`index.html` (the website), the offline file and the Claude copy are all the same page, built by `build.py` from the
files in `src/` and `data/`. A fresh copy of this branch builds an `index.html` byte for byte identical to the one on
`main`.

**The Claude copy is published by hand, so it can be behind the website.** It was last published on Dec 15, 2026, from
commit `e3aaa09` of this branch, as version 66 of the "Seif's Cut" artifact. To see whether it is behind, run
`git log --oneline e3aaa09..HEAD -- src data`: every commit it lists changed the page after that. Whoever publishes the
Claude copy again puts the new date, commit and version here. The version before it (65, Dec 10, 2026) is the Claude
copy that commit `a4497d3` builds, should it ever have to go back.

**How this came about:** until Dec 9, 2026 there was no separate source. The page was one file, and every change was a
script that edited that file directly (see `history/`). On Dec 9 it was cut into the parts below; from now on change the
parts and build.

## What to install

- **To build:** Python 3.8 or later. Nothing else.
- **To run the tests:** Node.js 18 or later, and Playwright 1.63 with its Chromium (installed by the commands under
  [Tests](#tests)).
- Git: nothing to set. `.gitattributes` makes every text file check out with LF line endings, also on Windows, so the
  build gives the same bytes everywhere.

## The files

| File | What it is |
| --- | --- |
| `build.py` | Puts the page together and writes the three copies |
| `src/page.html` | The HTML shell: the `<head>` links, the header and the empty containers the app fills in, with a `{{marker}}` where each file below goes and where the copies differ |
| `src/styles.css` | The stylesheet |
| `src/theme.js` | One line that applies the saved light/dark choice before the page is drawn |
| `src/engine.js` | The engine: builds a day's cards from the plan (swaps, replacements, other meals, the week's make-up) |
| `src/app.js` | The app: the views, saving and syncing progress, everything the buttons do |
| `data/plan.json` | The plan in English and Egyptian Arabic, and everything the engine works from (see below) |
| `index.html` | The website's page: built, not edited by hand |
| `api/` | The website's server side: reads and saves the progress (unchanged by this branch) |
| `tests/` | Browser tests, their runner and their data |
| `history/` | How the page was changed before it had a source. Not needed to build |

`data/plan.json`, top level:

- `en`, `ar`: the plan's words. `days` (7 days, each a list of `blocks`: the cards, with their tables and steps),
  `first` and `weekly` (the shopping lists), `before`, `ahead`, `altmeals` (the other meals), `out` (eating out).
  `⟦chk.T⟧`-style tokens in the text stand for an ingredient's name or amount; the engine fills them in for the
  replacement in use.
- `meta`: each card's kind (`meal`, `exercise`, `prep`, `wake`, `sleep`) and its time window, in minutes from midnight.
- `ing`: the ingredients that can be replaced, and their replacements. Since Dec 10 a replacement can also be picked
  one meal at a time only (`one`), count as red meat for the week (`red`), stand in for only part of the food with
  something else for the rest (`mode: "part"` or `share`, with `plus`: half the chicken, lean beef for the other half),
  and name itself its own way in a card's title (a field ending in `^`). `⟦chk.+180⟧` after a cooked weight adds the
  cooked weight of what shares the plate, and nothing otherwise. Since Dec 24 a replacement can also make the protein
  it loses up with chicken (`top: "chk"`): with one of those picked, every chicken piece of the week is the same few
  grams bigger (`topUp` in the engine works out how many, and the app passes it to every card and list as `up`). `up`
  on a replacement of the shrimp marks its piece as one of the week's chicken pieces; `max` caps the whole cups one
  line gets, and `cupW` names the cup. `⟦chk.fry200⟧`, `⟦chk.dfr250+150⟧` and `⟦shr.cnt140+140⟧` are minutes in the air
  fryer, minutes on defrost and "about how many breasts", worked out from the piece's weight (the number in the token,
  plus the top-up), so a bigger piece gets its own minutes.
- `sw`: swapping meals between days, the other meals, the weekly limits on fish, tuna and red meat.
- `nut`: the nutrition table (calories and 20 nutrients per 100 g of each food) the make-up balances.

The plan data is the master copy: nothing generates it. The written plan (the Claude doc "Seif's Cut: 1,300 kcal + Bike
Plan") is kept in step with it by hand, and the build doesn't read it.

## Build

```
python3 build.py
```

(On Windows: `py build.py` or `python build.py`.) It writes:

- `index.html`: **the website copy.** The offline copy plus the line `window.SEIF_HOST = 'web'`, which makes the page save
  progress through `/api/state`.
- `dist/seifs-cut-artifact.html`: **the Claude copy.** Claude adds `<!doctype>`, `<head>` and `<body>` around an
  artifact itself, so this copy leaves them out. It saves progress in the artifact's own storage.
- `dist/Seifs-Cut-Plan.html`: the offline copy. Open it in any browser; progress stays in that browser.

`python3 build.py --check` builds in memory and says whether `index.html` matches what `src/` and `data/` build (exit
code 1 if not).

### Putting a build live

- **Website:** `index.html` on `main` is what Vercel serves; pushing `main` deploys it. This branch itself never deploys:
  `vercel.json` here turns deployments off for the branch named `source`, so pushing it doesn't put a second copy of
  the site online on the same progress. `.vercelignore` keeps `src/`, `data/`, `tests/`, `history/` and the build files
  off the website if this branch is ever merged into `main` (merging changes nothing on the page).
- **Claude copy:** in a claude.ai chat, attach `dist/seifs-cut-artifact.html` and ask Claude to publish it as an update to
  your existing "Seif's Cut" artifact, keeping its link and its runtime capabilities (`db` and `user`) as they are. A new
  artifact would start with none of your saved progress. Then put the date, the commit and the new version in the
  paragraph at the top of this file.
- **Offline copy:** send or open `dist/Seifs-Cut-Plan.html` as it is.

## Tests

```
python3 build.py
cd tests
npm install
npx playwright install chromium
node run.js
```

`node run.js` (or `npm test`) runs every test one after another; `node run.js t_back t_prev` runs just those. Each test
opens `dist/Seifs-Cut-Plan.html` in Chromium with a fixed date, time and time zone (Cairo), in English and Arabic,
clicks through it, and checks what it shows and what it saves. What each test printed goes to `tests/out/<name>.log`, its
screenshots to `tests/out/`. They take about 3 minutes in all. They run one at a time because several browsers at once
slow the page enough for a wait to time out.

In the test browser a real reload of the file:// page can lose what was saved just before it (a blank page with no
script does the same), and a seeding script that puts the starting progress in "when there is none" can then write it
back over the saved progress. `t_xtra.js` therefore seeds on the first opening only (`#seed` in the address) and
opens the page again without it. It can still fail about once in a dozen runs at "still one after a reload": run it
again before looking for a bug in the page. `t_mm.js` and `t_tm.js` seed the same way and never reload, and `t_ex3.js`
goes from Progress to the Plan by its tab rather than by a reload.

| Test | What it checks |
| --- | --- |
| `smoke.js` | Every view, in both languages, at four dates (including next week and a Sunday), with no page errors |
| `t_alt.js`, `t_alt_ar.js` | "Another meal": the choices, their order, the weekly limits, what follows a pick, the groceries |
| `t_back.js` | Going back: a day's meals from Progress; changing this week's and last week's cards afterwards; meals already eaten keep what they had |
| `t_beef.js` | Lean beef in place of the chicken or the shrimp, or for half of it: the cards in both languages, one meal at a time, never from a shopping list, red meat counted for the week |
| `t_cheap.js` | (Engine, then the page.) The cheaper replacements: canned sardines for the tuna, a whole big cup of the plan's low-fat yogurt for the qareesh, chicken with no capsule for the shrimp. The week's chicken top-up: one number on every piece, on Saturday's cutting and bags, each card, its minutes, the lists and the week's balance; not on pieces bagged before the replacement was picked. Water in cups on every line that has an amount |
| `t_chk.js` | Chicken in place of the shrimp: every cut, the steps, the omega-3 capsule |
| `t_cu.js` | No "Yesterday's workouts" card; past workouts changed on Progress |
| `t_dill.js` | Dill's replacements and the "didn't have it" X |
| `t_ex3.js` | Workouts getting harder by the sessions done, bike and strength apart; a week or more without one takes a week back, six days nothing |
| `t_floor.js` | (Engine only, no browser.) The week's make-up with `dayFloor`: no day ends lighter than the plan's lightest day, the protein is still put back, and without the option nothing changes. The app turns it on from the week of Dec 27, 2026 (`FLOOR_FROM` in `src/app.js`); earlier weeks keep the make-up they were shown with |
| `t_half.js` | The half can of ful and of chickpeas: the other half goes straight into the freezer in the can's liquid and comes out with warm water on its day, in both languages, also when the second breakfast is moved to the next day; the beach cooler packs it frozen |
| `t_mk.js`, `t_mk2.js` | The week's make-up: extra food on its own line; the cards it changes |
| `t_mm.js` | Several days marked at once on Progress: the days that can be picked, a whole week at once, the bike, the strength circuit, the diet and one meal, what is saved, the numbers after a break, Undo, Arabic |
| `t_prev.js`, `t_prevex.js` | Yesterday's meal and workout marks on the tab that shows next week's same day |
| `t_whole.js` | (Engine only, no browser.) Whole loaves only: no card, other meal or snack bag has half a loaf, and the week's make-up leaves a meal's whole loaf out rather than half; the mackerel is bought raw, and Friday's card says first what to do if it is salted, pickled or smoked |
| `t_tm.js` | A workout at another time of its day: the choices each day has, the card's new place and timing line, the cards around it (meals, the rice, lights out), the Now/Next line, back to the usual time, Arabic, saved values that make no sense |
| `t_xtra.js` | "Extra food": the sheet, the step that shows what it would change before anything is saved (add it and adjust the meals, add it and leave them, or not at all), what is saved, the meals that give less for it, next week taking the rest, Progress, a day off the plan, a day of last week |

## Changing the page

- Change `src/` or `data/`, run `python3 build.py`, then the tests.
- Keep the `{{markers}}` in `src/page.html` exactly once each. `{{include …}}` is where a file goes; `{{doc-start}}`,
  `{{viewport}}`, `{{head-end}}` and `{{doc-end}}` are where the website and offline copies add the document skeleton (the
  Claude copy has none); `{{web-host}}` is where the website copy adds its one line.
- Saved progress outlives every version of the page: the website's, the Claude copy's and the browser's copy are all read
  through `normState` and `prune` in `src/app.js`. A change to what is saved has to keep reading what older pages saved.

## Left out of this branch

The repository is public, so these are not here:

- **Medical notes.** No blood test results are in any file here. Also left out: the plan made for a family member,
  the files you uploaded at the start of the chat (the plan's Word and PDF files, images, notes), and the plan
  write-up. The build reads none of them.
- **Passwords, tokens, keys:** none were in any of these files. The database's address and token live only in Vercel's
  environment variables, which `api/_db.js` reads when the site runs; the Claude copy's progress lives in Claude.
- **Your weigh-ins in the tests:** the tests use made-up weights, except Day 1's 105.6 kg, which the page itself already
  has. `tests/fixtures/real_state.json` is the website's saved progress as of Dec 4, 2026 (meal and workout marks,
  replacements, no weigh-ins); anyone with the site's link can already read that through `/api/state`.
- Old working copies of the page, screenshots, debugging scripts and test logs from the chat.

What stays because the live page (already public on `main`) has it, and the page can't be rebuilt identically without
it: the vitamin D3 dose reminders ("if today is a dose day on your prescription"), the line at 89 kg that says to book
a blood test and which tests to ask for (no results), when to see a doctor, the first weigh-ins the page starts with
(Nov 15 to 22, in `src/app.js`), and a comment in `src/app.js` that quotes three weigh-ins from Nov 28 to 30.
