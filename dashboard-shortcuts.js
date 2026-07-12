/**
 * VS Code shortcuts section: render, modal and persistence.
 */
(function initDashboardShortcuts(globalScope) {
  const { createId, escapeHtml } = globalScope.StudyCommon;
  const SHORTCUTS_KEY = 'study_shortcuts_v1';

  const defaultShortcuts = [
    {
      id: 'default-comment-line',
      category: 'Editing',
      title: 'Commenta o decommenta riga',
      description: 'Toggle commento sulla riga selezionata.',
      keys: 'Ctrl + ù',
      icon: 'comment',
      isDefault: true,
    },
    {
      id: 'default-rename-symbol',
      category: 'Refactor',
      title: 'Rinomina simbolo',
      description: 'Rinomina variabili, funzioni o classi in sicurezza.',
      keys: 'F2',
      icon: 'edit_square',
      isDefault: true,
    },
    {
      id: 'default-open-file',
      category: 'Navigation',
      title: 'Vai a file rapidamente',
      description: 'Apri qualunque file del progetto in un attimo.',
      keys: 'Ctrl + P',
      icon: 'travel_explore',
      isDefault: true,
    },
    {
      id: 'default-search-workspace',
      category: 'Search',
      title: 'Cerca in tutti i file',
      description: 'Ricerca testo su tutta la workspace.',
      keys: 'Ctrl + Shift + F',
      icon: 'manage_search',
      isDefault: true,
    },
    {
      id: 'default-toggle-terminal',
      category: 'Terminal',
      title: 'Apri o chiudi terminale integrato',
      description: "Mostra il terminale senza uscire dall'editor.",
      keys: 'Ctrl + J',
      icon: 'terminal',
      isDefault: true,
    },
    {
      id: 'default-quick-fix',
      category: 'IntelliSense',
      title: 'Quick Fix e suggerimenti',
      description: 'Applica fix rapidi e azioni di codice.',
      keys: 'Ctrl + .',
      icon: 'lightbulb',
      isDefault: true,
    },
  ];

  const categoryIconMap = {
    editing: 'edit_note',
    refactor: 'edit_square',
    navigation: 'travel_explore',
    search: 'manage_search',
    terminal: 'terminal',
    intellisense: 'lightbulb',
    debug: 'bug_report',
    git: 'source',
    files: 'folder',
  };

  function normalizeShortcut(raw, fallbackId = '') {
    const category = String(raw?.category || '').trim() || 'Custom';
    const title = String(raw?.title || '').trim();
    const keys = String(raw?.keys || '').trim();
    const description = String(raw?.description || '').trim();

    return {
      id: raw?.id || fallbackId || createId(),
      category,
      title,
      keys,
      description,
      icon: String(raw?.icon || '').trim(),
      isDefault: Boolean(raw?.isDefault),
      createdAt: raw?.createdAt || new Date().toISOString(),
    };
  }

  function getIconForCategory(category, fallback = 'keyboard') {
    const key = String(category || '')
      .trim()
      .toLowerCase();
    if (!key) return fallback;
    return categoryIconMap[key] || fallback;
  }

  function parseKeys(value) {
    return String(value || '')
      .split('+')
      .map((item) => item.trim())
      .filter(Boolean);
  }

  function renderKeyChips(keys) {
    const parts = parseKeys(keys);
    if (!parts.length) return '<kbd>-</kbd>';

    return parts
      .map((part) => `<kbd>${escapeHtml(part)}</kbd>`)
      .join(' <span class="shortcut-plus">+</span> ');
  }

  function getStoredShortcuts() {
    const raw = localStorage.getItem(SHORTCUTS_KEY);
    if (!raw) return [];

    try {
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed
        .map((item) => normalizeShortcut(item))
        .filter((item) => item.title && item.keys)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    } catch (error) {
      return [];
    }
  }

  function saveShortcuts(shortcuts) {
    localStorage.setItem(SHORTCUTS_KEY, JSON.stringify(shortcuts));
  }

  function getAllShortcuts() {
    const stored = getStoredShortcuts();
    return [...defaultShortcuts, ...stored];
  }

  function renderShortcuts() {
    const list = document.getElementById('shortcuts-list');
    if (!list) return;

    const shortcuts = getAllShortcuts();
    list.innerHTML = shortcuts
      .map((item) => {
        const icon = item.icon || getIconForCategory(item.category);
        const deleteBtn = item.isDefault
          ? ''
          : `<button class="shortcut-delete-btn" type="button" onclick="deleteShortcut('${item.id}')" aria-label="Elimina shortcut" title="Elimina shortcut"><span class="material-symbols-outlined">delete</span></button>`;

        return `<article class="card shortcut-card">
          <div class="shortcut-label-row">
            <span class="shortcut-tag">${escapeHtml(item.category)}</span>
            <span class="material-symbols-outlined">${escapeHtml(icon)}</span>
          </div>
          <h3 class="shortcut-title">${escapeHtml(item.title)}</h3>
          <p class="shortcut-meta">${escapeHtml(item.description || 'Nessuna descrizione.')}</p>
          <div class="shortcut-bottom-row">
            <p class="shortcut-keys">${renderKeyChips(item.keys)}</p>
            ${deleteBtn}
          </div>
        </article>`;
      })
      .join('');
  }

  function setModalOpen(open) {
    const modal = document.getElementById('shortcut-modal');
    const backdrop = document.getElementById('shortcut-backdrop');
    if (!modal || !backdrop) return;

    modal.classList.toggle('open', open);
    backdrop.classList.toggle('open', open);
    modal.setAttribute('aria-hidden', open ? 'false' : 'true');

    if (open) {
      const titleInput = document.getElementById('shortcut-title');
      titleInput?.focus();
    }
  }

  function clearShortcutForm() {
    const ids = ['shortcut-category', 'shortcut-title', 'shortcut-keys', 'shortcut-description'];
    ids.forEach((id) => {
      const input = document.getElementById(id);
      if (input) input.value = '';
    });
  }

  function openShortcutModal() {
    clearShortcutForm();
    setModalOpen(true);
  }

  function closeShortcutModal() {
    setModalOpen(false);
  }

  function saveShortcutFromModal() {
    const category = document.getElementById('shortcut-category')?.value.trim() || 'Custom';
    const title = document.getElementById('shortcut-title')?.value.trim() || '';
    const keys = document.getElementById('shortcut-keys')?.value.trim() || '';
    const description = document.getElementById('shortcut-description')?.value.trim() || '';

    if (!title || !keys) {
      alert('Inserisci almeno titolo e combinazione tasti.');
      return;
    }

    const stored = getStoredShortcuts();
    stored.unshift(
      normalizeShortcut({
        id: createId(),
        category,
        title,
        keys,
        description,
        icon: getIconForCategory(category),
        isDefault: false,
        createdAt: new Date().toISOString(),
      })
    );

    saveShortcuts(stored);
    renderShortcuts();
    closeShortcutModal();
  }

  function deleteShortcut(shortcutId) {
    const stored = getStoredShortcuts();
    const target = stored.find((item) => item.id === shortcutId);
    if (!target) return;

    const confirmed = confirm(`Eliminare la shortcut "${target.title}"?`);
    if (!confirmed) return;

    const next = stored.filter((item) => item.id !== shortcutId);
    saveShortcuts(next);
    renderShortcuts();
  }

  function clearShortcutsData() {
    localStorage.removeItem(SHORTCUTS_KEY);
    renderShortcuts();
  }

  function setupShortcuts() {
    document.getElementById('add-shortcut-btn')?.addEventListener('click', openShortcutModal);
    document
      .getElementById('close-shortcut-modal-btn')
      ?.addEventListener('click', closeShortcutModal);
    document.getElementById('cancel-shortcut-btn')?.addEventListener('click', closeShortcutModal);
    document.getElementById('shortcut-backdrop')?.addEventListener('click', closeShortcutModal);
    document.getElementById('save-shortcut-btn')?.addEventListener('click', saveShortcutFromModal);

    document.getElementById('shortcut-modal')?.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') closeShortcutModal();
    });

    const keysInput = document.getElementById('shortcut-keys');
    keysInput?.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        saveShortcutFromModal();
      }
    });
  }

  globalScope.DashboardShortcuts = {
    setupShortcuts,
    renderShortcuts,
    openShortcutModal,
    closeShortcutModal,
    deleteShortcut,
    clearShortcutsData,
  };

  globalScope.openShortcutModal = openShortcutModal;
  globalScope.closeShortcutModal = closeShortcutModal;
  globalScope.deleteShortcut = deleteShortcut;
})(window);
