class NewProductForm {
    static createForm() {
        return `
            <div class="product-form">
                <h2>Nuova Etichetta</h2>
                <form id="newProductForm">
                    <div class="form-row">
                        <div class="form-group">
                            <label for="Codice">Codice*:</label>
                            <input type="text" id="Codice" name="Codice" required>
                            <small>Campo obbligatorio - Codice univoco del prodotto</small>
                        </div>
                        <div class="form-group">
                            <label for="TipoEtichetta">Tipo Etichetta:</label>
                            <select id="TipoEtichetta" name="TipoEtichetta" onchange="NewProductForm.toggleEtichettaFields()">
                                <option value="standard">Standard</option>
                                <option value="speciale">Speciale (con checkbox)</option>
                            </select>
                        </div>
                    </div>
                    
                    <div class="form-group">
                        <label for="Descrizione">Nome Prodotto*:</label>
                        <input type="text" id="Descrizione" name="Descrizione" required>
                        <small>Campo obbligatorio - Nome del prodotto</small>
                    </div>
                    
                    <!-- Campi per etichetta standard -->
                    <div id="campiEtichettaStandard">
                        <div class="form-group">
                            <label for="Categoria">Categoria:</label>
                            <select id="Categoria" name="Categoria">
                                <option value="">Seleziona categoria</option>
                                <option value="PRIMI">Primi Piatti</option>
                                <option value="SECONDI">Secondi Piatti</option>
                                <option value="CONTORNI">Contorni</option>
                                <option value="DESSERT">Dessert</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label for="Descrizione2">Descrizione Aggiuntiva:</label>
                            <input type="text" id="Descrizione2" name="Descrizione2">
                            <small>Opzionale - Dettagli aggiuntivi del prodotto</small>
                        </div>
                        <div class="form-group">
                            <label for="Ingredienti">Ingredienti:</label>
                            <textarea id="Ingredienti" name="Ingredienti" rows="4"></textarea>
                            <small>Lista degli ingredienti, separati da virgola</small>
                        </div>
                        <div class="form-row">
                            <div class="form-group">
                                <label for="PesoStandard">Peso Standard (g):</label>
                                <input type="number" id="PesoStandard" name="PesoStandard" value="0">
                            </div>
                            <div class="form-group">
                                <label for="Prezzo">Prezzo (€):</label>
                                <input type="number" id="Prezzo" name="Prezzo" step="0.01" value="0.00">
                            </div>
                        </div>
                        <div class="form-row">
                            <div class="form-group">
                                <label for="GiorniScadenza">Giorni Scadenza:</label>
                                <input type="number" id="GiorniScadenza" name="GiorniScadenza" value="0">
                            </div>
                            <div class="form-group">
                                <label for="Conservazione">Conservazione:</label>
                                <input type="text" id="Conservazione" name="Conservazione" placeholder="es: PIATTO FREDDO">
                            </div>
                        </div>
                    </div>
                    
                    <!-- Campi specifici per etichetta speciale -->
                    <div id="campiEtichettaSpeciale" style="display: none;">
                        <div class="form-group">
                            <label>Ingredienti con Checkbox:</label>
                            <div class="checkbox-container" id="ingredientiCheckboxContainer">
                                <div class="checkbox-row">
                                    <input type="text" placeholder="Ingrediente 1" class="ingrediente-input" data-index="0">
                                    <button type="button" class="remove-btn" onclick="NewProductForm.removeIngrediente(0)">×</button>
                                </div>
                            </div>
                            <button type="button" class="add-ingrediente-btn" onclick="NewProductForm.addIngredienteField()">+ Aggiungi ingrediente</button>
                        </div>
                    </div>
                    
                    <div class="form-actions">
                        <button type="submit" class="btn-primary">Crea Etichetta</button>
                        <button type="button" class="btn-secondary" onclick="NewProductForm.closeForm()">Annulla</button>
                    </div>
                </form>
            </div>
        `;
    }

    static showForm(product = null) {
        // Creare l'overlay modal
        const modalOverlay = document.createElement('div');
        modalOverlay.className = 'modal-overlay';
        
        // Utilizzare il ProductForm per generare il contenuto del form
        // Se product è null (nuovo prodotto), passa un oggetto vuoto per evitare errori
        const productData = product || {};

        modalOverlay.innerHTML = `
            <div class="modal">
                <div class="modal-content">
                    ${ProductForm.createForm(productData)}
                    <div class="form-actions">
                        <button type="submit" form="productForm" class="btn-primary">Salva</button>
                        <button type="button" class="btn-secondary" onclick="NewProductForm.closeForm()">Annulla</button>
                    </div>
                </div>
            </div>
        `;
        
        document.body.appendChild(modalOverlay);
        
        // Aggiungi event listener per il form
        setTimeout(() => {
            const form = document.getElementById('productForm');
            if (form) {
                form.addEventListener('submit', (e) => ProductForm.handleSubmit(e, product));
            }
            
            // Aggiungi animazione per far apparire il modal
            const modal = modalOverlay.querySelector('.modal');
            modalOverlay.classList.add('active');
            modal.classList.add('active');
        }, 10);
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

    static toggleEtichettaFields() {
        const tipoEtichetta = document.getElementById('TipoEtichetta').value;
        const campiStandard = document.getElementById('campiEtichettaStandard');
        const campiSpeciale = document.getElementById('campiEtichettaSpeciale');
        
        if (tipoEtichetta === 'speciale') {
            campiStandard.style.display = 'none';
            campiSpeciale.style.display = 'block';
        } else {
            campiStandard.style.display = 'block';
            campiSpeciale.style.display = 'none';
        }
    }

    static addIngredienteField() {
        const container = document.getElementById('ingredientiCheckboxContainer');
        const index = container.children.length;
        
        const row = document.createElement('div');
        row.className = 'checkbox-row';
        row.innerHTML = `
            <input type="text" placeholder="Ingrediente ${index + 1}" class="ingrediente-input" data-index="${index}">
            <button type="button" class="remove-btn" onclick="NewProductForm.removeIngrediente(${index})">×</button>
        `;
        
        container.appendChild(row);
    }

    static removeIngrediente(index) {
        const container = document.getElementById('ingredientiCheckboxContainer');
        if (container.children.length > 1) {
            container.children[index].remove();
            // Aggiorna gli indici
            Array.from(container.children).forEach((row, i) => {
                const input = row.querySelector('.ingrediente-input');
                const button = row.querySelector('.remove-btn');
                input.dataset.index = i;
                input.placeholder = `Ingrediente ${i + 1}`;
                button.setAttribute('onclick', `NewProductForm.removeIngrediente(${i})`);
            });
        }
    }
} 