/**
 * Lessons rendering and lesson CRUD operations.
 */
(function initDashboardLessons(globalScope) {
  const { escapeHtml } = globalScope.StudyCommon;
  const { UI_PREFS_KEY, getState, saveLessons, saveUiPrefs, getFilteredLessons, resetState } =
    globalScope.DashboardStorage;

  const SCHEDULE_START = new Date(2026, 5, 30);
  const SCHEDULE_END = new Date(2026, 11, 31);
  const LESSON_WEEK_DAYS = new Set([2, 4, 6]);
  const IT_WEEKDAYS_SHORT = ['Dom', 'Lun', 'Mar', 'Gio', 'Ven', 'Sab', 'Dom'];
  const IT_MONTHS = [
    'Gennaio',
    'Febbraio',
    'Marzo',
    'Aprile',
    'Maggio',
    'Giugno',
    'Luglio',
    'Agosto',
    'Settembre',
    'Ottobre',
    'Novembre',
    'Dicembre',
  ];

  function toIsoDateLocal(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  function createMonthBuckets() {
    const buckets = [];
    for (let month = 5; month <= 11; month += 1) {
      buckets.push({
        key: `2026-${String(month + 1).padStart(2, '0')}`,
        title: IT_MONTHS[month],
        entries: [],
        lessonCount: 0,
      });
    }
    return buckets;
  }

  function getMonthlySchedule(lessonData) {
    const lessonByDate = lessonData.reduce((acc, lesson) => {
      const key = lesson.lessonDate;
      if (!acc[key]) acc[key] = [];
      acc[key].push(lesson);
      return acc;
    }, {});

    const monthBuckets = createMonthBuckets();
    const monthByKey = monthBuckets.reduce((acc, bucket) => {
      acc[bucket.key] = bucket;
      return acc;
    }, {});

    const current = new Date(
      SCHEDULE_START.getFullYear(),
      SCHEDULE_START.getMonth(),
      SCHEDULE_START.getDate()
    );

    while (current <= SCHEDULE_END) {
      if (LESSON_WEEK_DAYS.has(current.getDay())) {
        const isoDate = toIsoDateLocal(current);
        const monthKey = isoDate.slice(0, 7);
        const monthBucket = monthByKey[monthKey];

        if (monthBucket) {
          const weekday = IT_WEEKDAYS_SHORT[current.getDay()];
          const day = String(current.getDate()).padStart(2, '0');
          const realLessons = lessonByDate[isoDate] || [];

          if (realLessons.length > 0) {
            realLessons.forEach((lesson) => {
              monthBucket.entries.push({
                isoDate,
                dateLabel: `${weekday} ${day}`,
                title: lesson.lessonTitle,
                category: lesson.category,
                lessonId: lesson.lessonId,
                planned: false,
              });
              monthBucket.lessonCount += 1;
            });
          }
        }
      }

      current.setDate(current.getDate() + 1);
    }

    return monthBuckets;
  }

  function renderLessons() {
    const list = document.getElementById('lessons-list');
    const emptyState = document.getElementById('lessons-empty-state');
    if (!list || !emptyState) return;

    const filteredLessons = getFilteredLessons();
    const months = getMonthlySchedule(filteredLessons);

    emptyState.style.display = 'none';

    list.innerHTML = months
      .map(
        (month) => `
      <article class="card month-card" data-month="${month.key}">
        <div class="month-card-header">
          <h3 class="month-title">${escapeHtml(month.title)}</h3>
          <span class="month-counter">${month.lessonCount} lezioni inserite</span>
        </div>
        <ul class="month-lesson-list">
          ${
            month.entries.length === 0
              ? '<li class="month-lesson-item"><div class="month-lesson-main"><div class="month-lesson-copy"><p class="month-lesson-title">Nessuna lezione salvata</p></div></div></li>'
              : month.entries
                  .map((entry) => {
                    const actionHtml = entry.lessonId
                      ? `
                  <div class="month-lesson-inline-actions" aria-label="Azioni lezione">
                    <a class="month-icon-action" href="dettaglio.html?lessonId=${encodeURIComponent(entry.lessonId)}" title="Apri lezione" aria-label="Apri lezione">
                      <span class="material-symbols-outlined">open_in_new</span>
                    </a>
                    <button class="month-icon-action" type="button" onclick="editLesson('${entry.lessonId}')" title="Modifica lezione" aria-label="Modifica lezione">
                      <span class="material-symbols-outlined">edit</span>
                    </button>
                    <button class="month-icon-action danger" type="button" onclick="deleteLesson('${entry.lessonId}')" title="Elimina lezione" aria-label="Elimina lezione">
                      <span class="material-symbols-outlined">delete</span>
                    </button>
                  </div>
                `
                      : '';

                    return `
                <li class="month-lesson-item ${entry.planned ? 'planned' : 'saved'}">
                  <div class="month-lesson-main">
                    <span class="month-lesson-date">${escapeHtml(entry.dateLabel)}</span>
                    <div class="month-lesson-copy">
                      <div class="month-lesson-head">
                        <p class="month-lesson-title">${escapeHtml(entry.title)}</p>
                        ${actionHtml}
                      </div>
                    </div>
                  </div>
                </li>
              `;
                  })
                  .join('')
          }
        </ul>
      </article>
    `
      )
      .join('');
  }

  function editLesson(lessonId) {
    const state = getState();
    const target = state.lessons.find((lesson) => lesson.lessonId === lessonId);
    if (!target) return;

    const nextTitle = prompt('Nuovo titolo lezione:', target.lessonTitle);
    if (!nextTitle || !nextTitle.trim()) return;

    const nextCategory = prompt('Nuova categoria:', target.category);
    if (!nextCategory || !nextCategory.trim()) return;

    const nextNotes = prompt('Appunti principali (una riga):', target.notes.join(' | '));
    if (!nextNotes || !nextNotes.trim()) return;

    state.lessons = state.lessons.map((lesson) =>
      lesson.lessonId === lessonId
        ? {
            ...lesson,
            lessonTitle: nextTitle.trim(),
            category: nextCategory.trim(),
            notes: nextNotes
              .split('|')
              .map((n) => n.trim())
              .filter(Boolean),
            updatedAt: new Date().toISOString(),
          }
        : lesson
    );

    saveLessons();
    globalScope.DashboardShared.renderSharedSections();
    renderLessons();
  }

  function deleteLesson(lessonId) {
    const state = getState();
    const target = state.lessons.find((lesson) => lesson.lessonId === lessonId);
    if (!target) return;

    const confirmed = confirm(`Eliminare la lezione "${target.lessonTitle}"?`);
    if (!confirmed) return;

    state.lessons = state.lessons.filter((lesson) => lesson.lessonId !== lessonId);

    saveLessons();
    saveUiPrefs();
    globalScope.DashboardShared.renderSharedSections();
    renderLessons();
  }

  function resetLocalData() {
    const confirmed = confirm(
      'Vuoi eliminare tutte le lezioni e i dati condivisi salvati in locale?'
    );
    if (!confirmed) return;

    localStorage.removeItem(globalScope.StudyCommon.STORAGE_KEY);
    localStorage.removeItem(globalScope.StudyCommon.SHARED_KEY);
    localStorage.removeItem(UI_PREFS_KEY);
    sessionStorage.removeItem('study_active_tab');

    resetState();

    globalScope.DashboardShared.renderSharedSections();
    renderLessons();
    syncSortUi();
    globalScope.DashboardNav.togglePanel(false);
  }

  function getFormValues() {
    const lessonDate = document.getElementById('lesson-date')?.value || '';
    const title = document.getElementById('lesson-title')?.value.trim() || '';

    return {
      lessonDate,
      title,
    };
  }

  function clearForm() {
    const ids = ['lesson-date', 'lesson-title'];
    ids.forEach((id) => {
      const input = document.getElementById(id);
      if (input) input.value = '';
    });
  }

  function addLesson() {
    const state = getState();
    const values = getFormValues();
    if (!values.lessonDate || !values.title) {
      alert('Inserisci almeno data lezione e titolo.');
      return;
    }

    const now = new Date().toISOString();
    const lesson = {
      lessonId: crypto.randomUUID(),
      lessonDate: values.lessonDate,
      lessonTitle: values.title,
      category: '',
      slideLink: '',
      slideFileName: '',
      slideFileDataUrl: '',
      transcriptionText: '',
      questionsAnswers: [],
      glossary: [],
      exercises: [],
      deepLinks: [],
      tags: [],
      importance: 3,
      notes: [],
      isCompleted: false,
      completedAt: '',
      createdAt: now,
      updatedAt: now,
    };

    state.lessons.unshift(lesson);
    saveLessons();
    globalScope.DashboardShared.renderSharedSections();
    renderLessons();
    clearForm();
    globalScope.DashboardNav.togglePanel(false);

    window.location.href = `dettaglio.html?lessonId=${encodeURIComponent(lesson.lessonId)}`;
  }

  function setupSortButtons() {
    const state = getState();
    const sortButtons = document.querySelectorAll('.toggle-group .toggle-btn');
    sortButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        sortButtons.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        state.currentSort = btn.dataset.sort || 'recent';
        saveUiPrefs();
        renderLessons();
      });
    });
  }

  function syncSortUi() {
    const state = getState();
    const sortButtons = document.querySelectorAll('.toggle-group .toggle-btn');
    sortButtons.forEach((btn) => {
      const isActive = (btn.dataset.sort || 'recent') === state.currentSort;
      btn.classList.toggle('active', isActive);
    });
  }

  globalScope.DashboardLessons = {
    getMonthlySchedule,
    renderLessons,
    editLesson,
    deleteLesson,
    resetLocalData,
    addLesson,
    setupSortButtons,
    syncSortUi,
  };

  globalScope.editLesson = editLesson;
  globalScope.deleteLesson = deleteLesson;
  globalScope.resetLocalData = resetLocalData;
})(window);
