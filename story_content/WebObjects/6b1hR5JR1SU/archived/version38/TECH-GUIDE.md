# Calcy Math Game – Technical Guide

This document is a technical, developer-focused guide for the Calcy web object used inside Articulate Storyline. It explains the structure, files, public API, Storyline integration, variables, and data flow.

---

## 1) Overview

- Single-file game implementation lives in `calcy-game-complete.js` for Storyline-friendly loading.
- MVC structure retained conceptually (Model, View, Controller) with helpers and utilities.
- Two-way sync with Storyline variables for state, actions, and UI.
- Uses only existing Storyline DOM objects (no dynamic star creation).

---

## 2) Folder Structure

`story_content/WebObjects/6b1hR5JR1SU/`
- `calcy-game-complete.js` – Main single-file implementation and global API (`window.CalcyGame`).
- `storyline-trigger.js` – Example trigger code to load/init the game from Storyline.
- `storyline-config-example.js` – Examples for mapping Storyline objects and steps.
- `storyline-helpers.js` – Small Storyline helper utilities.
- `model/game-model.js` – (Reference) Pure model logic in modular form.
- `view/game-view.js` – (Reference) DOM manipulation/view helpers.
- `controller/calcy-game.js` – (Reference) Controller and bridge.
- `math.min.js`, `mathcalc.js` – Math evaluation and parser.
- `leaderboard-service.js`, `supabase-config.js` – Leaderboard integration (Supabase).
- `dev-harness.html`, `test-game.js` – Standalone dev harness and tests.
- `stepsound.wav`, `images/` – Assets.

Note: Storyline overwrites outside this web object folder on export; keep custom code inside this folder.

---

## 3) Configuration (passed to `CalcyGame.init(config)`)

Key fields supported by `calcy-game-complete.js` model config:
- `totalRounds` (number) – Total rounds.
- `initialDiceCount` (number), `maxDiceCount` (number) – Dice handling.
- `boardSteps` (number) – Total logical steps if auto-building.
- `starIndices` (number[]) – Board positions that contain stars.
- `starIds` (string[]) – Existing Storyline element data-model-ids for each star.
- `coinsPerDie` (number) – Base coin per die used.
- `starBonus` (number | number[]) – Star bonuses; may be scalar or per-star array. Internally normalized to array.
- `graduationCapId` (string) – Optional special object id.
- `allowZero` (boolean) – Allow result 0.
- `allowNegative` (boolean) – Allow negative results.
- `allowedOperators` (string[]) – Operators permitted.
- `forbidConcatenation` (boolean) – Disallow creating multi-digit numbers directly.
- `maxResult` (number) – Upper bound on expression result.
- `getStarBonus(position)` (function) – Returns bonus for a board position (0 if no star).

---

## 4) Global API (`window.CalcyGame`)

- `init(config)` → Promise: initialize game with configuration.
- `setElementMap(elementMap)` → void: map logical keys to CSS selectors. Typically used via `mapStorylineObjects(...)`.
- `setBoardSteps(stepSelectors)` → void: provide array of step elements and build step map. Triggers star initialization.
- `initializeExistingStars()` → void: maps existing star elements by `starIds` to steps and makes them visible.
- `start()` → Promise: start/restart the game (reset state and UI).
- `rollDice()` → Promise: roll current dice.
- `submitExpression(expression)` → Promise: validate/apply a user expression.
- `getState()` → object: snapshot of current game state.
- `restart()` → Promise: alias to `start()`.
- `setGraduationCapTemplate(selector)` → void: place graduation cap element.
- `hasGraduationCapAtStep(stepNumber)` → boolean.
- `showMessage(message, duration)` / `hideMessage()` → UI message helpers.
- `utils.findByObjectName(name)` → HTMLElement|null: best-effort lookup for SL object.
- `utils.autoDetectBoardSteps(pattern)` → HTMLElement[]: auto maps steps by naming pattern.
- `utils.testElementMap()` → object: prints presence/absence for mapped elements.
- `dev.getHistory()` → array: action history for debugging.
- `dev.getController()` / `dev.getModel()` / `dev.getElementMap()` → internal handles.
- `dev.testAnimationFeatures()` → object: quick UI checks.
- `debugStars()` → void: logs star system state (for troubleshooting).
- `adjustStarBonus(deltaOrVarName)` → number[]: adjusts all star bonuses by delta; if given a string, reads the Storyline variable of that name and then resets it to 0. Updates each mapped star element’s `coin-bonus` attribute.

Internals (controller):
- `_buildStepMap(boardStepIds?)`, `initializeExistingStars()`, `makeStarVisible()`, `positionElementAtBoardStep()` etc.

---

## 5) Star System

- Uses existing Storyline star elements only.
- `config.starIndices` + `config.starIds` define which step has which star element.
- `config.starBonus` supports per-star values; a helper `getStarBonus(position)` returns the appropriate bonus.
- `initializeExistingStars()` maps DOM stars and sets a `coin-bonus` attribute on each. Stars are positioned with slight offset for alignment.
- Runtime adjustment: `adjustStarBonus(deltaOrVarName)` increments all star bonuses. When called with a Storyline variable name, the variable is read and then cleared to `0`.

---

## 6) Two-Way Storyline Integration

