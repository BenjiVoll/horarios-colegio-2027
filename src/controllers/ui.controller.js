function getActiveTabId() {
  const activePanel = document.querySelector('.tab-panel.active');
  return activePanel ? activePanel.id : 'tab-calendario';
}

function renderTabById(tabId) {
  switch (tabId) {
    case 'tab-calendario':
      renderSchedulerTab();
      break;
    case 'tab-resumen':
      renderPanoramaGeneralTab();
      break;
    case 'tab-profesor-vista':
      renderTeacherViewTab();
      break;
    case 'tab-profesores':
      renderTeachersManagementTab();
      break;
    case 'tab-cursos':
      renderCoursesManagementTab();
      break;
    case 'tab-bloques':
      renderPeriodsTab();
      break;
    default:
      break;
  }
}

function renderAll(forceAllTabs = false) {
  ensureValidSelections();
  updateGlobalCounters();
  if (forceAllTabs) {
    renderSchedulerTab();
    renderPanoramaGeneralTab();
    renderTeacherViewTab();
    renderTeachersManagementTab();
    renderCoursesManagementTab();
    renderPeriodsTab();
    if (typeof refreshAllRichSelects === 'function') refreshAllRichSelects();
    return;
  }
  renderTabById(getActiveTabId());
  if (typeof refreshAllRichSelects === 'function') refreshAllRichSelects();
}

function ensureValidSelections() {
  if (!ui.activeCourseId || !state.courses.some((c) => c.id === ui.activeCourseId)) {
    ui.activeCourseId = state.courses[0]?.id || null;
  }
  if (!ui.selectedPlanCourseId || !state.courses.some((c) => c.id === ui.selectedPlanCourseId)) {
    ui.selectedPlanCourseId = state.courses[0]?.id || null;
  }
  if (!ui.activeViewTeacherId || !state.teachers.some((t) => t.id === ui.activeViewTeacherId)) {
    ui.activeViewTeacherId = state.teachers[0]?.id || null;
  }
  if (!ui.brushTeacherId || !state.teachers.some((t) => t.id === ui.brushTeacherId)) {
    ui.brushTeacherId = state.teachers[0]?.id || '';
  }
  if (ui.brushCoTeacherId && (!state.teachers.some((t) => t.id === ui.brushCoTeacherId) || ui.brushCoTeacherId === ui.brushTeacherId)) {
    ui.brushCoTeacherId = '';
  }
  if (!ui.brushSubjectCode) {
    ui.brushSubjectCode = 'LENG';
  }
  if (
    ui.selectedPaletteReqId &&
    ui.selectedPaletteReqId !== 'ERASER' &&
    ui.selectedPaletteReqId !== 'SWAP' &&
    ui.selectedPaletteReqId !== 'BRUSH' &&
    !state.requirements.some((r) => r.id === ui.selectedPaletteReqId && r.courseId === ui.activeCourseId)
  ) {
    ui.selectedPaletteReqId = null;
    ui.selectedPaletteTeacherId = null;
  }
  if (ui.selectedPaletteTeacherId && !state.teachers.some((t) => t.id === ui.selectedPaletteTeacherId)) {
    ui.selectedPaletteTeacherId = null;
  }
  if (ui.swapSourceSlot && ui.swapSourceSlot.courseId !== ui.activeCourseId) {
    ui.swapSourceSlot = null;
  }
}

function getActiveBrushPayload() {
  const teacher = state.teachers.find((t) => t.id === ui.brushTeacherId) || state.teachers[0] || null;
  if (!teacher) return null;
  const coTeacher =
    ui.brushCoTeacherId && ui.brushCoTeacherId !== teacher.id
      ? state.teachers.find((t) => t.id === ui.brushCoTeacherId) || null
      : null;

  if (ui.brushSubjectCode === 'CUSTOM') {
    const rawName = String(ui.brushCustomSubject || '').trim();
    const rawCode = String(ui.brushCustomShortCode || '').trim();
    const meta = resolveSubjectMeta(rawName || 'TALLER', rawCode);
    return {
      subject: meta ? meta.subject : 'TALLER',
      shortCode: meta ? meta.shortCode : 'TAL',
      teacherId: teacher.id,
      teacher,
      coTeacherId: coTeacher ? coTeacher.id : null,
      coTeacher
    };
  }

  const meta = resolveSubjectMeta(ui.brushSubjectCode) || {
    subject: 'LENGUAJE Y COMUNICACIÓN',
    shortCode: 'LENG'
  };
  return {
    subject: meta.subject,
    shortCode: meta.shortCode,
    teacherId: teacher.id,
    teacher,
    coTeacherId: coTeacher ? coTeacher.id : null,
    coTeacher
  };
}

/* --------------------------------------------------------------------------
   TAB 1: HORARIO POR CURSO (1º a 8º) — ARMA AUTOMÁTICAMENTE EL PLAN DE ESTUDIO
   -------------------------------------------------------------------------- */
