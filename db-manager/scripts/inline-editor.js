/**
 * InlineEditor - Classe per gestire l'editing inline delle celle della tabella
 */
class InlineEditor {
    constructor(tableId, apiUrl, getCategoriesFunc, createProductHandler) {
        this.table = document.getElementById(tableId);
        if (!this.table) {
            console.error(`Tabella con ID "${tableId}" non trovata.`);
            return;
        }
        this.apiUrl = apiUrl;
        this.getCategoriesFunc = getCategoriesFunc;
        this.createProductHandler = createProductHandler;
        this.currentEditingCell = null;
        this.currentCellEditor = null;
        this.newRowMode = false;
        this.newRowData = {};
        this.columnNames = []; // Array per memorizzare i nomi puliti delle colonne
        
        // Campi obbligatori
        this.requiredFields = ['Codice', 'Descrizione'];
        
        // Tipi di campi
        this.fieldTypes = {
            'PesoStandard': 'number',
            'Prezzo': 'number',
            'GiorniScadenza': 'number'
        };
        
        this.init();
    }
    
    init() {
        if (!this.table) return; // Aggiunto controllo

        // Estrai i nomi puliti delle colonne dall'header
        const headerRow = this.table.querySelector('thead tr');
        if (headerRow) {
            headerRow.querySelectorAll('th').forEach((th, index) => {
                // Prendi solo il testo del nodo principale, ignorando span figli
                const cleanName = Array.from(th.childNodes)
                                     .filter(node => node.nodeType === Node.TEXT_NODE)
                                     .map(node => node.textContent.trim())
                                     .join('');
                if (cleanName) { // Ignora la colonna Azioni se non ha testo pulito
                    this.columnNames[index] = cleanName;
                } else if (index < headerRow.cells.length -1) {
                    // Fallback se non c'è testo (improbabile ma sicuro)
                    this.columnNames[index] = `Colonna ${index + 1}`;
                }
            });
            console.log("Nomi colonne rilevati:", this.columnNames);
        } else {
            console.error("Intestazione tabella (thead tr) non trovata.");
            return;
        }

        // Aggiungi event listener per il click sulle celle
        this.table.addEventListener('click', (e) => {
            const cell = e.target.closest('td');
            // Assicurati che la cella sia editabile e non la cella delle azioni
            if (cell && cell.classList.contains('editable-cell') && !cell.classList.contains('actions-cell')) {
                const row = cell.parentElement;
                const columnIndex = Array.from(row.cells).indexOf(cell);
                const columnName = this.columnNames[columnIndex]; // Usa il nome pulito memorizzato

                if (!columnName) {
                    console.warn(`Nome colonna non trovato per l'indice ${columnIndex}`);
                    return;
                }

                this.editCell(cell, columnName);
            } else if (cell && cell.classList.contains('actions-cell')) {
                 // Impedisci che il click sulla cella azioni attivi l'edit della riga
                 console.log("Click su cella azioni, edit non attivato.");
            }
        });
        
        // Event listener globale per catturare Tab e altri tasti
        document.addEventListener('keydown', this.handleKeyDown.bind(this), true);
        
        // Click fuori dalla cella per salvare
        document.addEventListener('click', (e) => {
            if (this.currentEditingCell && !this.currentEditingCell.contains(e.target)) {
                this.saveCell();
            }
        });
    }
    