### From Storyline → Game
- JS trigger loads scripts and calls `CalcyGame.init(config)`.
- Element mappings provided via `mapStorylineObjects(objectMap)` and `setBoardSteps(stepElements)`.
- User expression is obtained from Storyline variable (e.g., `UserExpression`) and passed to `submitExpression(expression)`.
- Runtime star adjustments via `CalcyGame.adjustStarBonus("StarMarketValueAdjustment")`.

### From Game → Storyline
- Syncs state variables on key actions (roll, submit, round end, game end):
  - Progress/state: `Round`, `RoundsCompleted`, `Position`, `CanRollDice`, `CanSubmit`, `ExpressionLocked`.
  - Dice: `Dice1`, `Dice2`, `Dice3`, `DiceUsed`.
  - Scores: `GMoney` (coins), `GStar` (bonus coins), `TotalScore`, and formatted text vars like `GMoneyt`, `GStart`, `TotalScoret` via helpers.
  - Validation: `ValidationOK`, `ValidationMsg`.
  - Completion: `GameComplete`, `FinalScore`, `FinalCoins`, `FinalBonus`.
  - Leaderboard (if enabled): `LeaderboardSubmitted`, `IsNewHighScore`, and `TopName1..10`, `TopScore1..10`.

Your project may define additional convenience variables such as `Message`, `CalcyGameReady`, `CalcyGameError`, `CalcyName`, etc.

---

## 7) Common Storyline Variables (Usage)

- __Initialization/Status__
  - `WebObjectFolder` (Text): web object folder id used by loader.
  - `CalcyGameReady` (T/F), `CalcyGameError` (Text): init status.

- __Gameplay State__
  - `Round` (Number), `RoundsCompleted` (Number)
  - `Position` (Number)
  - `CanRollDice` (T/F), `CanSubmit` (T/F), `ExpressionLocked` (T/F)

- __Dice__
  - `Dice1`, `Dice2`, `Dice3` (Number)
  - `DiceUsed` (Number)

- __Scoring__
  - `GMoney` (Number): coins from dice used
  - `GStar` (Number): star bonus coins
  - `TotalScore` (Number)
  - Formatted helpers (optional): `GMoneyt`, `GStart`, `TotalScoret`

- __User Input__
  - `UserExpression` (Text)
  - `ValidationOK` (T/F), `ValidationMsg` (Text)

- __Star Market (example)__
  - `StarMarketValue` (Number)
  - `StarMarketValueAdjustment` (Number): consumed by `adjustStarBonus("StarMarketValueAdjustment")` (auto reset to `0`)
  - `StarMarketValueText` (Text): UI label

- __Completion__
  - `GameComplete` (T/F), `FinalScore` (Number), `FinalCoins` (Number), `FinalBonus` (Number)

- __Leaderboard (optional)__
  - `CalcyName` (Text), `LeaderboardSubmitted` (T/F), `IsNewHighScore` (T/F)
  - `TopName1..10` (Text), `TopScore1..10` (Number)

---

## 8) Integration Steps (Storyline)

1. __Create Storyline variables__ listed above as needed.
2. __Add an "Execute JavaScript" trigger__ on slide start. Use `storyline-trigger.js` (or your custom `user.js` loader) to load:
   - `math.min.js`, `mathcalc.js`, `storyline-helpers.js`, `calcy-game-complete.js` (and GSAP if used)
3. __Configure gameConfig__ (stars, bonuses, etc.) and call:
   ```js
   window.CalcyGame.init(gameConfig).then(() => {
     window.CalcyGame.mapStorylineObjects(storylineObjects);
     window.CalcyGame.setBoardSteps(boardElements);
     return window.CalcyGame.start();
   });
   ```
4. __Wire buttons__:
   - Roll: `window.CalcyGame.rollDice()`
   - Submit: `window.CalcyGame.submitExpression(GetPlayer().GetVar('UserExpression'))`
5. __Optional__: Adjust star market via SL var
   ```js
   // SL sets StarMarketValueAdjustment to -1..+2, then:
   window.CalcyGame.adjustStarBonus('StarMarketValueAdjustment'); // auto-resets to 0
   ```

---

## 9) Function Notes

- __Expression validation__ uses `mathcalc.js` with guards:
  - Only dice values provided can be used, and each die ≤ 1 use.
  - Operators constrained by `allowedOperators`.
  - Concatenation can be forbidden to avoid multi-digit cheating.

- __Movement__ follows step map built from actual board elements via `setBoardSteps()`.

- __Stars__ are revealed/positioned but never created/destroyed. Bonuses are read from `config.starBonus` via `getStarBonus(position)`.

- __Sound/UI__ helpers are lightweight and can be replaced.

---

## 10) Security/Integrity Considerations

- Client-side JS can be manipulated via DevTools; do not trust client values for competitive leaderboards.
- Supabase leaderboard service includes logic to only update if a new score is higher, but cannot prevent raw client tampering. For strong integrity:
  - Validate/compute scores on a trusted backend, or
  - Require signed payloads / server-side verification.
- If you want to lock runtime bonus adjustments, gate `adjustStarBonus` usage (e.g., via a Storyline flag or remove the global export in production).

---

## 11) Troubleshooting

- Use `window.CalcyGame.utils.testElementMap()` to verify all mapped selectors are present.
- Call `window.CalcyGame.getState()` to inspect current model state.
- Check console logs prefixed with `★★★` for star/positioning info.
- Ensure `starIds.length === starIndices.length` and the elements exist in the DOM.

---

## 12) Credits

- Original assets and math parser are existing project components.
- Game architecture and Storyline bridge refactor by Calcy engineering.
