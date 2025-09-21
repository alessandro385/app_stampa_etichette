@echo off
echo Installazione delle dipendenze in corso...

REM Installa le dipendenze della root principale (server)
echo.
echo Installazione dipendenze del server...
call npm install

REM Controlla se l'installazione precedente ha avuto successo
if %errorlevel% neq 0 (
    echo Errore durante l'installazione delle dipendenze del server.
    pause
    exit /b %errorlevel%
)

REM Installa le dipendenze del modulo di analisi dati
echo.
echo Installazione dipendenze del modulo di analisi dati...
cd data_analysis
call npm install
cd ..

REM Controlla se l'installazione del modulo di analisi ha avuto successo
if %errorlevel% neq 0 (
    echo Errore durante l'installazione delle dipendenze di data-analysis.
    pause
    exit /b %errorlevel%
)

echo.
echo ---
echo Installazione completata con successo!
echo Ora puoi avviare l'applicazione eseguendo il file start.bat.
echo ---
pause
