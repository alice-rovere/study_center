/**
 * ScholarHub Dashboard Operations
 */

// Toggle Slide-out Panel
function togglePanel(open) {
  const panel = document.getElementById('add-lesson-panel');
  const backdrop = document.getElementById('backdrop');
  if (open) {
    panel.classList.add('open');
    backdrop.classList.add('open');
  } else {
    panel.classList.remove('open');
    backdrop.classList.remove('open');
  }
}

// Switch Tabs
function switchTab(tabName) {
  // Hide all sections
  const sections = ['Calendar', 'Resources', 'Links', 'Settings'];
  sections.forEach(sec => {
    const secEl = document.getElementById('section-' + sec);
    if (secEl) secEl.classList.add('hidden');
  });

  // Show target section
  const targetSec = document.getElementById('section-' + tabName);
  if (targetSec) targetSec.classList.remove('hidden');

  // Update navigation styles
  sections.forEach(sec => {
    const navEl = document.getElementById('nav-' + sec);
    if (navEl) navEl.classList.remove('active');
  });

  const activeNav = document.getElementById('nav-' + tabName);
  if (activeNav) activeNav.classList.add('active');

  // Reset scroll
  const canvas = document.getElementById('content-canvas');
  if (canvas) canvas.scrollTop = 0;
}

// Star Rating Interaction
document.querySelectorAll('.star-rating .star').forEach(star => {
  star.addEventListener('click', () => {
    const index = parseInt(star.getAttribute('data-index'));
    const parent = star.parentElement;
    const stars = parent.querySelectorAll('.star');
    const ratingText = parent.querySelector('.rating-text');

    stars.forEach(s => {
      const sIndex = parseInt(s.getAttribute('data-index'));
      if (sIndex <= index) {
        s.classList.add('active');
        s.style.fontVariationSettings = "'FILL' 1";
      } else {
        s.classList.remove('active');
        s.style.fontVariationSettings = "'FILL' 0";
      }
    });

    if (ratingText) {
      ratingText.textContent = `${index}/5 Comprensione`;
    }
  });
});

// Search input animations
const searchInputs = document.querySelectorAll('.search-input');
searchInputs.forEach(input => {
  input.addEventListener('focus', () => {
    input.parentElement.classList.add('active');
  });
  input.addEventListener('blur', () => {
    input.parentElement.classList.remove('active');
  });
});

// Initialize with Calendar active
document.addEventListener('DOMContentLoaded', () => {
  switchTab('Calendar');
});
