# Recomp Planner

A personal training and nutrition planner that installs on your iPhone home screen and runs full-screen like an app. It works offline (everything is saved on the phone first) and syncs to your own Supabase database when there's signal.

- **Today**: the day's workout with set-by-set logging (last session shown under each exercise), and meals with running kcal / protein / carbs / fat against target, planned vs eaten.
- **Week**: the split and eating plan side by side, sessions done, average kcal and protein eaten, and the default weekly split.
- **Train**: your exercise database and workout templates (sets, reps, kg, rest per exercise).
- **Food**: your food database and daily targets.
- **Recipe builder**: paste an ingredient list (e.g. copied from an Instagram caption) or add ingredients one by one from the built-in database. Each line is matched to a food with its amount ("2 tbsp olive oil", "1 tin (400g) chopped tomatoes", "½ tsp paprika"), you can change any amount or swap a match, and the recipe is saved as a food with per-serving values.
- **"What did you eat?"**: type something like "2 eggs, 2 slices of wholemeal toast and a flat white". It's split into separate foods and matched against your foods and the database, ready to check and add.
- **Ingredient database, built in**: about 240 everyday UK-named ingredients with typical portions (1 tbsp, 1 medium, 1 tin…), plus about 5,900 more generic foods. Everything runs on the phone, works offline, and costs nothing.

Plain HTML/CSS/JS with no build step, hosted as a static site on Vercel.

## One-time setup (about 15 minutes)

### 1. Supabase
1. In Supabase, create a **new project** (e.g. `recomp-planner`, London region). Keeping it separate from `touchwood-ops` keeps personal data out of the work project, and the free plan allows two projects.
2. **SQL editor** → paste all of `supabase/schema.sql` → Run.
3. **Authentication → Users → Add user → Create new user**: your email and a password, tick *Auto Confirm User*.
4. **Authentication → Sign In / Providers**: turn off *Allow new users to sign up*, so nobody else can create an account.
5. **Project Settings → API**: copy the *Project URL* and the *anon public* key into `config.js`.

The anon key is meant to be public. Row-level security means only your signed-in account can read or write rows.

Note: free Supabase projects pause after a week with no activity. Using the app daily keeps it awake; if it does pause, click *Restore* in the dashboard. Your phone keeps working offline in the meantime and syncs once it's back.

### 2. GitHub + Vercel
1. Create a private repo (e.g. `davegittw/recomp-planner`) and push this folder to it.
2. In Vercel (team *TW*, or your personal account) → *Add New Project* → import the repo. Framework preset: **Other**. No build command, output directory is the repo root.
3. Deploy. You get a URL like `recomp-planner.vercel.app`.

### 3. Install on the iPhone
1. Open the Vercel URL in **Safari**.
2. Share button → **Add to Home Screen** → Add.
3. Open it from the home screen icon (not from Safari), and sign in once.

From then on it opens full-screen with its own icon, and keeps working with no signal.

## Updating the app
Push changes to GitHub and Vercel redeploys. When you change any file, bump `VERSION` in `sw.js` (e.g. `recomp-v2`) so phones drop the old cached copy. The app picks up the new version the next time it's opened with a connection (closing and reopening it once may be needed).

## How the data is stored
One table, `records`, with one row per document:

| kind | id | what's in `data` |
|---|---|---|
| `exercises` | `x-…` | name, pattern (push/pull/legs/core), muscles, equipment, default sets/reps/rest, notes |
| `foods` | `f-…` | name, icon, serving size + unit, kcal, protein, carbs, fat, optional fibre (g) and sodium (mg), all per serving; imported recipes also keep their ingredient list |
| `workouts` | `w-…` | name, type, notes, items (exercise, sets, reps, kg, rest) |
| `days` | `YYYY-MM-DD` | chosen workout (or the split default), meals (food snapshot + amount + eaten), set log per exercise |
| `settings` | `main` | daily targets and the weekly split |

Meals store a copy of the food's macros when added, so editing a food later doesn't rewrite past days.

Two views make the data easy to query in SQL: `workout_log` (one row per completed set) and `daily_nutrition` (planned vs eaten kcal and protein per day).

Deleting is a soft delete (`deleted = true`) so other devices pick it up on their next sync.

## Starter set
On first sign-in the app offers an optional starter set: 26 exercises matched to a rack, barbell, dumbbells, cables, landmine and pull-up bar, Push A / Pull A / Legs A templates, a Mon–Sat split and 18 common foods. Starter foods are tagged *starter* until you edit them. The macros are typical UK label values, so check them against the packets you buy.

## Ingredient database
- `data/ingredients-core.js`: the core list, values per 100 g (100 ml for drinks), with UK names, typical portions and other names each item is matched by. Carbs exclude fibre, as on UK labels.
- `data/usda-foods.json`: the wider list (generic foods only; US brand and restaurant items removed), loaded on first search and cached for offline use.
- `ingredients.js`: search, and the parser that reads lines like "2 large eggs" or "1 tin (400g) chopped tomatoes".

