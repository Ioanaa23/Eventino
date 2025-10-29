@echo off
echo.
echo ========================================
echo  Setup Baza de Date - Events App
echo ========================================
echo.

echo Verificare Node.js...
node --version >nul 2>&1
if errorlevel 1 (
    echo [EROARE] Node.js nu este instalat!
    echo Instaleaza Node.js de la: https://nodejs.org/
    pause
    exit /b 1
)

echo Node.js OK!
echo.

echo Verificare npm packages...
if not exist "node_modules\" (
    echo Instalare dependinte...
    call npm install
    if errorlevel 1 (
        echo [EROARE] Nu s-au putut instala dependintele!
        pause
        exit /b 1
    )
)

echo.
echo Generare Prisma Client...
call npm run prisma:generate

if errorlevel 1 (
    echo [EROARE] Nu s-a putut genera Prisma Client!
    pause
    exit /b 1
)

echo.
echo Rulare migratii Prisma...
call npm run prisma:migrate

if errorlevel 1 (
    echo [EROARE] Nu s-au putut rula migratiile!
    echo.
    echo POSIBILE CAUZE:
    echo 1. PostgreSQL nu este pornit - ruleaza start-postgres.bat
    echo 2. DATABASE_URL gresit in .env
    echo 3. Portul 5432 este folosit de alt proces
    pause
    exit /b 1
)

echo.
echo ========================================
echo  Baza de date este gata!
echo ========================================
echo.
echo Pentru a vizualiza datele:
echo   npm run prisma:studio
echo.
echo Pentru a porni serverul:
echo   npm run dev
echo.
pause





