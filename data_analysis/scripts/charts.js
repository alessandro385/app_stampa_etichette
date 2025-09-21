// Variabili globali per i grafici
let timeChart = null;
let productsChart = null;
let categoriesChart = null;

// Colori per i grafici
const chartColors = [
    'rgba(52, 152, 219, 0.7)',
    'rgba(46, 204, 113, 0.7)',
    'rgba(231, 76, 60, 0.7)',
    'rgba(241, 196, 15, 0.7)',
    'rgba(155, 89, 182, 0.7)',
    'rgba(26, 188, 156, 0.7)',
    'rgba(230, 126, 34, 0.7)',
    'rgba(149, 165, 166, 0.7)'
];

// Funzione per formattare le date nel grafico temporale
function formatPeriodLabel(period, periodType) {
    if (periodType === 'giornaliero') {
        const date = new Date(period);
        return date.toLocaleDateString('it-IT', { day: '2-digit', month: '2-digit' });
    } else if (periodType === 'settimanale') {
        const [year, week] = period.split('-');
        return `Sett ${week}, ${year}`;
    } else { // mensile
        const [year, month] = period.split('-');
        const date = new Date(year, month - 1, 1);
        return date.toLocaleDateString('it-IT', { month: 'short', year: 'numeric' });
    }
}

// Aggiorna il grafico temporale
function updateTimeChart(data, periodType) {
    const ctx = document.getElementById('timeChart').getContext('2d');
    
    // Ordina i dati per periodo
    data.sort((a, b) => a.periodo.localeCompare(b.periodo));
    
    const labels = data.map(item => formatPeriodLabel(item.periodo, periodType));
    const printCounts = data.map(item => item.printCount);
    const totalCopies = data.map(item => item.totalCopies);
    
    // Distruggi il grafico esistente se presente
    if (timeChart) {
        timeChart.destroy();
    }
    
    // Crea il nuovo grafico
    timeChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [
                {
                    label: 'Numero Stampe',
                    data: printCounts,
                    backgroundColor: 'rgba(52, 152, 219, 0.7)',
                    borderColor: 'rgba(52, 152, 219, 1)',
                    borderWidth: 1,
                    yAxisID: 'y'
                },
                {
                    label: 'Totale Copie',
                    data: totalCopies,
                    backgroundColor: 'rgba(46, 204, 113, 0.7)',
                    borderColor: 'rgba(46, 204, 113, 1)',
                    borderWidth: 1,
                    type: 'line',
                    yAxisID: 'y1'
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: true,
                    title: {
                        display: true,
                        text: 'Numero Stampe'
                    }
                },
                y1: {
                    beginAtZero: true,
                    position: 'right',
                    grid: {
                        drawOnChartArea: false
                    },
                    title: {
                        display: true,
                        text: 'Totale Copie'
                    }
                }
            },
            plugins: {
                tooltip: {
                    mode: 'index',
                    intersect: false
                },
                legend: {
                    position: 'top'
                },
                title: {
                    display: true,
                    text: 'Andamento Stampe nel Tempo'
                }
            }
        }
    });
}

// Aggiorna il grafico dei prodotti più stampati
function updateProductsChart(data) {
    const ctx = document.getElementById('productsChart').getContext('2d');
    
    // Prepara i dati per il grafico
    const labels = data.map(item => item.nome_prodotto);
    const values = data.map(item => item.totalCopies);
    const backgroundColors = chartColors.slice(0, data.length);
    
    // Distruggi il grafico esistente se presente
    if (productsChart) {
        productsChart.destroy();
    }
    
    // Crea il nuovo grafico
    productsChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                data: values,
                backgroundColor: backgroundColors,
                borderColor: backgroundColors.map(color => color.replace('0.7', '1')),
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'right',
                    labels: {
                        boxWidth: 12,
                        font: {
                            size: 10
                        }
                    }
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const label = context.label || '';
                            const value = context.raw || 0;
                            const total = context.dataset.data.reduce((a, b) => a + b, 0);
                            const percentage = Math.round((value / total) * 100);
                            return `${label}: ${value} copie (${percentage}%)`;
                        }
                    }
                }
            }
        }
    });
}

// Aggiorna il grafico delle categorie
function updateCategoriesChart(data) {
    const ctx = document.getElementById('categoriesChart').getContext('2d');
    
    // Prepara i dati per il grafico
    const labels = data.map(item => item.Categoria || 'Non specificata');
    const values = data.map(item => item.totalCopies);
    const backgroundColors = chartColors.slice(0, data.length);
    
    // Distruggi il grafico esistente se presente
    if (categoriesChart) {
        categoriesChart.destroy();
    }
    
    // Crea il nuovo grafico
    categoriesChart = new Chart(ctx, {
        type: 'pie',
        data: {
            labels: labels,
            datasets: [{
                data: values,
                backgroundColor: backgroundColors,
                borderColor: backgroundColors.map(color => color.replace('0.7', '1')),
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'right',
                    labels: {
                        boxWidth: 12,
                        font: {
                            size: 10
                        }
                    }
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const label = context.label || '';
                            const value = context.raw || 0;
                            const total = context.dataset.data.reduce((a, b) => a + b, 0);
                            const percentage = Math.round((value / total) * 100);
                            return `${label}: ${value} copie (${percentage}%)`;
                        }
                    }
                }
            }
        }
    });
}