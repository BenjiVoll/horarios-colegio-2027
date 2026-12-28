/* ==========================================================================
   HISTORIAL PARA DESHACER / REHACER (UNDO / REDO)
   ========================================================================== */
function pushUndoSnapshot() {
  undoStack.push(JSON.stringify(state));
  if (undoStack.length > 30) {
    undoStack.shift();
  }
  redoStack = [];
  updateUndoButton();
}

function performUndo() {
  if (undoStack.length === 0) return;
  const previousJson = undoStack.pop();
  try {
    redoStack.push(JSON.stringify(state));
    if (redoStack.length > 30) {
      redoStack.shift();
    }
    state = JSON.parse(previousJson);
    saveState();
    renderAll();
    showToast('↩️ Se deshizo el último cambio.', 'info');
  } catch (err) {
    console.error('Error al deshacer:', err);
  }
  updateUndoButton();
}

function performRedo() {
  if (redoStack.length === 0) return;
  const nextJson = redoStack.pop();
  try {
    undoStack.push(JSON.stringify(state));
    if (undoStack.length > 30) {
      undoStack.shift();
    }
    state = JSON.parse(nextJson);
    saveState();
    renderAll();
    showToast('↪️ Se rehizo el último cambio.', 'info');
  } catch (err) {
    console.error('Error al rehacer:', err);
  }
  updateUndoButton();
}

function updateUndoButton() {
  const btnUndo = document.getElementById('btnUndo');
  if (btnUndo) {
    btnUndo.disabled = undoStack.length === 0;
  }
  const btnRedo = document.getElementById('btnRedo');
  if (btnRedo) {
    btnRedo.disabled = redoStack.length === 0;
  }
}

const MAX_TEACHER_EXIT_MINUTES = 18 * 60; // Tope máximo de salida docente: 18:00 hrs

function parseTimeToMinutes(hhmm) {
  const m = String(hhmm || '').trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h < 0 || h > 23 || min < 0 || min > 59) return null;
  return h * 60 + min;
}

function formatMinutesToHHMM(totalMins) {
  const safe = Math.max(0, Math.round(Number(totalMins || 0)));
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function calculateShiftDayMinutes(dayShift) {
  if (!dayShift || !dayShift.start || !dayShift.end) return 0;
  const s = parseTimeToMinutes(dayShift.start);
  const e = parseTimeToMinutes(dayShift.end);
  if (s === null || e === null || e <= s) return 0;
  return e - s;
}

function calculateShiftWeeklyMinutes(workShift) {
  if (!workShift || typeof workShift !== 'object') return 0;
  let total = 0;
  for (let d = 0; d < 5; d++) {
    total += calculateShiftDayMinutes(workShift[d] || workShift[String(d)]);
  }
  return total;
}

function hasConfiguredWorkShift(workShift) {
  if (!workShift || typeof workShift !== 'object') return false;
  for (let d = 0; d < 5; d++) {
    const ds = workShift[d] || workShift[String(d)];
    if (ds && ds.start && ds.end) return true;
  }
  return false;
}

/**
 * Sugiere automáticamente un horario de marcaje (Lun–Vie) según horas de contrato
 * respetando el tramo en aula del profesor y el tope máximo de salida a las 18:00.
 */
function suggestWorkShiftForTeacher(teacherId, contractChrono = 38) {
  const targetMins = Math.max(60, Math.round(Number(contractChrono || 38) * 60));
  const defaultStart = 8 * 60 + 15; // 08:15
  const friBaseEnd = 14 * 60; // 14:00
  const monThuBaseEnd = 15 * 60 + 40; // 15:40

  // Detectar tramo mínimo real en aula por día si el docente ya existe en el horario
  const classPeriods = (typeof state !== 'undefined' && Array.isArray(state.periods) ? state.periods : []).filter(
    (p) => p.type !== 'break'
  );
  const dayStart = [defaultStart, defaultStart, defaultStart, defaultStart, defaultStart];
  const dayMinEnd = [defaultStart, defaultStart, defaultStart, defaultStart, defaultStart];
  const hasClassOnDay = [false, false, false, false, false];

  if (teacherId && typeof findTeacherAssignmentsAtSlot === 'function') {
    for (let d = 0; d < 5; d++) {
      classPeriods.forEach((p) => {
        if (typeof isPeriodDisabledOnDay === 'function' && isPeriodDisabledOnDay(p, d)) return;
        const slots = findTeacherAssignmentsAtSlot(teacherId, d, p.id);
        if (slots.length > 0) {
          hasClassOnDay[d] = true;
          const stStr = d === 4 && p.friStart && p.friStart !== '—' ? p.friStart : p.start;
          const enStr = d === 4 && p.friEnd && p.friEnd !== '—' ? p.friEnd : p.end;
          const stM = parseTimeToMinutes(stStr);
          const enM = parseTimeToMinutes(enStr);
          if (stM !== null && stM < dayStart[d]) dayStart[d] = stM;
          if (enM !== null && enM > dayMinEnd[d]) dayMinEnd[d] = enM;
        }
      });
    }
  }

  // Determinar días activos (si tiene contrato >= 30h, Lun–Vie; si < 30h, usar días con clases o Lun–Vie proporcional)
  const activeDays = [0, 1, 2, 3, 4];
  const dayEnd = activeDays.map((d) => {
    if (hasClassOnDay[d]) return Math.min(MAX_TEACHER_EXIT_MINUTES, dayMinEnd[d]);
    return d === 4 ? friBaseEnd : Math.min(monThuBaseEnd, defaultStart + Math.floor(targetMins / 5));
  });

  // Ajustar si ya superó o le falta respecto al contrato
  const currentTotal = () => activeDays.reduce((acc, d) => acc + Math.max(0, dayEnd[d] - dayStart[d]), 0);

  // Si falta tiempo para llegar al contrato, repartir primero en Lun–Jue hasta 18:00 y luego Viernes hasta 18:00
  let diff = targetMins - currentTotal();
  const expandOrder = [0, 1, 2, 3, 4];
  let safety = 0;
  while (diff > 0 && safety < 200) {
    safety++;
    const expandable = expandOrder.filter((d) => dayEnd[d] < MAX_TEACHER_EXIT_MINUTES);
    if (expandable.length === 0) break;
    // Priorizar Lun–Jue antes de extender el viernes más allá de las 14:15
    const monThuExp = expandable.filter((d) => d < 4);
    const pool = monThuExp.length > 0 ? monThuExp : expandable;
    const step = Math.max(5, Math.min(15, Math.ceil(diff / pool.length)));
    for (const d of pool) {
      if (diff <= 0) break;
      const room = MAX_TEACHER_EXIT_MINUTES - dayEnd[d];
      const add = Math.min(room, diff, step);
      dayEnd[d] += add;
      diff -= add;
    }
  }

  // Si sobró tiempo respecto al contrato (contratos cortos), recortar en días sin clases o después del último bloque en aula
  diff = currentTotal() - targetMins;
  safety = 0;
  while (diff > 0 && safety < 200) {
    safety++;
    const shrinkable = [4, 3, 2, 1, 0].filter((d) => {
      const floor = hasClassOnDay[d] ? dayMinEnd[d] : dayStart[d];
      return dayEnd[d] > floor;
    });
    if (shrinkable.length === 0) break;
    const step = Math.max(5, Math.min(15, Math.ceil(diff / shrinkable.length)));
    for (const d of shrinkable) {
      if (diff <= 0) break;
      const floor = hasClassOnDay[d] ? dayMinEnd[d] : dayStart[d];
      const cut = Math.min(dayEnd[d] - floor, diff, step);
      dayEnd[d] -= cut;
      diff -= cut;
    }
  }

  const result = {};
  for (let d = 0; d < 5; d++) {
    if (dayEnd[d] > dayStart[d]) {
      result[d] = {
        start: formatMinutesToHHMM(dayStart[d]),
        end: formatMinutesToHHMM(Math.min(MAX_TEACHER_EXIT_MINUTES, dayEnd[d]))
      };
    } else {
      result[d] = { start: '', end: '' };
    }
  }
  return result;
}

function debounce(fn, waitMs = 150) {
  let timer = null;
  return function debounced(...args) {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      timer = null;
      fn.apply(this, args);
    }, waitMs);
  };
}

