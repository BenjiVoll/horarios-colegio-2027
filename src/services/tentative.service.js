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

    // 2. Talleres -> equipo de talleres multi-curso
    if (shortCode === 'TE' || shortCode === 'TR') {
      const ws = teachers.find((t) => t.isMultiCourseWorkshop || normalizeTextForMatch(t.specialty).includes('taller'));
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
          { shortCode: 'MUS', subject: 'MÚSICA', hours: isSeventhOrEighth ? 1 : 2 },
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
 * Ejecuta la Generación Automática Total (reparte horas + genera 3 propuestas de horario completas)
 */
function autoGenerateFullSchoolProposals() {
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
  const hrsWrap = document.getElementById('tentAutoTeacherHoursWrap');
  const hrsTable = document.getElementById('tentAutoTeacherHoursTable');
  if (!propWrap || !propGrid || !hrsWrap || !hrsTable) return;

  const proposals = tentativeDraft.autoProposals || [];
  if (proposals.length === 0) {
    propWrap.classList.add('hidden');
    hrsWrap.classList.add('hidden');
    return;
  }

  propWrap.classList.remove('hidden');
  hrsWrap.classList.remove('hidden');

  propGrid.innerHTML = proposals
    .map((p, idx) => {
      const m = p.metrics;
      const pct = m.totalRequested > 0 ? Math.round((m.totalPlaced / m.totalRequested) * 100) : 100;
      const isSelected = idx === tentativeDraft.selectedProposalIdx;
      return `
        <button type="button" class="tent-proposal-card ${isSelected ? 'is-selected' : ''}" data-prop-idx="${idx}">
          <div class="tent-proposal-top">
            <strong>${escapeHtml(p.label)}</strong>
            ${idx === 0 ? '<span class="tent-proposal-badge">⭐ Recomendada</span>' : ''}
          </div>
          <div class="tent-proposal-stats">
            <span>✅ Cobertura: <strong>${m.totalPlaced}/${m.totalRequested}</strong> (${pct}%)</span>
            <span>🛡️ Conflictos: <strong>0 topones</strong></span>
            <span>🪟 Ventanas docentes: <strong>${m.totalGaps}</strong></span>
          </div>
        </button>
      `;
    })
    .join('');

  propGrid.querySelectorAll('.tent-proposal-card').forEach((card) => {
    card.addEventListener('click', () => {
      selectAutoProposal(Number(card.dataset.propIdx), true);
    });
  });

  // Renderizar tabla de horas generadas automáticamente por profesor
  const courseById = new Map(state.courses.map((c) => [c.id, c]));
  const items = tentativeDraft.items || [];

  const rowsHtml = state.teachers
    .map((t) => {
      const tItems = items.filter((it) => it.teacherId === t.id || it.coTeacherId === t.id);
      const totalPed = tItems.reduce((acc, it) => acc + Number(it.hoursPerWeek || 0), 0);
      const otherAndSep = Number(t.otherLectivasHours || 0) + Number(t.sepHours || 0);
      const aulaChrono = ((totalPed + otherAndSep) * 45) / 60;
      const contract = Number(t.contractChrono || 38);
      const pct = contract > 0 ? Math.round((aulaChrono / contract) * 100) : 0;
      const over65 = !t.isMultiCourseWorkshop && pct > 66;

      const summaryTxt = tItems
        .map((it) => {
          const c = courseById.get(it.courseId);
          return `${c ? c.short : it.courseId} ${it.shortCode}(${it.hoursPerWeek}h)`;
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

  const unplacedQueue = [];

  // Fase 1: Colocar bloques pares (90 min) y luego bloques individuales sin topones
  sortedItems.forEach((item) => {
    let remaining = Number(item.hoursPerWeek || 0);

    // 1a. Respetar día/bloques fijos si existen (ej. talleres)
    if (item.fixedDayIndex !== null && item.fixedDayIndex !== undefined && Array.isArray(item.preferredPeriodIds)) {
      item.preferredPeriodIds.forEach((pid) => {
        if (remaining <= 0) return;
        const p = classPeriods.find((x) => x.id === pid);
        if (!p || isPeriodDisabledOnDay(p, item.fixedDayIndex)) return;
        const k = slotKey(item.courseId, item.fixedDayIndex, pid);
        if (working[k]) return;
        const cl = getClashes(item, item.fixedDayIndex, pid);
        if (cl && cl.length === 0) {
          addAssign(item, item.fixedDayIndex, pid);
          remaining--;
        }
      });
    }

    // 1b. Pares de 90 min (2 bloques seguidos sin recreo)
    while (remaining >= 2) {
      let bestPair = null;
      let bestSc = Infinity;
      for (const d of DAYS) {
        for (const [pA, pB] of consecutivePairs) {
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

    // Intentar colocación directa primero
    let placedDirect = false;
    for (const s of validSlots) {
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

    // Buscar el movimiento con menos desalojos (evictions)
    let bestPick = null;
    let bestCost = Infinity;
    for (const s of validSlots) {
      const cl = getClashes(item, s.day, s.periodId);
      if (!cl) continue; // Docente bloqueado en ese horario
      const occ = working[slotKey(item.courseId, s.day, s.periodId)] || null;
      if (occ && occ.reqId === item.id) continue;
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
  const kpiEl = document.getElementById('tentativePreviewKpis');
  const warnEl = document.getElementById('tentativeUnplacedNotice');
  const targetSel = document.getElementById('tentPreviewTargetSelect');
  const gridEl = document.getElementById('tentativePreviewGrid');
  if (!gridEl) return;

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
        <span>Topones</span>
        <strong>0 Topones</strong>
      </div>
      <div class="tent-kpi">
        <span>Ventanas docentes</span>
        <strong>${m.totalGaps} bloques</strong>
      </div>
      <div class="tent-kpi">
        <span>Variante</span>
        <strong>#${m.variantSeed}</strong>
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
          const color = t?.color || '#2563eb';
          cellsHtml += `
            <td class="tent-cell-filled" style="background:${hexToRgba(color, 0.14)}; border-left:3px solid ${escapeHtml(color)};">
              <div class="tent-cell-subj">${escapeHtml(a.shortCode || a.subject)}</div>
              <div class="tent-cell-sub">${escapeHtml(t ? `${t.initials} · ${t.name.split(' ')[0]}` : '')}</div>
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
          cellsHtml += `
            <td class="tent-cell-filled" style="background:${hexToRgba(cColor, 0.15)}; border-left:3px solid ${escapeHtml(cColor)};">
              <div class="tent-cell-subj">${escapeHtml(coursesTxt)}</div>
              <div class="tent-cell-sub">${escapeHtml(first.shortCode || first.subject)}</div>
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

  const origReqs = state.requirements;
  const origAssigns = state.assignments;
  try {
    state.requirements = tentativeDraft.items.map((it) => ({ ...it }));
    state.assignments = tentativeDraft.assignments;

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'letter', compress: true });
    const logoDataUrl = await getInstitutionalLogoDataUrl();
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

    const blobUrl = doc.output('bloburl');
    const win = window.open(blobUrl, '_blank');
    if (!win) {
      showToast('⚠️ El navegador bloqueó la ventana emergente del PDF.', 'warn');
    } else {
      showToast('👁️ Vista previa PDF del borrador abierta (el horario oficial sigue intacto).', 'info');
    }
  } catch (err) {
    console.error('Error al generar PDF tentativo:', err);
    showToast(`Error al generar PDF tentativo: ${err.message || err}`, 'error');
  } finally {
    state.requirements = origReqs;
    state.assignments = origAssigns;
  }
}
