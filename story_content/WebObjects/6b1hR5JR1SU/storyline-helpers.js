/**
 * Storyline Helper Functions
 * These functions are called by Storyline triggers and need to be globally available
 */

// Format number with commas and update Storyline variable
function showNumber(sourceVar, targetVar, defaultValue = 0) {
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
}

// Calculate and update money display
function calculateNow() {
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
        player.SetVar("TotalScoret", showNumber("TotalScore", "TotalScoret", 0));
        
        // Update formatted text versions
        showNumber("GMoney", "GMoneyt", 0);
        showNumber("GStar", "GStart", 0);
        
        console.log('calculateNow: GMoney=', money, 'GStar=', star, 'Total=', total);
        
    } catch (error) {
        console.error('calculateNow error:', error);
    }
}

// Make functions globally available
window.showNumber = showNumber;
window.calculateNow = calculateNow;

console.log('Storyline helper functions loaded');