function uid(prefix = 'id') {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function slotKey(courseId, dayIndex, periodId) {
  return `${courseId}__${dayIndex}__${periodId}`;
}

function unavailableKey(teacherId, dayIndex, periodId) {
  return `${teacherId}__${dayIndex}__${periodId}`;
}

function hexToRgba(hex, alpha = 0.14) {
  const clean = (hex || '#2563eb').replace('#', '');
  const bigint = parseInt(clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean, 16);
  const r = (bigint >> 16) & 255;
  const g = (bigint >> 8) & 255;
  const b = bigint & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function showToast(message, type = 'info', options = {}) {
  const showUndo = Boolean(options && options.undoable && typeof performUndo === 'function' && undoStack.length > 0);
  if (typeof Swal !== 'undefined' && typeof Swal.mixin === 'function') {
    const iconMap = {
      success: 'success',
      error: 'error',
      warn: 'warning',
      warning: 'warning',
      info: 'info'
    };
    const swalIcon = iconMap[type] || 'info';
    const cleanMsg = String(message ?? '')
      .replace(/^(?:[✅⚠️🚫💾↩️↪️📋📅🏫🔓🧹💬📍🚀🔒⛔]+\uFE0F?\s*)+/u, '')
      .trim();
    const Toast = Swal.mixin({
      toast: true,
      position: 'top-end',
      showConfirmButton: showUndo,
      confirmButtonText: '↩️ Deshacer',
      showCloseButton: true,
      timer: showUndo ? 6000 : type === 'error' || type === 'warn' ? 5200 : 3800,
      timerProgressBar: true,
      buttonsStyling: false,
      customClass: {
        popup: `cc-swal-toast cc-swal-toast-${type}`,
        title: 'cc-swal-toast-title',
        confirmButton: 'cc-swal-toast-undo-btn'
      },
      didOpen: (toastEl) => {
        if (toastEl && typeof toastEl.addEventListener === 'function') {
          toastEl.addEventListener('mouseenter', Swal.stopTimer);
          toastEl.addEventListener('mouseleave', Swal.resumeTimer);
        }
      }
    });
    Toast.fire({
      icon: swalIcon,
      title: cleanMsg || String(message ?? '')
    }).then((res) => {
      if (showUndo && res && res.isConfirmed) {
        performUndo();
      }
    });
    return;
  }

  const container = document.getElementById('toastContainer');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => {
    toast.remove();
  }, 4400);
}

/**
 * Muestra un diálogo de confirmación moderno con SweetAlert2 (con respaldo nativo en entornos sin DOM/CDN).
 */
async function askConfirmSwal({
  title = '¿Confirmar acción?',
  html = '',
  text = '',
  icon = 'question',
  confirmText = 'Sí, continuar',
  cancelText = 'Cancelar',
  danger = false
} = {}) {
  if (typeof Swal !== 'undefined' && typeof Swal.fire === 'function') {
    const res = await Swal.fire({
      title,
      ...(html ? { html } : { text }),
      icon,
      showCancelButton: true,
      confirmButtonText: confirmText,
      cancelButtonText: cancelText,
      reverseButtons: true,
      focusCancel: Boolean(danger),
      buttonsStyling: false,
      customClass: {
        popup: 'cc-swal-popup',
        title: 'cc-swal-title',
        htmlContainer: 'cc-swal-html',
        actions: 'cc-swal-actions',
        confirmButton: danger ? 'cc-swal-btn cc-swal-btn-danger' : 'cc-swal-btn cc-swal-btn-primary',
        cancelButton: 'cc-swal-btn cc-swal-btn-cancel'
      }
    });
    return Boolean(res && res.isConfirmed);
  }

  const plainBody =
    text ||
    String(html || '')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(p|div|li)>/gi, '\n')
      .replace(/<[^>]+>/g, '')
      .replace(/[ \t]+/g, ' ')
      .trim();
  const promptStr = plainBody ? `${title}\n\n${plainBody}` : title;
  return Boolean(typeof confirm === 'function' ? confirm(promptStr) : true);
}

