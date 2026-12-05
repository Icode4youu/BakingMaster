# 🧁 BakeMaster — Gamified Baking Learning Module

A fun, gamified way to learn baking. Study the **Knead-to-Know** recipes, then
beat the **Whisk Takers** challenges to earn badges and Master titles.

## Game structure

Each of the 4 products has 4 challenge levels (16 total), unlocked in order:

| # | Level | Game |
|---|-------|------|
| 1 | **LIST-ING!** | Tap every correct ingredient — watch out for impostors |
| 2 | **WIEGH-ING!** | Match each ingredient to its correct amount |
| 3 | **ORDER-ING!** | Arrange the procedure steps in the right order |
| 4 | **BAKE-ING!** | Final mixed quiz to finish the bake |

Products: 🍞 Soft Roll · 🍪 Cookie · 🍰 Swiss Roll · 🍫 Moist Chocolate Cake

- 10 points per correct answer · 1 star per level passed (80%+)
- A level badge per level, a 👑 **Master badge** per finished product
- Pass all 16 levels to become a **Bake Master**

## Tech

- Vite + React 19, hash routing (works on any static host)
- Progress saved in `localStorage` — no backend, no accounts
- PWA-ready via `vite-plugin-pwa`

## Run it

```bash
npm install
npm run dev      # dev server
npm run build    # production build in dist/
npm run lint     # oxlint
```

## Project layout

```
src/
  data/products.js     # recipes (ingredients, amounts, steps, quiz items)
  data/levels.js       # generates the 16 levels from the products
  context/             # local profile + progress (localStorage)
  games/               # PickList, MatchGame, SequenceGame, QuizRunner
  pages/               # Landing, Home, StudyGuide, Levels, LevelPlay,
                       # Achievements, ProgressTracker
```
