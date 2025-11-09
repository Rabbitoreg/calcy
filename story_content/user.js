window.InitUserScripts = function()
{
var player = GetPlayer();
var object = player.object;
var once = player.once;
var addToTimeline = player.addToTimeline;
var setVar = player.SetVar;
var getVar = player.GetVar;
var update = player.update;
var pointerX = player.pointerX;
var pointerY = player.pointerY;
var showPointer = player.showPointer;
var hidePointer = player.hidePointer;
var slideWidth = player.slideWidth;
var slideHeight = player.slideHeight;
window.Script1 = function()
{
  // Change background color to match game theme
(function() {
    // Set the green color to match your game
    var gameGreen = '#BAC164';
    
    // Function to apply background color
    function applyBackgroundColor() {
        // Update body background
        document.body.style.backgroundColor = gameGreen;
        document.body.style.background = gameGreen;
        
        // Update html background
        document.documentElement.style.backgroundColor = gameGreen;
        
        // Update common Storyline containers
        var containers = [
            '#app',
            '.slide-container',
            '.slide-layer',
            '#slide-layer',
            '#preso',
            '.cs-slide-container'
        ];
        
        containers.forEach(function(selector) {
            var elements = document.querySelectorAll(selector);
            elements.forEach(function(element) {
                element.style.backgroundColor = gameGreen;
            });
        });
        
        // Also update any elements with the dark background class
        var darkElements = document.querySelectorAll('[style*="#282828"]');
        darkElements.forEach(function(element) {
            element.style.backgroundColor = gameGreen;
        });
    }
    
    // Apply immediately
    applyBackgroundColor();
    
    // Also apply after a short delay to catch any dynamically loaded content
    setTimeout(applyBackgroundColor, 100);
    setTimeout(applyBackgroundColor, 500);
    
    // Watch for any changes and reapply if needed
    var observer = new MutationObserver(function(mutations) {
        var shouldReapply = false;
        mutations.forEach(function(mutation) {
            if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
                shouldReapply = true;
            }
        });
        if (shouldReapply) {
            setTimeout(applyBackgroundColor, 50);
        }
    });
    
    observer.observe(document.body, {
        childList: true,
        subtree: true
    });
})();
}