    // Gestione centralizzata degli eventi tastiera
    handleKeyDown(e) {
        if (!this.currentEditingCell || !this.currentCellEditor) return;
        if (document.activeElement !== this.currentCellEditor) return;

        if (e.key === 'Tab') {
            e.preventDefault();
            e.stopPropagation();

            const cellToSave = this.currentEditingCell;
            const editorToSave = this.currentCellEditor;
            const isShiftPressed = e.shiftKey;
            const currentRow = cellToSave.parentElement;
            const isNewRow = currentRow.classList.contains('new-row');

            let nextCell = null;
            let targetRow = null;
            let focusSaveButton = false; // Flag per focus sul pulsante Salva

            const allCellsInRow = this.getRowEditableCells(currentRow);
            const currentIndexInRow = allCellsInRow.indexOf(cellToSave);

            if (isShiftPressed) { // Navigazione all'indietro (Shift + Tab)
                // Se siamo nella nuova riga e sulla prima cella, potremmo voler andare al pulsante Annulla? (Opzionale)
                // Per ora, la logica standard va bene
                if (currentIndexInRow > 0) {
                    nextCell = allCellsInRow[currentIndexInRow - 1];
                    targetRow = currentRow;
                } else {
                    const prevRow = this.findAdjacentRow(currentRow, 'previous');
                    if (prevRow) {
                        const prevRowCells = this.getRowEditableCells(prevRow);
                        if (prevRowCells.length > 0) {
                             nextCell = prevRowCells[prevRowCells.length - 1];
                             targetRow = prevRow;
                        }
                    }
                }
            } else { // Navigazione in avanti (Tab)
                if (currentIndexInRow < allCellsInRow.length - 1) {
                    // Cella successiva nella stessa riga
                    nextCell = allCellsInRow[currentIndexInRow + 1];
                    targetRow = currentRow;
                } else {
                    // Siamo sull'ultima cella editabile della riga
                    if (isNewRow) {
                        // Se è la nuova riga, vai al pulsante Salva
                        focusSaveButton = true;
                    } else {
                        // Se è una riga normale, vai alla prima cella della riga successiva
                        const nextRow = this.findAdjacentRow(currentRow, 'next');
                        if (nextRow) {
                            const nextRowCells = this.getRowEditableCells(nextRow);
                             if (nextRowCells.length > 0) {
                                nextCell = nextRowCells[0];
                                targetRow = nextRow;
                             }
                        }
                    }
                 }
            }

            // Avvia il salvataggio della cella corrente (non aspettare che finisca)
            this.saveCell(); // Avvia salvataggio/aggiornamento dati locali

            // Sposta il focus immediatamente
            if (focusSaveButton) {
                 const saveBtn = currentRow.querySelector('.save-row-btn');
                 if (saveBtn) {
                     console.log("Tab: Focus sul pulsante Salva");
                     saveBtn.focus();
                 } else {
                     console.warn("Pulsante Salva non trovato nella nuova riga");
                 }
            } else if (nextCell && targetRow) {
                this.focusCell(nextCell, targetRow); // focusCell chiama editCell
            } else {
                console.log("Tab: Nessuna cella/bottone successivo trovato.");
            }

        } else if (e.key === 'Enter') {
            e.preventDefault();
            e.stopPropagation();
            // Salva e vai alla riga sotto (o salva e basta)
            this.saveCell().then(() => { // Qui potremmo voler aspettare il salvataggio
                 this.moveToNextRowSameColumn();
            });
        } else if (e.key === 'Escape') {
            e.preventDefault();
            e.stopPropagation();
            this.cancelEdit();
        }
    }
    
    // Trova tutte le celle editabili nella tabella
    getAllEditableCells() {
        return Array.from(this.table.querySelectorAll('td.editable-cell:not(.actions-cell)'));
    }
    
    // Trova l'indice della cella corrente tra tutte le celle editabili
    getCurrentCellIndex() {
        if (!this.currentEditingCell) return -1;
        const allCells = this.getAllEditableCells();
        return allCells.indexOf(this.currentEditingCell);
    }
    
    // Sposta alla cella editabile successiva
    moveToNextEditableCell() {
        const currentRow = this.currentEditingCell.parentElement;
        const allCells = Array.from(currentRow.querySelectorAll('td.editable-cell:not(.actions-cell)'));
        const currentIndex = allCells.indexOf(this.currentEditingCell);
        
        // Prossima cella nella stessa riga
        if (currentIndex < allCells.length - 1) {
            const nextCell = allCells[currentIndex + 1];
            this.editCell(nextCell, this.getColumnName(Array.from(currentRow.cells).indexOf(nextCell)));
        } 
        // Fine riga - vai alla prima cella della riga successiva
        else {
            const allRows = Array.from(this.table.querySelectorAll('tbody tr'));
            const currentRowIndex = allRows.indexOf(currentRow);
            
            if (currentRowIndex < allRows.length - 1) {
                const nextRow = allRows[currentRowIndex + 1];
                const firstCell = nextRow.querySelector('td.editable-cell:not(.actions-cell)');
                if (firstCell) this.editCell(firstCell, this.getColumnName(0));
            }
        }
    }
    
