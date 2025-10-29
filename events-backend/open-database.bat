@echo off
echo.
echo ========================================
echo  Deschidere Prisma Studio - Events App
echo ========================================
echo.

echo Verificare Node.js...
node --version >nul 2>&1
if errorlevel 1 (
    echo [EROARE] Node.js nu este instalat!
    pause
    exit /b 1
)

echo Node.js OK!
echo.

echo Verificare PostgreSQL...
docker ps --filter "name=events-postgres-dev" --format "{{.Names}}" | findstr "events-postgres-dev" >nul 2>&1

if errorlevel 1 (
    echo [AVERTISMENT] PostgreSQL nu este pornit!
    echo.
    set /p START_PG="Vrei sa pornesc PostgreSQL? (Y/N): "
    if /i "%START_PG%"=="Y" (
        echo Pornire PostgreSQL...
        docker-compose -f docker-compose.dev.yml up -d
        echo Asteptare 5 secunde pentru PostgreSQL...
        timeout /t 5 /nobreak >nul
    )
)

echo.
echo ========================================
echo  Deschidere Prisma Studio
echo ========================================
echo.
echo Prisma Studio se va deschide la:
echo   http://localhost:5555
echo.
echo Apasa Ctrl+C pentru a opri.
echo.

call npm run prisma:studio





