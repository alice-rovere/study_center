/**
 * StudyNotes Dashboard Operations
 */

const STORAGE_KEY = 'study_lessons_v1';
const UI_PREFS_KEY = 'study_ui_prefs_v1';
let lessons = [];
let currentSort = 'recent';
let currentRating = 3;
let currentCategory = 'all';

function togglePanel(open) {
  const panel = document.getElementById('add-lesson-panel');
  const backdrop = document.getElementById('backdrop');
  if (!panel || !backdrop) return;

  if (open) {
    panel.classList.add('open');
    backdrop.classList.add('open');
  } else {
    panel.classList.remove('open');
    backdrop.classList.remove('open');
  }
}

function switchTab(tabName) {
  const sections = ['Notes', 'Categories', 'Links'];

  sections.forEach(sec => {
    const secEl = document.getElementById('section-' + sec);
    if (secEl) secEl.classList.add('hidden');
  });

  const targetSec = document.getElementById('section-' + tabName);
  if (targetSec) targetSec.classList.remove('hidden');

  sections.forEach(sec => {
    const navEl = document.getElementById('nav-' + sec);
    if (navEl) navEl.classList.remove('active');
  });

  const activeNav = document.getElementById('nav-' + tabName);
  if (activeNav) activeNav.classList.add('active');

  const canvas = document.getElementById('content-canvas');
  if (canvas) canvas.scrollTop = 0;
}

function seedLessons() {
  return [
    {
      lessonId: crypto.randomUUID(),
      lessonTitle: 'HTML Semantico e Accessibilita',
      category: 'Sviluppo Frontend',
      tags: ['html', 'a11y', 'semantic'],
      importance: 4,
      notes: [
        'Usare landmark semantici: header, main, nav, footer.',
        'Associare sempre label agli input form.',
        'Controllare il contrasto colore con strumenti dedicati.'
      ],
      createdAt: new Date('2026-07-01T09:10:00').toISOString(),
      updatedAt: new Date('2026-07-01T11:40:00').toISOString(),
      favorite: false
    },
    {
      lessonId: crypto.randomUUID(),
      lessonTitle: 'React useEffect con chiamate API',
      category: 'Sviluppo Frontend',
      tags: ['react', 'hooks', 'api'],
      importance: 5,
      notes: [
        'Gestire loading, error e data con tre state separati.',
        'Pulire effect con AbortController nelle fetch lunghe.',
        'Evitare dipendenze mancanti che causano stale closures.'
      ],
      createdAt: new Date('2026-07-05T10:00:00').toISOString(),
      updatedAt: new Date('2026-07-05T10:45:00').toISOString(),
      favorite: true
    }
  ];
}

function loadLessons() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    lessons = seedLessons();
    saveLessons();
    return;
  }

  try {
    const parsed = JSON.parse(raw);
    lessons = Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    lessons = seedLessons();
    saveLessons();
  }
}

function saveLessons() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(lessons));
}

function loadUiPrefs() {
  const raw = localStorage.getItem(UI_PREFS_KEY);
  if (!raw) return;

  try {
    const prefs = JSON.parse(raw);
    if (prefs.sort) currentSort = prefs.sort;
    if (prefs.category) currentCategory = prefs.category;
  } catch (error) {
    currentSort = 'recent';
    currentCategory = 'all';
  }
}

function saveUiPrefs() {
  localStorage.setItem(
    UI_PREFS_KEY,
    JSON.stringify({
      sort: currentSort,
      category: currentCategory
    })
  );
}