function isPeriodDisabledOnDay(period, dayIndex) {
  if (!period) return true;
  if (period.type === 'break') return true;
  if (Number(dayIndex) === 4 && period.type === 'class_mon_thu') return true;
  return false;
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Genera una sigla corta limpia, sin espacios finales y resistente a colisiones para un curso.
 */
function computeCourseShortLabel(courseName, coursesList = [], editingId = '', existingShort = '') {
  const cleanName = String(courseName || '').trim().replace(/\s+/g, ' ');
  if (!cleanName) return '';

  const buildCandidate = (nameStr) => {
    const trimmed = String(nameStr || '').trim().replace(/\s+/g, ' ');
    if (!trimmed) return '';
    const norm = normalizeTextForMatch(trimmed).replace(/\s+/g, ' ');

    const pkMatch = norm.match(/^(?:pre[\s-]*kinder|pk)(?:\s+([a-z0-9]{1,2}))?$/i);
    if (pkMatch) {
      const sec = pkMatch[1] ? pkMatch[1].toUpperCase() : '';
      return `PK${sec}`.slice(0, 6);
    }

    const kinderMatch = norm.match(/^(?:kinder|kin)(?:\s+(?:nivel\s+)?([a-z0-9]{1,2}))?$/i);
    if (kinderMatch) {
      const sec = kinderMatch[1] ? kinderMatch[1].toUpperCase() : '';
      return `Kín${sec}`.slice(0, 6);
    }

    const ordMatch = norm.match(/^(\d{1,2})\s*(?:º|°|o|er|ro|do|to|mo)?(?:\s+(.*))?$/i);
    if (ordMatch) {
      const num = ordMatch[1];
      const rest = (ordMatch[2] || '').trim();
      const isMedio = /\b(medi[oa])\b/i.test(rest);
      const remainder = rest
        .replace(/\b(ano|basic[oa]|ensenanza|medi[oa]|curso|seccion|letra)\b/gi, ' ')
        .replace(/\s+/g, ' ')
        .trim();

      let section = '';
      if (remainder) {
        const compactRem = remainder.replace(/\s+/g, '');
        section = (/^[a-z0-9]{1,2}$/i.test(compactRem) ? compactRem : compactRem.slice(0, 2)).toUpperCase();
      }
      return `${num}º${isMedio ? 'M' : ''}${section}`.slice(0, 6);
    }

    return trimmed.slice(0, 4).trim();
  };

  const list = Array.isArray(coursesList) ? coursesList : [];
  const existingCourse = editingId ? list.find((c) => c && c.id === editingId) : null;
  const trimmedExisting = String(existingShort || '').trim();

  let candidate = buildCandidate(cleanName);
  if (trimmedExisting.length >= 1 && trimmedExisting.length <= 6 && existingCourse) {
    const sameName = normalizeTextForMatch(existingCourse.name) === normalizeTextForMatch(cleanName);
    const sameBase = buildCandidate(existingCourse.name) === candidate;
    if (sameName || sameBase) {
      candidate = trimmedExisting;
    }
  }

  const usedShorts = new Set(
    list
      .filter((c) => c && c.id !== editingId)
      .map((c) => String(c.short || '').trim().toLowerCase())
      .filter(Boolean)
  );

  if (!usedShorts.has(candidate.toLowerCase())) {
    return candidate;
  }

  const words = cleanName.split(' ').filter(Boolean);
  const lastWord = words.length > 1 ? words[words.length - 1].replace(/[^a-zA-Z0-9ÑñÁÉÍÓÚáéíóú]/g, '') : '';
  if (lastWord) {
    const letter = lastWord.slice(0, 1).toUpperCase();
    const alt1 = `${candidate.slice(0, 5).trim()}${letter}`;
    if (!usedShorts.has(alt1.toLowerCase())) {
      return alt1;
    }
    const twoChars = lastWord.slice(0, 2).toUpperCase();
    const alt2 = `${candidate.slice(0, 4).trim()}${twoChars}`;
    if (!usedShorts.has(alt2.toLowerCase())) {
      return alt2;
    }
  }

  for (let n = 2; n < 100; n++) {
    const suffix = String(n);
    const base = candidate.slice(0, Math.max(1, 6 - suffix.length)).trim();
    const alt = `${base}${suffix}`;
    if (!usedShorts.has(alt.toLowerCase())) {
      return alt;
    }
  }

  return candidate;
}

function normalizeTextForMatch(str) {
  return String(str ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

/**
 * Determina si un curso corresponde al 1º Ciclo Básico (1º a 4º Básico).
 */
function isFirstCycleCourse(courseOrId) {
  const course =
    typeof courseOrId === 'string'
      ? (state.courses || []).find((c) => c.id === courseOrId)
      : courseOrId;
  if (!course) return false;
  if (['c1', 'c2', 'c3', 'c4'].includes(String(course.id || '').trim())) {
    return true;
  }
  const combined = normalizeTextForMatch(`${course.short || ''} ${course.name || ''}`);
  if (combined.includes('medio') || combined.includes('kinder') || combined.includes('prekinder')) {
    return false;
  }
  return /(^|\s)[1-4]\s*(º|°|o|er|ro|do|to)?(\s|$|basico|ano)/i.test(combined) ||
    /\b(primero|segundo|tercero|cuarto)\b/i.test(combined);
}

/**
 * Determina si un curso corresponde a 3º o 4º Año Básico.
 */
function isThirdOrFourthCourse(courseOrId) {
  const course =
    typeof courseOrId === 'string'
      ? (state.courses || []).find((c) => c.id === courseOrId)
      : courseOrId;
  if (!course) return false;
  if (['c3', 'c4'].includes(String(course.id || '').trim())) {
    return true;
  }
  const combined = normalizeTextForMatch(`${course.short || ''} ${course.name || ''}`);
  if (combined.includes('medio') || combined.includes('kinder') || combined.includes('prekinder')) {
    return false;
  }
  return (
    /(^|\s)[3-4]\s*(º|°|o|er|ro|to)?(\s|$|basico|ano)/i.test(combined) ||
    /\b(tercero|cuarto)\b/i.test(combined)
  );
}

/**
 * Determina si una asignatura corresponde a Lenguaje o Matemática.
 */
function isLenguajeOrMatematica(subject, shortCode = '') {
  const normSubj = normalizeTextForMatch(subject);
  const normCode = normalizeTextForMatch(shortCode);
  if (['leng', 'len', 'lyc', 'mat', 'mate'].includes(normCode)) {
    return true;
  }
  return normSubj.includes('lenguaje') || normSubj.includes('matematica');
}

/**
 * En 3º y 4º Básico, Lenguaje y Matemática destacan soporte directo de Co-docencia (2 profesores en el mismo bloque).
 */
function canCourseSubjectHaveCoTeacher34(courseOrId, subject, shortCode = '') {
  return Boolean(isThirdOrFourthCourse(courseOrId) && isLenguajeOrMatematica(subject, shortCode));
}

function canCourseSubjectHaveTwoTeachers() {
  return false;
}

/**
 * Devuelve la lista única de IDs de profesores titulares configurados en una asignatura.
 */
function getRequirementTeacherIds(req) {
  if (!req || !req.teacherId) return [];
  return [req.teacherId];
}

/* ==========================================================================
   SELECTORES ENRIQUECIDOS (RICH CUSTOM SELECTS) CON INSIGNIAS Y BUSCADOR
   ========================================================================== */
let activeRichSelectState = null;
let richSelectGlobalBound = false;

function isRichSelectDomSupported() {
  return (
    typeof window !== 'undefined' &&
    typeof document !== 'undefined' &&
    Boolean(document.body) &&
    typeof document.body.appendChild === 'function' &&
    typeof document.createElement === 'function'
  );
}

function getRichSelectPortal() {
  if (!isRichSelectDomSupported()) return null;
  let portal = document.getElementById('ccRichSelectPortal');
  if (!portal) {
    portal = document.createElement('div');
    portal.id = 'ccRichSelectPortal';
    portal.className = 'cc-rs-portal hidden no-print';
    portal.setAttribute('role', 'listbox');
    document.body.appendChild(portal);
  }
  return portal;
}

function closeActiveRichSelect() {
  if (activeRichSelectState) {
    const { wrapper, triggerBtn } = activeRichSelectState;
    if (wrapper && wrapper.classList) wrapper.classList.remove('is-open');
    if (triggerBtn && typeof triggerBtn.setAttribute === 'function') {
      triggerBtn.setAttribute('aria-expanded', 'false');
    }
    activeRichSelectState = null;
  }
  const portal = typeof document !== 'undefined' ? document.getElementById('ccRichSelectPortal') : null;
  if (portal && portal.classList) {
    portal.classList.add('hidden');
    portal.innerHTML = '';
  }
}

/**
 * Extrae metadatos visuales (avatar docente con color, sigla de asignatura, curso, horas y estado)
 * a partir de un elemento <option> para representarlo con diseño enriquecido.
 */
function buildRichOptionDescriptor(opt, compactTrigger = false) {
  const rawVal = String(opt?.value ?? '');
  const rawText = String(opt?.textContent ?? '').trim();
  const isDisabled = Boolean(opt?.disabled);

  if (!rawText) {
    return { html: `<span class="cc-rs-label cc-rs-muted">— Seleccionar —</span>`, searchKey: '' };
  }

  const teachersList = typeof state !== 'undefined' && Array.isArray(state?.teachers) ? state.teachers : [];
  const coursesList = typeof state !== 'undefined' && Array.isArray(state?.courses) ? state.courses : [];

  // 1. Opción correspondiente a un Profesor
  const matchedTeacher = rawVal ? teachersList.find((t) => t.id === rawVal) : null;
  if (matchedTeacher) {
    const avatar = `<span class="cc-rs-avatar" style="background:${matchedTeacher.color || '#2563eb'}">${escapeHtml(
      matchedTeacher.initials || '?'
    )}</span>`;

    let statusPill = '';
    if (rawText.startsWith('⛔')) {
      const mTopon = rawText.match(/Topón\s+en\s+([^(]+)/i);
      const toponWhere = mTopon ? mTopon[1].trim() : 'Topón';
      statusPill = `<span class="cc-rs-pill cc-rs-pill-danger">⛔ ${escapeHtml(
        compactTrigger ? 'Topón' : toponWhere
      )}</span>`;
    } else if (rawText.startsWith('🔒')) {
      statusPill = `<span class="cc-rs-pill cc-rs-pill-muted">🔒 No disp.</span>`;
    } else if (rawText.startsWith('✅')) {
      statusPill = `<span class="cc-rs-pill cc-rs-pill-ok">✓ Libre</span>`;
    } else if (rawText.startsWith('🤝') || rawText.startsWith('👥')) {
      statusPill = `<span class="cc-rs-pill cc-rs-pill-sep">🤝 Co-docente</span>`;
    }

    const hrsMatch = rawText.match(/(\d+)\s*h\b/i);
    const hrsPill = hrsMatch ? `<span class="cc-rs-pill cc-rs-pill-hrs">${hrsMatch[1]}h</span>` : '';

    const showSpecialty = !compactTrigger && !statusPill && matchedTeacher.specialty;
    const subHtml = showSpecialty ? `<span class="cc-rs-sub">${escapeHtml(matchedTeacher.specialty)}</span>` : '';

    return {
      html: `
        <span class="cc-rs-item-left">
          ${avatar}
          <span class="cc-rs-text-col">
            <span class="cc-rs-label">${escapeHtml(matchedTeacher.name)}</span>
            ${subHtml}
          </span>
        </span>
        <span class="cc-rs-item-right">${hrsPill}${statusPill}</span>
      `,
      searchKey: normalizeTextForMatch(`${matchedTeacher.initials} ${matchedTeacher.name} ${matchedTeacher.specialty} ${rawText}`)
    };
  }

  // 2. Opción correspondiente a un Curso
  const matchedCourse = rawVal ? coursesList.find((c) => c.id === rawVal) : null;
  if (matchedCourse) {
    const cBadge = `<span class="cc-rs-course-badge">${escapeHtml(matchedCourse.short || '🏫')}</span>`;
    let statusPill = '';
    if (/Entrar en Co-docencia/i.test(rawText)) {
      statusPill = `<span class="cc-rs-pill cc-rs-pill-sep">🤝 Co-docencia</span>`;
    } else if (/Bloque Libre/i.test(rawText)) {
      statusPill = `<span class="cc-rs-pill cc-rs-pill-ok">✓ Libre</span>`;
    } else if (/Ocupado/i.test(rawText)) {
      const occMatch = rawText.match(/Ocupado\s+con\s+([^\[]+)/i);
      const occTxt = occMatch && !compactTrigger ? occMatch[1].trim() : 'Ocupado';
      statusPill = `<span class="cc-rs-pill cc-rs-pill-warn">${escapeHtml(occTxt)}</span>`;
    }
    const prefixDesde = /^Desde\s+/i.test(rawText) ? 'Desde ' : '';
    return {
      html: `
        <span class="cc-rs-item-left">
          ${cBadge}
          <span class="cc-rs-label">${escapeHtml(prefixDesde + matchedCourse.name)}</span>
        </span>
        <span class="cc-rs-item-right">${statusPill}</span>
      `,
      searchKey: normalizeTextForMatch(`${matchedCourse.short} ${matchedCourse.name} ${rawText}`)
    };
  }

  // 3. Opción de Asignatura con código entre corchetes: [LENG] LENGUAJE Y COMUNICACIÓN
  const codeMatch = rawText.match(/^\[([^\]]+)\]\s*(.+)$/);
  if (codeMatch) {
    const code = codeMatch[1].trim();
    let title = codeMatch[2].trim();
    let starPill = '';
    if (/★\s*\(Su ramo\)/i.test(title)) {
      title = title.replace(/\s*★\s*\(Su ramo\)/i, '').trim();
      starPill = `<span class="cc-rs-pill cc-rs-pill-star">★ Su ramo</span>`;
    }
    return {
      html: `
        <span class="cc-rs-item-left">
          <span class="cc-rs-code">${escapeHtml(code)}</span>
          <span class="cc-rs-label">${escapeHtml(title)}</span>
        </span>
        <span class="cc-rs-item-right">${starPill}</span>
      `,
      searchKey: normalizeTextForMatch(`${code} ${title}`)
    };
  }

  // 4. Opción para agregar nueva asignatura del catálogo: + MÚSICA (Agregar al curso)
  const addSubjMatch = rawText.match(/^\+\s*(.+)$/);
  if (addSubjMatch) {
    let title = addSubjMatch[1].trim();
    const hasAddNote = /\(Agregar al curso\)/i.test(title);
    title = title.replace(/\s*\(Agregar al curso\)/i, '').trim();
    const addPill = hasAddNote && !compactTrigger ? `<span class="cc-rs-pill cc-rs-pill-hrs">+ Agregar</span>` : '';
    return {
      html: `
        <span class="cc-rs-item-left">
          <span class="cc-rs-code cc-rs-code-add">＋</span>
          <span class="cc-rs-label">${escapeHtml(title)}</span>
        </span>
        <span class="cc-rs-item-right">${addPill}</span>
      `,
      searchKey: normalizeTextForMatch(title)
    };
  }

  // 5. Opción genérica o vacía (con soporte opcional de data-sub y data-badge)
  const isPlaceholder = rawVal === '' && /^[—\-]|Sin\s+|Todos\s+|Copiar\s+/i.test(rawText);
  const customSub = !compactTrigger && opt?.dataset?.sub ? String(opt.dataset.sub).trim() : '';
  const customBadge = !compactTrigger && opt?.dataset?.badge ? String(opt.dataset.badge).trim() : '';
  const subHtml = customSub ? `<span class="cc-rs-sub">${escapeHtml(customSub)}</span>` : '';
  const badgeHtml = customBadge ? `<span class="cc-rs-pill cc-rs-pill-hrs">${escapeHtml(customBadge)}</span>` : '';
  return {
    html: `
      <span class="cc-rs-item-left">
        <span class="cc-rs-text-col">
          <span class="cc-rs-label ${isPlaceholder ? 'cc-rs-muted' : ''}">${escapeHtml(
            isDisabled ? `${rawText}` : rawText
          )}</span>
          ${subHtml}
        </span>
      </span>
      ${badgeHtml ? `<span class="cc-rs-item-right">${badgeHtml}</span>` : ''}
    `,
    searchKey: normalizeTextForMatch(`${rawText} ${opt?.dataset?.sub || ''} ${opt?.dataset?.badge || ''}`)
  };
}

function updateRichSelectTrigger(selectEl) {
  if (!selectEl || !selectEl._ccRichTrigger) return;
  const triggerBtn = selectEl._ccRichTrigger;
  const wrapper = selectEl._ccRichWrapper;
  const opts = selectEl.options ? Array.from(selectEl.options) : [];

  let selectedOpt = null;
  if (selectEl.selectedIndex >= 0 && opts[selectEl.selectedIndex]) {
    selectedOpt = opts[selectEl.selectedIndex];
  } else {
    const emptyIdx = opts.findIndex((o) => o.value === '' && !o.disabled);
    if (emptyIdx >= 0) {
      selectEl.selectedIndex = emptyIdx;
      selectedOpt = opts[emptyIdx];
    } else {
      selectedOpt = {
        value: '',
        textContent: opts.length > 0 && opts.every((o) => o.disabled) ? 'Sin opciones disponibles' : '— Seleccionar —'
      };
    }
  }

  const isDisabled = Boolean(selectEl.disabled);
  triggerBtn.disabled = isDisabled;
  if (isDisabled) {
    triggerBtn.setAttribute('aria-disabled', 'true');
    if (activeRichSelectState && activeRichSelectState.selectEl === selectEl) {
      closeActiveRichSelect();
    }
  } else {
    triggerBtn.removeAttribute('aria-disabled');
  }
  triggerBtn.title = String(selectedOpt?.textContent || '').trim();
  if (wrapper && wrapper.classList) {
    wrapper.classList.toggle(
      'hidden',
      Boolean(selectEl.classList && selectEl.classList.contains('hidden')) || Boolean(selectEl.hidden)
    );
    wrapper.classList.toggle('is-disabled', isDisabled);
    wrapper.classList.toggle('is-invalid', Boolean(selectEl.classList && selectEl.classList.contains('input-invalid')));
  }

  const desc = buildRichOptionDescriptor(selectedOpt, true);
  triggerBtn.innerHTML = `
    <span class="cc-rs-trigger-content">${desc.html}</span>
    <span class="cc-rs-chevron" aria-hidden="true">
      <svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
        <polyline points="5 7.5 10 12.5 15 7.5"></polyline>
      </svg>
    </span>
  `;
}

function positionRichSelectPortal(triggerBtn, portal) {
  if (!triggerBtn || !portal || typeof triggerBtn.getBoundingClientRect !== 'function') return;
  const rect = triggerBtn.getBoundingClientRect();
  const vw = window.innerWidth || 1024;
  const vh = window.innerHeight || 768;

  const isCompactTopbar = Boolean(triggerBtn.closest('.cc-rich-select-topbar'));
  const minPortalWidth = isCompactTopbar ? 130 : 290;
  const desiredWidth = Math.min(Math.max(rect.width, minPortalWidth), vw - 16);
  let left = rect.left;
  if (left + desiredWidth > vw - 8) {
    left = Math.max(8, vw - desiredWidth - 8);
  }

  const spaceBelow = vh - rect.bottom - 10;
  const spaceAbove = rect.top - 10;
  const openUpward = spaceBelow < 230 && spaceAbove > spaceBelow;

  portal.style.width = `${Math.round(desiredWidth)}px`;
  portal.style.left = `${Math.round(left)}px`;

  if (openUpward) {
    portal.style.top = 'auto';
    portal.style.bottom = `${Math.round(vh - rect.top + 5)}px`;
    portal.style.maxHeight = `${Math.max(160, Math.min(340, spaceAbove - 6))}px`;
  } else {
    portal.style.bottom = 'auto';
    portal.style.top = `${Math.round(rect.bottom + 5)}px`;
    portal.style.maxHeight = `${Math.max(160, Math.min(340, spaceBelow - 6))}px`;
  }
}

function openRichSelectMenu(selectEl) {
  if (!selectEl) return;
  if (selectEl.disabled) {
    updateRichSelectTrigger(selectEl);
    return;
  }
  const portal = getRichSelectPortal();
  if (!portal) return;

  const wrapper = selectEl._ccRichWrapper;
  const triggerBtn = selectEl._ccRichTrigger;
  if (activeRichSelectState && activeRichSelectState.selectEl === selectEl) {
    closeActiveRichSelect();
    return;
  }

  closeActiveRichSelect();

  const opts = Array.from(selectEl.options || []);
  const showSearch = opts.length >= 7;
  const cachedEntries = opts.map((opt, idx) => ({
    opt,
    idx,
    desc: buildRichOptionDescriptor(opt, false),
    groupLabel:
      opt.parentElement && opt.parentElement.tagName === 'OPTGROUP' ? String(opt.parentElement.label || '').trim() : ''
  }));

  portal.innerHTML = `
    ${
      showSearch
        ? `<div class="cc-rs-search-wrap">
             <input type="search" class="cc-rs-search-input" placeholder="🔍 Filtrar opciones..." autocomplete="off" />
           </div>`
        : ''
    }
    <div class="cc-rs-options-scroll"></div>
  `;

  const listEl = portal.querySelector('.cc-rs-options-scroll');
  const searchInput = portal.querySelector('.cc-rs-search-input');
  let highlightedPos = -1;

  const getEnabledButtons = () => Array.from(listEl.querySelectorAll('.cc-rs-option:not(:disabled)'));

  const setHighlight = (nextPos, shouldScroll = true) => {
    const enabled = getEnabledButtons();
    enabled.forEach((btn) => btn.classList.remove('is-highlighted'));
    if (enabled.length === 0) {
      highlightedPos = -1;
      return;
    }
    const clamped = ((nextPos % enabled.length) + enabled.length) % enabled.length;
    highlightedPos = clamped;
    const targetBtn = enabled[clamped];
    targetBtn.classList.add('is-highlighted');
    if (shouldScroll && typeof targetBtn.scrollIntoView === 'function') {
      targetBtn.scrollIntoView({ block: 'nearest' });
    }
  };

  const renderFilteredOptions = (filterQuery = '') => {
    const normQ = normalizeTextForMatch(filterQuery);
    listEl.innerHTML = '';
    let visibleCount = 0;
    let lastGroupLabel = null;

    cachedEntries.forEach(({ opt, idx, desc, groupLabel }) => {
      if (normQ && !desc.searchKey.includes(normQ)) return;
      visibleCount++;

      if (groupLabel && groupLabel !== lastGroupLabel) {
        lastGroupLabel = groupLabel;
        const groupEl = document.createElement('div');
        groupEl.className = 'cc-rs-group-header';
        groupEl.textContent = groupLabel;
        listEl.appendChild(groupEl);
      }

      const isSelected = idx === selectEl.selectedIndex;
      const itemBtn = document.createElement('button');
      itemBtn.type = 'button';
      itemBtn.className = `cc-rs-option ${isSelected ? 'is-selected' : ''} ${opt.disabled ? 'is-disabled' : ''}`;
      itemBtn.disabled = Boolean(opt.disabled);
      itemBtn.title = String(opt?.textContent || '').trim();
      itemBtn.setAttribute('role', 'option');
      itemBtn.setAttribute('aria-selected', String(isSelected));
      itemBtn.innerHTML = `
        <span class="cc-rs-option-body">${desc.html}</span>
        <span class="cc-rs-check" aria-hidden="true">${isSelected ? '✓' : ''}</span>
      `;

      itemBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (opt.disabled) return;
        const changed = selectEl.selectedIndex !== idx || selectEl.value !== opt.value;
        selectEl.selectedIndex = idx;
        selectEl.value = opt.value;
        updateRichSelectTrigger(selectEl);
        closeActiveRichSelect();
        triggerBtn.focus();
        if (changed && typeof Event === 'function') {
          selectEl.dispatchEvent(new Event('change', { bubbles: true }));
        }
      });

      listEl.appendChild(itemBtn);
    });

    if (visibleCount === 0) {
      listEl.innerHTML = `<div class="cc-rs-empty">Sin coincidencias para "${escapeHtml(filterQuery)}"</div>`;
      highlightedPos = -1;
      return;
    }

    const enabled = getEnabledButtons();
    const selIdx = enabled.findIndex((btn) => btn.classList.contains('is-selected'));
    setHighlight(selIdx >= 0 ? selIdx : 0, false);
  };

  renderFilteredOptions('');

  portal.classList.remove('hidden');
  wrapper.classList.add('is-open');
  triggerBtn.setAttribute('aria-expanded', 'true');
  activeRichSelectState = {
    selectEl,
    wrapper,
    triggerBtn,
    handleKeydown(e) {
      const enabled = getEnabledButtons();
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (enabled.length > 0) setHighlight(highlightedPos + 1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (enabled.length > 0) setHighlight(highlightedPos - 1);
      } else if (e.key === 'Home' && document.activeElement !== searchInput) {
        e.preventDefault();
        if (enabled.length > 0) setHighlight(0);
      } else if (e.key === 'End' && document.activeElement !== searchInput) {
        e.preventDefault();
        if (enabled.length > 0) setHighlight(enabled.length - 1);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const targetBtn = enabled[highlightedPos] || enabled[0];
        if (targetBtn) targetBtn.click();
      }
    }
  };

  positionRichSelectPortal(triggerBtn, portal);

  const selectedItem = listEl.querySelector('.cc-rs-option.is-selected');
  if (selectedItem && typeof selectedItem.scrollIntoView === 'function') {
    selectedItem.scrollIntoView({ block: 'nearest' });
  }

  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      renderFilteredOptions(e.target.value || '');
    });
    if ((window.innerWidth || 1024) > 768) {
      setTimeout(() => searchInput.focus(), 15);
    }
  }
}

