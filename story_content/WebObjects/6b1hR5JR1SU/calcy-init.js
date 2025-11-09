/**
 * Calcy Game Initialization - Entry point for Storyline integration
 * This file should be loaded via Storyline JS trigger
 * 
 * Usage in Storyline:
 * 1. Add JS trigger: "Execute JavaScript when timeline starts"
 * 2. Code: loadScript('story_content/WebObjects/6b1hR5JR1SU/calcy-init.js');
 */

(function() {
    'use strict';
    
    // Prevent multiple initializations
    if (window.CalcyGameInitialized) {
        console.log('Calcy Game already initialized');
        return;
    }
    
    console.log('Starting Calcy Game initialization...');
    
    // Configuration for the game
    const GAME_CONFIG = {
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
    
    // Base path for webobject resources
    const BASE_PATH = 'story_content/WebObjects/6b1hR5JR1SU/';
    
    // Required scripts to load
    const REQUIRED_SCRIPTS = [
        'https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.2/gsap.min.js',
        'math.min.js',
        'mathcalc.js',
        'model/game-model.js',
        'view/game-view.js',
        'controller/calcy-game.js'
    ];
    
    // Script loading utility
    function loadScript(src) {
        return new Promise((resolve, reject) => {
            // Check if script already loaded
            if (document.querySelector(`script[src="${src}"]`)) {
                resolve();
                return;
            }
            
            const script = document.createElement('script');
            script.src = src;
            script.onload = resolve;
            script.onerror = () => reject(new Error(`Failed to load script: ${src}`));
            document.head.appendChild(script);
        });
    }
    
    // CSS injection for game styling
    function injectStyles() {
        if (document.getElementById('calcy-game-styles')) return;
        
        const style = document.createElement('style');
        style.id = 'calcy-game-styles';
        style.textContent = `
            /* Calcy Game Styles */
            .calcy-dice {
                width: 60px;
                height: 60px;
                border-radius: 8px;
                display: inline-block;
                margin: 5px;
                transition: all 0.3s ease;
                cursor: pointer;
            }
            
            .calcy-dice.used {
                filter: brightness(0.7);
                border: 3px solid #38a169;
            }
            
            .calcy-dice img {
                width: 100%;
                height: 100%;
                object-fit: contain;
            }
            
            .calcy-character {
                position: absolute;
                width: 40px;
                height: 40px;
                transition: all 0.5s ease;
                z-index: 100;
            }
            
            .calcy-validation-error {
                color: #e53e3e;
                font-weight: bold;
                background: #fed7d7;
                padding: 8px 12px;
                border-radius: 4px;
                margin: 10px 0;
            }
            
            .calcy-validation-success {
                color: #38a169;
                font-weight: bold;
                background: #c6f6d5;
                padding: 8px 12px;
                border-radius: 4px;
                margin: 10px 0;
            }
            
            .calcy-star-step {
                position: relative;
            }
            
            .calcy-star-step::after {
                content: '⭐';
                position: absolute;
                top: -10px;
                right: -10px;
                font-size: 20px;
            }
            
            .calcy-hidden {
                position: absolute;
                left: -9999px;
                width: 1px;
                height: 1px;
                overflow: hidden;
            }
        `;
        document.head.appendChild(style);
    }
    
    // Initialize game after all scripts loaded
    async function initializeGame() {
        try {
            console.log('Loading required scripts...');
            
            // Load all required scripts
            for (const script of REQUIRED_SCRIPTS) {
                await loadScript(script);
                console.log(`Loaded: ${script}`);
            }
            
            // Inject styles
            injectStyles();
            
            // Wait a bit for everything to settle
            await new Promise(resolve => setTimeout(resolve, 100));
            
            // Initialize the game
            console.log('Initializing CalcyGame...');
            await window.CalcyGame.init(GAME_CONFIG);
            
            // Mark as initialized
            window.CalcyGameInitialized = true;
            
            console.log('Calcy Game initialization complete!');
            
            // Notify Storyline that initialization is complete
            if (typeof GetPlayer === 'function') {
                try {
                    GetPlayer().SetVar('CalcyGameReady', true);
                } catch (e) {
                    console.warn('Could not set Storyline variable:', e);
                }
            }
            
        } catch (error) {
            console.error('Failed to initialize Calcy Game:', error);
            
            // Notify Storyline of initialization failure
            if (typeof GetPlayer === 'function') {
                try {
                    GetPlayer().SetVar('CalcyGameReady', false);
                    GetPlayer().SetVar('CalcyGameError', error.message);
                } catch (e) {
                    console.warn('Could not set Storyline error variable:', e);
                }
            }
        }
    }
    
    // Auto-start initialization
    initializeGame();
    
    // Global functions for Storyline triggers
    window.CalcyGameUtils = {
        // Reinitialize if needed
        reinit() {
            window.CalcyGameInitialized = false;
            initializeGame();
        },
        
        // Check if game is ready
        isReady() {
            return window.CalcyGameInitialized && window.CalcyGame && window.CalcyGame.instance;
        },
        
        // Get game state for debugging
        getState() {
            return window.CalcyGame?.getState();
        },
        
        // Manual script loading for troubleshooting
        loadScript: loadScript
    };
    
})();