function renderSchedulerTab() {
  const selectCourse = document.getElementById('selectActiveCourse');
  const quickPills = document.getElementById('courseQuickPills');
  selectCourse.innerHTML = '';
  quickPills.innerHTML = '';

  if (state.courses.length === 0) {
    selectCourse.innerHTML = '<option value="">Sin cursos creados</option>';
    document.getElementById('courseSubjectsPalette').innerHTML = '';
    document.getElementById('courseScheduleBody').innerHTML = '';
    renderLiveTeacherHoursSidebar();
    return;
  }

  state.courses.forEach((c) => {
    const opt = document.createElement('option');
    opt.value = c.id;
    opt.textContent = c.name;
    if (c.id === ui.activeCourseId) opt.selected = true;
    selectCourse.appendChild(opt);

    const pill = document.createElement('button');
    pill.type = 'button';
    pill.className = `course-pill-btn ${c.id === ui.activeCourseId ? 'active' : ''}`;
    pill.textContent = c.short || c.name.slice(0, 4);
    pill.addEventListener('click', () => {
      ui.activeCourseId = c.id;
      if (ui.selectedPaletteReqId && !['ERASER', 'SWAP', 'BRUSH'].includes(ui.selectedPaletteReqId)) {
        ui.selectedPaletteReqId = null;
        ui.selectedPaletteTeacherId = null;
      }
      ui.paletteSecondTeacherOpenReqId = null;
      ui.swapSourceSlot = null;
      renderSchedulerTab();
    });
    quickPills.appendChild(pill);
  });

  const activeCourse = state.courses.find((c) => c.id === ui.activeCourseId);
  const headTeacher = activeCourse && activeCourse.headTeacherId ? state.teachers.find((t) => t.id === activeCourse.headTeacherId) : null;
  const assistantText = activeCourse && activeCourse.assistantName ? `A: ${activeCourse.assistantName}` : '';
  const titleParts = [];
  if (headTeacher) titleParts.push(`Jefatura: ${headTeacher.name}`);
  if (assistantText) titleParts.push(assistantText);

  document.getElementById('calendarCourseTitle').textContent = activeCourse
    ? `Horario Semanal ${currentSchoolYear} — ${activeCourse.name}${titleParts.length ? ` (${titleParts.join(' · ')})` : ''}`
    : `Horario del Curso (${currentSchoolYear})`;

  const staffSummaryEl = document.getElementById('courseStaffSummary');
  if (staffSummaryEl && activeCourse) {
    if (headTeacher || activeCourse.assistantName || isFirstCycleCourse(activeCourse)) {
      const headBadge = headTeacher
        ? `<span class="staff-mini-pill">👨‍🏫 Prof. Jefe: <strong>${escapeHtml(headTeacher.name)}</strong></span>`
        : `<span class="staff-mini-pill muted">👨‍🏫 Sin prof. jefe</span>`;
      const asstBadge = activeCourse.assistantName
        ? `<span class="staff-mini-pill asst">🤝 Asistente (A:): <strong>${escapeHtml(activeCourse.assistantName)}</strong></span>`
        : isFirstCycleCourse(activeCourse)
        ? `<span class="staff-mini-pill muted">🤝 A: Pendiente</span>`
        : '';
      staffSummaryEl.innerHTML = `${headBadge}${asstBadge}`;
      staffSummaryEl.classList.remove('hidden');
    } else {
      staffSummaryEl.innerHTML = '';
      staffSummaryEl.classList.add('hidden');
    }
  }

  const courseReqs = state.requirements.filter((r) => r.courseId === ui.activeCourseId);
  const maxWeeklySlots = getTotalWeeklyClassSlots(state.periods);
  const coursePlannedTotal = courseReqs.reduce((acc, r) => acc + Number(r.hoursPerWeek || 0), 0);
  let totalCourseAssignedBlocks = 0;
  for (const k in state.assignments) {
    if (state.assignments[k].courseId === ui.activeCourseId) totalCourseAssignedBlocks++;
  }
  const pct = maxWeeklySlots > 0 ? Math.min(100, Math.round((totalCourseAssignedBlocks / maxWeeklySlots) * 100)) : 0;

  document.getElementById('courseProgressSummary').innerHTML = `
    <div style="display:flex; justify-content:space-between; font-weight:700;">
      <span>Bloques en Horario (${currentSchoolYear}):</span>
      <span>${totalCourseAssignedBlocks} / ${maxWeeklySlots} bloques (${pct}%)</span>
    </div>
    ${
      coursePlannedTotal > 0 && coursePlannedTotal !== totalCourseAssignedBlocks
        ? `<div style="font-size:0.74rem; color:${coursePlannedTotal > maxWeeklySlots ? '#dc2626' : '#475569'}; margin-top:2px; font-weight:600;">
             Plan de carga del curso: ${coursePlannedTotal} hrs ${coursePlannedTotal > maxWeeklySlots ? `(⚠️ +${coursePlannedTotal - maxWeeklySlots}h sobre tope de ${maxWeeklySlots})` : ''}
           </div>`
        : ''
    }
    <div class="progress-bar-track">
      <div class="progress-bar-fill ${pct === 100 && maxWeeklySlots > 0 ? 'complete' : ''}" style="width:${pct}%"></div>
    </div>
  `;

  // Banner contextual para Carga 2027 y alertas de sobrecarga (> 38 bloques)
  const cargaBannerEl = document.getElementById('yearCargaNoticeBanner');
  if (cargaBannerEl) {
    const is2027 = String(currentSchoolYear) === '2027';
    const has2027Roster = state.teachers.some((t) => t.id === 't_ro' || t.id === 't_dani');
    const overloads = typeof getCargaOverloadWarnings === 'function' ? getCargaOverloadWarnings() : { hasWarnings: false, courseOverloads: [], teacherOverloads: [] };

    if (!has2027Roster) {
      cargaBannerEl.innerHTML = `
        <div class="carga-banner-flex">
          <div>
            <strong>📅 Nueva Carga Horaria 2027 disponible:</strong> Tu base en la nube aún conserva la lista anterior. Haz clic al lado para vaciar la lista antigua y rellenarla con la <strong>Carga Oficial 2027</strong>.
          </div>
          <div style="display:flex; gap:0.4rem; flex-wrap:wrap;">
            <button type="button" class="btn btn-primary btn-xs" id="btnBannerLoad2027Auto">🔄 Vaciar anterior y Rellenar Carga 2027</button>
          </div>
        </div>
      `;
      cargaBannerEl.classList.remove('hidden');
      cargaBannerEl.querySelector('#btnBannerLoad2027Auto')?.addEventListener('click', () => {
        if (typeof applyOfficial2027Preset === 'function') applyOfficial2027Preset(true);
      });
    } else if (overloads.hasWarnings) {
      const tWarn = overloads.teacherOverloads
        .map((x) => `<strong>${escapeHtml(x.teacher.name)}</strong> (${x.planned}h planificadas vs máx. ${x.maxWeeklySlots} bloques)`)
        .join(', ');
      const cWarn = overloads.courseOverloads
        .map((x) => `<strong>${escapeHtml(x.course.short || x.course.name)}</strong> (${x.planned}h)`)
        .join(', ');
      const parts = [];
      if (tWarn) parts.push(`Docentes sobre 38 bloques: ${tWarn}`);
      if (cWarn) parts.push(`Cursos sobre 38 bloques: ${cWarn}`);
      cargaBannerEl.innerHTML = `
        <div class="carga-banner-flex warn">
          <div>
            ℹ️ <strong>Observación de Carga Horaria (${currentSchoolYear}):</strong> ${parts.join(' · ')}. El calendario asignará hasta completar los ${overloads.maxWeeklySlots} bloques semanales sin topones.
          </div>
        </div>
      `;
      cargaBannerEl.classList.remove('hidden');
    } else {
      cargaBannerEl.innerHTML = '';
      cargaBannerEl.classList.add('hidden');
    }
  }

  // Renderizar Constructor Directo Ramo + Profesor (Paso A + Paso B)
  const chipsContainer = document.getElementById('brushSubjectChips');
  const customRow = document.getElementById('brushCustomSubjectRow');
  const customSubjInput = document.getElementById('brushCustomSubjectInput');
  const customCodeInput = document.getElementById('brushCustomCodeInput');
  const brushTeacherSel = document.getElementById('brushTeacherSelect');
  const brushCoTeacherSel = document.getElementById('brushCoTeacherSelect');
  const brushDualNotice = document.getElementById('brushDualCycleNotice');
  const btnBrushStatus = document.getElementById('btnBrushToggleStatus');

  if (chipsContainer) {
    const catalog = typeof SUBJECTS_CATALOG !== 'undefined' ? SUBJECTS_CATALOG : [];
    chipsContainer.innerHTML =
      catalog
        .map((item) => {
          const isAct = ui.brushSubjectCode === item.shortCode;
          return `<button type="button" class="brush-chip-btn ${isAct ? 'active' : ''}" data-code="${escapeHtml(
            item.shortCode
          )}" title="${escapeHtml(item.subject)}">${escapeHtml(item.shortCode)}</button>`;
        })
        .join('') +
      `<button type="button" class="brush-chip-btn ${ui.brushSubjectCode === 'CUSTOM' ? 'active' : ''}" data-code="CUSTOM" title="Escribir otra asignatura o taller">+ Otra</button>`;

    chipsContainer.querySelectorAll('.brush-chip-btn').forEach((chipBtn) => {
      chipBtn.addEventListener('click', () => {
        const code = chipBtn.dataset.code;
        ui.brushSubjectCode = code;
        ui.brushShowCoTeacher = false;
        ui.selectedPaletteReqId = 'BRUSH';
        ui.selectedPaletteTeacherId = null;
        ui.swapSourceSlot = null;

        // Si este curso ya tenía un profesor / co-docente asignado a ese ramo, sugerirlo automáticamente
        if (code !== 'CUSTOM') {
          const existingReq = courseReqs.find((r) => normalizeTextForMatch(r.shortCode) === normalizeTextForMatch(code));
          if (existingReq) {
            if (existingReq.teacherId) {
              ui.brushTeacherId = existingReq.teacherId;
            }
            ui.brushCoTeacherId = existingReq.coTeacherId || '';
          } else if (code === 'T' || code === 'TE' || code === 'TR') {
            const tallerProf = state.teachers.find((t) => t.isMultiCourseWorkshop);
            if (tallerProf) ui.brushTeacherId = tallerProf.id;
            ui.brushCoTeacherId = '';
          } else {
            ui.brushCoTeacherId = '';
          }
        }
        renderSchedulerTab();
      });
    });
  }

  if (customRow) {
    customRow.classList.toggle('hidden', ui.brushSubjectCode !== 'CUSTOM');
    if (customSubjInput && customSubjInput.value !== ui.brushCustomSubject) {
      customSubjInput.value = ui.brushCustomSubject;
    }
    if (customCodeInput && customCodeInput.value !== ui.brushCustomShortCode) {
      customCodeInput.value = ui.brushCustomShortCode;
    }
  }

  if (brushTeacherSel) {
    brushTeacherSel.innerHTML = state.teachers
      .map((t) => {
        const hrs = getAssignedHoursForTeacher(t.id);
        return `<option value="${t.id}" ${t.id === ui.brushTeacherId ? 'selected' : ''}>[${escapeHtml(
          t.initials
        )}] ${escapeHtml(t.name)} (${hrs}h)</option>`;
      })
      .join('');
  }

  const brushPayloadPreview = getActiveBrushPayload();
  const isCoTeach34Brush = brushPayloadPreview
    ? canCourseSubjectHaveCoTeacher34(activeCourse, brushPayloadPreview.subject, brushPayloadPreview.shortCode)
    : false;

  const mainStepLabel = document.getElementById('brushMainTeacherStepLabel');
  const coToggleRow = document.getElementById('brushCoTeacherToggleRow');
  const coBox = document.getElementById('brushCoTeacherBox');
  const coStepLabel = document.getElementById('brushCoTeacherStepLabel');
  const btnHideCo = document.getElementById('btnHideBrushCoTeacher');
  const showCoBox = Boolean(ui.brushCoTeacherId || ui.brushShowCoTeacher || ui.brushSubjectCode === 'EF' || isCoTeach34Brush);
  if (mainStepLabel) {
    mainStepLabel.textContent = isCoTeach34Brush ? 'B. 1º Profesor(a) en el bloque:' : 'B. Elige Profesor(a):';
  }
  if (coToggleRow && coBox) {
    coToggleRow.classList.toggle('hidden', showCoBox);
    coBox.classList.toggle('hidden', !showCoBox);
  }
  if (coStepLabel) {
    coStepLabel.textContent = isCoTeach34Brush
      ? 'C. 2º Profesor(a) en el bloque (Co-docencia 3º-4º):'
      : 'C. Co-docente / Apoyo SEP en sala:';
  }
  if (btnHideCo) {
    btnHideCo.classList.toggle('hidden', isCoTeach34Brush);
  }

  if (brushCoTeacherSel) {
    brushCoTeacherSel.innerHTML =
      `<option value="">${isCoTeach34Brush ? '— Elegir 2º profesor(a) para el bloque —' : '— Sin co-docente en este bloque —'}</option>` +
      state.teachers
        .filter((t) => !t.isMultiCourseWorkshop && t.id !== ui.brushTeacherId)
        .map((t) => {
          const hrs = getAssignedHoursForTeacher(t.id);
          return `<option value="${t.id}" ${t.id === ui.brushCoTeacherId ? 'selected' : ''}>👥 [${escapeHtml(
            t.initials
          )}] ${escapeHtml(t.name)} (${hrs}h)</option>`;
        })
        .join('');
  }

  const brushPayload = getActiveBrushPayload();
  if (brushDualNotice && brushPayload) {
    if (isCoTeach34Brush) {
      brushDualNotice.textContent =
        '👥 Co-docencia 3º y 4º Básico: los 2 profesores seleccionados arriba quedarán juntos en el mismo bloque de Lenguaje / Matemática.';
      brushDualNotice.classList.remove('hidden');
    } else {
      brushDualNotice.classList.add('hidden');
    }
  }

  if (btnBrushStatus && brushPayload) {
    const isBrushOn = ui.selectedPaletteReqId === 'BRUSH';
    const coNote = brushPayload.coTeacher ? ` + 🤝 ${escapeHtml(brushPayload.coTeacher.initials)} (SEP)` : '';
    btnBrushStatus.classList.toggle('is-painting', isBrushOn);
    btnBrushStatus.innerHTML = isBrushOn
      ? `🖌️ <strong>Pintando:</strong> [${escapeHtml(brushPayload.shortCode)}] ${escapeHtml(
          brushPayload.subject
        )} — ${escapeHtml(brushPayload.teacher.name)} (${escapeHtml(
          brushPayload.teacher.initials
        )})${coNote}<div style="font-size:0.69rem; font-weight:600; opacity:0.92; margin-top:2px;">Haz clic en los bloques del calendario · Toca aquí para soltar pincel</div>`
      : `▶️ <strong>Usar este pincel:</strong> [${escapeHtml(brushPayload.shortCode)}] ${escapeHtml(
          brushPayload.subject
        )} — ${escapeHtml(brushPayload.teacher.initials)}${coNote} (Clic para activar)`;
  }

  // Lista resumen del Plan de Estudio que se va armando en este curso
  const miniCountEl = document.getElementById('builtPlanMiniCount');
  if (miniCountEl) {
    miniCountEl.textContent = `${courseReqs.length} ramo(s) · ${totalCourseAssignedBlocks}h`;
  }

  const paletteEl = document.getElementById('courseSubjectsPalette');
  paletteEl.innerHTML = '';

  if (courseReqs.length === 0) {
    paletteEl.innerHTML = `
      <div style="padding:0.65rem 0.75rem; background:#f8fafc; border:1px dashed #cbd5e1; border-radius:8px; font-size:0.77rem; color:#475569; line-height:1.4;">
        ✨ <strong>Curso en blanco (0 bloques):</strong> Elige <strong>Asignatura + Profesor</strong> arriba y haz clic en las celdas del horario (o toca cualquier celda directamente). El Plan de Estudio se irá armando solo aquí.
      </div>
    `;
  }

  courseReqs.forEach((req) => {
    const isCoTeach34 = canCourseSubjectHaveCoTeacher34(activeCourse, req.subject, req.shortCode);
    const coTeacher = req.coTeacherId ? state.teachers.find((t) => t.id === req.coTeacherId) : null;
    const assigned = getAssignedHoursForRequirement(req.id);

    if (isCoTeach34 || coTeacher) {
      const t1 = state.teachers.find((t) => t.id === req.teacherId);
      const isCardSelected = ui.selectedPaletteReqId === req.id;
      const isEditingCo = ui.paletteSecondTeacherOpenReqId === req.id;

      const card = document.createElement('div');
      card.className = `palette-dual-card ${isCardSelected ? 'has-active-selection' : ''}`;

      const coSelectorHtml = isEditingCo
        ? `
          <div class="palette-inline-second-box">
            <select class="form-control form-control-sm js-co-teacher-sel">
              <option value="">— Sin 2º profesor en el bloque —</option>
              ${state.teachers
                .filter((x) => !x.isMultiCourseWorkshop && x.id !== req.teacherId)
                .map(
                  (x) =>
                    `<option value="${x.id}" ${req.coTeacherId === x.id ? 'selected' : ''}>👥 [${escapeHtml(
                      x.initials
                    )}] ${escapeHtml(x.name)} (${getAssignedHoursForTeacher(x.id)}h)</option>`
                )
                .join('')}
            </select>
            <button type="button" class="btn btn-primary btn-xs js-save-co-t">OK</button>
            <button type="button" class="btn btn-outline btn-xs js-cancel-co-t">✕</button>
          </div>
        `
        : '';

      card.innerHTML = `
        <div class="palette-dual-top">
          <div class="palette-dual-title-wrap">
            <span class="color-swatch" style="background:${t1 ? t1.color : '#2563eb'}; width:26px; height:26px;">${escapeHtml(
        req.shortCode || 'RAMO'
      )}</span>
            <div class="palette-info">
              <div class="palette-subject">${escapeHtml(req.subject)}</div>
              <span class="palette-dual-badge">${
                isCoTeach34 ? '👥 3º-4º · 2 Prof. en el bloque' : '🤝 Co-docencia SEP'
              }</span>
            </div>
          </div>
          <span class="palette-hours ${req.isManualPlan && assigned < req.hoursPerWeek ? 'pending' : 'done'}">${
        req.isManualPlan ? `${assigned}/${req.hoursPerWeek}h` : `${assigned}h`
      }</span>
        </div>

        <div class="palette-dual-teachers">
          ${
            coTeacher
              ? `
                <div class="palette-teacher-subrow">
                  <button type="button" class="palette-teacher-subbtn js-sel-with-co ${isCardSelected ? 'selected' : ''}" draggable="true" title="Haz clic para ubicar bloques con los 2 profesores juntos en la sala">
                    <span class="palette-teacher-subbtn-left">
                      <span class="teacher-initials-badge" style="background:${t1 ? t1.color : '#64748b'}; min-width:22px; height:19px; font-size:0.64rem;">${
                  t1 ? escapeHtml(t1.initials) : '?'
                }</span>
                      <span style="font-size:0.72rem; color:#0f766e; font-weight:800;">+</span>
                      <span class="teacher-initials-badge" style="background:${coTeacher.color}; min-width:22px; height:19px; font-size:0.64rem;">${escapeHtml(
                  coTeacher.initials
                )}</span>
                      <span class="palette-teacher-subbtn-name">${t1 ? escapeHtml(t1.name.split(' ')[0]) : ''} + ${escapeHtml(
                  coTeacher.name.split(' ')[0]
                )}</span>
                    </span>
                    <span class="palette-teacher-subbtn-hrs">${assigned}h</span>
                  </button>
                  <button type="button" class="btn btn-outline btn-xs js-open-co-t" title="Cambiar o quitar el 2º profesor del bloque">✏️</button>
                </div>
              `
              : `
                <div class="palette-teacher-subrow">
                  <button type="button" class="palette-teacher-subbtn js-sel-solo ${isCardSelected ? 'selected' : ''}" draggable="true" title="Haz clic para ubicar bloques en el horario">
                    <span class="palette-teacher-subbtn-left">
                      <span class="teacher-initials-badge" style="background:${t1 ? t1.color : '#64748b'}; min-width:24px; height:19px; font-size:0.66rem;">${
                  t1 ? escapeHtml(t1.initials) : '?'
                }</span>
                      <span class="palette-teacher-subbtn-name">${t1 ? escapeHtml(t1.name) : 'Sin prof. 1'}</span>
                    </span>
                    <span class="palette-teacher-subbtn-hrs">${assigned}h</span>
                  </button>
                </div>
                ${
                  !isEditingCo
                    ? `<button type="button" class="palette-add-second-btn js-open-co-t">+ 👥 Asignar 2º Profesor en el bloque (Co-docencia)</button>`
                    : ''
                }
              `
          }
          ${coSelectorHtml}
        </div>
      `;

      const btnWithCo = card.querySelector('.js-sel-with-co');
      if (btnWithCo && t1 && coTeacher) {
        btnWithCo.addEventListener('click', () => {
          if (isCardSelected) {
            ui.selectedPaletteReqId = null;
            ui.selectedPaletteTeacherId = null;
          } else {
            ui.selectedPaletteReqId = req.id;
            ui.selectedPaletteTeacherId = t1.id;
            ui.selectedPaletteCoMode = 'WITH_CO';
            ui.brushSubjectCode = req.shortCode;
            ui.brushTeacherId = t1.id;
            ui.brushCoTeacherId = coTeacher.id;
          }
          ui.swapSourceSlot = null;
          renderSchedulerTab();
        });
        btnWithCo.addEventListener('dragstart', (e) => {
          e.dataTransfer.setData(
            'text/plain',
            JSON.stringify({ type: 'PALETTE_REQ', reqId: req.id, teacherId: t1.id, coTeacherId: coTeacher.id })
          );
          ui.selectedPaletteReqId = req.id;
          ui.selectedPaletteTeacherId = t1.id;
          ui.selectedPaletteCoMode = 'WITH_CO';
          setTimeout(() => renderCourseCalendarGrid(), 10);
        });
      }

      const btnSolo = card.querySelector('.js-sel-solo');
      if (btnSolo && t1) {
        btnSolo.addEventListener('click', () => {
          if (isCardSelected) {
            ui.selectedPaletteReqId = null;
            ui.selectedPaletteTeacherId = null;
          } else {
            ui.selectedPaletteReqId = req.id;
            ui.selectedPaletteTeacherId = t1.id;
            ui.selectedPaletteCoMode = 'SOLO';
            ui.brushSubjectCode = req.shortCode;
            ui.brushTeacherId = t1.id;
            ui.brushCoTeacherId = '';
          }
          ui.swapSourceSlot = null;
          renderSchedulerTab();
        });
        btnSolo.addEventListener('dragstart', (e) => {
          e.dataTransfer.setData(
            'text/plain',
            JSON.stringify({ type: 'PALETTE_REQ', reqId: req.id, teacherId: t1.id, coTeacherId: null })
          );
          ui.selectedPaletteReqId = req.id;
          ui.selectedPaletteTeacherId = t1.id;
          ui.selectedPaletteCoMode = 'SOLO';
          setTimeout(() => renderCourseCalendarGrid(), 10);
        });
      }

      const btnOpenCo = card.querySelector('.js-open-co-t');
      if (btnOpenCo) {
        btnOpenCo.addEventListener('click', (e) => {
          e.stopPropagation();
          ui.paletteSecondTeacherOpenReqId = ui.paletteSecondTeacherOpenReqId === req.id ? null : req.id;
          renderSchedulerTab();
        });
      }

      const btnSaveCo = card.querySelector('.js-save-co-t');
      if (btnSaveCo) {
        btnSaveCo.addEventListener('click', (e) => {
          e.stopPropagation();
          const selEl = card.querySelector('.js-co-teacher-sel');
          const chosenId = selEl ? selEl.value : '';
          const res = setRequirementCoTeacherQuick(req.id, chosenId, true);
          if (res.ok) {
            ui.paletteSecondTeacherOpenReqId = null;
            if (chosenId) {
              ui.selectedPaletteReqId = req.id;
              ui.selectedPaletteTeacherId = req.teacherId;
              ui.selectedPaletteCoMode = 'WITH_CO';
              ui.brushSubjectCode = req.shortCode;
              ui.brushTeacherId = req.teacherId;
              ui.brushCoTeacherId = chosenId;
              const chosenT = state.teachers.find((x) => x.id === chosenId);
              const skipNote = res.skipped > 0 ? ` (${res.skipped} bloque(s) tenían topón y quedaron solo con titular)` : '';
              showToast(
                `🤝 Co-docencia activada con ${chosenT ? chosenT.name : 'docente'} en ${req.subject}${
                  res.applied > 0 ? ` (${res.applied} bloque(s) actualizados en sala)` : ''
                }${skipNote}.`,
                'success'
              );
            } else {
              ui.selectedPaletteCoMode = 'SOLO';
              ui.brushCoTeacherId = '';
              showToast(`Se quitó el co-docente de ${req.subject}.`, 'info');
            }
            renderAll();
          }
        });
      }

      const btnCancelCo = card.querySelector('.js-cancel-co-t');
      if (btnCancelCo) {
        btnCancelCo.addEventListener('click', (e) => {
          e.stopPropagation();
          ui.paletteSecondTeacherOpenReqId = null;
          renderSchedulerTab();
        });
      }

      paletteEl.appendChild(card);
      return;
    }

    const teacher = state.teachers.find((t) => t.id === req.teacherId);
    const isSelected = ui.selectedPaletteReqId === req.id;
    const color = teacher ? teacher.color : '#64748b';
    const initials = teacher ? teacher.initials : '—';
    const fixedDayLabel =
      req.fixedDayIndex !== undefined && req.fixedDayIndex !== null && req.fixedDayIndex !== ''
        ? DAYS[Number(req.fixedDayIndex)]?.name || ''
        : '';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `palette-item ${isSelected ? 'selected' : ''}`;
    btn.draggable = true;
    btn.innerHTML = `
      <div class="palette-item-left">
        <span class="color-swatch" style="background:${color}">${escapeHtml(req.shortCode || initials)}</span>
        <div class="palette-info">
          <div class="palette-subject">
            ${escapeHtml(req.subject)}
            ${fixedDayLabel ? `<span class="palette-dual-badge" style="margin-left:3px;">📅 ${escapeHtml(fixedDayLabel)}</span>` : ''}
          </div>
          <div class="palette-teacher">👨‍🏫 ${teacher ? `${escapeHtml(teacher.name)} (${escapeHtml(initials)})` : 'Sin prof.'}</div>
          ${coTeacher ? `<div class="palette-teacher" style="color:#0f766e; font-weight:600;">🤝 ${escapeHtml(coTeacher.name)} (${escapeHtml(coTeacher.initials)})</div>` : ''}
        </div>
      </div>
      <span class="palette-hours ${req.isManualPlan && assigned < req.hoursPerWeek ? 'pending' : 'done'}">${
      req.isManualPlan ? `${assigned}/${req.hoursPerWeek}h` : `${assigned}h`
    }</span>
    `;

    btn.addEventListener('click', () => {
      if (ui.selectedPaletteReqId === req.id) {
        ui.selectedPaletteReqId = null;
        ui.selectedPaletteTeacherId = null;
      } else {
        ui.selectedPaletteReqId = req.id;
        ui.selectedPaletteTeacherId = req.teacherId;
        if (teacher) ui.brushTeacherId = teacher.id;
        ui.brushCoTeacherId = req.coTeacherId || '';
      }
      ui.swapSourceSlot = null;
      renderSchedulerTab();
    });

    btn.addEventListener('dragstart', (e) => {
      e.dataTransfer.setData(
        'text/plain',
        JSON.stringify({ type: 'PALETTE_REQ', reqId: req.id, teacherId: req.teacherId })
      );
      ui.selectedPaletteReqId = req.id;
      ui.selectedPaletteTeacherId = req.teacherId;
      setTimeout(() => renderCourseCalendarGrid(), 10);
    });

    paletteEl.appendChild(btn);
  });

  document.getElementById('btnSelectEraser').classList.toggle('selected', ui.selectedPaletteReqId === 'ERASER');
  const btnSwapMode = document.getElementById('btnSelectSwapMode');
  if (btnSwapMode) {
    btnSwapMode.classList.toggle('selected', ui.selectedPaletteReqId === 'SWAP');
  }

  const hintEl = document.getElementById('calendarActiveSelectionHint');
  const mobileBar = document.getElementById('mobileActiveSelectionBar');
  const mobileBarText = document.getElementById('mobileActiveSelectionText');

  if (ui.selectedPaletteReqId === 'ERASER') {
    hintEl.textContent = '🧹 Modo Borrador activo: haz clic sobre cualquier bloque asignado para vaciarlo.';
    if (mobileBar && mobileBarText) {
      mobileBarText.textContent = '🧹 Modo Borrador activo — toca un bloque para vaciarlo';
      mobileBar.classList.remove('hidden');
    }
  } else if (ui.selectedPaletteReqId === 'SWAP') {
    if (ui.swapSourceSlot) {
      const srcAssign = state.assignments[slotKey(ui.swapSourceSlot.courseId, ui.swapSourceSlot.dayIndex, ui.swapSourceSlot.periodId)];
      const srcDayName = DAYS[ui.swapSourceSlot.dayIndex]?.name || '';
      const srcLabel = srcAssign ? `${srcAssign.shortCode || srcAssign.subject} (${srcDayName})` : 'Bloque seleccionado';
      hintEl.textContent = `🔄 Moviendo ${srcLabel}: ahora toca el bloque de destino (libre para mover, u ocupado para intercambiar).`;
      if (mobileBar && mobileBarText) {
        mobileBarText.textContent = `🔄 Moviendo ${srcLabel} → toca destino`;
        mobileBar.classList.remove('hidden');
      }
    } else {
      hintEl.textContent = '🔄 Modo Mover / Intercambiar activo: toca primero el bloque asignado que deseas mover o cambiar de hora.';
      if (mobileBar && mobileBarText) {
        mobileBarText.textContent = '🔄 Modo Mover: toca el 1º bloque a mover';
        mobileBar.classList.remove('hidden');
      }
    }
  } else if (ui.selectedPaletteReqId === 'BRUSH' && brushPayload) {
    const totalTeacherHrs = getAssignedHoursForTeacher(brushPayload.teacherId);
    hintEl.textContent = `🖌️ Pintando: ${brushPayload.subject} — ${brushPayload.teacher.name} (${brushPayload.teacher.initials} · lleva ${totalTeacherHrs}h en total). Haz clic en las celdas del horario para ir armando el Plan de Estudio.`;
    if (mobileBar && mobileBarText) {
      mobileBarText.textContent = `🖌️ ${brushPayload.shortCode} · ${brushPayload.teacher.initials} (${totalTeacherHrs}h)`;
      mobileBar.classList.remove('hidden');
    }
  } else if (ui.selectedPaletteReqId) {
    const selReq = state.requirements.find((r) => r.id === ui.selectedPaletteReqId);
    const activeTeacherId = ui.selectedPaletteTeacherId || (selReq ? selReq.teacherId : null);
    const selTeacher = activeTeacherId ? state.teachers.find((t) => t.id === activeTeacherId) : null;
    const totalTeacherHrs = selTeacher ? getAssignedHoursForTeacher(selTeacher.id) : 0;
    hintEl.textContent = selReq
      ? `📌 Asignando: ${selReq.subject} — ${
          selTeacher ? `${selTeacher.name} (${selTeacher.initials} · lleva ${totalTeacherHrs}h en total)` : ''
        } (Solo se bloquean topones en rojo).`
      : '';
    if (mobileBar && mobileBarText && selReq) {
      mobileBarText.textContent = `📌 ${selReq.shortCode || selReq.subject} · ${
        selTeacher ? `${selTeacher.initials} (${totalTeacherHrs}h)` : ''
      }`;
      mobileBar.classList.remove('hidden');
    }
  } else {
    hintEl.textContent =
      '💡 Elige Asignatura y Profesor en el panel izquierdo (o toca cualquier celda del calendario) para ir armando el horario y su Plan de Estudio.';
    if (mobileBar) mobileBar.classList.add('hidden');
  }

  // Alertas pedagógicas no bloqueantes (3+ bloques consecutivos de la misma asignatura)
  const pedAlertEl = document.getElementById('coursePedagogicalAlert');
  if (pedAlertEl && ui.activeCourseId) {
    const warnings = findCourseConsecutiveWarnings(ui.activeCourseId);
    if (warnings.length > 0) {
      const summary = warnings
        .slice(0, 3)
        .map((w) => `<strong>${escapeHtml(w.subject)}</strong> (${w.count} seguidos el ${escapeHtml(w.dayName)})`)
        .join(' · ');
      const extra = warnings.length > 3 ? ` (+${warnings.length - 3} más)` : '';
      pedAlertEl.innerHTML = `⚠️ <span><strong>Aviso pedagógico:</strong> ${summary}${extra}.</span>`;
      pedAlertEl.classList.remove('hidden');
    } else {
      pedAlertEl.classList.add('hidden');
    }
  }

  // Sincronizar selector de día móvil del horario de curso
  const courseTableEl = document.getElementById('courseScheduleTable');
  if (courseTableEl) {
    courseTableEl.dataset.mobileDay = String(ui.courseMobileDay || '0');
  }
  document.querySelectorAll('#courseMobileDayBar .mobile-day-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.day === String(ui.courseMobileDay || '0'));
  });

  renderLiveTeacherHoursSidebar();
  renderCourseCalendarGrid();
  if (typeof refreshAllRichSelects === 'function') refreshAllRichSelects();
}

