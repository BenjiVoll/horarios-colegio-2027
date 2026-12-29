function uiCheckGeneralWorkshop(item, teacherObj) {
  if (!item) return false;
  if (typeof isGeneralWorkshopAssignment === 'function') {
    return isGeneralWorkshopAssignment(item);
  }
  const t = teacherObj || state.teachers.find((x) => x.id === item.teacherId);
  return Boolean(t && t.isMultiCourseWorkshop);
}

function uiResolveWorkshopCycleLabel(courseId) {
  if (typeof getWorkshopCycleLabel === 'function') {
    return getWorkshopCycleLabel(courseId);
  }
  if (['c1', 'c2', 'c3', 'c4'].includes(courseId)) return '1º Ciclo (1º–4º)';
  if (['c5', 'c6', 'c7', 'c8'].includes(courseId)) return '2º Ciclo (5º–8º)';
  return 'Taller por Ciclo';
}

function uiResolveWorkshopCycleShort(courseId, fallback) {
  if (['c1', 'c2', 'c3', 'c4'].includes(courseId)) return '1º Ciclo';
  if (['c5', 'c6', 'c7', 'c8'].includes(courseId)) return '2º Ciclo';
  return fallback;
}

function uiGetBreakdownWorkshopMeta(item, teacherId) {
  const reqObj = item.reqId ? state.requirements.find((r) => r.id === item.reqId) : null;
  const slotObj = !reqObj
    ? Object.values(state.assignments).find(
        (a) =>
          a.courseId === item.courseId &&
          (a.teacherId === teacherId || a.coTeacherId === teacherId) &&
          (a.subject === item.subject || a.shortCode === item.shortCode)
      )
    : null;
  const refItem = item.teacherId ? item : reqObj || slotObj;
  const titularTeacher = refItem ? state.teachers.find((t) => t.id === refItem.teacherId) : null;
  const isGenWorkshop = uiCheckGeneralWorkshop(refItem, titularTeacher);
  return {
    isGenWorkshop,
    cycleLabel: uiResolveWorkshopCycleLabel(item.courseId),
    cycleShort: uiResolveWorkshopCycleShort(item.courseId, item.courseShort || item.courseName)
  };
}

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
  if (typeof updateActiveLeavesBadges === 'function') updateActiveLeavesBadges();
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
  const activeTabId = getActiveTabId();
  renderTabById(activeTabId);
  if (typeof refreshAllRichSelects === 'function') {
    const activePanel = document.getElementById(activeTabId);
    if (activePanel) refreshAllRichSelects(activePanel);
  }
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
    ui.selectedPaletteReqId !== 'SWAP_90' &&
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
  if (ui.panoramaHighlightTeacherId && !state.teachers.some((t) => t.id === ui.panoramaHighlightTeacherId)) {
    ui.panoramaHighlightTeacherId = '';
  }
  if (ui.selectedTeacherViewReqId) {
    const selStr = String(ui.selectedTeacherViewReqId);
    if (selStr.startsWith('DIRECT__')) {
      const directCourseId = selStr.split('__')[1] || '';
      if (!directCourseId || !state.courses.some((c) => c.id === directCourseId)) {
        ui.selectedTeacherViewReqId = null;
      }
    } else if (!state.requirements.some((r) => r.id === ui.selectedTeacherViewReqId)) {
      ui.selectedTeacherViewReqId = null;
    }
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
  if (selectCourse) selectCourse.innerHTML = '';
  if (quickPills) quickPills.innerHTML = '';

  if (state.courses.length === 0) {
    if (selectCourse) selectCourse.innerHTML = '<option value="">Sin cursos creados</option>';
    const titleEl = document.getElementById('calendarCourseTitle');
    if (titleEl) titleEl.textContent = `Horario del Curso (${currentSchoolYear})`;
    const staffSummaryEl = document.getElementById('courseStaffSummary');
    if (staffSummaryEl) {
      staffSummaryEl.innerHTML = '';
      staffSummaryEl.classList.add('hidden');
    }
    const progressEl = document.getElementById('courseProgressSummary');
    if (progressEl) progressEl.innerHTML = '';
    const cargaBannerEl = document.getElementById('yearCargaNoticeBanner');
    if (cargaBannerEl) {
      cargaBannerEl.innerHTML = '';
      cargaBannerEl.classList.add('hidden');
    }
    const missingBarEl = document.getElementById('courseMissingSubjectsBar');
    if (missingBarEl) {
      missingBarEl.innerHTML = '';
      missingBarEl.classList.add('hidden');
    }
    const pedAlertEl = document.getElementById('coursePedagogicalAlert');
    if (pedAlertEl) {
      pedAlertEl.innerHTML = '';
      pedAlertEl.classList.add('hidden');
    }
    const headerEl = document.getElementById('courseScheduleHeader');
    if (headerEl) headerEl.innerHTML = '';
    const bodyEl = document.getElementById('courseScheduleBody');
    if (bodyEl) bodyEl.innerHTML = '';
    renderLiveTeacherHoursSidebar();
    if (typeof refreshAllRichSelects === 'function') refreshAllRichSelects();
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
      if (ui.selectedPaletteReqId && !['ERASER', 'SWAP', 'SWAP_90', 'BRUSH'].includes(ui.selectedPaletteReqId)) {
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
    <div class="progress-inline-top">
      <span class="progress-inline-label">${totalCourseAssignedBlocks} / ${maxWeeklySlots} bloques</span>
      <span class="progress-inline-pct ${pct === 100 && maxWeeklySlots > 0 ? 'complete' : ''}">${pct}%</span>
    </div>
    <div class="progress-bar-track">
      <div class="progress-bar-fill ${pct === 100 && maxWeeklySlots > 0 ? 'complete' : ''}" style="width:${pct}%"></div>
    </div>
    ${
      coursePlannedTotal > maxWeeklySlots
        ? `<div style="font-size:0.7rem; color:#dc2626; margin-top:2px; font-weight:600;">⚠️ Plan: ${coursePlannedTotal}h (+${coursePlannedTotal - maxWeeklySlots}h sobre tope)</div>`
        : ''
    }
  `;

  // Banner contextual para Carga 2027 y alertas de sobrecarga (> 38 bloques)
  const cargaBannerEl = document.getElementById('yearCargaNoticeBanner');
  if (cargaBannerEl) {
    const is2027 = String(currentSchoolYear) === '2027';
    const has2027Roster =
      !state.teachers.some((t) => t && t.id === 't_ro') &&
      state.courses.some((c) => c && c.id === 'c5' && c.headTeacherId === 't_ps') &&
      state.teachers.some((t) => t && t.id === 't_ac' && Number(t.maxHours || 0) >= 33);
    const overloads = typeof getCargaOverloadWarnings === 'function' ? getCargaOverloadWarnings() : { hasWarnings: false, courseOverloads: [], teacherOverloads: [] };

    if (is2027 && !has2027Roster) {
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
    } else {
      let hasCrossBreakSplit = false;
      const breakBoundaries = [
        ['p2', 'p3'],
        ['p4', 'p5'],
        ['p6', 'p7']
      ];
      for (const c of state.courses) {
        for (let dIdx = 0; dIdx < 5 && !hasCrossBreakSplit; dIdx++) {
          for (const [bA, bB] of breakBoundaries) {
            const a1 = state.assignments[slotKey(c.id, dIdx, bA)];
            const a2 = state.assignments[slotKey(c.id, dIdx, bB)];
            if (a1 && a2 && a1.reqId === a2.reqId) {
              hasCrossBreakSplit = true;
              break;
            }
          }
        }
      }

      const hasOutdatedWorkshops =
        is2027 &&
        (['c1', 'c2', 'c3', 'c4'].some(
          (cid) =>
            state.assignments[slotKey(cid, 1, 'p5')]?.shortCode !== 'TE' ||
            state.assignments[slotKey(cid, 1, 'p6')]?.shortCode !== 'TE' ||
            state.assignments[slotKey(cid, 3, 'p5')]?.shortCode !== 'TR' ||
            state.assignments[slotKey(cid, 3, 'p6')]?.shortCode !== 'TR'
        ) ||
          ['c5', 'c6', 'c7', 'c8'].some(
            (cid) =>
              state.assignments[slotKey(cid, 1, 'p7')]?.shortCode !== 'TE' ||
              state.assignments[slotKey(cid, 1, 'p8')]?.shortCode !== 'TE' ||
              state.assignments[slotKey(cid, 3, 'p7')]?.shortCode !== 'TR' ||
              state.assignments[slotKey(cid, 3, 'p8')]?.shortCode !== 'TR' ||
              state.requirements.find((r) => r.courseId === cid && r.shortCode === 'TE')?.hoursPerWeek !== 2
          ));

      if (is2027 && (hasOutdatedWorkshops || hasCrossBreakSplit || overloads.courseOverloads.length > 0)) {
        cargaBannerEl.innerHTML = `
          <div class="carga-banner-flex">
            <div>
              <strong>📐 Talleres Oficiales y Bloques de 90 min (${currentSchoolYear}):</strong> Haz clic al lado para fijar Talleres en <strong>11:55–13:25 (1º–4º)</strong> y <strong>14:10–15:40 (5º–8º)</strong> y ordenar las clases en bloques dobles de 90 min sin topones.
            </div>
            <div style="display:flex; gap:0.4rem; flex-wrap:wrap;">
              <button type="button" class="btn btn-primary btn-xs" id="btnBannerAlign90">✨ Aplicar Talleres y Orden 90 min</button>
            </div>
          </div>
        `;
        cargaBannerEl.classList.remove('hidden');
        cargaBannerEl.querySelector('#btnBannerAlign90')?.addEventListener('click', () => {
          if (typeof applyOfficial2027Preset === 'function') applyOfficial2027Preset(true);
        });
      } else {
        cargaBannerEl.innerHTML = '';
        cargaBannerEl.classList.add('hidden');
      }
    }
  }

  // Validar modo activo (permitir ERASER, SWAP, SWAP_90 o un reqId válido del curso actual para pintar en 1 clic)
  if (
    ui.selectedPaletteReqId &&
    !['ERASER', 'SWAP', 'SWAP_90'].includes(ui.selectedPaletteReqId) &&
    !state.requirements.some((r) => r.id === ui.selectedPaletteReqId && r.courseId === ui.activeCourseId)
  ) {
    ui.selectedPaletteReqId = null;
    ui.selectedPaletteTeacherId = null;
  }

  const btnEraser = document.getElementById('btnSelectEraser');
  if (btnEraser) {
    btnEraser.classList.toggle('selected', ui.selectedPaletteReqId === 'ERASER');
  }
  const btnSwapMode = document.getElementById('btnSelectSwapMode');
  if (btnSwapMode) {
    btnSwapMode.classList.toggle('selected', ui.selectedPaletteReqId === 'SWAP');
  }
  const btnSwapPairMode = document.getElementById('btnSelectSwapPairMode');
  if (btnSwapPairMode) {
    btnSwapPairMode.classList.toggle('selected', ui.selectedPaletteReqId === 'SWAP_90');
  }

  const hintEl = document.getElementById('calendarActiveSelectionHint');
  const mobileBar = document.getElementById('mobileActiveSelectionBar');
  const mobileBarText = document.getElementById('mobileActiveSelectionText');

  if (ui.selectedPaletteReqId === 'ERASER') {
    if (hintEl) hintEl.textContent = '🧹 Modo Borrador activo: haz clic sobre cualquier bloque asignado para vaciarlo.';
    if (mobileBar && mobileBarText) {
      mobileBarText.textContent = '🧹 Modo Borrador activo — toca un bloque para vaciarlo';
      mobileBar.classList.remove('hidden');
    }
  } else if (ui.selectedPaletteReqId === 'SWAP' || ui.selectedPaletteReqId === 'SWAP_90') {
    const isPairSelected = Boolean(
      ui.swapSourceSlot && Array.isArray(ui.swapSourceSlot.periodIds) && ui.swapSourceSlot.periodIds.length === 2
    );
    if (ui.swapSourceSlot) {
      const srcAssign = state.assignments[slotKey(ui.swapSourceSlot.courseId, ui.swapSourceSlot.dayIndex, ui.swapSourceSlot.periodId)];
      const srcDayName = DAYS[ui.swapSourceSlot.dayIndex]?.name || '';
      const srcLabel = srcAssign ? `${srcAssign.shortCode || srcAssign.subject} (${srcDayName})` : 'Bloque seleccionado';
      if (isPairSelected) {
        const pA = state.periods.find((p) => p.id === ui.swapSourceSlot.periodIds[0]);
        const pB = state.periods.find((p) => p.id === ui.swapSourceSlot.periodIds[1]);
        const pairTag = pA && pB ? `B${pA.num || ''}–B${pB.num || ''}` : '90 min';
        if (hintEl) {
          hintEl.textContent = `🔄 Moviendo 90 min · ${srcLabel} (${pairTag}): toca cualquier tramo en verde para intercambiar los 90 min completos.`;
        }
        if (mobileBar && mobileBarText) {
          mobileBarText.textContent = `🔄 Moviendo 90m (${srcLabel}) → toca tramo verde`;
          mobileBar.classList.remove('hidden');
        }
      } else {
        if (hintEl) {
          hintEl.textContent = `🔄 Moviendo ${srcLabel} (45 min): toca un destino en verde, o toca el 2º bloque contiguo de la misma clase para mover los 90 min completos.`;
        }
        if (mobileBar && mobileBarText) {
          mobileBarText.textContent = `🔄 Moviendo ${srcLabel} → toca destino en verde`;
          mobileBar.classList.remove('hidden');
        }
      }
    } else if (ui.selectedPaletteReqId === 'SWAP_90') {
      if (hintEl) {
        hintEl.textContent = '🔄 Modo Mover 90 min activo: toca cualquier bloque de una clase doble para seleccionar los 90 min y cambiarlos por otro tramo de 90 min.';
      }
      if (mobileBar && mobileBarText) {
        mobileBarText.textContent = '🔄 Mover 90m: toca el 1º tramo de 90 min';
        mobileBar.classList.remove('hidden');
      }
    } else {
      if (hintEl) {
        hintEl.textContent = '🔄 Modo Mover / Intercambiar activo: toca 1 bloque (45 min) o selecciona las 2 casillas contiguas para intercambiar 90 min por otros 90 min.';
      }
      if (mobileBar && mobileBarText) {
        mobileBarText.textContent = '🔄 Modo Mover: toca el 1º bloque a mover';
        mobileBar.classList.remove('hidden');
      }
    }
  } else if (ui.selectedPaletteReqId) {
    const activeReq = state.requirements.find((r) => r.id === ui.selectedPaletteReqId);
    const activeT = activeReq ? state.teachers.find((t) => t.id === activeReq.teacherId) : null;
    const reqLabel = activeReq ? `[${activeReq.shortCode || ''}] ${activeReq.subject}` : 'Asignatura';
    const profLabel = activeT ? ` (${activeT.initials})` : '';
    if (hintEl) {
      hintEl.textContent = `📌 Asignación rápida activa: ${reqLabel}${profLabel} — toca cualquier bloque en verde para ubicarlo (los topones se marcan en rojo).`;
    }
    if (mobileBar && mobileBarText) {
      mobileBarText.textContent = `📌 Ubicando ${reqLabel}${profLabel} — toca bloque libre`;
      mobileBar.classList.remove('hidden');
    }
  } else {
    if (hintEl) {
      hintEl.textContent =
        'Haz clic en cualquier bloque para asignar o editar · Arrastra un bloque sobre otro para intercambiar.';
    }
    if (mobileBar) mobileBar.classList.add('hidden');
  }

  // Barra de asignaturas faltantes del curso (1 clic para activar pincel con vista previa de topones)
  const missingBarEl = document.getElementById('courseMissingSubjectsBar');
  if (missingBarEl && ui.activeCourseId) {
    const missingItems = courseReqs
      .map((r) => {
        const assigned = getAssignedHoursForRequirement(r.id);
        const target = Number(r.hoursPerWeek || 0);
        const missing = Math.max(0, target - assigned);
        return { req: r, assigned, target, missing };
      })
      .filter((x) => x.missing > 0)
      .sort((a, b) => b.missing - a.missing || a.req.subject.localeCompare(b.req.subject));

    if (missingItems.length > 0) {
      const chipsHtml = missingItems
        .map(({ req, missing }) => {
          const t = state.teachers.find((x) => x.id === req.teacherId);
          const isSelected = ui.selectedPaletteReqId === req.id;
          return `
            <button type="button"
                    class="missing-subj-chip ${isSelected ? 'active' : ''}"
                    data-req-id="${req.id}"
                    title="Toca para ubicar bloques de ${escapeHtml(req.subject)} (${t ? escapeHtml(t.name) : ''}) con 1 clic">
              <span class="missing-subj-dot" style="background:${t ? t.color : '#2563eb'}"></span>
              <strong>${escapeHtml(req.shortCode || req.subject)}</strong>
              <span>faltan ${missing}h</span>
              ${t ? `<small>(${escapeHtml(t.initials)})</small>` : ''}
            </button>
          `;
        })
        .join('');

      const activeClearBtn =
        ui.selectedPaletteReqId && !['ERASER', 'SWAP', 'SWAP_90'].includes(ui.selectedPaletteReqId)
          ? `<button type="button" class="btn btn-outline btn-xs js-clear-missing-paint">✕ Soltar</button>`
          : '';

      missingBarEl.innerHTML = `
        <div class="missing-bar-label">📌 Faltan en este curso:</div>
        <div class="missing-bar-chips">${chipsHtml}${activeClearBtn}</div>
      `;
      missingBarEl.classList.remove('hidden');

      missingBarEl.querySelectorAll('.missing-subj-chip').forEach((chip) => {
        chip.addEventListener('click', () => {
          const rid = chip.dataset.reqId;
          ui.selectedPaletteReqId = ui.selectedPaletteReqId === rid ? null : rid;
          ui.selectedPaletteTeacherId = null;
          ui.swapSourceSlot = null;
          renderSchedulerTab();
        });
      });

      missingBarEl.querySelector('.js-clear-missing-paint')?.addEventListener('click', () => {
        ui.selectedPaletteReqId = null;
        ui.selectedPaletteTeacherId = null;
        renderSchedulerTab();
      });
    } else {
      missingBarEl.innerHTML = '';
      missingBarEl.classList.add('hidden');
    }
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
 * Calcula la meta semanal de horas pedagógicas en aula para un docente y cuántas le faltan por ubicar.
 */
function getTeacherWeeklyTargetSummary(teacher) {
  if (!teacher) return { assigned: 0, target: 0, missing: 0, extra: 0, pct: 0 };
  const assigned = getAssignedHoursForTeacher(teacher.id);
  const planned = typeof getPlannedHoursForTeacher === 'function' ? getPlannedHoursForTeacher(teacher.id) : 0;
  const refMax = Number(teacher.maxHours || 0);
  const target = planned > 0 ? Math.max(planned, refMax) : refMax;
  const missing = target > 0 ? Math.max(0, target - assigned) : 0;
  const extra = target > 0 ? Math.max(0, assigned - target) : 0;
  const pct = target > 0 ? Math.min(100, Math.round((assigned / target) * 100)) : assigned > 0 ? 100 : 0;
  return { assigned, target, missing, extra, pct };
}

/**
 * Devuelve el bloque de clases inmediatamente siguiente el mismo día SOLO si no cruza un recreo/almuerzo
 * y está habilitado y libre para el curso (respetando tramos continuos de 90 min).
 */
function getNextAvailableClassPeriod(courseId, dayIndex, periodId) {
  const rawIdx = state.periods.findIndex((p) => p.id === periodId);
  if (rawIdx === -1 || rawIdx + 1 >= state.periods.length) return null;
  const nextPeriod = state.periods[rawIdx + 1];
  if (!nextPeriod || nextPeriod.type === 'break' || isPeriodDisabledOnDay(nextPeriod, dayIndex)) {
    return null;
  }
  const nextKey = slotKey(courseId, dayIndex, nextPeriod.id);
  if (state.assignments[nextKey]) return null;
  return nextPeriod;
}

function updateDirectModalDoubleBlockUI() {
  const row = document.getElementById('modalDirectDoubleBlockRow');
  const chk = document.getElementById('modalDirectDoubleBlock');
  const lbl = document.getElementById('modalDirectDoubleBlockLabel');
  if (!row || !chk || !lbl || !ui.modalTargetSlot) return;

  const { courseId, dayIndex, periodId } = ui.modalTargetSlot;
  const nextPeriod = getNextAvailableClassPeriod(courseId, dayIndex, periodId);
  const teacherId = document.getElementById('modalDirectTeacherSelect')?.value || '';
  const coTeacherId = document.getElementById('modalDirectCoTeacherSelect')?.value || '';

  if (!nextPeriod || !teacherId) {
    row.classList.add('hidden');
    chk.checked = false;
    return;
  }

  const currentSlotKey = slotKey(courseId, dayIndex, periodId);
  const nextSlotKey = slotKey(courseId, dayIndex, nextPeriod.id);
  const nextAssign = state.assignments[nextSlotKey];
  const teacherNeedsTwo =
    !nextAssign || (nextAssign.teacherId !== teacherId && nextAssign.coTeacherId !== teacherId);
  const coNeedsTwo =
    Boolean(coTeacherId) &&
    (!nextAssign || (nextAssign.teacherId !== coTeacherId && nextAssign.coTeacherId !== coTeacherId));

  const nextConflict =
    findTeacherConflict(teacherId, dayIndex, nextPeriod.id, courseId) ||
    isTeacherUnavailable(teacherId, dayIndex, nextPeriod.id) ||
    wouldExceedTeacherClassHoursLimit(teacherId, currentSlotKey, teacherNeedsTwo ? 2 : 1).exceeded ||
    (coTeacherId &&
      (findTeacherConflict(coTeacherId, dayIndex, nextPeriod.id, courseId) ||
        isTeacherUnavailable(coTeacherId, dayIndex, nextPeriod.id) ||
        wouldExceedTeacherClassHoursLimit(coTeacherId, currentSlotKey, coNeedsTwo ? 2 : 1).exceeded));

  if (nextConflict) {
    row.classList.add('hidden');
    chk.checked = false;
    return;
  }

  lbl.textContent = `⚡ Asignar también en el bloque siguiente (${nextPeriod.label}: ${nextPeriod.start}-${nextPeriod.end})`;
  row.classList.remove('hidden');
}

/**
 * Muestra en vivo cuántas horas lleva y cuántas le faltan a cada docente en la semana,
 * actualizando también el badge de horas faltantes en la barra del calendario.
 */
function renderLiveTeacherHoursSidebar() {
  const regularTeachers = state.teachers
    .filter((t) => !t.isMultiCourseWorkshop)
    .map((t) => ({
      teacher: t,
      ...getTeacherWeeklyTargetSummary(t)
    }));

  const missingList = regularTeachers.filter((x) => x.missing > 0);
  const completeList = regularTeachers.filter((x) => x.missing === 0);
  const totalMissingBlocks = missingList.reduce((acc, x) => acc + x.missing, 0);

  // Actualizar badge en vivo en la barra principal de Horario por Curso
  const toolbarBadge = document.getElementById('missingHoursToolbarBadge');
  if (toolbarBadge) {
    if (missingList.length > 0) {
      toolbarBadge.textContent = `${missingList.length} faltan`;
      toolbarBadge.classList.remove('hidden');
    } else {
      toolbarBadge.textContent = '';
      toolbarBadge.classList.add('hidden');
    }
  }

  // Si el modal de horas docentes está oculto, omitir reconstrucción de DOM y listeners hasta que se abra
  const hoursModalEl = document.getElementById('teacherHoursModal');
  if (hoursModalEl && hoursModalEl.classList.contains('hidden')) {
    return;
  }

  // Actualizar contadores de chips de filtro dentro del modal
  const filterBar = document.getElementById('hoursModalFilterBar');
  if (!ui.hoursModalFilter) {
    ui.hoursModalFilter = missingList.length > 0 ? 'MISSING' : 'ALL';
  }
  if (filterBar) {
    filterBar.querySelectorAll('.filter-chip').forEach((chip) => {
      const f = chip.dataset.hoursFilter;
      if (f === 'MISSING') chip.textContent = `⚠️ Faltan horas (${missingList.length})`;
      if (f === 'COMPLETE') chip.textContent = `✅ Completos (${completeList.length})`;
      if (f === 'ALL') chip.textContent = `Todos (${regularTeachers.length})`;
      chip.classList.toggle('active', f === ui.hoursModalFilter);
    });
  }

  const summaryBanner = document.getElementById('hoursModalSummaryBanner');
  if (summaryBanner) {
    if (missingList.length > 0) {
      summaryBanner.className = 'hours-modal-summary warn';
      summaryBanner.innerHTML = `⚠️ <strong>${missingList.length} docente(s)</strong> aún tienen <strong>${totalMissingBlocks} bloque(s)</strong> por ubicar esta semana. Usa <strong>🗓️ Rellenar</strong> para ir directo a su horario.`;
    } else {
      summaryBanner.className = 'hours-modal-summary ok';
      summaryBanner.innerHTML = `✅ <strong>Todos los docentes han completado sus horas de referencia semanal.</strong>`;
    }
  }

  const listEl = document.getElementById('liveTeacherHoursList');
  if (!listEl) return;

  const query = normalizeTextForMatch(document.getElementById('hoursModalSearchInput')?.value || '');
  let filtered = regularTeachers;
  if (ui.hoursModalFilter === 'MISSING') {
    filtered = missingList;
  } else if (ui.hoursModalFilter === 'COMPLETE') {
    filtered = completeList;
  }

  if (query) {
    filtered = filtered.filter(
      ({ teacher }) =>
        normalizeTextForMatch(teacher.name).includes(query) ||
        normalizeTextForMatch(teacher.initials).includes(query) ||
        normalizeTextForMatch(teacher.specialty).includes(query)
    );
  }

  // Ordenar: primero los que más horas les faltan, luego alfabético
  filtered.sort((a, b) => b.missing - a.missing || a.assigned - b.assigned || a.teacher.name.localeCompare(b.teacher.name));

  if (filtered.length === 0) {
    listEl.innerHTML = `<div class="helper-text" style="padding:1rem; text-align:center;">${
      ui.hoursModalFilter === 'MISSING' && !query
        ? '✅ ¡Excelente! Ningún docente tiene horas faltantes por ubicar.'
        : 'No se encontraron docentes con ese filtro.'
    }</div>`;
    return;
  }

  listEl.innerHTML = filtered
    .map(({ teacher, assigned, target, missing, extra, pct }) => {
      let statusBadge = '';
      if (missing > 0) {
        statusBadge = `<span class="badge-pill badge-warn">Faltan ${missing}h</span>`;
      } else if (extra > 0) {
        statusBadge = `<span class="badge-pill badge-info">+${extra}h extra</span>`;
      } else if (target > 0) {
        statusBadge = `<span class="badge-pill badge-ok">✅ Completo</span>`;
      } else {
        statusBadge = `<span class="badge-pill">${assigned}h</span>`;
      }

      const progressLabel = target > 0 ? `${assigned} / ${target}h` : `${assigned}h en horario`;

      return `
        <div class="hours-teacher-card" data-tid="${teacher.id}">
          <div class="hours-teacher-main">
            <span class="teacher-initials-badge" style="background:${teacher.color}; min-width:30px; height:24px; font-size:0.72rem;">${escapeHtml(
        teacher.initials
      )}</span>
            <div class="hours-teacher-info">
              <div class="hours-teacher-name-row">
                <strong>${escapeHtml(teacher.name)}</strong>
                ${statusBadge}
              </div>
              <div class="hours-teacher-sub">${escapeHtml(teacher.specialty || '')}</div>
              <div class="hours-teacher-bar-row">
                <div class="progress-bar-track" style="flex:1; height:6px; margin:0;">
                  <div class="progress-bar-fill ${missing === 0 && target > 0 ? 'complete' : ''}" style="width:${pct}%"></div>
                </div>
                <span class="hours-teacher-count">${progressLabel}</span>
              </div>
            </div>
          </div>
          <div class="hours-teacher-actions">
            <button type="button" class="btn btn-primary btn-xs js-fill-teacher-schedule" data-tid="${teacher.id}" title="Ir al horario de este profesor para rellenar sus horas libres">
              🗓️ Rellenar
            </button>
            <button type="button" class="btn btn-outline btn-xs js-open-teacher-ficha" data-tid="${teacher.id}" title="Ver ficha de carga 65/35">
              📋 Ficha
            </button>
          </div>
        </div>
      `;
    })
    .join('');

  listEl.querySelectorAll('.js-fill-teacher-schedule').forEach((btn) => {
    btn.addEventListener('click', () => {
      const thModal = document.getElementById('teacherHoursModal');
      if (thModal) thModal.classList.add('hidden');
      ui.activeViewTeacherId = btn.dataset.tid;
      switchTab('tab-profesor-vista');
      renderAll();
    });
  });

  listEl.querySelectorAll('.js-open-teacher-ficha').forEach((btn) => {
    btn.addEventListener('click', () => {
      const thModal = document.getElementById('teacherHoursModal');
      if (thModal) thModal.classList.add('hidden');
      openTeacherDetailModal(btn.dataset.tid);
    });
  });
}

/**
 * Evalúa si mover o intercambiar `swapSourceSlot` hacia (toDay, toPeriodId) es válido sin topones ni restricciones.
 */
function previewSwapTargetValidity(courseId, fromDay, fromPeriodId, toDay, toPeriodId) {
  const srcAssign = state.assignments[slotKey(courseId, fromDay, fromPeriodId)];
  if (!srcAssign) return { valid: false, reason: '' };
  const dstAssign = state.assignments[slotKey(courseId, toDay, toPeriodId)] || null;

  // Verificar docentes del bloque origen al llegar al destino
  const srcTeachers = [srcAssign.teacherId, srcAssign.coTeacherId].filter(Boolean);
  for (const tid of srcTeachers) {
    const t = state.teachers.find((x) => x.id === tid);
    if (t && t.isMultiCourseWorkshop) continue;
    const conflict = findTeacherConflict(tid, toDay, toPeriodId, courseId);
    if (conflict) {
      const otherC = state.courses.find((c) => c.id === conflict.courseId);
      return {
        valid: false,
        reason: `⛔ ${t ? t.initials : ''} ocupado en ${otherC ? otherC.short || otherC.name : 'otro curso'}`
      };
    }
    if (isTeacherUnavailable(tid, toDay, toPeriodId)) {
      return { valid: false, reason: `🔒 ${t ? t.initials : ''} no disp.` };
    }
  }

  // Si el destino está ocupado, verificar docentes del bloque destino al volver al origen
  if (dstAssign) {
    const dstTeachers = [dstAssign.teacherId, dstAssign.coTeacherId].filter(Boolean);
    for (const tid of dstTeachers) {
      const t = state.teachers.find((x) => x.id === tid);
      if (t && t.isMultiCourseWorkshop) continue;
      const conflict = findTeacherConflict(tid, fromDay, fromPeriodId, courseId);
      if (conflict) {
        const otherC = state.courses.find((c) => c.id === conflict.courseId);
        return {
          valid: false,
          reason: `⛔ ${t ? t.initials : ''} ocupado en ${otherC ? otherC.short || otherC.name : 'otro curso'}`
        };
      }
      if (isTeacherUnavailable(tid, fromDay, fromPeriodId)) {
        return { valid: false, reason: `🔒 ${t ? t.initials : ''} no disp.` };
      }
    }
  }

  return { valid: true, reason: '' };
}

function previewSwapPairTargetValidity(courseId, fromDay, fromPairIds, toDay, toPairIds) {
  if (!Array.isArray(fromPairIds) || fromPairIds.length !== 2 || !Array.isArray(toPairIds) || toPairIds.length !== 2) {
    return { valid: false, reason: '⛔ Tramo de 90 min no disponible' };
  }
  const srcAssigns = [
    state.assignments[slotKey(courseId, fromDay, fromPairIds[0])] || null,
    state.assignments[slotKey(courseId, fromDay, fromPairIds[1])] || null
  ];
  const dstAssigns = [
    state.assignments[slotKey(courseId, toDay, toPairIds[0])] || null,
    state.assignments[slotKey(courseId, toDay, toPairIds[1])] || null
  ];
  if (!srcAssigns[0] && !srcAssigns[1]) return { valid: false, reason: '' };

  for (let idx = 0; idx < 2; idx++) {
    const a = srcAssigns[idx];
    if (!a) continue;
    const dstPid = toPairIds[idx];
    for (const tid of [a.teacherId, a.coTeacherId].filter(Boolean)) {
      const t = state.teachers.find((x) => x.id === tid);
      if (t && t.isMultiCourseWorkshop) continue;
      const conflict = findTeacherConflict(tid, toDay, dstPid, courseId);
      if (conflict) {
        const otherC = state.courses.find((c) => c.id === conflict.courseId);
        return { valid: false, reason: `⛔ ${t ? t.initials : ''} ocupado en ${otherC ? otherC.short || otherC.name : 'otro curso'}` };
      }
      if (isTeacherUnavailable(tid, toDay, dstPid)) {
        return { valid: false, reason: `🔒 ${t ? t.initials : ''} no disp.` };
      }
    }
  }

  for (let idx = 0; idx < 2; idx++) {
    const b = dstAssigns[idx];
    if (!b) continue;
    const srcPid = fromPairIds[idx];
    for (const tid of [b.teacherId, b.coTeacherId].filter(Boolean)) {
      const t = state.teachers.find((x) => x.id === tid);
      if (t && t.isMultiCourseWorkshop) continue;
      const conflict = findTeacherConflict(tid, fromDay, srcPid, courseId);
      if (conflict) {
        const otherC = state.courses.find((c) => c.id === conflict.courseId);
        return { valid: false, reason: `⛔ ${t ? t.initials : ''} ocupado en ${otherC ? otherC.short || otherC.name : 'otro curso'}` };
      }
      if (isTeacherUnavailable(tid, fromDay, srcPid)) {
        return { valid: false, reason: `🔒 ${t ? t.initials : ''} no disp.` };
      }
    }
  }

  return { valid: true, reason: '' };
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
    ui.selectedPaletteReqId && !['ERASER', 'SWAP', 'SWAP_90', 'BRUSH'].includes(ui.selectedPaletteReqId)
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

      const isAnySwapMode = ui.selectedPaletteReqId === 'SWAP' || ui.selectedPaletteReqId === 'SWAP_90';
      const srcPairIds =
        ui.swapSourceSlot && Array.isArray(ui.swapSourceSlot.periodIds) && ui.swapSourceSlot.periodIds.length === 2
          ? ui.swapSourceSlot.periodIds
          : null;
      const isSwapOrigin =
        isAnySwapMode &&
        ui.swapSourceSlot &&
        ui.swapSourceSlot.courseId === ui.activeCourseId &&
        Number(ui.swapSourceSlot.dayIndex) === Number(day.index) &&
        (srcPairIds ? srcPairIds.includes(period.id) : ui.swapSourceSlot.periodId === period.id);

      let swapPreview = null;
      if (isSwapOrigin) {
        td.classList.add('slot-swap-source');
      } else if (isAnySwapMode && ui.swapSourceSlot && ui.swapSourceSlot.courseId === ui.activeCourseId) {
        if (srcPairIds) {
          const dstPairIds =
            typeof getContiguousPairForPeriod === 'function' ? getContiguousPairForPeriod(period.id, day.index) : null;
          swapPreview = previewSwapPairTargetValidity(
            ui.activeCourseId,
            ui.swapSourceSlot.dayIndex,
            srcPairIds,
            day.index,
            dstPairIds
          );
        } else {
          swapPreview = previewSwapTargetValidity(
            ui.activeCourseId,
            ui.swapSourceSlot.dayIndex,
            ui.swapSourceSlot.periodId,
            day.index,
            period.id
          );
        }
        td.classList.add(swapPreview.valid ? 'slot-swap-valid' : 'slot-swap-invalid');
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
        const isGenWorkshop = uiCheckGeneralWorkshop(currentAssignment, assignedTeacher);
        const coTeacher =
          !isGenWorkshop && currentAssignment.coTeacherId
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

        const leaveCov =
          typeof getActiveLeaveCoverageForSlot === 'function'
            ? getActiveLeaveCoverageForSlot(currentAssignment.teacherId, day.index, period.id, ui.activeCourseId)
            : null;
        const leaveBadgeHtml = leaveCov
          ? leaveCov.substitute
            ? `<div class="block-leave-badge covered" title="Licencia del ${escapeHtml(
                formatShortDateEs(leaveCov.leave.startDate)
              )} al ${escapeHtml(formatShortDateEs(leaveCov.leave.endDate))} (${leaveCov.leave.daysCount}d) — Reemplaza: ${escapeHtml(
                leaveCov.substitute.name
              )}">🏥 Reemp: ${escapeHtml(
                leaveCov.substitute.type === 'external'
                  ? leaveCov.substitute.name
                  : leaveCov.substitute.initials || leaveCov.substitute.name
              )} <small>(${escapeHtml(leaveCov.shortDate)})</small></div>`
            : `<div class="block-leave-badge pending" title="Docente con licencia (${escapeHtml(
                formatShortDateEs(leaveCov.leave.startDate)
              )}–${escapeHtml(formatShortDateEs(leaveCov.leave.endDate))}), falta asignar reemplazante">🏥 Licencia (${escapeHtml(
                leaveCov.shortDate
              )})</div>`
          : '';

        const swapInvalidHint =
          swapPreview && !swapPreview.valid && swapPreview.reason
            ? `<div class="swap-invalid-tag">${escapeHtml(swapPreview.reason)}</div>`
            : '';

        td.innerHTML = `
          <div class="assigned-block ${leaveCov ? 'has-active-leave' : ''}" draggable="true" title="Toca para cambiar Ramo/Profesor o arrastra para intercambiar" style="border-left-color:${color}; background:${bg}">
            <button type="button" class="block-remove-btn no-print" title="Quitar bloque">✕</button>
            <div class="block-subject">${escapeHtml(currentAssignment.subject)}</div>
            <div class="block-teacher">👨‍🏫 ${assignedTeacher ? `${escapeHtml(assignedTeacher.name)} (${escapeHtml(initials)})` : ''}</div>
            ${coTeacherBadge}
            ${leaveBadgeHtml}
            ${roomBadge}
            ${conflictHint}
            ${swapInvalidHint}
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
          if (removeSlotAssignment(ui.activeCourseId, day.index, period.id)) {
            renderAll();
            showToast('Bloque quitado del horario.', 'info', { undoable: true });
          }
        });
      } else if (swapPreview && !swapPreview.valid) {
        td.innerHTML = `<div class="conflict-warning-chip"><strong>${escapeHtml(swapPreview.reason || '⛔ No disponible')}</strong></div>`;
      } else if (swapPreview && swapPreview.valid) {
        td.innerHTML = `<div class="empty-slot-placeholder swap-valid-label">✓ Mover aquí</div>`;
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
        if (selectedReq) {
          td.classList.add('slot-paint-valid');
          td.innerHTML = `<div class="empty-slot-placeholder paint-valid-label">+ ${escapeHtml(selectedReq.shortCode || 'Asignar')}</div>`;
        } else {
          td.innerHTML = `<div class="empty-slot-placeholder">+ Asignar</div>`;
        }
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
      showToast('Bloque vaciado.', 'info', { undoable: true });
    }
    return;
  }

  if (ui.selectedPaletteReqId === 'SWAP' || ui.selectedPaletteReqId === 'SWAP_90') {
    const period = state.periods.find((p) => p.id === periodId);
    if (isPeriodDisabledOnDay(period, dayIndex)) {
      showToast('Este bloque no está habilitado para clases.', 'warn');
      return;
    }

    const isSwap90Mode = ui.selectedPaletteReqId === 'SWAP_90';
    const clickedPair =
      typeof getContiguousPairForPeriod === 'function' ? getContiguousPairForPeriod(periodId, dayIndex) : null;

    if (!ui.swapSourceSlot) {
      if (isSwap90Mode) {
        if (!clickedPair) {
          showToast('Este bloque no forma parte de un tramo doble de 90 min.', 'warn');
          return;
        }
        const a0 = state.assignments[slotKey(courseId, dayIndex, clickedPair[0])];
        const a1 = state.assignments[slotKey(courseId, dayIndex, clickedPair[1])];
        if (!a0 && !a1) {
          showToast('Toca primero un tramo de 90 min que tenga una clase asignada.', 'info');
          return;
        }
        ui.swapSourceSlot = { courseId, dayIndex, periodId: clickedPair[0], periodIds: clickedPair };
        renderSchedulerTab();
        return;
      }

      const existing = state.assignments[slotKey(courseId, dayIndex, periodId)];
      if (!existing) {
        showToast('Toca primero un bloque que ya tenga una clase asignada para moverlo o intercambiarlo.', 'info');
        return;
      }
      ui.swapSourceSlot = { courseId, dayIndex, periodId };
      renderSchedulerTab();
      return;
    }

    const activePairIds =
      Array.isArray(ui.swapSourceSlot.periodIds) && ui.swapSourceSlot.periodIds.length === 2
        ? ui.swapSourceSlot.periodIds
        : null;

    // Clic sobre el mismo bloque/tramo origen -> deseleccionar
    if (
      ui.swapSourceSlot.courseId === courseId &&
      Number(ui.swapSourceSlot.dayIndex) === Number(dayIndex) &&
      (activePairIds ? activePairIds.includes(periodId) : ui.swapSourceSlot.periodId === periodId)
    ) {
      ui.swapSourceSlot = null;
      renderSchedulerTab();
      return;
    }

    // En modo SWAP (45m): si el usuario toca la 2ª casilla contigua del mismo tramo de 90 min (misma asignatura/profesor),
    // promover automáticamente la selección a los 90 min completos (2 casillas seleccionadas)
    if (
      !activePairIds &&
      ui.swapSourceSlot.courseId === courseId &&
      Number(ui.swapSourceSlot.dayIndex) === Number(dayIndex) &&
      clickedPair &&
      clickedPair.includes(ui.swapSourceSlot.periodId) &&
      clickedPair.includes(periodId)
    ) {
      const aFirst = state.assignments[slotKey(courseId, dayIndex, ui.swapSourceSlot.periodId)];
      const aSecond = state.assignments[slotKey(courseId, dayIndex, periodId)];
      const sameClass =
        aFirst &&
        aSecond &&
        aFirst.reqId === aSecond.reqId &&
        aFirst.teacherId === aSecond.teacherId &&
        (aFirst.coTeacherId || null) === (aSecond.coTeacherId || null);
      if (sameClass) {
        ui.swapSourceSlot = { courseId, dayIndex, periodId: clickedPair[0], periodIds: clickedPair };
        showToast('⏱️ 90 min seleccionados (2 bloques). Ahora toca el tramo de 90 min de destino en verde.', 'info');
        renderSchedulerTab();
        return;
      }
    }

    if (activePairIds) {
      if (!clickedPair) {
        showToast('Selecciona un tramo válido de 90 min (2 bloques contiguos) como destino.', 'warn');
        return;
      }
      const ok = swapOrMovePairInCourse(courseId, ui.swapSourceSlot.dayIndex, activePairIds, dayIndex, clickedPair);
      if (ok) {
        ui.swapSourceSlot = null;
        renderAll();
      }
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
    const activeReqId = ui.selectedPaletteReqId;
    const ok = assignRequirementToSlot(
      courseId,
      dayIndex,
      periodId,
      activeReqId,
      false,
      ui.selectedPaletteTeacherId || null,
      ui.selectedPaletteCoMode === 'SOLO' ? null : undefined
    );
    if (ok) {
      const reqObj = state.requirements.find((r) => r.id === activeReqId);
      if (reqObj && getAssignedHoursForRequirement(reqObj.id) >= Number(reqObj.hoursPerWeek || 0)) {
        ui.selectedPaletteReqId = null;
        ui.selectedPaletteTeacherId = null;
        showToast(`✅ ${reqObj.subject} completó sus ${reqObj.hoursPerWeek}h en este curso.`, 'success');
      }
      renderAll();
    }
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

  const currentSlotKey = slotKey(courseId, dayIndex, periodId);
  const maxLimit = getTeacherClassHoursLimit();
  const warnThreshold = typeof TEACHER_HOURS_WARNING_THRESHOLD === 'number' ? TEACHER_HOURS_WARNING_THRESHOLD : 35;

  // Ordenar: primero los libres con horas faltantes, luego libres completos, luego ocupados/no disponibles/en límite 38h
  const sortedTeachers = [...state.teachers]
    .map((t) => {
      const conflict = findTeacherConflict(t.id, dayIndex, periodId, courseId);
      const unavail = isTeacherUnavailable(t.id, dayIndex, periodId);
      const assignedExcl = getAssignedHoursForTeacher(t.id, currentSlotKey);
      const atLimit = !t.isMultiCourseWorkshop && assignedExcl >= maxLimit;
      const nearLimit = !t.isMultiCourseWorkshop && !atLimit && assignedExcl >= warnThreshold;
      const summary = getTeacherWeeklyTargetSummary(t);
      const rank = conflict || unavail || atLimit ? 2 : summary.missing > 0 ? 0 : 1;
      return { t, conflict, unavail, atLimit, nearLimit, assignedExcl, summary, rank };
    })
    .sort((a, b) => a.rank - b.rank || b.summary.missing - a.summary.missing || a.t.name.localeCompare(b.t.name));

  sortedTeachers.forEach(({ t, conflict, unavail, atLimit, nearLimit, assignedExcl, summary }) => {
    const opt = document.createElement('option');
    opt.value = t.id;

    if (conflict) {
      const otherC = state.courses.find((c) => c.id === conflict.courseId);
      opt.textContent = `⛔ [${t.initials}] ${t.name} — Topón en ${otherC ? otherC.short || otherC.name : 'otro curso'} (${summary.assigned}h)`;
      opt.disabled = true;
    } else if (unavail) {
      opt.textContent = `🔒 [${t.initials}] ${t.name} — No disponible (${summary.assigned}h)`;
      opt.disabled = true;
    } else if (atLimit) {
      opt.textContent = `🚫 [${t.initials}] ${t.name} — Límite máximo (${assignedExcl}/${maxLimit}h)`;
      opt.disabled = true;
    } else {
      const hoursNote = nearLimit
        ? `⚠️ Cerca del límite (${summary.assigned}/${maxLimit}h · quedan ${maxLimit - summary.assigned}h)`
        : summary.missing > 0
        ? `Faltan ${summary.missing}h (${summary.assigned}/${summary.target}h)`
        : summary.target > 0
        ? `Completo (${summary.assigned}/${summary.target}h)`
        : `Lleva ${summary.assigned}/${maxLimit}h`;
      opt.textContent = `${nearLimit ? '⚠️' : '✅'} [${t.initials}] ${t.name} — Libre · ${hoursNote}`;
      if (!hasSelectedOption && (t.id === preferredTeacherId || !preferredTeacherId)) {
        opt.selected = true;
        hasSelectedOption = true;
      }
    }

    teacherSel.appendChild(opt);
  });

  if (!hasSelectedOption) {
    const firstEnabled = [...teacherSel.options].find((o) => !o.disabled);
    if (firstEnabled) {
      firstEnabled.selected = true;
      hasSelectedOption = true;
    } else {
      const placeholderOpt = document.createElement('option');
      placeholderOpt.value = '';
      placeholderOpt.textContent = '— Sin docentes disponibles en este bloque —';
      placeholderOpt.disabled = true;
      placeholderOpt.selected = true;
      teacherSel.prepend(placeholderOpt);
      teacherSel.value = '';
    }
  }

  const preferredCoId =
    currentAssign && (!req || currentAssign.reqId === req.id)
      ? currentAssign.coTeacherId || ''
      : req && req.coTeacherId
      ? req.coTeacherId
      : '';
  populateDirectModalCoTeachers(hasSelectedOption ? teacherSel.value || '' : '', preferredCoId);
  updateDirectModalDoubleBlockUI();
  if (typeof refreshAllRichSelects === 'function') refreshAllRichSelects();
}

function populateDirectModalCoTeachers(overrideMainId = null, preferredCoId = null) {
  if (!ui.modalTargetSlot) return;
  const { courseId, dayIndex, periodId } = ui.modalTargetSlot;
  const teacherSel = document.getElementById('modalDirectTeacherSelect');
  const coTeacherSel = document.getElementById('modalDirectCoTeacherSelect');
  if (!coTeacherSel) return;

  const chosenMainId = overrideMainId !== null ? overrideMainId : teacherSel ? teacherSel.value || '' : '';
  const targetCoId = preferredCoId !== null ? preferredCoId : coTeacherSel.value || '';
  const currentSlotKey = slotKey(courseId, dayIndex, periodId);
  const maxLimit = getTeacherClassHoursLimit();
  const warnThreshold = typeof TEACHER_HOURS_WARNING_THRESHOLD === 'number' ? TEACHER_HOURS_WARNING_THRESHOLD : 35;

  coTeacherSel.innerHTML = `<option value="">— Sin apoyo SEP en sala —</option>`;
  state.teachers
    .filter((t) => !t.isMultiCourseWorkshop && t.id !== chosenMainId)
    .forEach((t) => {
      const conflict = findTeacherConflict(t.id, dayIndex, periodId, courseId);
      const unavail = isTeacherUnavailable(t.id, dayIndex, periodId);
      const assignedExcl = getAssignedHoursForTeacher(t.id, currentSlotKey);
      const totalHrs = getAssignedHoursForTeacher(t.id);
      const atLimit = assignedExcl >= maxLimit;
      const nearLimit = !atLimit && assignedExcl >= warnThreshold;
      const opt = document.createElement('option');
      opt.value = t.id;
      if (conflict) {
        const otherC = state.courses.find((c) => c.id === conflict.courseId);
        opt.textContent = `⛔ [${t.initials}] ${t.name} — Topón en ${otherC ? otherC.short || otherC.name : 'otro curso'}`;
        opt.disabled = true;
      } else if (unavail) {
        opt.textContent = `🔒 [${t.initials}] ${t.name} — No disponible`;
        opt.disabled = true;
      } else if (atLimit) {
        opt.textContent = `🚫 [${t.initials}] ${t.name} — Límite máximo (${assignedExcl}/${maxLimit}h)`;
        opt.disabled = true;
      } else {
        opt.textContent = nearLimit
          ? `⚠️ [${t.initials}] ${t.name} (${totalHrs}/${maxLimit}h · cerca del límite)`
          : `🤝 [${t.initials}] ${t.name} (${totalHrs}/${maxLimit}h)`;
        if (t.id === targetCoId) opt.selected = true;
      }
      coTeacherSel.appendChild(opt);
    });

  if (typeof updateRichSelectTrigger === 'function') updateRichSelectTrigger(coTeacherSel);
}

function openQuickAssignModal(courseId, dayIndex, periodId) {
  const period = state.periods.find((p) => p.id === periodId);
  if (isPeriodDisabledOnDay(period, dayIndex)) return;

  ui.modalTargetSlot = { courseId, dayIndex, periodId };
  const modal = document.getElementById('cellAssignModal');
  const dblChk = document.getElementById('modalDirectDoubleBlock');
  if (dblChk) dblChk.checked = false;
  const course = state.courses.find((c) => c.id === courseId);
  const dayName = DAYS[dayIndex]?.name || '';

  document.getElementById('modalCellTitle').textContent = `${course ? course.name : ''} — ${dayName} (${period ? period.label : ''})`;
  document.getElementById('modalCellSubtitle').textContent =
    `Elige el ramo y profesor para este bloque (máximo ${getTeacherClassHoursLimit()} horas de clases por docente y sin topones reales).`;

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

  const btnGoCourse = document.getElementById('btnModalGoToCourse');
  if (btnGoCourse) {
    const showJump = getActiveTabId() !== 'tab-calendario' && Boolean(course);
    btnGoCourse.classList.toggle('hidden', !showJump);
    if (showJump) {
      btnGoCourse.textContent = `🏫 Ir a ${course.short || course.name}`;
      btnGoCourse.onclick = () => {
        closeQuickAssignModal();
        ui.activeCourseId = course.id;
        switchTab('tab-calendario');
        renderAll();
      };
    }
  }

  const nextDoublePeriod = getNextAvailableClassPeriod(courseId, dayIndex, periodId);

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
      const maxLimit = getTeacherClassHoursLimit();
      const warnThreshold = typeof TEACHER_HOURS_WARNING_THRESHOLD === 'number' ? TEACHER_HOURS_WARNING_THRESHOLD : 35;
      const teacherAtLimit = !teacher.isMultiCourseWorkshop && totalTeacherSchoolHrs >= maxLimit;
      const teacherNearLimit = !teacher.isMultiCourseWorkshop && !teacherAtLimit && totalTeacherSchoolHrs >= warnThreshold;
      const coTeacherSchoolHrs = activeCo ? getAssignedHoursForTeacher(activeCo.id, currentKey) : 0;
      const coAtLimit = Boolean(activeCo && !activeCo.isMultiCourseWorkshop && coTeacherSchoolHrs >= maxLimit);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'modal-option-btn';

      let statusLabel = `${totalReqAssigned}/${req.hoursPerWeek}h en curso · Titular: ${totalTeacherSchoolHrs}/${maxLimit}h`;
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
      } else if (teacherAtLimit) {
        statusLabel = `🚫 Límite máximo (${totalTeacherSchoolHrs}/${maxLimit}h)`;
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
      } else if (coAtLimit) {
        statusLabel = `🚫 Co-docente (${activeCo.initials}) en límite (${coTeacherSchoolHrs}/${maxLimit}h)`;
        badgeClass = 'badge-danger';
        disabled = true;
      } else if (teacherNearLimit) {
        statusLabel = `⚠️ Cerca del límite (${totalTeacherSchoolHrs}/${maxLimit}h)`;
        badgeClass = 'badge-warn';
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

      const canQuickDouble =
        !disabled &&
        Boolean(nextDoublePeriod) &&
        !findTeacherConflict(teacher.id, dayIndex, nextDoublePeriod.id, courseId) &&
        !isTeacherUnavailable(teacher.id, dayIndex, nextDoublePeriod.id) &&
        !wouldExceedTeacherClassHoursLimit(teacher.id, currentKey, 2).exceeded &&
        (!activeCo ||
          (!findTeacherConflict(activeCo.id, dayIndex, nextDoublePeriod.id, courseId) &&
            !isTeacherUnavailable(activeCo.id, dayIndex, nextDoublePeriod.id) &&
            !wouldExceedTeacherClassHoursLimit(activeCo.id, currentKey, 2).exceeded));

      if (canQuickDouble) {
        const rowWrap = document.createElement('div');
        rowWrap.className = 'modal-option-row';
        rowWrap.appendChild(btn);

        const doubleBtn = document.createElement('button');
        doubleBtn.type = 'button';
        doubleBtn.className = 'btn btn-primary btn-xs modal-option-double-btn';
        doubleBtn.title = `Asignar doble bloque de 90 min (incluye ${nextDoublePeriod.label})`;
        doubleBtn.textContent = '⚡ 90m';
        doubleBtn.addEventListener('click', () => {
          const ok1 = assignRequirementToSlot(courseId, dayIndex, periodId, req.id, false, teacher.id, activeCo ? activeCo.id : null);
          if (ok1) {
            const ok2 = assignRequirementToSlot(
              courseId,
              dayIndex,
              nextDoublePeriod.id,
              req.id,
              false,
              teacher.id,
              activeCo ? activeCo.id : null
            );
            if (ok2) {
              showToast(`⚡ Doble bloque de 90 min asignado (${req.shortCode || req.subject}).`, 'success');
            }
            closeQuickAssignModal();
            renderAll();
          }
        });
        rowWrap.appendChild(doubleBtn);
        listEl.appendChild(rowWrap);
      } else {
        listEl.appendChild(btn);
      }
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
        const isGenWorkshop = uiCheckGeneralWorkshop(a, teacher);
        const coTeacher =
          !isGenWorkshop && a.coTeacherId ? state.teachers.find((t) => t.id === a.coTeacherId) : null;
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

        const pLeaveCov =
          typeof getActiveLeaveCoverageForSlot === 'function'
            ? getActiveLeaveCoverageForSlot(a.teacherId, dayIndex, period.id, course.id)
            : null;
        const pLeaveHtml = pLeaveCov
          ? pLeaveCov.substitute
            ? `<div class="block-leave-badge covered" style="margin-top:3px;">🏥 Reemp: ${escapeHtml(
                pLeaveCov.substitute.type === 'external'
                  ? pLeaveCov.substitute.name
                  : pLeaveCov.substitute.initials || pLeaveCov.substitute.name
              )}</div>`
            : `<div class="block-leave-badge pending" style="margin-top:3px;">🏥 Licencia</div>`
          : '';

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
              ${pLeaveHtml}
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
      const isGenWorkshop = a ? uiCheckGeneralWorkshop(a, teacher) : false;
      const coTeacher =
        a && !isGenWorkshop && a.coTeacherId ? state.teachers.find((t) => t.id === a.coTeacherId) : null;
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
    body += `<td><strong>${countAssigned}/${columns.length}</strong></td></tr>`;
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
  if (select) select.innerHTML = '';

  state.teachers.forEach((t) => {
    if (!select) return;
    const hrs = getAssignedHoursForTeacher(t.id);
    const opt = document.createElement('option');
    opt.value = t.id;
    opt.textContent = `[${t.initials}] ${t.name} (${hrs}h en horario) — ${t.specialty}`;
    if (t.id === ui.activeViewTeacherId) opt.selected = true;
    select.appendChild(opt);
  });

  const teacher = state.teachers.find((t) => t.id === ui.activeViewTeacherId);
  if (!teacher) {
    if (select && state.teachers.length === 0) {
      select.innerHTML = '<option value="">Sin docentes registrados</option>';
    }
    const statsEl = document.getElementById('teacherViewStats');
    if (statsEl) statsEl.innerHTML = '';
    const leaveBannerEl = document.getElementById('teacherActiveLeaveBanner');
    if (leaveBannerEl) {
      leaveBannerEl.innerHTML = '';
      leaveBannerEl.classList.add('hidden');
    }
    const coursesBarEl = document.getElementById('teacherCoursesSummaryBar');
    if (coursesBarEl) {
      coursesBarEl.innerHTML = '<span style="font-size:0.8rem; color:#64748b;">No hay docentes registrados en este año escolar.</span>';
    }
    const availBannerEl = document.getElementById('availabilityModeBanner');
    if (availBannerEl) availBannerEl.classList.add('hidden');
    const headerRow = document.getElementById('teacherScheduleHeader');
    if (headerRow) headerRow.innerHTML = '';
    const tbody = document.getElementById('teacherScheduleBody');
    if (tbody) tbody.innerHTML = '';
    if (typeof refreshAllRichSelects === 'function') refreshAllRichSelects();
    return;
  }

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

  const maxLimit = getTeacherClassHoursLimit();
  const warnThreshold = typeof TEACHER_HOURS_WARNING_THRESHOLD === 'number' ? TEACHER_HOURS_WARNING_THRESHOLD : 35;
  const isAtMaxLimit = !teacher.isMultiCourseWorkshop && assignedInCourses >= maxLimit;
  const isNearMaxLimit = !teacher.isMultiCourseWorkshop && !isAtMaxLimit && assignedInCourses >= warnThreshold;
  const hoursPillClass = isAtMaxLimit ? 'stat-pill-danger' : isNearMaxLimit ? 'stat-pill-warn' : 'stat-pill-ok';
  const hoursPillIcon = isAtMaxLimit ? '🚫' : isNearMaxLimit ? '⚠️' : '🗓️';
  const hoursPillNote = isAtMaxLimit
    ? ' · Límite máximo'
    : isNearMaxLimit
    ? ` · Quedan ${maxLimit - assignedInCourses}h`
    : '';

  document.getElementById('teacherViewStats').innerHTML = `
    <span class="stat-pill">🏷️ Sigla: <strong>${escapeHtml(teacher.initials)}</strong></span>
    <span class="stat-pill ${hoursPillClass}" title="Máximo permitido: ${maxLimit} horas pedagógicas de clases en la semana">${hoursPillIcon} En Horario: <strong>${assignedInCourses}/${maxLimit} hrs pedag. (${assignedChrono.toFixed(1)}h cron.)${hoursPillNote}</strong></span>
    ${otherLectivas > 0 ? `<span class="stat-pill">📚 Kº/CRA: <strong>+${otherLectivas} hrs</strong></span>` : ''}
    ${sepHrs > 0 ? `<span class="stat-pill">🎯 SEP: <strong>+${sepHrs} hrs</strong></span>` : ''}
    <span class="stat-pill" title="Horas No Lectivas Cronológicas disponibles según contrato">📋 No Lectivas: <strong>${nonTeachingChrono.toFixed(1)}h cron.</strong></span>
    <span class="stat-pill">⏱️ Contrato: <strong>${contractChrono}h cron.</strong></span>
    <span class="stat-pill ${gapInfo.totalGaps > 0 ? 'stat-pill-warn' : 'stat-pill-ok'}" title="Bloques libres intermedios entre la primera y última clase de un mismo día">🪟 Ventanas: <strong>${gapInfo.totalGaps}</strong></span>
  `;

  // Banner de licencia activa/programada para este docente en Horario por Profesor
  const teacherLeaveBanner = document.getElementById('teacherActiveLeaveBanner');
  if (teacherLeaveBanner) {
    const teacherLeaves =
      typeof getActiveOrUpcomingLeaves === 'function'
        ? getActiveOrUpcomingLeaves().filter((lv) => lv.teacherId === teacher.id)
        : [];
    if (teacherLeaves.length > 0) {
      const lv = teacherLeaves[0];
      const todayStr = getTodayLocalDateStr();
      const isNow = lv.startDate <= todayStr && lv.endDate >= todayStr;
      const daysWord = lv.daysCount === 1 ? '1 día' : `${lv.daysCount} días`;
      teacherLeaveBanner.innerHTML = `
        <div>
          🏥 <strong>${isNow ? 'Licencia activa' : 'Licencia programada'}:</strong> del
          <strong>${escapeHtml(formatShortDateEs(lv.startDate))}</strong> al
          <strong>${escapeHtml(formatShortDateEs(lv.endDate))}</strong> (${daysWord}).
          El horario anual base permanece intacto.
        </div>
        <div style="display:flex; gap:0.4rem; flex-wrap:wrap;">
          <button type="button" class="btn btn-outline btn-xs js-manage-t-leave" data-lvid="${lv.id}">✏️ Gestionar reemplazo</button>
          <button type="button" class="btn btn-danger-outline btn-xs js-end-t-leave" data-lvid="${lv.id}">✕ Finalizar</button>
        </div>
      `;
      teacherLeaveBanner.classList.remove('hidden');
      teacherLeaveBanner.querySelector('.js-manage-t-leave')?.addEventListener('click', () => {
        openFreeTeachersModal({ editLeaveId: lv.id });
      });
      teacherLeaveBanner.querySelector('.js-end-t-leave')?.addEventListener('click', () => {
        deleteLeaveById(lv.id);
      });
    } else {
      teacherLeaveBanner.innerHTML = '';
      teacherLeaveBanner.classList.add('hidden');
    }
  }

  // Barra interactiva con desglose actual del profesor + Asignador Rápido a cualquier Curso/Ramo
  const coursesBar = document.getElementById('teacherCoursesSummaryBar');
  if (coursesBar) {
    const breakdown = getTeacherCourseSubjectBreakdown(teacher.id);
    const chipsHtml =
      breakdown.length > 0
        ? breakdown
            .map((item) => {
              const isSel = item.reqId && ui.selectedTeacherViewReqId === item.reqId;
              const wsMeta = uiGetBreakdownWorkshopMeta(item, teacher.id);
              const chipCourseLabel = wsMeta.isGenWorkshop ? wsMeta.cycleShort : item.courseShort;
              const chipTitle = wsMeta.isGenWorkshop
                ? `Haz clic para seguir ubicando bloques de ${escapeHtml(item.subject)} (${escapeHtml(wsMeta.cycleLabel)})`
                : `Haz clic para seguir ubicando bloques de ${escapeHtml(item.subject)} en ${escapeHtml(item.courseName)}`;
              return `
                <button type="button"
                        class="teacher-req-chip ${isSel ? 'selected' : ''} ${item.assignedHours > 0 ? 'done' : 'pending'}"
                        data-req-id="${escapeHtml(item.reqId)}"
                        title="${chipTitle}">
                  <strong>${escapeHtml(chipCourseLabel)}</strong> · ${escapeHtml(item.shortCode)}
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
        const firstTitular = state.teachers.find((x) => x.id === firstSlot.teacherId);
        const isGenWorkshop = uiCheckGeneralWorkshop(firstSlot, firstTitular);
        const isCoTeacherRole = firstSlot.coTeacherId === teacher.id && firstSlot.teacherId !== teacher.id;
        const isCoGenWorkshop = isGenWorkshop && isCoTeacherRole;
        const cycleLabel = isCoGenWorkshop ? uiResolveWorkshopCycleLabel(firstSlot.courseId) : '';
        const partnerTeacher = isCoTeacherRole
          ? firstTitular
          : firstSlot.coTeacherId
          ? state.teachers.find((x) => x.id === firstSlot.coTeacherId)
          : null;
        const partnerNote = isCoGenWorkshop
          ? ''
          : partnerTeacher
          ? isCoTeacherRole
            ? `<div class="block-coteacher">🤝 Apoyo SEP con ${escapeHtml(partnerTeacher.initials)}</div>`
            : `<div class="block-coteacher">🤝 + ${escapeHtml(partnerTeacher.initials)} (SEP)</div>`
          : '';
        const tLeaveCov =
          firstSlot && typeof getActiveLeaveCoverageForSlot === 'function'
            ? getActiveLeaveCoverageForSlot(teacher.id, day.index, period.id, firstSlot.courseId)
            : null;
        const tLeaveBadge = tLeaveCov
          ? tLeaveCov.substitute
            ? `<div class="block-leave-badge covered">🏥 Reemp: ${escapeHtml(
                tLeaveCov.substitute.type === 'external'
                  ? tLeaveCov.substitute.name
                  : tLeaveCov.substitute.initials || tLeaveCov.substitute.name
              )} (${escapeHtml(tLeaveCov.shortDate)})</div>`
            : `<div class="block-leave-badge pending">🏥 Licencia (${escapeHtml(tLeaveCov.shortDate)})</div>`
          : '';
        const courseOrCycleLine = isCoGenWorkshop
          ? `<div class="block-teacher">🎯 <strong>${escapeHtml(cycleLabel)}</strong></div>`
          : `<div class="block-teacher">🏫 Curso: <strong>${escapeHtml(coursesNames)}</strong></div>`;
        td.innerHTML = `
          <div class="assigned-block ${tLeaveCov ? 'has-active-leave' : ''}" style="border-left-color:${teacher.color}; background:${bg};" title="Haz clic para editar este bloque o ir a ${escapeHtml(coursesNames)}">
            ${
              slots.length === 1
                ? `<button type="button" class="block-remove-btn no-print" title="${
                    isCoTeacherRole
                      ? `Quitar co-docencia de ${escapeHtml(teacher.name)} en ${escapeHtml(coursesNames)}`
                      : `Quitar este bloque de ${escapeHtml(coursesNames)}`
                  }">✕</button>`
                : ''
            }
            <div class="block-subject">${escapeHtml(firstSubj)}</div>
            ${courseOrCycleLine}
            ${partnerNote}
            ${tLeaveBadge}
          </div>
        `;

        const rmBtn = td.querySelector('.block-remove-btn');
        if (rmBtn && firstSlot) {
          rmBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (isCoTeacherRole) {
              pushUndoSnapshot();
              const k = slotKey(firstSlot.courseId, day.index, period.id);
              if (state.assignments[k]) {
                state.assignments[k].coTeacherId = null;
                syncRequirementsFromAssignments(firstSlot.courseId);
                saveState();
                renderAll();
                showToast(`Co-docencia de ${teacher.initials} retirada del bloque.`, 'info', { undoable: true });
              }
            } else if (removeSlotAssignment(firstSlot.courseId, day.index, period.id)) {
              renderAll();
              showToast('Bloque quitado del horario.', 'info', { undoable: true });
            }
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
          const limitCheck = wouldExceedTeacherClassHoursLimit(teacher.id, null, 1);
          if (limitCheck.exceeded) {
            showToast(
              `🚫 Límite máximo de ${limitCheck.limit} horas alcanzado: ${teacher.name} (${teacher.initials}) ya tiene ${limitCheck.current}/${limitCheck.limit} horas de clases. No se pueden agregar más bloques.`,
              'error'
            );
            return;
          }
          openTeacherSlotAssignModal(teacher.id, day.index, period.id);
          return;
        }

        // Si hace clic en un bloque ya asignado, abrir el editor contextual del bloque (sin sacar al usuario de esta vista)
        if (slots.length > 0) {
          openQuickAssignModal(slots[0].courseId, day.index, period.id);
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
  subjSel.onchange = () => {
    updateNotice();
    updateTeacherSlotDoubleBlockUI();
  };
  updateNotice();
  updateTeacherSlotDoubleBlockUI();
  if (typeof refreshAllRichSelects === 'function') refreshAllRichSelects();
}

function updateTeacherSlotDoubleBlockUI() {
  const row = document.getElementById('teacherSlotDoubleBlockRow');
  const chk = document.getElementById('teacherSlotDoubleBlock');
  const lbl = document.getElementById('teacherSlotDoubleBlockLabel');
  if (!row || !chk || !lbl || !ui.teacherViewModalSlot) return;

  const { teacherId, dayIndex, periodId } = ui.teacherViewModalSlot;
  const courseId = document.getElementById('teacherSlotCourseSelect')?.value || '';
  const subjVal = document.getElementById('teacherSlotSubjectSelect')?.value || '';
  if (!courseId || !teacherId) {
    row.classList.add('hidden');
    chk.checked = false;
    return;
  }

  const existingCur = state.assignments[slotKey(courseId, dayIndex, periodId)];
  const isCoJoinCurrent = Boolean(
    existingCur &&
      existingCur.teacherId !== teacherId &&
      existingCur.reqId &&
      existingCur.reqId === subjVal &&
      (canCourseSubjectHaveCoTeacher34(courseId, existingCur.subject, existingCur.shortCode) || existingCur.shortCode === 'EF')
  );

  let nextPeriod = null;
  if (isCoJoinCurrent) {
    const rawIdx = state.periods.findIndex((p) => p.id === periodId);
    const cand = rawIdx !== -1 && rawIdx + 1 < state.periods.length ? state.periods[rawIdx + 1] : null;
    if (cand && cand.type !== 'break' && !isPeriodDisabledOnDay(cand, dayIndex)) {
      const nextAssign = state.assignments[slotKey(courseId, dayIndex, cand.id)];
      if (
        nextAssign &&
        nextAssign.teacherId !== teacherId &&
        nextAssign.reqId === existingCur.reqId &&
        (canCourseSubjectHaveCoTeacher34(courseId, nextAssign.subject, nextAssign.shortCode) || nextAssign.shortCode === 'EF')
      ) {
        nextPeriod = cand;
      }
    }
  } else {
    nextPeriod = getNextAvailableClassPeriod(courseId, dayIndex, periodId);
  }

  if (!nextPeriod) {
    row.classList.add('hidden');
    chk.checked = false;
    return;
  }

  const teacherBusyNext =
    findTeacherConflict(teacherId, dayIndex, nextPeriod.id, courseId) ||
    isTeacherUnavailable(teacherId, dayIndex, nextPeriod.id) ||
    wouldExceedTeacherClassHoursLimit(teacherId, null, 2).exceeded;

  if (teacherBusyNext) {
    row.classList.add('hidden');
    chk.checked = false;
    return;
  }

  lbl.textContent = isCoJoinCurrent
    ? `🤝 Sumar co-docencia también en el bloque siguiente (${nextPeriod.label}: ${nextPeriod.start}-${nextPeriod.end} · 90 min)`
    : `⚡ Asignar también en el bloque siguiente (${nextPeriod.label}: ${nextPeriod.start}-${nextPeriod.end} · 90 min)`;
  row.classList.remove('hidden');
}

function openTeacherSlotAssignModal(teacherId, dayIndex, periodId) {
  const teacher = state.teachers.find((t) => t.id === teacherId);
  const period = state.periods.find((p) => p.id === periodId);
  const modal = document.getElementById('teacherSlotAssignModal');
  const courseSel = document.getElementById('teacherSlotCourseSelect');
  if (!teacher || !period || !modal || !courseSel) return;

  ui.teacherViewModalSlot = { teacherId, dayIndex, periodId };
  const dblChk = document.getElementById('teacherSlotDoubleBlock');
  if (dblChk) dblChk.checked = false;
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
function getSubjectTagColors(shortCode = '', subject = '') {
  const code = String(shortCode || '').trim().toUpperCase();
  const norm = normalizeTextForMatch(subject || code);

  if (code === 'LENG' || norm.includes('lenguaje')) {
    return { bg: '#dbeafe', border: '#93c5fd', text: '#1e40af', badgeBg: '#2563eb' };
  }
  if (code === 'MAT' || norm.includes('matemat')) {
    return { bg: '#ede9fe', border: '#c4b5fd', text: '#5b21b6', badgeBg: '#7c3aed' };
  }
  if (code === 'HIST' || norm.includes('historia')) {
    return { bg: '#fef3c7', border: '#fcd34d', text: '#92400e', badgeBg: '#d97706' };
  }
  if (code === 'CSN' || code === 'CIEN' || norm.includes('ciencia') || norm.includes('natural')) {
    return { bg: '#dcfce7', border: '#86efac', text: '#166534', badgeBg: '#16a34a' };
  }
  if (code === 'ING' || norm.includes('ingles')) {
    return { bg: '#cffafe', border: '#67e8f9', text: '#155e75', badgeBg: '#0891b2' };
  }
  if (code === 'EF' || norm.includes('fisica')) {
    return { bg: '#ffedd5', border: '#fdba74', text: '#9a3412', badgeBg: '#ea580c' };
  }
  if (code === 'ART' || norm.includes('arte')) {
    return { bg: '#fce7f3', border: '#f9a8d4', text: '#9d174d', badgeBg: '#db2777' };
  }
  if (code === 'MUS' || norm.includes('musica')) {
    return { bg: '#fae8ff', border: '#f0abfc', text: '#86198f', badgeBg: '#c026d3' };
  }
  if (code === 'TEC' || norm.includes('tecnolog')) {
    return { bg: '#e0e7ff', border: '#a5b4fc', text: '#3730a3', badgeBg: '#4f46e5' };
  }
  if (code === 'REL' || norm.includes('religion')) {
    return { bg: '#ccfbf1', border: '#5eead4', text: '#115e59', badgeBg: '#0d9488' };
  }
  if (code === 'OR' || code === 'ORI' || norm.includes('orientacion')) {
    return { bg: '#ecfccb', border: '#bef264', text: '#3f6212', badgeBg: '#65a30d' };
  }
  if (code === 'T' || code === 'TE' || code === 'TR' || norm.includes('taller')) {
    return { bg: '#fef9c3', border: '#fde047', text: '#854d0e', badgeBg: '#ca8a04' };
  }
  return { bg: '#f1f5f9', border: '#cbd5e1', text: '#334155', badgeBg: '#475569' };
}

function renderTeachersManagementTab() {
  const tbody = document.getElementById('teachersTableBody');
  const query = (document.getElementById('searchTeacherInput')?.value || '').trim().toLowerCase();
  tbody.innerHTML = '';

  // Precalcular resúmenes una sola vez en O(T) para KPIs, filtro, ordenamiento y tabla
  const summaryByTeacherId = new Map();
  const pctByTeacherId = new Map();
  state.teachers.forEach((t) => {
    const summary = getTeacherWeeklyTargetSummary(t);
    summaryByTeacherId.set(t.id, summary);
    const otherL = Number(t.otherLectivasHours || 0);
    const sepH = Number(t.sepHours || 0);
    const aulaChrono = ((summary.assigned + otherL + sepH) * 45) / 60;
    const contract = Number(t.contractChrono || 38);
    pctByTeacherId.set(t.id, contract > 0 ? Math.round((aulaChrono / contract) * 100) : 0);
  });

  const regularTeachers = state.teachers.filter((t) => !t.isMultiCourseWorkshop);
  let ok65Count = 0;
  let over65Count = 0;
  let teachersWithHours = 0;
  let teachersMissingCount = 0;
  let totalMissingBlocksAll = 0;
  let totalGapsAll = 0;

  regularTeachers.forEach((t) => {
    const summary = summaryByTeacherId.get(t.id);
    if (summary.assigned > 0) teachersWithHours++;
    if (summary.missing > 0) {
      teachersMissingCount++;
      totalMissingBlocksAll += summary.missing;
    }
    const pct = pctByTeacherId.get(t.id) || 0;
    if (pct > 66) over65Count++;
    else ok65Count++;
    totalGapsAll += calculateTeacherGaps(t.id).totalGaps;
  });

  // Dashboard resumen simple y accionable para directivos
  const kpiWrap = document.getElementById('workloadSummaryKpis');
  if (kpiWrap) {
    kpiWrap.innerHTML = `
      <div class="workload-kpi-card">
        <div class="workload-kpi-label">👨‍🏫 Profesores</div>
        <div class="workload-kpi-value">${regularTeachers.length}</div>
        <div class="workload-kpi-sub">${teachersWithHours} con clases en el horario</div>
      </div>
      <div class="workload-kpi-card ${teachersMissingCount > 0 ? 'kpi-warn' : 'kpi-ok'}" id="kpiMissingHoursCard" style="cursor:pointer;" title="Haz clic para ver solo los docentes con horas faltantes">
        <div class="workload-kpi-label">⏳ Con Horas por Asignar</div>
        <div class="workload-kpi-value">${teachersMissingCount} docente${teachersMissingCount === 1 ? '' : 's'}</div>
        <div class="workload-kpi-sub">${
          teachersMissingCount > 0
            ? `Faltan ${totalMissingBlocksAll} bloques por ubicar`
            : '✅ Todos completaron sus horas'
        }</div>
      </div>
      <div class="workload-kpi-card ${over65Count > 0 ? 'kpi-danger' : 'kpi-ok'}">
        <div class="workload-kpi-label">⚖️ Límite Legal 65% Aula</div>
        <div class="workload-kpi-value">${ok65Count} / ${regularTeachers.length}</div>
        <div class="workload-kpi-sub">${over65Count > 0 ? `🔴 ${over65Count} excede el 65%` : '✅ Todos dentro del límite'}</div>
      </div>
      <div class="workload-kpi-card ${totalGapsAll > 0 ? 'kpi-warn' : 'kpi-ok'}">
        <div class="workload-kpi-label">🪟 Ventanas en la Semana</div>
        <div class="workload-kpi-value">${totalGapsAll}</div>
        <div class="workload-kpi-sub">Horas libres entre clases</div>
      </div>
    `;

    kpiWrap.querySelector('#kpiMissingHoursCard')?.addEventListener('click', () => {
      ui.teacherWorkloadFilter = teachersMissingCount > 0 ? 'MISSING_HOURS' : 'ALL';
      renderTeachersManagementTab();
    });
  }

  const activeFilter = ui.teacherWorkloadFilter || 'ALL';
  document.querySelectorAll('#workloadFilterBar .filter-chip').forEach((chip) => {
    const f = chip.dataset.filter;
    if (f === 'MISSING_HOURS') chip.textContent = `⚠️ Con horas faltantes (${teachersMissingCount})`;
    if (f === 'ALERT_65') chip.textContent = `🔴 Sobre 65% legal (${over65Count})`;
    chip.classList.toggle('active', f === activeFilter);
  });

  const filtered = state.teachers
    .filter((t) => {
      const matchesQuery =
        !query ||
        t.name.toLowerCase().includes(query) ||
        (t.initials || '').toLowerCase().includes(query) ||
        t.specialty.toLowerCase().includes(query);
      if (!matchesQuery) return false;

      if (activeFilter === 'ALL') return true;
      const summary = summaryByTeacherId.get(t.id);
      const pct = pctByTeacherId.get(t.id) || 0;

      if (activeFilter === 'MISSING_HOURS') return !t.isMultiCourseWorkshop && summary.missing > 0;
      if (activeFilter === 'COMPLETE_HOURS') return !t.isMultiCourseWorkshop && summary.missing === 0 && summary.assigned > 0;
      if (activeFilter === 'NO_HOURS') return summary.assigned === 0;
      if (activeFilter === 'ALERT_65') return !t.isMultiCourseWorkshop && pct > 66;
      return true;
    })
    .sort((a, b) => {
      if (activeFilter === 'MISSING_HOURS') {
        const sa = summaryByTeacherId.get(a.id);
        const sb = summaryByTeacherId.get(b.id);
        return sb.missing - sa.missing || a.name.localeCompare(b.name);
      }
      return a.name.localeCompare(b.name);
    });

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="4" style="text-align:center; padding:1.5rem; color:#64748b;">No hay profesores que coincidan con el filtro seleccionado.</td></tr>`;
    return;
  }

  filtered.forEach((t) => {
    const summary = summaryByTeacherId.get(t.id);
    const scheduledCourses = summary.assigned;
    const breakdown = getTeacherCourseSubjectBreakdown(t.id).filter((b) => b.assignedHours > 0);
    const otherLectivas = Number(t.otherLectivasHours || 0);
    const sepHours = Number(t.sepHours || 0);
    const totalAulaPedag = scheduledCourses + otherLectivas + sepHours;
    const totalAulaChrono = (totalAulaPedag * 45) / 60;
    const contractChrono = Number(t.contractChrono || 38);
    const pctLectivo = contractChrono > 0 ? Math.min(100, Math.round((totalAulaChrono / contractChrono) * 100)) : 0;
    const pctNoLectivo = Math.max(0, 100 - pctLectivo);
    const exceeds65 = !t.isMultiCourseWorkshop && pctLectivo > 66;

    const courseTagsHtml = breakdown
      .map((b) => {
        const pal = getSubjectTagColors(b.shortCode, b.subject);
        return `<span class="subject-color-chip" style="background:${pal.bg}; border-color:${pal.border}; color:${pal.text};" title="${escapeHtml(
          b.courseName
        )} — ${escapeHtml(b.subject)} (${b.assignedHours} bloques)"><span class="subject-chip-course" style="background:${pal.badgeBg};">${escapeHtml(
          b.courseShort
        )}</span><span class="subject-chip-code">${escapeHtml(b.shortCode)}</span><strong class="subject-chip-hrs">${b.assignedHours}h</strong></span>`;
      })
      .join('');

    let extraInfo = [];
    if (otherLectivas > 0) extraInfo.push(`+${otherLectivas}h Kº/CRA`);
    if (sepHours > 0) extraInfo.push(`+${sepHours}h SEP`);
    if (t.pieInfo) extraInfo.push(t.pieInfo);

    let hoursStatusBadge = '';
    if (scheduledCourses === 0) {
      hoursStatusBadge = `<span class="badge-pill">⚪ Sin clases aún</span>`;
    } else if (summary.missing > 0) {
      hoursStatusBadge = `<span class="badge-pill badge-warn">⚠️ Faltan ${summary.missing} bloques</span>`;
    } else if (summary.extra > 0) {
      hoursStatusBadge = `<span class="badge-pill badge-info">+${summary.extra} bloques extra</span>`;
    } else {
      hoursStatusBadge = `<span class="badge-pill badge-ok">✅ Completo</span>`;
    }

    const hoursHeadline =
      summary.target > 0
        ? `<strong>${scheduledCourses}</strong> de <strong>${summary.target}</strong> bloques`
        : `<strong>${scheduledCourses}</strong> bloques en horario`;

    const legalStatusText = exceeds65
      ? `<span class="text-danger-bold">🔴 Excede el 65% (${pctLectivo}% aula)</span>`
      : `<span style="color:#15803d; font-weight:700;">✅ Dentro del 65% (${pctLectivo}% aula)</span>`;

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td data-label="Profesor(a)" class="mobile-card-title">
        <div class="teacher-identity-cell">
          <span class="teacher-initials-badge" style="background:${t.color}">${escapeHtml(t.initials || '')}</span>
          <div class="teacher-identity-text">
            <strong>${escapeHtml(t.name)}</strong>
            <small>${escapeHtml(t.specialty)}</small>
            ${extraInfo.length ? `<div style="margin-top:3px; display:flex; gap:4px; flex-wrap:wrap;">${extraInfo.map((x) => `<span class="mini-tag">${escapeHtml(x)}</span>`).join('')}</div>` : ''}
          </div>
        </div>
      </td>
      <td data-label="Horas en Horario">
        <div class="workload-hours-cell">
          <div style="display:flex; align-items:center; justify-content:space-between; gap:0.5rem; flex-wrap:wrap;">
            <span style="font-size:0.86rem; color:#1e293b;">${hoursHeadline}</span>
            ${hoursStatusBadge}
          </div>
          ${
            summary.target > 0
              ? `<div class="progress-bar-track" style="height:6px; margin:0.25rem 0 0.35rem 0;">
                   <div class="progress-bar-fill ${summary.missing === 0 ? 'complete' : ''}" style="width:${summary.pct}%"></div>
                 </div>`
              : ''
          }
          ${courseTagsHtml ? `<div class="mini-tags-row">${courseTagsHtml}</div>` : '<small style="color:#94a3b8;">Sin bloques asignados todavía</small>'}
        </div>
      </td>
      <td data-label="Contrato y Límite 65/35">
        <div class="ratio-bar-box" title="Contrato de ${contractChrono} horas cronológicas semanales · ${pctLectivo}% en aula / ${pctNoLectivo}% no lectivas">
          <div class="ratio-bar-labels" style="margin-bottom:4px;">
            <span style="font-weight:700; color:#1e293b;">Contrato ${contractChrono}h</span>
            <span>${legalStatusText}</span>
          </div>
          <div class="ratio-bar-track">
            <div class="ratio-bar-fill ${exceeds65 ? 'over' : ''}" style="width:${pctLectivo}%"></div>
            <div class="ratio-bar-limit" title="Límite legal 65% aula"></div>
          </div>
          <div style="font-size:0.72rem; color:#64748b; margin-top:3px;">
            Aula: ${pctLectivo}% · Planificación / No lectivas: ${pctNoLectivo}%
          </div>
        </div>
      </td>
      <td data-label="Acciones" class="no-print mobile-card-actions">
        <div style="display:flex; gap:0.35rem; flex-wrap:wrap; justify-content:flex-end;">
          <button type="button" class="btn btn-primary btn-xs btn-view-t" title="Ver o rellenar el horario semanal de este profesor">🗓️ Horario</button>
          <button type="button" class="btn btn-outline btn-xs btn-ficha-t" title="Ver Ficha Detallada 65/35 y PDF">📋 Ficha</button>
          <button type="button" class="btn btn-outline btn-xs btn-edit-t" title="Editar datos del profesor">✏️</button>
          <button type="button" class="btn btn-danger-outline btn-xs btn-del-t" title="Eliminar profesor">🗑️</button>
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
      if (typeof populateTeacherWorkShiftInputs === 'function') {
        populateTeacherWorkShiftInputs(t.workShift || null);
      }
      const tfModal = document.getElementById('teacherFormModal');
      if (tfModal) tfModal.classList.remove('hidden');
      if (typeof updateTeacherFormLiveRatioPreview === 'function') updateTeacherFormLiveRatioPreview();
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
      if (Array.isArray(state.leaves)) {
        state.leaves = state.leaves
          .filter((lv) => lv && lv.teacherId !== t.id)
          .map((lv) => {
            if (!lv.blockSubstitutes || typeof lv.blockSubstitutes !== 'object') return lv;
            const nextSubs = {};
            for (const bk of Object.keys(lv.blockSubstitutes)) {
              const entry = lv.blockSubstitutes[bk];
              if (!entry) continue;
              if (entry === t.id || (typeof entry === 'object' && entry.teacherId === t.id)) continue;
              nextSubs[bk] = entry;
            }
            return { ...lv, blockSubstitutes: nextSubs };
          });
      }
      if (ui.panoramaHighlightTeacherId === t.id) {
        ui.panoramaHighlightTeacherId = '';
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
      const wsMeta = uiGetBreakdownWorkshopMeta(item, teacher.id);
      const displayCourse = wsMeta.isGenWorkshop ? wsMeta.cycleShort : item.courseName;
      const dualTag = item.isDualTeacher ? ` <span class="palette-dual-badge">Compartido en curso (${item.coursePlanHours}h total)</span>` : '';
      const sepRoleTag =
        wsMeta.isGenWorkshop && item.isCoTeacherSep
          ? ` <span class="palette-dual-badge" style="background:#e0f2fe; color:#0369a1;">🎯 Taller ${escapeHtml(wsMeta.cycleLabel)}</span>`
          : item.isCoTeacherSep
          ? ` <span class="palette-dual-badge" style="background:#ccfbf1; color:#0f766e;">🤝 Apoyo SEP en sala</span>`
          : '';
      return `
        <tr>
          <td>${escapeHtml(item.subject)} — <strong>${escapeHtml(displayCourse)}</strong>${dualTag}${sepRoleTag}</td>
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

function syncCourseMetaSaveButtonUI(isDirty) {
  const btn = document.getElementById('btnSaveCourseMeta');
  if (!btn) return;
  btn.classList.toggle('btn-primary', Boolean(isDirty));
  btn.classList.toggle('btn-outline', !isDirty);
  btn.textContent = isDirty ? '💾 Guardar Curso *' : '💾 Guardar Curso';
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
      ui.courseMetaDraft = null;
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
      if (ui.courseMetaDraft && ui.courseMetaDraft.courseId === course.id) {
        ui.courseMetaDraft = null;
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

  if (ui.courseMetaDraft && ui.courseMetaDraft.courseId !== ui.selectedPlanCourseId) {
    ui.courseMetaDraft = null;
  }
  const activeDraft =
    selectedCourse && ui.courseMetaDraft && ui.courseMetaDraft.courseId === selectedCourse.id
      ? ui.courseMetaDraft
      : null;
  const desiredName = activeDraft ? activeDraft.name : selectedCourse ? selectedCourse.name : '';
  const desiredHeadTeacherId = activeDraft
    ? activeDraft.headTeacherId || ''
    : selectedCourse
    ? selectedCourse.headTeacherId || ''
    : '';
  const desiredAssistantName = activeDraft
    ? activeDraft.assistantName || ''
    : selectedCourse
    ? selectedCourse.assistantName || ''
    : '';

  if (editNameInput) {
    editNameInput.value = desiredName;
  }
  if (editAssistantInput) {
    editAssistantInput.value = desiredAssistantName;
  }
  if (headTeacherSel) {
    headTeacherSel.innerHTML =
      `<option value="">Sin profesor jefe asignado</option>` +
      state.teachers
        .filter((t) => !t.isMultiCourseWorkshop)
        .map(
          (t) =>
            `<option value="${t.id}" ${desiredHeadTeacherId === t.id ? 'selected' : ''}>[${escapeHtml(
              t.initials
            )}] ${escapeHtml(t.name)}</option>`
        )
        .join('');
    headTeacherSel.value = desiredHeadTeacherId;
    if (typeof updateRichSelectTrigger === 'function') updateRichSelectTrigger(headTeacherSel);
    if (typeof refreshAllRichSelects === 'function') refreshAllRichSelects();
  }
  syncCourseMetaSaveButtonUI(Boolean(activeDraft));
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
    const isGenWorkshop = uiCheckGeneralWorkshop(r, teacher1);
    const coTeacher = !isGenWorkshop && r.coTeacherId ? state.teachers.find((t) => t.id === r.coTeacherId) : null;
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

    tr.querySelector('.btn-del-req').addEventListener('click', async () => {
      const okDel = await askConfirmSwal({
        title: `¿Quitar "${r.subject}" de ${selectedCourse ? selectedCourse.name : 'este curso'}?`,
        html:
          assigned > 0
            ? `Se quitará la asignatura del plan y se liberarán sus <strong>${assigned} bloque(s)</strong> asignados en el horario.`
            : `Se quitará la asignatura <strong>${escapeHtml(r.subject)}</strong> del plan de estudio.`,
        icon: 'warning',
        confirmText: '🗑️ Sí, quitar asignatura',
        cancelText: 'Cancelar',
        danger: true
      });
      if (!okDel) return;
      pushUndoSnapshot();
      state.requirements = state.requirements.filter((x) => x.id !== r.id);
      for (const k in state.assignments) {
        if (state.assignments[k].reqId === r.id) delete state.assignments[k];
      }
      saveState();
      renderAll();
      showToast(`Asignatura "${r.subject}" eliminada del curso.`, 'info', { undoable: true });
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
      if (typeof syncRequirementsFromAssignments === 'function') {
        syncRequirementsFromAssignments();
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

function updateTeacherFormLiveRatioPreview() {
  const el = document.getElementById('teacherFormLiveRatioPreview');
  if (!el) return;
  const maxH = Math.max(0, Number(document.getElementById('teacherMaxHoursInput')?.value || 0));
  const otherH = Math.max(0, Number(document.getElementById('teacherOtherLectivasInput')?.value || 0));
  const sepH = Math.max(0, Number(document.getElementById('teacherSepHoursInput')?.value || 0));
  const contract = Math.max(1, Number(document.getElementById('teacherContractChronoInput')?.value || 38));

  const totalPedag = maxH + otherH + sepH;
  const aulaChrono = (totalPedag * 45) / 60;
  const nonTeachingChrono = Math.max(0, contract - aulaChrono);
  const pctAula = Math.round((aulaChrono / contract) * 100);
  const pctNoLect = Math.max(0, 100 - pctAula);
  const exceeds65 = pctAula > 66;

  el.className = `live-ratio-preview ${exceeds65 ? 'over' : 'ok'}`;
  el.innerHTML = `
    <div class="live-ratio-top">
      <span>⚖️ Cálculo 65/35 en vivo: <strong>${totalPedag} bloques</strong> = <strong>${aulaChrono.toFixed(1)}h cron. aula</strong></span>
      <span class="badge-pill ${exceeds65 ? 'badge-danger' : 'badge-ok'}">
        ${exceeds65 ? `🔴 ${pctAula}% aula (sobre 65%)` : `✅ ${pctAula}% aula / ${pctNoLect}% no lect.`}
      </span>
    </div>
    <div class="live-ratio-sub">
      No lectivas disponibles: <strong>${nonTeachingChrono.toFixed(1)}h cronológicas</strong> de un contrato de ${contract}h.
    </div>
  `;
}

function populateTeacherWorkShiftInputs(workShift = null) {
  for (let d = 0; d < 5; d++) {
    const startEl = document.querySelector(`.teacher-shift-time[data-shift-day="${d}"][data-shift-field="start"]`);
    const endEl = document.querySelector(`.teacher-shift-time[data-shift-day="${d}"][data-shift-field="end"]`);
    const ds = workShift && (workShift[d] || workShift[String(d)]);
    if (startEl) startEl.value = ds && ds.start ? ds.start : '';
    if (endEl) endEl.value = ds && ds.end ? ds.end : '';
  }
  updateTeacherWorkShiftSummary();
}

function readTeacherWorkShiftInputs() {
  const shift = {};
  let anyFilled = false;
  let errorMsg = '';

  for (let d = 0; d < 5; d++) {
    const startEl = document.querySelector(`.teacher-shift-time[data-shift-day="${d}"][data-shift-field="start"]`);
    const endEl = document.querySelector(`.teacher-shift-time[data-shift-day="${d}"][data-shift-field="end"]`);
    const start = (startEl ? startEl.value : '').trim();
    const end = (endEl ? endEl.value : '').trim();
    if (!start && !end) {
      shift[d] = { start: '', end: '' };
      continue;
    }
    anyFilled = true;
    const sMin = parseTimeToMinutes(start);
    const eMin = parseTimeToMinutes(end);
    const dayName = DAYS[d]?.name || `Día ${d + 1}`;
    if (sMin === null || eMin === null) {
      errorMsg = `Completa ingreso y salida válidos para el día ${dayName} (o deja ambos vacíos).`;
      break;
    }
    if (eMin > MAX_TEACHER_EXIT_MINUTES) {
      errorMsg = `La hora de salida del día ${dayName} (${end}) supera el tope máximo permitido de las 18:00.`;
      break;
    }
    if (eMin <= sMin) {
      errorMsg = `La salida del día ${dayName} debe ser posterior a la hora de ingreso.`;
      break;
    }
    shift[d] = { start, end };
  }

  return { ok: !errorMsg, error: errorMsg, workShift: anyFilled ? shift : null };
}

function updateTeacherWorkShiftSummary() {
  const summaryEl = document.getElementById('teacherShiftSummaryBar');
  const contractHrs = Number(document.getElementById('teacherContractChronoInput')?.value || 38);
  let totalMins = 0;
  let hasOver18 = false;
  let hasAny = false;

  for (let d = 0; d < 5; d++) {
    const startEl = document.querySelector(`.teacher-shift-time[data-shift-day="${d}"][data-shift-field="start"]`);
    const endEl = document.querySelector(`.teacher-shift-time[data-shift-day="${d}"][data-shift-field="end"]`);
    const totalCell = document.querySelector(`.shift-day-total[data-shift-total="${d}"]`);
    const start = (startEl ? startEl.value : '').trim();
    const end = (endEl ? endEl.value : '').trim();
    const sMin = parseTimeToMinutes(start);
    const eMin = parseTimeToMinutes(end);

    if (eMin !== null && eMin > MAX_TEACHER_EXIT_MINUTES) hasOver18 = true;
    if (sMin !== null && eMin !== null && eMin > sMin) {
      const dm = eMin - sMin;
      totalMins += dm;
      hasAny = true;
      if (totalCell) totalCell.textContent = formatMinutesToHHMM(dm);
    } else {
      if (totalCell) totalCell.textContent = start || end ? '!' : '—';
    }
  }

  if (!summaryEl) return;
  if (!hasAny) {
    summaryEl.className = 'teacher-shift-summary';
    summaryEl.textContent = 'Sin horario de marcaje configurado (saldrá en blanco en el PDF).';
    return;
  }
  const targetMins = Math.round(contractHrs * 60);
  const diffMins = totalMins - targetMins;
  if (hasOver18) {
    summaryEl.className = 'teacher-shift-summary is-error';
    summaryEl.innerHTML = `⛔ Hay un día con salida posterior a las <strong>18:00</strong> (tope máximo permitido).`;
  } else if (Math.abs(diffMins) <= 15) {
    summaryEl.className = 'teacher-shift-summary is-ok';
    summaryEl.innerHTML = `✅ Total jornada semanal: <strong>${formatMinutesToHHMM(totalMins)} hrs</strong> (cuadra con contrato de ${contractHrs}h).`;
  } else {
    summaryEl.className = 'teacher-shift-summary is-warn';
    const diffTxt = diffMins > 0 ? `+${formatMinutesToHHMM(diffMins)} sobre contrato` : `faltan ${formatMinutesToHHMM(Math.abs(diffMins))} para ${contractHrs}h`;
    summaryEl.innerHTML = `🕒 Total jornada semanal: <strong>${formatMinutesToHHMM(totalMins)} hrs</strong> (${diffTxt}).`;
  }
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
  const colorEl = document.getElementById('teacherColorInput');
  if (colorEl) colorEl.value = '#2563eb';
  populateTeacherWorkShiftInputs(null);
  const formEl = document.getElementById('teacherForm');
  if (formEl) {
    formEl.querySelectorAll('.input-invalid').forEach((el) => el.classList.remove('input-invalid'));
    formEl.querySelectorAll('.is-invalid').forEach((el) => el.classList.remove('is-invalid'));
  }
  updateTeacherFormLiveRatioPreview();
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
  const reqFormEl = document.getElementById('requirementForm');
  if (reqFormEl) {
    reqFormEl.querySelectorAll('.input-invalid').forEach((el) => el.classList.remove('input-invalid'));
    reqFormEl.querySelectorAll('.is-invalid').forEach((el) => el.classList.remove('is-invalid'));
  }
  document.getElementById('btnSaveRequirement').textContent = '+ Guardar';
  document.getElementById('btnCancelReqEdit').classList.add('hidden');
  syncSecondTeacherFieldVisibility();
  if (typeof refreshAllRichSelects === 'function') refreshAllRichSelects(reqFormEl || undefined);
}

/**
 * Carga la Nómina, Jefaturas, Asistentes (A:) y Carga Horaria Oficial 2027 en el año 2027
 * y opcionalmente autocompleta los bloques sin topones hasta el límite de la jornada (38 bloques).
 */
async function applyOfficial2027Preset(autoFillAfter = true) {
  if (typeof getInstitutionalBaseData !== 'function') return;
  const proceed = await askConfirmSwal({
    title: 'Cargar Horario Oficial 2027 (Bloques de 90 min)',
    html: autoFillAfter
      ? 'Se fijarán los Talleres en <strong>11:55–13:25 (1º a 4º)</strong> y <strong>14:10–15:40 (5º a 8º)</strong>, dejando <strong>1º a 4º en 38/38 bloques</strong> y las asignaturas distribuidas en bloques dobles de 90 min con <strong>0 topones</strong>.'
      : 'Se vaciará el tablero actual y se cargará la <strong>Nómina y Carga Oficial 2027</strong> con el calendario en blanco (0/38 bloques).',
    icon: 'question',
    confirmText: '🚀 Sí, aplicar horario oficial',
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
  ui.courseMetaDraft = null;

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
   BUSCADOR DE REEMPLAZOS, LICENCIAS POR X DÍAS Y COMPARTIR POR WHATSAPP
   -------------------------------------------------------------------------- */
function updateActiveLeavesBadges() {
  const activeCount = typeof getActiveOrUpcomingLeaves === 'function' ? getActiveOrUpcomingLeaves().length : 0;
  ['activeLeavesBadgeCourse', 'activeLeavesBadgePanorama', 'activeLeavesBadgeTeacher'].forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (activeCount > 0) {
      el.textContent = `${activeCount} lic.`;
      el.classList.remove('hidden');
    } else {
      el.textContent = '';
      el.classList.add('hidden');
    }
  });
  const tabCountEl = document.getElementById('activeLeavesTabCount');
  if (tabCountEl) tabCountEl.textContent = String(activeCount);
}

function setReplacementModalMode(mode) {
  const validModes = ['LEAVE', 'ACTIVE', 'SLOT'];
  ui.replacementMode = validModes.includes(mode) ? mode : 'LEAVE';
  const leavePanel = document.getElementById('replacementLeavePanel');
  const activePanel = document.getElementById('replacementActivePanel');
  const slotPanel = document.getElementById('replacementSlotPanel');
  const saveBtn = document.getElementById('btnSaveLeavePlan');
  const copyBtn = document.getElementById('btnCopyLeavePlanWhatsApp');
  if (leavePanel) leavePanel.classList.toggle('hidden', ui.replacementMode !== 'LEAVE');
  if (activePanel) activePanel.classList.toggle('hidden', ui.replacementMode !== 'ACTIVE');
  if (slotPanel) slotPanel.classList.toggle('hidden', ui.replacementMode !== 'SLOT');
  if (saveBtn) saveBtn.classList.toggle('hidden', ui.replacementMode !== 'LEAVE');
  if (copyBtn) copyBtn.classList.toggle('hidden', ui.replacementMode !== 'LEAVE');

  document.querySelectorAll('#replacementModeTabs .modal-mode-tab').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.repMode === ui.replacementMode);
  });

  updateActiveLeavesBadges();
  if (ui.replacementMode === 'LEAVE') {
    renderLeaveReplacementPlan();
  } else if (ui.replacementMode === 'ACTIVE') {
    renderActiveLeavesList();
  } else {
    renderFreeTeachersResults();
  }
}

function getLeaveFormParams() {
  const teacherId = document.getElementById('leaveTeacherSelect')?.value || '';
  const startDate =
    document.getElementById('leaveStartDateInput')?.value ||
    (typeof getDefaultLeaveStartDateStr === 'function' ? getDefaultLeaveStartDateStr() : '2026-12-14');
  const daysCount = Math.max(1, Math.min(30, parseInt(document.getElementById('leaveDaysCountInput')?.value, 10) || 1));
  const dayMode = document.getElementById('leaveDayModeSelect')?.value === 'calendar' ? 'calendar' : 'business';
  return { teacherId, startDate, daysCount, dayMode };
}

function syncLeavePresetButtonsUI(daysCount) {
  document.querySelectorAll('#leaveQuickDaysPills .leave-preset-btn').forEach((btn) => {
    btn.classList.toggle('active', Number(btn.dataset.days) === Number(daysCount));
  });
  const saveBtn = document.getElementById('btnSaveLeavePlan');
  if (saveBtn) {
    const label = daysCount === 1 ? '1 día' : `${daysCount} días`;
    saveBtn.textContent = ui.editingLeaveId
      ? `💾 Actualizar Licencia (${label})`
      : `✅ Aplicar Reemplazo por ${label}`;
  }
}

function loadLeaveIntoModalForEdit(leaveId) {
  const lv = (state.leaves || []).find((x) => x.id === leaveId);
  if (!lv) return;
  ui.editingLeaveId = lv.id;
  ui.leaveSelectedSubstitutes = {};
  const subs = lv.blockSubstitutes || {};
  Object.keys(subs).forEach((k) => {
    const entry = subs[k];
    if (!entry) return;
    if (entry.type === 'external' && entry.name) {
      ui.leaveSelectedSubstitutes[k] = `EXT__${entry.name}`;
    } else if (entry.type === 'teacher' && entry.teacherId) {
      ui.leaveSelectedSubstitutes[k] = entry.teacherId;
    }
  });

  const teacherSel = document.getElementById('leaveTeacherSelect');
  const startInp = document.getElementById('leaveStartDateInput');
  const daysInp = document.getElementById('leaveDaysCountInput');
  const modeSel = document.getElementById('leaveDayModeSelect');
  const globalInp = document.getElementById('leaveGlobalSubInput');
  if (teacherSel) teacherSel.value = lv.teacherId;
  if (startInp) startInp.value = lv.startDate;
  if (daysInp) daysInp.value = String(lv.daysCount || 3);
  if (modeSel) modeSel.value = lv.dayMode || 'business';
  if (globalInp) globalInp.value = lv.globalSubstitute?.type === 'external' ? lv.globalSubstitute.name || '' : '';

  setReplacementModalMode('LEAVE');
  const modal = document.getElementById('freeTeachersModal');
  if (modal && typeof refreshAllRichSelects === 'function') refreshAllRichSelects(modal);
}

function resetLeaveEditorDraft() {
  ui.editingLeaveId = null;
  ui.leaveSelectedSubstitutes = {};
  const globalInp = document.getElementById('leaveGlobalSubInput');
  if (globalInp) globalInp.value = '';
}

function openFreeTeachersModal(options = {}) {
  const modal = document.getElementById('freeTeachersModal');
  const daySel = document.getElementById('freeSearchDaySelect');
  const periodSel = document.getElementById('freeSearchPeriodSelect');
  const leaveTeacherSel = document.getElementById('leaveTeacherSelect');
  const startDateInp = document.getElementById('leaveStartDateInput');
  const daysCountInp = document.getElementById('leaveDaysCountInput');
  if (!modal) return;

  const classPeriods = state.periods.filter((p) => p.type !== 'break');
  if (periodSel) {
    periodSel.innerHTML = classPeriods
      .map((p) => `<option value="${p.id}">${escapeHtml(p.label)} (${escapeHtml(p.start)} - ${escapeHtml(p.end)})</option>`)
      .join('');
  }

  if (daySel && ui.panoramaActiveDay && ui.panoramaActiveDay !== 'WEEK') {
    daySel.value = String(ui.panoramaActiveDay);
  }

  if (startDateInp && !startDateInp.value) {
    startDateInp.value = typeof getDefaultLeaveStartDateStr === 'function' ? getDefaultLeaveStartDateStr() : '2026-12-14';
  }
  if (daysCountInp && !daysCountInp.value) {
    daysCountInp.value = '3';
  }

  // Poblar selector de profesor con licencia
  if (leaveTeacherSel) {
    const regularTeachers = state.teachers
      .filter((t) => !t.isMultiCourseWorkshop)
      .sort((a, b) => a.name.localeCompare(b.name));
    const currentVal = leaveTeacherSel.value;
    const defaultTid =
      (options.teacherId && regularTeachers.some((t) => t.id === options.teacherId)
        ? options.teacherId
        : ui.activeViewTeacherId && regularTeachers.some((t) => t.id === ui.activeViewTeacherId) && getActiveTabId() === 'tab-profesor-vista'
        ? ui.activeViewTeacherId
        : currentVal && regularTeachers.some((t) => t.id === currentVal)
        ? currentVal
        : regularTeachers[0]?.id) || '';

    leaveTeacherSel.innerHTML = regularTeachers
      .map((t) => {
        const hrs = getAssignedHoursForTeacher(t.id);
        return `<option value="${t.id}" ${t.id === defaultTid ? 'selected' : ''}>[${escapeHtml(t.initials)}] ${escapeHtml(
          t.name
        )} (${hrs}h/sem)</option>`;
      })
      .join('');
  }

  if (!ui.leaveSelectedSubstitutes) ui.leaveSelectedSubstitutes = {};
  if (options.editLeaveId) {
    loadLeaveIntoModalForEdit(options.editLeaveId);
  } else {
    if (options.resetDraft) resetLeaveEditorDraft();
    setReplacementModalMode(options.mode || ui.replacementMode || 'LEAVE');
  }
  modal.classList.remove('hidden');
  if (typeof refreshAllRichSelects === 'function') refreshAllRichSelects(modal);
}

/**
 * Calcula todos los bloques por cubrir de un profesor durante X días reales (startDate + daysCount).
 */
function getLeaveUncoveredBlocksByRange(teacherId, startDateStr, daysCount, dayMode = 'business', ignoreLeaveId = null) {
  const computed = computeLeaveDates(startDateStr, daysCount, dayMode);
  const classPeriods = state.periods.filter((p) => p.type !== 'break');
  const blocks = [];

  computed.schoolDays.forEach((sd) => {
    const dayIdx = sd.dayIndex;
    classPeriods.forEach((period) => {
      if (isPeriodDisabledOnDay(period, dayIdx)) return;
      const slots = findTeacherAssignmentsAtSlot(teacherId, dayIdx, period.id);
      slots.forEach((a) => {
        const course = state.courses.find((c) => c.id === a.courseId);
        const targetIsFirstCycle = isFirstCycleCourse(course || a.courseId);
        const subjCodeUpper = String(a.shortCode || '').trim().toUpperCase();
        const subjNorm = normalizeTextForMatch(a.subject || '');
        const role = a.teacherId === teacherId ? 'Titular' : 'Co-docente';
        const avail = findAvailableTeachersAtSlot(dayIdx, period.id);

        const candidates = avail.free
          .filter((x) => {
            if (x.teacher.id === teacherId) return false;
            if (isTeacherOnLeaveOnDate(x.teacher.id, sd.dateStr, ignoreLeaveId)) return false;
            if (isTeacherCoveringAnotherLeaveAtDate(x.teacher.id, sd.dateStr, period.id, ignoreLeaveId)) return false;
            return true;
          })
          .map((x) => {
            const candT = x.teacher;
            const isHeadOfCourse = Boolean(course && course.headTeacherId === candT.id);
            const teachesSameSubj = state.requirements.some(
              (r) =>
                (r.teacherId === candT.id || r.coTeacherId === candT.id) &&
                ((subjCodeUpper && String(r.shortCode || '').trim().toUpperCase() === subjCodeUpper) ||
                  (subjNorm && normalizeTextForMatch(r.subject || '') === subjNorm))
            );
            const teachesSameCycle = state.requirements.some(
              (r) =>
                (r.teacherId === candT.id || r.coTeacherId === candT.id) &&
                isFirstCycleCourse(r.courseId) === targetIsFirstCycle
            );
            let affinityRank = 0;
            let affinityTag = '';
            if (isHeadOfCourse) {
              affinityRank = 3;
              affinityTag = '🏫 Prof. Jefe';
            } else if (teachesSameSubj) {
              affinityRank = 2;
              affinityTag = '⭐ Misma asignatura';
            } else if (teachesSameCycle) {
              affinityRank = 1;
              affinityTag = '📚 Mismo ciclo';
            }
            return {
              ...x,
              affinityRank,
              affinityTag,
              summary: getTeacherWeeklyTargetSummary(candT)
            };
          })
          .sort(
            (x, y) =>
              y.affinityRank - x.affinityRank ||
              y.summary.missing - x.summary.missing ||
              x.assignedCount - y.assignedCount ||
              x.teacher.name.localeCompare(y.teacher.name)
          );

        blocks.push({
          blockKey: `${sd.dateStr}__${period.id}__${a.courseId}`,
          dateStr: sd.dateStr,
          dateLabel: sd.fullLabel,
          shortDate: sd.shortDate,
          dayIndex: dayIdx,
          dayName: sd.dayName,
          period,
          course,
          assignment: a,
          role,
          candidates
        });
      });
    });
  });

  return { computed, blocks };
}

function getLeaveUncoveredBlocks(teacherId, dayIndices) {
  // Compatibilidad auxiliar si alguna prueba llama con índices simples
  const today = parseLocalDateYMD(getDefaultLeaveStartDateStr()) || new Date();
  const monday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const offsetToMon = (monday.getDay() + 6) % 7;
  monday.setDate(monday.getDate() - offsetToMon);
  const full = getLeaveUncoveredBlocksByRange(teacherId, formatLocalDateYMD(monday), 5, 'business', ui.editingLeaveId);
  const set = new Set((dayIndices || []).map(Number));
  return full.blocks.filter((b) => set.has(b.dayIndex));
}

function parseSelectedSubstituteValue(rawVal) {
  const val = String(rawVal || '').trim();
  if (!val) return null;
  if (val.startsWith('EXT__')) {
    const extName = val.slice(5).trim();
    if (!extName) return null;
    return { type: 'external', name: extName, initials: extName.slice(0, 3).toUpperCase() };
  }
  const t = state.teachers.find((x) => x.id === val);
  if (!t) return null;
  return { type: 'teacher', teacherId: t.id, name: t.name, initials: t.initials };
}

function autoFillLeaveSubstitutesForCurrentRange() {
  const { teacherId, startDate, daysCount, dayMode } = getLeaveFormParams();
  if (!teacherId) return;
  const { blocks } = getLeaveUncoveredBlocksByRange(teacherId, startDate, daysCount, dayMode, ui.editingLeaveId);
  if (blocks.length === 0) {
    showToast('No hay bloques por cubrir en los días seleccionados.', 'info');
    return;
  }

  if (!ui.leaveSelectedSubstitutes) ui.leaveSelectedSubstitutes = {};
  const usedAtDatePeriod = {};
  const addedLoadByTeacher = {};
  let filled = 0;

  blocks.forEach((b) => {
    const dpKey = `${b.dateStr}__${b.period.id}`;
    const existingVal = ui.leaveSelectedSubstitutes[b.blockKey];
    if (existingVal) {
      if (!existingVal.startsWith('EXT__')) {
        if (!usedAtDatePeriod[dpKey]) usedAtDatePeriod[dpKey] = new Set();
        usedAtDatePeriod[dpKey].add(existingVal);
        addedLoadByTeacher[existingVal] = (addedLoadByTeacher[existingVal] || 0) + 1;
      }
      return;
    }

    const availableNow = b.candidates.filter(
      (c) => !(usedAtDatePeriod[dpKey] && usedAtDatePeriod[dpKey].has(c.teacher.id))
    );
    if (availableNow.length === 0) return;

    // Equilibrar carga entre los candidatos con mayor afinidad
    availableNow.sort(
      (x, y) =>
        y.affinityRank - x.affinityRank ||
        (addedLoadByTeacher[x.teacher.id] || 0) - (addedLoadByTeacher[y.teacher.id] || 0) ||
        y.summary.missing - x.summary.missing ||
        x.assignedCount - y.assignedCount
    );

    const pick = availableNow[0].teacher;
    ui.leaveSelectedSubstitutes[b.blockKey] = pick.id;
    if (!usedAtDatePeriod[dpKey]) usedAtDatePeriod[dpKey] = new Set();
    usedAtDatePeriod[dpKey].add(pick.id);
    addedLoadByTeacher[pick.id] = (addedLoadByTeacher[pick.id] || 0) + 1;
    filled++;
  });

  renderLeaveReplacementPlan();
  if (filled > 0) {
    showToast(`🪄 Se sugirieron reemplazantes libres para ${filled} bloque(s) sin topones.`, 'success');
  } else {
    showToast('Todos los bloques posibles ya tienen reemplazante asignado.', 'info');
  }
}

function applyGlobalExternalSubstituteForCurrentRange() {
  const { teacherId, startDate, daysCount, dayMode } = getLeaveFormParams();
  const extName = String(document.getElementById('leaveGlobalSubInput')?.value || '').trim();
  if (!extName) {
    showToast('Escribe primero el nombre del reemplazante externo (ej. Prof. Carolina Soto).', 'warn');
    document.getElementById('leaveGlobalSubInput')?.focus();
    return;
  }
  const { blocks } = getLeaveUncoveredBlocksByRange(teacherId, startDate, daysCount, dayMode, ui.editingLeaveId);
  if (blocks.length === 0) {
    showToast('No hay bloques por cubrir en el rango de fechas elegido.', 'info');
    return;
  }
  if (!ui.leaveSelectedSubstitutes) ui.leaveSelectedSubstitutes = {};
  blocks.forEach((b) => {
    ui.leaveSelectedSubstitutes[b.blockKey] = `EXT__${extName}`;
  });
  renderLeaveReplacementPlan();
  showToast(`👤 "${extName}" asignado(a) a los ${blocks.length} bloques de esta licencia.`, 'success');
}

function saveCurrentLeavePlan() {
  const { teacherId, startDate, daysCount, dayMode } = getLeaveFormParams();
  const teacher = state.teachers.find((t) => t.id === teacherId);
  if (!teacher) {
    showToast('Selecciona el docente con licencia.', 'warn');
    return;
  }

  const { computed, blocks } = getLeaveUncoveredBlocksByRange(teacherId, startDate, daysCount, dayMode, ui.editingLeaveId);
  if (computed.schoolDays.length === 0) {
    showToast('El rango elegido no contiene días de clases (Lunes a Viernes).', 'warn');
    return;
  }

  const blockSubstitutes = {};
  let coveredCount = 0;
  blocks.forEach((b) => {
    const rawVal = ui.leaveSelectedSubstitutes ? ui.leaveSelectedSubstitutes[b.blockKey] : '';
    const parsed = parseSelectedSubstituteValue(rawVal);
    if (parsed) {
      blockSubstitutes[b.blockKey] = parsed;
      coveredCount++;
    }
  });

  const globalRaw = String(document.getElementById('leaveGlobalSubInput')?.value || '').trim();
  const globalSubstitute = globalRaw
    ? { type: 'external', name: globalRaw, initials: globalRaw.slice(0, 3).toUpperCase() }
    : null;

  pushUndoSnapshot();
  if (!Array.isArray(state.leaves)) state.leaves = [];

  const leaveRecord = {
    id: ui.editingLeaveId || uid('lv'),
    teacherId: teacher.id,
    startDate: computed.startDate,
    endDate: computed.endDate,
    daysCount: computed.daysCount,
    dayMode: computed.dayMode,
    globalSubstitute,
    blockSubstitutes,
    totalBlocks: blocks.length,
    coveredBlocks: coveredCount,
    createdAt: Date.now()
  };

  const existingIdx = state.leaves.findIndex((x) => x.id === leaveRecord.id);
  if (existingIdx !== -1) {
    state.leaves[existingIdx] = leaveRecord;
  } else {
    state.leaves.push(leaveRecord);
  }

  const wasEditing = Boolean(ui.editingLeaveId);
  resetLeaveEditorDraft();
  saveState();
  renderAll();
  updateActiveLeavesBadges();
  setReplacementModalMode('ACTIVE');

  const daysLabel = computed.daysCount === 1 ? '1 día' : `${computed.daysCount} días`;
  showToast(
    wasEditing
      ? `💾 Licencia de ${teacher.name} actualizada (${daysLabel} · ${coveredCount}/${blocks.length} bloques cubiertos).`
      : `✅ Reemplazo aplicado para ${teacher.name} por ${daysLabel} (${formatShortDateEs(computed.startDate)} al ${formatShortDateEs(
          computed.endDate
        )}).`,
    'success',
    { undoable: true }
  );
}

async function deleteLeaveById(leaveId) {
  const lv = (state.leaves || []).find((x) => x.id === leaveId);
  if (!lv) return;
  const teacher = state.teachers.find((t) => t.id === lv.teacherId);
  const proceed = await askConfirmSwal({
    title: '¿Finalizar / quitar esta licencia?',
    html: `Se quitará el reemplazo temporal de <strong>${escapeHtml(
      teacher ? teacher.name : 'este docente'
    )}</strong> (${formatShortDateEs(lv.startDate)} al ${formatShortDateEs(
      lv.endDate
    )}) y su horario volverá a mostrarse normal.`,
    icon: 'question',
    confirmText: '✅ Sí, finalizar licencia',
    cancelText: 'Cancelar'
  });
  if (!proceed) return;

  pushUndoSnapshot();
  state.leaves = (state.leaves || []).filter((x) => x.id !== leaveId);
  if (ui.editingLeaveId === leaveId) resetLeaveEditorDraft();
  saveState();
  renderAll();
  updateActiveLeavesBadges();
  if (ui.replacementMode === 'ACTIVE') renderActiveLeavesList();
  showToast('Licencia finalizada y horario restaurado a la normalidad.', 'info', { undoable: true });
}

function renderActiveLeavesList() {
  const container = document.getElementById('activeLeavesListContainer');
  if (!container) return;
  const allLeaves = getAllLeavesSorted();
  const todayStr = getTodayLocalDateStr();

  if (allLeaves.length === 0) {
    container.innerHTML = `
      <div class="helper-text" style="padding:1.4rem; text-align:center; background:#f8fafc; border-radius:10px; border:1px dashed #cbd5e1;">
        <div style="font-weight:700; color:#334155; margin-bottom:0.35rem;">📋 No hay licencias registradas en este año escolar.</div>
        <div style="font-size:0.8rem; margin-bottom:0.75rem;">Usa la pestaña <strong>🏥 Licencia por X días</strong> para planificar y aplicar un reemplazo temporal sin modificar el horario base.</div>
        <button type="button" class="btn btn-primary btn-xs js-new-leave-cta">+ Registrar nueva licencia</button>
      </div>
    `;
    container.querySelector('.js-new-leave-cta')?.addEventListener('click', () => {
      resetLeaveEditorDraft();
      setReplacementModalMode('LEAVE');
    });
    return;
  }

  container.innerHTML = allLeaves
    .map((lv) => {
      const teacher = state.teachers.find((t) => t.id === lv.teacherId);
      const { computed, blocks } = getLeaveUncoveredBlocksByRange(
        lv.teacherId,
        lv.startDate,
        lv.daysCount,
        lv.dayMode,
        lv.id
      );
      const subs = lv.blockSubstitutes || {};
      const covered = blocks.filter((b) => Boolean(subs[b.blockKey] || lv.globalSubstitute)).length;
      const isNow = lv.startDate <= todayStr && lv.endDate >= todayStr;
      const isPast = lv.endDate < todayStr;
      const statusBadge = isNow
        ? `<span class="badge-pill badge-ok">🟢 Activa hoy</span>`
        : isPast
        ? `<span class="badge-pill">⚪ Finalizada</span>`
        : `<span class="badge-pill badge-info">🗓️ Programada</span>`;
      const modeText = lv.dayMode === 'calendar' ? 'corridos' : 'de clases';

      // Resumir quiénes reemplazan
      const subNames = new Set();
      blocks.forEach((b) => {
        const s = subs[b.blockKey] || lv.globalSubstitute;
        if (s && s.name) subNames.add(s.type === 'external' ? `👤 ${s.name}` : s.initials || s.name.split(' ')[0]);
      });
      const subsSummary =
        subNames.size > 0
          ? `Reemplazan: <strong>${escapeHtml([...subNames].slice(0, 5).join(', '))}${subNames.size > 5 ? '…' : ''}</strong>`
          : `<span style="color:#b45309;">⚠️ Sin reemplazantes asignados aún</span>`;

      return `
        <div class="active-leave-card ${isPast ? 'is-past' : ''}">
          <div class="active-leave-main">
            <span class="teacher-initials-badge" style="background:${teacher ? teacher.color : '#64748b'}; min-width:32px; height:26px;">
              ${teacher ? escapeHtml(teacher.initials) : '?'}
            </span>
            <div class="active-leave-info">
              <div class="active-leave-title-row">
                <strong>${teacher ? escapeHtml(teacher.name) : 'Docente'}</strong>
                ${statusBadge}
                <span class="badge-pill ${covered === blocks.length && blocks.length > 0 ? 'badge-ok' : 'badge-warn'}">
                  ${covered}/${blocks.length} bloques cubiertos
                </span>
              </div>
              <div class="active-leave-meta">
                📅 Del <strong>${escapeHtml(formatShortDateEs(lv.startDate))}</strong> al <strong>${escapeHtml(
        formatShortDateEs(lv.endDate)
      )}</strong> · <strong>${lv.daysCount} día${lv.daysCount === 1 ? '' : 's'} ${modeText}</strong> (${computed.schoolDays.length} jornadas escolares)
              </div>
              <div class="active-leave-subs">${subsSummary}</div>
            </div>
          </div>
          <div class="active-leave-actions">
            <button type="button" class="btn btn-outline btn-xs js-edit-leave" data-lvid="${lv.id}" title="Editar fechas o reemplazantes">✏️ Editar</button>
            <button type="button" class="btn btn-outline btn-xs js-wa-leave" data-lvid="${lv.id}" title="Copiar plan por WhatsApp">💬</button>
            <button type="button" class="btn btn-danger-outline btn-xs js-del-leave" data-lvid="${lv.id}" title="Finalizar o quitar licencia">🗑️</button>
          </div>
        </div>
      `;
    })
    .join('');

  container.querySelectorAll('.js-edit-leave').forEach((btn) => {
    btn.addEventListener('click', () => loadLeaveIntoModalForEdit(btn.dataset.lvid));
  });
  container.querySelectorAll('.js-wa-leave').forEach((btn) => {
    btn.addEventListener('click', () => copyLeaveReplacementPlanWhatsApp(btn.dataset.lvid));
  });
  container.querySelectorAll('.js-del-leave').forEach((btn) => {
    btn.addEventListener('click', () => deleteLeaveById(btn.dataset.lvid));
  });
}

function renderLeaveReplacementPlan() {
  const container = document.getElementById('leaveReplacementResults');
  const summaryEl = document.getElementById('leaveReplacementSummary');
  const editingNoticeEl = document.getElementById('leaveEditingNotice');
  if (!container) return;

  const { teacherId, startDate, daysCount, dayMode } = getLeaveFormParams();
  syncLeavePresetButtonsUI(daysCount);

  if (editingNoticeEl) {
    if (ui.editingLeaveId) {
      editingNoticeEl.innerHTML = `
        <span>✏️ <strong>Editando licencia existente</strong> — ajusta la cantidad de días o reemplazantes y presiona <strong>Actualizar</strong>.</span>
        <button type="button" class="btn btn-outline btn-xs js-cancel-leave-edit">Nueva licencia</button>
      `;
      editingNoticeEl.classList.remove('hidden');
      editingNoticeEl.querySelector('.js-cancel-leave-edit')?.addEventListener('click', () => {
        resetLeaveEditorDraft();
        renderLeaveReplacementPlan();
      });
    } else {
      editingNoticeEl.classList.add('hidden');
    }
  }

  const teacher = state.teachers.find((t) => t.id === teacherId);
  if (!teacher) {
    if (summaryEl) summaryEl.classList.add('hidden');
    container.innerHTML = `<div class="helper-text" style="padding:1rem; text-align:center;">Selecciona un docente para ver sus bloques a cubrir.</div>`;
    return;
  }

  const { computed, blocks } = getLeaveUncoveredBlocksByRange(teacherId, startDate, daysCount, dayMode, ui.editingLeaveId);
  const rangeLabel = `${formatShortDateEs(computed.startDate)} al ${formatShortDateEs(computed.endDate)}`;
  const daysWord = computed.daysCount === 1 ? '1 día' : `${computed.daysCount} días`;
  const modeWord = computed.dayMode === 'calendar' ? 'corridos' : 'de clases';

  if (computed.schoolDays.length === 0) {
    if (summaryEl) {
      summaryEl.className = 'leave-summary-bar warn';
      summaryEl.innerHTML = `⚠️ El período del <strong>${escapeHtml(rangeLabel)}</strong> cae solo en fin de semana (sin días de clases).`;
      summaryEl.classList.remove('hidden');
    }
    container.innerHTML = `<div class="helper-text" style="padding:1rem; text-align:center;">Elige una fecha hábil o aumenta la cantidad de días.</div>`;
    return;
  }

  if (blocks.length === 0) {
    if (summaryEl) {
      summaryEl.className = 'leave-summary-bar ok';
      summaryEl.innerHTML = `✅ <strong>${escapeHtml(teacher.name)}</strong> no tiene clases asignadas del <strong>${escapeHtml(
        rangeLabel
      )}</strong> (${daysWord} ${modeWord}).`;
      summaryEl.classList.remove('hidden');
    }
    container.innerHTML = `<div class="helper-text" style="padding:1rem; text-align:center;">No hay bloques por cubrir en estas fechas.</div>`;
    return;
  }

  if (!ui.leaveSelectedSubstitutes) ui.leaveSelectedSubstitutes = {};
  const coveredCount = blocks.filter((b) => Boolean(ui.leaveSelectedSubstitutes[b.blockKey])).length;
  const noSubCount = blocks.filter((b) => b.candidates.length === 0 && !ui.leaveSelectedSubstitutes[b.blockKey]).length;

  if (summaryEl) {
    summaryEl.className = `leave-summary-bar ${noSubCount > 0 ? 'warn' : coveredCount === blocks.length ? 'ok' : 'info'}`;
    summaryEl.innerHTML = `
      <div>
        🏥 <strong>${escapeHtml(teacher.name)}</strong> · <strong>${daysWord} ${modeWord}</strong> (<strong>${escapeHtml(
      rangeLabel
    )}</strong> · ${computed.schoolDays.length} jornada${computed.schoolDays.length === 1 ? '' : 's'})
        · <strong>${coveredCount}/${blocks.length} bloques cubiertos</strong>
        ${
          noSubCount > 0
            ? ` · <span style="color:#b91c1c; font-weight:700;">⚠️ ${noSubCount} sin docente interno libre (puedes asignar externo)</span>`
            : coveredCount === blocks.length
            ? ' · ✅ Cobertura completa'
            : ''
        }
      </div>
    `;
    summaryEl.classList.remove('hidden');
  }

  // Agrupar por fecha exacta (YYYY-MM-DD)
  const byDate = new Map();
  blocks.forEach((b) => {
    if (!byDate.has(b.dateStr)) byDate.set(b.dateStr, { label: b.dateLabel, dayIndex: b.dayIndex, items: [] });
    byDate.get(b.dateStr).items.push(b);
  });

  let html = '';
  byDate.forEach((group) => {
    const dayCovered = group.items.filter((b) => Boolean(ui.leaveSelectedSubstitutes[b.blockKey])).length;
    html += `<div class="leave-day-group">
      <div class="leave-day-header">
        <span>📅 ${escapeHtml(group.label)}</span>
        <small>${dayCovered}/${group.items.length} cubierto(s)</small>
      </div>
      <div class="leave-day-rows">`;

    group.items.forEach((b) => {
      const chosenRaw = ui.leaveSelectedSubstitutes[b.blockKey] || '';
      const isExternalChosen = chosenRaw.startsWith('EXT__');
      const extLabel = isExternalChosen ? chosenRaw.slice(5) : '';
      const timeStr =
        b.dayIndex === 4 && b.period.friStart ? `${b.period.friStart}-${b.period.friEnd}` : `${b.period.start}-${b.period.end}`;
      const courseLabel = b.course ? b.course.name : 'Curso';

      const topChips = b.candidates
        .slice(0, 4)
        .map(({ teacher: cand, summary, affinityTag }) => {
          const isPicked = chosenRaw === cand.id;
          const subTag = affinityTag || (summary.missing > 0 ? `Faltan ${summary.missing}h` : `${summary.assigned}h`);
          return `<button type="button" class="leave-cand-chip ${isPicked ? 'picked' : ''} ${
            affinityTag ? 'has-affinity' : ''
          }" data-bkey="${escapeHtml(b.blockKey)}" data-cid="${cand.id}" title="Elegir a ${escapeHtml(
            cand.name
          )} como reemplazante (${escapeHtml(subTag)})">
            <span class="leave-cand-dot" style="background:${cand.color}"></span>
            <span>${escapeHtml(cand.initials)} · ${escapeHtml(cand.name.split(' ')[0])}</span>
            <small>${escapeHtml(subTag)}</small>
          </button>`;
        })
        .join('');

      const extOptionHtml = isExternalChosen
        ? `<option value="${escapeHtml(chosenRaw)}" selected>👤 Externo: ${escapeHtml(extLabel)}</option>`
        : '';

      const selectHtml =
        b.candidates.length > 0 || isExternalChosen
          ? `<select class="form-control form-control-sm leave-sub-select" data-bkey="${escapeHtml(b.blockKey)}">
              <option value="">— Elegir reemplazante (${b.candidates.length} libres) —</option>
              ${extOptionHtml}
              ${b.candidates
                .map(({ teacher: cand, summary, affinityTag }) => {
                  const hoursTag = summary.missing > 0 ? `Faltan ${summary.missing}h` : `${summary.assigned}h`;
                  const tag = affinityTag ? `${affinityTag} · ${hoursTag}` : hoursTag;
                  return `<option value="${cand.id}" ${chosenRaw === cand.id ? 'selected' : ''}>[${escapeHtml(
                    cand.initials
                  )}] ${escapeHtml(cand.name)} (${tag})</option>`;
                })
                .join('')}
            </select>`
          : `<span class="badge-pill badge-danger">⛔ Sin docentes internos libres (usa externo arriba)</span>`;

      html += `
        <div class="leave-block-row ${chosenRaw ? 'is-covered' : ''}">
          <div class="leave-block-info">
            <div class="leave-block-time">${escapeHtml(b.period.label)} <small>(${escapeHtml(timeStr)})</small></div>
            <div class="leave-block-class">
              <strong>${escapeHtml(courseLabel)}</strong> · ${escapeHtml(b.assignment.subject)}
              ${b.role === 'Co-docente' ? '<span class="badge-pill badge-info" style="font-size:0.65rem; padding:1px 5px;">Co-doc.</span>' : ''}
            </div>
          </div>
          <div class="leave-block-subs">
            ${selectHtml}
            ${b.candidates.length > 0 ? `<div class="leave-cand-chips">${topChips}</div>` : ''}
          </div>
        </div>
      `;
    });

    html += `</div></div>`;
  });

  container.innerHTML = html;

  container.querySelectorAll('.leave-sub-select').forEach((sel) => {
    sel.addEventListener('change', () => {
      ui.leaveSelectedSubstitutes[sel.dataset.bkey] = sel.value || '';
      renderLeaveReplacementPlan();
    });
  });

  container.querySelectorAll('.leave-cand-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      const bkey = chip.dataset.bkey;
      const cid = chip.dataset.cid;
      ui.leaveSelectedSubstitutes[bkey] = ui.leaveSelectedSubstitutes[bkey] === cid ? '' : cid;
      renderLeaveReplacementPlan();
    });
  });

  if (typeof refreshAllRichSelects === 'function') {
    refreshAllRichSelects(container);
  }
}

function copyLeaveReplacementPlanWhatsApp(savedLeaveId = null) {
  let teacherId;
  let startDate;
  let daysCount;
  let dayMode;
  let subsLookup = {};

  if (savedLeaveId) {
    const lv = (state.leaves || []).find((x) => x.id === savedLeaveId);
    if (!lv) return;
    teacherId = lv.teacherId;
    startDate = lv.startDate;
    daysCount = lv.daysCount;
    dayMode = lv.dayMode;
    Object.keys(lv.blockSubstitutes || {}).forEach((k) => {
      const e = lv.blockSubstitutes[k];
      if (!e) return;
      subsLookup[k] = e.type === 'external' ? `EXT__${e.name}` : e.teacherId;
    });
  } else {
    const params = getLeaveFormParams();
    teacherId = params.teacherId;
    startDate = params.startDate;
    daysCount = params.daysCount;
    dayMode = params.dayMode;
    subsLookup = ui.leaveSelectedSubstitutes || {};
  }

  const teacher = state.teachers.find((t) => t.id === teacherId);
  if (!teacher) {
    showToast('Selecciona un docente con licencia.', 'warn');
    return;
  }

  const { computed, blocks } = getLeaveUncoveredBlocksByRange(teacherId, startDate, daysCount, dayMode, savedLeaveId || ui.editingLeaveId);
  if (blocks.length === 0) {
    showToast('No hay bloques por cubrir en las fechas seleccionadas.', 'info');
    return;
  }

  const daysWord = computed.daysCount === 1 ? '1 día' : `${computed.daysCount} días`;
  const modeWord = computed.dayMode === 'calendar' ? 'corridos' : 'de clases';
  const lines = [
    `*Christian College — Cobertura de Licencia (${currentSchoolYear})*`,
    `🏥 *Docente con licencia:* ${teacher.name} (${teacher.initials})`,
    `📅 *Duración:* ${daysWord} ${modeWord} (${formatShortDateEs(computed.startDate)} al ${formatShortDateEs(
      computed.endDate
    )} · ${blocks.length} bloques)`
  ];

  const byDate = new Map();
  blocks.forEach((b) => {
    if (!byDate.has(b.dateStr)) byDate.set(b.dateStr, { label: b.dateLabel, items: [] });
    byDate.get(b.dateStr).items.push(b);
  });

  byDate.forEach((group) => {
    lines.push(`\n*${group.label}*`);
    group.items.forEach((b) => {
      const timeStr =
        b.dayIndex === 4 && b.period.friStart ? `${b.period.friStart}-${b.period.friEnd}` : `${b.period.start}-${b.period.end}`;
      const chosenRaw = subsLookup[b.blockKey] || '';
      const parsed = parseSelectedSubstituteValue(chosenRaw);
      let subText = '';
      if (parsed) {
        subText =
          parsed.type === 'external'
            ? `➡️ *Reemplaza (Externo):* ${parsed.name}`
            : `➡️ *Reemplaza:* ${parsed.name} (${parsed.initials})`;
      } else if (b.candidates.length > 0) {
        const sug = b.candidates
          .slice(0, 3)
          .map((c) => `${c.teacher.name.split(' ')[0]} (${c.teacher.initials})`)
          .join(', ');
        subText = `Libres: ${sug}`;
      } else {
        subText = `⚠️ Sin docentes libres`;
      }
      lines.push(`• ${b.period.label} (${timeStr}) · ${b.course ? b.course.name : ''} — ${b.assignment.subject} | ${subText}`);
    });
  });

  const text = lines.join('\n');
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard
      .writeText(text)
      .then(() => showToast('💬 Plan de reemplazos copiado. Pégalo en WhatsApp (Ctrl+V).', 'success'))
      .catch(() => window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank'));
  } else {
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
  }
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
      if (typeof closeActiveRichSelect === 'function') closeActiveRichSelect();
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

