# Calcy Game Leaderboard Setup Guide

This guide will help you set up the Supabase leaderboard system for your Calcy math dice game.

## Prerequisites

1. A Supabase account (free tier available at https://supabase.com)
2. Basic understanding of Storyline variable management

## Step 1: Create Supabase Project

1. Go to https://supabase.com and create a new account or sign in
2. Create a new project
3. Wait for the project to be fully provisioned (this may take a few minutes)

## Step 2: Create the Leaderboard Table

1. In your Supabase dashboard, go to the **SQL Editor**
2. Create a new query and paste the following SQL:

```sql
-- Create the leaderboard table
CREATE TABLE calcy_leaderboard (
    id BIGSERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    score INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create unique index on name to prevent duplicates
CREATE UNIQUE INDEX idx_calcy_leaderboard_name ON calcy_leaderboard(name);

-- Create index on score for faster leaderboard queries
CREATE INDEX idx_calcy_leaderboard_score ON calcy_leaderboard(score DESC);

-- Enable Row Level Security (RLS)
ALTER TABLE calcy_leaderboard ENABLE ROW LEVEL SECURITY;

-- Create policy to allow public read access
CREATE POLICY "Allow public read access" ON calcy_leaderboard
    FOR SELECT USING (true);

-- Create policy to allow public insert/update access
CREATE POLICY "Allow public insert/update access" ON calcy_leaderboard
    FOR ALL USING (true);

-- Insert some sample data (optional)
INSERT INTO calcy_leaderboard (name, score) VALUES
    ('Alice', 850),
    ('Bob', 720),
    ('Charlie', 680),
    ('Diana', 590),
    ('Eve', 520);
```

3. Click **Run** to execute the SQL
4. Verify the table was created by going to **Table Editor** and checking for `calcy_leaderboard`

## Step 3: Get Your Supabase Credentials

1. In your Supabase dashboard, go to **Settings** → **API**
2. Copy the following values:
   - **Project URL** (looks like: `https://your-project-id.supabase.co`)
   - **anon/public key** (starts with `eyJ...`)

## Step 4: Configure the Leaderboard Service

1. Open `supabase-config.js` in your WebObjects folder
2. Replace the placeholder values with your actual Supabase credentials:

```javascript
const SUPABASE_CONFIG = {
    // Replace with your actual Supabase project URL
    url: 'https://your-project-id.supabase.co',
    
    // Replace with your actual Supabase anon/public key
    anonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
    
    // Table name (keep as is unless you changed it)
    tableName: 'calcy_leaderboard'
};
```

## Step 5: Integrate with Storyline

### Option A: Update your existing index.html

Add these script tags to your WebObject's `index.html` file **before** loading the game:

```html
<!-- Supabase CDN -->
<script src="https://unpkg.com/@supabase/supabase-js@2"></script>

<!-- Leaderboard Components -->
<script src="supabase-config.js"></script>
<script src="leaderboard-service.js"></script>
```

### Option B: Use the provided integration template

1. Copy the contents of `leaderboard-integration.html` 
2. Adapt it to your existing Storyline setup

## Step 6: Set Up Storyline Variables

Ensure your Storyline project has these variables:

### Required Variables (must exist):
- **CalcyName** (Text) - The player's name input
- **TotalScore** (Number) - The final game score

### Leaderboard Display Variables (will be set automatically):
- **TopName1** through **TopName10** (Text) - Top 10 player names
- **TopScore1** through **TopScore10** (Number) - Top 10 player scores

### Status Variables (optional, for feedback):
- **LeaderboardSubmitted** (True/False) - Whether score was submitted successfully
- **IsNewHighScore** (True/False) - Whether the player achieved a new personal best

## Step 7: Test the Integration

1. Use the test controls in `leaderboard-integration.html` to verify:
   - Score submission works
   - Leaderboard display updates
   - Game completion flow functions properly

2. Test in Storyline:
   - Set the `CalcyName` variable to a test name
   - Complete a game to trigger automatic leaderboard submission
   - Check that `TopName1`-`TopName10` and `TopScore1`-`TopScore10` are populated

## How It Works

### Automatic Integration
- When a game completes, the system automatically:
  1. Gets the player name from the `CalcyName` Storyline variable
  2. Gets the final score from the `TotalScore` variable
  3. Submits the score to Supabase (only if higher than existing score)
  4. Updates the top 10 leaderboard variables in Storyline

### Score Update Logic
- If a player name doesn't exist: Creates new record
- If a player name exists: Only updates if new score is higher
- Always retrieves and displays the current top 10 players

### Error Handling
- Graceful fallback if Supabase is unavailable
- Detailed console logging for debugging
- No game interruption if leaderboard fails

## Troubleshooting

### Common Issues

1. **"Supabase client not loaded" error**
   - Ensure the Supabase CDN script loads before your game scripts
   - Check browser network tab for failed script loads

2. **"Failed to initialize leaderboard service" error**
   - Verify your Supabase URL and API key are correct
   - Check that your Supabase project is active

3. **"Database error" messages**
   - Verify the table was created correctly
   - Check that RLS policies allow public access
   - Ensure the table name matches your configuration

4. **Leaderboard variables not updating in Storyline**
   - Verify variable names match exactly (case-sensitive)
   - Check browser console for JavaScript errors
   - Ensure `CalcyName` variable contains a valid string

### Debug Mode

Enable detailed logging by opening browser console (F12) and looking for:
- `Calcy Leaderboard Service loaded successfully`
- Score submission results
- Leaderboard update confirmations

## Security Notes

- The current setup uses public access for simplicity
- For production use, consider implementing user authentication
- Row Level Security (RLS) is enabled but set to allow public access
- API keys are client-side visible (normal for anon keys)

## Support

If you encounter issues:
1. Check the browser console for error messages
2. Verify all file paths and script loading order
3. Test with the provided HTML integration file first
4. Ensure Supabase project is active and accessible