/**
 * Muestra en vivo en la barra lateral cuántas horas lleva asignadas cada docente en el calendario.
 */
function renderLiveTeacherHoursSidebar() {
  const listEl = document.getElementById('liveTeacherHoursList');
  if (!listEl) return;

  const regularTeachers = state.teachers
    .filter((t) => !t.isMultiCourseWorkshop)
    .map((t) => ({
      teacher: t,
      hours: getAssignedHoursForTeacher(t.id)
    }))
    .sort((a, b) => b.hours - a.hours || a.teacher.name.localeCompare(b.teacher.name));

  if (regularTeachers.length === 0) {
    listEl.innerHTML = `<div class="helper-text" style="padding:0.2rem 0;">Sin docentes registrados.</div>`;
    return;
  }

  listEl.innerHTML = regularTeachers
    .map(({ teacher, hours }) => {
      const chrono = ((hours * 45) / 60).toFixed(1);
      return `
        <div class="live-teacher-hour-row" data-tid="${teacher.id}" title="Haz clic para ver el desglose completo de horas y cursos de ${escapeHtml(
        teacher.name
      )}">
          <div class="live-teacher-hour-left">
            <span class="teacher-initials-badge" style="background:${teacher.color}; min-width:25px; height:20px; font-size:0.68rem;">${escapeHtml(
        teacher.initials
      )}</span>
            <span class="live-teacher-hour-name">${escapeHtml(teacher.name)}</span>
          </div>
          <span class="live-teacher-hour-pill ${hours > 0 ? 'active-hrs' : ''}">${hours}h <small style="font-weight:600; opacity:0.8;">(${chrono}h cron.)</small></span>
        </div>
      `;
    })
    .join('');

  listEl.querySelectorAll('.live-teacher-hour-row').forEach((row) => {
    row.addEventListener('click', () => {
      openTeacherDetailModal(row.dataset.tid);
    });
  });
}

function renderCourseCalendarGrid() {
  const headerRow = document.getElementById('courseScheduleHeader');
  const tbody = document.getElementById('courseScheduleBody');

  headerRow.innerHTML =
    `<th class="time-col">Hora (Lun-Jue / Vie)</th>` +
    DAYS.map((d) => `<th data-day-col="${d.index}">${d.name}</th>`).join('');

  tbody.innerHTML = '';

  const isBrushMode = ui.selectedPaletteReqId === 'BRUSH';
  const activeBrush = isBrushMode ? getActiveBrushPayload() : null;
  const selectedReq =
    ui.selectedPaletteReqId && !['ERASER', 'SWAP', 'BRUSH'].includes(ui.selectedPaletteReqId)
      ? state.requirements.find((r) => r.id === ui.selectedPaletteReqId)
      : null;
  const selectedPaletteTeacherId = isBrushMode
    ? activeBrush?.teacherId || null
    : selectedReq
    ? ui.selectedPaletteTeacherId || selectedReq.teacherId
    : null;
  const selectedPaletteCoTeacherId = isBrushMode
    ? activeBrush?.coTeacherId || null
    : selectedReq
    ? ui.selectedPaletteCoMode === 'SOLO'
      ? null
      : selectedReq.coTeacherId || null
    : null;

  state.periods.forEach((period) => {
    const tr = document.createElement('tr');

    if (period.type === 'break') {
      tr.className = 'break-row';
      const friInfo = period.friStart && period.friStart !== period.start ? ` | Vie: ${period.friStart} - ${period.friEnd}` : '';
      tr.innerHTML = `
        <td>${escapeHtml(period.start)} - ${escapeHtml(period.end)}</td>
        <td colspan="${DAYS.length}">☕ ${escapeHtml(period.label)}${escapeHtml(friInfo)}</td>
      `;
      tbody.appendChild(tr);
      return;
    }

    const timeTd = document.createElement('td');
    timeTd.className = 'time-cell';
    const diffFri =
      period.friStart && period.friStart !== '—' && period.friStart !== period.start
        ? `<div class="period-fri-note">Vie: ${escapeHtml(period.friStart)} - ${escapeHtml(period.friEnd)}</div>`
        : '';
    timeTd.innerHTML = `
      <div class="period-name">${escapeHtml(period.label)}</div>
      <div class="period-hours">${escapeHtml(period.start)} - ${escapeHtml(period.end)}</div>
      ${diffFri}
    `;
    tr.appendChild(timeTd);

    DAYS.forEach((day) => {
      const td = document.createElement('td');
      td.className = 'slot-cell';
      td.dataset.dayCol = String(day.index);

      if (isPeriodDisabledOnDay(period, day.index)) {
        td.classList.add('slot-disabled-friday');
        td.innerHTML = `<div class="unavailable-warning-chip">Salida Viernes 14:00 hrs</div>`;
        tr.appendChild(td);
        return;
      }

      const key = slotKey(ui.activeCourseId, day.index, period.id);
      const currentAssignment = state.assignments[key];

      if (
        ui.selectedPaletteReqId === 'SWAP' &&
        ui.swapSourceSlot &&
        ui.swapSourceSlot.courseId === ui.activeCourseId &&
        Number(ui.swapSourceSlot.dayIndex) === Number(day.index) &&
        ui.swapSourceSlot.periodId === period.id
      ) {
        td.classList.add('slot-swap-source');
      }

      let conflictOtherCourse = null;
      let conflictTeacherId = null;
      let teacherUnavailableHere = false;

      if (selectedPaletteTeacherId) {
        conflictOtherCourse = findTeacherConflict(
          selectedPaletteTeacherId,
          day.index,
          period.id,
          ui.activeCourseId
        );
        if (conflictOtherCourse) conflictTeacherId = selectedPaletteTeacherId;
        teacherUnavailableHere = isTeacherUnavailable(selectedPaletteTeacherId, day.index, period.id);
      }
      if (!conflictOtherCourse && selectedPaletteCoTeacherId) {
        const coConflict = findTeacherConflict(
          selectedPaletteCoTeacherId,
          day.index,
          period.id,
          ui.activeCourseId
        );
        if (coConflict) {
          conflictOtherCourse = coConflict;
          conflictTeacherId = selectedPaletteCoTeacherId;
        }
        if (isTeacherUnavailable(selectedPaletteCoTeacherId, day.index, period.id)) {
          teacherUnavailableHere = true;
        }
      }

      if (currentAssignment) {
        const assignedTeacher = state.teachers.find((t) => t.id === currentAssignment.teacherId);
        const coTeacher = currentAssignment.coTeacherId
          ? state.teachers.find((t) => t.id === currentAssignment.coTeacherId)
          : null;
        const color = assignedTeacher ? assignedTeacher.color : '#2563eb';
        const initials = assignedTeacher ? assignedTeacher.initials : '';
        const bg = hexToRgba(color, 0.15);

        const conflictHint =
          conflictOtherCourse &&
          conflictTeacherId &&
          conflictTeacherId !== currentAssignment.teacherId &&
          conflictTeacherId !== currentAssignment.coTeacherId
            ? `<div style="font-size:0.65rem; color:#dc2626; font-weight:700;">⛔ ${escapeHtml(
                state.teachers.find((t) => t.id === conflictTeacherId)?.initials || ''
              )} ocupado en ${escapeHtml(
                state.courses.find((c) => c.id === conflictOtherCourse.courseId)?.short || ''
              )}</div>`
            : '';

        const coTeacherBadge = coTeacher
          ? `<div class="block-coteacher">👨‍🏫 + ${escapeHtml(coTeacher.name)} (${escapeHtml(coTeacher.initials)})</div>`
          : '';

        const roomBadge = currentAssignment.room
          ? `<div class="block-room-tag">📍 ${escapeHtml(currentAssignment.room)}</div>`
          : '';

        td.innerHTML = `
          <div class="assigned-block" draggable="true" title="Toca para cambiar Ramo/Profesor o arrastra para intercambiar" style="border-left-color:${color}; background:${bg}">
            <button type="button" class="block-remove-btn no-print" title="Quitar bloque">✕</button>
            <div class="block-subject">${escapeHtml(currentAssignment.subject)}</div>
            <div class="block-teacher">👨‍🏫 ${assignedTeacher ? `${escapeHtml(assignedTeacher.name)} (${escapeHtml(initials)})` : ''}</div>
            ${coTeacherBadge}
            ${roomBadge}
            ${conflictHint}
          </div>
        `;

        const blockEl = td.querySelector('.assigned-block');
        blockEl.addEventListener('dragstart', (e) => {
          e.stopPropagation();
          e.dataTransfer.setData(
            'text/plain',
            JSON.stringify({
              type: 'SWAP_SLOT',
              courseId: ui.activeCourseId,
              fromDay: day.index,
              fromPeriodId: period.id
            })
          );
        });

        td.querySelector('.block-remove-btn').addEventListener('click', (e) => {
          e.stopPropagation();
          removeSlotAssignment(ui.activeCourseId, day.index, period.id);
          renderAll();
        });
      } else if (conflictOtherCourse) {
        td.classList.add('slot-conflict-preview');
        const otherCourse = state.courses.find((c) => c.id === conflictOtherCourse.courseId);
        const selTeacher = state.teachers.find((t) => t.id === (conflictTeacherId || selectedPaletteTeacherId));
        td.innerHTML = `
          <div class="conflict-warning-chip">
            <strong>⛔ Topón (${selTeacher ? escapeHtml(selTeacher.initials) : ''})</strong>
            <span>En ${otherCourse ? escapeHtml(otherCourse.name) : 'otro curso'}: ${escapeHtml(conflictOtherCourse.shortCode || conflictOtherCourse.subject)}</span>
          </div>
        `;
      } else if (teacherUnavailableHere) {
        td.classList.add('slot-unavailable-preview');
        td.innerHTML = `
          <div class="unavailable-warning-chip">
            🔒 Profesor No Disponible
          </div>
        `;
      } else {
        td.innerHTML = `<div class="empty-slot-placeholder">+ Asignar</div>`;
      }

      td.addEventListener('click', () => {
        handleCourseCellClick(ui.activeCourseId, day.index, period.id);
      });

      td.addEventListener('dragover', (e) => {
        e.preventDefault();
        td.classList.add('drag-over');
      });

      td.addEventListener('dragleave', () => {
        td.classList.remove('drag-over');
      });

      td.addEventListener('drop', (e) => {
        e.preventDefault();
        td.classList.remove('drag-over');
        const rawData = e.dataTransfer.getData('text/plain');
        if (!rawData) return;

        try {
          const payload = JSON.parse(rawData);
          if (payload.type === 'PALETTE_BRUSH') {
            assignDirectCourseSubjectTeacher(
              ui.activeCourseId,
              day.index,
              period.id,
              payload.subject,
              payload.teacherId,
              payload.shortCode,
              payload.coTeacherId || null
            );
            renderAll();
          } else if (payload.type === 'PALETTE_REQ' && payload.reqId) {
            assignRequirementToSlot(
              ui.activeCourseId,
              day.index,
              period.id,
              payload.reqId,
              false,
              payload.teacherId || null,
              payload.coTeacherId !== undefined ? payload.coTeacherId : undefined
            );
            renderAll();
          } else if (payload.type === 'SWAP_SLOT') {
            if (
              swapOrMoveSlotsInCourse(
                payload.courseId,
                payload.fromDay,
                payload.fromPeriodId,
                day.index,
                period.id
              )
            ) {
              renderAll();
            }
          }
        } catch {
          assignRequirementToSlot(ui.activeCourseId, day.index, period.id, rawData, false);
          renderAll();
        }
      });

      tr.appendChild(td);
    });

    tbody.appendChild(tr);
  });
}

function handleCourseCellClick(courseId, dayIndex, periodId) {
  if (ui.selectedPaletteReqId === 'ERASER') {
    if (removeSlotAssignment(courseId, dayIndex, periodId)) {
      renderAll();
    }
    return;
  }

  if (ui.selectedPaletteReqId === 'SWAP') {
    const period = state.periods.find((p) => p.id === periodId);
    if (isPeriodDisabledOnDay(period, dayIndex)) {
      showToast('Este bloque no está habilitado para clases.', 'warn');
      return;
    }

    if (!ui.swapSourceSlot) {
      const existing = state.assignments[slotKey(courseId, dayIndex, periodId)];
      if (!existing) {
        showToast('Toca primero un bloque que ya tenga una clase asignada para moverlo o intercambiarlo.', 'info');
        return;
      }
      ui.swapSourceSlot = { courseId, dayIndex, periodId };
      renderSchedulerTab();
      return;
    }

    if (
      ui.swapSourceSlot.courseId === courseId &&
      Number(ui.swapSourceSlot.dayIndex) === Number(dayIndex) &&
      ui.swapSourceSlot.periodId === periodId
    ) {
      ui.swapSourceSlot = null;
      renderSchedulerTab();
      return;
    }

    const ok = swapOrMoveSlotsInCourse(
      ui.swapSourceSlot.courseId,
      ui.swapSourceSlot.dayIndex,
      ui.swapSourceSlot.periodId,
      dayIndex,
      periodId
    );
    if (ok) {
      ui.swapSourceSlot = null;
      renderAll();
    }
    return;
  }

  if (ui.selectedPaletteReqId === 'BRUSH') {
    const brushPayload = getActiveBrushPayload();
    if (!brushPayload) return;
    if (ui.brushSubjectCode === 'CUSTOM' && !String(ui.brushCustomSubject || '').trim()) {
      showToast('Escribe primero el nombre de la asignatura personalizada a la izquierda.', 'warn');
      const inp = document.getElementById('brushCustomSubjectInput');
      if (inp) inp.focus();
      return;
    }
    const ok = assignDirectCourseSubjectTeacher(
      courseId,
      dayIndex,
      periodId,
      brushPayload.subject,
      brushPayload.teacherId,
      brushPayload.shortCode,
      brushPayload.coTeacherId || null
    );
    if (ok) renderAll();
    return;
  }

  if (ui.selectedPaletteReqId) {
    const ok = assignRequirementToSlot(
      courseId,
      dayIndex,
      periodId,
      ui.selectedPaletteReqId,
      false,
      ui.selectedPaletteTeacherId || null,
      ui.selectedPaletteCoMode === 'SOLO' ? null : undefined
    );
    if (ok) renderAll();
    return;
  }

  openQuickAssignModal(courseId, dayIndex, periodId);
}

/* --------------------------------------------------------------------------
   MODAL DE ASIGNACIÓN DIRECTA Y RÁPIDA EN CELDA
   -------------------------------------------------------------------------- */
function populateDirectModalTeachers() {
  if (!ui.modalTargetSlot) return;
  const { courseId, dayIndex, periodId } = ui.modalTargetSlot;
  const course = state.courses.find((c) => c.id === courseId);
  const subjSel = document.getElementById('modalDirectSubjectSelect');
  const teacherSel = document.getElementById('modalDirectTeacherSelect');
  const dualHintEl = document.getElementById('modalDirectDualHint');
  if (!subjSel || !teacherSel) return;

  const selectedVal = subjSel.value;
  const req = state.requirements.find((r) => r.id === selectedVal && r.courseId === courseId);
  const currentAssign = state.assignments[slotKey(courseId, dayIndex, periodId)];

  const subjName = req ? req.subject : selectedVal;
  const subjCode = req ? req.shortCode : '';
  const isCoTeach34 = canCourseSubjectHaveCoTeacher34(course || courseId, subjName, subjCode);

  if (dualHintEl) {
    if (isCoTeach34) {
      const currentCo = req && req.coTeacherId ? state.teachers.find((x) => x.id === req.coTeacherId) : null;
      dualHintEl.textContent = currentCo
        ? `🤝 3º y 4º Básico (Co-docencia): ${currentCo.name} está configurado(a) como co-docente en sala para este ramo.`
        : '🤝 3º y 4º Básico (Co-docencia): puedes seleccionar un Co-docente arriba para que entre en el mismo bloque con el titular.';
      dualHintEl.classList.remove('hidden');
    } else {
      dualHintEl.classList.add('hidden');
    }
  }

  // Determinar profesor preseleccionado ideal (libre en este bloque)
  let preferredTeacherId = '';
  if (currentAssign && (!req || currentAssign.reqId === req.id)) {
    preferredTeacherId = currentAssign.teacherId;
  } else if (req) {
    const candidates = getRequirementTeacherIds(req);
    const freeCandidate = candidates.find(
      (tid) => !findTeacherConflict(tid, dayIndex, periodId, courseId) && !isTeacherUnavailable(tid, dayIndex, periodId)
    );
    preferredTeacherId = freeCandidate || req.teacherId || '';
  }

  teacherSel.innerHTML = '';
  let hasSelectedOption = false;

  state.teachers.forEach((t) => {
    const conflict = findTeacherConflict(t.id, dayIndex, periodId, courseId);
    const unavail = isTeacherUnavailable(t.id, dayIndex, periodId);
    const totalHrs = getAssignedHoursForTeacher(t.id);
    const opt = document.createElement('option');
    opt.value = t.id;

    if (conflict) {
      const otherC = state.courses.find((c) => c.id === conflict.courseId);
      opt.textContent = `⛔ [${t.initials}] ${t.name} — Topón en ${otherC ? otherC.short || otherC.name : 'otro curso'} (${totalHrs}h)`;
      opt.disabled = true;
    } else if (unavail) {
      opt.textContent = `🔒 [${t.initials}] ${t.name} — No disponible (${totalHrs}h)`;
      opt.disabled = true;
    } else {
      opt.textContent = `✅ [${t.initials}] ${t.name} — Libre (Lleva ${totalHrs}h en horario)`;
      if (!hasSelectedOption && (t.id === preferredTeacherId || !preferredTeacherId)) {
        opt.selected = true;
        hasSelectedOption = true;
      }
    }

    teacherSel.appendChild(opt);
  });

  if (!hasSelectedOption) {
    const firstEnabled = [...teacherSel.options].find((o) => !o.disabled);
    if (firstEnabled) firstEnabled.selected = true;
  }

  const coTeacherSel = document.getElementById('modalDirectCoTeacherSelect');
  if (coTeacherSel) {
    const chosenMainId = teacherSel.value || '';
    const preferredCoId =
      currentAssign && (!req || currentAssign.reqId === req.id)
        ? currentAssign.coTeacherId || ''
        : req && req.coTeacherId
        ? req.coTeacherId
        : '';

    coTeacherSel.innerHTML = `<option value="">— Sin apoyo SEP en sala —</option>`;
    state.teachers
      .filter((t) => !t.isMultiCourseWorkshop && t.id !== chosenMainId)
      .forEach((t) => {
        const conflict = findTeacherConflict(t.id, dayIndex, periodId, courseId);
        const unavail = isTeacherUnavailable(t.id, dayIndex, periodId);
        const totalHrs = getAssignedHoursForTeacher(t.id);
        const opt = document.createElement('option');
        opt.value = t.id;
        if (conflict) {
          const otherC = state.courses.find((c) => c.id === conflict.courseId);
          opt.textContent = `⛔ [${t.initials}] ${t.name} — Topón en ${otherC ? otherC.short || otherC.name : 'otro curso'}`;
          opt.disabled = true;
        } else if (unavail) {
          opt.textContent = `🔒 [${t.initials}] ${t.name} — No disponible`;
          opt.disabled = true;
        } else {
          opt.textContent = `🤝 [${t.initials}] ${t.name} (${totalHrs}h)`;
          if (t.id === preferredCoId) opt.selected = true;
        }
        coTeacherSel.appendChild(opt);
      });
  }
  if (typeof refreshAllRichSelects === 'function') refreshAllRichSelects();
}

