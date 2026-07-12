/**
 * StudyNotes Lesson Detail Operations
 */

const {
  STORAGE_KEY,
  SHARED_KEY,
  formatLessonDate,
  escapeHtml,
  renderFormattedText,
  saveBackupSnapshot,
} = window.StudyCommon;
let lesson = null;

function isLessonCompleted() {
  return Boolean(lesson?.isCompleted);
}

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
  saveBackupSnapshot({ lessons });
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
      exercises: Array.isArray(parsed.exercises) ? parsed.exercises : [],
    };
  } catch (error) {
    return { glossary: [], qa: [], exercises: [] };
  }
}

function saveSharedKnowledge(shared) {
  localStorage.setItem(SHARED_KEY, JSON.stringify(shared));
  saveBackupSnapshot({ sharedKnowledge: shared });
}

function statusFromCompleteness(isComplete) {
  return isComplete ? 'completo' : 'da-ricercare';
}

function computeQaStatus(item) {
  return statusFromCompleteness(Boolean(String(item?.answer || '').trim()));
}

function computeGlossaryStatus(item) {
  return statusFromCompleteness(Boolean(String(item?.definition || '').trim()));
}

function computeDeepLinkStatus(item) {
  return statusFromCompleteness(Boolean(String(item?.description || '').trim()));
}

function computeExerciseStatus(item) {
  const hasDelivery = Boolean(String(item?.delivery || '').trim());
  const hasGithubLink = Boolean(String(item?.githubLink || '').trim());
  return statusFromCompleteness(hasDelivery && hasGithubLink);
}

function upsertSharedEntry(collection, payload) {
  const list = Array.isArray(collection) ? collection : [];
  const entryId = payload.id;
  if (!entryId) {
    list.unshift(payload);
    return list;
  }

  const index = list.findIndex((item) => item && item.id === entryId);
  if (index >= 0) {
    list[index] = { ...list[index], ...payload };
  } else {
    list.unshift(payload);
  }

  return list;
}

function removeSharedEntry(type, id) {
  if (!id) return;
  const shared = loadSharedKnowledge();

  if (type === 'qa') {
    shared.qa = (shared.qa || []).filter((item) => item?.id !== id);
  }
  if (type === 'glossary') {
    shared.glossary = (shared.glossary || []).filter((item) => item?.id !== id);
  }

  saveSharedKnowledge(shared);
}

function syncSharedFromLesson(type, payload) {
  const shared = loadSharedKnowledge();
  const base = {
    id: payload.id || crypto.randomUUID(),
    ...payload,
    source: lesson.lessonTitle || 'Lezione',
    sourceLessonId: lesson.lessonId,
    sourceLessonTitle: lesson.lessonTitle || 'Lezione',
    updatedAt: new Date().toISOString(),
  };

  if (type === 'qa') {
    const status = computeQaStatus(payload);
    shared.qa = upsertSharedEntry(shared.qa, { ...base, status });
  }

  if (type === 'glossary') {
    const status = computeGlossaryStatus(payload);
    shared.glossary = upsertSharedEntry(shared.glossary, { ...base, status });
  }

  saveSharedKnowledge(shared);
}

function normalizeDeepLinkItem(raw) {
  if (typeof raw === 'string') {
    return {
      id: crypto.randomUUID(),
      url: raw,
      description: '',
      status: 'da-ricercare',
      updatedAt: new Date().toISOString(),
    };
  }

  return {
    id: raw?.id || crypto.randomUUID(),
    url: String(raw?.url || '').trim(),
    description: String(raw?.description || '').trim(),
    status: raw?.status || statusFromCompleteness(Boolean(String(raw?.description || '').trim())),
    updatedAt: raw?.updatedAt || new Date().toISOString(),
  };
}

