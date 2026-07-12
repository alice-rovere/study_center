/**
 * Dashboard state, persistence and normalization helpers.
 */
(function initDashboardStorage(globalScope) {
  const { UI_PREFS_KEY, STORAGE_KEY, SHARED_KEY, createId, saveBackupSnapshot } =
    globalScope.StudyCommon;

  const state = {
    lessons: [],
    sharedKnowledge: { glossary: [], qa: [], exercises: [] },
    currentSort: 'recent',
  };

  function getState() {
    return state;
  }

  function isEmptyValue(value) {
    return !String(value || '').trim();
  }

  function entryStatus(isComplete) {
    return isComplete ? 'completo' : 'da-completare';
  }

  function isPendingStatus(status) {
    const normalized = String(status || '')
      .trim()
      .toLowerCase();
    return normalized === 'da-completare' || normalized === 'da-ricercare';
  }

  function mergeUniqueById(entries) {
    const result = [];
    const seen = new Set();

    entries.forEach((item) => {
      if (!item) return;
      const key = String(item.id || '').trim();

      if (key) {
        if (seen.has(key)) return;
        seen.add(key);
      }

      result.push(item);
    });

    return result;
  }

  function normalizeShared(raw) {
    const data = raw && typeof raw === 'object' ? raw : {};
    return {
      glossary: Array.isArray(data.glossary) ? data.glossary : [],
      qa: Array.isArray(data.qa) ? data.qa : [],
      exercises: Array.isArray(data.exercises) ? data.exercises : [],
    };
  }

  function normalizeGlossaryEntry(raw, source = 'Manuale', sourceLessonId = '') {
    const term = String(raw?.term || '').trim();
    const definition = String(raw?.definition || '').trim();
    const isComplete = !isEmptyValue(term) && !isEmptyValue(definition);
    return {
      id: raw?.id || createId(),
      term,
      definition,
      source,
      sourceLessonId: raw?.sourceLessonId || sourceLessonId || '',
      sourceLessonTitle: raw?.sourceLessonTitle || '',
      status: isPendingStatus(raw?.status) ? 'da-completare' : entryStatus(isComplete),
      updatedAt: raw?.updatedAt || new Date().toISOString(),
    };
  }

  function normalizeQaEntry(raw, source = 'Manuale', sourceLessonId = '') {
    const question = String(raw?.question || '').trim();
    const answer = String(raw?.answer || '').trim();
    const isComplete = !isEmptyValue(question) && !isEmptyValue(answer);
    return {
      id: raw?.id || createId(),
      question,
      answer,
      source,
      sourceLessonId: raw?.sourceLessonId || sourceLessonId || '',
      sourceLessonTitle: raw?.sourceLessonTitle || '',
      status: isPendingStatus(raw?.status) ? 'da-completare' : entryStatus(isComplete),
      updatedAt: raw?.updatedAt || new Date().toISOString(),
    };
  }

  function normalizeExerciseEntry(raw, source = 'Manuale', sourceLessonId = '') {
    const delivery = String(raw?.delivery || '').trim();
    const githubLink = String(raw?.githubLink || '').trim();
    return {
      id: raw?.id || createId(),
      delivery,
      githubLink,
      source,
      sourceLessonId: raw?.sourceLessonId || sourceLessonId || '',
      sourceLessonTitle: raw?.sourceLessonTitle || '',
      status: raw?.status || entryStatus(!isEmptyValue(delivery) && !isEmptyValue(githubLink)),
      updatedAt: raw?.updatedAt || new Date().toISOString(),
    };
  }

  function normalizeLesson(raw) {
    const isCompleted = Boolean(raw?.isCompleted);
    const lessonId = raw?.lessonId || crypto.randomUUID();
    return {
      lessonId,
      lessonDate: raw.lessonDate || '',
      lessonTitle: raw.lessonTitle || 'Lezione senza titolo',
      slideLink: raw.slideLink || '',
      slideFileName: raw.slideFileName || '',
      slideFileDataUrl: raw.slideFileDataUrl || '',
      transcriptionText: raw.transcriptionText || '',
      questionsAnswers: Array.isArray(raw.questionsAnswers)
        ? raw.questionsAnswers.map((item) => normalizeQaEntry(item, 'Lezione', lessonId))
        : [],
      glossary: Array.isArray(raw.glossary)
        ? raw.glossary.map((item) => normalizeGlossaryEntry(item, 'Lezione', lessonId))
        : [],
      exercises: Array.isArray(raw.exercises)
        ? raw.exercises.map((item) => normalizeExerciseEntry(item, 'Lezione', lessonId))
        : [],
      deepLinks: Array.isArray(raw.deepLinks) ? raw.deepLinks : [],
      tags: Array.isArray(raw.tags) ? raw.tags : [],
      importance: Number(raw.importance) || 3,
      notes: Array.isArray(raw.notes) ? raw.notes : [],
      isCompleted,
      completedAt: isCompleted
        ? String(raw?.completedAt || raw?.updatedAt || new Date().toISOString())
        : '',
      createdAt: raw.createdAt || new Date().toISOString(),
      updatedAt: raw.updatedAt || new Date().toISOString(),
    };
  }

  function loadLessons() {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      state.lessons = [];
      return;
    }

    try {
      const parsed = JSON.parse(raw);
      state.lessons = Array.isArray(parsed) ? parsed.map(normalizeLesson) : [];
    } catch (error) {
      state.lessons = [];
    }
  }

  function saveLessons() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.lessons));
    saveBackupSnapshot({
      lessons: state.lessons,
      sharedKnowledge: state.sharedKnowledge,
      uiPrefs: { sort: state.currentSort },
    });
  }

  function loadSharedKnowledge() {
    const raw = localStorage.getItem(SHARED_KEY);
    if (!raw) {
      state.sharedKnowledge = { glossary: [], qa: [], exercises: [] };
      saveSharedKnowledge();
      return;
    }

    try {
      state.sharedKnowledge = normalizeShared(JSON.parse(raw));
    } catch (error) {
      state.sharedKnowledge = { glossary: [], qa: [], exercises: [] };
      saveSharedKnowledge();
    }
  }

  function saveSharedKnowledge() {
    localStorage.setItem(SHARED_KEY, JSON.stringify(state.sharedKnowledge));
    saveBackupSnapshot({
      lessons: state.lessons,
      sharedKnowledge: state.sharedKnowledge,
      uiPrefs: { sort: state.currentSort },
    });
  }

  function loadUiPrefs() {
    const raw = localStorage.getItem(UI_PREFS_KEY);
    if (!raw) return;

    try {
      const prefs = JSON.parse(raw);
      if (prefs.sort) state.currentSort = prefs.sort;
    } catch (error) {
      state.currentSort = 'recent';
    }
  }

  function saveUiPrefs() {
    localStorage.setItem(
      UI_PREFS_KEY,
      JSON.stringify({
        sort: state.currentSort,
      })
    );
    saveBackupSnapshot({
      lessons: state.lessons,
      sharedKnowledge: state.sharedKnowledge,
      uiPrefs: { sort: state.currentSort },
    });
  }

  function getFilteredLessons() {
    const filtered = [...state.lessons];

    if (state.currentSort === 'title') {
      filtered.sort((a, b) => a.lessonTitle.localeCompare(b.lessonTitle, 'it'));
    } else {
      filtered.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
    }

    return filtered;
  }

  function resetState() {
    state.lessons = [];
    state.sharedKnowledge = { glossary: [], qa: [], exercises: [] };
    state.currentSort = 'recent';
  }

  globalScope.DashboardStorage = {
    UI_PREFS_KEY,
    getState,
    isEmptyValue,
    entryStatus,
    isPendingStatus,
    mergeUniqueById,
    normalizeGlossaryEntry,
    normalizeQaEntry,
    normalizeExerciseEntry,
    normalizeLesson,
    loadLessons,
    saveLessons,
    loadSharedKnowledge,
    saveSharedKnowledge,
    loadUiPrefs,
    saveUiPrefs,
    getFilteredLessons,
    resetState,
  };
})(window);
