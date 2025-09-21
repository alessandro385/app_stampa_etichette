const XLSX = require('xlsx');
const db = require('./database');
const path = require('path');

async function migrateData() {
    try {
        const odsPath = path.join(__dirname, '../data/etichette_chef.ods');
        const workbook = XLSX.readFile(odsPath);
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const products = XLSX.utils.sheet_to_json(sheet);

        for (const product of products) {
            const fields = ['Codice', 'Descrizione', 'Categoria', 'Descrizione2', 
                          'Ingredienti', 'PesoStandard', 'Prezzo', 'GiorniScadenza', 'Conservazione'];
            const placeholders = fields.map(() => '?').join(',');
            const values = fields.map(field => product[field] || null);
            
            const sql = `INSERT OR REPLACE INTO products (${fields.join(',')}) VALUES (${placeholders})`;
            
            await new Promise((resolve, reject) => {
                db.run(sql, values, function(err) {
                    if (err) reject(err);
                    else resolve();
                });
            });
        }
        console.log('Migrazione completata con successo');
    } catch (error) {
        console.error('Errore durante la migrazione:', error);
    }
    db.close();
}

migrateData(); 