    // Sposta alla cella editabile precedente
    moveToPreviousEditableCell() {
        const currentRow = this.currentEditingCell.parentElement;
        const allCells = Array.from(currentRow.querySelectorAll('td.editable-cell:not(.actions-cell)'));
        const currentIndex = allCells.indexOf(this.currentEditingCell);
        
        // Cella precedente nella stessa riga
        if (currentIndex > 0) {
            const prevCell = allCells[currentIndex - 1];
            this.editCell(prevCell, this.getColumnName(Array.from(currentRow.cells).indexOf(prevCell)));
        } 
        // Inizio riga - vai all'ultima cella della riga precedente
        else {
            const allRows = Array.from(this.table.querySelectorAll('tbody tr'));
            const currentRowIndex = allRows.indexOf(currentRow);
            
            if (currentRowIndex > 0) {
                const prevRow = allRows[currentRowIndex - 1];
                const prevCells = Array.from(prevRow.querySelectorAll('td.editable-cell:not(.actions-cell)'));
                const lastCell = prevCells[prevCells.length - 1];
                if (lastCell) this.editCell(lastCell, this.getColumnName(prevCells.length - 1));
            }
        }
    }
    
    // Sposta alla cella nella stessa colonna della riga successiva
    moveToNextRowSameColumn() {
        if (!this.currentEditingCell) return;
        
        const currentRow = this.currentEditingCell.parentElement;
        const columnIndex = Array.from(currentRow.cells).indexOf(this.currentEditingCell);
        const allRows = Array.from(this.table.querySelectorAll('tbody tr'));
        const currentRowIndex = allRows.indexOf(currentRow);
        
        if (currentRowIndex < allRows.length - 1) {
            const nextRow = allRows[currentRowIndex + 1];
            if (columnIndex < nextRow.cells.length) {
                const nextCell = nextRow.cells[columnIndex];
                if (nextCell.classList.contains('editable-cell') && !nextCell.classList.contains('actions-cell')) {
                    const columnName = this.getColumnName(columnIndex);
                    this.editCell(nextCell, columnName);
                }
            }
        }
    }
    
    // Ottieni il nome della colonna dall'indice
    getColumnName(columnIndex) {
        const headers = Array.from(this.table.querySelectorAll('thead th'));
        if (columnIndex >= 0 && columnIndex < headers.length) {
            const headerText = headers[columnIndex].textContent.trim();
            
            // Mappa i nomi delle intestazioni ai nomi dei campi
            const headerMap = {
                'Codice': 'Codice',
                'Descrizione': 'Descrizione',
                'Categoria': 'Categoria',
                'Descrizione2': 'Descrizione2',
                'Ingredienti': 'Ingredienti',
                'Peso (g)': 'PesoStandard',
                'Prezzo': 'Prezzo',
                'Scadenza (gg)': 'GiorniScadenza',
                'Conservazione': 'Conservazione',
                'Azioni': 'actions'
            };
            
            return headerMap[headerText] || headerText;
        }
        return null;
    }
    