window.Script2 = function()
{
  
var p = GetPlayer();
var webLoc = p.GetVar("WebObjectFolder");
var oLocation = "story_content/WebObjects/" + webLoc + "/";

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

function add_css(cssURL, oID) {
    var linkEl = document.createElement("link");
    var head = document.getElementsByTagName('head')[0];
    
    linkEl.rel = "stylesheet";
    linkEl.href = cssURL;
    linkEl.id = oID;
    
    head.appendChild(linkEl);
}

function inject_custom_css() {
  var style = document.createElement('style');
  style.id = 'calcy-sweetalert-css';
  style.textContent = `
      .calcy-message-popup {
          font-family: 'Arial', sans-serif;
          border-radius: 15px !important;
          box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3) !important;
          border: 3px solid #4CAF50 !important;
          width: 700px !important;
          max-width: 90vw !important;
      }
      
      .calcy-message-content {
          font-size: 16px !important;
          line-height: 1.5 !important;
          color: #333 !important;
          padding: 10px !important;
      }
      
      .swal2-timer-progress-bar {
          background: #4CAF50 !important;
      }
      
      .swal2-close {
          color: #666 !important;
          font-size: 24px !important;
      }
      
      .swal2-close:hover {
          color: #333 !important;
      }
      
      .swal2-confirm {
          background-color: #4CAF50 !important;
          border: none !important;
          border-radius: 8px !important;
          font-weight: bold !important;
      }
      
      .swal2-confirm:hover {
          background-color: #45a049 !important;
      }
  `;
  document.head.appendChild(style);
  console.log('Calcy Sweet Alert CSS injected');
}


function showIntro()
  {
  
  const message = `Hi! I’m Calcy. Welcome to my dice challenge! Give me a last name in case you make it to the leaderboard!`
  const duration = 0;
  const swalOptions = {
                html: message,
                position: 'top',
                showConfirmButton: duration === 0, // Show button only for persistent messages
                showCloseButton: true,
                allowOutsideClick: true,
                allowEscapeKey: true,
                backdrop: 'rgba(0,0,0,0.4)',
                customClass: {
                    popup: 'calcy-message-popup',
                    htmlContainer: 'calcy-message-content'
                },
                didOpen: () => {
                    console.log('Sweet Alert message shown:', message);
                },
                willClose: () => {
                    console.log('Sweet Alert closing');
                },
                didClose: () => {
                    console.log('Sweet Alert closed successfully');
                }
            };
            
            // Add timer for auto-hide if duration is specified
            if (duration > 0) {
                swalOptions.timer = duration;
                swalOptions.timerProgressBar = true;
                swalOptions.showConfirmButton = false;
            }
            
            // Show the Sweet Alert
            window.Swal.fire(swalOptions).then((result) => {
                console.log('Sweet Alert result:', result);
                
            }).catch((error) => {
                console.error('Sweet Alert error:', error);
                // Force close if there's an error
                if (window.Swal.isVisible()) {
                    window.Swal.close();
                }
            });
            
  }

// Load Sweet Alert 2 CSS first
if (document.getElementById('sweetalert2_css') == null) {
    add_css("https://cdn.jsdelivr.net/npm/sweetalert2@11.10.1/dist/sweetalert2.min.css", "sweetalert2_css");
}

// Load Sweet Alert 2 JavaScript
if (document.getElementById('sweetalert2_js') == null) {
    add_script("https://cdn.jsdelivr.net/npm/sweetalert2@11.10.1/dist/sweetalert2.all.min.js", "sweetalert2_js");
}

function loadedCallback_sweetalert2_js() {
    // Inject custom CSS after Sweet Alert 2 is loaded
    inject_custom_css();
    showIntro("hello")
    
    if (document.getElementById('supabase') == null) {
add_script("https://unpkg.com/@supabase/supabase-js@2", "supabase") 
}

}




function loadedCallback_supa_config()
{
if (document.getElementById('supa_service') == null) {
    add_script(oLocation +"leaderboard-service.js", "supa_service");
}
}


function loadedCallback_supabase()
{
if (document.getElementById('supa_config') == null) {
    add_script(oLocation +"supabase-config.js", "supa_config");
}
}

function loadedCallback_supa_service()
{
console.log("Supa ready...")
refreshLeaderboard();
}


(() => {
  const MODEL_ID = '6LprGtMTSWc';
  const MAX_LEN = 12;

  const getPlayer = () => (typeof window.GetPlayer === 'function' ? window.GetPlayer() : null);
  const setVars = (text) => {
    const p = getPlayer();
    if (!p) return;
    p.SetVar('CalcyName', text.charAt(0).toUpperCase() + text.slice(1));
    p.SetVar('CalcyNameText', text.charAt(0).toUpperCase() + text.slice(1));
    p.SetVar('CalcyNameTextCharLeft', Math.max(0, MAX_LEN - (text || '').length));
  };
  
  

  const bindTextarea = (ta) => {
    if (!ta || ta.dataset.bound === '1') return;
    ta.dataset.bound = '1';

    // Native cap
    ta.setAttribute('maxlength', String(MAX_LEN));

    // Seed
    setVars(ta.value || '');

    // Update on every edit + enforce cap for paste/IME
    ta.addEventListener('input', () => {
      if (ta.value.length > MAX_LEN) {
        ta.value = ta.value.slice(0, MAX_LEN);
      }
      setVars(ta.value);
    }, { passive: true });

    // Extra safety
    ta.addEventListener('keyup', () => setVars(ta.value), { passive: true });

    // Block typing beyond cap (allows nav/erase and replacement when selecting)
    ta.addEventListener('keydown', (e) => {
      const isEnter = e.key === 'Enter' || e.keyCode === 13;
      if (isEnter && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        e.stopPropagation();
        ta.blur();
        setVars(ta.value);
        console.log('Enter captured; Storyline vars set.');
        return;
      }

      const controlKeys = new Set([
        'Backspace','Delete','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End','Tab'
      ]);

      const atCap = ta.value.length >= MAX_LEN;
      const hasSelection = ta.selectionStart !== ta.selectionEnd;

      if (
        atCap && !hasSelection &&
        !controlKeys.has(e.key) &&
        !e.ctrlKey && !e.metaKey && !e.altKey
      ) {
        e.preventDefault();
      }
    });
  };

  const tryBind = () => {
    const container = document.querySelector(`div[data-model-id="${MODEL_ID}"]`);
    const ta = container && container.querySelector('input'); // or 'textarea' if that’s what you use
    if (ta) bindTextarea(ta);
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', tryBind);
  } else {
    tryBind();
  }

  const mo = new MutationObserver(tryBind);
  mo.observe(document.documentElement || document.body, { childList: true, subtree: true });
})();
}

