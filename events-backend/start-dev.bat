@echo off
echo.
echo ========================================
echo  Pornire Server Development - Events App
echo ========================================
echo.

echo Verificare PostgreSQL...
docker ps --filter "name=events-postgres-dev" --format "{{.Names}}" | findstr "events-postgres-dev" >nul 2>&1

if errorlevel 1 (
    echo [AVERTISMENT] PostgreSQL nu este pornit!
    echo.
    set /p START_PG="Vrei sa pornesc PostgreSQL? (Y/N): "
    if /i "%START_PG%"=="Y" (
        echo Pornire PostgreSQL...
        call start-postgres.bat
    ) else (
        echo Te rog porneste PostgreSQL cu: start-postgres.bat
        pause
        exit /b 1
    )
)

echo PostgreSQL OK!
echo.

echo Verificare node_modules...
if not exist "node_modules\" (
    echo Instalare dependinte...
    call npm install
)

echo.
echo ========================================
echo  Pornire Server pe http://localhost:3000
echo ========================================
echo.
echo Hot reload activat - modificarile vor fi automat incarcate!
echo Apasa Ctrl+C pentru a opri serverul.
echo.

call npm run dev





