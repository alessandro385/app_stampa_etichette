let selectedPrinter = null;

// Configura l'URL del server
const SERVER_URL = window.location.hostname === 'localhost' 
  ? 'http://localhost:3000' 
  : `http://${window.location.hostname}:3000`;

// Esponi SERVER_URL globalmente
window.SERVER_URL = SERVER_URL;

// Aggiungi all'inizio del file
window.onerror = function(msg, url, lineNo, columnNo, error) {
    if (url.includes('clearbit')) {
        return false; // Ignora gli errori di Clearbit
    }
    return false;
};

// All'inizio del file script.js
window.SERVER_URL = window.location.origin; // Usa l'URL corrente come base per le API

// Variabili per tenere traccia della visualizzazione corrente
let currentLabelType = 'standard';
let specialProducts = [];
let currentProduct = null;

// Aggiorna questa parte per rendere globali le funzioni di caricamento
let loadProducts; // Dichiarazione globale
let loadSpecialLabels; // Dichiarazione globale

document.addEventListener('DOMContentLoaded', async () => {
    const searchInput = document.getElementById('searchInput');
    const editButton = document.getElementById('editButton');
    const customWeight = document.getElementById('customWeight');
    const copies = document.getElementById('copies');
    const printButton = document.getElementById('printButton');
    const statusDiv = document.getElementById('status');
    const batchTodayBtn = document.getElementById('batchToday');
    const batchTomorrowBtn = document.getElementById('batchTomorrow');
    
    let allProducts = [];
    let batchDate = new Date(); // Default: oggi
    
    // Variabile globale per tenere traccia dello stato della data manuale
    let useManualDate = false;
    
    // Gestione checkbox data manuale
    const manualDateCheckbox = document.getElementById('manualDateCheckbox');
    if (manualDateCheckbox) {
        manualDateCheckbox.addEventListener('change', function() {
            useManualDate = this.checked;
            // Passa la variabile a PrinterManager
            PrinterManager.useManualDate = useManualDate;
            
            // Aggiorna l'anteprima corrente in base al tipo di etichetta
            if (currentProduct) {
                if (currentLabelType === 'special') {
                    updateSpecialLabelPreview(currentProduct.Codice);
                } else {
                    updatePreview(currentProduct, customWeight.value ? parseInt(customWeight.value) : null);
                }
            }
        });
    }
    
    // Gestione pulsanti data lotto per supportare entrambi i tipi di etichette
    batchTodayBtn.addEventListener('click', () => {
        batchDate = new Date();
        updateBatchButtons();
        if (currentProduct) {
            if (currentLabelType === 'special') {
                updateSpecialLabelPreview(currentProduct.Codice);
            } else {
                updatePreview(currentProduct, customWeight.value ? parseInt(customWeight.value) : null);
            }
        }
    });
    
    batchTomorrowBtn.addEventListener('click', () => {
        batchDate = new Date();
        batchDate.setDate(batchDate.getDate() + 1);
        updateBatchButtons();
        if (currentProduct) {
            if (currentLabelType === 'special') {
                updateSpecialLabelPreview(currentProduct.Codice);
            } else {
                updatePreview(currentProduct, customWeight.value ? parseInt(customWeight.value) : null);
            }
        }
    });
    
    // Funzione per aggiornare lo stato visivo dei pulsanti
    function updateBatchButtons() {
        batchTodayBtn.classList.remove('active');
        batchTomorrowBtn.classList.remove('active');
        
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);
        
        const batchDay = new Date(batchDate);
        batchDay.setHours(0, 0, 0, 0);
        
        if (batchDay.getTime() === today.getTime()) {
            batchTodayBtn.classList.add('active');
        } else if (batchDay.getTime() === tomorrow.getTime()) {
            batchTomorrowBtn.classList.add('active');
        }
    }

    // Funzione per caricare i prodotti
    loadProducts = async function() {
        try {
            const response = await fetch(`${SERVER_URL}/api/products`);
            allProducts = await response.json();
            updateProductList(allProducts);
        } catch (error) {
            console.error('Errore nel caricamento dei prodotti:', error);
        }
    }

    // Funzione per aggiornare la lista dei prodotti filtrata
    function updateProductList(products) {
        const productsTableBody = document.querySelector('#productsTable tbody');
        productsTableBody.innerHTML = '';
        
        if (products.length === 0) {
            const tr = document.createElement('tr');
            tr.innerHTML = `<td colspan="3" class="no-products">Nessun prodotto trovato</td>`;
            productsTableBody.appendChild(tr);
            return;
        }
        
        products.forEach(product => {
            const tr = document.createElement('tr');
            tr.dataset.code = product.Codice;
            tr.innerHTML = `
                <td>${product.Codice}</td>
                <td>${product.Descrizione}</td>
                <td class="action-cell">
                    <button class="select-btn">Seleziona</button>
                </td>
            `;
            
            // Aggiungi event listener per selezionare il prodotto quando si fa clic sulla riga
            tr.addEventListener('click', () => selectProduct(product.Codice));
            
            // Aggiungi event listener specifico per il pulsante Seleziona
            const selectBtn = tr.querySelector('.select-btn');
            selectBtn.addEventListener('click', (e) => {
                e.stopPropagation(); // Previene il doppio trigger dell'evento click
                selectProduct(product.Codice);
            });
            
            productsTableBody.appendChild(tr);
        });
    }

    // Funzione per selezionare un prodotto
    async function selectProduct(code) {
        // Rimuovi la classe selected da tutte le righe
        document.querySelectorAll('#productsTable tbody tr').forEach(row => {
            row.classList.remove('selected');
        });
        
        // Aggiungi la classe selected alla riga selezionata
        const selectedRow = document.querySelector(`#productsTable tbody tr[data-code="${code}"]`);
        if (selectedRow) {
            selectedRow.classList.add('selected');
        }
        
        // Abilita il pulsante di modifica
        editButton.disabled = !code;
        
        if (code) {
            try {
                const response = await fetch(`${SERVER_URL}/api/products/${code}`);
                currentProduct = await response.json();
                updatePreview(currentProduct);
                if (customWeight) customWeight.value = currentProduct.PesoStandard || '';
            } catch (error) {
                console.error('Errore nel recupero del prodotto:', error);
            }
        } else {
            currentProduct = null;
            clearPreview();
        }
    }

    // Funzione per filtrare i prodotti
    function filterProducts(searchText) {
        const filtered = allProducts.filter(product => {
            const searchLower = searchText.toLowerCase();
            return product.Codice.toLowerCase().includes(searchLower) ||
                   product.Descrizione.toLowerCase().includes(searchLower);
        });
        updateProductList(filtered);
    }

    // Event Listeners
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            filterProducts(e.target.value);
        });
    }

    // Aggiungi event listener per aggiornare l'anteprima quando cambia il peso
    customWeight.addEventListener('input', () => {
        if (currentProduct) {
            const weightValue = customWeight.value ? parseInt(customWeight.value) : null;
            updatePreview(currentProduct, weightValue);
        }
    });

    // Funzione per formattare la data di scadenza
    function calcolaDataScadenza(giorniScadenza) {
        if (!giorniScadenza) return null;
        const oggi = new Date();
        const scadenza = new Date(oggi);
        scadenza.setDate(oggi.getDate() + giorniScadenza);
        return scadenza.toLocaleDateString('it-IT');
    }

    // Aggiorna l'anteprima dell'etichetta
    function updatePreview(product, customWeight = null) {
        currentProduct = product;
        
        // Calcola date in base allo stato attuale
        const batchDateStr = useManualDate ? "______________________" : formatDate(batchDate);
        
        // Calcola data scadenza solo se non è in modalità manuale
        let expiryDateStr = "______________________";
        if (!useManualDate && product.GiorniScadenza) {
            expiryDateStr = calculateExpiryDate(batchDate, product.GiorniScadenza);
        }
        
        // Se siamo in modalità etichette speciali e l'oggetto ha IngredientiFissi
        if (currentLabelType === 'special' || product.IngredientiFissi) {
            updateSpecialLabelPreview(product);
            return;
        }
        
        // Altrimenti procedi con l'aggiornamento dell'anteprima standard
        const preview = document.querySelector('.label-content');
        const displayWeight = customWeight || product.PesoStandard;
        const hadWeightBefore = preview.querySelector('.product-details') !== null;
        
        preview.innerHTML = `
            <div class="header">
                <img src="/assets/logo.png" alt="Chef Service" class="logo">
                <div class="product-info">
                    <div class="product-name">${product.Descrizione || ''}</div>
                    ${product.Descrizione2 ? `<div class="product-description">${product.Descrizione2}</div>` : ''}
                </div>
            </div>
            
            ${product.Ingredienti ? `
                <div class="ingredients label-section">
                    Ingredienti: ${product.Ingredienti}
                </div>
            ` : ''}
            
            ${displayWeight ? `
                <div class="product-details">
                    PESO: ${displayWeight}g
                </div>
            ` : ''}
            
            <div class="storage label-section">
                In questo laboratorio lavoriamo:<br>
                CEREALI GLUTINE, LATTE, SEDANO, SOIA, SENAPE,<br>
                SEMI SESAMO, UOVA, PESCE, MOLLUSCHI, CROSTACEI
            </div>
            
            <div class="expiry-dates">
                Lotto del: ${batchDateStr}<br>
                Da consumarsi entro il: ${expiryDateStr}
            </div>
            
            <div class="company-info">
                TUA AZIENDA SRL<br>
                Via della tua azienda, 50, 26010 Bagnolo Cremasco CR<br>
                Tel. 0373 111111
            </div>
        `;
        
        // Aggiungi animazione quando cambia il peso
        if (hadWeightBefore && displayWeight) {
            const weightEl = preview.querySelector('.product-details');
            if (weightEl) {
                weightEl.classList.add('updating');
                setTimeout(() => {
                    weightEl.classList.remove('updating');
                }, 500);
            }
        }
        
        // Abilita il pulsante di stampa
        printButton.disabled = false;
        editButton.disabled = false;
    }

    function clearPreview() {
        const preview = document.querySelector('.label-content');
        preview.innerHTML = '';
        if (customWeight) customWeight.value = '';
        if (copies) copies.value = '1';
    }

    // Aggiungi classe active al div status quando aggiunto
    function updateStatus(message, type = 'success') {
        statusDiv.textContent = message;
        statusDiv.className = ''; // Rimuovi tutte le classi
        statusDiv.classList.add(type);
        statusDiv.classList.add('active');
        
        // Rimuovi la classe active dopo 5 secondi
        setTimeout(() => {
            statusDiv.classList.remove('active');
        }, 5000);
    }

    // Funzione per formattare la data (DD/MM/YYYY)
    function formatDate(date) {
        const day = date.getDate().toString().padStart(2, '0');
        const month = (date.getMonth() + 1).toString().padStart(2, '0');
        const year = date.getFullYear();
        return `${day}/${month}/${year}`;
    }
    
    // Funzione per calcolare la data di scadenza
    function calculateExpiryDate(startDate, days) {
        const expiryDate = new Date(startDate);
        expiryDate.setDate(expiryDate.getDate() + days);
        return formatDate(expiryDate);
    }

    // Gestione pulsante stampa
    printButton.addEventListener('click', async () => {
        if (!currentProduct) {
            updateStatus('Seleziona un prodotto prima di stampare', 'error');
            return;
        }
        
        const weight = customWeight.value ? parseInt(customWeight.value) : null;
        const numCopies = parseInt(copies.value) || 1;
        
        // Verifica che il peso sia stato inserito per le etichette standard
        if (currentLabelType === 'standard' && !weight && !currentProduct.PesoFisso) {
            updateStatus('Inserisci un peso valido prima di stampare', 'error');
            return;
        }
        
        try {
            updateStatus('Apertura form di stampa...', 'info');
            
            // Salva la data del lotto corrente per il PrinterManager
            PrinterManager.currentBatchDate = new Date(batchDate);
            
            // Salva lo stato dell'opzione data manuale nel PrinterManager
            PrinterManager.useManualDate = useManualDate;
            
            // Prepara il contenuto HTML dell'etichetta
            const labelContent = document.querySelector('.label-content').innerHTML;
            
            // Memorizza i dati dell'ultima stampa
            PrinterManager.lastPrintData = {
                product: currentProduct,
                weight: weight || currentProduct.PesoFisso || 0,
                copies: numCopies
            };
            
            // Invia la richiesta di apertura del form
            await PrinterManager.print(labelContent, numCopies);
            
            updateStatus('Form di stampa aperto con successo', 'success');
        } catch (error) {
            console.error('Errore durante l\'apertura del form:', error);
            updateStatus(`Errore: ${error.message}`, 'error');
        }
    });

    // Gestione pulsante modifica
    editButton.addEventListener('click', () => {
        if (!currentProduct) return;
        
        // Controlla se è un'etichetta speciale o standard
        if (currentLabelType === 'special' || (currentProduct.IngredientiFissi && currentProduct.IngredientiFissi.length > 0)) {
            // È un'etichetta speciale
            SpecialLabelForm.showForm(currentProduct);
        } else {
            // È un'etichetta standard
            NewProductForm.showForm(currentProduct);
        }
    });

    // Inizializza lo stato dei pulsanti
    updateBatchButtons();
    
    // Funzione per ottimizzare il layout
    function optimizeLayout() {
        // Calcola l'altezza disponibile per la tabella dei prodotti
        const actionsPanelHeight = document.querySelector('.actions-panel').offsetHeight;
        const actionHeaderHeight = document.querySelector('.action-header').offsetHeight;
        const searchContainerHeight = document.querySelector('.search-container').offsetHeight;
        
        // Lascia un po' di spazio per margini e padding
        const availableHeight = actionsPanelHeight - actionHeaderHeight - searchContainerHeight - 30;
        
        // Imposta l'altezza della tabella
        document.querySelector('.products-table-container').style.height = `${availableHeight}px`;
    }
    
    // Esegui l'ottimizzazione del layout dopo il caricamento della pagina
    window.addEventListener('load', optimizeLayout);
    window.addEventListener('resize', optimizeLayout);
    
    // Corretta gestione dei pulsanti per etichette standard/speciali
    document.querySelector('.filter-standard').addEventListener('click', async function() {
        currentLabelType = 'standard';
        document.querySelector('.filter-special').classList.remove('active');
        this.classList.add('active');
        
        // Aggiorna il pulsante di aggiunta per le etichette standard
        document.querySelector('.add-button').innerHTML = '<span class="icon">+</span> Aggiungi Nuovo Prodotto';
        document.querySelector('.add-button').onclick = function() { 
            NewProductForm.showForm();
        };
        
        // Carica prodotti standard
        await loadProducts();
    });
    
    document.querySelector('.filter-special').addEventListener('click', async function() {
        currentLabelType = 'special';
        document.querySelector('.filter-standard').classList.remove('active');
        this.classList.add('active');
        
        // Aggiorna il pulsante di aggiunta per le etichette speciali
        document.querySelector('.add-button').innerHTML = '<span class="icon">+</span> Aggiungi Etichetta Speciale';
        document.querySelector('.add-button').onclick = function() { 
            SpecialLabelForm.showForm();
        };
        
        // Carica etichette speciali
        await loadSpecialLabels();
    });
    
    // Funzione per caricare le etichette speciali
    loadSpecialLabels = async function() {
        try {
            const searchTerm = document.getElementById('searchInput').value || '';
            const response = await fetch(`${SERVER_URL}/api/special-labels?search=${encodeURIComponent(searchTerm)}`);
            
            if (!response.ok) {
                throw new Error('Errore nel recupero delle etichette speciali');
            }
            
            specialProducts = await response.json();
            
            // Svuota la tabella corrente per inserire le etichette speciali
            const tableBody = document.querySelector('#productsTable tbody');
            tableBody.innerHTML = '';
            
            // Inserisci le etichette speciali nella tabella
            specialProducts.forEach(label => {
                const row = document.createElement('tr');
                row.innerHTML = `
                    <td>${label.Codice}</td>
                    <td>${label.Descrizione}</td>
                    <td>
                        <button class="btn-select" onclick="updateSpecialLabelPreview('${label.Codice}')">Seleziona</button>
                    </td>
                `;
                tableBody.appendChild(row);
            });
            
            // Aggiorna visibilità dei controlli - Aggiungi controllo null
            const printControls = document.getElementById('printControls');
            if (printControls) {
                printControls.style.display = 'none';
            }
        } catch (error) {
            console.error('Errore:', error);
            alert('Si è verificato un errore durante il caricamento delle etichette speciali.');
        }
    };
    
    // Funzione per aggiornare l'anteprima di un'etichetta speciale
    window.updateSpecialLabelPreview = function(codice) {
        const label = specialProducts.find(l => l.Codice === codice);
        if (!label) return;
        
        currentProduct = label;
        
        // Estrai gli ingredienti
        let ingredienti = [];
        
        try {
            if (typeof label.IngredientiFissi === 'string') {
                ingredienti = JSON.parse(label.IngredientiFissi);
            } else if (Array.isArray(label.IngredientiFissi)) {
                ingredienti = label.IngredientiFissi;
            }
        } catch (e) {
            console.error('Errore nel parsing degli ingredienti:', e);
        }
        
        // Formatta la data in base alla scelta dell'utente
        const dataFormattata = useManualDate ? "______________________" : formatDate(batchDate);
        
        // Aggiorna l'anteprima
        const preview = document.querySelector('.label-content');
        preview.innerHTML = `
            <div class="special-label-content">
                <div class="company-info-top">
                    TUA AZIENDA<br>SRL
                </div>
                
                <div class="special-field">DATA ${dataFormattata}</div>
                <div class="special-field">DIETA _______________________</div>
                <div class="special-field">PIATTO _______________________</div>
                
                <div class="ingredients-checklist">
                    ${ingredienti.map(ingrediente => `
                        <div class="ingredient-checkbox-row">
                            <div class="ingredient-name">${ingrediente}</div>
                            <div class="checkbox-square">□</div>
                        </div>
                    `).join('')}
                </div>
                
                <div class="special-field">CARBOIDRATO _______________________</div>
                <div class="special-field">PROTEINA _______________________</div>
            </div>
        `;
        
        // Mostra i controlli di stampa e le opzioni speciali
        const printControls = document.getElementById('printControls');
        if (printControls) {
            printControls.style.display = 'block';
        }
        
        const specialOptionsContainer = document.getElementById('specialOptionsContainer');
        if (specialOptionsContainer) {
            specialOptionsContainer.style.display = 'block';
        }
        
        const customWeightContainer = document.getElementById('customWeightContainer');
        if (customWeightContainer) {
            customWeightContainer.style.display = 'none';
        }
        
        const editButton = document.getElementById('editButton');
        if (editButton) {
            editButton.style.display = 'inline-block';
            editButton.onclick = function() {
                SpecialLabelForm.showForm(label);
            };
        }
    };
    
    // Carica i prodotti all'avvio
    await loadProducts();

    // Aggiungi questo alla fine della funzione DOMContentLoaded
    document.getElementById('confirmSuccess').addEventListener('click', async () => {
        await PrinterManager.logSuccessfulPrint();
        PrinterManager.hidePrintConfirmation();
        updateStatus('Stampa completata e registrata con successo!', 'success');
    });

    document.getElementById('confirmFailure').addEventListener('click', () => {
        PrinterManager.hidePrintConfirmation();
        updateStatus('Stampa non riuscita. Riprova.', 'error');
    });
}); 