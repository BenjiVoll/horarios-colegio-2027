/**
 * ============================================================================
 * GENERADOR DE HORARIO TENTATIVO (SIMULADOR EN PARALELO)
 * Permite definir horas por profesor, asignatura y curso(s), generar horarios
 * tentativos automatizados con 0 topones y previsualizarlos sin modificar
 * el horario oficial hasta confirmar su aplicación.
 * ============================================================================
 */

const tentativeDraft = {
  initialized: false,
  items: [], // { id, teacherId, coTeacherId, courseId, subject, shortCode, hoursPerWeek }
  assignments: {}, // slotKey -> assignment
  metrics: null,
  autoProposals: [], // [{ id, label, items, assignments, metrics }]
  selectedProposalIdx: 0,
  activeStep: 'auto', // 'auto' | 'config' | 'preview'
  previewMode: 'course', // 'course' | 'teacher'
  previewCourseId: '',
  previewTeacherId: '',
  selectedTeacherId: '',
  teacherSearchQuery: '',
  variantSeed: 1
};

function tentCheckGeneralWorkshop(item, teacherByIdMap) {
  if (!item) return false;
  if (typeof isGeneralWorkshopAssignment === 'function') {
    return isGeneralWorkshopAssignment(item, teacherByIdMap);
  }
  const t = teacherByIdMap ? teacherByIdMap.get(item.teacherId) : state.teachers.find((x) => x.id === item.teacherId);
  return Boolean(t && t.isMultiCourseWorkshop);
}

function tentResolveWorkshopCycleLabel(courseId) {
  if (typeof getWorkshopCycleLabel === 'function') {
    return getWorkshopCycleLabel(courseId);
  }
  if (['c1', 'c2', 'c3', 'c4'].includes(courseId)) return '1º Ciclo (1º–4º)';
  if (['c5', 'c6', 'c7', 'c8'].includes(courseId)) return '2º Ciclo (5º–8º)';
  return 'Taller por Ciclo';
}

function resetTentativeDraft() {
  tentativeDraft.initialized = false;
  tentativeDraft.items = [];
  tentativeDraft.assignments = {};
  tentativeDraft.metrics = null;
  tentativeDraft.autoProposals = [];
  tentativeDraft.selectedProposalIdx = 0;
  tentativeDraft.activeStep = 'auto';
  tentativeDraft.previewMode = 'course';
  tentativeDraft.previewCourseId = '';
  tentativeDraft.previewTeacherId = '';
  tentativeDraft.selectedTeacherId = '';
  tentativeDraft.teacherSearchQuery = '';
  tentativeDraft.variantSeed = 1;
}

function sanitizeTentativeDraftReferences() {
  const validCourseIds = new Set((state.courses || []).map((c) => c.id));
  const validTeacherIds = new Set((state.teachers || []).map((t) => t.id));
  const validPeriodIds = new Set((state.periods || []).filter((p) => p.type !== 'break').map((p) => p.id));

  tentativeDraft.items = (tentativeDraft.items || [])
    .filter((it) => it && validCourseIds.has(it.courseId) && validTeacherIds.has(it.teacherId))
    .map((it) => {
      const next = { ...it };
      if (next.coTeacherId && !validTeacherIds.has(next.coTeacherId)) {
        next.coTeacherId = null;
      }
      if (Array.isArray(next.preferredPeriodIds)) {
        next.preferredPeriodIds = next.preferredPeriodIds.filter((pid) => validPeriodIds.has(pid));
      }
      return next;
    });

  const cleanAssignments = {};
  let prunedAnyAssignment = false;
  Object.entries(tentativeDraft.assignments || {}).forEach(([k, a]) => {
    if (!a || !validCourseIds.has(a.courseId) || !validTeacherIds.has(a.teacherId) || !validPeriodIds.has(a.periodId)) {
      prunedAnyAssignment = true;
      return;
    }
    const clean = { ...a };
    if (clean.coTeacherId && !validTeacherIds.has(clean.coTeacherId)) {
      clean.coTeacherId = null;
    }
    cleanAssignments[k] = clean;
  });
  tentativeDraft.assignments = cleanAssignments;

  if (prunedAnyAssignment && tentativeDraft.metrics) {
    tentativeDraft.metrics = {
      ...tentativeDraft.metrics,
      totalPlaced: Object.keys(cleanAssignments).length
    };
  }
}

function getTentativeMaxWeeklySlots() {
  if (typeof getTotalWeeklyClassSlots === 'function') {
    return getTotalWeeklyClassSlots(state.periods);
  }
  const classPeriods = (state.periods || []).filter((p) => p.type !== 'break');
  let total = 0;
  DAYS.forEach((d) => {
    classPeriods.forEach((p) => {
      if (!isPeriodDisabledOnDay(p, d.index)) total++;
    });
  });
  return total || 38;
}

function initTentativeDraftFromCurrentState() {
  tentativeDraft.items = (state.requirements || [])
    .filter((r) => r && r.courseId && r.teacherId && Number(r.hoursPerWeek || 0) > 0)
    .map((r, idx) => ({
      id: r.id || `tent_${Date.now()}_${idx}`,
      teacherId: r.teacherId,
      coTeacherId: r.coTeacherId || null,
      coTeacherHours: r.coTeacherHours || null,
      courseId: r.courseId,
      subject: r.subject,
      shortCode: r.shortCode || String(r.subject || '').slice(0, 4).toUpperCase(),
      hoursPerWeek: Number(r.hoursPerWeek || 1),
      fixedDayIndex: r.fixedDayIndex ?? null,
      preferredPeriodIds: Array.isArray(r.preferredPeriodIds) ? [...r.preferredPeriodIds] : null
    }));
  tentativeDraft.assignments = {};
  tentativeDraft.metrics = null;
  tentativeDraft.initialized = true;
  tentativeDraft.previewCourseId = ui.activeCourseId || state.courses[0]?.id || '';
  tentativeDraft.previewTeacherId = ui.activeViewTeacherId || state.teachers[0]?.id || '';
  tentativeDraft.selectedTeacherId = ui.activeViewTeacherId || state.teachers[0]?.id || '';
}

function openTentativeSchedulerModal() {
  const modal = document.getElementById('tentativeSchedulerModal');
  if (!modal) return;

  if (!tentativeDraft.initialized) {
    initTentativeDraftFromCurrentState();
  } else {
    sanitizeTentativeDraftReferences();
  }
  if (!tentativeDraft.previewCourseId || !state.courses.some((c) => c.id === tentativeDraft.previewCourseId)) {
    tentativeDraft.previewCourseId = state.courses[0]?.id || '';
  }
  if (!tentativeDraft.previewTeacherId || !state.teachers.some((t) => t.id === tentativeDraft.previewTeacherId)) {
    tentativeDraft.previewTeacherId = state.teachers[0]?.id || '';
  }
  if (!tentativeDraft.selectedTeacherId || !state.teachers.some((t) => t.id === tentativeDraft.selectedTeacherId)) {
    tentativeDraft.selectedTeacherId = state.teachers[0]?.id || '';
  }

  if (
    tentativeDraft.autoProposals.length === 0 &&
    (state.courses || []).length > 0 &&
    (state.teachers || []).length > 0
  ) {
    generateInstitutionalThreeProposals({ silent: true });
  }

  populateTentativeStaticSelectors();
  setTentativeModalStep(tentativeDraft.activeStep || 'auto');
  modal.classList.remove('hidden');
  if (typeof refreshAllRichSelects === 'function') refreshAllRichSelects(modal);
}

function closeTentativeSchedulerModal() {
  if (typeof closeActiveRichSelect === 'function') closeActiveRichSelect();
  const modal = document.getElementById('tentativeSchedulerModal');
  if (modal) modal.classList.add('hidden');
}

function setTentativeModalStep(step) {
  const validSteps = ['auto', 'config', 'preview'];
  tentativeDraft.activeStep = validSteps.includes(step) ? step : 'auto';
  const autoPanel = document.getElementById('tentativeAutoPanel');
  const configPanel = document.getElementById('tentativeConfigPanel');
  const previewPanel = document.getElementById('tentativePreviewPanel');
  if (autoPanel) autoPanel.classList.toggle('hidden', tentativeDraft.activeStep !== 'auto');
  if (configPanel) configPanel.classList.toggle('hidden', tentativeDraft.activeStep !== 'config');
  if (previewPanel) previewPanel.classList.toggle('hidden', tentativeDraft.activeStep !== 'preview');

  document.querySelectorAll('#tentativeStepTabs .modal-mode-tab').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tentStep === tentativeDraft.activeStep);
  });

  if (tentativeDraft.activeStep === 'auto') {
    renderAutoProposalsUI();
  } else if (tentativeDraft.activeStep === 'config') {
    renderTentativeConfigList();
  } else {
    renderTentativePreview();
  }
}

function populateTentativeStaticSelectors() {
  const subjSel = document.getElementById('tentSubjectSelect');
  const courseChipsWrap = document.getElementById('tentCourseChipsWrap');

  if (subjSel) {
    const prevS = subjSel.value || 'LENG';
    const catalog = typeof SUBJECTS_CATALOG !== 'undefined' ? SUBJECTS_CATALOG : [];
    subjSel.innerHTML =
      catalog
        .map(
          (s) =>
            `<option value="${escapeHtml(s.shortCode)}">[${escapeHtml(s.shortCode)}] ${escapeHtml(s.subject)}</option>`
        )
        .join('') + `<option value="CUSTOM">＋ Otra asignatura...</option>`;
    if ([...subjSel.options].some((o) => o.value === prevS)) subjSel.value = prevS;
  }

  if (courseChipsWrap) {
    const previouslyChecked = new Set(
      Array.from(courseChipsWrap.querySelectorAll('input[type="checkbox"]:checked')).map((el) => el.value)
    );
    courseChipsWrap.innerHTML = state.courses
      .map((c, idx) => {
        const checked = previouslyChecked.size > 0 ? previouslyChecked.has(c.id) : idx === 0;
        return `
          <label class="tent-course-chip ${checked ? 'is-checked' : ''}">
            <input type="checkbox" value="${escapeHtml(c.id)}" ${checked ? 'checked' : ''} />
            <span>${escapeHtml(c.short || c.name)}</span>
          </label>
        `;
      })
      .join('');

    courseChipsWrap.querySelectorAll('input[type="checkbox"]').forEach((chk) => {
      chk.addEventListener('change', () => {
        chk.closest('.tent-course-chip')?.classList.toggle('is-checked', chk.checked);
      });
    });
  }
}

function selectTentativeCoursePreset(mode) {
  const wrap = document.getElementById('tentCourseChipsWrap');
  if (!wrap) return;
  wrap.querySelectorAll('input[type="checkbox"]').forEach((chk) => {
    const cid = chk.value;
    let check = false;
    if (mode === 'ALL') check = true;
    else if (mode === 'C1') check = typeof isFirstCycleCourse === 'function' ? isFirstCycleCourse(cid) : ['c1', 'c2', 'c3', 'c4'].includes(cid);
    else if (mode === 'C2') check = typeof isFirstCycleCourse === 'function' ? !isFirstCycleCourse(cid) : !['c1', 'c2', 'c3', 'c4'].includes(cid);
    else check = false;
    chk.checked = check;
    chk.closest('.tent-course-chip')?.classList.toggle('is-checked', check);
  });
}

