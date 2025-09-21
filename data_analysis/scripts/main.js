document.addEventListener('DOMContentLoaded', async () => {
    // Configurazione
    const API_URL = window.location.origin;
    const API_PATH = '/api/data-analysis';
    const ITEMS_PER_PAGE = 20;
    let currentPage = 1;
    let allStampe = [];
    let filteredStampe = [];
    
    // Elementi DOM
    const totalePrintsEl = document.querySelector('#totalePrints .stat-value');
    const totaleCopieEl = document.querySelector('#totaleCopie .stat-value');
    const prodottiUniciEl = document.querySelector('#prodottiUnici .stat-value');
    const mediaStampeEl = document.querySelector('#mediaStampe .stat-value');
    const stampeTableBody = document.querySelector('#stampeTable tbody');
    const searchInput = document.getElementById('searchInput');
    const dateFromInput = document.getElementById('dateFrom');
    const dateToInput = document.getElementById('dateTo');
    const filterBtn = document.getElementById('filterBtn');
    const resetBtn = document.getElementById('resetBtn');
    const prevPageBtn = document.getElementById('prevPage');
    const nextPageBtn = document.getElementById('nextPage');
    const pageInfoEl = document.getElementById('pageInfo');
    const periodBtns = document.querySelectorAll('.period-btn');
    
    // Inizializzazione
    init();
    
    async function init() {
        try {
            console.log('Inizializzazione applicazione...');
            
            // Carica le statistiche
            await loadStatistiche();
            
            // Carica i dati delle stampe
            await loadStampe();
            
            // Carica il grafico temporale
            await loadTimeChart('settimanale');
            
            // Aggiungi event listeners
            setupEventListeners();
            
            console.log('Inizializzazione completata');
        } catch (error) {
            console.error('Errore durante l\'inizializzazione:', error);
            alert(`Si è verificato un errore durante il caricamento dei dati: ${error.message}`);
        }
    }
    
    // Funzioni principali
    async function loadStatistiche() {
        try {
            console.log('Caricamento statistiche...');
            const response = await fetch(`${API_URL}${API_PATH}/statistiche`);
            
            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(`Errore HTTP ${response.status}: ${errorText}`);
            }
            
            const stats = await response.json();
            console.log('Statistiche caricate:', stats);
            
            // Aggiorna le card delle statistiche
            totalePrintsEl.textContent = stats.totalePrints.toLocaleString();
            totaleCopieEl.textContent = stats.totaleCopie.toLocaleString();
            
            const prodottiUnici = stats.prodottiPiuStampati.length;
            prodottiUniciEl.textContent = prodottiUnici.toLocaleString();
            
            const mediaStampe = stats.totalePrints > 0 
                ? (stats.totaleCopie / stats.totalePrints).toFixed(1) 
                : '0';
            mediaStampeEl.textContent = mediaStampe;
            
            // Aggiorna i grafici
            updateProductsChart(stats.prodottiPiuStampati.slice(0, 5));
            updateCategoriesChart(stats.statistichePerCategoria);
            
        } catch (error) {
            console.error('Errore nel caricamento delle statistiche:', error);
            throw new Error(`Errore nel caricamento delle statistiche: ${error.message}`);
        }
    }
    
    async function loadStampe() {
        try {
            const response = await fetch(`${API_URL}${API_PATH}/stampe`);
            if (!response.ok) throw new Error('Errore nel caricamento delle stampe');
            
            allStampe = await response.json();
            filteredStampe = [...allStampe];
            
            renderTable();
            
        } catch (error) {
            console.error('Errore nel caricamento delle stampe:', error);
            alert('Errore nel caricamento delle stampe. Controlla la console per dettagli.');
        }
    }
    
    function renderTable() {
        const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
        const endIndex = startIndex + ITEMS_PER_PAGE;
        const stampeToShow = filteredStampe.slice(startIndex, endIndex);
        
        stampeTableBody.innerHTML = '';
        
        if (stampeToShow.length === 0) {
            const tr = document.createElement('tr');
            tr.innerHTML = `<td colspan="6" class="no-data">Nessun dato disponibile</td>`;
            stampeTableBody.appendChild(tr);
        } else {
            stampeToShow.forEach(stampa => {
                const tr = document.createElement('tr');
                const timestamp = new Date(stampa.timestamp);
                const formattedDate = `${timestamp.toLocaleDateString()} ${timestamp.toLocaleTimeString()}`;
                
                tr.innerHTML = `
                    <td>${formattedDate}</td>
                    <td>${stampa.codice_prodotto}</td>
                    <td>${stampa.nome_prodotto}</td>
                    <td>${stampa.Categoria || '-'}</td>
                    <td>${stampa.peso}</td>
                    <td>${stampa.copie}</td>
                `;
                
                stampeTableBody.appendChild(tr);
            });
        }
        
        // Aggiorna la paginazione
        const totalPages = Math.ceil(filteredStampe.length / ITEMS_PER_PAGE);
        pageInfoEl.textContent = `Pagina ${currentPage} di ${totalPages || 1}`;
        
        prevPageBtn.disabled = currentPage <= 1;
        nextPageBtn.disabled = currentPage >= totalPages;
    }
    
    function applyFilters() {
        const searchTerm = searchInput.value.toLowerCase();
        const dateFrom = dateFromInput.value ? new Date(dateFromInput.value) : null;
        const dateTo = dateToInput.value ? new Date(dateToInput.value + 'T23:59:59') : null;
        
        filteredStampe = allStampe.filter(stampa => {
            // Filtro di ricerca
            const matchesSearch = searchTerm === '' || 
                stampa.nome_prodotto.toLowerCase().includes(searchTerm) ||
                stampa.codice_prodotto.toLowerCase().includes(searchTerm);
            
            // Filtro data
            let matchesDate = true;
            const stampaDate = new Date(stampa.timestamp);
            
            if (dateFrom && dateTo) {
                matchesDate = stampaDate >= dateFrom && stampaDate <= dateTo;
            } else if (dateFrom) {
                matchesDate = stampaDate >= dateFrom;
            } else if (dateTo) {
                matchesDate = stampaDate <= dateTo;
            }
            
            return matchesSearch && matchesDate;
        });
        
        currentPage = 1;
        renderTable();
    }
    
    function resetFilters() {
        searchInput.value = '';
        dateFromInput.value = '';
        dateToInput.value = '';
        
        filteredStampe = [...allStampe];
        currentPage = 1;
        renderTable();
    }
    
    async function loadTimeChart(period) {
        try {
            const response = await fetch(`${API_URL}${API_PATH}/grafico-temporale?periodo=${period}`);
            if (!response.ok) throw new Error('Errore nel caricamento dei dati del grafico');
            
            const data = await response.json();
            updateTimeChart(data, period);
            
        } catch (error) {
            console.error('Errore nel caricamento dei dati del grafico:', error);
        }
    }
    
    function setupEventListeners() {
        // Filtri tabella
        filterBtn.addEventListener('click', applyFilters);
        resetBtn.addEventListener('click', resetFilters);
        searchInput.addEventListener('keyup', event => {
            if (event.key === 'Enter') applyFilters();
        });
        
        // Paginazione
        prevPageBtn.addEventListener('click', () => {
            if (currentPage > 1) {
                currentPage--;
                renderTable();
            }
        });
        
        nextPageBtn.addEventListener('click', () => {
            const totalPages = Math.ceil(filteredStampe.length / ITEMS_PER_PAGE);
            if (currentPage < totalPages) {
                currentPage++;
                renderTable();
            }
        });
        
        // Selezione periodo grafico
        periodBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                periodBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                loadTimeChart(btn.dataset.period);
            });
        });
    }

    function handleResize() {
        // Ridisegna i grafici quando la finestra viene ridimensionata
        if (timeChart) {
            timeChart.resize();
        }
        if (productsChart) {
            productsChart.resize();
        }
        if (categoriesChart) {
            categoriesChart.resize();
        }
    }

    // Aggiungi un listener per il ridimensionamento della finestra
    window.addEventListener('resize', handleResize);
}); 