/**
 * Storyline Configuration Example
 * 
 * This shows how to configure the Calcy Game with your actual Storyline object names.
 * Copy this pattern into your Storyline JS trigger and replace the object names
 * with your actual Storyline object names.
 */

// STEP 1: Replace these with your actual Storyline object names
var storylineObjects = {
    // Dice objects (images or shapes in Storyline)
    dice1: 'Die_1',                    // Your first die object name
    dice2: 'Die_2',                    // Your second die object name  
    dice3: 'Die_3',                    // Your third die object name
    
    // Character object
    calcy: 'Calcy_Character',          // Your moving character object name
    
    // Input and buttons
    expressionInput: 'Math_Input',     // Your text input field name
    rollButton: 'Roll_Button',         // Your roll dice button name
    submitButton: 'Move_Button',       // Your submit/move button name
    
    // Score display text objects
    coinsDisplay: 'Coins_Text',        // Text object showing coins
    bonusDisplay: 'Bonus_Text',        // Text object showing bonus
    totalDisplay: 'Total_Score_Text',  // Text object showing total score
    roundDisplay: 'Round_Text',        // Text object showing current round
    
    // Feedback text objects
    validationMessage: 'Error_Text',   // Text object for validation messages
    ariaLive: 'Announce_Text'          // Text object for screen reader (can be hidden)
};

// STEP 2: Configure board step naming pattern
// If your board steps are named Step0, Step1, Step2... use 'Step'
// If they're named GameStep0, GameStep1... use 'GameStep'
// If they're named BoardTile0, BoardTile1... use 'BoardTile'
var boardStepPattern = 'Step';

// STEP 3: Alternative - Manual board step mapping (if auto-detection fails)
// Uncomment and configure this if your board steps don't follow a pattern:
/*
var manualBoardSteps = {
    0: 'StartPosition',
    1: 'FirstStep', 
    2: 'SecondStep',
    5: 'StarStep1',     // Star position
    12: 'StarStep2',    // Star position
    18: 'StarStep3',    // Star position
    25: 'StarStep4',    // Star position
    31: 'StarStep5',    // Star position
    38: 'StarStep6',    // Star position
    44: 'StarStep7'     // Star position
    // ... continue for all your board steps
};
*/

// STEP 4: Integration code (add this to your initialization callback)
function configureCalcyGame() {
    // Map Storyline objects to game elements
    window.CalcyGame.mapStorylineObjects(storylineObjects);
    
    // Auto-detect board steps by pattern
    window.CalcyGame.utils.autoDetectBoardSteps(boardStepPattern);
    
    // OR use manual mapping (uncomment if needed):
    /*
    var boardElements = [];
    Object.keys(manualBoardSteps).forEach(function(stepIndex) {
        var objectName = manualBoardSteps[stepIndex];
        var element = window.CalcyGame.utils.findByObjectName(objectName);
        if (element) {
            boardElements[parseInt(stepIndex)] = element;
        }
    });
    window.CalcyGame.setBoardSteps(boardElements);
    */
    
    // Test that all elements were found
    var testResults = window.CalcyGame.utils.testElementMap();
    console.log('Element mapping results:', testResults);
    
    // Log any missing elements
    Object.keys(testResults).forEach(function(key) {
        if (testResults[key] === 'NOT FOUND') {
            console.warn('Missing element for:', key, '- Check object name:', storylineObjects[key]);
        }
    });
}

// EXAMPLE: How to use in your Storyline trigger
/*
function loadedCallback_calcy_complete() {
    var gameConfig = {
        totalRounds: 10,
        starIndices: [5, 12, 18, 25, 31, 38, 44]
    };
    
    window.CalcyGame.init(gameConfig).then(function() {
        // Configure element mapping
        configureCalcyGame();
        
        // Start the game
        GetPlayer().SetVar('CalcyGameReady', true);
        return window.CalcyGame.start();
    }).catch(function(error) {
        GetPlayer().SetVar('CalcyGameReady', false);
        GetPlayer().SetVar('CalcyGameError', error.message);
    });
}
*/
