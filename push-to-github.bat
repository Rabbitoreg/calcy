@echo off
echo GameBoard2025 - GitHub Push Script
echo ====================================
echo.

REM Instructions for user
echo Before running this script:
echo 1. Create a new repository on GitHub named "GameBoard2025"
echo 2. Make sure it's empty (no README, .gitignore, or license)
echo 3. Copy your repository URL from GitHub
echo.

set /p repo_url="Enter your GitHub repository URL (HTTPS): "

echo.
echo Adding remote repository...
git remote add origin %repo_url%

echo.
echo Setting main branch...
git branch -M main

echo.
echo Pushing to GitHub...
git push -u origin main

echo.
echo ====================================
echo If successful, your repository is now on GitHub!
echo Next step: Connect it to Vercel for deployment.
echo ====================================
pause
