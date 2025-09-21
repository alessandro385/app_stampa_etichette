const { exec } = require('child_process');
const path = require('path');

console.log('Compilazione dei file del DB Manager...');

// Esegui lo script di build per compilare i file
exec('node db-manager/build.js', (error, stdout, stderr) => {
    if (error) {
        console.error(`Errore durante la compilazione: ${error.message}`);
        return;
    }
    
    if (stderr) {
        console.error(`Stderr: ${stderr}`);
    }
    
    console.log(stdout);
    console.log('Compilazione completata.');
    
    // Avvia il server
    console.log('Avvio del server...');
    
    const server = exec('node server/server.js');
    
    // Inoltra l'output standard
    server.stdout.on('data', (data) => {
        console.log(data);
    });
    
    // Inoltra gli errori
    server.stderr.on('data', (data) => {
        console.error(`Server error: ${data}`);
    });
    
    server.on('close', (code) => {
        console.log(`Server terminato con codice ${code}`);
    });
}); 