function ensureLessonCollections() {
  if (!lesson) return;

  let hasChanges = false;
  lesson.notes = Array.isArray(lesson.notes) ? lesson.notes : [];
  lesson.tags = Array.isArray(lesson.tags) ? lesson.tags : [];
  lesson.glossary = Array.isArray(lesson.glossary) ? lesson.glossary : [];
  lesson.questionsAnswers = Array.isArray(lesson.questionsAnswers) ? lesson.questionsAnswers : [];
  lesson.deepLinks = Array.isArray(lesson.deepLinks) ? lesson.deepLinks : [];
  lesson.exercises = Array.isArray(lesson.exercises) ? lesson.exercises : [];
  lesson.slideLink = String(lesson.slideLink || '').trim();
  lesson.slideFileName = String(lesson.slideFileName || '').trim();
  lesson.slideFileDataUrl = String(lesson.slideFileDataUrl || '').trim();
  lesson.transcriptionText = String(lesson.transcriptionText || '');
  lesson.isCompleted = Boolean(lesson.isCompleted);
  lesson.completedAt = lesson.isCompleted
    ? String(lesson.completedAt || new Date().toISOString())
    : '';

  lesson.questionsAnswers = lesson.questionsAnswers.map((item) => {
    const next = {
      ...item,
      id: item?.id || crypto.randomUUID(),
      question: String(item?.question || '').trim(),
      answer: String(item?.answer || '').trim(),
      status: item?.status || computeQaStatus(item),
      updatedAt: item?.updatedAt || new Date().toISOString(),
    };
    if (!item?.id || item?.status !== next.status) hasChanges = true;
    return next;
  });

  lesson.glossary = lesson.glossary.map((item) => {
    const next = {
      ...item,
      id: item?.id || crypto.randomUUID(),
      term: String(item?.term || '').trim(),
      definition: String(item?.definition || '').trim(),
      status: item?.status || computeGlossaryStatus(item),
      updatedAt: item?.updatedAt || new Date().toISOString(),
    };
    if (!item?.id || item?.status !== next.status) hasChanges = true;
    return next;
  });

  const normalizedLinks = lesson.deepLinks.map(normalizeDeepLinkItem);
  if (JSON.stringify(normalizedLinks) !== JSON.stringify(lesson.deepLinks)) {
    hasChanges = true;
    lesson.deepLinks = normalizedLinks;
  }

  lesson.exercises = lesson.exercises.map((item) => {
    const next = {
      ...item,
      id: item?.id || crypto.randomUUID(),
      delivery: String(item?.delivery || '').trim(),
      githubLink: String(item?.githubLink || '').trim(),
      status: item?.status || computeExerciseStatus(item),
      updatedAt: item?.updatedAt || new Date().toISOString(),
    };
    if (!item?.id || item?.status !== next.status) hasChanges = true;
    return next;
  });

  if (hasChanges) {
    lesson.updatedAt = new Date().toISOString();
    persistCurrentLesson();
  }
}

function persistCurrentLesson() {
  const lessons = loadLessons();
  const next = lessons.map((item) => (item.lessonId === lesson.lessonId ? lesson : item));
  saveLessons(next);
}

function readFileAsText(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Impossibile leggere il file di testo.'));
    reader.readAsText(file, 'utf-8');
  });
}

function readFileAsArrayBuffer(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Impossibile leggere il file di testo.'));
    reader.readAsArrayBuffer(file);
  });
}

function normalizeExternalUrl(value) {
  const trimmed = String(value || '').trim();
  if (!trimmed) return '';

  const candidate = /^[a-zA-Z][a-zA-Z\d+.-]*:/.test(trimmed) ? trimmed : `https://${trimmed}`;

  try {
    const parsed = new URL(candidate);
    return /^https?:$/i.test(parsed.protocol) ? parsed.href : '';
  } catch (error) {
    return '';
  }
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Impossibile leggere il file slide.'));
    reader.readAsDataURL(file);
  });
}

function renderNotes(notes, query) {
  const list = document.getElementById('lesson-notes-list');
  if (!list) return;

  const normalizedQuery = String(query || '')
    .trim()
    .toLowerCase();
  const filtered = notes
    .map((note, index) => ({ id: index, text: String(note || '') }))
    .filter((item) => item.text.toLowerCase().includes(normalizedQuery));

  if (!notes.length) {
    lesson.slideLink = normalizeExternalUrl(lesson.slideLink);
    return;
  }

  if (!filtered.length) {
    list.innerHTML = '<p>Nessuna nota trovata per il filtro attivo.</p>';
    return;
  }

  list.innerHTML = `
    <div class="entry-stack">
      ${filtered
        .map(
          (item) => `
            <article class="detail-entry">
              <p class="detail-entry-text formatted-text">${renderFormattedText(item.text)}</p>
              ${
                isLessonCompleted()
                  ? ''
                  : `
                  <div class="detail-entry-actions">
                    <button class="btn-danger btn-inline-action delete-note-btn" data-note-index="${item.id}" type="button">
                      <span class="material-symbols-outlined">delete</span>
                      Elimina
                    </button>
                  </div>
                `
              }
            </article>
          `
        )
        .join('')}
    </div>
  `;
}

function renderCompletionControls() {
  const button = document.getElementById('toggle-lesson-completed-btn');
  const pageWrapper = document.querySelector('.page-wrapper');
  if (!button || !pageWrapper || !lesson) return;

  const completed = isLessonCompleted();
  button.className = completed ? 'btn-primary' : 'btn-secondary';
  button.innerHTML = completed
    ? '<span class="material-symbols-outlined">edit_note</span>Riattiva Modifica Lezione'
    : '<span class="material-symbols-outlined">task_alt</span>Lezione completata';

  pageWrapper.classList.toggle('lesson-completed-mode', completed);
}

