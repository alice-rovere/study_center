/**
 * Lessons rendering and lesson CRUD operations.
 */
(function initDashboardLessons(globalScope) {
  const { escapeHtml } = globalScope.StudyCommon;
  const {
    UI_PREFS_KEY,
    getState,
    saveLessons,
    saveSharedKnowledge,
    saveUiPrefs,
    getFilteredLessons,
    resetState,
  } = globalScope.DashboardStorage;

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
  let editingLessonId = null;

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

  function setPanelMode(isEditing) {
    const panelTitle = document.getElementById('lesson-panel-title');
    const saveButton = document.getElementById('save-lesson-btn');
    if (panelTitle) panelTitle.textContent = isEditing ? 'Modifica Lezione' : 'Aggiungi Lezione';
    if (saveButton) saveButton.textContent = isEditing ? 'Salva Modifiche' : 'Salva Lezione';
  }

  function openLessonPanel() {
    editingLessonId = null;
    clearForm();
    setPanelMode(false);
    globalScope.DashboardNav.togglePanel(true);
  }

  function closeLessonPanel() {
    editingLessonId = null;
    clearForm();
    setPanelMode(false);
    globalScope.DashboardNav.togglePanel(false);
  }

  function editLesson(lessonId) {
    const state = getState();
    const target = state.lessons.find((lesson) => lesson.lessonId === lessonId);
    if (!target) return;

    editingLessonId = lessonId;

    const dateInput = document.getElementById('lesson-date');
    const titleInput = document.getElementById('lesson-title');
    if (dateInput) dateInput.value = target.lessonDate || '';
    if (titleInput) titleInput.value = target.lessonTitle || '';

    setPanelMode(true);
    globalScope.DashboardNav.togglePanel(true);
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
    localStorage.removeItem(globalScope.StudyCommon.BACKUP_KEY);
    localStorage.removeItem('study_shortcuts_v1');
    localStorage.removeItem(UI_PREFS_KEY);
    sessionStorage.removeItem('study_active_tab');

    resetState();

    globalScope.DashboardShared.renderSharedSections();
    globalScope.DashboardShortcuts?.renderShortcuts();
    renderLessons();
    syncSortUi();
    globalScope.DashboardNav.togglePanel(false);
  }

  function exportDataBackup() {
    const state = getState();
    const payload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      source: 'StudyNotes',
      lessons: state.lessons,
      sharedKnowledge: state.sharedKnowledge,
      uiPrefs: { sort: state.currentSort },
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    const date = new Date().toISOString().slice(0, 10);
    anchor.href = url;
    anchor.download = `study-notes-backup-${date}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  }

  function requestImportBackup() {
    const fileInput = document.getElementById('import-backup-input');
    if (!fileInput) return;
    fileInput.value = '';
    fileInput.click();
  }

  async function importDataBackup(event) {
    const file = event?.target?.files?.[0];
    if (!file) return;

    let parsed;
    try {
      const raw = await file.text();
      parsed = JSON.parse(raw);
    } catch (error) {
      alert('Backup non valido: impossibile leggere il file JSON.');
      return;
    }

    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.lessons)) {
      alert('Backup non valido: struttura dati non riconosciuta.');
      return;
    }

    const state = getState();
    const sharedRaw =
      parsed.sharedKnowledge && typeof parsed.sharedKnowledge === 'object'
        ? parsed.sharedKnowledge
        : {};

    state.lessons = parsed.lessons.map((item) =>
      globalScope.DashboardStorage.normalizeLesson(item)
    );
    state.sharedKnowledge = {
      glossary: Array.isArray(sharedRaw.glossary) ? sharedRaw.glossary : [],
      qa: Array.isArray(sharedRaw.qa) ? sharedRaw.qa : [],
      exercises: Array.isArray(sharedRaw.exercises) ? sharedRaw.exercises : [],
    };
    state.currentSort = parsed?.uiPrefs?.sort === 'title' ? 'title' : 'recent';

    saveLessons();
    saveSharedKnowledge();
    saveUiPrefs();

    globalScope.DashboardShared.renderSharedSections();
    renderLessons();
    syncSortUi();
    alert('Backup importato con successo.');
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

  function addLesson(values) {
    const state = getState();
    const now = new Date().toISOString();
    const lesson = {
      lessonId: crypto.randomUUID(),
      lessonDate: values.lessonDate,
      lessonTitle: values.title,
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
    closeLessonPanel();

    window.location.href = `dettaglio.html?lessonId=${encodeURIComponent(lesson.lessonId)}`;
  }

  function updateLesson(lessonId, values) {
    const state = getState();
    const target = state.lessons.find((lesson) => lesson.lessonId === lessonId);
    if (!target) return;

    state.lessons = state.lessons.map((lesson) =>
      lesson.lessonId === lessonId
        ? {
            ...lesson,
            lessonDate: values.lessonDate,
            lessonTitle: values.title,
            updatedAt: new Date().toISOString(),
          }
        : lesson
    );

    saveLessons();
    globalScope.DashboardShared.renderSharedSections();
    renderLessons();
    closeLessonPanel();
  }

  function submitLessonForm() {
    const values = getFormValues();
    if (!values.lessonDate || !values.title) {
      alert('Inserisci almeno data lezione e titolo.');
      return;
    }

    if (editingLessonId) {
      updateLesson(editingLessonId, values);
      return;
    }

    addLesson(values);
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
    submitLessonForm,
    setupSortButtons,
    syncSortUi,
    openLessonPanel,
    closeLessonPanel,
    exportDataBackup,
    requestImportBackup,
    importDataBackup,
  };

  globalScope.editLesson = editLesson;
  globalScope.deleteLesson = deleteLesson;
  globalScope.resetLocalData = resetLocalData;
  globalScope.openLessonPanel = openLessonPanel;
  globalScope.closeLessonPanel = closeLessonPanel;
  globalScope.exportDataBackup = exportDataBackup;
  globalScope.requestImportBackup = requestImportBackup;
  globalScope.importDataBackup = importDataBackup;
})(window);
