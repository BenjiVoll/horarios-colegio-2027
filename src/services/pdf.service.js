/**
 * Servicio de Generación y Exportación de Documentos PDF Vectoriales Oficiales
 * Utiliza jsPDF + jsPDF-AutoTable para exportar horarios y reportes institucionales
 * con dimensiones exactas (A4, Carta, Oficio), membrete oficial, colores y firmas.
 */

let cachedLogoDataUrl = null;
let logoLoadAttempted = false;

/**
 * Carga el logotipo institucional y lo convierte a DataURL Base64 para incrustarlo en el PDF
 */
async function getInstitutionalLogoDataUrl() {
  if (logoLoadAttempted) return cachedLogoDataUrl;
  logoLoadAttempted = true;
  return new Promise((resolve) => {
    try {
      const img = new Image();
      img.crossOrigin = 'Anonymous';
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = img.naturalWidth || 200;
          canvas.height = img.naturalHeight || 200;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0);
          cachedLogoDataUrl = canvas.toDataURL('image/png');
          resolve(cachedLogoDataUrl);
        } catch (err) {
          resolve(null);
        }
      };
      img.onerror = () => resolve(null);
      img.src = 'assets/img/logo-colegio.png';
    } catch (e) {
      resolve(null);
    }
  });
}

/**
 * Convierte un color hexadecimal (#RRGGBB) a arreglo RGB [r, g, b] mezclándolo con blanco (tint)
 */
function hexToRgbArray(hex, tintFactor = 1) {
  const clean = String(hex || '#2563eb').replace('#', '').trim();
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [241, 245, 249];
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  if (tintFactor >= 1) return [r, g, b];
  return [
    Math.round(255 - (255 - r) * tintFactor),
    Math.round(255 - (255 - g) * tintFactor),
    Math.round(255 - (255 - b) * tintFactor)
  ];
}

/**
 * Indica si una asignación o requerimiento corresponde a un taller multi-curso general.
 */
function isPdfGeneralWorkshop(item) {
  return Boolean(item && typeof isGeneralWorkshopAssignment === 'function' && isGeneralWorkshopAssignment(item));
}

/**
 * Retorna la etiqueta de ciclo de taller en formato completo o corto ('1º Ciclo' / '2º Ciclo').
 */
function getPdfWorkshopCycleLabel(courseIdOrObj, shortOnly = false) {
  const full = typeof getWorkshopCycleLabel === 'function' ? getWorkshopCycleLabel(courseIdOrObj) : 'Taller por Ciclo';
  return shortOnly ? full.replace(/\s*\(.*?\)/, '').trim() : full;
}

const PDF_COURSE_PALETTE = [
  '#7c3aed', // 1º Violeta
  '#2563eb', // 2º Azul
  '#0891b2', // 3º Cian
  '#059669', // 4º Esmeralda
  '#d97706', // 5º Ámbar
  '#db2777', // 6º Rosa
  '#4f46e5', // 7º Índigo
  '#dc2626', // 8º Terracota
  '#0d9488',
  '#9333ea',
  '#65a30d',
  '#ea580c'
];

const PDF_SUBJECT_PALETTE = {
  LENG: '#2563eb',
  MAT: '#dc2626',
  HIST: '#d97706',
  CN: '#059669',
  ING: '#7c3aed',
  EF: '#0d9488',
  ART: '#db2777',
  MUS: '#9333ea',
  REL: '#ca8a04',
  TEC: '#0284c7',
  ORI: '#16a34a',
  TE: '#4f46e5',
  TR: '#6366f1',
  PIE: '#0891b2'
};

/**
 * Devuelve un color institucional fijo y distinguible para cada curso (1º a 8º)
 */
function getPdfCourseColor(courseOrId) {
  const cid = typeof courseOrId === 'string' ? courseOrId : courseOrId?.id;
  const idx = (state.courses || []).findIndex((c) => c.id === cid);
  const safeIdx = idx >= 0 ? idx : 0;
  return PDF_COURSE_PALETTE[safeIdx % PDF_COURSE_PALETTE.length];
}

/**
 * Devuelve un color armónico por sigla de asignatura
 */
function getPdfSubjectColor(shortCode, fallbackHex = '#2563eb') {
  const code = String(shortCode || '').trim().toUpperCase();
  if (PDF_SUBJECT_PALETTE[code]) return PDF_SUBJECT_PALETTE[code];
  return fallbackHex || '#2563eb';
}

/**
 * Formatea horas decimales (ej. 26.25) a formato HH:MM (ej. 26:15)
 */
function formatDecimalHoursToHHMM(decimalHours) {
  const totalMins = Math.max(0, Math.round(Number(decimalHours || 0) * 60));
  const hrs = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

/**
 * Busca el curso del cual un docente es Profesor(a) Jefe
 */
function getTeacherHeadCourse(teacherId) {
  return (state.courses || []).find((c) => c.headTeacherId === teacherId) || null;
}

/**
 * Extrae una sigla breve de área/especialidad para la planilla diaria de docentes
 */
function getTeacherAreaShortTag(teacher) {
  const headCourse = getTeacherHeadCourse(teacher.id);
  if (headCourse) {
    return `${headCourse.short || headCourse.name.slice(0, 3)} B`;
  }
  const spec = String(teacher.specialty || '').toUpperCase();
  if (spec.includes('INGLÉS') || spec.includes('INGLES')) return 'INGLÉS';
  if (spec.includes('MÚSICA') || spec.includes('MUSICA')) return 'MÚSICA';
  if (spec.includes('FÍSICA') || spec.includes('FISICA')) return teacher.pieInfo === 'SEP' ? 'E.F SEP' : 'ED. FÍS';
  if (spec.includes('RELIGIÓN') || spec.includes('RELIGION')) return 'REL/MAT';
  if (spec.includes('TALLER')) return 'TALLER';
  if (spec.includes('PIE') || spec.includes('DIFERENCIAL')) return 'ED. DIF';
  if (spec.includes('MATEM')) return 'MAT';
  if (spec.includes('LENG')) return 'LENG';
  if (spec.includes('CIENC')) return 'C.N';
  if (spec.includes('HIST')) return 'HIST';
  return (teacher.initials || 'DOC').slice(0, 7);
}

/**
 * Extrae el desglose referencial de horas no lectivas en HH:MM a partir del campo del docente
 */
function buildNonTeachingBreakdown(teacher, nonTeachingChrono) {
  const raw = String(teacher.nonTeachingDetail || teacher.nonTeachingActivities || '').trim();
  const parsed = raw
    ? raw
        .split(/[|;\n]+/)
        .map((s) => s.trim())
        .filter(Boolean)
    : ['Planificación y Evaluación (40%)', 'Consejo de Profesores', 'Atención de Apoderados', 'Función Docente / DPD'];

  const totalMins = Math.max(0, Math.round(Number(nonTeachingChrono || 0) * 60));
  if (parsed.length === 0) return [];
  if (totalMins === 0) {
    return parsed.map((label) => ({ label, minutes: 0, formatted: '00:00' }));
  }

  const items = parsed.map((label) => ({ label, minutes: 0 }));
  let remaining = totalMins;

  // 1. Planificación: 40% mínimo Ley 20.903 si existe ítem de planificación
  const planIdx = items.findIndex((it) => /planif/i.test(it.label));
  if (planIdx >= 0 && items.length > 1) {
    const planMins = Math.round(totalMins * 0.4);
    items[planIdx].minutes = planMins;
    remaining = Math.max(0, remaining - planMins);
  }

  // 2. Consejo de Profesores: 60 min referenciales si alcanza
  const consejoIdx = items.findIndex((it) => /consejo/i.test(it.label));
  if (consejoIdx >= 0 && items[consejoIdx].minutes === 0 && remaining >= 60) {
    items[consejoIdx].minutes = 60;
    remaining -= 60;
  }

  // 3. Atención de Apoderados: 60 min referenciales si alcanza
  const apodIdx = items.findIndex((it) => /apoderad/i.test(it.label));
  if (apodIdx >= 0 && items[apodIdx].minutes === 0 && remaining >= 60) {
    items[apodIdx].minutes = 60;
    remaining -= 60;
  }

  // 4. Distribuir el saldo entre los ítems pendientes (o sumarlo al primero si todos tienen asignación)
  const pending = items.filter((it) => it.minutes === 0);
  if (pending.length > 0 && remaining > 0) {
    const share = Math.floor(remaining / pending.length);
    let extra = remaining - share * pending.length;
    pending.forEach((it) => {
      it.minutes = share + (extra > 0 ? 1 : 0);
      if (extra > 0) extra--;
    });
  } else if (remaining > 0) {
    items[0].minutes += remaining;
  }

  return items.map((it) => ({
    label: it.label,
    minutes: it.minutes,
    formatted: formatDecimalHoursToHHMM(it.minutes / 60)
  }));
}

/**
 * Calcula el tramo diario en aula (primer a último bloque asignado y cantidad de bloques) de un docente
 */
function computeTeacherDailyClassroomSpan(teacherId) {
  const classPeriods = (state.periods || []).filter((p) => p.type !== 'break');
  return DAYS.map((day) => {
    const activeBlocks = [];
    classPeriods.forEach((p) => {
      if (isPeriodDisabledOnDay(p, day.index)) return;
      const slots = findTeacherAssignmentsAtSlot(teacherId, day.index, p.id);
      if (slots.length > 0) {
        const start = day.index === 4 && p.friStart && p.friStart !== '—' ? p.friStart : p.start;
        const end = day.index === 4 && p.friEnd && p.friEnd !== '—' ? p.friEnd : p.end;
        activeBlocks.push({ start, end });
      }
    });
    if (activeBlocks.length === 0) {
      return { count: 0, start: '—', end: '—', spanLabel: 'Sin aula' };
    }
    const firstStart = activeBlocks[0].start;
    const lastEnd = activeBlocks[activeBlocks.length - 1].end;
    return {
      count: activeBlocks.length,
      start: firstStart,
      end: lastEnd,
      spanLabel: `${firstStart}–${lastEnd} (${activeBlocks.length}h)`
    };
  });
}

/**
 * Dibuja un encabezado de sección editorial con acento dorado y línea divisoria
 */
function drawPdfSectionHeading(doc, x, y, width, title, rightHint = '') {
  doc.setFillColor(214, 158, 46); // Dorado institucional
  doc.rect(x, y - 3.1, 2.1, 3.9, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(26, 54, 93);
  doc.text(String(title || '').toUpperCase(), x + 3.6, y);

  if (rightHint) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139);
    doc.text(String(rightHint), x + width, y, { align: 'right' });
  }

  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.25);
  doc.line(x, y + 1.5, x + width, y + 1.5);

  return y + 3.4;
}

/**
 * Abre el modal de configuración avanzada de exportación PDF y preselecciona la vista activa
 */
function openPdfExportModal() {
  const modal = document.getElementById('pdfExportModal');
  if (!modal) return;

  const docTypeSelect = document.getElementById('pdfDocTypeSelect');
  const courseSelect = document.getElementById('pdfTargetCourseSelect');
  const teacherSelect = document.getElementById('pdfTargetTeacherSelect');
  const daySelect = document.getElementById('pdfTargetDaySelect');

  // Poblar selector de cursos
  if (courseSelect) {
    courseSelect.innerHTML = '';
    state.courses.forEach((c) => {
      const opt = document.createElement('option');
      opt.value = c.id;
      opt.textContent = c.name;
      if (c.id === ui.activeCourseId) opt.selected = true;
      courseSelect.appendChild(opt);
    });
  }

  // Poblar selector de profesores
  if (teacherSelect) {
    teacherSelect.innerHTML = '';
    state.teachers.forEach((t) => {
      const opt = document.createElement('option');
      opt.value = t.id;
      opt.textContent = `[${t.initials}] ${t.name} — ${t.specialty}`;
      if (t.id === ui.activeViewTeacherId) opt.selected = true;
      teacherSelect.appendChild(opt);
    });
  }

  // Preseleccionar día activo si está en panorama
  if (daySelect && ui.panoramaActiveDay !== 'WEEK') {
    daySelect.value = String(ui.panoramaActiveDay || '0');
  }

  // Detectar pestaña activa para sugerir el tipo de documento ideal
  const activeTabBtn = document.querySelector('.nav-tab.active');
  const activeTabId = activeTabBtn ? activeTabBtn.dataset.tab : 'tab-calendario';

  if (docTypeSelect) {
    if (activeTabId === 'tab-calendario') {
      docTypeSelect.value = 'course_vertical_single';
    } else if (activeTabId === 'tab-resumen') {
      docTypeSelect.value = ui.panoramaActiveDay === 'WEEK' ? 'panorama_week' : 'teachers_daily_matrix';
    } else if (activeTabId === 'tab-profesor-vista') {
      docTypeSelect.value = 'teacher_ficha_single';
    } else if (activeTabId === 'tab-profesores') {
      docTypeSelect.value = 'workload_65_35';
    } else if (activeTabId === 'tab-cursos') {
      docTypeSelect.value = 'course_vertical_all';
    }
  }

  updatePdfModalSubOptions();
  modal.classList.remove('hidden');
  if (typeof refreshAllRichSelects === 'function') refreshAllRichSelects(modal);
}

function closePdfExportModal() {
  if (typeof closeActiveRichSelect === 'function') closeActiveRichSelect();
  const modal = document.getElementById('pdfExportModal');
  if (modal) modal.classList.add('hidden');
}

/**
 * Actualiza qué controles secundarios se muestran según el tipo de documento PDF elegido
 */
function updatePdfModalSubOptions() {
  const docType = document.getElementById('pdfDocTypeSelect')?.value || 'course_single';
  const courseGroup = document.getElementById('pdfCourseSelectGroup');
  const teacherGroup = document.getElementById('pdfTeacherSelectGroup');
  const dayGroup = document.getElementById('pdfDaySelectGroup');
  const paperSelect = document.getElementById('pdfPaperSizeSelect');
  const orientSelect = document.getElementById('pdfOrientationSelect');
  const helperBadge = document.getElementById('pdfRecommendationHint');

  const isPortraitFormat = [
    'teacher_ficha_single',
    'teacher_ficha_all',
    'course_vertical_single',
    'course_vertical_all'
  ].includes(docType);

  if (courseGroup) {
    courseGroup.classList.toggle('hidden', docType !== 'course_single' && docType !== 'course_vertical_single');
  }
  if (teacherGroup) {
    teacherGroup.classList.toggle('hidden', docType !== 'teacher_single' && docType !== 'teacher_ficha_single');
  }
  if (dayGroup) {
    dayGroup.classList.toggle('hidden', docType !== 'panorama_day' && docType !== 'teachers_daily_matrix');
  }

  if (orientSelect) {
    orientSelect.value = isPortraitFormat ? 'portrait' : 'landscape';
  }

  if (paperSelect) {
    if (docType === 'panorama_week') {
      paperSelect.value = 'legal';
    } else if (isPortraitFormat && paperSelect.value === 'legal') {
      paperSelect.value = 'letter';
    }
  }

  if (helperBadge) {
    const hints = {
      teacher_ficha_single:
        '📋 Formato Oficial UTP (2 págs. verticales): Pág. 1 Ficha de Carga Horaria (HH:MM, desglose 65/35, asignaturas y conformidad) · Pág. 2 Horario de Marcaje + Horario semanal codificado por curso.',
      teacher_ficha_all: `📁 Carpeta UTP Completa: Se generarán ${state.teachers.length * 2} páginas verticales (2 páginas oficiales por cada docente: Ficha de Carga + Horario de Marcaje).`,
      course_vertical_single:
        '🏫 Formato Sala / Apoderados (1 pág. vertical): Identificación del curso, tabla ordenada de asignaturas y profesores, más horario semanal limpio con recreos.',
      course_vertical_all: `📚 Pack Vertical de Cursos: ${state.courses.length} páginas verticales (1 hoja limpia por curso de 1º a 8º Básico, lista para sala y apoderados).`,
      teachers_daily_matrix:
        '🔎 Planilla Diaria UTP / Inspectoría (Horizontal): Matriz Docente × Bloque para ubicar al instante en qué curso está cada profesor o si está en planificación.',
      course_single: '📐 Formato Horizontal: 1 página exacta con horario completo, recreos, resumen de asignaturas y firmas.',
      course_all: `📚 Se generará un documento de ${state.courses.length} páginas horizontales (1 página por cada curso de 1º a 8º Básico).`,
      teacher_single: '👨‍🏫 Formato Compacto Horizontal: 1 hoja con cinta 65/35 y horario semanal del docente.',
      teacher_all: `🗂️ Carpeta Compacta: Se generarán ${state.teachers.length} páginas horizontales (1 hoja por profesor).`,
      panorama_day: '🏫 Comparativa paralela de los 8 cursos en una sola hoja horizontal con estado de control de topones.',
      panorama_week: '📊 Sábana General de 38 bloques × 8 cursos. Se recomienda tamaño Oficio (Legal) o A4 Horizontal.',
      workload_65_35: '📑 Reporte oficial de carga horaria docente (Horas Contrato, Lectivas, SEP, PIE y proporción legal 65/35).'
    };
    helperBadge.textContent = hints[docType] || '';
  }
  if (typeof refreshAllRichSelects === 'function') refreshAllRichSelects();
}

