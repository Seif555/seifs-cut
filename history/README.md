# History: how the page was changed before it had a source

Until Dec 9, 2026 the page had no separate source. It began in earlier Claude chats as one file: an HTML template with the
plan's data put into it. From then on every change was made to the page itself, by scripts that replace exact pieces of
it (each `rep(name, old, new)` checks that `old` is there exactly once) or that load the plan data out of it, change it and
write it back. Each script was run once, on the three copies of the page (website, offline file, Claude copy) as they were
that day.

On Dec 9 `split_page.py` cut the page into `src/` and `data/`; `build.py` puts it back together byte for byte. **Nothing in
this folder is needed to build the page**, and none of it can be run again: the scripts expect the page as it was before
each one. They are here to show where things came from.

What is not here: the scripts from the chats before Nov 29, 2026, and the many small changes made by commands typed
straight into the shell rather than saved as a file.

## The scripts, in the order they ran

| Date | Script | What it did |
| --- | --- | --- |
| Nov 29 | `patches/wtwhen_patch.py` | A weigh-in can be marked as in the morning or later in the day |
| Nov 29 | `patches/everyundo_patch.py` | An "every week" replacement tapped by mistake can be undone from its toast |
| Nov 29 | `patches/produce_wt_patch.py` | Fresh produce on the shopping lists says about what it weighs, not only how many |
| Nov 29 | `patches/measures_data.py` | Every ingredient in the plan data gets an everyday measure and its weight in grams |
| Nov 29 | `patches/measures_code.py` | The lines the engine writes itself get both measures too (run after the one above) |
| Nov 30 | `patches/wtgap_patch.py` | A later-in-the-day weigh-in comes off by Seif's own measured gap |
| Dec 3 | `patches/ex_patch.py` | Workouts: marking a missed one later; the numbers follow the workouts actually done |
| Dec 3 | `patches/mk_patch.py` | The make-up's extra food goes on that food's own line ("Tomato, 2") |
| Dec 3 | `patches/dill_patch.py` | Dill gets replacements and the "didn't have it" X |
| Dec 3 | `patches/ex2_patch.py` | A workout nobody marked counts as done |
| Dec 3 | `patches/cu_patch.py` | The "Yesterday's workouts" card is taken out |
| Dec 3 | `patches/ex3_patch.py` | Workouts get harder by sessions done, bike and strength apart; every week changeable on Progress |
| Dec 3 | `patches/chk_patch.py` | Chicken in place of the shrimp: every cut, whole pieces, an omega-3 capsule |
| Dec 3 | `patches/alt2_data.py` + `patches/alt2_patch.py` | "Another meal" for every meal, 16 new dishes, the week adjusting to it |
| Dec 4 | `patches/back_patch.py` | Going back: any past day's meals from Progress; last week's cards still changeable |
| Dec 4 | `patches/back2_patch.py` | Yesterday's meal marks on the tab that shows next week's same day |
| Dec 4 | `patches/back3_patch.py` | The same for yesterday's workouts |
| Dec 9 | `split_page.py` | Cut the page into `src/` and `data/` |