function openQuickAssignModal(courseId, dayIndex, periodId) {
  const period = state.periods.find((p) => p.id === periodId);
  if (isPeriodDisabledOnDay(period, dayIndex)) return;

  ui.modalTargetSlot = { courseId, dayIndex, periodId };
  const modal = document.getElementById('cellAssignModal');
  const course = state.courses.find((c) => c.id === courseId);
  const dayName = DAYS[dayIndex]?.name || '';

  document.getElementById('modalCellTitle').textContent = `${course ? course.name : ''} — ${dayName} (${period ? period.label : ''})`;
  document.getElementById('modalCellSubtitle').textContent =
    'Elige libremente el ramo y profesor para este bloque (sin topes de horas que te bloqueen; solo se impiden topones reales).';

  const courseReqs = state.requirements.filter((r) => r.courseId === courseId);
  const currentKey = slotKey(courseId, dayIndex, periodId);
  const currentAssignment = state.assignments[currentKey];

  // 1. Poblar selector directo de Asignatura + Profesor
  const subjSel = document.getElementById('modalDirectSubjectSelect');
  if (subjSel) {
    subjSel.innerHTML = '';
    const existingSubjNorms = new Set();

    courseReqs.forEach((r) => {
      existingSubjNorms.add(normalizeTextForMatch(r.subject));
      const opt = document.createElement('option');
      opt.value = r.id;
      opt.textContent = `[${r.shortCode || ''}] ${r.subject}`;
      if (currentAssignment && currentAssignment.reqId === r.id) opt.selected = true;
      subjSel.appendChild(opt);
    });

    const baseCatalog = (typeof SUBJECTS_CATALOG !== 'undefined' ? SUBJECTS_CATALOG : []).map((x) => x.subject);
    baseCatalog.forEach((subjName) => {
      if (existingSubjNorms.has(normalizeTextForMatch(subjName))) return;
      const opt = document.createElement('option');
      opt.value = subjName;
      opt.textContent = `+ ${subjName} (Agregar al curso)`;
      subjSel.appendChild(opt);
    });

    populateDirectModalTeachers();
  }

  // 2. Poblar lista rápida de 1 clic (incluyendo los 2 profesores si es Lenguaje/Matemática 1º a 4º y apoyo SEP si aplica)
  const listEl = document.getElementById('modalOptionsList');
  listEl.innerHTML = '';

  document.getElementById('btnModalClearCell').classList.toggle('hidden', !currentAssignment);

  courseReqs.forEach((req) => {
    const teacher = state.teachers.find((t) => t.id === req.teacherId);
    if (!teacher) return;
    const coTeacher = req.coTeacherId ? state.teachers.find((t) => t.id === req.coTeacherId) : null;
    const isCoTeach34 = canCourseSubjectHaveCoTeacher34(course || courseId, req.subject, req.shortCode);
    const totalReqAssigned = getAssignedHoursForRequirement(req.id, currentKey);
    const totalTeacherSchoolHrs = getAssignedHoursForTeacher(teacher.id, currentKey);
    const conflict = findTeacherConflict(teacher.id, dayIndex, periodId, courseId);
    const unavailable = isTeacherUnavailable(teacher.id, dayIndex, periodId);

    const variants = coTeacher && isCoTeach34 ? [true, false] : [Boolean(coTeacher)];

    variants.forEach((useCo) => {
      const activeCo = useCo ? coTeacher : null;
      const coConflict = activeCo ? findTeacherConflict(activeCo.id, dayIndex, periodId, courseId) : null;
      const coUnavailable = activeCo ? isTeacherUnavailable(activeCo.id, dayIndex, periodId) : false;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'modal-option-btn';

      let statusLabel = `${totalReqAssigned}/${req.hoursPerWeek}h en curso · Titular: ${totalTeacherSchoolHrs}h`;
      let badgeClass = 'badge-ok';
      let disabled = false;

      if (conflict) {
        const otherCourse = state.courses.find((c) => c.id === conflict.courseId);
        statusLabel = `⛔ Topón en ${otherCourse ? otherCourse.short || otherCourse.name : 'otro curso'}`;
        badgeClass = 'badge-danger';
        disabled = true;
      } else if (unavailable) {
        statusLabel = `🔒 Profesor No Disponible`;
        badgeClass = 'badge-danger';
        disabled = true;
      } else if (coConflict) {
        const otherCourse = state.courses.find((c) => c.id === coConflict.courseId);
        statusLabel = `⛔ Topón Co-docente (${activeCo.initials}) en ${otherCourse ? otherCourse.short || otherCourse.name : 'otro curso'}`;
        badgeClass = 'badge-danger';
        disabled = true;
      } else if (coUnavailable) {
        statusLabel = `🔒 Co-docente (${activeCo.initials}) No Disponible`;
        badgeClass = 'badge-danger';
        disabled = true;
      }

      btn.disabled = disabled;
      btn.innerHTML = `
        <div>
          <div style="font-weight:700; font-size:0.86rem;">
            [${escapeHtml(req.shortCode || '')}] ${escapeHtml(req.subject)}
            ${
              coTeacher && isCoTeach34
                ? `<span class="palette-dual-badge" style="margin-left:4px;">${useCo ? '🤝 Con Co-docencia' : 'Solo Titular'}</span>`
                : ''
            }
          </div>
          <div style="font-size:0.76rem; color:#475569; display:flex; align-items:center; gap:0.35rem; margin-top:2px; flex-wrap:wrap;">
            <span class="teacher-initials-badge" style="background:${teacher.color}; min-width:22px; height:18px; font-size:0.65rem;">${escapeHtml(
        teacher.initials
      )}</span>
            <span>${escapeHtml(teacher.name)} (${totalTeacherSchoolHrs}h)</span>
            ${activeCo ? `<span style="color:#0f766e; font-weight:700;">+ 🤝 ${escapeHtml(activeCo.name)}</span>` : ''}
          </div>
        </div>
        <span class="badge-pill ${badgeClass}">${escapeHtml(statusLabel)}</span>
      `;

      btn.addEventListener('click', () => {
        if (assignRequirementToSlot(courseId, dayIndex, periodId, req.id, false, teacher.id, activeCo ? activeCo.id : null)) {
          closeQuickAssignModal();
          renderAll();
        }
      });

      listEl.appendChild(btn);
    });
  });

  modal.classList.remove('hidden');
  if (typeof refreshAllRichSelects === 'function') refreshAllRichSelects(modal);
}

function closeQuickAssignModal() {
  if (typeof closeActiveRichSelect === 'function') closeActiveRichSelect();
  document.getElementById('cellAssignModal').classList.add('hidden');
  ui.modalTargetSlot = null;
}

/* --------------------------------------------------------------------------
   TAB 2: PANORAMA GENERAL REDISEÑADO (LIMPIO, EJECUTIVO Y ORDENADO)
   -------------------------------------------------------------------------- */
function renderPanoramaGeneralTab() {
  const kpiContainer = document.getElementById('overviewCourseCards');
  const contentContainer = document.getElementById('panoramaContentContainer');
  const highlightSelect = document.getElementById('selectHighlightTeacher');

  // 1. Poblar tarjetas ejecutivas de avance por curso (1º a 8º)
  kpiContainer.innerHTML = '';
  const maxWeeklySlots = getTotalWeeklyClassSlots(state.periods);
  state.courses.forEach((course) => {
    const reqs = state.requirements.filter((r) => r.courseId === course.id);
    const reqHours = maxWeeklySlots;
    let asgHours = 0;
    for (const k in state.assignments) {
      if (state.assignments[k].courseId === course.id) asgHours++;
    }
    const pct = reqHours > 0 ? Math.min(100, Math.round((asgHours / reqHours) * 100)) : 0;
    const headT = course.headTeacherId ? state.teachers.find((t) => t.id === course.headTeacherId) : null;
    const metaSub = [
      headT ? `Jef: ${headT.name.split(' ')[0]}` : '',
      course.assistantName ? `A: ${course.assistantName}` : ''
    ]
      .filter(Boolean)
      .join(' · ');

    const card = document.createElement('div');
    card.className = 'kpi-course-card';
    card.title = `Ir al horario de ${course.name}`;
    card.innerHTML = `
      <div class="kpi-course-top">
        <span>🏫 ${escapeHtml(course.short || course.name)}</span>
        <span style="color:${pct === 100 ? '#16a34a' : '#2563eb'}">${pct}%</span>
      </div>
      <div class="kpi-course-sub">${asgHours} / ${reqHours} bloques${metaSub ? ` · ${escapeHtml(metaSub)}` : ''}</div>
      <div class="progress-bar-track" style="height:6px; margin-top:0.35rem;">
        <div class="progress-bar-fill ${pct === 100 ? 'complete' : ''}" style="width:${pct}%"></div>
      </div>
    `;
    card.addEventListener('click', () => {
      ui.activeCourseId = course.id;
      switchTab('tab-calendario');
      renderAll();
    });
    kpiContainer.appendChild(card);
  });

  // 2. Poblar selector de "Destacar Profesor"
  const prevHighlight = ui.panoramaHighlightTeacherId;
  highlightSelect.innerHTML = `<option value="">Mostrar todos por igual</option>`;
  state.teachers.forEach((t) => {
    const opt = document.createElement('option');
    opt.value = t.id;
    opt.textContent = `[${t.initials}] ${t.name}`;
    if (t.id === prevHighlight) opt.selected = true;
    highlightSelect.appendChild(opt);
  });

  // 3. Actualizar estado visual de los botones de Día
  document.querySelectorAll('#panoramaDayButtons .seg-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.day === String(ui.panoramaActiveDay));
  });

  if (ui.panoramaActiveDay === 'WEEK') {
    renderUnifiedWeeklySabana(contentContainer);
  } else {
    renderSingleDayPanoramaTable(contentContainer, Number(ui.panoramaActiveDay));
  }
  if (typeof refreshAllRichSelects === 'function') refreshAllRichSelects();
}

/**
 * Vista por Día (Lunes a Viernes): 8 cursos en paralelo, celdas grandes con Asignatura + Profesor y columna de Control de Topones
 */
function renderSingleDayPanoramaTable(container, dayIndex) {
  const dayObj = DAYS[dayIndex] || DAYS[0];
  document.getElementById('panoramaMainTitle').textContent = `Panorama del Día ${dayObj.name} — Todos los Cursos (${currentSchoolYear})`;

  const highlightTeacherId = ui.panoramaHighlightTeacherId;

    let html = `
    <table class="panorama-day-table">
      <thead>
        <tr>
          <th style="width:135px;">Bloque / Hora</th>
          ${state.courses
            .map((c) => {
              const hT = c.headTeacherId ? state.teachers.find((t) => t.id === c.headTeacherId) : null;
              const sub = [hT ? hT.name.split(' ')[0] : '', c.assistantName ? `A: ${c.assistantName}` : ''].filter(Boolean).join(' · ');
              return `<th>🏫 ${escapeHtml(c.name)}${sub ? `<div style="font-size:0.68rem; font-weight:500; opacity:0.88;">${escapeHtml(sub)}</div>` : ''}</th>`;
            })
            .join('')}
          <th style="width:120px;">Control Topones</th>
        </tr>
      </thead>
      <tbody>
  `;

  state.periods.forEach((period) => {
    if (period.type === 'break') {
      html += `
        <tr class="break-row">
          <td>${escapeHtml(period.start)} - ${escapeHtml(period.end)}</td>
          <td colspan="${state.courses.length + 1}">☕ ${escapeHtml(period.label)}</td>
        </tr>
      `;
      return;
    }

    if (isPeriodDisabledOnDay(period, dayIndex)) {
      html += `
        <tr class="break-row">
          <td>${escapeHtml(period.start)} - ${escapeHtml(period.end)}</td>
          <td colspan="${state.courses.length + 1}">Salida Viernes 14:00 hrs</td>
        </tr>
      `;
      return;
    }

    // Contar profesores y co-docentes en esta fila (mismo día y bloque) para detectar si alguno se repite
    const teacherCountsInRow = {};
    state.courses.forEach((course) => {
      const a = state.assignments[slotKey(course.id, dayIndex, period.id)];
      if (!a) return;
      [a.teacherId, a.coTeacherId].filter(Boolean).forEach((tid) => {
        const t = state.teachers.find((x) => x.id === tid);
        if (t && t.isMultiCourseWorkshop) return;
        teacherCountsInRow[tid] = (teacherCountsInRow[tid] || 0) + 1;
      });
    });

    const hasConflictInRow = Object.values(teacherCountsInRow).some((cnt) => cnt > 1);

    html += `
      <tr>
        <td class="time-cell">
          <div class="period-name">${escapeHtml(period.label)}</div>
          <div class="period-hours">${escapeHtml(period.start)} - ${escapeHtml(period.end)}</div>
        </td>
    `;

    state.courses.forEach((course) => {
      const a = state.assignments[slotKey(course.id, dayIndex, period.id)];
      if (a) {
        const teacher = state.teachers.find((t) => t.id === a.teacherId);
        const coTeacher = a.coTeacherId ? state.teachers.find((t) => t.id === a.coTeacherId) : null;
        const color = teacher ? teacher.color : '#2563eb';
        const bg = hexToRgba(color, 0.15);
        const isDuplicated =
          teacherCountsInRow[a.teacherId] > 1 || (a.coTeacherId && teacherCountsInRow[a.coTeacherId] > 1);

        let highlightClass = '';
        if (highlightTeacherId) {
          highlightClass =
            a.teacherId === highlightTeacherId || a.coTeacherId === highlightTeacherId
              ? 'highlighted-slot'
              : 'dimmed-slot';
        }

        html += `
          <td>
            <div class="panorama-cell-card ${highlightClass} ${isDuplicated ? 'sabana-cell-conflict' : ''}"
                 data-course="${course.id}" data-day="${dayIndex}" data-period="${period.id}"
                 style="border-left-color:${color}; background:${bg}"
                 title="Haz clic para cambiar esta asignatura en ${escapeHtml(course.name)}">
              <div class="panorama-cell-subj">${escapeHtml(a.subject)}</div>
              <div class="panorama-cell-teacher">
                <span class="teacher-initials-badge" style="background:${color}; min-width:24px; height:18px; font-size:0.66rem;">
                  ${teacher ? escapeHtml(teacher.initials) : ''}
                </span>
                <span>${teacher ? escapeHtml(teacher.name) : ''}</span>
              </div>
              ${
                coTeacher
                  ? `<div class="panorama-cell-teacher" style="margin-top:2px; font-size:0.69rem; color:#0f766e; font-weight:700;">🤝 ${escapeHtml(
                      coTeacher.name
                    )}</div>`
                  : ''
              }
            </div>
          </td>
        `;
      } else {
        const dimEmpty = highlightTeacherId ? 'dimmed-slot' : '';
        html += `
          <td>
            <div class="empty-slot-placeholder ${dimEmpty}"
                 data-course="${course.id}" data-day="${dayIndex}" data-period="${period.id}"
                 style="height:54px; border:1px dashed #cbd5e1; border-radius:6px; cursor:pointer;"
                 title="Haz clic para asignar bloque en ${escapeHtml(course.name)}">
              + Asignar
            </div>
          </td>
        `;
      }
    });

    html += `
        <td style="text-align:center;">
          <span class="badge-pill ${hasConflictInRow ? 'badge-danger' : 'badge-ok'}">
            ${hasConflictInRow ? '⛔ Topón' : '✅ Sin topón'}
          </span>
        </td>
      </tr>
    `;
  });

  html += `</tbody></table>`;
  container.innerHTML = html;

  // Hacer cada celda interactiva al hacer clic
  container.querySelectorAll('[data-course][data-day][data-period]').forEach((el) => {
    el.addEventListener('click', () => {
      openQuickAssignModal(el.dataset.course, Number(el.dataset.day), el.dataset.period);
    });
  });
}

/**
 * Vista Semana Compacta Unificada: Una sola matriz limpia donde cada celda muestra Asignatura + Sigla Profesor juntos
 */