/**
 * Dibuja el encabezado institucional oficial en la página actual del documento jsPDF
 */
function drawInstitutionalHeader(doc, logoDataUrl, options) {
  const pageWidth = doc.internal.pageSize.getWidth();
  const marginX = 10;
  const isNarrow = pageWidth < 230;
  const badgeW = isNarrow ? 56 : 68;

  // Franja superior institucional azul marino y dorado
  doc.setFillColor(26, 54, 93); // #1a365d
  doc.rect(0, 0, pageWidth, 4, 'F');
  doc.setFillColor(214, 158, 46); // #d69e2e
  doc.rect(0, 4, pageWidth, 1.2, 'F');

  let textStartX = marginX;
  if (logoDataUrl) {
    try {
      doc.addImage(logoDataUrl, 'PNG', marginX, 7, 13.5, 13.5);
      textStartX = marginX + 16;
    } catch (e) {
      textStartX = marginX;
    }
  }

  // Nombre del Colegio y Subtítulo
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(isNarrow ? 11 : 12);
  doc.setTextColor(26, 54, 93);
  doc.text('CHRISTIAN COLLEGE — HUALQUI', textStartX, 11.8);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(isNarrow ? 7.3 : 8);
  doc.setTextColor(71, 85, 105);
  doc.text('Dirección y Jefatura de Unidad Técnico Pedagógica (UTP) · Freire 689, Hualqui', textStartX, 15.8);

  // Título principal del reporte (con recorte seguro para no pisar el cuadro derecho)
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(isNarrow ? 9 : 10);
  doc.setTextColor(15, 23, 42);
  const maxTitleW = pageWidth - marginX - badgeW - textStartX - 3;
  const rawTitle = String(options.title || 'HORARIO OFICIAL');
  const titleLines = doc.splitTextToSize(rawTitle, Math.max(60, maxTitleW));
  doc.text(titleLines[0] || rawTitle, textStartX, 20.6);

  // Cuadro derecho de metadatos (Año Escolar y Subtítulo derecho)
  const rightX = pageWidth - marginX;
  doc.setFillColor(241, 245, 249);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(rightX - badgeW, 7.2, badgeW, 14.2, 2, 2, 'FD');

  const subText = String(options.rightSub || `Emitido: ${new Date().toLocaleDateString('es-CL')}`);
  let subFontSize = isNarrow ? 6.8 : 7.5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(subFontSize);
  let subLines = doc.splitTextToSize(subText, badgeW - 4);
  const hadWrap = subLines.length > 1;
  if (hadWrap) {
    subFontSize = isNarrow ? 6.0 : 6.8;
    doc.setFontSize(subFontSize);
    subLines = doc.splitTextToSize(subText, badgeW - 3);
  }
  const showTwoLines = subLines.length > 1;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(isNarrow ? 8.4 : 9.5);
  doc.setTextColor(26, 54, 93);
  doc.text(
    String(options.rightBadge || `AÑO ESCOLAR ${currentSchoolYear}`),
    rightX - badgeW / 2,
    showTwoLines ? 11.4 : 12.4,
    { align: 'center' }
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(subFontSize);
  doc.setTextColor(51, 65, 85);
  if (showTwoLines) {
    doc.text(subLines[0] || '', rightX - badgeW / 2, 15.8, { align: 'center' });
    doc.text(subLines[1] || '', rightX - badgeW / 2, 19.3, { align: 'center' });
  } else {
    doc.text(subLines[0] || subText, rightX - badgeW / 2, 18.0, { align: 'center' });
  }

  // Línea divisoria inferior del encabezado
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.3);
  doc.line(marginX, 23.2, pageWidth - marginX, 23.2);

  return 25.4; // Y inicial disponible para contenido
}

/**
 * Dibuja el pie de página con líneas de firma (Dirección y UTP) y numeración de páginas
 */
function drawInstitutionalFooter(doc, pageNumber, totalPages, includeSignatures = true, customLeftSignature = null) {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 10;

  if (includeSignatures) {
    const sigY = pageHeight - 13.5;
    const center1 = pageWidth * 0.28;
    const center2 = pageWidth * 0.72;

    doc.setDrawColor(100, 116, 139);
    doc.setLineWidth(0.35);

    if (customLeftSignature) {
      const c1 = pageWidth * 0.2;
      const c2 = pageWidth * 0.5;
      const c3 = pageWidth * 0.8;
      doc.line(c1 - 26, sigY, c1 + 26, sigY);
      doc.line(c2 - 26, sigY, c2 + 26, sigY);
      doc.line(c3 - 26, sigY, c3 + 26, sigY);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(30, 41, 59);
      doc.text(customLeftSignature, c1, sigY + 3.6, { align: 'center' });
      doc.text('Jefatura de UTP', c2, sigY + 3.6, { align: 'center' });
      doc.text('Dirección — Christian College', c3, sigY + 3.6, { align: 'center' });
    } else {
      doc.line(center1 - 32, sigY, center1 + 32, sigY);
      doc.line(center2 - 32, sigY, center2 + 32, sigY);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(30, 41, 59);
      doc.text('Jefatura de Unidad Técnico Pedagógica (UTP)', center1, sigY + 3.8, { align: 'center' });
      doc.text('Dirección — Christian College Hualqui', center2, sigY + 3.8, { align: 'center' });
    }
  }

  // Barra inferior de metadatos y folio
  const footerLineY = pageHeight - 6.2;
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.25);
  doc.line(marginX, footerLineY, pageWidth - marginX, footerLineY);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `Christian College · Sistema Oficial de Planificación Académica y Horarios Escolares (${currentSchoolYear})`,
    marginX,
    pageHeight - 2.6
  );
  doc.text(`Página ${pageNumber} de ${totalPages}`, pageWidth - marginX, pageHeight - 2.6, { align: 'right' });
}

/**
 * Renderiza el horario completo de un Curso en la página actual del PDF
 */
function renderCourseSchedulePageInPdf(doc, course, logoDataUrl, config) {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 10;

  const headTeacher = course.headTeacherId ? state.teachers.find((t) => t.id === course.headTeacherId) : null;
  const assistantLabel = course.assistantName ? `A: ${course.assistantName}` : '';
  const reqs = state.requirements.filter((r) => r.courseId === course.id);
  const totalPlanned = reqs.reduce((acc, r) => acc + Number(r.hoursPerWeek || 0), 0) || getTotalWeeklyClassSlots(state.periods);
  let totalAssigned = 0;
  for (const k in state.assignments) {
    if (state.assignments[k].courseId === course.id) totalAssigned++;
  }

  const staffParts = [];
  if (headTeacher) staffParts.push(`Prof. Jefe: ${headTeacher.name}`);
  if (assistantLabel) staffParts.push(assistantLabel);
  staffParts.push(`${totalAssigned}/${totalPlanned} hrs`);

  const startY = drawInstitutionalHeader(doc, logoDataUrl, {
    title: `HORARIO DE CLASES — ${course.name.toUpperCase()}`,
    rightBadge: `${course.name.toUpperCase()} · AÑO ${currentSchoolYear}`,
    rightSub: staffParts.join(' · ')
  });

  // Construir filas de la tabla de horario (Bloques + Recreos)
  const bodyRows = [];
  const cellMetaMap = {}; // clave "rowIdx_colIdx" -> { color, isBreak, isDisabled }

  state.periods.forEach((period, rowIdx) => {
    const timeLabel = `${period.label}\n${period.start} - ${period.end}`;
    const friNote =
      period.friStart &&
      period.friStart !== '—' &&
      (period.friStart !== period.start || period.friEnd !== period.end)
        ? `\n(Vie: ${period.friStart}-${period.friEnd})`
        : '';

    if (period.type === 'break') {
      const breakText = `RECREO / DESCANSO (${period.start} a ${period.end}${
        period.friStart && period.friStart !== '—' ? ` · Viernes: ${period.friStart} a ${period.friEnd}` : ''
      })`;
      bodyRows.push([
        `${period.start} - ${period.end}`,
        {
          content: breakText,
          colSpan: 5,
          styles: {
            halign: 'center',
            valign: 'middle',
            fillColor: [254, 243, 199],
            textColor: [146, 64, 14],
            fontStyle: 'bold',
            fontSize: 7.5
          }
        }
      ]);
      cellMetaMap[`${rowIdx}_break`] = true;
      return;
    }

    const row = [`${timeLabel}${friNote}`];

    DAYS.forEach((day, dayIdx) => {
      const colIdx = dayIdx + 1;
      if (isPeriodDisabledOnDay(period, day.index)) {
        row.push('Salida Viernes\n14:00 hrs');
        cellMetaMap[`${rowIdx}_${colIdx}`] = { isDisabled: true };
        return;
      }

      const a = state.assignments[slotKey(course.id, day.index, period.id)];
      if (a) {
        const teacher = state.teachers.find((t) => t.id === a.teacherId);
        const coTeacher =
          !isPdfGeneralWorkshop(a) && a.coTeacherId
            ? state.teachers.find((t) => t.id === a.coTeacherId)
            : null;
        const req = state.requirements.find((r) => r.id === a.reqId);
        const cellColor = (req && req.color) || (teacher && teacher.color) || '#2563eb';
        const teacherLabel = teacher ? `${teacher.name} (${teacher.initials})` : 'Sin profesor';
        const coLabel = coTeacher ? `\n+ ${coTeacher.name}` : '';
        row.push(`${a.subject}\n${teacherLabel}${coLabel}`);
        cellMetaMap[`${rowIdx}_${colIdx}`] = { color: cellColor };
      } else {
        row.push('—');
      }
    });

    bodyRows.push(row);
  });

  // Calcular espacio disponible para que siempre quepa en 1 sola página
  const footerReserve = config.includeSignatures ? 21 : 10;
  const summaryReserve = config.includeSummary && reqs.length > 0 ? 27 : 0;
  const availableTableHeight = pageHeight - startY - footerReserve - summaryReserve;
  const isCompact = availableTableHeight < 130;

  const timeColWidth = 32;
  const dayColWidth = (pageWidth - marginX * 2 - timeColWidth) / 5;

  doc.autoTable({
    startY,
    margin: { left: marginX, right: marginX },
    head: [['BLOQUE / HORARIO', 'LUNES', 'MARTES', 'MIÉRCOLES', 'JUEVES', 'VIERNES']],
    body: bodyRows,
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: isCompact ? 7.2 : 8,
      cellPadding: isCompact ? 1.4 : 2.1,
      valign: 'middle',
      halign: 'center',
      lineColor: [203, 213, 225],
      lineWidth: 0.25,
      textColor: [15, 23, 42],
      overflow: 'linebreak'
    },
    headStyles: {
      fillColor: [26, 54, 93],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: isCompact ? 7.8 : 8.5,
      cellPadding: isCompact ? 1.8 : 2.4
    },
    columnStyles: {
      0: {
        cellWidth: timeColWidth,
        fillColor: [248, 250, 252],
        fontStyle: 'bold',
        fontSize: isCompact ? 6.8 : 7.3,
        textColor: [51, 65, 85]
      },
      1: { cellWidth: dayColWidth },
      2: { cellWidth: dayColWidth },
      3: { cellWidth: dayColWidth },
      4: { cellWidth: dayColWidth },
      5: { cellWidth: dayColWidth }
    },
    didParseCell(data) {
      if (data.section !== 'body') return;
      const meta = cellMetaMap[`${data.row.index}_${data.column.index}`];
      if (!meta) return;

      if (meta.isDisabled) {
        data.cell.styles.fillColor = [241, 245, 249];
        data.cell.styles.textColor = [148, 163, 184];
        data.cell.styles.fontStyle = 'italic';
        data.cell.styles.fontSize = 6.8;
      } else if (meta.color) {
        if (config.includeColors) {
          data.cell.styles.fillColor = hexToRgbArray(meta.color, 0.16);
        }
        data.cell.styles.fontStyle = 'bold';
      }
    },
    didDrawCell(data) {
      if (data.section === 'body' && data.column.index >= 1) {
        const meta = cellMetaMap[`${data.row.index}_${data.column.index}`];
        if (meta && meta.color && config.includeColors) {
          const [r, g, b] = hexToRgbArray(meta.color, 1);
          doc.setFillColor(r, g, b);
          doc.rect(data.cell.x, data.cell.y, 1.6, data.cell.height, 'F');
        }
      }
    }
  });

  // Cuadro resumen de asignaturas y profesores del curso en la parte inferior
  if (config.includeSummary && reqs.length > 0) {
    const finalY = doc.lastAutoTable.finalY + 3.5;
    if (finalY + 15 < pageHeight - footerReserve) {
      const summaryCols = 4;
      const summaryRows = [];
      for (let i = 0; i < reqs.length; i += summaryCols) {
        const chunk = reqs.slice(i, i + summaryCols);
        const rowCells = [];
        for (let c = 0; c < summaryCols; c++) {
          const item = chunk[c];
          if (item) {
            const teacherIds = getRequirementTeacherIds(item);
            const asg = getAssignedHoursForRequirement(item.id);
            let teachersText = 'S/P';
            if (teacherIds.length > 1) {
              teachersText = teacherIds
                .map((tid) => {
                  const tx = state.teachers.find((x) => x.id === tid);
                  const th = getAssignedHoursForRequirementAndTeacher(item.id, tid);
                  return tx ? `${tx.name} (${th}h)` : '';
                })
                .filter(Boolean)
                .join(' / ');
            } else if (teacherIds.length === 1) {
              const t = state.teachers.find((x) => x.id === teacherIds[0]);
              teachersText = t ? t.name : 'S/P';
            }
            if (!isPdfGeneralWorkshop(item) && item.coTeacherId) {
              const coT = state.teachers.find((x) => x.id === item.coTeacherId);
              if (coT) teachersText += ` / ${coT.name}`;
            }
            rowCells.push(
              `[${item.shortCode || item.subject.slice(0, 3)}] ${item.subject}: ${teachersText} (${asg}/${item.hoursPerWeek}h)`
            );
          } else {
            rowCells.push('');
          }
        }
        summaryRows.push(rowCells);
      }

      doc.autoTable({
        startY: finalY,
        margin: { left: marginX, right: marginX },
        head: [['RESUMEN DEL PLAN DE ESTUDIO Y DOCENTES ASIGNADOS AL CURSO', '', '', '']],
        body: summaryRows,
        theme: 'grid',
        styles: {
          font: 'helvetica',
          fontSize: 6.5,
          cellPadding: 1.1,
          textColor: [51, 65, 85],
          lineColor: [226, 232, 240],
          lineWidth: 0.2
        },
        headStyles: {
          fillColor: [241, 245, 249],
          textColor: [26, 54, 93],
          fontStyle: 'bold',
          fontSize: 6.8,
          cellPadding: 1.2,
          halign: 'left'
        }
      });
    }
  }
}

