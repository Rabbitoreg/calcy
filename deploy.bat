@echo off
echo Deploying GameBoard2025 to Vercel...
echo.

REM Check if Vercel CLI is installed
where vercel >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo Vercel CLI not found. Installing...
    npm i -g vercel
    if %ERRORLEVEL% NEQ 0 (
        echo Failed to install Vercel CLI. Please install manually:
        echo npm i -g vercel
        pause
        exit /b 1
    )
)

echo Vercel CLI found. Starting deployment...
echo.

REM Deploy to production
vercel --prod

echo.
echo Deployment complete! Check the output above for your Vercel URL.
pause
