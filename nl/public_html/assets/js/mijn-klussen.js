(function attachProjectsModule(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root && root.document) {
    root.KlusProjects = api;
    api.bootstrapBrowser(root, root.document);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function projectsFactory() {
  'use strict';

  const STORAGE_KEY = 'klusrekentools_project_items_v1';
  const LEGACY_STORAGE_KEY = 'kluscoach-checklist';
  const CATEGORIES = Object.freeze({ overig: 'Overig', tegels: 'Tegels', lijm: 'Lijm', voegmiddel: 'Voegmiddel', voegzand: 'Voegzand', klinkers: 'Klinkers', laminaat: 'Laminaat', ondervloer: 'Ondervloer', verf: 'Verf', beton: 'Beton', metselstenen: 'Metselstenen', mortel: 'Mortel', cement: 'Cement', zand: 'Zand', grind: 'Grind', split: 'Split', grond: 'Grond', egaline: 'Egaline', gereedschap: 'Gereedschap' });
  const validCategory = (value) => Object.prototype.hasOwnProperty.call(CATEGORIES, value);
  const MAX_ITEMS = 100;
  const MAX_TEXT_LENGTH = 120;
  const DEFAULT_TEXTS = Object.freeze([]);
  const PROJECT_ACTIONS = new Set(['open', 'item_add', 'item_complete', 'item_delete', 'email_list', 'list_copy', 'list_print']);

  function createId(root = globalThis) {
    if (root.crypto && typeof root.crypto.randomUUID === 'function') return root.crypto.randomUUID();
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  }

  function normalizeText(value) {
    if (typeof value !== 'string') return null;
    const text = value.trim();
    if (!text || text.length > MAX_TEXT_LENGTH) return null;
    return text;
  }

  function normalizeItems(value) {
    if (!Array.isArray(value) || value.length > MAX_ITEMS) return null;
    const normalized = [];
    for (let index = 0; index < value.length; index += 1) {
      const item = value[index];
      if (!item || typeof item !== 'object' || Array.isArray(item)) return null;
      const text = normalizeText(typeof item.text === 'string' ? item.text : item.name);
      if (!text) return null;
      const rawId = item.id === undefined || item.id === null ? `migrated-${index + 1}` : String(item.id);
      const id = rawId.trim().slice(0, 100);
      if (!id) return null;
      const category = item.category === undefined ? 'overig' : item.category;
      if (!validCategory(category)) return null;
      normalized.push({
        category,
        id,
        text,
        completed: typeof item.completed === 'boolean' ? item.completed : item.isChecked === true
      });
    }
    return normalized;
  }

  function safelyParse(value) {
    if (typeof value !== 'string') return null;
    try {
      return normalizeItems(JSON.parse(value));
    } catch (_) {
      return null;
    }
  }

  function saveItems(storage, items) {
    const normalized = normalizeItems(items);
    if (!normalized) throw new TypeError('De materiaallijst is ongeldig.');
    storage.setItem(STORAGE_KEY, JSON.stringify(normalized));
    return normalized;
  }

  function loadItems(storage, idFactory = createId) {
    const raw = storage.getItem(STORAGE_KEY);
    const current = safelyParse(raw);
    if (current) return current;
    if (raw !== null) throw new TypeError('Je bestaande materiaallijst kan niet worden gelezen. De opgeslagen gegevens zijn behouden.');

    const legacy = safelyParse(storage.getItem(LEGACY_STORAGE_KEY));
    if (legacy) return saveItems(storage, legacy);

    const defaults = DEFAULT_TEXTS.map((text) => ({ id: String(idFactory()), text, completed: false }));
    return saveItems(storage, defaults);
  }

  function addItem(items, value, idFactory = createId, category = 'overig') {
    const normalized = normalizeItems(items);
    if (!normalized) throw new TypeError('De materiaallijst is ongeldig.');
    if (normalized.length >= MAX_ITEMS) throw new RangeError('Je kunt maximaal 100 materialen bewaren.');
    const text = normalizeText(value);
    if (!text) {
      if (typeof value === 'string' && value.trim().length > MAX_TEXT_LENGTH) throw new RangeError('Een materiaal mag maximaal 120 tekens bevatten.');
      throw new TypeError('Vul een materiaal in.');
    }
    if (!validCategory(category)) throw new TypeError('Kies een geldige materiaalcategorie.');
    return [...normalized, { id: String(idFactory()), text, category, completed: false }];
  }

  function appendCalculation(storage, texts, idFactory = createId) {
    if (!Array.isArray(texts) || !texts.length) throw new TypeError('Bereken eerst je materialen.');
    const clean = texts.map((value) => ({ text: normalizeText(typeof value === 'string' ? value : value?.text), category: typeof value === 'string' ? 'overig' : value?.category }));
    if (clean.some((item) => !item.text || !validCategory(item.category))) throw new TypeError('De berekening bevat een ongeldige materiaalregel.');
    const current = loadItems(storage, idFactory);
    const open = new Set(current.filter((item) => !item.completed).map((item) => JSON.stringify([item.category, item.text])));
    const additions = [];
    for (const { text, category } of clean) {
      const key = JSON.stringify([category, text]);
      if (!open.has(key)) {
        open.add(key);
        additions.push({ id: String(idFactory()), text, category, completed: false });
      }
    }
    if (current.length + additions.length > MAX_ITEMS) throw new RangeError('Je kunt maximaal 100 materialen bewaren. Maak eerst ruimte in je materiaallijst.');
    const items = additions.length ? saveItems(storage, [...current, ...additions]) : current;
    return { items, added: additions.length };
  }

  function toggleItem(items, id, completed) {
    const normalized = normalizeItems(items);
    if (!normalized) throw new TypeError('De materiaallijst is ongeldig.');
    return normalized.map((item) => item.id === String(id) ? { ...item, completed: Boolean(completed) } : item);
  }

  function deleteItem(items, id) {
    const normalized = normalizeItems(items);
    if (!normalized) throw new TypeError('De materiaallijst is ongeldig.');
    return normalized.filter((item) => item.id !== String(id));
  }

  function remainingItems(items) {
    const normalized = normalizeItems(items);
    if (!normalized) throw new TypeError('De materiaallijst is ongeldig.');
    return normalized.filter((item) => !item.completed).map((item) => item.text);
  }

  function emitProjectAction(root, action) {
    if (!root || typeof root.dispatchEvent !== 'function' || typeof root.CustomEvent !== 'function' || !PROJECT_ACTIONS.has(action)) return false;
    root.dispatchEvent(new root.CustomEvent('klusrekentools:project-action', {
      detail: { action, action_source: 'project' }
    }));
    return true;
  }

  function bootstrapBrowser(root, document) {
    const itemForm = document.getElementById('project-form');
    const itemInput = document.getElementById('project-item-input');
    const categoryInput = document.getElementById('project-category');
    if (categoryInput) {
      for (const [value, text] of Object.entries(CATEGORIES)) {
        const option = document.createElement('option');
        option.value = value; option.textContent = text; categoryInput.append(option);
      }
    }
    const list = document.getElementById('project-list');
    const counter = document.getElementById('project-counter');
    const emailForm = document.getElementById('project-email-form');
    const emailInput = document.getElementById('project-email');
    const status = document.getElementById('project-status');
    if (!itemForm || !itemInput || !list || !emailForm || !emailInput || !status) return null;

    const idFactory = () => createId(root);
    let items;
    let storageReady = true;
    try {
      items = loadItems(root.localStorage, idFactory);
    } catch (error) {
      storageReady = false;
      items = [];
      showStatus(error.message || 'Je lijst kon niet worden gelezen. Controleer of lokale opslag is toegestaan.', 'error');
    }

    function showStatus(message, state = 'info') {
      status.textContent = message;
      status.dataset.state = state;
      status.hidden = !message;
    }

    function persist(nextItems) {
      if (!storageReady) {
        showStatus('Je bestaande lijst kon niet worden gelezen. Er is niets overschreven. Controleer je browseropslag.', 'error');
        return false;
      }
      try {
        saveItems(root.localStorage, nextItems);
        items = nextItems;
        return true;
      } catch (_) {
        showStatus('Je wijziging kon niet worden opgeslagen. Je bestaande lijst is behouden.', 'error');
        return false;
      }
    }

    function render() {
      list.replaceChildren();
      items.forEach((item) => {
        const row = document.createElement('li');
        row.className = 'project-item';
        row.dataset.completed = String(item.completed);
        row.dataset.category = item.category;

        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.id = `project-item-${item.id}`;
        checkbox.checked = item.completed;
        checkbox.addEventListener('change', () => {
          const completed = checkbox.checked;
          const saved = persist(toggleItem(items, item.id, completed));
          render();
          if (saved && completed) emitProjectAction(root, 'item_complete');
        });

        const label = document.createElement('label');
        label.htmlFor = checkbox.id;
        label.textContent = item.text;

        const remove = document.createElement('button');
        remove.type = 'button';
        remove.className = 'project-delete';
        remove.setAttribute('aria-label', `Verwijder ${item.text}`);
        remove.textContent = '×';
        remove.addEventListener('click', () => {
          if (persist(deleteItem(items, item.id))) {
            render();
            emitProjectAction(root, 'item_delete');
          }
        });

        row.append(checkbox, label, remove);
        list.append(row);
      });

      const empty = document.getElementById('project-empty');
      if (empty) empty.hidden = items.length !== 0;
      for (const button of document.querySelectorAll('[data-project-list-tool]')) button.disabled = remainingItems(items).length === 0;

      if (counter) {
        const openItems = remainingItems(items).length;
        counter.textContent = items.length === 0 ? 'Je lijst is leeg.' : `${openItems} van ${items.length} nog nodig`;
      }
    }

    itemForm.addEventListener('submit', (event) => {
      event.preventDefault();
      try {
        if (!persist(addItem(items, itemInput.value, idFactory, categoryInput ? categoryInput.value : 'overig'))) return;
        itemInput.value = '';
        render();
        showStatus('Materiaal toegevoegd.', 'success');
        emitProjectAction(root, 'item_add');
      } catch (error) {
        showStatus(error.message || 'Vul een geldig materiaal in.', 'error');
        itemInput.focus();
      }
    });

    emailForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      const email = emailInput.value.trim();
      const remaining = remainingItems(items);
      if (!emailInput.checkValidity()) {
        showStatus('Vul een geldig e-mailadres in.', 'error');
        emailInput.focus();
        return;
      }
      if (remaining.length === 0) {
        showStatus('Alles is al afgevinkt. Er zijn geen resterende materialen om te versturen.', 'error');
        return;
      }

      const submitButton = emailForm.querySelector('button[type="submit"]');
      const defaultLabel = submitButton ? submitButton.textContent : '';
      if (submitButton) {
        submitButton.disabled = true;
        submitButton.textContent = 'Versturen…';
      }
      showStatus('De resterende lijst wordt verstuurd.', 'info');

      try {
        const response = await root.fetch('/mijn-klussen/send-list.php', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, items: remaining })
        });
        let result = {};
        try {
          result = await response.json();
        } catch (_) {
          result = {};
        }
        if (!response.ok || result.success !== true) {
          throw new Error(typeof result.message === 'string' ? result.message : 'De lijst kon niet worden verzonden. Probeer het later opnieuw.');
        }
        showStatus(typeof result.message === 'string' ? result.message : 'De resterende lijst is verzonden.', 'success');
        emitProjectAction(root, 'email_list');
      } catch (error) {
        showStatus(error.message || 'De lijst kon niet worden verzonden. Probeer het later opnieuw.', 'error');
      } finally {
        if (submitButton) {
          submitButton.disabled = false;
          submitButton.textContent = defaultLabel;
        }
      }
    });

    function syncStoredList() {
      try {
        items = loadItems(root.localStorage, idFactory);
        storageReady = true;
        render();
      } catch (error) {
        storageReady = false;
        showStatus(error.message || 'Je lijst kon niet worden vernieuwd. Je bestaande gegevens zijn behouden.', 'error');
      }
    }
    root.addEventListener('storage', (event) => {
      if (event.key === STORAGE_KEY || event.key === null) syncStoredList();
    });
    root.addEventListener('pageshow', (event) => {
      if (event.persisted) syncStoredList();
    });

    const copyButton = document.getElementById('project-copy');
    if (copyButton) copyButton.addEventListener('click', async () => {
      const remaining = remainingItems(items);
      if (!remaining.length) return;
      try {
        if (!root.navigator.clipboard || !root.navigator.clipboard.writeText) throw new Error('clipboard-unavailable');
        await root.navigator.clipboard.writeText(remaining.join('\n'));
        showStatus('De resterende materialen zijn gekopieerd.', 'success');
        emitProjectAction(root, 'list_copy');
      } catch (_) {
        const fallback = document.getElementById('project-copy-text');
        fallback.value = remaining.join('\n');
        fallback.hidden = false;
        fallback.focus();
        fallback.select();
        showStatus('Automatisch kopiëren lukt niet. Kopieer de geselecteerde lijst hieronder.');
      }
    });
    const printButton = document.getElementById('project-print');
    if (printButton) printButton.addEventListener('click', () => {
      if (!remainingItems(items).length) return;
      root.print();
      emitProjectAction(root, 'list_print');
    });

    render();
    emitProjectAction(root, 'open');
    return { render, getItems: () => items.map((item) => ({ ...item })) };
  }

  return {
    STORAGE_KEY,
    CATEGORIES,
    LEGACY_STORAGE_KEY,
    MAX_ITEMS,
    MAX_TEXT_LENGTH,
    DEFAULT_TEXTS,
    normalizeItems,
    loadItems,
    saveItems,
    addItem,
    appendCalculation,
    toggleItem,
    deleteItem,
    remainingItems,
    emitProjectAction,
    bootstrapBrowser
  };
});