/**
 * Renderiza la Ficha y Horario Individual de un Profesor en la página actual del PDF
 */
function renderTeacherSchedulePageInPdf(doc, teacher, logoDataUrl, config) {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 10;

  const plannedCourses = getPlannedHoursForTeacher(teacher.id);
  const scheduledCourses = getAssignedHoursForTeacher(teacher.id);
  const otherLectivas = Number(teacher.otherLectivasHours || 0);
  const sepHours = Number(teacher.sepHours || 0);
  const totalLectivas = scheduledCourses + otherLectivas;
  const totalAulaPedag = totalLectivas + sepHours;
  const totalAulaChrono = (totalAulaPedag * 45) / 60;
  const contractChrono = Number(teacher.contractChrono || 38);
  const nonTeachingChrono = Math.max(0, contractChrono - totalAulaChrono);
  const pctLectivo = contractChrono > 0 ? Math.round((totalAulaChrono / contractChrono) * 100) : 0;
  const pctNoLectivo = Math.max(0, 100 - pctLectivo);

  const startY = drawInstitutionalHeader(doc, logoDataUrl, {
    title: `HORARIO Y CARGA DOCENTE — ${teacher.name.toUpperCase()} [${teacher.initials || ''}]`,
    rightBadge: `CONTRATO: ${contractChrono} HRS CRON.${teacher.pieInfo ? ` (${teacher.pieInfo})` : ''}`,
    rightSub: `Especialidad: ${teacher.specialty || 'Docente'}`
  });

  // Cinta ejecutiva de indicadores 65/35 del docente
  doc.autoTable({
    startY,
    margin: { left: marginX, right: marginX },
    head: [[
      'HRS EN HORARIO (1º-8º)',
      'OTRAS LECTIVAS / SEP',
      'TOTAL AULA (PEDAG. / CRON.)',
      'HRS NO LECTIVAS (CRON.)',
      'PROPORCIÓN LEGAL 65/35',
      'CURSOS Y DETALLE SEP / NO LECTIVAS'
    ]],
    body: [[
      `${scheduledCourses} hrs pedag. (${((scheduledCourses * 45) / 60).toFixed(2)}h cron.)`,
      `+${otherLectivas}h Otras · +${sepHours}h SEP`,
      `${totalAulaPedag} hrs pedag. (${totalAulaChrono.toFixed(2)}h cron.)`,
      `${nonTeachingChrono.toFixed(2)} hrs cronológicas`,
      `${pctLectivo}% Aula / ${pctNoLectivo}% No Lect.`,
      `${
        [
          getTeacherCourseSubjectBreakdown(teacher.id)
            .filter((b) => b.assignedHours > 0)
            .map((b) => `${b.courseShort} ${b.shortCode} (${b.assignedHours}h)`)
            .join(', '),
          teacher.sepDetail,
          teacher.nonTeachingDetail || teacher.nonTeachingActivities
        ]
          .filter(Boolean)
          .join(' · ') || 'Según planificación UTP'
      }`
    ]],
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 7,
      cellPadding: 1.5,
      halign: 'center',
      valign: 'middle',
      lineColor: [203, 213, 225],
      lineWidth: 0.25
    },
    headStyles: {
      fillColor: [51, 65, 85],
      textColor: [255, 255, 255],
      fontSize: 6.7,
      fontStyle: 'bold',
      cellPadding: 1.4
    },
    columnStyles: {
      5: { halign: 'left', cellWidth: (pageWidth - marginX * 2) * 0.28 }
    }
  });

  const scheduleStartY = doc.lastAutoTable.finalY + 3;
  const bodyRows = [];
  const cellMetaMap = {};

  state.periods.forEach((period, rowIdx) => {
    if (period.type === 'break') {
      bodyRows.push([
        `${period.start} - ${period.end}`,
        {
          content: `RECREO (${period.start} - ${period.end})`,
          colSpan: 5,
          styles: {
            halign: 'center',
            fillColor: [254, 243, 199],
            textColor: [146, 64, 14],
            fontStyle: 'bold',
            fontSize: 7.2
          }
        }
      ]);
      return;
    }

    const row = [`${period.label}\n${period.start} - ${period.end}`];

    DAYS.forEach((day, dayIdx) => {
      const colIdx = dayIdx + 1;
      if (isPeriodDisabledOnDay(period, day.index)) {
        row.push('Salida Viernes\n14:00 hrs');
        cellMetaMap[`${rowIdx}_${colIdx}`] = { isDisabled: true };
        return;
      }

      const slots = findTeacherAssignmentsAtSlot(teacher.id, day.index, period.id);
      const isUnavail = isTeacherUnavailable(teacher.id, day.index, period.id);

      if (slots.length > 0) {
        const lines = slots.map((s) => {
          if (isPdfGeneralWorkshop(s) && s.coTeacherId === teacher.id && s.teacherId !== teacher.id) {
            const shortCycle = getPdfWorkshopCycleLabel(s.courseId, true);
            return `${shortCycle} · ${s.subject} (Taller)`;
          }
          const c = state.courses.find((x) => x.id === s.courseId);
          const roleNote = s.coTeacherId === teacher.id && s.teacherId !== teacher.id ? ' (Apoyo SEP)' : '';
          return `${c ? c.name : ''}: ${s.subject}${roleNote}`;
        });
        row.push([...new Set(lines)].join('\n'));
        cellMetaMap[`${rowIdx}_${colIdx}`] = { color: teacher.color || '#2563eb' };
      } else if (isUnavail) {
        row.push('BLOQUEADO /\nNO DISPONIBLE');
        cellMetaMap[`${rowIdx}_${colIdx}`] = { isUnavailable: true };
      } else {
        row.push('—');
      }
    });

    bodyRows.push(row);
  });

  const footerReserve = config.includeSignatures ? 21 : 10;
  const availHeight = pageHeight - scheduleStartY - footerReserve;
  const isCompact = availHeight < 120;
  const timeColWidth = 30;
  const dayColWidth = (pageWidth - marginX * 2 - timeColWidth) / 5;

  doc.autoTable({
    startY: scheduleStartY,
    margin: { left: marginX, right: marginX },
    head: [['BLOQUE / HORA', 'LUNES', 'MARTES', 'MIÉRCOLES', 'JUEVES', 'VIERNES']],
    body: bodyRows,
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: isCompact ? 7.1 : 7.8,
      cellPadding: isCompact ? 1.3 : 1.9,
      valign: 'middle',
      halign: 'center',
      lineColor: [203, 213, 225],
      lineWidth: 0.25,
      textColor: [15, 23, 42]
    },
    headStyles: {
      fillColor: [26, 54, 93],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: isCompact ? 7.6 : 8.2,
      cellPadding: isCompact ? 1.6 : 2.1
    },
    columnStyles: {
      0: {
        cellWidth: timeColWidth,
        fillColor: [248, 250, 252],
        fontStyle: 'bold',
        fontSize: 6.9
      },
      1: { cellWidth: dayColWidth },
      2: { cellWidth: dayColWidth },
      3: { cellWidth: dayColWidth },
      4: { cellWidth: dayColWidth },
      5: { cellWidth: dayColWidth }
    },
    didParseCell(data) {
      if (data.section !== 'body') return;
      const meta = cellMetaMap[`${data.row.index}_${data.column.index}`];
      if (!meta) return;
      if (meta.isDisabled) {
        data.cell.styles.fillColor = [241, 245, 249];
        data.cell.styles.textColor = [148, 163, 184];
        data.cell.styles.fontSize = 6.5;
      } else if (meta.isUnavailable) {
        data.cell.styles.fillColor = [254, 226, 226];
        data.cell.styles.textColor = [153, 27, 27];
        data.cell.styles.fontSize = 6.5;
      } else if (meta.color) {
        if (config.includeColors) {
          data.cell.styles.fillColor = hexToRgbArray(meta.color, 0.16);
        }
        data.cell.styles.fontStyle = 'bold';
      }
    },
    didDrawCell(data) {
      if (data.section === 'body' && data.column.index >= 1) {
        const meta = cellMetaMap[`${data.row.index}_${data.column.index}`];
        if (meta && meta.color && config.includeColors) {
          const [r, g, b] = hexToRgbArray(meta.color, 1);
          doc.setFillColor(r, g, b);
          doc.rect(data.cell.x, data.cell.y, 1.6, data.cell.height, 'F');
        }
      }
    }
  });
}

/**
 * Renderiza el Panorama Diario (todos los cursos de 1º a 8º en paralelo para un día específico)
 */
function renderPanoramaDayPageInPdf(doc, dayIndex, logoDataUrl, config) {
  const pageWidth = doc.internal.pageSize.getWidth();
  const marginX = 10;
  const dayObj = DAYS[dayIndex] || DAYS[0];

  const startY = drawInstitutionalHeader(doc, logoDataUrl, {
    title: `PANORAMA GENERAL DEL DÍA ${dayObj.name.toUpperCase()} (1º A 8º BÁSICO)`,
    rightBadge: `DÍA ${dayObj.name.toUpperCase()} · ${currentSchoolYear}`,
    rightSub: `Comparativa paralela de ${state.courses.length} cursos`
  });

  const headRow = ['BLOQUE / HORA', ...state.courses.map((c) => c.name.toUpperCase()), 'TOPONES'];
  const bodyRows = [];
  const cellColorMap = {};

  state.periods.forEach((period, rowIdx) => {
    if (period.type === 'break') {
      bodyRows.push([
        `${period.start} - ${period.end}`,
        {
          content: `RECREO (${period.start} - ${period.end})`,
          colSpan: state.courses.length + 1,
          styles: {
            halign: 'center',
            fillColor: [254, 243, 199],
            textColor: [146, 64, 14],
            fontStyle: 'bold',
            fontSize: 7.2
          }
        }
      ]);
      return;
    }

    if (isPeriodDisabledOnDay(period, dayIndex)) {
      bodyRows.push([
        `${period.start} - ${period.end}`,
        {
          content: 'Salida Viernes 14:00 hrs',
          colSpan: state.courses.length + 1,
          styles: {
            halign: 'center',
            fillColor: [241, 245, 249],
            textColor: [100, 116, 139],
            fontStyle: 'italic',
            fontSize: 7
          }
        }
      ]);
      return;
    }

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
    const hasConflict = Object.values(teacherCountsInRow).some((cnt) => cnt > 1);

    const row = [`${period.label}\n${period.start} - ${period.end}`];
    state.courses.forEach((course, cIdx) => {
      const a = state.assignments[slotKey(course.id, dayIndex, period.id)];
      if (a) {
        const t = state.teachers.find((x) => x.id === a.teacherId);
        const coT = a.coTeacherId ? state.teachers.find((x) => x.id === a.coTeacherId) : null;
        const tStr = t ? `${t.initials} (${t.name.split(' ')[0]})` : '';
        const coStr = coT ? ` / ${coT.initials}` : '';
        row.push(`${a.subject}\n${tStr}${coStr}`);
        cellColorMap[`${rowIdx}_${cIdx + 1}`] = t ? t.color : '#2563eb';
      } else {
        row.push('—');
      }
    });
    row.push(hasConflict ? 'TOPÓN' : 'OK');
    bodyRows.push(row);
  });

  const timeColW = 24;
  const statusColW = 16;
  const courseColW = (pageWidth - marginX * 2 - timeColW - statusColW) / Math.max(1, state.courses.length);

  const columnStyles = {
    0: { cellWidth: timeColW, fontStyle: 'bold', fillColor: [248, 250, 252], fontSize: 6.6 },
    [state.courses.length + 1]: { cellWidth: statusColW, fontStyle: 'bold', fontSize: 6.6 }
  };
  state.courses.forEach((_, idx) => {
    columnStyles[idx + 1] = { cellWidth: courseColW };
  });

  doc.autoTable({
    startY,
    margin: { left: marginX, right: marginX },
    head: [headRow],
    body: bodyRows,
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 6.8,
      cellPadding: 1.5,
      halign: 'center',
      valign: 'middle',
      lineColor: [203, 213, 225],
      lineWidth: 0.22,
      textColor: [15, 23, 42]
    },
    headStyles: {
      fillColor: [26, 54, 93],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 7.2,
      cellPadding: 1.8
    },
    columnStyles,
    didParseCell(data) {
      if (data.section !== 'body') return;
      const color = cellColorMap[`${data.row.index}_${data.column.index}`];
      if (color && config.includeColors) {
        data.cell.styles.fillColor = hexToRgbArray(color, 0.16);
        data.cell.styles.fontStyle = 'bold';
      }
    }
  });
}

/**
 * Renderiza la Sábana Semanal Completa (38 bloques × 8 cursos) en una sola página apaisada
 */