function renderUnifiedWeeklySabana(container) {
  document.getElementById('panoramaMainTitle').textContent = `Matriz Semanal Compacta (38 Bloques) — Todos los Cursos (${currentSchoolYear})`;

  const highlightTeacherId = ui.panoramaHighlightTeacherId;
  const classPeriods = state.periods.filter((p) => p.type !== 'break');

  const columns = [];
  DAYS.forEach((day) => {
    const dayPeriods = classPeriods.filter((p) => !isPeriodDisabledOnDay(p, day.index));
    dayPeriods.forEach((p, idx) => {
      columns.push({
        dayIndex: day.index,
        dayName: day.name.toUpperCase(),
        periodId: p.id,
        blockNum: idx + 1,
        isLastOfDay: idx === dayPeriods.length - 1
      });
    });
  });

  const columnTeacherCounts = {};
  columns.forEach((col, colIdx) => {
    columnTeacherCounts[colIdx] = {};
    state.courses.forEach((course) => {
      const a = state.assignments[slotKey(course.id, col.dayIndex, col.periodId)];
      if (!a) return;
      [a.teacherId, a.coTeacherId].filter(Boolean).forEach((tid) => {
        const t = state.teachers.find((x) => x.id === tid);
        if (t && t.isMultiCourseWorkshop) return;
        columnTeacherCounts[colIdx][tid] = (columnTeacherCounts[colIdx][tid] || 0) + 1;
      });
    });
  });

  let h1 = `<tr><th class="day-group-header">CURSO</th>`;
  DAYS.forEach((day) => {
    const count = classPeriods.filter((p) => !isPeriodDisabledOnDay(p, day.index)).length;
    h1 += `<th colspan="${count}" class="day-group-header">${day.name.toUpperCase()}</th>`;
  });
  h1 += `<th class="day-group-header">TOTAL</th></tr>`;

  let h2 = `<tr><th class="block-num-header">Bloque</th>`;
  columns.forEach((col) => {
    h2 += `<th class="block-num-header ${col.isLastOfDay ? 'day-end-border' : ''}">${col.blockNum}</th>`;
  });
  h2 += `<th class="block-num-header">HRS</th></tr>`;

  let body = `<tbody>`;
  state.courses.forEach((course) => {
    let countAssigned = 0;
    body += `<tr><td class="course-row-header">${escapeHtml(course.short || course.name)}</td>`;
    columns.forEach((col, colIdx) => {
      const a = state.assignments[slotKey(course.id, col.dayIndex, col.periodId)];
      const teacher = a ? state.teachers.find((t) => t.id === a.teacherId) : null;
      const coTeacher = a && a.coTeacherId ? state.teachers.find((t) => t.id === a.coTeacherId) : null;
      const bg = teacher ? hexToRgba(teacher.color, 0.18) : 'transparent';
      const isConflict =
        a &&
        (columnTeacherCounts[colIdx][a.teacherId] > 1 ||
          (a.coTeacherId && columnTeacherCounts[colIdx][a.coTeacherId] > 1));
      if (a) countAssigned++;

      let highlightClass = '';
      if (highlightTeacherId && a) {
        highlightClass =
          a.teacherId === highlightTeacherId || a.coTeacherId === highlightTeacherId
            ? 'highlighted-slot'
            : 'dimmed-slot';
      } else if (highlightTeacherId && !a) {
        highlightClass = 'dimmed-slot';
      }

      const profInitials = teacher ? (coTeacher ? `${teacher.initials}/${coTeacher.initials}` : teacher.initials) : '';

      body += `
        <td class="${col.isLastOfDay ? 'day-end-border' : ''} ${isConflict ? 'sabana-cell-conflict' : ''}"
            style="background:${bg};"
            data-course="${course.id}" data-day="${col.dayIndex}" data-period="${col.periodId}"
            title="${
              a
                ? `${escapeHtml(course.name)} — ${escapeHtml(a.subject)} (${teacher ? escapeHtml(teacher.name) : ''}${
                    coTeacher ? ` / ${escapeHtml(coTeacher.name)}` : ''
                  })`
                : 'Libre (Clic para asignar)'
            }">
          ${
            a
              ? `<div class="sabana-unified-cell ${highlightClass}">
                   <span class="sabana-unified-subj">${escapeHtml(a.shortCode || a.subject.slice(0, 4))}</span>
                   <span class="sabana-unified-prof">${escapeHtml(profInitials)}</span>
                 </div>`
              : `<div class="sabana-unified-cell ${highlightClass}" style="color:#cbd5e1;">—</div>`
          }
        </td>
      `;
    });
    body += `<td><strong>${countAssigned}/38</strong></td></tr>`;
  });
  body += `</tbody>`;

  container.innerHTML = `<table class="sabana-table"><thead>${h1}${h2}</thead>${body}</table>`;

  container.querySelectorAll('[data-course][data-day][data-period]').forEach((el) => {
    el.addEventListener('click', () => {
      openQuickAssignModal(el.dataset.course, Number(el.dataset.day), el.dataset.period);
    });
  });
}

/* --------------------------------------------------------------------------
   TAB 3: HORARIO INDIVIDUAL POR PROFESOR (INTERACTIVO + ASIGNACIÓN DIRECTA)
   -------------------------------------------------------------------------- */
function renderTeacherViewTab() {
  const select = document.getElementById('selectViewTeacher');
  select.innerHTML = '';

  state.teachers.forEach((t) => {
    const hrs = getAssignedHoursForTeacher(t.id);
    const opt = document.createElement('option');
    opt.value = t.id;
    opt.textContent = `[${t.initials}] ${t.name} (${hrs}h en horario) — ${t.specialty}`;
    if (t.id === ui.activeViewTeacherId) opt.selected = true;
    select.appendChild(opt);
  });

  const teacher = state.teachers.find((t) => t.id === ui.activeViewTeacherId);
  if (!teacher) return;

  // Validar que si hay un ramo seleccionado para pintar rápido exista o sea modo directo
  if (
    ui.selectedTeacherViewReqId &&
    !String(ui.selectedTeacherViewReqId).startsWith('DIRECT__') &&
    !state.requirements.some((r) => r.id === ui.selectedTeacherViewReqId)
  ) {
    ui.selectedTeacherViewReqId = null;
  }

  const assignedInCourses = getAssignedHoursForTeacher(teacher.id);
  const assignedChrono = (assignedInCourses * 45) / 60;
  const otherLectivas = Number(teacher.otherLectivasHours || 0);
  const sepHrs = Number(teacher.sepHours || 0);
  const totalAulaPedag = assignedInCourses + otherLectivas + sepHrs;
  const totalAulaChrono = (totalAulaPedag * 45) / 60;
  const contractChrono = Number(teacher.contractChrono || 38);
  const nonTeachingChrono = Math.max(0, contractChrono - totalAulaChrono);
  const gapInfo = calculateTeacherGaps(teacher.id);

  document.getElementById('teacherViewStats').innerHTML = `
    <span class="stat-pill">🏷️ Sigla: <strong>${escapeHtml(teacher.initials)}</strong></span>
    <span class="stat-pill stat-pill-ok">🗓️ En Horario: <strong>${assignedInCourses} hrs pedag. (${assignedChrono.toFixed(1)}h cron.)</strong></span>
    ${otherLectivas > 0 ? `<span class="stat-pill">📚 Kº/CRA: <strong>+${otherLectivas} hrs</strong></span>` : ''}
    ${sepHrs > 0 ? `<span class="stat-pill">🎯 SEP: <strong>+${sepHrs} hrs</strong></span>` : ''}
    <span class="stat-pill" title="Horas No Lectivas Cronológicas disponibles según contrato">📋 No Lectivas: <strong>${nonTeachingChrono.toFixed(1)}h cron.</strong></span>
    <span class="stat-pill">⏱️ Contrato: <strong>${contractChrono}h cron.</strong></span>
    <span class="stat-pill ${gapInfo.totalGaps > 0 ? 'stat-pill-warn' : 'stat-pill-ok'}" title="Bloques libres intermedios entre la primera y última clase de un mismo día">🪟 Ventanas: <strong>${gapInfo.totalGaps}</strong></span>
  `;

  // Barra interactiva con desglose actual del profesor + Asignador Rápido a cualquier Curso/Ramo
  const coursesBar = document.getElementById('teacherCoursesSummaryBar');
  if (coursesBar) {
    const breakdown = getTeacherCourseSubjectBreakdown(teacher.id);
    const chipsHtml =
      breakdown.length > 0
        ? breakdown
            .map((item) => {
              const isSel = item.reqId && ui.selectedTeacherViewReqId === item.reqId;
              return `
                <button type="button"
                        class="teacher-req-chip ${isSel ? 'selected' : ''} ${item.assignedHours > 0 ? 'done' : 'pending'}"
                        data-req-id="${escapeHtml(item.reqId)}"
                        title="Haz clic para seguir ubicando bloques de ${escapeHtml(item.subject)} en ${escapeHtml(item.courseName)}">
                  <strong>${escapeHtml(item.courseShort)}</strong> · ${escapeHtml(item.shortCode)}
                  <span class="chip-hrs">${item.assignedHours}h</span>
                </button>
              `;
            })
            .join('')
        : `<span style="font-size:0.78rem; color:#64748b;">Aún no tiene bloques asignados en el calendario. Toca cualquier bloque libre abajo o usa el selector rápido:</span>`;

    // Resolver si el modo pincel activo en vista profesor es un req existente o un código directo del catálogo
    let activePaintInfo = null;
    if (ui.selectedTeacherViewReqId) {
      if (String(ui.selectedTeacherViewReqId).startsWith('DIRECT__')) {
        const [, dCourseId, dCode] = String(ui.selectedTeacherViewReqId).split('__');
        const cObj = state.courses.find((c) => c.id === dCourseId);
        const sMeta = resolveSubjectMeta(dCode);
        if (cObj && sMeta) {
          activePaintInfo = { courseId: cObj.id, courseName: cObj.name, courseShort: cObj.short, subject: sMeta.subject, shortCode: sMeta.shortCode, reqId: null };
        }
      } else {
        const rObj = state.requirements.find((r) => r.id === ui.selectedTeacherViewReqId);
        const cObj = rObj ? state.courses.find((c) => c.id === rObj.courseId) : null;
        if (rObj && cObj) {
          activePaintInfo = { courseId: cObj.id, courseName: cObj.name, courseShort: cObj.short, subject: rObj.subject, shortCode: rObj.shortCode, reqId: rObj.id };
        }
      }
    }

    if (!ui.teacherViewQuickCourseId || !state.courses.some((c) => c.id === ui.teacherViewQuickCourseId)) {
      ui.teacherViewQuickCourseId = state.courses[0]?.id || '';
    }
    if (!ui.teacherViewQuickSubjectCode) {
      ui.teacherViewQuickSubjectCode = 'LENG';
    }
    const catalog = typeof SUBJECTS_CATALOG !== 'undefined' ? SUBJECTS_CATALOG : [];

    coursesBar.innerHTML = `
      <div class="teacher-courses-bar-top">
        <span><strong>📚 Carga actual de ${escapeHtml(teacher.name)}:</strong> ${
      activePaintInfo
        ? `<span style="color:#1e40af; font-weight:700;">📌 Ubicando ${escapeHtml(activePaintInfo.subject)} en ${escapeHtml(
            activePaintInfo.courseName
          )} — toca los bloques libres abajo</span> <button type="button" class="btn btn-outline btn-xs js-clear-t-paint" style="margin-left:0.35rem;">✕ Soltar</button>`
        : 'Toca cualquier celda libre del calendario abajo para elegir Curso y Ramo, o activa un ramo rápido aquí:'
    }</span>
      </div>
      <div class="teacher-req-chips-wrap">${chipsHtml}</div>
      <div class="teacher-direct-paint-bar">
        <label>⚡ Ubicar rápido en:</label>
        <select id="teacherQuickPaintCourseSelect" class="form-control form-control-sm" style="width:auto; min-width:135px;">
          ${state.courses
            .map(
              (c) =>
                `<option value="${c.id}" ${c.id === ui.teacherViewQuickCourseId ? 'selected' : ''}>${escapeHtml(
                  c.name
                )}</option>`
            )
            .join('')}
        </select>
        <select id="teacherQuickPaintReqSelect" class="form-control form-control-sm" style="width:auto; min-width:205px;">
          ${catalog
            .map(
              (item) =>
                `<option value="${escapeHtml(item.shortCode)}" ${
                  item.shortCode === ui.teacherViewQuickSubjectCode ? 'selected' : ''
                }>[${escapeHtml(item.shortCode)}] ${escapeHtml(item.subject)}</option>`
            )
            .join('')}
        </select>
        <button type="button" class="btn btn-primary btn-xs" id="btnActivateTeacherPaint">
          📌 Activar pincel en calendario
        </button>
      </div>
    `;

    coursesBar.querySelectorAll('.teacher-req-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        const rId = btn.dataset.reqId;
        if (!rId) return;
        ui.availabilityEditMode = false;
        ui.selectedTeacherViewReqId = ui.selectedTeacherViewReqId === rId ? null : rId;
        const rObj = state.requirements.find((x) => x.id === rId);
        if (rObj) {
          ui.teacherViewQuickCourseId = rObj.courseId;
          ui.teacherViewQuickSubjectCode = rObj.shortCode || 'LENG';
        }
        renderTeacherViewTab();
      });
    });

    const btnClearPaint = coursesBar.querySelector('.js-clear-t-paint');
    if (btnClearPaint) {
      btnClearPaint.addEventListener('click', () => {
        ui.selectedTeacherViewReqId = null;
        renderTeacherViewTab();
      });
    }

    const paintCourseSel = document.getElementById('teacherQuickPaintCourseSelect');
    if (paintCourseSel) {
      paintCourseSel.addEventListener('change', (e) => {
        ui.teacherViewQuickCourseId = e.target.value;
        if (String(ui.selectedTeacherViewReqId || '').startsWith('DIRECT__')) {
          ui.selectedTeacherViewReqId = `DIRECT__${ui.teacherViewQuickCourseId}__${ui.teacherViewQuickSubjectCode}`;
        }
        renderTeacherViewTab();
      });
    }

    const paintSubjSel = document.getElementById('teacherQuickPaintReqSelect');
    if (paintSubjSel) {
      paintSubjSel.addEventListener('change', (e) => {
        ui.teacherViewQuickSubjectCode = e.target.value;
        if (String(ui.selectedTeacherViewReqId || '').startsWith('DIRECT__')) {
          ui.selectedTeacherViewReqId = `DIRECT__${ui.teacherViewQuickCourseId}__${ui.teacherViewQuickSubjectCode}`;
          renderTeacherViewTab();
        }
      });
    }

    const btnActivatePaint = document.getElementById('btnActivateTeacherPaint');
    if (btnActivatePaint) {
      btnActivatePaint.addEventListener('click', () => {
        ui.availabilityEditMode = false;
        ui.selectedTeacherViewReqId = `DIRECT__${ui.teacherViewQuickCourseId}__${ui.teacherViewQuickSubjectCode}`;
        renderTeacherViewTab();
      });
    }
  }

  document.getElementById('availabilityModeBanner').classList.toggle('hidden', !ui.availabilityEditMode);

  // Sincronizar selector de día móvil del horario docente
  const teacherTableEl = document.getElementById('teacherScheduleTable');
  if (teacherTableEl) {
    teacherTableEl.dataset.mobileDay = String(ui.teacherMobileDay || '0');
  }
  document.querySelectorAll('#teacherMobileDayBar .mobile-day-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.day === String(ui.teacherMobileDay || '0'));
  });

  const headerRow = document.getElementById('teacherScheduleHeader');
  const tbody = document.getElementById('teacherScheduleBody');

  headerRow.innerHTML =
    `<th class="time-col">Bloque / Hora</th>` +
    DAYS.map((d) => `<th data-day-col="${d.index}">${d.name}</th>`).join('');
  tbody.innerHTML = '';

  let selectedTargetCourseId = null;
  let selectedTargetReq = null;
  let selectedDirectSubjectCode = null;
  if (ui.selectedTeacherViewReqId) {
    if (String(ui.selectedTeacherViewReqId).startsWith('DIRECT__')) {
      const [, dCourseId, dCode] = String(ui.selectedTeacherViewReqId).split('__');
      selectedTargetCourseId = dCourseId;
      selectedDirectSubjectCode = dCode;
    } else {
      selectedTargetReq = state.requirements.find((r) => r.id === ui.selectedTeacherViewReqId) || null;
      selectedTargetCourseId = selectedTargetReq ? selectedTargetReq.courseId : null;
    }
  }

  state.periods.forEach((period) => {
    const tr = document.createElement('tr');
    if (period.type === 'break') {
      tr.className = 'break-row';
      tr.innerHTML = `
        <td>${escapeHtml(period.start)} - ${escapeHtml(period.end)}</td>
        <td colspan="${DAYS.length}">☕ ${escapeHtml(period.label)}</td>
      `;
      tbody.appendChild(tr);
      return;
    }

    const timeTd = document.createElement('td');
    timeTd.className = 'time-cell';
    timeTd.innerHTML = `
      <div class="period-name">${escapeHtml(period.label)}</div>
      <div class="period-hours">${escapeHtml(period.start)} - ${escapeHtml(period.end)}</div>
    `;
    tr.appendChild(timeTd);

    DAYS.forEach((day) => {
      const td = document.createElement('td');
      td.className = 'slot-cell';
      td.dataset.dayCol = String(day.index);

      if (isPeriodDisabledOnDay(period, day.index)) {
        td.classList.add('slot-disabled-friday');
        td.innerHTML = `<div class="unavailable-warning-chip">Sin clases (Vie tarde)</div>`;
        tr.appendChild(td);
        return;
      }

      const slots = findTeacherAssignmentsAtSlot(teacher.id, day.index, period.id);
      const unavailable = isTeacherUnavailable(teacher.id, day.index, period.id);

      let targetCourseOccupiedByOther = null;
      if (selectedTargetCourseId && slots.length === 0) {
        const existingInCourse = state.assignments[slotKey(selectedTargetCourseId, day.index, period.id)];
        if (existingInCourse) {
          targetCourseOccupiedByOther = existingInCourse;
        }
      }

      if (slots.length > 0) {
        const bg = hexToRgba(teacher.color, 0.16);
        const coursesNames = slots
          .map((s) => state.courses.find((c) => c.id === s.courseId)?.short || '')
          .join(', ');
        const firstSubj = slots[0].subject || slots[0].shortCode;
        const firstSlot = slots[0];
        const isCoTeacherRole = firstSlot.coTeacherId === teacher.id && firstSlot.teacherId !== teacher.id;
        const partnerTeacher = isCoTeacherRole
          ? state.teachers.find((x) => x.id === firstSlot.teacherId)
          : firstSlot.coTeacherId
          ? state.teachers.find((x) => x.id === firstSlot.coTeacherId)
          : null;
        const partnerNote = partnerTeacher
          ? isCoTeacherRole
            ? `<div class="block-coteacher">🤝 Apoyo SEP con ${escapeHtml(partnerTeacher.initials)}</div>`
            : `<div class="block-coteacher">🤝 + ${escapeHtml(partnerTeacher.initials)} (SEP)</div>`
          : '';
        td.innerHTML = `
          <div class="assigned-block" style="border-left-color:${teacher.color}; background:${bg};" title="Haz clic para abrir el curso ${escapeHtml(coursesNames)}">
            ${
              slots.length === 1 && !isCoTeacherRole
                ? `<button type="button" class="block-remove-btn no-print" title="Quitar este bloque de ${escapeHtml(coursesNames)}">✕</button>`
                : ''
            }
            <div class="block-subject">${escapeHtml(firstSubj)}</div>
            <div class="block-teacher">🏫 Curso: <strong>${escapeHtml(coursesNames)}</strong></div>
            ${partnerNote}
          </div>
        `;

        const rmBtn = td.querySelector('.block-remove-btn');
        if (rmBtn && firstSlot) {
          rmBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            removeSlotAssignment(firstSlot.courseId, day.index, period.id);
            renderAll();
          });
        }
      } else if (unavailable) {
        td.classList.add('slot-unavailable-preview');
        td.innerHTML = `
          <div class="unavailable-warning-chip">
            🔒 No Disponible ${ui.availabilityEditMode ? '(Clic para liberar)' : ''}
          </div>
        `;
      } else if (targetCourseOccupiedByOther) {
        const targetCourse = state.courses.find((c) => c.id === selectedTargetCourseId);
        const otherTeacher = state.teachers.find((t) => t.id === targetCourseOccupiedByOther.teacherId);
        td.classList.add('slot-conflict-preview');
        td.innerHTML = `
          <div class="conflict-warning-chip">
            <strong>🏫 ${targetCourse ? escapeHtml(targetCourse.short) : ''} ocupado</strong>
            <span>Con ${escapeHtml(targetCourseOccupiedByOther.shortCode)} (${otherTeacher ? escapeHtml(otherTeacher.initials) : ''})</span>
          </div>
        `;
      } else {
        const isGapSlot = gapInfo.gapSlotKeys.has(`${day.index}__${period.id}`);
        if (isGapSlot && !ui.availabilityEditMode && !selectedTargetCourseId) {
          td.classList.add('slot-teacher-gap');
        }
        td.innerHTML = `
          <div class="empty-slot-placeholder">
            ${
              ui.availabilityEditMode
                ? '🔒 Clic para bloquear'
                : selectedTargetCourseId
                ? '+ Asignar aquí'
                : isGapSlot
                ? '🪟 Ventana (+ Asignar clase)'
                : '+ Asignar clase aquí'
            }
          </div>
        `;
      }

      td.addEventListener('click', () => {
        if (ui.availabilityEditMode) {
          if (slots.length > 0) {
            showToast('Este bloque tiene una clase asignada. Quita la clase primero si deseas bloquearlo.', 'warn');
            return;
          }
          pushUndoSnapshot();
          const uKey = unavailableKey(teacher.id, day.index, period.id);
          if (state.teacherUnavailable[uKey]) {
            delete state.teacherUnavailable[uKey];
          } else {
            state.teacherUnavailable[uKey] = true;
          }
          saveState();
          renderAll();
          return;
        }

        // Si hay un ramo activo en modo pincel y el bloque está libre
        if (selectedTargetCourseId && slots.length === 0) {
          if (targetCourseOccupiedByOther) {
            const targetCourse = state.courses.find((c) => c.id === selectedTargetCourseId);
            showToast(
              `⚠️ El curso ${targetCourse ? targetCourse.name : ''} ya tiene asignado ${targetCourseOccupiedByOther.subject} en ese bloque.`,
              'warn'
            );
            return;
          }
          const okPaint = selectedTargetReq
            ? assignRequirementToSlot(selectedTargetCourseId, day.index, period.id, selectedTargetReq.id, false, teacher.id)
            : assignDirectCourseSubjectTeacher(selectedTargetCourseId, day.index, period.id, selectedDirectSubjectCode, teacher.id);
          if (okPaint) {
            renderAll();
          }
          return;
        }

        // Si toca un bloque libre sin pincel seleccionado -> abrir modal directo para elegir Curso y Asignatura
        if (slots.length === 0) {
          if (unavailable) {
            showToast('Este bloque está marcado como No Disponible para el docente.', 'warn');
            return;
          }
          openTeacherSlotAssignModal(teacher.id, day.index, period.id);
          return;
        }

        // Si hace clic en un bloque ya asignado, ir al horario de ese curso
        if (slots.length > 0) {
          ui.activeCourseId = slots[0].courseId;
          switchTab('tab-calendario');
          renderAll();
        }
      });

      tr.appendChild(td);
    });

    tbody.appendChild(tr);
  });
  if (typeof refreshAllRichSelects === 'function') refreshAllRichSelects();
}