function bindGlobalRichSelectEventsOnce() {
  if (richSelectGlobalBound || !isRichSelectDomSupported()) return;
  richSelectGlobalBound = true;

  // Si el usuario hace clic en el <label for="..."> sobre un selector enriquecido, abrir el menú personalizado en lugar del <select> nativo oculto
  document.addEventListener('click', (e) => {
    const label = e.target && typeof e.target.closest === 'function' ? e.target.closest('label[for]') : null;
    if (!label) return;
    const forId = label.getAttribute('for');
    if (!forId) return;
    const targetEl = document.getElementById(forId);
    if (targetEl && targetEl.tagName === 'SELECT' && targetEl._ccRichTrigger) {
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      if (!targetEl.disabled) {
        targetEl._ccRichTrigger.focus();
        openRichSelectMenu(targetEl);
      }
    }
  });

  document.addEventListener('click', (e) => {
    if (!activeRichSelectState) return;
    const portal = document.getElementById('ccRichSelectPortal');
    const target = e.target;
    if (activeRichSelectState.wrapper && activeRichSelectState.wrapper.contains(target)) return;
    if (portal && portal.contains(target)) return;
    closeActiveRichSelect();
  });

  window.addEventListener('resize', () => {
    if (activeRichSelectState) closeActiveRichSelect();
  });

  let scrollRafPending = false;
  window.addEventListener(
    'scroll',
    (e) => {
      if (!activeRichSelectState) return;
      const portal = document.getElementById('ccRichSelectPortal');
      if (portal && e.target && portal.contains(e.target)) return;
      if (scrollRafPending) return;
      scrollRafPending = true;
      const raf = typeof requestAnimationFrame === 'function' ? requestAnimationFrame : (cb) => setTimeout(cb, 16);
      raf(() => {
        scrollRafPending = false;
        if (!activeRichSelectState) return;
        const p = document.getElementById('ccRichSelectPortal');
        if (p) positionRichSelectPortal(activeRichSelectState.triggerBtn, p);
      });
    },
    true
  );

  window.addEventListener(
    'keydown',
    (e) => {
      if (!activeRichSelectState) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        const prevTrigger = activeRichSelectState.triggerBtn;
        closeActiveRichSelect();
        if (prevTrigger && typeof prevTrigger.focus === 'function') prevTrigger.focus();
        return;
      }
      if (typeof activeRichSelectState.handleKeydown === 'function') {
        activeRichSelectState.handleKeydown(e);
      }
    },
    true
  );
}

