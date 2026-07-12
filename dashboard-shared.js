/**
 * Shared knowledge sections (Glossary, Q&A, Exercises).
 */
(function initDashboardShared(globalScope) {
  const { createId, escapeHtml } = globalScope.StudyCommon;
  const {
    getState,
    isEmptyValue,
    entryStatus,
    isPendingStatus,
    mergeUniqueById,
    saveSharedKnowledge,
  } = globalScope.DashboardStorage;

  function getAggregatedGlossary() {
    const state = getState();
    const fromLessons = state.lessons.flatMap((lesson) =>
      (lesson.glossary || []).map((item) => ({
        id: item.id || createId(),
        term: item.term || '',
        definition: item.definition || '',
        source: item.source || 'Lezione',
        sourceLessonId: lesson.lessonId,
        sourceLessonTitle: lesson.lessonTitle || 'Lezione',
        status:
          item.status || entryStatus(!isEmptyValue(item.term) && !isEmptyValue(item.definition)),
      }))
    );
    const manual = (state.sharedKnowledge.glossary || []).map((item) => ({
      id: item.id || createId(),
      term: item.term || '',
      definition: item.definition || '',
      source: item.source || 'Manuale',
      sourceLessonId: item.sourceLessonId || '',
      sourceLessonTitle: item.sourceLessonTitle || '',
      status:
        item.status || entryStatus(!isEmptyValue(item.term) && !isEmptyValue(item.definition)),
    }));
    return mergeUniqueById([...manual, ...fromLessons]).map((item) => ({
      ...item,
      status: entryStatus(!isEmptyValue(item.term) && !isEmptyValue(item.definition)),
    }));
  }

  function getAggregatedQa() {
    const state = getState();
    const fromLessons = state.lessons.flatMap((lesson) =>
      (lesson.questionsAnswers || []).map((item) => ({
        id: item.id || createId(),
        question: item.question || '',
        answer: item.answer || '',
        source: item.source || 'Lezione',
        sourceLessonId: lesson.lessonId,
        sourceLessonTitle: lesson.lessonTitle || 'Lezione',
        status:
          item.status || entryStatus(!isEmptyValue(item.question) && !isEmptyValue(item.answer)),
      }))
    );
    const manual = (state.sharedKnowledge.qa || []).map((item) => ({
      id: item.id || createId(),
      question: item.question || '',
      answer: item.answer || '',
      source: item.source || 'Manuale',
      sourceLessonId: item.sourceLessonId || '',
      sourceLessonTitle: item.sourceLessonTitle || '',
      status:
        item.status || entryStatus(!isEmptyValue(item.question) && !isEmptyValue(item.answer)),
    }));
    return mergeUniqueById([...manual, ...fromLessons]).map((item) => ({
      ...item,
      status: entryStatus(!isEmptyValue(item.question) && !isEmptyValue(item.answer)),
    }));
  }

  function getAggregatedExercises() {
    const state = getState();
    const fromLessons = state.lessons.flatMap((lesson) =>
      (lesson.exercises || []).map((item) => ({
        id: item.id || createId(),
        delivery: item.delivery || '',
        githubLink: item.githubLink || '',
        source: item.source || 'Lezione',
        sourceLessonId: lesson.lessonId,
        sourceLessonTitle: lesson.lessonTitle || 'Lezione',
        status:
          item.status ||
          entryStatus(!isEmptyValue(item.delivery) || !isEmptyValue(item.githubLink)),
      }))
    );
    const manual = (state.sharedKnowledge.exercises || []).map((item) => ({
      id: item.id || createId(),
      delivery: item.delivery || '',
      githubLink: item.githubLink || '',
      source: item.source || 'Manuale',
      sourceLessonId: item.sourceLessonId || '',
      sourceLessonTitle: item.sourceLessonTitle || '',
      status:
        item.status || entryStatus(!isEmptyValue(item.delivery) || !isEmptyValue(item.githubLink)),
    }));
    return [...manual, ...fromLessons].map((item) => ({
      ...item,
      status:
        item.status || entryStatus(!isEmptyValue(item.delivery) || !isEmptyValue(item.githubLink)),
    }));
  }

  function renderStatusBadge(status) {
    return isPendingStatus(status)
      ? '<span class="tag-item js">Da completare</span>'
      : '<span class="tag-item backend">Completo</span>';
  }

  function editSharedEntry(type, id) {
    const state = getState();
    const collection = state.sharedKnowledge[type];
    if (!Array.isArray(collection)) return;

    const target = collection.find((item) => item.id === id);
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
      target.status = entryStatus(
        !isEmptyValue(target.delivery) || !isEmptyValue(target.githubLink)
      );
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
            .map((item) => {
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
            .map((item) => {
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
            .map((item) => {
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
      const state = getState();
      const termInput = document.getElementById('manual-glossary-term');
      const definitionInput = document.getElementById('manual-glossary-definition');
      const term = termInput?.value.trim() || '';
      const definition = definitionInput?.value.trim() || '';
      if (!term) return;

      state.sharedKnowledge.glossary.unshift({
        id: createId(),
        term,
        definition,
        source: 'Manuale',
        status: entryStatus(!isEmptyValue(term) && !isEmptyValue(definition)),
      });
      saveSharedKnowledge();
      if (termInput) termInput.value = '';
      if (definitionInput) definitionInput.value = '';
      renderSharedSections();
    });

    document.getElementById('add-manual-qa-btn')?.addEventListener('click', () => {
      const state = getState();
      const questionInput = document.getElementById('manual-qa-question');
      const answerInput = document.getElementById('manual-qa-answer');
      const question = questionInput?.value.trim() || '';
      const answer = answerInput?.value.trim() || '';
      if (!question) return;

      state.sharedKnowledge.qa.unshift({
        id: createId(),
        question,
        answer,
        source: 'Manuale',
        status: entryStatus(!isEmptyValue(question) && !isEmptyValue(answer)),
      });
      saveSharedKnowledge();
      if (questionInput) questionInput.value = '';
      if (answerInput) answerInput.value = '';
      renderSharedSections();
    });

    document.getElementById('add-manual-exercise-btn')?.addEventListener('click', () => {
      const state = getState();
      const deliveryInput = document.getElementById('manual-exercise-delivery');
      const linkInput = document.getElementById('manual-exercise-link');
      const delivery = deliveryInput?.value.trim() || '';
      const githubLink = linkInput?.value.trim() || '';
      if (!delivery && !githubLink) return;

      state.sharedKnowledge.exercises.unshift({
        id: createId(),
        delivery,
        githubLink,
        source: 'Manuale',
        status: entryStatus(!isEmptyValue(delivery) || !isEmptyValue(githubLink)),
      });
      saveSharedKnowledge();
      if (deliveryInput) deliveryInput.value = '';
      if (linkInput) linkInput.value = '';
      renderSharedSections();
    });
  }

  globalScope.DashboardShared = {
    getAggregatedGlossary,
    getAggregatedQa,
    getAggregatedExercises,
    renderStatusBadge,
    editSharedEntry,
    renderSharedSections,
    setupSharedForms,
  };

  globalScope.editSharedEntry = editSharedEntry;
})(window);