function renderWeeklySabanaPageInPdf(doc, logoDataUrl, config) {
  const marginX = 8;

  const classPeriods = state.periods.filter((p) => p.type !== 'break');
  const columns = [];
  DAYS.forEach((day) => {
    const dayPeriods = classPeriods.filter((p) => !isPeriodDisabledOnDay(p, day.index));
    dayPeriods.forEach((p, idx) => {
      columns.push({
        dayIndex: day.index,
        dayName: day.name.toUpperCase(),
        periodId: p.id,
        blockNum: idx + 1
      });
    });
  });

  const startY = drawInstitutionalHeader(doc, logoDataUrl, {
    title: `SÁBANA GENERAL SEMANAL DE HORARIOS (${columns.length} BLOQUES · 1º A 8º BÁSICO)`,
    rightBadge: `MATRIZ GENERAL ${currentSchoolYear}`,
    rightSub: 'Sigla Asignatura + Iniciales Profesor'
  });

  const headRow1 = [{ content: 'CURSO', rowSpan: 2, styles: { valign: 'middle', halign: 'center' } }];
  DAYS.forEach((day) => {
    const count = classPeriods.filter((p) => !isPeriodDisabledOnDay(p, day.index)).length;
    headRow1.push({
      content: day.name.toUpperCase(),
      colSpan: count,
      styles: { halign: 'center', fillColor: [26, 54, 93] }
    });
  });
  headRow1.push({ content: 'HRS', rowSpan: 2, styles: { valign: 'middle', halign: 'center' } });

  const headRow2 = columns.map((col) => ({
    content: String(col.blockNum),
    styles: { halign: 'center', fillColor: [51, 65, 85], fontSize: 5.8 }
  }));

  const cellColorMap = {};
  const bodyRows = state.courses.map((course, rIdx) => {
    let assignedCount = 0;
    const row = [course.short || course.name];
    columns.forEach((col, cIdx) => {
      const a = state.assignments[slotKey(course.id, col.dayIndex, col.periodId)];
      const teacher = a ? state.teachers.find((t) => t.id === a.teacherId) : null;
      const coTeacher =
        a && !isPdfGeneralWorkshop(a) && a.coTeacherId
          ? state.teachers.find((t) => t.id === a.coTeacherId)
          : null;
      if (a) {
        assignedCount++;
        const subjCode = a.shortCode || a.subject.slice(0, 3).toUpperCase();
        const profCode = teacher ? (coTeacher ? `${teacher.initials}/${coTeacher.initials}` : teacher.initials) : '';
        row.push(`${subjCode}\n${profCode}`);
        if (teacher && teacher.color) {
          cellColorMap[`${rIdx}_${cIdx + 1}`] = teacher.color;
        }
      } else {
        row.push('—');
      }
    });
    row.push(`${assignedCount}/${columns.length}`);
    return row;
  });

  doc.autoTable({
    startY,
    margin: { left: marginX, right: marginX },
    head: [headRow1, headRow2],
    body: bodyRows,
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 5.5,
      cellPadding: 0.8,
      halign: 'center',
      valign: 'middle',
      lineColor: [203, 213, 225],
      lineWidth: 0.18,
      textColor: [15, 23, 42]
    },
    headStyles: {
      fillColor: [26, 54, 93],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 6.4,
      cellPadding: 1.1
    },
    columnStyles: {
      0: { cellWidth: 16, fontStyle: 'bold', fillColor: [248, 250, 252], fontSize: 6.4 },
      [columns.length + 1]: { cellWidth: 11, fontStyle: 'bold', fillColor: [248, 250, 252], fontSize: 6 }
    },
    didParseCell(data) {
      if (data.section !== 'body') return;
      const color = cellColorMap[`${data.row.index}_${data.column.index}`];
      if (color && config.includeColors) {
        data.cell.styles.fillColor = hexToRgbArray(color, 0.2);
        data.cell.styles.fontStyle = 'bold';
      }
    }
  });

  // Leyenda rápida de docentes al pie de la Sábana General
  const finalY = doc.lastAutoTable.finalY + 3;
  const teacherItems = state.teachers.map((t) => `[${t.initials}] ${t.name} (${t.specialty})`);
  const cols = 4;
  const legendRows = [];
  for (let i = 0; i < teacherItems.length; i += cols) {
    const r = [];
    for (let j = 0; j < cols; j++) {
      r.push(teacherItems[i + j] || '');
    }
    legendRows.push(r);
  }

  if (legendRows.length > 0) {
    doc.autoTable({
      startY: finalY,
      margin: { left: marginX, right: marginX },
      head: [['NÓMINA DE SIGLAS DOCENTES — CHRISTIAN COLLEGE', '', '', '']],
      body: legendRows,
      theme: 'grid',
      styles: {
        font: 'helvetica',
        fontSize: 6.2,
        cellPadding: 0.9,
        textColor: [51, 65, 85],
        lineColor: [226, 232, 240],
        lineWidth: 0.18
      },
      headStyles: {
        fillColor: [241, 245, 249],
        textColor: [26, 54, 93],
        fontStyle: 'bold',
        fontSize: 6.5,
        halign: 'left'
      }
    });
  }
}

/**
 * Renderiza el Cuadro Oficial de Carga Horaria Docente (Ley 65/35, SEP y PIE)
 */
function renderWorkloadReportInPdf(doc, logoDataUrl, config) {
  const marginX = 10;

  const startY = drawInstitutionalHeader(doc, logoDataUrl, {
    title: 'CUADRO OFICIAL DE CARGA HORARIA DOCENTE (PROPORCIÓN LEGAL 65/35, SEP Y PIE)',
    rightBadge: `DOTACIÓN DOCENTE ${currentSchoolYear}`,
    rightSub: `${state.teachers.length} Profesores registrados`
  });

  const rows = state.teachers.map((t) => {
    const plannedCourses = getPlannedHoursForTeacher(t.id);
    const scheduledCourses = getAssignedHoursForTeacher(t.id);
    const otherLectivas = Number(t.otherLectivasHours || 0);
    const sepHours = Number(t.sepHours || 0);
    const totalLectivas = scheduledCourses + otherLectivas;
    const totalAulaPedag = totalLectivas + sepHours;
    const totalAulaChrono = (totalAulaPedag * 45) / 60;
    const contractChrono = Number(t.contractChrono || 38);
    const nonTeachingChrono = Math.max(0, contractChrono - totalAulaChrono);
    const pctLectivo = contractChrono > 0 ? Math.round((totalAulaChrono / contractChrono) * 100) : 0;
    const pctNoLectivo = Math.max(0, 100 - pctLectivo);

    const coursesSummary = getTeacherCourseSubjectBreakdown(t.id)
      .filter((b) => b.assignedHours > 0)
      .map((b) => `${b.courseShort} ${b.shortCode}:${b.assignedHours}h`)
      .join(', ');

    const details = [
      coursesSummary ? `Cursos: ${coursesSummary}` : '',
      t.sepDetail ? `SEP: ${t.sepDetail}` : '',
      t.nonTeachingDetail || t.nonTeachingActivities ? `No Lect.: ${t.nonTeachingDetail || t.nonTeachingActivities}` : ''
    ]
      .filter(Boolean)
      .join(' | ');

    return [
      t.initials || '',
      t.name,
      t.specialty,
      `${scheduledCourses}h ped.\n(${((scheduledCourses * 45) / 60).toFixed(1)}h cron.)`,
      otherLectivas > 0 || sepHours > 0 ? `+${otherLectivas}h / +${sepHours}h SEP` : '0h',
      `${totalAulaPedag}h ped.\n(${totalAulaChrono.toFixed(2)}h cron.)`,
      `${nonTeachingChrono.toFixed(2)}h cron.`,
      `${pctLectivo}% / ${pctNoLectivo}%`,
      `${contractChrono}h${t.pieInfo ? `\n(${t.pieInfo})` : ''}`,
      details || '—'
    ];
  });

  doc.autoTable({
    startY,
    margin: { left: marginX, right: marginX },
    head: [[
      'SIGLA',
      'DOCENTE',
      'ESPECIALIDAD',
      'CURSOS (1º-8º)',
      'OTRAS / SEP',
      'TOTAL AULA',
      'NO LECTIVAS',
      '65% / 35%',
      'CONTRATO',
      'DETALLE SEP Y ACTIVIDADES NO LECTIVAS'
    ]],
    body: rows,
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 6.7,
      cellPadding: 1.4,
      valign: 'middle',
      halign: 'center',
      lineColor: [203, 213, 225],
      lineWidth: 0.22,
      textColor: [15, 23, 42]
    },
    headStyles: {
      fillColor: [26, 54, 93],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 6.8,
      cellPadding: 1.6
    },
    columnStyles: {
      0: { cellWidth: 13, fontStyle: 'bold' },
      1: { cellWidth: 34, halign: 'left', fontStyle: 'bold' },
      2: { cellWidth: 32, halign: 'left' },
      9: { halign: 'left', fontSize: 6.2 }
    }
  });
}

/**
 * ============================================================================
 * NUEVO FORMATO 1 (ESTILO UTP): FICHA DE CARGA HORARIA + HORARIO DOCENTE (2 PÁGS. VERTICAL)
 * Pág. 1: Identificación, Distribución HH:MM, Desglose No Lectivas, Barra 65/35, Horas Lectivas y Conformidad
 * Pág. 2: Horario de Marcaje + Horario Semanal codificado por color de curso + Leyenda
 * ============================================================================
 */