    // Crea un editor per la cella
    editCell(cell, columnName) {
        // Se stiamo cliccando sulla cella già in modifica, non fare nulla
        if (this.currentEditingCell === cell) {
            console.log("Click sulla cella già in modifica.");
            return;
        }

        // Se un'altra cella è in modifica, annulla quella modifica prima
        if (this.currentEditingCell && this.currentEditingCell !== cell) {
            console.log("Annullamento modifica cella precedente.");
            this.cancelEdit(); // cancelEdit ora usa this.currentEditingCell
        }

        console.log(`Inizio modifica cella: Colonna=${columnName}`);

        // Ora possiamo procedere con la nuova cella
        const row = cell.parentElement;
        const isNewRow = row.classList.contains('new-row');
        const originalValue = isNewRow ? (this.newRowData[columnName] || '') : cell.textContent.trim();

        // Salva il valore originale sulla riga (solo per righe esistenti)
        // Lo facciamo solo se non esiste già, per non sovrascrivere durante navigazione Tab
        if (!isNewRow && !row.hasAttribute(`data-original-${columnName}`)) {
             row.setAttribute(`data-original-${columnName}`, originalValue);
             console.log(`Salvato valore originale per ${columnName}: ${originalValue}`);
        }

        // Imposta la cella e l'editor correnti *prima* di creare l'elemento
        this.currentEditingCell = cell;
        this.currentCellEditor = null; // Resetta riferimento all'editor

        // Crea l'editor appropriato
        let editor;
        const fieldType = this.fieldTypes[columnName] || 'text';

        if (columnName === 'Categoria') {
            editor = document.createElement('select');
            editor.className = 'cell-editor';

            // Opzione vuota/default
            const defaultOption = document.createElement('option');
            defaultOption.value = '';
            defaultOption.textContent = '-- Seleziona --';
            editor.appendChild(defaultOption);

            // Popola con categorie esistenti
            const categories = this.getCategoriesFunc ? this.getCategoriesFunc() : [];
            categories.forEach(cat => {
                const option = document.createElement('option');
                option.value = cat;
                option.textContent = cat;
                editor.appendChild(option);
            });

            // Opzione per aggiungere nuova categoria
            const addNewOption = document.createElement('option');
            addNewOption.value = '__add_new__';
            addNewOption.textContent = '-- Aggiungi Nuova --';
            editor.appendChild(addNewOption);

            // Imposta il valore corrente se esiste
            editor.value = originalValue;

            // Gestione aggiunta nuova categoria
            editor.addEventListener('change', (e) => {
                if (e.target.value === '__add_new__') {
                    const newCategory = prompt('Inserisci il nome della nuova categoria:');
                    if (newCategory && newCategory.trim()) {
                        const trimmedCategory = newCategory.trim();
                        // Aggiungi la nuova opzione dinamicamente
                        const newOption = document.createElement('option');
                        newOption.value = trimmedCategory;
                        newOption.textContent = trimmedCategory;
                        // Inserisci prima dell'opzione "-- Aggiungi Nuova --"
                        editor.insertBefore(newOption, addNewOption);
                        // Seleziona la nuova categoria
                        editor.value = trimmedCategory;
                        // Se siamo nella nuova riga, aggiorna i dati
                        if (isNewRow) {
                            this.newRowData[columnName] = trimmedCategory;
                            this.validateNewRow(row, true);
                        }
                    } else {
                        // Se l'utente annulla o inserisce vuoto, reimposta al valore precedente
                        editor.value = isNewRow ? (this.newRowData[columnName] || '') : originalValue;
                    }
                } else if (isNewRow) {
                     // Aggiorna newRowData anche per selezioni normali
                     this.newRowData[columnName] = editor.value;
                     this.validateNewRow(row, true);
                }
            });

        } else if (columnName === 'Ingredienti') {
            editor = document.createElement('textarea');
            editor.className = 'cell-editor textarea-editor'; // Classe specifica per textarea
            editor.value = originalValue;
            editor.rows = 3; // Imposta un numero di righe iniziale
        } else {
            editor = document.createElement('input');
            editor.type = fieldType === 'number' ? 'number' : 'text';
            if (fieldType === 'number') {
                editor.step = 'any'; // Permette decimali per Prezzo
                // Aggiungi validazione min=0 se necessario per alcuni campi numerici
                if (columnName === 'Prezzo' || columnName === 'PesoStandard') {
                    editor.min = '0';
                }
            }
            editor.className = 'cell-editor';
            editor.value = originalValue;
        }

        if (!editor) {
            console.error("Impossibile creare l'editor per la colonna:", columnName);
            this.currentEditingCell = null; // Reset state
            return;
        }

        // Aggiungi listener per aggiornare newRowData in tempo reale (solo per nuova riga)
        if (isNewRow) {
            const eventType = (editor.tagName === 'SELECT') ? 'change' : 'input';
            editor.addEventListener(eventType, () => {
                this.newRowData[columnName] = editor.value;
                this.validateNewRow(row, true); // Aggiorna solo stato bottone
            });
        }

        // Pulisci la cella e aggiungi l'editor
        cell.innerHTML = '';
        cell.appendChild(editor);
        cell.classList.add('editing');
        console.log("Editor aggiunto alla cella.");

        // Metti il focus sull'editor
        // Usiamo un piccolo timeout per assicurarci che l'elemento sia nel DOM e visibile
        setTimeout(() => {
            editor.focus();
            // Se è un input di testo o textarea, seleziona il contenuto
            if (editor.select) {
                editor.select();
            }
            console.log("Focus impostato sull'editor.");
        }, 0);


        // Aggiorna il riferimento all'editor corrente
        this.currentCellEditor = editor;
    }
    
