/**
 * StudyNotes Dashboard Operations
 */

const UI_PREFS_KEY = 'study_ui_prefs_v1';
const { STORAGE_KEY, SHARED_KEY, createId, formatLessonDate, escapeHtml } = window.StudyCommon;
let lessons = [];
let sharedKnowledge = { glossary: [], qa: [], exercises: [] };
let currentSort = 'recent';
let currentRating = 3;
let currentCategory = 'all';
const SCHEDULE_START = new Date(2026, 5, 30);
const SCHEDULE_END = new Date(2026, 11, 31);
const LESSON_WEEK_DAYS = new Set([2, 4, 6]);
const IT_WEEKDAYS_SHORT = ['Dom', 'Lun', 'Mar', 'Gio', 'Ven', 'Sab', 'Dom'];
const IT_MONTHS = [
  'Gennaio',
  'Febbraio',
  'Marzo',
  'Aprile',
  'Maggio',
  'Giugno',
  'Luglio',
  'Agosto',
  'Settembre',
  'Ottobre',
  'Novembre',
  'Dicembre'
];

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
  const sections = ['Notes', 'Glossary', 'QA', 'Exercises', 'Categories', 'Links'];

  sections.forEach(sec => {
    const secEl = document.getElementById('section-' + sec);
    if (secEl) secEl.classList.add('hidden');
  });

  const targetSec = document.getElementById('section-' + tabName);
  if (targetSec) targetSec.classList.remove('hidden');

  sections.forEach(sec => {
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

function toIsoDateLocal(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function createMonthBuckets() {
  const buckets = [];
  for (let month = 5; month <= 11; month += 1) {
    buckets.push({
      key: `2026-${String(month + 1).padStart(2, '0')}`,
      title: IT_MONTHS[month],
      entries: [],
      lessonCount: 0
    });
  }
  return buckets;
}

function getMonthlySchedule(lessonData) {
  const lessonByDate = lessonData.reduce((acc, lesson) => {
    const key = lesson.lessonDate;
    if (!acc[key]) acc[key] = [];
    acc[key].push(lesson);
    return acc;
  }, {});

  const monthBuckets = createMonthBuckets();
  const monthByKey = monthBuckets.reduce((acc, bucket) => {
    acc[bucket.key] = bucket;
    return acc;
  }, {});

  const current = new Date(SCHEDULE_START.getFullYear(), SCHEDULE_START.getMonth(), SCHEDULE_START.getDate());

  while (current <= SCHEDULE_END) {
    if (LESSON_WEEK_DAYS.has(current.getDay())) {
      const isoDate = toIsoDateLocal(current);
      const monthKey = isoDate.slice(0, 7);
      const monthBucket = monthByKey[monthKey];

      if (monthBucket) {
        const weekday = IT_WEEKDAYS_SHORT[current.getDay()];
        const day = String(current.getDate()).padStart(2, '0');
        const realLessons = lessonByDate[isoDate] || [];

        if (realLessons.length > 0) {
          realLessons.forEach(lesson => {
            monthBucket.entries.push({
              isoDate,
              dateLabel: `${weekday} ${day}`,
              title: lesson.lessonTitle,
              category: lesson.category,
              lessonId: lesson.lessonId,
              planned: false
            });
            monthBucket.lessonCount += 1;
          });
        }
      }
    }

    current.setDate(current.getDate() + 1);
  }

  return monthBuckets;
}

function seedLessons() {
  return [
    {
      lessonId: crypto.randomUUID(),
      lessonDate: '2026-07-01',
      lessonTitle: 'HTML Semantico e Accessibilita',
      category: 'Sviluppo Frontend',
      slideLink: 'https://developer.mozilla.org/',
      transcriptionText: 'Introduzione alla semantica HTML e alle pratiche di accessibilita base.',
      questionsAnswers: [
        { question: 'Perche usare elementi semantici?', answer: 'Aiutano SEO, accessibilita e manutenzione.' }
      ],
      glossary: [{ term: 'Landmark', definition: 'Sezione semantica della pagina utile ai lettori di schermo.' }],
      exercises: [
        {
          delivery: 'Refactor di una pagina non semantica in HTML5 semantico',
          githubLink: 'https://github.com/example/html-semantico'
        }
      ],
      deepLinks: ['https://www.w3.org/WAI/standards-guidelines/wcag/'],
      tags: ['html', 'a11y', 'semantic'],
      importance: 4,
      notes: [
        'Usare landmark semantici: header, main, nav, footer.',
        'Associare sempre label agli input form.',
        'Controllare il contrasto colore con strumenti dedicati.'
      ],
      createdAt: new Date('2026-07-01T09:10:00').toISOString(),
      updatedAt: new Date('2026-07-01T11:40:00').toISOString()
    },
    {
      lessonId: crypto.randomUUID(),
      lessonDate: '2026-07-05',
      lessonTitle: 'React useEffect con chiamate API',
      category: 'Sviluppo Frontend',
      slideLink: 'https://react.dev/reference/react/useEffect',
      transcriptionText: 'Sessione su fetch asincrone in React con useEffect, dipendenze e cleanup.',
      questionsAnswers: [
        { question: 'Quando serve il cleanup?', answer: 'Quando ci sono subscription, timer o fetch da annullare.' }
      ],
      glossary: [{ term: 'Cleanup', definition: 'Funzione di pulizia eseguita prima del re-render o unmount.' }],
      exercises: [
        {
          delivery: 'Implementa una lista utenti con gestione loading/error',
          githubLink: 'https://github.com/example/react-useeffect-fetch'
        }
      ],
      deepLinks: ['https://developer.mozilla.org/en-US/docs/Web/API/AbortController'],
      tags: ['react', 'hooks', 'api'],
      importance: 5,
      notes: [
        'Gestire loading, error e data con tre state separati.',
        'Pulire effect con AbortController nelle fetch lunghe.',
        'Evitare dipendenze mancanti che causano stale closures.'
      ],
      createdAt: new Date('2026-07-05T10:00:00').toISOString(),
      updatedAt: new Date('2026-07-05T10:45:00').toISOString()
    }
  ];
}

function loadLessons() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    lessons = seedLessons();
    saveLessons();
    return;
  }

  try {
    const parsed = JSON.parse(raw);
    lessons = Array.isArray(parsed) ? parsed.map(normalizeLesson) : [];
  } catch (error) {
    lessons = seedLessons();
    saveLessons();
  }
}

function saveLessons() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(lessons));
}

