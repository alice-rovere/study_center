/**
 * StudyNotes Lesson Detail Operations
 */

const STORAGE_KEY = 'study_lessons_v1';
const SHARED_KEY = 'study_shared_knowledge_v1';
let lesson = null;

function getLessonIdFromUrl() {
  const params = new URLSearchParams(window.location.search);
  return params.get('lessonId');
}

function loadLessons() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return [];

  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    return [];
  }
}

function saveLessons(lessons) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(lessons));
}

function loadSharedKnowledge() {
  const raw = localStorage.getItem(SHARED_KEY);
  if (!raw) {
    return { glossary: [], qa: [], exercises: [] };
  }

  try {
    const parsed = JSON.parse(raw);
    return {
      glossary: Array.isArray(parsed.glossary) ? parsed.glossary : [],
      qa: Array.isArray(parsed.qa) ? parsed.qa : [],
      exercises: Array.isArray(parsed.exercises) ? parsed.exercises : []
    };
  } catch (error) {
    return { glossary: [], qa: [], exercises: [] };
  }
}

function saveSharedKnowledge(shared) {
  localStorage.setItem(SHARED_KEY, JSON.stringify(shared));
}

function formatDate(dateIso) {
  const date = new Date(dateIso);
  return date.toLocaleString('it-IT', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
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
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function renderImportance(container, importance) {
  if (!container) return;

  const stars = [];
  for (let i = 1; i <= 5; i += 1) {
    if (i <= importance) {
      stars.push('<span class="material-symbols-outlined fill">star</span>');
    } else {
      stars.push('<span class="material-symbols-outlined">star</span>');
    }
  }

  stars.push(`<span class="detail-stars-label">(${importance}/5 Importanza)</span>`);
  container.innerHTML = stars.join('');
}

function renderNotes(notes, query) {
  const list = document.getElementById('lesson-notes-list');
  if (!list) return;

  const normalizedQuery = query.trim().toLowerCase();
  if (!notes.length) {
    list.innerHTML = '<p>Nessun appunto inserito per questa lezione.</p>';
    return;
  }

  const filtered = notes.filter(note => note.toLowerCase().includes(normalizedQuery));

  if (filtered.length === 0) {
    list.innerHTML = '<p>Nessuna nota trovata per il filtro attivo.</p>';
    return;
  }

  list.innerHTML = `
    <ul class="prose-list">
      ${filtered.map(note => `<li>${escapeHtml(note)}</li>`).join('')}
    </ul>
  `;
}

function renderTags(tags) {
  const container = document.getElementById('lesson-tags');
  if (!container) return;

  if (!tags.length) {
    container.innerHTML = '<span class="tag-item js">#nessun-tag</span>';
    return;
  }

  container.innerHTML = tags
    .map((tag, index) => {
      const palette = ['react', 'backend', 'api', 'hooks', 'js'];
      const cssClass = palette[index % palette.length];
      return `<span class="tag-item ${cssClass}">#${escapeHtml(tag)}</span>`;
    })
    .join('');
}

function renderPairList(containerId, entries, emptyLabel, leftKey, rightKey) {
  const container = document.getElementById(containerId);
  if (!container) return;

  if (!entries.length) {
    container.innerHTML = `<p>${emptyLabel}</p>`;
    return;
  }

  container.innerHTML = `
    <ul class="prose-list">
      ${entries
        .map(item => `<li><strong>${escapeHtml(item[leftKey] || '-')}:</strong> ${escapeHtml(item[rightKey] || '-')}</li>`)
        .join('')}
    </ul>
  `;
}

function renderExercises(exercises) {
  const container = document.getElementById('lesson-exercises-list');
  if (!container) return;

  if (!exercises.length) {
    container.innerHTML = '<p>Nessun esercizio inserito.</p>';
    return;
  }

  container.innerHTML = `
    <ul class="prose-list">
      ${exercises
        .map(ex => {
          const safeDelivery = escapeHtml(ex.delivery || '-');
          const safeLink = escapeHtml(ex.githubLink || '');
          const linkHtml = safeLink
            ? `<a href="${safeLink}" target="_blank" rel="noreferrer noopener">Repo GitHub</a>`
            : 'Nessun link';
          return `<li><strong>Consegna:</strong> ${safeDelivery}<br/><strong>Soluzione:</strong> ${linkHtml}</li>`;
        })
        .join('')}
    </ul>
  `;
}

function renderDeepLinks(links) {
  const container = document.getElementById('lesson-deep-links-list');
  if (!container) return;

  if (!links.length) {
    container.innerHTML = '<p>Nessun link di approfondimento inserito.</p>';
    return;
  }

  container.innerHTML = `
    <ul class="prose-list">
      ${links
        .map(link => {
          const safeLink = escapeHtml(link);
          return `<li><a href="${safeLink}" target="_blank" rel="noreferrer noopener">${safeLink}</a></li>`;
        })
        .join('')}
    </ul>
  `;
}

function showNotFoundState() {
  const mainCards = document.querySelectorAll('.col-main .card');
  mainCards.forEach(card => {
    card.style.display = 'none';
  });

  const quickNoteCard = document.getElementById('save-quick-note-btn')?.closest('.card');
  if (quickNoteCard) quickNoteCard.style.display = 'none';

  const empty = document.getElementById('detail-empty');
  if (empty) empty.style.display = 'block';
}

function renderLesson() {
  if (!lesson) {
    showNotFoundState();
    return;
  }

  const title = document.getElementById('lesson-title');
  const category = document.getElementById('lesson-category');
  const breadcrumb = document.getElementById('breadcrumb-current');
  const lessonDate = document.getElementById('lesson-date');
  const created = document.getElementById('lesson-created');
  const updated = document.getElementById('lesson-updated');
  const notesCount = document.getElementById('lesson-notes-count');
  const importance = document.getElementById('lesson-importance');
  const slideLink = document.getElementById('lesson-slide-link');
  const transcription = document.getElementById('lesson-transcription');

  if (title) title.textContent = lesson.lessonTitle;
  if (category) category.textContent = lesson.category;
  if (breadcrumb) breadcrumb.textContent = lesson.lessonTitle;
  if (lessonDate) lessonDate.textContent = 'Lezione del ' + formatLessonDate(lesson.lessonDate);
  if (created) created.textContent = 'Creata il ' + formatDate(lesson.createdAt);
  if (updated) updated.textContent = 'Aggiornata il ' + formatDate(lesson.updatedAt);
  if (notesCount) notesCount.textContent = `${lesson.notes.length} note`;
  if (slideLink) {
    if (lesson.slideLink) {
      slideLink.href = lesson.slideLink;
      slideLink.textContent = lesson.slideLink;
    } else {
      slideLink.removeAttribute('href');
      slideLink.textContent = 'Nessun link slide';
    }
  }
  if (transcription) {
    transcription.textContent = lesson.transcriptionText || 'Nessuna trascrizione caricata.';
  }

  renderImportance(importance, lesson.importance || 3);
  renderNotes(lesson.notes || [], '');
  renderTags(lesson.tags || []);
  renderPairList(
    'lesson-qa-list',
    lesson.questionsAnswers || [],
    'Nessuna domanda/risposta registrata.',
    'question',
    'answer'
  );
  renderPairList(
    'lesson-glossary-list',
    lesson.glossary || [],
    'Nessun termine glossario inserito.',
    'term',
    'definition'
  );
  renderExercises(lesson.exercises || []);
  renderDeepLinks(lesson.deepLinks || []);
}

function persistCurrentLesson() {
  const lessons = loadLessons();
  const next = lessons.map(item => (item.lessonId === lesson.lessonId ? lesson : item));
  saveLessons(next);
}

function syncSharedFromLesson(type, payload) {
  const shared = loadSharedKnowledge();
  if (type === 'glossary') {
    shared.glossary.unshift({
      id: payload.id || crypto.randomUUID(),
      ...payload,
      source: lesson.lessonTitle || 'Lezione',
      sourceLessonId: lesson.lessonId,
      sourceLessonTitle: lesson.lessonTitle || 'Lezione',
      status: payload.status || (payload.term && payload.definition ? 'completo' : 'da-completare')
    });
  }
  if (type === 'qa') {
    shared.qa.unshift({
      id: payload.id || crypto.randomUUID(),
      ...payload,
      source: lesson.lessonTitle || 'Lezione',
      sourceLessonId: lesson.lessonId,
      sourceLessonTitle: lesson.lessonTitle || 'Lezione',
      status: payload.status || (payload.question && payload.answer ? 'completo' : 'da-completare')
    });
  }
  if (type === 'exercises') {
    shared.exercises.unshift({
      id: payload.id || crypto.randomUUID(),
      ...payload,
      source: lesson.lessonTitle || 'Lezione',
      sourceLessonId: lesson.lessonId,
      sourceLessonTitle: lesson.lessonTitle || 'Lezione',
      status: payload.status || (payload.delivery && payload.githubLink ? 'completo' : 'da-completare')
    });
  }
  saveSharedKnowledge(shared);
}

function addQuickNote() {
  const textarea = document.getElementById('quick-note');
  if (!textarea || !lesson) return;

  const value = textarea.value.trim();
  if (!value) return;

  lesson.notes.push(value);
  lesson.updatedAt = new Date().toISOString();
  persistCurrentLesson();
  textarea.value = '';
  renderLesson();
}

function addQuickQa() {
  if (!lesson) return;
  const questionInput = document.getElementById('quick-qa-question');
  const answerInput = document.getElementById('quick-qa-answer');
  const question = questionInput?.value.trim() || '';
  const answer = answerInput?.value.trim() || '';
  if (!question) return;

  lesson.questionsAnswers = Array.isArray(lesson.questionsAnswers) ? lesson.questionsAnswers : [];
  lesson.questionsAnswers.unshift({ id: crypto.randomUUID(), question, answer, status: question && answer ? 'completo' : 'da-completare' });
  lesson.updatedAt = new Date().toISOString();
  persistCurrentLesson();
  syncSharedFromLesson('qa', {
    id: lesson.questionsAnswers[0].id,
    question,
    answer,
    status: question && answer ? 'completo' : 'da-completare'
  });

  if (questionInput) questionInput.value = '';
  if (answerInput) answerInput.value = '';
  renderLesson();
}

function addQuickGlossary() {
  if (!lesson) return;
  const termInput = document.getElementById('quick-glossary-term');
  const definitionInput = document.getElementById('quick-glossary-definition');
  const term = termInput?.value.trim() || '';
  const definition = definitionInput?.value.trim() || '';
  if (!term) return;

  lesson.glossary = Array.isArray(lesson.glossary) ? lesson.glossary : [];
  lesson.glossary.unshift({ id: crypto.randomUUID(), term, definition, status: term && definition ? 'completo' : 'da-completare' });
  lesson.updatedAt = new Date().toISOString();
  persistCurrentLesson();
  syncSharedFromLesson('glossary', {
    id: lesson.glossary[0].id,
    term,
    definition,
    status: term && definition ? 'completo' : 'da-completare'
  });

  if (termInput) termInput.value = '';
  if (definitionInput) definitionInput.value = '';
  renderLesson();
}

function addQuickExercise() {
  if (!lesson) return;
  const deliveryInput = document.getElementById('quick-exercise-delivery');
  const linkInput = document.getElementById('quick-exercise-link');
  const delivery = deliveryInput?.value.trim() || '';
  const githubLink = linkInput?.value.trim() || '';
  if (!delivery && !githubLink) return;

  lesson.exercises = Array.isArray(lesson.exercises) ? lesson.exercises : [];
  lesson.exercises.unshift({ id: crypto.randomUUID(), delivery, githubLink, status: delivery && githubLink ? 'completo' : 'da-completare' });
  lesson.updatedAt = new Date().toISOString();
  persistCurrentLesson();
  syncSharedFromLesson('exercises', {
    id: lesson.exercises[0].id,
    delivery,
    githubLink,
    status: delivery && githubLink ? 'completo' : 'da-completare'
  });

  if (deliveryInput) deliveryInput.value = '';
  if (linkInput) linkInput.value = '';
  renderLesson();
}

function copySummary() {
  if (!lesson) return;

  const payload = [
    `Data Lezione: ${formatLessonDate(lesson.lessonDate)}`,
    `Lezione: ${lesson.lessonTitle}`,
    `Categoria: ${lesson.category}`,
    `Slide: ${lesson.slideLink || '-'}`,
    `Trascrizione: ${(lesson.transcriptionText || '').slice(0, 500) || '-'}`,
    `Tag: ${(lesson.tags || []).join(', ') || '-'}`,
    'Domande/Risposte:',
    ...((lesson.questionsAnswers || []).map(item => `- ${item.question || '-'} => ${item.answer || '-'}`) || ['-']),
    'Glossario:',
    ...((lesson.glossary || []).map(item => `- ${item.term || '-'}: ${item.definition || '-'}`) || ['-']),
    'Esercizi:',
    ...((lesson.exercises || []).map(item => `- ${item.delivery || '-'} | ${item.githubLink || '-'}`) || ['-']),
    'Link approfondimenti:',
    ...((lesson.deepLinks || []).map(item => `- ${item}`) || ['-']),
    '---',
    ...(lesson.notes || [])
  ].join('\n');

  navigator.clipboard.writeText(payload).then(() => {
    alert('Sintesi copiata negli appunti.');
  });
}

function goToTab(tab) {
  sessionStorage.setItem('study_active_tab', tab);
  return true;
}

window.goToTab = goToTab;

document.addEventListener('DOMContentLoaded', () => {
  const lessonId = getLessonIdFromUrl();
  const lessons = loadLessons();
  lesson = lessons.find(item => item.lessonId === lessonId) || null;

  renderLesson();

  const searchInput = document.getElementById('detail-search');
  if (searchInput) {
    searchInput.addEventListener('input', () => {
      if (!lesson) return;
      renderNotes(lesson.notes || [], searchInput.value || '');
    });
    searchInput.addEventListener('focus', () => {
      searchInput.parentElement?.classList.add('active');
    });
    searchInput.addEventListener('blur', () => {
      searchInput.parentElement?.classList.remove('active');
    });
  }

  document.getElementById('save-quick-note-btn')?.addEventListener('click', addQuickNote);
  document.getElementById('save-quick-qa-btn')?.addEventListener('click', addQuickQa);
  document.getElementById('save-quick-glossary-btn')?.addEventListener('click', addQuickGlossary);
  document.getElementById('save-quick-exercise-btn')?.addEventListener('click', addQuickExercise);
  document.getElementById('copy-summary-btn')?.addEventListener('click', copySummary);
});
