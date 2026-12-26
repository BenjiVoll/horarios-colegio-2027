/* ==========================================================================
   PERSISTENCIA DINÁMICA EN LA NUBE (FIREBASE) Y POR AÑO ESCOLAR
   ========================================================================== */
function sanitizeLegacyDirectivaNotes(teachersList) {
  if (!Array.isArray(teachersList)) return;
  const legacyPattern = /\s*Se ubican \d+h en horario \(\d+h pendientes para directiva[^)]*\)\.?/gi;
  teachersList.forEach((t) => {
    if (t && typeof t.sepDetail === 'string' && legacyPattern.test(t.sepDetail)) {
      t.sepDetail = t.sepDetail.replace(legacyPattern, '').trim();
    }
  });
}

function updateCloudStatusUI(status, customMessage = '') {
  const dot = document.getElementById('cloudStatusDot');
  const text = document.getElementById('cloudStatusText');
  const banner = document.getElementById('cloudModalStatusDetail');
  if (!dot || !text) return;

  dot.className = 'cloud-dot';
  if (status === 'connected') {
    dot.classList.add('connected');
    text.textContent = customMessage || '🔒 Nube Protegida';
    if (banner) {
      banner.textContent = `Conectado con autenticación segura (${authSession ? authSession.email : 'Token activo'}) en ${getActiveFirebaseUrl()}`;
    }
  } else if (status === 'syncing') {
    dot.classList.add('syncing');
    text.textContent = customMessage || '☁️ Guardando...';
  } else if (status === 'error') {
    dot.classList.add('error');
    text.textContent = customMessage || '☁️ Error de Nube';
    if (banner) {
      banner.textContent = 'No se pudo sincronizar. Verifica tu sesión activa y las Reglas de Seguridad en Firebase.';
    }
  } else {
    dot.classList.add('disconnected');
    text.textContent = '☁️ Configurar Base de Datos';
    if (banner) banner.textContent = 'Sin conexión a la nube — Configura la URL y API Key de Firebase.';
  }
}

async function pushStateToCloud(year = currentSchoolYear) {
  if (!isAuthenticated()) {
    lockApplicationUI('Debes iniciar sesión para guardar cambios en la base de datos.');
    return false;
  }

  const endpoint = getCloudEndpoint(year);
  if (!endpoint) {
    updateCloudStatusUI('disconnected');
    return false;
  }

  try {
    isPushingToCloud = true;
    updateCloudStatusUI('syncing', '☁️ Guardando...');
    const payload = {
      ...state,
      updatedAt: state.updatedAt || Date.now(),
      updatedBy: authSession ? authSession.email : 'authenticated_user',
      clientId: CLIENT_SESSION_ID
    };

    const res = await authenticatedDatabaseFetch(endpoint, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }

    const pushedAt = Number(payload.updatedAt || Date.now());
    lastSyncedUpdatedAt = pushedAt;
    // Solo sobrescribir state.updatedAt si el usuario no realizó una edición concurrente mientras subía
    if (!state.updatedAt || Number(state.updatedAt) <= pushedAt) {
      state.updatedAt = pushedAt;
    }
    state.updatedBy = payload.updatedBy;
    updateAuditStatusUI();
    updateCloudStatusUI('connected', '🔒 Nube Sincronizada');
    return true;
  } catch (err) {
    console.error('Error al guardar en Firebase:', err);
    updateCloudStatusUI('error', '☁️ Error al guardar');
    return false;
  } finally {
    isPushingToCloud = false;
  }
}

function updateSaveButtonUI(savingState = null) {
  const btn = document.getElementById('btnSaveChanges');
  if (!btn) return;
  if (savingState === 'saving') {
    btn.className = 'btn btn-save-db btn-sm unsaved';
    btn.innerHTML = '☁️ Guardando...';
    return;
  }
  if (hasUnsavedChanges) {
    btn.className = 'btn btn-save-db btn-sm unsaved';
    btn.innerHTML = '💾 Guardar Cambios <small>(Sin guardar)</small>';
  } else {
    btn.className = 'btn btn-save-db btn-sm saved';
    btn.innerHTML = '✅ Guardado';
  }
}

function clearLocalDraftFlag(year = currentSchoolYear) {
  try {
    if (typeof getDraftFlagKeyForYear === 'function') {
      localStorage.removeItem(getDraftFlagKeyForYear(year));
    }
  } catch (e) {
    // noop
  }
}

