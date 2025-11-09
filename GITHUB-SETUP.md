# GitHub Setup Guide for GameBoard2025

## Quick Setup Steps

### 1. Create GitHub Repository
1. Go to [github.com](https://github.com) and sign in
2. Click the "+" icon in the top right → "New repository"
3. **Repository name**: `GameBoard2025`
4. **Description**: `Calcy math dice game for Articulate Storyline with leaderboard`
5. **Visibility**: Choose Public or Private
6. **DO NOT** initialize with README, .gitignore, or license (we already have these)
7. Click "Create repository"

### 2. Connect Local Repository to GitHub

Choose one of these methods:

#### Method A: HTTPS (Recommended for most users)
```bash
cd c:\work\dl25\gameboard\output\GameBoard2025
git remote add origin https://github.com/YOUR_USERNAME/GameBoard2025.git
git branch -M main
git push -u origin main
```

#### Method B: SSH (If you have SSH keys set up)
```bash
cd c:\work\dl25\gameboard\output\GameBoard2025
git remote add origin git@github.com:YOUR_USERNAME/GameBoard2025.git
git branch -M main
git push -u origin main
```

### 3. Verify Upload
- Go to your repository on GitHub
- You should see all the GameBoard2025 files
- The main entry point is `story.html`

### 4. Connect to Vercel
1. Go to [vercel.com](https://vercel.com) and sign in
2. Click "Add New..." → "Project"
3. **Import Git Repository**: Select your GameBoard2025 repository
4. **Framework Preset**: Other (or leave as detected)
5. **Build Settings**: Leave defaults (no build needed)
6. Click "Deploy"

## Alternative: GitHub Desktop
If you prefer a GUI:
1. Install [GitHub Desktop](https://desktop.github.com/)
2. File → "Add Local Repository..."
3. Select `c:\work\dl25\gameboard\output\GameBoard2025`
4. Click "Publish repository"
5. Choose visibility and click "Publish"
6. Follow Vercel connection steps above

## Repository Structure
```
GameBoard2025/
├── story.html                 # Main game entry point
├── story_content/             # Storyline assets and game files
│   └── WebObjects/6b1hR5JR1SU/ # Calcy game implementation
├── vercel.json               # Vercel deployment config
├── package.json              # Project metadata
├── .gitignore                # Git ignore rules
└── README.md                 # Project documentation
```

## Next Steps
1. Push to GitHub using the commands above
2. Connect repository to Vercel
3. Deploy and test your live game!
4. Configure Supabase if using leaderboard features

## Troubleshooting
- **Authentication errors**: Make sure you're logged into GitHub CLI/Git
- **Permission denied**: Check repository visibility and your access
- **Push rejected**: Run `git pull origin main` then `git push origin main`

The repository is ready for deployment! All game features, assets, and configurations are included.
