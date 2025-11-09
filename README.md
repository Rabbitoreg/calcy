# GameBoard2025 - Calcy Math Dice Game

A web-based math dice game built for Articulate Storyline, featuring comprehensive gameplay mechanics, scoring system, and leaderboard integration.

## Features

- **Math Dice Gameplay**: Roll dice and create mathematical expressions
- **Character Movement**: Move along a game board based on expression results
- **Star System**: Collect bonus points at star positions
- **Rich Messaging**: Sweet Alert 2 integration for beautiful notifications
- **Leaderboard**: Supabase-powered global leaderboard system
- **Responsive Design**: Works on desktop and mobile devices

## Deployment to Vercel

### Prerequisites
- Vercel account (free at [vercel.com](https://vercel.com))
- Node.js installed (optional, for Vercel CLI)

### Method 1: Vercel CLI (Recommended)

1. **Install Vercel CLI** (if not already installed):
   ```bash
   npm i -g vercel
   ```

2. **Navigate to project directory**:
   ```bash
   cd c:\work\dl25\gameboard\output\GameBoard2025
   ```

3. **Login to Vercel**:
   ```bash
   vercel login
   ```

4. **Deploy**:
   ```bash
   vercel --prod
   ```

5. **Follow the prompts**:
   - Set up and deploy your project
   - Link to your Vercel account
   - Choose project settings
   - Deploy to production

### Method 2: Vercel Web Interface

1. **Go to [vercel.com](https://vercel.com)** and sign in
2. **Click "Add New..." → "Project"**
3. **Connect your Git repository** (if using Git) or **drag and drop** the GameBoard2025 folder
4. **Configure settings**:
   - Framework Preset: Other
   - Build Command: Leave empty
   - Output Directory: Leave empty
   - Install Command: Leave empty
5. **Click "Deploy"**

## Project Structure

```
GameBoard2025/
├── story.html                 # Main entry point
├── story_content/             # Storyline assets
│   ├── WebObjects/6b1hR5JR1SU/ # Calcy game files
│   │   ├── calcy-game-complete.js
│   │   ├── storyline-trigger.js
│   │   ├── supabase-config.js
│   │   ├── leaderboard-service.js
│   │   └── index.html
│   ├── frame.xml              # Storyline configuration
│   └── user.js                # Storyline runtime
├── html5/                     # HTML5 assets
├── package.json               # Project metadata
├── vercel.json               # Vercel configuration
└── README.md                 # This file
```

## Configuration

### Vercel Configuration
- `vercel.json` configures static file serving
- Routes root `/` to `story.html`
- Optimized caching headers for different file types

### Game Configuration
- Game settings in `story_content/WebObjects/6b1hR5JR1SU/storyline-trigger.js`
- Supabase leaderboard config in `supabase-config.js`
- Math expression parsing in `mathcalc.js`

## Post-Deployment

1. **Test the deployed application** by visiting your Vercel URL
2. **Configure Supabase** if using the leaderboard feature:
   - Set up your Supabase project
   - Update `supabase-config.js` with your credentials
   - Run the SQL setup script from `LEADERBOARD-SETUP.md`

## Support

This is a static Articulate Storyline export with custom JavaScript enhancements. For issues related to:
- **Game functionality**: Check the JavaScript console
- **Storyline content**: Verify the original Storyline project
- **Deployment**: Check Vercel deployment logs

## License

This project contains custom JavaScript code for the Calcy math game. The underlying Storyline content is subject to Articulate's licensing terms.