function populateTeacherSlotModalSubjects() {
  if (!ui.teacherViewModalSlot) return;
  const { teacherId } = ui.teacherViewModalSlot;
  const courseSel = document.getElementById('teacherSlotCourseSelect');
  const subjSel = document.getElementById('teacherSlotSubjectSelect');
  const dualNotice = document.getElementById('teacherSlotDualNotice');
  if (!courseSel || !subjSel) return;

  const courseId = courseSel.value;
  const course = state.courses.find((c) => c.id === courseId);
  const courseReqs = state.requirements.filter((r) => r.courseId === courseId);
  subjSel.innerHTML = '';

  const seenNorm = new Set();
  let preferredFound = false;

  courseReqs.forEach((r) => {
    seenNorm.add(normalizeTextForMatch(r.subject));
    const opt = document.createElement('option');
    opt.value = r.id;
    const isMine = r.teacherId === teacherId || r.coTeacherId === teacherId;
    opt.textContent = `[${r.shortCode || ''}] ${r.subject}${isMine ? ' ★ (Su ramo)' : ''}`;
    if (!preferredFound && isMine) {
      opt.selected = true;
      preferredFound = true;
    }
    subjSel.appendChild(opt);
  });

  const baseCatalog = (typeof SUBJECTS_CATALOG !== 'undefined' ? SUBJECTS_CATALOG : []).map((x) => x.subject);
  baseCatalog.forEach((s) => {
    if (seenNorm.has(normalizeTextForMatch(s))) return;
    const opt = document.createElement('option');
    opt.value = s;
    opt.textContent = `+ ${s}`;
    subjSel.appendChild(opt);
  });

  const { dayIndex, periodId } = ui.teacherViewModalSlot;
  const existingInCourse = state.assignments[slotKey(courseId, dayIndex, periodId)];
  if (existingInCourse && existingInCourse.reqId && !preferredFound) {
    subjSel.value = existingInCourse.reqId;
  }

  const updateNotice = () => {
    if (!dualNotice) return;
    const val = subjSel.value;
    const reqObj = state.requirements.find((r) => r.id === val && r.courseId === courseId);
    const sName = reqObj ? reqObj.subject : val;
    const sCode = reqObj ? reqObj.shortCode : '';
    if (
      existingInCourse &&
      existingInCourse.teacherId !== teacherId &&
      reqObj &&
      existingInCourse.reqId === reqObj.id &&
      (canCourseSubjectHaveCoTeacher34(course || courseId, sName, sCode) || sCode === 'EF')
    ) {
      const mainT = state.teachers.find((x) => x.id === existingInCourse.teacherId);
      dualNotice.textContent = `🤝 Este bloque ya tiene a ${mainT ? mainT.name : 'otro docente'} en ${sName}. Al confirmar, este profesor entrará en CO-DOCENCIA en el mismo bloque.`;
      dualNotice.classList.remove('hidden');
    } else if (canCourseSubjectHaveCoTeacher34(course || courseId, sName, sCode)) {
      dualNotice.textContent = '🤝 Curso de 3º a 4º Básico: Lenguaje y Matemática permiten Co-docencia (2 profesores juntos en el mismo bloque).';
      dualNotice.classList.remove('hidden');
    } else {
      dualNotice.classList.add('hidden');
    }
  };
  subjSel.onchange = updateNotice;
  updateNotice();
  if (typeof refreshAllRichSelects === 'function') refreshAllRichSelects();
}

function openTeacherSlotAssignModal(teacherId, dayIndex, periodId) {
  const teacher = state.teachers.find((t) => t.id === teacherId);
  const period = state.periods.find((p) => p.id === periodId);
  const modal = document.getElementById('teacherSlotAssignModal');
  const courseSel = document.getElementById('teacherSlotCourseSelect');
  if (!teacher || !period || !modal || !courseSel) return;

  ui.teacherViewModalSlot = { teacherId, dayIndex, periodId };
  const dayName = DAYS[dayIndex]?.name || '';

  document.getElementById('teacherSlotModalTitle').textContent = `Ubicar a ${teacher.name} — ${dayName} (${period.label})`;
  document.getElementById('teacherSlotModalSubtitle').textContent =
    'Selecciona en qué curso y qué asignatura impartirá (o apoyará en co-docencia) en este bloque horario:';

  courseSel.innerHTML = '';
  let hasFreeCourseSelected = false;

  state.courses.forEach((c) => {
    const existing = state.assignments[slotKey(c.id, dayIndex, periodId)];
    const opt = document.createElement('option');
    opt.value = c.id;
    if (existing) {
      const otherT = state.teachers.find((x) => x.id === existing.teacherId);
      const canCoJoin =
        existing.teacherId !== teacherId &&
        (canCourseSubjectHaveCoTeacher34(c, existing.subject, existing.shortCode) || existing.shortCode === 'EF');
      opt.textContent = canCoJoin
        ? `🤝 ${c.name} — ${existing.shortCode || existing.subject} con ${otherT ? otherT.initials : ''} [Entrar en Co-docencia]`
        : `🔄 ${c.name} — Ocupado con ${existing.shortCode || existing.subject} (${otherT ? otherT.initials : ''}) [Reemplazar]`;
    } else {
      opt.textContent = `✅ ${c.name} — Bloque Libre`;
      if (!hasFreeCourseSelected) {
        opt.selected = true;
        hasFreeCourseSelected = true;
      }
    }
    courseSel.appendChild(opt);
  });

  populateTeacherSlotModalSubjects();
  modal.classList.remove('hidden');
  if (typeof refreshAllRichSelects === 'function') refreshAllRichSelects(modal);
}

function closeTeacherSlotAssignModal() {
  if (typeof closeActiveRichSelect === 'function') closeActiveRichSelect();
  const modal = document.getElementById('teacherSlotAssignModal');
  if (modal) modal.classList.add('hidden');
  ui.teacherViewModalSlot = null;
}

/* --------------------------------------------------------------------------
   TAB 4: CUADRO DE HORAS LECTIVAS, SEP Y NO LECTIVAS (65/35)
   -------------------------------------------------------------------------- */
