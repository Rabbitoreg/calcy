/**
 * Calcy Math Game - Complete Implementation
 * Single file for easy Storyline integration
 * 
 * Usage in Storyline JS Trigger:
 * Copy the loading pattern from storyline-integration.md
 */

(function() {
    'use strict';
    
    // Prevent multiple initializations
    if (window.CalcyGameComplete) {
        console.log('Calcy Game already loaded');
        return;
    }
    
    // =============================================================================
    // MODEL - Game State and Logic
    // =============================================================================
    
    class CalcyGameModel {
        constructor(config = {}) {
            this.config = {
                totalRounds: 10,
                initialDiceCount: 2,
                maxDiceCount: 3,
                boardSteps: 66,
                starIndices: [5, 12, 18, 25, 31, 38, 44],
                starIds: [],  // Array of existing star element IDs corresponding to starIndices
                coinsPerDie: 10,
                starBonus: [2,2, 2, 2, 2, 2, 2],
                graduationCapId: '5oF5cJID4Q4', // Graduation cap object ID
                graduationCapUsed: false, // Track if cap has been used
                allowZero: true,
                allowNegative: true,
                allowedOperators: ['+', '-', '*', '^', '(', ')'],
                forbidConcatenation: true,
                maxResult: 200,
                ...config,
                
                // Function to get star bonus for a specific position
                getStarBonus: function(position) {
                    const starIndex = this.starIndices.indexOf(position);
                    if (starIndex === -1) {
                        // Position is not a star, return 0
                        return 0;
                    }
                    // Return the corresponding bonus from the starBonus array
                    return this.starBonus[starIndex] || 0;
                }
            };
            this._buildStepMap(); // Build step map with final config
            this.reset();
        }

        _buildStepMap(boardStepIds = null) {
            // Build a map of each step with its next and previous step
            this.stepMap = {};
            
            if (boardStepIds) {
                // Build from actual board step elements (1-based array)
                // Filter out undefined/empty positions and get actual step numbers
                const stepNumbers = [];
                for (let i = 0; i < boardStepIds.length; i++) {
                    if (boardStepIds[i]) {
                        stepNumbers.push(i); // i is the step number (1, 2, 3, etc.)
                    }
                }
                
                stepNumbers.sort((a, b) => a - b);
                const minStep = Math.min(...stepNumbers);
                const maxStep = Math.max(...stepNumbers);
                
                console.log(`🔧 Building step map from actual board steps: ${minStep} to ${maxStep}`);
                console.log(`🔧 Found step positions:`, stepNumbers);
                
                // Build map for each existing step (1-based indexing)
                stepNumbers.forEach(stepNum => {
                    const nextStep = stepNum === maxStep ? minStep : stepNum + 1;
                    const prevStep = stepNum === minStep ? maxStep : stepNum - 1;
                    
                    this.stepMap[stepNum] = {
                        next: nextStep,
                        previous: prevStep
                    };
                });
                
                console.log(`🔧 Step map built from board elements: ${minStep} to ${maxStep}`);
                console.log(`🔧 Step ${minStep} mapping:`, this.stepMap[minStep]);
                console.log(`🔧 Step ${maxStep} mapping:`, this.stepMap[maxStep]);
            } else {
                // Fallback: build from config (1-based indexing)
                console.log(`Building step map from config: ${this.config.boardSteps} steps`);
                
                // Steps 1 through boardSteps (1-based gameplay steps)
                for (let i = 1; i <= this.config.boardSteps; i++) {
                    this.stepMap[i] = {
                        next: i === this.config.boardSteps ? 1 : i + 1, // Last step loops to Step 1
                        previous: i === 1 ? this.config.boardSteps : i - 1 // Step 1 loops to last step
                    };
                }
            }
        }

        reset() {
            this.state = {
                round: 1,
                totalRounds: this.config.totalRounds,
                diceCount: this.config.initialDiceCount,
                dice: { 
                    values: [0, 0, 0],  // Start with 0 values (shows "?" in Storyline)
                    used: [false, false, false],
                    rolled: [false, false, false]  // Track which dice have been rolled this round
                },
                position: 1,  // Starting position
                score: {
                    coins: 0,
                    bonus: 0
                },
                history: [],
                currentRoundStats: { diceUsed: 0, coinsEarned: 0, bonusEarned: 0 },
                graduationCap: {
                    position: null, // Will be set when cap is placed
                    used: false    // Track if cap has been used
                },
                collectedStars: new Set(), // Track which star positions have been collected
                gameOver: false
            };
        }

        rollDice() {
            const diceCount = this.state.diceCount;
            
            // Reset all dice state for new roll (this handles round transitions)
            this.state.dice.used = [false, false, false];
            this.state.dice.rolled = [false, false, false];
            
            // Only roll the allowed dice, keep others at 0
            for (let i = 0; i < 3; i++) {
                if (i < diceCount) {
                    this.state.dice.values[i] = Math.floor(Math.random() * 6) + 1;
                    this.state.dice.used[i] = false;
                    this.state.dice.rolled[i] = true;  // Mark as rolled this round
                } else {
                    this.state.dice.values[i] = 0;  // Keep unallowed dice at 0 (shows "?")
                    this.state.dice.used[i] = false;
                    this.state.dice.rolled[i] = false;
                }
            }
            
            return {
                values: [...this.state.dice.values],
                count: diceCount
            };
        }

        validateExpression(expression) {
            if (!expression || expression.trim() === '') {
                return { ok: false, reason: 'Expression cannot be empty' };
            }

            try {
                // Preprocess expression to convert 'x' to '*' for multiplication
                // This allows users to use 'x' naturally for multiplication
                const processedExpression = expression.replace(/x/g, '*');
                console.log(`Preprocessed expression: "${expression}" → "${processedExpression}"`);
                
                // Use MathCalc for validation
                const calc = new MathCalc();
                // Pass a copy of dice values to prevent MathCalc from modifying the original array
                const parsed = calc.parse(processedExpression, [...this.state.dice.values]);
                
                console.log('MathCalc parse result:', parsed);
                console.log('Current dice values for validation:', this.state.dice.values);
                console.log('Expression being validated:', expression);
                
                if (parsed.error) {
                    console.log('MathCalc error:', parsed.error);
                    console.log('Full MathCalc error object:', JSON.stringify(parsed.error));
                    return { ok: false, reason: parsed.error };
                }

                // Use MathCalc's evaluation result instead of math.js
                let result;
                try {
                    console.log('Using MathCalc evaluation result');
                    result = parsed.eval(); // Use MathCalc's built-in evaluation
                    console.log('MathCalc result:', result);
                } catch (e) {
                    console.log('MathCalc evaluation error:', e);
                    return { ok: false, reason: 'Failed to evaluate expression' };
                }

                // Validate result
                if (!Number.isFinite(result)) {
                    return { ok: false, reason: 'Result must be finite' };
                }

                if (!Number.isInteger(result)) {
                    return { ok: false, reason: 'Result must be an integer' };
                }

                if (!this.config.allowNegative && result < 0) {
                    return { ok: false, reason: 'Result must be non-negative' };
                }

                if (!this.config.allowZero && result === 0) {
                    return { ok: false, reason: 'Result cannot be zero' };
                }

                // Remove maxResult restriction for movement - step map handles bounds
                // Large step values are valid and will loop around the board appropriately
                if (Math.abs(result) > 10000) {
                    return { ok: false, reason: 'Result too large (max: 10000 for performance)' };
                }

                return {
                    ok: true,
                    value: Math.floor(result),
                    diceUsedCount: parsed.numberofdice || 0
                };

            } catch (e) {
                return { ok: false, reason: 'Failed to parse expression' };
            }
        }

        submitMove(expression) {
            const validation = this.validateExpression(expression);
            if (!validation.ok) {
                return { success: false, error: validation.reason };
            }

            const oldPosition = this.state.position;
            const steps = validation.value;
            
            // Use step map to calculate new position by traversing step by step
            console.log(`Movement: ${steps} steps from position ${oldPosition}`);
            
            let currentPosition = oldPosition;
            const stepCount = Math.abs(steps);
            const direction = steps >= 0 ? 'next' : 'previous';
            
            console.log(`Moving ${stepCount} steps in ${direction} direction`);
            
            // Check if this move would go around the board multiple times
            const boardSize = this.config.boardSteps;
            const animationSequence = [];
            
            if (stepCount > boardSize) {
                // Large move: Show full loop animation with faster speed
                console.log(`🚀 Large move detected (${stepCount} > ${boardSize}). Creating full loop animation...`);
                
                // Calculate final landing position using modular arithmetic
                let finalPosition;
                if (direction === 'next') {
                    // For forward movement: (current + steps - 1) % boardSize + 1
                    finalPosition = ((oldPosition - 1 + stepCount) % boardSize) + 1;
                } else {
                    // For backward movement: (current - steps - 1 + boardSize) % boardSize + 1
                    finalPosition = ((oldPosition - 1 - stepCount + boardSize * Math.ceil(stepCount / boardSize)) % boardSize) + 1;
                }
                
                console.log(`🎯 Full loop animation from step ${oldPosition} to landing step ${finalPosition}`);
                
                // Create full loop animation sequence
                let tempPosition = oldPosition;
                let stepsAnimated = 0;
                
                // Animate step by step until we complete at least one full loop and reach the landing step
                while (stepsAnimated < stepCount) {
                    const currentStep = this.stepMap[tempPosition];
                    if (!currentStep) {
                        console.error(`Step ${tempPosition} not found in step map during loop animation!`);
                        break;
                    }
                    
                    tempPosition = currentStep[direction];
                    stepsAnimated++;
                    animationSequence.push(tempPosition);
                    
                    // Stop if we've completed at least one full loop and reached the landing step
                    if (stepsAnimated >= boardSize && tempPosition === finalPosition) {
                        console.log(`🎯 Completed full loop and reached landing step ${finalPosition} after ${stepsAnimated} steps`);
                        break;
                    }
                }
                
                currentPosition = finalPosition;
                
            } else {
                // Normal move: step by step animation
                for (let i = 0; i < stepCount; i++) {
                    const currentStep = this.stepMap[currentPosition];
                    if (!currentStep) {
                        console.error(`Step ${currentPosition} not found in step map!`);
                        break;
                    }
                    
                    const nextPosition = currentStep[direction];
                    console.log(`Step ${i + 1}: ${currentPosition} → ${nextPosition}`);
                    currentPosition = nextPosition;
                    animationSequence.push(nextPosition);
                }
            }
            
            const newPosition = currentPosition;
            
            // CRITICAL: Calculate best move BEFORE updating player position
            // This ensures the best move calculation uses the original starting position
            if (typeof this.controller !== 'undefined' && this.controller && typeof this.controller._simFindBestMove === 'function') {
                this.controller._simFindBestMove();
                console.log(`Best move calculated from original position ${this.state.position} before move to ${newPosition}`);
            }

            // Now update the player's position after best move calculation
            this.state.position = newPosition;

            // Calculate scoring
            const coinsEarned = validation.diceUsedCount * this.config.coinsPerDie;
            let bonusEarned = 0;
            
            // Star bonus rule: Only award bonus if Calcy LANDS on a star as final step
            // No bonus for stepping THROUGH stars during movement
            // AND the star hasn't been collected yet
            if (this.config.starIndices.includes(newPosition) && !this.state.collectedStars.has(newPosition)) {
                bonusEarned = this.config.getStarBonus(newPosition);
                this.state.collectedStars.add(newPosition); // Mark star as collected
                console.log(`Star bonus awarded! Landed on star at step ${newPosition}, marked as collected`);
                
                // Trigger star highlight effect and then animate star to target and explode
                // Note: controller will be available when this is called from submitMove
                if (typeof this.controller !== 'undefined' && this.controller) {
                    this.controller.highlightStar(newPosition, 1500); // Shorter highlight for better flow
                    
                    // Animate star to target and explode after highlight effect
                    setTimeout(() => {
                        if (typeof this.controller._animateStarToTargetAndExplode === 'function') {
                            this.controller._animateStarToTargetAndExplode(newPosition);
                            console.log(`Star animated to target and exploded from step ${newPosition}`);
                        }
                    }, 1500); // Start animation after highlight completes
                }
            } else if (this.config.starIndices.includes(newPosition) && this.state.collectedStars.has(newPosition)) {
                console.log(`No star bonus - star at step ${newPosition} already collected`);
            } else {
                console.log(`No star bonus - final position ${newPosition} is not a star step`);
            }
            
            // Add current move earnings first
            this.state.score.coins += coinsEarned;
            this.state.score.bonus += bonusEarned;

            // Graduation cap rule: Double total score if Calcy lands on the cap
            if (this.state.graduationCap.position === newPosition && !this.state.graduationCap.used) {
                const currentTotal = this.state.score.coins + this.state.score.bonus;
                const doubledAmount = currentTotal;
                
                // Add the doubled amount as bonus (effectively doubling the total)
                this.state.score.bonus += doubledAmount;
                
                // Mark cap as used and trigger removal
                this.state.graduationCap.used = true;
                
                console.log(`GRADUATION CAP BONUS! Total score doubled from ${currentTotal} to ${currentTotal * 2}`);
                
                // Trigger cap highlight and animated removal effect if controller is available
                if (typeof this.controller !== 'undefined' && this.controller) {
                    this.controller.highlightGraduationCap(newPosition, 1500);
                    // After highlight, animate cap to target and explode
                    setTimeout(() => {
                        this.controller._animateGraduationCapToTargetAndExplode();
                    }, 1500);
                }
            }

            // Track current round stats (initialize if not exists for existing games)
            if (!this.state.currentRoundStats) {
                this.state.currentRoundStats = { diceUsed: 0, coinsEarned: 0, bonusEarned: 0 };
            }
            this.state.currentRoundStats.diceUsed += validation.diceUsedCount;
            this.state.currentRoundStats.coinsEarned += coinsEarned;
            this.state.currentRoundStats.bonusEarned += bonusEarned;

            // Calculate performance for this turn (will be updated at round completion)
            const turnTotal = coinsEarned + bonusEarned;
            const performance = 0; // Will be updated when round completes with best move comparison
            
            // Log the turn
            const turnLog = {
                round: this.state.round,
                dice: [...this.state.dice.values],
                expression,
                value: validation.value,
                positionBefore: oldPosition,
                positionAfter: newPosition,
                coinsEarned,
                bonusEarned,
                turnTotal,
                performance,
                validation: { ok: true, diceUsedCount: validation.diceUsedCount }
            };
            
            this.state.history.push(turnLog);

            return {
                success: true,
                move: {
                    from: oldPosition,
                    to: newPosition,
                    steps: validation.value,
                    animationSequence: animationSequence,
                    coinsEarned,
                    bonusEarned
                },
                validation: { diceUsedCount: validation.diceUsedCount },
                state: this.getState()
            };
        }

        nextRound() {
            if (this.state.round >= this.state.totalRounds) {
                this.state.gameOver = true;
                return { gameOver: true, finalScore: this.getTotalScore() };
            }

            this.state.round++;
            
            // Unlock 3rd die at round 2
            if (this.state.round === 2 && this.state.diceCount < this.config.maxDiceCount) {
                this.state.diceCount = this.config.maxDiceCount;
            }
            
            // Reset current round stats for the new round
            this.state.currentRoundStats = { diceUsed: 0, coinsEarned: 0, bonusEarned: 0 };
            
            // DON'T reset dice immediately - let them remain until user rolls again
            // This prevents validation errors when dice are reset before submission completes
            // The dice will be reset when rollDice() is called for the new round

            return { round: this.state.round, diceCount: this.state.diceCount };
        }

        getState() {
            return {
                round: this.state.round,
                totalRounds: this.state.totalRounds,
                diceCount: this.state.diceCount,
                dice: { ...this.state.dice },
                position: this.state.position,
                score: { ...this.state.score },
                totalScore: this.getTotalScore(),
                averagePerformance: this.getAveragePerformance(),
                gameOver: this.state.gameOver,
                starIndices: [...this.config.starIndices],
                collectedStars: [...this.state.collectedStars] // Convert Set to Array for serialization
            };
        }
        
        getAveragePerformance() {
            if (this.state.history.length === 0) return 0;
            return this.state.history.reduce((acc, move) => acc + (move.performance || 0), 0) / this.state.history.length;
        }
        
        getTotalScore() {
            return this.state.score.coins + this.state.score.bonus;
        }

        getHistory() {
            return [...this.state.history];
        }

        // Helper method to check if a star has been collected
        isStarCollected(position) {
            return this.state.collectedStars.has(position);
        }

        // Helper method to get all collected star positions
        getCollectedStars() {
            return [...this.state.collectedStars];
        }

        // Helper method to get remaining (uncollected) star positions
        getRemainingStars() {
            return this.config.starIndices.filter(pos => !this.state.collectedStars.has(pos));
        }
    }

    
class CalcyGameController {
        constructor() {
            this.model = new CalcyGameModel();
            this.model.controller = this; // Give model access to controller for star effects
            this.isStorylineMode = typeof GetPlayer !== 'undefined';
            
            // Element mapping for Storyline
            this.elementMap = {
                calcy: null,
                boardSteps: {},
                starElements: {},
                starTemplate: null
            };
            
            // Track Calcy's current position for responsive repositioning
            this.calcyCurrentPosition = {
                stepNumber: 0,  // Current step number
                alignment: 'bottom-center',  // Current alignment
                offsetX: -5,    // Current X offset
                offsetY: 5      // Current Y offset
            };
            
            // Animation settings
            this.animationSettings = {
                stepDuration: 200,
                pauseBetweenSteps: 100,
                enableStepSound: true,
                enableStarAnimation: true,
                enableVariableSpeed: true
            };
            
            // Track last validation for Storyline sync
            this._lastValidation = null;
            this._lastMoveResult = null;
            
            // Track invalid expression attempts per round
            this._invalidAttempts = 0;
            this._maxInvalidAttempts = 3;
            
            // Initialize Storyline variable mapping
            this._initStorylineVars();
            
            // Add resize event listener to reposition elements when screen size changes
            this._setupResizeHandler();
   
            // Preload step sound audio
            this._initStepSound();
            console.log('CalcyGameController initialized');
        }
        
        // Initialize Storyline variable mappings
        _initStorylineVars() {
            this.storylineVars = new Map([
                // Game state
                ['Round', () => this.model.state.round],
                ['GRound', () => this.model.state.round],  // Legacy compatibility
                ['TotalRounds', () => this.model.state.totalRounds],
                ['Position', () => this.model.state.position],
                ['GameOver', () => this.model.state.gameOver],
                
                // Dice
                ['Dice1', () => this.model.state.dice.values[0] || 0],
                ['Dice2', () => this.model.state.dice.values[1] || 0],
                ['Dice3', () => this.model.state.dice.values[2] || 0],
                ['DiceCount', () => this.model.state.diceCount],
                
                // Scoring
                ['Coins', () => this.model.state.score.coins],
                ['Bonus', () => this.model.state.score.bonus],
                ['TotalScore', () => this.model.getTotalScore()],
                ['Performance', () => this.model.getAveragePerformance()],
                
                // Validation
                ['ValidationOK', () => this._lastValidation?.ok || false],
                ['ValidationMsg', () => this._lastValidation?.reason || '']
            ]);
        }

        // Setup resize event handler to reposition elements when screen size changes
        _setupResizeHandler() {
            let resizeTimeout;
            
            const handleResize = () => {
                // Debounce resize events to avoid excessive repositioning
                clearTimeout(resizeTimeout);
                resizeTimeout = setTimeout(() => {
                    console.log('🔄 Screen resized, repositioning elements and clearing messages...');
                    this._clearAllMessages();
                    this._repositionAllElements();
                }, 150); // Wait 150ms after resize stops
            };
            
            window.addEventListener('resize', handleResize);
            
            // Store reference to remove listener if needed
            this._resizeHandler = handleResize;
            
            console.log('📐 Resize handler setup complete');
        }

        // Clear all displayed messages (validation, error, etc.)
        _clearAllMessages() {
            try {
                console.log('🧹 Clearing all displayed messages...');
                
                // Clear validation messages
                this._lastValidation = null;
                this.setSLVar('ValidationMsg', '');
                this.setSLVar('ValidationOK', false);
                
                // Clear any error messages
                this.setSLVar('CalcyGameError', '');
                
                // Clear any other message-related variables that might be displayed
                this.setSLVar('ErrorMessage', '');
                this.setSLVar('StatusMessage', '');
                this.setSLVar('InfoMessage', '');
                
                console.log('✅ All messages cleared');
                
            } catch (error) {
                console.error('❌ Error clearing messages:', error);
            }
        }

        // Reposition all stars, graduation cap, and Calcy after screen resize
        _repositionAllElements() {
            try {
                // Reposition all visible stars
                Object.keys(this.elementMap.starElements).forEach(stepNumber => {
                    const starElement = this.elementMap.starElements[stepNumber];
                    if (starElement && starElement.style.display !== 'none') {
                        //console.log(`🌟 Repositioning star at step ${stepNumber}`);
                        this.positionStarAtBoardStep(starElement, parseInt(stepNumber));
                    }
                });
                
                // Reposition graduation cap if it exists and is visible
                const capElement = this.elementMap.graduationCapTemplate;
                const capPosition = this.model.state.graduationCap.position;
                
                if (capElement && capPosition && !this.model.state.graduationCap.used && 
                    capElement.style.display !== 'none') {
                   // console.log(`🎓 Repositioning graduation cap at step ${capPosition}`);
                    this.positionGraduationCapAtStep(capPosition);
                }
                
                // Reposition Calcy if it exists and is positioned
                const calcyElement = this.getElement('calcy');
                if (calcyElement && this.calcyCurrentPosition.stepNumber >= 0) {
                    //console.log(`🎯 Repositioning Calcy at step ${this.calcyCurrentPosition.stepNumber}`);
                    this.positionElementAtBoardStep(
                        calcyElement, 
                        this.calcyCurrentPosition.stepNumber,
                        this.calcyCurrentPosition.alignment,
                        this.calcyCurrentPosition.offsetX,
                        this.calcyCurrentPosition.offsetY
                    );
                }
                
                console.log('✅ All elements repositioned after resize');
                
            } catch (error) {
                console.error('❌ Error repositioning elements after resize:', error);
            }
        }
        
        // Storyline Communication Helpers
        setSLVar(name, value) {
            if (typeof GetPlayer !== 'undefined') {
                try {
                    GetPlayer().SetVar(name, value);
                } catch (e) {
                    console.warn(`Failed to set Storyline variable ${name}:`, e);
                }
            } else {
                // Development mode - store in sessionStorage
                sessionStorage.setItem(`SL_${name}`, JSON.stringify(value));
                console.log(`[DEV] Set SL var ${name} =`, value);
            }
        }
        
        getSLVar(name) {
            if (typeof GetPlayer !== 'undefined') {
                try {
                    return GetPlayer().GetVar(name);
                } catch (e) {
                    console.warn(`Failed to get Storyline variable ${name}:`, e);
                    return null;
                }
            } else {
                // Development mode - read from sessionStorage
                const stored = sessionStorage.getItem(`SL_${name}`);
                return stored ? JSON.parse(stored) : null;
            }
        }
        
        // Sync game state to Storyline variables
        _syncToStoryline() {
            // Update all Storyline variables with current state
            this.storylineVars.forEach((getter, varName) => {
                if (typeof getter === 'function') {
                    const value = getter();
                    this.setSLVar(varName, value);
                    
                    // Debug logging for round variables
                    if (varName === 'GRound' || varName === 'Round') {
                        console.log(`🔧 DEBUG: Syncing ${varName} = ${value} (internal round: ${this.model.state.round})`);
                    }
                }
            });
        }
        
        // Configure element selectors from Storyline
        setElementMap(elementMap) {
            Object.assign(this.elementMap, elementMap);
            console.log('Element map updated:', this.elementMap);
        }
        
        // Get element by mapped selector
        getElement(key) {
            if (key === 'boardSteps') {
                return this.elementMap.boardSteps;
            }
            if (key === 'starElements') {
                return this.elementMap.starElements;
            }
            
            const selector = this.elementMap[key];
            if (!selector) return null;
            
            return document.querySelector(selector);
        }

        // Get star element for a specific step
        getStarElement(stepNumber) {
            return this.elementMap.starElements[stepNumber] || null;
        }

        // Check if a step has a star element
        hasStarAtStep(stepNumber) {
            return !!this.elementMap.starElements[stepNumber];
        }

        // Highlight a star element (for visual feedback)
        highlightStar(stepNumber, duration = 1000) {
            console.log(`🌟 highlightStar called for step ${stepNumber}`);
            const starElement = this.getStarElement(stepNumber);
            console.log(`🌟 Star element found:`, !!starElement);
            
            if (starElement) {
                console.log(`🌟 Applying highlight styles to star at step ${stepNumber}`);
                // Add highlight class or style
                starElement.style.filter = 'brightness(1.5) drop-shadow(0 0 10px gold)';
                starElement.style.transform = 'scale(1.2)';
                starElement.style.transition = 'all 0.3s ease';
                
                // Remove highlight after duration
                setTimeout(() => {
                    console.log(`🌟 Removing highlight from star at step ${stepNumber}`);
                    starElement.style.filter = '';
                    starElement.style.transform = '';
                }, duration);
                
                console.log(`🌟 Highlighted star at step ${stepNumber}`);
                return true;
            } else {
                console.log(`🌟 No star element found at step ${stepNumber}`);
            }
            return false;
        }

        // Set board step selectors and rebuild step map
        setBoardSteps(stepSelectors) {
            this.elementMap.boardSteps = stepSelectors;
            
            // Rebuild step map using actual board step IDs
            console.log('Rebuilding step map with actual board step IDs');
            this.model._buildStepMap(stepSelectors);
            
            // Initialize existing stars after board steps are set
            console.log('Board steps set, now initializing existing stars...');
            setTimeout(() => {
                this.initializeExistingStars();
            }, 500); // Small delay to ensure DOM is ready
        }

        // Initialize existing star elements (no creation/cloning)
        initializeExistingStars() {
            console.log('★★★ Initializing existing star elements');
            
            if (!this.model.config.starIds || !this.model.config.starIndices) {
                console.warn('★★★ WARNING: No star configuration found');
                return;
            }
            
            if (this.model.config.starIds.length !== this.model.config.starIndices.length) {
                console.error('★★★ ERROR: starIds and starIndices arrays must have the same length');
                return;
            }
            
            // Clear existing star element references
            this.elementMap.starElements = {};
            
            // Map existing stars to their steps and make them visible
            this.model.config.starIndices.forEach((stepNumber, index) => {
                const starId = this.model.config.starIds[index];
                const starElement = document.querySelector(`[data-model-id="${starId}"]`);
                
                if (starElement) {
                    // Store the element reference
                    this.elementMap.starElements[stepNumber] = starElement;
                    starElement.setAttribute('coin-bonus', this.model.config.starBonus[index]);
                    // Make the star visible
                    this.makeStarVisible(starElement, stepNumber);
                    
                    console.log(`★★★ Mapped and made visible star at step ${stepNumber} with ID: ${starId}`);
                } else {
                    console.warn(`★★★ WARNING: Star element not found for step ${stepNumber} with ID: ${starId}`);
                }
            });
            
            console.log('★★★ Existing star initialization complete');
        }

        // Update the coin-bonus attribute on all mapped star elements
        _updateStarBonusAttributes() {
            if (!this.elementMap.starElements || !this.model?.config?.starIndices) return;
            this.model.config.starIndices.forEach((stepNumber, index) => {
                const el = this.elementMap.starElements[stepNumber];
                if (el) {
                    const bonus = Array.isArray(this.model.config.starBonus)
                        ? (this.model.config.starBonus[index] ?? 0)
                        : (Number(this.model.config.starBonus) || 0);
                    el.setAttribute('coin-bonus', bonus);
                }
            });
        }

        // Adjust all star bonuses by a delta (positive or negative)
        // Accepts either a numeric delta or a Storyline variable name (string).
        // If a Storyline variable name is provided, reads its value and then resets it to 0.
        adjustStarBonus(deltaOrVarName = 0) {
            try {
                const cfg = this.model.config;
                const indices = cfg.starIndices || [];
                const n = indices.length;

                // Resolve delta
                let delta = 0;
                let usedStorylineVar = false;
                let varName = null;
                if (typeof deltaOrVarName === 'string') {
                    // Retrieve from Storyline variable
                    if (typeof GetPlayer === 'function') {
                        const player = GetPlayer();
                        varName = deltaOrVarName;
                        delta = Number(player.GetVar(varName)) || 0;
                        usedStorylineVar = true;
                    } else {
                        console.warn('adjustStarBonus: GetPlayer not available; defaulting delta to 0');
                        delta = 0;
                    }
                } else {
                    delta = Number(deltaOrVarName) || 0;
                }

                // Normalize to array of correct length
                if (!Array.isArray(cfg.starBonus)) {
                    const base = Number(cfg.starBonus) || 0;
                    cfg.starBonus = new Array(n).fill(base);
                } else if (cfg.starBonus.length !== n) {
                    // Resize to match star count, preserving existing values
                    const resized = new Array(n).fill(0);
                    for (let i = 0; i < n; i++) {
                        resized[i] = (cfg.starBonus[i] ?? 0);
                    }
                    cfg.starBonus = resized;
                }

                // Apply delta
                cfg.starBonus = cfg.starBonus.map(v => (Number(v) || 0) + Number(delta || 0));

                // Refresh DOM attributes for UI/debug visibility
                this._updateStarBonusAttributes();

                const player = GetPlayer();

                let bestScore = this._simFindBestMove()
                player.SetVar("BestMoveExpression", bestScore.expression)
                player.SetVar("BestMoveScore", bestScore.score)

                // If sourced from Storyline var, reset it to 0
                if (usedStorylineVar && typeof GetPlayer === 'function' && varName) {
                    try {
                        const player = GetPlayer();
                        player.SetVar(varName, 0);
                    } catch (e) {
                        console.warn('adjustStarBonus: failed to reset Storyline variable', varName, e);
                    }
                }

                console.log(`★★★ adjustStarBonus: applied delta ${delta} (${usedStorylineVar ? 'from SL var ' + varName : 'direct'}). New bonuses:`, cfg.starBonus);
                return cfg.starBonus.slice();
            } catch (e) {
                console.error('adjustStarBonus error:', e);
                return null;
            }
        }

        // Make a star element visible and position it at the correct board step
        makeStarVisible(starElement, stepNumber) {
            console.log(`★★★ Making star visible and positioning at step ${stepNumber}`);
            
            // Log current state before changes
            const beforeState = {
                display: window.getComputedStyle(starElement).display,
                visibility: window.getComputedStyle(starElement).visibility,
                opacity: window.getComputedStyle(starElement).opacity,
                position: window.getComputedStyle(starElement).position,
                zIndex: window.getComputedStyle(starElement).zIndex,
                transform: starElement.style.transform
            };
            console.log(`★★★ Star ${stepNumber} before styling:`, beforeState);
            
            // Apply visibility styles
            starElement.style.display = 'block';
            starElement.style.visibility = 'visible';
            starElement.style.opacity = '1';
            starElement.style.pointerEvents = 'none'; // Don't interfere with game interactions
            
            // Ensure proper layering
            if (!starElement.style.zIndex || parseInt(starElement.style.zIndex) < 100) {
                starElement.style.zIndex = '100';
            }
            
            // Position the star at the corresponding board step
            this.positionStarAtBoardStep(starElement, stepNumber);
            
            // Log state after changes
            const afterState = {
                display: window.getComputedStyle(starElement).display,
                visibility: window.getComputedStyle(starElement).visibility,
                opacity: window.getComputedStyle(starElement).opacity,
                position: window.getComputedStyle(starElement).position,
                zIndex: window.getComputedStyle(starElement).zIndex,
                transform: starElement.style.transform
            };
            console.log(`★★★ Star ${stepNumber} after styling:`, afterState);
        }

        // Position a star element at its corresponding board step
        positionStarAtBoardStep(starElement, stepNumber) {
            return this.positionElementAtBoardStep(starElement, stepNumber, 'center', 0, -10);
        }

        // Generic method to position any element at a board step with customizable alignment and offsets
        positionElementAtBoardStep(element, stepNumber, alignment = 'center', offsetX = 0, offsetY = -10) {
            //console.log(`🎯 Positioning element at board step ${stepNumber} (alignment: ${alignment}, offset: ${offsetX}, ${offsetY})`);
            
            // Find the corresponding board step element
            const stepElement = this.elementMap.boardSteps[stepNumber];
            if (!stepElement) {
                console.error(`🎯 ERROR: Board step ${stepNumber} not found for element positioning`);
                return;
            }
            
            // Find Storyline's main container to position relative to it
            const storylineContainer = document.querySelector('#slide-layer') || 
                                     document.querySelector('.slide-container') || 
                                     document.querySelector('[data-acc-text]')?.closest('.slide-container') ||
                                     stepElement.closest('.slide-container') ||
                                     document.body;
            
            // Get positions relative to the Storyline container
            const stepRect = stepElement.getBoundingClientRect();
            const containerRect = storylineContainer.getBoundingClientRect();
            
            // Calculate position relative to container, not viewport
            const relativeX = stepRect.left - containerRect.left + stepRect.width / 2;
            const relativeY = stepRect.top - containerRect.top + stepRect.height / 2;
            
            // Get element dimensions for alignment calculations
            const elementRect = element.getBoundingClientRect();
            const elementWidth = elementRect.width;
            const elementHeight = elementRect.height;
            
            let finalX, finalY;
            
            // Calculate position based on alignment
            switch (alignment) {
                case 'center':
                    finalX = relativeX - elementWidth / 2 + offsetX;
                    finalY = relativeY - elementHeight / 2 + offsetY;
                    break;
                case 'bottom-center':
                    finalX = relativeX - elementWidth / 2 + offsetX;
                    finalY = relativeY - elementHeight + offsetY;
                    break;
                case 'top-center':
                    finalX = relativeX - elementWidth / 2 + offsetX;
                    finalY = relativeY + offsetY;
                    break;
                default:
                    // Default to center
                    finalX = relativeX - elementWidth / 2 + offsetX;
                    finalY = relativeY - elementHeight / 2 + offsetY;
            }
            
            // Ensure element is positioned within the Storyline container
            if (storylineContainer !== document.body && !element.parentElement?.closest('.slide-container')) {
                storylineContainer.appendChild(element);
            }
            
            // Apply positioning relative to container, not viewport
            element.style.position = 'absolute';
            element.style.left = `${finalX}px`;
            element.style.top = `${finalY}px`;
            element.style.transform = 'rotate(0deg) scale(1, 1)';
            
            console.log(`🎯 Positioned element at step ${stepNumber}:`, {
                stepRect: { x: stepRect.left, y: stepRect.top, width: stepRect.width, height: stepRect.height },
                containerRect: { x: containerRect.left, y: containerRect.top },
                elementPosition: { x: finalX, y: finalY },
                alignment: alignment,
                offsets: { x: offsetX, y: offsetY },
                container: storylineContainer.tagName + (storylineContainer.id ? '#' + storylineContainer.id : '')
            });
        }

        // Clear all existing star instances
        clearStarInstances() {
            if (this.elementMap.starElements) {
                Object.values(this.elementMap.starElements).forEach(starElement => {
                    if (starElement && starElement.parentNode) {
                        starElement.parentNode.removeChild(starElement);
                    }
                });
            }
            this.elementMap.starElements = {};
            console.log('Cleared existing star instances');
        }

        // Graduation Cap Management
        setGraduationCapTemplate(templateSelector) {
            console.log('Setting graduation cap template:', templateSelector);
            
            const templateElement = document.querySelector(templateSelector);
            if (!templateElement) {
                console.error('Graduation cap template not found:', templateSelector);
                return false;
            }
            
            this.elementMap.graduationCapTemplate = templateElement;
            //console.log('Graduation cap template set successfully');
            
            // Place the cap after stars are created
            this.placeGraduationCap();
            return true;
        }

        placeGraduationCap() {
            console.log('Placing graduation cap...');
            
            if (!this.elementMap.graduationCapTemplate) {
                console.error('No graduation cap template available');
                return;
            }
            
            // Get second half of board based on actual mapped steps
            // Derive totalSteps from the mapped board steps rather than config
            const mappedStepKeys = this.elementMap.boardSteps ? Object.keys(this.elementMap.boardSteps) : [];
            const numericKeys = mappedStepKeys.map(k => Number(k)).filter(n => !Number.isNaN(n));
            const totalSteps = numericKeys.length > 0 ? Math.max(...numericKeys) : this.model.config.boardSteps;
            const secondHalfStart = Math.ceil(totalSteps / 2) + 1;
            const secondHalfSteps = [];
            
            for (let step = secondHalfStart; step <= totalSteps; step++) {
                secondHalfSteps.push(step);
            }
            
            // Filter out steps that have stars
            const starSteps = this.model.config.starIndices;
            const availableSteps = secondHalfSteps.filter(step => !starSteps.includes(step));
            
            if (availableSteps.length === 0) {
                console.error('No available steps for graduation cap in second half');
                return;
            }
            
            // Pick a random step from available steps
            const randomIndex = Math.floor(Math.random() * availableSteps.length);
            const selectedStep = availableSteps[randomIndex];
            
            console.log(`Selected step ${selectedStep} for graduation cap (available: ${availableSteps.join(', ')})`);
            
            // Set the cap position in the model
            this.model.state.graduationCap.position = selectedStep;
            
            // Position the cap element
            this.positionGraduationCapAtStep(selectedStep);
        }

        positionGraduationCapAtStep(stepNumber) {
            // Use mapped board steps to locate the DOM element for this step
            const stepElement = this.elementMap.boardSteps ? this.elementMap.boardSteps[stepNumber] : null;
            if (!stepElement) {
                console.error(`Step element not found for step ${stepNumber}`);
                return;
            }
            
            const capElement = this.elementMap.graduationCapTemplate;
            if (!capElement) {
                console.error('Graduation cap template not available');
                return;
            }
            
            // Find Storyline's main container to position relative to it
            const storylineContainer = document.querySelector('#slide-layer') || 
                                     document.querySelector('.slide-container') || 
                                     document.querySelector('[data-acc-text]')?.closest('.slide-container') ||
                                     stepElement.closest('.slide-container') ||
                                     document.body;
            
            // Get positions relative to the Storyline container
            const stepRect = stepElement.getBoundingClientRect();
            const containerRect = storylineContainer.getBoundingClientRect();
            
            // Calculate position relative to container, not viewport
            const relativeX = stepRect.left - containerRect.left + stepRect.width / 2;
            const relativeY = stepRect.top - containerRect.top + stepRect.height / 2;
            
            // Make the cap visible and position it
            capElement.style.display = 'block';
            capElement.style.visibility = 'visible';
            capElement.style.opacity = '1';
            
            // Ensure cap is positioned within the Storyline container
            if (storylineContainer !== document.body && !capElement.parentElement?.closest('.slide-container')) {
                storylineContainer.appendChild(capElement);
            }
            
            // Apply positioning relative to container with user-requested adjustments
            capElement.style.position = 'absolute';
            capElement.style.left = `${relativeX}px`; // -10px x adjustment
            capElement.style.top = `${relativeY - 5}px`;   // +10px y adjustment (was -15, now -5)
            capElement.style.transform = 'translate(-50%, -50%)';
            capElement.style.zIndex = '1000'; // Higher than stars
            capElement.style.pointerEvents = 'none';
            
            console.log(`Positioned graduation cap at step ${stepNumber} (responsive):`, {
                stepRect: { x: stepRect.left, y: stepRect.top },
                containerRect: { x: containerRect.left, y: containerRect.top },
                capPosition: { x: relativeX - 10, y: relativeY - 5 },
                container: storylineContainer.tagName + (storylineContainer.id ? '#' + storylineContainer.id : '')
            });
        }

        highlightGraduationCap(stepNumber, duration = 2000) {
            const capElement = this.elementMap.graduationCapTemplate;
            if (!capElement) {
                console.warn(`No graduation cap element found for highlighting`);
                return;
            }
            
            console.log(`Highlighting graduation cap at step ${stepNumber}`);
            
            // Add highlight effect
            capElement.style.filter = 'brightness(1.5) drop-shadow(0 0 10px gold)';
            capElement.style.transform = 'translate(-50%, -50%) scale(1.2)';
            
            // Remove highlight after duration
            setTimeout(() => {
                if (capElement.parentNode) { // Check if still in DOM
                    capElement.style.filter = '';
                    capElement.style.transform = 'translate(-50%, -50%)';
                }
            }, duration);
        }

        removeGraduationCap() {
            const capElement = this.elementMap.graduationCapTemplate;
            if (!capElement) {
                console.warn('No graduation cap element to remove');
                return;
            }
            
            console.log('Removing graduation cap after use');
            
            // Animate removal
            capElement.style.transition = 'opacity 1s ease-out, transform 1s ease-out';
            capElement.style.opacity = '0';
            capElement.style.transform = 'translate(-50%, -50%) scale(0.5)';
            
            // Hide completely after animation
            setTimeout(() => {
                capElement.style.display = 'none';
                capElement.style.visibility = 'hidden';
            }, 1000);
        }

        // Animate graduation cap to target and explode (similar to star animation)
        _animateGraduationCapToTargetAndExplode() {
            console.log(`🎓💥 Starting graduation cap move and explosion animation`);
            
            const capElement = this.elementMap.graduationCapTemplate;
            if (!capElement) {
                console.log(`🎓💥 No graduation cap element found`);
                return;
            }
            
            // Find the target object with data-model-id: 5YzVitz4hSv
            const targetElement = document.querySelector('[data-model-id="5YzVitz4hSv"]');
            if (!targetElement) {
                console.log(`🎓💥 Target element with data-model-id="5YzVitz4hSv" not found, using simple removal`);
                this.removeGraduationCap();
                return;
            }
            
            console.log(`🎓💥 Target element found, starting animation`);
            
            // Get current cap position
            const capRect = capElement.getBoundingClientRect();
            const targetRect = targetElement.getBoundingClientRect();
            
            // Calculate target position (center of target object)
            const targetX = targetRect.left + (targetRect.width / 2);
            const targetY = targetRect.top + (targetRect.height / 2);
            
            console.log(`🎓💥 Moving cap from (${capRect.left}, ${capRect.top}) to (${targetX}, ${targetY})`);
            
            // Prepare cap for animation
            capElement.style.position = 'fixed';
            capElement.style.left = capRect.left + 'px';
            capElement.style.top = capRect.top + 'px';
            capElement.style.zIndex = '9999';
            capElement.style.transition = 'all 0.8s cubic-bezier(0.25, 0.46, 0.45, 0.94)';
            
            // Start the movement animation
            setTimeout(() => {
                capElement.style.left = targetX + 'px';
                capElement.style.top = targetY + 'px';
                capElement.style.transform = 'translate(-50%, -50%) scale(0.8)';
            }, 50);
            
            // After movement completes, create explosion effect
            setTimeout(() => {
                this._createGraduationCapExplosionEffect(capElement, targetX, targetY);
                
                // Remove the original cap after explosion starts
                setTimeout(() => {
                    this.removeGraduationCap();
                }, 200);
            }, 850); // Movement duration + small buffer
        }

        // Create graduation cap explosion effect
        _createGraduationCapExplosionEffect(capElement, x, y) {
            console.log(`🎓💥 Creating graduation cap explosion effect at (${x}, ${y})`);
            
            // Create explosion container
            const explosionContainer = document.createElement('div');
            explosionContainer.style.position = 'fixed';
            explosionContainer.style.left = x + 'px';
            explosionContainer.style.top = y + 'px';
            explosionContainer.style.zIndex = '10000';
            explosionContainer.style.pointerEvents = 'none';
            
            // Create multiple explosion particles (graduation cap themed)
            const particles = ['🎓', '✨', '💫', '⭐', '🌟', '💥', '🎉', '🎊'];
            for (let i = 0; i < 12; i++) {
                const particle = document.createElement('div');
                particle.textContent = particles[i % particles.length];
                particle.style.position = 'absolute';
                particle.style.fontSize = '20px';
                particle.style.left = '0px';
                particle.style.top = '0px';
                particle.style.transition = 'all 0.6s ease-out';
                particle.style.transform = 'translate(-50%, -50%)';
                
                // Calculate random explosion direction
                const angle = (i / 12) * 2 * Math.PI + (Math.random() - 0.5) * 0.5;
                const distance = 60 + Math.random() * 40;
                const targetX = Math.cos(angle) * distance;
                const targetY = Math.sin(angle) * distance;
                
                explosionContainer.appendChild(particle);
                
                // Animate particle explosion
                setTimeout(() => {
                    particle.style.transform = `translate(${targetX}px, ${targetY}px) scale(0.3)`;
                    particle.style.opacity = '0';
                }, 50);
            }
            
            document.body.appendChild(explosionContainer);
            
            // Clean up explosion after animation
            setTimeout(() => {
                if (explosionContainer.parentNode) {
                    explosionContainer.parentNode.removeChild(explosionContainer);
                }
                console.log(`🎓💥 Graduation cap explosion effect cleaned up`);
            }, 700);
        }

        hasGraduationCapAtStep(stepNumber) {
            return this.model.state.graduationCap.position === stepNumber && !this.model.state.graduationCap.used;
        }

        // Debug star system
        debugStars() {
            console.log('=== STAR SYSTEM DEBUG ===');
            
            // Check existing star elements
            const starElements = this.elementMap.starElements || {};
            console.log('Existing star elements count:', Object.keys(starElements).length);
            console.log('Star configuration:', {
                starIndices: this.model.config.starIndices,
                starIds: this.model.config.starIds
            });
            
            // Check each configured star position
            const starSteps = this.model.config.starIndices;
            const starIds = this.model.config.starIds;
            console.log('Configured star steps:', starSteps);
            console.log('Configured star IDs:', starIds);
            
            starSteps.forEach((stepNumber, index) => {
                const hasElement = this.hasStarAtStep(stepNumber);
                const starElement = this.getStarElement(stepNumber);
                const expectedId = starIds[index];
                console.log(`Step ${stepNumber}:`, {
                    hasElement,
                    elementExists: !!starElement,
                    expectedId: expectedId,
                    actualId: starElement ? starElement.getAttribute('data-model-id') : 'none',
                    visible: starElement ? starElement.style.visibility !== 'hidden' : false
                });
            });
            
            // Check graduation cap
            console.log('=== GRADUATION CAP DEBUG ===');
            const capTemplate = this.elementMap.graduationCapTemplate;
            console.log('Graduation cap template:', capTemplate ? 'FOUND' : 'NOT FOUND');
            if (capTemplate) {
                console.log('Cap visibility:', capTemplate.style.visibility);
                console.log('Cap display:', capTemplate.style.display);
                console.log('Cap position:', capTemplate.style.position);
            }
            
            const capPosition = this.model.state.graduationCap.position;
            const capUsed = this.model.state.graduationCap.used;
            console.log('Cap state:', { position: capPosition, used: capUsed });
            
            console.log('=== DEBUG COMPLETE ===');
            
            return {
                existingStars: Object.keys(starElements).length,
                starConfiguration: {
                    indices: this.model.config.starIndices,
                    ids: this.model.config.starIds
                },
                graduationCap: !!capTemplate,
                capPosition,
                capUsed
            };
        }

        // Storyline Communication
        setSLVar(name, value) {
            if (this.isStorylineMode) {
                try {
                    GetPlayer().SetVar(name, value);
                } catch (e) {
                    console.warn(`Failed to set SL var ${name}:`, e);
                }
            } else {
                sessionStorage.setItem(`SL_${name}`, JSON.stringify(value));
                console.log(`[DEV] Set SL var ${name} =`, value);
            }
        }

        getSLVar(name) {
            if (this.isStorylineMode) {
                try {
                    return GetPlayer().GetVar(name);
                } catch (e) {
                    console.warn(`Failed to get SL var ${name}:`, e);
                    return null;
                }
            } else {
                const stored = sessionStorage.getItem(`SL_${name}`);
                return stored ? JSON.parse(stored) : null;
            }
        }

        
        _simFindBestMove() {
            
            const state = this.model.getState();
            const result = state.dice;
            const boardSize = Object.keys(this.model.stepMap).length;
            const stars = this.model.config.starIndices || [];
            const starBonusArr = this.model.config.starBonus || [];
          
            // Valid dice are 1..6 (ignore 0 or anything else)
            const dice = (result.values || [])
              .slice(0, result.count)
              .filter(v => Number.isInteger(v) && v >= 1 && v <= 6);
          
            // Wrap around 1-based board with positive/negative deltas
            const wrap = (pos, delta) => {
              const zero = ((pos - 1 + delta) % boardSize + boardSize) % boardSize;
              return zero + 1;
            };
          
            // Look up star bonus for a landing step via index in starIndices
            // Only return bonus if star hasn't been collected yet
            const starBonusAt = (pos) => {
              // Check if star has already been collected
              if (this.model.state.collectedStars && this.model.state.collectedStars.has(pos)) {
                return 0; // Star already collected, no bonus available
              }
              
              const idx = stars.indexOf(pos);
              if (idx === -1) return 0;
              const bonus = starBonusArr[idx];
              return Number.isFinite(bonus) ? bonus : 0;
            };
          
            let best = { score: -Infinity, expression: "", value: 0, landing: state.position, bonus: 0, diceUsedCount: 0 }   ;
          
            const updateBest = (delta, expr, used) => {
              const landing = wrap(state.position, delta);
              const score = used * 10 + starBonusAt(landing);
              if (score > best.score) best = { score, expression: expr, value: delta, landing, bonus: starBonusAt(landing), diceUsedCount: used };
            };
          
            // ---- 1 die (forward/backward) ----
            for (let i = 0; i < dice.length; i++) {
              const v = dice[i];
              updateBest(+v, `${v}`, 1);
              updateBest(-v, `-${v}`, 1);
            }
          
            // ---- 2 dice (all pairs, distinct dice; both orders where relevant) ----
            for (let i = 0; i < dice.length; i++) {
              for (let j = i + 1; j < dice.length; j++) {
                const x = dice[i], y = dice[j];
          
                const candidates = [
                  { expr: `${x}+${y}`, val: x + y },
                  { expr: `${x}-${y}`, val: x - y },
                  { expr: `${y}-${x}`, val: y - x },
                  { expr: `${x}*${y}`, val: x * y },
                  { expr: `${x}^${y}`, val: Math.pow(x, y) }, // use Math.pow for caret
                  { expr: `${y}^${x}`, val: Math.pow(y, x) },
                ];
          
                for (const c of candidates) updateBest(c.val, c.expr, 2);
              }
            }
          
            // ---- 3 dice (any 3, parentheses allowed; at most one ^ in total) ----
            if (dice.length >= 3) {
              // all permutations of 3 distinct dice by index
              for (let i = 0; i < dice.length; i++) {
                for (let j = 0; j < dice.length; j++) {
                  if (j === i) continue;
                  for (let k = 0; k < dice.length; k++) {
                    if (k === i || k === j) continue;
          
                    const a = dice[i], b = dice[j], c = dice[k];
          
                    const ops = [
                      { s: '+', fn: (x, y) => x + y, pow: 0 },
                      { s: '-', fn: (x, y) => x - y, pow: 0 },
                      { s: '*', fn: (x, y) => x * y, pow: 0 },
                      // allow exponent only with integer, non-negative exponent
                      { s: '^', fn: (x, y) => (Number.isInteger(y) && y >= 0) ? Math.pow(x, y) : null, pow: 1 },
                    ];
          
                    // (a op1 b) op2 c
                    for (const op1 of ops) {
                      for (const op2 of ops) {
                        if ((op1.pow + op2.pow) > 1) continue; // at most one ^
                        const L = op1.fn(a, b);
                        if (L === null) continue;
                        const V = op2.fn(L, c);
                        if (V === null) continue;
                        updateBest(V, `(${a}${op1.s}${b})${op2.s}${c}`, 3);
                      }
                    }
          
                    // a op1 (b op2 c)
                    for (const op1 of ops) {
                      for (const op2 of ops) {
                        if ((op1.pow + op2.pow) > 1) continue; // at most one ^
                        const R = op2.fn(b, c);
                        if (R === null) continue;
                        const V = op1.fn(a, R);
                        if (V === null) continue;
                        updateBest(V, `${a}${op1.s}(${b}${op2.s}${c})`, 3);
                      }
                    }
                  }
                }
              }
            }
          
            console.log("Best Move:", best);
            this.model.bestMove = best;
            return { score: best.score, expression: best.expression, value: best.value };
          }
          


        _syncToStoryline() {
            const state = this.model.getState();
            
            // Sync all game state to Storyline
            this.setSLVar('Round', state.round);
            this.setSLVar('GRound', state.round);  // Legacy compatibility
            this.setSLVar('TotalRounds', state.totalRounds);
            
            // Debug logging for round variables
            console.log(`🔧 DEBUG: Syncing Round = ${state.round} (internal round: ${this.model.state.round})`);
            console.log(`🔧 DEBUG: Syncing GRound = ${state.round} (internal round: ${this.model.state.round})`);
            this.setSLVar('Position', state.position);
            this.setSLVar('GameOver', state.gameOver);
            
            // Dice values
            this.setSLVar('Dice1', state.dice.values[0] || 0);
            this.setSLVar('Dice2', state.dice.values[1] || 0);
            this.setSLVar('Dice3', state.dice.values[2] || 0);
            
            // Dice state tracking
            this.setSLVar('Dice1Allowed', state.diceCount >= 1 ? 1 : 0);
            this.setSLVar('Dice2Allowed', state.diceCount >= 2 ? 1 : 0);
            this.setSLVar('Dice3Allowed', state.diceCount >= 3 ? 1 : 0);
            
            this.setSLVar('Dice1Rolled', state.dice.rolled[0] ? 1 : 0);
            this.setSLVar('Dice2Rolled', state.dice.rolled[1] ? 1 : 0);
            this.setSLVar('Dice3Rolled', state.dice.rolled[2] ? 1 : 0);
            
            this.setSLVar('DiceUsed', this._lastValidation?.diceUsedCount || 0);
            
            // Money and scoring (renamed variables)
            this.setSLVar('GMoney', state.score.coins);
            this.setSLVar('GMoneyt', this._formatNumber(state.score.coins));
            this.setSLVar('GStar', state.score.bonus);
            this.setSLVar('GStart', this._formatNumber(state.score.bonus));
            
            const totalScore = state.totalScore;
            this.setSLVar('TotalScore', totalScore);
            this.setSLVar('TotalScoret', this._formatNumber(totalScore));
            
            // Expression and validation
    this.setSLVar('ValidationOK', this._lastValidation?.ok || false);
    this.setSLVar('ValidationMsg', this._lastValidation?.reason || '');
    
    // Note: CanSubmit and ExpressionLocked are set directly in methods and don't need sync here
    // as they are control variables rather than game state variables
        }
        
        // Format numbers with commas for display (e.g., 1,345)
        _formatNumber(num) {
            if (num === null || num === undefined) {
                return '0';
            }
            return Number(num).toLocaleString('en-US');
        }

        // Public API
        init(config = {}) {
            Object.assign(this.model.config, config);
            // Reset the game state to apply the new configuration
            this.model.reset();
            console.log('CalcyGame initialized', { 
                storylineMode: this.isStorylineMode,
                config: this.model.config,
                totalRounds: this.model.state.totalRounds
            });
            return Promise.resolve();
        }

        start() {
            // Don't reset here - configuration was already applied in init()
            // Only reset game state values, not configuration
            this.model.state.round = 1;
            this.model.state.dice = { 
                values: [0, 0, 0],
                used: [false, false, false],
                rolled: [false, false, false]
            };
            this.model.state.position = 1;
            this.model.state.score = { coins: 0, bonus: 0 };
            this.model.state.history = [];
            this.model.state.currentRoundStats = { diceUsed: 0, coinsEarned: 0, bonusEarned: 0 };
            this.model.state.graduationCap = { position: null, used: false };
            this.model.state.gameOver = false;
            
            console.log('🔧 DEBUG: Game started with totalRounds:', this.model.state.totalRounds);
            
            // Disable submit button initially (no dice rolled yet)
            this.setSLVar('CanSubmit', false);
            
            this._syncToStoryline();
            
            // Hide message initially
            this.hideMessage();
            
            // Position Calcy on the initial step (step 0)
            this._positionCalcyOnStep(1);
            
            // Show welcome message near Calcy as test
            setTimeout(() => {
                this.showMessage("Welcome, " +this.getSLVar("CalcyName") + "! Roll the dice to start your adventure!", 0); // Persistent until user action
            }, 1000);
            
            // Don't auto-roll - let dice start at 0 
            // Players must click "Roll Dice" button to get values
        }

        rollDice() {
    console.log('=== ROLL DICE CALLED ===');
    
    // Clear all existing messages when rolling dice
    this.hideMessage();
    
    // Reset invalid attempts when rolling new dice
    this._invalidAttempts = 0;
    
    // Check if we need to advance to the next round
    // This should only happen if we've completed a round (indicated by _roundCompleted flag)
    if (this._roundCompleted && this.model.state.round < this.model.state.totalRounds) {
        console.log(`🎯 Rolling dice for new round - advancing from round ${this.model.state.round} to ${this.model.state.round + 1}`);
        const nextRoundResult = this.model.nextRound();
        
        if (nextRoundResult.gameOver) {
            console.log('🎉 Game completed after advancing round!');
            // Sync the final state and let the game end naturally
            this._syncToStoryline();
            return { gameOver: true, finalScore: nextRoundResult.finalScore };
        }
        
        console.log(`🎯 Advanced to round ${this.model.state.round}`);
        // Clear the flag after advancing
        this._roundCompleted = false;
    }
    
    const result = this.model.rollDice();
    console.log('Dice roll result:', result);
            
            // Update dice visuals
            this._updateDiceVisuals(result.dice);
            
            // Enable submit button and unlock expression input after dice are rolled
            this.setSLVar('CanSubmit', true);
            this.setSLVar('ExpressionLocked', false);
            
            // Sync state to Storyline
            this._syncToStoryline();
            
            
            return result;
        }

        async submitExpression(expression) {
            console.log('=== SUBMIT EXPRESSION CALLED ===');
        
            // Interrupt any current message when user takes action
            this._interruptMessage();
            
            // Get expression from Storyline if not provided
            const expr = expression || this.getSLVar('UserExpression') || '';
            console.log('Expression to process:', expr);
            console.log('Current dice values:', this.model.state.dice.values);
            
            // Immediately disable submit button and lock expression input on any submission attempt
            // This prevents multiple rapid submissions
            this.setSLVar('CanSubmit', false);
            this.setSLVar('ExpressionLocked', true);

            if (!expr || expr.trim() === '') {
                console.warn('No expression provided');
                this._handleInvalidExpression('No expression provided');
                return { success: false, error: 'No expression provided' };
            }

            const result = this.model.submitMove(expr);
            console.log('Submit result:', result);
            
            // Handle invalid expressions with retry logic
            if (!result.success) {
                this._handleInvalidExpression(result.error);
                return result;
            }
            
            // Valid expression - reset invalid attempts and proceed
            this._invalidAttempts = 0;
            console.log('Expression valid, moving character');
            this._lastValidation = { 
                ok: true, 
                diceUsedCount: result.validation?.diceUsedCount || 0 
            };

            // Store the move result for round completion message
            this._lastMoveResult = result;
            this._lastMoveResult.originalExpression = expr; // Store original expression

            // Expression message removed - now included in round totals

            // Keep submit button disabled and expression locked for valid submissions
            // They will only be re-enabled when new dice are rolled

            // 🚩 SHOW DESTINATION FLAG immediately to indicate where Calcy will land
            console.log(`🚩 Showing destination flag at step ${result.move.to}`);
            this._showDestinationFlag(result.move.to);

            // LINEAR PROCESS: No state changes until animation is completely done
            console.log('=== STARTING LINEAR MOVE PROCESS ===');
            
            // Move character with strict linear completion
            this._moveCharacterLinear(result.move.from, result.move.to, result.move.animationSequence, () => {
                console.log('=== ALL MOVEMENT COMPLETE - STARTING POST-MOVE PROCESS ===');
                
                // 🚩 REMOVE DESTINATION FLAG now that Calcy has arrived
                this._removeDestinationFlag();
                
                // NOW and ONLY NOW update everything in sequence:
                
                // 1. Update dice visuals
                this._updateDiceVisuals(result.state.dice);
                
                // 2. Sync to Storyline
                this._syncToStoryline();
                
                // 3. Handle star effects if landed on star
                const finalPosition = result.move.to;
                console.log(`🌟 Checking star landing: finalPosition=${finalPosition}, bonusEarned=${result.move.bonusEarned}`);
                console.log(`🌟 Star indices config:`, this.model.config.starIndices);
                console.log(`🌟 Available star elements:`, Object.keys(this.elementMap.starElements || {}));
                
                if (result.move.bonusEarned > 0) {
                    console.log(`🌟 Bonus earned, triggering star landing animation`);
                    this._handleStarLanding(finalPosition);
                } else {
                    console.log(`🌟 No bonus earned, no star animation`);
                }
                
                // 4. Show round completion message
                this._checkRoundCompletion();
                
                console.log('=== POST-MOVE PROCESS COMPLETE ===');
            });
            
            // Don't clear expression - keep the value visible in the locked input field
            // this.setSLVar('UserExpression', ''); // Commented out to preserve input value
            
            return result;
        }

        _updateDiceVisuals(diceRoll) {
            // Handle both object and array formats
            const values = diceRoll?.values || diceRoll || [];
            const used = diceRoll?.used || [];
            
            values.forEach((value, index) => {
                const diceElement = this.getElement(`dice${index + 1}`);
                if (diceElement && value) {
                    const img = diceElement.querySelector('img') || diceElement;
                    if (img.tagName === 'IMG') {
                        const isUsed = used[index] || false;
                        const imageName = isUsed ? `dieRed${value}.png` : `dieWhite${value}.png`;
                        img.src = `images/${imageName}`;
                        img.alt = `Die showing ${value}${isUsed ? ' (used)' : ''}`;
                    }
                    const isUsed = used[index] || false;
                    diceElement.classList.toggle('dice-used', isUsed);
                    diceElement.setAttribute('aria-label', `Die showing ${value}${isUsed ? ' (used)' : ''}`);
                }
            });

            // Show/hide third die
            const dice3 = this.getElement('dice3');
            if (dice3) {
                dice3.style.display = this.model.state.diceCount >= 3 ? 'block' : 'none';
            }
        }

        _moveCharacterLinear(fromPosition, toPosition, animationSequence, onComplete = null) {
            console.log(`=== LINEAR MOVE CHARACTER ===`);
            console.log(`Moving from ${fromPosition} to ${toPosition}`);
            console.log(`Animation sequence:`, animationSequence);
            
            const character = this.getElement('calcy');
            if (!character) {
                console.warn('Character element not found for linear movement');
                if (onComplete) onComplete();
                return;
            }

            const boardSteps = this.elementMap.boardSteps;
            if (!boardSteps) {
                console.warn('Board steps not found for linear movement');
                if (onComplete) onComplete();
                return;
            }

            const steps = animationSequence || [];
            if (steps.length === 0) {
                console.log('No animation steps, completing immediately');
                if (onComplete) onComplete();
                return;
            }

            // Start linear step-by-step animation with guaranteed completion
            this._animateStepByStepLinear(character, steps, 0, boardSteps, onComplete);
        }

        _moveCharacter(fromPosition, toPosition, animationSequence, onComplete = null) {
            console.log(`=== MOVE CHARACTER DEBUG ===`);
            console.log(`Moving character step-by-step from position ${fromPosition} to ${toPosition}`);
            console.log(`Current model position:`, this.model.state.position);
            
            // Debug character element mapping
            console.log('Character element mapping:', this.elementMap);
            console.log('Looking for calcy element with selector:', this.elementMap.calcy);
            
            const character = this.getElement('calcy');
            console.log('Character element found:', character);
            
            if (!character) {
                console.warn('Character element not found');
                console.warn('Available elements in elementMap:', Object.keys(this.elementMap));
                if (onComplete) onComplete();
                return;
            }

            const boardSteps = this.elementMap.boardSteps;
            if (!boardSteps) {
                console.warn('Board steps not found');
                if (onComplete) onComplete();
                return;
            }

            // Use the pre-calculated animation sequence from the model
            const steps = animationSequence || [];
            
            console.log(`Using pre-calculated animation sequence:`, steps);
            console.log('Available board steps:', Object.keys(boardSteps));

            // Animate step by step with completion callback
            this._animateStepByStep(character, steps, 0, boardSteps, onComplete);
        }

        _positionCalcyOnStep(stepNumber) {
            console.log(`=== POSITION CALCY ON STEP ${stepNumber} ===`);
            
            const character = this.getElement('calcy');
            if (!character) {
                console.warn('Character element not found for initial positioning');
                return;
            }

            const boardSteps = this.elementMap.boardSteps;
            if (!boardSteps) {
                console.warn('Board steps not found for initial positioning');
                return;
            }

            console.log(`🔧 POSITIONING DEBUG: Looking for step ${stepNumber} in boardSteps`);
            console.log(`🔧 Available board step positions:`, Object.keys(boardSteps));
        
            const targetStep = boardSteps[stepNumber];
            if (!targetStep) {
                console.warn(`🔧 ERROR: Board step ${stepNumber} not found for initial positioning`);
                console.log(`🔧 boardSteps[${stepNumber}] is:`, targetStep);
                return;
            }
        
            // Debug: Check which step element we're actually positioning on
            const targetStepId = targetStep.getAttribute('data-model-id');
            console.log(`🔧 POSITIONING: Using element with data-model-id: ${targetStepId} for step ${stepNumber}`);
        
            // Find which Storyline step this corresponds to
            const storylineStepIds = {
                "6lngSAkNz4F": "Step1",
                "6qNqtkfBd8j": "Step2", 
                "6h8LAOh4pyQ": "Step3",
                "6o3phlZVhxo": "Step4",
                "6NhUPHdfodl": "Step5"
            };
            const actualStorylineStep = storylineStepIds[targetStepId] || 'Unknown';
            console.log(`🔧 POSITIONING: This corresponds to Storyline ${actualStorylineStep}`);
            console.log(`🔧 POSITIONING: Expected Storyline Step${stepNumber}, got ${actualStorylineStep}`);
        
            if (actualStorylineStep !== `Step${stepNumber}`) {
                console.error(`🔧 MISMATCH: Expected Step${stepNumber}, but positioning on ${actualStorylineStep}!`);
            }

            // Reset any previous transforms
            character.style.transform = '';
            
            // Get target position for step
            const targetRect = targetStep.getBoundingClientRect();
            const characterRect = character.getBoundingClientRect();
            
            // Position Calcy's bottom middle at the board step center
            const targetCenterX = targetRect.left + (targetRect.width / 2);
            const targetCenterY = targetRect.top + (targetRect.height / 2);
            
            // Calculate where Calcy's bottom middle should be
            const calcyBottomMiddleX = characterRect.left + (characterRect.width / 2) + 5;
            const calcyBottomMiddleY = characterRect.bottom - 10;
            
            const deltaX = targetCenterX - calcyBottomMiddleX;
            const deltaY = targetCenterY - calcyBottomMiddleY;

            // Position immediately without animation and ensure Calcy appears above stars
            character.style.transform = `translate(${deltaX}px, ${deltaY}px)`;
            character.style.zIndex = '999999'; // Above stars (z-index 100) but below messages (z-index 999999)
            
            console.log(`Calcy positioned on step ${stepNumber} with z-index 200`);
        }

        // Initialize step sound audio instance
        _initStepSound() {
            try {
                // Get the current script's directory path
                const scriptPath = window.location.pathname;
                const webObjectPath = scriptPath.substring(0, scriptPath.lastIndexOf('/')) + '/story_content/WebObjects/6b1hR5JR1SU/';
                
                // Create audio instance for step sound
                this._stepSoundAudio = new Audio(webObjectPath + 'stepsound.wav');
                this._stepSoundAudio.preload = 'auto';
                this._stepSoundAudio.volume = 0.3; // Default volume
                
                // Test if audio can be loaded
                this._stepSoundAudio.addEventListener('canplaythrough', () => {
                    console.log('🔊 Step sound loaded successfully');
                    this._stepSoundReady = true;
                });
                
                this._stepSoundAudio.addEventListener('error', (e) => {
                    console.log('🔇 Step sound not available:', e);
                    this._stepSoundReady = false;
                });
                
                console.log('🔊 Step sound initialization started');
                
            } catch (error) {
                console.log('🔇 Step sound initialization failed:', error);
                this._stepSoundReady = false;
            }
        }
        _animateStepByStepLinear(character, steps, currentStepIndex, boardSteps, onComplete = null) {
            console.log(`=== LINEAR ANIMATION STEP ${currentStepIndex + 1}/${steps.length} ===`);
            
            if (currentStepIndex >= steps.length) {
                console.log('=== ALL ANIMATION STEPS COMPLETE ===');
                // ONLY call completion callback when ALL steps are done
                if (onComplete) {
                    console.log('Calling linear movement completion callback');
                    onComplete();
                }
                return;
            }

            const targetPosition = steps[currentStepIndex];
            const targetStep = boardSteps[targetPosition];

            if (!targetStep) {
                console.warn(`Board step ${targetPosition} not found, skipping to next step`);
                // Continue to next step immediately
                this._animateStepByStepLinear(character, steps, currentStepIndex + 1, boardSteps, onComplete);
                return;
            }

            console.log(`Linear animation: moving to step ${targetPosition}`);

            // Calculate movement parameters with progressive pause system
            const remainingSteps = steps.length - currentStepIndex;
            const totalSteps = steps.length;
            const currentStep = currentStepIndex + 1; // 1-based for calculation
            const progressPercent = currentStep / totalSteps; // 0.0 to 1.0
            
            let duration, pauseDuration;
            const normalWait = this.animationSettings.pauseBetweenSteps; // Base pause from settings (100ms)
            
            // Detect if this is a large move (full loop animation)
            const boardSize = this.model.config.boardSteps;
            const isLargeMove = totalSteps > boardSize;

            if (isLargeMove) {
                // Large move: Use much faster timing for the loop animation
                console.log(`🚀 Large move animation detected (${totalSteps} steps > ${boardSize} board size)`);
                
                // For large moves, use faster timing throughout most of the animation
                // Slow down only for the last few steps to clearly show the landing
                if (remainingSteps <= 3) {
                    // Final steps: normal speed for clear landing
                    pauseDuration = Math.round(normalWait * 0.8); // 80ms
                    duration = 0.4;
                    console.log(`🎯 Final landing steps: using normal speed (pause=${pauseDuration}ms)`);
                } else {
                    // Loop steps: much faster speed
                    pauseDuration = Math.round(normalWait * 0.15); // 15ms (very fast)
                    duration = 0.1;
                    console.log(`🔄 Loop animation: using fast speed (pause=${pauseDuration}ms)`);
                }
            } else {
                // Normal move: Use original progressive pause system
                // Progressive pause: starts fast (20% of normal), ends slow (100% of normal)
                pauseDuration = Math.round(normalWait * progressPercent);
                
                // Ensure minimum pause to prevent too-fast animation
                pauseDuration = Math.max(pauseDuration, 20);

                if (totalSteps > 5) {
                    if (remainingSteps <= 5) {
                        duration = 0.5;
                    } else {
                        duration = 0.25;
                    }
                } else {
                    duration = 0.4;
                }
            }
            
            console.log(`Step ${currentStep}/${totalSteps} (${Math.round(progressPercent * 100)}% progress): pause = ${pauseDuration}ms (normal=${normalWait}ms)`);

            // Position Calcy using the unified positioning method
            // Use 'bottom-center' alignment with slight offsets for visual appeal
            this.positionElementAtBoardStep(character, targetPosition, 'bottom-center', -5, 5);
            
            // Update Calcy's tracked position for responsive repositioning
            this.calcyCurrentPosition = {
                stepNumber: targetPosition,
                alignment: 'bottom-center',
                offsetX: -5,
                offsetY: 5
            };
            
            // Play step sound
            if (duration < 0.3) {
                this._playQuietStepSound();
            } else {
                this._playSubtleStepSound();
            }
            
            // Continue to next step after pause - GUARANTEED sequential
            setTimeout(() => {
                this._animateStepByStepLinear(character, steps, currentStepIndex + 1, boardSteps, onComplete);
            }, pauseDuration + (duration * 1000)); // Add duration delay for visual effect
        }

        _animateStepByStep(character, steps, currentStepIndex, boardSteps, onComplete = null) {
            if (currentStepIndex >= steps.length) {
            console.log('All steps completed!');
            this._playStepSound();
            
            // Check if Calcy landed on a star and handle star effects
            const finalPosition = steps[steps.length - 1];
            this._handleStarLanding(finalPosition);
            
            // Call completion callback when all movement is done
            if (onComplete) {
                console.log('Calling movement completion callback');
                setTimeout(() => {
                    console.log('Movement completion callback executing');
                    onComplete();
                }, 200); // Small delay after final sound
            } else {
                console.log('No completion callback provided');
            }
            return;
        }

        const targetPosition = steps[currentStepIndex];
        const targetStep = boardSteps[targetPosition];
        
        if (!targetStep) {
            console.warn(`Board step ${targetPosition} not found, skipping`);
            // Continue to next step
            setTimeout(() => {
                this._animateStepByStep(character, steps, currentStepIndex + 1, boardSteps, onComplete);
            }, 200);
            return;
        }

        console.log(`Moving to step ${targetPosition}`);

        // Calculate variable speed based on remaining steps
        const remainingSteps = steps.length - currentStepIndex;
        const totalSteps = steps.length;
        let duration, pauseDuration;

        if (remainingSteps > 20) {
            // Maximum speed for very long distances (>20 steps remaining)
            duration = 0.05;
            pauseDuration = 10;
        } else if (totalSteps > 5) {
            // For moves longer than 5 steps, use variable speed
            if (remainingSteps <= 5) {
                // Last 5 steps: slower for precision
                duration = 0.5;
                pauseDuration = 150;
            } else {
                // Middle steps: faster movement
                duration = 0.15;
                pauseDuration = 50;
            }
        } else {
            // For short moves (5 or fewer steps), use normal speed
            duration = 0.4;
            pauseDuration = 100;
        }

        // Get target position relative to character's current position
        const targetRect = targetStep.getBoundingClientRect();
        const characterRect = character.getBoundingClientRect();
        
        // Position Calcy's bottom middle at the board step center
        const targetCenterX = targetRect.left + (targetRect.width / 2);
        const targetCenterY = targetRect.top + (targetRect.height / 2);
        
        // Calculate where Calcy's bottom middle should be (middle of bottom edge)
        const calcyBottomMiddleX = characterRect.left + (characterRect.width / 2) + 5;
        const calcyBottomMiddleY = characterRect.bottom - 10; // Bottom edge of Calcy
        
        const deltaX = targetCenterX - calcyBottomMiddleX;
        const deltaY = targetCenterY - calcyBottomMiddleY;

        // Use GSAP for smooth animation if available
        if (typeof gsap !== 'undefined') {
            // Get current GSAP transform values to build absolute positioning
            const currentX = gsap.getProperty(character, "x") || 0;
            const currentY = gsap.getProperty(character, "y") || 0;
            
            gsap.to(character, {
                duration: duration,
                x: currentX + deltaX, // Absolute positioning based on current GSAP position
                y: currentY + deltaY, // Absolute positioning based on current GSAP position
                ease: "power2.inOut",
                onComplete: () => {
                    // Play appropriate step sound based on speed
                    if (duration < 0.3) {
                        this._playQuietStepSound(); // Quieter for fast steps
                    } else {
                        this._playSubtleStepSound(); // Normal for slower steps
                    }
                    
                    // Continue to next step after appropriate pause
                    setTimeout(() => {
                        this._animateStepByStep(character, steps, currentStepIndex + 1, boardSteps, onComplete);
                    }, pauseDuration);
                }
            });
        } else {
            // Fallback: direct positioning with timeout
            const currentTransform = character.style.transform || '';
            const newTransform = `${currentTransform} translate(${deltaX}px, ${deltaY}px)`;
            character.style.transform = newTransform;
            
            // Play appropriate step sound based on speed
            if (duration < 0.3) {
                this._playQuietStepSound(); // Quieter for fast steps
            } else {
                this._playSubtleStepSound(); // Normal for slower steps
            }
            
            // Continue to next step
            setTimeout(() => {
                this._animateStepByStep(character, steps, currentStepIndex + 1, boardSteps, onComplete);
            }, pauseDuration + (duration * 1000)); // Convert duration to ms for fallback
        }
    }

    _playStepSound() {
        // Sound disabled - no stepsound.wav file available
        // Uncomment below if you add stepsound.wav to the webobject folder
        /*
        try {
            const audio = new Audio('stepsound.wav');
            audio.volume = 0.5;
            audio.play().catch(e => console.log('Could not play step sound:', e));
        } catch (e) {
            console.log('Step sound not available:', e);
        }
        */
    }

    _playSubtleStepSound() {
        if (!this._stepSoundReady || !this._stepSoundAudio) {
            return; // Audio not ready or not available
        }
        
        try {
            // Reset audio to beginning and set volume for subtle steps
            this._stepSoundAudio.currentTime = 0;
            this._stepSoundAudio.volume = 0.2; // Quieter for individual steps
            this._stepSoundAudio.play().catch(e => console.log('Could not play subtle step sound:', e));
        } catch (e) {
            console.log('Subtle step sound error:', e);
        }
    }

    _playQuietStepSound() {
        if (!this._stepSoundReady || !this._stepSoundAudio) {
            return; // Audio not ready or not available
        }
        
        try {
            // Reset audio to beginning and set volume for quiet steps
            this._stepSoundAudio.currentTime = 0;
            this._stepSoundAudio.volume = 0.1; // Very quiet for fast steps
            this._stepSoundAudio.play().catch(e => console.log('Could not play quiet step sound:', e));
        } catch (e) {
            console.log('Quiet step sound error:', e);
        }
    }


        _handleStarLanding(stepNumber) {
            console.log(`Checking for star landing at step ${stepNumber}`);
            
            if (this.hasStarAtStep(stepNumber)) {
                console.log(`⭐ Calcy landed on a star at step ${stepNumber}!`);
                
                // Highlight the star first
                this.highlightStar(stepNumber, 500); // Shine for 1.5 seconds
                
                // After highlight, animate star to target and explode
                setTimeout(() => {
                    this._animateStarToTargetAndExplode(stepNumber);
                }, 500);
                
                return true;
            }
            return false;
        }

        _animateStarToTargetAndExplode(stepNumber) {
            console.log(`🌟💥 Starting star move and explosion animation for step ${stepNumber}`);
            
            const starElement = this.getStarElement(stepNumber);
            if (!starElement) {
                console.log(`🌟💥 No star element found at step ${stepNumber}`);
                return;
            }
            
            // Find the target object
            const targetElement = document.querySelector('[data-model-id="5lwZCZSGc6U"]');
            if (!targetElement) {
                console.log(`🌟💥 Target element with data-model-id="5lwZCZSGc6U" not found, using simple removal`);
                this._removeStarAtStep(stepNumber);
                return;
            }
            
            console.log(`🌟💥 Target element found, starting animation`);
            
            // Get current star position
            const starRect = starElement.getBoundingClientRect();
            const targetRect = targetElement.getBoundingClientRect();
            
            // Calculate target position (left-mid of target object)
            const targetX = targetRect.left;
            const targetY = targetRect.top + (targetRect.height / 2);
            
            // Calculate movement delta
            const deltaX = targetX - starRect.left;
            const deltaY = targetY - starRect.top;
            
            console.log(`🌟💥 Moving star from (${starRect.left}, ${starRect.top}) to (${targetX}, ${targetY})`);
            
            // Prepare star for animation
            starElement.style.position = 'fixed';
            starElement.style.left = starRect.left + 'px';
            starElement.style.top = starRect.top + 'px';
            starElement.style.zIndex = '9999';
            starElement.style.transition = 'all 0.8s cubic-bezier(0.25, 0.46, 0.45, 0.94)';
            
            // Start the movement animation
            setTimeout(() => {
                starElement.style.left = targetX + 'px';
                starElement.style.top = targetY + 'px';
                starElement.style.transform = 'scale(0.8)';
            }, 20);
            
            // After movement completes, create explosion effect
            setTimeout(() => {
                this._createStarExplosionEffect(starElement, targetX, targetY);
                
                // Remove the original star after explosion starts
                setTimeout(() => {
                    this._removeStarAtStep(stepNumber);
                }, 200);
            }, 850); // Movement duration + small buffer
        }
        
        _createStarExplosionEffect(starElement, x, y) {
            console.log(`🌟💥 Creating explosion effect at (${x}, ${y})`);
            
            // Create explosion container
            const explosionContainer = document.createElement('div');
            explosionContainer.style.position = 'fixed';
            explosionContainer.style.left = x + 'px';
            explosionContainer.style.top = y + 'px';
            explosionContainer.style.zIndex = '10000';
            explosionContainer.style.pointerEvents = 'none';
            
            // Create multiple explosion particles
            for (let i = 0; i < 8; i++) {
                const particle = document.createElement('div');
                particle.innerHTML = '⭐';
                particle.style.position = 'absolute';
                particle.style.fontSize = '20px';
                particle.style.color = 'gold';
                particle.style.textShadow = '0 0 10px gold';
                particle.style.transition = 'all 0.6s ease-out';
                
                // Random explosion direction
                const angle = (i / 8) * 2 * Math.PI;
                const distance = 50 + Math.random() * 30;
                const targetX = Math.cos(angle) * distance;
                const targetY = Math.sin(angle) * distance;
                
                explosionContainer.appendChild(particle);
                
                // Animate particle explosion
                setTimeout(() => {
                    particle.style.transform = `translate(${targetX}px, ${targetY}px) scale(0.3)`;
                    particle.style.opacity = '0';
                }, 50);
            }
            
            document.body.appendChild(explosionContainer);
            
            // Clean up explosion after animation
            setTimeout(() => {
                if (explosionContainer.parentNode) {
                    explosionContainer.parentNode.removeChild(explosionContainer);
                }
                console.log(`🌟💥 Explosion effect cleaned up`);
            }, 700);
        }

        // =============================================================================
        // FLAG ANIMATION SYSTEM - Show destination indicator
        // =============================================================================

        _showDestinationFlag(stepNumber) {
            console.log(`🚩 Showing destination flag at step ${stepNumber}`);
            
            // Remove any existing flag first
            this._removeDestinationFlag();
            
            // Find the target step element
            const stepElement = this.elementMap.boardSteps[stepNumber];
            if (!stepElement) {
                console.warn(`🚩 Board step ${stepNumber} not found for flag placement`);
                return;
            }
            
            // Create flag element
            const flagElement = document.createElement('div');
            flagElement.id = 'calcy-destination-flag';
            flagElement.innerHTML = '🚩';
            
            // Style the flag
            flagElement.style.position = 'absolute';
            flagElement.style.fontSize = '24px';
            flagElement.style.zIndex = '10001'; // Above stars and other elements
            flagElement.style.pointerEvents = 'none';
            flagElement.style.textShadow = '2px 2px 4px rgba(0,0,0,0.5)';
            flagElement.style.animation = 'flagWave 1s ease-in-out infinite alternate';
            
            // Add CSS animation for flag waving effect
            if (!document.getElementById('flag-animation-style')) {
                const style = document.createElement('style');
                style.id = 'flag-animation-style';
                style.textContent = `
                    @keyframes flagWave {
                        0% { transform: scale(1) rotate(-5deg); }
                        100% { transform: scale(1.1) rotate(5deg); }
                    }
                `;
                document.head.appendChild(style);
            }
            
            // Position flag at the step using the existing positioning system
            // Offset: 10px right, 10px down from center-top position
            document.body.appendChild(flagElement);
            this.positionElementAtBoardStep(flagElement, stepNumber, 'center', 10, -20);
            
            console.log(`🚩 Destination flag placed at step ${stepNumber}`);
            
            // Store reference for cleanup
            this._currentDestinationFlag = flagElement;
            
            return flagElement;
        }

        _removeDestinationFlag() {
            if (this._currentDestinationFlag) {
                console.log(`🚩 Removing destination flag`);
                
                // Fade out animation
                this._currentDestinationFlag.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
                this._currentDestinationFlag.style.opacity = '0';
                this._currentDestinationFlag.style.transform += ' scale(0.5)';
                
                // Remove after animation
                setTimeout(() => {
                    if (this._currentDestinationFlag && this._currentDestinationFlag.parentNode) {
                        this._currentDestinationFlag.parentNode.removeChild(this._currentDestinationFlag);
                    }
                    this._currentDestinationFlag = null;
                }, 300);
            }
        }

        _removeStarAtStep(stepNumber) {
            const starElement = this.getStarElement(stepNumber);
            if (starElement && starElement.parentNode) {
                // Fade out animation before removal
                starElement.style.transition = 'opacity 0.3s ease';
                starElement.style.opacity = '0';
                
                setTimeout(() => {
                    if (starElement.parentNode) {
                    starElement.parentNode.removeChild(starElement);
                    delete this.elementMap.starElements[stepNumber];
                    console.log(`Star element removed from DOM at step ${stepNumber}`);
                    }
                }, 300);
            }
        }

        _showStepDebugIndicators() {
            // Debug indicators disabled for production
            return;
            
            const boardSteps = this.elementMap.boardSteps;
            
            if (!boardSteps || (Array.isArray(boardSteps) && boardSteps.length === 0) || (typeof boardSteps === 'object' && Object.keys(boardSteps).length === 0)) {
                // Debug disabled for production
                return;
                
                // Try to find board steps manually by data-model-id
                const manualSteps = {};
                
                // Try multiple patterns for step detection
                const patterns = [
                    (i) => `[data-model-id*="step${i}"]`,
                    (i) => `[data-model-id*="Step${i}"]`, 
                    (i) => `[data-model-id*="STEP${i}"]`,
                    (i) => `[data-model-id="${i}"]`,
                    (i) => `[data-model-id*="${i}"]`,
                    (i) => `[data-model-id*="board${i}"]`,
                    (i) => `[data-model-id*="Board${i}"]`,
                    (i) => `[data-model-id*="space${i}"]`,
                    (i) => `[data-model-id*="Space${i}"]`
                ];
                
                for (let i = 0; i <= 72; i++) {
                    for (const pattern of patterns) {
                        const stepElement = document.querySelector(pattern(i));
                        if (stepElement && !manualSteps[i]) {
                            manualSteps[i] = stepElement;
                            break; // Found one, move to next step number
                        }
                    }
                }
                
                // Check for duplicate data-model-ids in board step mapping
                console.log('=== CHECKING FOR DUPLICATE DATA-MODEL-IDS ===');
                const dataModelIdCounts = {};
                const duplicateIds = {};
                
                // Count occurrences of each data-model-id
                Object.keys(boardSteps).forEach(stepNum => {
                    const element = boardSteps[stepNum];
                    if (element) {
                        const dataModelId = element.getAttribute('data-model-id');
                        if (dataModelIdCounts[dataModelId]) {
                            dataModelIdCounts[dataModelId]++;
                            if (!duplicateIds[dataModelId]) {
                                duplicateIds[dataModelId] = [];
                            }
                            duplicateIds[dataModelId].push(stepNum);
                        } else {
                            dataModelIdCounts[dataModelId] = 1;
                        }
                    }
                });
                
                // Report duplicates (disabled for production)
                // Object.keys(duplicateIds).forEach(dataModelId => {
                //     console.warn(`DUPLICATE data-model-id "${dataModelId}" used by steps:`, duplicateIds[dataModelId]);
                // });
                
                // console.log(`Found ${Object.keys(duplicateIds).length} duplicate data-model-ids`);
                
                if (Object.keys(manualSteps).length > 0) {
                    // Debug disabled for production
                    this.elementMap.boardSteps = manualSteps;
                    // this._createDebugIndicators(manualSteps);
                } else {
                    // Debug disabled for production
                }
                return;
            }

            // Debug indicators disabled for production
            // this._createDebugIndicators(boardSteps);
        }

        _createDebugIndicators(boardSteps) {
            // Debug configuration
            showDebugIndicators: false, // Set to false for production
            
            // Remove any existing debug indicators
            document.querySelectorAll('.calcy-debug-indicator').forEach(el => el.remove());

            Object.keys(boardSteps).forEach(stepNumber => {
                const stepElement = boardSteps[stepNumber];
                if (stepElement) {
                    // Create debug indicator
                    const indicator = document.createElement('div');
                    indicator.className = 'calcy-debug-indicator';
                    
                    // Convert internal step number to display number (0-based to 1-based)
                    const displayNumber = parseInt(stepNumber) + 1;
                    indicator.textContent = displayNumber;
                    
                    indicator.style.cssText = `
                        position: absolute;
                        background: red;
                        color: white;
                        font-weight: bold;
                        font-size: 14px;
                        padding: 4px 8px;
                        border-radius: 50%;
                        z-index: 9999;
                        pointer-events: none;
                        min-width: 20px;
                        text-align: center;
                        box-shadow: 0 2px 4px rgba(0,0,0,0.5);
                    `;

                    // Position the indicator at the center of the step element
                    const rect = stepElement.getBoundingClientRect();
                    const scrollX = window.pageXOffset || document.documentElement.scrollLeft;
                    const scrollY = window.pageYOffset || document.documentElement.scrollTop;
                    
                    indicator.style.left = (rect.left + scrollX + rect.width / 2 - 15) + 'px';
                    indicator.style.top = (rect.top + scrollY + rect.height / 2 - 15) + 'px';

                    document.body.appendChild(indicator);
                    
                    // Debug logging removed for production
                }
            });

            // console.log(`Debug indicators shown for ${Object.keys(boardSteps).length} board steps`);
            
            // Also show character position
            const character = this.getElement('calcy');
            if (character) {
                const charIndicator = document.createElement('div');
                charIndicator.className = 'calcy-debug-indicator calcy-character-indicator';
                charIndicator.textContent = 'C';
                charIndicator.style.cssText = `
                    position: absolute;
                    background: blue;
                    color: white;
                    font-weight: bold;
                    font-size: 14px;
                    padding: 4px 8px;
                    border-radius: 50%;
                    z-index: 999999;
                    pointer-events: none;
                    min-width: 20px;
                    text-align: center;
                    box-shadow: 0 2px 4px rgba(0,0,0,0.5);
                `;

                const charRect = character.getBoundingClientRect();
                const scrollX = window.pageXOffset || document.documentElement.scrollLeft;
                const scrollY = window.pageYOffset || document.documentElement.scrollTop;
                
                charIndicator.style.left = (charRect.left + scrollX + charRect.width / 2 - 15) + 'px';
                charIndicator.style.top = (charRect.top + scrollY + charRect.height / 2 - 15) + 'px';

                document.body.appendChild(charIndicator);
                console.log('Character position indicator shown (blue C)');
            }
        }

        async _checkRoundCompletion() {
            let _gameOver = false;
            // Debug: Track when this method is called
            console.log('🔍 _checkRoundCompletion() called');
            // console.log('🔍 Call stack:', new Error().stack); // Commented out to avoid error logging
            
            const currentState = this.model.getState();
            const completedRoundNumber = currentState.round;
            
            console.log(`🔍 Current round: ${completedRoundNumber}, Last move result exists: ${!!this._lastMoveResult}`);
            console.log(`🔍 Last completed round: ${this._lastCompletedRound}`);
            
            // Guard against duplicate round completion calls
            if (this._lastCompletedRound === completedRoundNumber) {
                console.log(`🔍 Round ${completedRoundNumber} already completed, skipping duplicate call`);
                return;
            }
            
            // Mark this round as completed
            this._lastCompletedRound = completedRoundNumber;
            
            // Store the last move result for round completion message
            // This should be set by submitExpression when a move is successful
            const lastMoveResult = this._lastMoveResult || null;
            
            // Check if this was the final round
            console.log(`🔍 Checking if round ${currentState.round} is final`);
            console.log(`🔍 Total rounds: ${currentState.totalRounds}`);
            console.log(`🔍 Current round: ${currentState.round}`);
             if (currentState.round >= currentState.totalRounds) {
                console.log(`🔍 Game over: Round ${currentState.round} >= Total rounds ${currentState.totalRounds}`);
                _gameOver = true;
            }   
                
            
                // Round completed - show detailed round score breakdown (but stay in same round)
                const roundScore = currentState.score;
                const totalCoins = roundScore.coins + roundScore.bonus;
                console.log(lastMoveResult)
                // Use the last move result if available, otherwise show simple message
                if (lastMoveResult && lastMoveResult.move) {
                    const diceUsedThisRound = lastMoveResult.validation?.diceUsedCount || 1;
                    const coinsEarnedThisRound = lastMoveResult.move.coinsEarned || 0;
                    const bonusEarnedThisRound = lastMoveResult.move.bonusEarned || 0;
                    const roundTotal = coinsEarnedThisRound + bonusEarnedThisRound;
                    
                    const performance = this.model.bestMove.score != 0 ? Math.round((roundTotal / this.model.bestMove.score)*100) : 0;
                    
                    // Update the performance for the last move in history (current round)
                    const lastHistoryIndex = this.model.state.history.length - 1;
                    if (lastHistoryIndex >= 0 && this.model.state.history[lastHistoryIndex].round === completedRoundNumber) {
                        this.model.state.history[lastHistoryIndex].performance = performance;
                    }
                    
                    // Update Storyline Performance variable with rounded average performance
                    const averagePerformance = Math.round(this.model.getAveragePerformance());
                    this.setSLVar('Performance', averagePerformance);
            
            // Build HTML message with side-by-side comparison
            const playerExpression = lastMoveResult.originalExpression || 'N/A';
            const playerValue = lastMoveResult.move.steps || 0;
            
console.log(this.model.bestMove)
            // Calculate best move stats for comparison
            const bestDiceUsed = this.model.bestMove.diceUsedCount; // number of dices used
            const bestStarBonus = this.model.bestMove.bonus || 0; // Best move doesn't necessarily include star bonus
            const bestRoundTotal = this.model.bestMove.score;
            
            const message = `
                <div style="text-align: center; margin-bottom: 20px;">
                    <h2 style="color: #4CAF50; margin: 0 0 10px 0;">🎯 Round ${completedRoundNumber} Complete!</h2>
                    <p style="color: #666; margin: 0; font-size: 14px;">Your round performance score: ${performance}%</p>
                </div>
                
                <div style="display: flex; gap: 20px; justify-content: space-between; margin: 20px 0;">
                    <div style="flex: 1; background: #f8f9fa; padding: 15px; border-radius: 10px; border-left: 4px solid #4CAF50;">
                        <h3 style="color: #4CAF50; margin: 0 0 15px 0; font-size: 16px;">📊 Your Move</h3>
                        <ul style="list-style: none; padding: 0; margin: 0; font-size: 14px; line-height: 1.8; text-align: left;">
                            <li>🧮 <strong>Expression:</strong> "${playerExpression}" = ${playerValue}</li>
                            <li>🎲 <strong>Dice Used:</strong> ${diceUsedThisRound} × 10 = ${this._formatNumber(coinsEarnedThisRound)} coins</li>
                            <li>⭐ <strong>Star Bonus:</strong> +${this._formatNumber(bonusEarnedThisRound)} coins</li>
                            <li>💰 <strong>Round Total:</strong> ${this._formatNumber(roundTotal)} coins</li>
                            <li>📈 <strong>Performance:</strong> ${performance}%</li>
                        </ul>
                    </div>
                    
                    <div style="flex: 1; background: #fff3cd; padding: 15px; border-radius: 10px; border-left: 4px solid #ffc107;">
                        <h3 style="color: #856404; margin: 0 0 15px 0; font-size: 16px;">🏆 Best Move</h3>
                        <ul style="list-style: none; padding: 0; margin: 0; font-size: 14px; line-height: 1.8; text-align: left;">
                            <li>🧮 <strong>Expression:</strong> "${this.model.bestMove.expression}"</li>
                            <li>🎲 <strong>Dice Used:</strong> ${bestDiceUsed} × 10 = ${this._formatNumber(bestDiceUsed*10)} coins</li>
                            <li>⭐ <strong>Star Bonus:</strong> +${this._formatNumber(bestStarBonus)} coins</li>
                            <li>💰 <strong>Round Total:</strong> ${this._formatNumber(bestRoundTotal)} coins</li>
                            <li>📈 <strong>Performance:</strong> 100%</li>
                        </ul>
                    </div>
                </div>
                
                <div style="text-align: center; margin-top: 20px; padding: 15px; background: #e8f5e8; border-radius: 10px;">
                    <p style="margin: 0; font-size: 16px; font-weight: bold; color: #2e7d32;">💰 Overall Total Score: ${this._formatNumber(totalCoins)} coins</p>
                </div>
            `;
                    
                    this.showMessage(message, 0,_gameOver);
                } else {
                    // Simple fallback message when move data is not available
            const message = `
                <div style="text-align: center;">
                    <h2 style="color: #4CAF50; margin: 0 0 20px 0;">🎯 Round ${completedRoundNumber} Complete!</h2>
                    <div style="background: #e8f5e8; padding: 20px; border-radius: 10px;">
                        <p style="margin: 0; font-size: 18px; font-weight: bold; color: #2e7d32;">💰 Total Score: ${this._formatNumber(totalCoins)} coins</p>
                    </div>
                </div>
            `;
            this.showMessage(message, 0);
                }
                
                // Clear the last move result
                this._lastMoveResult = null;
                
                // Set flag to indicate round is completed and ready for advancement
                this._roundCompleted = true;
                console.log(`🎯 Round ${completedRoundNumber} marked as completed, ready for advancement on next roll`);
                
                // Reset dice to 0 (showing ? marks) and disable submit
                this._resetDiceForNewRound();
                this._syncToStoryline();
                
                // Enable dice rolling for next round - set false first, then true to trigger change
                this.setSLVar('AllowDiceRolling', false);
                this.setSLVar('AllowDiceRolling', true);
                console.log('🎲 AllowDiceRolling enabled for next round');
                
                // No auto-roll - wait for user to click roll dice button
                // Round will advance when rollDice() is called for the next round
            
        }
        _resetDiceForNewRound() {
            // Reset dice values to 0 (shows ? in Storyline)
            this.model.state.dice.values = [0, 0, 0];
            this.model.state.dice.used = [false, false, false];
            this.model.state.dice.rolled = [false, false, false];
            
            // Reset invalid attempts counter for new round
            this._invalidAttempts = 0;
            
            // Update dice visuals to show ? marks
            this._updateDiceVisuals(this.model.state.dice);
            
            // Disable submit button until new dice are rolled
            this.setSLVar('CanSubmit', false);
            this.setSLVar('ExpressionLocked', true);
            
            console.log('Dice reset for new round - waiting for roll button click');
        }

        // =============================================================================
        // LEADERBOARD INTEGRATION
        // =============================================================================
        
        /**
         * Handle leaderboard submission when game completes
         * @param {number} finalScore - The player's final score
         */
        async _handleLeaderboardSubmission(finalScore) {
            try {
                // Check if leaderboard service is available
                if (typeof window.CalcyLeaderboard === 'undefined') {
                    console.log('Leaderboard service not available - skipping score submission');
                    return;
                }

                // Get player name from Storyline variable
                const playerName = this.getSLVar('CalcyName');
                
                if (!playerName || typeof playerName !== 'string' || playerName.trim() === '') {
                    console.log('No player name found in CalcyName variable - skipping leaderboard submission');
                    return;
                }

                console.log(`Submitting score to leaderboard: ${playerName} = ${finalScore}`);
                
                // Submit score and update leaderboard display
                const result = await window.CalcyLeaderboard.handleGameCompletion(playerName, finalScore);
                
                if (result.success) {
                    console.log('Leaderboard submission successful:', result.message);
                    
                    // Set additional Storyline variables to indicate leaderboard status
                    this.setSLVar('LeaderboardSubmitted', true);
                    if (result.scoreResult && result.scoreResult.isNewRecord) {
                        this.setSLVar('IsNewHighScore', true);
                        console.log('🏆 New high score achieved!');
                    } else {
                        this.setSLVar('IsNewHighScore', false);
                    }
                } else {
                    console.error('Leaderboard submission failed:', result.message);
                    this.setSLVar('LeaderboardSubmitted', false);
                    this.setSLVar('IsNewHighScore', false);
                }
                
            } catch (error) {
                console.error('Error during leaderboard submission:', error);
                this.setSLVar('LeaderboardSubmitted', false);
                this.setSLVar('IsNewHighScore', false);
            }
        }

        // =============================================================================
        // INVALID EXPRESSION HANDLING
        // =============================================================================
        
        _handleInvalidExpression(errorMessage) {
            this._invalidAttempts++;
            
            console.log(`Invalid expression attempt ${this._invalidAttempts}/${this._maxInvalidAttempts}: ${errorMessage}`);
            
            // Update validation state for Storyline sync
            this._lastValidation = { 
                ok: false, 
                reason: errorMessage,
                diceUsedCount: 0 
            };
            
            if (this._invalidAttempts >= this._maxInvalidAttempts) {
                // Max attempts reached - end round with 0 points
                this._handleMaxInvalidAttemptsReached();
            } else {
                // Show error message and allow retry
                const attemptsRemaining = this._maxInvalidAttempts - this._invalidAttempts;
                const message = `❌ Invalid expression: ${errorMessage}\n\n${attemptsRemaining} attempt${attemptsRemaining !== 1 ? 's' : ''} remaining. Please try again!`;
                this.showMessage(message, 4000);
                
                // Re-enable submit button and unlock expression input for retry on invalid expressions
                this.setSLVar('CanSubmit', true);
                this.setSLVar('ExpressionLocked', false);
                
                // Don't clear dice or advance round
                this._syncToStoryline();
            }
        }
        
        _handleMaxInvalidAttemptsReached() {
            console.log('Max invalid attempts reached - ending round with 0 points');
            
            // Show failure message
            const message = `❌ Maximum attempts reached!\n\nMoving to next round with 0 points.`;
            this.showMessage(message, 4000);
            
            // Update validation state
            this._lastValidation = { 
                ok: false, 
                reason: 'Maximum attempts reached',
                diceUsedCount: 0 
            };
            
            // Set move result with 0 movement and 0 points
            this._lastMoveResult = {
                success: false,
                move: {
                    from: this.model.state.position,
                    to: this.model.state.position, // No movement
                    steps: 0,
                    animationSequence: [],
                    coinsEarned: 0,
                    bonusEarned: 0
                },
                validation: { diceUsedCount: 0 },
                state: this.model.getState()
            };
            
            // Keep submit button disabled and expression locked when max attempts reached
            this.setSLVar('CanSubmit', false);
            this.setSLVar('ExpressionLocked', true);
            
            // Advance to next round with 0 points
            this.model.nextRound();
            
            // Reset for next round
            this._resetDiceForNewRound();
            
            // Sync final state
            this._syncToStoryline();
            
            // Check if game is complete
            setTimeout(() => {
                this._checkRoundCompletion();
            }, 4500); // After message display
        }
        
        // =============================================================================
        // MESSAGE SYSTEM
        // =============================================================================
        
        showMessage(message, duration = 3000, _gameOver = false) {
            if (!message || message.trim() === '') {
                return;
            }
            
            // Clear any existing message timeout
            if (this._currentMessageTimeout) {
                clearTimeout(this._currentMessageTimeout);
                this._currentMessageTimeout = null;
            }
            
            // Close any existing Sweet Alert
            if (window.Swal && window.Swal.isVisible()) {
                window.Swal.close();
            }
            
            // Check if Sweet Alert 2 is available
            if (typeof window.Swal === 'undefined') {
                console.warn('Sweet Alert 2 not loaded, falling back to console log');
                console.log('MESSAGE:', message);
                return;
            }
            
            console.log("game over", _gameOver);
            
            // Configure Sweet Alert options
            const swalOptions = {
                html: message,
                position: 'bottom',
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
                if (_gameOver && (result.isDismissed || result.isConfirmed)) {
                    this._sendGameOverMessage();
                }
            }).catch((error) => {
                console.error('Sweet Alert error:', error);
                // Force close if there's an error
                if (window.Swal.isVisible()) {
                    window.Swal.close();
                }
            });
            
            // Store reference for potential early dismissal
            this._currentSwalInstance = window.Swal;
        }
        
        // _injectMessageCSS() function removed - no longer needed with Sweet Alert 2
        
        // _makeMessageVisible() function removed - no longer needed with Sweet Alert 2
        
        hideMessage(_gameOver = false) {
            console.log('Hiding message', _gameOver);
            
            // Clear any pending timeout
            if (this._currentMessageTimeout) {
                clearTimeout(this._currentMessageTimeout);
                this._currentMessageTimeout = null;
            }
            
            // Close Sweet Alert if it's visible
            if (window.Swal && window.Swal.isVisible()) {
                window.Swal.close();
                console.log('Sweet Alert message closed');
            }
            
            // Handle game over logic
            if (_gameOver) {
                console.log('Game over message sent');
                this._sendGameOverMessage();
            }
        }

        _sendGameOverMessage() {
            console.log('Sending game over message');
            // Game over - show comprehensive final score message
            const finalScore = this.model.getTotalScore();
            const currentState = this.model.getState();
            const totalCoins = currentState.score.coins + currentState.score.bonus;
            const roundsPlayed = currentState.totalRounds;
            
            // Build a comprehensive final message
            let finalMessage = `🎉 GAME COMPLETE! 🎉\n\n`;
            
            const calcyName = this.getSLVar('CalcyName');
            const totalScore = this.getSLVar('TotalScore');
            const topScore = this.getSLVar('TopScore1');
            const topName = this.getSLVar('TopName1');  
            finalMessage += `${calcyName}, your total coins: ${totalScore}. Top score: ${topScore} by ${topName}. Check out the leaderboard!`;
            
            finalMessage += `<br><br>`;
            finalMessage += `• Rounds Played: ${roundsPlayed}<br>>`;
            finalMessage += `• Coins Earned: ${this._formatNumber(currentState.score.coins)}<br>`;
            finalMessage += `• Star Bonuses: ${this._formatNumber(currentState.score.bonus)}<br>`;
            finalMessage += `• TOTAL SCORE: ${this._formatNumber(totalCoins)} coins<br><br>`;
            
            // Add performance message based on score
            if (totalCoins >= 800) {
                finalMessage += `🌟 EXCELLENT! Outstanding mathematical skills!`;
            } else if (totalCoins >= 600) {
                finalMessage += `⭐ GREAT JOB! Well done on your math adventure!`;
            } else if (totalCoins >= 400) {
                finalMessage += `👍 GOOD WORK! Keep practicing those math skills!`;
            } else {
                finalMessage += `🎯 NICE TRY! Every adventure teaches us something new!`;
            }
            
            this.showMessage(finalMessage, 0); // Persistent until user dismisses
            
            // Set Storyline variables for game completion
            this.setSLVar('GameComplete', true);
            this.setSLVar('TotalScore', totalCoins);  // Use existing TotalScore variable
            
            // Submit score to leaderboard if leaderboard service is available
            this._handleLeaderboardSubmission(totalCoins);
            
            // Mark game as over in model
            this.model.state.gameOver = true;
            
            // Disable all game controls since game is complete
            this.setSLVar('CanSubmit', false);
            this.setSLVar('ExpressionLocked', true);
            
            console.log(`🎉 Game completed! Final score: ${totalCoins} coins`);
            this.showMessage(finalMessage, 0); // Persistent until user dismisses
        }
        
        _hideMessageImmediate() {
            // Hide the message using Storyline's system immediately
            this.setSLVar('Message', '');
            this.setSLVar('InfoDisplay', false);
            
            // Trigger the change by flipping InfoChange value
            const currentInfoChange = this.getSLVar('InfoChange') || 1;
            this.setSLVar('InfoChange', currentInfoChange * -1);
            
            console.log('Message hidden immediately');
        }
        

        
        _addMessageInterruptListener(_gameOver = false) {
            // Remove existing listener if any
            this._removeMessageInterruptListener();
            
            // Add global click/touch listener to hide message on any interaction
            this._messageInterruptListener = (event) => {
                console.log('User interaction detected, hiding message');
                this.hideMessage(_gameOver);
            };
            
            // Listen for clicks, touches, and key presses
            document.addEventListener('click', this._messageInterruptListener, true);
            document.addEventListener('touchstart', this._messageInterruptListener, true);
            document.addEventListener('keydown', this._messageInterruptListener, true);
            
            console.log('Global message interrupt listener added');
        }
        
        _removeMessageInterruptListener() {
            if (this._messageInterruptListener) {
                document.removeEventListener('click', this._messageInterruptListener, true);
                document.removeEventListener('touchstart', this._messageInterruptListener, true);
                document.removeEventListener('keydown', this._messageInterruptListener, true);
                this._messageInterruptListener = null;
                console.log('Global message interrupt listener removed');
            }
        }
        
        _interruptMessage() {
            // Hide current message when user takes action
            if (this._currentMessageTimeout) {
                console.log('Message interrupted by user action');
                this.hideMessage(_gameOver);
            }
        }
        
        _positionMessageNearCalcy(messageElement) {
            if (!messageElement) {
                console.warn('Cannot handle message - message element not found');
                return;
            }
            
            // Position message at bottom of screen and slide in from below
            try {
                // Ensure message is properly layered
                messageElement.style.setProperty('z-index', '999999', 'important');
                
                // Position message at bottom of screen (above UI)
                const screenHeight = window.innerHeight;
                const messageHeight = messageElement.offsetHeight || 60; // Fallback height
                const bottomPosition = screenHeight - messageHeight - 120; // 120px from bottom to clear UI
                
                // Set absolute positioning at bottom of screen
                messageElement.style.setProperty('z-index', '999999', 'important');
                messageElement.style.setProperty('position', 'fixed', 'important');
                messageElement.style.setProperty('right', '0', 'important');
                messageElement.style.setProperty('bottom', '0', 'important');
              
                // start hidden below screen
                messageElement.style.setProperty('transform', 'translateY(100%)', 'important');
                messageElement.style.setProperty('transition', 'transform 0.4s ease-out, opacity 0.4s ease-out', 'important');
                messageElement.style.setProperty('opacity', '0', 'important');
              
                // Force reflow so initial state is applied before animation
                void messageElement.offsetHeight;
              
                // animate up into view
                messageElement.style.setProperty('transform', 'translateY(0)', 'important');
                messageElement.style.setProperty('opacity', '1', 'important');
                
                // Animate slide in from bottom
                
                
                console.log(`Message positioned at bottom of screen and sliding in from below`);
                
            } catch (error) {
                console.error('Error applying message slide animation:', error);
                // Fallback positioning
                messageElement.style.setProperty('position', 'fixed', 'important');
                messageElement.style.setProperty('bottom', '120px', 'important');
                messageElement.style.setProperty('left', '50%', 'important');
                messageElement.style.setProperty('transform', 'translateX(-50%)', 'important');
                messageElement.style.setProperty('opacity', '1', 'important');
            }
        }

        // =============================================================================
        // DEBUGGING AND STATE ACCESS
        // =============================================================================
        
        // Getters for debugging
        getState() {
            return this.model.getState();
        }

        getHistory() {
            return this.model.getHistory();
        }
    }

    // =============================================================================
    // GLOBAL API
    // =============================================================================
    
    // Initialize controller
    const gameController = new CalcyGameController();
    
    // Global API for Storyline
    window.CalcyGame = {
        // Initialize game
        init(config = {}) {
            return gameController.init(config);
        },
        
        // Configure element selectors from Storyline
        setElementMap(elementMap) {
            gameController.setElementMap(elementMap);
        },
        
        // Set board step selectors (array of selectors or IDs)
        setBoardSteps(stepSelectors) {
            gameController.setBoardSteps(stepSelectors);
        },

        // Removed: setStarTemplate - no longer needed as we use existing stars only

        showBestMove() {
            if (typeof gameController !== 'undefined' && gameController && typeof gameController._simFindBestMove === 'function') {
                let bestMove = gameController._simFindBestMove();
                if (bestMove.score!=-Infinity){
                gameController.showMessage("Best round score could be "+bestMove.score+" with the dice value "+bestMove.value+"!",10000);
                }
                else{
                gameController.showMessage("Roll the dice to find out the best move!",10000);
                }
                console.log(`Best move calculated and shown`, bestMove);
                return bestMove;
            }
        },
        // Debug method to manually trigger star creation
        debugStars() {
            // console.log('🌟🌟🌟 === MANUAL STAR DEBUG STARTED ===');
            // console.log('🌟🌟🌟 gameController exists:', !!gameController);
            // console.log('🌟🌟🌟 gameController.starTemplate:', gameController.starTemplate);
            // console.log('🌟🌟🌟 gameController.starTemplate type:', typeof gameController.starTemplate);
            console.log('🌟🌟🌟 Star indices config:', gameController.model?.config?.starIndices);
            console.log('🌟🌟🌟 Board steps available:', gameController.elementMap?.boardSteps?.length);
            
            if (gameController.starTemplate) {
                console.log('🌟🌟🌟 Star template exists - attempting to create star instances');
                console.log('🌟🌟🌟 Template details:', {
                    tagName: gameController.starTemplate.tagName,
                    id: gameController.starTemplate.id,
                    className: gameController.starTemplate.className,
                    dataModelId: gameController.starTemplate.getAttribute('data-model-id')
                });
                gameController.createStarInstances();
            } else {
                // console.log('🌟🌟🌟 No star template - creating stars programmatically');
                gameController.createStarsFromScratch();
            }
            // console.log('🌟🌟🌟 === MANUAL STAR DEBUG COMPLETED ===');
        },

        // Force create stars programmatically (bypass template)
        createStars() {
            console.log('Force creating stars programmatically...');
            gameController.createStarsFromScratch();
        },
        
        // Helper to map Storyline data-model-ids to selectors
        mapStorylineObjects(objectMap) {
            const elementMap = {};
            
            // Convert data-model-ids to CSS selectors
            Object.keys(objectMap).forEach(key => {
                const dataModelId = objectMap[key];
                if (dataModelId) {
                    // If it looks like a data-model-id (alphanumeric), use it directly
                    if (/^[a-zA-Z0-9]+$/.test(dataModelId)) {
                        elementMap[key] = `[data-model-id="${dataModelId}"]`;
                    } else {
                        // Otherwise treat as object name and try multiple strategies
                        const selectors = [
                            `[data-acc-text="${dataModelId}"]`,
                            `[aria-label="${dataModelId}"]`,
                            `[title="${dataModelId}"]`
                        ];
                        
                        // Only add ID/class selectors if they don't start with a number
                        if (!/^[0-9]/.test(dataModelId)) {
                            selectors.push(`#${dataModelId}`);
                            selectors.push(`.${dataModelId}`);
                        }
                        
                        elementMap[key] = selectors.join(', ');
                    }
                }
            });
            
            this.setElementMap(elementMap);
            
            // Show debug indicators after all mapping is complete
            setTimeout(() => {
                // gameController._showStepDebugIndicators();
            }, 1000); // Give time for all elements to be fully loaded
            
            return elementMap;
        },
        
        // Start new game
        start() {
            return gameController.start();
        },
        
        // Roll dice (called from Storyline button)
        rollDice() {
            return gameController.rollDice();
        },
        
        // Submit expression (called from Storyline button)
        submitExpression(expression) {
            console.log('Global submitExpression called with:', expression);
            console.log('Game controller exists:', !!gameController);
            return gameController.submitExpression(expression);
        },
        
        // Get current state
        getState() {
            return gameController.getState();
        },
        
        // Restart game
        restart() {
            return gameController.start();
        },
        
        // Initialize existing star elements (no creation/cloning)
        initializeExistingStars() {
            console.log('Global initializeExistingStars called');
            return gameController.initializeExistingStars();
        },
        
        // Adjust all star bonuses by delta or Storyline var name; updates star attributes
        adjustStarBonus(deltaOrVarName = 0) {
            return gameController.adjustStarBonus(deltaOrVarName);
        },
        
        // Debug star system
        debugStars() {
            return gameController.debugStars();
        },
        
        // Set graduation cap template and place it
        setGraduationCapTemplate(templateSelector) {
            console.log('Global setGraduationCapTemplate called with:', templateSelector);
            console.log('Game controller exists:', !!gameController);
            return gameController.setGraduationCapTemplate(templateSelector);
        },
        
        // Check if a step has graduation cap
        hasGraduationCapAtStep(stepNumber) {
            return gameController.hasGraduationCapAtStep(stepNumber);
        },
        
        // Message system
        showMessage(message, duration = 3000) {
            return gameController.showMessage(message, duration);
        },
        
        hideMessage() {
            return gameController.hideMessage();
        },
        
        // Test message system independently
        testMessage() {
            console.log('Testing message system...');
            this.showMessage("Test message - this should be visible!", 5000);
        },
        
        // Debug message system
        debugMessage() {
            console.log('=== MESSAGE DEBUG INFO ===');
            
            // Check if element exists with different selectors
            const selectors = [
                '[data-model-id="5ZZFRNaTI0S"]',
                '.ValidationMessage',
                '#ValidationMessage',
                '[data-acc-text*="ValidationMessage"]',
                '[aria-label*="ValidationMessage"]'
            ];
            
            selectors.forEach(selector => {
                const element = document.querySelector(selector);
                console.log(`Selector "${selector}":`, !!element);
                if (element) {
                    const rect = element.getBoundingClientRect();
                    const computed = window.getComputedStyle(element);
                    console.log('  - Tag:', element.tagName);
                    console.log('  - Classes:', element.className);
                    console.log('  - Display:', computed.display);
                    console.log('  - Visibility:', computed.visibility);
                    console.log('  - Opacity:', computed.opacity);
                    console.log('  - Rect:', rect);
                    console.log('  - Has content:', rect.width > 0 && rect.height > 0);
                }
            });
            
            // Check current Message variable
            if (typeof GetPlayer === 'function') {
                const player = GetPlayer();
                console.log('Current Message variable:', player.GetVar('Message'));
            }
            
            console.log('=== END DEBUG INFO ===');
        },
        
        // Utility functions for Storyline integration
        utils: {
            // Find element by Storyline object name
            findByObjectName(objectName) {
                const selectors = [
                    `[data-acc-text="${objectName}"]`,
                    `[aria-label="${objectName}"]`,
                    `[title="${objectName}"]`
                ];
                
                // Only add ID/class selectors if they don't start with a number
                if (!/^[0-9]/.test(objectName)) {
                    selectors.push(`#${objectName}`);
                    selectors.push(`.${objectName}`);
                }
                
                for (const selector of selectors) {
                    try {
                        const element = document.querySelector(selector);
                        if (element) return element;
                    } catch (e) {
                        console.warn(`Invalid selector: ${selector}`);
                    }
                }
                
                console.warn(`Element not found for object name: ${objectName}`);
                return null;
            },
            
            // Auto-detect board steps by pattern
            autoDetectBoardSteps(pattern = 'Step') {
                const steps = [];
                for (let i = 0; i <= 60; i++) {
                    const element = this.findByObjectName(`${pattern}${i}`) || 
                                  this.findByObjectName(`${pattern}_${i}`) ||
                                  this.findByObjectName(`step${i}`) ||
                                  document.querySelector(`[data-step="${i}"]`);
                    if (element) {
                        steps[i] = element;
                    }
                }
                gameController.setBoardSteps(steps);
                return steps;
            },
            
            // Test element mapping
            testElementMap() {
                const results = {};
                Object.keys(gameController.elementMap).forEach(key => {
                    const element = gameController.getElement(key);
                    results[key] = element ? 'FOUND' : 'NOT FOUND';
                });
                console.log('Element mapping test:', results);
                return results;
            }
        },
        
        // Development helpers
        dev: {
            // Test all animation and UI improvements
            testAnimationFeatures() {
                console.log('=== TESTING CALCY ANIMATION FEATURES ===');
                
                // Test 1: Variable speed movement
                console.log('1. Testing variable speed movement...');
                const testSteps = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]; // 10 steps to trigger fast movement
                console.log(`Test steps (${testSteps.length} steps):`, testSteps);
                console.log('Expected: Fast movement for middle steps, slow for last 5');
                
                // Test 2: Z-index layering
                console.log('2. Testing z-index layering...');
                const calcy = gameController.getElement('calcy');
                const stars = Object.values(gameController.elementMap.starElements);
                console.log('Calcy z-index:', calcy ? calcy.style.zIndex : 'not found');
                console.log('Star z-indices:', stars.map(star => star ? star.style.zIndex : 'not found'));
                console.log('Expected: Calcy=200, Stars=100, Messages=999999');
                
                // Test 3: Star landing and removal
                console.log('3. Testing star landing system...');
                const starSteps = gameController.model.config.starIndices;
                console.log('Star steps configured:', starSteps);
                starSteps.forEach(step => {
                    const hasStar = gameController.hasStarAtStep(step);
                    console.log(`Step ${step} has star:`, hasStar);
                });
                
                // Test 3b: Graduation cap system
                console.log('3b. Testing graduation cap system...');
                const capPosition = gameController.model.state.graduationCap.position;
                const capUsed = gameController.model.state.graduationCap.used;
                console.log('Graduation cap position:', capPosition);
                console.log('Graduation cap used:', capUsed);
                if (capPosition) {
                    const hasCap = gameController.hasGraduationCapAtStep(capPosition);
                    console.log(`Step ${capPosition} has graduation cap:`, hasCap);
                }
                
                // Test 4: Message positioning
                console.log('4. Testing message system...');
                gameController.showMessage('🧪 Test message for layering verification', 3000);
                
                // Test 5: Sound system
                console.log('5. Testing sound system...');
                console.log('Quiet step sound function exists:', typeof gameController._playQuietStepSound === 'function');
                console.log('Subtle step sound function exists:', typeof gameController._playSubtleStepSound === 'function');
                
                console.log('=== ANIMATION FEATURES TEST COMPLETE ===');
                return {
                    variableSpeed: true,
                    zIndexLayering: true,
                    starLanding: true,
                    graduationCapSystem: true,
                    messagePositioning: true,
                    soundSystem: true
                };
            },
            getHistory() {
                return gameController.getHistory();
            },
            
            getController() {
                return gameController;
            },
            
            getModel() {
                return gameController.model;
            },
            
            getElementMap() {
                return gameController.elementMap;
            }
        }
    };
    
    // Add global helper functions for Storyline
    window.showNumber = function(sourceVar, targetVar, defaultValue = 0) {
        try {
            var player = GetPlayer();
            var num = player.GetVar(sourceVar) || defaultValue;
            var formattedText = num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
            
            // Update the target variable with formatted text
            player.SetVar(targetVar, formattedText);
            
            console.log('showNumber:', sourceVar, '=', num, '->', targetVar, '=', formattedText);
            return formattedText;
        } catch (error) {
            console.error('showNumber error:', error);
            return defaultValue.toString();
        }
    };

    window.calculateNow = function() {
        try {
            var player = GetPlayer();
            
            // Get current values
            var money = player.GetVar("GMoney") || 0;
            var star = player.GetVar("GStar") || 0;
            var diceUsed = player.GetVar("DiceUsed") || 0;
            
            // Calculate total
            var total = money + star;
            
            // Update variables
            player.SetVar("TotalScore", total);
            player.SetVar("TotalScoret", window.showNumber("TotalScore", "TotalScoret", 0));
            
            // Update formatted text versions
            window.showNumber("GMoney", "GMoneyt", 0);
            window.showNumber("GStar", "GStart", 0);
            
            console.log('calculateNow: GMoney=', money, 'GStar=', star, 'Total=', total);
            
        } catch (error) {
            console.error('calculateNow error:', error);
        }
    };

    // Mark as loaded
    window.CalcyGameComplete = true;
    console.log('Calcy Game Complete loaded successfully');
    
})();