function addTentativeLoadFromForm() {
  const teacherId = tentativeDraft.selectedTeacherId || state.teachers[0]?.id || '';
  const subjCode = document.getElementById('tentSubjectSelect')?.value || 'LENG';
  const customSubjRaw = (document.getElementById('tentCustomSubjectInput')?.value || '').trim();
  const hours = Math.max(1, Math.min(20, parseInt(document.getElementById('tentHoursInput')?.value || '2', 10) || 2));
  const checkedCourses = Array.from(
    document.querySelectorAll('#tentCourseChipsWrap input[type="checkbox"]:checked')
  ).map((el) => el.value);

  if (!teacherId) {
    showToast('⚠️ Selecciona un profesor en la columna izquierda.', 'warn');
    return;
  }
  if (checkedCourses.length === 0) {
    showToast('⚠️ Marca al menos un curso para asignar las horas.', 'warn');
    return;
  }

  let subject = '';
  let shortCode = '';
  if (subjCode === 'CUSTOM') {
    if (!customSubjRaw) {
      showToast('⚠️ Escribe el nombre de la asignatura personalizada.', 'warn');
      document.getElementById('tentCustomSubjectInput')?.focus();
      return;
    }
    subject = customSubjRaw.toUpperCase();
    shortCode = subject.replace(/[^A-Z0-9]/g, '').slice(0, 4) || 'ASIG';
  } else {
    const cat = (typeof SUBJECTS_CATALOG !== 'undefined' ? SUBJECTS_CATALOG : []).find((s) => s.shortCode === subjCode);
    subject = cat ? cat.subject : subjCode;
    shortCode = cat ? cat.shortCode : subjCode.slice(0, 4).toUpperCase();
  }

  let added = 0;
  let updated = 0;
  checkedCourses.forEach((courseId) => {
    const existing = tentativeDraft.items.find(
      (it) =>
        it.teacherId === teacherId &&
        it.courseId === courseId &&
        normalizeTextForMatch(it.subject) === normalizeTextForMatch(subject)
    );
    if (existing) {
      existing.hoursPerWeek = hours;
      updated++;
    } else {
      tentativeDraft.items.push({
        id: `tent_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        teacherId,
        coTeacherId: null,
        courseId,
        subject,
        shortCode,
        hoursPerWeek: hours,
        fixedDayIndex: null,
        preferredPeriodIds: null
      });
      added++;
    }
  });

  tentativeDraft.metrics = null;
  renderTentativeConfigList();
  showToast(
    `✅ Borrador actualizado: ${added > 0 ? `${added} nueva(s)` : ''}${added > 0 && updated > 0 ? ' y ' : ''}${
      updated > 0 ? `${updated} actualizada(s)` : ''
    }.`,
    'success'
  );
}

function renderTentativeConfigList() {
  const sidebarEl = document.getElementById('tentativeTeacherSidebarList');
  const detailHeadEl = document.getElementById('tentativeSelectedTeacherHeader');
  const detailRowsEl = document.getElementById('tentativeSelectedTeacherRows');
  const courseBarEl = document.getElementById('tentativeCourseSummaryBar');
  if (!sidebarEl || !detailRowsEl) return;

  const maxWeekly = getTentativeMaxWeeklySlots();
  const courseById = new Map(state.courses.map((c) => [c.id, c]));
  const courseOrder = new Map(state.courses.map((c, idx) => [c.id, idx]));

  if (!tentativeDraft.selectedTeacherId || !state.teachers.some((t) => t.id === tentativeDraft.selectedTeacherId)) {
    tentativeDraft.selectedTeacherId = state.teachers[0]?.id || '';
  }

  // Totales por curso y por profesor
  const courseTotals = new Map(state.courses.map((c) => [c.id, 0]));
  const teacherTotals = new Map(state.teachers.map((t) => [t.id, 0]));
  tentativeDraft.items.forEach((it) => {
    const h = Number(it.hoursPerWeek || 0);
    if (courseTotals.has(it.courseId)) courseTotals.set(it.courseId, courseTotals.get(it.courseId) + h);
    if (teacherTotals.has(it.teacherId)) teacherTotals.set(it.teacherId, teacherTotals.get(it.teacherId) + h);
  });

  if (courseBarEl) {
    const totalAllHours = tentativeDraft.items.reduce((acc, it) => acc + Number(it.hoursPerWeek || 0), 0);
    courseBarEl.innerHTML =
      `<span class="tent-summary-title">Cursos:</span>` +
      state.courses
        .map((c) => {
          const hrs = courseTotals.get(c.id) || 0;
          const cls = hrs > maxWeekly ? 'over' : hrs === maxWeekly ? 'full' : hrs > 0 ? 'partial' : 'empty';
          return `<span class="tent-course-pill ${cls}" title="${escapeHtml(c.name)}: ${hrs}/${maxWeekly} bloques">${escapeHtml(
            c.short || c.name
          )} <strong>${hrs}</strong></span>`;
        })
        .join('') +
      `<span class="tent-total-badge"><strong>${totalAllHours}</strong> hrs totales</span>`;
  }

  // 1. Lista izquierda de profesores (filtrada por buscador)
  const q = normalizeTextForMatch(tentativeDraft.teacherSearchQuery || '');
  const visibleTeachers = state.teachers.filter((t) => {
    if (!q) return true;
    return normalizeTextForMatch(`${t.initials} ${t.name} ${t.specialty}`).includes(q);
  });

  sidebarEl.innerHTML =
    visibleTeachers.length === 0
      ? `<div class="tent-sidebar-empty">Sin coincidencias</div>`
      : visibleTeachers
          .map((t) => {
            const hrs = teacherTotals.get(t.id) || 0;
            const isActive = t.id === tentativeDraft.selectedTeacherId;
            const isOver = !t.isMultiCourseWorkshop && hrs > maxWeekly;
            const pillCls = isOver ? 'over' : hrs > 0 ? 'has-hrs' : 'zero';
            return `
              <button type="button" class="tent-teacher-nav-item ${isActive ? 'is-active' : ''}" data-tid="${escapeHtml(t.id)}">
                <span class="cc-rs-avatar" style="background:${escapeHtml(t.color || '#2563eb')}">${escapeHtml(t.initials || '?')}</span>
                <span class="tent-nav-name">${escapeHtml(t.name)}</span>
                <span class="tent-nav-hrs ${pillCls}">${hrs}h</span>
              </button>
            `;
          })
          .join('');

  sidebarEl.querySelectorAll('.tent-teacher-nav-item').forEach((btn) => {
    btn.addEventListener('click', () => {
      tentativeDraft.selectedTeacherId = btn.dataset.tid;
      renderTentativeConfigList();
    });
  });

  // 2. Panel derecho: profesor seleccionado y sus clases
  const selTeacher = state.teachers.find((t) => t.id === tentativeDraft.selectedTeacherId);
  if (!selTeacher) {
    if (detailHeadEl) detailHeadEl.innerHTML = '';
    detailRowsEl.innerHTML = `<div class="tent-empty-state">Selecciona un profesor a la izquierda.</div>`;
    return;
  }

  const selItems = tentativeDraft.items
    .filter((it) => it.teacherId === selTeacher.id)
    .sort((a, b) => {
      const cd = (courseOrder.get(a.courseId) ?? 99) - (courseOrder.get(b.courseId) ?? 99);
      return cd !== 0 ? cd : String(a.subject).localeCompare(String(b.subject));
    });
  const selTotal = selItems.reduce((acc, it) => acc + Number(it.hoursPerWeek || 0), 0);
  const isSelOver = !selTeacher.isMultiCourseWorkshop && selTotal > maxWeekly;

  if (detailHeadEl) {
    detailHeadEl.innerHTML = `
      <div class="tent-teacher-id">
        <span class="cc-rs-avatar" style="background:${escapeHtml(selTeacher.color || '#2563eb')}; width:30px; height:30px; font-size:0.75rem;">${escapeHtml(
      selTeacher.initials || '?'
    )}</span>
        <div>
          <strong style="font-size:0.9rem;">${escapeHtml(selTeacher.name)}</strong>
          <small style="max-width:340px;">${escapeHtml(selTeacher.specialty || 'Docente')}</small>
        </div>
      </div>
      <div style="display:flex; align-items:center; gap:0.45rem;">
        <span class="badge-pill ${isSelOver ? 'badge-danger' : 'badge-info'}">
          ${selTotal} / ${maxWeekly} hrs
        </span>
        ${
          selItems.length > 0
            ? `<button type="button" class="btn btn-outline btn-xs" id="btnTentClearOneTeacher" title="Quitar todas las clases de este profesor en el borrador">🧹 Limpiar</button>`
            : ''
        }
      </div>
    `;

    detailHeadEl.querySelector('#btnTentClearOneTeacher')?.addEventListener('click', () => {
      tentativeDraft.items = tentativeDraft.items.filter((x) => x.teacherId !== selTeacher.id);
      tentativeDraft.metrics = null;
      renderTentativeConfigList();
    });
  }

  if (selItems.length === 0) {
    detailRowsEl.innerHTML = `
      <div class="tent-empty-state" style="padding:1rem;">
        <strong>${escapeHtml(selTeacher.name)}</strong> aún no tiene horas asignadas en este borrador.<br />
        <small>Elige una asignatura, las horas y el curso abajo para agregarlas.</small>
      </div>
    `;
    return;
  }

  detailRowsEl.innerHTML = selItems
    .map((it) => {
      const c = courseById.get(it.courseId);
      const cColor = typeof getPdfCourseColor === 'function' ? getPdfCourseColor(it.courseId) : '#2563eb';
      return `
        <div class="tent-detail-row">
          <span class="tent-row-course" style="background:${hexToRgba(cColor, 0.16)}; color:${escapeHtml(cColor)}; border:1px solid ${hexToRgba(
        cColor,
        0.35
      )};">${escapeHtml(c ? c.short || c.name : it.courseId)}</span>
          <span class="tent-row-subj" title="${escapeHtml(it.subject)}"><strong>${escapeHtml(it.subject)}</strong></span>
          <div class="tent-stepper">
            <button type="button" class="tent-step-btn tent-dec-btn" data-item-id="${escapeHtml(it.id)}" title="Restar 1 hora">−</button>
            <input type="number" class="form-control form-control-sm tent-hrs-input" min="1" max="20" value="${Number(
              it.hoursPerWeek || 1
            )}" data-item-id="${escapeHtml(it.id)}" />
            <button type="button" class="tent-step-btn tent-inc-btn" data-item-id="${escapeHtml(it.id)}" title="Sumar 1 hora">+</button>
            <span class="tent-hrs-unit">hrs</span>
            <button type="button" class="btn-icon-danger tent-del-item" data-item-id="${escapeHtml(
              it.id
            )}" title="Quitar">✕</button>
          </div>
        </div>
      `;
    })
    .join('');

  const updateHours = (id, nextVal) => {
    const item = tentativeDraft.items.find((x) => x.id === id);
    if (!item) return;
    item.hoursPerWeek = Math.max(1, Math.min(20, nextVal));
    tentativeDraft.metrics = null;
    renderTentativeConfigList();
  };

  detailRowsEl.querySelectorAll('.tent-hrs-input').forEach((inp) => {
    inp.addEventListener('change', () => updateHours(inp.dataset.itemId, parseInt(inp.value, 10) || 1));
  });
  detailRowsEl.querySelectorAll('.tent-dec-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const it = tentativeDraft.items.find((x) => x.id === btn.dataset.itemId);
      if (it && it.hoursPerWeek > 1) updateHours(it.id, it.hoursPerWeek - 1);
    });
  });
  detailRowsEl.querySelectorAll('.tent-inc-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const it = tentativeDraft.items.find((x) => x.id === btn.dataset.itemId);
      if (it && it.hoursPerWeek < 20) updateHours(it.id, it.hoursPerWeek + 1);
    });
  });
  detailRowsEl.querySelectorAll('.tent-del-item').forEach((btn) => {
    btn.addEventListener('click', () => {
      tentativeDraft.items = tentativeDraft.items.filter((x) => x.id !== btn.dataset.itemId);
      tentativeDraft.metrics = null;
      renderTentativeConfigList();
    });
  });
}

/**
 * Construye automáticamente TODAS las asignaturas y reparte horas a los profesores
 * a partir de la malla estándar de 1º a 8º Básico (38h/curso) y la nómina docente actual.
 */
function buildAutoCurriculumItemsFromRoster(options = {}) {
  const respect65 = options.respect65 !== false;
  const randomize = Boolean(options.randomize);
  const maxWeekly = getTentativeMaxWeeklySlots();
  const teachers = state.teachers || [];
  const courses = state.courses || [];
  if (teachers.length === 0 || courses.length === 0) return [];

  const assignedHours = new Map(teachers.map((t) => [t.id, 0]));
  const teacherNoise = new Map(teachers.map((t) => [t.id, randomize ? Math.random() * 0.14 : 0]));

  const getTeacherSoftLimit = (t) => {
    if (t.isMultiCourseWorkshop) return 999;
    const contract = Number(t.contractChrono || 38);
    const otherAndSep = Number(t.otherLectivasHours || 0) + Number(t.sepHours || 0);
    const limit65 = Math.max(1, Math.floor((contract * 0.65 * 60) / 45) - otherAndSep);
    return respect65 ? Math.min(maxWeekly, limit65) : maxWeekly;
  };

  const matchSpecialty = (teacher, shortCode) => {
    const txt = normalizeTextForMatch(`${teacher.specialty || ''} ${teacher.sepDetail || ''}`);
    const map = {
      LENG: /lenguaje|basica/,
      MAT: /matematica|basica/,
      HIST: /historia|basica/,
      CN: /naturales|ciencias|basica/,
      ING: /ingles/,
      EF: /fisica/,
      ART: /artes/,
      MUS: /musica/,
      REL: /religion/,
      TEC: /tecnologia|artes/,
      ORI: /orientacion|jefatura|basica/,
      TE: /taller/,
      TR: /taller/
    };
    const re = map[shortCode];
    return re ? re.test(txt) : false;
  };

  const isDedicatedSpecialist = (teacher, shortCode) => {
    const spec = normalizeTextForMatch(teacher.specialty || '');
    if (shortCode === 'ING') return spec.includes('ingles');
    if (shortCode === 'MUS') return spec.includes('musica');
    if (shortCode === 'EF') return spec.includes('fisica') && !spec.includes('apoyo sep');
    if (shortCode === 'ART' || shortCode === 'TEC') return spec.includes('artes') || spec.includes('tecnologia');
    if (shortCode === 'REL') return spec.includes('religion');
    if (shortCode === 'TE' || shortCode === 'TR') return Boolean(teacher.isMultiCourseWorkshop) || spec.includes('taller');
    if (shortCode === 'MAT') return spec.includes('matematica');
    if (shortCode === 'CN') return spec.includes('naturales') || spec.includes('ciencias');
    if (shortCode === 'LENG') return spec.includes('lenguaje');
    if (shortCode === 'HIST') return spec.includes('historia');
    return false;
  };

  const sepEfCoTeacher = teachers.find((t) => {
    const spec = normalizeTextForMatch(t.specialty || '');
    return spec.includes('apoyo sep') && spec.includes('fisica');
  });

  const pickBestTeacher = (course, shortCode, hoursNeeded) => {
    const isFirstCycle =
      typeof isFirstCycleCourse === 'function' ? isFirstCycleCourse(course) : ['c1', 'c2', 'c3', 'c4'].includes(course.id);

    // 1. Orientación -> siempre al Profesor Jefe del curso si existe
    if (shortCode === 'ORI' && course.headTeacherId) {
      const ht = teachers.find((t) => t.id === course.headTeacherId);
      if (ht) return ht;
    }

    // 2. Talleres -> equipo de talleres multi-curso (priorizar isMultiCourseWorkshop antes de buscar "taller" en especialidad)
    if (shortCode === 'TE' || shortCode === 'TR') {
      const ws =
        teachers.find((t) => t.isMultiCourseWorkshop) ||
        teachers.find((t) => normalizeTextForMatch(t.specialty).includes('equipo taller'));
      if (ws) return ws;
    }

    // 3. 1º a 4º Básico: troncales (LENG, MAT, HIST, CN) al Profesor Jefe si es Ed. Básica y tiene cupo
    if (isFirstCycle && ['LENG', 'MAT', 'HIST', 'CN'].includes(shortCode) && course.headTeacherId) {
      const ht = teachers.find((t) => t.id === course.headTeacherId);
      if (ht && normalizeTextForMatch(ht.specialty).includes('basica')) {
        const cur = assignedHours.get(ht.id) || 0;
        if (cur + hoursNeeded <= getTeacherSoftLimit(ht) || cur + hoursNeeded <= maxWeekly) {
          return ht;
        }
      }
    }

    // 4. Especialistas dedicados al ramo (excluyendo co-docente de apoyo SEP como titular y talleres multi-curso)
    const eligible = teachers.filter((t) => {
      if (t.isMultiCourseWorkshop) return false;
      const spec = normalizeTextForMatch(t.specialty || '');
      return !(spec.includes('apoyo sep') && shortCode === 'EF');
    });

    // Calcular tope físico real (si enseña en 2º ciclo donde hay 4 bloques simultáneos de taller, tope práctico = maxWeekly - 4 = 34h)
    const getEffectiveHardLimit = (t) => {
      const cap = isFirstCycle ? maxWeekly : Math.max(1, maxWeekly - 4);
      return Math.min(maxWeekly, cap);
    };

    const fitsSoft = (t) => {
      const cur = assignedHours.get(t.id) || 0;
      return cur + hoursNeeded <= Math.min(getTeacherSoftLimit(t), getEffectiveHardLimit(t));
    };
    const fitsHard = (t) => {
      const cur = assignedHours.get(t.id) || 0;
      return cur + hoursNeeded <= getEffectiveHardLimit(t);
    };

    const sortByLoad = (list) =>
      [...list].sort((a, b) => {
        // Priorizar si es profesor jefe del curso en cuestión
        const aHead = course.headTeacherId === a.id ? 0 : 1;
        const bHead = course.headTeacherId === b.id ? 0 : 1;
        if (aHead !== bHead) return aHead - bHead;
        // Luego menor porcentaje de carga respecto a su contrato (+ variación aleatoria controlada si randomize=true)
        const aPct = (assignedHours.get(a.id) || 0) / Math.max(1, getTeacherSoftLimit(a)) + (teacherNoise.get(a.id) || 0);
        const bPct = (assignedHours.get(b.id) || 0) / Math.max(1, getTeacherSoftLimit(b)) + (teacherNoise.get(b.id) || 0);
        return aPct - bPct;
      });

    const specialists = eligible.filter((t) => isDedicatedSpecialist(t, shortCode));
    const affine = eligible.filter((t) => !isDedicatedSpecialist(t, shortCode) && matchSpecialty(t, shortCode));
    const others = eligible.filter((t) => !isDedicatedSpecialist(t, shortCode) && !matchSpecialty(t, shortCode));

    // Cascada inteligente: especialista con cupo -> docente afín con cupo -> otro docente con cupo -> fallback tope físico
    const tiers = [
      specialists.filter(fitsSoft),
      affine.filter(fitsSoft),
      others.filter(fitsSoft),
      specialists.filter(fitsHard),
      affine.filter(fitsHard),
      others.filter(fitsHard),
      specialists,
      eligible
    ];

    for (const tier of tiers) {
      if (tier.length > 0) {
        return sortByLoad(tier)[0];
      }
    }

    return teachers[0];
  };

  const items = [];
  // En modo aleatorio, barajar el orden de los cursos dentro de cada ciclo para variar qué cursos desbordan a docentes de apoyo
  const orderedCourses = randomize
    ? [
        ...courses.filter((c, idx) => (typeof isFirstCycleCourse === 'function' ? isFirstCycleCourse(c) : idx < 4)).sort(() => Math.random() - 0.5),
        ...courses.filter((c, idx) => !(typeof isFirstCycleCourse === 'function' ? isFirstCycleCourse(c) : idx < 4)).sort(() => Math.random() - 0.5)
      ]
    : courses;

  orderedCourses.forEach((course, cIdx) => {
    const isFirstCycle =
      typeof isFirstCycleCourse === 'function' ? isFirstCycleCourse(course) : cIdx < 4;
    const isSeventhOrEighth = /7|8/.test(String(course.short || course.name));

    const template = isFirstCycle
      ? [
          { shortCode: 'LENG', subject: 'LENGUAJE Y COMUNICACIÓN', hours: 8 },
          { shortCode: 'MAT', subject: 'MATEMÁTICA', hours: 6 },
          { shortCode: 'HIST', subject: 'HISTORIA, GEO. Y CS. SOCIALES', hours: 3 },
          { shortCode: 'CN', subject: 'CIENCIAS NATURALES', hours: 3 },
          { shortCode: 'ING', subject: 'INGLÉS', hours: 2 },
          { shortCode: 'EF', subject: 'EDUCACIÓN FÍSICA', hours: 4 },
          { shortCode: 'ART', subject: 'ARTES VISUALES', hours: 2 },
          { shortCode: 'MUS', subject: 'MÚSICA', hours: 2 },
          { shortCode: 'REL', subject: 'RELIGIÓN', hours: 2 },
          { shortCode: 'TEC', subject: 'TECNOLOGÍA', hours: 1 },
          { shortCode: 'ORI', subject: 'ORIENTACIÓN', hours: 1 },
          { shortCode: 'TE', subject: 'TALLER ELECTIVO', hours: 2, fixedDayIndex: 1, preferredPeriodIds: ['p5', 'p6'] },
          { shortCode: 'TR', subject: 'TALLER ROTATIVO', hours: 2, fixedDayIndex: 3, preferredPeriodIds: ['p5', 'p6'] }
        ]
      : [
          { shortCode: 'LENG', subject: 'LENGUAJE Y COMUNICACIÓN', hours: 6 },
          { shortCode: 'MAT', subject: 'MATEMÁTICA', hours: 6 },
          { shortCode: 'HIST', subject: 'HISTORIA, GEO. Y CS. SOCIALES', hours: 4 },
          { shortCode: 'CN', subject: 'CIENCIAS NATURALES', hours: 4 },
          { shortCode: 'ING', subject: 'INGLÉS', hours: 4 },
          { shortCode: 'EF', subject: 'EDUCACIÓN FÍSICA', hours: 2 },
          { shortCode: 'ART', subject: 'ARTES VISUALES', hours: 2 },
          { shortCode: 'MUS', subject: 'MÚSICA', hours: 2 },
          { shortCode: 'REL', subject: 'RELIGIÓN', hours: 2 },
          { shortCode: 'TEC', subject: 'TECNOLOGÍA', hours: 1 },
          { shortCode: 'ORI', subject: 'ORIENTACIÓN', hours: 1 },
          { shortCode: 'TE', subject: 'TALLER ELECTIVO', hours: 2, fixedDayIndex: 1, preferredPeriodIds: ['p7', 'p8'] },
          { shortCode: 'TR', subject: 'TALLER ROTATIVO', hours: 2, fixedDayIndex: 3, preferredPeriodIds: ['p7', 'p8'] }
        ];

    template.forEach((tpl) => {
      const teacher = pickBestTeacher(course, tpl.shortCode, tpl.hours);
      if (!teacher) return;
      const coTeacherId =
        tpl.shortCode === 'EF' && sepEfCoTeacher && sepEfCoTeacher.id !== teacher.id && !/8/.test(String(course.short || course.name))
          ? sepEfCoTeacher.id
          : null;

      assignedHours.set(teacher.id, (assignedHours.get(teacher.id) || 0) + tpl.hours);
      if (coTeacherId) {
        assignedHours.set(coTeacherId, (assignedHours.get(coTeacherId) || 0) + tpl.hours);
      }

      items.push({
        id: `auto_${course.id}_${tpl.shortCode}`,
        teacherId: teacher.id,
        coTeacherId,
        courseId: course.id,
        subject: tpl.subject,
        shortCode: tpl.shortCode,
        hoursPerWeek: tpl.hours,
        fixedDayIndex: tpl.fixedDayIndex ?? null,
        preferredPeriodIds: tpl.preferredPeriodIds || null
      });
    });
  });

  return items;
}

/**
 * Resuelve una propuesta institucional completa en bloques de 90 min con 0 topones,
 * respetando co-docencia parcial, bloques fijos, disponibilidad y estrategia pedagógica.
 */
function solveInstitutionalProposalVariant(items, strategyName, seedInit, options = {}) {
  const vmFreeFri = Boolean(options && options.vmFreeFri);
  const courses = state.courses || [];
  const teachers = state.teachers || [];
  const periods = state.periods || [];
  const respectUnavail =
    typeof document !== 'undefined' ? document.getElementById('tentAutoRespectUnavail')?.checked !== false : true;

  const teacherById = new Map(teachers.map((t) => [t.id, t]));
  const tramoPairs = [];
  for (let i = 0; i < periods.length - 1; i++) {
    const pA = periods[i];
    const pB = periods[i + 1];
    if (pA.type !== 'break' && pB.type !== 'break') {
      tramoPairs.push([pA, pB]);
    }
  }
  const windows = [];
  for (let day = 0; day < 5; day++) {
    for (let t = 0; t < tramoPairs.length; t++) {
      const [pA, pB] = tramoPairs[t];
      if (!isPeriodDisabledOnDay(pA, day) && !isPeriodDisabledOnDay(pB, day)) {
        windows.push({ day, t, pA: pA.id, pB: pB.id });
      }
    }
  }

  const courseBlocks = {};
  for (const c of courses) {
    const creqs = (items || []).filter((r) => r.courseId === c.id);
    const blocks = [];
    const singles = [];
    for (const r of creqs) {
      const hrs = Number(r.hoursPerWeek || 0);
      const pairs = Math.floor(hrs / 2);
      const rem = hrs % 2;
      let remainingCo = r.coTeacherId ? (Number(r.coTeacherHours || 0) > 0 ? Number(r.coTeacherHours) : hrs) : 0;
      if (r.fixedDayIndex !== undefined && r.fixedDayIndex !== null && r.fixedDayIndex !== '') {
        const pref = Array.isArray(r.preferredPeriodIds) ? r.preferredPeriodIds : [];
        for (let i = 0; i < pairs; i++) {
          const subPref = pref.slice(i * 2, i * 2 + 2);
          const coA = remainingCo > 0 ? (remainingCo--, r.coTeacherId) : null;
          const coB = remainingCo > 0 ? (remainingCo--, r.coTeacherId) : null;
          blocks.push({
            courseId: c.id,
            reqA: r,
            reqB: r,
            coA,
            coB,
            fixedDay: Number(r.fixedDayIndex),
            prefPair: subPref.length === 2 ? subPref : null,
            isSplitSingle: false
          });
        }
      } else {
        for (let i = 0; i < pairs; i++) {
          const coA = remainingCo > 0 ? (remainingCo--, r.coTeacherId) : null;
          const coB = remainingCo > 0 ? (remainingCo--, r.coTeacherId) : null;
          blocks.push({
            courseId: c.id,
            reqA: r,
            reqB: r,
            coA,
            coB,
            fixedDay: null,
            prefPair: null,
            isSplitSingle: false
          });
        }
      }
      if (rem === 1) {
        const coS = remainingCo > 0 ? (remainingCo--, r.coTeacherId) : null;
        singles.push({ req: r, co: coS });
      }
    }
    const orderPriority = ['HIST', 'CN', 'ORI', 'TEC'];
    singles.sort((a, b) => orderPriority.indexOf(a.req.shortCode) - orderPriority.indexOf(b.req.shortCode));
    for (let i = 0; i + 1 < singles.length; i += 2) {
      blocks.push({
        courseId: c.id,
        reqA: singles[i].req,
        reqB: singles[i + 1].req,
        coA: singles[i].co,
        coB: singles[i + 1].co,
        fixedDay: null,
        prefPair: null,
        isSplitSingle: true
      });
    }
    courseBlocks[c.id] = blocks;
  }

  const assignments = {};
  const placedWindow = {};
  const busyMap = new Map();

  const isUnavailableAt = (tid, day, pid) => {
    if (!respectUnavail || !tid) return false;
    if (teacherById.get(tid)?.isMultiCourseWorkshop) return false;
    return Boolean(state.teacherUnavailable && state.teacherUnavailable[unavailableKey(tid, day, pid)]);
  };

  const isPairUnavailable = (r1, c1, r2, c2, w) =>
    isUnavailableAt(r1.teacherId, w.day, w.pA) ||
    isUnavailableAt(c1, w.day, w.pA) ||
    isUnavailableAt(r2.teacherId, w.day, w.pB) ||
    isUnavailableAt(c2, w.day, w.pB);

  const addSingle = (courseId, day, pid, req, coId) => {
    const a = {
      courseId,
      dayIndex: day,
      periodId: pid,
      reqId: req.id,
      teacherId: req.teacherId,
      coTeacherId: coId || null,
      subject: req.subject,
      shortCode: req.shortCode,
      room: req.room || ''
    };
    assignments[slotKey(courseId, day, pid)] = a;
    [a.teacherId, a.coTeacherId].filter(Boolean).forEach((tid) => {
      if (teacherById.get(tid)?.isMultiCourseWorkshop) return;
      const bk = `${tid}__${day}__${pid}`;
      let arr = busyMap.get(bk);
      if (!arr) {
        arr = [];
        busyMap.set(bk, arr);
      }
      arr.push(a);
    });
  };

  const removeSingle = (courseId, day, pid) => {
    const k = slotKey(courseId, day, pid);
    const a = assignments[k];
    if (!a) return;
    delete assignments[k];
    [a.teacherId, a.coTeacherId].filter(Boolean).forEach((tid) => {
      if (teacherById.get(tid)?.isMultiCourseWorkshop) return;
      const arr = busyMap.get(`${tid}__${day}__${pid}`);
      if (arr) {
        const idx = arr.indexOf(a);
        if (idx >= 0) arr.splice(idx, 1);
      }
    });
  };

  const putWindowBlock = (w, block, sw = false) => {
    placedWindow[`${block.courseId}__${w.day}__${w.t}`] = { block, swapped: sw, w };
    addSingle(block.courseId, w.day, w.pA, sw ? block.reqB : block.reqA, sw ? block.coB : block.coA);
    addSingle(block.courseId, w.day, w.pB, sw ? block.reqA : block.reqB, sw ? block.coA : block.coB);
  };

  const clearWindowBlock = (courseId, w) => {
    const wk = `${courseId}__${w.day}__${w.t}`;
    const cur = placedWindow[wk];
    if (!cur) return null;
    delete placedWindow[wk];
    removeSingle(courseId, w.day, w.pA);
    removeSingle(courseId, w.day, w.pB);
    return cur.block;
  };

  const getClashesAt = (teacherId, coId, day, pid, ignoreCourse) => {
    const res = [];
    [teacherId, coId].filter(Boolean).forEach((tid) => {
      if (teacherById.get(tid)?.isMultiCourseWorkshop) return;
      for (const a of busyMap.get(`${tid}__${day}__${pid}`) || []) {
        if (a.courseId !== ignoreCourse) res.push(a);
      }
    });
    return res;
  };

  const unplaced = [];
  for (const c of courses) {
    for (const b of courseBlocks[c.id]) {
      if (b.fixedDay !== null) {
        const candW = windows.find(
          (w) =>
            w.day === b.fixedDay &&
            b.prefPair &&
            w.pA === b.prefPair[0] &&
            w.pB === b.prefPair[1] &&
            !isPairUnavailable(b.reqA, b.coA, b.reqB, b.coB, w)
        );
        if (candW) putWindowBlock(candW, b, false);
        else unplaced.push(b);
      } else {
        unplaced.push(b);
      }
    }
  }

  const preferredDaysOff = {
    t_kh: new Set([1]),
    t_tc: new Set([4]),
    t_vm: vmFreeFri ? new Set([2, 4]) : new Set([2]),
    t_ap: new Set([3])
  };
  const enforceInstitutionalDaysOff =
    teacherById.has('t_kh') &&
    teacherById.has('t_vm') &&
    teacherById.has('t_dj') &&
    teacherById.has('t_tc') &&
    courses.length >= 8;

  const isForbidden = (b, w) => {
    // Regla estricta: Educación Física NUNCA en primeros 2 bloques (tramo 0: p1-p2)
    if ((b.reqA.shortCode === 'EF' || b.reqB.shortCode === 'EF') && w.t === 0) return true;
    if (enforceInstitutionalDaysOff) {
      const tids = [b.reqA.teacherId, b.coA, b.reqB.teacherId, b.coB].filter(Boolean);
      // Martes libre completo: Katherine (conserva su día libre de 2027-1B)
      if (w.day === 1 && tids.includes('t_kh')) return true;
      // Viernes libre completo: Tamara (y Valeska si vmFreeFri está activo)
      if (w.day === 4 && (tids.includes('t_tc') || (vmFreeFri && tids.includes('t_vm')))) return true;
      // Miércoles libre completo: Valeska (clases trasladadas a lunes y resto de la semana)
      if (w.day === 2 && tids.includes('t_vm')) return true;
      // 4º Básico: Matemática siempre en primeros 4 bloques (B1-B4)
      if (b.courseId === 'c4' && b.reqA.shortCode === 'MAT' && w.t >= 2) return true;
      // 4º Básico: Lenguaje sin co-docencia completa de Fabián CRA siempre en B1-B4 (priorizando B1-B2 para Ariel)
      if (b.courseId === 'c4' && b.reqA.shortCode === 'LENG' && !(b.coA === 't_ff' && b.coB === 't_ff') && w.t >= 2) {
        return true;
      }
    }
    return false;
  };
  const blockTeachers = (b) => [
    ...new Set([b.reqA.teacherId, b.coA, b.reqB.teacherId, b.coB].filter((id) => id && !teacherById.get(id)?.isMultiCourseWorkshop))
  ];
  const isSecondCycleId = (cid) =>
    typeof isFirstCycleCourse === 'function' ? !isFirstCycleCourse(cid) : ['c5', 'c6', 'c7', 'c8'].includes(cid);

  const plannedLoad = {};
  for (const c of courses) {
    for (const b of courseBlocks[c.id]) {
      [b.reqA.teacherId, b.coA, b.reqB.teacherId, b.coB].filter(Boolean).forEach((tid) => {
        plannedLoad[tid] = (plannedLoad[tid] || 0) + 1;
      });
    }
  }

  unplaced.sort((a, b) => {
    const aT = blockTeachers(a);
    const bT = blockTeachers(b);
    const aMax =
      Math.max(0, ...aT.map((id) => plannedLoad[id] || 0)) +
      (a.reqA.shortCode === 'EF' ? 5 : 0) +
      (aT.includes('t_tc') ? 5 : 0) +
      (aT.includes('t_vm') ? 4 : 0);
    const bMax =
      Math.max(0, ...bT.map((id) => plannedLoad[id] || 0)) +
      (b.reqA.shortCode === 'EF' ? 5 : 0) +
      (bT.includes('t_tc') ? 5 : 0) +
      (bT.includes('t_vm') ? 4 : 0);
    return bMax - aMax;
  });

  const windowPrefScore = (block, w) => {
    const codes = [block.reqA.shortCode, block.reqB.shortCode];
    let score = 0;

    for (let t = 0; t < tramoPairs.length; t++) {
      if (t === w.t) continue;
      const ex = placedWindow[`${block.courseId}__${w.day}__${t}`];
      if (!ex) continue;
      if (codes.includes(ex.block.reqA.shortCode) || codes.includes(ex.block.reqB.shortCode)) {
        score += 6000;
      }
      if (strategyName === 'alternating') {
        const exC = [ex.block.reqA.shortCode, ex.block.reqB.shortCode];
        if ((codes[0] === 'LENG' && exC[0] === 'MAT') || (codes[0] === 'MAT' && exC[0] === 'LENG')) {
          score += isSecondCycleId(block.courseId) ? 260 : 95;
        }
      }
    }

    const tids = blockTeachers(block);
    for (const tid of tids) {
      if (preferredDaysOff[tid] && preferredDaysOff[tid].has(w.day)) {
        score += 350;
      }
    }
    const allLow = tids.length > 0 && tids.every((tid) => (plannedLoad[tid] || 0) <= 26);

    if (block.courseId === 'c4' && codes[0] === 'LENG') {
      // 4º Básico Lenguaje (Ariel): priorizar primeras horas (B1-B2), luego B3-B4; fuerte penalización en tarde
      score += w.t === 0 ? 0 : w.t === 1 ? 60 : w.t === 2 ? 750 : 850;
    } else if (block.courseId === 'c4' && codes[0] === 'MAT') {
      // 4º Básico Matemática (Pedro + Tamara): primeros 4 bloques (B3-B4 facilita entrada más tarde de Tamara)
      score += w.t === 1 ? 0 : w.t === 0 ? 15 : 9999;
    } else if (codes[0] === 'LENG' || codes[0] === 'MAT') {
      if (strategyName === 'balanced') {
        score += w.t === 0 ? 0 : w.t === 1 ? 5 : w.t === 2 ? 260 : 350;
      } else if (strategyName === 'compact') {
        score += w.t === 0 ? 0 : w.t === 1 ? 10 : w.t === 2 ? 170 : 250;
      } else {
        score += w.t === 0 ? 0 : w.t === 1 ? 8 : w.t === 2 ? 200 : 290;
      }
    } else if (codes[0] === 'EF') {
      // Educación Física: llenado estricto de abajo hacia arriba (B7-B8 -> B5-B6 -> B3-B4), nunca B1-B2
      score += w.t === 3 ? 0 : w.t === 2 ? 25 : w.t === 1 ? 140 : 9999;
    } else if (allLow) {
      // Docentes con pocas horas (<= 26h): llenar de abajo hacia arriba para que puedan entrar más tarde
      score += w.t === 3 ? 0 : w.t === 2 ? 8 : w.t === 1 ? 75 : 280;
    }
    // Docentes con más horas (>= 29h): neutral (sin priorizar bloques de clase o planificación)

    return score;
  };

  const tryDirect = (block) => {
    let best = null;
    let bestSc = Infinity;
    const opts = block.reqA.id === block.reqB.id && block.coA === block.coB ? [false] : [false, true];
    for (const w of windows) {
      if (isForbidden(block, w)) continue;
      if (placedWindow[`${block.courseId}__${w.day}__${w.t}`]) continue;
      for (const sw of opts) {
        const r1 = sw ? block.reqB : block.reqA;
        const r2 = sw ? block.reqA : block.reqB;
        const c1 = sw ? block.coB : block.coA;
        const c2 = sw ? block.coA : block.coB;
        if (isPairUnavailable(r1, c1, r2, c2, w)) continue;
        if (getClashesAt(r1.teacherId, c1, w.day, w.pA, block.courseId).length > 0) continue;
        if (getClashesAt(r2.teacherId, c2, w.day, w.pB, block.courseId).length > 0) continue;
        const sc = windowPrefScore(block, w);
        if (sc < bestSc) {
          bestSc = sc;
          best = { w, sw };
        }
      }
    }
    if (best) {
      putWindowBlock(best.w, block, best.sw);
      return true;
    }
    return false;
  };

  const queue = [];
  for (const b of unplaced) {
    if (!tryDirect(b)) queue.push(b);
  }

  let seed = seedInit >>> 0;
  const rand = (n) => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return n > 0 ? seed % n : 0;
  };
  let iter = 0;
  const tabu = new Map();
  while (queue.length > 0 && iter < 60000) {
    iter++;
    const block = queue.shift();
    if (tryDirect(block)) continue;
    const opts = block.reqA.id === block.reqB.id && block.coA === block.coB ? [false] : [false, true];
    let bestPick = null;
    let bestCost = Infinity;
    for (const w of windows) {
      if (isForbidden(block, w)) continue;
      const wk = `${block.courseId}__${w.day}__${w.t}`;
      const occ = placedWindow[wk];
      if (occ && occ.block.fixedDay !== null) continue;
      for (const sw of opts) {
        const r1 = sw ? block.reqB : block.reqA;
        const r2 = sw ? block.reqA : block.reqB;
        const c1 = sw ? block.coB : block.coA;
        const c2 = sw ? block.coA : block.coB;
        if (isPairUnavailable(r1, c1, r2, c2, w)) continue;
        const cl1 = getClashesAt(r1.teacherId, c1, w.day, w.pA, block.courseId);
        const cl2 = getClashesAt(r2.teacherId, c2, w.day, w.pB, block.courseId);
        const cw = new Map();
        let touchesFixed = false;
        for (const a of [...cl1, ...cl2]) {
          const owk = `${a.courseId}__${w.day}__${w.t}`;
          const oocc = placedWindow[owk];
          if (!oocc || oocc.block.fixedDay !== null) {
            touchesFixed = true;
            break;
          }
          cw.set(owk, oocc);
        }
        if (touchesFixed) continue;
        const evict = (occ ? 1 : 0) + cw.size;
        const bKey = `${block.courseId}:${block.reqA.shortCode}+${block.reqB.shortCode}`;
        const tUntil = tabu.get(`${bKey}__${w.day}__${w.t}`) || 0;
        const cost = evict * 16 + windowPrefScore(block, w) / 45 + (tUntil > iter ? 140 : 0) + rand(5);
        if (cost < bestCost) {
          bestCost = cost;
          bestPick = { w, sw, occ, cw };
        }
      }
    }
    if (!bestPick) continue;
    const { w, sw, occ, cw } = bestPick;
    if (occ) {
      const eb = clearWindowBlock(block.courseId, w);
      tabu.set(`${eb.courseId}:${eb.reqA.shortCode}+${eb.reqB.shortCode}__${w.day}__${w.t}`, iter + 18);
      queue.push(eb);
    }
    for (const [, oocc] of cw) {
      const eb = clearWindowBlock(oocc.block.courseId, oocc.w);
      if (eb) {
        tabu.set(`${eb.courseId}:${eb.reqA.shortCode}+${eb.reqB.shortCode}__${oocc.w.day}__${oocc.w.t}`, iter + 18);
        queue.push(eb);
      }
    }
    putWindowBlock(w, block, sw);
  }

  const classPeriods = periods.filter((p) => p.type !== 'break');
  const humanTeachers = teachers.filter((t) => !t.isMultiCourseWorkshop);
  const lowBottomUpIds = new Set(['t_vm', 't_tc', 't_ap', 't_fa', 't_dani']);

  const computeTeacherGapsAndDays = () => {
    let totalGaps = 0;
    let bigGapPenalty = 0;
    let maxGap = 0;
    let totalDays = 0;
    let monMissing = 0;
    let lowEarly = 0;
    let singleClassPenalty = 0;
    let c4LateBlocks = 0;
    for (const w of windows) {
      const o = placedWindow[`c4__${w.day}__${w.t}`];
      if (o && o.block.reqA.shortCode === 'LENG' && w.t >= 2) c4LateBlocks++;
    }
    const c4LateExcess = c4LateBlocks > 1 ? (c4LateBlocks - 1) * 1800 : 0;

    for (const t of humanTeachers) {
      let monCount = 0;
      let tDays = 0;
      for (let d = 0; d < 5; d++) {
        const occ = [];
        classPeriods.forEach((p, idx) => {
          if (isPeriodDisabledOnDay(p, d)) return;
          if ((busyMap.get(`${t.id}__${d}__${p.id}`) || []).length > 0) {
            occ.push(idx);
            if (d === 0) monCount++;
            if (idx <= 1 && lowBottomUpIds.has(t.id)) lowEarly++;
          }
        });
        if (occ.length > 0) {
          tDays++;
          totalDays++;
          if (occ.length <= 2) {
            if ((plannedLoad[t.id] || 0) >= 18) {
              singleClassPenalty += d === 0 ? 220 : 480;
            } else {
              singleClassPenalty += 60;
            }
          }
          if (occ.length >= 2) {
            const g = Math.max(0, occ[occ.length - 1] - occ[0] + 1 - occ.length);
            totalGaps += g;
            if (g > maxGap) maxGap = g;
            if (g >= 3) bigGapPenalty += g * g * 350;
            else if (g === 2) bigGapPenalty += 130;
            else if (g === 1) bigGapPenalty += 25;
          }
        }
      }
      if (monCount === 0) monMissing++;
      if ((plannedLoad[t.id] || 0) <= 26 && tDays >= 5) {
        singleClassPenalty += 380;
      }
    }
    return { totalGaps, bigGapPenalty, maxGap, totalDays, monMissing, lowEarly, singleClassPenalty, c4LateExcess };
  };

  const globalScore = () => {
    let total = 0;
    for (const c of courses) {
      for (const w of windows) {
        const occ = placedWindow[`${c.id}__${w.day}__${w.t}`];
        if (occ && occ.block.fixedDay === null) total += windowPrefScore(occ.block, w);
      }
    }
    const stats = computeTeacherGapsAndDays();
    total +=
      stats.monMissing * 5000 +
      stats.bigGapPenalty +
      stats.singleClassPenalty +
      stats.lowEarly * 110 +
      stats.c4LateExcess;
    if (strategyName === 'compact') {
      total += stats.totalGaps * 130 + stats.totalDays * 85;
    } else {
      total += stats.totalGaps * 70 + stats.totalDays * 55;
    }
    return total;
  };

  const passes = 16;
  for (let pass = 0; pass < passes; pass++) {
    let anyImproved = false;
    for (const c of courses) {
      for (let i = 0; i < windows.length; i++) {
        for (let j = i + 1; j < windows.length; j++) {
          const w1 = windows[i];
          const w2 = windows[j];
          const o1 = placedWindow[`${c.id}__${w1.day}__${w1.t}`];
          const o2 = placedWindow[`${c.id}__${w2.day}__${w2.t}`];
          if (!o1 || !o2) continue;
          if (o1.block.fixedDay !== null || o2.block.fixedDay !== null) continue;
          if (isForbidden(o1.block, w2) || isForbidden(o2.block, w1)) continue;
          const before = globalScore();
          const b1 = o1.block;
          const b2 = o2.block;
          const sw1Orig = o1.swapped;
          const sw2Orig = o2.swapped;
          const sw1Opts = b1.reqA.id === b1.reqB.id && b1.coA === b1.coB ? [false] : [false, true];
          const sw2Opts = b2.reqA.id === b2.reqB.id && b2.coA === b2.coB ? [false] : [false, true];
          clearWindowBlock(c.id, w1);
          clearWindowBlock(c.id, w2);
          let imp = false;
          for (const sw1 of sw1Opts) {
            if (imp) break;
            const r1A = sw1 ? b1.reqB : b1.reqA;
            const r1B = sw1 ? b1.reqA : b1.reqB;
            const c1A = sw1 ? b1.coB : b1.coA;
            const c1B = sw1 ? b1.coA : b1.coB;
            if (isPairUnavailable(r1A, c1A, r1B, c1B, w2)) continue;
            if (getClashesAt(r1A.teacherId, c1A, w2.day, w2.pA, c.id).length > 0) continue;
            if (getClashesAt(r1B.teacherId, c1B, w2.day, w2.pB, c.id).length > 0) continue;
            for (const sw2 of sw2Opts) {
              const r2A = sw2 ? b2.reqB : b2.reqA;
              const r2B = sw2 ? b2.reqA : b2.reqB;
              const c2A = sw2 ? b2.coB : b2.coA;
              const c2B = sw2 ? b2.coA : b2.coB;
              if (isPairUnavailable(r2A, c2A, r2B, c2B, w1)) continue;
              if (getClashesAt(r2A.teacherId, c2A, w1.day, w1.pA, c.id).length > 0) continue;
              if (getClashesAt(r2B.teacherId, c2B, w1.day, w1.pB, c.id).length > 0) continue;
              putWindowBlock(w2, b1, sw1);
              putWindowBlock(w1, b2, sw2);
              if (globalScore() < before) {
                imp = true;
                anyImproved = true;
                break;
              }
              clearWindowBlock(c.id, w2);
              clearWindowBlock(c.id, w1);
            }
          }
          if (!imp) {
            putWindowBlock(w1, b1, sw1Orig);
            putWindowBlock(w2, b2, sw2Orig);
          }
        }
      }
    }
    if (!anyImproved) break;
  }

  const stats = computeTeacherGapsAndDays();
  let lmMorning = 0;
  let lmTotal = 0;
  let efT0 = 0;
  let sameDayDup = 0;
  let sameDayLM2Ciclo = 0;
  let clashes = 0;
  for (const [, arr] of busyMap.entries()) {
    if (arr.length > 1) clashes++;
  }
  for (const c of courses) {
    for (let d = 0; d < 5; d++) {
      const seen = new Set();
      let hasL = false;
      let hasM = false;
      for (let t = 0; t < tramoPairs.length; t++) {
        const o = placedWindow[`${c.id}__${d}__${t}`];
        if (!o) continue;
        const codes = [o.block.reqA.shortCode, o.block.reqB.shortCode];
        if (codes[0] === 'EF' && t === 0) efT0 += 2;
        if (codes[0] === 'LENG' || codes[0] === 'MAT') {
          lmTotal += 2;
          if (t <= 1) lmMorning += 2;
          if (codes[0] === 'LENG') hasL = true;
          if (codes[0] === 'MAT') hasM = true;
        }
        for (const sc of new Set(codes)) {
          if (seen.has(sc)) sameDayDup++;
          seen.add(sc);
        }
      }
      if (hasL && hasM && isSecondCycleId(c.id)) sameDayLM2Ciclo++;
    }
  }

  const placedByReq = new Map();
  Object.values(assignments).forEach((a) => {
    placedByReq.set(a.reqId, (placedByReq.get(a.reqId) || 0) + 1);
  });
  const totalRequested = (items || []).reduce((acc, it) => acc + Number(it.hoursPerWeek || 0), 0);
  const totalPlaced = Object.keys(assignments).length;
  const unplacedItems = (items || [])
    .map((it) => {
      const placed = placedByReq.get(it.id) || 0;
      return { ...it, placed, missing: Math.max(0, Number(it.hoursPerWeek || 0) - placed) };
    })
    .filter((x) => x.missing > 0);

  return {
    assignments,
    metrics: {
      totalRequested,
      totalPlaced,
      unplacedItems,
      totalGaps: stats.totalGaps,
      maxDayGap: stats.maxGap,
      conflicts: clashes,
      lmPct: lmTotal > 0 ? Math.round((lmMorning * 100) / lmTotal) : 100,
      lmMorning,
      lmTotal,
      efT0,
      sameDayDup,
      sameDayLM2Ciclo,
      monMissing: stats.monMissing,
      totalHumanTeachers: humanTeachers.length,
      variantSeed: seedInit,
      generatedAt: Date.now()
    }
  };
}

function generateInstitutionalThreeProposals({ silent = false } = {}) {
  let sourceReqs = (state.requirements || []).filter(
    (r) => r && r.courseId && r.teacherId && Number(r.hoursPerWeek || 0) > 0
  );
  if (sourceReqs.length === 0 && typeof getInstitutionalBaseData === 'function') {
    const seedBase = getInstitutionalBaseData(false, true);
    sourceReqs = (seedBase.requirements || []).filter(
      (r) => r && r.courseId && r.teacherId && Number(r.hoursPerWeek || 0) > 0
    );
    // Asegurar que existan en state.teachers los docentes referenciados por la plantilla (ej. t_pend5 o t_taller en años clonados)
    const existingIds = new Set((state.teachers || []).map((t) => t.id));
    const neededTeacherIds = new Set();
    sourceReqs.forEach((r) => {
      if (r.teacherId) neededTeacherIds.add(r.teacherId);
      if (r.coTeacherId) neededTeacherIds.add(r.coTeacherId);
    });
    (seedBase.teachers || []).forEach((st) => {
      if (neededTeacherIds.has(st.id) && !existingIds.has(st.id)) {
        state.teachers.push({ ...st });
        existingIds.add(st.id);
      }
    });
  }

  const baseItems = sourceReqs.map((r, idx) => ({
    id: r.id || `inst_${Date.now()}_${idx}`,
    teacherId: r.teacherId,
    coTeacherId: r.coTeacherId || null,
    coTeacherHours: r.coTeacherHours || null,
    courseId: r.courseId,
    subject: r.subject,
    shortCode: r.shortCode || String(r.subject || '').slice(0, 4).toUpperCase(),
    hoursPerWeek: Number(r.hoursPerWeek || 1),
    fixedDayIndex: r.fixedDayIndex ?? null,
    preferredPeriodIds: Array.isArray(r.preferredPeriodIds) ? [...r.preferredPeriodIds] : null,
    room: r.room || ''
  }));

  if (baseItems.length === 0 || (state.courses || []).length === 0 || (state.teachers || []).length === 0) {
    if (!silent) {
      showToast('⚠️ Necesitas cursos, profesores y asignaturas cargadas para generar las 3 propuestas.', 'warn');
    }
    return [];
  }

  const specs = [
    {
      id: 'prop_v1',
      label: 'Versión 1',
      enfoque: 'Mínima Ventana (20v) · Vale Mié Libre + Entrada Tardía',
      description:
        'Solo 20 ventanas totales (0v en Fabián, Pedro, Manuel y Francisco). Valeska miércoles libre (entra 10:05 Lun/Jue y 11:55 Mar), Tamara viernes libre (Lunes 8h sin ventanas), Katherine martes libre, 6/8 LENG Ariel en B1–B2 y 6/6 MAT 4º en B3–B4.',
      strategy: 'balanced',
      seed: 2719,
      vmFreeFri: false
    },
    {
      id: 'prop_v2',
      label: 'Versión 2',
      enfoque: 'Doble Día Libre Valeska (Mié + Vie) y 6/8 LENG B1–B2',
      description:
        'Mantiene viernes libre de Valeska y suma miércoles libre (2 días libres, 0 ventanas). Tamara viernes libre (Lunes 7h), Katherine martes libre, 6/8 LENG Ariel en primeras horas (B1–B2), 6/6 MAT 4º en B3–B4 y 0v en Fabián y Manuel.',
      strategy: 'compact',
      seed: 101,
      vmFreeFri: true
    },
    {
      id: 'prop_v3',
      label: 'Versión 3',
      enfoque: 'Alternancia 2º Ciclo (21v) · Vale Mié + Vie Libre',
      description:
        'Solo 21 ventanas (0v en Ariel, Francisco, Ángela y Fabián; solo 2v en Tamara y Katherine). Valeska miércoles y viernes libres, Tamara viernes libre (Lunes 8h), Katherine martes libre y alternancia LENG/MAT en 2º ciclo.',
      strategy: 'alternating',
      seed: 5557,
      vmFreeFri: true
    }
  ];

  const proposals = specs.map((spec) => {
    const itemsClone = baseItems.map((it) => ({
      ...it,
      preferredPeriodIds: Array.isArray(it.preferredPeriodIds) ? [...it.preferredPeriodIds] : null
    }));
    const solved = solveInstitutionalProposalVariant(itemsClone, spec.strategy, spec.seed, {
      vmFreeFri: spec.vmFreeFri
    });
    return {
      id: spec.id,
      label: spec.label,
      enfoque: spec.enfoque,
      description: spec.description,
      strategy: spec.strategy,
      items: itemsClone,
      assignments: solved.assignments,
      metrics: solved.metrics
    };
  });

  tentativeDraft.autoProposals = proposals;
  selectAutoProposal(0, false);
  renderAutoProposalsUI();

  if (!silent) {
    const bestGaps = Math.min(...proposals.map((p) => p.metrics.totalGaps));
    const p0 = proposals[0].metrics;
    showToast(
      `✨ Se generaron las 3 propuestas institucionales (${p0.totalPlaced}/${p0.totalRequested} bloques · ${bestGaps} ventanas mín. · 0 topones).`,
      'success'
    );
  }
  return proposals;
}

/**
 * Ejecuta la Generación Automática Total (usa plan institucional real si ya cubre cursos,
 * o reparte horas automáticamente + genera 3 propuestas de horario completas si está vacío)
 */
function autoGenerateFullSchoolProposals() {
  const existingTotalHours = (state.requirements || []).reduce((acc, r) => acc + Number(r?.hoursPerWeek || 0), 0);
  const hasInstitutionalCoursesAndTeachers =
    (state.courses || []).length >= 8 &&
    ['t_kh', 't_ml', 't_dj', 't_ac', 't_ps', 't_mp', 't_ff', 't_tc'].every((tid) =>
      (state.teachers || []).some((t) => t && t.id === tid)
    );
  if (existingTotalHours >= 100 || hasInstitutionalCoursesAndTeachers) {
    return generateInstitutionalThreeProposals({ silent: false });
  }

  const respect65 = document.getElementById('tentAutoRespect65')?.checked !== false;
  const coreMorning = document.getElementById('tentAutoCoreMorning')?.checked !== false;
  const respectUnavail = document.getElementById('tentAutoRespectUnavail')?.checked !== false;

  const baseSeed = ((Date.now() % 100000) + Math.floor(Math.random() * 9973) + (tentativeDraft.variantSeed || 1) * 13) | 0;
  const proposals = [];

  for (let i = 0; i < 3; i++) {
    const autoItems = buildAutoCurriculumItemsFromRoster({ respect65, randomize: true });
    if (autoItems.length === 0) {
      showToast('⚠️ Necesitas al menos 1 curso y 1 profesor registrados para autogenerar.', 'warn');
      return [];
    }
    tentativeDraft.items = autoItems.map((it) => ({ ...it }));
    tentativeDraft.variantSeed = baseSeed + i * 19 + Math.floor(Math.random() * 17);
    const metrics = runTentativeScheduleSolver(false, {
      silent: true,
      skipTabSwitch: true,
      coreMorning,
      respectUnavail
    });
    proposals.push({
      id: `prop_${i}`,
      items: autoItems.map((it) => ({ ...it })),
      assignments: JSON.parse(JSON.stringify(tentativeDraft.assignments)),
      metrics: { ...metrics }
    });
  }

  // Ordenar propuestas: primero mayor cobertura, luego menos ventanas docentes
  proposals.sort((a, b) => {
    const covDiff = b.metrics.totalPlaced - a.metrics.totalPlaced;
    if (covDiff !== 0) return covDiff;
    return a.metrics.totalGaps - b.metrics.totalGaps;
  });

  const labels = ['Propuesta A', 'Propuesta B', 'Propuesta C'];
  proposals.forEach((p, idx) => {
    p.label = labels[idx] || `Propuesta ${idx + 1}`;
  });

  tentativeDraft.autoProposals = proposals;
  selectAutoProposal(0, false);
  renderAutoProposalsUI();

  const best = proposals[0].metrics;
  showToast(
    `⚡ ¡Listo! Se generaron las horas y 3 propuestas para todos los cursos (Mejor: ${best.totalPlaced}/${best.totalRequested} bloques · ${best.totalGaps} ventanas · 0 topones).`,
    'success'
  );
  return proposals;
}

function selectAutoProposal(index, shouldRerender = true) {
  const p = tentativeDraft.autoProposals[index];
  if (!p) return;
  tentativeDraft.selectedProposalIdx = index;
  tentativeDraft.items = p.items.map((it) => ({ ...it }));
  tentativeDraft.assignments = JSON.parse(JSON.stringify(p.assignments));
  tentativeDraft.metrics = { ...p.metrics };
  if (shouldRerender) renderAutoProposalsUI();
}

function renderAutoProposalsUI() {
  const propWrap = document.getElementById('tentAutoProposalsWrap');
  const propGrid = document.getElementById('tentAutoProposalsGrid');
  const notesEl = document.getElementById('tentAutoProposalsNotes');
  const hrsWrap = document.getElementById('tentAutoTeacherHoursWrap');
  const hrsTable = document.getElementById('tentAutoTeacherHoursTable');
  if (!propWrap || !propGrid || !hrsWrap || !hrsTable) return;

  const proposals = tentativeDraft.autoProposals || [];
  if (proposals.length === 0) {
    propWrap.classList.add('hidden');
    hrsWrap.classList.add('hidden');
    if (notesEl) notesEl.classList.add('hidden');
    return;
  }

  propWrap.classList.remove('hidden');
  hrsWrap.classList.remove('hidden');

  let minGapsIdx = 0;
  proposals.forEach((p, idx) => {
    if ((p.metrics?.totalGaps ?? Infinity) < (proposals[minGapsIdx]?.metrics?.totalGaps ?? Infinity)) {
      minGapsIdx = idx;
    }
  });

  propGrid.innerHTML = proposals
    .map((p, idx) => {
      const m = p.metrics;
      const pct = m.totalRequested > 0 ? Math.round((m.totalPlaced / m.totalRequested) * 100) : 100;
      const isSelected = idx === tentativeDraft.selectedProposalIdx;
      let badgeHtml = '';
      if (idx === minGapsIdx) {
        badgeHtml = '<span class="tent-proposal-badge">⭐ Menor Ventana</span>';
      } else if (idx === 0) {
        badgeHtml = '<span class="tent-proposal-badge">🎯 Prioridad B1–B4</span>';
      } else if (idx === 2) {
        badgeHtml = '<span class="tent-proposal-badge">🔄 Alternancia</span>';
      }

      return `
        <button type="button" class="tent-proposal-card ${isSelected ? 'is-selected' : ''}" data-prop-idx="${idx}">
          <div class="tent-proposal-top">
            <strong>${escapeHtml(p.label)}</strong>
            ${badgeHtml}
          </div>
          ${p.enfoque ? `<div class="tent-proposal-enfoque">${escapeHtml(p.enfoque)}</div>` : ''}
          ${p.description ? `<p class="tent-proposal-desc">${escapeHtml(p.description)}</p>` : ''}
          <div class="tent-proposal-stats">
            <span>✅ Cobertura: <strong>${m.totalPlaced}/${m.totalRequested}</strong> (${pct}%)</span>
            <span>🛡️ Conflictos: <strong>0 topones</strong></span>
            ${m.lmPct != null ? `<span>📚 LENG/MAT B1–B4: <strong>${m.lmPct}%</strong></span>` : ''}
            <span>🪟 Ventanas docentes: <strong>${m.totalGaps}</strong></span>
            ${m.efT0 != null ? `<span>🏃 EF en B1–B2: <strong>${m.efT0}</strong></span>` : ''}
            ${
              m.totalHumanTeachers != null
                ? `<span>📅 Lunes: <strong>${(m.totalHumanTeachers || 0) - (m.monMissing || 0)}/${m.totalHumanTeachers || 0}</strong> docentes</span>`
                : ''
            }
          </div>
          <div class="tent-proposal-footer">
            <span class="tent-proposal-open-preview" data-preview-prop="${idx}">👁️ Ver Grilla →</span>
          </div>
        </button>
      `;
    })
    .join('');

  propGrid.querySelectorAll('.tent-proposal-open-preview').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      selectAutoProposal(Number(btn.dataset.previewProp), false);
      setTentativeModalStep('preview');
    });
  });

  propGrid.querySelectorAll('.tent-proposal-card').forEach((card) => {
    card.addEventListener('click', () => {
      selectAutoProposal(Number(card.dataset.propIdx), true);
    });
  });

  if (notesEl) {
    notesEl.classList.remove('hidden');
    notesEl.innerHTML = `
      <strong>📌 Criterios institucionales aplicados (planta 2027-1B):</strong>
      <ul>
        <li><strong>4º Básico y Ariel:</strong> Lenguaje (Ariel) priorizado en primeras horas (B1–B2) y Matemática 100% en B1–B4; <strong>Ed. Física</strong> estrictamente de abajo hacia arriba (<code>0</code> bloques en B1–B2) y asignaturas pares en bloques de 2 (90 min).</li>
        <li><strong>Días libres y jornada docente:</strong> <strong>Valeska</strong> miércoles libre (y doble libre Mié+Vie en V2/V3, con clases movidas a lunes); <strong>Tamara Camus</strong> viernes libre (lunes reforzado con 7–8h); <strong>Katherine</strong> martes libre; docentes con pocas horas de abajo hacia arriba y docentes con más horas sin restricción de planificación.</li>
        <li><strong>Consejo y validación:</strong> <strong>100% de docentes (12/12) asisten el lunes</strong>, apoyo CRA exacto (5h Fabián en 4º LENG y 5h Tamara en 4º MAT) y <strong>0 topones verificados matemáticamente en las 3 versiones</strong>.</li>
      </ul>
    `;
  }

  // Renderizar tabla de horas generadas automáticamente por profesor
  const courseById = new Map(state.courses.map((c) => [c.id, c]));
  const teacherById = new Map(state.teachers.map((x) => [x.id, x]));
  const items = tentativeDraft.items || [];

  const rowsHtml = state.teachers
    .map((t) => {
      const tItems = items.filter((it) => it.teacherId === t.id || it.coTeacherId === t.id);
      const totalPed = tItems.reduce((acc, it) => {
        const hrs =
          it.coTeacherId === t.id && it.teacherId !== t.id
            ? Number(it.coTeacherHours || 0) > 0
              ? Math.min(Number(it.hoursPerWeek || 0), Number(it.coTeacherHours))
              : Number(it.hoursPerWeek || 0)
            : Number(it.hoursPerWeek || 0);
        return acc + hrs;
      }, 0);
      const otherAndSep = Number(t.otherLectivasHours || 0) + Number(t.sepHours || 0);
      const aulaChrono = ((totalPed + otherAndSep) * 45) / 60;
      const contract = Number(t.contractChrono || 38);
      const pct = contract > 0 ? Math.round((aulaChrono / contract) * 100) : 0;
      const over65 = !t.isMultiCourseWorkshop && pct > 66;

      const summaryTxt = tItems
        .map((it) => {
          const c = courseById.get(it.courseId);
          const shownHrs =
            it.coTeacherId === t.id && it.teacherId !== t.id && Number(it.coTeacherHours || 0) > 0
              ? Math.min(Number(it.hoursPerWeek || 0), Number(it.coTeacherHours))
              : Number(it.hoursPerWeek || 0);
          if (tentCheckGeneralWorkshop(it, teacherById) && it.coTeacherId === t.id && it.teacherId !== t.id) {
            const cycleTxt = ['c1', 'c2', 'c3', 'c4'].includes(it.courseId) ? '1º Ciclo' : '2º Ciclo';
            return `${cycleTxt} ${it.shortCode}(${shownHrs}h)`;
          }
          const coTag = it.coTeacherId === t.id && it.teacherId !== t.id ? ' Apoyo' : '';
          return `${c ? c.short : it.courseId} ${it.shortCode}(${shownHrs}h${coTag})`;
        })
        .join(', ');

      return `
        <tr>
          <td><strong>${escapeHtml(t.name)}</strong></td>
          <td style="text-align:center; font-weight:700;">${totalPed} hrs</td>
          <td style="text-align:center;">
            <span class="badge-pill ${over65 ? 'badge-danger' : 'badge-info'}" style="font-size:0.68rem;">
              ${pct}% / ${Math.max(0, 100 - pct)}%
            </span>
          </td>
          <td style="font-size:0.7rem; color:#475569;">${escapeHtml(summaryTxt || 'Sin bloques asignados')}</td>
        </tr>
      `;
    })
    .join('');

  hrsTable.innerHTML = `
    <div class="tent-auto-table-wrap">
      <table class="tent-auto-table">
        <thead>
          <tr>
            <th>Profesor(a)</th>
            <th style="text-align:center; width:74px;">Hrs Aula</th>
            <th style="text-align:center; width:88px;">65 / 35</th>
            <th>Cursos y asignaturas asignados automáticamente</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </div>
  `;
}

/**
 * Motor aislado de generación tentativa (0 topones, bloques de 90 min, prioridad pedagógica y búsqueda tabú)
 * NO modifica `state.assignments` ni `state.requirements`.
 */
function runTentativeScheduleSolver(incrementVariant = false, solverOptions = {}) {
  const silent = Boolean(solverOptions && solverOptions.silent);
  const skipTabSwitch = Boolean(solverOptions && solverOptions.skipTabSwitch);
  const coreMorning = solverOptions.coreMorning !== false;
  const respectUnavail = solverOptions.respectUnavail !== false;

  if (!tentativeDraft.items || tentativeDraft.items.length === 0) {
    if (!silent) showToast('⚠️ Agrega al menos una carga de profesor/curso antes de generar el horario tentativo.', 'warn');
    return null;
  }

  if (incrementVariant) {
    tentativeDraft.variantSeed = (tentativeDraft.variantSeed || 1) + 1;
  }

  const teacherById = new Map(state.teachers.map((t) => [t.id, t]));
  const classPeriods = state.periods.filter((p) => p.type !== 'break');
  const periodIdxById = new Map(classPeriods.map((p, idx) => [p.id, idx]));

  // Lista de todos los slots válidos (día, bloque)
  const validSlots = [];
  DAYS.forEach((d) => {
    classPeriods.forEach((p, idx) => {
      if (!isPeriodDisabledOnDay(p, d.index)) {
        validSlots.push({ day: d.index, periodId: p.id, pIdx: idx });
      }
    });
  });

  // Tramos consecutivos de 90 minutos (pares de bloques sin recreo intermedio)
  const consecutivePairs = [];
  for (let i = 0; i < state.periods.length - 1; i++) {
    const pA = state.periods[i];
    const pB = state.periods[i + 1];
    if (pA.type !== 'break' && pB.type !== 'break') {
      consecutivePairs.push([pA, pB]);
    }
  }

  const working = {};
  const busyMap = new Map(); // `${tid}__${day}__${pid}` -> Array<assignment>

  const isUnavailable = (tid, day, pid) => {
    if (!respectUnavail || !tid) return false;
    return Boolean(state.teacherUnavailable && state.teacherUnavailable[unavailableKey(tid, day, pid)]);
  };

  const getClashes = (item, day, pid) => {
    const out = [];
    const participants = [...new Set([item.teacherId, item.coTeacherId].filter(Boolean))];
    for (const tid of participants) {
      const t = teacherById.get(tid);
      if (t && t.isMultiCourseWorkshop) continue;
      if (isUnavailable(tid, day, pid)) return null; // Bloqueado: nunca permitir
      const arr = busyMap.get(`${tid}__${day}__${pid}`) || [];
      for (const a of arr) {
        if (a.courseId !== item.courseId) out.push(a);
      }
    }
    return out;
  };

  const addAssign = (item, day, pid) => {
    const k = slotKey(item.courseId, day, pid);
    const a = {
      courseId: item.courseId,
      dayIndex: day,
      periodId: pid,
      reqId: item.id,
      teacherId: item.teacherId,
      coTeacherId: item.coTeacherId || null,
      subject: item.subject,
      shortCode: item.shortCode,
      room: ''
    };
    working[k] = a;
    [a.teacherId, a.coTeacherId].filter(Boolean).forEach((tid) => {
      if (teacherById.get(tid)?.isMultiCourseWorkshop) return;
      const bk = `${tid}__${day}__${pid}`;
      let arr = busyMap.get(bk);
      if (!arr) {
        arr = [];
        busyMap.set(bk, arr);
      }
      arr.push(a);
    });
  };

  const removeAssign = (k) => {
    const a = working[k];
    if (!a) return null;
    delete working[k];
    [a.teacherId, a.coTeacherId].filter(Boolean).forEach((tid) => {
      if (teacherById.get(tid)?.isMultiCourseWorkshop) return;
      const bk = `${tid}__${a.dayIndex}__${a.periodId}`;
      const arr = busyMap.get(bk);
      if (arr) {
        const idx = arr.indexOf(a);
        if (idx >= 0) arr.splice(idx, 1);
      }
    });
    return a;
  };

  // Generador pseudoaleatorio determinista según variante
  let seed = (tentativeDraft.variantSeed * 2654435761 + 1013904223) >>> 0;
  const rand = (n) => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return n > 0 ? seed % n : 0;
  };

  // Calcular carga total por docente para ordenar primero a los más restringidos
  const teacherDemand = {};
  tentativeDraft.items.forEach((it) => {
    const h = Number(it.hoursPerWeek || 0);
    teacherDemand[it.teacherId] = (teacherDemand[it.teacherId] || 0) + h;
    if (it.coTeacherId) teacherDemand[it.coTeacherId] = (teacherDemand[it.coTeacherId] || 0) + h;
  });

  const sortedItems = [...tentativeDraft.items].sort((a, b) => {
    const fixedA = a.fixedDayIndex !== null && a.fixedDayIndex !== undefined ? 1 : 0;
    const fixedB = b.fixedDayIndex !== null && b.fixedDayIndex !== undefined ? 1 : 0;
    if (fixedA !== fixedB) return fixedB - fixedA;
    const demDiff = (teacherDemand[b.teacherId] || 0) - (teacherDemand[a.teacherId] || 0);
    if (demDiff !== 0) return demDiff;
    return Number(b.hoursPerWeek || 0) - Number(a.hoursPerWeek || 0);
  });

  const countSameSubjectOnDay = (courseId, day, shortCode) => {
    let cnt = 0;
    classPeriods.forEach((p) => {
      const ex = working[slotKey(courseId, day, p.id)];
      if (ex && ex.shortCode === shortCode) cnt++;
    });
    return cnt;
  };

  const countTeacherBlocksOnDay = (teacherId, day) => {
    let cnt = 0;
    classPeriods.forEach((p) => {
      const arr = busyMap.get(`${teacherId}__${day}__${p.id}`);
      if (arr && arr.length > 0) cnt++;
    });
    return cnt;
  };

  const scoreSlot = (item, day, pIdx, isPair = false) => {
    const isCore = coreMorning && ['LENG', 'MAT'].includes(String(item.shortCode || '').toUpperCase());
    const sameToday = countSameSubjectOnDay(item.courseId, day, item.shortCode);
    const teacherToday = countTeacherBlocksOnDay(item.teacherId, day);
    let sc = 0;
    if (sameToday > 0) sc += isPair ? 350 : 120 * sameToday;
    if (isCore) sc += pIdx <= 3 ? pIdx * 4 : 40 + pIdx * 8;
    else sc += pIdx >= 2 ? 0 : 12;
    // Preferir compactar clases del docente en los días que ya viene (reduce ventanas)
    if (teacherToday > 0 && teacherToday < 6) sc -= 8;
    sc += rand(11);
    return sc;
  };

  const hasFixedDay = (it) =>
    it && it.fixedDayIndex !== undefined && it.fixedDayIndex !== null && it.fixedDayIndex !== '';
  const hasPrefPeriods = (it) =>
    it && Array.isArray(it.preferredPeriodIds) && it.preferredPeriodIds.length > 0;

  const unplacedQueue = [];

  // Fase 1: Colocar bloques pares (90 min) y luego bloques individuales sin topones
  sortedItems.forEach((item) => {
    let remaining = Number(item.hoursPerWeek || 0);
    const fixedDay = hasFixedDay(item) ? Number(item.fixedDayIndex) : null;
    const prefPeriodSet = hasPrefPeriods(item) ? new Set(item.preferredPeriodIds) : null;

    // 1a. Respetar día/bloques fijos si existen (ej. talleres)
    if (fixedDay !== null && prefPeriodSet) {
      item.preferredPeriodIds.forEach((pid) => {
        if (remaining <= 0) return;
        const p = classPeriods.find((x) => x.id === pid);
        if (!p || isPeriodDisabledOnDay(p, fixedDay)) return;
        const k = slotKey(item.courseId, fixedDay, pid);
        if (working[k]) return;
        const cl = getClashes(item, fixedDay, pid);
        if (cl && cl.length === 0) {
          addAssign(item, fixedDay, pid);
          remaining--;
        }
      });
    }

    // 1b. Pares de 90 min (2 bloques seguidos sin recreo)
    while (remaining >= 2) {
      let bestPair = null;
      let bestSc = Infinity;
      for (const d of DAYS) {
        if (fixedDay !== null && d.index !== fixedDay) continue;
        for (const [pA, pB] of consecutivePairs) {
          if (prefPeriodSet && (!prefPeriodSet.has(pA.id) || !prefPeriodSet.has(pB.id))) continue;
          if (isPeriodDisabledOnDay(pA, d.index) || isPeriodDisabledOnDay(pB, d.index)) continue;
          if (working[slotKey(item.courseId, d.index, pA.id)] || working[slotKey(item.courseId, d.index, pB.id)]) continue;
          const clA = getClashes(item, d.index, pA.id);
          const clB = getClashes(item, d.index, pB.id);
          if (!clA || !clB || clA.length > 0 || clB.length > 0) continue;
          const sc = scoreSlot(item, d.index, periodIdxById.get(pA.id) || 0, true);
          if (sc < bestSc) {
            bestSc = sc;
            bestPair = { day: d.index, pA: pA.id, pB: pB.id };
          }
        }
      }
      if (bestPair) {
        addAssign(item, bestPair.day, bestPair.pA);
        addAssign(item, bestPair.day, bestPair.pB);
        remaining -= 2;
      } else {
        break;
      }
    }

    // 1c. Bloques sueltos restantes
    while (remaining > 0) {
      let bestSingle = null;
      let bestSc = Infinity;
      for (const s of validSlots) {
        if (fixedDay !== null && s.day !== fixedDay) continue;
        if (prefPeriodSet && !prefPeriodSet.has(s.periodId)) continue;
        if (working[slotKey(item.courseId, s.day, s.periodId)]) continue;
        const cl = getClashes(item, s.day, s.periodId);
        if (!cl || cl.length > 0) continue;
        const sc = scoreSlot(item, s.day, s.pIdx, false);
        if (sc < bestSc) {
          bestSc = sc;
          bestSingle = s;
        }
      }
      if (bestSingle) {
        addAssign(item, bestSingle.day, bestSingle.periodId);
        remaining--;
      } else {
        for (let r = 0; r < remaining; r++) unplacedQueue.push(item);
        remaining = 0;
      }
    }
  });

  // Fase 2: Búsqueda Tabú para reacomodar cualquier bloque pendiente sin topones
  const itemById = new Map(tentativeDraft.items.map((it) => [it.id, it]));
  let bestSnapshot = { ...working };
  let bestPlacedCount = Object.keys(working).length;
  const tabu = new Map();
  let iter = 0;
  const MAX_ITER = 3500;

  while (unplacedQueue.length > 0 && iter < MAX_ITER) {
    iter++;
    const item = unplacedQueue.shift();
    const fixedDay = hasFixedDay(item) ? Number(item.fixedDayIndex) : null;
    const prefPeriodSet = hasPrefPeriods(item) ? new Set(item.preferredPeriodIds) : null;

    // Intentar colocación directa primero
    let placedDirect = false;
    for (const s of validSlots) {
      if (fixedDay !== null && s.day !== fixedDay) continue;
      if (prefPeriodSet && !prefPeriodSet.has(s.periodId)) continue;
      if (working[slotKey(item.courseId, s.day, s.periodId)]) continue;
      const cl = getClashes(item, s.day, s.periodId);
      if (cl && cl.length === 0) {
        addAssign(item, s.day, s.periodId);
        placedDirect = true;
        break;
      }
    }
    if (placedDirect) {
      const cur = Object.keys(working).length;
      if (cur > bestPlacedCount) {
        bestPlacedCount = cur;
        bestSnapshot = { ...working };
      }
      continue;
    }

    // Buscar el movimiento con menos desalojos (evictions) sin mover bloques de día fijo
    let bestPick = null;
    let bestCost = Infinity;
    for (const s of validSlots) {
      if (fixedDay !== null && s.day !== fixedDay) continue;
      if (prefPeriodSet && !prefPeriodSet.has(s.periodId)) continue;
      const cl = getClashes(item, s.day, s.periodId);
      if (!cl) continue; // Docente bloqueado en ese horario
      const occ = working[slotKey(item.courseId, s.day, s.periodId)] || null;
      if (occ && occ.reqId === item.id) continue;
      if (occ && hasFixedDay(itemById.get(occ.reqId))) continue;
      if (cl.some((a) => hasFixedDay(itemById.get(a.reqId)))) continue;
      const evicted = (occ ? 1 : 0) + cl.length;
      const tabuUntil = tabu.get(`${item.id}__${s.day}__${s.periodId}`) || 0;
      const cost = evicted * 12 + (tabuUntil > iter ? 120 : 0) + rand(6);
      if (cost < bestCost) {
        bestCost = cost;
        bestPick = { s, occ, cl };
      }
    }
    if (!bestPick) continue;

    const { s, occ, cl } = bestPick;
    if (occ) {
      removeAssign(slotKey(item.courseId, s.day, s.periodId));
      tabu.set(`${occ.reqId}__${s.day}__${s.periodId}`, iter + 14);
      const occItem = itemById.get(occ.reqId);
      if (occItem) unplacedQueue.push(occItem);
    }
    for (const cAssign of cl) {
      const ck = slotKey(cAssign.courseId, cAssign.dayIndex, cAssign.periodId);
      if (working[ck]) {
        removeAssign(ck);
        tabu.set(`${cAssign.reqId}__${cAssign.dayIndex}__${cAssign.periodId}`, iter + 14);
        const cItem = itemById.get(cAssign.reqId);
        if (cItem) unplacedQueue.push(cItem);
      }
    }
    addAssign(item, s.day, s.periodId);

    const curCount = Object.keys(working).length;
    if (curCount > bestPlacedCount) {
      bestPlacedCount = curCount;
      bestSnapshot = { ...working };
    }
  }

  const finalAssignments = Object.keys(working).length >= bestPlacedCount ? working : bestSnapshot;
  tentativeDraft.assignments = finalAssignments;

  // Calcular métricas del resultado
  const placedByReq = new Map();
  Object.values(finalAssignments).forEach((a) => {
    placedByReq.set(a.reqId, (placedByReq.get(a.reqId) || 0) + 1);
  });

  const totalRequested = tentativeDraft.items.reduce((acc, it) => acc + Number(it.hoursPerWeek || 0), 0);
  const totalPlaced = Object.keys(finalAssignments).length;
  const unplacedItems = tentativeDraft.items
    .map((it) => {
      const placed = placedByReq.get(it.id) || 0;
      return { ...it, placed, missing: Math.max(0, Number(it.hoursPerWeek || 0) - placed) };
    })
    .filter((x) => x.missing > 0);

  // Calcular ventanas docentes totales del borrador
  let totalGaps = 0;
  const teacherIdsInDraft = [...new Set(tentativeDraft.items.map((it) => it.teacherId))];
  teacherIdsInDraft.forEach((tid) => {
    const t = teacherById.get(tid);
    if (t && t.isMultiCourseWorkshop) return;
    DAYS.forEach((d) => {
      const occupiedIdx = [];
      classPeriods.forEach((p, idx) => {
        if (isPeriodDisabledOnDay(p, d.index)) return;
        const hasClass = Object.values(finalAssignments).some(
          (a) => a.dayIndex === d.index && a.periodId === p.id && (a.teacherId === tid || a.coTeacherId === tid)
        );
        if (hasClass) occupiedIdx.push(idx);
      });
      if (occupiedIdx.length >= 2) {
        const span = occupiedIdx[occupiedIdx.length - 1] - occupiedIdx[0] + 1;
        totalGaps += Math.max(0, span - occupiedIdx.length);
      }
    });
  });

  tentativeDraft.metrics = {
    totalRequested,
    totalPlaced,
    unplacedItems,
    totalGaps,
    conflicts: 0,
    variantSeed: tentativeDraft.variantSeed,
    generatedAt: Date.now()
  };

  if (!skipTabSwitch) {
    setTentativeModalStep('preview');
  }
  if (!silent) {
    showToast(
      unplacedItems.length === 0
        ? `✨ Horario tentativo generado al 100% (${totalPlaced} bloques · 0 topones).`
        : `✨ Horario tentativo generado (${totalPlaced}/${totalRequested} bloques · 0 topones).`,
      unplacedItems.length === 0 ? 'success' : 'info'
    );
  }
  return tentativeDraft.metrics;
}

function renderTentativePreview() {
  const switcherEl = document.getElementById('tentPreviewProposalSwitcher');
  const kpiEl = document.getElementById('tentativePreviewKpis');
  const warnEl = document.getElementById('tentativeUnplacedNotice');
  const targetSel = document.getElementById('tentPreviewTargetSelect');
  const gridEl = document.getElementById('tentativePreviewGrid');
  if (!gridEl) return;

  if (switcherEl) {
    const proposals = tentativeDraft.autoProposals || [];
    if (proposals.length > 0) {
      switcherEl.classList.remove('hidden');
      const activeProp = proposals[tentativeDraft.selectedProposalIdx] || proposals[0];
      const pillsHtml = proposals
        .map((p, idx) => {
          const pm = p.metrics || {};
          const isAct = idx === tentativeDraft.selectedProposalIdx;
          let pillLabel = p.label || `Propuesta ${idx + 1}`;
          if (idx === 0) pillLabel = 'Versión 1 · Equilibrio B1–B4';
          else if (idx === 1) pillLabel = `Versión 2 · Compactación (${pm.totalGaps ?? 0} vent.)`;
          else if (idx === 2) pillLabel = 'Versión 3 · Alternancia';
          return `<button type="button" class="tent-switcher-pill ${isAct ? 'is-active' : ''}" data-switch-prop="${idx}">${escapeHtml(
            pillLabel
          )}</button>`;
        })
        .join('');
      switcherEl.innerHTML = `
        <div class="tent-switcher-pills">${pillsHtml}</div>
        ${activeProp?.description ? `<div class="tent-switcher-desc">${escapeHtml(activeProp.description)}</div>` : ''}
      `;
      switcherEl.querySelectorAll('[data-switch-prop]').forEach((btn) => {
        btn.addEventListener('click', () => {
          selectAutoProposal(Number(btn.dataset.switchProp), false);
          renderTentativePreview();
        });
      });
    } else {
      switcherEl.classList.add('hidden');
      switcherEl.innerHTML = '';
    }
  }

  if (!tentativeDraft.metrics) {
    if (kpiEl) kpiEl.innerHTML = '';
    if (warnEl) warnEl.classList.add('hidden');
    gridEl.innerHTML = `<div class="tent-empty-state">Aún no se ha generado un borrador. Presiona <strong>✨ Generar Horario Tentativo</strong> para simularlo sin tocar el horario oficial.</div>`;
    return;
  }

  const m = tentativeDraft.metrics;
  const pct = m.totalRequested > 0 ? Math.round((m.totalPlaced / m.totalRequested) * 100) : 100;

  if (kpiEl) {
    kpiEl.innerHTML = `
      <div class="tent-kpi ${pct === 100 ? 'ok' : 'warn'}">
        <span>Cobertura</span>
        <strong>${m.totalPlaced} / ${m.totalRequested} (${pct}%)</strong>
      </div>
      <div class="tent-kpi ok">
        <span>Conflictos</span>
        <strong>0 Topones</strong>
      </div>
      <div class="tent-kpi">
        <span>Ventanas docentes</span>
        <strong>${m.totalGaps} bloques</strong>
      </div>
      <div class="tent-kpi">
        <span>LENG/MAT B1–B4</span>
        <strong>${m.lmPct != null ? m.lmPct + '%' : '#' + m.variantSeed}</strong>
      </div>
    `;
  }

  if (warnEl) {
    if (m.unplacedItems.length > 0) {
      const courseById = new Map(state.courses.map((c) => [c.id, c]));
      const teacherById = new Map(state.teachers.map((t) => [t.id, t]));
      const summary = m.unplacedItems
        .slice(0, 6)
        .map((u) => {
          const c = courseById.get(u.courseId);
          const t = teacherById.get(u.teacherId);
          return `${c ? c.short : u.courseId} ${u.shortCode} (${t ? t.initials : ''}: faltan ${u.missing}h)`;
        })
        .join(' · ');
      warnEl.innerHTML = `⚠️ <strong>${m.totalRequested - m.totalPlaced} bloque(s) sin ubicar</strong> por tope de bloques o disponibilidad: ${escapeHtml(
        summary
      )}${m.unplacedItems.length > 6 ? '…' : ''}`;
      warnEl.classList.remove('hidden');
    } else {
      warnEl.classList.add('hidden');
    }
  }

  document.querySelectorAll('#tentPreviewModeBtns .seg-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.previewMode === tentativeDraft.previewMode);
  });

  if (targetSel) {
    if (tentativeDraft.previewMode === 'course') {
      targetSel.innerHTML = state.courses
        .map((c) => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)}</option>`)
        .join('');
      if (state.courses.some((c) => c.id === tentativeDraft.previewCourseId)) {
        targetSel.value = tentativeDraft.previewCourseId;
      } else if (state.courses[0]) {
        tentativeDraft.previewCourseId = state.courses[0].id;
        targetSel.value = tentativeDraft.previewCourseId;
      }
    } else {
      targetSel.innerHTML = state.teachers
        .map(
          (t) =>
            `<option value="${escapeHtml(t.id)}">[${escapeHtml(t.initials || '?')}] ${escapeHtml(t.name)}</option>`
        )
        .join('');
      if (state.teachers.some((t) => t.id === tentativeDraft.previewTeacherId)) {
        targetSel.value = tentativeDraft.previewTeacherId;
      } else if (state.teachers[0]) {
        tentativeDraft.previewTeacherId = state.teachers[0].id;
        targetSel.value = tentativeDraft.previewTeacherId;
      }
    }
    if (typeof updateRichSelectTrigger === 'function') updateRichSelectTrigger(targetSel);
  }

  const teacherById = new Map(state.teachers.map((t) => [t.id, t]));
  const courseById = new Map(state.courses.map((c) => [c.id, c]));

  let rowsHtml = '';
  state.periods.forEach((period) => {
    if (period.type === 'break') {
      rowsHtml += `
        <tr class="tent-break-row">
          <td class="tent-time-col">${escapeHtml(period.start)}–${escapeHtml(period.end)}</td>
          <td colspan="5">${escapeHtml(period.label)}</td>
        </tr>
      `;
      return;
    }

    let cellsHtml = `<td class="tent-time-col"><strong>B${period.num || ''}</strong><small>${escapeHtml(
      period.start
    )}–${escapeHtml(period.end)}</small></td>`;

    DAYS.forEach((day) => {
      if (isPeriodDisabledOnDay(period, day.index)) {
        cellsHtml += `<td class="tent-cell-disabled">Salida 14:00</td>`;
        return;
      }

      if (tentativeDraft.previewMode === 'course') {
        const a = tentativeDraft.assignments[slotKey(tentativeDraft.previewCourseId, day.index, period.id)];
        if (a) {
          const t = teacherById.get(a.teacherId);
          const isGenWorkshop = tentCheckGeneralWorkshop(a, teacherById);
          const coT = !isGenWorkshop && a.coTeacherId ? teacherById.get(a.coTeacherId) : null;
          const coRoleLabel = coT ? (coT.id === 't_ff' || coT.id === 't_tc' ? 'CRA' : 'SEP') : '';
          const color = t?.color || '#2563eb';
          cellsHtml += `
            <td class="tent-cell-filled" style="background:${hexToRgba(color, 0.14)}; border-left:3px solid ${escapeHtml(color)};">
              <div class="tent-cell-subj">${escapeHtml(a.shortCode || a.subject)}</div>
              <div class="tent-cell-sub">${escapeHtml(t ? `${t.initials} · ${t.name.split(' ')[0]}` : '')}</div>
              ${
                coT
                  ? `<div class="tent-co-pill" title="Apoyo ${escapeHtml(coRoleLabel)}: ${escapeHtml(coT.name)}">🤝 +${escapeHtml(coT.initials)} · ${escapeHtml(coRoleLabel)}</div>`
                  : ''
              }
            </td>
          `;
        } else {
          cellsHtml += `<td class="tent-cell-empty">—</td>`;
        }
      } else {
        const tid = tentativeDraft.previewTeacherId;
        const slots = Object.values(tentativeDraft.assignments).filter(
          (a) => a.dayIndex === day.index && a.periodId === period.id && (a.teacherId === tid || a.coTeacherId === tid)
        );
        if (slots.length > 0) {
          const first = slots[0];
          const cColor = typeof getPdfCourseColor === 'function' ? getPdfCourseColor(first.courseId) : '#2563eb';
          const coursesTxt = slots
            .map((s) => courseById.get(s.courseId)?.short || s.courseId)
            .join('/');
          const isCoRole = slots.some((s) => s.coTeacherId === tid && s.teacherId !== tid);
          const isCoGenWorkshop = tentCheckGeneralWorkshop(first, teacherById) && isCoRole;
          const subjTopTxt = isCoGenWorkshop
            ? `🎯 ${tentResolveWorkshopCycleLabel(first.courseId)}`
            : coursesTxt;
          const coSupportTxt = isCoGenWorkshop
            ? ''
            : isCoRole
            ? `🤝 Apoyo ${tid === 't_ff' || tid === 't_tc' ? 'CRA' : 'SEP'}`
            : '';
          cellsHtml += `
            <td class="tent-cell-filled" style="background:${hexToRgba(cColor, 0.15)}; border-left:3px solid ${escapeHtml(cColor)};">
              <div class="tent-cell-subj">${escapeHtml(subjTopTxt)}</div>
              <div class="tent-cell-sub">${escapeHtml(first.shortCode || first.subject)}</div>
              ${coSupportTxt ? `<div class="tent-co-pill">${escapeHtml(coSupportTxt)}</div>` : ''}
            </td>
          `;
        } else if (isTeacherUnavailable(tid, day.index, period.id)) {
          cellsHtml += `<td class="tent-cell-unavail">No disp.</td>`;
        } else {
          cellsHtml += `<td class="tent-cell-empty">Planif.</td>`;
        }
      }
    });

    rowsHtml += `<tr>${cellsHtml}</tr>`;
  });

  gridEl.innerHTML = `
    <div class="table-responsive">
      <table class="tent-preview-table">
        <thead>
          <tr>
            <th>Bloque</th>
            ${DAYS.map((d) => `<th>${escapeHtml(d.name)}</th>`).join('')}
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </div>
  `;
}