function renderQaList(entries) {
  const container = document.getElementById('lesson-qa-list');
  if (!container) return;

  if (!entries.length) {
    container.innerHTML =
      '<p>Nessuna domanda registrata. Usa il pannello a destra per aggiungerne una.</p>';
    return;
  }

  container.innerHTML = `
    <div class="qa-entry-list">
      ${entries
        .map((item) => {
          const id = escapeHtml(item.id);
          const question = escapeHtml(item.question || '-');
          const answer = escapeHtml(item.answer || '');
          const isComplete = computeQaStatus(item) === 'completo';

          return `
            <article class="qa-entry ${isComplete ? 'is-complete' : 'is-pending'}">
              <div class="qa-entry-header">
                <h4 class="qa-entry-question">${question}</h4>
                <span class="qa-entry-status ${isComplete ? 'is-complete' : 'is-pending'}">${isComplete ? 'completato' : 'da ricercare'}</span>
              </div>
              <textarea class="panel-textarea qa-answer-input" data-qa-id="${id}" rows="3" placeholder="Scrivi qui la risposta quando la trovi...">${answer}</textarea>
              <div class="qa-entry-actions">
                <button class="btn-secondary qa-save-answer-btn" data-qa-id="${id}" type="button">
                  <span class="material-symbols-outlined">save</span>
                  Salva risposta
                </button>
                <button class="btn-danger qa-delete-btn" data-qa-id="${id}" type="button">
                  <span class="material-symbols-outlined">delete</span>
                  Elimina
                </button>
              </div>
            </article>
          `;
        })
        .join('')}
    </div>
  `;
}

function renderGlossaryList(entries) {
  const container = document.getElementById('lesson-glossary-list');
  if (!container) return;

  if (!entries.length) {
    container.innerHTML = '<p>Nessun termine glossario inserito.</p>';
    return;
  }

  container.innerHTML = `
    <div class="qa-entry-list">
      ${entries
        .map((item) => {
          const id = escapeHtml(item.id);
          const term = escapeHtml(item.term || '-');
          const definition = escapeHtml(item.definition || '');
          const isComplete = computeGlossaryStatus(item) === 'completo';

          return `
            <article class="qa-entry ${isComplete ? 'is-complete' : 'is-pending'}">
              <div class="qa-entry-header">
                <h4 class="qa-entry-question">${term}</h4>
                <span class="qa-entry-status ${isComplete ? 'is-complete' : 'is-pending'}">${isComplete ? 'completato' : 'da ricercare'}</span>
              </div>
              <textarea class="panel-textarea glossary-definition-input" data-glossary-id="${id}" rows="3" placeholder="Inserisci o aggiorna la definizione...">${definition}</textarea>
              <div class="qa-entry-actions">
                <button class="btn-secondary glossary-save-btn" data-glossary-id="${id}" type="button">
                  <span class="material-symbols-outlined">save</span>
                  Salva definizione
                </button>
                <button class="btn-danger glossary-delete-btn" data-glossary-id="${id}" type="button">
                  <span class="material-symbols-outlined">delete</span>
                  Elimina
                </button>
              </div>
            </article>
          `;
        })
        .join('')}
    </div>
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
    <div class="qa-entry-list">
      ${links
        .map((item) => {
          const id = escapeHtml(item.id);
          const url = escapeHtml(item.url || '');
          const description = escapeHtml(item.description || '');
          const isComplete = computeDeepLinkStatus(item) === 'completo';

          return `
            <article class="qa-entry ${isComplete ? 'is-complete' : 'is-pending'}">
              <div class="qa-entry-header">
                <h4 class="qa-entry-question"><a href="${url}" target="_blank" rel="noreferrer noopener">${url}</a></h4>
                <span class="qa-entry-status ${isComplete ? 'is-complete' : 'is-pending'}">${isComplete ? 'completato' : 'da ricercare'}</span>
              </div>
              <textarea class="panel-textarea link-description-input" data-link-id="${id}" rows="2" placeholder="Descrizione del link...">${description}</textarea>
              <div class="qa-entry-actions">
                <button class="btn-secondary link-save-btn" data-link-id="${id}" type="button">
                  <span class="material-symbols-outlined">save</span>
                  Salva descrizione
                </button>
                <button class="btn-danger link-delete-btn" data-link-id="${id}" type="button">
                  <span class="material-symbols-outlined">delete</span>
                  Elimina
                </button>
              </div>
            </article>
          `;
        })
        .join('')}
    </div>
  `;
}