window.Script3 = function()
{
  var player=GetPlayer();
player.SetVar("CalcyName","Calcy "+player.GetVar("CalcyMiddleName")+player.GetVar("CalcyNameText"));

}

window.Script4 = function()
{
  // Change background color to match game theme
(function() {
    // Set the green color to match your game
    var gameGreen = '#BAC164';
    
    // Function to apply background color
    function applyBackgroundColor() {
        // Update body background
        document.body.style.backgroundColor = gameGreen;
        document.body.style.background = gameGreen;
        
        // Update html background
        document.documentElement.style.backgroundColor = gameGreen;
        
        // Update common Storyline containers
        var containers = [
            '#app',
            '.slide-container',
            '.slide-layer',
            '#slide-layer',
            '#preso',
            '.cs-slide-container'
        ];
        
        containers.forEach(function(selector) {
            var elements = document.querySelectorAll(selector);
            elements.forEach(function(element) {
                element.style.backgroundColor = gameGreen;
            });
        });
        
        // Also update any elements with the dark background class
        var darkElements = document.querySelectorAll('[style*="#282828"]');
        darkElements.forEach(function(element) {
            element.style.backgroundColor = gameGreen;
        });
    }
    
    // Apply immediately
    applyBackgroundColor();
    
    // Also apply after a short delay to catch any dynamically loaded content
    setTimeout(applyBackgroundColor, 100);
    setTimeout(applyBackgroundColor, 500);
    
    // Watch for any changes and reapply if needed
    var observer = new MutationObserver(function(mutations) {
        var shouldReapply = false;
        mutations.forEach(function(mutation) {
            if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
                shouldReapply = true;
            }
        });
        if (shouldReapply) {
            setTimeout(applyBackgroundColor, 50);
        }
    });
    
    observer.observe(document.body, {
        childList: true,
        subtree: true
    });
})();
}

window.Script5 = function()
{
   // Storyline JS Trigger Code for Calcy Game
// Copy this code into your Storyline "Execute JavaScript" trigger

var p = GetPlayer();
var webLoc = p.GetVar("WebObjectFolder");
var oLocation = "story_content/WebObjects/" + webLoc + "/";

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
    if (document.getElementById('calcy_helpers') == null) {
        add_script(oLocation + "storyline-helpers.js", "calcy_helpers");
    }
}

function loadedCallback_calcy_helpers() {
    if (document.getElementById('calcy_complete') == null) {
        add_script(oLocation + "calcy-game-complete.js", "calcy_complete");
    }
}

