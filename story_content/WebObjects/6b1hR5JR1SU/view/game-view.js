/**
 * Calcy Game View - DOM manipulation and animations
 * Handles visual updates, GSAP animations, and UI interactions
 */

class CalcyGameView {
  constructor(config = {}) {
    this.config = {
      stepSpacingPx: 60,
      animationDuration: 0.5,
      diceAnimationDuration: 0.8,
      ...config
    };
    
    this.elements = {};
    this.stepCenters = [];
    this.audioEnabled = true;
    this.stepSound = null;
  }

  // Initialize DOM elements and setup
  init() {
    this._findElements();
    this._setupAudio();
    this._calculateStepCenters();
    this._setupEventListeners();
  }

  _findElements() {
    // Find elements by data-model-id attributes
    this.elements = {
      // Dice elements
      dice1: document.querySelector('[data-model-id="dice1"]'),
      dice2: document.querySelector('[data-model-id="dice2"]'),
      dice3: document.querySelector('[data-model-id="dice3"]'),
      
      // Player character
      calcy: document.querySelector('[data-model-id="calcy"]'),
      
      // UI elements
      expressionInput: document.querySelector('[data-model-id="expression-input"]'),
      rollButton: document.querySelector('[data-model-id="roll-dice"]'),
      submitButton: document.querySelector('[data-model-id="submit-expression"]'),
      
      // Score displays
      coinsDisplay: document.querySelector('[data-model-id="coins-display"]'),
      bonusDisplay: document.querySelector('[data-model-id="bonus-display"]'),
      totalDisplay: document.querySelector('[data-model-id="total-score"]'),
      roundDisplay: document.querySelector('[data-model-id="round-display"]'),
      
      // Feedback
      validationMessage: document.querySelector('[data-model-id="validation-message"]'),
      ariaLive: document.querySelector('[data-model-id="ui-feedback"]'),
      
      // Board steps (will be populated dynamically)
      boardSteps: []
    };

    // Find all board step elements
    for (let i = 0; i <= 60; i++) { // Allow for virtual steps beyond visible board
      const step = document.querySelector(`[data-model-id="step-${i}"]`);
      if (step) {
        this.elements.boardSteps[i] = step;
      }
    }
  }

  _setupAudio() {
    try {
      this.stepSound = new Audio('stepsound.wav');
      this.stepSound.volume = 0.5;
    } catch (e) {
      console.warn('Could not load step sound:', e);
      this.audioEnabled = false;
    }
  }

  _calculateStepCenters() {
    this.stepCenters = [];
    
    // Calculate centers for visible steps
    this.elements.boardSteps.forEach((step, index) => {
      if (step) {
        const rect = step.getBoundingClientRect();
        this.stepCenters[index] = {
          x: rect.left + rect.width / 2,
          y: rect.top + rect.height / 2
        };
      }
    });

    // Calculate virtual step positions beyond visible board
    if (this.stepCenters.length >= 2) {
      const lastTwo = this.stepCenters.slice(-2);
      const direction = {
        x: lastTwo[1].x - lastTwo[0].x,
        y: lastTwo[1].y - lastTwo[0].y
      };
      
      // Extend for virtual steps
      for (let i = this.stepCenters.length; i <= 100; i++) {
        const prevCenter = this.stepCenters[i - 1];
        this.stepCenters[i] = {
          x: prevCenter.x + direction.x,
          y: prevCenter.y + direction.y
        };
      }
    }
  }

  _setupEventListeners() {
    // Expression input validation on keyup
    if (this.elements.expressionInput) {
      this.elements.expressionInput.addEventListener('keyup', (e) => {
        if (e.key === 'Enter') {
          this._triggerSubmit();
        }
      });
    }
  }

  _triggerSubmit() {
    // Dispatch custom event for controller to handle
    window.dispatchEvent(new CustomEvent('calcySubmitExpression', {
      detail: { expression: this.elements.expressionInput?.value || '' }
    }));
  }

  // Visual Updates
  updateDice(diceRoll) {
    const { values, used } = diceRoll;
    
    values.forEach((value, index) => {
      const diceElement = this.elements[`dice${index + 1}`];
      if (diceElement) {
        // Update dice image
        const isUsed = used[index];
        const imageName = isUsed ? `dieRed${value}.png` : `dieWhite${value}.png`;
        
        // Update image source if it's an img element
        const img = diceElement.querySelector('img') || diceElement;
        if (img.tagName === 'IMG') {
          img.src = `images/${imageName}`;
          img.alt = `Die showing ${value}${isUsed ? ' (used)' : ''}`;
        }
        
        // Add/remove used class for styling
        diceElement.classList.toggle('dice-used', isUsed);
        
        // Update aria-label
        diceElement.setAttribute('aria-label', `Die showing ${value}${isUsed ? ' (used)' : ''}`);
      }
    });

    // Hide/show third die based on dice count
    if (this.elements.dice3) {
      this.elements.dice3.style.display = values.length >= 3 ? 'block' : 'none';
    }
  }