function renderExercisesList(entries) {
  const container = document.getElementById('lesson-exercises-list');
  if (!container) return;

  if (!entries.length) {
    container.innerHTML = '<p>Nessun esercizio assegnato registrato.</p>';
    return;
  }

  container.innerHTML = `
    <div class="qa-entry-list">
      ${entries
        .map((item) => {
          const id = escapeHtml(item.id);
          const delivery = escapeHtml(item.delivery || '');
          const githubLink = escapeHtml(item.githubLink || '');
          const isComplete = computeExerciseStatus(item) === 'completo';

          return `
            <article class="qa-entry ${isComplete ? 'is-complete' : 'is-pending'}">
              <div class="qa-entry-header">
                <h4 class="qa-entry-question">Esercizio assegnato</h4>
                <span class="qa-entry-status ${isComplete ? 'is-complete' : 'is-pending'}">${isComplete ? 'completato' : 'da completare'}</span>
              </div>
              <textarea class="panel-textarea exercise-delivery-input" data-exercise-id="${id}" rows="3" placeholder="Inserisci o aggiorna la consegna...">${delivery}</textarea>
              <input class="panel-input exercise-github-input" data-exercise-id="${id}" type="url" placeholder="https://github.com/..." value="${githubLink}" />
              <div class="qa-entry-actions">
                <button class="btn-secondary exercise-save-btn" data-exercise-id="${id}" type="button">
                  <span class="material-symbols-outlined">save</span>
                  Salva esercizio
                </button>
                <button class="btn-danger exercise-delete-btn" data-exercise-id="${id}" type="button">
                  <span class="material-symbols-outlined">delete</span>
                  Elimina
                </button>
              </div>
            </article>
          `;
        })
        .join('')}
    </div>
  `;
}

function renderLessonMaterials() {
  const container = document.getElementById('lesson-materials');
  if (!container || !lesson) return;

  const parts = [];

  if (lesson.slideFileDataUrl && lesson.slideFileName) {
    parts.push(`
      <article class="detail-entry">
        <p class="detail-entry-text"><strong>Slide caricate:</strong> ${escapeHtml(lesson.slideFileName)}</p>
        <div class="detail-entry-actions">
          <a class="btn-secondary btn-inline-action" href="${lesson.slideFileDataUrl}" download="${escapeHtml(lesson.slideFileName)}">
            <span class="material-symbols-outlined">download</span>
            Scarica file slide
          </a>
        </div>
      </article>
    `);
  }

  if (lesson.slideLink) {
    const safeUrl = escapeHtml(lesson.slideLink);
    parts.push(`
      <article class="detail-entry">
        <p class="detail-entry-text"><strong>Slide (link):</strong> <a href="${safeUrl}" target="_blank" rel="noreferrer noopener">${safeUrl}</a></p>
      </article>
    `);
  }

  const transcription = String(lesson.transcriptionText || '').trim();
  if (transcription) {
    parts.push(`
      <article class="detail-entry">
        <p class="detail-entry-text"><strong>Trascrizione caricata</strong></p>
        <div class="resource-meta transcription-preview formatted-text">${renderFormattedText(transcription)}</div>
      </article>
    `);
  }

  container.innerHTML = parts.length
    ? `<div class="entry-stack">${parts.join('')}</div>`
    : '<p>Nessun materiale caricato. Usa i campi nel pannello Inserimento Rapido.</p>';
}

function renderLesson(searchValue = '') {
  if (!lesson) {
    showNotFoundState();
    return;
  }

  ensureLessonCollections();

  const title = document.getElementById('lesson-title');
  const breadcrumb = document.getElementById('breadcrumb-current');
  const lessonDate = document.getElementById('lesson-date');
  const notesCount = document.getElementById('lesson-notes-count');

  if (title) title.textContent = lesson.lessonTitle;
  if (breadcrumb) breadcrumb.textContent = lesson.lessonTitle;
  if (lessonDate) lessonDate.textContent = 'Lezione del ' + formatLessonDate(lesson.lessonDate);
  if (notesCount) notesCount.textContent = `${lesson.notes.length} note`;

  renderNotes(lesson.notes || [], searchValue);
  renderQaList(lesson.questionsAnswers || []);
  renderGlossaryList(lesson.glossary || []);
  renderDeepLinks(lesson.deepLinks || []);
  renderExercisesList(lesson.exercises || []);
  renderLessonMaterials();
  renderCompletionControls();
}

function toggleLessonCompletedState() {
  if (!lesson) return;

  const isCompleting = !isLessonCompleted();
  if (isCompleting) {
    const confirmed = window.confirm(
      'Confermi che la lezione e completata? Gli input rapidi verranno nascosti e resteranno modificabili solo le sezioni dedicate a risposte, definizioni e link esercizi.'
    );
    if (!confirmed) return;
  }

  lesson.isCompleted = isCompleting;
  lesson.completedAt = isCompleting ? new Date().toISOString() : '';
  lesson.updatedAt = new Date().toISOString();
  persistCurrentLesson();

  const searchValue = document.getElementById('detail-search')?.value || '';
  renderLesson(searchValue);
}