function cancelPendingAutoSave() {
  if (autoSaveTimer) {
    clearTimeout(autoSaveTimer);
    autoSaveTimer = null;
  }
}

function scheduleAutoSaveToCloud() {
  cancelPendingAutoSave();
  if (!isAuthenticated() || !getActiveFirebaseUrl()) return;
  const targetYear = currentSchoolYear;
  autoSaveTimer = setTimeout(() => {
    autoSaveTimer = null;
    autoSaveToCloud(targetYear);
  }, 2600);
}

async function autoSaveToCloud(expectedYear = currentSchoolYear) {
  if (!isAuthenticated() || !getActiveFirebaseUrl()) return;
  if (expectedYear !== currentSchoolYear || !hasUnsavedChanges || isPushingToCloud) return;

  try {
    // Verificar rápidamente si otro usuario publicó cambios más recientes antes de autoguardar
    const tsEndpoint = getCloudUpdatedAtEndpoint(expectedYear);
    if (tsEndpoint && lastSyncedUpdatedAt > 0) {
      const checkRes = await authenticatedDatabaseFetch(tsEndpoint, { cache: 'no-store' }, `t=${Date.now()}`);
      if (checkRes.ok) {
        const remoteUpdatedAt = Number(await checkRes.json()) || 0;
        if (remoteUpdatedAt > lastSyncedUpdatedAt) {
          showToast(
            '⚠️ Otro usuario guardó cambios recientes en la nube. Presiona "💾 Guardar Cambios" para revisar antes de subir.',
            'warn'
          );
          return;
        }
      }
    }

    const snapshotUpdatedAt = Number(state.updatedAt || 0);
    updateSaveButtonUI('saving');
    const ok = await pushStateToCloud(expectedYear);
    if (ok && expectedYear === currentSchoolYear) {
      const hadConcurrentEdit = Number(state.updatedAt || 0) > snapshotUpdatedAt;
      if (!hadConcurrentEdit) {
        hasUnsavedChanges = false;
        clearLocalDraftFlag(expectedYear);
        try {
          localStorage.setItem(getStorageKeyForYear(expectedYear), JSON.stringify(state));
        } catch (e) {
          // noop
        }
        updateSaveButtonUI();
      } else {
        // El usuario siguió editando mientras se subía: conservar cambios sin guardar y reprogramar
        hasUnsavedChanges = true;
        updateSaveButtonUI();
        scheduleAutoSaveToCloud();
      }
    } else {
      updateSaveButtonUI();
    }
  } catch (err) {
    console.warn('Autoguardado en pausa (borrador local intacto):', err);
    updateSaveButtonUI();
  }
}

