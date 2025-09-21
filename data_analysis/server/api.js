const express = require('express');
const router = express.Router();
const path = require('path');
const sqlite3 = require('sqlite3').verbose();
const fs = require('fs');

// Percorso al database relativo alla root del progetto
const dbPath = path.join(__dirname, '../../data/products.db');

// Verifica se il file del database esiste
if (!fs.existsSync(dbPath)) {
    console.error(`ERRORE: Il database non esiste al percorso: ${dbPath}`);
    console.error('Verifica che la cartella "data" contenga il file "products.db"');
}

// Connessione al database
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Errore nella connessione al database:', err);
        return;
    }
    console.log('Connesso al database SQLite per l\'analisi dati');
    console.log(`Percorso del database: ${dbPath}`);
    
    // Verifica che le tabelle esistano
    db.get("SELECT name FROM sqlite_master WHERE type='table' AND name='dati_stampa'", (err, row) => {
        if (err) {
            console.error('Errore nella verifica delle tabelle:', err);
            return;
        }
        
        if (!row) {
            console.error('ERRORE: La tabella "dati_stampa" non esiste nel database!');
        } else {
            console.log('Tabella "dati_stampa" trovata nel database');
            
            // Conta i record nella tabella
            db.get("SELECT COUNT(*) as count FROM dati_stampa", (err, row) => {
                if (err) {
                    console.error('Errore nel conteggio dei record:', err);
                    return;
                }
                console.log(`La tabella "dati_stampa" contiene ${row.count} record`);
            });
        }
    });
});

// Ottieni tutte le stampe
router.get('/stampe', (req, res) => {
    db.all(`
        SELECT 
            ds.id, 
            ds.data, 
            ds.codice_prodotto, 
            ds.nome_prodotto, 
            ds.peso, 
            ds.copie, 
            ds.timestamp,
            p.Categoria
        FROM dati_stampa ds
        LEFT JOIN products p ON ds.codice_prodotto = p.Codice
        ORDER BY ds.timestamp DESC
    `, (err, rows) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json(rows);
    });
});

// Ottieni statistiche aggregate
router.get('/statistiche', (req, res) => {
    const stats = {};
    
    // Ottieni il totale delle stampe
    db.get('SELECT COUNT(*) as total FROM dati_stampa', (err, row) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        stats.totalePrints = row.total;
        
        // Ottieni il totale delle copie
        db.get('SELECT SUM(copie) as totalCopies FROM dati_stampa', (err, row) => {
            if (err) {
                return res.status(500).json({ error: err.message });
            }
            stats.totaleCopie = row.totalCopies || 0;
            
            // Ottieni i prodotti più stampati
            db.all(`
                SELECT 
                    codice_prodotto, 
                    nome_prodotto, 
                    SUM(copie) as totalCopies,
                    COUNT(*) as printCount
                FROM dati_stampa
                GROUP BY codice_prodotto
                ORDER BY totalCopies DESC
                LIMIT 10
            `, (err, rows) => {
                if (err) {
                    return res.status(500).json({ error: err.message });
                }
                stats.prodottiPiuStampati = rows;
                
                // Ottieni le statistiche per categoria
                db.all(`
                    SELECT 
                        p.Categoria, 
                        COUNT(ds.id) as printCount,
                        SUM(ds.copie) as totalCopies
                    FROM dati_stampa ds
                    JOIN products p ON ds.codice_prodotto = p.Codice
                    WHERE p.Categoria IS NOT NULL
                    GROUP BY p.Categoria
                    ORDER BY totalCopies DESC
                `, (err, rows) => {
                    if (err) {
                        return res.status(500).json({ error: err.message });
                    }
                    stats.statistichePerCategoria = rows;
                    
                    // Ottieni le statistiche per mese
                    db.all(`
                        SELECT 
                            strftime('%Y-%m', timestamp) as mese,
                            COUNT(*) as printCount,
                            SUM(copie) as totalCopies
                        FROM dati_stampa
                        GROUP BY mese
                        ORDER BY mese DESC
                    `, (err, rows) => {
                        if (err) {
                            return res.status(500).json({ error: err.message });
                        }
                        stats.statistichePerMese = rows;
                        
                        res.json(stats);
                    });
                });
            });
        });
    });
});

// Ottieni dati per un grafico temporale
router.get('/grafico-temporale', (req, res) => {
    const { periodo } = req.query; // giornaliero, settimanale, mensile
    
    let groupBy;
    switch(periodo) {
        case 'giornaliero':
            groupBy = "strftime('%Y-%m-%d', timestamp)";
            break;
        case 'settimanale':
            groupBy = "strftime('%Y-%W', timestamp)";
            break;
        case 'mensile':
        default:
            groupBy = "strftime('%Y-%m', timestamp)";
            break;
    }
    
    db.all(`
        SELECT 
            ${groupBy} as periodo,
            COUNT(*) as printCount,
            SUM(copie) as totalCopies
        FROM dati_stampa
        GROUP BY periodo
        ORDER BY periodo
    `, (err, rows) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json(rows);
    });
});

module.exports = router; 