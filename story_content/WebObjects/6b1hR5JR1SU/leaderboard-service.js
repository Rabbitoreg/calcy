/**
 * Calcy Game Leaderboard Service
 * Handles all Supabase database operations for the leaderboard
 */

(function () {
    'use strict';
  
    // Prevent multiple initializations
    if (window.CalcyLeaderboard) {
      console.log('Calcy Leaderboard already loaded');
      return;
    }
  
    class CalcyLeaderboard {
      constructor() {
        this.supabase = null;
        this.initialized = false;
        this.config = window.SUPABASE_CONFIG || {
          url: 'https://your-project-id.supabase.co',
          anonKey: 'your-anon-key-here',
          tableName: 'calcy_leaderboard',
        };
      }
  
      // --- Name sanitizer/validator (shared) ---
      static sanitizePlayerName(raw) {
        let s = (raw ?? '').normalize('NFKC').trim();
        s = s.replace(/\s+/g, ' '); // collapse internal whitespace
        s = s.replace(/[\u0000-\u001F\u007F]/g, ''); // strip control chars
  
        // Allow letters, numbers, spaces and . , ' _ -
        // Limit to 1–64 chars
        const ok = /^[\p{L}\p{N} .,'_-]{1,64}$/u.test(s);
        if (!ok) throw new Error('invalid');
        return s;
      }
  
      /**
       * Initialize Supabase client
       */
      async init() {
        if (this.initialized) {
          return true;
        }
  
        try {
          // Check if Supabase is loaded
          if (typeof supabase === 'undefined') {
            console.error('Supabase client not loaded. Please include the Supabase CDN script.');
            return false;
          }
  
          // Create Supabase client
          this.supabase = supabase.createClient(this.config.url, this.config.anonKey);
          this.initialized = true;
  
          console.log('Calcy Leaderboard initialized successfully');
          return true;
        } catch (error) {
          console.error('Failed to initialize Supabase:', error);
          return false;
        }
      }
  
      /**
       * Submit a player's score to the leaderboard.
       * Only updates if the new score is higher than the existing score.
       *
       * @param {string} playerName - The player's name
       * @param {number} score - The player's score (non-negative, finite)
       * @returns {Promise<{success: boolean, message: string, isNewRecord?: boolean, previousScore?: number, newScore?: number, currentScore?: number, submittedScore?: number}>}
       */
      async submitScore(playerName, score) {
        // Ensure service is initialized
        if (!this.initialized) {
          const initSuccess = await this.init();
          if (!initSuccess) {
            return { success: false, message: 'Failed to initialize leaderboard service' };
          }
        }
  
        // Basic input checks
        if (typeof playerName !== 'string' || playerName.trim() === '') {
          return { success: false, message: 'Player name is required' };
        }
        if (!Number.isFinite(score) || score < 0) {
          return { success: false, message: 'Invalid score value' };
        }
  
        // Sanitize/validate name
        let cleanName;
        try {
          cleanName = CalcyLeaderboard.sanitizePlayerName(playerName);
        } catch {
          return {
            success: false,
            message: "Please use 1–64 characters: letters, numbers, spaces, and . , ' _ -",
          };
        }
  
        try {
          // Check if player already exists (no error thrown when empty)
          const { data: existingPlayer, error: fetchError } = await this.supabase
            .from(this.config.tableName)
            .select('*')
            .eq('name', cleanName)
            .maybeSingle();
  
          if (fetchError) {
            console.error('Error checking existing player:', fetchError);
            return { success: false, message: 'Database error while checking existing score' };
          }
  
          // If exists → update only on higher score
          if (existingPlayer) {
            const prev = Number(existingPlayer.score) || 0;
  
            if (score > prev) {
              const { data, error } = await this.supabase
                .from(this.config.tableName)
                .update({
                  score,
                  updated_at: new Date().toISOString(),
                })
                .eq('name', cleanName)
                .select()
                .maybeSingle();
  
              if (error) {
                console.error('Error updating score:', error);
                return { success: false, message: 'Failed to update score in database' };
              }
  
              const result = {
                success: true,
                message: `New high score! Updated ${cleanName}'s score from ${prev} to ${score}`,
                isNewRecord: true,
                previousScore: prev,
                newScore: score,
              };
              console.log('Score submission result:', result);
              return result;
            }
  
            // Not higher → no update
            const result = {
              success: true,
              message: `Score ${score} is not higher than existing score ${existingPlayer.score}`,
              isNewRecord: false,
              currentScore: existingPlayer.score,
              submittedScore: score,
            };
            console.log('Score submission result:', result);
            return result;
          }
  
          // New player → insert
          const nowIso = new Date().toISOString();
          const { data: inserted, error: insertError } = await this.supabase
            .from(this.config.tableName)
            .insert([
              {
                name: cleanName,
                score,
                created_at: nowIso,
                updated_at: nowIso,
              },
            ])
            .select()
            .maybeSingle();
  
          if (insertError) {
            console.error('Error inserting new score:', insertError);
            return { success: false, message: 'Failed to save score to database' };
          }
  
          const result = {
            success: true,
            message: `Welcome ${cleanName}! Your score of ${score} has been saved to the leaderboard`,
            isNewRecord: true,
            newScore: score,
          };
          console.log('Score submission result:', result);
          return result;
        } catch (error) {
          console.error('Unexpected error submitting score:', error);
          return { success: false, message: 'Unexpected error occurred while saving score' };
        }
      }
  
      /**
       * Get the top 10 players from the leaderboard
       *
       * @returns {Promise<{success: boolean, data?: Array, message: string}>}
       */
      async getTopPlayers() {
        if (!this.initialized) {
          const initSuccess = await this.init();
          if (!initSuccess) {
            return { success: false, message: 'Failed to initialize leaderboard service' };
          }
        }
  
        try {
          const { data, error } = await this.supabase
            .from(this.config.tableName)
            .select('name, score, updated_at')
            .order('score', { ascending: false })
            .order('updated_at', { ascending: false }) // stable ordering for ties
            .limit(10);
  
          if (error) {
            console.error('Error fetching top players:', error);
            return { success: false, message: 'Failed to fetch leaderboard data' };
          }
  
          console.log('Top players fetched:', data);
          return {
            success: true,
            data: data || [],
            message: `Retrieved ${data?.length || 0} players from leaderboard`,
          };
        } catch (error) {
          console.error('Unexpected error fetching top players:', error);
          return { success: false, message: 'Unexpected error occurred while fetching leaderboard' };
        }
      }
  
      /**
       * Update Storyline variables with top 10 leaderboard data
       * Sets TopName1-TopName10 and TopScore1-TopScore10 variables
       *
       * @returns {Promise<{success: boolean, message: string}>}
       */
      async updateStorylineLeaderboard() {
        const topPlayersResult = await this.getTopPlayers();
  
        if (!topPlayersResult.success) {
          return topPlayersResult;
        }
  
        const players = topPlayersResult.data || [];
  
        try {
          // Clear all leaderboard variables first
          for (let i = 1; i <= 10; i++) {
            this.setSLVar(`TopName${i}`, '');
            this.setSLVar(`TopScore${i}`, 0);
          }
  
          // Set variables for actual players
          players.forEach((player, index) => {
            const rank = index + 1;
            // Avoid any DOM injection issues later by treating as plain text downstream
            const safeName = String(player.name ?? '');
            const safeScore = Number(player.score) || 0;
  
            this.setSLVar(`TopName${rank}`, safeName);
            this.setSLVar(`TopScore${rank}`, safeScore);
          });
  
          console.log(`Updated Storyline leaderboard variables for ${players.length} players`);
          return {
            success: true,
            message: `Updated leaderboard variables for ${players.length} players`,
          };
        } catch (error) {
          console.error('Error updating Storyline variables:', error);
          return { success: false, message: 'Failed to update Storyline leaderboard variables' };
        }
      }
  
      /**
       * Helper method to set Storyline variables
       */
      setSLVar(name, value) {
        if (typeof GetPlayer !== 'undefined') {
          try {
            GetPlayer().SetVar(name, value);
          } catch (e) {
            console.warn(`Failed to set Storyline variable ${name}:`, e);
          }
        } else {
          // Development mode - store in sessionStorage
          try {
            sessionStorage.setItem(`SL_${name}`, JSON.stringify(value));
            console.log(`[DEV] Set SL var ${name} =`, value);
          } catch (e) {
            console.warn('[DEV] sessionStorage unavailable; skipping SetVar fallback');
          }
        }
      }
  
      /**
       * Helper method to get Storyline variables
       */
      getSLVar(name) {
        if (typeof GetPlayer !== 'undefined') {
          try {
            return GetPlayer().GetVar(name);
          } catch (e) {
            console.warn(`Failed to get Storyline variable ${name}:`, e);
            return null;
          }
        } else {
          // Development mode - get from sessionStorage
          try {
            const stored = sessionStorage.getItem(`SL_${name}`);
            return stored ? JSON.parse(stored) : null;
          } catch {
            return null;
          }
        }
      }
  
      /**
       * Get a player's rank based on their best score
       *
       * @param {string} playerName - The player's name to look up
       * @returns {Promise<{success: boolean, rank: number, message: string, playerScore?: number, totalPlayers?: number}>}
       */
      async getPlayerRank(playerName) {
        if (!this.initialized) {
          const initSuccess = await this.init();
          if (!initSuccess) {
            return { success: false, rank: -1, message: 'Failed to initialize leaderboard service' };
          }
        }
  
        if (typeof playerName !== 'string' || playerName.trim() === '') {
          return { success: false, rank: -1, message: 'Player name is required' };
        }
  
        // Sanitize/validate name
        let cleanName;
        try {
          cleanName = CalcyLeaderboard.sanitizePlayerName(playerName);
        } catch {
          return {
            success: false,
            rank: -1,
            message: "Please use 1–64 characters: letters, numbers, spaces, and . , ' _ -",
          };
        }
  
        try {
          // 1) Get player's score
          const { data: playerData, error: playerError } = await this.supabase
            .from(this.config.tableName)
            .select('score')
            .eq('name', cleanName)
            .maybeSingle();
  
          if (playerError) {
            console.error('Error fetching player data:', playerError);
            return { success: false, rank: -1, message: 'Database error while fetching player data' };
          }
  
          if (!playerData) {
            return {
              success: true,
              rank: -1,
              message: `Player "${cleanName}" not found in leaderboard`,
            };
          }
  
          const playerScore = Number(playerData.score) || 0;
  
          // 2) Count how many players have a higher score
          const { count: higherScoreCount, error: countError } = await this.supabase
            .from(this.config.tableName)
            .select('*', { count: 'exact', head: true })
            .gt('score', playerScore);
  
          if (countError) {
            console.error('Error counting higher scores:', countError);
            return { success: false, rank: -1, message: 'Database error while calculating rank' };
          }
  
          // 3) Get total number of players for context (non-critical)
          let totalPlayers;
          const { count: totalCount, error: totalError } = await this.supabase
            .from(this.config.tableName)
            .select('*', { count: 'exact', head: true });
  
          if (!totalError) {
            totalPlayers = totalCount ?? undefined;
          } else {
            console.warn('Could not fetch total players (non-critical):', totalError);
          }
  
          // Rank is number of players with higher scores + 1
          const rank = (higherScoreCount || 0) + 1;
  
          console.log(`Player rank calculated: ${cleanName} is rank ${rank} with score ${playerScore}`);
  
          return {
            success: true,
            rank,
            message: `${cleanName} is ranked #${rank} with score ${playerScore}`,
            playerScore,
            totalPlayers,
          };
        } catch (error) {
          console.error('Unexpected error getting player rank:', error);
          return { success: false, rank: -1, message: 'Unexpected error occurred while getting player rank' };
        }
      }
  
      /**
       * Complete leaderboard workflow: submit score and update leaderboard display
       * This is the main method to call when a game is completed
       *
       * @param {string} playerName - The player's name (from CalcyName variable)
       * @param {number} finalScore - The player's final score
       * @returns {Promise<{success: boolean, message: string, scoreResult?: object, leaderboardResult?: object}>}
       */
      async handleGameCompletion(playerName, finalScore) {
        console.log(`Handling game completion for ${playerName} with score ${finalScore}`);
  
        // Pull from Storyline if not provided; coerce score to number defensively
        const nameToUse =
          typeof playerName === 'string' && playerName.trim() !== ''
            ? playerName
            : (this.getSLVar('CalcyName') ?? '');
  
        const scoreRaw =
          Number.isFinite(finalScore) && finalScore >= 0
            ? finalScore
            : Number(this.getSLVar('TotalScore'));
  
        const scoreToUse = Number.isFinite(scoreRaw) && scoreRaw >= 0 ? scoreRaw : 0;
  
        // Submit the score
        const scoreResult = await this.submitScore(nameToUse, scoreToUse);
  
        // Update the leaderboard display regardless of score submission result
        const leaderboardResult = await this.updateStorylineLeaderboard();
  
        return {
          success: scoreResult.success && leaderboardResult.success,
          message: `Score: ${scoreResult.message}. Leaderboard: ${leaderboardResult.message}`,
          scoreResult,
          leaderboardResult,
        };
      }
    }
  
    // Create global instance
    window.CalcyLeaderboard = new CalcyLeaderboard();
  
    // Global helper functions for Storyline
    window.submitToLeaderboard = async function (playerName, score) {
      try {
        const result = await window.CalcyLeaderboard.submitScore(playerName, score);
        console.log('Submit to leaderboard result:', result);
        return result;
      } catch (error) {
        console.error('Error in submitToLeaderboard:', error);
        return { success: false, message: 'Unexpected error submitting to leaderboard' };
      }
    };
  
    window.updateLeaderboardDisplay = async function () {
      try {
        const result = await window.CalcyLeaderboard.updateStorylineLeaderboard();
        console.log('Update leaderboard display result:', result);
        return result;
      } catch (error) {
        console.error('Error in updateLeaderboardDisplay:', error);
        return { success: false, message: 'Unexpected error updating leaderboard display' };
      }
    };
  
    // Storyline-friendly version that refreshes top 10 leaderboard on demand
    window.refreshLeaderboard = function () {
      console.log('Refreshing top 10 leaderboard...');
  
      // Set loading state for all leaderboard variables
      if (typeof GetPlayer !== 'undefined') {
        const player = GetPlayer();
        for (let i = 1; i <= 10; i++) {
          player.SetVar(`TopName${i}`, 'Loading...');
          player.SetVar(`TopScore${i}`, -999); // -999 indicates loading
        }
      }
  
      // Handle the async operation
      window
        .updateLeaderboardDisplay()
        .then((result) => {
          console.log('Leaderboard refresh completed:', result.message);
          // Variables are already set by updateStorylineLeaderboard()
        })
        .catch((error) => {
          console.error('Error refreshing leaderboard:', error);
          // Set error state
          if (typeof GetPlayer !== 'undefined') {
            const player = GetPlayer();
            for (let i = 1; i <= 10; i++) {
              player.SetVar(`TopName${i}`, 'Error');
              player.SetVar(`TopScore${i}`, -1); // -1 indicates error
            }
          }
        });
  
      console.log('Leaderboard refresh initiated - variables will update when complete');
    };
  
    window.handleGameCompletion = async function (playerName, finalScore) {
      try {
        // Get values from Storyline if not provided
        if (!playerName) {
          playerName = window.CalcyLeaderboard.getSLVar('CalcyName');
        }
        if (!finalScore && finalScore !== 0) {
          finalScore = window.CalcyLeaderboard.getSLVar('TotalScore');
        }
  
        console.log(`Handling game completion: ${playerName}, ${finalScore}`);
  
        const result = await window.CalcyLeaderboard.handleGameCompletion(playerName, Number(finalScore));
        console.log('Game completion result:', result);
        return result;
      } catch (error) {
        console.error('Error in handleGameCompletion:', error);
        return { success: false, message: 'Unexpected error handling game completion' };
      }
    };
  
    window.getPlayerRankByName = async function (playerName) {
      try {
        // Get player name from Storyline if not provided
        if (!playerName) {
          playerName = window.CalcyLeaderboard.getSLVar('CalcyName');
        }
  
        console.log(`Getting rank for player: ${playerName}`);
  
        const result = await window.CalcyLeaderboard.getPlayerRank(playerName);
        console.log('Player rank result:', result);
  
        // Return the result object (-1 if player not found)
        return result;
      } catch (error) {
        console.error('Error in getPlayerRankByName:', error);
        return { success: false, rank: -1, playerScore: -1, message: 'Unexpected error' };
      }
    };
  
    // Storyline-friendly version that handles the promise and sets a variable
    window.getPlayerRankAndSetVar = function (playerName, targetVariable, targetScoreVariable) {
      const targetVar = targetVariable || 'PlayerRank';
      const targetScoreVar = targetScoreVariable || 'CurrentScore';
      console.log('Player name: ', playerName);
  
      // Set initial loading state
      if (typeof GetPlayer !== 'undefined') {
        GetPlayer().SetVar(targetVar, -999); // -999 indicates loading
      }
  
      // Handle the async operation
      window
        .getPlayerRankByName(playerName)
        .then((result) => {
          console.log('Result: ', result);
          console.log(`Setting ${targetVar} to ${result.rank}`);
          if (typeof GetPlayer !== 'undefined') {
            GetPlayer().SetVar(targetVar, result.rank);
          }
  
          console.log(`Setting ${targetScoreVar} to ${result.playerScore}`);
          if (typeof GetPlayer !== 'undefined') {
            GetPlayer().SetVar(targetScoreVar, result.playerScore);
          }
        })
        .catch((error) => {
          console.error('Error getting player rank:', error);
          if (typeof GetPlayer !== 'undefined') {
            GetPlayer().SetVar(targetVar, -1); // -1 indicates error/not found
          }
        });
  
      console.log(`Initiated rank lookup for ${playerName}, will update ${targetVar} when complete`);
    };
  
    console.log('Calcy Leaderboard Service loaded successfully');
  })();
  