function enhanceRichSelect(selectEl) {
  if (!isRichSelectDomSupported()) return;
  if (
    !selectEl ||
    !selectEl.parentNode ||
    typeof selectEl.getBoundingClientRect !== 'function' ||
    typeof selectEl.parentNode.insertBefore !== 'function'
  ) {
    return;
  }
  if (selectEl.dataset && selectEl.dataset.noRich === 'true') return;

  bindGlobalRichSelectEventsOnce();

  if (!selectEl._ccRichWrapper) {
    const wrapper = document.createElement('div');
    wrapper.className = 'cc-rich-select';
    if (selectEl.classList.contains('year-select')) wrapper.classList.add('cc-rich-select-topbar');
    if (selectEl.classList.contains('form-control-sm')) wrapper.classList.add('cc-rich-select-sm');
    if (selectEl.classList.contains('form-control-lg')) wrapper.classList.add('cc-rich-select-lg');
    if (selectEl.style && selectEl.style.width === 'auto') wrapper.classList.add('cc-rich-select-auto');
    if (selectEl.style && selectEl.style.minWidth) wrapper.style.minWidth = selectEl.style.minWidth;

    const triggerBtn = document.createElement('button');
    triggerBtn.type = 'button';
    triggerBtn.className = 'cc-rs-trigger';
    triggerBtn.setAttribute('aria-haspopup', 'listbox');
    triggerBtn.setAttribute('aria-expanded', 'false');

    selectEl.parentNode.insertBefore(wrapper, selectEl);
    wrapper.appendChild(selectEl);
    wrapper.appendChild(triggerBtn);
    selectEl.classList.add('cc-rs-native-hidden');
    selectEl.setAttribute('tabindex', '-1');
    selectEl.setAttribute('aria-hidden', 'true');

    selectEl._ccRichWrapper = wrapper;
    selectEl._ccRichTrigger = triggerBtn;

    triggerBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      openRichSelectMenu(selectEl);
    });

    triggerBtn.addEventListener('keydown', (e) => {
      if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && !activeRichSelectState) {
        e.preventDefault();
        openRichSelectMenu(selectEl);
      }
    });

    selectEl.addEventListener('change', () => {
      updateRichSelectTrigger(selectEl);
    });
  }

  if (selectEl._ccRichWrapper) {
    selectEl._ccRichWrapper.classList.toggle(
      'hidden',
      Boolean(selectEl.classList && selectEl.classList.contains('hidden')) || Boolean(selectEl.hidden)
    );
    selectEl._ccRichWrapper.classList.toggle('is-disabled', Boolean(selectEl.disabled));
  }

  updateRichSelectTrigger(selectEl);
}

function refreshAllRichSelects(root = null) {
  if (!isRichSelectDomSupported()) return;
  const scope = root && typeof root.querySelectorAll === 'function' ? root : document;
  const selects = scope.querySelectorAll('select.form-control, select.year-select');
  if (!selects || typeof selects.forEach !== 'function') return;
  selects.forEach((sel) => enhanceRichSelect(sel));
}

function isGeneralWorkshopAssignment(item, teacherByIdMap = null) {
  if (!item || !item.teacherId) return false;
  const t = teacherByIdMap
    ? teacherByIdMap.get(item.teacherId)
    : typeof state !== 'undefined' && Array.isArray(state.teachers)
    ? state.teachers.find((x) => x && x.id === item.teacherId)
    : null;
  return Boolean(t && t.isMultiCourseWorkshop);
}

function getWorkshopCycleLabel(courseIdOrObj) {
  const cid = typeof courseIdOrObj === 'string' ? courseIdOrObj : courseIdOrObj?.id || '';
  if (['c1', 'c2', 'c3', 'c4'].includes(cid)) return '1º Ciclo (1º–4º)';
  if (['c5', 'c6', 'c7', 'c8'].includes(cid)) return '2º Ciclo (5º–8º)';
  return 'Taller por Ciclo';
}