function renderTeachersManagementTab() {
  const tbody = document.getElementById('teachersTableBody');
  const query = (document.getElementById('searchTeacherInput')?.value || '').trim().toLowerCase();
  tbody.innerHTML = '';

  // Dashboard resumen de cumplimiento 65/35 y horas reales en horario
  const kpiWrap = document.getElementById('workloadSummaryKpis');
  if (kpiWrap) {
    const regularTeachers = state.teachers.filter((t) => !t.isMultiCourseWorkshop);
    let ok65Count = 0;
    let over65Count = 0;
    let teachersWithHours = 0;
    let totalScheduledAll = 0;
    let totalGapsAll = 0;

    regularTeachers.forEach((t) => {
      const scheduled = getAssignedHoursForTeacher(t.id);
      if (scheduled > 0) teachersWithHours++;
      const otherL = Number(t.otherLectivasHours || 0);
      const sepH = Number(t.sepHours || 0);
      const aulaChrono = ((scheduled + otherL + sepH) * 45) / 60;
      const contract = Number(t.contractChrono || 38);
      const pct = contract > 0 ? Math.round((aulaChrono / contract) * 100) : 0;
      if (pct > 66) over65Count++;
      else ok65Count++;
      totalScheduledAll += scheduled;
      totalGapsAll += calculateTeacherGaps(t.id).totalGaps;
    });

    const totalChronoAll = ((totalScheduledAll * 45) / 60).toFixed(1);

    kpiWrap.innerHTML = `
      <div class="workload-kpi-card">
        <div class="workload-kpi-label">👨‍🏫 Planta Docente</div>
        <div class="workload-kpi-value">${regularTeachers.length}</div>
        <div class="workload-kpi-sub">${teachersWithHours} con clases en horario (${currentSchoolYear})</div>
      </div>
      <div class="workload-kpi-card">
        <div class="workload-kpi-label">🗓️ Total Horas en Horario</div>
        <div class="workload-kpi-value">${totalScheduledAll} hrs pedag.</div>
        <div class="workload-kpi-sub">Equivalentes a ${totalChronoAll} hrs cronológicas</div>
      </div>
      <div class="workload-kpi-card ${over65Count > 0 ? 'kpi-danger' : 'kpi-ok'}">
        <div class="workload-kpi-label">⚖️ Cumplimiento Ley 65/35</div>
        <div class="workload-kpi-value">${ok65Count} / ${regularTeachers.length}</div>
        <div class="workload-kpi-sub">${over65Count > 0 ? `⚠️ ${over65Count} sobre 65% lectivo` : '✅ Todos dentro de norma'}</div>
      </div>
      <div class="workload-kpi-card ${totalGapsAll > 0 ? 'kpi-warn' : 'kpi-ok'}">
        <div class="workload-kpi-label">🪟 Ventanas Docentes</div>
        <div class="workload-kpi-value">${totalGapsAll}</div>
        <div class="workload-kpi-sub">Horas libres intermedias totales</div>
      </div>
    `;
  }

  const activeFilter = ui.teacherWorkloadFilter || 'ALL';
  document.querySelectorAll('#workloadFilterBar .filter-chip').forEach((chip) => {
    chip.classList.toggle('active', chip.dataset.filter === activeFilter);
  });

  const filtered = state.teachers.filter((t) => {
    const matchesQuery =
      !query ||
      t.name.toLowerCase().includes(query) ||
      (t.initials || '').toLowerCase().includes(query) ||
      t.specialty.toLowerCase().includes(query);
    if (!matchesQuery) return false;

    if (activeFilter === 'ALL') return true;
    const scheduled = getAssignedHoursForTeacher(t.id);
    const otherL = Number(t.otherLectivasHours || 0);
    const sepH = Number(t.sepHours || 0);
    const aulaChrono = ((scheduled + otherL + sepH) * 45) / 60;
    const contract = Number(t.contractChrono || 38);
    const pct = contract > 0 ? Math.round((aulaChrono / contract) * 100) : 0;

    if (activeFilter === 'WITH_HOURS') return scheduled > 0;
    if (activeFilter === 'NO_HOURS') return scheduled === 0;
    if (activeFilter === 'ALERT_65') return !t.isMultiCourseWorkshop && pct > 66;
    if (activeFilter === 'SEP') return otherL > 0 || sepH > 0;
    return true;
  });

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding:1.5rem; color:#64748b;">No hay docentes que coincidan con el filtro seleccionado.</td></tr>`;
    return;
  }

  filtered.forEach((t) => {
    const scheduledCourses = getAssignedHoursForTeacher(t.id);
    const scheduledChrono = (scheduledCourses * 45) / 60;
    const breakdown = getTeacherCourseSubjectBreakdown(t.id).filter((b) => b.assignedHours > 0);
    const otherLectivas = Number(t.otherLectivasHours || 0);
    const sepHours = Number(t.sepHours || 0);
    const totalLectivas = scheduledCourses + otherLectivas;
    const totalAulaPedag = totalLectivas + sepHours;
    const totalAulaChrono = (totalAulaPedag * 45) / 60;
    const contractChrono = Number(t.contractChrono || 38);
    const nonTeachingChrono = Math.max(0, contractChrono - totalAulaChrono);
    const pctLectivo = contractChrono > 0 ? Math.min(100, Math.round((totalAulaChrono / contractChrono) * 100)) : 0;
    const pctNoLectivo = Math.max(0, 100 - pctLectivo);
    const exceeds65 = !t.isMultiCourseWorkshop && pctLectivo > 66;

    const courseTagsHtml = breakdown
      .map(
        (b) =>
          `<span class="mini-tag" title="${escapeHtml(b.courseName)} — ${escapeHtml(b.subject)}">${escapeHtml(
            b.courseShort
          )} ${escapeHtml(b.shortCode)}: ${b.assignedHours}h</span>`
      )
      .join('');

    let extraTags = '';
    if (otherLectivas > 0) extraTags += `<span class="mini-tag">+${otherLectivas}h Kº/CRA</span>`;
    if (sepHours > 0) extraTags += `<span class="mini-tag mini-tag-sep">+${sepHours}h SEP</span>`;

    let statusBadge = `<span class="badge-pill badge-ok">✅ ${totalAulaPedag}h aula (${pctLectivo}%)</span>`;
    if (exceeds65) {
      statusBadge = `<span class="badge-pill badge-danger">⚠️ Sobre 65%</span>`;
    } else if (totalAulaPedag === 0) {
      statusBadge = `<span class="badge-pill">⚪ 0h asignadas</span>`;
    }

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td data-label="Docente" class="mobile-card-title">
        <div class="teacher-identity-cell">
          <span class="teacher-initials-badge" style="background:${t.color}">${escapeHtml(t.initials || '')}</span>
          <div class="teacher-identity-text">
            <strong>${escapeHtml(t.name)}</strong>
            <small>${escapeHtml(t.specialty)}</small>
          </div>
        </div>
      </td>
      <td data-label="Horas en Horario">
        <div class="workload-hours-cell">
          <div>
            <span class="badge-pill ${scheduledCourses > 0 ? 'badge-ok' : ''}">${scheduledCourses} hrs pedag.</span>
            <span style="font-size:0.74rem; color:#64748b; font-weight:600; margin-left:3px;">(${scheduledChrono.toFixed(1)}h cron.)</span>
          </div>
          ${courseTagsHtml ? `<div class="mini-tags-row">${courseTagsHtml}</div>` : ''}
          ${extraTags ? `<div class="mini-tags-row">${extraTags}</div>` : ''}
        </div>
      </td>
      <td data-label="Contrato">
        <div>
          <strong>${contractChrono}h</strong> <span style="font-size:0.74rem; color:#64748b;">cron.</span>
          ${t.pieInfo ? `<div><span class="mini-tag">${escapeHtml(t.pieInfo)}</span></div>` : ''}
        </div>
      </td>
      <td data-label="Proporción 65/35">
        <div class="ratio-bar-box" title="${totalAulaPedag} hrs pedagógicas (${totalAulaChrono.toFixed(1)}h cron. aula) / ${nonTeachingChrono.toFixed(1)}h cron. no lectivas">
          <div class="ratio-bar-labels">
            <span class="${exceeds65 ? 'text-danger-bold' : ''}">Aula <strong>${pctLectivo}%</strong> (${totalAulaChrono.toFixed(1)}h)</span>
            <span>No Lect. <strong>${pctNoLectivo}%</strong> (${nonTeachingChrono.toFixed(1)}h)</span>
          </div>
          <div class="ratio-bar-track">
            <div class="ratio-bar-fill ${exceeds65 ? 'over' : ''}" style="width:${pctLectivo}%"></div>
            <div class="ratio-bar-limit" title="Límite legal 65%"></div>
          </div>
        </div>
      </td>
      <td data-label="Estado">${statusBadge}</td>
      <td data-label="Acciones" class="no-print mobile-card-actions">
        <div style="display:flex; gap:0.35rem; flex-wrap:wrap; justify-content:flex-end;">
          <button type="button" class="btn btn-outline btn-xs btn-ficha-t" title="Ver Ficha Detallada 65/35">📋 Ficha</button>
          <button type="button" class="btn btn-outline btn-xs btn-view-t" title="Ver y Asignar en Horario del Profesor">🗓️</button>
          <button type="button" class="btn btn-outline btn-xs btn-edit-t" title="Editar Profesor">✏️</button>
          <button type="button" class="btn btn-danger-outline btn-xs btn-del-t" title="Eliminar Profesor">🗑️</button>
        </div>
      </td>
    `;

    tr.querySelector('.btn-ficha-t').addEventListener('click', () => {
      openTeacherDetailModal(t.id);
    });

    tr.querySelector('.btn-view-t').addEventListener('click', () => {
      ui.activeViewTeacherId = t.id;
      switchTab('tab-profesor-vista');
      renderAll();
    });

    tr.querySelector('.btn-edit-t').addEventListener('click', () => {
      document.getElementById('teacherFormTitle').textContent = `Editar: ${t.name}`;
      document.getElementById('teacherIdInput').value = t.id;
      document.getElementById('teacherInitialsInput').value = t.initials || '';
      document.getElementById('teacherNameInput').value = t.name;
      document.getElementById('teacherSpecialtyInput').value = t.specialty;
      document.getElementById('teacherMaxHoursInput').value = t.maxHours ?? 38;
      const otherInput = document.getElementById('teacherOtherLectivasInput');
      if (otherInput) otherInput.value = t.otherLectivasHours || 0;
      document.getElementById('teacherSepHoursInput').value = t.sepHours || 0;
      document.getElementById('teacherContractChronoInput').value = t.contractChrono || 38;
      document.getElementById('teacherPieHoursInput').value = t.pieInfo || '';
      document.getElementById('teacherSepDetailInput').value = t.sepDetail || '';
      const nonTeachInput = document.getElementById('teacherNonTeachingInput');
      if (nonTeachInput) nonTeachInput.value = t.nonTeachingDetail || '';
      document.getElementById('teacherColorInput').value = t.color;
      const tfModal = document.getElementById('teacherFormModal');
      if (tfModal) tfModal.classList.remove('hidden');
    });

    tr.querySelector('.btn-del-t').addEventListener('click', async () => {
      const okDel = await askConfirmSwal({
        title: `¿Eliminar a ${t.name}?`,
        html: `Se quitará a <strong>${escapeHtml(t.name)} (${escapeHtml(
          t.initials
        )})</strong> de la nómina y se liberarán sus bloques asignados en el horario.`,
        icon: 'warning',
        confirmText: '🗑️ Sí, eliminar docente',
        cancelText: 'Cancelar',
        danger: true
      });
      if (!okDel) return;
      pushUndoSnapshot();
      state.teachers = state.teachers.filter((x) => x.id !== t.id);
      state.requirements = state.requirements
        .map((r) => {
          let nextReq = { ...r };
          if (nextReq.coTeacherId === t.id) nextReq.coTeacherId = null;
          if (nextReq.teacherId === t.id && nextReq.secondTeacherId) {
            nextReq.teacherId = nextReq.secondTeacherId;
            nextReq.secondTeacherId = null;
          } else if (nextReq.secondTeacherId === t.id) {
            nextReq.secondTeacherId = null;
          }
          return nextReq;
        })
        .filter((r) => r.teacherId !== t.id);
      state.courses.forEach((c) => {
        if (c.headTeacherId === t.id) c.headTeacherId = null;
      });
      for (const k in state.assignments) {
        if (state.assignments[k].coTeacherId === t.id) {
          state.assignments[k].coTeacherId = null;
        }
        if (state.assignments[k].teacherId === t.id) delete state.assignments[k];
      }
      for (const uk in state.teacherUnavailable) {
        if (uk.startsWith(`${t.id}__`)) delete state.teacherUnavailable[uk];
      }
      saveState();
      renderAll();
    });

    tbody.appendChild(tr);
  });
}

function openTeacherDetailModal(teacherId) {
  const teacher = state.teachers.find((t) => t.id === teacherId);
  if (!teacher) return;

  const modal = document.getElementById('teacherDetailModal');
  document.getElementById('teacherDetailTitle').textContent = `Ficha Docente (${currentSchoolYear}): ${teacher.name} (${teacher.initials})`;

  const breakdown = getTeacherCourseSubjectBreakdown(teacher.id);
  const scheduledCourses = getAssignedHoursForTeacher(teacher.id);
  const scheduledChrono = (scheduledCourses * 45) / 60;
  const otherLectivas = Number(teacher.otherLectivasHours || 0);
  const sepHours = Number(teacher.sepHours || 0);
  const totalPedag = scheduledCourses + otherLectivas + sepHours;
  const totalLectivasChrono = (totalPedag * 45) / 60;
  const contractChrono = Number(teacher.contractChrono || 38);
  const nonTeachingChrono = Math.max(0, contractChrono - totalLectivasChrono);
  const pctLectivo = contractChrono > 0 ? Math.round((totalLectivasChrono / contractChrono) * 100) : 0;
  const pctNoLectivo = Math.max(0, 100 - pctLectivo);

  const reqRows = breakdown
    .map((item) => {
      const dualTag = item.isDualTeacher ? ` <span class="palette-dual-badge">Compartido en curso (${item.coursePlanHours}h total)</span>` : '';
      const sepRoleTag = item.isCoTeacherSep ? ` <span class="palette-dual-badge" style="background:#ccfbf1; color:#0f766e;">🤝 Apoyo SEP en sala</span>` : '';
      return `
        <tr>
          <td>${escapeHtml(item.subject)} — <strong>${escapeHtml(item.courseName)}</strong>${dualTag}${sepRoleTag}</td>
          <td><strong>${item.assignedHours} hrs pedag.</strong></td>
          <td>${((item.assignedHours * 45) / 60).toFixed(2)} hrs cron.</td>
        </tr>
      `;
    })
    .join('');

  const totalRow =
    breakdown.length > 0
      ? `
        <tr style="background:#f8fafc; font-weight:700;">
          <td>TOTAL HORAS ASIGNADAS EN CALENDARIO (1º a 8º)</td>
          <td>${scheduledCourses} hrs pedagógicas</td>
          <td>${scheduledChrono.toFixed(2)} hrs cronológicas</td>
        </tr>
      `
      : '';

  document.getElementById('teacherDetailBody').innerHTML = `
    <div style="display:flex; flex-direction:column; gap:0.85rem;">
      <div style="background:#f8fafc; padding:0.75rem; border-radius:8px; border:1px solid #e2e8f0;">
        <div><strong>Profesor(a):</strong> ${escapeHtml(teacher.name)} (${escapeHtml(teacher.initials)})</div>
        <div><strong>Especialidad / Jefatura:</strong> ${escapeHtml(teacher.specialty)}</div>
        <div><strong>Jornada Semanal de Contrato:</strong> ${contractChrono} hrs cronológicas ${
    teacher.pieInfo ? `(${escapeHtml(teacher.pieInfo)})` : ''
  }</div>
      </div>

      <div>
        <h4 style="margin-bottom:0.4rem;">I. Desglose Real de Horas en Horario por Curso</h4>
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Asignatura y Curso</th>
                <th>Horas en Horario</th>
                <th>Equivalente Cronológico</th>
              </tr>
            </thead>
            <tbody>
              ${reqRows ? reqRows + totalRow : '<tr><td colspan="3">Sin bloques asignados en el horario aún</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>

      <div style="background:#eff6ff; padding:0.75rem; border-radius:8px; border:1px solid #bfdbfe; font-size:0.84rem;">
        <strong>II. Horas SEP / Co-docencia / Otras Lectivas adicionales (${otherLectivas + sepHours} hrs pedag.):</strong>
        <p style="margin-top:0.25rem;">${escapeHtml(teacher.sepDetail || 'Sin horas SEP adicionales fuera de horario.')}</p>
      </div>

      <div style="background:#f0fdf4; padding:0.75rem; border-radius:8px; border:1px solid #bbf7d0; font-size:0.84rem;">
        <strong>III. Horas No Lectivas y Proporción Legal 65/35:</strong>
        <ul style="margin:0.35rem 0 0 1.2rem;">
          <li>Total Horas Aula (I + II): <strong>${totalPedag} hrs pedagógicas</strong> = <strong>${totalLectivasChrono.toFixed(2)} hrs cronológicas (${pctLectivo}%)</strong></li>
          <li>Total Horas No Lectivas Disponibles: <strong>${nonTeachingChrono.toFixed(2)} hrs cronológicas (${pctNoLectivo}%)</strong></li>
          <li>Distribución No Lectiva: ${escapeHtml(
            teacher.nonTeachingDetail ||
              'Planificación, preparación y evaluación (40%), Consejo de profesores, DPD, Evaluación docente, Atención de apoderados y estudiantes.'
          )}</li>
        </ul>
      </div>
    </div>
  `;

  document.getElementById('btnGoTeacherSchedule').onclick = () => {
    modal.classList.add('hidden');
    ui.activeViewTeacherId = teacher.id;
    switchTab('tab-profesor-vista');
    renderAll();
  };

  const btnExportFichaPdf = document.getElementById('btnExportTeacherFichaPdf');
  if (btnExportFichaPdf) {
    btnExportFichaPdf.onclick = () => {
      modal.classList.add('hidden');
      exportSingleTeacherPdfDirect(teacher.id);
    };
  }

  modal.classList.remove('hidden');
}

function syncSecondTeacherFieldVisibility() {
  const labelEl = document.getElementById('reqCoTeacherLabel');
  if (!labelEl) return;
  const selectedCourse = state.courses.find((c) => c.id === ui.selectedPlanCourseId);
  const subjVal = document.getElementById('reqSubjectInput')?.value || '';
  const codeVal = document.getElementById('reqShortCodeInput')?.value || '';
  if (canCourseSubjectHaveCoTeacher34(selectedCourse || ui.selectedPlanCourseId, subjVal, codeVal)) {
    labelEl.textContent = '🤝 Co-docente en Sala (3º-4º Lenguaje/Matemática)';
  } else {
    labelEl.textContent = 'Co-docente / Apoyo SEP en Sala (Opcional)';
  }
}

/* --------------------------------------------------------------------------
   TAB 5: CURSOS Y PLAN DE ESTUDIO POR CURSO
   -------------------------------------------------------------------------- */
function renderCoursesManagementTab() {
  const listContainer = document.getElementById('coursesListContainer');
  listContainer.innerHTML = '';
  const maxWeeklySlots = getTotalWeeklyClassSlots(state.periods);

  state.courses.forEach((course) => {
    const reqs = state.requirements.filter((r) => r.courseId === course.id);
    let assignedInCourse = 0;
    for (const k in state.assignments) {
      if (state.assignments[k].courseId === course.id) assignedInCourse++;
    }
    const exceedsMax = assignedInCourse > maxWeeklySlots;
    const headT = course.headTeacherId ? state.teachers.find((t) => t.id === course.headTeacherId) : null;
    const staffBits = [
      headT ? `Prof. Jefe: ${headT.name.split(' ')[0]}` : '',
      course.assistantName ? `A: ${course.assistantName}` : ''
    ]
      .filter(Boolean)
      .join(' · ');

    const item = document.createElement('div');
    item.className = `course-list-item ${course.id === ui.selectedPlanCourseId ? 'active' : ''}`;
    item.innerHTML = `
      <div>
        <div class="course-list-item-title">🏫 ${escapeHtml(course.name)}</div>
        <div class="course-list-item-meta ${exceedsMax ? 'text-danger-bold' : ''}">
          ${reqs.length} ramo(s) • ${exceedsMax ? '⚠️ ' : ''}${assignedInCourse} / ${maxWeeklySlots} bloques${staffBits ? ` • ${escapeHtml(staffBits)}` : ''}
        </div>
      </div>
      <div class="no-print" style="display:flex; gap:0.3rem;">
        <button type="button" class="btn btn-outline btn-xs btn-open-cal" title="Ir al horario de este curso">🗓️</button>
        <button type="button" class="btn btn-danger-outline btn-xs btn-del-course" title="Eliminar curso">🗑️</button>
      </div>
    `;

    item.addEventListener('click', (e) => {
      if (e.target.closest('button')) return;
      ui.selectedPlanCourseId = course.id;
      resetRequirementForm();
      renderCoursesManagementTab();
    });

    item.querySelector('.btn-open-cal').addEventListener('click', (e) => {
      e.stopPropagation();
      ui.activeCourseId = course.id;
      switchTab('tab-calendario');
      renderAll();
    });

    item.querySelector('.btn-del-course').addEventListener('click', async (e) => {
      e.stopPropagation();
      const okDel = await askConfirmSwal({
        title: `¿Eliminar "${course.name}"?`,
        html: `Se eliminará el curso <strong>${escapeHtml(course.name)}</strong> junto con su plan de estudio y bloques de horario.`,
        icon: 'warning',
        confirmText: '🗑️ Sí, eliminar curso',
        cancelText: 'Cancelar',
        danger: true
      });
      if (!okDel) return;
      pushUndoSnapshot();
      state.courses = state.courses.filter((c) => c.id !== course.id);
      state.requirements = state.requirements.filter((r) => r.courseId !== course.id);
      for (const k in state.assignments) {
        if (state.assignments[k].courseId === course.id) delete state.assignments[k];
      }
      saveState();
      renderAll();
    });

    listContainer.appendChild(item);
  });

  const teacherSelect = document.getElementById('reqTeacherSelect');
  const prevT1 = teacherSelect.value;
  teacherSelect.innerHTML = state.teachers
    .map((t) => `<option value="${t.id}">[${escapeHtml(t.initials)}] ${escapeHtml(t.name)}</option>`)
    .join('');
  if (prevT1 && state.teachers.some((t) => t.id === prevT1)) {
    teacherSelect.value = prevT1;
  }

  const coTeacherSelect = document.getElementById('reqCoTeacherSelect');
  if (coTeacherSelect) {
    const prevCo = coTeacherSelect.value;
    coTeacherSelect.innerHTML =
      `<option value="">— Sin co-docente en sala —</option>` +
      state.teachers
        .filter((t) => !t.isMultiCourseWorkshop)
        .map((t) => `<option value="${t.id}">🤝 [${escapeHtml(t.initials)}] ${escapeHtml(t.name)}</option>`)
        .join('');
    if (prevCo && state.teachers.some((t) => t.id === prevCo)) {
      coTeacherSelect.value = prevCo;
    }
  }
  syncSecondTeacherFieldVisibility();

  const suggestions = (typeof SUBJECTS_CATALOG !== 'undefined' ? SUBJECTS_CATALOG : []).map((x) => x.subject);
  document.getElementById('subjectsSuggestions').innerHTML = suggestions
    .map((s) => `<option value="${escapeHtml(s)}"></option>`)
    .join('');

  const selectedCourse = state.courses.find((c) => c.id === ui.selectedPlanCourseId);
  document.getElementById('coursePlanTitle').textContent = selectedCourse
    ? `Plan de Estudio Generado — ${selectedCourse.name}`
    : 'Plan de Estudio del Curso';

  // Poblar barra de edición de curso, Profesor Jefe, Asistente (A:) y copia de plan
  const editNameInput = document.getElementById('editCourseNameInput');
  const headTeacherSel = document.getElementById('editCourseHeadTeacherSelect');
  const editAssistantInput = document.getElementById('editCourseAssistantInput');
  const copySourceSel = document.getElementById('selectCopyPlanSourceCourse');
  if (editNameInput) {
    editNameInput.value = selectedCourse ? selectedCourse.name : '';
  }
  if (editAssistantInput) {
    editAssistantInput.value = selectedCourse ? selectedCourse.assistantName || '' : '';
  }
  if (headTeacherSel) {
    headTeacherSel.innerHTML =
      `<option value="">Sin profesor jefe asignado</option>` +
      state.teachers
        .filter((t) => !t.isMultiCourseWorkshop)
        .map(
          (t) =>
            `<option value="${t.id}" ${selectedCourse && selectedCourse.headTeacherId === t.id ? 'selected' : ''}>[${escapeHtml(
              t.initials
            )}] ${escapeHtml(t.name)}</option>`
        )
        .join('');
  }
  if (copySourceSel) {
    const otherCourses = state.courses.filter((c) => c.id !== ui.selectedPlanCourseId);
    copySourceSel.innerHTML =
      `<option value="">Copiar plan desde otro curso...</option>` +
      otherCourses.map((c) => `<option value="${c.id}">Desde ${escapeHtml(c.name)}</option>`).join('');
  }

  const reqs = state.requirements.filter((r) => r.courseId === ui.selectedPlanCourseId);
  let assignedCourseTotal = 0;
  for (const k in state.assignments) {
    if (state.assignments[k].courseId === ui.selectedPlanCourseId) assignedCourseTotal++;
  }
  const planBadgeEl = document.getElementById('coursePlanBadge');
  if (planBadgeEl) {
    planBadgeEl.textContent = `${assignedCourseTotal} / ${maxWeeklySlots} bloques en horario`;
    planBadgeEl.className = `badge-pill ${
      assignedCourseTotal > maxWeeklySlots
        ? 'badge-danger'
        : assignedCourseTotal === maxWeeklySlots
        ? 'badge-ok'
        : 'badge-warn'
    }`;
  }

  const reqTbody = document.getElementById('requirementsTableBody');
  reqTbody.innerHTML = '';

  if (reqs.length === 0) {
    reqTbody.innerHTML = `
      <tr>
        <td colspan="7" style="text-align:center; padding:1.6rem 1rem; color:#475569;">
          <div style="font-weight:700; margin-bottom:0.35rem;">📋 Este curso aún no tiene bloques asignados en el horario (0 / ${maxWeeklySlots} bloques).</div>
          <div style="font-size:0.81rem; margin-bottom:0.75rem;">Ve a <strong>🗓️ Horario por Curso</strong> y asigna las clases directamente en el calendario: este Plan de Estudio se armará solo automáticamente.</div>
          <button type="button" class="btn btn-primary btn-sm js-empty-jump-cal">🗓️ Ir a armar Horario de ${
            selectedCourse ? escapeHtml(selectedCourse.name) : 'este curso'
          }</button>
        </td>
      </tr>
    `;
    const btnJump = reqTbody.querySelector('.js-empty-jump-cal');
    if (btnJump) {
      btnJump.addEventListener('click', () => {
        ui.activeCourseId = ui.selectedPlanCourseId;
        switchTab('tab-calendario');
        renderAll();
      });
    }
    if (typeof refreshAllRichSelects === 'function') refreshAllRichSelects();
    return;
  }

  reqs.forEach((r) => {
    const teacher1 = state.teachers.find((t) => t.id === r.teacherId);
    const coTeacher = r.coTeacherId ? state.teachers.find((t) => t.id === r.coTeacherId) : null;
    const assigned = getAssignedHoursForRequirement(r.id);
    const coAssigned = coTeacher ? getAssignedCoTeacherHoursForRequirement(r.id, coTeacher.id) : 0;
    const isCoTeach34 = canCourseSubjectHaveCoTeacher34(selectedCourse || r.courseId, r.subject, r.shortCode);
    const chrono = ((assigned * 45) / 60).toFixed(2);
    const fixedDayLabel =
      r.fixedDayIndex !== undefined && r.fixedDayIndex !== null && r.fixedDayIndex !== ''
        ? DAYS[Number(r.fixedDayIndex)]?.name || ''
        : '';

    const teacherCellHtml = `
      <div style="display:flex; flex-direction:column; gap:0.3rem;">
        <div class="teacher-Row-Name">
          <span class="teacher-initials-badge" style="background:${teacher1 ? teacher1.color : '#64748b'}">${
      teacher1 ? escapeHtml(teacher1.initials) : '?'
    }</span>
          <span>${teacher1 ? escapeHtml(teacher1.name) : 'Sin profesor'}</span>
        </div>
        ${
          coTeacher
            ? `<div class="teacher-Row-Name" style="font-size:0.78rem; color:#0f766e;">
                 <span class="teacher-initials-badge" style="background:${coTeacher.color}; min-width:24px; height:18px; font-size:0.64rem;">${escapeHtml(
                coTeacher.initials
              )}</span>
                 <span>🤝 Co-docente: ${escapeHtml(coTeacher.name)} <small>(${coAssigned}h en sala)</small></span>
               </div>`
            : isCoTeach34
            ? `<small style="color:#0f766e; font-weight:600;">🤝 Admite Co-docente en sala (3º-4º)</small>`
            : ''
        }
      </div>
    `;

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td data-label="Sigla" class="mobile-card-sigla"><strong>${escapeHtml(r.shortCode || '')}</strong></td>
      <td data-label="Asignatura" class="mobile-card-title">
        <div>
          <strong>${escapeHtml(r.subject)}</strong>
          ${fixedDayLabel ? `<span class="palette-dual-badge" style="margin-left:4px;">📅 ${escapeHtml(fixedDayLabel)}</span>` : ''}
          ${r.room ? `<div class="block-room-tag" style="margin-top:2px;">📍 ${escapeHtml(r.room)}</div>` : ''}
        </div>
      </td>
      <td data-label="Profesor(es)">${teacherCellHtml}</td>
      <td data-label="Horas en Horario"><strong>${assigned} hrs pedag.</strong>${
      r.isManualPlan && r.hoursPerWeek !== assigned ? ` <small style="color:#64748b;">(Meta: ${r.hoursPerWeek}h)</small>` : ''
    }</td>
      <td data-label="Cronológicas">${chrono} hrs cron.</td>
      <td data-label="Origen">
        <span class="badge-pill ${assigned > 0 ? 'badge-ok' : 'badge-warn'}">
          ${assigned > 0 ? '🗓️ Desde Horario' : '⚙️ Pre-cargado'}
        </span>
      </td>
      <td data-label="Acciones" class="no-print mobile-card-actions">
        <div style="display:flex; gap:0.35rem; justify-content:flex-end;">
          <button type="button" class="btn btn-outline btn-xs btn-edit-req" title="Editar sala o cambiar profesor">✏️</button>
          <button type="button" class="btn btn-danger-outline btn-xs btn-del-req" title="Quitar ramo y sus bloques del curso">🗑️</button>
        </div>
      </td>
    `;

    tr.querySelector('.btn-edit-req').addEventListener('click', () => {
      const detailsEl = document.getElementById('manualRequirementDetails');
      if (detailsEl) detailsEl.open = true;
      document.getElementById('reqIdInput').value = r.id;
      document.getElementById('reqSubjectInput').value = r.subject;
      document.getElementById('reqShortCodeInput').value = r.shortCode || '';
      document.getElementById('reqTeacherSelect').value = r.teacherId;
      syncSecondTeacherFieldVisibility();
      const secondSel = document.getElementById('reqSecondTeacherSelect');
      if (secondSel) secondSel.value = r.secondTeacherId || '';
      const coSel = document.getElementById('reqCoTeacherSelect');
      if (coSel) coSel.value = r.coTeacherId || '';
      document.getElementById('reqHoursInput').value = Math.max(1, r.isManualPlan ? r.hoursPerWeek : assigned || r.hoursPerWeek || 2);
      const roomInput = document.getElementById('reqRoomInput');
      if (roomInput) roomInput.value = r.room || '';
      document.getElementById('btnSaveRequirement').textContent = 'Actualizar';
      document.getElementById('btnCancelReqEdit').classList.remove('hidden');
      if (typeof refreshAllRichSelects === 'function') refreshAllRichSelects();
      document.getElementById('requirementForm').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });

    tr.querySelector('.btn-del-req').addEventListener('click', () => {
      pushUndoSnapshot();
      state.requirements = state.requirements.filter((x) => x.id !== r.id);
      for (const k in state.assignments) {
        if (state.assignments[k].reqId === r.id) delete state.assignments[k];
      }
      saveState();
      renderAll();
    });

    reqTbody.appendChild(tr);
  });
  if (typeof refreshAllRichSelects === 'function') refreshAllRichSelects();
}