function formatDate(dateIso) {
  const date = new Date(dateIso);
  return date.toLocaleDateString('it-IT', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
}

function getFilteredLessons() {
  const searchInput = document.getElementById('global-search');
  const query = (searchInput?.value || '').trim().toLowerCase();

  let filtered = [...lessons];

  if (currentCategory !== 'all') {
    filtered = filtered.filter(lesson => lesson.category === currentCategory);
  }

  if (query) {
    filtered = filtered.filter(lesson => {
      const notesText = lesson.notes.join(' ').toLowerCase();
      const tagsText = lesson.tags.join(' ').toLowerCase();
      return (
        lesson.lessonTitle.toLowerCase().includes(query) ||
        lesson.category.toLowerCase().includes(query) ||
        notesText.includes(query) ||
        tagsText.includes(query)
      );
    });
  }

  if (currentSort === 'title') {
    filtered.sort((a, b) => a.lessonTitle.localeCompare(b.lessonTitle, 'it'));
  } else if (currentSort === 'category') {
    filtered.sort((a, b) => a.category.localeCompare(b.category, 'it'));
  } else {
    filtered.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  }

  return filtered;
}

function renderLessons() {
  const list = document.getElementById('lessons-list');
  const emptyState = document.getElementById('lessons-empty-state');
  if (!list || !emptyState) return;

  const data = getFilteredLessons();

  if (data.length === 0) {
    list.innerHTML = '';
    emptyState.style.display = 'block';
    return;
  }

  emptyState.style.display = 'none';

  list.innerHTML = data
    .map(
      lesson => `
      <article class="card resource-card" data-lesson-id="${lesson.lessonId}">
        <div class="resource-header">
          <div class="resource-icon-container notes">
            <span class="material-symbols-outlined">menu_book</span>
          </div>
          <span class="resource-category-tag">${escapeHtml(lesson.category)}</span>
        </div>
        <h3 class="resource-title">${escapeHtml(lesson.lessonTitle)}</h3>
        <p class="resource-meta">Aggiornata il ${formatDate(lesson.updatedAt)} • ${lesson.notes.length} note</p>
        <p class="link-description">${escapeHtml(lesson.notes[0] || 'Nessuna nota disponibile')}</p>
        <div class="tags-container" style="margin-bottom: 20px;">
          ${lesson.tags
            .slice(0, 4)
            .map(tag => `<span class="tag-item js">#${escapeHtml(tag)}</span>`)
            .join('')}
        </div>
        <div class="resource-actions">
          <a class="btn-secondary" href="dettaglio.html?lessonId=${encodeURIComponent(lesson.lessonId)}" style="text-decoration:none;">Apri</a>
          <button class="btn-primary" type="button" onclick="toggleFavorite('${lesson.lessonId}')">
            <span class="material-symbols-outlined">${lesson.favorite ? 'star' : 'star_outline'}</span>
            Preferita
          </button>
        </div>
        <div class="resource-actions" style="margin-top: 12px;">
          <button class="btn-secondary" type="button" onclick="editLesson('${lesson.lessonId}')">
            <span class="material-symbols-outlined">edit</span>
            Modifica
          </button>
          <button class="btn-danger" type="button" onclick="deleteLesson('${lesson.lessonId}')">
            <span class="material-symbols-outlined">delete</span>
            Elimina
          </button>
        </div>
      </article>
    `
    )
    .join('');
}

function renderCategoryFilters() {
  const container = document.getElementById('category-filters');
  if (!container) return;

  const categories = [...new Set(lessons.map(lesson => lesson.category))].sort((a, b) =>
    a.localeCompare(b, 'it')
  );

  const chips = [{ value: 'all', label: 'Tutte' }, ...categories.map(cat => ({ value: cat, label: cat }))];

  container.innerHTML = chips
    .map(
      chip =>
        `<button class="chip-btn ${chip.value === currentCategory ? 'active' : ''}" type="button" data-category="${escapeHtml(
          chip.value
        )}">${escapeHtml(chip.label)}</button>`
    )
    .join('');

  container.querySelectorAll('.chip-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      currentCategory = btn.dataset.category || 'all';
      saveUiPrefs();
      renderCategoryFilters();
      renderLessons();
    });
  });
}

