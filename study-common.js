/**
 * Shared helpers for StudyNotes pages.
 */
(function attachStudyCommon(globalScope) {
  const STORAGE_KEY = 'study_lessons_v1';
  const SHARED_KEY = 'study_shared_knowledge_v1';
  const UI_PREFS_KEY = 'study_ui_prefs_v1';
  const BACKUP_KEY = 'study_notes_backup_v1';

  function normalizeSharedKnowledge(raw) {
    const data = raw && typeof raw === 'object' ? raw : {};
    return {
      glossary: Array.isArray(data.glossary) ? data.glossary : [],
      qa: Array.isArray(data.qa) ? data.qa : [],
      exercises: Array.isArray(data.exercises) ? data.exercises : [],
    };
  }

  function loadBackupSnapshot() {
    const raw = localStorage.getItem(BACKUP_KEY);
    if (!raw) return null;

    try {
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return null;

      return {
        lessons: Array.isArray(parsed.lessons) ? parsed.lessons : [],
        sharedKnowledge: normalizeSharedKnowledge(parsed.sharedKnowledge),
        uiPrefs: {
          sort: parsed?.uiPrefs?.sort === 'title' ? 'title' : 'recent',
        },
        updatedAt: String(parsed.updatedAt || ''),
      };
    } catch (error) {
      return null;
    }
  }

  function saveBackupSnapshot(partial = {}) {
    const current = loadBackupSnapshot() || {
      lessons: [],
      sharedKnowledge: normalizeSharedKnowledge(),
      uiPrefs: { sort: 'recent' },
    };

    const nextLessons = Array.isArray(partial.lessons) ? partial.lessons : current.lessons;
    const nextSharedKnowledge =
      partial.sharedKnowledge && typeof partial.sharedKnowledge === 'object'
        ? normalizeSharedKnowledge(partial.sharedKnowledge)
        : current.sharedKnowledge;
    const nextUiPrefs = {
      sort:
        partial?.uiPrefs?.sort === 'title'
          ? 'title'
          : partial?.uiPrefs?.sort === 'recent'
            ? 'recent'
            : current?.uiPrefs?.sort === 'title'
              ? 'title'
              : 'recent',
    };

    localStorage.setItem(
      BACKUP_KEY,
      JSON.stringify({
        lessons: nextLessons,
        sharedKnowledge: nextSharedKnowledge,
        uiPrefs: nextUiPrefs,
        updatedAt: new Date().toISOString(),
      })
    );
  }

  function restoreFromBackupIfNeeded() {
    const backup = loadBackupSnapshot();
    if (!backup) return false;

    let hasRestored = false;

    if (!localStorage.getItem(STORAGE_KEY) && Array.isArray(backup.lessons)) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(backup.lessons));
      hasRestored = true;
    }

    if (!localStorage.getItem(SHARED_KEY)) {
      localStorage.setItem(SHARED_KEY, JSON.stringify(backup.sharedKnowledge));
      hasRestored = true;
    }

    if (!localStorage.getItem(UI_PREFS_KEY) && backup.uiPrefs) {
      localStorage.setItem(UI_PREFS_KEY, JSON.stringify(backup.uiPrefs));
      hasRestored = true;
    }

    return hasRestored;
  }

  function createId() {
    return crypto.randomUUID();
  }

  function formatLessonDate(dateIso) {
    if (!dateIso) return 'Data non impostata';
    const date = new Date(dateIso);
    return Number.isNaN(date.getTime())
      ? 'Data non impostata'
      : date.toLocaleDateString('it-IT', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/\"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function renderFormattedText(value, options = {}) {
    const preserveLineBreaks = options.preserveLineBreaks !== false;
    let safe = escapeHtml(value);

    safe = safe
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/==(.+?)==/g, '<mark>$1</mark>');

    if (preserveLineBreaks) {
      safe = safe.replace(/\r\n|\r|\n/g, '<br>');
    }

    return safe;
  }

  globalScope.StudyCommon = {
    STORAGE_KEY,
    SHARED_KEY,
    UI_PREFS_KEY,
    BACKUP_KEY,
    createId,
    formatLessonDate,
    escapeHtml,
    renderFormattedText,
    loadBackupSnapshot,
    saveBackupSnapshot,
    restoreFromBackupIfNeeded,
  };
})(window);
