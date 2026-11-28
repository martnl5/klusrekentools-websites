(function attachProjectsModule(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root && root.document) {
    root.KlusProjects = api;
    api.bootstrapBrowser(root, root.document);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function projectsFactory() {
  'use strict';

  const STORAGE_KEY = 'heimwerkrechner_project_items_v1';
  const LEGACY_STORAGE_KEY = 'kluscoach-checklist';
  const MAX_ITEMS = 100;
  const MAX_TEXT_LENGTH = 120;
  const DEFAULT_TEXTS = Object.freeze(['Zollstock', 'Wasserwaage', 'Cuttermesser', 'Arbeitshandschuhe', 'Abdeckfolie']);
  const PROJECT_ACTIONS = new Set(['open', 'item_add', 'item_complete', 'item_delete', 'email_list']);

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
      normalized.push({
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
    if (!normalized) throw new TypeError('Die Materialliste ist ungültig.');
    storage.setItem(STORAGE_KEY, JSON.stringify(normalized));
    return normalized;
  }

  function loadItems(storage, idFactory = createId) {
    const current = safelyParse(storage.getItem(STORAGE_KEY));
    if (current) return current;

    const legacy = safelyParse(storage.getItem(LEGACY_STORAGE_KEY));
    if (legacy) return saveItems(storage, legacy);

    const defaults = DEFAULT_TEXTS.map((text) => ({ id: String(idFactory()), text, completed: false }));
    return saveItems(storage, defaults);
  }

  function addItem(items, value, idFactory = createId) {
    const normalized = normalizeItems(items);
    if (!normalized) throw new TypeError('Die Materialliste ist ungültig.');
    if (normalized.length >= MAX_ITEMS) throw new RangeError('Du kannst höchstens 100 Materialien speichern.');
    const text = normalizeText(value);
    if (!text) {
      if (typeof value === 'string' && value.trim().length > MAX_TEXT_LENGTH) throw new RangeError('Ein Material darf höchstens 120 Zeichen enthalten.');
      throw new TypeError('Gib ein Material ein.');
    }
    return [...normalized, { id: String(idFactory()), text, completed: false }];
  }

  function toggleItem(items, id, completed) {
    const normalized = normalizeItems(items);
    if (!normalized) throw new TypeError('Die Materialliste ist ungültig.');
    return normalized.map((item) => item.id === String(id) ? { ...item, completed: Boolean(completed) } : item);
  }

  function deleteItem(items, id) {
    const normalized = normalizeItems(items);
    if (!normalized) throw new TypeError('Die Materialliste ist ungültig.');
    return normalized.filter((item) => item.id !== String(id));
  }

  function remainingItems(items) {
    const normalized = normalizeItems(items);
    if (!normalized) throw new TypeError('Die Materialliste ist ungültig.');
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
    const list = document.getElementById('project-list');
    const counter = document.getElementById('project-counter');
    const emailForm = document.getElementById('project-email-form');
    const emailInput = document.getElementById('project-email');
    const status = document.getElementById('project-status');
    if (!itemForm || !itemInput || !list || !emailForm || !emailInput || !status) return null;

    const idFactory = () => createId(root);
    let items;
    try {
      items = loadItems(root.localStorage, idFactory);
    } catch (_) {
      items = DEFAULT_TEXTS.map((text) => ({ id: idFactory(), text, completed: false }));
    }

    function showStatus(message, state = 'info') {
      status.textContent = message;
      status.dataset.state = state;
      status.hidden = !message;
    }

    function persist(nextItems) {
      items = nextItems;
      try {
        saveItems(root.localStorage, items);
        return true;
      } catch (_) {
        showStatus('Deine Änderung bleibt sichtbar, konnte aber in diesem Browser nicht gespeichert werden.', 'error');
        return false;
      }
    }

    function render() {
      list.replaceChildren();
      items.forEach((item) => {
        const row = document.createElement('li');
        row.className = 'project-item';
        row.dataset.completed = String(item.completed);

        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.id = `project-item-${item.id}`;
        checkbox.checked = item.completed;
        checkbox.addEventListener('change', () => {
          persist(toggleItem(items, item.id, checkbox.checked));
          render();
          if (checkbox.checked) emitProjectAction(root, 'item_complete');
        });

        const label = document.createElement('label');
        label.htmlFor = checkbox.id;
        label.textContent = item.text;

        const remove = document.createElement('button');
        remove.type = 'button';
        remove.className = 'project-delete';
        remove.setAttribute('aria-label', `${item.text} entfernen`);
        remove.textContent = '×';
        remove.addEventListener('click', () => {
          persist(deleteItem(items, item.id));
          render();
          emitProjectAction(root, 'item_delete');
        });

        row.append(checkbox, label, remove);
        list.append(row);
      });

      if (counter) {
        const openItems = remainingItems(items).length;
        counter.textContent = items.length === 0 ? 'Deine Liste ist leer.' : `${openItems} von ${items.length} noch benötigt`;
      }
    }

    itemForm.addEventListener('submit', (event) => {
      event.preventDefault();
      try {
        persist(addItem(items, itemInput.value, idFactory));
        itemInput.value = '';
        render();
        showStatus('Material hinzugefügt.', 'success');
        emitProjectAction(root, 'item_add');
      } catch (error) {
        showStatus(error.message || 'Gib ein gültiges Material ein.', 'error');
        itemInput.focus();
      }
    });

    emailForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      const email = emailInput.value.trim();
      const remaining = remainingItems(items);
      if (!emailInput.checkValidity()) {
        showStatus('Gib eine gültige E-Mail-Adresse ein.', 'error');
        emailInput.focus();
        return;
      }
      if (remaining.length === 0) {
        showStatus('Alles ist bereits abgehakt. Es gibt keine offenen Materialien zum Senden.', 'error');
        return;
      }

      const submitButton = emailForm.querySelector('button[type="submit"]');
      const defaultLabel = submitButton ? submitButton.textContent : '';
      if (submitButton) {
        submitButton.disabled = true;
        submitButton.textContent = 'Wird gesendet …';
      }
      showStatus('Die offene Liste wird gesendet.', 'info');

      try {
        const response = await root.fetch('/meine-projekte/send-list.php', {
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
          throw new Error(typeof result.message === 'string' ? result.message : 'Die Liste konnte nicht gesendet werden. Bitte versuche es später erneut.');
        }
        showStatus(typeof result.message === 'string' ? result.message : 'Die offene Liste wurde gesendet.', 'success');
        emitProjectAction(root, 'email_list');
      } catch (error) {
        showStatus(error.message || 'Die Liste konnte nicht gesendet werden. Bitte versuche es später erneut.', 'error');
      } finally {
        if (submitButton) {
          submitButton.disabled = false;
          submitButton.textContent = defaultLabel;
        }
      }
    });

    render();
    emitProjectAction(root, 'open');
    return { render, getItems: () => items.map((item) => ({ ...item })) };
  }

  return {
    STORAGE_KEY,
    LEGACY_STORAGE_KEY,
    MAX_ITEMS,
    MAX_TEXT_LENGTH,
    DEFAULT_TEXTS,
    normalizeItems,
    loadItems,
    saveItems,
    addItem,
    toggleItem,
    deleteItem,
    remainingItems,
    emitProjectAction,
    bootstrapBrowser
  };
});
