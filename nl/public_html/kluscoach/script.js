// Database met 15 essentiële klusitems
const coachDatabase = [
    {
        name: "Rolmaat",
        advice: "Professionele rolmaat van 5 meter met steelversterking"
    },
    {
        name: "Waterpas",
        advice: "Precisiewaterpas voor horizontale en verticale metingen"
    },
    {
        name: "Afbreekmes",
        advice: "Veiligheidsmes met vernielbaar mes voor snijwerkzaamheden"
    },
    {
        name: "Werkhandschoenen",
        advice: "Steekwerkhandschoenen met bescherming tegen snijwonden"
    },
    {
        name: "Afdekfolie",
        advice: "Sterkte folie voor het afdekken van vloeren en meubilair"
    },
    {
        name: "Timmermanspotlood",
        advice: "Snelle en nauwkeurige markeringen op hout en metaal"
    },
    {
        name: "Schilderstape",
        advice: "Gemakkelijk te verwijderen zonder resten achter te laten"
    },
    {
        name: "Lijm",
        advice: "Universele lijm voor verschillende materialen"
    },
    {
        name: "Schroevendraaier set",
        advice: "Complete set met verschillende bit-types"
    },
    {
        name: "Boormachine",
        advice: "Krachtige boormachine voor diverse materialen"
    },
    {
        name: "Schuurpapier",
        advice: "Verschillende korrels voor hout- en metaalbewerking"
    },
    {
        name: "Meetlat",
        advice: "Stalen meetlat voor nauwkeurige kortingswerk"
    },
    {
        name: "Kruiskoppen",
        advice: "Inbussleutelset voor montage en reparatiewerk"
    },
    {
        name: "Hamers",
        advice: "Klassehamer voor timmer- en slooppwerk"
    },
    {
        name: "Zaag",
        advice: "Handzaag voor hout en kunststof"
    }
];

// DOM elementen
const dashboardView = document.getElementById('dashboard-view');
const checklistView = document.getElementById('checklist-view');
const backToDashboardBtn = document.getElementById('back-to-dashboard');
const checklistContainer = document.getElementById('checklist-container');
const newItemInput = document.getElementById('new-item-input');
const addItemBtn = document.getElementById('add-item-btn');
const emailInput = document.getElementById('email-input');
const sendListBtn = document.getElementById('send-list-btn');
const successOverlay = document.getElementById('success-overlay');
const remainingItemsList = document.getElementById('remaining-items-list');
const closeOverlayBtn = document.getElementById('close-overlay-btn');

// Checklist items array
let checklistItems = [];

// Toon checklist view
function showChecklistView() {
    dashboardView.style.display = 'none';
    checklistView.style.display = 'block';
    loadChecklistFromStorage();
    renderChecklist();
}

// Toon dashboard view
function showDashboardView() {
    checklistView.style.display = 'none';
    dashboardView.style.display = 'block';
}

// Laad checklist uit localStorage
function loadChecklistFromStorage() {
    const storedItems = localStorage.getItem('kluscoach-checklist');
    if (storedItems) {
        checklistItems = JSON.parse(storedItems);
    } else {
        // Initialiseer met standaard items
        checklistItems = coachDatabase.slice(0, 5).map(item => ({
            id: Math.floor(Date.now() + Math.random() * 1000),
            name: item.name,
            isChecked: false,
            isCoachItem: true
        }));
        saveChecklistToStorage();
    }
}

// Sla checklist op in localStorage
function saveChecklistToStorage() {
    localStorage.setItem('kluscoach-checklist', JSON.stringify(checklistItems));
}

// Render de checklist
function renderChecklist() {
    checklistContainer.innerHTML = '';

    if (checklistItems.length === 0) {
        checklistContainer.innerHTML = '<p class="empty-message">Je lijst is leeg. Voeg items toe om te beginnen!</p>';
        return;
    }

    checklistItems.forEach(item => {
        const itemElement = document.createElement('div');
        itemElement.className = `checklist-item ${item.isCoachItem ? 'coach-item' : 'user-item'}`;
        itemElement.innerHTML = `
            <input type="checkbox" id="item-${item.id}" ${item.isChecked ? 'checked' : ''}>
            <label for="item-${item.id}">${item.name}</label>
            <button class="delete-btn" data-id="${item.id}">🗑️</button>
        `;
        checklistContainer.appendChild(itemElement);

        // Voeg event listener toe voor checkbox
        const checkbox = document.getElementById(`item-${item.id}`);
        checkbox.addEventListener('change', function() {
            toggleItemChecked(item.id, this.checked);
        });

        // Voeg event listener toe voor delete knop
        const deleteBtn = itemElement.querySelector('.delete-btn');
        deleteBtn.addEventListener('click', function() {
            deleteItem(item.id);
        });
    });
}

