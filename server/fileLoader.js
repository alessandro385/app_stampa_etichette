const XLSX = require('xlsx');

function loadODSFile(filePath) {
    try {
        const workbook = XLSX.readFile(filePath);
        const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
        const data = XLSX.utils.sheet_to_json(firstSheet);
        return data;
    } catch (error) {
        console.error('Errore nel caricamento del file ODS:', error);
        throw new Error(`Errore nel caricamento del file: ${error.message}`);
    }
}

module.exports = { loadODSFile }; 