function normalizeShared(raw) {
  const data = raw && typeof raw === 'object' ? raw : {};
  return {
    glossary: Array.isArray(data.glossary) ? data.glossary : [],
    qa: Array.isArray(data.qa) ? data.qa : [],
    exercises: Array.isArray(data.exercises) ? data.exercises : []
  };
}

function loadSharedKnowledge() {
  const raw = localStorage.getItem(SHARED_KEY);
  if (!raw) {
    sharedKnowledge = { glossary: [], qa: [], exercises: [] };
    saveSharedKnowledge();
    return;
  }

  try {
    sharedKnowledge = normalizeShared(JSON.parse(raw));
  } catch (error) {
    sharedKnowledge = { glossary: [], qa: [], exercises: [] };
    saveSharedKnowledge();
  }
}

function saveSharedKnowledge() {
  localStorage.setItem(SHARED_KEY, JSON.stringify(sharedKnowledge));
}

function loadUiPrefs() {
  const raw = localStorage.getItem(UI_PREFS_KEY);
  if (!raw) return;

  try {
    const prefs = JSON.parse(raw);
    if (prefs.sort) currentSort = prefs.sort;
    if (prefs.category) currentCategory = prefs.category;
  } catch (error) {
    currentSort = 'recent';
    currentCategory = 'all';
  }
}

function saveUiPrefs() {
  localStorage.setItem(
    UI_PREFS_KEY,
    JSON.stringify({
      sort: currentSort,
      category: currentCategory
    })
  );
}

