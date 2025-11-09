/**
 * Storyline-Compatible Script Loader for Calcy Game
 * Use this pattern in your Storyline JS trigger
 */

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
    // Load math.js
    if (document.getElementById('calcy_math') == null) {
        add_script(oLocation + "math.min.js", "calcy_math");
    }
}

function loadedCallback_calcy_math() {
    // Load mathcalc parser
    if (document.getElementById('calcy_mathcalc') == null) {
        add_script(oLocation + "mathcalc.js", "calcy_mathcalc");
    }
}

function loadedCallback_calcy_mathcalc() {
    // Load game model
    if (document.getElementById('calcy_model') == null) {
        add_script(oLocation + "model/game-model.js", "calcy_model");
    }
}

function loadedCallback_calcy_model() {
    // Load game view
    if (document.getElementById('calcy_view') == null) {
        add_script(oLocation + "view/game-view.js", "calcy_view");
    }
}

function loadedCallback_calcy_view() {
    // Load game controller
    if (document.getElementById('calcy_controller') == null) {
        add_script(oLocation + "controller/calcy-game.js", "calcy_controller");
    }
}

function loadedCallback_calcy_controller() {
    // All scripts loaded - initialize the game
    console.log('All Calcy Game scripts loaded, initializing...');
    
    // Game configuration
    var gameConfig = {
        totalRounds: 10,
        initialDiceCount: 2,
        maxDiceCount: 3,
        boardSteps: 50,
        starIndices: [5, 12, 18, 25, 31, 38, 44],
        coinsPerDie: 10,
        starBonus: 5,
        allowZero: true,
        allowNegative: false,
        allowedOperators: ['+', '-', '*', '^', '(', ')'],
        forbidConcatenation: true,
        integerExponentOnly: true,
        maxResult: 200
    };
    
    // Initialize and start the game
    window.CalcyGame.init(gameConfig).then(function() {
        console.log('Calcy Game initialized successfully');
        
        // Set Storyline variable to indicate readiness
        try {
            GetPlayer().SetVar('CalcyGameReady', true);
            GetPlayer().SetVar('CalcyGameError', '');
        } catch (e) {
            console.warn('Could not set Storyline variables:', e);
        }
        
        // Auto-start the game
        return window.CalcyGame.start();
        
    }).catch(function(error) {
        console.error('Failed to initialize Calcy Game:', error);
        
        // Set error in Storyline
        try {
            GetPlayer().SetVar('CalcyGameReady', false);
            GetPlayer().SetVar('CalcyGameError', error.message || 'Initialization failed');
        } catch (e) {
            console.warn('Could not set Storyline error variables:', e);
        }
    });
}