  updateScore(score) {
    if (this.elements.coinsDisplay) {
      this.elements.coinsDisplay.textContent = score.coins.toLocaleString();
    }
    if (this.elements.bonusDisplay) {
      this.elements.bonusDisplay.textContent = score.bonus.toLocaleString();
    }
    if (this.elements.totalDisplay) {
      this.elements.totalDisplay.textContent = (score.coins + score.bonus).toLocaleString();
    }
  }

  updateRound(round, totalRounds) {
    if (this.elements.roundDisplay) {
      this.elements.roundDisplay.textContent = `${round} / ${totalRounds}`;
    }
  }

  showValidationMessage(message, isError = false) {
    if (this.elements.validationMessage) {
      this.elements.validationMessage.textContent = message;
      this.elements.validationMessage.className = isError ? 'validation-error' : 'validation-success';
    }
  }

  announceToScreenReader(message) {
    if (this.elements.ariaLive) {
      this.elements.ariaLive.textContent = message;
    }
  }

  // Animations
  async animateMove(fromPosition, toPosition) {
    if (!this.elements.calcy || fromPosition === toPosition) {
      return Promise.resolve();
    }

    const fromCenter = this.stepCenters[fromPosition];
    const toCenter = this.stepCenters[toPosition];
    
    if (!fromCenter || !toCenter) {
      console.warn('Invalid step positions for animation');
      return Promise.resolve();
    }

    return new Promise((resolve) => {
      // Create GSAP timeline for smooth movement
      const timeline = gsap.timeline({
        onComplete: resolve
      });

      // Calculate intermediate steps for smooth animation
      const steps = Math.abs(toPosition - fromPosition);
      const stepDuration = this.config.animationDuration / Math.max(steps, 1);

      // Animate step by step
      for (let i = 1; i <= steps; i++) {
        const currentStep = fromPosition + (i * Math.sign(toPosition - fromPosition));
        const currentCenter = this.stepCenters[currentStep];
        
        if (currentCenter) {
          timeline.to(this.elements.calcy, {
            duration: stepDuration,
            x: currentCenter.x,
            y: currentCenter.y,
            ease: "power2.inOut",
            onComplete: () => {
              if (this.audioEnabled && this.stepSound) {
                this.stepSound.currentTime = 0;
                this.stepSound.play().catch(() => {}); // Ignore audio errors
              }
            }
          });
        }
      }
    });
  }

  animateDiceRoll() {
    const diceElements = [this.elements.dice1, this.elements.dice2, this.elements.dice3]
      .filter(el => el && el.style.display !== 'none');

    if (diceElements.length === 0) return Promise.resolve();

    return new Promise((resolve) => {
      const timeline = gsap.timeline({ onComplete: resolve });
      
      diceElements.forEach((dice, index) => {
        timeline.to(dice, {
          duration: this.config.diceAnimationDuration,
          rotation: 360 + (Math.random() * 360),
          scale: 1.2,
          ease: "back.out(1.7)"
        }, index * 0.1)
        .to(dice, {
          duration: 0.2,
          scale: 1,
          ease: "power2.out"
        });
      });
    });
  }

  // UI State Management
  setButtonsEnabled(enabled) {
    [this.elements.rollButton, this.elements.submitButton].forEach(btn => {
      if (btn) {
        btn.disabled = !enabled;
        btn.classList.toggle('disabled', !enabled);
      }
    });
  }

  clearExpression() {
    if (this.elements.expressionInput) {
      this.elements.expressionInput.value = '';
    }
  }

  focusExpressionInput() {
    if (this.elements.expressionInput) {
      this.elements.expressionInput.focus();
    }
  }

  highlightStars(starIndices) {
    starIndices.forEach(index => {
      const step = this.elements.boardSteps[index];
      if (step) {
        step.classList.add('star-step');
        step.setAttribute('aria-label', `Step ${index} - Star bonus available`);
      }
    });
  }

  // Utility
  getStepCenter(index) {
    return this.stepCenters[index] || null;
  }

  // Responsive recalculation
  recalculateLayout() {
    this._calculateStepCenters();
  }
}

// Export for use in other modules
window.CalcyGameView = CalcyGameView;
