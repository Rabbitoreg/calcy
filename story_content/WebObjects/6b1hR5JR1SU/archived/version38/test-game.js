/**
 * Test script for Calcy Game functionality
 * Run in browser console to test game mechanics
 */

// Test functions for development
window.CalcyGameTests = {
    
    // Test dice rolling
    async testDiceRoll() {
        console.log('=== Testing Dice Roll ===');
        const result = await window.CalcyGame.rollDice();
        console.log('Dice rolled:', result);
        
        const state = window.CalcyGame.getState();
        console.log('Dice values:', state.dice.values);
        console.log('Dice count:', state.diceCount);
        
        return result;
    },
    
    // Test expression validation
    testValidation() {
        console.log('=== Testing Expression Validation ===');
        const model = window.CalcyGame.dev.getModel();
        
        // Test valid expressions
        const validTests = [
            '2 + 3',
            '4 * 2',
            '3 ^ 2',
            '(2 + 1) * 3'
        ];
        
        // Test invalid expressions
        const invalidTests = [
            '2 + 7', // 7 not in dice
            '2 + 2', // reusing dice
            '12',    // concatenation
            '2 / 3', // division not allowed
            '-2'     // negative not allowed
        ];
        
        console.log('Valid expression tests:');
        validTests.forEach(expr => {
            const result = model.validateExpression(expr);
            console.log(`"${expr}": ${result.ok ? 'PASS' : 'FAIL - ' + result.reason}`);
        });
        
        console.log('Invalid expression tests:');
        invalidTests.forEach(expr => {
            const result = model.validateExpression(expr);
            console.log(`"${expr}": ${result.ok ? 'UNEXPECTED PASS' : 'FAIL (expected) - ' + result.reason}`);
        });
    },
    
    // Test movement and scoring
    async testMovement() {
        console.log('=== Testing Movement and Scoring ===');
        
        // Roll dice first
        await this.testDiceRoll();
        
        const state = window.CalcyGame.getState();
        const dice = state.dice.values;
        
        // Create a simple valid expression
        const expression = dice.length >= 2 ? `${dice[0]} + ${dice[1]}` : `${dice[0]}`;
        console.log(`Testing expression: "${expression}"`);
        
        const result = await window.CalcyGame.submitExpression(expression);
        console.log('Movement result:', result);
        
        const newState = window.CalcyGame.getState();
        console.log('New position:', newState.position);
        console.log('Score:', newState.score);
        
        return result;
    },
    
    // Test full game flow
    async testFullFlow() {
        console.log('=== Testing Full Game Flow ===');
        
        // Restart game
        await window.CalcyGame.restart();
        
        // Play a few rounds
        for (let round = 1; round <= 3; round++) {
            console.log(`--- Round ${round} ---`);
            
            // Roll dice
            await window.CalcyGame.rollDice();
            const state = window.CalcyGame.getState();
            
            // Create expression using first two dice
            const dice = state.dice.values;
            const expression = `${dice[0]} + ${dice[1]}`;
            
            console.log(`Dice: [${dice.join(', ')}], Expression: "${expression}"`);
            
            // Submit move
            const result = await window.CalcyGame.submitExpression(expression);
            console.log(`Moved ${result.move?.steps || 0} steps, Score: ${result.state?.score?.coins || 0}`);
            
            // Wait between rounds
            await new Promise(resolve => setTimeout(resolve, 1000));
        }
        
        console.log('Full flow test complete');
    },
    
    // Test Storyline variable sync
    testStorylineSync() {
        console.log('=== Testing Storyline Variable Sync ===');
        
        const state = window.CalcyGame.getState();
        console.log('Current game state:', state);
        
        // Check if variables are synced
        const player = GetPlayer();
        const slVars = {
            Round: player.GetVar('Round'),
            Position: player.GetVar('Position'),
            Dice1: player.GetVar('Dice1'),
            Dice2: player.GetVar('Dice2'),
            Coins: player.GetVar('Coins'),
            TotalScore: player.GetVar('TotalScore')
        };
        
        console.log('Storyline variables:', slVars);
        
        // Verify sync
        const syncCheck = {
            Round: state.round === slVars.Round,
            Position: state.position === slVars.Position,
            Dice1: state.dice.values[0] === slVars.Dice1,
            Dice2: state.dice.values[1] === slVars.Dice2,
            Coins: state.score.coins === slVars.Coins,
            TotalScore: state.totalScore === slVars.TotalScore
        };
        
        console.log('Sync verification:', syncCheck);
        
        const allSynced = Object.values(syncCheck).every(v => v);
        console.log(`All variables synced: ${allSynced ? 'YES' : 'NO'}`);
        
        return { state, slVars, syncCheck, allSynced };
    },
    
    // Run all tests
    async runAllTests() {
        console.log('🧪 Running all Calcy Game tests...');
        
        try {
            await this.testDiceRoll();
            this.testValidation();
            await this.testMovement();
            this.testStorylineSync();
            await this.testFullFlow();
            
            console.log('✅ All tests completed successfully!');
        } catch (error) {
            console.error('❌ Test failed:', error);
        }
    }
};

// Auto-run basic test when script loads
if (window.CalcyGame && window.CalcyGameUtils?.isReady()) {
    console.log('🎮 Calcy Game test script loaded. Run CalcyGameTests.runAllTests() to test all functionality.');
} else {
    console.log('⏳ Waiting for Calcy Game to initialize...');
    setTimeout(() => {
        if (window.CalcyGameUtils?.isReady()) {
            console.log('🎮 Calcy Game ready for testing. Run CalcyGameTests.runAllTests() to test all functionality.');
        }
    }, 2000);
}