function renderTeacherFichaUtpInPdf(doc, teacher, logoDataUrl, config, skipFooterSigPages) {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 10;
  const contentW = pageWidth - marginX * 2;

  const headCourse = getTeacherHeadCourse(teacher.id);
  const scheduledCourses = getAssignedHoursForTeacher(teacher.id);
  const otherLectivas = Number(teacher.otherLectivasHours || 0);
  const sepHours = Number(teacher.sepHours || 0);
  const totalLectivas = scheduledCourses + otherLectivas;
  const totalAulaPedag = totalLectivas + sepHours;
  const scheduledChrono = (scheduledCourses * 45) / 60;
  const otherSepChrono = ((otherLectivas + sepHours) * 45) / 60;
  const totalAulaChrono = (totalAulaPedag * 45) / 60;
  const contractChrono = Number(teacher.contractChrono || 38);
  const nonTeachingChrono = Math.max(0, contractChrono - totalAulaChrono);
  const pctLectivo = contractChrono > 0 ? Math.round((totalAulaChrono / contractChrono) * 100) : 0;
  const pctNoLectivo = Math.max(0, 100 - pctLectivo);

  // ==================== PÁGINA 1: FICHA DE CARGA HORARIA ====================
  const page1Num = doc.internal.getNumberOfPages();
  if (skipFooterSigPages) skipFooterSigPages.add(page1Num);

  let curY = drawInstitutionalHeader(doc, logoDataUrl, {
    title: 'CARGA HORARIA Y FICHA OFICIAL DOCENTE',
    rightBadge: `AÑO ESCOLAR ${currentSchoolYear}`,
    rightSub: `Contrato: ${contractChrono} hrs cron. · Ficha 1 de 2`
  });

  // 1. Tarjeta de Identificación del Docente
  const idCardH = 21.5;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.3);
  doc.roundedRect(marginX, curY, contentW, idCardH, 2, 2, 'FD');

  // Franja lateral azul marino
  doc.setFillColor(26, 54, 93);
  doc.rect(marginX, curY, 2.4, idCardH, 'F');

  const col1X = marginX + 5.5;
  const col2X = marginX + contentW * 0.56;
  const labelStyle = () => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139);
  };
  const valStyle = (isBold = false) => {
    doc.setFont('helvetica', isBold ? 'bold' : 'normal');
    doc.setFontSize(8.2);
    doc.setTextColor(15, 23, 42);
  };

  const clipLine = (txt, maxW) => {
    const str = String(txt || '');
    const lines = doc.splitTextToSize(str, Math.max(15, maxW));
    if (lines.length <= 1) return lines[0] || str;
    return `${lines[0].replace(/\s+$/, '').slice(0, -1)}…`;
  };

  // Fila 1 de tarjeta
  labelStyle();
  doc.text('DOCENTE:', col1X, curY + 5.6);
  valStyle(true);
  doc.text(clipLine(`${teacher.name}  [${teacher.initials || ''}]`, col2X - (col1X + 19) - 3), col1X + 19, curY + 5.6);

  labelStyle();
  doc.text('HORAS CONTRATO:', col2X, curY + 5.6);
  valStyle(true);
  doc.setTextColor(26, 54, 93);
  doc.text(
    clipLine(`${contractChrono} hrs cronológicas (${formatDecimalHoursToHHMM(contractChrono)})`, marginX + contentW - (col2X + 29) - 3),
    col2X + 29,
    curY + 5.6
  );

  // Fila 2 de tarjeta
  labelStyle();
  doc.text('JEFATURA:', col1X, curY + 12.1);
  valStyle(false);
  doc.text(clipLine(headCourse ? headCourse.name : 'Sin curso de jefatura', col2X - (col1X + 19) - 3), col1X + 19, curY + 12.1);

  labelStyle();
  doc.text('PROGRAMA / PIE:', col2X, curY + 12.1);
  valStyle(false);
  doc.text(clipLine(teacher.pieInfo ? String(teacher.pieInfo) : 'Planta Regular', marginX + contentW - (col2X + 29) - 3), col2X + 29, curY + 12.1);

  // Fila 3 de tarjeta
  labelStyle();
  doc.text('ESPECIALIDAD:', col1X, curY + 18.4);
  valStyle(false);
  const specLines = doc.splitTextToSize(String(teacher.specialty || 'Docente de Aula'), contentW - 30);
  doc.text(specLines[0] || '', col1X + 24, curY + 18.4);

  curY += idCardH + 5;

  // 2. Dos tablas lado a lado: Carga Horaria (HH:MM) + Desglose Horas No Lectivas
  const gapX = 4;
  const halfW = (contentW - gapX) / 2;
  const leftTableX = marginX;
  const rightTableX = marginX + halfW + gapX;

  const headingY = curY;
  drawPdfSectionHeading(doc, leftTableX, headingY, halfW, 'Distribución Carga Horaria', 'HH:MM cron.');
  drawPdfSectionHeading(doc, rightTableX, headingY, halfW, 'Desglose Horas No Lectivas', 'Referencial');
  const dualStartY = headingY + 3.4;

  const workloadRows = [
    ['Horas Aula (Pedagógicas 45 min)', `${totalAulaPedag} hrs`],
    ['Horas Lectivas Cursos 1º–8º (Cron.)', formatDecimalHoursToHHMM(scheduledChrono)]
  ];
  if (otherLectivas > 0 || sepHours > 0) {
    workloadRows.push([
      `Otras Lectivas (${otherLectivas}h) / SEP (${sepHours}h)`,
      formatDecimalHoursToHHMM(otherSepChrono)
    ]);
  }
  workloadRows.push(['Horas No Lectivas (Cronológicas)', formatDecimalHoursToHHMM(nonTeachingChrono)]);
  if (teacher.pieInfo) {
    workloadRows.push(['Programa / Nota PIE-SEP', String(teacher.pieInfo)]);
  }
  workloadRows.push([
    { content: 'TOTAL CONTRATO SEMANAL', styles: { fontStyle: 'bold', fillColor: [239, 246, 255], textColor: [26, 54, 93] } },
    { content: formatDecimalHoursToHHMM(contractChrono), styles: { fontStyle: 'bold', fillColor: [239, 246, 255], textColor: [26, 54, 93] } }
  ]);

  doc.autoTable({
    startY: dualStartY,
    margin: { left: leftTableX, right: pageWidth - (leftTableX + halfW) },
    tableWidth: halfW,
    head: [['CONCEPTO DE CARGA', 'HORAS']],
    body: workloadRows,
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 7.2,
      cellPadding: 1.6,
      valign: 'middle',
      lineColor: [203, 213, 225],
      lineWidth: 0.22,
      textColor: [30, 41, 59]
    },
    headStyles: {
      fillColor: [26, 54, 93],
      textColor: [255, 255, 255],
      fontSize: 7,
      fontStyle: 'bold',
      cellPadding: 1.7
    },
    columnStyles: {
      0: { halign: 'left' },
      1: { cellWidth: 23, halign: 'center', fontStyle: 'bold' }
    }
  });
  const leftEndY = doc.lastAutoTable.finalY;

  const nonTeachingItems = buildNonTeachingBreakdown(teacher, nonTeachingChrono);
  const nonTeachingRows = nonTeachingItems.map((it) => [it.label, it.formatted]);
  nonTeachingRows.push([
    { content: 'TOTAL HORAS NO LECTIVAS', styles: { fontStyle: 'bold', fillColor: [241, 245, 249], textColor: [26, 54, 93] } },
    { content: formatDecimalHoursToHHMM(nonTeachingChrono), styles: { fontStyle: 'bold', fillColor: [241, 245, 249], textColor: [26, 54, 93] } }
  ]);

  doc.autoTable({
    startY: dualStartY,
    margin: { left: rightTableX, right: marginX },
    tableWidth: halfW,
    head: [['ACTIVIDAD NO LECTIVA (35%)', 'HH:MM']],
    body: nonTeachingRows,
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 7.1,
      cellPadding: 1.55,
      valign: 'middle',
      lineColor: [203, 213, 225],
      lineWidth: 0.22,
      textColor: [30, 41, 59]
    },
    headStyles: {
      fillColor: [51, 65, 85],
      textColor: [255, 255, 255],
      fontSize: 7,
      fontStyle: 'bold',
      cellPadding: 1.7
    },
    columnStyles: {
      0: { halign: 'left' },
      1: { cellWidth: 20, halign: 'center', fontStyle: 'bold' }
    }
  });
  const rightEndY = doc.lastAutoTable.finalY;

  curY = Math.max(leftEndY, rightEndY) + 4;

  // 3. Barra visual de Proporción Legal 65/35 (Ley 20.903)
  const barBoxH = 11.5;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(marginX, curY, contentW, barBoxH, 1.8, 1.8, 'FD');

  const isOver65 = pctLectivo > 65;
  const barAccentRgb = pctLectivo > 70 ? [220, 38, 38] : isOver65 ? [217, 119, 6] : [5, 150, 105];
  const statusText = pctLectivo > 70 ? 'Sobre límite 65/35' : isOver65 ? 'Cerca del límite' : 'Dentro de norma 65/35';

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.setTextColor(30, 41, 59);
  doc.text(`Proporción Legal 65/35:  ${pctLectivo}% Aula (${formatDecimalHoursToHHMM(totalAulaChrono)})  ·  ${pctNoLectivo}% No Lectivas (${formatDecimalHoursToHHMM(nonTeachingChrono)})`, marginX + 3.5, curY + 4.3);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.9);
  doc.setTextColor(barAccentRgb[0], barAccentRgb[1], barAccentRgb[2]);
  doc.text(statusText, marginX + contentW - 3.5, curY + 4.3, { align: 'right' });

  // Barra de progreso segmentada
  const trackX = marginX + 3.5;
  const trackY = curY + 6.4;
  const trackW = contentW - 7;
  const trackH = 2.8;
  doc.setFillColor(226, 232, 240);
  doc.roundedRect(trackX, trackY, trackW, trackH, 1.2, 1.2, 'F');

  const fillW = Math.min(trackW, Math.max(0, (pctLectivo / 100) * trackW));
  if (fillW > 0) {
    doc.setFillColor(barAccentRgb[0], barAccentRgb[1], barAccentRgb[2]);
    doc.roundedRect(trackX, trackY, fillW, trackH, 1.2, 1.2, 'F');
  }
  // Marca referencial del 65%
  const mark65X = trackX + trackW * 0.65;
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.35);
  doc.line(mark65X, trackY - 0.6, mark65X, trackY + trackH + 0.6);

  curY += barBoxH + 6;

  // 4. Tabla Detalle de Horas Lectivas (Asignaturas y Cursos)
  curY = drawPdfSectionHeading(
    doc,
    marginX,
    curY,
    contentW,
    'Detalle de Horas Lectivas (Asignaturas y Cursos)',
    `Total: ${totalAulaPedag} hrs pedag. (${formatDecimalHoursToHHMM(totalAulaChrono)} cron.)`
  );

  const breakdown = getTeacherCourseSubjectBreakdown(teacher.id).filter((b) => b.assignedHours > 0);
  const lectivasRows = [];
  const lectivasCourseColors = [];

  breakdown.forEach((b, idx) => {
    const hrsChrono = (b.assignedHours * 45) / 60;
    const hrLabel = b.assignedHours === 1 ? '1 hr' : `${b.assignedHours} hrs`;
    const req = b.reqId ? state.requirements.find((r) => r.id === b.reqId) : null;
    const sourceItem =
      req ||
      Object.values(state.assignments).find(
        (a) => a.courseId === b.courseId && ((b.reqId && a.reqId === b.reqId) || a.subject === b.subject)
      );
    const isGenWorkshop = isPdfGeneralWorkshop(sourceItem) && b.isCoTeacherSep;
    const courseLabel = isGenWorkshop ? getPdfWorkshopCycleLabel(b.courseId, true) : b.courseName;
    const roleLabel = isGenWorkshop ? 'Taller' : b.isCoTeacherSep ? 'Co-docencia SEP' : 'Titular';
    lectivasRows.push([
      String(idx + 1),
      b.subject,
      courseLabel,
      roleLabel,
      hrLabel,
      formatDecimalHoursToHHMM(hrsChrono)
    ]);
    lectivasCourseColors.push(getPdfCourseColor(b.courseId));
  });

  if (otherLectivas > 0) {
    lectivasRows.push([
      String(lectivasRows.length + 1),
      'Otras Horas Lectivas (Kínder / CRA / Otros)',
      'Otro Nivel',
      'Lectiva',
      `${otherLectivas} hrs`,
      formatDecimalHoursToHHMM((otherLectivas * 45) / 60)
    ]);
    lectivasCourseColors.push('#64748b');
  }

  if (sepHours > 0) {
    lectivasRows.push([
      String(lectivasRows.length + 1),
      'Horas SEP (Talleres / Apoyo / Reforzamiento)',
      'Establecimiento',
      'SEP',
      `${sepHours} hrs`,
      formatDecimalHoursToHHMM((sepHours * 45) / 60)
    ]);
    lectivasCourseColors.push('#0d9488');
  }

  if (lectivasRows.length === 0) {
    lectivasRows.push(['—', 'Sin horas de clases asignadas actualmente en el calendario', '—', '—', '0 hrs', '00:00']);
    lectivasCourseColors.push(null);
  }

  lectivasRows.push([
    { content: '', styles: { fillColor: [239, 246, 255] } },
    {
      content: 'TOTAL HORAS LECTIVAS / AULA SEMANALES',
      colSpan: 3,
      styles: { fontStyle: 'bold', halign: 'right', fillColor: [239, 246, 255], textColor: [26, 54, 93] }
    },
    {
      content: `${totalAulaPedag} hrs`,
      styles: { fontStyle: 'bold', halign: 'center', fillColor: [239, 246, 255], textColor: [26, 54, 93] }
    },
    {
      content: formatDecimalHoursToHHMM(totalAulaChrono),
      styles: { fontStyle: 'bold', halign: 'center', fillColor: [239, 246, 255], textColor: [26, 54, 93] }
    }
  ]);

  const conformityReserve = config.includeSignatures ? 40 : 12;
  const availLectivasH = pageHeight - curY - conformityReserve;
  const rowCountLect = lectivasRows.length + 1;
  const lectCompact = rowCountLect * 6.5 > availLectivasH;
  const lectVeryCompact = rowCountLect * 5.2 > availLectivasH;

  doc.autoTable({
    startY: curY,
    margin: { left: marginX, right: marginX },
    head: [['N°', 'ASIGNATURA', 'CURSO', 'ROL', 'HRS PED.', 'HRS CRON.']],
    body: lectivasRows,
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: lectVeryCompact ? 6.4 : lectCompact ? 6.9 : 7.4,
      cellPadding: lectVeryCompact ? 0.95 : lectCompact ? 1.25 : 1.65,
      valign: 'middle',
      halign: 'center',
      lineColor: [203, 213, 225],
      lineWidth: 0.22,
      textColor: [15, 23, 42]
    },
    headStyles: {
      fillColor: [26, 54, 93],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: lectVeryCompact ? 6.6 : 7.2,
      cellPadding: lectVeryCompact ? 1.2 : 1.7
    },
    columnStyles: {
      0: { cellWidth: 10, fontStyle: 'bold', fillColor: [248, 250, 252] },
      1: { halign: 'left', fontStyle: 'bold' },
      2: { cellWidth: 34, halign: 'center' },
      3: { cellWidth: 26, halign: 'center', textColor: [71, 85, 105] },
      4: { cellWidth: 18, fontStyle: 'bold' },
      5: { cellWidth: 20, fontStyle: 'bold', textColor: [26, 54, 93] }
    },
    didDrawCell(data) {
      if (data.section === 'body' && data.column.index === 2 && config.includeColors) {
        const cHex = lectivasCourseColors[data.row.index];
        if (cHex) {
          const [r, g, b] = hexToRgbArray(cHex, 1);
          doc.setFillColor(r, g, b);
          doc.rect(data.cell.x, data.cell.y, 1.5, data.cell.height, 'F');
        }
      }
    }
  });

  // Registrar todas las páginas usadas por la Ficha 1 (incluyendo eventual desborde) para no duplicar firmas del pie
  const page1EndNum = doc.internal.getNumberOfPages();
  if (skipFooterSigPages) {
    for (let p = page1Num; p <= page1EndNum; p++) skipFooterSigPages.add(p);
  }

  // Nota breve si sobra espacio y existe sepDetail
  let afterTableY = doc.lastAutoTable.finalY + 3;
  if (teacher.sepDetail && afterTableY + 10 < pageHeight - conformityReserve) {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(6.8);
    doc.setTextColor(71, 85, 105);
    const noteLines = doc.splitTextToSize(`Observación UTP: ${teacher.sepDetail}`, contentW);
    doc.text(noteLines.slice(0, 2), marginX, afterTableY + 2.5);
  }

  // 5. Bloque oficial de Toma de Conocimiento y Firmas (al pie de Página 1, o página nueva si la tabla ocupó el pie)
  if (config.includeSignatures) {
    const boxH = 29;
    let boxY = pageHeight - 9.5 - boxH;
    if (doc.lastAutoTable.finalY + 3 > boxY) {
      doc.addPage(config.format, config.orientation);
      if (skipFooterSigPages) skipFooterSigPages.add(doc.internal.getNumberOfPages());
      boxY = 22;
    }
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.3);
    doc.roundedRect(marginX, boxY, contentW, boxH, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.2);
    doc.setTextColor(26, 54, 93);
    doc.text('TOMA DE CONOCIMIENTO Y CONFORMIDAD DE CARGA HORARIA', marginX + 4, boxY + 5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(71, 85, 105);
    doc.text(`Fecha de entrega: ____ / ____ / ${currentSchoolYear}`, marginX + contentW - 4, boxY + 5, {
      align: 'right'
    });

    const sigLineY = boxY + 20.5;
    const c1 = marginX + contentW * 0.18;
    const c2 = marginX + contentW * 0.5;
    const c3 = marginX + contentW * 0.82;
    const halfLine = 25;

    doc.setDrawColor(100, 116, 139);
    doc.setLineWidth(0.35);
    doc.line(c1 - halfLine, sigLineY, c1 + halfLine, sigLineY);
    doc.line(c2 - halfLine, sigLineY, c2 + halfLine, sigLineY);
    doc.line(c3 - halfLine, sigLineY, c3 + halfLine, sigLineY);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.1);
    doc.setTextColor(30, 41, 59);
    doc.text('Firma Docente', c1, sigLineY + 3.6, { align: 'center' });
    doc.text('Jefatura de UTP', c2, sigLineY + 3.6, { align: 'center' });
    doc.text('Dirección', c3, sigLineY + 3.6, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.3);
    doc.setTextColor(100, 116, 139);
    const shortTeacherName = teacher.name.length > 26 ? `${teacher.name.slice(0, 25)}…` : teacher.name;
    doc.text(shortTeacherName, c1, sigLineY + 6.8, { align: 'center' });
    doc.text('Unidad Técnico Pedagógica', c2, sigLineY + 6.8, { align: 'center' });
    doc.text('Christian College Hualqui', c3, sigLineY + 6.8, { align: 'center' });
  }

  // ==================== PÁGINA 2: HORARIO DE MARCAJE + HORARIO SEMANAL DOCENTE ====================
  doc.addPage(config.format, config.orientation);
  const page2Num = doc.internal.getNumberOfPages();
  if (skipFooterSigPages) skipFooterSigPages.add(page2Num);

  let y2 = drawInstitutionalHeader(doc, logoDataUrl, {
    title: `HORARIO SEMANAL DOCENTE — ${teacher.name.toUpperCase()}`,
    rightBadge: `CONTRATO ${contractChrono} HRS · ${currentSchoolYear}`,
    rightSub: `${headCourse ? `Prof. Jefe ${headCourse.short}` : teacher.specialty || 'Docente'} · Ficha 2 de 2`
  });

  // 1. Tabla Horario de Marcaje (Control de Jornada Diaria)
  y2 = drawPdfSectionHeading(
    doc,
    marginX,
    y2 + 1,
    contentW,
    'Horario de Marcaje y Control de Jornada',
    'Registro biométrico (huella / rostro) y tramo en aula'
  );

  const dailySpans = computeTeacherDailyClassroomSpan(teacher.id);
  const shiftConfigured = typeof hasConfiguredWorkShift === 'function' && hasConfiguredWorkShift(teacher.workShift);
  const shiftWeeklyMins = shiftConfigured ? calculateShiftWeeklyMinutes(teacher.workShift) : 0;

  const shiftIngresos = DAYS.map((_, dIdx) => {
    if (!shiftConfigured) return '____ : ____';
    const ds = teacher.workShift[dIdx] || teacher.workShift[String(dIdx)];
    return ds && ds.start ? ds.start : '—';
  });
  const shiftSalidas = DAYS.map((_, dIdx) => {
    if (!shiftConfigured) return '____ : ____';
    const ds = teacher.workShift[dIdx] || teacher.workShift[String(dIdx)];
    return ds && ds.end ? ds.end : '—';
  });
  const shiftTotals = DAYS.map((_, dIdx) => {
    const ds = teacher.workShift && (teacher.workShift[dIdx] || teacher.workShift[String(dIdx)]);
    const dm = typeof calculateShiftDayMinutes === 'function' ? calculateShiftDayMinutes(ds) : 0;
    return dm > 0 ? formatMinutesToHHMM(dm) : '—';
  });

  const marcajeBody = [
    ['INGRESO', ...shiftIngresos, shiftConfigured ? formatMinutesToHHMM(shiftWeeklyMins) : `${formatDecimalHoursToHHMM(contractChrono)} hrs`],
    ['SALIDA', ...shiftSalidas, shiftConfigured ? `Contrato ${contractChrono}h` : 'Contrato']
  ];
  if (shiftConfigured) {
    marcajeBody.push(['TOTAL DIARIO', ...shiftTotals, `${formatDecimalHoursToHHMM(contractChrono)} contr.`]);
  }
  marcajeBody.push(['TRAMO AULA', ...dailySpans.map((d) => d.spanLabel), `${scheduledCourses} hrs ped.`]);

  const tramoAulaRowIdx = marcajeBody.length - 1;

  doc.autoTable({
    startY: y2,
    margin: { left: marginX, right: marginX },
    head: [['JORNADA', 'LUNES', 'MARTES', 'MIÉRCOLES', 'JUEVES', 'VIERNES', 'TOTAL SEM.']],
    body: marcajeBody,
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: shiftConfigured ? 6.6 : 6.9,
      cellPadding: shiftConfigured ? 1.15 : 1.45,
      halign: 'center',
      valign: 'middle',
      lineColor: [203, 213, 225],
      lineWidth: 0.22,
      textColor: [30, 41, 59]
    },
    headStyles: {
      fillColor: [26, 54, 93],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 6.8,
      cellPadding: 1.35
    },
    columnStyles: {
      0: { cellWidth: 23, fontStyle: 'bold', fillColor: [248, 250, 252], textColor: [26, 54, 93] },
      6: { cellWidth: 24, fontStyle: 'bold', fillColor: [239, 246, 255], textColor: [26, 54, 93] }
    },
    didParseCell(data) {
      if (data.section === 'body' && data.row.index === tramoAulaRowIdx && data.column.index >= 1 && data.column.index <= 5) {
        data.cell.styles.fillColor = [248, 250, 252];
        data.cell.styles.fontSize = 6.1;
        data.cell.styles.textColor = [71, 85, 105];
      } else if (shiftConfigured && data.section === 'body' && data.row.index === 2 && data.column.index >= 1 && data.column.index <= 5) {
        data.cell.styles.fontStyle = 'bold';
        data.cell.styles.textColor = [26, 54, 93];
      }
    }
  });

  y2 = doc.lastAutoTable.finalY + 4.2;

  // 2. Grilla Semanal Docente (coloreada por curso + franja vespertina 15:40–18:00 PIE/Planificación)
  y2 = drawPdfSectionHeading(
    doc,
    marginX,
    y2,
    contentW,
    'Horario Semanal Docente',
    'Clases 08:15–15:40 · Franja docente PIE / Planificación hasta máx. 18:00'
  );

  const scheduleRows = [];
  const cellMeta = {};
  const taughtCoursesMap = new Map();

  state.periods.forEach((period, rowIdx) => {
    if (period.type === 'break') {
      const friBreakNote =
        period.friStart && (period.friStart !== period.start || period.friEnd !== period.end)
          ? ` · Vie: ${period.friStart}–${period.friEnd}`
          : '';
      const breakTitle = /^almuerzo/i.test(String(period.label || '').trim()) ? 'ALM' : 'REC';
      scheduleRows.push([
        {
          content: breakTitle,
          styles: { fillColor: [254, 243, 199], textColor: [146, 64, 14], fontStyle: 'bold', fontSize: 6.3 }
        },
        {
          content: `${period.start}–${period.end}`,
          styles: { fillColor: [254, 243, 199], textColor: [146, 64, 14], fontSize: 6.3 }
        },
        {
          content: `${period.label} (${period.start} a ${period.end}${friBreakNote})`,
          colSpan: 5,
          styles: {
            halign: 'center',
            valign: 'middle',
            fillColor: [254, 243, 199],
            textColor: [146, 64, 14],
            fontStyle: 'bold',
            fontSize: 6.8
          }
        }
      ]);
      return;
    }

    const friTimeNote =
      period.friStart && period.friStart !== '—' && (period.friStart !== period.start || period.friEnd !== period.end)
        ? `\nVie ${period.friStart}–${period.friEnd}`
        : '';
    const row = [String(period.num || '—'), `${period.start}–${period.end}${friTimeNote}`];

    DAYS.forEach((day, dayIdx) => {
      const colIdx = dayIdx + 2;
      if (isPeriodDisabledOnDay(period, day.index)) {
        row.push('Salida Viernes\n14:00 hrs');
        cellMeta[`${rowIdx}_${colIdx}`] = { isDisabled: true };
        return;
      }

      const slots = findTeacherAssignmentsAtSlot(teacher.id, day.index, period.id);
      const isUnavail = isTeacherUnavailable(teacher.id, day.index, period.id);

      if (slots.length > 1) {
        const courseShorts = slots
          .map((s) => {
            const c = state.courses.find((x) => x.id === s.courseId);
            if (c) taughtCoursesMap.set(c.id, c);
            return c ? c.short : '';
          })
          .filter(Boolean);
        const firstSubj = slots[0].subject;
        const rangeLabel =
          courseShorts.length > 2
            ? `${courseShorts[0]} a ${courseShorts[courseShorts.length - 1]}`
            : courseShorts.join(' / ');
        row.push(`${rangeLabel}\n${firstSubj}`);
        cellMeta[`${rowIdx}_${colIdx}`] = { color: '#475569' };
      } else if (slots.length === 1) {
        const s = slots[0];
        const c = state.courses.find((x) => x.id === s.courseId);
        if (c) taughtCoursesMap.set(c.id, c);
        const isCo = s.coTeacherId === teacher.id && s.teacherId !== teacher.id;
        const subjShort = s.subject.length > 22 ? s.shortCode || s.subject.slice(0, 20) : s.subject;
        if (isPdfGeneralWorkshop(s) && s.coTeacherId === teacher.id) {
          const shortCycle = getPdfWorkshopCycleLabel(s.courseId, true);
          row.push(`${shortCycle}\n${subjShort}\n(Taller)`);
        } else {
          const cLabel = c ? `${c.short} BÁSICO` : '';
          row.push(`${cLabel}\n${subjShort}${isCo ? '\n(Apoyo SEP)' : ''}`);
        }
        cellMeta[`${rowIdx}_${colIdx}`] = { color: getPdfCourseColor(s.courseId) };
      } else if (isUnavail) {
        row.push('NO DISPONIBLE');
        cellMeta[`${rowIdx}_${colIdx}`] = { isUnavailable: true };
      } else {
        row.push('Planificación /\nNo Lectiva');
        cellMeta[`${rowIdx}_${colIdx}`] = { isFree: true };
      }
    });

    scheduleRows.push(row);
  });

  // Agregar franja vespertina exclusiva docente (15:40–18:00: PIE / Planificación / Consejo según jornada)
  const hasPieTag = Boolean(teacher.pieInfo && /pie/i.test(String(teacher.pieInfo)));
  const afternoonBlocks = [
    { code: 'NL1', start: '15:40', end: '16:50', startMin: 15 * 60 + 40, endMin: 16 * 60 + 50 },
    { code: 'NL2', start: '16:50', end: '18:00', startMin: 16 * 60 + 50, endMin: 18 * 60 }
  ];

  afternoonBlocks.forEach((blk) => {
    const rowIdx = scheduleRows.length;
    const row = [blk.code, `${blk.start}–${blk.end}`];

    DAYS.forEach((day, dayIdx) => {
      const colIdx = dayIdx + 2;
      if (shiftConfigured) {
        const ds = teacher.workShift[day.index] || teacher.workShift[String(day.index)];
        const exitMin = ds && ds.end && typeof parseTimeToMinutes === 'function' ? parseTimeToMinutes(ds.end) : null;
        if (exitMin === null || exitMin <= blk.startMin) {
          row.push(exitMin !== null ? `Salida (${ds.end})` : 'Sin jornada');
          cellMeta[`${rowIdx}_${colIdx}`] = { isDisabled: true };
        } else {
          const baseLabel = hasPieTag ? 'PIE / Planificación' : 'Planificación / No Lect.';
          const partialNote = exitMin < blk.endMin ? `\n(hasta ${ds.end})` : '';
          row.push(`${baseLabel}${partialNote}`);
          cellMeta[`${rowIdx}_${colIdx}`] = { isAfternoonDocente: true };
        }
      } else {
        if (day.index === 4) {
          row.push('Salida / No Lect.');
          cellMeta[`${rowIdx}_${colIdx}`] = { isDisabled: true };
        } else {
          row.push(hasPieTag ? 'PIE / Planificación' : 'Planificación / No Lect.');
          cellMeta[`${rowIdx}_${colIdx}`] = { isAfternoonDocente: true };
        }
      }
    });

    scheduleRows.push(row);
  });

  const legendReserve = taughtCoursesMap.size > 0 ? 13 : 7;
  const availH2 = pageHeight - y2 - legendReserve - 7;
  const isVeryTight = availH2 < 168;
  const blqColW = 11;
  const hourColW = 22;
  const dayW = (contentW - blqColW - hourColW) / 5;

  doc.autoTable({
    startY: y2,
    margin: { left: marginX, right: marginX },
    head: [['BLQ', 'HORA', 'LUNES', 'MARTES', 'MIÉRCOLES', 'JUEVES', 'VIERNES']],
    body: scheduleRows,
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: isVeryTight ? 6.3 : 6.9,
      cellPadding: isVeryTight ? 1.15 : 1.7,
      halign: 'center',
      valign: 'middle',
      lineColor: [203, 213, 225],
      lineWidth: 0.22,
      textColor: [15, 23, 42]
    },
    headStyles: {
      fillColor: [26, 54, 93],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 7.2,
      cellPadding: 1.7
    },
    columnStyles: {
      0: { cellWidth: blqColW, fontStyle: 'bold', fillColor: [248, 250, 252], textColor: [26, 54, 93] },
      1: { cellWidth: hourColW, fontStyle: 'bold', fillColor: [248, 250, 252], fontSize: 6.1, textColor: [51, 65, 85] },
      2: { cellWidth: dayW },
      3: { cellWidth: dayW },
      4: { cellWidth: dayW },
      5: { cellWidth: dayW },
      6: { cellWidth: dayW }
    },
    didParseCell(data) {
      if (data.section !== 'body') return;
      const meta = cellMeta[`${data.row.index}_${data.column.index}`];
      if (!meta) return;
      if (meta.isDisabled) {
        data.cell.styles.fillColor = [241, 245, 249];
        data.cell.styles.textColor = [148, 163, 184];
        data.cell.styles.fontStyle = 'italic';
        data.cell.styles.fontSize = 6.0;
      } else if (meta.isUnavailable) {
        data.cell.styles.fillColor = [254, 226, 226];
        data.cell.styles.textColor = [153, 27, 27];
        data.cell.styles.fontStyle = 'bold';
        data.cell.styles.fontSize = 6.1;
      } else if (meta.isAfternoonDocente) {
        data.cell.styles.fillColor = [238, 242, 255];
        data.cell.styles.textColor = [55, 48, 163];
        data.cell.styles.fontStyle = 'bold';
        data.cell.styles.fontSize = 6.0;
      } else if (meta.isFree) {
        data.cell.styles.fillColor = [248, 250, 252];
        data.cell.styles.textColor = [148, 163, 184];
        data.cell.styles.fontStyle = 'italic';
        data.cell.styles.fontSize = 5.9;
      } else if (meta.color) {
        if (config.includeColors) {
          data.cell.styles.fillColor = hexToRgbArray(meta.color, 0.16);
        }
        data.cell.styles.fontStyle = 'bold';
      }
    },
    didDrawCell(data) {
      if (data.section === 'body' && data.column.index >= 2) {
        const meta = cellMeta[`${data.row.index}_${data.column.index}`];
        if (meta && meta.color && config.includeColors) {
          const [r, g, b] = hexToRgbArray(meta.color, 1);
          doc.setFillColor(r, g, b);
          doc.rect(data.cell.x, data.cell.y, 1.7, data.cell.height, 'F');
        }
      }
    }
  });

  // 3. Leyenda compacta de colores de cursos impartidos
  const taughtList = [...taughtCoursesMap.values()].sort(
    (a, b) => state.courses.findIndex((x) => x.id === a.id) - state.courses.findIndex((x) => x.id === b.id)
  );
  if (taughtList.length > 0 && config.includeColors) {
    const legY = Math.min(pageHeight - 11.5, doc.lastAutoTable.finalY + 5);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.6);
    doc.setTextColor(71, 85, 105);
    doc.text('CÓDIGO DE CURSOS:', marginX, legY);

    let chipX = marginX + 28;
    taughtList.forEach((c) => {
      const label = `${c.short} Básico`;
      const chipW = doc.getTextWidth(label) + 7.5;
      if (chipX + chipW > pageWidth - marginX) return;
      const [r, g, b] = hexToRgbArray(getPdfCourseColor(c.id), 1);
      doc.setFillColor(r, g, b);
      doc.roundedRect(chipX, legY - 2.6, 3.2, 3.2, 0.6, 0.6, 'F');
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.6);
      doc.setTextColor(30, 41, 59);
      doc.text(label, chipX + 4.3, legY);
      chipX += chipW + 2;
    });
  }
}