function loadedCallback_calcy_complete() {
    // All scripts loaded - initialize the game
    console.log('All Calcy Game scripts loaded, initializing...');
    var player = GetPlayer();
    let defaultStar = player.GetVar("StarMarketValue");
    let defaultStarLocations = [5, 12, 18, 25, 31, 38, 44, 50, 56, 62, 65];
    let n;
do {
  n = Math.floor(Math.random() * (40 - 13 + 1)) + 13; // 13..40 inclusive
} while (defaultStarLocations.includes(n));
   
    var gameConfig = {
        totalRounds: 5,
        initialDiceCount: 2,
        maxDiceCount: 3,
        boardSteps: 66,  // 66-step board (Step1-Step66)
        starIndices: [n,5, 12, 18, 25, 31, 38, 44, 50, 56, 62, 65],  // Adjusted for 67 steps (Step1-Step67)
        starIds: ["6Gj2MqoEtnr","5XrmHD4FLid","6OomyPS41l3","6CKqUi90Anu","6iDWgEJEQhR","6qEjPm8bxe6","6hUPsuXWZSb","62FXAf151FP","6Um3FtWHTOj","5UkFV8W6mE7","66lqiMfuMXN","5zglGGMXYVI"],
        coinsPerDie: 10,
        starBonus: [10,defaultStar, defaultStar, defaultStar, defaultStar, defaultStar, defaultStar, defaultStar, defaultStar, defaultStar, defaultStar, defaultStar]
    };
    
    console.log('🔧 DEBUG: gameConfig defined with totalRounds:', gameConfig.totalRounds);
    
    /// CONFIGURE YOUR STORYLINE OBJECT NAMES HERE
    // Replace these with your actual Storyline object names
    var storylineObjects = {
        dice1: '6hWFL2fpOZ4',           // Replace with actual data-model-id for Dice1Object
        dice2: '6i2ARzDW5Lw',           // Replace with actual data-model-id for Dice2Object  
        dice3: '5pwBUDXGfCr',           // Replace with actual data-model-id for Dice3Object
        calcy: '6UN9wLufJML',           // Replace with actual data-model-id for CalcyCharacter
        expressionInput: '6jgXyVNLegU', // Replace with actual data-model-id for ExpressionInput
        rollButton: '',      // Replace with actual data-model-id for RollDiceButton
        submitButton: '',    // Replace with actual data-model-id for SubmitButton
        coinsDisplay: '',   // Replace with actual data-model-id for CoinsText
        bonusDisplay: '',   // Replace with actual data-model-id for BonusText
        totalDisplay: '',    // Replace with actual data-model-id for TotalScoreText
        roundDisplay: '',    // Replace with actual data-model-id for RoundText
        validationMessage: '5ZZFRNaTI0S', // Replace with actual data-model-id for ValidationText
        ariaLive: '5ZZFRNaTI0S'         // Replace with actual data-model-id for ScreenReaderText
    };

    // Star elements - existing stars that will be used (no cloning)
    // starIds array in gameConfig contains the actual data-model-ids for existing star objects
    
    // Graduation cap template element ID - single cap object that will be positioned randomly
    var graduationCapId = '5oF5cJID4Q4';  // Graduation cap object ID
    
    
    // BOARD STEP DATA-MODEL-IDS (Steps 1-66)
    // These are the actual Storyline-generated data-model-ids for each step
    var boardStepIds = {
        "Step1": "6lngSAkNz4F",
        "Step2": "6qNqtkfBd8j",
        "Step3": "6h8LAOh4pyQ",
        "Step4": "6o3phlZVhxo",
        "Step5": "6NhUPHdfodl",
        "Step6": "5qNKaMfjuaO",
        "Step7": "5iGxe2uXJQY",
        "Step8": "6FairmOFdxu",
        "Step9": "5s8QIgBGWBY",
        "Step10": "62m1oxOCuxl",
        "Step11": "5pMlwU10PHa",
        "Step12": "6EgOCX5FiAO",
        "Step13": "5wNTejaaKP0",
        "Step14": "5zaDg292KLS",
        "Step15": "5slonhJEpDh",
        "Step16": "6lZysxtriMp",
        "Step17": "6bLG1RMAITq",
        "Step18": "6FAsB4tgdrM",
        "Step19": "6ID0UmlT31d",
        "Step20": "5fXlPUhbZam",
        "Step21": "6mqAqhb8hdo",
        "Step22": "6kbvJq7uBqe",
        "Step23": "5WNeYVDKTLy",
        "Step24": "6EwnPmuSGXc",
        "Step25": "5dIZXYwJ0tH",
        "Step26": "6OD7ikbk7ub",
        "Step27": "6759hgXIzcX",
        "Step28": "6Rlz5D8biyD",
        "Step29": "6nKElyOFbYl",
        "Step30": "6WDuf0Bbp40",
        "Step31": "5s5X3ZgAbGi",
        "Step32": "5spZcZHTiAN",
        "Step33": "6rLhPx5xSd0",
        "Step34": "6aRvur1xRrY",
        "Step35": "6ZZ1rUk7JDK",
        "Step36": "68D5fpCOe5v",
        "Step37": "6cEPEYcBBpy",
        "Step38": "5ZH1CNS2TL1",
        "Step39": "5aGvpMno36g",
        "Step40": "6IVY6yTEKBV",
        "Step41": "6ZcDoiFJxMN",
        "Step42": "5sZgZ2kiwbx",
        "Step43": "5uOXQqiTPMf",
        "Step44": "6DU9nLzOqhD",
        "Step45": "6lqkqRkOLEX",
        "Step46": "5rwdMkulWsk",
        "Step47": "5upXiaGRRY3",
        "Step48": "5flZkk0319x",
        "Step49": "6eP8rIE9f3M",
        "Step50": "6Dy7AHGFBuu",
        "Step51": "5fwpQwdAB1z",
        "Step52": "6nNRJY5L8M5",
        "Step53": "5W4Q9wCS5u9",
        "Step54": "6KpBi1JTqrL",
        "Step55": "5nDpEFTwPL3",
        "Step56": "5rnW0AAmDPM",
        "Step57": "6oTvIIdA34Y",
        "Step58": "6mdFgiWSSSs",
        "Step59": "6aOrWwSMrlC",
        "Step60": "5wotx7Pty5D",
        "Step61": "6Akrk3uZEuY",
        "Step62": "5lksJObU0bh",
        "Step63": "6JjOst595wD",
        "Step64": "6HSbqnwlOlr",
        "Step65": "5djjc9QnVQN",
        "Step66": "64Ic5eDyRGQ"
    
    };
    
    console.log('🔧 DEBUG: About to call CalcyGame.init() with config:', gameConfig);
    window.CalcyGame.init(gameConfig).then(function() {
        console.log('🔧 DEBUG: CalcyGame.init() completed successfully');
        console.log('🔧 DEBUG: Current game state after init:', window.CalcyGame.getState());
        
        // Configure element mapping
        window.CalcyGame.mapStorylineObjects(storylineObjects);
        
        // Map board steps using specific data-model-ids
        // Game logic now uses 1-based indexing: Step1 = position 1, Step2 = position 2, etc.
        var boardElements = [];
        
        Object.keys(boardStepIds).forEach(function(stepName) {
            var storylineStepNumber = parseInt(stepName.replace('Step', '')); // 1, 2, 3...
            var gamePosition = storylineStepNumber; // 1-based: Step1 = position 1, Step2 = position 2, etc.
            var dataModelId = boardStepIds[stepName];
            var element = document.querySelector('[data-model-id="' + dataModelId + '"]');
            if (element) {
                boardElements[gamePosition] = element;
                console.log('🔧 BOARD MAPPING DEBUG: Storyline', stepName, '→ game position', gamePosition, 'with data-model-id:', dataModelId);
                
                // Debug: Log what's actually stored at each position
                if (gamePosition <= 5) {
                    console.log(`🔧 boardElements[${gamePosition}] now contains element for ${stepName}`);
                }
            } else {
                console.warn('Board step not found:', stepName, 'with data-model-id:', dataModelId);
            }
        });
        
        // Debug: Verify the first few positions
        console.log('🔧 FINAL BOARD MAPPING VERIFICATION:');
        for (var i = 1; i <= 5; i++) {
            if (boardElements[i]) {
                var debugElement = boardElements[i];
                var debugId = debugElement.getAttribute('data-model-id');
                // Find which step this ID corresponds to
                var correspondingStep = null;
                Object.keys(boardStepIds).forEach(function(stepName) {
                    if (boardStepIds[stepName] === debugId) {
                        correspondingStep = stepName;
                    }
                });
                console.log(`🔧 boardElements[${i}] contains element with ID ${debugId} (${correspondingStep})`);
            } else {
                console.log(`🔧 boardElements[${i}] is empty/undefined`);
            }
        }
        
        // Set the board steps in the game
        window.CalcyGame.setBoardSteps(boardElements);
        
        // Initialize existing star elements (no cloning/creation)
        setTimeout(function() {
            console.log('Initializing existing star elements with delay...');
            window.CalcyGame.initializeExistingStars();
            console.log('Existing stars initialized');
        }, 1000);
        
        // Configure graduation cap template (single cap object positioned randomly in second half)
        if (graduationCapId) {
            var graduationCapSelector = '[data-model-id="' + graduationCapId + '"]';
            
            // Add delay to ensure stars are placed first, then place graduation cap
            setTimeout(function() {
                console.log('Setting graduation cap template with delay...');
                window.CalcyGame.setGraduationCapTemplate(graduationCapSelector);
                console.log('Graduation cap configured with data-model-id:', graduationCapId);
            }, 2000); // Slightly later than stars
        } else {
            console.log('No graduation cap ID configured - add data-model-id to graduationCapId variable');
        }
        
        // Initialize game with custom configuration
        window.CalcyGame.init(gameConfig);
        
        // Test element mapping
        window.CalcyGame.utils.testElementMap();
        
        GetPlayer().SetVar('CalcyGameReady', true);
        GetPlayer().SetVar('CalcyGameError', '');
        return window.CalcyGame.start();
    }).catch(function(error) {
        console.error('Failed to initialize Calcy Game:', error);
        GetPlayer().SetVar('CalcyGameReady', false);
        GetPlayer().SetVar('CalcyGameError', error.message || 'Initialization failed');
    });
}


