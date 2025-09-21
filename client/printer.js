class PrinterManager {
    static lastPrintData = null;
    static currentBatchDate = new Date();
    static printContent = '';
    static useManualDate = false;
    
    static createPrintContent(content, copies = 1) {
        // Verifica se l'etichetta contiene l'elemento di data manuale
        const hasManualDate = this.useManualDate && content.includes('DATA ______________________');
        
        let repeatedContent = '';
        for (let i = 0; i < copies; i++) {
            repeatedContent += `
                <div class="label-wrapper">
                    ${content}
                </div>
                ${i < copies - 1 ? '<div class="page-break"></div>' : ''}
            `;
        }

        return `
            <html>
            <head>
                <title>Stampa Etichetta</title>
                <style>
                    @page {
                        margin: 0;
                        size: 80mm 80mm;
                    }
                    
                    body {
                        font-family: 'Arial', sans-serif;
                        margin: 0;
                        padding: 0;
                        background: white;
                        font-size: 10pt;
                        font-weight: bold;
                    }
                    
                    .label-wrapper {
                        width: 80mm;
                        height: 80mm;
                        margin: 0;
                        padding: 0;
                        box-sizing: border-box;
                        page-break-inside: avoid;
                        break-inside: avoid;
                        position: relative;
                        overflow: hidden;
                    }
                    
                    /* Stile per replicare esattamente l'etichetta mostrata nell'anteprima */
                    .header {
                        display: flex;
                        align-items: flex-start;
                        padding: 1mm 2mm;
                        border-bottom: 1px solid black;
                    }
                    
                    /* Logo nascosto per etichette speciali */
                    .special-label-content .logo {
                        display: none;
                    }
                    
                    .logo {
                        width: 12mm;
                        height: auto;
                        margin-right: 2mm;
                    }
                    
                    .product-name {
                        display: none; /* Nasconde il nome dell'etichetta */
                    }
                    
                    /* Stile per la company-info in cima */
                    .special-label-content .company-info-top {
                        font-size: 9pt;
                        text-align: center;
                        margin-bottom: 2mm;
                        font-weight: bold;
                        border-bottom: 1px solid black;
                        padding-bottom: 2mm;
                    }
                    
                    .special-field {
                        font-size: 10pt;
                        margin: 2mm 0;
                        padding: 0 2mm;
                        line-height: 1.2;
                        font-weight: bold;
                        white-space: nowrap;
                        overflow: hidden;
                        text-overflow: ellipsis;
                    }
                    
                    .special-label-content {
                        padding: 2mm;
                    }
                    
                    .ingredients-checklist {
                        margin: 2mm 2mm 4mm 2mm;
                    }
                    
                    .ingredient-checkbox-row {
                        display: flex;
                        align-items: center;
                        margin-bottom: 1.5mm;
                        font-size: 10pt;
                        justify-content: space-between;
                    }
                    
                    .checkbox-square {
                        display: inline-block;
                        width: 3.5mm;
                        height: 3.5mm;
                        border: 1px solid black;
                        margin-left: 2mm;
                        text-align: center;
                        line-height: 3.5mm;
                        flex-shrink: 0;
                    }
                    
                    .ingredient-name {
                        flex: 1;
                        font-weight: bold;
                        white-space: nowrap;
                        overflow: hidden;
                        text-overflow: ellipsis;
                    }
                    
                    /* Nascondi la company-info originale */
                    .special-label-content .company-info {
                        display: none;
                    }
                    
                    .company-info {
                        font-size: 8pt;
                        text-align: center;
                        margin-top: 2mm;
                        font-weight: bold;
                    }
                    
                    @media print {
                        html, body {
                            width: 80mm;
                            height: 80mm;
                        }
                        
                        .page-break {
                            page-break-after: always;
                            height: 0;
                            margin: 0;
                            padding: 0;
                        }
                    }
                    
                    .manual-date-field {
                        border-bottom: 1px solid black;
                        display: inline-block;
                        min-width: 50%;
                    }
                </style>
            </head>
            <body>
                ${repeatedContent}
            </body>
            </html>
        `;
    }

    static createLabelContent(data, weight, batchDate) {
        const dateNow = batchDate || new Date();
        const expiryDate = new Date(dateNow);
        expiryDate.setDate(dateNow.getDate() + (data.GiorniScadenza || 0));

        const formatDate = (date) => {
            const day = date.getDate().toString().padStart(2, '0');
            const month = (date.getMonth() + 1).toString().padStart(2, '0');
            const year = date.getFullYear();
            return `${day}/${month}/${year}`;
        };

        // Ottimizzazione del contenuto per evitare tagli
        return `
            <div class="header">
                <img src="assets/logo.png" alt="ChefService" class="logo">
                <div class="product-info">
                    <div class="product-name">${data.Descrizione || ''}</div>
                    <div class="product-description">${data.Descrizione2 || ''}</div>
                </div>
            </div>
            
            <div class="label-section ingredients">
                Ingredienti: ${data.Ingredienti || ''}
            </div>
            
            <div class="label-section product-details">
                PESO: ${weight}g
            </div>
            
            <div class="label-section storage">
                In questo laboratorio lavoriamo: CEREALI GLUTINE, LATTE, SEDANO, SOIA, SENAPE, SEMI SESAMO, UOVA, PESCE, MOLLUSCHI, CROSTACEI
            </div>
            
            <div class="label-section expiry-dates">
                Lotto del: ${formatDate(dateNow)}<br>
                Da consumarsi entro il: ${formatDate(expiryDate)}
            </div>
            
            <div class="company-info">
               TUA AZIENDA SRL<br>
                Via della tua azienda, 51, 26010 Bagnolo Cremasco (CR)<br>
                Tel. 0373 111111
            </div>
        `;
    }

    static async print(content, copies = 1) {
        try {
            this.printContent = this.createPrintContent(content, copies);
            
            // Apre una nuova finestra per la stampa
            const printWindow = window.open('', '_blank');
            
            if (!printWindow) {
                throw new Error('Popup bloccato. Abilita i popup per questa pagina.');
            }
            
            // Scrivi il contenuto nella nuova finestra
            printWindow.document.write(this.printContent);
            printWindow.document.close();
            
            // Attendi che il contenuto sia caricato e poi avvia la stampa
            printWindow.onload = () => {
                // Rimuovi l'intestazione about:blank
                printWindow.document.title = 'Stampa Etichetta';
                
                // Ritardo prima di chiamare print() per assicurarsi che tutto sia caricato
                setTimeout(() => {
                    printWindow.print();
                    
                    // Mostra la conferma di stampa
                    setTimeout(() => {
                        this.showPrintConfirmation(
                            this.lastPrintData.product,
                            this.lastPrintData.copies,
                            this.lastPrintData.weight
                        );
                        
                        // Chiudi la finestra di stampa dopo un ritardo
                        setTimeout(() => {
                            printWindow.close();
                        }, 1000);
                    }, 500);
                }, 300);
            };
            
            return { success: true };
        } catch (error) {
            console.error('Errore durante la stampa:', error);
            throw error;
        }
    }
    
    static showPrintConfirmation(product, copies, weight) {
        if (!this.lastPrintData) return;
        
        const overlay = document.getElementById('printConfirmationOverlay');
        const productNameEl = document.getElementById('confirmProductName');
        const weightEl = document.getElementById('confirmWeight');
        const copiesEl = document.getElementById('confirmCopies');
        const batchDateEl = document.getElementById('confirmBatchDate');
        
        productNameEl.textContent = product.Descrizione;
        weightEl.textContent = weight;
        copiesEl.textContent = copies;
        
        // Formatta la data del lotto per la visualizzazione
        const formatDate = (date) => {
            const day = date.getDate().toString().padStart(2, '0');
            const month = (date.getMonth() + 1).toString().padStart(2, '0');
            const year = date.getFullYear();
            return `${day}/${month}/${year}`;
        };
        
        batchDateEl.textContent = formatDate(this.currentBatchDate);
        
        overlay.classList.add('active');
    }
    
    static hidePrintConfirmation() {
        const overlay = document.getElementById('printConfirmationOverlay');
        overlay.classList.remove('active');
    }
    
    static async logSuccessfulPrint() {
        if (!this.lastPrintData) return;
        
        try {
            // Usa la data del lotto salvata
            const formattedDate = this.currentBatchDate.toISOString().split('T')[0];
            
            const response = await fetch(`${window.SERVER_URL}/api/print-log`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    codice_prodotto: this.lastPrintData.product.Codice,
                    nome_prodotto: this.lastPrintData.product.Descrizione,
                    peso: this.lastPrintData.weight,
                    copie: this.lastPrintData.copies,
                    data_lotto: formattedDate
                })
            });
            
            const result = await response.json();
            
            if (!response.ok) {
                throw new Error(result.error || 'Errore nella registrazione della stampa');
            }
            
            console.log('Stampa registrata con successo:', result);
        } catch (error) {
            console.error('Errore nella registrazione della stampa:', error);
        }
    }

    static async getPrinters() {
        try {
            const response = await fetch(`${window.SERVER_URL}/api/printers`);
            if (!response.ok) {
                throw new Error('Impossibile ottenere la lista delle stampanti');
            }
            return await response.json();
        } catch (error) {
            console.error('Errore nel recupero delle stampanti:', error);
            return [];
        }
    }
}