    // Salva la cella
    async saveCell() {
        // Verifica robusta all'inizio
        if (!this.currentEditingCell || !this.currentCellEditor) {
            console.warn("saveCell chiamato senza cella/editor attivo.");
            return; // Esce se non c'è nulla da salvare
        }

        const cell = this.currentEditingCell;
        const editor = this.currentCellEditor;
        const row = cell.parentElement;
        const isNewRow = row.classList.contains('new-row');
        const columnIndex = Array.from(row.cells).indexOf(cell);
        const columnName = this.columnNames[columnIndex];
        const newValue = editor.value; // Non trimmare qui, potrebbe essere intenzionale (es. spazi in descrizione)

        console.log(`Tentativo salvataggio: Colonna=${columnName}, NuovoValore='${newValue}', NuovaRiga=${isNewRow}`);

        // Resetta lo stato di modifica PRIMA di operazioni asincrone o potenzialmente fallibili
        // Questo previene stati bloccati se l'utente clicca altrove velocemente
        this.currentEditingCell = null;
        this.currentCellEditor = null;
        cell.classList.remove('editing'); // Rimuovi classe subito

        // Se è la nuova riga, aggiorna solo i dati locali e valida
        if (isNewRow) {
            this.newRowData[columnName] = newValue;
            cell.textContent = newValue; // Aggiorna visualizzazione cella
            console.log("Aggiornato newRowData:", this.newRowData);
            this.validateNewRow(row); // Valida e aggiorna stato bottone/errori
            return; // Non fare chiamate API per la nuova riga qui
        }

        // --- Logica per righe esistenti ---
        const productId = row.getAttribute('data-id');
        const originalValue = row.getAttribute(`data-original-${columnName}`); // Non serve fallback qui

        // Se il valore non è cambiato, esci senza fare API call
        if (newValue === originalValue) {
            console.log("Valore non modificato.");
            cell.textContent = newValue; // Ripristina testo (potrebbe essere stato cancellato da innerHTML='')
            row.removeAttribute(`data-original-${columnName}`); // Rimuovi attributo non più necessario
            return;
        }

        // Mostra un feedback visivo (opzionale)
        cell.classList.add('saving');
        cell.textContent = newValue; // Mostra il nuovo valore mentre salva

        try {
            // Prepara i dati per l'API
            const updateData = { [columnName]: newValue };

            // Converti tipi se necessario per l'API
            const fieldType = this.fieldTypes[columnName];
            if (fieldType === 'number') {
                // Gestisci stringa vuota come null per i numeri
                const numValue = newValue === '' ? null : parseFloat(newValue);
                // Verifica se è NaN solo se non era null
                updateData[columnName] = (numValue !== null && isNaN(numValue)) ? originalValue : numValue; // Ripristina originale se NaN, altrimenti invia null o numero
                 if (updateData[columnName] === originalValue) {
                     console.warn(`Valore numerico non valido ('${newValue}'), ripristinato originale.`);
                 }
            }

            console.log(`Salvataggio cella: ID=${productId}, Dati=${JSON.stringify(updateData)}`);

            const response = await fetch(`${this.apiUrl}/api/products/${productId}`, {
                method: 'PATCH', // o PUT
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(updateData),
            });

            if (!response.ok) {
                let errorMsg = `Errore HTTP ${response.status}`;
                try {
                    const errorData = await response.json();
                    errorMsg = errorData.error || errorData.message || errorMsg;
                } catch (e) { /* Ignora errore parsing json */ }
                throw new Error(errorMsg);
            }

            // Successo
            const savedData = await response.json(); // Leggi la risposta per conferma
            console.log("Cella salvata con successo:", savedData);
            cell.classList.remove('saving');
            cell.classList.add('saved-success'); // Feedback visivo successo
            row.removeAttribute(`data-original-${columnName}`); // Rimuovi attributo originale

            // Aggiorna il valore visualizzato con quello eventualmente formattato/restituito dall'API
            // Esempio: se l'API formatta il prezzo a 2 decimali
            const returnedValue = savedData.product ? savedData.product[columnName] : newValue; // Usa il valore restituito se disponibile
             // Formattazione specifica per il prezzo dopo il salvataggio
             if (columnName === 'Prezzo' && typeof returnedValue === 'number') {
                 cell.textContent = returnedValue.toFixed(2);
             } else {
                 cell.textContent = returnedValue !== null && returnedValue !== undefined ? returnedValue : ''; // Mostra stringa vuota per null/undefined
             }


            // Rimuovi feedback dopo un po'
            setTimeout(() => cell.classList.remove('saved-success'), 1500);

        } catch (error) {
            console.error('Errore durante il salvataggio della cella:', error);
            // Ripristina il valore originale in caso di errore
            cell.textContent = originalValue;
            cell.classList.remove('saving');
            cell.classList.add('saved-error'); // Feedback visivo errore

            // Mostra notifica errore all'utente
            const displayColumnName = columnName.replace(/([A-Z])/g, ' $1').trim(); // Migliora leggibilità nome colonna
            if (window.showError) {
                 window.showError(`Errore salvataggio ${displayColumnName}: ${error.message}`);
            } else {
                 alert(`Errore salvataggio ${displayColumnName}: ${error.message}`); // Fallback
            }

            // Rimuovi feedback errore dopo un po'
            setTimeout(() => cell.classList.remove('saved-error'), 3000);

            // Riassegna l'attributo originale perché il salvataggio è fallito
            row.setAttribute(`data-original-${columnName}`, originalValue);
        }
    }
    