(() => {
  const MODEL_ID = '6jgXyVNLegU';

  function attachHandler() {
    const container = document.querySelector(`div[data-model-id="${MODEL_ID}"]`);
    if (!container) return;
    const textarea = container.querySelector('textarea');
    if (!textarea) return;

    textarea.addEventListener('keydown', (e) => {
      if (
        e.key === 'Enter' &&
        !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey
      ) {
        e.preventDefault();     // don’t insert a newline
        e.stopPropagation();    // stop Enter from bubbling
        textarea.blur();        // lose focus
        if (window.CalcyGame && window.CalcyGame.instance) {
    const player = GetPlayer();
    const expression = player.GetVar('UserExpression');
    // Update view if needed
    const input = document.querySelector('[data-model-id="6jgXyVNLegU"]');
    if (input) input.value = expression;
}


if (window.CalcyGame && window.CalcyGame.submitExpression) {
    const player = GetPlayer();
    const expression = player.GetVar('UserExpression');
    window.CalcyGame.submitExpression(expression);
} else {
    console.warn('CalcyGame not ready');
}
        // TODO: call your function here, e.g. handleSubmit(textarea.value);
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', attachHandler);
  } else {
    attachHandler();
  }
})();
}

window.Script6 = function()
{
  calculateNow();
}

window.Script7 = function()
{
  var player = GetPlayer();
var num = player.GetVar("GMoney");
var textnum = showNumber("GMoney","GMoneyt",0)
console.log("ttt",textnum);
player.SetVar("GMoneyt",textnum);
}

window.Script8 = function()
{
  var player = GetPlayer();
var num = player.GetVar("GStar");

player.SetVar("GStart",showNumber("GStar","GStart",0))
}

window.Script9 = function()
{
  var player = GetPlayer();
player.SetVar("CalcyScore",player.GetVar("GMoney"));
}

window.Script10 = function()
{
  if (window.CalcyGame && window.CalcyGame.instance) {
    const player = GetPlayer();
    const expression = player.GetVar('UserExpression');
    // Update view if needed
    const input = document.querySelector('[data-model-id="6jgXyVNLegU"]');
    if (input) input.value = expression;
}


if (window.CalcyGame && window.CalcyGame.submitExpression) {
    const player = GetPlayer();
    const expression = player.GetVar('UserExpression');
    window.CalcyGame.submitExpression(expression);
} else {
    console.warn('CalcyGame not ready');
}
}

window.Script11 = function()
{
  document.querySelector('div[data-model-id="6jgXyVNLegU"] textarea')?.setAttribute('readonly', '');
}

window.Script12 = function()
{
  document.querySelector('div[data-model-id="6jgXyVNLegU"] textarea')?.removeAttribute('readonly');

}

window.Script13 = function()
{
  const MODEL_ID = '6jgXyVNLegU';
let player = GetPlayer();
const container = document.querySelector(`div[data-model-id="${MODEL_ID}"]`);
if (container) {
const textarea = container.querySelector('textarea');
if (textarea) {
textarea.value = '';
textarea.dispatchEvent(new Event('input', { bubbles: true }));
}}

if (window.CalcyGame && window.CalcyGame.rollDice) {
    window.CalcyGame.rollDice();
} else {
    console.warn('CalcyGame not ready');
}

let adj = Math.floor(Math.random() * 4) - 2;
const arrow = adj > 0 ? '⬆️' : adj < 0 ? '⬇️' : '';
player.SetVar("StarMarketValueAdjustment",adj);
player.SetVar("StarMarketValue",player.GetVar("StarMarketValue")+adj);
player.SetVar("StarMarketValueText",arrow+" "+player.GetVar("StarMarketValue")+" coins");
window.CalcyGame.adjustStarBonus("StarMarketValueAdjustment");
}

window.Script14 = function()
{
  if (window.CalcyGame && window.CalcyGame.instance) {
    const player = GetPlayer();
    const expression = player.GetVar('UserExpression');
    // Update view if needed
    const input = document.querySelector('[data-model-id="6jgXyVNLegU"]');
    if (input) input.value = expression;
  }

  if (window.CalcyGame && window.CalcyGame.submitExpression) {
    const player = GetPlayer();
    const expression = player.GetVar('UserExpression');
    window.CalcyGame.submitExpression(expression);
  } else {
    console.warn('CalcyGame not ready');
  }
}

window.Script15 = function()
{
  window.CalcyGame.showMessage("Mystery bonus. It could be positive but also negative!",10000)
}

window.Script16 = function()
{
  window.CalcyGame.showMessage("Mystery bonus. It could be positive but also negative!",10000)
}

window.Script17 = function()
{
  let bestMove = window.CalcyGame.showBestMove();

}

window.Script18 = function()
{
  var player = GetPlayer();
var payout = player.GetVar("GStar")*player.GetVar("DiceUsed");

player.SetVar("Payout",payout);
player.SetVar("PayoutText",showNumber("Payout","PayoutText"));
}

window.Script19 = function()
{
  // Change background color to match game theme
(function() {
    // Set the green color to match your game
    var gameGreen = '#BAC164';
    
    // Function to apply background color
    function applyBackgroundColor() {
        // Update body background
        document.body.style.backgroundColor = gameGreen;
        document.body.style.background = gameGreen;
        
        // Update html background
        document.documentElement.style.backgroundColor = gameGreen;
        
        // Update common Storyline containers
        var containers = [
            '#app',
            '.slide-container',
            '.slide-layer',
            '#slide-layer',
            '#preso',
            '.cs-slide-container'
        ];
        
        containers.forEach(function(selector) {
            var elements = document.querySelectorAll(selector);
            elements.forEach(function(element) {
                element.style.backgroundColor = gameGreen;
            });
        });
        
        // Also update any elements with the dark background class
        var darkElements = document.querySelectorAll('[style*="#282828"]');
        darkElements.forEach(function(element) {
            element.style.backgroundColor = gameGreen;
        });
    }
    
    // Apply immediately
    applyBackgroundColor();
    
    // Also apply after a short delay to catch any dynamically loaded content
    setTimeout(applyBackgroundColor, 100);
    setTimeout(applyBackgroundColor, 500);
    
    // Watch for any changes and reapply if needed
    var observer = new MutationObserver(function(mutations) {
        var shouldReapply = false;
        mutations.forEach(function(mutation) {
            if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
                shouldReapply = true;
            }
        });
        if (shouldReapply) {
            setTimeout(applyBackgroundColor, 50);
        }
    });
    
    observer.observe(document.body, {
        childList: true,
        subtree: true
    });
})();
}

window.Script20 = function()
{
  //$(".cs-area-primary .cs-slide-container").css("background","#BAC164")
getPlayerRankAndSetVar(GetPlayer().GetVar("CalcyName"), "CurrentRank");

}

};
