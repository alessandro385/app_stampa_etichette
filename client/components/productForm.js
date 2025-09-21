class ProductForm {
    static createForm(product = {}) {
        return `
            <div class="product-form">
                <h2>${product.Codice ? 'Modifica Prodotto' : 'Nuovo Prodotto'}</h2>
                <form id="productForm">
                    <div class="form-group">
                        <label for="Codice">Codice:</label>
                        <input type="text" id="Codice" name="Codice" value="${product?.Codice || ''}" ${product?.Codice ? 'readonly' : ''}>
                    </div>
                    <div class="form-group">
                        <label for="Descrizione">Nome Prodotto:</label>
                        <input type="text" id="Descrizione" name="Descrizione" value="${product?.Descrizione || ''}">
                    </div>
                    <div class="form-group">
                        <label for="Categoria">Categoria:</label>
                        <select id="Categoria" name="Categoria">
                            <option value="">Seleziona categoria</option>
                            <option value="PRIMI" ${product.Categoria === 'PRIMI' ? 'selected' : ''}>Primi Piatti</option>
                            <option value="SECONDI" ${product.Categoria === 'SECONDI' ? 'selected' : ''}>Secondi Piatti</option>
                            <option value="CONTORNI" ${product.Categoria === 'CONTORNI' ? 'selected' : ''}>Contorni</option>
                            <option value="DESSERT" ${product.Categoria === 'DESSERT' ? 'selected' : ''}>Dessert</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label for="Descrizione2">Descrizione Aggiuntiva:</label>
                        <input type="text" id="Descrizione2" name="Descrizione2" value="${product.Descrizione2 || ''}">
                    </div>
                    <div class="form-group">
                        <label for="Ingredienti">Ingredienti:</label>
                        <textarea id="Ingredienti" name="Ingredienti">${product.Ingredienti || ''}</textarea>
                    </div>
                    <div class="form-group">
                        <label for="Ean13">Codice EAN-13:</label>
                        <input type="text" id="Ean13" name="Ean13" value="${product.Ean13 || ''}">
                    </div>
                    <div class="form-row">
                        <div class="form-group">
                            <label for="PesoStandard">Peso Standard (g):</label>
                            <input type="number" id="PesoStandard" name="PesoStandard" value="${product.PesoStandard || '0'}">
                        </div>
                        <div class="form-group">
                            <label for="Prezzo">Prezzo (€):</label>
                            <input type="number" id="Prezzo" name="Prezzo" step="0.01" value="${product.Prezzo || '0.00'}">
                        </div>
                    </div>
                    <div class="form-row">
                        <div class="form-group">
                            <label for="GiorniScadenza">Giorni Scadenza:</label>
                            <input type="number" id="GiorniScadenza" name="GiorniScadenza" value="${product.GiorniScadenza || '0'}">
                        </div>
                        <div class="form-group">
                            <label for="Conservazione">Conservazione:</label>
                            <input type="text" id="Conservazione" name="Conservazione" value="${product.Conservazione || ''}">
                        </div>
                    </div>
                    <div class="form-actions">
                        <button type="submit" class="btn-primary">${product.Codice ? 'Salva Modifiche' : 'Crea Prodotto'}</button>
                        <button type="button" class="btn-secondary" onclick="ProductForm.closeForm()">Annulla</button>
                    </div>
                </form>
            </div>
        `;
    }

    static async showForm(product = null) {
        const modalOverlay = document.createElement('div');
        modalOverlay.className = 'modal-overlay';
        
        const modalContainer = document.createElement('div');
        modalContainer.className = 'modal';
        
        const closeButton = document.createElement('button');
        closeButton.className = 'modal-close';
        closeButton.innerHTML = '&times;';
        closeButton.onclick = () => this.closeForm();
        
        modalContainer.innerHTML = this.createForm(product);
        modalContainer.prepend(closeButton);
        modalOverlay.appendChild(modalContainer);
        document.body.appendChild(modalOverlay);
        
        setTimeout(() => {
            modalOverlay.classList.add('active');
            modalContainer.classList.add('active');
        }, 10);

        const form = modalContainer.querySelector('#productForm');
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const formData = new FormData(form);
            const productData = {};

            for (let [key, value] of formData.entries()) {
                if (value === '') {
                    if (key === 'PesoStandard' || key === 'GiorniScadenza') {
                        productData[key] = 0;
                    } else if (key === 'Prezzo') {
                        productData[key] = 0.0;
                    } else {
                        productData[key] = null;
                    }
                    continue;
                }
                
                if (key === 'PesoStandard' || key === 'GiorniScadenza') {
                    productData[key] = parseInt(value) || 0;
                } else if (key === 'Prezzo') {
                    productData[key] = parseFloat(value) || 0;
                } else {
                    productData[key] = value.trim();
                }
            }

            try {
                const url = product 
                    ? `${window.SERVER_URL || ''}/api/products/${product.Codice}`
                    : `${window.SERVER_URL || ''}/api/products`;
                    
                const response = await fetch(url, {
                    method: product ? 'PUT' : 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(productData)
                });

                const result = await response.json();
                
                if (!response.ok) {
                    throw new Error(result.error || 'Errore nel salvataggio');
                }

                alert(result.message || 'Operazione completata con successo');
                this.closeForm();
                window.location.reload();
            } catch (error) {
                console.error('Errore:', error);
                alert(`Errore nel salvataggio: ${error.message}`);
            }
        });
    }

    static closeForm() {
        const modalOverlay = document.querySelector('.modal-overlay');
        if (modalOverlay) {
            const modal = modalOverlay.querySelector('.modal');
            modal.classList.remove('active');
            modalOverlay.classList.remove('active');
            
            setTimeout(() => {
                modalOverlay.remove();
            }, 300);
        }
    }

    static async handleSubmit(event, product) {
        event.preventDefault();
        
        const form = event.target;
        const formData = new FormData(form);
        const productData = {};
        
        // Converti FormData in oggetto
        for (const [key, value] of formData.entries()) {
            if (key === 'PesoStandard' || key === 'GiorniScadenza') {
                productData[key] = parseInt(value) || 0;
            } else if (key === 'Prezzo') {
                productData[key] = parseFloat(value) || 0;
            } else {
                productData[key] = value.trim();
            }
        }

        try {
            console.log("Invio dati prodotto:", productData);
            const url = product 
                ? `${window.SERVER_URL || ''}/api/products/${product.Codice}`
                : `${window.SERVER_URL || ''}/api/products`;
                
            console.log("URL di destinazione:", url);
            
            const response = await fetch(url, {
                method: product ? 'PUT' : 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(productData)
            });

            const result = await response.json();
            console.log("Risposta server:", result);
            
            if (!response.ok) {
                throw new Error(result.error || 'Errore nel salvataggio');
            }

            alert(result.message || 'Operazione completata con successo');
            this.closeForm();
            // Ricarica la pagina per visualizzare le modifiche
            window.location.reload();
        } catch (error) {
            console.error('Errore durante il salvataggio:', error);
            alert(`Errore nel salvataggio: ${error.message}`);
        }
    }
} 