Sources: USDA FoodData Central, SR Legacy (public domain), via the TempoLife food dataset (tempolife.app, CC-BY-4.0). A few UK items that USDA doesn't have (halloumi, gnocchi, panko, oven chips, oat drink, light coconut milk) use typical UK pack values, and coffee-shop drinks are estimated from espresso plus semi-skimmed milk. Each item shows where its numbers came from.

These are reference values. For branded products you buy often, add your own food from the label and it will be matched first.

## Workout generator (coach.js)

Runs on the phone with no AI service. It reads a plain-English request (muscles, time, goal, soreness, pain, kit limits, "improve my bench"), works out weekly sets per muscle (main muscles count 1 set, helpers half) and recovery from logged sessions, then picks exercises from the library for your kit. It rotates exercises away from the last session for the same muscles, and learns from what you log and what you swap out. Loads use double progression: weight goes up when every set hits the top of the rep range, and when the rep range changes it converts through an estimated max (Epley, counting RIR). Weight caps come from "Your kit" under Train › Muscles. If you mention pain, it leaves out exercises that load that area and suggests getting it checked; it never prescribes rehab.

## Life: top 3, habits, goals, reading and the weekly review

- **Today** opens with an *Up next* card (the day's session, else your next priority or meal), then your **top 3** for the day (carry unfinished ones over from yesterday, optionally linked to a goal) and your **habits** with streaks. Stored on `days/<date>` as `prio` and `habits`.
- **Life tab**: **goals** grouped by area with milestones and a target date (`settings/goal-<id>`), **habits** with a 5-week history (`settings/main` › `habits`), and **reading** (books, audiobooks, courses, podcasts) against a yearly target (`settings/book-<id>`). Body & progress lives here too.
- **Plan tab** (the old Week tab) starts with the **weekly review**: due from Saturday to Monday, it summarises the week (sessions, average calories and protein, top-3 completion, weight trend, habits, milestones) and asks what went well, what got in the way, one focus and three things for next week. Stored as `settings/review-<monday>`.

## Look

Theme A, "clear and calm": white cards on a soft grey ground, one teal accent, Inter, and a labelled five-tab bar (Today, Plan, Train, Food, Life). The theme block is at the end of `styles.css`.

## Running tracker
Train → Running. Runs live in each day's record (`days/<date>`, `runs: [{id, km, min, type, rpe, hr, note}]`, `min` in decimal minutes), so the workout generator and weekly review use them too. The weekly target is `runTarget` in `settings/main`. Best times are worked out from each run's average pace.

## Training plans

Week tab › **Create a training plan** builds a block of 1, 4 or 8 weeks. You pick the goal (build muscle, get stronger, fitness), your training days, session length and split; each day's session is built from the exercise library using only your kit (Train › Muscles › Your kit). Before starting you can swap, add or remove exercises, shuffle a day, or use one of your own workouts for a day.

Weeks progress in a 4-week cycle: **Settle in** (one extra rep in reserve), **Build**, **Push** (an extra set on the first two exercises, closer to failure) and an optional **Deload** (half the sets at about 90% of the weight). Weights aren't stored in the plan: each day works them out from what you've logged, with the same double progression as the workout generator. The plan sets each day's workout until it ends; changing a single day on Today still works, and outside a plan the weekly split applies. Ending a plan keeps everything you've logged.

**12-week muscle plan** (Plan tab › *Build my 12-week muscle plan*, or choose 12 weeks and *Supersets* in the builder): 5 days (Sun push, Mon pull, Tue legs, Thu upper, Fri lower), 6 exercises a session in a fixed shape: A and B are the main lifts done on their own, then supersets C1 + C2 and D1 + D2 that pair opposite or unrelated muscles. 3 sets each (4 on A and B in the harder weeks), main lifts 6–10 reps, the rest 10–15, all 1–3 reps short of failure. Two 6-week blocks: settle in, build, build, push, push, deload. Block 2 keeps the main lifts and rotates the rest. Slot choices live in `Coach.HYPER` (coach.js). In workout mode, ticking a superset set jumps to its partner with a short rest.

Plans are stored as `settings/prog-<id>` records (the `settings` kind is already allowed by the database, so no schema change is needed).

## Exercise pictures

Library exercises show start and finish photos, step-by-step instructions and a muscle map (`data/exercise-media.js`, images in `img/ex/`). Photos come from [free-exercise-db](https://github.com/yuhonas/free-exercise-db) by yuhonas, released into the public domain. Only photos showing kit you own are used; some show a close variation and are labelled that way. Exercises without a suitable photo show a muscle map instead.

## Meal plans and shopping (planner.js)

Plans a week from the meal ideas and saved recipes: your usual weekday breakfast, a cooked weekend breakfast, seven different dinners (favourites and liked dishes weighted up, last week's dropped down), and leftovers for lunch after batch-cook dinners. Portions are worked out per person so each lands near their own target from the same pot; a second person can be set to eat only some meals at home, and their target is then their share for those meals (25/30/35/10%). The shopping list merges every ingredient the plan needs, scaled to what's actually cooked, grouped by aisle, with "have it" and "got it" ticks. No prices are shown, because there's no reliable free UK price source. Plans are stored as `settings/plan-<monday>` records, because the database only accepts the kinds listed in `supabase/schema.sql`.
