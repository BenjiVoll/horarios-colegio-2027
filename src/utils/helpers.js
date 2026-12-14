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

  // 5. Opción genérica o vacía
  const isPlaceholder = rawVal === '' && /^[—\-]|Sin\s+|Todos\s+|Copiar\s+/i.test(rawText);
  return {
    html: `
      <span class="cc-rs-item-left">
        <span class="cc-rs-label ${isPlaceholder ? 'cc-rs-muted' : ''}">${escapeHtml(
          isDisabled ? `${rawText}` : rawText
        )}</span>
      </span>
    `,
    searchKey: normalizeTextForMatch(rawText)
  };
}

function updateRichSelectTrigger(selectEl) {
  if (!selectEl || !selectEl._ccRichTrigger) return;
  const triggerBtn = selectEl._ccRichTrigger;
  const wrapper = selectEl._ccRichWrapper;
  const opts = selectEl.options ? Array.from(selectEl.options) : [];
  const selectedOpt =
    opts[selectEl.selectedIndex] || opts.find((o) => o.selected) || opts[0] || { value: '', textContent: '—' };

  triggerBtn.disabled = Boolean(selectEl.disabled);
  triggerBtn.title = String(selectedOpt?.textContent || '').trim();
  if (wrapper && wrapper.classList) {
    wrapper.classList.toggle('is-disabled', Boolean(selectEl.disabled));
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
  if (!selectEl || selectEl.disabled) return;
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

  const renderFilteredOptions = (filterQuery = '') => {
    const normQ = normalizeTextForMatch(filterQuery);
    listEl.innerHTML = '';
    let visibleCount = 0;

    opts.forEach((opt, idx) => {
      const desc = buildRichOptionDescriptor(opt, false);
      if (normQ && !desc.searchKey.includes(normQ)) return;
      visibleCount++;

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
        if (changed && typeof Event === 'function') {
          selectEl.dispatchEvent(new Event('change', { bubbles: true }));
        }
      });

      listEl.appendChild(itemBtn);
    });

    if (visibleCount === 0) {
      listEl.innerHTML = `<div class="cc-rs-empty">Sin coincidencias para "${escapeHtml(filterQuery)}"</div>`;
    }
  };

  renderFilteredOptions('');

  portal.classList.remove('hidden');
  wrapper.classList.add('is-open');
  triggerBtn.setAttribute('aria-expanded', 'true');
  activeRichSelectState = { selectEl, wrapper, triggerBtn };

  positionRichSelectPortal(triggerBtn, portal);

  const selectedItem = listEl.querySelector('.cc-rs-option.is-selected');
  if (selectedItem && typeof selectedItem.scrollIntoView === 'function') {
    selectedItem.scrollIntoView({ block: 'nearest' });
  }

  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      renderFilteredOptions(e.target.value || '');
    });
    searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        closeActiveRichSelect();
        triggerBtn.focus();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const firstEnabled = listEl.querySelector('.cc-rs-option:not(:disabled)');
        if (firstEnabled) firstEnabled.click();
      }
    });
    if ((window.innerWidth || 1024) > 768) {
      setTimeout(() => searchInput.focus(), 15);
    }
  }
}

function bindGlobalRichSelectEventsOnce() {
  if (richSelectGlobalBound || !isRichSelectDomSupported()) return;
  richSelectGlobalBound = true;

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

  window.addEventListener(
    'scroll',
    (e) => {
      if (!activeRichSelectState) return;
      const portal = document.getElementById('ccRichSelectPortal');
      if (portal && e.target && portal.contains(e.target)) return;
      positionRichSelectPortal(activeRichSelectState.triggerBtn, portal);
    },
    true
  );

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && activeRichSelectState) {
      closeActiveRichSelect();
    }
  });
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

    selectEl._ccRichWrapper = wrapper;
    selectEl._ccRichTrigger = triggerBtn;

    triggerBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      openRichSelectMenu(selectEl);
    });

    selectEl.addEventListener('change', () => {
      updateRichSelectTrigger(selectEl);
    });
  }

  if (selectEl._ccRichWrapper) {
    selectEl._ccRichWrapper.classList.toggle('hidden', selectEl.classList.contains('hidden'));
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


