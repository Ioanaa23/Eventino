@echo off
echo.
echo ========================================
echo  Creare fisier .env pentru Events App
echo ========================================
echo.

if exist .env (
    echo [AVERTISMENT] Fisierul .env exista deja!
    echo.
    set /p OVERWRITE="Vrei sa il suprascrii? (Y/N): "
    if /i NOT "%OVERWRITE%"=="Y" (
        echo Operatiune anulata.
        pause
        exit /b 0
    )
)

echo Copiez .env.example -> .env...
copy .env.example .env >nul

if errorlevel 1 (
    echo [EROARE] Nu s-a putut crea fisierul .env!
    pause
    exit /b 1
)

echo.
echo ========================================
echo  Fisier .env creat cu succes!
echo ========================================
echo.
echo IMPORTANT: Editeaza .env si configureaza:
echo.
echo 1. DATABASE_URL - deja configurat pentru PostgreSQL local
echo 2. JWT_SECRET - schimba cu o cheie secreta puternica
echo 3. STRIPE_SECRET_KEY - adauga cheia Stripe (cand ai cont)
echo.
echo Pentru development, configuratia actuala este OK!
echo.
pause




