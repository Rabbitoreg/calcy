/**
 * Calcy Game Model - Pure game state and business logic
 * No DOM dependencies - fully testable in isolation
 */

class CalcyGameModel {
  constructor(config = {}) {
    this.config = {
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
      maxResult: 200,
      ...config
    };

    this.reset();
  }

  reset() {
    this.state = {
      round: 1,
      totalRounds: this.config.totalRounds,
      diceCount: this.config.initialDiceCount,
      dice: { values: [], used: [] },
      position: 0,
      score: { coins: 0, bonus: 0 },
      history: [],
      gameOver: false
    };
  }

  // Dice Operations
  rollDice(count = this.state.diceCount) {
    const values = [];
    for (let i = 0; i < count; i++) {
      values.push(Math.floor(Math.random() * 6) + 1);
    }
    
    this.state.dice = {
      values: values,
      used: new Array(values.length).fill(false)
    };
    
    return this.state.dice;
  }

  // Expression Validation
  validateExpression(expression) {
    if (!expression || expression.trim() === '') {
      return { ok: false, reason: 'Expression cannot be empty' };
    }

    try {
      // Parse with MathCalc to get tokens and structure
      const calc = new MathCalc();
      const parsed = calc.parse(expression, this.state.dice.values);
      
      if (parsed.error) {
        return { ok: false, reason: parsed.error };
      }

      // Extract numbers from expression
      const numbers = this._extractNumbers(expression);
      
      // Validate dice usage
      const diceValidation = this._validateDiceUsage(numbers);
      if (!diceValidation.ok) {
        return diceValidation;
      }

      // Evaluate expression
      let result;
      try {
        result = math.evaluate(expression);
      } catch (e) {
        return { ok: false, reason: 'Invalid mathematical expression' };
      }

      // Validate result
      const resultValidation = this._validateResult(result);
      if (!resultValidation.ok) {
        return resultValidation;
      }

      return {
        ok: true,
        value: Math.floor(result),
        diceUsed: diceValidation.diceUsed,
        diceUsedCount: diceValidation.diceUsedCount
      };

    } catch (e) {
      return { ok: false, reason: 'Failed to parse expression' };
    }
  }

  _extractNumbers(expression) {
    const matches = expression.match(/\d+/g);
    return matches ? matches.map(Number) : [];
  }

  _validateDiceUsage(numbers) {
    const diceValues = [...this.state.dice.values];
    const used = new Array(diceValues.length).fill(false);
    let diceUsedCount = 0;

    for (const num of numbers) {
      // Check if number is multi-digit and concatenation is forbidden
      if (this.config.forbidConcatenation && num > 9) {
        return { ok: false, reason: 'Multi-digit numbers not allowed' };
      }

      // Find unused die with this value
      const dieIndex = diceValues.findIndex((val, idx) => val === num && !used[idx]);
      if (dieIndex === -1) {
        return { ok: false, reason: `Number ${num} not available or already used` };
      }

      used[dieIndex] = true;
      diceUsedCount++;
    }

    return { ok: true, diceUsed: used, diceUsedCount };
  }

  _validateResult(result) {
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

    if (Math.abs(result) > this.config.maxResult) {
      return { ok: false, reason: `Result too large (max: ${this.config.maxResult})` };
    }

    return { ok: true };
  }

  // Game Actions
  submitMove(expression) {
    const validation = this.validateExpression(expression);
    
    if (!validation.ok) {
      return {
        success: false,
        error: validation.reason,
        state: this.getState()
      };
    }

    // Apply move
    const oldPosition = this.state.position;
    const newPosition = oldPosition + validation.value;
    const landedOnStar = this.config.starIndices.includes(newPosition);
    
    // Calculate score
    const coinsEarned = validation.diceUsedCount * this.config.coinsPerDie;
    const bonusEarned = landedOnStar ? this.config.starBonus : 0;
    
    // Update state
    this.state.position = newPosition;
    this.state.score.coins += coinsEarned;
    this.state.score.bonus += bonusEarned;
    this.state.dice.used = validation.diceUsed;

    // Log turn
    const turnLog = {
      round: this.state.round,
      dice: [...this.state.dice.values],
      expression,
      value: validation.value,
      positionBefore: oldPosition,
      positionAfter: newPosition,
      coinsEarned,
      bonusEarned,
      validation: { ok: true }
    };
    
    this.state.history.push(turnLog);

    return {
      success: true,
      move: {
        from: oldPosition,
        to: newPosition,
        steps: validation.value,
        landedOnStar,
        coinsEarned,
        bonusEarned
      },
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

    return { round: this.state.round, diceCount: this.state.diceCount };
  }

  // Getters
  getState() {
    return {
      round: this.state.round,
      totalRounds: this.state.totalRounds,
      diceCount: this.state.diceCount,
      dice: { ...this.state.dice },
      position: this.state.position,
      score: { ...this.state.score },
      totalScore: this.getTotalScore(),
      gameOver: this.state.gameOver,
      starIndices: [...this.config.starIndices]
    };
  }

  getTotalScore() {
    return this.state.score.coins + this.state.score.bonus;
  }

  getHistory() {
    return [...this.state.history];
  }

  isGameOver() {
    return this.state.gameOver;
  }

  // Star utilities
  isStarPosition(position) {
    return this.config.starIndices.includes(position);
  }

  getStarPositions() {
    return [...this.config.starIndices];
  }
}

// Export for use in other modules
window.CalcyGameModel = CalcyGameModel;
