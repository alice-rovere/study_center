/**
 * Shared helpers for StudyNotes pages.
 */
(function attachStudyCommon(globalScope) {
  const STORAGE_KEY = 'study_lessons_v1';
  const SHARED_KEY = 'study_shared_knowledge_v1';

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

  globalScope.StudyCommon = {
    STORAGE_KEY,
    SHARED_KEY,
    createId,
    formatLessonDate,
    escapeHtml
  };
})(window);