    // Annulla la modifica corrente (usa lo stato interno)
    cancelEdit() {
        if (!this.currentEditingCell) {
            console.log("cancelEdit chiamato senza cella attiva.");
            return;
        }

        const cell = this.currentEditingCell;
        const row = cell.parentElement;
        const columnIndex = Array.from(row.cells).indexOf(cell);
         // Verifica se columnIndex è valido prima di procedere
         if (columnIndex === -1) {
             console.error("Impossibile trovare l'indice della cella in cancelEdit.");
             // Resetta comunque lo stato per sicurezza
             this.currentEditingCell = null;
             this.currentCellEditor = null;
             cell.classList.remove('editing'); // Prova a rimuovere la classe
             return;
         }
        const columnName = this.columnNames[columnIndex];

        console.log(`Annullamento modifica per: ${columnName}`);

        let originalValue = '';
        if (row.classList.contains('new-row')) {
            // Per la nuova riga, ripristina il valore da newRowData o vuoto
            originalValue = this.newRowData[columnName] || '';
            // Non rimuovere la riga qui, solo annulla la modifica della cella
        } else {
            // Per righe esistenti, ripristina il valore originale salvato
            originalValue = row.getAttribute(`data-original-${columnName}`) || cell.textContent.trim(); // Fallback al testo attuale se attributo manca
            console.log(`Ripristino valore originale: ${originalValue}`);
        }

        // Rimuovi l'editor e ripristina il contenuto
        cell.classList.remove('editing');
        cell.innerHTML = ''; // Pulisce prima di reimpostare textContent
        cell.textContent = originalValue;

        // Resetta lo stato DOPO aver ripristinato la cella
        this.currentEditingCell = null;
        this.currentCellEditor = null;
        console.log("Stato di modifica resettato.");
    }
    