async function commitSaveToDatabase() {
  if (!isAuthenticated()) {
    lockApplicationUI('Debes iniciar sesión para guardar cambios.');
    return;
  }
  cancelPendingAutoSave();

  state.updatedAt = Date.now();
  state.clientId = CLIENT_SESSION_ID;
  try {
    localStorage.setItem(getStorageKeyForYear(currentSchoolYear), JSON.stringify(state));
  } catch (err) {
    console.error('Error al guardar en almacenamiento local:', err);
  }
  updateGlobalCounters();

  if (getActiveFirebaseUrl()) {
    // Protección contra sobrescritura: verificar si otro usuario guardó cambios más recientes en la nube
    try {
      const endpoint = getCloudEndpoint(currentSchoolYear);
      const checkRes = await authenticatedDatabaseFetch(endpoint, { cache: 'no-store' }, `t=${Date.now()}`);
      if (checkRes.ok) {
        const remote = await checkRes.json();
        const remoteUpdatedAt = Number(remote?.updatedAt || 0);
        if (
          remote &&
          remoteUpdatedAt > lastSyncedUpdatedAt &&
          remote.clientId &&
          remote.clientId !== CLIENT_SESSION_ID
        ) {
          const who = remote.updatedBy || 'otro usuario';
          const when = new Date(remoteUpdatedAt).toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' });
          const proceed = await askConfirmSwal({
            title: 'Cambios más recientes en la nube',
            html:
              `<p><strong>${escapeHtml(who)}</strong> guardó cambios en la nube a las <strong>${escapeHtml(when)}</strong> mientras editabas.</p>` +
              `<ul style="text-align:left; margin:0.65rem 0 0 1.1rem; font-size:0.86rem; line-height:1.45;">` +
              `<li><strong>Sobrescribir nube:</strong> sube tu versión actual a la Base de Datos.</li>` +
              `<li><strong>Cancelar:</strong> conserva tus cambios locales para revisar o descargar primero.</li>` +
              `</ul>`,
            icon: 'warning',
            confirmText: '☁️ Sobrescribir la nube',
            cancelText: 'Cancelar y revisar',
            danger: true
          });
          if (!proceed) {
            showToast('Guardado en la nube cancelado para evitar sobrescritura.', 'warn');
            return;
          }
        }
      }
    } catch (checkErr) {
      console.warn('No se pudo verificar versión remota antes de guardar:', checkErr);
    }

    const targetYear = currentSchoolYear;
    const snapshotUpdatedAt = Number(state.updatedAt || 0);
    updateSaveButtonUI('saving');
    const ok = await pushStateToCloud(targetYear);
    if (ok && targetYear === currentSchoolYear) {
      const hadConcurrentEdit = Number(state.updatedAt || 0) > snapshotUpdatedAt;
      if (!hadConcurrentEdit) {
        hasUnsavedChanges = false;
        clearLocalDraftFlag(targetYear);
        try {
          localStorage.setItem(getStorageKeyForYear(targetYear), JSON.stringify(state));
        } catch (e) {
          // noop
        }
        updateSaveButtonUI();
        showToast('💾 ¡Cambios guardados de forma segura en la Base de Datos!', 'success');
      } else {
        hasUnsavedChanges = true;
        updateSaveButtonUI();
        scheduleAutoSaveToCloud();
        showToast('💾 Guardado completado; sincronizando ediciones nuevas...', 'info');
      }
    } else {
      updateSaveButtonUI();
      showToast('⚠️ Se guardó en borrador local, pero hubo un problema al subir a la nube.', 'warn');
    }
  } else {
    hasUnsavedChanges = false;
    clearLocalDraftFlag(currentSchoolYear);
    updateSaveButtonUI();
    showToast('💾 Cambios guardados localmente.', 'success');
  }
}

async function pullStateFromCloud(year = currentSchoolYear, options = { force: false, silent: false }) {
  if (!isAuthenticated()) return false;

  const endpoint = getCloudEndpoint(year);
  if (!endpoint) {
    updateCloudStatusUI('disconnected');
    return false;
  }

  // No sobrescribir cambios en pantalla que el usuario aún no ha guardado (a menos que sea forzado al iniciar)
  if ((isPushingToCloud || hasUnsavedChanges) && !options.force) return false;

  try {
    if (!options.silent) {
      updateCloudStatusUI('syncing', '☁️ Sincronizando...');
    }
    const res = await authenticatedDatabaseFetch(
      endpoint,
      { cache: 'no-store' },
      `t=${Date.now()}`
    );
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }

    const cloudData = await res.json();

    // Revalidar tras el await: si el usuario cambió de año o comenzó a editar mientras llegaba la respuesta, abortar sin sobrescribir
    if (String(year) !== String(currentSchoolYear)) return false;
    if ((isPushingToCloud || hasUnsavedChanges) && !options.force) return false;

    // Si la base de datos en la nube aún está vacía o conserva la plantilla antigua pre-2027 (t_bt / t_rc), subimos la nueva Carga Oficial 2027
    const isLegacyCloudSeed =
      String(year) === '2027' &&
      Array.isArray(cloudData?.teachers) &&
      cloudData.teachers.some((t) => t && (t.id === 't_bt' || t.id === 't_rc')) &&
      !cloudData.teachers.some((t) => t && (t.id === 't_ro' || t.id === 't_dani'));

    if (!cloudData || !Array.isArray(cloudData.courses) || isLegacyCloudSeed) {
      if (isLegacyCloudSeed && typeof getInstitutionalBaseData === 'function') {
        state = getInstitutionalBaseData(true, true);
        state.updatedAt = Date.now();
        state.clientId = CLIENT_SESSION_ID;
        try {
          localStorage.setItem(getStorageKeyForYear(year), JSON.stringify(state));
        } catch (e) {
          console.error(e);
        }
        renderAll(true);
      }
      await pushStateToCloud(year);
      return true;
    }

    const cloudUpdatedAt = Number(cloudData.updatedAt || 0);
    const localUpdatedAt = Number(state.updatedAt || 0);

    if (options.force || cloudUpdatedAt > localUpdatedAt || (cloudUpdatedAt !== localUpdatedAt && cloudData.clientId !== CLIENT_SESSION_ID)) {
      state = {
        teachers: cloudData.teachers || [],
        courses: cloudData.courses || [],
        periods: cloudData.periods || [],
        requirements: cloudData.requirements || [],
        assignments: cloudData.assignments || {},
        teacherUnavailable: cloudData.teacherUnavailable || {},
        leaves: Array.isArray(cloudData.leaves) ? cloudData.leaves : [],
        updatedAt: cloudUpdatedAt || Date.now(),
        updatedBy: cloudData.updatedBy || '',
        clientId: cloudData.clientId || ''
      };
      sanitizeLegacyDirectivaNotes(state.teachers);
      lastSyncedUpdatedAt = Number(state.updatedAt || 0);
      if (typeof syncRequirementsFromAssignments === 'function') {
        syncRequirementsFromAssignments();
      }
      hasUnsavedChanges = false;
      clearLocalDraftFlag(year);
      if (Array.isArray(undoStack)) undoStack = [];
      if (Array.isArray(redoStack)) redoStack = [];
      if (typeof updateUndoButton === 'function') updateUndoButton();
      updateAuditStatusUI();
      updateSaveButtonUI();
      try {
        localStorage.setItem(getStorageKeyForYear(year), JSON.stringify(state));
      } catch (e) {
        console.error(e);
      }
      renderAll();
      if (!options.silent && !options.isInitial) {
        showToast('☁️ Horario sincronizado desde la nube.', 'info');
      }
    }

    updateCloudStatusUI('connected', '🔒 Nube Protegida');
    return true;
  } catch (err) {
    console.error('Error al descargar desde Firebase:', err);
    updateCloudStatusUI('error', '☁️ Error de conexión');
    return false;
  }
}

