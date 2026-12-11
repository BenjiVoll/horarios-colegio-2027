function initEventListeners() {
  // Menú colapsable del topbar en tablet/móvil
  const btnToggleTopbar = document.getElementById('btnToggleTopbarMenu');
  const topbarSecondary = document.getElementById('topbarSecondaryActions');
  const closeTopbarMenu = () => {
    if (topbarSecondary) topbarSecondary.classList.remove('is-open');
    if (btnToggleTopbar) {
      btnToggleTopbar.setAttribute('aria-expanded', 'false');
      btnToggleTopbar.textContent = '☰ Más';
    }
  };
  if (btnToggleTopbar && topbarSecondary) {
    btnToggleTopbar.addEventListener('click', () => {
      const willOpen = !topbarSecondary.classList.contains('is-open');
      topbarSecondary.classList.toggle('is-open', willOpen);
      btnToggleTopbar.setAttribute('aria-expanded', String(willOpen));
      btnToggleTopbar.textContent = willOpen ? '✕ Cerrar' : '☰ Más';
    });
  }

  document.querySelectorAll('.nav-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      closeTopbarMenu();
      switchTab(btn.dataset.tab);
      renderAll();
    });
  });

  // Selectores rápidos de día para móvil (<= 768px) en Horario por Curso y Horario por Profesor
  document.querySelectorAll('#courseMobileDayBar .mobile-day-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.courseMobileDay = btn.dataset.day;
      const tbl = document.getElementById('courseScheduleTable');
      if (tbl) tbl.dataset.mobileDay = String(ui.courseMobileDay);
      document.querySelectorAll('#courseMobileDayBar .mobile-day-btn').forEach((b) => {
        b.classList.toggle('active', b === btn);
      });
    });
  });

  document.querySelectorAll('#teacherMobileDayBar .mobile-day-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.teacherMobileDay = btn.dataset.day;
      const tbl = document.getElementById('teacherScheduleTable');
      if (tbl) tbl.dataset.mobileDay = String(ui.teacherMobileDay);
      document.querySelectorAll('#teacherMobileDayBar .mobile-day-btn').forEach((b) => {
        b.classList.toggle('active', b === btn);
      });
    });
  });

  // Botón para soltar selección activa desde la barra pegajosa móvil/tablet
  const btnClearActiveSel = document.getElementById('btnClearActiveSelection');
  if (btnClearActiveSel) {
    btnClearActiveSel.addEventListener('click', () => {
      ui.selectedPaletteReqId = null;
      ui.selectedPaletteTeacherId = null;
      ui.swapSourceSlot = null;
      renderSchedulerTab();
    });
  }

  // Navegación limpia hacia y desde Bloques y Recreos
  const settingsModal = document.getElementById('settingsModal');
  const helpModal = document.getElementById('helpModal');
  const teacherHoursModal = document.getElementById('teacherHoursModal');

  const closeSettingsModal = () => {
    if (settingsModal) settingsModal.classList.add('hidden');
  };
  const closeHelpModal = () => {
    if (helpModal) helpModal.classList.add('hidden');
  };
  const closeTeacherHoursModal = () => {
    if (teacherHoursModal) teacherHoursModal.classList.add('hidden');
  };

  // Menús desplegables (Exportar y Acciones de Curso)
  const closeAllDropdowns = () => {
    document.querySelectorAll('.dropdown-menu').forEach((menu) => menu.classList.add('hidden'));
    document.querySelectorAll('.dropdown-trigger').forEach((trig) => trig.setAttribute('aria-expanded', 'false'));
  };

  const setupDropdown = (triggerId, menuId) => {
    const trigger = document.getElementById(triggerId);
    const menu = document.getElementById(menuId);
    if (!trigger || !menu) return;
    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = menu.classList.contains('hidden');
      closeAllDropdowns();
      if (willOpen) {
        menu.classList.remove('hidden');
        trigger.setAttribute('aria-expanded', 'true');
      }
    });
    menu.addEventListener('click', (e) => {
      if (e.target.closest('.dropdown-item')) {
        closeAllDropdowns();
        closeTopbarMenu();
      }
    });
  };
  setupDropdown('btnToggleExportMenu', 'exportDropdownMenu');
  setupDropdown('btnToggleCourseActions', 'courseActionsMenu');

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.dropdown-wrap')) {
      closeAllDropdowns();
    }
  });

  // Modales: Configuración UTP, Guía Rápida y Horas Docentes
  const btnOpenSettings = document.getElementById('btnOpenSettingsModal');
  if (btnOpenSettings && settingsModal) {
    btnOpenSettings.addEventListener('click', () => {
      closeTopbarMenu();
      closeAllDropdowns();
      settingsModal.classList.remove('hidden');
    });
  }
  ['btnCloseSettingsModal', 'btnCancelSettingsModal'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('click', closeSettingsModal);
  });
  if (settingsModal) {
    settingsModal.addEventListener('click', (e) => {
      if (e.target === settingsModal) closeSettingsModal();
    });
  }

  const btnOpenHelp = document.getElementById('btnOpenHelpModal');
  if (btnOpenHelp && helpModal) {
    btnOpenHelp.addEventListener('click', () => {
      closeTopbarMenu();
      closeAllDropdowns();
      helpModal.classList.remove('hidden');
    });
  }
  ['btnCloseHelpModal', 'btnCancelHelpModal'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('click', closeHelpModal);
  });
  if (helpModal) {
    helpModal.addEventListener('click', (e) => {
      if (e.target === helpModal) closeHelpModal();
    });
  }

  const btnOpenTeacherHours = document.getElementById('btnOpenTeacherHoursModal');
  if (btnOpenTeacherHours && teacherHoursModal) {
    btnOpenTeacherHours.addEventListener('click', () => {
      closeAllDropdowns();
      renderLiveTeacherHoursSidebar();
      teacherHoursModal.classList.remove('hidden');
    });
  }
  document.querySelectorAll('#hoursModalFilterBar .filter-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      ui.hoursModalFilter = chip.dataset.hoursFilter || 'ALL';
      renderLiveTeacherHoursSidebar();
    });
  });
  const hoursSearchInput = document.getElementById('hoursModalSearchInput');
  if (hoursSearchInput) {
    hoursSearchInput.addEventListener('input', () => renderLiveTeacherHoursSidebar());
  }
  ['btnCloseTeacherHoursModal', 'btnCancelTeacherHoursModal'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('click', closeTeacherHoursModal);
  });
  if (teacherHoursModal) {
    teacherHoursModal.addEventListener('click', (e) => {
      if (e.target === teacherHoursModal) closeTeacherHoursModal();
    });
  }

  const btnOpenBlocksTab = document.getElementById('btnOpenBlocksTab');
  if (btnOpenBlocksTab) {
    btnOpenBlocksTab.addEventListener('click', () => {
      closeSettingsModal();
      switchTab('tab-bloques');
      renderPeriodsTab();
    });
  }

  const btnBackFromBlocksTab = document.getElementById('btnBackFromBlocksTab');
  if (btnBackFromBlocksTab) {
    btnBackFromBlocksTab.addEventListener('click', () => {
      switchTab('tab-calendario');
      renderAll();
    });
  }

  // Botones para plegar/desplegar tarjetas largas en móvil
  const setupMobileCollapse = (btnId, cardId, showText, hideText) => {
    const btn = document.getElementById(btnId);
    const card = document.getElementById(cardId);
    if (!btn || !card) return;
    btn.addEventListener('click', () => {
      const isCollapsed = card.classList.toggle('is-collapsed-mobile');
      btn.setAttribute('aria-expanded', String(!isCollapsed));
      btn.textContent = isCollapsed ? showText : hideText;
    });
  };
  setupMobileCollapse('btnTogglePaletteMobile', 'sidebarPaletteCard', '▸ Mostrar', '▾ Ocultar');
  setupMobileCollapse('btnToggleSidebarHoursMobile', 'sidebarTeacherHoursCard', '▸ Mostrar', '▾ Ocultar');
  setupMobileCollapse('btnToggleTeacherFormMobile', 'teacherFormCard', '+ Mostrar Formulario', '▾ Ocultar');
  setupMobileCollapse('btnTogglePeriodFormMobile', 'periodFormCard', '+ Mostrar Formulario', '▾ Ocultar');

  const btnGoWorkloadSidebar = document.getElementById('btnGoToWorkloadFromSidebar');
  if (btnGoWorkloadSidebar) {
    btnGoWorkloadSidebar.addEventListener('click', () => {
      closeTeacherHoursModal();
      switchTab('tab-profesores');
      renderAll();
    });
  }

  // Botones Deshacer y Rehacer
  document.getElementById('btnUndo').addEventListener('click', performUndo);
  const btnRedo = document.getElementById('btnRedo');
  if (btnRedo) {
    btnRedo.addEventListener('click', performRedo);
  }

  // Inspector rápido al hacer clic en el indicador global de Topones
  const conflictBadge = document.getElementById('globalConflictBadge');
  if (conflictBadge) {
    conflictBadge.style.cursor = 'pointer';
    conflictBadge.addEventListener('click', () => {
      const conflicts = scanAllConflicts();
      if (conflicts.length === 0) {
        showToast('✅ Validado: No existe ningún topón de profesores en todo el colegio.', 'success');
        return;
      }
      const first = conflicts[0];
      const t = state.teachers.find((x) => x.id === first.first.teacherId);
      const c1 = state.courses.find((x) => x.id === first.first.courseId);
      const c2 = state.courses.find((x) => x.id === first.second.courseId);
      const p = state.periods.find((x) => x.id === first.first.periodId);
      const d = DAYS[first.first.dayIndex];
      ui.panoramaActiveDay = String(first.first.dayIndex);
      switchTab('tab-resumen');
      renderAll();
      showToast(
        `⚠️ Topón detectado: ${t ? t.name : ''} el ${d ? d.name : ''} (${p ? p.label : ''}) entre ${
          c1 ? c1.name : ''
        } y ${c2 ? c2.name : ''}.`,
        'error'
      );
    });
  }

  // Botón "+" y Modal para Crear / Clonar un Nuevo Año Escolar dinámicamente
  const btnAddSchoolYear = document.getElementById('btnAddSchoolYear');
  const newYearModal = document.getElementById('newSchoolYearModal');
  const newYearForm = document.getElementById('newSchoolYearForm');
  const inputNewYear = document.getElementById('inputNewSchoolYear');
  const selectNewYearMode = document.getElementById('selectNewYearMode');
  const newYearSourceLabel = document.getElementById('newYearSourceLabel');

  const closeNewYearModal = () => {
    if (newYearModal) newYearModal.classList.add('hidden');
  };

  if (btnAddSchoolYear && newYearModal) {
    btnAddSchoolYear.addEventListener('click', () => {
      const numericYears = availableSchoolYears.map(Number).filter((n) => !Number.isNaN(n));
      const suggested = numericYears.length > 0 ? Math.max(...numericYears) + 1 : 2028;
      if (inputNewYear) inputNewYear.value = String(suggested);
      if (newYearSourceLabel) newYearSourceLabel.textContent = currentSchoolYear;
      newYearModal.classList.remove('hidden');
      if (typeof refreshAllRichSelects === 'function') refreshAllRichSelects(newYearModal);
      if (inputNewYear) inputNewYear.focus();
    });
  }

  const btnCloseNewYear = document.getElementById('btnCloseNewYearModal');
  const btnCancelNewYear = document.getElementById('btnCancelNewYearModal');
  if (btnCloseNewYear) btnCloseNewYear.addEventListener('click', closeNewYearModal);
  if (btnCancelNewYear) btnCancelNewYear.addEventListener('click', closeNewYearModal);
  if (newYearModal) {
    newYearModal.addEventListener('click', (e) => {
      if (e.target === newYearModal) closeNewYearModal();
    });
  }

  if (newYearForm) {
    newYearForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const yearCheck = validateSchoolYearInput(inputNewYear ? inputNewYear.value : '');
      if (!yearCheck.ok) {
        markFieldInvalid(yearCheck.fieldId);
        showToast(`⚠️ ${yearCheck.error}`, 'warn');
        return;
      }
      const targetYear = yearCheck.value;
      if (availableSchoolYears.includes(targetYear)) {
        closeNewYearModal();
        loadState(targetYear);
        renderAll();
        showToast(`📅 El año ${targetYear} ya existía. Cambiado a ${targetYear}.`, 'info');
        return;
      }
      if (hasUnsavedChanges) {
        const proceed = await askConfirmSwal({
          title: 'Cambios sin guardar',
          html: `Tienes cambios pendientes en el año <strong>${escapeHtml(
            currentSchoolYear
          )}</strong>. ¿Deseas continuar creando el año escolar <strong>${escapeHtml(targetYear)}</strong>?`,
          icon: 'warning',
          confirmText: `📅 Sí, crear ${targetYear}`,
          cancelText: 'Volver y guardar'
        });
        if (!proceed) return;
      }

      const allowedModes = ['clone_structure', 'clone_all', 'official_2027', 'blank_base'];
      const rawMode = selectNewYearMode ? selectNewYearMode.value : 'clone_structure';
      const mode = allowedModes.includes(rawMode) ? rawMode : 'clone_structure';
      let nextState;
      if (mode === 'clone_all') {
        nextState = JSON.parse(JSON.stringify(state));
      } else if (mode === 'clone_structure') {
        nextState = {
          teachers: JSON.parse(JSON.stringify(state.teachers || [])),
          courses: JSON.parse(JSON.stringify(state.courses || [])),
          periods: JSON.parse(JSON.stringify(state.periods || [])),
          requirements: JSON.parse(JSON.stringify(state.requirements || [])),
          assignments: {},
          teacherUnavailable: JSON.parse(JSON.stringify(state.teacherUnavailable || {}))
        };
      } else if (mode === 'official_2027' && typeof getInstitutional2027Data === 'function') {
        nextState = getInstitutional2027Data(true);
      } else {
        nextState =
          typeof getDefaultDataForYear === 'function'
            ? getDefaultDataForYear(targetYear, false)
            : getInstitutionalBaseData(false);
      }

      nextState.updatedAt = Date.now();
      nextState.clientId = CLIENT_SESSION_ID;

      ensureYearInList(targetYear);
      currentSchoolYear = targetYear;
      localStorage.setItem(ACTIVE_YEAR_KEY, currentSchoolYear);
      try {
        localStorage.setItem(getStorageKeyForYear(currentSchoolYear), JSON.stringify(nextState));
      } catch (err) {
        console.error(err);
      }

      state = nextState;
      undoStack = [];
      redoStack = [];
      lastSyncedUpdatedAt = 0;
      ui.selectedPaletteReqId = null;
      ui.swapSourceSlot = null;
      ui.selectedTeacherViewReqId = null;

      renderSchoolYearSelector();
      pushAvailableYearsToCloud();
      saveState(true);
      updateUndoButton();
      renderAll();
      closeNewYearModal();
      showToast(
        `📅 Año Escolar ${targetYear} creado. Presiona "💾 Guardar Cambios" para subirlo a la nube.`,
        'success'
      );
    });
  }

  // Selector de Año Escolar con protección de cambios sin guardar
  document.getElementById('selectSchoolYear').addEventListener('change', async (e) => {
    const selectedYear = e.target.value;
    const prevYear = currentSchoolYear;
    if (selectedYear === prevYear) return;
    if (hasUnsavedChanges) {
      const proceed = await askConfirmSwal({
        title: 'Cambios sin guardar',
        html: `Tienes cambios sin guardar en el año <strong>${escapeHtml(
          prevYear
        )}</strong>.<br>¿Deseas cambiar al año escolar <strong>${escapeHtml(selectedYear)}</strong> sin guardar?`,
        icon: 'warning',
        confirmText: `Cambiar a ${selectedYear}`,
        cancelText: 'Quedarme y guardar',
        danger: true
      });
      if (!proceed) {
        e.target.value = prevYear;
        if (typeof refreshAllRichSelects === 'function') refreshAllRichSelects();
        return;
      }
    }
    ui.selectedPaletteReqId = null;
    ui.selectedPaletteTeacherId = null;
    ui.selectedTeacherViewReqId = null;
    loadState(selectedYear);
    renderAll();
    showToast(`📅 Cambiado al Año Escolar ${selectedYear}.`, 'info');
  });

  document.getElementById('selectActiveCourse').addEventListener('change', (e) => {
    ui.activeCourseId = e.target.value;
    ui.selectedPaletteReqId = null;
    ui.selectedPaletteTeacherId = null;
    ui.paletteSecondTeacherOpenReqId = null;
    renderSchedulerTab();
  });

  document.getElementById('btnGoToCoursePlan').addEventListener('click', () => {
    ui.selectedPlanCourseId = ui.activeCourseId;
    switchTab('tab-cursos');
    renderAll();
  });

  const btnJumpFromPlan = document.getElementById('btnJumpToScheduleFromPlan');
  if (btnJumpFromPlan) {
    btnJumpFromPlan.addEventListener('click', () => {
      if (ui.selectedPlanCourseId) ui.activeCourseId = ui.selectedPlanCourseId;
      switchTab('tab-calendario');
      renderAll();
    });
  }

  // Controles del Pincel Directo Ramo + Profesor (+ Apoyo SEP) en Horario por Curso
  const brushTeacherSel = document.getElementById('brushTeacherSelect');
  if (brushTeacherSel) {
    brushTeacherSel.addEventListener('change', (e) => {
      ui.brushTeacherId = e.target.value;
      if (ui.brushCoTeacherId === ui.brushTeacherId) {
        ui.brushCoTeacherId = '';
      }
      ui.selectedPaletteReqId = 'BRUSH';
      ui.selectedPaletteTeacherId = null;
      ui.swapSourceSlot = null;
      renderSchedulerTab();
    });
  }

  const brushCoTeacherSel = document.getElementById('brushCoTeacherSelect');
  if (brushCoTeacherSel) {
    brushCoTeacherSel.addEventListener('change', (e) => {
      ui.brushCoTeacherId = e.target.value || '';
      ui.selectedPaletteReqId = 'BRUSH';
      ui.selectedPaletteTeacherId = null;
      ui.swapSourceSlot = null;
      renderSchedulerTab();
    });
  }

  const btnShowBrushCo = document.getElementById('btnShowBrushCoTeacher');
  if (btnShowBrushCo) {
    btnShowBrushCo.addEventListener('click', () => {
      ui.brushShowCoTeacher = true;
      renderSchedulerTab();
      document.getElementById('brushCoTeacherSelect')?.focus();
    });
  }

  const btnHideBrushCo = document.getElementById('btnHideBrushCoTeacher');
  if (btnHideBrushCo) {
    btnHideBrushCo.addEventListener('click', () => {
      ui.brushCoTeacherId = '';
      ui.brushShowCoTeacher = false;
      renderSchedulerTab();
    });
  }

  const brushCustomSubj = document.getElementById('brushCustomSubjectInput');
  if (brushCustomSubj) {
    brushCustomSubj.addEventListener('input', (e) => {
      ui.brushCustomSubject = e.target.value;
      ui.selectedPaletteReqId = 'BRUSH';
      renderCourseCalendarGrid();
    });
  }

  const brushCustomCode = document.getElementById('brushCustomCodeInput');
  if (brushCustomCode) {
    brushCustomCode.addEventListener('input', (e) => {
      ui.brushCustomShortCode = e.target.value;
      ui.selectedPaletteReqId = 'BRUSH';
    });
  }

  const btnBrushStatus = document.getElementById('btnBrushToggleStatus');
  if (btnBrushStatus) {
    btnBrushStatus.addEventListener('click', () => {
      ui.selectedPaletteReqId = ui.selectedPaletteReqId === 'BRUSH' ? null : 'BRUSH';
      ui.selectedPaletteTeacherId = null;
      ui.swapSourceSlot = null;
      renderSchedulerTab();
    });
    btnBrushStatus.addEventListener('dragstart', (e) => {
      const payload = getActiveBrushPayload();
      if (!payload) return;
      ui.selectedPaletteReqId = 'BRUSH';
      e.dataTransfer.setData(
        'text/plain',
        JSON.stringify({
          type: 'PALETTE_BRUSH',
          subject: payload.subject,
          shortCode: payload.shortCode,
          teacherId: payload.teacherId,
          coTeacherId: payload.coTeacherId || null
        })
      );
      setTimeout(() => renderCourseCalendarGrid(), 10);
    });
  }

  document.getElementById('btnSelectEraser').addEventListener('click', () => {
    ui.selectedPaletteReqId = ui.selectedPaletteReqId === 'ERASER' ? null : 'ERASER';
    ui.selectedPaletteTeacherId = null;
    ui.swapSourceSlot = null;
    renderSchedulerTab();
  });

  const btnSelectSwapMode = document.getElementById('btnSelectSwapMode');
  if (btnSelectSwapMode) {
    btnSelectSwapMode.addEventListener('click', () => {
      ui.selectedPaletteReqId = ui.selectedPaletteReqId === 'SWAP' ? null : 'SWAP';
      ui.selectedPaletteTeacherId = null;
      ui.swapSourceSlot = null;
      renderSchedulerTab();
    });
  }

  document.getElementById('btnAutoFillCourse').addEventListener('click', () => {
    if (!ui.activeCourseId) return;
    autoScheduleForCourse(ui.activeCourseId, true);
  });

  document.getElementById('btnAutoFillAll').addEventListener('click', () => {
    autoScheduleAllCourses();
  });

  document.getElementById('btnClearCourseSchedule').addEventListener('click', async () => {
    if (!ui.activeCourseId) return;
    const course = state.courses.find((c) => c.id === ui.activeCourseId);
    const courseLabel = course ? course.name : 'este curso';
    const proceed = await askConfirmSwal({
      title: `¿Vaciar horario de ${courseLabel}?`,
      html: `Se quitarán todos los bloques asignados en el calendario de <strong>${escapeHtml(
        courseLabel
      )}</strong> (puedes revertirlo luego con Deshacer).`,
      icon: 'warning',
      confirmText: '🧹 Sí, vaciar curso',
      cancelText: 'Cancelar',
      danger: true
    });
    if (!proceed) return;
    pushUndoSnapshot();
    for (const k in state.assignments) {
      if (state.assignments[k].courseId === ui.activeCourseId) {
        delete state.assignments[k];
      }
    }
    syncRequirementsFromAssignments(ui.activeCourseId);
    saveState();
    renderAll();
    showToast('Horario y Plan generado del curso vaciados.', 'info');
  });

  document.getElementById('btnClearAllSchedules').addEventListener('click', async () => {
    const proceed = await askConfirmSwal({
      title: `¿Vaciar todos los horarios (${currentSchoolYear})?`,
      html: `Se dejarán en blanco (<strong>0/38 bloques</strong>) los horarios de <strong>todos los cursos (1º a 8º)</strong> del año ${escapeHtml(
        currentSchoolYear
      )}, manteniendo intacta toda la nómina docente.`,
      icon: 'warning',
      confirmText: '🧹 Sí, vaciar 1º a 8º',
      cancelText: 'Cancelar',
      danger: true
    });
    if (!proceed) return;
    pushUndoSnapshot();
    state.assignments = {};
    syncRequirementsFromAssignments();
    saveState();
    renderAll();
    showToast(`Horarios ${currentSchoolYear} en blanco (0/38). Asigna en el calendario para ir armando cada Plan de Estudio.`, 'info');
  });

  // Controles del Panorama General
  document.querySelectorAll('#panoramaDayButtons .seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.panoramaActiveDay = btn.dataset.day;
      renderPanoramaGeneralTab();
    });
  });

  document.getElementById('selectHighlightTeacher').addEventListener('change', (e) => {
    ui.panoramaHighlightTeacherId = e.target.value;
    renderPanoramaGeneralTab();
  });

  document.getElementById('selectViewTeacher').addEventListener('change', (e) => {
    ui.activeViewTeacherId = e.target.value;
    ui.selectedTeacherViewReqId = null;
    renderTeacherViewTab();
  });

  const btnFichaFromView = document.getElementById('btnOpenTeacherFichaFromView');
  if (btnFichaFromView) {
    btnFichaFromView.addEventListener('click', () => {
      if (ui.activeViewTeacherId) {
        openTeacherDetailModal(ui.activeViewTeacherId);
      }
    });
  }

  document.getElementById('btnToggleAvailabilityMode').addEventListener('click', () => {
    ui.availabilityEditMode = !ui.availabilityEditMode;
    if (ui.availabilityEditMode) ui.selectedTeacherViewReqId = null;
    renderTeacherViewTab();
  });

  document.getElementById('btnExitAvailabilityMode').addEventListener('click', () => {
    ui.availabilityEditMode = false;
    renderTeacherViewTab();
  });

  document.getElementById('teacherForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const id = document.getElementById('teacherIdInput').value;
    const otherLectivasEl = document.getElementById('teacherOtherLectivasInput');
    const nonTeachingEl = document.getElementById('teacherNonTeachingInput');

    const validation = validateTeacherPayload(
      {
        initials: document.getElementById('teacherInitialsInput').value,
        name: document.getElementById('teacherNameInput').value,
        specialty: document.getElementById('teacherSpecialtyInput').value,
        maxHours: document.getElementById('teacherMaxHoursInput').value,
        otherLectivasHours: otherLectivasEl ? otherLectivasEl.value : '0',
        sepHours: document.getElementById('teacherSepHoursInput').value,
        contractChrono: document.getElementById('teacherContractChronoInput').value,
        pieInfo: document.getElementById('teacherPieHoursInput').value,
        sepDetail: document.getElementById('teacherSepDetailInput').value,
        nonTeachingDetail: nonTeachingEl ? nonTeachingEl.value : '',
        color: document.getElementById('teacherColorInput').value
      },
      state.teachers,
      id
    );

    if (!validation.ok) {
      markFieldInvalid(validation.fieldId);
      showToast(`⚠️ ${validation.error}`, 'error');
      return;
    }

    const {
      initials,
      name,
      specialty,
      maxHours,
      otherLectivasHours,
      sepHours,
      contractChrono,
      pieInfo,
      sepDetail,
      nonTeachingDetail,
      color
    } = validation.data;

    pushUndoSnapshot();

    if (id) {
      const idx = state.teachers.findIndex((t) => t.id === id);
      if (idx !== -1) {
        state.teachers[idx] = {
          ...state.teachers[idx],
          initials,
          name,
          specialty,
          maxHours,
          otherLectivasHours,
          sepHours,
          contractChrono,
          pieInfo,
          sepDetail,
          nonTeachingDetail: nonTeachingDetail || state.teachers[idx].nonTeachingDetail || '',
          color
        };
        showToast('Profesor(a) actualizado(a).', 'success');
      }
    } else {
      state.teachers.push({
        id: uid('t'),
        initials,
        name,
        specialty,
        maxHours,
        otherLectivasHours,
        sepHours,
        contractChrono,
        pieInfo,
        sepDetail,
        nonTeachingDetail:
          nonTeachingDetail ||
          'Planificación 40% | Consejo Profesores | DPD Depto/ABP | DPD Evaluación Docente | Atención Apoderados',
        color
      });
      showToast('Profesor(a) agregado(a).', 'success');
    }

    resetTeacherForm();
    saveState();
    renderAll();
  });

  document.getElementById('btnCancelTeacherEdit').addEventListener('click', resetTeacherForm);
  document.getElementById('searchTeacherInput').addEventListener('input', renderTeachersManagementTab);

  // Modal Crear / Editar Profesor y Filtros Rápidos de Carga Docente
  const teacherFormModal = document.getElementById('teacherFormModal');
  const btnOpenNewTeacher = document.getElementById('btnOpenNewTeacherModal');
  const btnCloseTeacherForm = document.getElementById('btnCloseTeacherFormModal');
  if (btnOpenNewTeacher && teacherFormModal) {
    btnOpenNewTeacher.addEventListener('click', () => {
      resetTeacherForm();
      teacherFormModal.classList.remove('hidden');
      const iniInput = document.getElementById('teacherInitialsInput');
      if (iniInput) iniInput.focus();
    });
  }
  if (btnCloseTeacherForm) {
    btnCloseTeacherForm.addEventListener('click', resetTeacherForm);
  }
  if (teacherFormModal) {
    teacherFormModal.addEventListener('click', (e) => {
      if (e.target === teacherFormModal) resetTeacherForm();
    });
  }

  document.querySelectorAll('#workloadFilterBar .filter-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      ui.teacherWorkloadFilter = chip.dataset.filter || 'ALL';
      renderTeachersManagementTab();
    });
  });

  document.getElementById('courseForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const nameInput = document.getElementById('courseNameInput');
    const validation = validateCourseName(nameInput.value, state.courses, '', 'courseNameInput');
    if (!validation.ok) {
      markFieldInvalid(validation.fieldId);
      showToast(`⚠️ ${validation.error}`, 'error');
      return;
    }
    const name = validation.value;
    pushUndoSnapshot();
    const newCourse = { id: uid('c'), short: name.slice(0, 3), name };
    state.courses.push(newCourse);
    ui.selectedPlanCourseId = newCourse.id;
    ui.activeCourseId = newCourse.id;
    nameInput.value = '';
    saveState();
    renderAll();
    showToast(`Curso "${name}" creado.`, 'success');
  });

  ['reqSubjectInput', 'reqShortCodeInput'].forEach((fieldId) => {
    const el = document.getElementById(fieldId);
    if (el) {
      el.addEventListener('input', syncSecondTeacherFieldVisibility);
      el.addEventListener('change', syncSecondTeacherFieldVisibility);
    }
  });

  document.getElementById('requirementForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!ui.selectedPlanCourseId) {
      showToast('Primero selecciona o crea un curso.', 'warn');
      return;
    }
    const reqId = document.getElementById('reqIdInput').value;
    const roomInput = document.getElementById('reqRoomInput');
    const coTeacherEl = document.getElementById('reqCoTeacherSelect');

    const validation = validateRequirementPayload(
      {
        subject: document.getElementById('reqSubjectInput').value,
        shortCode: document.getElementById('reqShortCodeInput').value,
        teacherId: document.getElementById('reqTeacherSelect').value,
        coTeacherId: coTeacherEl ? coTeacherEl.value : '',
        hoursPerWeek: document.getElementById('reqHoursInput').value,
        room: roomInput ? roomInput.value : ''
      },
      state,
      ui.selectedPlanCourseId,
      reqId
    );

    if (!validation.ok) {
      markFieldInvalid(validation.fieldId);
      showToast(`⚠️ ${validation.error}`, 'error');
      return;
    }

    const { subject, shortCode, teacherId, coTeacherId, hoursPerWeek, room } = validation.data;

    // Si cambia el 1º docente encargado de bloques ya asignados, verificar si se producen topones
    if (reqId) {
      const prevReq = state.requirements.find((r) => r.id === reqId);
      if (prevReq && prevReq.teacherId !== teacherId) {
        let clashCount = 0;
        let unavailableCount = 0;
        for (const k in state.assignments) {
          const a = state.assignments[k];
          if (a.reqId !== reqId || a.teacherId !== prevReq.teacherId) continue;
          if (findTeacherConflict(teacherId, a.dayIndex, a.periodId, a.courseId)) clashCount++;
          if (isTeacherUnavailable(teacherId, a.dayIndex, a.periodId)) unavailableCount++;
        }
        if (clashCount > 0 || unavailableCount > 0) {
          const newT = state.teachers.find((t) => t.id === teacherId);
          const proceed = await askConfirmSwal({
            title: 'Aviso de topones al cambiar docente',
            html:
              `<p>Al asignar a <strong>${escapeHtml(newT ? newT.name : 'este docente')}</strong> se detectan:</p>` +
              `<ul style="text-align:left; margin:0.55rem 0 0.55rem 1.1rem; font-size:0.86rem;">` +
              (clashCount > 0 ? `<li>⚠️ <strong>${clashCount} topón(es)</strong> de horario con otro curso.</li>` : '') +
              (unavailableCount > 0
                ? `<li>🔒 <strong>${unavailableCount} bloque(s)</strong> marcados como No Disponible.</li>`
                : '') +
              `</ul>` +
              `<p style="font-size:0.84rem;">¿Deseas aplicar el cambio igualmente para ajustarlo después en el calendario?</p>`,
            icon: 'warning',
            confirmText: 'Sí, aplicar cambio',
            cancelText: 'Cancelar'
          });
          if (!proceed) return;
        }
      }
    }

    pushUndoSnapshot();

    if (reqId) {
      const idx = state.requirements.findIndex((r) => r.id === reqId);
      if (idx !== -1) {
        const prevReq = state.requirements[idx];
        const oldT1 = prevReq.teacherId;

        state.requirements[idx] = {
          ...prevReq,
          subject,
          shortCode,
          teacherId,
          secondTeacherId: null,
          coTeacherId: coTeacherId || null,
          hasConfiguredCoTeacher: Boolean(coTeacherId),
          hoursPerWeek,
          room,
          isManualPlan: true
        };

        for (const k in state.assignments) {
          const a = state.assignments[k];
          if (a.reqId !== reqId) continue;
          a.subject = subject;
          a.shortCode = shortCode;
          a.room = room;
          if (!coTeacherId) {
            a.coTeacherId = null;
          } else if (
            !findTeacherConflict(coTeacherId, a.dayIndex, a.periodId, a.courseId) &&
            !isTeacherUnavailable(coTeacherId, a.dayIndex, a.periodId)
          ) {
            a.coTeacherId = coTeacherId;
          }

          if (oldT1 !== teacherId && a.teacherId === oldT1) {
            a.teacherId = teacherId;
          }
        }
        showToast('Asignatura del curso actualizada.', 'success');
      }
    } else {
      state.requirements.push({
        id: uid('req'),
        courseId: ui.selectedPlanCourseId,
        subject,
        shortCode,
        teacherId,
        secondTeacherId: null,
        coTeacherId: coTeacherId || null,
        hasConfiguredCoTeacher: Boolean(coTeacherId),
        hoursPerWeek,
        room,
        isManualPlan: true
      });
      showToast('Asignatura agregada al plan del curso.', 'success');
    }

    resetRequirementForm();
    saveState();
    renderAll();
  });

  // Guardar nombre de curso y Profesor Jefe
  const btnSaveCourseMeta = document.getElementById('btnSaveCourseMeta');
  if (btnSaveCourseMeta) {
    btnSaveCourseMeta.addEventListener('click', () => {
      if (!ui.selectedPlanCourseId) return;
      const course = state.courses.find((c) => c.id === ui.selectedPlanCourseId);
      if (!course) return;
      const nameValidation = validateCourseName(
        document.getElementById('editCourseNameInput')?.value || '',
        state.courses,
        course.id,
        'editCourseNameInput'
      );
      if (!nameValidation.ok) {
        markFieldInvalid(nameValidation.fieldId);
        showToast(`⚠️ ${nameValidation.error}`, 'error');
        return;
      }
      const newName = nameValidation.value;
      const headTeacherId = document.getElementById('editCourseHeadTeacherSelect')?.value || '';
      const assistantName = String(document.getElementById('editCourseAssistantInput')?.value || '').trim().slice(0, 50);
      if (headTeacherId && !state.teachers.some((t) => t.id === headTeacherId)) {
        showToast('El profesor jefe seleccionado no es válido.', 'error');
        return;
      }
      pushUndoSnapshot();
      course.name = newName;
      course.short = newName.slice(0, 3);
      course.headTeacherId = headTeacherId || null;
      course.assistantName = assistantName;
      saveState();
      renderAll();
      showToast(`🏫 Curso "${newName}" actualizado (incluye Profesor Jefe y Asistente para vistas y PDF).`, 'success');
    });
  }

  // Copiar plan de estudio desde otro curso
  const btnCopyCoursePlan = document.getElementById('btnCopyCoursePlan');
  if (btnCopyCoursePlan) {
    btnCopyCoursePlan.addEventListener('click', async () => {
      const sourceCourseId = document.getElementById('selectCopyPlanSourceCourse')?.value || '';
      if (!sourceCourseId || !ui.selectedPlanCourseId) {
        showToast('Selecciona un curso de origen para copiar su plan de estudio.', 'warn');
        return;
      }
      const sourceCourse = state.courses.find((c) => c.id === sourceCourseId);
      const targetCourse = state.courses.find((c) => c.id === ui.selectedPlanCourseId);
      const sourceReqs = state.requirements.filter((r) => r.courseId === sourceCourseId);
      if (sourceReqs.length === 0) {
        showToast('El curso seleccionado no tiene asignaturas para copiar.', 'warn');
        return;
      }
      const proceed = await askConfirmSwal({
        title: 'Copiar Plan de Estudio',
        html: `¿Copiar las <strong>${sourceReqs.length} asignaturas</strong> desde <strong>${escapeHtml(
          sourceCourse ? sourceCourse.name : 'curso origen'
        )}</strong> hacia <strong>${escapeHtml(
          targetCourse ? targetCourse.name : 'este curso'
        )}</strong>?<br><small style="color:#64748b;">Se agregarán al plan de estudio actual del curso.</small>`,
        icon: 'question',
        confirmText: '📋 Sí, copiar plan',
        cancelText: 'Cancelar'
      });
      if (!proceed) return;
      pushUndoSnapshot();
      sourceReqs.forEach((sr) => {
        state.requirements.push({
          id: uid('req'),
          courseId: ui.selectedPlanCourseId,
          subject: sr.subject,
          shortCode: sr.shortCode,
          teacherId: sr.teacherId,
          secondTeacherId: null,
          coTeacherId: sr.coTeacherId || null,
          hasConfiguredCoTeacher: Boolean(sr.coTeacherId),
          fixedDayIndex: sr.fixedDayIndex ?? null,
          hoursPerWeek: sr.hoursPerWeek,
          room: sr.room || '',
          isManualPlan: true
        });
      });
      saveState();
      renderAll();
      showToast(`📋 Plan de ${sourceReqs.length} asignaturas copiado correctamente.`, 'success');
    });
  }

  // Buscador de Reemplazos (Profesores Libres)
  const freeTeachersModal = document.getElementById('freeTeachersModal');
  const closeFreeTeachersModal = () => {
    if (freeTeachersModal) freeTeachersModal.classList.add('hidden');
  };
  ['btnOpenFreeTeachersPanorama', 'btnOpenFreeTeachersFromView', 'btnOpenFreeTeachersCourse'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('click', openFreeTeachersModal);
  });
  const btnCloseFreeT = document.getElementById('btnCloseFreeTeachersModal');
  const btnCancelFreeT = document.getElementById('btnCancelFreeTeachersModal');
  if (btnCloseFreeT) btnCloseFreeT.addEventListener('click', closeFreeTeachersModal);
  if (btnCancelFreeT) btnCancelFreeT.addEventListener('click', closeFreeTeachersModal);
  if (freeTeachersModal) {
    freeTeachersModal.addEventListener('click', (e) => {
      if (e.target === freeTeachersModal) closeFreeTeachersModal();
    });
  }
  const freeDaySel = document.getElementById('freeSearchDaySelect');
  const freePeriodSel = document.getElementById('freeSearchPeriodSelect');
  if (freeDaySel) freeDaySel.addEventListener('change', renderFreeTeachersResults);
  if (freePeriodSel) freePeriodSel.addEventListener('change', renderFreeTeachersResults);

  // Planificador de Licencias (varios días) dentro del modal de Reemplazos
  document.querySelectorAll('#replacementModeTabs .modal-mode-tab').forEach((tabBtn) => {
    tabBtn.addEventListener('click', () => {
      setReplacementModalMode(tabBtn.dataset.repMode);
    });
  });
  const leaveTeacherSel = document.getElementById('leaveTeacherSelect');
  if (leaveTeacherSel) {
    leaveTeacherSel.addEventListener('change', () => renderLeaveReplacementPlan());
  }
  document.querySelectorAll('#leaveDaysPills input[type="checkbox"]').forEach((chk) => {
    chk.addEventListener('change', () => renderLeaveReplacementPlan());
  });
  const btnLeaveAllDays = document.getElementById('btnLeaveSelectAllDays');
  if (btnLeaveAllDays) {
    btnLeaveAllDays.addEventListener('click', () => {
      const checks = [...document.querySelectorAll('#leaveDaysPills input[type="checkbox"]')];
      const allChecked = checks.every((c) => c.checked);
      checks.forEach((c) => {
        c.checked = !allChecked;
      });
      renderLeaveReplacementPlan();
    });
  }
  const btnCopyLeaveWA = document.getElementById('btnCopyLeavePlanWhatsApp');
  if (btnCopyLeaveWA) {
    btnCopyLeaveWA.addEventListener('click', copyLeaveReplacementPlanWhatsApp);
  }

  // Compartir horarios por WhatsApp
  const btnShareCourseWA = document.getElementById('btnShareCourseWhatsApp');
  if (btnShareCourseWA) {
    btnShareCourseWA.addEventListener('click', () => shareScheduleViaWhatsApp('course'));
  }
  const btnShareTeacherWA = document.getElementById('btnShareTeacherWhatsApp');
  if (btnShareTeacherWA) {
    btnShareTeacherWA.addEventListener('click', () => shareScheduleViaWhatsApp('teacher'));
  }

  document.getElementById('btnCancelReqEdit').addEventListener('click', resetRequirementForm);

  document.getElementById('periodForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const validation = validatePeriodPayload(
      {
        label: document.getElementById('periodLabelInput').value,
        start: document.getElementById('periodStartInput').value,
        end: document.getElementById('periodEndInput').value,
        type: document.getElementById('periodTypeSelect').value
      },
      state.periods
    );
    if (!validation.ok) {
      markFieldInvalid(validation.fieldId);
      showToast(`⚠️ ${validation.error}`, 'error');
      return;
    }

    const { label, start, end, type } = validation.data;
    pushUndoSnapshot();
    state.periods.push({
      id: uid('p'),
      label,
      start,
      end,
      friStart: type === 'class_mon_thu' ? '—' : start,
      friEnd: type === 'class_mon_thu' ? '—' : end,
      type
    });
    document.getElementById('periodLabelInput').value = '';
    saveState();
    renderAll();
    showToast('Bloque horario agregado.', 'success');
  });

  document.getElementById('btnCloseModal').addEventListener('click', closeQuickAssignModal);
  document.getElementById('btnModalCancel').addEventListener('click', closeQuickAssignModal);
  const cellAssignModal = document.getElementById('cellAssignModal');
  if (cellAssignModal) {
    cellAssignModal.addEventListener('click', (e) => {
      if (e.target === cellAssignModal) closeQuickAssignModal();
    });
  }
  const modalDirectSubjSel = document.getElementById('modalDirectSubjectSelect');
  if (modalDirectSubjSel) {
    modalDirectSubjSel.addEventListener('change', populateDirectModalTeachers);
  }
  const modalDirectTeacherSel = document.getElementById('modalDirectTeacherSelect');
  if (modalDirectTeacherSel) {
    modalDirectTeacherSel.addEventListener('change', () => {
      const coSel = document.getElementById('modalDirectCoTeacherSelect');
      if (coSel && coSel.value === modalDirectTeacherSel.value) {
        coSel.value = '';
        if (typeof refreshAllRichSelects === 'function') refreshAllRichSelects();
      }
      updateDirectModalDoubleBlockUI();
    });
  }
  const modalDirectCoSel = document.getElementById('modalDirectCoTeacherSelect');
  if (modalDirectCoSel) {
    modalDirectCoSel.addEventListener('change', updateDirectModalDoubleBlockUI);
  }
  const btnModalDirectAssign = document.getElementById('btnModalDirectAssign');
  if (btnModalDirectAssign) {
    btnModalDirectAssign.addEventListener('click', () => {
      if (!ui.modalTargetSlot) return;
      const { courseId, dayIndex, periodId } = ui.modalTargetSlot;
      const subjVal = document.getElementById('modalDirectSubjectSelect')?.value || '';
      const teacherVal = document.getElementById('modalDirectTeacherSelect')?.value || '';
      const coTeacherVal = document.getElementById('modalDirectCoTeacherSelect')?.value || '';
      const wantDouble = Boolean(document.getElementById('modalDirectDoubleBlock')?.checked);
      const nextPeriod = wantDouble ? getNextAvailableClassPeriod(courseId, dayIndex, periodId) : null;

      if (
        assignDirectCourseSubjectTeacher(
          courseId,
          dayIndex,
          periodId,
          subjVal,
          teacherVal,
          '',
          coTeacherVal || null
        )
      ) {
        if (nextPeriod) {
          const okSecond = assignDirectCourseSubjectTeacher(
            courseId,
            dayIndex,
            nextPeriod.id,
            subjVal,
            teacherVal,
            '',
            coTeacherVal || null
          );
          if (okSecond) {
            showToast(`⚡ Doble bloque asignado (${nextPeriod.label} incluido).`, 'success');
          }
        }
        closeQuickAssignModal();
        renderAll();
      }
    });
  }
  document.getElementById('btnModalClearCell').addEventListener('click', () => {
    if (ui.modalTargetSlot) {
      removeSlotAssignment(
        ui.modalTargetSlot.courseId,
        ui.modalTargetSlot.dayIndex,
        ui.modalTargetSlot.periodId
      );
      closeQuickAssignModal();
      renderAll();
    }
  });

  // Modal para ubicar clase directamente desde el Horario por Profesor
  const teacherSlotModal = document.getElementById('teacherSlotAssignModal');
  const btnCloseTSModal = document.getElementById('btnCloseTeacherSlotModal');
  const btnCancelTSModal = document.getElementById('btnCancelTeacherSlotModal');
  const tsCourseSel = document.getElementById('teacherSlotCourseSelect');
  const btnConfirmTSAssign = document.getElementById('btnConfirmTeacherSlotAssign');
  if (btnCloseTSModal) btnCloseTSModal.addEventListener('click', closeTeacherSlotAssignModal);
  if (btnCancelTSModal) btnCancelTSModal.addEventListener('click', closeTeacherSlotAssignModal);
  if (teacherSlotModal) {
    teacherSlotModal.addEventListener('click', (e) => {
      if (e.target === teacherSlotModal) closeTeacherSlotAssignModal();
    });
  }
  if (tsCourseSel) {
    tsCourseSel.addEventListener('change', populateTeacherSlotModalSubjects);
  }
  if (btnConfirmTSAssign) {
    btnConfirmTSAssign.addEventListener('click', () => {
      if (!ui.teacherViewModalSlot) return;
      const cVal = document.getElementById('teacherSlotCourseSelect')?.value || '';
      const sVal = document.getElementById('teacherSlotSubjectSelect')?.value || '';
      const { teacherId, dayIndex, periodId } = ui.teacherViewModalSlot;
      const existing = state.assignments[slotKey(cVal, dayIndex, periodId)];

      // Si el curso ya tiene un titular en ese bloque y corresponde a Co-docencia (3º-4º Leng/Mat o EF), sumar como co-docente
      if (
        existing &&
        existing.teacherId !== teacherId &&
        existing.reqId &&
        existing.reqId === sVal &&
        (canCourseSubjectHaveCoTeacher34(cVal, existing.subject, existing.shortCode) || existing.shortCode === 'EF')
      ) {
        if (assignRequirementToSlot(cVal, dayIndex, periodId, existing.reqId, false, existing.teacherId, teacherId)) {
          closeTeacherSlotAssignModal();
          renderAll();
        }
        return;
      }

      if (
        assignDirectCourseSubjectTeacher(
          cVal,
          dayIndex,
          periodId,
          sVal,
          teacherId
        )
      ) {
        closeTeacherSlotAssignModal();
        renderAll();
      }
    });
  }

  const teacherDetailModal = document.getElementById('teacherDetailModal');
  document.getElementById('btnCloseTeacherDetail').addEventListener('click', () => {
    teacherDetailModal.classList.add('hidden');
  });
  document.getElementById('btnCloseTeacherDetailFooter').addEventListener('click', () => {
    teacherDetailModal.classList.add('hidden');
  });
  if (teacherDetailModal) {
    teacherDetailModal.addEventListener('click', (e) => {
      if (e.target === teacherDetailModal) teacherDetailModal.classList.add('hidden');
    });
  }

  const btnLoadBase = document.getElementById('btnLoadBaseSchedule');
  if (btnLoadBase) {
    btnLoadBase.addEventListener('click', () => {
      closeSettingsModal();
      if (typeof applyOfficial2027Preset === 'function') {
        applyOfficial2027Preset(true);
      }
    });
  }

  document.getElementById('btnResetYearData').addEventListener('click', async () => {
    closeSettingsModal();
    const proceed = await askConfirmSwal({
      title: `¿Vaciar horario y listas (${currentSchoolYear})?`,
      html: `Se dejarán en cero (<strong>0/38 bloques</strong>) los horarios y listas de asignaturas del año <strong>${escapeHtml(
        currentSchoolYear
      )}</strong>, conservando la nómina oficial de profesores, cursos, jefaturas y asistentes.`,
      icon: 'warning',
      confirmText: '🧹 Sí, vaciar a cero',
      cancelText: 'Cancelar',
      danger: true
    });
    if (!proceed) return;
    pushUndoSnapshot();
    state = getInstitutionalBaseData(false, false);
    state.updatedAt = Date.now();
    state.clientId = CLIENT_SESSION_ID;
    saveState();
    renderAll(true);
    showToast(`🧹 Horario y listas (${currentSchoolYear}) vaciados a cero. Presiona "💾 Guardar Cambios" para confirmar en la Base de Datos.`, 'info');
  });

  const btnSaveChanges = document.getElementById('btnSaveChanges');
  if (btnSaveChanges) {
    btnSaveChanges.addEventListener('click', () => {
      commitSaveToDatabase();
    });
  }

  window.addEventListener('keydown', (e) => {
    const tag = (e.target && e.target.tagName ? e.target.tagName : '').toUpperCase();
    const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (e.target && e.target.isContentEditable);

    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
      e.preventDefault();
      commitSaveToDatabase();
    } else if (!isTyping && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      if (e.shiftKey) {
        performRedo();
      } else {
        performUndo();
      }
    } else if (!isTyping && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
      e.preventDefault();
      performRedo();
    } else if (e.key === 'Escape') {
      closeAllDropdowns();
      closeQuickAssignModal();
      closeTeacherSlotAssignModal();
      closeSettingsModal();
      closeHelpModal();
      closeTeacherHoursModal();
      const tdModal = document.getElementById('teacherDetailModal');
      if (tdModal) tdModal.classList.add('hidden');
      const cModal = document.getElementById('cloudConfigModal');
      if (cModal) cModal.classList.add('hidden');
      const nyModal = document.getElementById('newSchoolYearModal');
      if (nyModal) nyModal.classList.add('hidden');
      const ftModal = document.getElementById('freeTeachersModal');
      if (ftModal) ftModal.classList.add('hidden');
      const tfModal = document.getElementById('teacherFormModal');
      if (tfModal) tfModal.classList.add('hidden');
      closePdfExportModal();
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && isAuthenticated()) {
      checkCloudAndPullIfNeeded(currentSchoolYear);
      syncAvailableYearsFromCloud();
    }
  });

  // Eventos de Base de Datos en la Nube y Seguridad (Firebase Auth + Realtime Database)
  const cloudModal = document.getElementById('cloudConfigModal');
  const inputFirebaseUrl = document.getElementById('inputFirebaseDbUrl');
  const inputFirebaseApiKey = document.getElementById('inputFirebaseApiKey');

  const openCloudModal = () => {
    if (!cloudModal) return;
    if (inputFirebaseUrl) {
      inputFirebaseUrl.value = getActiveFirebaseUrl();
    }
    if (inputFirebaseApiKey) {
      inputFirebaseApiKey.value = getActiveFirebaseApiKey();
    }
    updateCloudStatusUI(getActiveFirebaseUrl() ? 'connected' : 'disconnected');
    cloudModal.classList.remove('hidden');
  };

  const closeCloudModal = () => {
    if (cloudModal) cloudModal.classList.add('hidden');
  };

  const btnOpenCloud = document.getElementById('btnOpenCloudModal');
  if (btnOpenCloud) {
    btnOpenCloud.addEventListener('click', () => {
      closeSettingsModal();
      openCloudModal();
    });
  }

  const btnCloseCloud = document.getElementById('btnCloseCloudModal');
  if (btnCloseCloud) btnCloseCloud.addEventListener('click', closeCloudModal);

  const btnCancelCloud = document.getElementById('btnCancelCloudModal');
  if (btnCancelCloud) btnCancelCloud.addEventListener('click', closeCloudModal);

  if (cloudModal) {
    cloudModal.addEventListener('click', (e) => {
      if (e.target === cloudModal) closeCloudModal();
    });
  }

  const btnCopyRules = document.getElementById('btnCopySecurityRules');
  if (btnCopyRules) {
    btnCopyRules.addEventListener('click', async () => {
      const codeEl = document.getElementById('firebaseSecureRulesCode');
      if (!codeEl) return;
      try {
        await navigator.clipboard.writeText(codeEl.textContent);
        showToast('📋 Reglas seguras copiadas al portapapeles. Pégalas en Firebase Console ➔ Reglas.', 'success');
      } catch (err) {
        showToast('Selecciona el texto del recuadro negro y cópialo con Ctrl+C.', 'info');
      }
    });
  }

  const btnSaveCloud = document.getElementById('btnSaveCloudUrl');
  if (btnSaveCloud) {
    btnSaveCloud.addEventListener('click', async () => {
      const rawUrl = (inputFirebaseUrl ? inputFirebaseUrl.value : '').trim();
      const rawApiKey = (inputFirebaseApiKey ? inputFirebaseApiKey.value : '').trim();
      if (!rawUrl || !isValidHttpsUrl(rawUrl)) {
        markFieldInvalid('inputFirebaseDbUrl');
        showToast('⚠️ Ingresa una URL HTTPS válida de Firebase Realtime Database (ej. https://...firebaseio.com).', 'error');
        return;
      }
      if (rawApiKey && !/^AIza[0-9A-Za-z_-]{20,}$/.test(rawApiKey)) {
        markFieldInvalid('inputFirebaseApiKey');
        showToast('⚠️ La Firebase Web API Key no tiene un formato válido (debe comenzar con AIza...).', 'error');
        return;
      }
      const cleaned = rawUrl.replace(/\/+$/, '').replace(/\.json$/i, '');
      localStorage.setItem(FIREBASE_URL_STORAGE_KEY, cleaned);
      if (rawApiKey) {
        localStorage.setItem(FIREBASE_API_KEY_STORAGE_KEY, rawApiKey);
        const loginApiKeyInput = document.getElementById('authLoginApiKeyInput');
        if (loginApiKeyInput) loginApiKeyInput.value = rawApiKey;
      }
      const ok = await pullStateFromCloud(currentSchoolYear, { force: true, silent: false });
      if (ok) {
        showToast('🔒 Base de datos en la nube conectada y sincronizada de forma segura.', 'success');
        closeCloudModal();
      } else {
        showToast('⚠️ No se pudo sincronizar. Verifica tu sesión y las Reglas de Seguridad.', 'error');
      }
    });
  }

  const btnForcePull = document.getElementById('btnForcePullCloud');
  if (btnForcePull) {
    btnForcePull.addEventListener('click', async () => {
      if (!getActiveFirebaseUrl()) {
        showToast('Primero ingresa y guarda la URL de la base de datos.', 'warn');
        return;
      }
      await pullStateFromCloud(currentSchoolYear, { force: true, silent: false });
    });
  }

  const btnDisconnectCloud = document.getElementById('btnDisconnectCloud');
  if (btnDisconnectCloud) {
    btnDisconnectCloud.addEventListener('click', () => {
      localStorage.removeItem(FIREBASE_URL_STORAGE_KEY);
      if (inputFirebaseUrl) inputFirebaseUrl.value = getActiveFirebaseUrl();
      showToast('URL restablecida al valor institucional por defecto.', 'info');
    });
  }

  // ==================== EVENTOS DE LOGIN, SESIÓN Y PROTECCIÓN ====================
  const authForm = document.getElementById('authLoginForm');
  const emailInput = document.getElementById('authEmailInput');
  const pwdInput = document.getElementById('authPasswordInput');
  const rememberCheck = document.getElementById('authRememberSession');
  const btnSubmitLogin = document.getElementById('btnSubmitLogin');
  const btnTogglePwd = document.getElementById('btnTogglePasswordView');
  const btnForgotPwd = document.getElementById('btnForgotPassword');
  const btnSaveLoginApiKey = document.getElementById('btnSaveLoginApiKey');
  const authLoginApiKeyInput = document.getElementById('authLoginApiKeyInput');
  const btnLogout = document.getElementById('btnLogout');

  if (authLoginApiKeyInput) {
    authLoginApiKeyInput.value = getActiveFirebaseApiKey();
  }

  if (btnSaveLoginApiKey) {
    btnSaveLoginApiKey.addEventListener('click', () => {
      const val = (authLoginApiKeyInput ? authLoginApiKeyInput.value : '').trim();
      if (!val) {
        showAuthAlert('Ingresa una Web API Key válida (comienza con AIzaSy...).', 'error');
        return;
      }
      localStorage.setItem(FIREBASE_API_KEY_STORAGE_KEY, val);
      showAuthAlert('✅ Firebase Web API Key guardada en este navegador. Ahora puedes iniciar sesión.', 'info');
      const details = document.getElementById('authApiConfigDetails');
      if (details) details.open = false;
    });
  }

  if (btnTogglePwd && pwdInput) {
    btnTogglePwd.addEventListener('click', () => {
      const isPwd = pwdInput.type === 'password';
      pwdInput.type = isPwd ? 'text' : 'password';
      btnTogglePwd.textContent = isPwd ? '🙈 Ocultar' : '👁️ Mostrar';
    });
  }

  if (btnForgotPwd) {
    btnForgotPwd.addEventListener('click', async () => {
      const email = (emailInput ? emailInput.value : '').trim();
      if (!email || !isValidEmail(email)) {
        showAuthAlert('Escribe un correo institucional válido arriba para enviarte el enlace de recuperación.', 'error');
        markFieldInvalid('authEmailInput');
        return;
      }
      try {
        showAuthAlert('Enviando correo de recuperación...', 'info');
        await sendPasswordResetEmail(email);
        showAuthAlert(`📧 Se envió un enlace de restablecimiento de contraseña a ${email}. Revisa tu bandeja de entrada.`, 'info');
      } catch (err) {
        showAuthAlert(err.message || 'No se pudo enviar el correo de recuperación.', 'error');
      }
    });
  }

  if (authForm) {
    authForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      showAuthAlert('');

      // Si el usuario escribió la API Key en el campo desplegable sin presionar "Guardar API Key", la guardamos automáticamente
      if (authLoginApiKeyInput && authLoginApiKeyInput.value.trim()) {
        localStorage.setItem(FIREBASE_API_KEY_STORAGE_KEY, authLoginApiKeyInput.value.trim());
      }

      const email = (emailInput ? emailInput.value : '').trim();
      const password = pwdInput ? pwdInput.value : '';
      const remember = rememberCheck ? rememberCheck.checked : true;

      if (!email || !isValidEmail(email)) {
        showAuthAlert('Ingresa un correo electrónico institucional válido.', 'error');
        markFieldInvalid('authEmailInput');
        return;
      }
      if (!password || password.length < 6) {
        showAuthAlert('La contraseña debe tener al menos 6 caracteres.', 'error');
        markFieldInvalid('authPasswordInput');
        return;
      }

      try {
        if (btnSubmitLogin) {
          btnSubmitLogin.disabled = true;
          btnSubmitLogin.textContent = '⏳ Verificando credenciales...';
        }
        await signInWithEmailPassword(email, password, remember);
        unlockApplicationUI();
        showToast(`🔓 Bienvenido(a), ${email}`, 'success');
      } catch (err) {
        showAuthAlert(err.message || 'Error al iniciar sesión.', 'error');
      } finally {
        if (btnSubmitLogin) {
          btnSubmitLogin.disabled = false;
          btnSubmitLogin.textContent = '🔐 Iniciar Sesión Segura';
        }
      }
    });
  }

  if (btnLogout) {
    btnLogout.addEventListener('click', async () => {
      if (hasUnsavedChanges) {
        const confirmExit = await askConfirmSwal({
          title: 'Cambios sin guardar',
          html: 'Tienes cambios pendientes que aún no se han guardado en la Base de Datos. ¿Deseas cerrar sesión de todas formas?',
          icon: 'warning',
          confirmText: '🚪 Cerrar sesión sin guardar',
          cancelText: 'Volver y guardar',
          danger: true
        });
        if (!confirmExit) return;
      }
      lockApplicationUI('Has cerrado tu sesión de forma segura.');
    });
  }

  // Monitoreo de actividad para cierre automático de sesión por inactividad (60 min) y sincronización al volver a la pestaña
  ['mousemove', 'keydown', 'click', 'touchstart'].forEach((evtName) => {
    window.addEventListener(evtName, () => {
      if (isAuthenticated()) {
        resetInactivityWatchdog();
      }
    }, { passive: true });
  });

  window.addEventListener('focus', () => {
    if (isAuthenticated() && getActiveFirebaseUrl() && !isPushingToCloud && !hasUnsavedChanges) {
      pullStateFromCloud(currentSchoolYear, { force: false, silent: true });
    }
  });

  window.addEventListener('beforeunload', (e) => {
    if (hasUnsavedChanges) {
      e.preventDefault();
      e.returnValue = '';
    }
  });

  document.getElementById('btnExportCSV').addEventListener('click', exportToCSV);
  document.getElementById('btnExportJSON').addEventListener('click', exportToJSON);
  document.getElementById('inputImportJSON').addEventListener('change', (e) => {
    if (e.target.files && e.target.files[0]) {
      importFromJSON(e.target.files[0]);
      e.target.value = '';
    }
  });

  // ==================== EVENTOS DEL CENTRO DE EXPORTACIÓN PDF OFICIAL ====================
  const btnPrint = document.getElementById('btnPrint');
  if (btnPrint) {
    btnPrint.addEventListener('click', () => openPdfExportModal());
  }

  const pdfModal = document.getElementById('pdfExportModal');
  const btnClosePdfModal = document.getElementById('btnClosePdfModal');
  const btnCancelPdfModal = document.getElementById('btnCancelPdfModal');
  const pdfDocTypeSelect = document.getElementById('pdfDocTypeSelect');
  const btnExecutePdfDownload = document.getElementById('btnExecutePdfDownload');
  const btnPreviewPdf = document.getElementById('btnPreviewPdf');

  if (btnClosePdfModal) btnClosePdfModal.addEventListener('click', closePdfExportModal);
  if (btnCancelPdfModal) btnCancelPdfModal.addEventListener('click', closePdfExportModal);
  if (pdfModal) {
    pdfModal.addEventListener('click', (e) => {
      if (e.target === pdfModal) closePdfExportModal();
    });
  }
  if (pdfDocTypeSelect) {
    pdfDocTypeSelect.addEventListener('change', updatePdfModalSubOptions);
  }
  if (btnExecutePdfDownload) {
    btnExecutePdfDownload.addEventListener('click', () => generateInstitutionalPdf('download'));
  }
  if (btnPreviewPdf) {
    btnPreviewPdf.addEventListener('click', () => generateInstitutionalPdf('preview'));
  }
}

async function bootstrapAuthAndApp() {
  initEventListeners();

  const stored = loadStoredAuthSession();
  if (stored && stored.idToken && stored.refreshToken) {
    authSession = stored;
    // Desbloquear de inmediato la interfaz para evitar cualquier parpadeo de la pantalla de login
    unlockApplicationUI();

    // Validar o renovar el token en segundo plano sin interrumpir la experiencia de usuario
    ensureValidIdToken().catch((err) => {
      console.warn('La sesión guardada expiró o fue revocada:', err);
      const isNetworkError = err && (err.name === 'TypeError' || String(err.message).toLowerCase().includes('fetch'));
      if (!isNetworkError) {
        lockApplicationUI('🔒 Tu sesión ha expirado o fue revocada. Por favor, ingresa tus credenciales nuevamente.');
      }
    });
    return;
  }

  lockApplicationUI();
}

document.addEventListener('DOMContentLoaded', () => {
  bootstrapAuthAndApp();
});