/* --------------------------------------------------------------------------
   TAB 6: CONFIGURACIÓN DE BLOQUES Y JORNADA (38 BLOQUES)
   -------------------------------------------------------------------------- */
function renderPeriodsTab() {
  const tbody = document.getElementById('periodsTableBody');
  tbody.innerHTML = '';

  const monThuCount = state.periods.filter((p) => p.type !== 'break').length;
  const friCount = state.periods.filter((p) => p.type === 'class').length;
  const totalWeekly = monThuCount * 4 + friCount;
  document.getElementById('totalWeeklySlotsBadge').textContent = `${totalWeekly} bloques semanales (${monThuCount} Lun-Jue + ${friCount} Vie)`;

  state.periods.forEach((p, idx) => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>#${idx + 1}</td>
      <td><strong>${escapeHtml(p.label)}</strong></td>
      <td>${escapeHtml(p.start)} - ${escapeHtml(p.end)}</td>
      <td>${escapeHtml(p.friStart || p.start)} - ${escapeHtml(p.friEnd || p.end)}</td>
      <td>
        <span class="badge-pill ${p.type === 'break' ? 'badge-warn' : 'badge-ok'}">
          ${
            p.type === 'break'
              ? '☕ Recreo / Almuerzo'
              : p.type === 'class_mon_thu'
              ? '📚 Clases Lun a Jue (Vie salida 14:00)'
              : '📚 Clases Lun a Vie'
          }
        </span>
      </td>
      <td class="no-print">
        <div style="display:flex; gap:0.3rem;">
          <button type="button" class="btn btn-outline btn-xs btn-up" ${idx === 0 ? 'disabled' : ''}>↑</button>
          <button type="button" class="btn btn-outline btn-xs btn-down" ${idx === state.periods.length - 1 ? 'disabled' : ''}>↓</button>
          <button type="button" class="btn btn-danger-outline btn-xs btn-del-p">🗑️</button>
        </div>
      </td>
    `;

    tr.querySelector('.btn-up').addEventListener('click', () => {
      if (idx === 0) return;
      pushUndoSnapshot();
      const tmp = state.periods[idx - 1];
      state.periods[idx - 1] = state.periods[idx];
      state.periods[idx] = tmp;
      saveState();
      renderAll();
    });

    tr.querySelector('.btn-down').addEventListener('click', () => {
      if (idx === state.periods.length - 1) return;
      pushUndoSnapshot();
      const tmp = state.periods[idx + 1];
      state.periods[idx + 1] = state.periods[idx];
      state.periods[idx] = tmp;
      saveState();
      renderAll();
    });

    tr.querySelector('.btn-del-p').addEventListener('click', async () => {
      const okDel = await askConfirmSwal({
        title: `¿Eliminar el bloque "${p.label}"?`,
        html: `Se quitará el bloque <strong>${escapeHtml(p.label)} (${escapeHtml(p.start)} - ${escapeHtml(
          p.end
        )})</strong> de la jornada escolar.`,
        icon: 'warning',
        confirmText: '🗑️ Sí, eliminar bloque',
        cancelText: 'Cancelar',
        danger: true
      });
      if (!okDel) return;
      pushUndoSnapshot();
      state.periods = state.periods.filter((x) => x.id !== p.id);
      for (const k in state.assignments) {
        if (state.assignments[k].periodId === p.id) delete state.assignments[k];
      }
      saveState();
      renderAll();
    });

    tbody.appendChild(tr);
  });
}

/* ==========================================================================
   EVENTOS E INICIALIZACIÓN
   ========================================================================== */
function switchTab(tabId) {
  if (typeof closeActiveRichSelect === 'function') closeActiveRichSelect();
  document.querySelectorAll('.nav-tab').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === tabId);
  });
  document.querySelectorAll('.tab-panel').forEach((panel) => {
    panel.classList.toggle('active', panel.id === tabId);
  });
}

function resetTeacherForm() {
  document.getElementById('teacherFormTitle').textContent = 'Agregar Nuevo Profesor(a)';
  document.getElementById('teacherIdInput').value = '';
  document.getElementById('teacherInitialsInput').value = '';
  document.getElementById('teacherNameInput').value = '';
  document.getElementById('teacherSpecialtyInput').value = '';
  document.getElementById('teacherMaxHoursInput').value = '38';
  const otherEl = document.getElementById('teacherOtherLectivasInput');
  if (otherEl) otherEl.value = '0';
  document.getElementById('teacherSepHoursInput').value = '0';
  document.getElementById('teacherContractChronoInput').value = '38';
  document.getElementById('teacherPieHoursInput').value = '';
  document.getElementById('teacherSepDetailInput').value = '';
  const nonTeachEl = document.getElementById('teacherNonTeachingInput');
  if (nonTeachEl) nonTeachEl.value = '';
  const tfModal = document.getElementById('teacherFormModal');
  if (tfModal) tfModal.classList.add('hidden');
}

function resetRequirementForm() {
  document.getElementById('reqIdInput').value = '';
  document.getElementById('reqSubjectInput').value = '';
  document.getElementById('reqShortCodeInput').value = '';
  const secondSel = document.getElementById('reqSecondTeacherSelect');
  if (secondSel) secondSel.value = '';
  const coSel = document.getElementById('reqCoTeacherSelect');
  if (coSel) coSel.value = '';
  document.getElementById('reqHoursInput').value = '4';
  const roomInput = document.getElementById('reqRoomInput');
  if (roomInput) roomInput.value = '';
  document.getElementById('btnSaveRequirement').textContent = '+ Guardar';
  document.getElementById('btnCancelReqEdit').classList.add('hidden');
  syncSecondTeacherFieldVisibility();
  if (typeof refreshAllRichSelects === 'function') refreshAllRichSelects();
}

/**
 * Carga la Nómina, Jefaturas, Asistentes (A:) y Carga Horaria Oficial 2027 en el año 2027
 * y opcionalmente autocompleta los bloques sin topones hasta el límite de la jornada (38 bloques).
 */
async function applyOfficial2027Preset(autoFillAfter = true) {
  if (typeof getInstitutionalBaseData !== 'function') return;
  const proceed = await askConfirmSwal({
    title: 'Restaurar Carga Oficial 2027',
    html: autoFillAfter
      ? 'Se vaciará el tablero actual y se rellenará con la <strong>Nómina, Jefaturas, Asistentes (A:) y Carga Horaria Oficial 2027</strong> (incluyendo co-docencia en 3º y 4º Básico) sin topones.'
      : 'Se vaciará el tablero actual y se cargará la <strong>Nómina y Carga Oficial 2027</strong> con el calendario en blanco (0/38 bloques).',
    icon: 'question',
    confirmText: '🚀 Sí, cargar oficial 2027',
    cancelText: 'Cancelar'
  });
  if (!proceed) return;

  pushUndoSnapshot();
  ensureYearInList(currentSchoolYear || '2027');
  renderSchoolYearSelector();

  state = getInstitutionalBaseData(Boolean(autoFillAfter), true);
  state.updatedAt = Date.now();
  state.clientId = CLIENT_SESSION_ID;
  ui.selectedPaletteReqId = null;
  ui.selectedPaletteTeacherId = null;
  ui.swapSourceSlot = null;

  try {
    localStorage.setItem(getStorageKeyForYear(currentSchoolYear), JSON.stringify(state));
  } catch (err) {
    console.error(err);
  }

  saveState(true);
  switchTab('tab-calendario');
  renderAll(true);

  if (isAuthenticated() && getActiveFirebaseUrl()) {
    const ok = await pushStateToCloud(currentSchoolYear);
    if (ok) {
      hasUnsavedChanges = false;
      updateSaveButtonUI();
      showToast('🚀 Lista anterior reemplazada y Carga Oficial 2027 guardada en la nube con 0 topones.', 'success');
      return;
    }
  }

  showToast(
    '🚀 Lista anterior vaciada y rellenada con la Carga Oficial 2027 (0 topones). Presiona "💾 Guardar Cambios" para subir a la nube.',
    'success'
  );
}

/* --------------------------------------------------------------------------
   BUSCADOR DE REEMPLAZOS (PROFESORES LIBRES) Y COMPARTIR POR WHATSAPP
   -------------------------------------------------------------------------- */
function openFreeTeachersModal() {
  const modal = document.getElementById('freeTeachersModal');
  const daySel = document.getElementById('freeSearchDaySelect');
  const periodSel = document.getElementById('freeSearchPeriodSelect');
  if (!modal || !daySel || !periodSel) return;

  const classPeriods = state.periods.filter((p) => p.type !== 'break');
  periodSel.innerHTML = classPeriods
    .map((p) => `<option value="${p.id}">${escapeHtml(p.label)} (${escapeHtml(p.start)} - ${escapeHtml(p.end)})</option>`)
    .join('');

  if (ui.panoramaActiveDay && ui.panoramaActiveDay !== 'WEEK') {
    daySel.value = String(ui.panoramaActiveDay);
  }

  renderFreeTeachersResults();
  modal.classList.remove('hidden');
  if (typeof refreshAllRichSelects === 'function') refreshAllRichSelects(modal);
}

function renderFreeTeachersResults() {
  const container = document.getElementById('freeTeachersResultsContainer');
  const dayIdx = Number(document.getElementById('freeSearchDaySelect')?.value || 0);
  const periodId = document.getElementById('freeSearchPeriodSelect')?.value || '';
  if (!container) return;

  const period = state.periods.find((p) => p.id === periodId);
  if (!period || isPeriodDisabledOnDay(period, dayIdx)) {
    container.innerHTML = `<div class="helper-text" style="padding:0.75rem; background:#f8fafc; border-radius:8px;">⚠️ Este bloque no tiene clases habilitadas el día seleccionado (Viernes salida 14:00 hrs).</div>`;
    return;
  }

  const { free, busy, unavailable } = findAvailableTeachersAtSlot(dayIdx, periodId);

  if (free.length === 0) {
    container.innerHTML = `<div class="helper-text" style="padding:0.85rem; background:#fef2f2; color:#991b1b; border-radius:8px;">⛔ No hay docentes libres disponibles en este bloque (${busy.length} en clases, ${unavailable.length} no disponibles).</div>`;
    return;
  }

  container.innerHTML = `
    <div style="font-size:0.8rem; font-weight:700; color:#166534; margin-bottom:0.45rem;">
      ✅ ${free.length} docente(s) libre(s) disponible(s) · <span style="color:#64748b; font-weight:500;">(${busy.length} en clases, ${unavailable.length} bloqueados)</span>
    </div>
    <div class="modal-options-list">
      ${free
        .map(
          ({ teacher, assignedCount, plannedCount }) => `
        <div class="modal-option-btn" style="cursor:default;">
          <div style="display:flex; align-items:center; gap:0.55rem;">
            <span class="teacher-initials-badge" style="background:${teacher.color}">${escapeHtml(teacher.initials)}</span>
            <div>
              <div style="font-weight:700; font-size:0.86rem;">${escapeHtml(teacher.name)}</div>
              <div style="font-size:0.74rem; color:#64748b;">${escapeHtml(teacher.specialty)}</div>
            </div>
          </div>
          <div style="display:flex; align-items:center; gap:0.4rem;">
            <span class="badge-pill badge-ok">${assignedCount}h en horario</span>
            <button type="button" class="btn btn-outline btn-xs btn-jump-free-teacher" data-tid="${teacher.id}">🗓️ Ver</button>
          </div>
        </div>
      `
        )
        .join('')}
    </div>
  `;

  container.querySelectorAll('.btn-jump-free-teacher').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.activeViewTeacherId = btn.dataset.tid;
      document.getElementById('freeTeachersModal').classList.add('hidden');
      switchTab('tab-profesor-vista');
      renderAll();
    });
  });
}

function shareScheduleViaWhatsApp(type) {
  const classPeriods = state.periods.filter((p) => p.type !== 'break');
  let lines = [];

  if (type === 'course') {
    const course = state.courses.find((c) => c.id === ui.activeCourseId);
    if (!course) return;
    const headT = course.headTeacherId ? state.teachers.find((x) => x.id === course.headTeacherId) : null;
    lines.push(`*Christian College — Horario ${currentSchoolYear}*`);
    lines.push(`🏫 *Curso:* ${course.name}`);
    if (headT) lines.push(`👨‍🏫 *Prof. Jefe:* ${headT.name}`);
    if (course.assistantName) lines.push(`🤝 *Asistente (A:):* ${course.assistantName}`);
    DAYS.forEach((day) => {
      const dayItems = [];
      classPeriods.forEach((p) => {
        if (isPeriodDisabledOnDay(p, day.index)) return;
        const a = state.assignments[slotKey(course.id, day.index, p.id)];
        if (a) {
          const t = state.teachers.find((x) => x.id === a.teacherId);
          const coT = a.coTeacherId ? state.teachers.find((x) => x.id === a.coTeacherId) : null;
          const profStr = t ? (coT ? `${t.initials}/${coT.initials}` : t.initials) : '';
          const roomStr = a.room ? ` [📍${a.room}]` : '';
          dayItems.push(`  • ${p.start}-${p.end}: ${a.subject} (${profStr})${roomStr}`);
        }
      });
      if (dayItems.length > 0) {
        lines.push(`\n*${day.name}*`);
        lines.push(...dayItems);
      }
    });
  } else {
    const teacher = state.teachers.find((t) => t.id === ui.activeViewTeacherId);
    if (!teacher) return;
    lines.push(`*Christian College — Horario Docente ${currentSchoolYear}*`);
    lines.push(`👨‍🏫 *Profesor(a):* ${teacher.name} (${teacher.initials})`);
    DAYS.forEach((day) => {
      const dayItems = [];
      classPeriods.forEach((p) => {
        if (isPeriodDisabledOnDay(p, day.index)) return;
        const slots = findTeacherAssignmentsAtSlot(teacher.id, day.index, p.id);
        if (slots.length > 0) {
          const cNames = slots.map((s) => state.courses.find((c) => c.id === s.courseId)?.short || '').join(', ');
          const roomStr = slots[0].room ? ` [📍${slots[0].room}]` : '';
          dayItems.push(`  • ${p.start}-${p.end}: ${slots[0].subject} — ${cNames}${roomStr}`);
        }
      });
      if (dayItems.length > 0) {
        lines.push(`\n*${day.name}*`);
        lines.push(...dayItems);
      }
    });
  }

  const message = lines.join('\n');
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(message).catch(() => {});
  }
  window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, '_blank', 'noopener');
  showToast('💬 Horario copiado y abierto para compartir por WhatsApp.', 'success');
}

