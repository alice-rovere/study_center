/**
 * StudyNotes Lesson Detail Operations
 */

const STORAGE_KEY = 'study_lessons_v1';
let lesson = null;

function getLessonIdFromUrl() {
  const params = new URLSearchParams(window.location.search);
  return params.get('lessonId');
}

function loadLessons() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return [];

  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    return [];
  }
}

function saveLessons(lessons) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(lessons));
}

function formatDate(dateIso) {
  const date = new Date(dateIso);
  return date.toLocaleString('it-IT', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function renderImportance(container, importance) {
  if (!container) return;

  const stars = [];
  for (let i = 1; i <= 5; i += 1) {
    if (i <= importance) {
      stars.push('<span class="material-symbols-outlined fill">star</span>');
    } else {
      stars.push('<span class="material-symbols-outlined">star</span>');
    }
  }

  stars.push(`<span class="detail-stars-label">(${importance}/5 Importanza)</span>`);
  container.innerHTML = stars.join('');
}

function renderNotes(notes, query) {
  const list = document.getElementById('lesson-notes-list');
  if (!list) return;

  const normalizedQuery = query.trim().toLowerCase();
  const filtered = notes.filter(note => note.toLowerCase().includes(normalizedQuery));

  if (filtered.length === 0) {
    list.innerHTML = '<p>Nessuna nota trovata per il filtro attivo.</p>';
    return;
  }

  list.innerHTML = `
    <ul class="prose-list">
      ${filtered.map(note => `<li>${escapeHtml(note)}</li>`).join('')}
    </ul>
  `;
}

function renderTags(tags) {
  const container = document.getElementById('lesson-tags');
  if (!container) return;

  if (!tags.length) {
    container.innerHTML = '<span class="tag-item js">#nessun-tag</span>';
    return;
  }

  container.innerHTML = tags
    .map((tag, index) => {
      const palette = ['react', 'backend', 'api', 'hooks', 'js'];
      const cssClass = palette[index % palette.length];
      return `<span class="tag-item ${cssClass}">#${escapeHtml(tag)}</span>`;
    })
    .join('');
}

function showNotFoundState() {
  const mainCards = document.querySelectorAll('.col-main .card');
  mainCards.forEach(card => {
    card.style.display = 'none';
  });

  const quickNoteCard = document.getElementById('save-quick-note-btn')?.closest('.card');
  if (quickNoteCard) quickNoteCard.style.display = 'none';

  const empty = document.getElementById('detail-empty');
  if (empty) empty.style.display = 'block';
}

function renderLesson() {
  if (!lesson) {
    showNotFoundState();
    return;
  }

  const title = document.getElementById('lesson-title');
  const category = document.getElementById('lesson-category');
  const breadcrumb = document.getElementById('breadcrumb-current');
  const created = document.getElementById('lesson-created');
  const updated = document.getElementById('lesson-updated');
  const notesCount = document.getElementById('lesson-notes-count');
  const importance = document.getElementById('lesson-importance');
  const favoriteIcon = document.getElementById('favorite-icon');

  if (title) title.textContent = lesson.lessonTitle;
  if (category) category.textContent = lesson.category;
  if (breadcrumb) breadcrumb.textContent = lesson.lessonTitle;
  if (created) created.textContent = 'Creata il ' + formatDate(lesson.createdAt);
  if (updated) updated.textContent = 'Aggiornata il ' + formatDate(lesson.updatedAt);
  if (notesCount) notesCount.textContent = `${lesson.notes.length} note`;
  if (favoriteIcon) favoriteIcon.textContent = lesson.favorite ? 'star' : 'star_outline';

  renderImportance(importance, lesson.importance || 3);
  renderNotes(lesson.notes || [], '');
  renderTags(lesson.tags || []);
}

function persistCurrentLesson() {
  const lessons = loadLessons();
  const next = lessons.map(item => (item.lessonId === lesson.lessonId ? lesson : item));
  saveLessons(next);
}

function addQuickNote() {
  const textarea = document.getElementById('quick-note');
  if (!textarea || !lesson) return;

  const value = textarea.value.trim();
  if (!value) return;

  lesson.notes.push(value);
  lesson.updatedAt = new Date().toISOString();
  persistCurrentLesson();
  textarea.value = '';
  renderLesson();
}

function copySummary() {
  if (!lesson) return;

  const payload = [
    `Lezione: ${lesson.lessonTitle}`,
    `Categoria: ${lesson.category}`,
    `Tag: ${(lesson.tags || []).join(', ') || '-'}`,
    '---',
    ...(lesson.notes || [])
  ].join('\n');

  navigator.clipboard.writeText(payload).then(() => {
    alert('Sintesi copiata negli appunti.');
  });
}

function toggleFavorite() {
  if (!lesson) return;
  lesson.favorite = !lesson.favorite;
  lesson.updatedAt = new Date().toISOString();
  persistCurrentLesson();
  renderLesson();
}

function goToTab(tab) {
  sessionStorage.setItem('study_active_tab', tab);
  return true;
}

window.goToTab = goToTab;

document.addEventListener('DOMContentLoaded', () => {
  const lessonId = getLessonIdFromUrl();
  const lessons = loadLessons();
  lesson = lessons.find(item => item.lessonId === lessonId) || null;

  renderLesson();

  const searchInput = document.getElementById('detail-search');
  if (searchInput) {
    searchInput.addEventListener('input', () => {
      if (!lesson) return;
      renderNotes(lesson.notes || [], searchInput.value || '');
    });
    searchInput.addEventListener('focus', () => {
      searchInput.parentElement?.classList.add('active');
    });
    searchInput.addEventListener('blur', () => {
      searchInput.parentElement?.classList.remove('active');
    });
  }

  document.getElementById('save-quick-note-btn')?.addEventListener('click', addQuickNote);
  document.getElementById('copy-summary-btn')?.addEventListener('click', copySummary);
  document.getElementById('toggle-favorite-btn')?.addEventListener('click', toggleFavorite);
});
