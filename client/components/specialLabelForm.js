class SpecialLabelForm {
    static createForm(label = {}) {
        // Determina se è una modifica o una nuova creazione
        const isEdit = !!label.Codice;
        
        // Analizza gli ingredienti fissi per renderli come array
        let ingredientiFissi = [];
        if (label.IngredientiFissi) {
            try {
                if (typeof label.IngredientiFissi === 'string') {
                    ingredientiFissi = JSON.parse(label.IngredientiFissi);
                } else if (Array.isArray(label.IngredientiFissi)) {
                    ingredientiFissi = label.IngredientiFissi;
                }
            } catch (e) {
                console.error('Errore nel parsing degli ingredienti:', e);
            }
        }
        
        return `
            <div class="product-form">
                <h2>${isEdit ? 'Modifica' : 'Nuova'} Etichetta Speciale</h2>
                <form id="specialLabelForm">
                    <div class="form-group">
                        <label for="Codice">Codice*:</label>
                        <input type="text" id="Codice" name="Codice" value="${label.Codice || ''}" ${isEdit ? 'readonly' : ''} required>
                        <small>Campo obbligatorio - Codice univoco dell'etichetta</small>
                    </div>
                    
                    <div class="form-group">
                        <label for="Descrizione">Nome Etichetta*:</label>
                        <input type="text" id="Descrizione" name="Descrizione" value="${label.Descrizione || ''}" required>
                        <small>Campo obbligatorio - Nome descrittivo dell'etichetta</small>
                    </div>
                    
                    <div class="form-group">
                        <label>Ingredienti con Checkbox:</label>
                        <div id="ingredientiCheckboxContainer" class="checkbox-container">
                            ${ingredientiFissi.length > 0 ? 
                                ingredientiFissi.map((ingrediente, index) => `
                                    <div class="checkbox-row">
                                        <input type="text" placeholder="Ingrediente ${index + 1}" value="${ingrediente}" class="ingrediente-input" data-index="${index}">
                                        <button type="button" class="remove-btn" onclick="SpecialLabelForm.removeIngrediente(${index})">×</button>
                                    </div>
                                `).join('') : 
                                `<div class="checkbox-row">
                                    <input type="text" placeholder="Ingrediente 1" class="ingrediente-input" data-index="0">
                                    <button type="button" class="remove-btn" onclick="SpecialLabelForm.removeIngrediente(0)">×</button>
                                </div>`
                            }
                        </div>
                        <button type="button" class="add-ingrediente-btn" onclick="SpecialLabelForm.addIngredienteField()">
                            + Aggiungi Ingrediente
                        </button>
                    </div>
                    
                    <div class="form-group">
                        <label for="Note">Note:</label>
                        <textarea id="Note" name="Note" rows="3">${label.Note || ''}</textarea>
                        <small>Note aggiuntive (opzionale)</small>
                    </div>
                    
                    <div class="form-actions">
                        <button type="submit" class="btn-primary">${isEdit ? 'Salva Modifiche' : 'Crea Etichetta'}</button>
                        <button type="button" class="btn-secondary" onclick="SpecialLabelForm.hideForm()">Annulla</button>
                    </div>
                </form>
            </div>
        `;
    }
    
    static showForm(label = null) {
        const isEdit = !!label;
        
        // Crea l'overlay
        const modalOverlay = document.createElement('div');
        modalOverlay.className = 'modal-overlay';
        
        // Crea il contenitore del modale
        const modal = document.createElement('div');
        modal.className = 'modal';
        
        // Analizza gli ingredienti se in modifica
        let ingredientiFissi = [];
        if (isEdit && label.IngredientiFissi) {
            try {
                if (typeof label.IngredientiFissi === 'string') {
                    ingredientiFissi = JSON.parse(label.IngredientiFissi);
                } else if (Array.isArray(label.IngredientiFissi)) {
                    ingredientiFissi = label.IngredientiFissi;
                }
            } catch (e) {
                console.error('Errore nel parsing degli ingredienti:', e);
            }
        }
        
        // Inserisci il contenuto HTML del form
        modal.innerHTML = `
            <div class="product-form">
                <h2>${isEdit ? 'Modifica' : 'Nuova'} Etichetta Speciale</h2>
                <form id="specialLabelForm">
                    <div class="form-group">
                        <label for="Codice">Codice*:</label>
                        <input type="text" id="Codice" name="Codice" value="${label?.Codice || ''}" ${isEdit ? 'readonly' : ''} required>
                        <small>Campo obbligatorio - Codice univoco dell'etichetta</small>
                    </div>
                    
                    <div class="form-group">
                        <label for="Descrizione">Nome Etichetta*:</label>
                        <input type="text" id="Descrizione" name="Descrizione" value="${label?.Descrizione || ''}" required>
                        <small>Campo obbligatorio - Nome descrittivo dell'etichetta</small>
                    </div>
                    
                    <div class="form-group">
                        <label>Ingredienti con Checkbox:</label>
                        <div id="ingredientiCheckboxContainer" class="checkbox-container">
                            ${ingredientiFissi.length > 0 ? 
                                ingredientiFissi.map((ingrediente, index) => `
                                    <div class="checkbox-row">
                                        <input type="text" placeholder="Ingrediente ${index + 1}" class="ingrediente-input" data-index="${index}" value="${ingrediente}">
                                        <button type="button" class="remove-btn" onclick="SpecialLabelForm.removeIngrediente(${index})">×</button>
                                    </div>
                                `).join('') : 
                                `<div class="checkbox-row">
                                    <input type="text" placeholder="Ingrediente 1" class="ingrediente-input" data-index="0">
                                    <button type="button" class="remove-btn" onclick="SpecialLabelForm.removeIngrediente(0)">×</button>
                                </div>`
                            }
                        </div>
                        <button type="button" class="add-ingrediente-btn" onclick="SpecialLabelForm.addIngredienteField()">+ Aggiungi ingrediente</button>
                    </div>
                    
                    <div class="form-actions">
                        <button type="submit" class="btn-primary">${isEdit ? 'Salva Modifiche' : 'Crea Etichetta'}</button>
                        <button type="button" class="btn-secondary" onclick="SpecialLabelForm.hideForm()">Annulla</button>
                    </div>
                </form>
            </div>
        `;
        
        // Aggiungi il modale e l'overlay al DOM
        modalOverlay.appendChild(modal);
        document.body.appendChild(modalOverlay);
        
        // Gestisci l'invio del form
        document.getElementById('specialLabelForm').addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const formData = new FormData(this);
            const labelData = {
                Codice: formData.get('Codice'),
                Descrizione: formData.get('Descrizione'),
            };
            
            // Raccogli gli ingredienti dalle input
            const ingredienti = [];
            document.querySelectorAll('.ingrediente-input').forEach(input => {
                if (input.value.trim()) {
                    ingredienti.push(input.value.trim());
                }
            });
            
            labelData.IngredientiFissi = JSON.stringify(ingredienti);
            
            try {
                const url = isEdit 
                    ? `${window.SERVER_URL}/api/special-labels/${labelData.Codice}`
                    : `${window.SERVER_URL}/api/special-labels`;
                
                const response = await fetch(url, {
                    method: isEdit ? 'PUT' : 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(labelData)
                });
                
                const result = await response.json();
                
                if (!response.ok) {
                    throw new Error(result.error || 'Errore nel salvataggio');
                }
                
                SpecialLabelForm.hideForm();
                
                // Ricarica la lista delle etichette speciali
                if (currentLabelType === 'special') {
                    await loadSpecialLabels();
                }
                
                // Se era in modifica, aggiorna l'anteprima
                if (isEdit && currentProduct && currentProduct.Codice === labelData.Codice) {
                    updateSpecialLabelPreview(labelData.Codice);
                }
                
                alert(result.message || 'Etichetta salvata con successo');
            } catch (error) {
                console.error('Errore:', error);
                alert(`Errore nel salvataggio: ${error.message}`);
            }
        });
        
        // Attiva le animazioni
        setTimeout(() => {
            modalOverlay.classList.add('active');
            modal.classList.add('active');
        }, 10);
        
        // Chiudi il modale se si clicca fuori
        modalOverlay.addEventListener('click', function(e) {
            if (e.target === modalOverlay) {
                SpecialLabelForm.hideForm();
            }
        });
    }
    
    static hideForm() {
        const modalOverlay = document.querySelector('.modal-overlay');
        if (modalOverlay) {
            const modal = modalOverlay.querySelector('.modal');
            modal.classList.remove('active');
            modalOverlay.classList.remove('active');
            
            setTimeout(() => {
                modalOverlay.remove();
                
                // Mostra le opzioni speciali se siamo in modalità etichetta speciale
                if (currentLabelType === 'special') {
                    const specialOptionsContainer = document.getElementById('specialOptionsContainer');
                    if (specialOptionsContainer) {
                        specialOptionsContainer.style.display = 'block';
                    }
                }
            }, 300);
        }
    }
    
    static addIngredienteField() {
        const container = document.getElementById('ingredientiCheckboxContainer');
        const index = container.children.length;
        
        const row = document.createElement('div');
        row.className = 'checkbox-row';
        row.innerHTML = `
            <input type="text" placeholder="Ingrediente ${index + 1}" class="ingrediente-input" data-index="${index}">
            <button type="button" class="remove-btn" onclick="SpecialLabelForm.removeIngrediente(${index})">×</button>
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
                button.setAttribute('onclick', `SpecialLabelForm.removeIngrediente(${i})`);
            });
        }
    }
} 