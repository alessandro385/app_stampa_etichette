# Applicazione per la Gestione e Stampa di Etichette

Questo progetto fornisce una soluzione completa per la gestione di un database di prodotti e la stampa di etichette personalizzate, ideale per attività nel settore alimentare e della ristorazione. L'applicazione è divisa in tre parti principali: un'interfaccia di stampa, un gestore di database e un modulo di analisi dati.

## Prerequisiti

Prima di iniziare, assicurati di avere installato sul tuo computer **Node.js** e **npm** (Node Package Manager). Se non li hai, puoi scaricarli e installarli dal sito ufficiale:

- [Scarica Node.js](https://nodejs.org/) (npm è incluso nell'installazione)

Per verificare che l'installazione sia andata a buon fine, puoi aprire un terminale (Prompt dei comandi o PowerShell) e digitare `node -v` e `npm -v`.

## Installazione

Segui questi semplici passaggi per installare e configurare l'applicazione:

1.  **Scarica il Progetto**: Scarica il progetto da questo repository GitHub cliccando sul pulsante verde "**Code**" in alto a destra e poi su "**Download ZIP**". Estrai il contenuto dello ZIP in una cartella a tua scelta sul tuo computer.

2.  **Installa le Dipendenze**: All'interno della cartella del progetto, troverai un file chiamato `install.bat`. Fai semplicemente **doppio click** su questo file. Si aprirà una finestra del terminale che scaricherà e installerà automaticamente tutte le dipendenze necessarie sia per l'applicazione principale che per il modulo di analisi dati.
    > Al termine, la finestra mostrerà un messaggio di "Installazione completata" e ti chiederà di premere un tasto per chiudersi.

## Avvio dell'Applicazione

Una volta completata l'installazione, sei pronto per avviare l'applicazione.

-   Fai **doppio click** sul file `start.bat` che trovi nella cartella principale del progetto.

Si aprirà un nuovo terminale che mostrerà i messaggi di avvio del server. Se tutto è andato a buon fine, vedrai dei messaggi che ti confermano che il server è in ascolto sulla porta 3000.

A questo punto, puoi accedere alle diverse parti dell'applicazione aprendo il tuo browser web (es. Chrome, Firefox) e navigando ai seguenti indirizzi:

-   **Interfaccia di Stampa**: `http://localhost:3000`
-   **Gestore Database**: `http://localhost:3000/db-manager`
-   **Analisi Dati**: `http://localhost:3000/data-analysis`

## Struttura del Database

Il database dell'applicazione è un singolo file SQLite che si trova in `data/products.db`. Questo file contiene tutte le informazioni sui prodotti, le etichette speciali e i log di stampa.