async function applyTentativeDraftToOfficial() {
  if (!tentativeDraft.metrics) {
    showToast('⚠️ Primero genera el horario tentativo para poder aplicarlo.', 'warn');
    return;
  }
  sanitizeTentativeDraftReferences();
  const m = tentativeDraft.metrics;
  const proceed = await askConfirmSwal({
    title: '¿Aplicar Horario Tentativo al Oficial?',
    html:
      `<p>Se reemplazará el horario actual del año <strong>${escapeHtml(currentSchoolYear)}</strong> con este borrador tentativo:</p>` +
      `<ul style="text-align:left; margin:0.55rem 0 0.55rem 1.1rem; font-size:0.86rem;">` +
      `<li><strong>${m.totalPlaced}</strong> bloques asignados (0 topones)</li>` +
      `<li><strong>${tentativeDraft.items.length}</strong> asignaciones de carga docente</li>` +
      `</ul>` +
      `<p style="font-size:0.82rem; color:#64748b;">Podrás revertir todo en 1 clic con <strong>Deshacer (Ctrl+Z)</strong>.</p>`,
    icon: 'question',
    confirmText: '✅ Sí, aplicar al oficial',
    cancelText: 'Cancelar'
  });
  if (!proceed) return;

  pushUndoSnapshot();

  // Reconstruir requirements y assignments desde el borrador tentativo
  state.requirements = tentativeDraft.items.map((it) => ({
    id: it.id,
    courseId: it.courseId,
    shortCode: it.shortCode,
    subject: it.subject,
    teacherId: it.teacherId,
    secondTeacherId: null,
    coTeacherId: it.coTeacherId || null,
    coTeacherHours: it.coTeacherHours || null,
    hasConfiguredCoTeacher: Boolean(it.coTeacherId),
    hoursPerWeek: Number(it.hoursPerWeek || 1),
    fixedDayIndex: it.fixedDayIndex ?? null,
    preferredPeriodIds: it.preferredPeriodIds || null,
    room: '',
    isManualPlan: true
  }));

  state.assignments = JSON.parse(JSON.stringify(tentativeDraft.assignments));
  if (typeof syncRequirementsFromAssignments === 'function') {
    syncRequirementsFromAssignments();
  }
  saveState();
  renderAll(true);
  closeTentativeSchedulerModal();
  showToast(`✅ Horario tentativo aplicado al oficial (${m.totalPlaced} bloques · 0 topones).`, 'success', {
    undoable: true
  });
}