/**
 * ============================================================================
 * NUEVO FORMATO 2 (ESTILO SALA / APODERADOS): HORARIO DE CURSO VERTICAL (1 PÁGINA EXACTA)
 * Identificación del curso + Tabla limpia de Asignaturas y Profesores + Grilla Semanal sin sobrecarga
 * ============================================================================
 */
function renderCourseVerticalPageInPdf(doc, course, logoDataUrl, config) {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 10;
  const contentW = pageWidth - marginX * 2;

  const headTeacher = course.headTeacherId ? state.teachers.find((t) => t.id === course.headTeacherId) : null;
  const reqs = state.requirements.filter((r) => r.courseId === course.id);
  const totalPlanned =
    reqs.reduce((acc, r) => acc + Number(r.hoursPerWeek || 0), 0) || getTotalWeeklyClassSlots(state.periods);
  let totalAssigned = 0;
  for (const k in state.assignments) {
    if (state.assignments[k].courseId === course.id) totalAssigned++;
  }

  let curY = drawInstitutionalHeader(doc, logoDataUrl, {
    title: `HORARIO DE CLASES — ${course.name.toUpperCase()}`,
    rightBadge: `${course.name.toUpperCase()} · ${currentSchoolYear}`,
    rightSub: `Formato Oficial Sala y Apoderados`
  });

  // 1. Tarjeta de Identificación del Curso
  const courseAccent = getPdfCourseColor(course.id);
  const [acR, acG, acB] = hexToRgbArray(courseAccent, 1);
  const cardH = 14.5;

  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.3);
  doc.roundedRect(marginX, curY, contentW, cardH, 2, 2, 'FD');

  doc.setFillColor(acR, acG, acB);
  doc.rect(marginX, curY, 2.5, cardH, 'F');

  const c1 = marginX + 5.5;
  const c2 = marginX + contentW * 0.54;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(100, 116, 139);
  doc.text('CURSO:', c1, curY + 5.4);
  doc.text('PROFESOR(A) JEFE:', c1, curY + 11.4);
  doc.text('ASISTENTE / APOYO:', c2, curY + 5.4);
  doc.text('HORAS SEMANALES:', c2, curY + 11.4);

  const clipCourseLine = (txt, maxW) => {
    const str = String(txt || '');
    const lines = doc.splitTextToSize(str, Math.max(15, maxW));
    if (lines.length <= 1) return lines[0] || str;
    return `${lines[0].replace(/\s+$/, '').slice(0, -1)}…`;
  };

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(26, 54, 93);
  doc.text(clipCourseLine(course.name, c2 - (c1 + 14.5) - 3), c1 + 14.5, curY + 5.4);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(15, 23, 42);
  doc.text(
    clipCourseLine(headTeacher ? headTeacher.name : 'Sin profesor jefe asignado', c2 - (c1 + 31) - 3),
    c1 + 31,
    curY + 11.4
  );
  doc.text(
    clipCourseLine(course.assistantName ? String(course.assistantName) : '—', marginX + contentW - (c2 + 32) - 3),
    c2 + 32,
    curY + 5.4
  );
  doc.setFont('helvetica', 'bold');
  doc.text(`${totalAssigned} / ${totalPlanned} hrs pedagógicas`, c2 + 32, curY + 11.4);

  curY += cardH + 4.5;

  // 2. Tabla de Asignaturas y Docentes del Curso (si config.includeSummary está activo)
  if (config.includeSummary !== false && reqs.length > 0) {
    curY = drawPdfSectionHeading(
      doc,
      marginX,
      curY,
      contentW,
      'Asignaturas del Curso y Docente Responsable',
      `${reqs.length} asignaturas · ${totalPlanned} hrs`
    );

    const subjRows = [];
    const subjRowColors = [];

    reqs.forEach((item, idx) => {
      const teacher = item.teacherId ? state.teachers.find((t) => t.id === item.teacherId) : null;
      const coTeacher =
        !isPdfGeneralWorkshop(item) && item.coTeacherId
          ? state.teachers.find((t) => t.id === item.coTeacherId)
          : null;
      let teacherLabel = teacher ? teacher.name : 'Sin profesor';
      if (coTeacher) teacherLabel += `  /  ${coTeacher.name} (Co-doc.)`;
      const sColor = item.color || getPdfSubjectColor(item.shortCode, teacher?.color);

      const hCount = Number(item.hoursPerWeek || 0);
      subjRows.push([String(idx + 1), item.subject, hCount === 1 ? '1 hr' : `${hCount} hrs`, teacherLabel]);
      subjRowColors.push(sColor);
    });

    subjRows.push([
      { content: '', styles: { fillColor: [239, 246, 255] } },
      { content: 'TOTAL HORAS SEMANALES DEL CURSO', styles: { fontStyle: 'bold', halign: 'right', fillColor: [239, 246, 255], textColor: [26, 54, 93] } },
      { content: `${totalPlanned} hrs`, styles: { fontStyle: 'bold', halign: 'center', fillColor: [239, 246, 255], textColor: [26, 54, 93] } },
      { content: `${totalAssigned} bloques asignados en horario`, styles: { fontStyle: 'italic', halign: 'left', fillColor: [239, 246, 255], textColor: [71, 85, 105], fontSize: 6.5 } }
    ]);

    const denseReqs = reqs.length >= 12;
    doc.autoTable({
      startY: curY,
      margin: { left: marginX, right: marginX },
      head: [['N°', 'ASIGNATURA', 'HRS', 'PROFESOR(A)']],
      body: subjRows,
      theme: 'grid',
      styles: {
        font: 'helvetica',
        fontSize: denseReqs ? 6.7 : 7.2,
        cellPadding: denseReqs ? 0.95 : 1.25,
        valign: 'middle',
        lineColor: [203, 213, 225],
        lineWidth: 0.2,
        textColor: [15, 23, 42]
      },
      headStyles: {
        fillColor: [26, 54, 93],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        fontSize: 6.9,
        cellPadding: 1.35
      },
      columnStyles: {
        0: { cellWidth: 9, halign: 'center', fontStyle: 'bold', fillColor: [248, 250, 252] },
        1: {
          cellWidth: 66,
          halign: 'left',
          fontStyle: 'bold',
          cellPadding: { top: denseReqs ? 0.95 : 1.25, bottom: denseReqs ? 0.95 : 1.25, right: 1.5, left: 3.2 }
        },
        2: { cellWidth: 16, halign: 'center', fontStyle: 'bold', textColor: [26, 54, 93] },
        3: { halign: 'left' }
      },
      didDrawCell(data) {
        if (data.section === 'body' && data.column.index === 1 && config.includeColors) {
          const hex = subjRowColors[data.row.index];
          if (hex) {
            const [r, g, b] = hexToRgbArray(hex, 1);
            doc.setFillColor(r, g, b);
            doc.rect(data.cell.x, data.cell.y, 1.4, data.cell.height, 'F');
          }
        }
      }
    });

    curY = doc.lastAutoTable.finalY + 4.5;
  }

  // 3. Tabla del Horario Semanal del Curso (limpia, solo nombre de asignatura)
  curY = drawPdfSectionHeading(
    doc,
    marginX,
    curY,
    contentW,
    `Horario Semanal — ${course.name}`,
    'Lunes a Jueves: 8 bloques · Viernes: 6 bloques (Salida 14:00)'
  );

  const bodyRows = [];
  const cellMetaMap = {};

  state.periods.forEach((period, rowIdx) => {
    if (period.type === 'break') {
      const friNote =
        period.friStart && (period.friStart !== period.start || period.friEnd !== period.end)
          ? ` · Vie: ${period.friStart}–${period.friEnd}`
          : '';
      const shortType = /^almuerzo/i.test(String(period.label || '').trim()) ? 'ALM' : 'REC';
      bodyRows.push([
        {
          content: shortType,
          styles: { fillColor: [254, 243, 199], textColor: [146, 64, 14], fontStyle: 'bold', fontSize: 6.1 }
        },
        {
          content: `${period.start}–${period.end}`,
          styles: { fillColor: [254, 243, 199], textColor: [146, 64, 14], fontSize: 6.1 }
        },
        {
          content: `${period.label} (${period.start}–${period.end}${friNote})`,
          colSpan: 5,
          styles: {
            halign: 'center',
            valign: 'middle',
            fillColor: [254, 243, 199],
            textColor: [146, 64, 14],
            fontStyle: 'bold',
            fontSize: 6.6
          }
        }
      ]);
      return;
    }

    const friHour =
      period.friStart && period.friStart !== '—' && (period.friStart !== period.start || period.friEnd !== period.end)
        ? `\nVie ${period.friStart}–${period.friEnd}`
        : '';
    const row = [String(period.num || '—'), `${period.start}–${period.end}${friHour}`];

    DAYS.forEach((day, dayIdx) => {
      const colIdx = dayIdx + 2;
      if (isPeriodDisabledOnDay(period, day.index)) {
        row.push('Salida Viernes');
        cellMetaMap[`${rowIdx}_${colIdx}`] = { isDisabled: true };
        return;
      }

      const a = state.assignments[slotKey(course.id, day.index, period.id)];
      if (a) {
        const req = state.requirements.find((r) => r.id === a.reqId);
        const teacher = state.teachers.find((t) => t.id === a.teacherId);
        const sColor = (req && req.color) || getPdfSubjectColor(a.shortCode, teacher?.color);
        row.push(a.subject);
        cellMetaMap[`${rowIdx}_${colIdx}`] = { color: sColor };
      } else {
        row.push('—');
      }
    });

    bodyRows.push(row);
  });

  const footerReserve = config.includeSignatures ? 20 : 9;
  const availH = pageHeight - curY - footerReserve;
  const isTight = availH < 95;
  const isMed = availH < 120;

  const blqW = 10;
  const hrW = 22;
  const dayW = (contentW - blqW - hrW) / 5;

  doc.autoTable({
    startY: curY,
    margin: { left: marginX, right: marginX },
    head: [['BLQ', 'HORA', 'LUNES', 'MARTES', 'MIÉRCOLES', 'JUEVES', 'VIERNES']],
    body: bodyRows,
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: isTight ? 6.2 : isMed ? 6.8 : 7.4,
      cellPadding: isTight ? 1.05 : isMed ? 1.45 : 1.95,
      halign: 'center',
      valign: 'middle',
      lineColor: [203, 213, 225],
      lineWidth: 0.22,
      textColor: [15, 23, 42]
    },
    headStyles: {
      fillColor: [26, 54, 93],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: isTight ? 6.8 : 7.4,
      cellPadding: isTight ? 1.4 : 1.8
    },
    columnStyles: {
      0: { cellWidth: blqW, fontStyle: 'bold', fillColor: [248, 250, 252], textColor: [26, 54, 93] },
      1: { cellWidth: hrW, fontStyle: 'bold', fillColor: [248, 250, 252], fontSize: 6.0, textColor: [51, 65, 85] },
      2: { cellWidth: dayW },
      3: { cellWidth: dayW },
      4: { cellWidth: dayW },
      5: { cellWidth: dayW },
      6: { cellWidth: dayW }
    },
    didParseCell(data) {
      if (data.section !== 'body') return;
      const meta = cellMetaMap[`${data.row.index}_${data.column.index}`];
      if (!meta) return;
      if (meta.isDisabled) {
        data.cell.styles.fillColor = [241, 245, 249];
        data.cell.styles.textColor = [148, 163, 184];
        data.cell.styles.fontStyle = 'italic';
        data.cell.styles.fontSize = 6.0;
      } else if (meta.color) {
        if (config.includeColors) {
          data.cell.styles.fillColor = hexToRgbArray(meta.color, 0.14);
        }
        data.cell.styles.fontStyle = 'bold';
      }
    },
    didDrawCell(data) {
      if (data.section === 'body' && data.column.index >= 2) {
        const meta = cellMetaMap[`${data.row.index}_${data.column.index}`];
        if (meta && meta.color && config.includeColors) {
          const [r, g, b] = hexToRgbArray(meta.color, 1);
          doc.setFillColor(r, g, b);
          doc.rect(data.cell.x, data.cell.y, 1.5, data.cell.height, 'F');
        }
      }
    }
  });
}