function showNotFoundState() {
  const mainCards = document.querySelectorAll('.col-main .card');
  mainCards.forEach((card) => {
    card.style.display = 'none';
  });

  const sideCards = document.querySelectorAll('.col-side .card, .col-side .side-card-primary');
  sideCards.forEach((card) => {
    card.style.display = 'none';
  });

  const empty = document.getElementById('detail-empty');
  if (empty) empty.style.display = 'block';
}

function wrapTextareaSelection(textarea, token) {
  if (!textarea || !token) return;

  const start = textarea.selectionStart ?? 0;
  const end = textarea.selectionEnd ?? 0;
  const currentValue = textarea.value || '';
  const selectedText = currentValue.slice(start, end);
  const placeholder = 'testo';
  const innerText = selectedText || placeholder;
  const wrappedText = `${token}${innerText}${token}`;

  textarea.value =
    currentValue.slice(0, start) + wrappedText + currentValue.slice(end, currentValue.length);

  const innerStart = start + token.length;
  const innerEnd = innerStart + innerText.length;

  if (selectedText) {
    textarea.setSelectionRange(start, start + wrappedText.length);
  } else {
    textarea.setSelectionRange(innerStart, innerEnd);
  }

  textarea.focus();
}

function applyQuickNoteFormat(format) {
  if (isLessonCompleted()) return;

  const textarea = document.getElementById('quick-note');
  if (!textarea) return;

  if (format === 'bold') {
    wrapTextareaSelection(textarea, '**');
    return;
  }

  if (format === 'highlight') {
    wrapTextareaSelection(textarea, '==');
  }
}

function addQuickNote() {
  const textarea = document.getElementById('quick-note');
  if (!textarea || !lesson) return;
  if (isLessonCompleted()) return;

  const value = textarea.value.trim();
  if (!value) return;

  lesson.notes.push(value);
  lesson.updatedAt = new Date().toISOString();
  persistCurrentLesson();
  textarea.value = '';

  const searchValue = document.getElementById('detail-search')?.value || '';
  renderLesson(searchValue);
}

function addQuickLink() {
  if (!lesson) return;
  if (isLessonCompleted()) return;

  const urlInput = document.getElementById('quick-deep-link');
  const descriptionInput = document.getElementById('quick-deep-link-description');
  const url = urlInput?.value.trim() || '';
  const description = descriptionInput?.value.trim() || '';
  if (!url) return;

  lesson.deepLinks = Array.isArray(lesson.deepLinks) ? lesson.deepLinks : [];
  lesson.deepLinks.unshift({
    id: crypto.randomUUID(),
    url,
    description,
    status: computeDeepLinkStatus({ description }),
    updatedAt: new Date().toISOString(),
  });

  lesson.updatedAt = new Date().toISOString();
  persistCurrentLesson();

  if (urlInput) urlInput.value = '';
  if (descriptionInput) descriptionInput.value = '';

  const searchValue = document.getElementById('detail-search')?.value || '';
  renderLesson(searchValue);
}

function addQuickQa() {
  if (!lesson) return;
  if (isLessonCompleted()) return;

  const questionInput = document.getElementById('quick-qa-question');
  const question = questionInput?.value.trim() || '';
  if (!question) return;

  lesson.questionsAnswers = Array.isArray(lesson.questionsAnswers) ? lesson.questionsAnswers : [];
  const qaEntry = {
    id: crypto.randomUUID(),
    question,
    answer: '',
    status: 'da-ricercare',
    updatedAt: new Date().toISOString(),
  };

  lesson.questionsAnswers.unshift(qaEntry);
  lesson.updatedAt = new Date().toISOString();
  persistCurrentLesson();
  syncSharedFromLesson('qa', qaEntry);

  if (questionInput) questionInput.value = '';

  const searchValue = document.getElementById('detail-search')?.value || '';
  renderLesson(searchValue);
}

function addQuickGlossary() {
  if (!lesson) return;
  if (isLessonCompleted()) return;

  const termInput = document.getElementById('quick-glossary-term');
  const term = termInput?.value.trim() || '';
  if (!term) return;

  lesson.glossary = Array.isArray(lesson.glossary) ? lesson.glossary : [];
  const glossaryEntry = {
    id: crypto.randomUUID(),
    term,
    definition: '',
    status: 'da-ricercare',
    updatedAt: new Date().toISOString(),
  };

  lesson.glossary.unshift(glossaryEntry);
  lesson.updatedAt = new Date().toISOString();
  persistCurrentLesson();
  syncSharedFromLesson('glossary', glossaryEntry);

  if (termInput) termInput.value = '';

  const searchValue = document.getElementById('detail-search')?.value || '';
  renderLesson(searchValue);
}