// Toggle item checked status
function toggleItemChecked(id, isChecked) {
    const item = checklistItems.find(item => item.id === id);
    if (item) {
        item.isChecked = isChecked;
        saveChecklistToStorage();

        // Update UI
        const itemElement = document.getElementById(`item-${item.id}`).closest('.checklist-item');
        if (isChecked) {
            itemElement.classList.add('checked');
        } else {
            itemElement.classList.remove('checked');
        }
    }
}

// Verwijder item uit de lijst
function deleteItem(id) {
    checklistItems = checklistItems.filter(item => item.id !== id);
    saveChecklistToStorage();
    renderChecklist();
}

// Voeg nieuw item toe
function addItem() {
    const itemName = newItemInput.value.trim();

    if (itemName) {
        // Controleer of het item in de coach database staat
        const coachItem = coachDatabase.find(item =>
            item.name.toLowerCase() === itemName.toLowerCase()
        );

        const newItem = {
            id: Math.floor(Date.now() + Math.random() * 1000),
            name: itemName,
            isChecked: false,
            isCoachItem: !!coachItem
        };

        checklistItems.push(newItem);
        saveChecklistToStorage();
        renderChecklist();
        newItemInput.value = '';

        // Scroll naar het nieuwe item
        checklistContainer.lastChild.scrollIntoView({ behavior: 'smooth' });
    }
}

// Verzamel niet-aangevinkte items
function getUncheckedItems() {
    return checklistItems
        .filter(item => !item.isChecked)
        .map(item => item.name);
}

// Toon overlay met resterende items
function showRemainingItems(items) {
    remainingItemsList.innerHTML = '';

    if (items.length === 0) {
        remainingItemsList.innerHTML = '<li>Je hebt alles al! Geen items meer nodig.</li>';
    } else {
        items.forEach(item => {
            const listItem = document.createElement('li');
            listItem.textContent = item;
            remainingItemsList.appendChild(listItem);
        });
    }

    successOverlay.style.display = 'flex';
}

// Sluit overlay
function closeOverlay() {
    successOverlay.style.display = 'none';
    // Optioneel: wis het e-mailveld na succesvol verzenden
    // emailInput.value = '';
}

// Event listeners
document.getElementById('open-checklist-btn').addEventListener('click', showChecklistView);
backToDashboardBtn.addEventListener('click', showDashboardView);
addItemBtn.addEventListener('click', addItem);
closeOverlayBtn.addEventListener('click', closeOverlay);

// Voeg item toe met Enter toets
newItemInput.addEventListener('keypress', function(e) {
    if (e.key === 'Enter') {
        addItem();
    }
});

sendListBtn.addEventListener('click', async function() {
    const email = emailInput.value.trim();

    // Eenvoudige e-mailvalidatie
    if (email && /\S+@\S+\.\S+/.test(email)) {
        const uncheckedItems = getUncheckedItems();

        // Toon loading indicator
        const originalText = sendListBtn.textContent;
        sendListBtn.textContent = 'Verzenden...';
        sendListBtn.disabled = true;

        try {
            // Verstuur naar de PHP backend
            const response = await fetch('send-list.php', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    email: email,
                    items: uncheckedItems
                })
            });

            const data = await response.json();

            if (response.ok && data.success) {
                // Toon succesbericht
                showRemainingItems(uncheckedItems);
                alert('Checklist succesvol verzonden naar ' + email + '! Check je inbox (en spam folder).');
            } else {
                // Fout bij verzenden
                console.error('Verzendfout:', data);
                alert('Er is iets misgegaan bij het verzenden: ' + (data.error || 'Onbekende fout'));
            }
        } catch (error) {
            console.error('Netwerkfout:', error);
            alert('Er is een netwerkfout opgetreden. Probeer het later opnieuw.');
        } finally {
            // Herstel knop staat
            sendListBtn.textContent = originalText;
            sendListBtn.disabled = false;
        }
    } else {
        alert('Voer een geldig e-mailadres in.');
    }
});


// Initialiseer de applicatie
document.addEventListener('DOMContentLoaded', function() {
    // Dashboard is standaard zichtbaar
    loadChecklistFromStorage();
});