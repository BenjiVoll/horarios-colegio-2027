/* ==========================================================================
   PERSISTENCIA DINÁMICA EN LA NUBE (FIREBASE) Y POR AÑO ESCOLAR
   ========================================================================== */
let lastCloudStatus = 'disconnected';
let lastCloudStatusMessage = '';
let lastCloudErrorDetail = '';
let pendingCommitSave = false;
let autoSaveFailed = false;
let lastAutoSaveErrorToastAt = 0;

function getLastCloudStatus() {
  return {
    status: lastCloudStatus,
    message: lastCloudStatusMessage
  };
}

function normalizeFirebaseArray(raw) {
  if (Array.isArray(raw)) {
    return raw.filter(
      (item) => item !== null && item !== undefined && !(typeof item === 'object' && item._empty === true)
    );
  }
  if (raw && typeof raw === 'object') {
    if (raw._empty === true && Object.keys(raw).length === 1) {
      return [];
    }
    return Object.entries(raw)
      .filter(([key, item]) => !(key === '_empty' && item === true))
      .map(([, item]) => item)
      .filter((item) => item !== null && item !== undefined && !(typeof item === 'object' && item._empty === true));
  }
  return [];
}

function serializeFirebaseRequiredArray(raw) {
  const normalized = normalizeFirebaseArray(raw);
  return normalized.length === 0 ? { _empty: true } : normalized;
}

function getSyncedAtKeyForYear(year) {
  return `eduhorario_synced_at_${year}`;
}

function saveSyncedAtForYear(year, timestamp) {
  const ts = Number(timestamp || 0);
  if (String(year) === String(currentSchoolYear)) {
    lastSyncedUpdatedAt = ts;
  }
  try {
    if (ts > 0) {
      localStorage.setItem(getSyncedAtKeyForYear(year), String(ts));
    } else {
      localStorage.removeItem(getSyncedAtKeyForYear(year));
    }
  } catch (e) {
    // noop
  }
}

function discardLocalDraftForYear(year = currentSchoolYear) {
  const targetYear = String(year || currentSchoolYear).trim();
  if (!targetYear) return;
  if (String(targetYear) === String(currentSchoolYear)) {
    cancelPendingAutoSave();
    hasUnsavedChanges = false;
    autoSaveFailed = false;
    lastAutoSaveErrorToastAt = 0;
  }
  clearLocalDraftFlag(targetYear);
  try {
    localStorage.removeItem(getStorageKeyForYear(targetYear));
  } catch (e) {
    // noop
  }
}

async function waitForInFlightPush(maxWaitMs = 8000, stepMs = 120) {
  const deadline = Date.now() + maxWaitMs;
  while (isPushingToCloud && Date.now() < deadline) {
    await new Promise((resolve) => setTimeout(resolve, stepMs));
  }
  return !isPushingToCloud;
}

/**
 * Migra talleres TE/TR guardados con un docente como titular al formato general:
 * titular = EQUIPO TALLERES (t_taller) y el docente pasa a co-docente del bloque.
 * Así el curso muestra el taller en general y cada docente conserva su carga.
 * Devuelve la cantidad de registros convertidos.
 */
