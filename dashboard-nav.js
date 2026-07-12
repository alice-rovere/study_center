/**
 * Dashboard navigation and panel interactions.
 */
(function initDashboardNav(globalScope) {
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
    const sections = ['Notes', 'Glossary', 'QA', 'Exercises', 'Links', 'Shortcuts'];

    sections.forEach((sec) => {
      const secEl = document.getElementById('section-' + sec);
      if (secEl) secEl.classList.add('hidden');
    });

    const targetSec = document.getElementById('section-' + tabName);
    if (targetSec) targetSec.classList.remove('hidden');

    sections.forEach((sec) => {
      const navEl = document.getElementById('nav-' + sec);
      if (navEl) navEl.classList.remove('active');
    });

    const activeNav = document.getElementById('nav-' + tabName);
    if (activeNav) activeNav.classList.add('active');

    const canvas = document.getElementById('content-canvas');
    if (canvas) {
      canvas.scrollTop = 0;
      canvas.classList.toggle('no-page-scroll', tabName === 'Notes');
    }
  }

  globalScope.DashboardNav = {
    togglePanel,
    switchTab,
  };

  globalScope.togglePanel = togglePanel;
  globalScope.switchTab = switchTab;
})(window);