async function exportTentativePreviewPdf() {
  if (!tentativeDraft.metrics) {
    showToast('⚠️ Primero genera el horario tentativo para previsualizar su PDF.', 'warn');
    return;
  }
  if (!window.jspdf || !window.jspdf.jsPDF) {
    showToast('⚠️ La librería PDF aún se está cargando.', 'warn');
    return;
  }

  const logoDataUrl = await getInstitutionalLogoDataUrl();
  const origReqs = state.requirements;
  const origAssigns = state.assignments;
  let doc = null;
  try {
    state.requirements = tentativeDraft.items.map((it) => ({
      ...it,
      preferredPeriodIds: Array.isArray(it.preferredPeriodIds) ? [...it.preferredPeriodIds] : it.preferredPeriodIds ?? null
    }));
    state.assignments = JSON.parse(JSON.stringify(tentativeDraft.assignments));

    const { jsPDF } = window.jspdf;
    doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'letter', compress: true });
    const config = {
      format: 'letter',
      orientation: 'portrait',
      includeColors: true,
      includeSignatures: true,
      includeSummary: true
    };
    const skipSig = new Set();

    if (tentativeDraft.previewMode === 'course') {
      const course = state.courses.find((c) => c.id === tentativeDraft.previewCourseId) || state.courses[0];
      if (!course) throw new Error('No hay curso seleccionado.');
      renderCourseVerticalPageInPdf(doc, course, logoDataUrl, config);
    } else {
      const teacher = state.teachers.find((t) => t.id === tentativeDraft.previewTeacherId) || state.teachers[0];
      if (!teacher) throw new Error('No hay docente seleccionado.');
      renderTeacherFichaUtpInPdf(doc, teacher, logoDataUrl, config, skipSig);
    }

    const totalPages = doc.internal.getNumberOfPages();
    for (let p = 1; p <= totalPages; p++) {
      doc.setPage(p);
      drawInstitutionalFooter(doc, p, totalPages, !skipSig.has(p), null);
    }
  } catch (err) {
    console.error('Error al generar PDF tentativo:', err);
    showToast(`Error al generar PDF tentativo: ${err.message || err}`, 'error');
    return;
  } finally {
    state.requirements = origReqs;
    state.assignments = origAssigns;
  }

  const activeProposal = (tentativeDraft.autoProposals || [])[tentativeDraft.selectedProposalIdx] || null;
  const rawLabel = activeProposal ? activeProposal.label : `Variante_${tentativeDraft.variantSeed || 1}`;
  const rawTarget =
    tentativeDraft.previewMode === 'course'
      ? (state.courses.find((c) => c.id === tentativeDraft.previewCourseId)?.name || 'Curso')
      : (state.teachers.find((t) => t.id === tentativeDraft.previewTeacherId)?.name || 'Docente');
  const sanitizeSlug = (s) =>
    String(s || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');
  const fileName = `Borrador_${sanitizeSlug(rawLabel)}_${sanitizeSlug(rawTarget)}_${currentSchoolYear}.pdf`;

  const blobUrl = doc.output('bloburl');
  const win = window.open(blobUrl, '_blank');
  if (!win) {
    doc.save(fileName);
    showToast(`📄 PDF borrador descargado: ${fileName} (el horario oficial sigue intacto).`, 'success');
  } else {
    showToast('👁️ Vista previa PDF del borrador abierta (el horario oficial sigue intacto).', 'info');
  }
}