/**
 * ============================================================================
 * NUEVO FORMATO 3 (ESTILO UTP / INSPECTORÍA): PLANILLA DIARIA DE DOCENTES (HORIZONTAL)
 * Filas = Todos los Docentes | Columnas = Bloques horarios y recreos del día
 * ============================================================================
 */
function renderTeachersDailyMatrixPageInPdf(doc, dayIndex, logoDataUrl, config) {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 9;
  const contentW = pageWidth - marginX * 2;
  const dayObj = DAYS[dayIndex] || DAYS[0];
  const isFriday = Number(dayIndex) === 4;

  const startY = drawInstitutionalHeader(doc, logoDataUrl, {
    title: `PLANILLA DIARIA DE HORARIOS DOCENTES — DÍA ${dayObj.name.toUpperCase()}`,
    rightBadge: `DÍA ${dayObj.name.toUpperCase()} · ${currentSchoolYear}`,
    rightSub: `Control UTP / Inspectoría · ${state.teachers.length} Docentes`
  });

  // Ordenar docentes: primero jefaturas 1º a 8º por orden de curso, luego especialistas y talleres
  const courseRank = new Map(state.courses.map((c, idx) => [c.id, idx]));
  const orderedTeachers = [...state.teachers].sort((a, b) => {
    const hcA = getTeacherHeadCourse(a.id);
    const hcB = getTeacherHeadCourse(b.id);
    const rA = hcA ? courseRank.get(hcA.id) ?? 50 : a.isMultiCourseWorkshop ? 999 : 100;
    const rB = hcB ? courseRank.get(hcB.id) ?? 50 : b.isMultiCourseWorkshop ? 999 : 100;
    if (rA !== rB) return rA - rB;
    return String(a.name).localeCompare(String(b.name));
  });

  // Construir columnas del día (bloques activos + recreos/almuerzo intercalados)
  const dayCols = [];
  let classPeriodIdx = 0;
  state.periods.forEach((p) => {
    if (p.type === 'break') {
      if (isFriday && String(p.friEnd || '').toLowerCase().includes('salida')) {
        dayCols.push({ type: 'exit', period: p, time: p.friStart || '14:00', short: 'SALIDA' });
        return;
      }
      const startTime = isFriday && p.friStart && p.friStart !== '—' ? p.friStart : p.start;
      const isLunch =
        (isFriday && /almuerzo/i.test(p.label)) || (!isFriday && /almuerzo/i.test(p.label) && !/vie:\s*almuerzo/i.test(p.label));
      dayCols.push({
        type: 'break',
        period: p,
        time: startTime,
        short: isLunch ? 'ALM' : 'REC'
      });
      return;
    }

    classPeriodIdx++;
    if (isPeriodDisabledOnDay(p, dayIndex)) return;
    const startTime = isFriday && p.friStart && p.friStart !== '—' ? p.friStart : p.start;
    const labelDigits = String(p.label || '').match(/\d+/);
    const periodNum = p.num ?? (labelDigits ? labelDigits[0] : classPeriodIdx);
    dayCols.push({
      type: 'class',
      period: p,
      periodNum,
      time: startTime,
      short: `B${periodNum}`
    });
  });

  // Encabezado de 2 filas (Hora arriba, N° Bloque / REC / ALM abajo)
  const headRow1 = [
    { content: 'N°', rowSpan: 2, styles: { valign: 'middle', halign: 'center' } },
    { content: 'CURSO /\nÁREA', rowSpan: 2, styles: { valign: 'middle', halign: 'center' } },
    { content: 'DOCENTE', rowSpan: 2, styles: { valign: 'middle', halign: 'left' } }
  ];
  const headRow2 = [];

  dayCols.forEach((col) => {
    if (col.type === 'break') {
      headRow1.push({
        content: col.time,
        styles: { halign: 'center', fillColor: [180, 83, 9], textColor: [255, 255, 255], fontSize: 5.5 }
      });
      headRow2.push({
        content: col.short,
        styles: { halign: 'center', fillColor: [217, 119, 6], textColor: [255, 255, 255], fontSize: 5.5 }
      });
    } else if (col.type === 'exit') {
      headRow1.push({
        content: col.time,
        styles: { halign: 'center', fillColor: [71, 85, 105], textColor: [255, 255, 255], fontSize: 5.5 }
      });
      headRow2.push({
        content: 'SAL',
        styles: { halign: 'center', fillColor: [100, 116, 139], textColor: [255, 255, 255], fontSize: 5.5 }
      });
    } else {
      headRow1.push({
        content: col.time,
        styles: { halign: 'center', fillColor: [26, 54, 93], textColor: [255, 255, 255], fontSize: 6.4 }
      });
      headRow2.push({
        content: String(col.periodNum ?? col.period.num ?? ''),
        styles: { halign: 'center', fillColor: [51, 65, 85], textColor: [255, 255, 255], fontSize: 6.6 }
      });
    }
  });

  const bodyRows = [];
  const cellMeta = {};

  orderedTeachers.forEach((teacher, rIdx) => {
    const headCourse = getTeacherHeadCourse(teacher.id);
    const areaTag = getTeacherAreaShortTag(teacher);
    const row = [String(rIdx + 1), areaTag, teacher.name];

    if (headCourse) {
      cellMeta[`${rIdx}_1`] = { color: getPdfCourseColor(headCourse.id), isBadge: true };
    }

    dayCols.forEach((col, cIdx) => {
      const tableColIdx = cIdx + 3;
      if (col.type === 'break') {
        row.push('');
        cellMeta[`${rIdx}_${tableColIdx}`] = { isBreak: true };
        return;
      }
      if (col.type === 'exit') {
        row.push('');
        cellMeta[`${rIdx}_${tableColIdx}`] = { isExit: true };
        return;
      }

      const slots = findTeacherAssignmentsAtSlot(teacher.id, dayIndex, col.period.id);
      const isUnavail = isTeacherUnavailable(teacher.id, dayIndex, col.period.id);

      if (slots.length > 1) {
        const courseShorts = slots
          .map((s) => {
            const c = state.courses.find((x) => x.id === s.courseId);
            return c ? c.short : '';
          })
          .filter(Boolean);
        const rangeTxt =
          courseShorts.length > 2
            ? `${courseShorts[0]}–${courseShorts[courseShorts.length - 1]}`
            : courseShorts.join('/');
        const sc = slots[0].shortCode || slots[0].subject.slice(0, 4).toUpperCase();
        row.push(`${rangeTxt}\n${sc}`);
        cellMeta[`${rIdx}_${tableColIdx}`] = { color: '#475569' };
      } else if (slots.length === 1) {
        const s = slots[0];
        const c = state.courses.find((x) => x.id === s.courseId);
        const sc = s.shortCode || s.subject.slice(0, 4).toUpperCase();
        const isCo = s.coTeacherId === teacher.id && s.teacherId !== teacher.id;
        if (isPdfGeneralWorkshop(s) && s.coTeacherId === teacher.id) {
          const shortCycle = getPdfWorkshopCycleLabel(s.courseId, true);
          row.push(`${shortCycle} · ${sc}\n(Taller)`);
        } else {
          const cTag = c ? `${c.short} B` : '';
          row.push(`${cTag} · ${sc}${isCo ? '\n(SEP)' : ''}`);
        }
        cellMeta[`${rIdx}_${tableColIdx}`] = { color: getPdfCourseColor(s.courseId) };
      } else if (isUnavail) {
        row.push('NO DISP.');
        cellMeta[`${rIdx}_${tableColIdx}`] = { isUnavailable: true };
      } else {
        row.push('Planif.');
        cellMeta[`${rIdx}_${tableColIdx}`] = { isFree: true };
      }
    });

    bodyRows.push(row);
  });

  // Cálculo preciso de anchos de columna
  const numW = 7.5;
  const areaW = 16;
  const teacherW = 39;
  const breakW = 7.5;
  const numBreaks = dayCols.filter((c) => c.type !== 'class').length;
  const numClasses = dayCols.filter((c) => c.type === 'class').length;
  const classW = (contentW - numW - areaW - teacherW - numBreaks * breakW) / Math.max(1, numClasses);

  const columnStyles = {
    0: { cellWidth: numW, fontStyle: 'bold', fillColor: [248, 250, 252], fontSize: 6.2 },
    1: { cellWidth: areaW, fontStyle: 'bold', fontSize: 6.2 },
    2: { cellWidth: teacherW, halign: 'left', fontStyle: 'bold', fontSize: 6.4 }
  };
  dayCols.forEach((col, cIdx) => {
    columnStyles[cIdx + 3] = { cellWidth: col.type === 'class' ? classW : breakW };
  });

  const footerReserve = config.includeSignatures ? 24 : 13;
  const availH = pageHeight - startY - footerReserve;
  const isDense = orderedTeachers.length * 7.8 > availH;

  doc.autoTable({
    startY,
    margin: { left: marginX, right: marginX },
    head: [headRow1, headRow2],
    body: bodyRows,
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: isDense ? 5.9 : 6.4,
      cellPadding: isDense ? 1.05 : 1.4,
      halign: 'center',
      valign: 'middle',
      lineColor: [203, 213, 225],
      lineWidth: 0.2,
      textColor: [15, 23, 42]
    },
    headStyles: {
      fillColor: [26, 54, 93],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 6.4,
      cellPadding: 1.15
    },
    columnStyles,
    didParseCell(data) {
      if (data.section !== 'body') return;
      const meta = cellMeta[`${data.row.index}_${data.column.index}`];
      if (!meta) return;
      if (meta.isBreak) {
        data.cell.styles.fillColor = [254, 243, 199];
      } else if (meta.isExit) {
        data.cell.styles.fillColor = [226, 232, 240];
      } else if (meta.isUnavailable) {
        data.cell.styles.fillColor = [254, 226, 226];
        data.cell.styles.textColor = [153, 27, 27];
        data.cell.styles.fontStyle = 'bold';
        data.cell.styles.fontSize = 5.4;
      } else if (meta.isFree) {
        data.cell.styles.fillColor = [248, 250, 252];
        data.cell.styles.textColor = [148, 163, 184];
        data.cell.styles.fontStyle = 'italic';
        data.cell.styles.fontSize = 5.5;
      } else if (meta.color) {
        if (config.includeColors) {
          data.cell.styles.fillColor = hexToRgbArray(meta.color, meta.isBadge ? 0.24 : 0.17);
        }
        data.cell.styles.fontStyle = 'bold';
      }
    },
    didDrawCell(data) {
      if (data.section === 'body' && data.column.index >= 1 && config.includeColors) {
        const meta = cellMeta[`${data.row.index}_${data.column.index}`];
        if (meta && meta.color) {
          const [r, g, b] = hexToRgbArray(meta.color, 1);
          doc.setFillColor(r, g, b);
          doc.rect(data.cell.x, data.cell.y, 1.35, data.cell.height, 'F');
        }
      }
    }
  });

  // Leyenda rápida de cursos y convenciones al pie de la planilla
  const legY = doc.lastAutoTable.finalY + 4.5;
  const maxLegY = pageHeight - (config.includeSignatures ? 19.5 : 8.5);
  if (legY <= maxLegY) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.4);
    doc.setTextColor(71, 85, 105);
    doc.text('CURSOS:', marginX, legY);

    let xPos = marginX + 14;
    state.courses.forEach((c) => {
      const lbl = `${c.short} B`;
      const w = doc.getTextWidth(lbl) + 6.5;
      if (xPos + w > pageWidth - marginX - 68) return;
      if (config.includeColors) {
        const [r, g, b] = hexToRgbArray(getPdfCourseColor(c.id), 1);
        doc.setFillColor(r, g, b);
        doc.roundedRect(xPos, legY - 2.4, 2.9, 2.9, 0.5, 0.5, 'F');
      }
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.3);
      doc.setTextColor(30, 41, 59);
      doc.text(lbl, xPos + 3.8, legY);
      xPos += w + 1.5;
    });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.2);
    doc.setTextColor(100, 116, 139);
    doc.text('Planif. = Hora no lectiva / disponible  ·  REC = Recreo  ·  ALM = Almuerzo', pageWidth - marginX, legY, {
      align: 'right'
    });
  }
}

