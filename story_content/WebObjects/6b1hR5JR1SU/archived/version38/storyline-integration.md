# Calcy Game - Storyline Integration Guide

## Overview
This guide explains how to integrate the Calcy Math Game webobject with Articulate Storyline using JavaScript triggers and variables.

## Required Storyline Variables

Create these variables in your Storyline project:

### Game State Variables
- `CalcyGameReady` (True/False) - Set to true when game initializes
- `CalcyGameError` (Text) - Error message if initialization fails
- `Round` (Number) - Current round (1-10)
- `TotalRounds` (Number) - Total rounds in game
- `Position` (Number) - Calcy's current position on board
- `GameOver` (True/False) - Whether game has ended

### Dice Variables
- `Dice1` (Number) - Value of first die (1-6)
- `Dice2` (Number) - Value of second die (1-6) 
- `Dice3` (Number) - Value of third die (1-6, unlocked at round 5)
- `DiceCount` (Number) - Number of active dice (2 or 3)

### Score Variables
- `Coins` (Number) - Coins earned (10 per die used)
- `Bonus` (Number) - Star bonus points (5 per star)
- `TotalScore` (Number) - Total score (coins + bonus)

### User Input Variables
- `UserExpression` (Text) - Math expression entered by user
- `ValidationOK` (True/False) - Whether expression is valid
- `ValidationMsg` (Text) - Validation error message

### Game Completion
- `GameComplete` (True/False) - Set when game ends
- `FinalScore` (Number) - Final total score

## Required Storyline Triggers

### 1. Game Initialization (Timeline Start)
```javascript
// Execute JavaScript when timeline starts
// Get webobject location from Storyline
var p = GetPlayer();
var webLoc = p.GetVar("WebObjectFolder");
var oLocation = "story_content/WebObjects/" + webLoc + "/";

// Sequential script loading with callbacks
function add_script(scriptURL, oID) {
    var scriptEl = document.createElement("script");
    var head = document.getElementsByTagName('head')[0];
    var fn = "loadedCallback_" + oID;
    
    scriptEl.type = "text/javascript";
    scriptEl.src = scriptURL;
    scriptEl.id = oID;
    scriptEl.onload = eval(fn);
    
    head.appendChild(scriptEl);
}

// Load GSAP first
if (document.getElementById('calcy_gsap') == null) {
    add_script("https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.2/gsap.min.js", "calcy_gsap");
}

function loadedCallback_calcy_gsap() {
    if (document.getElementById('calcy_math') == null) {
        add_script(oLocation + "math.min.js", "calcy_math");
    }
}

function loadedCallback_calcy_math() {
    if (document.getElementById('calcy_mathcalc') == null) {
        add_script(oLocation + "mathcalc.js", "calcy_mathcalc");
    }
}

function loadedCallback_calcy_mathcalc() {
    if (document.getElementById('calcy_model') == null) {
        add_script(oLocation + "model/game-model.js", "calcy_model");
    }
}

function loadedCallback_calcy_model() {
    if (document.getElementById('calcy_view') == null) {
        add_script(oLocation + "view/game-view.js", "calcy_view");
    }
}

function loadedCallback_calcy_view() {
    if (document.getElementById('calcy_controller') == null) {
        add_script(oLocation + "controller/calcy-game.js", "calcy_controller");
    }
}

function loadedCallback_calcy_controller() {
    // All scripts loaded - initialize the game
    console.log('All Calcy Game scripts loaded, initializing...');
    
    var gameConfig = {
        totalRounds: 10,
        initialDiceCount: 2,
        maxDiceCount: 3,
        boardSteps: 50,
        starIndices: [5, 12, 18, 25, 31, 38, 44],
        coinsPerDie: 10,
        starBonus: 5
    };
    
    window.CalcyGame.init(gameConfig).then(function() {
        GetPlayer().SetVar('CalcyGameReady', true);
        return window.CalcyGame.start();
    }).catch(function(error) {
        GetPlayer().SetVar('CalcyGameReady', false);
        GetPlayer().SetVar('CalcyGameError', error.message);
    });
}
```

### 2. Roll Dice Button
```javascript
// Execute JavaScript when user clicks Roll Dice button
if (window.CalcyGame && window.CalcyGame.rollDice) {
    window.CalcyGame.rollDice();
} else {
    console.warn('CalcyGame not ready');
}
```

### 3. Submit Expression Button
```javascript
// Execute JavaScript when user clicks Submit/Move button
if (window.CalcyGame && window.CalcyGame.submitExpression) {
    const player = GetPlayer();
    const expression = player.GetVar('UserExpression');
    window.CalcyGame.submitExpression(expression);
} else {
    console.warn('CalcyGame not ready');
}
```

### 4. Expression Input Change
```javascript
// Execute JavaScript when UserExpression variable changes
if (window.CalcyGame && window.CalcyGame.instance) {
    const player = GetPlayer();
    const expression = player.GetVar('UserExpression');
    // Update view if needed
    const input = document.querySelector('[data-model-id="expression-input"]');
    if (input) input.value = expression;
}
```