async function syncAvailableYearsFromCloud() {
  if (!isAuthenticated()) return;
  const endpoint = getCloudYearsEndpoint();
  if (!endpoint) return;
  try {
    const res = await authenticatedDatabaseFetch(endpoint, { cache: 'no-store' }, `t=${Date.now()}`);
    if (!res.ok) return;
    const remoteYears = await res.json();
    if (Array.isArray(remoteYears) && remoteYears.length > 0) {
      let changed = false;
      remoteYears.forEach((y) => {
        const clean = String(y).trim();
        if (/^[0-9]{4}$/.test(clean) && !availableSchoolYears.includes(clean)) {
          availableSchoolYears.push(clean);
          changed = true;
        }
      });
      if (changed) {
        saveAvailableSchoolYears();
        renderSchoolYearSelector();
      }
    }
  } catch (err) {
    console.warn('No se pudo sincronizar lista de años escolares:', err);
  }
}

async function pushAvailableYearsToCloud() {
  if (!isAuthenticated()) return;
  const endpoint = getCloudYearsEndpoint();
  if (!endpoint) return;
  try {
    await authenticatedDatabaseFetch(endpoint, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(availableSchoolYears)
    });
  } catch (err) {
    console.warn('No se pudo publicar lista de años escolares:', err);
  }
}

async function checkCloudAndPullIfNeeded(year = currentSchoolYear) {
  if (!isAuthenticated() || document.hidden || isPushingToCloud || hasUnsavedChanges) return;
  const tsEndpoint = getCloudUpdatedAtEndpoint(year);
  if (!tsEndpoint) return;
  try {
    const res = await authenticatedDatabaseFetch(tsEndpoint, { cache: 'no-store' }, `t=${Date.now()}`);
    if (!res.ok) return;
    const remoteUpdatedAt = Number(await res.json()) || 0;
    const localUpdatedAt = Number(state.updatedAt || 0);
    if (remoteUpdatedAt > localUpdatedAt) {
      await pullStateFromCloud(year, { force: false, silent: true });
    }
  } catch (err) {
    // Error silencioso en polling ligero
  }
}

function startCloudSyncLoop() {
  if (cloudSyncTimer) clearInterval(cloudSyncTimer);
  syncAvailableYearsFromCloud();
  cloudSyncTimer = setInterval(() => {
    checkCloudAndPullIfNeeded(currentSchoolYear);
  }, 5000);
}

