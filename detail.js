/**
 * ScholarHub Lesson Detail Page Operations
 */

document.addEventListener('DOMContentLoaded', () => {
  // Status Toggle (Presenza Live / Assente)
  const statusPresentBtn = document.getElementById('status-present');
  const statusAbsentBtn = document.getElementById('status-absent');

  if (statusPresentBtn && statusAbsentBtn) {
    statusPresentBtn.addEventListener('click', () => {
      statusPresentBtn.classList.add('active');
      statusAbsentBtn.classList.remove('active');
    });

    statusAbsentBtn.addEventListener('click', () => {
      statusAbsentBtn.classList.add('active');
      statusPresentBtn.classList.remove('active');
    });
  }

  // Dynamic Question Addition
  const addQuestionBtn = document.getElementById('add-question-btn');
  const questionsList = document.getElementById('questions-list');

  if (addQuestionBtn && questionsList) {
    addQuestionBtn.addEventListener('click', () => {
      const newQuestion = prompt('Inserisci la nuova domanda da approfondire:');
      if (newQuestion && newQuestion.trim() !== '') {
        const questionItem = document.createElement('div');
        questionItem.className = 'question-item';
        
        questionItem.innerHTML = `
          <span class="material-symbols-outlined question-icon">help</span>
          <p class="question-text">${escapeHtml(newQuestion.trim())}</p>
        `;
        
        questionsList.appendChild(questionItem);
        // Simple animation
        questionItem.style.opacity = '0';
        questionItem.style.transform = 'translateY(10px)';
        questionItem.style.transition = 'all 0.3s ease';
        setTimeout(() => {
          questionItem.style.opacity = '1';
          questionItem.style.transform = 'translateY(0)';
        }, 50);
      }
    });
  }

  // Search input highlight animation
  const searchInput = document.querySelector('.search-input');
  if (searchInput) {
    searchInput.addEventListener('focus', () => {
      searchInput.parentElement.classList.add('active');
    });
    searchInput.addEventListener('blur', () => {
      searchInput.parentElement.classList.remove('active');
    });
  }

  // Floating Action Button interaction (Aggiungi Nota Rapida)
  const fabBtn = document.querySelector('.fab-btn');
  if (fabBtn) {
    fabBtn.addEventListener('click', () => {
      const note = prompt('Scrivi una nota rapida per questa lezione:');
      if (note && note.trim() !== '') {
        alert('Nota salvata con successo:\n' + note.trim());
      }
    });
  }

  // Escaping utility to avoid XSS injections
  function escapeHtml(str) {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }
});
