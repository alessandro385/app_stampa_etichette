const express = require('express');
const cors = require('cors');
const path = require('path');
const ThermalPrinter = require('node-thermal-printer').printer;
const PrinterTypes = require('node-thermal-printer').types;
const { exec } = require('child_process');
const { loadODSFile } = require('./fileLoader');
const fs = require('fs').promises;
const XLSX = require('xlsx');
const db = require('./database');
const bodyParser = require('body-parser');

const app = express();
const PORT = process.env.PORT || 3000;

// Configura CORS prima di qualsiasi altra middleware
app.use(cors());

// Configura il parsing del JSON
app.use(express.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Assicurati che la cartella data esista
const dataDir = path.join(__dirname, '../data');
fs.mkdir(dataDir, { recursive: true }).catch(console.error);

const filePath = path.join(dataDir, 'etichette_chef.ods');

// Importa e usa il router dell'API di analisi dati
const dataAnalysisRouter = require('../data_analysis/server/api');
app.use('/api/data-analysis', dataAnalysisRouter);

// Servi i file statici dell'applicazione di analisi dati
app.use('/data-analysis', express.static(path.join(__dirname, '../data_analysis')));

// Endpoint per reindirizzare alla pagina di analisi dati
app.get('/data-analysis', (req, res) => {
    console.log('Richiesta per /data-analysis ricevuta');
    res.sendFile(path.join(__dirname, '../data_analysis/index.html'));
});

// Servi i file statici dalla cartella client
app.use(express.static(path.join(__dirname, '../client')));

// Servi i file statici dalla cartella db-manager
app.use('/db-manager', express.static(path.join(__dirname, '../db-manager')));

// Servi specificamente la cartella assets
app.use('/assets', express.static(path.join(__dirname, '../client/assets')));

// Endpoint per la home page
app.get('/', (req, res) => {
    console.log('Richiesta per la home page ricevuta');
    res.sendFile(path.join(__dirname, '../client/index.html'));
});

// Funzione per ottenere i dettagli della stampante su Windows
function getPrinterDetails() {
    return new Promise((resolve, reject) => {
        exec('wmic printer get name', (error, stdout, stderr) => {
            if (error) {
                console.error('Errore nel rilevamento stampanti:', error);
                reject(error);
                return;
            }

            const printers = stdout
                .split('\n')
                .slice(1) // Rimuove l'intestazione
                .map(line => line.trim())
                .filter(line => line && line.toLowerCase().includes('zebra'))
                .map(name => ({
                    name: name,
                    port: 'USB',
                    manufacturer: 'Zebra',
                    description: name
                }));

            console.log('Stampanti trovate:', printers);
            resolve(printers);
        });
    });
}

// Endpoint per ottenere la lista delle stampanti
app.get('/printers', async (req, res) => {
    try {
        const printers = await getPrinterDetails();
        res.json({ printers });
    } catch (error) {
        console.error('Errore endpoint /printers:', error);
        res.status(500).json({ error: error.message });
    }
});

// Endpoint per la stampa
app.post('/print', async (req, res) => {
    const { printerInfo } = req.body;
    
    try {
        const printer = new ThermalPrinter({
            type: PrinterTypes.ZEBRA,
            interface: printerInfo.name, // Usa il nome della stampante Windows
            options: {
                timeout: 1000,
                width: 80 // Regola in base alla tua stampante
            }
        });

        const isConnected = await printer.isPrinterConnected();
        if (!isConnected) {
            throw new Error('Printer not connected');
        }

        printer.alignCenter();
        printer.println("Hello World");
        await printer.execute();
        
        res.json({ success: true, message: 'Printed successfully' });
    } catch (error) {
        console.error('Errore di stampa:', error);
        res.status(500).json({ success: false, message: error.message });
    }
});

// Endpoint di debug per vedere tutte le stampanti Windows
app.get('/debug-printers', (req, res) => {
    exec('wmic printer get name,portname', (error, stdout, stderr) => {
        if (error) {
            res.status(500).json({ error: error.message });
            return;
        }
        const printers = stdout.split('\n')
            .slice(1)
            .map(line => line.trim())
            .filter(line => line);
        res.json({ printers });
    });
});

// Funzione per salvare i dati nel file ODS
async function saveToODS(data) {
    try {
        const filePath = path.join(dataDir, 'etichette_chef.ods');
        
        // Crea la directory se non esiste
        await fs.mkdir(dataDir, { recursive: true });
        
        let workbook;
        let products = [];
        
        try {
            workbook = XLSX.readFile(filePath);
            const sheet = workbook.Sheets[workbook.SheetNames[0]];
            products = XLSX.utils.sheet_to_json(sheet);
        } catch (error) {
            workbook = XLSX.utils.book_new();
            workbook.SheetNames.push('Sheet1');
            workbook.Sheets['Sheet1'] = XLSX.utils.json_to_sheet([]);
        }

        const index = products.findIndex(p => p.Codice === data.Codice);
        if (index >= 0) {
            products[index] = { ...products[index], ...data };
        } else {
            products.push(data);
        }

        const newSheet = XLSX.utils.json_to_sheet(products);
        workbook.Sheets['Sheet1'] = newSheet;
        XLSX.writeFile(workbook, filePath);
        
        return true;
    } catch (error) {
        console.error('Errore nel salvataggio:', error);
        throw error;
    }
}

// Rotte API
app.get('/api/products', (req, res) => {
    db.all('SELECT * FROM products ORDER BY Codice', (err, rows) => {
        if (err) {
            console.error('Errore nel recupero dei prodotti:', err);
            return res.status(500).json({ error: 'Errore nel recupero dei prodotti dal database' });
        }
        res.json(rows);
    });
});

// GET - Ottieni un singolo prodotto
app.get('/api/products/:id', (req, res) => {
    const productId = req.params.id;
    db.get('SELECT * FROM products WHERE Codice = ?', [productId], (err, row) => {
        if (err) {
            console.error('Errore nel recupero del prodotto:', err);
            return res.status(500).json({ error: 'Errore nel recupero del prodotto dal database' });
        }
        if (!row) {
            return res.status(404).json({ error: 'Prodotto non trovato' });
        }
        res.json(row);
    });
});

// POST - Crea un nuovo prodotto
app.post('/api/products', (req, res) => {
    const productData = req.body;
    const fields = Object.keys(productData);
    const values = Object.values(productData);

    if (fields.length === 0) {
        return res.status(400).json({ error: 'Nessun dato fornito per creare il prodotto.' });
    }

    const placeholders = values.map(() => '?').join(', ');
    const sql = `INSERT INTO products (${fields.join(', ')}) VALUES (${placeholders})`;

    db.run(sql, values, function(err) {
        if (err) {
            console.error('Errore SQL durante POST /api/products:', err);
             // Controlla errori specifici come vincoli UNIQUE
             if (err.code === 'SQLITE_CONSTRAINT_PRIMARYKEY' || (err.code === 'SQLITE_CONSTRAINT' && err.message.includes('UNIQUE constraint failed: products.Codice'))) {
                 return res.status(409).json({ error: `Il codice prodotto '${productData.Codice}' esiste già.` }); // 409 Conflict
             }
             if (err.code === 'SQLITE_CONSTRAINT_NOTNULL') {
                 return res.status(400).json({ error: `Campo obbligatorio mancante: ${err.message}` }); // 400 Bad Request
             }
             // Errore generico SQL (come il syntax error che avevamo prima)
             return res.status(500).json({ error: `Errore durante la creazione del prodotto: ${err.message}` });
        }
        // Restituisce il prodotto appena creato (o almeno l'ID)
        // Nota: this.lastID non funziona con chiavi primarie TEXT, restituiamo i dati inviati
        console.log(`Prodotto creato con Codice: ${productData.Codice}`);
        res.status(201).json({ message: 'Prodotto creato con successo', product: productData }); // 201 Created
    });
});

// POST - Modifica prodotto esistente
app.patch('/api/products/:id', (req, res) => {
    const productId = req.params.id;
    const updates = req.body; // Oggetto con i campi da aggiornare, es: { Descrizione: "Nuova desc", Prezzo: 10.5 }

    // Rimuovi il campo Codice dal body se presente, non può essere aggiornato
    delete updates.Codice; 

    const fields = Object.keys(updates);
    const values = Object.values(updates);

    if (fields.length === 0) {
        return res.status(400).json({ error: 'Nessun campo da aggiornare fornito.' });
    }

    // Costruisci la parte SET della query in modo sicuro
    const setClause = fields.map(field => `${field} = ?`).join(', ');
    const sql = `UPDATE products SET ${setClause} WHERE Codice = ?`;

    // Aggiungi il Codice alla fine dell'array dei valori per la clausola WHERE
    const params = [...values, productId];

    db.run(sql, params, function(err) { // Usa 'function' per accedere a 'this.changes'
        if (err) {
            console.error(`Errore SQL durante PATCH /api/products/${productId}:`, err);
            // Controlla errori specifici come vincoli UNIQUE se necessario
            if (err.code === 'SQLITE_CONSTRAINT') {
                 return res.status(409).json({ error: `Errore di vincolo: ${err.message}` }); // 409 Conflict
            }
            return res.status(500).json({ error: 'Errore durante l\'aggiornamento del prodotto.' });
        }
        if (this.changes === 0) {
            // Nessuna riga aggiornata, ID non trovato
            return res.status(404).json({ error: 'Prodotto non trovato.' });
        }
        // Invia indietro un messaggio di successo e opzionalmente i campi aggiornati
        console.log(`Prodotto ${productId} aggiornato con:`, updates);
        res.json({ message: 'Prodotto aggiornato con successo', updatedFields: updates });
    });
});

// DELETE - Elimina prodotto
app.delete('/api/products/:id', (req, res) => {
    const productId = req.params.id;
    const sql = 'DELETE FROM products WHERE Codice = ?';

    db.run(sql, [productId], function(err) { // Usa 'function' per accedere a 'this.changes'
        if (err) {
            console.error(`Errore SQL durante DELETE /api/products/${productId}:`, err);
            return res.status(500).json({ error: 'Errore durante l\'eliminazione del prodotto.' });
        }
        if (this.changes === 0) {
            // Nessuna riga eliminata, ID non trovato
            return res.status(404).json({ error: 'Prodotto non trovato.' });
        }
        console.log(`Prodotto ${productId} eliminato.`);
        res.status(200).json({ message: 'Prodotto eliminato con successo' }); // O res.sendStatus(204) per No Content
    });
});

// GET - Filtra prodotti
app.get('/api/products/search', (req, res) => {
    const searchTerm = req.query.term?.toLowerCase();
    
    if (!searchTerm) {
        return res.json([]);
    }

    const sql = `
        SELECT * FROM products 
        WHERE LOWER(Codice) LIKE ? OR LOWER(Descrizione) LIKE ?
        ORDER BY Descrizione
    `;
    const searchPattern = `%${searchTerm}%`;

    db.all(sql, [searchPattern, searchPattern], (err, rows) => {
        if (err) {
            console.error(err);
            res.status(500).json({ error: 'Errore nel database' });
            return;
        }
        res.json(rows);
    });
});

// POST - Registra una stampa completata
app.post('/api/print-log', (req, res) => {
    const { codice_prodotto, nome_prodotto, peso, copie, data_lotto } = req.body;
    
    if (!codice_prodotto || !nome_prodotto || !peso || !copie) {
        return res.status(400).json({ error: 'Dati mancanti' });
    }
    
    const data = new Date().toISOString().split('T')[0]; // Data di oggi per il log
    const lotto_data = data_lotto || data; // Usa la data del lotto fornita o la data corrente
    
    const sql = `INSERT INTO dati_stampa (data, data_lotto, codice_prodotto, nome_prodotto, peso, copie) 
                VALUES (?, ?, ?, ?, ?, ?)`;
    
    db.run(sql, [data, lotto_data, codice_prodotto, nome_prodotto, peso, copie], function(err) {
        if (err) {
            console.error('Errore nella registrazione della stampa:', err);
            return res.status(500).json({ error: err.message });
        }
        
        res.json({ 
            success: true, 
            message: 'Stampa registrata con successo',
            id: this.lastID
        });
    });
});

// GET - Ottieni statistiche di stampa per data
app.get('/api/print-stats', (req, res) => {
    const { start_date, end_date } = req.query;
    let sql = 'SELECT data, nome_prodotto, SUM(copie) as totale_copie FROM dati_stampa';
    const params = [];
    
    if (start_date && end_date) {
        sql += ' WHERE data BETWEEN ? AND ?';
        params.push(start_date, end_date);
    } else if (start_date) {
        sql += ' WHERE data >= ?';
        params.push(start_date);
    } else if (end_date) {
        sql += ' WHERE data <= ?';
        params.push(end_date);
    }
    
    sql += ' GROUP BY data, nome_prodotto ORDER BY data DESC, nome_prodotto';
    
    db.all(sql, params, (err, rows) => {
        if (err) {
            console.error('Errore nel recupero delle statistiche:', err);
            return res.status(500).json({ error: err.message });
        }
        
        res.json(rows || []);
    });
});

// Serve l'applicazione db-manager
app.get('/db-manager', (req, res) => {
    res.sendFile(path.join(__dirname, '../db-manager/index.html'));
});

// Serve i file statici della cartella db-manager
app.use('/db-manager/styles', express.static(path.join(__dirname, '../db-manager/styles')));
app.use('/db-manager/scripts', express.static(path.join(__dirname, '../db-manager/scripts')));
app.use('/db-manager/assets', express.static(path.join(__dirname, '../db-manager/assets')));

// Endpoint per recuperare le etichette speciali
app.get('/api/special-labels', (req, res) => {
    const search = req.query.search || '';
    const sql = `
        SELECT * FROM special_labels 
        WHERE Codice LIKE ? OR Descrizione LIKE ?
        ORDER BY Descrizione
    `;
    const params = [`%${search}%`, `%${search}%`];
    
    db.all(sql, params, (err, rows) => {
        if (err) {
            console.error('Errore nel recupero delle etichette speciali:', err);
            return res.status(500).json({ error: err.message });
        }
        
        res.json(rows || []);
    });
});

// Endpoint per creare una nuova etichetta speciale
app.post('/api/special-labels', (req, res) => {
    const label = req.body;
    
    // Assicuriamo che gli ingredienti fissi vengano salvati come JSON
    if (Array.isArray(label.IngredientiFissi)) {
        label.IngredientiFissi = JSON.stringify(label.IngredientiFissi);
    }
    
    const fields = Object.keys(label);
    const placeholders = fields.map(() => '?').join(',');
    const values = fields.map(field => label[field]);
    
    const sql = `INSERT INTO special_labels (${fields.join(',')}) VALUES (${placeholders})`;
    
    db.run(sql, values, function(err) {
        if (err) {
            console.error('Errore nella creazione dell\'etichetta speciale:', err);
            return res.status(500).json({ error: err.message });
        }
        
        res.status(201).json({
            message: 'Etichetta speciale creata con successo',
            id: this.lastID
        });
    });
});

// Endpoint per eliminare un'etichetta speciale
app.delete('/api/special-labels/:code', (req, res) => {
    const code = req.params.code;
    
    db.run('DELETE FROM special_labels WHERE Codice = ?', [code], function(err) {
        if (err) {
            console.error('Errore nell\'eliminazione dell\'etichetta speciale:', err);
            return res.status(500).json({ error: err.message });
        }
        
        if (this.changes === 0) {
            return res.status(404).json({ error: 'Etichetta speciale non trovata' });
        }
        
        res.json({ message: 'Etichetta speciale eliminata con successo' });
    });
});

// Endpoint per aggiornare un'etichetta speciale
app.put('/api/special-labels/:code', (req, res) => {
    const code = req.params.code;
    const label = req.body;
    
    // Assicurarsi che gli ingredienti fissi vengano salvati come JSON
    if (Array.isArray(label.IngredientiFissi)) {
        label.IngredientiFissi = JSON.stringify(label.IngredientiFissi);
    }
    
    // Costruisci la query di aggiornamento
    const updates = [];
    const values = [];
    
    // Raccogli tutte le coppie chiave-valore per l'aggiornamento
    for (const [key, value] of Object.entries(label)) {
        if (key !== 'Codice') { // Ignora il codice poiché è la chiave primaria
            updates.push(`${key} = ?`);
            values.push(value);
        }
    }
    
    // Aggiungi il codice come ultimo parametro (per la clausola WHERE)
    values.push(code);
    
    const sql = `UPDATE special_labels SET ${updates.join(', ')} WHERE Codice = ?`;
    
    db.run(sql, values, function(err) {
        if (err) {
            console.error('Errore nell\'aggiornamento dell\'etichetta speciale:', err);
            return res.status(500).json({ error: err.message });
        }
        
        if (this.changes === 0) {
            return res.status(404).json({ error: 'Etichetta speciale non trovata' });
        }
        
        res.json({ message: 'Etichetta speciale aggiornata con successo' });
    });
});

// Gestione delle rotte non trovate
app.use((req, res) => {
    res.status(404).sendFile(path.join(__dirname, '../data_analysis/404.html'));
});

// Avvio del server
app.listen(PORT, () => {
    console.log(`Server avviato sulla porta ${PORT}`);
    console.log(`- Applicazione principale: http://localhost:${PORT}`);
    console.log(`- Gestore database: http://localhost:${PORT}/db-manager`);
});

