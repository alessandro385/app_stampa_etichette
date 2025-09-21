const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, '../data/products.db');

const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Errore nella connessione al database:', err);
        return;
    }
    console.log('Connesso al database SQLite');

    db.serialize(() => {
        // Manteniamo la tabella dei prodotti invariata
        db.run(`
            CREATE TABLE IF NOT EXISTS products (
                Codice TEXT PRIMARY KEY,
                Descrizione TEXT NOT NULL,
                Categoria TEXT,
                Descrizione2 TEXT,
                Ingredienti TEXT,
                PesoStandard INTEGER,
                Prezzo REAL,
                GiorniScadenza INTEGER,
                Conservazione TEXT
            )
        `, (err) => {
            if (!err) {
                // Logica di migrazione per aggiungere la colonna 'Ean13' se non esiste
                db.all("PRAGMA table_info(products)", (pragmaErr, columns) => {
                    if (pragmaErr) {
                        console.error("Errore nel leggere lo schema della tabella products:", pragmaErr);
                        return;
                    }

                    const hasEan13 = columns.some(col => col.name === 'Ean13');
                    if (!hasEan13) {
                        console.log("Aggiunta della colonna 'Ean13' alla tabella 'products'...");
                        db.run("ALTER TABLE products ADD COLUMN Ean13 TEXT", (alterErr) => {
                            if (alterErr) {
                                console.error("Errore durante l'aggiunta della colonna 'Ean13':", alterErr);
                            } else {
                                console.log("Colonna 'Ean13' aggiunta con successo.");
                            }
                        });
                    }
                });
            }
        });

        // Creiamo una nuova tabella per le etichette speciali
        db.run(`
            CREATE TABLE IF NOT EXISTS special_labels (
                Codice TEXT PRIMARY KEY,
                Descrizione TEXT NOT NULL,
                IngredientiFissi TEXT,
                Note TEXT
            )
        `);

        // Tabella per i dati di stampa (con potenziale migrazione)
        db.run(`
            CREATE TABLE IF NOT EXISTS dati_stampa (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                data TEXT NOT NULL,
                codice_prodotto TEXT NOT NULL,
                nome_prodotto TEXT NOT NULL,
                peso INTEGER,
                copie INTEGER NOT NULL,
                timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (codice_prodotto) REFERENCES products(Codice)
            )
        `, (err) => {
            if (!err) {
                // Logica di migrazione per aggiungere la colonna 'data_lotto' se non esiste
                db.all("PRAGMA table_info(dati_stampa)", (pragmaErr, columns) => {
                    if (pragmaErr) {
                        console.error("Errore nel leggere lo schema della tabella dati_stampa:", pragmaErr);
                        return;
                    }

                    const hasDataLotto = columns.some(col => col.name === 'data_lotto');
                    if (!hasDataLotto) {
                        console.log("Aggiunta della colonna 'data_lotto' alla tabella 'dati_stampa'...");
                        // Aggiungiamo la colonna con un valore predefinito per evitare errori su righe esistenti
                        db.run("ALTER TABLE dati_stampa ADD COLUMN data_lotto TEXT NOT NULL DEFAULT ''", (alterErr) => {
                            if (alterErr) {
                                console.error("Errore durante l'aggiunta della colonna 'data_lotto':", alterErr);
                            } else {
                                console.log("Colonna 'data_lotto' aggiunta con successo.");
                            }
                        });
                    }
                });
            }
        });
    });
});

module.exports = db; 