@echo off
echo.
echo ========================================
echo  Oprire PostgreSQL pentru Events App
echo ========================================
echo.

echo Oprire containere...
docker-compose -f docker-compose.dev.yml down

if errorlevel 1 (
    echo [EROARE] Nu s-a putut opri PostgreSQL!
    pause
    exit /b 1
)

echo.
echo ========================================
echo  PostgreSQL oprit cu succes!
echo ========================================
echo.
echo Pentru a porni din nou PostgreSQL, ruleaza: start-postgres.bat
echo.
pause