function loadState(year = null) {
  cancelPendingAutoSave();
  loadAvailableSchoolYears();
  try {
    if (year) {
      currentSchoolYear = String(year);
      localStorage.setItem(ACTIVE_YEAR_KEY, currentSchoolYear);
    } else {
      currentSchoolYear = localStorage.getItem(ACTIVE_YEAR_KEY) || '2027';
    }

    ensureYearInList(currentSchoolYear);
    renderSchoolYearSelector();

    undoStack = [];
    redoStack = [];
    hasUnsavedChanges = false;
    lastSyncedUpdatedAt = 0;
    updateUndoButton();
    updateSaveButtonUI();

    const raw = localStorage.getItem(getStorageKeyForYear(currentSchoolYear));
    const hasLocalDraft =
      typeof getDraftFlagKeyForYear === 'function' &&
      localStorage.getItem(getDraftFlagKeyForYear(currentSchoolYear)) === '1';
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.teachers) && Array.isArray(parsed.courses)) {
        state = {
          teachers: parsed.teachers || [],
          courses: parsed.courses || [],
          periods: parsed.periods || [],
          requirements: parsed.requirements || [],
          assignments: parsed.assignments || {},
          teacherUnavailable: parsed.teacherUnavailable || {},
          leaves: Array.isArray(parsed.leaves) ? parsed.leaves : [],
          updatedAt: Number(parsed.updatedAt || 0),
          updatedBy: parsed.updatedBy || '',
          clientId: parsed.clientId || CLIENT_SESSION_ID
        };
        sanitizeLegacyDirectivaNotes(state.teachers);
        if (typeof syncRequirementsFromAssignments === 'function') {
          syncRequirementsFromAssignments();
        }
        updateAuditStatusUI();
        if (hasLocalDraft) {
          hasUnsavedChanges = true;
          updateSaveButtonUI();
          if (isAuthenticated() && getActiveFirebaseUrl()) {
            updateCloudStatusUI('connected', '📝 Borrador local recuperado');
            scheduleAutoSaveToCloud();
          }
          return;
        }
        if (isAuthenticated() && getActiveFirebaseUrl()) {
          pullStateFromCloud(currentSchoolYear, { force: true, silent: true, isInitial: true });
        } else {
          updateCloudStatusUI('disconnected');
        }
        return;
      }
    }
  } catch (err) {
    console.error('Error al cargar almacenamiento local:', err);
  }

  // Por defecto inicia con la Carga Horaria Oficial 2027 pre-armada sin topones
  state = typeof getDefaultDataForYear === 'function'
    ? getDefaultDataForYear(currentSchoolYear, true)
    : getInstitutionalBaseData(true);
  state.updatedAt = Date.now();
  state.clientId = CLIENT_SESSION_ID;
  try {
    localStorage.setItem(getStorageKeyForYear(currentSchoolYear), JSON.stringify(state));
  } catch (e) {
    console.error(e);
  }
  updateGlobalCounters();

  if (isAuthenticated() && getActiveFirebaseUrl()) {
    pullStateFromCloud(currentSchoolYear, { force: true, silent: true, isInitial: true });
  } else {
    updateCloudStatusUI('disconnected');
  }
}

function updateAuditStatusUI() {
  const el = document.getElementById('lastSavedAuditText');
  if (!el) return;
  const ts = Number(state.updatedAt || 0);
  if (!ts) {
    el.textContent = `Año Escolar ${currentSchoolYear} · Sin registros de guardado en la nube aún.`;
    return;
  }
  const dt = new Date(ts);
  const dateStr = dt.toLocaleDateString('es-CL', { day: '2-digit', month: '2-digit', year: 'numeric' });
  const timeStr = dt.toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' });
  const who = state.updatedBy ? ` por ${state.updatedBy}` : '';
  el.textContent = `🕒 Último guardado (${currentSchoolYear}): ${dateStr} a las ${timeStr}${who}`;
}