function formatDate(dateIso) {
  const date = new Date(dateIso);
  return date.toLocaleDateString('it-IT', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
}

function isEmptyValue(value) {
  return !String(value || '').trim();
}

function entryStatus(isComplete) {
  return isComplete ? 'completo' : 'da-completare';
}

function normalizeGlossaryEntry(raw, source = 'Manuale', sourceLessonId = '') {
  const term = String(raw?.term || '').trim();
  const definition = String(raw?.definition || '').trim();
  return {
    id: raw?.id || createId(),
    term,
    definition,
    source,
    sourceLessonId: raw?.sourceLessonId || sourceLessonId || '',
    sourceLessonTitle: raw?.sourceLessonTitle || '',
    status: raw?.status || entryStatus(!isEmptyValue(term) && !isEmptyValue(definition)),
    updatedAt: raw?.updatedAt || new Date().toISOString()
  };
}

function normalizeQaEntry(raw, source = 'Manuale', sourceLessonId = '') {
  const question = String(raw?.question || '').trim();
  const answer = String(raw?.answer || '').trim();
  return {
    id: raw?.id || createId(),
    question,
    answer,
    source,
    sourceLessonId: raw?.sourceLessonId || sourceLessonId || '',
    sourceLessonTitle: raw?.sourceLessonTitle || '',
    status: raw?.status || entryStatus(!isEmptyValue(question) && !isEmptyValue(answer)),
    updatedAt: raw?.updatedAt || new Date().toISOString()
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
    updatedAt: raw?.updatedAt || new Date().toISOString()
  };
}

function normalizeLesson(raw) {
  return {
    lessonId: raw.lessonId || crypto.randomUUID(),
    lessonDate: raw.lessonDate || '',
    lessonTitle: raw.lessonTitle || 'Lezione senza titolo',
    category: raw.category || 'Generale',
    slideLink: raw.slideLink || '',
    transcriptionText: raw.transcriptionText || '',
    questionsAnswers: Array.isArray(raw.questionsAnswers) ? raw.questionsAnswers.map(item => normalizeQaEntry(item, 'Lezione', raw.lessonId)) : [],
    glossary: Array.isArray(raw.glossary) ? raw.glossary.map(item => normalizeGlossaryEntry(item, 'Lezione', raw.lessonId)) : [],
    exercises: Array.isArray(raw.exercises) ? raw.exercises.map(item => normalizeExerciseEntry(item, 'Lezione', raw.lessonId)) : [],
    deepLinks: Array.isArray(raw.deepLinks) ? raw.deepLinks : [],
    tags: Array.isArray(raw.tags) ? raw.tags : [],
    importance: Number(raw.importance) || 3,
    notes: Array.isArray(raw.notes) ? raw.notes : [],
    createdAt: raw.createdAt || new Date().toISOString(),
    updatedAt: raw.updatedAt || new Date().toISOString()
  };
}

function parsePairs(textValue) {
  return textValue
    .split('\n')
    .map(line => line.trim())
    .filter(Boolean)
    .map(line => {
      const [left, ...rest] = line.split('|');
      return {
        left: (left || '').trim(),
        right: rest.join('|').trim()
      };
    })
    .filter(item => item.left || item.right);
}

function parseLines(textValue) {
  return textValue
    .split('\n')
    .map(line => line.trim())
    .filter(Boolean);
}

function readTextFile(fileInput) {
  return new Promise(resolve => {
    const file = fileInput?.files?.[0];
    if (!file) {
      resolve('');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      resolve(String(reader.result || ''));
    };
    reader.onerror = () => resolve('');
    reader.readAsText(file);
  });
}

function getFilteredLessons() {
  let filtered = [...lessons];

  if (currentCategory !== 'all') {
    filtered = filtered.filter(lesson => lesson.category === currentCategory);
  }

  if (currentSort === 'title') {
    filtered.sort((a, b) => a.lessonTitle.localeCompare(b.lessonTitle, 'it'));
  } else if (currentSort === 'category') {
    filtered.sort((a, b) => a.category.localeCompare(b.category, 'it'));
  } else {
    filtered.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  }

  return filtered;
}

function renderLessons() {
  const list = document.getElementById('lessons-list');
  const emptyState = document.getElementById('lessons-empty-state');
  if (!list || !emptyState) return;

  const filteredLessons = getFilteredLessons();
  const months = getMonthlySchedule(filteredLessons);

  emptyState.style.display = 'none';

  list.innerHTML = months
    .map(
      month => `
      <article class="card month-card" data-month="${month.key}">
        <div class="month-card-header">
          <h3 class="month-title">${escapeHtml(month.title)}</h3>
          <span class="month-counter">${month.lessonCount} lezioni inserite</span>
        </div>
        <ul class="month-lesson-list">
          ${month.entries.length === 0
            ? '<li class="month-lesson-item"><div class="month-lesson-main"><div class="month-lesson-copy"><p class="month-lesson-title">Nessuna lezione salvata</p></div></div></li>'
            : month.entries
            .map(entry => {
              const actionHtml = entry.lessonId
                ? `
                  <div class="month-lesson-inline-actions" aria-label="Azioni lezione">
                    <a class="month-icon-action" href="dettaglio.html?lessonId=${encodeURIComponent(entry.lessonId)}" title="Apri lezione" aria-label="Apri lezione">
                      <span class="material-symbols-outlined">open_in_new</span>
                    </a>
                    <button class="month-icon-action" type="button" onclick="editLesson('${entry.lessonId}')" title="Modifica lezione" aria-label="Modifica lezione">
                      <span class="material-symbols-outlined">edit</span>
                    </button>
                    <button class="month-icon-action danger" type="button" onclick="deleteLesson('${entry.lessonId}')" title="Elimina lezione" aria-label="Elimina lezione">
                      <span class="material-symbols-outlined">delete</span>
                    </button>
                  </div>
                `
                : '';

              return `
                <li class="month-lesson-item ${entry.planned ? 'planned' : 'saved'}">
                  <div class="month-lesson-main">
                    <span class="month-lesson-date">${escapeHtml(entry.dateLabel)}</span>
                    <div class="month-lesson-copy">
                      <div class="month-lesson-head">
                        <p class="month-lesson-title">${escapeHtml(entry.title)}</p>
                        ${actionHtml}
                      </div>
                      <p class="month-lesson-meta">${escapeHtml(entry.category)}</p>
                    </div>
                  </div>
                </li>
              `;
            })
            .join('')}
        </ul>
      </article>
    `
    )
    .join('');
}

function renderCategoryFilters() {
  const container = document.getElementById('category-filters');
  if (!container) return;

  const categories = [...new Set(lessons.map(lesson => lesson.category))].sort((a, b) =>
    a.localeCompare(b, 'it')
  );

  const chips = [{ value: 'all', label: 'Tutte' }, ...categories.map(cat => ({ value: cat, label: cat }))];

  container.innerHTML = chips
    .map(
      chip =>
        `<button class="chip-btn ${chip.value === currentCategory ? 'active' : ''}" type="button" data-category="${escapeHtml(
          chip.value
        )}">${escapeHtml(chip.label)}</button>`
    )
    .join('');

  container.querySelectorAll('.chip-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      currentCategory = btn.dataset.category || 'all';
      saveUiPrefs();
      renderCategoryFilters();
      renderLessons();
    });
  });
}