function addQuickExercise() {
  if (!lesson) return;
  if (isLessonCompleted()) return;

  const deliveryInput = document.getElementById('quick-exercise-delivery');
  const linkInput = document.getElementById('quick-exercise-github-link');
  const delivery = deliveryInput?.value.trim() || '';
  const githubLink = linkInput?.value.trim() || '';

  if (!delivery) {
    alert("Inserisci la consegna dell'esercizio.");
    return;
  }

  lesson.exercises = Array.isArray(lesson.exercises) ? lesson.exercises : [];
  lesson.exercises.unshift({
    id: crypto.randomUUID(),
    delivery,
    githubLink,
    status: computeExerciseStatus({ delivery, githubLink }),
    updatedAt: new Date().toISOString(),
  });

  lesson.updatedAt = new Date().toISOString();
  persistCurrentLesson();

  if (deliveryInput) deliveryInput.value = '';
  if (linkInput) linkInput.value = '';

  const searchValue = document.getElementById('detail-search')?.value || '';
  renderLesson(searchValue);
}

async function saveLessonSlide() {
  if (!lesson) return;
  if (isLessonCompleted()) return;

  const linkInput = document.getElementById('quick-slide-link');
  const fileInput = document.getElementById('quick-slide-file');
  const rawSlideLink = linkInput?.value.trim() || '';
  const slideLink = normalizeExternalUrl(rawSlideLink);
  const file = fileInput?.files?.[0];

  if (!rawSlideLink && !file) {
    alert('Inserisci un link slide o seleziona un file da caricare.');
    return;
  }

  if (rawSlideLink && !slideLink) {
    alert('Il link slide non e valido. Usa un URL http(s) valido.');
    return;
  }

  if (slideLink) {
    lesson.slideLink = slideLink;
  }

  if (file) {
    try {
      lesson.slideFileDataUrl = await readFileAsDataUrl(file);
      lesson.slideFileName = file.name;
    } catch (error) {
      alert('Errore nel caricamento file slide.');
      return;
    }
  }

  lesson.updatedAt = new Date().toISOString();
  persistCurrentLesson();

  if (fileInput) fileInput.value = '';
  if (linkInput) linkInput.value = lesson.slideLink || '';

  const searchValue = document.getElementById('detail-search')?.value || '';
  renderLesson(searchValue);
}

async function saveTranscriptionFromFile() {
  if (!lesson) return;
  if (isLessonCompleted()) return;

  const fileInput = document.getElementById('quick-transcription-file');
  const file = fileInput?.files?.[0];
  if (!file) {
    alert('Seleziona prima un file .txt di trascrizione.');
    return;
  }

  try {
    lesson.transcriptionText = await readFileAsText(file);
    if (!lesson.transcriptionText.trim()) {
      // Fallback per file .txt salvati con encoding legacy (es. Windows-1252).
      const buffer = await readFileAsArrayBuffer(file);
      const bytes = buffer instanceof ArrayBuffer ? new Uint8Array(buffer) : new Uint8Array();
      lesson.transcriptionText = new TextDecoder('windows-1252').decode(bytes);
    }
  } catch (error) {
    alert('Errore nel caricamento della trascrizione.');
    return;
  }

  lesson.updatedAt = new Date().toISOString();
  persistCurrentLesson();

  if (fileInput) fileInput.value = '';

  const searchValue = document.getElementById('detail-search')?.value || '';
  renderLesson(searchValue);
}

function saveQaAnswer(qaId) {
  if (!lesson || !qaId) return;

  const answerInput = document.querySelector(`.qa-answer-input[data-qa-id="${qaId}"]`);
  if (!answerInput) return;

  const nextAnswer = answerInput.value.trim();
  const target = (lesson.questionsAnswers || []).find((item) => item?.id === qaId);
  if (!target) return;

  target.answer = nextAnswer;
  target.status = computeQaStatus(target);
  target.updatedAt = new Date().toISOString();

  lesson.updatedAt = new Date().toISOString();
  persistCurrentLesson();
  syncSharedFromLesson('qa', target);

  const searchValue = document.getElementById('detail-search')?.value || '';
  renderLesson(searchValue);
}

