@echo off
title Avvio Applicazione Etichette

echo Avvio applicazione in corso...
echo.

:: Avvia il server
start cmd /c "cd server && node server.js"

:: Attendi 2 secondi
ping 127.0.0.1 -n 3 > nul

:: Apri il browser
start http://localhost:3000

echo.
echo Server avviato! L'applicazione dovrebbe aprirsi nel browser.
echo Per terminare, chiudi questa finestra e la finestra del server.
echo.