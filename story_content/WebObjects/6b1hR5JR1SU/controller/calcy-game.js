/**
 * Calcy Game Controller - Two-way Storyline Communication Bridge
 * Orchestrates Model <-> View <-> Storyline integration
 */

class CalcyGameController {
  constructor(config = {}) {
    this.model = new CalcyGameModel(config);
    this.view = new CalcyGameView(config);
    this.storylineVars = new Map();
    this.isStorylineMode = false;
    
    // Check if we're running in Storyline
    this.isStorylineMode = typeof GetPlayer === 'function';
    
    this._setupEventListeners();
  }

  // Initialization
  async init(userConfig = {}) {
    // Apply user configuration
    Object.assign(this.model.config, userConfig);
    
    // Initialize view
    this.view.init();
    
    // Setup Storyline variable mapping
    this._initStorylineVars();
    
    // Initial state sync
    console.log('🔧 DEBUG: About to sync initial state - internal round:', this.model.state.round);
    this._syncToStoryline();
    
    console.log('CalcyGame initialized', { 
      storylineMode: this.isStorylineMode,
      config: this.model.config,
      initialRound: this.model.state.round 
    });
  }

  _setupEventListeners() {
    // Listen for view events
    window.addEventListener('calcySubmitExpression', (e) => {
      this.submitExpression(e.detail.expression);
    });

    // Window resize for responsive layout
    window.addEventListener('resize', () => {
      this.view.recalculateLayout();
    });
  }

  _initStorylineVars() {
    // Define Storyline variable mappings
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
      
      // Validation
      ['ValidationOK', () => this._lastValidation?.ok || false],
      ['ValidationMsg', () => this._lastValidation?.reason || ''],
      
      // User input
      ['UserExpression', ''] // This will be read from Storyline
    ]);
  }

  // Storyline Communication Helpers
  setSLVar(name, value) {
    if (this.isStorylineMode) {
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
    if (this.isStorylineMode) {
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

  _syncFromStoryline() {
    // Read user input from Storyline
    const userExpression = this.getSLVar('UserExpression');
    if (userExpression && this.view.elements.expressionInput) {
      this.view.elements.expressionInput.value = userExpression;
    }
  }

  // Game Actions (Public API)
  async start() {
    this.model.reset();
    this.view.highlightStars(this.model.config.starIndices);
    this._syncToStoryline();
    this.view.updateRound(this.model.state.round, this.model.state.totalRounds);
    this.view.updateScore(this.model.state.score);
    
    this.view.announceToScreenReader('Game started! Roll dice to begin.');
    
    // Auto-roll first dice
    await this.rollDice();
  }

  async rollDice() {
    this.view.setButtonsEnabled(false);
    
    // Animate dice roll
    await this.view.animateDiceRoll();
    
    // Generate new dice values
    const diceRoll = this.model.rollDice();
    
    // Update view
    this.view.updateDice(diceRoll);
    
    // Sync to Storyline
    this._syncToStoryline();
    
    // Announce to screen reader
    const diceText = diceRoll.values.join(' and ');
    this.view.announceToScreenReader(`Rolled ${diceText}`);
    
    this.view.setButtonsEnabled(true);
    this.view.focusExpressionInput();
    
    return diceRoll;
  }

  async submitExpression(expression) {
    // Clear previous validation
    this.view.showValidationMessage('');
    
    // Sync input from Storyline if needed
    this._syncFromStoryline();
    
    // Use provided expression or get from input
    const expr = expression || this.view.elements.expressionInput?.value || '';
    
    // Validate and process move
    const result = this.model.submitMove(expr);
    this._lastValidation = result.success ? { ok: true } : { ok: false, reason: result.error };
    
    if (!result.success) {
      this.view.showValidationMessage(result.error, true);
      this.view.announceToScreenReader(`Error: ${result.error}`);
      this._syncToStoryline();
      return result;
    }

    // Disable controls during animation
    this.view.setButtonsEnabled(false);
    
    // Animate movement
    await this.view.animateMove(result.move.from, result.move.to);
    
    // Update visuals
    this.view.updateDice(result.state.dice); // Show used dice
    this.view.updateScore(result.state.score);
    
    // Announce movement
    let announcement = `Moved ${result.move.steps} steps to position ${result.move.to}`;
    if (result.move.landedOnStar) {
      announcement += `. Landed on star! Bonus points earned.`;
    }
    if (result.move.coinsEarned > 0) {
      announcement += `. Earned ${result.move.coinsEarned} coins.`;
    }
    this.view.announceToScreenReader(announcement);
    
    // Clear expression
    this.view.clearExpression();
    this.setSLVar('UserExpression', '');
    
    // Sync all state to Storyline
    this._syncToStoryline();
    
    // Check for round completion
    await this._checkRoundCompletion();
    
    return result;
  }

  async _checkRoundCompletion() {
    // Small delay to let animations complete
    await new Promise(resolve => setTimeout(resolve, 500));
    
    const nextRoundResult = this.model.nextRound();
    
    if (nextRoundResult.gameOver) {
      await this._endGame(nextRoundResult.finalScore);
    } else {
      // Start next round
      this.view.updateRound(this.model.state.round, this.model.state.totalRounds);
      this._syncToStoryline();
      
      // Announce new round
      this.view.announceToScreenReader(`Round ${this.model.state.round} starting`);
      
      // Auto-roll for next round
      setTimeout(() => this.rollDice(), 1000);
    }
  }

  async _endGame(finalScore) {
    this.view.announceToScreenReader(`Game over! Final score: ${finalScore}`);
    this.view.setButtonsEnabled(false);
    this._syncToStoryline();
    
    // Trigger Storyline layer or action for game completion
    this.setSLVar('GameComplete', true);
    this.setSLVar('FinalScore', finalScore);
  }

  // Storyline Integration Points
  onStorylineRollDice() {
    // Called from Storyline trigger
    this.rollDice();
  }

  onStorylineSubmit() {
    // Called from Storyline trigger - gets expression from SL variable
    const expression = this.getSLVar('UserExpression') || '';
    this.submitExpression(expression);
  }

  onStorylineRestart() {
    // Called from Storyline trigger
    this.start();
  }

  // Development/Testing Helpers
  getGameState() {
    return this.model.getState();
  }

  getHistory() {
    return this.model.getHistory();
  }

  // Force sync for debugging
  forceSyncToStoryline() {
    this._syncToStoryline();
  }

  // Configuration updates
  updateConfig(newConfig) {
    Object.assign(this.model.config, newConfig);
    this.view.config = { ...this.view.config, ...newConfig };
  }
}

// Global API for Storyline integration
window.CalcyGame = {
  instance: null,
  
  // Initialize the game
  init(config = {}) {
    this.instance = new CalcyGameController(config);
    return this.instance.init(config);
  },
  
  // Start a new game
  start() {
    return this.instance?.start();
  },
  
  // Roll dice (called from Storyline)
  rollDice() {
    return this.instance?.rollDice();
  },
  
  // Submit expression (called from Storyline)
  submitExpression(expression) {
    return this.instance?.submitExpression(expression);
  },
  
  // Get current state
  getState() {
    return this.instance?.getGameState();
  },
  
  // Restart game
  restart() {
    return this.instance?.start();
  },
  
  // Update configuration
  configure(config) {
    return this.instance?.updateConfig(config);
  },
  
  // Development helpers
  dev: {
    getHistory() {
      return this.instance?.getHistory();
    },
    
    forceSync() {
      return this.instance?.forceSyncToStoryline();
    },
    
    getModel() {
      return this.instance?.model;
    },
    
    getView() {
      return this.instance?.view;
    }
  }
};
