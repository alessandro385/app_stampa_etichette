/**
 * TableManager - Classe per gestire le operazioni avanzate sulla tabella dei prodotti
 */
class TableManager {
    constructor(tableId) {
        this.table = document.getElementById(tableId);
        this.headers = [];
        this.sortColumn = null;
        this.sortDirection = 'asc';
        
        this.init();
    }
    
    init() {
        // Estrai le intestazioni della tabella
        if (this.table) {
            const headerRow = this.table.querySelector('thead tr');
            if (headerRow) {
                const headerCells = headerRow.querySelectorAll('th');
                headerCells.forEach((cell, index) => {
                    // Escludi la colonna delle azioni
                    if (index < headerCells.length - 1) {
                        this.headers.push({
                            index,
                            text: cell.textContent.trim(),
                            sortable: true
                        });
                        
                        // Aggiungi l'icona di ordinamento
                        cell.innerHTML = `
                            ${cell.textContent}
                            <span class="sort-icon">⇅</span>
                        `;
                        
                        // Aggiungi l'evento di click per l'ordinamento
                        cell.addEventListener('click', () => this.sortBy(index));
                        cell.style.cursor = 'pointer';
                    }
                });
            }
        }
    }
    
    sortBy(columnIndex) {
        const tbody = this.table.querySelector('tbody');
        const rows = Array.from(tbody.querySelectorAll('tr'));
        
        // Aggiorna la direzione di ordinamento
        if (this.sortColumn === columnIndex) {
            this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
        } else {
            this.sortColumn = columnIndex;
            this.sortDirection = 'asc';
        }
        
        // Aggiorna le icone di ordinamento
        this.updateSortIcons(columnIndex);
        
        // Ordina le righe
        rows.sort((a, b) => {
            const cellA = a.querySelectorAll('td')[columnIndex];
            const cellB = b.querySelectorAll('td')[columnIndex];
            
            if (!cellA || !cellB) return 0;
            
            let valueA = cellA.textContent.trim();
            let valueB = cellB.textContent.trim();
            
            // Controlla se è un valore numerico
            if (!isNaN(valueA) && !isNaN(valueB)) {
                valueA = parseFloat(valueA) || 0;
                valueB = parseFloat(valueB) || 0;
            }
            
            // Confronta i valori
            if (valueA < valueB) {
                return this.sortDirection === 'asc' ? -1 : 1;
            }
            if (valueA > valueB) {
                return this.sortDirection === 'asc' ? 1 : -1;
            }
            return 0;
        });
        
        // Ricostruisci la tabella
        rows.forEach(row => tbody.appendChild(row));
    }
    
    updateSortIcons(activeColumn) {
        const headers = this.table.querySelectorAll('thead th');
        
        headers.forEach((header, index) => {
            const icon = header.querySelector('.sort-icon');
            if (icon) {
                if (index === activeColumn) {
                    icon.textContent = this.sortDirection === 'asc' ? '↑' : '↓';
                    icon.classList.add('active');
                } else {
                    icon.textContent = '⇅';
                    icon.classList.remove('active');
                }
            }
        });
    }
    
    // Metodo per esportare la tabella in CSV
    exportToCsv() {
        const headers = Array.from(this.table.querySelectorAll('thead th'))
            .map(th => th.textContent.trim())
            .slice(0, -1); // Rimuovi la colonna delle azioni
        
        const rows = Array.from(this.table.querySelectorAll('tbody tr')).map(row => {
            return Array.from(row.querySelectorAll('td'))
                .slice(0, -1) // Rimuovi la colonna delle azioni
                .map(cell => {
                    // Gestisci le virgole e le virgolette nel testo
                    let text = cell.textContent.trim();
                    if (text.includes(',') || text.includes('"') || text.includes('\n')) {
                        text = `"${text.replace(/"/g, '""')}"`;
                    }
                    return text;
                });
        });
        
        const csvContent = [
            headers.join(','),
            ...rows.map(row => row.join(','))
        ].join('\n');
        
        return csvContent;
    }
}

// Inizializza il TableManager quando il documento è pronto
document.addEventListener('DOMContentLoaded', () => {
    // Aggiungi stili CSS per le icone di ordinamento
    const style = document.createElement('style');
    style.textContent = `
        .sort-icon {
            margin-left: 5px;
            opacity: 0.5;
            font-size: 0.8em;
        }
        .sort-icon.active {
            opacity: 1;
        }
        
        .notification {
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 15px 20px;
            border-radius: 4px;
            color: white;
            font-weight: 500;
            box-shadow: 0 3px 10px rgba(0,0,0,0.2);
            z-index: 1000;
            transform: translateX(120%);
            transition: transform 0.3s ease;
        }
        
        .notification.show {
            transform: translateX(0);
        }
        
        .notification.success {
            background-color: #2ecc71;
        }
        
        .notification.error {
            background-color: #e74c3c;
        }
    `;
    document.head.appendChild(style);
    
    // Inizializza il gestore della tabella
    window.tableManager = new TableManager('productsTable');
    
    // Aggiungi listener per il pulsante nuova riga
    document.getElementById('addRowBtn').addEventListener('click', () => {
        if (window.inlineEditor) {
            window.inlineEditor.addNewRow();
        }
    });
});