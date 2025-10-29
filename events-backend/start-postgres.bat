@echo off
echo.
echo ========================================
echo  Pornire PostgreSQL pentru Events App
echo ========================================
echo.

echo Verificare Docker Desktop...
docker --version >nul 2>&1
if errorlevel 1 (
    echo [EROARE] Docker nu este instalat sau nu este in PATH!
    echo Te rog porneste Docker Desktop si incearca din nou.
    pause
    exit /b 1
)

echo Docker OK!
echo.

echo Pornire PostgreSQL + Redis cu Docker Compose...
docker-compose -f docker-compose.dev.yml up -d

if errorlevel 1 (
    echo [EROARE] Nu s-a putut porni PostgreSQL!
    echo Verifica Docker Desktop si incearca din nou.
    pause
    exit /b 1
)

echo.
echo ========================================
echo  PostgreSQL pornit cu succes!
echo ========================================
echo.
echo Host:     localhost
echo Port:     5432
echo Database: events_db
echo User:     events_user
echo Password: events_password
echo.
echo Verificare containere pornite...
docker ps --filter "name=events-postgres-dev"
echo.
echo Pentru a opri PostgreSQL, ruleaza: stop-postgres.bat
echo Pentru a vedea logs, ruleaza: docker-compose -f docker-compose.dev.yml logs -f
echo.
pause