function migrateWorkshopsToGeneralFormat(targetState = state) {
  if (!targetState || !Array.isArray(targetState.teachers) || !Array.isArray(targetState.requirements)) return 0;
  const WORKSHOP_CODES = new Set(['TE', 'TR']);
  let workshopTeacher = targetState.teachers.find((t) => t && t.isMultiCourseWorkshop);
  const hasHumanWorkshop = targetState.requirements.some((r) => {
    if (!r || !WORKSHOP_CODES.has(String(r.shortCode || '').toUpperCase())) return false;
    const t = targetState.teachers.find((x) => x && x.id === r.teacherId);
    return Boolean(t && !t.isMultiCourseWorkshop);
  });
  if (!hasHumanWorkshop) return 0;

  if (!workshopTeacher) {
    const seedTaller =
      typeof getInstitutionalBaseData === 'function'
        ? (getInstitutionalBaseData(false, false).teachers || []).find((t) => t && t.isMultiCourseWorkshop)
        : null;
    workshopTeacher = seedTaller
      ? { ...seedTaller }
      : {
          id: 't_taller',
          initials: 'T',
          name: 'EQUIPO TALLERES SEP (1º y 2º CICLO)',
          specialty: 'TALLER ELECTIVO (MARTES) Y ROTATIVO (JUEVES)',
          maxHours: 32,
          otherLectivasHours: 0,
          sepHours: 0,
          contractChrono: 32,
          pieInfo: 'Simultáneo por Ciclo',
          isMultiCourseWorkshop: true,
          sepDetail: '',
          nonTeachingDetail: '',
          color: '#64748b'
        };
    targetState.teachers.push(workshopTeacher);
  }
  const wId = workshopTeacher.id;
  const isHuman = (tid) => {
    const t = targetState.teachers.find((x) => x && x.id === tid);
    return Boolean(t && !t.isMultiCourseWorkshop);
  };

  let changed = 0;
  const migratedReqIds = new Set();
  targetState.requirements.forEach((r) => {
    if (!r || !WORKSHOP_CODES.has(String(r.shortCode || '').toUpperCase())) return;
    if (!isHuman(r.teacherId)) return;
    if (r.coTeacherId && r.coTeacherId !== r.teacherId) return;
    r.coTeacherId = r.teacherId;
    r.hasConfiguredCoTeacher = true;
    r.teacherId = wId;
    migratedReqIds.add(r.id);
    changed++;
  });

  const assigns = targetState.assignments && typeof targetState.assignments === 'object' ? targetState.assignments : {};
  Object.values(assigns).forEach((a) => {
    if (!a) return;
    const isWorkshopSlot = migratedReqIds.has(a.reqId) || WORKSHOP_CODES.has(String(a.shortCode || '').toUpperCase());
    if (!isWorkshopSlot || !isHuman(a.teacherId)) return;
    if (a.coTeacherId && a.coTeacherId !== a.teacherId) return;
    a.coTeacherId = a.teacherId;
    a.teacherId = wId;
    changed++;
  });
  return changed;
}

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
  const normalizedStatus = status || 'disconnected';
  let resolvedMessage = customMessage || '';
  if (!resolvedMessage) {
    if (normalizedStatus === 'connected') {
      resolvedMessage = '🔒 Nube Protegida';
    } else if (normalizedStatus === 'syncing') {
      resolvedMessage = '☁️ Guardando...';
    } else if (normalizedStatus === 'error') {
      resolvedMessage = '☁️ Error de Nube';
    } else {
      resolvedMessage = '☁️ Configurar Base de Datos';
    }
  }
  lastCloudStatus = normalizedStatus;
  lastCloudStatusMessage = resolvedMessage;

  const dot = document.getElementById('cloudStatusDot');
  const text = document.getElementById('cloudStatusText');
  const banner = document.getElementById('cloudModalStatusDetail');
  if (!dot || !text) return;

  dot.className = 'cloud-dot';
  if (normalizedStatus === 'connected') {
    dot.classList.add('connected');
    text.textContent = resolvedMessage;
    if (banner) {
      banner.textContent = `Conectado con autenticación segura (${authSession ? authSession.email : 'Token activo'}) en ${getActiveFirebaseUrl()}`;
    }
  } else if (normalizedStatus === 'syncing') {
    dot.classList.add('syncing');
    text.textContent = resolvedMessage;
  } else if (normalizedStatus === 'error') {
    dot.classList.add('error');
    text.textContent = resolvedMessage;
    if (banner) {
      banner.textContent = lastCloudErrorDetail
        ? `Error de sincronización: ${lastCloudErrorDetail}. Verifica tu sesión activa y las Reglas de Seguridad en Firebase.`
        : 'No se pudo sincronizar. Verifica tu sesión activa y las Reglas de Seguridad en Firebase.';
    }
  } else {
    dot.classList.add('disconnected');
    text.textContent = resolvedMessage;
    if (banner) banner.textContent = 'Sin conexión a la nube — Configura la URL y API Key de Firebase.';
  }
}

