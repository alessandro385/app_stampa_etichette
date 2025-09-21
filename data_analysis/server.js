const express = require('express');
const path = require('path');
const bodyParser = require('body-parser');
const cors = require('cors');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3001;

// Verifica che la cartella data esista
const dataPath = path.join(__dirname, '../data');
if (!fs.existsSync(dataPath)) {
    console.error(`ERRORE: La cartella "data" non esiste al percorso: ${dataPath}`);
    console.error('Crea la cartella "data" nella directory principale del progetto');
} else {
    console.log(`Cartella "data" trovata al percorso: ${dataPath}`);
    
    // Verifica che il database esista
    const dbPath = path.join(dataPath, 'products.db');
    if (!fs.existsSync(dbPath)) {
        console.error(`ERRORE: Il database non esiste al percorso: ${dbPath}`);
    } else {
        console.log(`Database trovato al percorso: ${dbPath}`);
    }
}

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Middleware per il logging delle richieste
app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
    next();
});

// Servi i file statici
app.use(express.static(__dirname));

// Importa il router API
const apiRouter = require('./server/api');
app.use('/api/data-analysis', apiRouter);

// Route per la pagina principale
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, './index.html'));
});

// Gestione degli errori 404
app.use((req, res) => {
    console.log(`404 - Pagina non trovata: ${req.url}`);
    res.status(404).sendFile(path.join(__dirname, './404.html'));
});

// Gestione degli errori generici
app.use((err, req, res, next) => {
    console.error('Errore del server:', err);
    res.status(500).json({ error: 'Errore interno del server', details: err.message });
});

// Avvia il server solo se questo file è eseguito direttamente
if (require.main === module) {
    app.listen(PORT, '0.0.0.0', () => {
        console.log(`Server di analisi dati in esecuzione su http://0.0.0.0:${PORT}`);
        console.log(`Accedi all'applicazione da un browser all'indirizzo http://localhost:${PORT}`);
    });
}

module.exports = app; 