    // Metodo per aggiungere una nuova riga
    addNewRow() {
        // Se c'è già una riga nuova non salvata, non aggiungerne un'altra
        if (this.newRowMode && this.table.querySelector('tbody tr.new-row')) {
             // Forse focus sulla riga esistente?
             const existingNewRow = this.table.querySelector('tbody tr.new-row');
             const firstEditable = existingNewRow.querySelector('td.editable-cell:not(.actions-cell)');
             if (firstEditable && !this.currentEditingCell) { // Solo se non stiamo già editando
                 this.focusCell(firstEditable, existingNewRow);
             }
             return;
        }
        // Se stiamo editando una cella normale, salvala o annullala prima
        if (this.currentEditingCell && !this.currentEditingCell.closest('tr.new-row')) {
            this.saveCell(); // o this.cancelEdit();
        }

        const tbody = this.table.querySelector('tbody');
        const newRow = document.createElement('tr');
        newRow.classList.add('new-row');

        // Crea le celle basate sull'intestazione
        const headers = Array.from(this.table.querySelectorAll('th')).slice(0, -1); // Escludi colonna azioni
        headers.forEach((header, index) => {
            const cell = document.createElement('td');
            cell.classList.add('editable-cell');
            const columnName = this.columnNames[index]; // Ottieni nome colonna
             // Aggiungi classe required-cell subito se necessario
             if (this.requiredFields.includes(columnName)) {
                 cell.classList.add('required-cell');
             }
            cell.innerHTML = '&nbsp;';
            newRow.appendChild(cell);
        });

        // Aggiungi cella azioni
        const actionsCell = document.createElement('td');
        actionsCell.classList.add('actions-cell');
        actionsCell.innerHTML = `
            <div class="action-buttons">
                <button class="action-btn save-row-btn" disabled>Salva</button> <!-- Inizia disabilitato -->
                <button class="action-btn cancel-row-btn">Annulla</button>
            </div>
        `;
        newRow.appendChild(actionsCell);

        tbody.insertBefore(newRow, tbody.firstChild);
        this.newRowMode = true;
        this.newRowData = {}; // Resetta i dati per la nuova riga

        // Aggiungi listener ai pulsanti Salva/Annulla della NUOVA riga
        const saveBtn = newRow.querySelector('.save-row-btn');
        const cancelBtn = newRow.querySelector('.cancel-row-btn');

        saveBtn.addEventListener('click', async () => {
            // --- INIZIO MODIFICA ---
            // Log per debug e controllo anti-doppio click
            console.log(`Salva button clicked. Current state: ${saveBtn.disabled ? 'disabled' : 'enabled'}`);
            // Se il pulsante è GIÀ disabilitato (salvataggio in corso), esci subito
            if (saveBtn.disabled) {
                console.warn("Salvataggio già in corso, click ignorato.");
                return;
            }
            // --- FINE MODIFICA ---

            // Disabilita subito per prevenire doppi click
            saveBtn.disabled = true;
            saveBtn.textContent = 'Salvataggio...';
            cancelBtn.disabled = true; // Disabilita anche annulla durante il save

            // Raccogli i dati finali dalla riga (o da this.newRowData)
            // Assicurati che this.newRowData sia aggiornato con l'ultimo valore editato
            if (this.currentEditingCell && this.currentEditingCell.closest('tr') === newRow) {
                this.saveEdit(this.currentEditingCell); // Salva la cella corrente prima di inviare
            }

            console.log("Dati nuova riga pronti per il salvataggio:", JSON.stringify(this.newRowData, null, 2));

            if (this.validateNewRow(newRow)) {
                try {
                    console.log("Calling createProductHandler...");
                    // Chiama la funzione passata dal main.js per creare il prodotto
                    const createdProduct = await this.createProductHandler(this.newRowData);
                    console.log("createProductHandler finished. Result:", createdProduct);

                    // Se la creazione ha successo, aggiorna la riga con i dati reali e rimuovi i controlli
                    if (createdProduct && createdProduct.Codice) {
                        console.log("Finalizing new row...");
                        this.finalizeNewRow(newRow, createdProduct);
                        this.newRowMode = false;
                        this.newRowData = {};
                        console.log("New row finalized successfully.");
                        // Non c'è bisogno di riabilitare i bottoni qui, la riga viene trasformata/rimossa
                    } else {
                        console.error("createProductHandler did not return a valid product object.");
                        throw new Error("La creazione non ha restituito un prodotto valido.");
                    }

                } catch (error) {
                     console.error("Errore durante il salvataggio della nuova riga:", error);
                     // Riabilita i bottoni SOLO in caso di errore per permettere un nuovo tentativo
                     saveBtn.textContent = 'Salva';
                     // Riabilita saveBtn solo se la validazione passa, altrimenti rimane disabilitato
                     this.validateNewRow(newRow, true); // Questo aggiornerà saveBtn.disabled
                     cancelBtn.disabled = false;
                }
            } else {
                 console.log("Validazione fallita per la nuova riga.");
                 // Riabilita i bottoni se la validazione fallisce subito (prima della chiamata API)
                 saveBtn.disabled = false;
                 saveBtn.textContent = 'Salva';
                 cancelBtn.disabled = false;
            }
        });

        cancelBtn.addEventListener('click', () => {
            // Se stiamo modificando una cella nella riga da annullare, annulla prima la modifica
            if (this.currentEditingCell && this.currentEditingCell.closest('tr') === newRow) {
                 this.cancelEdit(this.currentEditingCell);
            }
            newRow.remove();
            this.newRowMode = false;
            this.newRowData = {};
            document.getElementById('addRowBtn')?.focus();
        });

        // Focus sulla prima cella editabile
        const firstEditable = newRow.querySelector('td.editable-cell:not(.actions-cell)');
        if (firstEditable) {
            this.focusCell(firstEditable, newRow);
        }
    }