async function pushStateToCloud(year = currentSchoolYear) {
  if (!isAuthenticated()) {
    lockApplicationUI('Debes iniciar sesión para guardar cambios en la base de datos.');
    return false;
  }
  if (String(year) !== String(currentSchoolYear)) {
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
    const pushedAt = Number(state.updatedAt) || Date.now();
    const payload = {
      ...state,
      teachers: serializeFirebaseRequiredArray(state.teachers),
      courses: serializeFirebaseRequiredArray(state.courses),
      periods: serializeFirebaseRequiredArray(state.periods),
      requirements: serializeFirebaseRequiredArray(state.requirements),
      leaves: normalizeFirebaseArray(state.leaves),
      updatedAt: pushedAt,
      updatedBy: authSession ? authSession.email : 'authenticated_user',
      clientId: CLIENT_SESSION_ID
    };

    const res = await authenticatedDatabaseFetch(endpoint, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!res.ok) {
      let errMsg = `HTTP ${res.status}`;
      try {
        const errBody = await res.json();
        if (errBody && errBody.error) errMsg = `HTTP ${res.status}: ${errBody.error}`;
      } catch (e) {
        // noop
      }
      lastCloudErrorDetail = errMsg;
      throw new Error(errMsg);
    }

    lastCloudErrorDetail = '';
    saveSyncedAtForYear(year, pushedAt);
    if (String(year) === String(currentSchoolYear)) {
      // Solo sobrescribir state.updatedAt si el usuario no realizó una edición concurrente mientras subía
      if (!state.updatedAt || Number(state.updatedAt) <= pushedAt) {
        state.updatedAt = pushedAt;
      }
      state.updatedBy = payload.updatedBy;
      updateAuditStatusUI();
    }
    updateCloudStatusUI('connected', '🔒 Nube Sincronizada');
    return true;
  } catch (err) {
    console.error('Error al guardar en Firebase:', err);
    lastCloudErrorDetail = String(err?.message || err || 'Error desconocido');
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
  if (savingState === 'error' || (hasUnsavedChanges && autoSaveFailed)) {
    btn.className = 'btn btn-save-db btn-sm unsaved';
    btn.innerHTML = '⚠️ Error Nube · Reintentar';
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

function notifyAutoSaveFailure() {
  autoSaveFailed = true;
  updateSaveButtonUI('error');
  const now = Date.now();
  if (now - lastAutoSaveErrorToastAt > 15000) {
    lastAutoSaveErrorToastAt = now;
    showToast(
      '⚠️ No se pudo guardar automáticamente en la nube. Tus cambios siguen en este equipo; presiona "💾 Guardar Cambios" para reintentar.',
      'warn'
    );
  }
}

async function autoSaveToCloud(expectedYear = currentSchoolYear) {
  if (!isAuthenticated() || !getActiveFirebaseUrl()) return;
  if (
    String(expectedYear) !== String(currentSchoolYear) ||
    !hasUnsavedChanges ||
    isPushingToCloud ||
    pendingCommitSave
  ) {
    return;
  }

  try {
    // Verificar siempre en Firebase si existen cambios remotos más recientes antes de autoguardar
    const tsEndpoint = getCloudUpdatedAtEndpoint(expectedYear);
    if (tsEndpoint) {
      const checkRes = await authenticatedDatabaseFetch(tsEndpoint, { cache: 'no-store' }, `t=${Date.now()}`);
      if (!checkRes.ok) {
        throw new Error(`HTTP ${checkRes.status}`);
      }
      const remoteUpdatedAt = Number(await checkRes.json()) || 0;
      if (
        String(expectedYear) !== String(currentSchoolYear) ||
        !hasUnsavedChanges ||
        isPushingToCloud ||
        pendingCommitSave
      ) {
        return;
      }
      const localUpdatedAt = Number(state.updatedAt || 0);
      const hasRemoteConflict =
        remoteUpdatedAt > 0 &&
        ((lastSyncedUpdatedAt > 0 && remoteUpdatedAt > lastSyncedUpdatedAt) ||
          (lastSyncedUpdatedAt === 0 && remoteUpdatedAt > localUpdatedAt));
      if (hasRemoteConflict) {
        updateSaveButtonUI();
        showToast(
          '⚠️ Otro usuario guardó cambios recientes en la nube. Presiona "💾 Guardar Cambios" para revisar antes de subir.',
          'warn'
        );
        return;
      }
    }

    const snapshotUpdatedAt = Number(state.updatedAt || 0);
    updateSaveButtonUI('saving');
    const ok = await pushStateToCloud(expectedYear);
    if (ok && String(expectedYear) === String(currentSchoolYear)) {
      autoSaveFailed = false;
      lastAutoSaveErrorToastAt = 0;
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
    } else if (!ok && String(expectedYear) === String(currentSchoolYear)) {
      notifyAutoSaveFailure();
    } else {
      updateSaveButtonUI();
    }
  } catch (err) {
    console.warn('Autoguardado en pausa (borrador local intacto):', err);
    if (isAuthenticated() && String(expectedYear) === String(currentSchoolYear) && hasUnsavedChanges) {
      updateCloudStatusUI('error', '☁️ Error al guardar');
      notifyAutoSaveFailure();
    } else {
      updateSaveButtonUI();
    }
  }
}

async function commitSaveToDatabase() {
  if (!isAuthenticated()) {
    lockApplicationUI('Debes iniciar sesión para guardar cambios.');
    return false;
  }

  if (typeof flushPendingCourseMetaBeforeSave === 'function') {
    const metaOk = await flushPendingCourseMetaBeforeSave();
    if (metaOk === false) return false;
  }

  if (pendingCommitSave) return false;
  pendingCommitSave = true;
  let releasedPendingLock = false;

  try {
    cancelPendingAutoSave();

    if (isPushingToCloud) {
      updateSaveButtonUI('saving');
      const settled = await waitForInFlightPush(8000, 120);
      if (!settled) {
        updateSaveButtonUI();
        showToast('⏳ Hay un guardado en curso en la nube. Espera unos segundos e inténtalo de nuevo.', 'warn');
        return false;
      }
    }

    const targetYear = currentSchoolYear;
    state.updatedAt = Date.now();
    state.clientId = CLIENT_SESSION_ID;

    let localSavedOk = false;
    try {
      localStorage.setItem(getStorageKeyForYear(targetYear), JSON.stringify(state));
      localSavedOk = true;
    } catch (err) {
      console.error('Error al guardar en almacenamiento local:', err);
      showToast('⚠️ Almacenamiento local lleno o bloqueado. Se intentará guardar directo en la nube.', 'error');
    }
    updateGlobalCounters();

    if (getActiveFirebaseUrl()) {
      // Protección contra sobrescritura: verificar si otro usuario guardó cambios más recientes en la nube
      try {
        const endpoint = getCloudEndpoint(targetYear);
        const checkRes = await authenticatedDatabaseFetch(endpoint, { cache: 'no-store' }, `t=${Date.now()}`);
        if (checkRes.ok) {
          const remote = await checkRes.json();
          const remoteUpdatedAt = Number(remote?.updatedAt || 0);
          if (
            remote &&
            remoteUpdatedAt > lastSyncedUpdatedAt &&
            (!remote.clientId || remote.clientId !== CLIENT_SESSION_ID)
          ) {
            const who = remote.updatedBy || 'otro usuario';
            const when = new Date(remoteUpdatedAt).toLocaleTimeString('es-CL', {
              hour: '2-digit',
              minute: '2-digit'
            });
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
              updateSaveButtonUI();
              showToast('Guardado en la nube cancelado para evitar sobrescritura.', 'warn');
              return false;
            }
          }
        }
      } catch (checkErr) {
        console.warn('No se pudo verificar versión remota antes de guardar:', checkErr);
      }

      if (String(targetYear) !== String(currentSchoolYear)) {
        updateSaveButtonUI();
        return false;
      }

      if (isPushingToCloud) {
        updateSaveButtonUI('saving');
        const settled = await waitForInFlightPush(8000, 120);
        if (!settled) {
          updateSaveButtonUI();
          showToast('⏳ Hay un guardado en curso en la nube. Espera unos segundos e inténtalo de nuevo.', 'warn');
          return false;
        }
      }

      const snapshotUpdatedAt = Number(state.updatedAt || 0);
      updateSaveButtonUI('saving');
      pendingCommitSave = false;
      releasedPendingLock = true;
      const ok = await pushStateToCloud(targetYear);
      if (ok && String(targetYear) === String(currentSchoolYear)) {
        autoSaveFailed = false;
        lastAutoSaveErrorToastAt = 0;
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
        return true;
      } else {
        autoSaveFailed = true;
        updateSaveButtonUI('error');
        if (localSavedOk) {
          const detailSuffix = lastCloudErrorDetail ? ` (${lastCloudErrorDetail})` : '';
          showToast(`⚠️ Se guardó en borrador local, pero falló la subida a la nube${detailSuffix}.`, 'warn');
        } else {
          showToast(
            '❌ Error al subir a la nube y el almacenamiento local está lleno o bloqueado. Descarga un respaldo JSON.',
            'error'
          );
        }
        return false;
      }
    } else {
      if (localSavedOk) {
        hasUnsavedChanges = false;
        autoSaveFailed = false;
        lastAutoSaveErrorToastAt = 0;
        clearLocalDraftFlag(targetYear);
        updateSaveButtonUI();
        showToast('💾 Cambios guardados localmente.', 'success');
        return true;
      } else {
        updateSaveButtonUI();
        showToast('❌ No se pudo guardar localmente y no hay conexión a la nube configurada.', 'error');
        return false;
      }
    }
  } finally {
    if (!releasedPendingLock) {
      pendingCommitSave = false;
    }
  }
}

async function pullStateFromCloud(year = currentSchoolYear, options = { force: false, silent: false }) {
  if (!isAuthenticated()) return false;

  const endpoint = getCloudEndpoint(year);
  if (!endpoint) {
    updateCloudStatusUI('disconnected');
    return false;
  }

  // No sobrescribir cambios en pantalla que el usuario aún no ha guardado (incluso en carga inicial en segundo plano)
  if ((isPushingToCloud || pendingCommitSave || hasUnsavedChanges) && (!options.force || options.isInitial)) {
    return false;
  }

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
    if ((isPushingToCloud || pendingCommitSave || hasUnsavedChanges) && (!options.force || options.isInitial)) {
      return false;
    }

    const cloudTeachers = normalizeFirebaseArray(cloudData?.teachers);
    const cloudCourses = normalizeFirebaseArray(cloudData?.courses);
    const isExplicitEmptyCourses = Boolean(
      cloudData &&
        cloudData.courses &&
        typeof cloudData.courses === 'object' &&
        !Array.isArray(cloudData.courses) &&
        cloudData.courses._empty === true
    );

    // Si la base de datos en la nube aún está vacía o conserva la plantilla antigua pre-2027 (t_bt / t_rc) para 2027
    const isLegacyCloudSeed =
      String(year) === '2027' &&
      cloudTeachers.length > 0 &&
      cloudTeachers.some((t) => t && (t.id === 't_bt' || t.id === 't_rc')) &&
      !cloudTeachers.some((t) => t && (t.id === 't_dani' || t.id === 't_pend5' || t.id === 't_ro'));

    if (!cloudData || (cloudCourses.length === 0 && !isExplicitEmptyCourses) || isLegacyCloudSeed) {
      if (String(year) === '2027' && (cloudData === null || cloudData === undefined || isLegacyCloudSeed)) {
        if (isLegacyCloudSeed && typeof getDefaultDataForYear === 'function') {
          state = getDefaultDataForYear('2027', true, true);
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
      // Para un año distinto de 2027 aún vacío en la nube, conservar la base local vacía (0/38) sin autosubir la carga de 2027
      updateCloudStatusUI('connected', '🔒 Nube Protegida');
      return true;
    }

    const cloudUpdatedAt = Number(cloudData.updatedAt || 0);
    const localUpdatedAt = Number(state.updatedAt || 0);
    const canForceApply = Boolean(options.force) && !(options.isInitial && hasUnsavedChanges);

    if (canForceApply || cloudUpdatedAt > localUpdatedAt) {
      state = {
        teachers: cloudTeachers,
        courses: cloudCourses,
        periods: normalizeFirebaseArray(cloudData.periods),
        requirements: normalizeFirebaseArray(cloudData.requirements),
        assignments: cloudData.assignments && typeof cloudData.assignments === 'object' ? cloudData.assignments : {},
        teacherUnavailable:
          cloudData.teacherUnavailable && typeof cloudData.teacherUnavailable === 'object'
            ? cloudData.teacherUnavailable
            : {},
        leaves: normalizeFirebaseArray(cloudData.leaves),
        updatedAt: cloudUpdatedAt || Date.now(),
        updatedBy: cloudData.updatedBy || '',
        clientId: cloudData.clientId || ''
      };
      sanitizeLegacyDirectivaNotes(state.teachers);
      const migratedWorkshops = migrateWorkshopsToGeneralFormat(state);
      saveSyncedAtForYear(year, Number(state.updatedAt || 0));
      if (typeof syncRequirementsFromAssignments === 'function') {
        syncRequirementsFromAssignments();
      }
      hasUnsavedChanges = false;
      autoSaveFailed = false;
      lastAutoSaveErrorToastAt = 0;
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
      if (migratedWorkshops > 0) {
        // Persistir la conversión de talleres al formato general (se sube con el autoguardado)
        saveState();
        updateSaveButtonUI();
        showToast(
          '🎯 Talleres actualizados: ahora se muestran en general en cada curso y con su ciclo en la carga de cada docente. Se guardará automáticamente.',
          'info'
        );
      } else if (!options.silent && !options.isInitial) {
        showToast('☁️ Horario sincronizado desde la nube.', 'info');
      }
    } else if (!hasUnsavedChanges && cloudUpdatedAt > 0 && cloudUpdatedAt === localUpdatedAt) {
      saveSyncedAtForYear(year, cloudUpdatedAt);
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
    const remoteYears = normalizeFirebaseArray(await res.json());
    if (remoteYears.length > 0) {
      let changed = false;
      remoteYears.forEach((y) => {
        const clean = String(y).trim();
        const isOk = typeof isValidSchoolYearKey === 'function' ? isValidSchoolYearKey(clean) : /^[0-9]{4}(?:-[A-Za-z0-9]{1,8})?$/.test(clean);
        if (isOk && !availableSchoolYears.includes(clean)) {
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

async function pushAvailableYearsToCloud(options = {}) {
  if (!isAuthenticated()) return false;
  const endpoint = getCloudYearsEndpoint();
  if (!endpoint) return false;
  const replaceRemote = Boolean(options && options.replaceRemote);
  try {
    if (!replaceRemote) {
      const getRes = await authenticatedDatabaseFetch(endpoint, { cache: 'no-store' }, `t=${Date.now()}`);
      if (getRes.ok) {
        const remoteYears = normalizeFirebaseArray(await getRes.json());
        let merged = false;
        remoteYears.forEach((y) => {
          const clean = String(y).trim();
          const isOk =
            typeof isValidSchoolYearKey === 'function'
              ? isValidSchoolYearKey(clean)
              : /^[0-9]{4}(?:-[A-Za-z0-9]{1,8})?$/.test(clean);
          if (isOk && !availableSchoolYears.includes(clean)) {
            availableSchoolYears.push(clean);
            merged = true;
          }
        });
        saveAvailableSchoolYears();
        if (merged) {
          renderSchoolYearSelector();
        }
      }
    } else {
      saveAvailableSchoolYears();
    }

    const putRes = await authenticatedDatabaseFetch(endpoint, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(availableSchoolYears)
    });
    return putRes.ok;
  } catch (err) {
    console.warn('No se pudo publicar lista de años escolares:', err);
    return false;
  }
}

async function deleteSchoolYear(yearToDelete = currentSchoolYear) {
  const target = String(yearToDelete || '').trim();
  if (!target) return false;
  loadAvailableSchoolYears();
  if (availableSchoolYears.length <= 1) {
    showToast('⚠️ No puedes eliminar el único año escolar disponible.', 'warn');
    return false;
  }
  if (!availableSchoolYears.includes(target)) {
    return false;
  }

  cancelPendingAutoSave();
  let cloudDeleted = true;
  if (isAuthenticated() && getActiveFirebaseUrl()) {
    try {
      const endpoint = getCloudEndpoint(target);
      if (endpoint) {
        const delRes = await authenticatedDatabaseFetch(endpoint, { method: 'DELETE' });
        if (!delRes.ok) {
          cloudDeleted = false;
          let errMsg = `HTTP ${delRes.status}`;
          try {
            const b = await delRes.json();
            if (b && b.error) errMsg = `HTTP ${delRes.status}: ${b.error}`;
          } catch (e) {}
          console.warn('No se pudo eliminar el nodo remoto del año:', errMsg);
        }
      }
    } catch (err) {
      cloudDeleted = false;
      console.warn('Error al eliminar año en Firebase:', err);
    }
  }

  discardLocalDraftForYear(target);
  saveSyncedAtForYear(target, 0);

  availableSchoolYears = availableSchoolYears.filter((y) => y !== target);
  saveAvailableSchoolYears();
  await pushAvailableYearsToCloud({ replaceRemote: true });

  const nextYear = availableSchoolYears.includes('2027') ? '2027' : availableSchoolYears[0];
  loadState(nextYear);
  if (typeof renderAll === 'function') renderAll(true);
  renderSchoolYearSelector();

  showToast(
    cloudDeleted
      ? `🗑️ Año / propuesta "${target}" eliminado correctamente. Cambiado a ${nextYear}.`
      : `🗑️ "${target}" eliminado localmente (cambiado a ${nextYear}). Si aún existía en la nube, revisa las reglas de Firebase.`,
    cloudDeleted ? 'success' : 'warn'
  );
  return true;
}

async function checkCloudAndPullIfNeeded(year = currentSchoolYear) {
  if (!isAuthenticated() || document.hidden || isPushingToCloud || pendingCommitSave || hasUnsavedChanges) return;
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

  const isValidYr = (v) =>
    typeof isValidSchoolYearKey === 'function' ? isValidSchoolYearKey(v) : /^[0-9]{4}(?:-[A-Za-z0-9]{1,8})?$/.test(v);

  if (year !== null && year !== undefined && String(year).trim() !== '') {
    const candidate = String(year).trim();
    currentSchoolYear = isValidYr(candidate) ? candidate : '2027';
  } else {
    let storedYear = '';
    try {
      storedYear = String(localStorage.getItem(ACTIVE_YEAR_KEY) || '').trim();
    } catch (e) {
      storedYear = '';
    }
    currentSchoolYear = isValidYr(storedYear) ? storedYear : '2027';
  }
  try {
    localStorage.setItem(ACTIVE_YEAR_KEY, currentSchoolYear);
  } catch (e) {
    // noop
  }

  ensureYearInList(currentSchoolYear);
  renderSchoolYearSelector();

  undoStack = [];
  redoStack = [];
  hasUnsavedChanges = false;
  autoSaveFailed = false;
  lastAutoSaveErrorToastAt = 0;

  let restoredSyncedAt = 0;
  try {
    restoredSyncedAt = Number(localStorage.getItem(getSyncedAtKeyForYear(currentSchoolYear)) || 0);
    if (!Number.isFinite(restoredSyncedAt) || restoredSyncedAt < 0) {
      restoredSyncedAt = 0;
    }
  } catch (e) {
    restoredSyncedAt = 0;
  }
  lastSyncedUpdatedAt = restoredSyncedAt;

  if (typeof resetTentativeDraft === 'function') {
    resetTentativeDraft();
  }
  updateUndoButton();
  updateSaveButtonUI();

  try {
    const raw = localStorage.getItem(getStorageKeyForYear(currentSchoolYear));
    const hasLocalDraft =
      typeof getDraftFlagKeyForYear === 'function' &&
      localStorage.getItem(getDraftFlagKeyForYear(currentSchoolYear)) === '1';
    if (raw) {
      const parsed = JSON.parse(raw);
      const hasValidCollections =
        parsed &&
        typeof parsed === 'object' &&
        (Array.isArray(parsed.teachers) || Boolean(parsed.teachers && typeof parsed.teachers === 'object')) &&
        (Array.isArray(parsed.courses) || Boolean(parsed.courses && typeof parsed.courses === 'object'));
      if (hasValidCollections) {
        state = {
          teachers: normalizeFirebaseArray(parsed.teachers),
          courses: normalizeFirebaseArray(parsed.courses),
          periods: normalizeFirebaseArray(parsed.periods),
          requirements: normalizeFirebaseArray(parsed.requirements),
          assignments: parsed.assignments && typeof parsed.assignments === 'object' ? parsed.assignments : {},
          teacherUnavailable:
            parsed.teacherUnavailable && typeof parsed.teacherUnavailable === 'object'
              ? parsed.teacherUnavailable
              : {},
          leaves: normalizeFirebaseArray(parsed.leaves),
          updatedAt: Number(parsed.updatedAt || 0),
          updatedBy: parsed.updatedBy || '',
          clientId: parsed.clientId || CLIENT_SESSION_ID
        };
        sanitizeLegacyDirectivaNotes(state.teachers);
        migrateWorkshopsToGeneralFormat(state);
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

  // Inicializar 2027 con la Carga Horaria Oficial; otros años inician con plantilla institucional limpia (0/38)
  const isOfficial2027 = String(currentSchoolYear) === '2027';
  state =
    typeof getDefaultDataForYear === 'function'
      ? isOfficial2027
        ? getDefaultDataForYear('2027', true, true)
        : getDefaultDataForYear(currentSchoolYear, false, false)
      : getInstitutionalBaseData(isOfficial2027, isOfficial2027);
  state.updatedAt = 0;
  state.clientId = CLIENT_SESSION_ID;
  try {
    localStorage.setItem(getStorageKeyForYear(currentSchoolYear), JSON.stringify(state));
  } catch (e) {
    console.error(e);
  }
  updateGlobalCounters();
  updateAuditStatusUI();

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

let lastLocalStorageErrorToastAt = 0;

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
    const now = Date.now();
    if (now - lastLocalStorageErrorToastAt > 15000) {
      lastLocalStorageErrorToastAt = now;
      showToast('⚠️ Almacenamiento local lleno o bloqueado. Se intentará guardar directo en la nube.', 'error');
    }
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
        teachers: normalizeFirebaseArray(parsed.teachers),
        courses: normalizeFirebaseArray(parsed.courses),
        periods: normalizeFirebaseArray(parsed.periods),
        requirements: normalizeFirebaseArray(parsed.requirements),
        assignments: parsed.assignments && typeof parsed.assignments === 'object' ? parsed.assignments : {},
        teacherUnavailable:
          parsed.teacherUnavailable && typeof parsed.teacherUnavailable === 'object'
            ? parsed.teacherUnavailable
            : {},
        leaves: normalizeFirebaseArray(parsed.leaves),
        updatedAt: Date.now(),
        updatedBy: authSession ? authSession.email : '',
        clientId: CLIENT_SESSION_ID
      };
      if (typeof sanitizeLegacyDirectivaNotes === 'function') {
        sanitizeLegacyDirectivaNotes(state.teachers);
      }
      migrateWorkshopsToGeneralFormat(state);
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

