document.addEventListener('DOMContentLoaded', async () => {
    // Configurazione
    const API_URL = window.location.origin;
    const ITEMS_PER_PAGE = 20;
    
    // Stato dell'applicazione
    let allProducts = [];
    let filteredProducts = [];
    let currentPage = 1;
    
    // Funzione per ottenere categorie uniche
    function getUniqueCategories() {
        const categories = new Set(allProducts.map(p => p.Categoria).filter(Boolean)); // Filtra null/undefined
        return [...categories].sort(); // Ritorna array ordinato
    }
    
    // Elementi DOM
    const productsTableBody = document.querySelector('#productsTable tbody');
    const searchInput = document.getElementById('searchInput');
    const searchBtn = document.getElementById('searchBtn');
    const resetBtn = document.getElementById('resetBtn');
    const addRowBtn = document.getElementById('addRowBtn');
    const importBtn = document.getElementById('importBtn');
    const exportBtn = document.getElementById('exportBtn');
    const prevPageBtn = document.getElementById('prevPage');
    const nextPageBtn = document.getElementById('nextPage');
    const pageInfoEl = document.getElementById('pageInfo');
    
    // Modals
    const importModal = document.getElementById('importModal');
    const confirmModal = document.getElementById('confirmModal');
    const confirmDeleteBtn = document.getElementById('confirmDeleteBtn');
    const cancelDeleteBtn = document.getElementById('cancelDeleteBtn');
    const closeModalBtns = document.querySelectorAll('.close-btn');
    
    // Inizializzazione
    init();
    
    async function init() {
        try {
            console.log('Inizializzazione applicazione...');
            
            // Carica i prodotti
            await loadProducts();
            
            // Inizializza l'editor inline passando le funzioni necessarie
            window.inlineEditor = new InlineEditor(
                'productsTable',
                API_URL,
                getUniqueCategories, // Passa la funzione getter categorie
                createProduct        // Passa la funzione per creare prodotti
            );
            
            // Rendi createProduct accessibile globalmente se necessario (usato in inline-editor)
            // Alternativa migliore è che inlineEditor chiami this.createProductHandler
            window.inlineEditor.createProductHandler = createProduct;
            
            // Aggiungi event listeners
            setupEventListeners();
            
            console.log('Inizializzazione completata');
        } catch (error) {
            console.error('Errore durante l\'inizializzazione:', error);
            showError(`Si è verificato un errore durante il caricamento dei dati: ${error.message}`);
        }
    }
    
    function setupEventListeners() {
        // Ricerca
        searchBtn.addEventListener('click', () => {
            filterProducts(searchInput.value);
        });
        
        searchInput.addEventListener('keyup', (e) => {
            if (e.key === 'Enter') {
                filterProducts(searchInput.value);
            }
        });
        
        resetBtn.addEventListener('click', () => {
            searchInput.value = '';
            filterProducts('');
        });
        
        // Import/Export
        importBtn.addEventListener('click', openImportModal);
        exportBtn.addEventListener('click', exportProducts);
        
        // Paginazione
        if (prevPageBtn) prevPageBtn.addEventListener('click', () => changePage(-1));
        if (nextPageBtn) nextPageBtn.addEventListener('click', () => changePage(1));
        
        // Modal di conferma eliminazione
        if (confirmDeleteBtn) {
            confirmDeleteBtn.addEventListener('click', async () => {
                const productId = confirmDeleteBtn.getAttribute('data-id');
                await deleteProduct(productId);
                closeConfirmModal();
            });
        }
        
        if (cancelDeleteBtn) {
            cancelDeleteBtn.addEventListener('click', closeConfirmModal);
        }
        
        // Chiusura modals
        closeModalBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                const modal = btn.closest('.modal');
                modal.style.display = 'none';
            });
        });
        
        // Form di importazione
        const importForm = document.getElementById('importForm');
        if (importForm) {
            importForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                const file = document.getElementById('csvFile').files[0];
                const headerRow = document.getElementById('headerRow').checked;
                const overwriteExisting = document.getElementById('overwriteExisting').checked;
                
                if (file) {
                    await importFromCsv(file, { headerRow, overwriteExisting });
                }
            });
        }
    }
    
    async function loadProducts() {
        try {
            const response = await fetch(`${API_URL}/api/products`);
            
            if (!response.ok) {
                throw new Error(`Errore HTTP ${response.status}`);
            }
            
            allProducts = await response.json();
            filteredProducts = [...allProducts];
            
            renderTable();
            
        } catch (error) {
            console.error('Errore nel caricamento dei prodotti:', error);
            showError(`Errore nel caricamento dei prodotti: ${error.message}`);
        }
    }
    
    function filterProducts(query) {
        query = query.toLowerCase().trim();
        
        if (!query) {
            filteredProducts = [...allProducts];
        } else {
            filteredProducts = allProducts.filter(product => {
                return Object.values(product).some(value => {
                    if (value === null || value === undefined) return false;
                    return String(value).toLowerCase().includes(query);
                });
            });
        }
        
        currentPage = 1;
        renderTable();
    }
    
    function renderTable() {
        const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
        const endIndex = startIndex + ITEMS_PER_PAGE;
        const productsToShow = filteredProducts.slice(startIndex, endIndex);
        
        productsTableBody.innerHTML = '';
        
        if (productsToShow.length === 0) {
            productsTableBody.innerHTML = '<tr><td colspan="10" class="text-center">Nessun prodotto trovato</td></tr>';
            return;
        }
        
        productsToShow.forEach(product => {
            const row = document.createElement('tr');
            row.setAttribute('data-id', product.Codice);
            
            row.innerHTML = `
                <td class="editable-cell" data-id="${product.Codice}">${escapeHtml(product.Codice)}</td>
                <td class="editable-cell">${escapeHtml(product.Descrizione)}</td>
                <td class="editable-cell">${escapeHtml(product.Categoria || '')}</td>
                <td class="editable-cell">${escapeHtml(product.Descrizione2 || '')}</td>
                <td class="editable-cell text-truncate" title="${escapeHtml(product.Ingredienti || '')}">${escapeHtml(product.Ingredienti || '')}</td>
                <td class="editable-cell text-right">${product.PesoStandard || ''}</td>
                <td class="editable-cell text-right">${product.Prezzo ? product.Prezzo.toFixed(2) : ''}</td>
                <td class="editable-cell text-right">${product.GiorniScadenza || ''}</td>
                <td class="editable-cell">${escapeHtml(product.Conservazione || '')}</td>
                <td class="actions-cell">
                    <div class="action-buttons">
                        <button class="action-btn delete-btn" data-id="${product.Codice}">Elimina</button>
                    </div>
                </td>
            `;
            
            productsTableBody.appendChild(row);
        });
        
        // Aggiorna la paginazione
        updatePagination();
        
        document.querySelectorAll('.delete-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const productId = btn.getAttribute('data-id');
                openDeleteConfirmation(productId);
            });
        });
    }
    
    function updatePagination() {
        const totalPages = Math.ceil(filteredProducts.length / ITEMS_PER_PAGE);
        
        if (pageInfoEl) {
            pageInfoEl.textContent = `Pagina ${currentPage} di ${totalPages || 1}`;
        }
        
        if (prevPageBtn) {
            prevPageBtn.disabled = currentPage <= 1;
        }
        
        if (nextPageBtn) {
            nextPageBtn.disabled = currentPage >= totalPages;
        }
    }
    
    function openDeleteConfirmation(productId) {
        const product = allProducts.find(p => p.Codice === productId);
        if (!product) {
            console.error("Prodotto non trovato per l'eliminazione:", productId);
            showError("Impossibile trovare il prodotto da eliminare.");
            return;
        }
    
        const deleteProductInfo = document.getElementById('deleteProductInfo');
        if (deleteProductInfo) {
            deleteProductInfo.textContent = `${product.Codice} - ${product.Descrizione}`;
        }
    
        if (confirmDeleteBtn) {
            confirmDeleteBtn.setAttribute('data-id', productId);
        }
    
        if (confirmModal) {
            confirmModal.style.display = 'block';
        }
    }

    function changePage(delta) {
        const totalPages = Math.ceil(filteredProducts.length / ITEMS_PER_PAGE);
        const newPage = currentPage + delta;
        
        if (newPage >= 1 && newPage <= totalPages) {
            currentPage = newPage;
            renderTable();
        }
    }
    
    async function deleteProduct(productId) {
        try {
            const response = await fetch(`${API_URL}/api/products/${productId}`, {
                method: 'DELETE'
            });
            
            if (!response.ok) {
                throw new Error(`Errore HTTP ${response.status}`);
            }
            
            // Rimuovi il prodotto dalla lista
            allProducts = allProducts.filter(p => p.Codice !== productId);
            filteredProducts = filteredProducts.filter(p => p.Codice !== productId);
            
            renderTable();
            showMessage('Prodotto eliminato con successo');
            
        } catch (error) {
            console.error('Errore nell\'eliminazione del prodotto:', error);
            showError(`Errore nell'eliminazione del prodotto: ${error.message}`);
        }
    }
    
    function openImportModal() {
        if (importModal) {
            importModal.style.display = 'block';
        }
    }
    
    function closeImportModal() {
        if (importModal) {
            importModal.style.display = 'none';
            document.getElementById('importForm').reset();
        }
    }
    
    function closeConfirmModal() {
        if (confirmModal) {
            confirmModal.style.display = 'none';
        }
    }
    
    async function exportProducts() {
        try {
            const response = await fetch(`${API_URL}/api/products/export`);
            
            if (!response.ok) {
                throw new Error(`Errore HTTP ${response.status}`);
            }
            
            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.style.display = 'none';
            a.href = url;
            a.download = 'prodotti.csv';
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            
        } catch (error) {
            console.error('Errore nell\'esportazione dei prodotti:', error);
            showError(`Errore nell'esportazione dei prodotti: ${error.message}`);
        }
    }
    
    async function importFromCsv(file, options) {
        try {
            const formData = new FormData();
            formData.append('file', file);
            formData.append('headerRow', options.headerRow);
            formData.append('overwriteExisting', options.overwriteExisting);
            
            const response = await fetch(`${API_URL}/api/products/import`, {
                method: 'POST',
                body: formData
            });
            
            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || `Errore HTTP ${response.status}`);
            }
            
            const result = await response.json();
            
            // Ricarica i prodotti dopo l'importazione
            await loadProducts();
            closeImportModal();
            
            showMessage(`Importazione completata: ${result.imported} prodotti importati, ${result.updated} aggiornati, ${result.errors} errori`);
            
        } catch (error) {
            console.error('Errore nell\'importazione dei prodotti:', error);
            showError(`Errore nell'importazione dei prodotti: ${error.message}`);
        }
    }
    
    // Funzione per creare un nuovo prodotto
    async function createProduct(productData) {
        console.log("Dati ricevuti da inline-editor:", JSON.stringify(productData, null, 2));
        try {
            const apiData = { ...productData }; // Clona per sicurezza

            // Mappatura esplicita per garantire i nomi corretti delle colonne API
            // Questo gestisce il caso in cui inline-editor fornisca ancora i vecchi nomi
            if (apiData.hasOwnProperty('Peso (g)')) {
                 apiData.PesoStandard = apiData['Peso (g)'];
                 delete apiData['Peso (g)']; // Rimuovi la chiave vecchia
            }
             if (apiData.hasOwnProperty('Scadenza (gg)')) {
                 apiData.GiorniScadenza = apiData['Scadenza (gg)'];
                 delete apiData['Scadenza (gg)']; // Rimuovi la chiave vecchia
            }

            // Converti i tipi numerici (ora usando i nomi corretti garantiti)
            // Gestisci stringhe vuote, null, undefined prima della conversione
            if (apiData.PesoStandard !== undefined && apiData.PesoStandard !== null && String(apiData.PesoStandard).trim() !== '') {
                 apiData.PesoStandard = parseInt(String(apiData.PesoStandard).trim(), 10); // Aggiungi radix 10
                 if (isNaN(apiData.PesoStandard)) {
                     console.warn("Valore PesoStandard non valido dopo conversione, rimosso:", productData.PesoStandard);
                     delete apiData.PesoStandard; // Rimuovi se non è un numero valido
                 }
            } else {
                 // Se il campo originale era vuoto/null/undefined, assicurati che venga rimosso
                 delete apiData.PesoStandard;
            }

            if (apiData.Prezzo !== undefined && apiData.Prezzo !== null && String(apiData.Prezzo).trim() !== '') {
                 // Sostituisci la virgola con il punto per il parsing corretto
                 const prezzoString = String(apiData.Prezzo).trim().replace(',', '.');
                 apiData.Prezzo = parseFloat(prezzoString);
                 if (isNaN(apiData.Prezzo)) {
                     console.warn("Valore Prezzo non valido dopo conversione, rimosso:", productData.Prezzo);
                     delete apiData.Prezzo;
                 }
            } else {
                 delete apiData.Prezzo;
            }

             if (apiData.GiorniScadenza !== undefined && apiData.GiorniScadenza !== null && String(apiData.GiorniScadenza).trim() !== '') {
                 apiData.GiorniScadenza = parseInt(String(apiData.GiorniScadenza).trim(), 10); // Aggiungi radix 10
                 if (isNaN(apiData.GiorniScadenza)) {
                     console.warn("Valore GiorniScadenza non valido dopo conversione, rimosso:", productData.GiorniScadenza);
                     delete apiData.GiorniScadenza;
                 }
            } else {
                 delete apiData.GiorniScadenza;
            }

            // Rimuovi eventuali campi con valori null o undefined rimasti
            // (Non rimuovere stringhe vuote qui, potrebbero essere valide per alcuni campi testo)
            // (Non rimuovere 0, è un valore numerico valido)
            Object.keys(apiData).forEach(key => {
                if (apiData[key] === null || apiData[key] === undefined) {
                    delete apiData[key];
                }
            });

            console.log("Dati inviati al server:", JSON.stringify(apiData, null, 2)); // Log per debug finale

            const response = await fetch(`${API_URL}/api/products`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(apiData),
            });

            if (!response.ok) {
                let errorMsg = `Errore HTTP ${response.status}`;
                try {
                    const errorData = await response.json();
                    errorMsg = errorData.error || errorData.message || errorMsg;
                } catch (e) { /* Ignora errore parsing json */ }
                // Lancia l'errore per essere catturato dal blocco catch esterno
                throw new Error(errorMsg);
            }

            const result = await response.json(); // L'API restituisce { message: '...', product: {...} }
            console.log("Prodotto creato con successo:", result.product || result); // Logga il prodotto restituito
            showMessage('Prodotto creato con successo!'); // Mostra notifica successo

            // Ricarica i dati e aggiorna la tabella
            await loadProducts(); // Ricarica tutti i prodotti
            renderTable(); // Renderizza la tabella con la pagina corrente
            updatePagination(); // Aggiorna info paginazione

            // Potresti voler andare all'ultima pagina per vedere il nuovo prodotto
            // goToLastPage(); // Implementa questa funzione se necessario

            return result.product; // Restituisce il prodotto creato

        } catch (error) {
            console.error('Errore nella creazione del prodotto:', error);
            showError(`Errore creazione: ${error.message}`);
            // Rilancia l'errore per permettere a inline-editor di gestirlo se necessario
            throw error;
        }
    }
    
    // Utility
    function escapeHtml(str) {
        if (!str) return '';
        return str
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }
    
    function showMessage(message) {
        showNotification(message, 'success');
    }
    
    function showError(message) {
        showNotification(message, 'error');
    }
    
    function showNotification(message, type) {
        // Implementa un sistema di notifiche
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.textContent = message;
        document.body.appendChild(notification);
        
        setTimeout(() => {
            notification.classList.add('show');
        }, 10);
        
        setTimeout(() => {
            notification.classList.remove('show');
            setTimeout(() => {
                document.body.removeChild(notification);
            }, 300);
        }, type === 'error' ? 5000 : 3000);
    }
});