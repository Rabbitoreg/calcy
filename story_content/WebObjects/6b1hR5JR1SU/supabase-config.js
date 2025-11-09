/**
 * Supabase Configuration for Calcy Game Leaderboard
 * 
 * IMPORTANT: Replace these values with your actual Supabase project credentials
 * You can find these in your Supabase project dashboard under Settings > API
 */

const SUPABASE_CONFIG = {
    // Replace with your Supabase project URL
    url: 'https://pwiqvbbzhhykwnvgfesh.supabase.co',
    
    // Replace with your Supabase anon/public key
    anonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InB3aXF2YmJ6aGh5a3dudmdmZXNoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTUwNDA4MDIsImV4cCI6MjA3MDYxNjgwMn0.djWVEL4ERWzMSyqfpp_wzzvigcq0WIjoFA6FnRVtzrI',
    
    // Table name for leaderboard
    tableName: 'calcy_leaderboard'
};

// Export for use in other files
if (typeof module !== 'undefined' && module.exports) {
    module.exports = SUPABASE_CONFIG;
} else {
    window.SUPABASE_CONFIG = SUPABASE_CONFIG;
}