/**
 * Función principal que construye el documento PDF vectorial y lo descarga o previsualiza
 */
async function generateInstitutionalPdf(mode = 'download') {
  if (!window.jspdf || !window.jspdf.jsPDF) {
    showToast('⚠️ La librería PDF aún se está cargando. Intenta de nuevo en un segundo.', 'warn');
    return;
  }

  const docType = document.getElementById('pdfDocTypeSelect')?.value || 'course_vertical_single';
  const format = document.getElementById('pdfPaperSizeSelect')?.value || 'a4';
  const orientation = document.getElementById('pdfOrientationSelect')?.value || 'landscape';
  const includeColors = document.getElementById('pdfIncludeColors')?.checked !== false;
  const includeSignatures = document.getElementById('pdfIncludeSignatures')?.checked !== false;
  const includeSummary = document.getElementById('pdfIncludeSummary')?.checked !== false;

  const config = {
    docType,
    format,
    orientation,
    includeColors,
    includeSignatures,
    includeSummary
  };

  const btnDownload = document.getElementById('btnExecutePdfDownload');
  const originalBtnText = btnDownload ? btnDownload.innerHTML : '';
  if (btnDownload) {
    btnDownload.disabled = true;
    btnDownload.innerHTML = '⏳ Generando PDF Oficial...';
  }

  try {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({
      orientation,
      unit: 'mm',
      format,
      compress: true
    });

    const logoDataUrl = await getInstitutionalLogoDataUrl();
    let fileName = `Horarios_Christian_College_${currentSchoolYear}.pdf`;
    let customLeftSig = null;
    const skipFooterSigPages = new Set();

    if (docType === 'teacher_ficha_single') {
      const teacherId =
        document.getElementById('pdfTargetTeacherSelect')?.value || ui.activeViewTeacherId || state.teachers[0]?.id;
      const teacher = state.teachers.find((t) => t.id === teacherId) || state.teachers[0];
      if (!teacher) throw new Error('No hay profesores disponibles para exportar.');
      renderTeacherFichaUtpInPdf(doc, teacher, logoDataUrl, config, skipFooterSigPages);
      const safeName = teacher.name.replace(/[^a-zA-Z0-9]/g, '_');
      fileName = `Ficha_Carga_y_Horario_${teacher.initials || ''}_${safeName}_${currentSchoolYear}.pdf`;
    } else if (docType === 'teacher_ficha_all') {
      if (!state.teachers || state.teachers.length === 0) throw new Error('No hay profesores registrados para exportar.');
      state.teachers.forEach((teacher, idx) => {
        if (idx > 0) doc.addPage(format, orientation);
        renderTeacherFichaUtpInPdf(doc, teacher, logoDataUrl, config, skipFooterSigPages);
      });
      fileName = `Carpeta_UTP_Cargas_y_Horarios_Docentes_${currentSchoolYear}.pdf`;
    } else if (docType === 'course_vertical_single') {
      const courseId =
        document.getElementById('pdfTargetCourseSelect')?.value || ui.activeCourseId || state.courses[0]?.id;
      const course = state.courses.find((c) => c.id === courseId) || state.courses[0];
      if (!course) throw new Error('No hay cursos disponibles para exportar.');
      renderCourseVerticalPageInPdf(doc, course, logoDataUrl, config);
      const safeName = course.name.replace(/[^a-zA-Z0-9]/g, '_');
      fileName = `Horario_Vertical_${safeName}_${currentSchoolYear}_Christian_College.pdf`;
    } else if (docType === 'course_vertical_all') {
      if (!state.courses || state.courses.length === 0) throw new Error('No hay cursos registrados para exportar.');
      state.courses.forEach((course, idx) => {
        if (idx > 0) doc.addPage(format, orientation);
        renderCourseVerticalPageInPdf(doc, course, logoDataUrl, config);
      });
      fileName = `Horarios_Cursos_Vertical_1_a_8_Basico_${currentSchoolYear}.pdf`;
    } else if (docType === 'teachers_daily_matrix') {
      if (!state.teachers || state.teachers.length === 0) throw new Error('No hay profesores registrados para exportar.');
      const dayVal = document.getElementById('pdfTargetDaySelect')?.value || '0';
      if (dayVal === 'ALL_DAYS') {
        DAYS.forEach((d, idx) => {
          if (idx > 0) doc.addPage(format, orientation);
          renderTeachersDailyMatrixPageInPdf(doc, d.index, logoDataUrl, config);
        });
        fileName = `Planilla_Diaria_Docentes_Lunes_a_Viernes_${currentSchoolYear}.pdf`;
      } else {
        const dayIndex = Number(dayVal);
        const dayObj = DAYS[dayIndex] || DAYS[0];
        renderTeachersDailyMatrixPageInPdf(doc, dayIndex, logoDataUrl, config);
        fileName = `Planilla_Diaria_Docentes_${dayObj.name}_${currentSchoolYear}.pdf`;
      }
    } else if (docType === 'course_single') {
      const courseId = document.getElementById('pdfTargetCourseSelect')?.value || ui.activeCourseId || state.courses[0]?.id;
      const course = state.courses.find((c) => c.id === courseId) || state.courses[0];
      if (!course) throw new Error('No hay cursos disponibles para exportar.');
      renderCourseSchedulePageInPdf(doc, course, logoDataUrl, config);
      const safeName = course.name.replace(/[^a-zA-Z0-9]/g, '_');
      fileName = `Horario_${safeName}_${currentSchoolYear}_Christian_College.pdf`;
    } else if (docType === 'course_all') {
      if (!state.courses || state.courses.length === 0) throw new Error('No hay cursos registrados para exportar.');
      state.courses.forEach((course, idx) => {
        if (idx > 0) doc.addPage(format, orientation);
        renderCourseSchedulePageInPdf(doc, course, logoDataUrl, config);
      });
      fileName = `Horarios_Todos_Los_Cursos_1_a_8_Basico_${currentSchoolYear}.pdf`;
    } else if (docType === 'teacher_single') {
      const teacherId = document.getElementById('pdfTargetTeacherSelect')?.value || ui.activeViewTeacherId || state.teachers[0]?.id;
      const teacher = state.teachers.find((t) => t.id === teacherId) || state.teachers[0];
      if (!teacher) throw new Error('No hay profesores disponibles para exportar.');
      renderTeacherSchedulePageInPdf(doc, teacher, logoDataUrl, config);
      customLeftSig = `Firma Docente: ${teacher.name}`;
      const safeName = teacher.name.replace(/[^a-zA-Z0-9]/g, '_');
      fileName = `Horario_Docente_${teacher.initials || ''}_${safeName}_${currentSchoolYear}.pdf`;
    } else if (docType === 'teacher_all') {
      if (!state.teachers || state.teachers.length === 0) throw new Error('No hay profesores registrados para exportar.');
      state.teachers.forEach((teacher, idx) => {
        if (idx > 0) doc.addPage(format, orientation);
        renderTeacherSchedulePageInPdf(doc, teacher, logoDataUrl, config);
      });
      customLeftSig = 'Firma Conformidad Docente';
      fileName = `Carpeta_Horarios_Docentes_Completa_${currentSchoolYear}.pdf`;
    } else if (docType === 'panorama_day') {
      if (!state.courses || state.courses.length === 0) throw new Error('No hay cursos registrados para exportar.');
      const dayVal = document.getElementById('pdfTargetDaySelect')?.value || '0';
      if (dayVal === 'ALL_DAYS') {
        DAYS.forEach((d, idx) => {
          if (idx > 0) doc.addPage(format, orientation);
          renderPanoramaDayPageInPdf(doc, d.index, logoDataUrl, config);
        });
        fileName = `Panorama_Diario_Lunes_a_Viernes_${currentSchoolYear}.pdf`;
      } else {
        const dayIndex = Number(dayVal);
        const dayObj = DAYS[dayIndex] || DAYS[0];
        renderPanoramaDayPageInPdf(doc, dayIndex, logoDataUrl, config);
        fileName = `Panorama_Dia_${dayObj.name}_${currentSchoolYear}.pdf`;
      }
    } else if (docType === 'panorama_week') {
      if (!state.courses || state.courses.length === 0) throw new Error('No hay cursos registrados para exportar.');
      if (!state.periods || !state.periods.some((p) => p.type !== 'break')) {
        throw new Error('No hay bloques de clases configurados para generar la sábana semanal.');
      }
      renderWeeklySabanaPageInPdf(doc, logoDataUrl, config);
      fileName = `Sabana_General_Horarios_${currentSchoolYear}_Christian_College.pdf`;
    } else if (docType === 'workload_65_35') {
      if (!state.teachers || state.teachers.length === 0) throw new Error('No hay profesores registrados para exportar.');
      renderWorkloadReportInPdf(doc, logoDataUrl, config);
      fileName = `Carga_Horaria_Docente_65_35_SEP_${currentSchoolYear}.pdf`;
    }

    // Numerar todas las páginas y estampar el pie de firmas institucional
    const totalPages = doc.internal.getNumberOfPages();
    for (let p = 1; p <= totalPages; p++) {
      doc.setPage(p);
      const drawSigHere = includeSignatures && !skipFooterSigPages.has(p);
      drawInstitutionalFooter(doc, p, totalPages, drawSigHere, customLeftSig);
    }

    if (mode === 'preview') {
      const blobUrl = doc.output('bloburl');
      const win = window.open(blobUrl, '_blank');
      if (!win) {
        showToast('⚠️ El navegador bloqueó la ventana emergente. Permite popups o usa "Descargar PDF".', 'warn');
      } else {
        showToast('👁️ Vista previa del PDF abierta en una nueva pestaña.', 'info');
      }
    } else {
      doc.save(fileName);
      closePdfExportModal();
      showToast(`📄 PDF exportado correctamente: ${fileName}`, 'success');
    }
  } catch (err) {
    console.error('Error al generar el PDF:', err);
    showToast(`Error al generar el PDF: ${err.message || err}`, 'error');
  } finally {
    if (btnDownload) {
      btnDownload.disabled = false;
      btnDownload.innerHTML = originalBtnText;
    }
  }
}

/**
 * Exportación directa de la ficha oficial UTP (2 págs.) de un profesor desde su modal individual
 */
async function exportSingleTeacherPdfDirect(teacherId) {
  openPdfExportModal();
  const docTypeSelect = document.getElementById('pdfDocTypeSelect');
  const teacherSelect = document.getElementById('pdfTargetTeacherSelect');
  if (docTypeSelect) docTypeSelect.value = 'teacher_ficha_single';
  if (teacherSelect && teacherId) teacherSelect.value = teacherId;
  updatePdfModalSubOptions();
  await generateInstitutionalPdf('download');
}