function renderCategoriesSection() {
  const container = document.getElementById('categories-list');
  if (!container) return;

  const map = lessons.reduce((acc, lesson) => {
    if (!acc[lesson.category]) {
      acc[lesson.category] = { count: 0, updatedAt: lesson.updatedAt };
    }

    acc[lesson.category].count += 1;
    if (new Date(lesson.updatedAt) > new Date(acc[lesson.category].updatedAt)) {
      acc[lesson.category].updatedAt = lesson.updatedAt;
    }

    return acc;
  }, {});

  const categories = Object.entries(map).sort((a, b) => a[0].localeCompare(b[0], 'it'));

  if (categories.length === 0) {
    container.innerHTML = `
      <div class="card resource-card">
        <h3 class="resource-title">Nessuna categoria</h3>
        <p class="resource-meta">Aggiungi lezioni per generare le categorie in automatico.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = categories
    .map(([category, details]) => {
      return `
        <article class="card resource-card">
          <div class="resource-header">
            <div class="resource-icon-container notes">
              <span class="material-symbols-outlined">folder_open</span>
            </div>
            <span class="resource-category-tag">${details.count} lezioni</span>
          </div>
          <h3 class="resource-title">${escapeHtml(category)}</h3>
          <p class="resource-meta">Ultimo aggiornamento: ${formatDate(details.updatedAt)}</p>
          <button class="btn-secondary category-jump-btn" type="button" data-category="${escapeHtml(category)}">Mostra lezioni</button>
        </article>
      `;
    })
    .join('');

  container.querySelectorAll('.category-jump-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const category = btn.dataset.category || 'all';
      filterByCategory(category);
    });
  });
}

function toggleFavorite(lessonId) {
  lessons = lessons.map(lesson =>
    lesson.lessonId === lessonId
      ? { ...lesson, favorite: !lesson.favorite, updatedAt: new Date().toISOString() }
      : lesson
  );
  saveLessons();
  renderLessons();
}

function editLesson(lessonId) {
  const target = lessons.find(lesson => lesson.lessonId === lessonId);
  if (!target) return;

  const nextTitle = prompt('Nuovo titolo lezione:', target.lessonTitle);
  if (!nextTitle || !nextTitle.trim()) return;

  const nextCategory = prompt('Nuova categoria:', target.category);
  if (!nextCategory || !nextCategory.trim()) return;

  const nextNotes = prompt('Appunti principali (una riga):', target.notes.join(' | '));
  if (!nextNotes || !nextNotes.trim()) return;

  lessons = lessons.map(lesson =>
    lesson.lessonId === lessonId
      ? {
          ...lesson,
          lessonTitle: nextTitle.trim(),
          category: nextCategory.trim(),
          notes: nextNotes
            .split('|')
            .map(n => n.trim())
            .filter(Boolean),
          updatedAt: new Date().toISOString()
        }
      : lesson
  );

  saveLessons();
  renderCategoryFilters();
  renderCategoriesSection();
  renderLessons();
}

function deleteLesson(lessonId) {
  const target = lessons.find(lesson => lesson.lessonId === lessonId);
  if (!target) return;

  const confirmed = confirm(`Eliminare la lezione "${target.lessonTitle}"?`);
  if (!confirmed) return;

  lessons = lessons.filter(lesson => lesson.lessonId !== lessonId);

  if (currentCategory !== 'all' && !lessons.some(lesson => lesson.category === currentCategory)) {
    currentCategory = 'all';
  }

  saveLessons();
  saveUiPrefs();
  renderCategoryFilters();
  renderCategoriesSection();
  renderLessons();
}

function filterByCategory(category) {
  currentCategory = category;
  saveUiPrefs();
  renderCategoryFilters();
  switchTab('Notes');
  renderLessons();
}

function getFormValues() {
  const title = document.getElementById('lesson-title')?.value.trim() || '';
  const category = document.getElementById('lesson-category')?.value || 'Sviluppo Frontend';
  const rawTags = document.getElementById('lesson-tags')?.value || '';
  const notesText = document.getElementById('lesson-notes')?.value.trim() || '';

  return {
    title,
    category,
    tags: rawTags
      .split(',')
      .map(tag => tag.trim().toLowerCase())
      .filter(Boolean),
    notesText
  };
}

function clearForm() {
  const ids = ['lesson-title', 'lesson-tags', 'lesson-notes'];
  ids.forEach(id => {
    const input = document.getElementById(id);
    if (input) input.value = '';
  });
  const category = document.getElementById('lesson-category');
  if (category) category.selectedIndex = 0;

  setRating(3);
}

function addLesson() {
  const values = getFormValues();
  if (!values.title || !values.notesText) {
    alert('Inserisci almeno titolo lezione e appunti.');
    return;
  }

  const now = new Date().toISOString();
  const lesson = {
    lessonId: crypto.randomUUID(),
    lessonTitle: values.title,
    category: values.category,
    tags: values.tags,
    importance: currentRating,
    notes: values.notesText
      .split('\n')
      .map(line => line.trim())
      .filter(Boolean),
    createdAt: now,
    updatedAt: now,
    favorite: false
  };

  lessons.unshift(lesson);
  saveLessons();
  renderCategoryFilters();
  renderCategoriesSection();
  renderLessons();
  clearForm();
  togglePanel(false);
}

function setRating(value) {
  currentRating = value;
  const stars = document.querySelectorAll('#importance-rating .star');
  stars.forEach(star => {
    const starIndex = Number(star.getAttribute('data-index'));
    if (starIndex <= value) {
      star.classList.add('active');
      star.style.fontVariationSettings = "'FILL' 1";
    } else {
      star.classList.remove('active');
      star.style.fontVariationSettings = "'FILL' 0";
    }
  });

  const text = document.getElementById('rating-text');
  if (text) text.textContent = `${value}/5 Importanza`;
}

function setupRating() {
  const stars = document.querySelectorAll('#importance-rating .star');
  stars.forEach(star => {
    star.addEventListener('click', () => {
      const index = Number(star.getAttribute('data-index'));
      setRating(index);
    });
  });
}

function setupSortButtons() {
  const sortButtons = document.querySelectorAll('.toggle-group .toggle-btn');
  sortButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      sortButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentSort = btn.dataset.sort || 'recent';
      saveUiPrefs();
      renderLessons();
    });
  });
}

function syncSortUi() {
  const sortButtons = document.querySelectorAll('.toggle-group .toggle-btn');
  sortButtons.forEach(btn => {
    const isActive = (btn.dataset.sort || 'recent') === currentSort;
    btn.classList.toggle('active', isActive);
  });
}

function setupSearchInput() {
  const inputs = document.querySelectorAll('.search-input');
  inputs.forEach(input => {
    input.addEventListener('focus', () => {
      input.parentElement?.classList.add('active');
    });
    input.addEventListener('blur', () => {
      input.parentElement?.classList.remove('active');
    });
  });

  const globalSearch = document.getElementById('global-search');
  if (globalSearch) {
    globalSearch.addEventListener('input', renderLessons);
  }
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

window.toggleFavorite = toggleFavorite;
window.editLesson = editLesson;
window.deleteLesson = deleteLesson;
window.filterByCategory = filterByCategory;

document.addEventListener('DOMContentLoaded', () => {
  loadLessons();
  loadUiPrefs();
  setupRating();
  setupSortButtons();
  setupSearchInput();

  document.getElementById('save-lesson-btn')?.addEventListener('click', addLesson);

  const activeTab = sessionStorage.getItem('study_active_tab') || 'Notes';
  switchTab(activeTab);
  sessionStorage.removeItem('study_active_tab');
  setRating(3);

  syncSortUi();
  renderCategoryFilters();
  renderCategoriesSection();
  renderLessons();
});