function saveGlossaryDefinition(glossaryId) {
  if (!lesson || !glossaryId) return;

  const definitionInput = document.querySelector(
    `.glossary-definition-input[data-glossary-id="${glossaryId}"]`
  );
  if (!definitionInput) return;

  const nextDefinition = definitionInput.value.trim();
  const target = (lesson.glossary || []).find((item) => item?.id === glossaryId);
  if (!target) return;

  target.definition = nextDefinition;
  target.status = computeGlossaryStatus(target);
  target.updatedAt = new Date().toISOString();

  lesson.updatedAt = new Date().toISOString();
  persistCurrentLesson();
  syncSharedFromLesson('glossary', target);

  const searchValue = document.getElementById('detail-search')?.value || '';
  renderLesson(searchValue);
}

function saveLinkDescription(linkId) {
  if (!lesson || !linkId) return;

  const descriptionInput = document.querySelector(
    `.link-description-input[data-link-id="${linkId}"]`
  );
  if (!descriptionInput) return;

  const nextDescription = descriptionInput.value.trim();
  const target = (lesson.deepLinks || []).find((item) => item?.id === linkId);
  if (!target) return;

  target.description = nextDescription;
  target.status = computeDeepLinkStatus(target);
  target.updatedAt = new Date().toISOString();

  lesson.updatedAt = new Date().toISOString();
  persistCurrentLesson();

  const searchValue = document.getElementById('detail-search')?.value || '';
  renderLesson(searchValue);
}

function saveExercise(exerciseId) {
  if (!lesson || !exerciseId) return;

  const deliveryInput = document.querySelector(
    `.exercise-delivery-input[data-exercise-id="${exerciseId}"]`
  );
  const githubInput = document.querySelector(
    `.exercise-github-input[data-exercise-id="${exerciseId}"]`
  );
  if (!deliveryInput || !githubInput) return;

  const target = (lesson.exercises || []).find((item) => item?.id === exerciseId);
  if (!target) return;

  target.delivery = deliveryInput.value.trim();
  target.githubLink = githubInput.value.trim();
  target.status = computeExerciseStatus(target);
  target.updatedAt = new Date().toISOString();

  lesson.updatedAt = new Date().toISOString();
  persistCurrentLesson();

  const searchValue = document.getElementById('detail-search')?.value || '';
  renderLesson(searchValue);
}

function deleteNote(noteIndex) {
  if (!lesson || Number.isNaN(noteIndex)) return;

  lesson.notes = (lesson.notes || []).filter((_, index) => index !== noteIndex);
  lesson.updatedAt = new Date().toISOString();
  persistCurrentLesson();

  const searchValue = document.getElementById('detail-search')?.value || '';
  renderLesson(searchValue);
}

function deleteQa(qaId) {
  if (!lesson || !qaId) return;

  lesson.questionsAnswers = (lesson.questionsAnswers || []).filter((item) => item?.id !== qaId);
  lesson.updatedAt = new Date().toISOString();
  persistCurrentLesson();
  removeSharedEntry('qa', qaId);

  const searchValue = document.getElementById('detail-search')?.value || '';
  renderLesson(searchValue);
}

function deleteGlossary(glossaryId) {
  if (!lesson || !glossaryId) return;

  lesson.glossary = (lesson.glossary || []).filter((item) => item?.id !== glossaryId);
  lesson.updatedAt = new Date().toISOString();
  persistCurrentLesson();
  removeSharedEntry('glossary', glossaryId);

  const searchValue = document.getElementById('detail-search')?.value || '';
  renderLesson(searchValue);
}

function deleteLink(linkId) {
  if (!lesson || !linkId) return;

  lesson.deepLinks = (lesson.deepLinks || []).filter((item) => item?.id !== linkId);
  lesson.updatedAt = new Date().toISOString();
  persistCurrentLesson();

  const searchValue = document.getElementById('detail-search')?.value || '';
  renderLesson(searchValue);
}

function deleteExercise(exerciseId) {
  if (!lesson || !exerciseId) return;

  lesson.exercises = (lesson.exercises || []).filter((item) => item?.id !== exerciseId);
  lesson.updatedAt = new Date().toISOString();
  persistCurrentLesson();

  const searchValue = document.getElementById('detail-search')?.value || '';
  renderLesson(searchValue);
}