    // Valida i campi obbligatori per la nuova riga
    validateNewRow(row, updateButtonOnly = false) {
        let isValid = true;
        const saveBtn = row.querySelector('.save-row-btn');

        this.requiredFields.forEach(fieldName => {
            const columnIndex = this.columnNames.indexOf(fieldName);
            if (columnIndex !== -1) {
                const cell = row.cells[columnIndex];
                const value = this.newRowData[fieldName]?.trim();

                if (!value) {
                    isValid = false;
                    if (!updateButtonOnly && cell) {
                         cell.classList.add('validation-error');
                    }
                } else {
                    if (cell) {
                         cell.classList.remove('validation-error');
                    }
                }
            }
        });

        if (saveBtn) {
            saveBtn.disabled = !isValid;
        }

        return isValid;
    }

    getRowEditableCells(row) {
        return Array.from(row.querySelectorAll('td.editable-cell:not(.actions-cell)'));
    }

    // Nuovi metodi helper
    findAdjacentRow(currentRow, direction) {
        const allRows = Array.from(this.table.querySelectorAll('tbody tr'));
        const currentIndex = allRows.indexOf(currentRow);
        
        if (direction === 'next') {
            return currentIndex < allRows.length - 1 ? allRows[currentIndex + 1] : null;
        }
        return currentIndex > 0 ? allRows[currentIndex - 1] : null;
    }

    focusCell(targetCell, row) {
        const columnIndex = Array.from(row.cells).indexOf(targetCell);
        const columnName = this.columnNames[columnIndex];
        this.editCell(targetCell, columnName);
    }

    cancelNewRow(newRow) {
        console.log("Annullamento nuova riga.");
        if (this.currentEditingCell && this.currentEditingCell.closest('tr') === newRow) {
            this.cancelEdit(true); // Esci dalla modalità edit senza salvare
        }
        newRow.remove();
        this.newRowMode = false;
        this.newRowData = {};
        this.isSavingNewRow = false; // <-- ASSICURATI CHE SIA RESETTATO
        console.log("Nuova riga rimossa, newRowMode e isSavingNewRow resettati.");
    }

    finalizeNewRow(rowElement, productData) {
        // ... (codice esistente per aggiornare il contenuto della riga) ...

        // Rimuovi classi e attributi specifici della nuova riga
        rowElement.classList.remove('new-row');
        rowElement.removeAttribute('data-new-row');

        // Rimuovi i pulsanti Salva/Annulla dalla cella azioni
        const actionsCell = rowElement.querySelector('.actions-cell');
        if (actionsCell) {
            actionsCell.innerHTML = `
                <div class="action-buttons">
                    <button class="action-btn delete-btn" data-id="${productData.Codice}">Elimina</button>
                </div>
            `;
            // Riattiva gli eventi per i nuovi bottoni (se necessario, dipende da come gestisci gli eventi globali)
             this.rebindActionButtons(actionsCell); // Potrebbe servire una funzione helper
        }

        // Resetta gli stati interni
        this.newRowMode = false;
        this.isSavingNewRow = false; // <-- ASSICURATI CHE SIA RESETTATO
        console.log("Riga finalizzata, newRowMode e isSavingNewRow resettati.");

        // Aggiungi listener per edit/delete ai nuovi bottoni se non usi delega eventi globale
        // ...
    }
}