@echo off
setlocal

REM =============================================================
REM Storytelling stack launcher (Backend + Frontend + Image Model)
REM =============================================================

REM --- Paths (edit only if your folders move) ---
set "BACKEND_DIR=D:\Projects\Storytelling\Backend"
set "FRONTEND_DIR=D:\Projects\Storytelling\illusion-animator"
set "IMG_MODEL_DIR=D:\StableDiffusion\stable-diffusion-webui-forge"

REM --- Commands ---
set "BACKEND_CMD=uvicorn main:app --reload --host 0.0.0.0 --port 8000"
set "FRONTEND_CMD=npm run dev"
set "IMG_MODEL_CMD=webui-user.bat --api --cors-allow-origins \"*\""

if not exist "%BACKEND_DIR%" (
  echo [ERROR] Backend folder not found: %BACKEND_DIR%
  goto :end
)

if not exist "%FRONTEND_DIR%" (
  echo [ERROR] Frontend folder not found: %FRONTEND_DIR%
  goto :end
)

if not exist "%IMG_MODEL_DIR%" (
  echo [ERROR] Image model folder not found: %IMG_MODEL_DIR%
  goto :end
)

echo Starting Backend terminal...
start "Storytelling Backend" cmd /k "cd /d "%BACKEND_DIR%" && %BACKEND_CMD%"

timeout /t 1 /nobreak >nul

echo Starting Frontend terminal...
start "Storytelling Frontend" cmd /k "cd /d "%FRONTEND_DIR%" && %FRONTEND_CMD%"

timeout /t 1 /nobreak >nul

echo Starting Image Model terminal...
start "Storytelling Image Model" cmd /k "cd /d "%IMG_MODEL_DIR%" && %IMG_MODEL_CMD%"

echo.
echo All 3 terminals launched.

goto :eof

:end
echo.
echo Launcher stopped due to missing path(s).
pause