### 5. Game Restart
```javascript
// Execute JavaScript when user wants to restart
if (window.CalcyGame && window.CalcyGame.restart) {
    window.CalcyGame.restart();
} else {
    console.warn('CalcyGame not ready');
}
```

## Storyline Scene Setup

### Required Elements (Flexible Naming):

Since Storyline controls object names, you can use any names you want. Just configure them in the initialization script:

1. **Dice Elements** - Create 3 image/shape objects for dice:
   - First die (always visible)
   - Second die (always visible)  
   - Third die (hidden initially, shown from round 5)

2. **Calcy Character** - The moving character object

3. **Board Steps** - Create step objects on your game board:
   - Name them consistently (e.g., Step0, Step1, Step2... or GameStep0, GameStep1...)
   - Mark star positions (steps 5, 12, 18, 25, 31, 38, 44)

4. **UI Elements**:
   - Text input for math expressions
   - Roll dice button
   - Submit/Move button

5. **Score Display Text Objects**:
   - Coins display
   - Bonus display  
   - Total score display
   - Round display

6. **Feedback Text Objects**:
   - Validation message display
   - Screen reader announcements (can be hidden off-screen)

### Element Configuration in Storyline Trigger

In your initialization trigger, update the `storylineObjects` mapping with your actual object names:

```javascript
var storylineObjects = {
    dice1: 'YourDice1ObjectName',           // Replace with your actual dice object names
    dice2: 'YourDice2ObjectName',           
    dice3: 'YourDice3ObjectName',           
    calcy: 'YourCalcyCharacterName',        
    expressionInput: 'YourTextInputName',   
    rollButton: 'YourRollButtonName',       
    submitButton: 'YourSubmitButtonName',   
    coinsDisplay: 'YourCoinsTextName',      
    bonusDisplay: 'YourBonusTextName',      
    totalDisplay: 'YourTotalScoreTextName', 
    roundDisplay: 'YourRoundTextName',      
    validationMessage: 'YourValidationTextName',
    ariaLive: 'YourScreenReaderTextName'    
};

// Also update the board step pattern if different
var boardStepPattern = 'YourStepPrefix';  // e.g., 'GameStep', 'BoardStep', etc.
```

### Alternative: Manual Element Mapping

If auto-detection doesn't work, you can manually specify selectors:

```javascript
// After game initialization, manually set element selectors
window.CalcyGame.setElementMap({
    dice1: '#specific-dice1-id',
    dice2: '.dice-two-class',
    calcy: '[aria-label="Calcy Character"]',
    expressionInput: 'input[type="text"]',
    // ... etc
});

// Manually set board steps
var boardSteps = [];
boardSteps[0] = document.getElementById('start-step');
boardSteps[1] = document.getElementById('step-one');
// ... continue for all steps
window.CalcyGame.setBoardSteps(boardSteps);
```

## Accessibility Setup

1. **Screen Reader Region**: Create a text box with:
   - `data-model-id="ui-feedback"`
   - Set to `aria-live="polite"` in Accessibility settings
   - Position off-screen or make transparent

2. **Dice Accessibility**: Each die should have:
   - `role="img"`
   - `aria-label="Die showing [number]"`

3. **Board Steps**: Each step should have:
   - `aria-label="Step [number]"` 
   - Star steps: `aria-label="Step [number] - Star bonus available"`

## Testing Integration

### Development Mode
When testing outside Storyline, the game will:
- Use `sessionStorage` instead of Storyline variables
- Log all variable changes to console
- Still function fully for testing

### Storyline Mode Detection
The game automatically detects Storyline by checking for `GetPlayer()` function.

## Troubleshooting

### Common Issues:
1. **Game not initializing**: Check browser console for script loading errors
2. **Variables not syncing**: Verify variable names match exactly
3. **Animations not working**: Ensure GSAP loaded and elements have correct IDs
4. **Audio not playing**: Check that `stepsound.wav` is accessible

### Debug Commands (Browser Console):
```javascript
// Check if game is ready
window.CalcyGameUtils.isReady()

// Get current game state
window.CalcyGame.getState()

// Get game history
window.CalcyGame.dev.getHistory()

// Force variable sync
window.CalcyGame.dev.forceSync()

// Reinitialize game
window.CalcyGameUtils.reinit()
```

## File Structure

The webobject contains these key files:
```
story_content/WebObjects/6b1hR5JR1SU/
├── calcy-init.js              # Main initialization (load this from Storyline)
├── model/
│   └── game-model.js          # Pure game logic and state
├── view/
│   └── game-view.js           # DOM manipulation and animations  
├── controller/
│   └── calcy-game.js          # Storyline bridge and orchestration
├── math.min.js                # Math.js library
├── mathcalc.js                # Expression parser
├── images/                    # Dice images
│   ├── dieWhite1.png - dieWhite6.png
│   └── dieRed1.png - dieRed6.png
└── stepsound.wav              # Step movement sound
```

## Next Steps

1. Set up the Storyline scene with required elements and data-model-id attributes
2. Create the Storyline variables listed above
3. Add the initialization JS trigger to load `calcy-init.js`
4. Add button triggers for Roll Dice and Submit Expression
5. Test the integration and variable synchronization