function renderCategoriesSection() {
  const container = document.getElementById('categories-list');
  if (!container) return;

  const map = lessons.reduce((acc, lesson) => {
    if (!acc[lesson.category]) {
      acc[lesson.category] = { count: 0, updatedAt: lesson.updatedAt };
    }

    acc[lesson.category].count += 1;
    if (new Date(lesson.updatedAt) > new Date(acc[lesson.category].updatedAt)) {
      acc[lesson.category].updatedAt = lesson.updatedAt;
    }

    return acc;
  }, {});

  const categories = Object.entries(map).sort((a, b) => a[0].localeCompare(b[0], 'it'));

  if (categories.length === 0) {
    container.innerHTML = `
      <div class="card resource-card">
        <h3 class="resource-title">Nessuna categoria</h3>
        <p class="resource-meta">Aggiungi lezioni per generare le categorie in automatico.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = categories
    .map(([category, details]) => {
      return `
        <article class="card resource-card">
          <div class="resource-header">
            <div class="resource-icon-container notes">
              <span class="material-symbols-outlined">folder_open</span>
            </div>
            <span class="resource-category-tag">${details.count} lezioni</span>
          </div>
          <h3 class="resource-title">${escapeHtml(category)}</h3>
          <p class="resource-meta">Ultimo aggiornamento: ${formatDate(details.updatedAt)}</p>
          <button class="btn-secondary category-jump-btn" type="button" data-category="${escapeHtml(category)}">Mostra lezioni</button>
        </article>
      `;
    })
    .join('');

  container.querySelectorAll('.category-jump-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const category = btn.dataset.category || 'all';
      filterByCategory(category);
    });
  });
}

function getAggregatedGlossary() {
  const fromLessons = lessons.flatMap(lesson =>
    (lesson.glossary || []).map(item => ({
      id: item.id || createId(),
      term: item.term || '',
      definition: item.definition || '',
      source: item.source || 'Lezione',
      sourceLessonId: lesson.lessonId,
      sourceLessonTitle: lesson.lessonTitle || 'Lezione',
      status: item.status || entryStatus(!isEmptyValue(item.term))
    }))
  );
  const manual = (sharedKnowledge.glossary || []).map(item => ({
    id: item.id || createId(),
    term: item.term || '',
    definition: item.definition || '',
    source: item.source || 'Manuale',
    sourceLessonId: item.sourceLessonId || '',
    sourceLessonTitle: item.sourceLessonTitle || '',
    status: item.status || entryStatus(!isEmptyValue(item.term))
  }));
    return [...manual, ...fromLessons].map(item => ({
      ...item,
      status: item.status || entryStatus(!isEmptyValue(item.term))
    }));
}

function getAggregatedQa() {
  const fromLessons = lessons.flatMap(lesson =>
    (lesson.questionsAnswers || []).map(item => ({
      id: item.id || createId(),
      question: item.question || '',
      answer: item.answer || '',
      source: item.source || 'Lezione',
      sourceLessonId: lesson.lessonId,
      sourceLessonTitle: lesson.lessonTitle || 'Lezione',
      status: item.status || entryStatus(!isEmptyValue(item.question))
    }))
  );
  const manual = (sharedKnowledge.qa || []).map(item => ({
    id: item.id || createId(),
    question: item.question || '',
    answer: item.answer || '',
    source: item.source || 'Manuale',
    sourceLessonId: item.sourceLessonId || '',
    sourceLessonTitle: item.sourceLessonTitle || '',
    status: item.status || entryStatus(!isEmptyValue(item.question))
  }));
    return [...manual, ...fromLessons].map(item => ({
      ...item,
      status: item.status || entryStatus(!isEmptyValue(item.question))
    }));
}

function getAggregatedExercises() {
  const fromLessons = lessons.flatMap(lesson =>
    (lesson.exercises || []).map(item => ({
      id: item.id || createId(),
      delivery: item.delivery || '',
      githubLink: item.githubLink || '',
      source: item.source || 'Lezione',
      sourceLessonId: lesson.lessonId,
      sourceLessonTitle: lesson.lessonTitle || 'Lezione',
      status: item.status || entryStatus(!isEmptyValue(item.delivery) || !isEmptyValue(item.githubLink))
    }))
  );
  const manual = (sharedKnowledge.exercises || []).map(item => ({
    id: item.id || createId(),
    delivery: item.delivery || '',
    githubLink: item.githubLink || '',
    source: item.source || 'Manuale',
    sourceLessonId: item.sourceLessonId || '',
    sourceLessonTitle: item.sourceLessonTitle || '',
    status: item.status || entryStatus(!isEmptyValue(item.delivery) || !isEmptyValue(item.githubLink))
  }));
    return [...manual, ...fromLessons].map(item => ({
      ...item,
      status: item.status || entryStatus(!isEmptyValue(item.delivery) || !isEmptyValue(item.githubLink))
    }));
}

function renderStatusBadge(status) {
  return status === 'da-completare'
    ? '<span class="tag-item js">Da completare</span>'
    : '<span class="tag-item backend">Completo</span>';
}

function editSharedEntry(type, id) {
  const collection = sharedKnowledge[type];
  if (!Array.isArray(collection)) return;

  const target = collection.find(item => item.id === id);
  if (!target) return;

  if (type === 'glossary') {
    const nextTerm = prompt('Termine', target.term || '');
    if (nextTerm === null) return;
    const nextDefinition = prompt('Definizione', target.definition || '');
    if (nextDefinition === null) return;
    target.term = nextTerm.trim();
    target.definition = nextDefinition.trim();
    target.status = entryStatus(!isEmptyValue(target.term));
  }

  if (type === 'qa') {
    const nextQuestion = prompt('Domanda', target.question || '');
    if (nextQuestion === null) return;
    const nextAnswer = prompt('Risposta', target.answer || '');
    if (nextAnswer === null) return;
    target.question = nextQuestion.trim();
    target.answer = nextAnswer.trim();
    target.status = entryStatus(!isEmptyValue(target.question));
  }

  if (type === 'exercises') {
    const nextDelivery = prompt('Consegna esercizio', target.delivery || '');
    if (nextDelivery === null) return;
    const nextLink = prompt('Link GitHub', target.githubLink || '');
    if (nextLink === null) return;
    target.delivery = nextDelivery.trim();
    target.githubLink = nextLink.trim();
    target.status = entryStatus(!isEmptyValue(target.delivery) || !isEmptyValue(target.githubLink));
  }

  target.updatedAt = new Date().toISOString();
  saveSharedKnowledge();
  renderSharedSections();
}

function renderSharedSections() {
  const glossaryContainer = document.getElementById('shared-glossary-list');
  const qaContainer = document.getElementById('shared-qa-list');
  const exerciseContainer = document.getElementById('shared-exercises-list');

  if (glossaryContainer) {
    const glossary = getAggregatedGlossary();
    glossaryContainer.innerHTML = glossary.length
      ? `<ul class="prose-list">${glossary
          .map(item => {
            const canEdit = item.source === 'Manuale';
            return `<li>
              <strong>${escapeHtml(item.term || 'Termine da completare')}</strong>: ${escapeHtml(item.definition || 'Da completare')}
              <br/><small>${escapeHtml(item.sourceLessonTitle || item.source)}</small>
              ${renderStatusBadge(item.status)}
              ${canEdit ? `<button class="btn-outline" type="button" onclick="editSharedEntry('glossary','${item.id}')">Completa</button>` : ''}
            </li>`;
          })
          .join('')}</ul>`
      : '<p>Nessun termine disponibile.</p>';
  }

  if (qaContainer) {
    const qa = getAggregatedQa();
    qaContainer.innerHTML = qa.length
      ? `<ul class="prose-list">${qa
          .map(item => {
            const canEdit = item.source === 'Manuale';
            return `<li>
              <strong>D:</strong> ${escapeHtml(item.question || 'Domanda da completare')}<br/>
              <strong>R:</strong> ${escapeHtml(item.answer || 'Da completare')}
              <br/><small>${escapeHtml(item.sourceLessonTitle || item.source)}</small>
              ${renderStatusBadge(item.status)}
              ${canEdit ? `<button class="btn-outline" type="button" onclick="editSharedEntry('qa','${item.id}')">Completa</button>` : ''}
            </li>`;
          })
          .join('')}</ul>`
      : '<p>Nessuna domanda/risposta disponibile.</p>';
  }

  if (exerciseContainer) {
    const exercises = getAggregatedExercises();
    exerciseContainer.innerHTML = exercises.length
      ? `<ul class="prose-list">${exercises
          .map(item => {
            const canEdit = item.source === 'Manuale';
            const safeLink = escapeHtml(item.githubLink || '');
            const linkHtml = safeLink
              ? `<a href="${safeLink}" target="_blank" rel="noreferrer noopener">GitHub</a>`
              : 'Da completare';
            return `<li>
              <strong>Consegna:</strong> ${escapeHtml(item.delivery || 'Da completare')}<br/>
              <strong>Soluzione:</strong> ${linkHtml}
              <br/><small>${escapeHtml(item.sourceLessonTitle || item.source)}</small>
              ${renderStatusBadge(item.status)}
              ${canEdit ? `<button class="btn-outline" type="button" onclick="editSharedEntry('exercises','${item.id}')">Completa</button>` : ''}
            </li>`;
          })
          .join('')}</ul>`
      : '<p>Nessun esercizio disponibile.</p>';
  }
}

function setupSharedForms() {
  document.getElementById('add-manual-glossary-btn')?.addEventListener('click', () => {
    const termInput = document.getElementById('manual-glossary-term');
    const definitionInput = document.getElementById('manual-glossary-definition');
    const term = termInput?.value.trim() || '';
    const definition = definitionInput?.value.trim() || '';
    if (!term) return;

    sharedKnowledge.glossary.unshift({
      id: createId(),
      term,
      definition,
      source: 'Manuale',
      status: entryStatus(!isEmptyValue(term))
    });
    saveSharedKnowledge();
    if (termInput) termInput.value = '';
    if (definitionInput) definitionInput.value = '';
    renderSharedSections();
  });

  document.getElementById('add-manual-qa-btn')?.addEventListener('click', () => {
    const questionInput = document.getElementById('manual-qa-question');
    const answerInput = document.getElementById('manual-qa-answer');
    const question = questionInput?.value.trim() || '';
    const answer = answerInput?.value.trim() || '';
    if (!question) return;

    sharedKnowledge.qa.unshift({
      id: createId(),
      question,
      answer,
      source: 'Manuale',
      status: entryStatus(!isEmptyValue(question))
    });
    saveSharedKnowledge();
    if (questionInput) questionInput.value = '';
    if (answerInput) answerInput.value = '';
    renderSharedSections();
  });

  document.getElementById('add-manual-exercise-btn')?.addEventListener('click', () => {
    const deliveryInput = document.getElementById('manual-exercise-delivery');
    const linkInput = document.getElementById('manual-exercise-link');
    const delivery = deliveryInput?.value.trim() || '';
    const githubLink = linkInput?.value.trim() || '';
    if (!delivery && !githubLink) return;

    sharedKnowledge.exercises.unshift({
      id: createId(),
      delivery,
      githubLink,
      source: 'Manuale',
      status: entryStatus(!isEmptyValue(delivery) || !isEmptyValue(githubLink))
    });
    saveSharedKnowledge();
    if (deliveryInput) deliveryInput.value = '';
    if (linkInput) linkInput.value = '';
    renderSharedSections();
  });
}

function editLesson(lessonId) {
  const target = lessons.find(lesson => lesson.lessonId === lessonId);
  if (!target) return;

  const nextTitle = prompt('Nuovo titolo lezione:', target.lessonTitle);
  if (!nextTitle || !nextTitle.trim()) return;

  const nextCategory = prompt('Nuova categoria:', target.category);
  if (!nextCategory || !nextCategory.trim()) return;

  const nextNotes = prompt('Appunti principali (una riga):', target.notes.join(' | '));
  if (!nextNotes || !nextNotes.trim()) return;

  lessons = lessons.map(lesson =>
    lesson.lessonId === lessonId
      ? {
          ...lesson,
          lessonTitle: nextTitle.trim(),
          category: nextCategory.trim(),
          notes: nextNotes
            .split('|')
            .map(n => n.trim())
            .filter(Boolean),
          updatedAt: new Date().toISOString()
        }
      : lesson
  );

  saveLessons();
  renderCategoryFilters();
  renderCategoriesSection();
  renderSharedSections();
  renderLessons();
}

function deleteLesson(lessonId) {
  const target = lessons.find(lesson => lesson.lessonId === lessonId);
  if (!target) return;

  const confirmed = confirm(`Eliminare la lezione "${target.lessonTitle}"?`);
  if (!confirmed) return;

  lessons = lessons.filter(lesson => lesson.lessonId !== lessonId);

  if (currentCategory !== 'all' && !lessons.some(lesson => lesson.category === currentCategory)) {
    currentCategory = 'all';
  }

  saveLessons();
  saveUiPrefs();
  renderCategoryFilters();
  renderCategoriesSection();
  renderSharedSections();
  renderLessons();
}

function filterByCategory(category) {
  currentCategory = category;
  saveUiPrefs();
  renderCategoryFilters();
  switchTab('Notes');
  renderLessons();
}

function getFormValues() {
  const lessonDate = document.getElementById('lesson-date')?.value || '';
  const title = document.getElementById('lesson-title')?.value.trim() || '';
  const category = document.getElementById('lesson-category')?.value || 'Sviluppo Frontend';
  const slideLink = document.getElementById('lesson-slide-link')?.value.trim() || '';
  const qaText = document.getElementById('lesson-qa')?.value || '';
  const glossaryText = document.getElementById('lesson-glossary')?.value || '';
  const exercisesText = document.getElementById('lesson-exercises')?.value || '';
  const deepLinksText = document.getElementById('lesson-deep-links')?.value || '';
  const rawTags = document.getElementById('lesson-tags')?.value || '';
  const notesText = document.getElementById('lesson-notes')?.value.trim() || '';

  return {
    lessonDate,
    title,
    category,
    slideLink,
    questionsAnswers: parsePairs(qaText).map(item => ({
      question: item.left,
      answer: item.right
    })),
    glossary: parsePairs(glossaryText).map(item => ({
      term: item.left,
      definition: item.right
    })),
    exercises: parsePairs(exercisesText).map(item => ({
      delivery: item.left,
      githubLink: item.right
    })),
    deepLinks: parseLines(deepLinksText),
    tags: rawTags
      .split(',')
      .map(tag => tag.trim().toLowerCase())
      .filter(Boolean),
    notesText
  };
}

function clearForm() {
  const ids = [
    'lesson-date',
    'lesson-title',
    'lesson-slide-link',
    'lesson-qa',
    'lesson-glossary',
    'lesson-exercises',
    'lesson-deep-links',
    'lesson-tags',
    'lesson-notes'
  ];
  ids.forEach(id => {
    const input = document.getElementById(id);
    if (input) input.value = '';
  });
  const transcriptionInput = document.getElementById('lesson-transcription-file');
  if (transcriptionInput) transcriptionInput.value = '';

  const category = document.getElementById('lesson-category');
  if (category) category.selectedIndex = 0;

  setRating(3);
}

async function addLesson() {
  const values = getFormValues();
  if (!values.lessonDate || !values.title) {
    alert('Inserisci almeno data lezione e titolo.');
    return;
  }

  const transcriptionText = await readTextFile(document.getElementById('lesson-transcription-file'));

  const now = new Date().toISOString();
  const lesson = {
    lessonId: crypto.randomUUID(),
    lessonDate: values.lessonDate,
    lessonTitle: values.title,
    category: values.category,
    slideLink: values.slideLink,
    transcriptionText,
    questionsAnswers: values.questionsAnswers.map(item => ({
      id: createId(),
      question: item.question,
      answer: item.answer,
      status: entryStatus(!isEmptyValue(item.question))
    })),
    glossary: values.glossary.map(item => ({
      id: createId(),
      term: item.term,
      definition: item.definition,
      status: entryStatus(!isEmptyValue(item.term))
    })),
    exercises: values.exercises.map(item => ({
      id: createId(),
      delivery: item.delivery,
      githubLink: item.githubLink,
      status: entryStatus(!isEmptyValue(item.delivery) || !isEmptyValue(item.githubLink))
    })),
    deepLinks: values.deepLinks,
    tags: values.tags,
    importance: currentRating,
    notes: values.notesText
      ? values.notesText
          .split('\n')
          .map(line => line.trim())
          .filter(Boolean)
      : [],
    createdAt: now,
    updatedAt: now
  };

  lessons.unshift(lesson);
  saveLessons();
  renderCategoryFilters();
  renderCategoriesSection();
  renderSharedSections();
  renderLessons();
  clearForm();
  togglePanel(false);
}

function setRating(value) {
  currentRating = value;
  const stars = document.querySelectorAll('#importance-rating .star');
  stars.forEach(star => {
    const starIndex = Number(star.getAttribute('data-index'));
    if (starIndex <= value) {
      star.classList.add('active');
      star.style.fontVariationSettings = "'FILL' 1";
    } else {
      star.classList.remove('active');
      star.style.fontVariationSettings = "'FILL' 0";
    }
  });

  const text = document.getElementById('rating-text');
  if (text) text.textContent = `${value}/5 Importanza`;
}

function setupRating() {
  const stars = document.querySelectorAll('#importance-rating .star');
  stars.forEach(star => {
    star.addEventListener('click', () => {
      const index = Number(star.getAttribute('data-index'));
      setRating(index);
    });
  });
}

function setupSortButtons() {
  const sortButtons = document.querySelectorAll('.toggle-group .toggle-btn');
  sortButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      sortButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentSort = btn.dataset.sort || 'recent';
      saveUiPrefs();
      renderLessons();
    });
  });
}

function syncSortUi() {
  const sortButtons = document.querySelectorAll('.toggle-group .toggle-btn');
  sortButtons.forEach(btn => {
    const isActive = (btn.dataset.sort || 'recent') === currentSort;
    btn.classList.toggle('active', isActive);
  });
}

window.editLesson = editLesson;
window.deleteLesson = deleteLesson;
window.filterByCategory = filterByCategory;

document.addEventListener('DOMContentLoaded', () => {
  loadLessons();
  loadSharedKnowledge();
  loadUiPrefs();
  setupRating();
  setupSortButtons();
  setupSharedForms();

  document.getElementById('save-lesson-btn')?.addEventListener('click', () => {
    addLesson();
  });

  const activeTab = sessionStorage.getItem('study_active_tab') || 'Notes';
  switchTab(activeTab);
  sessionStorage.removeItem('study_active_tab');
  setRating(3);

  syncSortUi();
  renderCategoryFilters();
  renderCategoriesSection();
  renderSharedSections();
  renderLessons();
});