function saveState(markUnsaved = true) {
  if (!isAuthenticated()) {
    lockApplicationUI('Debes iniciar sesión para realizar modificaciones.');
    return;
  }
  state.updatedAt = Date.now();
  state.clientId = CLIENT_SESSION_ID;
  try {
    localStorage.setItem(getStorageKeyForYear(currentSchoolYear), JSON.stringify(state));
    if (markUnsaved && typeof getDraftFlagKeyForYear === 'function') {
      localStorage.setItem(getDraftFlagKeyForYear(currentSchoolYear), '1');
    }
  } catch (err) {
    console.error('Error al guardar borrador local:', err);
  }
  updateGlobalCounters();
  if (markUnsaved) {
    hasUnsavedChanges = true;
    updateSaveButtonUI();
    scheduleAutoSaveToCloud();
  }
}

/* ==========================================================================
   EXPORTACIÓN A PLANILLA (CSV) Y RESPALDO JSON
   ========================================================================== */
function exportToCSV() {
  const rows = [
    [
      'Año Escolar',
      'Curso',
      'Profesor(a) Jefe',
      'Asistente Aula (A:)',
      'Día',
      'Bloque',
      'Horario',
      'Sigla Ramo',
      'Asignatura',
      'Sigla Prof.',
      'Profesor Titular',
      'Co-Docente / Apoyo SEP'
    ]
  ];

  state.courses.forEach((course) => {
    const headT = course.headTeacherId ? state.teachers.find((t) => t.id === course.headTeacherId) : null;
    DAYS.forEach((day) => {
      state.periods.forEach((period) => {
        if (period.type === 'break') return;
        if (isPeriodDisabledOnDay(period, day.index)) return;

        const a = state.assignments[slotKey(course.id, day.index, period.id)];
        const teacher = a ? state.teachers.find((t) => t.id === a.teacherId) : null;
        const coTeacher = a && a.coTeacherId ? state.teachers.find((t) => t.id === a.coTeacherId) : null;
        rows.push([
          currentSchoolYear,
          course.name,
          headT ? headT.name : '',
          course.assistantName || '',
          day.name,
          period.label,
          `${period.start} - ${period.end}`,
          a ? a.shortCode || '' : 'LIBRE',
          a ? a.subject : 'LIBRE',
          teacher ? (coTeacher ? `${teacher.initials}/${coTeacher.initials}` : teacher.initials) : '',
          teacher ? teacher.name : '',
          coTeacher ? coTeacher.name : ''
        ]);
      });
    });
  });

  const csvContent =
    '\uFEFF' +
    rows
      .map((row) => row.map((val) => `"${String(val ?? '').replace(/"/g, '""')}"`).join(';'))
      .join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Planilla_Horarios_Christian_College_${currentSchoolYear}_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast(`📊 Planilla CSV (${currentSchoolYear}) descargada.`, 'success');
}

function exportToJSON() {
  const dataStr = JSON.stringify({ institution: 'Christian College', schoolYear: currentSchoolYear, ...state }, null, 2);
  const blob = new Blob([dataStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Respaldo_Horarios_Christian_College_${currentSchoolYear}_${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast(`💾 Respaldo (${currentSchoolYear}) descargado.`, 'success');
}

function importFromJSON(file) {
  if (!file) return;
  if (file.size > 5 * 1024 * 1024) {
    showToast('El archivo de respaldo supera el límite máximo permitido (5 MB).', 'error');
    return;
  }
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const parsed = JSON.parse(e.target.result);
      const validation = validateImportedBackupData(parsed);
      if (!validation.ok) {
        showToast(`⚠️ ${validation.error}`, 'error');
        return;
      }
      pushUndoSnapshot();
      state = {
        teachers: parsed.teachers || [],
        courses: parsed.courses || [],
        periods: parsed.periods || [],
        requirements: parsed.requirements || [],
        assignments: parsed.assignments || {},
        teacherUnavailable: parsed.teacherUnavailable || {},
        leaves: Array.isArray(parsed.leaves) ? parsed.leaves : [],
        updatedAt: Date.now(),
        updatedBy: authSession ? authSession.email : '',
        clientId: CLIENT_SESSION_ID
      };
      if (typeof sanitizeLegacyDirectivaNotes === 'function') {
        sanitizeLegacyDirectivaNotes(state.teachers);
      }
      if (typeof syncRequirementsFromAssignments === 'function') {
        syncRequirementsFromAssignments();
      }
      saveState();
      renderAll();
      showToast('📂 Respaldo validado y cargado correctamente.', 'success');
    } catch (err) {
      showToast('Error al leer el archivo JSON. Verifica que no esté dañado.', 'error');
    }
  };
  reader.readAsText(file);
}

