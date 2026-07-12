/**
 * Dashboard startup wiring.
 */
(function initDashboardBootstrap(globalScope) {
  document.addEventListener('DOMContentLoaded', () => {
    globalScope.StudyCommon.restoreFromBackupIfNeeded();

    globalScope.DashboardStorage.loadLessons();
    globalScope.DashboardStorage.loadSharedKnowledge();
    globalScope.DashboardStorage.loadUiPrefs();

    globalScope.DashboardLessons.setupSortButtons();
    globalScope.DashboardShared.setupSharedForms();
    globalScope.DashboardShortcuts.setupShortcuts();

    document.getElementById('save-lesson-btn')?.addEventListener('click', () => {
      globalScope.DashboardLessons.submitLessonForm();
    });

    document.getElementById('reset-data-btn')?.addEventListener('click', () => {
      globalScope.DashboardLessons.resetLocalData();
    });

    document.getElementById('export-backup-btn')?.addEventListener('click', () => {
      globalScope.DashboardLessons.exportDataBackup();
    });

    document.getElementById('import-backup-btn')?.addEventListener('click', () => {
      globalScope.DashboardLessons.requestImportBackup();
    });

    document.getElementById('import-backup-input')?.addEventListener('change', (event) => {
      globalScope.DashboardLessons.importDataBackup(event);
    });

    const activeTab = sessionStorage.getItem('study_active_tab') || 'Notes';
    globalScope.DashboardNav.switchTab(activeTab);
    sessionStorage.removeItem('study_active_tab');

    globalScope.DashboardLessons.syncSortUi();
    globalScope.DashboardShared.renderSharedSections();
    globalScope.DashboardShortcuts.renderShortcuts();
    globalScope.DashboardLessons.renderLessons();
  });
})(window);
