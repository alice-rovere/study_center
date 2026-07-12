/**
 * Dashboard startup wiring.
 */
(function initDashboardBootstrap(globalScope) {
  document.addEventListener('DOMContentLoaded', () => {
    globalScope.DashboardStorage.loadLessons();
    globalScope.DashboardStorage.loadSharedKnowledge();
    globalScope.DashboardStorage.loadUiPrefs();

    globalScope.DashboardLessons.setupSortButtons();
    globalScope.DashboardShared.setupSharedForms();

    document.getElementById('save-lesson-btn')?.addEventListener('click', () => {
      globalScope.DashboardLessons.addLesson();
    });

    document.getElementById('reset-data-btn')?.addEventListener('click', () => {
      globalScope.DashboardLessons.resetLocalData();
    });

    const activeTab = sessionStorage.getItem('study_active_tab') || 'Notes';
    globalScope.DashboardNav.switchTab(activeTab);
    sessionStorage.removeItem('study_active_tab');

    globalScope.DashboardLessons.syncSortUi();
    globalScope.DashboardShared.renderSharedSections();
    globalScope.DashboardLessons.renderLessons();
  });
})(window);