function copySummary() {
  if (!lesson) return;

  const payload = [
    `Data Lezione: ${formatLessonDate(lesson.lessonDate)}`,
    `Lezione: ${lesson.lessonTitle}`,
    'Domande/Risposte:',
    ...((lesson.questionsAnswers || []).map(
      (item) => `- ${item.question || '-'} => ${item.answer || '-'}`
    ) || ['-']),
    'Glossario:',
    ...((lesson.glossary || []).map(
      (item) => `- ${item.term || '-'}: ${item.definition || '-'}`
    ) || ['-']),
    'Link approfondimenti:',
    ...((lesson.deepLinks || []).map(
      (item) => `- ${item.url || '-'} | ${item.description || '-'}`
    ) || ['-']),
    'Esercizi assegnati:',
    ...((lesson.exercises || []).map(
      (item) => `- ${item.delivery || '-'} | ${item.githubLink || '-'}`
    ) || ['-']),
    '---',
    ...(lesson.notes || []),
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
  lesson = lessons.find((item) => item.lessonId === lessonId) || null;

  renderLesson();

  const searchInput = document.getElementById('detail-search');
  if (searchInput) {
    searchInput.addEventListener('input', () => {
      if (!lesson) return;
      renderLesson(searchInput.value || '');
    });
    searchInput.addEventListener('focus', () => {
      searchInput.parentElement?.classList.add('active');
    });
    searchInput.addEventListener('blur', () => {
      searchInput.parentElement?.classList.remove('active');
    });
  }

  document.getElementById('lesson-notes-list')?.addEventListener('click', (event) => {
    const button = event.target.closest('.delete-note-btn');
    if (!button) return;
    const index = Number(button.getAttribute('data-note-index'));
    deleteNote(index);
  });

  document.getElementById('lesson-qa-list')?.addEventListener('click', (event) => {
    const saveBtn = event.target.closest('.qa-save-answer-btn');
    if (saveBtn) {
      saveQaAnswer(saveBtn.getAttribute('data-qa-id') || '');
      return;
    }

    const deleteBtn = event.target.closest('.qa-delete-btn');
    if (deleteBtn) {
      deleteQa(deleteBtn.getAttribute('data-qa-id') || '');
    }
  });

  document.getElementById('lesson-glossary-list')?.addEventListener('click', (event) => {
    const saveBtn = event.target.closest('.glossary-save-btn');
    if (saveBtn) {
      saveGlossaryDefinition(saveBtn.getAttribute('data-glossary-id') || '');
      return;
    }

    const deleteBtn = event.target.closest('.glossary-delete-btn');
    if (deleteBtn) {
      deleteGlossary(deleteBtn.getAttribute('data-glossary-id') || '');
    }
  });

  document.getElementById('lesson-deep-links-list')?.addEventListener('click', (event) => {
    const saveBtn = event.target.closest('.link-save-btn');
    if (saveBtn) {
      saveLinkDescription(saveBtn.getAttribute('data-link-id') || '');
      return;
    }

    const deleteBtn = event.target.closest('.link-delete-btn');
    if (deleteBtn) {
      deleteLink(deleteBtn.getAttribute('data-link-id') || '');
    }
  });

  document.getElementById('lesson-exercises-list')?.addEventListener('click', (event) => {
    const saveBtn = event.target.closest('.exercise-save-btn');
    if (saveBtn) {
      saveExercise(saveBtn.getAttribute('data-exercise-id') || '');
      return;
    }

    const deleteBtn = event.target.closest('.exercise-delete-btn');
    if (deleteBtn) {
      deleteExercise(deleteBtn.getAttribute('data-exercise-id') || '');
    }
  });

  document.getElementById('save-quick-note-btn')?.addEventListener('click', addQuickNote);
  document
    .getElementById('quick-note-bold-btn')
    ?.addEventListener('click', () => applyQuickNoteFormat('bold'));
  document
    .getElementById('quick-note-highlight-btn')
    ?.addEventListener('click', () => applyQuickNoteFormat('highlight'));
  document.getElementById('save-quick-link-btn')?.addEventListener('click', addQuickLink);
  document.getElementById('save-quick-qa-btn')?.addEventListener('click', addQuickQa);
  document.getElementById('save-quick-glossary-btn')?.addEventListener('click', addQuickGlossary);
  document.getElementById('save-quick-exercise-btn')?.addEventListener('click', addQuickExercise);
  document.getElementById('save-lesson-slide-btn')?.addEventListener('click', saveLessonSlide);
  document
    .getElementById('save-transcription-btn')
    ?.addEventListener('click', saveTranscriptionFromFile);
  document.getElementById('copy-summary-btn')?.addEventListener('click', copySummary);
  document
    .getElementById('toggle-lesson-completed-btn')
    ?.addEventListener('click', toggleLessonCompletedState);

  const slideLinkInput = document.getElementById('quick-slide-link');
  if (slideLinkInput && lesson?.slideLink) {
    slideLinkInput.value = lesson.slideLink;
  }

  const quickNoteInput = document.getElementById('quick-note');
  quickNoteInput?.addEventListener('keydown', (event) => {
    if (!event.ctrlKey && !event.metaKey) return;

    if (event.key.toLowerCase() === 'b') {
      event.preventDefault();
      applyQuickNoteFormat('bold');
      return;
    }

    if (event.key.toLowerCase() === 'h') {
      event.preventDefault();
      applyQuickNoteFormat('highlight');
    }
  });
});
