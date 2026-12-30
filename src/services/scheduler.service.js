/* ==========================================================================
   MOTOR DE VALIDACIÓN DE TOPONES Y LÍMITES DE HORAS
   ========================================================================== */
function findTeacherConflict(teacherId, dayIndex, periodId, ignoreCourseId = null) {
  if (!teacherId) return null;
  const teacher = state.teachers.find((t) => t.id === teacherId);
  if (teacher && teacher.isMultiCourseWorkshop) {
    return null;
  }

  for (const key in state.assignments) {
    const a = state.assignments[key];
    if (
      (a.teacherId === teacherId || a.coTeacherId === teacherId) &&
      Number(a.dayIndex) === Number(dayIndex) &&
      a.periodId === periodId &&
      a.courseId !== ignoreCourseId
    ) {
      return a;
    }
  }
  return null;
}

function findTeacherAssignmentsAtSlot(teacherId, dayIndex, periodId) {
  const list = [];
  if (!teacherId) return list;
  for (const key in state.assignments) {
    const a = state.assignments[key];
    if (
      (a.teacherId === teacherId || a.coTeacherId === teacherId) &&
      Number(a.dayIndex) === Number(dayIndex) &&
      a.periodId === periodId
    ) {
      list.push(a);
    }
  }
  return list;
}

function isTeacherUnavailable(teacherId, dayIndex, periodId) {
  return Boolean(state.teacherUnavailable[unavailableKey(teacherId, dayIndex, periodId)]);
}

function getAssignedHoursForRequirement(reqId, ignoreSlotKey = null) {
  let count = 0;
  for (const key in state.assignments) {
    if (key === ignoreSlotKey) continue;
    if (state.assignments[key].reqId === reqId) {
      count++;
    }
  }
  return count;
}

function getAssignedCoTeacherHoursForRequirement(reqId, coTeacherId = null, ignoreSlotKey = null) {
  let count = 0;
  for (const key in state.assignments) {
    if (key === ignoreSlotKey) continue;
    const a = state.assignments[key];
    if (a.reqId === reqId && a.coTeacherId && (!coTeacherId || a.coTeacherId === coTeacherId)) {
      count++;
    }
  }
  return count;
}

function getAssignedHoursForRequirementAndTeacher(reqId, teacherId, ignoreSlotKey = null) {
  let count = 0;
  for (const key in state.assignments) {
    if (key === ignoreSlotKey) continue;
    const a = state.assignments[key];
    if (a.reqId === reqId && (a.teacherId === teacherId || a.coTeacherId === teacherId)) {
      count++;
    }
  }
  return count;
}

function getDistinctAssignedTeachersForRequirement(reqId, ignoreSlotKey = null) {
  const set = new Set();
  for (const key in state.assignments) {
    if (key === ignoreSlotKey) continue;
    const a = state.assignments[key];
    if (a.reqId === reqId && a.teacherId) {
      set.add(a.teacherId);
    }
  }
  return [...set];
}

function getAssignedHoursForTeacher(teacherId, ignoreSlotKey = null) {
  let count = 0;
  for (const key in state.assignments) {
    if (key === ignoreSlotKey) continue;
    const a = state.assignments[key];
    if (a.teacherId === teacherId || a.coTeacherId === teacherId) {
      count++;
    }
  }
  return count;
}

function getTeacherClassHoursLimit() {
  return typeof MAX_TEACHER_CLASS_HOURS === 'number' ? MAX_TEACHER_CLASS_HOURS : 38;
}

function wouldExceedTeacherClassHoursLimit(teacherId, ignoreSlotKey = null, additionalBlocks = 1) {
  const limit = getTeacherClassHoursLimit();
  const teacher = state.teachers.find((t) => t.id === teacherId);
  if (!teacher || teacher.isMultiCourseWorkshop) {
    return { exceeded: false, current: 0, projected: 0, limit, teacher: teacher || null };
  }
  const current = getAssignedHoursForTeacher(teacherId, ignoreSlotKey);
  const projected = current + Math.max(0, Number(additionalBlocks || 0));
  return {
    exceeded: projected > limit,
    current,
    projected,
    limit,
    teacher
  };
}

function notifyTeacherHoursLimitProgress(teacher, assignedHours) {
  if (!teacher || teacher.isMultiCourseWorkshop) return;
  const limit = getTeacherClassHoursLimit();
  const warnThreshold = typeof TEACHER_HOURS_WARNING_THRESHOLD === 'number' ? TEACHER_HOURS_WARNING_THRESHOLD : 35;

  if (assignedHours >= limit) {
    showToast(
      `🛑 Límite máximo alcanzado: ${teacher.name} (${teacher.initials}) llegó a ${assignedHours}/${limit} horas de clases. No se podrán agregar más bloques.`,
      'warn'
    );
  } else if (assignedHours >= warnThreshold) {
    const remaining = limit - assignedHours;
    showToast(
      `⚠️ Cerca del límite: ${teacher.name} (${teacher.initials}) lleva ${assignedHours}/${limit} horas de clases (le ${
        remaining === 1 ? 'queda 1 bloque disponible' : `quedan ${remaining} bloques disponibles`
      }).`,
      'warn'
    );
  }
}

function getCoTeachingHoursForTeacher(teacherId, ignoreSlotKey = null) {
  let count = 0;
  for (const key in state.assignments) {
    if (key === ignoreSlotKey) continue;
    if (state.assignments[key].coTeacherId === teacherId) {
      count++;
    }
  }
  return count;
}

/**
 * Obtiene el desglose real de cursos y asignaturas de un profesor combinando
 * lo asignado directamente en el calendario (titular o apoyo SEP en sala) y el Plan de Estudio.
 */
function getTeacherCourseSubjectBreakdown(teacherId) {
  const map = new Map();

  // 1. Incluir asignaturas donde el profesor figura como titular o co-docente en el Plan de Estudio
  state.requirements.forEach((r) => {
    if (r.teacherId !== teacherId && r.coTeacherId !== teacherId) return;
    const course = state.courses.find((c) => c.id === r.courseId);
    const key = `${r.courseId}__${r.id}`;
    map.set(key, {
      courseId: r.courseId,
      courseName: course ? course.name : r.courseId,
      courseShort: course ? course.short || course.name : r.courseId,
      reqId: r.id,
      subject: r.subject,
      shortCode: r.shortCode || r.subject.slice(0, 4).toUpperCase(),
      assignedHours: 0,
      coursePlanHours: Number(r.hoursPerWeek || 0),
      isDualTeacher: false,
      isCoTeacherSep: r.coTeacherId === teacherId && r.teacherId !== teacherId,
      roleLabel: r.coTeacherId === teacherId ? 'Co-docencia' : 'Titular'
    });
  });

  // 2. Contar todos los bloques reales asignados al profesor en el calendario (titular o co-docente)
  for (const slot in state.assignments) {
    const a = state.assignments[slot];
    if (a.teacherId !== teacherId && a.coTeacherId !== teacherId) continue;
    const req = a.reqId ? state.requirements.find((r) => r.id === a.reqId) : null;
    const course = state.courses.find((c) => c.id === a.courseId);
    const key = `${a.courseId}__${a.reqId || a.subject}`;
    if (!map.has(key)) {
      map.set(key, {
        courseId: a.courseId,
        courseName: course ? course.name : a.courseId,
        courseShort: course ? course.short || course.name : a.courseId,
        reqId: a.reqId || '',
        subject: req ? req.subject : a.subject,
        shortCode: (req ? req.shortCode : a.shortCode) || String(a.subject || '').slice(0, 4).toUpperCase(),
        assignedHours: 0,
        coursePlanHours: req ? Number(req.hoursPerWeek || 0) : 0,
        isDualTeacher: false,
        isCoTeacherSep: a.coTeacherId === teacherId && a.teacherId !== teacherId,
        roleLabel: a.coTeacherId === teacherId ? 'Co-docencia' : ''
      });
    }
    map.get(key).assignedHours += 1;
  }

  const courseOrder = new Map(state.courses.map((c, idx) => [c.id, idx]));
  return [...map.values()].sort((a, b) => {
    const cDiff = (courseOrder.get(a.courseId) ?? 999) - (courseOrder.get(b.courseId) ?? 999);
    if (cDiff !== 0) return cDiff;
    return String(a.subject).localeCompare(String(b.subject));
  });
}

function getPlannedHoursForTeacher(teacherId) {
  let total = 0;
  const countedReqs = new Set();

  state.requirements.forEach((r) => {
    const distinctAssigned = getDistinctAssignedTeachersForRequirement(r.id);
    const isDual = Boolean(r.secondTeacherId && r.secondTeacherId !== r.teacherId) || distinctAssigned.length > 1;

    if (r.coTeacherId === teacherId && r.teacherId !== teacherId && r.secondTeacherId !== teacherId) {
      countedReqs.add(r.id);
      const reqHrs = Number(r.hoursPerWeek || 0);
      const coHrs = Number(r.coTeacherHours || 0);
      total += coHrs > 0 ? Math.min(reqHrs, coHrs) : reqHrs;
      return;
    }

    if (isDual) {
      if (r.teacherId === teacherId || r.secondTeacherId === teacherId || distinctAssigned.includes(teacherId)) {
        countedReqs.add(r.id);
        const myAssigned = getAssignedHoursForRequirementAndTeacher(r.id, teacherId);
        const totalAssigned = getAssignedHoursForRequirement(r.id);
        const remaining = Math.max(0, Number(r.hoursPerWeek || 0) - totalAssigned);
        if (r.teacherId === teacherId && r.secondTeacherId) {
          total += myAssigned + Math.ceil(remaining / 2);
        } else if (r.secondTeacherId === teacherId) {
          total += myAssigned + Math.floor(remaining / 2);
        } else {
          total += myAssigned;
        }
      }
    } else if (r.teacherId === teacherId) {
      countedReqs.add(r.id);
      total += Number(r.hoursPerWeek || 0);
    }
  });

  // Sumar bloques asignados directamente en calendario en ramos donde no figuraba como titular o co-docente
  for (const slot in state.assignments) {
    const a = state.assignments[slot];
    if ((a.teacherId === teacherId || a.coTeacherId === teacherId) && (!a.reqId || !countedReqs.has(a.reqId))) {
      total += 1;
    }
  }

  return total;
}

/**
 * Detecta sobrecargas matemáticas respecto al máximo semanal de bloques de la jornada (ej. 38 bloques).
 */
function getCargaOverloadWarnings() {
  const maxWeeklySlots = getTotalWeeklyClassSlots(state.periods);
  const courseOverloads = [];
  const teacherOverloads = [];

  state.courses.forEach((c) => {
    const reqs = state.requirements.filter((r) => r.courseId === c.id);
    const planned = reqs.reduce((acc, r) => acc + Number(r.hoursPerWeek || 0), 0);
    let assigned = 0;
    for (const k in state.assignments) {
      if (state.assignments[k].courseId === c.id) assigned++;
    }
    if (planned > maxWeeklySlots || assigned > maxWeeklySlots) {
      courseOverloads.push({
        course: c,
        planned,
        assigned,
        maxWeeklySlots,
        excess: Math.max(planned, assigned) - maxWeeklySlots
      });
    }
  });

  state.teachers.forEach((t) => {
    if (t.isMultiCourseWorkshop) return;
    const planned = getPlannedHoursForTeacher(t.id);
    const assigned = getAssignedHoursForTeacher(t.id);
    if (planned > maxWeeklySlots || assigned > maxWeeklySlots) {
      teacherOverloads.push({
        teacher: t,
        planned,
        assigned,
        maxWeeklySlots,
        excess: Math.max(planned, assigned) - maxWeeklySlots
      });
    }
  });

  return {
    maxWeeklySlots,
    courseOverloads,
    teacherOverloads,
    hasWarnings: courseOverloads.length > 0 || teacherOverloads.length > 0
  };
}

function scanAllConflicts() {
  const conflicts = [];
  const seen = {};
  for (const key in state.assignments) {
    const a = state.assignments[key];
    const participants = [...new Set([a.teacherId, a.coTeacherId].filter(Boolean))];
    participants.forEach((tid) => {
      const teacher = state.teachers.find((t) => t.id === tid);
      if (teacher && teacher.isMultiCourseWorkshop) return;
      const k = `${tid}__${a.dayIndex}__${a.periodId}`;
      if (seen[k]) {
        conflicts.push({ first: seen[k], second: a, teacherId: tid });
      } else {
        seen[k] = a;
      }
    });
  }
  return conflicts;
}

/**
 * Calcula las "ventanas" (bloques libres intermedios entre la primera y última clase de un día) para un docente.
 */
function calculateTeacherGaps(teacherId) {
  const classPeriods = state.periods.filter((p) => p.type !== 'break');
  const gapSlotKeys = new Set();
  const gapsByDay = {};
  let totalGaps = 0;

  DAYS.forEach((day) => {
    const activePeriods = classPeriods.filter((p) => !isPeriodDisabledOnDay(p, day.index));
    const busyIndices = [];
    activePeriods.forEach((p, idx) => {
      const slots = findTeacherAssignmentsAtSlot(teacherId, day.index, p.id);
      if (slots.length > 0) busyIndices.push(idx);
    });

    let dayGaps = 0;
    if (busyIndices.length >= 2) {
      const firstIdx = busyIndices[0];
      const lastIdx = busyIndices[busyIndices.length - 1];
      for (let i = firstIdx + 1; i < lastIdx; i++) {
        if (!busyIndices.includes(i)) {
          dayGaps++;
          totalGaps++;
          gapSlotKeys.add(`${day.index}__${activePeriods[i].id}`);
        }
      }
    }
    gapsByDay[day.index] = dayGaps;
  });

  return { totalGaps, gapsByDay, gapSlotKeys };
}

/**
 * Detecta alertas pedagógicas no bloqueantes en un curso (ej. 3 o más bloques seguidos de la misma asignatura en un día).
 */
function findCourseConsecutiveWarnings(courseId) {
  const classPeriods = state.periods.filter((p) => p.type !== 'break');
  const warnings = [];

  DAYS.forEach((day) => {
    const activePeriods = classPeriods.filter((p) => !isPeriodDisabledOnDay(p, day.index));
    let streakReqId = null;
    let streakSubject = '';
    let streakCount = 0;

    const flushStreak = () => {
      if (streakCount >= 3 && streakReqId) {
        warnings.push({
          dayIndex: day.index,
          dayName: day.name,
          subject: streakSubject,
          count: streakCount
        });
      }
    };

    activePeriods.forEach((p) => {
      const a = state.assignments[slotKey(courseId, day.index, p.id)];
      if (a && a.reqId === streakReqId) {
        streakCount++;
      } else {
        flushStreak();
        if (a) {
          streakReqId = a.reqId;
          streakSubject = a.subject;
          streakCount = 1;
        } else {
          streakReqId = null;
          streakSubject = '';
          streakCount = 0;
        }
      }
    });
    flushStreak();
  });

  return warnings;
}

/**
 * Busca todos los docentes libres y disponibles en un día y bloque específico (para reemplazos rápidos).
 */
function findAvailableTeachersAtSlot(dayIndex, periodId) {
  const period = state.periods.find((p) => p.id === periodId);
  if (!period || isPeriodDisabledOnDay(period, dayIndex)) {
    return { free: [], busy: [], unavailable: [] };
  }

  const free = [];
  const busy = [];
  const unavailable = [];

  state.teachers.forEach((t) => {
    if (t.isMultiCourseWorkshop) return;
    const assignedCount = getAssignedHoursForTeacher(t.id);
    const plannedCount = getPlannedHoursForTeacher(t.id);
    const slots = findTeacherAssignmentsAtSlot(t.id, dayIndex, periodId);
    if (slots.length > 0) {
      const courseNames = slots
        .map((s) => state.courses.find((c) => c.id === s.courseId)?.short || '')
        .filter(Boolean)
        .join(', ');
      busy.push({ teacher: t, assignedCount, plannedCount, detail: `${slots[0].subject} (${courseNames})` });
    } else if (isTeacherUnavailable(t.id, dayIndex, periodId)) {
      unavailable.push({ teacher: t, assignedCount, plannedCount });
    } else {
      free.push({ teacher: t, assignedCount, plannedCount });
    }
  });

  free.sort((a, b) => a.assignedCount - b.assignedCount || a.teacher.name.localeCompare(b.teacher.name));
  return { free, busy, unavailable };
}

/* --------------------------------------------------------------------------
   LICENCIAS MÉDICAS Y REEMPLAZOS TEMPORALES POR X DÍAS
   -------------------------------------------------------------------------- */
function formatLocalDateYMD(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseLocalDateYMD(dateStr) {
  const parts = String(dateStr || '').trim().split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return null;
  const dt = new Date(parts[0], parts[1] - 1, parts[2]);
  if (Number.isNaN(dt.getTime())) return null;
  return dt;
}

function getTodayLocalDateStr() {
  return formatLocalDateYMD(new Date());
}

function getDefaultLeaveStartDateStr() {
  const d = new Date();
  const dow = d.getDay(); // 0=Dom, 6=Sáb
  if (dow === 6) d.setDate(d.getDate() + 2);
  else if (dow === 0) d.setDate(d.getDate() + 1);
  return formatLocalDateYMD(d);
}

function formatShortDateEs(dateStr) {
  const dt = parseLocalDateYMD(dateStr);
  if (!dt) return String(dateStr || '');
  const dd = String(dt.getDate()).padStart(2, '0');
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  return `${dd}/${mm}`;
}

/**
 * Calcula las fechas escolares exactas (Lun–Vie) para una licencia de X días desde `startDateStr`.
 * - dayMode === 'business': X días hábiles escolares (salta sábados y domingos).
 * - dayMode === 'calendar': X días corridos (formato habitual de licencia médica), extrayendo los días hábiles dentro del rango.
 */
function computeLeaveDates(startDateStr, rawDaysCount = 3, dayMode = 'business') {
  const startDt = parseLocalDateYMD(startDateStr) || parseLocalDateYMD(getDefaultLeaveStartDateStr());
  const daysCount = Math.max(1, Math.min(30, parseInt(rawDaysCount, 10) || 1));
  const mode = dayMode === 'calendar' ? 'calendar' : 'business';
  const schoolDays = [];
  const cursor = new Date(startDt.getFullYear(), startDt.getMonth(), startDt.getDate());
  let endDt = new Date(cursor.getTime());

  if (mode === 'business') {
    let guard = 0;
    while (schoolDays.length < daysCount && guard < 90) {
      const jsDay = cursor.getDay(); // 1=Lun .. 5=Vie
      if (jsDay >= 1 && jsDay <= 5) {
        const dayIndex = jsDay - 1;
        const dStr = formatLocalDateYMD(cursor);
        const dayName = DAYS[dayIndex]?.name || '';
        const dayShort = DAYS[dayIndex]?.short || '';
        schoolDays.push({
          dateStr: dStr,
          dayIndex,
          dayName,
          dayShort,
          shortDate: formatShortDateEs(dStr),
          fullLabel: `${dayName} ${formatShortDateEs(dStr)}`
        });
        endDt = new Date(cursor.getTime());
      }
      cursor.setDate(cursor.getDate() + 1);
      guard++;
    }
  } else {
    for (let i = 0; i < daysCount; i++) {
      const jsDay = cursor.getDay();
      if (jsDay >= 1 && jsDay <= 5) {
        const dayIndex = jsDay - 1;
        const dStr = formatLocalDateYMD(cursor);
        const dayName = DAYS[dayIndex]?.name || '';
        const dayShort = DAYS[dayIndex]?.short || '';
        schoolDays.push({
          dateStr: dStr,
          dayIndex,
          dayName,
          dayShort,
          shortDate: formatShortDateEs(dStr),
          fullLabel: `${dayName} ${formatShortDateEs(dStr)}`
        });
      }
      endDt = new Date(cursor.getTime());
      cursor.setDate(cursor.getDate() + 1);
    }
  }

  return {
    startDate: formatLocalDateYMD(startDt),
    endDate: formatLocalDateYMD(endDt),
    daysCount,
    dayMode: mode,
    schoolDays
  };
}

function getAllLeavesSorted() {
  if (!Array.isArray(state.leaves)) state.leaves = [];
  return [...state.leaves].sort((a, b) => String(a.startDate || '').localeCompare(String(b.startDate || '')));
}

function getActiveOrUpcomingLeaves(referenceDateStr = getTodayLocalDateStr()) {
  return getAllLeavesSorted().filter((lv) => lv && lv.endDate && lv.endDate >= referenceDateStr);
}

function isTeacherOnLeaveOnDate(teacherId, dateStr, ignoreLeaveId = null) {
  if (!teacherId || !dateStr || !Array.isArray(state.leaves)) return false;
  return state.leaves.some(
    (lv) =>
      lv &&
      lv.id !== ignoreLeaveId &&
      lv.teacherId === teacherId &&
      lv.startDate <= dateStr &&
      lv.endDate >= dateStr
  );
}

function isTeacherCoveringAnotherLeaveAtDate(teacherId, dateStr, periodId, ignoreLeaveId = null) {
  if (!teacherId || !dateStr || !periodId || !Array.isArray(state.leaves)) return false;
  for (const lv of state.leaves) {
    if (!lv || lv.id === ignoreLeaveId) continue;
    if (lv.startDate > dateStr || lv.endDate < dateStr) continue;
    const subs = lv.blockSubstitutes || {};
    for (const bKey in subs) {
      if (!bKey.startsWith(`${dateStr}__${periodId}__`)) continue;
      const entry = subs[bKey];
      if (entry && entry.type === 'teacher' && entry.teacherId === teacherId) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Busca si existe una licencia activa o programada que cubra a `teacherId` en el día/bloque/curso indicado
 * para reflejar el reemplazo temporal visualmente en los horarios sin alterar el horario base anual.
 */
function getActiveLeaveCoverageForSlot(teacherId, dayIndex, periodId, courseId, referenceDateStr = getTodayLocalDateStr()) {
  if (!teacherId || !Array.isArray(state.leaves) || state.leaves.length === 0) return null;
  const activeLeaves = getActiveOrUpcomingLeaves(referenceDateStr).filter((lv) => lv.teacherId === teacherId);
  if (activeLeaves.length === 0) return null;

  // Priorizar licencia activa hoy, luego la más próxima programada
  activeLeaves.sort((a, b) => {
    const aNow = a.startDate <= referenceDateStr && a.endDate >= referenceDateStr ? 0 : 1;
    const bNow = b.startDate <= referenceDateStr && b.endDate >= referenceDateStr ? 0 : 1;
    return aNow - bNow || String(a.startDate).localeCompare(String(b.startDate));
  });

  for (const lv of activeLeaves) {
    const computed = computeLeaveDates(lv.startDate, lv.daysCount, lv.dayMode);
    const matchingDays = computed.schoolDays.filter((sd) => sd.dayIndex === Number(dayIndex));
    if (matchingDays.length === 0) continue;

    // Elegir la primera fecha coincidente >= hoy (o la última si ya pasó dentro de la semana de la licencia)
    const targetDay = matchingDays.find((sd) => sd.dateStr >= referenceDateStr) || matchingDays[0];
    const bKey = `${targetDay.dateStr}__${periodId}__${courseId}`;
    const subEntry = (lv.blockSubstitutes && lv.blockSubstitutes[bKey]) || lv.globalSubstitute || null;
    const isNow = lv.startDate <= referenceDateStr && lv.endDate >= referenceDateStr;

    return {
      leave: lv,
      dateStr: targetDay.dateStr,
      shortDate: targetDay.shortDate,
      isNow,
      substitute: subEntry
    };
  }
  return null;
}

/**
 * Detecta si una sala/espacio compartido ya está ocupado por otro curso en el mismo día y bloque.
 */
function findRoomConflict(room, dayIndex, periodId, ignoreCourseId = null) {
  const cleanRoom = String(room || '').trim().toLowerCase();
  if (!cleanRoom) return null;

  for (const key in state.assignments) {
    const a = state.assignments[key];
    if (
      a.room &&
      String(a.room).trim().toLowerCase() === cleanRoom &&
      Number(a.dayIndex) === Number(dayIndex) &&
      a.periodId === periodId &&
      a.courseId !== ignoreCourseId
    ) {
      return a;
    }
  }
  return null;
}

/**
 * Intercambia (hace enroque) o mueve un bloque ya asignado hacia otro bloque del mismo curso.
 */
function swapOrMoveSlotsInCourse(courseId, fromDay, fromPeriodId, toDay, toPeriodId) {
  if (!state.courses.some((c) => c.id === courseId)) return false;
  if (Number(fromDay) < 0 || Number(fromDay) >= DAYS.length || Number(toDay) < 0 || Number(toDay) >= DAYS.length) {
    return false;
  }
  if (Number(fromDay) === Number(toDay) && fromPeriodId === toPeriodId) return false;

  const targetPeriod = state.periods.find((p) => p.id === toPeriodId);
  if (!targetPeriod || targetPeriod.type === 'break' || isPeriodDisabledOnDay(targetPeriod, toDay)) {
    showToast('No se puede mover a un bloque inhabilitado o recreo.', 'warn');
    return false;
  }

  const fromKey = slotKey(courseId, fromDay, fromPeriodId);
  const toKey = slotKey(courseId, toDay, toPeriodId);
  const fromAssign = state.assignments[fromKey];
  const toAssign = state.assignments[toKey];

  if (!fromAssign) return false;

  // Validar si teacherA (y su coTeacher si existe) pueden ir a (toDay, toPeriodId)
  const aParticipants = [fromAssign.teacherId, fromAssign.coTeacherId].filter(Boolean);
  for (const pTid of aParticipants) {
    const pT = state.teachers.find((t) => t.id === pTid);
    if (isTeacherUnavailable(pTid, toDay, toPeriodId)) {
      showToast(`🚫 ${pT ? pT.name : 'El docente'} no está disponible en el bloque de destino.`, 'error');
      return false;
    }
    const conflictA = findTeacherConflict(pTid, toDay, toPeriodId, courseId);
    if (conflictA) {
      const otherCourse = state.courses.find((c) => c.id === conflictA.courseId);
      showToast(
        `⚠️ No se puede mover: ${pT ? pT.name : ''} (${pT ? pT.initials : ''}) ya está en ${
          otherCourse ? otherCourse.name : 'otro curso'
        } en esa hora.`,
        'error'
      );
      return false;
    }
  }

  // Si la celda destino tiene una clase (Enroque / Swap), validar que teacherB (y su coTeacher) puedan ir a (fromDay, fromPeriodId)
  if (toAssign) {
    const bParticipants = [toAssign.teacherId, toAssign.coTeacherId].filter(Boolean);
    for (const pTid of bParticipants) {
      const pT = state.teachers.find((t) => t.id === pTid);
      if (isTeacherUnavailable(pTid, fromDay, fromPeriodId)) {
        showToast(`🚫 No se puede intercambiar: ${pT ? pT.name : ''} no está disponible en el bloque original.`, 'error');
        return false;
      }
      const conflictB = findTeacherConflict(pTid, fromDay, fromPeriodId, courseId);
      if (conflictB) {
        const otherCourse = state.courses.find((c) => c.id === conflictB.courseId);
        showToast(
          `⚠️ No se puede intercambiar: ${pT ? pT.name : ''} (${pT ? pT.initials : ''}) ya está en ${
            otherCourse ? otherCourse.name : 'otro curso'
          } en el bloque original.`,
          'error'
        );
        return false;
      }
    }
  }

  pushUndoSnapshot();

  // Realizar el movimiento o intercambio
  state.assignments[toKey] = {
    ...fromAssign,
    dayIndex: Number(toDay),
    periodId: toPeriodId
  };

  if (toAssign) {
    state.assignments[fromKey] = {
      ...toAssign,
      dayIndex: Number(fromDay),
      periodId: fromPeriodId
    };
    showToast('🔄 Bloques intercambiados correctamente (sin topones).', 'success', { undoable: true });
  } else {
    delete state.assignments[fromKey];
    showToast('➡️ Bloque movido correctamente.', 'info', { undoable: true });
  }

  saveState();
  return true;
}

/**
 * Devuelve el tramo contiguo de 90 min ([pA, pB], sin recreo intermedio) al que pertenece `periodId` en `dayIndex`.
 */
function getContiguousPairForPeriod(periodId, dayIndex) {
  if (!periodId || !Array.isArray(state.periods)) return null;
  const pairs = [];
  let i = 0;
  while (i < state.periods.length) {
    const p = state.periods[i];
    if (!p || p.type === 'break') {
      i++;
      continue;
    }
    const next = state.periods[i + 1];
    if (next && next.type !== 'break') {
      pairs.push([p, next]);
      i += 2;
    } else {
      i++;
    }
  }
  for (const [pA, pB] of pairs) {
    if (pA.id === periodId || pB.id === periodId) {
      if (isPeriodDisabledOnDay(pA, dayIndex) || isPeriodDisabledOnDay(pB, dayIndex)) {
        return null;
      }
      return [pA.id, pB.id];
    }
  }
  return null;
}

/**
 * Intercambia o mueve atómicamente un bloque doble de 90 minutos ([fA, fB] ↔ [tA, tB])
 * dentro de un curso, validando conflictos y disponibilidad para todos los docentes y co-docentes.
 */
function swapOrMovePairInCourse(courseId, fromDay, fromPairIds, toDay, toPairIds) {
  if (!state.courses.some((c) => c.id === courseId)) return false;
  if (!Array.isArray(fromPairIds) || fromPairIds.length !== 2 || !Array.isArray(toPairIds) || toPairIds.length !== 2) {
    return false;
  }
  const fDay = Number(fromDay);
  const tDay = Number(toDay);
  if (fDay < 0 || fDay >= DAYS.length || tDay < 0 || tDay >= DAYS.length) return false;
  if (fDay === tDay && fromPairIds[0] === toPairIds[0] && fromPairIds[1] === toPairIds[1]) return false;

  for (const pid of toPairIds) {
    const p = state.periods.find((x) => x.id === pid);
    if (!p || p.type === 'break' || isPeriodDisabledOnDay(p, tDay)) {
      showToast('No se puede mover un bloque de 90 min a un tramo inhabilitado o recreo.', 'warn');
      return false;
    }
  }

  const fromKeys = [slotKey(courseId, fDay, fromPairIds[0]), slotKey(courseId, fDay, fromPairIds[1])];
  const toKeys = [slotKey(courseId, tDay, toPairIds[0]), slotKey(courseId, tDay, toPairIds[1])];
  const srcAssigns = [state.assignments[fromKeys[0]] || null, state.assignments[fromKeys[1]] || null];
  const dstAssigns = [state.assignments[toKeys[0]] || null, state.assignments[toKeys[1]] || null];

  if (!srcAssigns[0] && !srcAssigns[1]) return false;

  // Validar origen -> destino (ambos bloques de 45 min)
  for (let idx = 0; idx < 2; idx++) {
    const a = srcAssigns[idx];
    if (!a) continue;
    const dstPid = toPairIds[idx];
    const participants = [a.teacherId, a.coTeacherId].filter(Boolean);
    for (const pTid of participants) {
      const pT = state.teachers.find((t) => t.id === pTid);
      if (pT && pT.isMultiCourseWorkshop) continue;
      if (isTeacherUnavailable(pTid, tDay, dstPid)) {
        showToast(`🚫 ${pT ? pT.name : 'El docente'} no está disponible en el tramo de destino.`, 'error');
        return false;
      }
      const conflict = findTeacherConflict(pTid, tDay, dstPid, courseId);
      if (conflict) {
        const otherC = state.courses.find((c) => c.id === conflict.courseId);
        showToast(
          `⚠️ No se puede cambiar los 90 min: ${pT ? pT.name : ''} (${pT ? pT.initials : ''}) ya está en ${
            otherC ? otherC.name : 'otro curso'
          } en ese tramo.`,
          'error'
        );
        return false;
      }
    }
  }

  // Validar destino -> origen (enroque de ambos bloques de 45 min)
  for (let idx = 0; idx < 2; idx++) {
    const b = dstAssigns[idx];
    if (!b) continue;
    const srcPid = fromPairIds[idx];
    const participants = [b.teacherId, b.coTeacherId].filter(Boolean);
    for (const pTid of participants) {
      const pT = state.teachers.find((t) => t.id === pTid);
      if (pT && pT.isMultiCourseWorkshop) continue;
      if (isTeacherUnavailable(pTid, fDay, srcPid)) {
        showToast(`🚫 No se puede intercambiar los 90 min: ${pT ? pT.name : ''} no está disponible en el tramo original.`, 'error');
        return false;
      }
      const conflict = findTeacherConflict(pTid, fDay, srcPid, courseId);
      if (conflict) {
        const otherC = state.courses.find((c) => c.id === conflict.courseId);
        showToast(
          `⚠️ No se puede intercambiar los 90 min: ${pT ? pT.name : ''} (${pT ? pT.initials : ''}) ya está en ${
            otherC ? otherC.name : 'otro curso'
          } en el tramo original.`,
          'error'
        );
        return false;
      }
    }
  }

  pushUndoSnapshot();

  for (let idx = 0; idx < 2; idx++) {
    if (srcAssigns[idx]) {
      state.assignments[toKeys[idx]] = {
        ...srcAssigns[idx],
        dayIndex: tDay,
        periodId: toPairIds[idx]
      };
    } else {
      delete state.assignments[toKeys[idx]];
    }

    if (dstAssigns[idx]) {
      state.assignments[fromKeys[idx]] = {
        ...dstAssigns[idx],
        dayIndex: fDay,
        periodId: fromPairIds[idx]
      };
    } else {
      delete state.assignments[fromKeys[idx]];
    }
  }

  const hadDst = Boolean(dstAssigns[0] || dstAssigns[1]);
  showToast(
    hadDst
      ? '🔄 Bloque doble (90 min) intercambiado correctamente (sin topones).'
      : '➡️ Bloque doble (90 min) movido correctamente.',
    hadDst ? 'success' : 'info',
    { undoable: true }
  );

  saveState();
  return true;
}

function assignRequirementToSlot(
  courseId,
  dayIndex,
  periodId,
  reqId,
  silent = false,
  overrideTeacherId = null,
  overrideCoTeacherId = undefined,
  teacherSwitchMode = null,
  skipSave = false
) {
  const course = state.courses.find((c) => c.id === courseId);
  if (!course) {
    if (!silent) showToast('El curso seleccionado no existe.', 'error');
    return false;
  }
  if (!Number.isInteger(Number(dayIndex)) || Number(dayIndex) < 0 || Number(dayIndex) >= DAYS.length) {
    if (!silent) showToast('Día de la semana no válido.', 'error');
    return false;
  }

  const period = state.periods.find((p) => p.id === periodId);
  if (!period || period.type === 'break') {
    if (!silent) showToast('No se pueden asignar clases en un bloque de recreo o almuerzo.', 'warn');
    return false;
  }

  if (isPeriodDisabledOnDay(period, dayIndex)) {
    if (!silent) showToast('El día Viernes la jornada de cursos es de 6 bloques (08:15 a 14:00).', 'warn');
    return false;
  }

  const req = state.requirements.find((r) => r.id === reqId && r.courseId === courseId);
  if (!req) {
    if (!silent) showToast('La asignatura seleccionada no corresponde a este curso.', 'error');
    return false;
  }

  const chosenTeacherId = String(overrideTeacherId || req.teacherId || '').trim();
  const teacher = state.teachers.find((t) => t.id === chosenTeacherId);
  if (!teacher) {
    if (!silent) showToast('El profesor seleccionado no existe.', 'error');
    return false;
  }

  const rawCoId = overrideCoTeacherId !== undefined ? String(overrideCoTeacherId || '').trim() : String(req.coTeacherId || '').trim();
  const coTeacher = rawCoId && rawCoId !== teacher.id ? state.teachers.find((t) => t.id === rawCoId) || null : null;

  const targetKey = slotKey(courseId, dayIndex, periodId);
  const existingInSlot = state.assignments[targetKey];

  if (
    existingInSlot &&
    existingInSlot.reqId === req.id &&
    existingInSlot.teacherId === teacher.id &&
    (existingInSlot.coTeacherId || null) === (coTeacher ? coTeacher.id : null)
  ) {
    return true;
  }

  if (isTeacherUnavailable(teacher.id, dayIndex, periodId)) {
    if (!silent) {
      const dayName = DAYS[dayIndex]?.name || '';
      showToast(
        `🚫 Bloque no disponible: ${teacher.name} (${teacher.initials}) tiene bloqueado el ${dayName} en ${period.label}.`,
        'error'
      );
    }
    return false;
  }

  const conflict = findTeacherConflict(teacher.id, dayIndex, periodId, courseId);
  if (conflict) {
    if (!silent) {
      const otherCourse = state.courses.find((c) => c.id === conflict.courseId);
      const dayName = DAYS[dayIndex]?.name || '';
      showToast(
        `⚠️ TOPÓN DE HORARIO: ${teacher.name} (${teacher.initials}) ya hace clases en ${otherCourse ? otherCourse.name : 'otro curso'} (${conflict.subject}) el ${dayName} en ${period.label}.`,
        'error'
      );
    }
    return false;
  }

  const teacherLimitCheck = wouldExceedTeacherClassHoursLimit(teacher.id, targetKey, 1);
  if (teacherLimitCheck.exceeded) {
    if (!silent) {
      showToast(
        `🚫 Límite máximo de ${teacherLimitCheck.limit} horas alcanzado: ${teacher.name} (${teacher.initials}) ya tiene ${teacherLimitCheck.current}/${teacherLimitCheck.limit} horas de clases. No se pueden agregar más bloques.`,
        'error'
      );
    }
    return false;
  }

  if (coTeacher) {
    if (isTeacherUnavailable(coTeacher.id, dayIndex, periodId)) {
      if (!silent) {
        const dayName = DAYS[dayIndex]?.name || '';
        showToast(
          `🚫 Apoyo SEP no disponible: ${coTeacher.name} (${coTeacher.initials}) tiene bloqueado el ${dayName} en ${period.label}.`,
          'error'
        );
      }
      return false;
    }
    const coConflict = findTeacherConflict(coTeacher.id, dayIndex, periodId, courseId);
    if (coConflict) {
      if (!silent) {
        const otherCourse = state.courses.find((c) => c.id === coConflict.courseId);
        const dayName = DAYS[dayIndex]?.name || '';
        showToast(
          `⚠️ TOPÓN DE CO-DOCENCIA SEP: ${coTeacher.name} (${coTeacher.initials}) ya está en ${
            otherCourse ? otherCourse.name : 'otro curso'
          } (${coConflict.subject}) el ${dayName} en ${period.label}.`,
          'error'
        );
      }
      return false;
    }
    const coLimitCheck = wouldExceedTeacherClassHoursLimit(coTeacher.id, targetKey, 1);
    if (coLimitCheck.exceeded) {
      if (!silent) {
        showToast(
          `🚫 Límite máximo de ${coLimitCheck.limit} horas (Co-docente): ${coTeacher.name} (${coTeacher.initials}) ya tiene ${coLimitCheck.current}/${coLimitCheck.limit} horas de clases. No se pueden agregar más bloques.`,
          'error'
        );
      }
      return false;
    }
  }

  // Control de profesor titular del ramo (la co-docencia va en el mismo bloque mediante coTeacherId)
  const distinctInCalendar = getDistinctAssignedTeachersForRequirement(req.id, targetKey);
  let resolvedSwitchMode = teacherSwitchMode;

  if (teacher.id !== req.teacherId) {
    const otherDistinct = distinctInCalendar.filter((tid) => tid !== teacher.id);
    if (otherDistinct.length > 0 && !silent && !resolvedSwitchMode) {
      const currentT = state.teachers.find((x) => x.id === otherDistinct[0]);
      const isCoTeach34 = canCourseSubjectHaveCoTeacher34(course, req.subject, req.shortCode);
      let otherBlocksCount = 0;
      for (const k in state.assignments) {
        if (k === targetKey) continue;
        if (state.assignments[k].reqId === req.id && state.assignments[k].teacherId !== teacher.id) {
          otherBlocksCount++;
        }
      }

      if (typeof Swal !== 'undefined' && typeof Swal.fire === 'function') {
        const curBadge = currentT
          ? `<span class="cc-swal-teacher-pill"><span class="cc-swal-initials" style="background:${currentT.color}">${escapeHtml(
              currentT.initials
            )}</span><strong>${escapeHtml(currentT.name)}</strong></span>`
          : '<strong>otro docente</strong>';
        const newBadge = `<span class="cc-swal-teacher-pill"><span class="cc-swal-initials" style="background:${teacher.color}">${escapeHtml(
          teacher.initials
        )}</span><strong>${escapeHtml(teacher.name)}</strong></span>`;
        const coTeachCallout = isCoTeach34
          ? `<div class="cc-swal-callout-sep">🤝 <strong>Tip Co-docencia (3º y 4º):</strong> Si deseas que ambos estén juntos en la misma sala, presiona <em>Cancelar</em> y elige a ${escapeHtml(
              teacher.name
            )} en <strong>Co-docente / Apoyo SEP</strong>.</div>`
          : '';

        Swal.fire({
          title: 'Docente distinto en la asignatura',
          html: `
            <div class="cc-swal-switch-card">
              <div class="cc-swal-course-row">
                <span class="cc-swal-chip-course">🏫 ${escapeHtml(course.name)}</span>
                <span class="cc-swal-chip-subj">${escapeHtml(req.shortCode || '')} · ${escapeHtml(req.subject)}</span>
              </div>
              <p class="cc-swal-switch-desc">
                Actualmente esta asignatura ya tiene <strong>${otherBlocksCount} bloque(s)</strong> asignados con ${curBadge} como titular.
              </p>
              <div class="cc-swal-compare-box">
                <div class="cc-swal-compare-col">
                  <small>Titular actual</small>
                  ${curBadge}
                </div>
                <span class="cc-swal-compare-arrow">➔</span>
                <div class="cc-swal-compare-col">
                  <small>Docente seleccionado</small>
                  ${newBadge}
                </div>
              </div>
              <p class="cc-swal-switch-question">¿Cómo deseas aplicar a <strong>${escapeHtml(teacher.name)}</strong>?</p>
              ${coTeachCallout}
            </div>
          `,
          icon: 'question',
          showDenyButton: true,
          showCancelButton: true,
          confirmButtonText: `🔄 Cambiar todo el ramo a ${teacher.initials}`,
          denyButtonText: `📌 Solo este bloque con ${teacher.initials}`,
          cancelButtonText: 'Cancelar',
          reverseButtons: false,
          buttonsStyling: false,
          customClass: {
            popup: 'cc-swal-popup cc-swal-popup-wide',
            title: 'cc-swal-title',
            htmlContainer: 'cc-swal-html',
            actions: 'cc-swal-actions cc-swal-actions-triple',
            confirmButton: 'cc-swal-btn cc-swal-btn-primary',
            denyButton: 'cc-swal-btn cc-swal-btn-secondary',
            cancelButton: 'cc-swal-btn cc-swal-btn-cancel'
          }
        }).then((res) => {
          if (!res || (!res.isConfirmed && !res.isDenied)) return;
          const mode = res.isConfirmed ? 'MIGRATE_ALL' : 'THIS_SLOT_ONLY';
          const ok = assignRequirementToSlot(
            courseId,
            dayIndex,
            periodId,
            req.id,
            false,
            teacher.id,
            overrideCoTeacherId,
            mode
          );
          if (ok) {
            if (typeof closeQuickAssignModal === 'function') closeQuickAssignModal();
            if (typeof closeTeacherSlotAssignModal === 'function') closeTeacherSlotAssignModal();
            if (typeof renderAll === 'function') renderAll();
            if (mode === 'MIGRATE_ALL') {
              if (req.teacherId === teacher.id) {
                showToast(
                  `🔄 Titular de ${req.subject} en ${course.short || course.name} actualizado a ${teacher.name}.`,
                  'success'
                );
              } else {
                showToast(
                  `⚠️ Solo se asignó este bloque a ${teacher.name} (${teacher.initials}): no se pudo migrar todo el ramo porque otro bloque tiene topón/no disponibilidad o supera el límite de horas.`,
                  'warn'
                );
              }
            } else {
              showToast(
                `📌 Bloque asignado a ${teacher.name} (manteniendo los demás bloques de ${currentT ? currentT.initials : 'titular'}).`,
                'success'
              );
            }
          }
        });
        return false;
      }

      const hintCoTeach = isCoTeach34
        ? `\n\n💡 Nota: Si deseas agregar a ${teacher.name} en CO-DOCENCIA junto a ${
            currentT ? currentT.name : 'el titular'
          } (en el mismo bloque), cancélalo y selecciónalo en "Co-docente en sala".`
        : '';
      const proceedSwitch = confirm(
        `En ${course.name}, "${req.subject}" tiene bloques con ${currentT ? currentT.name : 'otro docente'} como titular.\n` +
          `¿Deseas cambiar el profesor titular del ramo a ${teacher.name}?${hintCoTeach}`
      );
      if (!proceedSwitch) return false;
      resolvedSwitchMode = 'MIGRATE_ALL';
    }
  }

  if (!silent) pushUndoSnapshot();

  if (teacher.id !== req.teacherId && resolvedSwitchMode !== 'THIS_SLOT_ONLY') {
    let canMigrateAll = true;
    let extraMigratedSlots = 0;
    for (const k in state.assignments) {
      if (k === targetKey) continue;
      const a = state.assignments[k];
      if (a.reqId === req.id && a.teacherId !== teacher.id) {
        if (a.coTeacherId !== teacher.id) extraMigratedSlots++;
        if (findTeacherConflict(teacher.id, a.dayIndex, a.periodId, courseId) || isTeacherUnavailable(teacher.id, a.dayIndex, a.periodId)) {
          canMigrateAll = false;
        }
      }
    }
    if (canMigrateAll && extraMigratedSlots > 0) {
      const migrateLimitCheck = wouldExceedTeacherClassHoursLimit(teacher.id, targetKey, 1 + extraMigratedSlots);
      if (migrateLimitCheck.exceeded) {
        canMigrateAll = false;
        if (!silent) {
          showToast(
            `⚠️ Solo se asignó este bloque a ${teacher.name} (${teacher.initials}): migrar todo el ramo superaría el máximo de ${migrateLimitCheck.limit} horas (${migrateLimitCheck.projected}/${migrateLimitCheck.limit}h).`,
            'warn'
          );
        }
      }
    }
    if (canMigrateAll) {
      req.teacherId = teacher.id;
      for (const k in state.assignments) {
        if (k === targetKey) continue;
        if (state.assignments[k].reqId === req.id) {
          state.assignments[k].teacherId = teacher.id;
          if (state.assignments[k].coTeacherId === teacher.id) {
            state.assignments[k].coTeacherId = null;
          }
        }
      }
    }
  }

  if (coTeacher && !req.coTeacherId) {
    req.coTeacherId = coTeacher.id;
    req.hasConfiguredCoTeacher = true;
  }

  state.assignments[targetKey] = {
    courseId,
    dayIndex: Number(dayIndex),
    periodId,
    reqId: req.id,
    teacherId: teacher.id,
    coTeacherId: coTeacher ? coTeacher.id : null,
    subject: req.subject,
    shortCode: req.shortCode || req.subject.slice(0, 4).toUpperCase(),
    room: (req.room || '').trim()
  };

  if (!skipSave) {
    syncRequirementsFromAssignments(courseId);
  }

  if (!silent && req.room) {
    const roomClash = findRoomConflict(req.room, dayIndex, periodId, courseId);
    if (roomClash) {
      const otherCourse = state.courses.find((c) => c.id === roomClash.courseId);
      showToast(
        `📍 Aviso de espacio: "${req.room}" también está asignado a ${otherCourse ? otherCourse.name : 'otro curso'} en este bloque.`,
        'warn'
      );
    }
  }

  if (!silent) {
    const teacherWasInSlot =
      existingInSlot && (existingInSlot.teacherId === teacher.id || existingInSlot.coTeacherId === teacher.id);
    if (!teacherWasInSlot) {
      notifyTeacherHoursLimitProgress(teacher, getAssignedHoursForTeacher(teacher.id));
    }
    if (coTeacher) {
      const coWasInSlot =
        existingInSlot && (existingInSlot.teacherId === coTeacher.id || existingInSlot.coTeacherId === coTeacher.id);
      if (!coWasInSlot) {
        notifyTeacherHoursLimitProgress(coTeacher, getAssignedHoursForTeacher(coTeacher.id));
      }
    }
  }

  if (!skipSave) {
    saveState();
  }
  return true;
}

/**
 * Resuelve nombre oficial y sigla de una asignatura a partir del catálogo o texto personalizado.
 */
function resolveSubjectMeta(codeOrSubject, customShortCode = '') {
  const raw = String(codeOrSubject || '').trim();
  if (!raw) return null;
  const catalogList = typeof SUBJECTS_CATALOG !== 'undefined' ? SUBJECTS_CATALOG : [];
  const byCode = catalogList.find(
    (item) => normalizeTextForMatch(item.shortCode) === normalizeTextForMatch(raw)
  );
  if (byCode) return { subject: byCode.subject, shortCode: byCode.shortCode };

  const bySubj = catalogList.find(
    (item) => normalizeTextForMatch(item.subject) === normalizeTextForMatch(raw)
  );
  if (bySubj) return { subject: bySubj.subject, shortCode: bySubj.shortCode };

  const cleanSubj = raw.toUpperCase();
  const cleanCode = String(customShortCode || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9ÑÁÉÍÓÚ._-]/g, '')
    .slice(0, 6);
  const words = cleanSubj.replace(/[^A-Z0-9ÑÁÉÍÓÚ\s]/g, '').trim().split(/\s+/);
  return {
    subject: cleanSubj,
    shortCode: cleanCode || (words[0] || 'RAMO').slice(0, 4)
  };
}

/**
 * Sincroniza automáticamente el Plan de Estudio (`state.requirements`) a partir de los bloques
 * realmente colocados en el calendario (`state.assignments`), de modo que el Horario arme el Plan.
 */
function syncRequirementsFromAssignments(targetCourseId = null) {
  const grouped = new Map();

  for (const key in state.assignments) {
    const a = state.assignments[key];
    if (!a || !a.courseId) continue;
    if (targetCourseId && a.courseId !== targetCourseId) continue;

    const normSubj = normalizeTextForMatch(a.subject || a.shortCode || '');
    if (!normSubj) continue;
    const gKey = `${a.courseId}__${normSubj}`;
    if (!grouped.has(gKey)) {
      grouped.set(gKey, {
        courseId: a.courseId,
        subject: a.subject,
        shortCode: a.shortCode,
        slots: []
      });
    }
    grouped.get(gKey).slots.push(a);
  }

  // Actualizar o crear asignaturas en state.requirements según lo asignado en el calendario
  grouped.forEach((group) => {
    const { courseId, slots } = group;
    const assignedCount = slots.length;
    const teacherIds = [...new Set(slots.map((s) => s.teacherId).filter(Boolean))];
    const coTeacherIds = [...new Set(slots.map((s) => s.coTeacherId).filter(Boolean))];
    const normGroupSubj = normalizeTextForMatch(group.subject);

    let req = state.requirements.find(
      (r) =>
        r.courseId === courseId &&
        (slots.some((s) => s.reqId && s.reqId === r.id) || normalizeTextForMatch(r.subject) === normGroupSubj)
    );

    if (!req) {
      const meta = resolveSubjectMeta(group.subject, group.shortCode) || {
        subject: group.subject,
        shortCode: group.shortCode || 'RAMO'
      };
      req = {
        id: `req_${courseId}_${meta.shortCode}_${uid('r').slice(-4)}`,
        courseId,
        subject: meta.subject,
        shortCode: meta.shortCode,
        teacherId: teacherIds[0] || '',
        secondTeacherId: teacherIds[1] || null,
        coTeacherId: coTeacherIds[0] || null,
        hoursPerWeek: assignedCount,
        room: slots[0]?.room || '',
        isManualPlan: false
      };
      state.requirements.push(req);
    } else {
      if (!req.teacherId || !teacherIds.includes(req.teacherId)) {
        if (teacherIds[0]) req.teacherId = teacherIds[0];
      }
      req.coTeacherId =
        coTeacherIds[0] ||
        (req.isManualPlan || req.hasConfiguredCoTeacher || Number(req.coTeacherHours || 0) > 0
          ? req.coTeacherId || null
          : null);
      req.secondTeacherId = null;
      if (req.isManualPlan) {
        req.hoursPerWeek = Math.max(Number(req.hoursPerWeek || 0), assignedCount);
      } else {
        req.hoursPerWeek = assignedCount;
      }
    }

    slots.forEach((s) => {
      s.reqId = req.id;
      s.subject = req.subject;
      s.shortCode = req.shortCode;
    });
  });

  // Limpiar asignaturas no manuales cuyos bloques en el calendario quedaron en 0
  state.requirements = state.requirements.filter((r) => {
    if (targetCourseId && r.courseId !== targetCourseId) return true;
    const count = getAssignedHoursForRequirement(r.id);
    if (count > 0) return true;
    return Boolean(r.isManualPlan);
  });
}

/**
 * Permite colocar directamente un Profesor + Asignatura en una celda del calendario,
 * armando o actualizando automáticamente el Plan de Estudio del curso.
 */
function assignDirectCourseSubjectTeacher(
  courseId,
  dayIndex,
  periodId,
  reqIdOrSubject,
  teacherId,
  customShortCode = '',
  coTeacherId = undefined,
  teacherSwitchMode = null
) {
  const course = state.courses.find((c) => c.id === courseId);
  if (!course) {
    showToast('Selecciona un curso válido.', 'error');
    return false;
  }
  const teacher = state.teachers.find((t) => t.id === teacherId);
  if (!teacher) {
    showToast('Selecciona un profesor válido.', 'error');
    return false;
  }

  let req = state.requirements.find((r) => r.id === reqIdOrSubject && r.courseId === courseId);
  if (!req) {
    const meta = resolveSubjectMeta(reqIdOrSubject, customShortCode);
    if (!meta) {
      showToast('Indica la asignatura para este bloque.', 'warn');
      return false;
    }
    req = state.requirements.find(
      (r) =>
        r.courseId === courseId &&
        (normalizeTextForMatch(r.subject) === normalizeTextForMatch(meta.subject) ||
          normalizeTextForMatch(r.shortCode) === normalizeTextForMatch(meta.shortCode))
    );
    if (!req) {
      const prevUndoLen = undoStack.length;
      const prevRedo = redoStack.slice();
      pushUndoSnapshot();
      req = {
        id: `req_${courseId}_${meta.shortCode}_${uid('r').slice(-4)}`,
        courseId,
        subject: meta.subject,
        shortCode: meta.shortCode,
        teacherId: teacher.id,
        secondTeacherId: null,
        coTeacherId: coTeacherId || null,
        hoursPerWeek: 1,
        room: '',
        isManualPlan: false
      };
      state.requirements.push(req);
      // Mostrar cualquier error real (topón, no disponible, límite 38h) antes de revertir el requerimiento temporal
      const okNew = assignRequirementToSlot(courseId, dayIndex, periodId, req.id, true, teacher.id, coTeacherId);
      if (!okNew) {
        assignRequirementToSlot(courseId, dayIndex, periodId, req.id, false, teacher.id, coTeacherId);
        if (undoStack.length >= prevUndoLen) {
          const snap = undoStack.pop();
          if (snap) state = JSON.parse(snap);
        }
        redoStack = prevRedo;
        updateUndoButton();
        return false;
      }
      notifyTeacherHoursLimitProgress(teacher, getAssignedHoursForTeacher(teacher.id));
      if (coTeacherId) {
        const coT = state.teachers.find((t) => t.id === coTeacherId);
        if (coT) notifyTeacherHoursLimitProgress(coT, getAssignedHoursForTeacher(coT.id));
      }
      return true;
    }
  }

  return assignRequirementToSlot(courseId, dayIndex, periodId, req.id, false, teacher.id, coTeacherId, teacherSwitchMode);
}

/**
 * Configura o quita rápidamente el Co-docente (en el mismo bloque) de una asignatura del curso
 * (especialmente Lenguaje y Matemática en 3º y 4º Básico, o apoyo SEP en Educación Física).
 */
function setRequirementCoTeacherQuick(reqId, coTeacherId, applyToAllExistingSlots = true) {
  const req = state.requirements.find((r) => r.id === reqId);
  if (!req) return { ok: false, applied: 0, skipped: 0 };

  const cleanCo = String(coTeacherId || '').trim();
  if (cleanCo && cleanCo === req.teacherId) {
    showToast('El co-docente debe ser distinto al profesor titular del ramo.', 'warn');
    return { ok: false, applied: 0, skipped: 0 };
  }
  if (cleanCo && !state.teachers.some((t) => t.id === cleanCo)) {
    showToast('Selecciona un co-docente válido.', 'warn');
    return { ok: false, applied: 0, skipped: 0 };
  }

  pushUndoSnapshot();
  const prevCo = req.coTeacherId || '';
  req.coTeacherId = cleanCo || null;
  req.hasConfiguredCoTeacher = Boolean(cleanCo);

  let applied = 0;
  let skipped = 0;

  for (const k in state.assignments) {
    const a = state.assignments[k];
    if (a.reqId !== req.id) continue;

    if (!cleanCo) {
      if (a.coTeacherId) {
        a.coTeacherId = null;
        applied++;
      }
    } else if (applyToAllExistingSlots || a.coTeacherId === prevCo) {
      if (a.teacherId === cleanCo) {
        if (a.coTeacherId === prevCo || a.coTeacherId === cleanCo) a.coTeacherId = null;
        skipped++;
        continue;
      }
      const alreadyAssignedHere = a.coTeacherId === cleanCo;
      const exceedsLimit = !alreadyAssignedHere && wouldExceedTeacherClassHoursLimit(cleanCo, null, 1).exceeded;
      if (
        !exceedsLimit &&
        !findTeacherConflict(cleanCo, a.dayIndex, a.periodId, req.courseId) &&
        !isTeacherUnavailable(cleanCo, a.dayIndex, a.periodId)
      ) {
        a.coTeacherId = cleanCo;
        applied++;
      } else {
        if (a.coTeacherId === prevCo) a.coTeacherId = null;
        skipped++;
      }
    }
  }

  saveState();
  return { ok: true, applied, skipped };
}

function removeSlotAssignment(courseId, dayIndex, periodId) {
  const key = slotKey(courseId, dayIndex, periodId);
  if (state.assignments[key]) {
    pushUndoSnapshot();
    delete state.assignments[key];
    syncRequirementsFromAssignments(courseId);
    saveState();
    return true;
  }
  return false;
}

/* ==========================================================================
   AUTOCOMPLETADO INTELIGENTE DE HORARIOS (SIN TOPONES)
   ========================================================================== */
function autoScheduleForCourse(courseId, notify = true) {
  if (notify) pushUndoSnapshot();

  const classPeriods = state.periods.filter((p) => p.type !== 'break');
  const courseReqs = state.requirements.filter((r) => r.courseId === courseId);

  if (courseReqs.length === 0) {
    if (notify) showToast('Este curso no tiene asignaturas configuradas.', 'warn');
    return { added: 0, pending: 0 };
  }

  const isTeacherSharedAcrossCourses = (tid) => {
    if (!tid) return false;
    const t = state.teachers.find((x) => x.id === tid);
    if (!t || t.isMultiCourseWorkshop) return false;
    const coursesSet = new Set();
    state.requirements.forEach((r) => {
      if (r.teacherId === tid || r.secondTeacherId === tid || r.coTeacherId === tid) {
        coursesSet.add(r.courseId);
      }
    });
    return coursesSet.size > 1;
  };

  let addedCount = 0;
  const sortedReqs = [...courseReqs].sort((a, b) => {
    const aFixed = a.fixedDayIndex !== undefined && a.fixedDayIndex !== null && a.fixedDayIndex !== '' ? 1 : 0;
    const bFixed = b.fixedDayIndex !== undefined && b.fixedDayIndex !== null && b.fixedDayIndex !== '' ? 1 : 0;
    if (bFixed !== aFixed) return bFixed - aFixed;

    const aShared = isTeacherSharedAcrossCourses(a.teacherId) || isTeacherSharedAcrossCourses(a.coTeacherId) ? 1 : 0;
    const bShared = isTeacherSharedAcrossCourses(b.teacherId) || isTeacherSharedAcrossCourses(b.coTeacherId) ? 1 : 0;
    if (bShared !== aShared) return bShared - aShared;

    const aLoad = getPlannedHoursForTeacher(a.teacherId);
    const bLoad = getPlannedHoursForTeacher(b.teacherId);
    if (bLoad !== aLoad) return bLoad - aLoad;

    return Number(b.hoursPerWeek || 0) - Number(a.hoursPerWeek || 0);
  });

  for (const req of sortedReqs) {
    let assigned = getAssignedHoursForRequirement(req.id);
    let needed = req.hoursPerWeek - assigned;
    const candidateTeacherIds = getRequirementTeacherIds(req);
    const hasFixedDay = req.fixedDayIndex !== undefined && req.fixedDayIndex !== null && req.fixedDayIndex !== '';
    const fixedDayNum = hasFixedDay ? Number(req.fixedDayIndex) : null;
    const coTeacherId = req.coTeacherId ? String(req.coTeacherId).trim() : '';

    while (needed > 0) {
      let bestSlot = null;
      let bestScore = Infinity;

      for (const candTeacherId of candidateTeacherIds) {
        const teacher = state.teachers.find((t) => t.id === candTeacherId);
        if (!teacher) continue;
        const candAssignedInReq = getAssignedHoursForRequirementAndTeacher(req.id, candTeacherId);
        // Si hay 2 profesores en el ramo, equilibrar bloques entre ambos
        const balancePenalty = candidateTeacherIds.length > 1 ? candAssignedInReq * 35 : 0;

        for (const day of DAYS) {
          if (hasFixedDay && day.index !== fixedDayNum) continue;

          let sameSubjectOnDay = 0;
          let totalClassesOnDay = 0;

          classPeriods.forEach((p) => {
            const existing = state.assignments[slotKey(courseId, day.index, p.id)];
            if (existing) {
              totalClassesOnDay++;
              if (existing.reqId === req.id) sameSubjectOnDay++;
            }
          });

          for (let pIdx = 0; pIdx < classPeriods.length; pIdx++) {
            const period = classPeriods[pIdx];
            if (isPeriodDisabledOnDay(period, day.index)) continue;

            const key = slotKey(courseId, day.index, period.id);
            if (state.assignments[key]) continue;

            if (isTeacherUnavailable(candTeacherId, day.index, period.id)) continue;
            if (findTeacherConflict(candTeacherId, day.index, period.id, courseId)) continue;

            if (coTeacherId && coTeacherId !== candTeacherId) {
              if (isTeacherUnavailable(coTeacherId, day.index, period.id)) continue;
              if (findTeacherConflict(coTeacherId, day.index, period.id, courseId)) continue;
            }

            let adjacentBonus = 0;
            const partnerPeriod = classPeriods[pIdx ^ 1];
            const prevPeriod = classPeriods[pIdx - 1];
            const nextPeriod = classPeriods[pIdx + 1];
            if (partnerPeriod) {
              const partnerAssign = state.assignments[slotKey(courseId, day.index, partnerPeriod.id)];
              if (
                partnerAssign &&
                partnerAssign.reqId === req.id &&
                partnerAssign.teacherId === candTeacherId &&
                (sameSubjectOnDay === 1 || hasFixedDay)
              ) {
                adjacentBonus = -125;
              }
            }
            const codeUpper = String(req.shortCode || '').toUpperCase();
            const timeOfDayBias =
              codeUpper === 'LENG' || codeUpper === 'MAT'
                ? pIdx < 4
                  ? -22
                  : 22
                : codeUpper === 'TEC' || codeUpper === 'ORI'
                ? pIdx >= 4
                  ? -22
                  : 25
                : 0;

            const preferredPeriodBonus =
              Array.isArray(req.preferredPeriodIds) && req.preferredPeriodIds.includes(period.id) ? -160 : 0;

            // Optimización anti-ventanas docentes: priorizar bloques contiguos del profesor en el mismo día
            let teacherGapScore = 0;
            if (!teacher.isMultiCourseWorkshop) {
              const hasPrevTeacher = prevPeriod && findTeacherAssignmentsAtSlot(candTeacherId, day.index, prevPeriod.id).length > 0;
              const hasNextTeacher = nextPeriod && findTeacherAssignmentsAtSlot(candTeacherId, day.index, nextPeriod.id).length > 0;
              const teacherHasAnyToday = classPeriods.some(
                (cp) => !isPeriodDisabledOnDay(cp, day.index) && findTeacherAssignmentsAtSlot(candTeacherId, day.index, cp.id).length > 0
              );
              if (hasPrevTeacher || hasNextTeacher) {
                teacherGapScore = -30;
              } else if (teacherHasAnyToday) {
                teacherGapScore = 25;
              }
            }

            // Penalizar si la sala compartida ya está ocupada en este bloque
            const roomPenalty = req.room && findRoomConflict(req.room, day.index, period.id, courseId) ? 120 : 0;

            const maxSameDay = hasFixedDay ? Math.max(2, Number(req.hoursPerWeek || 2)) : 2;
            const score =
              (sameSubjectOnDay >= maxSameDay ? 500 : 0) +
              (hasFixedDay ? 0 : sameSubjectOnDay * 80) +
              totalClassesOnDay * 3 +
              pIdx +
              adjacentBonus +
              timeOfDayBias +
              preferredPeriodBonus +
              teacherGapScore +
              roomPenalty +
              balancePenalty;
            if (score < bestScore) {
              bestScore = score;
              bestSlot = { dayIndex: day.index, periodId: period.id, teacherId: candTeacherId };
            }
          }
        }
      }

      if (bestSlot) {
        const ok = assignRequirementToSlot(
          courseId,
          bestSlot.dayIndex,
          bestSlot.periodId,
          req.id,
          true,
          bestSlot.teacherId,
          req.coTeacherId || null,
          null,
          true
        );
        if (ok) {
          addedCount++;
          needed--;
        } else {
          break;
        }
      } else {
        break;
      }
    }
  }

  if (addedCount > 0) {
    syncRequirementsFromAssignments(courseId);
    saveState();
  }

  const totalRequired = courseReqs.reduce((acc, r) => acc + Number(r.hoursPerWeek), 0);
  const totalAssigned = courseReqs.reduce((acc, r) => acc + getAssignedHoursForRequirement(r.id), 0);
  const pending = Math.max(0, totalRequired - totalAssigned);

  if (notify) {
    if (pending === 0) {
      showToast(`✅ Horario completado (${addedCount} bloques nuevos asignados, 0 topones).`, 'success');
    } else {
      showToast(
        `ℹ️ Se asignaron ${addedCount} bloques sin topones. Quedan ${pending} bloques por asignar.`,
        'warn'
      );
    }
  }

  renderAll();
  return { added: addedCount, pending };
}

function autoScheduleAllCourses(notify = true) {
  if (notify) pushUndoSnapshot();
  const classPeriods = state.periods.filter((p) => p.type !== 'break');
  let totalAdded = 0;

  // Fase 0: Si el tablero está vacío y la grilla tiene los 8 bloques estándar (19 tramos de 90 min entre recreos),
  // armar directamente por tramos dobles de 90 min (sin cortar ramos en recreos, con Lenguaje/Matemática en la mañana)
  if (Object.keys(state.assignments).length === 0 && classPeriods.length === 8 && state.requirements.length > 0) {
    const teacherById0 = new Map(state.teachers.map((t) => [t.id, t]));
    const maxLimit0 = getTeacherClassHoursLimit();
    const windows0 = [];
    for (const day of DAYS) {
      const maxT = day.index === 4 ? 3 : 4;
      for (let t = 0; t < maxT; t++) {
        const pA = classPeriods[t * 2];
        const pB = classPeriods[t * 2 + 1];
        if (!isPeriodDisabledOnDay(pA, day.index) && !isPeriodDisabledOnDay(pB, day.index)) {
          windows0.push({ day: day.index, t, pA: pA.id, pB: pB.id });
        }
      }
    }

    const schedHours0 = new Map();
    state.requirements.forEach((r) => schedHours0.set(r.id, Number(r.hoursPerWeek || 0)));

    const fixedSlot0 = new Set();
    state.requirements
      .filter((r) => r.fixedDayIndex !== undefined && r.fixedDayIndex !== null && r.fixedDayIndex !== '' && Array.isArray(r.preferredPeriodIds))
      .forEach((r) => {
        r.preferredPeriodIds.forEach((pid) => fixedSlot0.add(`${r.courseId}__${Number(r.fixedDayIndex)}__${pid}`));
      });

    const getCoHours0 = (r, totalHrs) => {
      if (!r.coTeacherId || r.coTeacherId === r.teacherId) return 0;
      const coHrs = Number(r.coTeacherHours || 0);
      return coHrs > 0 ? Math.min(totalHrs, coHrs) : totalHrs;
    };

    const coursesOfT0 = {};
    const rawPlannedByT0 = {};
    state.requirements.forEach((r) => {
      const reqHrs = Number(r.hoursPerWeek || 0);
      const entries = [];
      if (r.teacherId) entries.push([r.teacherId, reqHrs]);
      const coHrs = getCoHours0(r, reqHrs);
      if (r.coTeacherId && r.coTeacherId !== r.teacherId && coHrs > 0) {
        entries.push([r.coTeacherId, coHrs]);
      }
      entries.forEach(([tid, hrs]) => {
        if (teacherById0.get(tid)?.isMultiCourseWorkshop) return;
        if (!coursesOfT0[tid]) coursesOfT0[tid] = new Set();
        coursesOfT0[tid].add(r.courseId);
        rawPlannedByT0[tid] = (rawPlannedByT0[tid] || 0) + hrs;
      });
    });

    const maxReachable0 = {};
    Object.keys(coursesOfT0).forEach((tid) => {
      const tc = Array.from(coursesOfT0[tid]);
      let reach = 0;
      for (const w of windows0) {
        if (!isTeacherUnavailable(tid, w.day, w.pA) && tc.some((cid) => !fixedSlot0.has(`${cid}__${w.day}__${w.pA}`))) reach++;
        if (!isTeacherUnavailable(tid, w.day, w.pB) && tc.some((cid) => !fixedSlot0.has(`${cid}__${w.day}__${w.pB}`))) reach++;
      }
      maxReachable0[tid] = Math.min(maxLimit0, reach);
    });

    if ((rawPlannedByT0.t_ff || 0) > (maxReachable0.t_ff ?? maxLimit0)) {
      const ffCut = { req_c5_HIST: 2, req_c6_HIST: 2, req_c7_HIST: 2, req_c8_HIST: 1 };
      Object.keys(ffCut).forEach((rid) => {
        if (schedHours0.has(rid)) schedHours0.set(rid, Math.max(0, schedHours0.get(rid) - ffCut[rid]));
      });
    }
    if ((rawPlannedByT0.t_mp || 0) > (maxReachable0.t_mp ?? maxLimit0)) {
      const mpCut = { req_c5_CN: 2, req_c6_CN: 2, req_c7_CN: 1, req_c8_CN: 2 };
      Object.keys(mpCut).forEach((rid) => {
        if (schedHours0.has(rid)) schedHours0.set(rid, Math.max(0, schedHours0.get(rid) - mpCut[rid]));
      });
    }

    const canDecomposeAll = state.courses.every((c) => {
      const sum = state.requirements
        .filter((r) => r.courseId === c.id && r.teacherId && teacherById0.has(r.teacherId))
        .reduce((acc, r) => acc + (schedHours0.get(r.id) ?? Number(r.hoursPerWeek || 0)), 0);
      return sum > 0 && sum <= 38 && sum % 2 === 0;
    });

    const plannedByT0 = {};
    state.requirements.forEach((r) => {
      const eff = schedHours0.get(r.id) ?? Number(r.hoursPerWeek || 0);
      if (r.teacherId && !teacherById0.get(r.teacherId)?.isMultiCourseWorkshop) {
        plannedByT0[r.teacherId] = (plannedByT0[r.teacherId] || 0) + eff;
      }
      const coHrs = getCoHours0(r, eff);
      if (
        r.coTeacherId &&
        r.coTeacherId !== r.teacherId &&
        coHrs > 0 &&
        !teacherById0.get(r.coTeacherId)?.isMultiCourseWorkshop
      ) {
        plannedByT0[r.coTeacherId] = (plannedByT0[r.coTeacherId] || 0) + coHrs;
      }
    });
    const withinTeacherCap0 = Object.entries(plannedByT0).every(([tid, h]) => h <= (maxReachable0[tid] ?? maxLimit0));

    if (canDecomposeAll && withinTeacherCap0) {
      const courseBlocks0 = {};
      for (const c of state.courses) {
        const creqs = state.requirements.filter((r) => r.courseId === c.id && r.teacherId && teacherById0.has(r.teacherId));
        const blocks = [];
        const singles = [];
        for (const r of creqs) {
          const hrs = schedHours0.get(r.id) ?? Number(r.hoursPerWeek || 0);
          if (hrs <= 0) continue;
          const pairs = Math.floor(hrs / 2);
          const rem = hrs % 2;
          const coId = r.coTeacherId && r.coTeacherId !== r.teacherId ? r.coTeacherId : null;
          let coRem = coId ? getCoHours0(r, hrs) : 0;
          const takeCo = () => {
            if (coRem > 0 && coId) {
              coRem--;
              return coId;
            }
            return null;
          };
          const hasF = r.fixedDayIndex !== undefined && r.fixedDayIndex !== null && r.fixedDayIndex !== '';
          if (hasF) {
            const pref = Array.isArray(r.preferredPeriodIds) ? r.preferredPeriodIds : [];
            for (let i = 0; i < pairs; i++) {
              const subPref = pref.slice(i * 2, i * 2 + 2);
              blocks.push({
                courseId: c.id,
                reqA: r,
                reqB: r,
                coA: takeCo(),
                coB: takeCo(),
                fixedDay: Number(r.fixedDayIndex),
                prefPair: subPref.length === 2 ? subPref : null,
                isSplitSingle: false
              });
            }
          } else {
            for (let i = 0; i < pairs; i++) {
              blocks.push({
                courseId: c.id,
                reqA: r,
                reqB: r,
                coA: takeCo(),
                coB: takeCo(),
                fixedDay: null,
                prefPair: null,
                isSplitSingle: false
              });
            }
          }
          if (rem === 1) singles.push({ req: r, co: takeCo() });
        }
        const orderPriority = ['HIST', 'CN', 'ORI', 'TEC', 'MUS'];
        singles.sort((a, b) => orderPriority.indexOf(a.req.shortCode) - orderPriority.indexOf(b.req.shortCode));
        const pushSinglePair = (sA, sB) => {
          blocks.push({
            courseId: c.id,
            reqA: sA.req,
            reqB: sB.req,
            coA: sA.co,
            coB: sB.co,
            fixedDay: null,
            prefPair: null,
            isSplitSingle: true
          });
        };
        if (singles.length === 4 && singles.some((s) => s.req.shortCode === 'MUS')) {
          const tec = singles.find((s) => s.req.shortCode === 'TEC');
          const ori = singles.find((s) => s.req.shortCode === 'ORI');
          const others = singles.filter((s) => s !== tec && s !== ori);
          if (tec && ori && others.length === 2) {
            pushSinglePair(others[0], others[1]);
            pushSinglePair(tec, ori);
          } else {
            for (let i = 0; i + 1 < singles.length; i += 2) {
              pushSinglePair(singles[i], singles[i + 1]);
            }
          }
        } else {
          for (let i = 0; i + 1 < singles.length; i += 2) {
            pushSinglePair(singles[i], singles[i + 1]);
          }
        }
        courseBlocks0[c.id] = blocks;
      }

      const trialAssign = {};
      const placedW0 = {};
      const busy0 = new Map();

      const addS0 = (courseId, day, pid, req, coId = null) => {
        const a = {
          courseId,
          dayIndex: day,
          periodId: pid,
          reqId: req.id,
          teacherId: req.teacherId,
          coTeacherId: coId || null,
          subject: req.subject,
          shortCode: req.shortCode || req.subject.slice(0, 4).toUpperCase(),
          room: (req.room || '').trim()
        };
        trialAssign[slotKey(courseId, day, pid)] = a;
        [a.teacherId, a.coTeacherId].filter(Boolean).forEach((tid) => {
          if (teacherById0.get(tid)?.isMultiCourseWorkshop) return;
          const bk = `${tid}__${day}__${pid}`;
          let arr = busy0.get(bk);
          if (!arr) {
            arr = [];
            busy0.set(bk, arr);
          }
          arr.push(a);
        });
      };
      const remS0 = (courseId, day, pid) => {
        const k = slotKey(courseId, day, pid);
        const a = trialAssign[k];
        if (!a) return;
        delete trialAssign[k];
        [a.teacherId, a.coTeacherId].filter(Boolean).forEach((tid) => {
          if (teacherById0.get(tid)?.isMultiCourseWorkshop) return;
          const arr = busy0.get(`${tid}__${day}__${pid}`);
          if (arr) {
            const idx = arr.indexOf(a);
            if (idx >= 0) arr.splice(idx, 1);
          }
        });
      };
      const putW0 = (w, block, sw = false) => {
        placedW0[`${block.courseId}__${w.day}__${w.t}`] = { block, swapped: sw, w };
        addS0(block.courseId, w.day, w.pA, sw ? block.reqB : block.reqA, sw ? block.coB : block.coA);
        addS0(block.courseId, w.day, w.pB, sw ? block.reqA : block.reqB, sw ? block.coA : block.coB);
      };
      const clearW0 = (courseId, w) => {
        const wk = `${courseId}__${w.day}__${w.t}`;
        const cur = placedW0[wk];
        if (!cur) return null;
        delete placedW0[wk];
        remS0(courseId, w.day, w.pA);
        remS0(courseId, w.day, w.pB);
        return cur.block;
      };
      const isReqUnavail0 = (req, day, pid, coId = null) =>
        isTeacherUnavailable(req.teacherId, day, pid) || (coId && isTeacherUnavailable(coId, day, pid));
      const clashes0 = (req, day, pid, ignoreCourse, coId = null) => {
        const res = [];
        [req.teacherId, coId].filter(Boolean).forEach((tid) => {
          if (teacherById0.get(tid)?.isMultiCourseWorkshop) return;
          for (const a of busy0.get(`${tid}__${day}__${pid}`) || []) {
            if (a.courseId !== ignoreCourse) res.push(a);
          }
        });
        return res;
      };

      const unplaced0 = [];
      let fixedOk = true;
      for (const c of state.courses) {
        for (const b of courseBlocks0[c.id]) {
          if (b.fixedDay !== null) {
            const candW =
              windows0.find(
                (w) =>
                  w.day === b.fixedDay &&
                  b.prefPair &&
                  w.pA === b.prefPair[0] &&
                  w.pB === b.prefPair[1] &&
                  !placedW0[`${c.id}__${w.day}__${w.t}`] &&
                  !isReqUnavail0(b.reqA, w.day, w.pA, b.coA) &&
                  !isReqUnavail0(b.reqB, w.day, w.pB, b.coB)
              ) ||
              windows0.find(
                (w) =>
                  w.day === b.fixedDay &&
                  !placedW0[`${c.id}__${w.day}__${w.t}`] &&
                  !isReqUnavail0(b.reqA, w.day, w.pA, b.coA) &&
                  !isReqUnavail0(b.reqB, w.day, w.pB, b.coB)
              );
            if (candW) putW0(candW, b, false);
            else fixedOk = false;
          } else {
            unplaced0.push(b);
          }
        }
      }

      if (fixedOk) {
        const maxLoad0 = (b) => {
          const tids = [b.reqA.teacherId, b.coA, b.reqB.teacherId, b.coB].filter(Boolean);
          return (
            Math.max(0, ...tids.map((id) => plannedByT0[id] || 0)) +
            (b.reqA.shortCode === 'EF' ? 5 : 0) +
            (tids.includes('t_tc') ? 5 : 0) +
            (tids.includes('t_vm') ? 4 : 0)
          );
        };
        unplaced0.sort((a, b) => maxLoad0(b) - maxLoad0(a));

        const enforceInstitutionalRules0 =
          teacherById0.has('t_kh') &&
          teacherById0.has('t_dj') &&
          teacherById0.has('t_tc') &&
          teacherById0.has('t_vm') &&
          state.courses.length >= 8;
        let relaxEfT0 = false;
        const isWindowForbidden0 = (block, w) => {
          if (!relaxEfT0 && w.t === 0 && (block.reqA.shortCode === 'EF' || block.reqB.shortCode === 'EF')) {
            return true;
          }
          if (!relaxEfT0 && enforceInstitutionalRules0) {
            const tids = [block.reqA.teacherId, block.coA, block.reqB.teacherId, block.coB].filter(Boolean);
            // Martes libre completo: Katherine (conserva su día libre de 2027-1B)
            if (w.day === 1 && tids.includes('t_kh')) return true;
            // Viernes libre completo: Tamara
            if (w.day === 4 && tids.includes('t_tc')) return true;
            // Miércoles libre completo: Valeska
            if (w.day === 2 && tids.includes('t_vm')) return true;
            // 4º Básico: Matemática siempre en B1-B4; Lenguaje sin co-docencia completa de Fabián siempre en B1-B4
            if (block.courseId === 'c4' && block.reqA.shortCode === 'MAT' && w.t >= 2) return true;
            if (
              block.courseId === 'c4' &&
              block.reqA.shortCode === 'LENG' &&
              !(block.coA === 't_ff' && block.coB === 't_ff') &&
              w.t >= 2
            ) {
              return true;
            }
          }
          return false;
        };

        const prefScore0 = (block, w) => {
          const codes = [block.reqA.shortCode, block.reqB.shortCode];
          let sc = 0;
          for (let t = 0; t < 4; t++) {
            if (t === w.t) continue;
            const ex = placedW0[`${block.courseId}__${w.day}__${t}`];
            if (ex && (codes.includes(ex.block.reqA.shortCode) || codes.includes(ex.block.reqB.shortCode))) sc += 6000;
          }
          if (block.courseId === 'c4' && codes[0] === 'LENG') {
            // 4º Básico Lenguaje (Ariel): priorizar primeras horas (B1-B2)
            sc += w.t === 0 ? 0 : w.t === 1 ? 60 : w.t === 2 ? 750 : 850;
          } else if (block.courseId === 'c4' && codes[0] === 'MAT') {
            // 4º Básico Matemática (Pedro + Tamara): B1-B4 con preferencia B3-B4 para entrada más tarde de Tamara
            sc += w.t === 1 ? 0 : w.t === 0 ? 15 : 9999;
          } else if (codes[0] === 'LENG' || codes[0] === 'MAT') {
            sc += w.t === 0 ? 0 : w.t === 1 ? 5 : w.t === 2 ? 260 : 350;
          } else if (codes[0] === 'EF' || codes[1] === 'EF') {
            // EF de abajo hacia arriba (B7-B8 -> B5-B6 -> B3-B4), nunca B1-B2
            sc += w.t === 3 ? 0 : w.t === 2 ? 25 : w.t === 1 ? 140 : 9999;
          } else {
            const blockLoads = [block.reqA.teacherId, block.coA, block.reqB.teacherId, block.coB]
              .filter((tid) => tid && !teacherById0.get(tid)?.isMultiCourseWorkshop)
              .map((tid) => plannedByT0[tid] || 0);
            const allLow = blockLoads.length > 0 && blockLoads.every((ld) => ld <= 26);
            if (allLow) {
              // Docentes con pocas horas (<= 26h): llenar de abajo hacia arriba para entrar más tarde
              sc += w.t === 3 ? 0 : w.t === 2 ? 8 : w.t === 1 ? 75 : 280;
            }
            // Docentes con más horas (>= 29h): neutral (sin priorizar bloques de clase o planificación)
          }
          return sc;
        };

        const tryDirect0 = (block) => {
          let best = null;
          let bestSc = Infinity;
          const opts = block.reqA.id === block.reqB.id && block.coA === block.coB ? [false] : [false, true];
          for (const w of windows0) {
            if (placedW0[`${block.courseId}__${w.day}__${w.t}`]) continue;
            if (isWindowForbidden0(block, w)) continue;
            for (const sw of opts) {
              const r1 = sw ? block.reqB : block.reqA;
              const r2 = sw ? block.reqA : block.reqB;
              const c1 = sw ? block.coB : block.coA;
              const c2 = sw ? block.coA : block.coB;
              if (isReqUnavail0(r1, w.day, w.pA, c1) || isReqUnavail0(r2, w.day, w.pB, c2)) continue;
              if (clashes0(r1, w.day, w.pA, block.courseId, c1).length > 0) continue;
              if (clashes0(r2, w.day, w.pB, block.courseId, c2).length > 0) continue;
              const sc = prefScore0(block, w);
              if (sc < bestSc) {
                bestSc = sc;
                best = { w, sw };
              }
            }
          }
          if (best) {
            putW0(best.w, block, best.sw);
            return true;
          }
          return false;
        };

        const q0 = [];
        for (const b of unplaced0) {
          if (!tryDirect0(b)) q0.push(b);
        }

        let seed0 = 2719;
        const rand0 = (n) => {
          seed0 = (seed0 * 1664525 + 1013904223) >>> 0;
          return seed0 % n;
        };
        const tabu0 = new Map();

        for (const allowRelax of [false, true]) {
          if (q0.length === 0) break;
          relaxEfT0 = allowRelax;
          let iter0 = 0;

          while (q0.length > 0 && iter0 < 35000) {
            iter0++;
            const block = q0.shift();
            if (tryDirect0(block)) continue;
            const opts = block.reqA.id === block.reqB.id && block.coA === block.coB ? [false] : [false, true];
            let bestPick = null;
            let bestCost = Infinity;
            for (const w of windows0) {
              if (isWindowForbidden0(block, w)) continue;
              const occ = placedW0[`${block.courseId}__${w.day}__${w.t}`];
              if (occ && occ.block.fixedDay !== null) continue;
              for (const sw of opts) {
                const r1 = sw ? block.reqB : block.reqA;
                const r2 = sw ? block.reqA : block.reqB;
                const c1 = sw ? block.coB : block.coA;
                const c2 = sw ? block.coA : block.coB;
                if (isReqUnavail0(r1, w.day, w.pA, c1) || isReqUnavail0(r2, w.day, w.pB, c2)) continue;
                const cl1 = clashes0(r1, w.day, w.pA, block.courseId, c1);
                const cl2 = clashes0(r2, w.day, w.pB, block.courseId, c2);
                const cw = new Map();
                let touchesF = false;
                for (const a of [...cl1, ...cl2]) {
                  const owk = `${a.courseId}__${w.day}__${w.t}`;
                  const oocc = placedW0[owk];
                  if (!oocc || oocc.block.fixedDay !== null) {
                    touchesF = true;
                    break;
                  }
                  cw.set(owk, oocc);
                }
                if (touchesF) continue;
                const evict = (occ ? 1 : 0) + cw.size;
                const bKey = `${block.courseId}:${block.reqA.shortCode}+${block.reqB.shortCode}`;
                const tUntil = tabu0.get(`${bKey}__${w.day}__${w.t}`) || 0;
                const cost = evict * 14 + prefScore0(block, w) / 45 + (tUntil > iter0 ? 140 : 0) + rand0(5);
                if (cost < bestCost) {
                  bestCost = cost;
                  bestPick = { w, sw, occ, cw };
                }
              }
            }
            if (!bestPick) {
              q0.unshift(block);
              break;
            }
            const { w, sw, occ, cw } = bestPick;
            if (occ) {
              const eb = clearW0(block.courseId, w);
              tabu0.set(`${eb.courseId}:${eb.reqA.shortCode}+${eb.reqB.shortCode}__${w.day}__${w.t}`, iter0 + 18);
              q0.push(eb);
            }
            for (const [, oocc] of cw) {
              const eb = clearW0(oocc.block.courseId, oocc.w);
              if (eb) {
                tabu0.set(`${eb.courseId}:${eb.reqA.shortCode}+${eb.reqB.shortCode}__${w.day}__${w.t}`, iter0 + 18);
                q0.push(eb);
              }
            }
            putW0(w, block, sw);
          }
        }

        if (q0.length === 0) {
          const emptyPen0 = (w) => (w.t === 0 ? 180 : w.t === 1 ? 140 : w.t === 2 ? 45 : 0);
          const lowBottomUpIds0 = new Set(['t_vm', 't_tc', 't_ap', 't_fa', 't_dani']);
          const totalCourseSc0 = (cid) =>
            windows0.reduce((acc, w) => {
              const occ = placedW0[`${cid}__${w.day}__${w.t}`];
              return acc + (occ ? (occ.block.fixedDay === null ? prefScore0(occ.block, w) : 0) : emptyPen0(w));
            }, 0);
          const mondayAbsencePen0 = () => {
            let pen = 0;
            for (const tid of Object.keys(plannedByT0)) {
              if ((plannedByT0[tid] || 0) <= 0) continue;
              if (teacherById0.get(tid)?.isMultiCourseWorkshop) continue;
              let hasMon = false;
              for (const w of windows0) {
                if (w.day !== 0) continue;
                const arrA = busy0.get(`${tid}__0__${w.pA}`);
                const arrB = busy0.get(`${tid}__0__${w.pB}`);
                if ((arrA && arrA.length > 0) || (arrB && arrB.length > 0)) {
                  hasMon = true;
                  break;
                }
              }
              if (!hasMon) pen += 5000;
            }
            return pen;
          };
          const teacherGapPen0 = () => {
            let pen = 0;
            let c4LateBlocks = 0;
            for (const w of windows0) {
              const o = placedW0[`c4__${w.day}__${w.t}`];
              if (o && o.block.reqA.shortCode === 'LENG' && w.t >= 2) c4LateBlocks++;
            }
            if (c4LateBlocks > 1) pen += (c4LateBlocks - 1) * 1800;

            for (const t of state.teachers) {
              if (t.isMultiCourseWorkshop) continue;
              const load = plannedByT0[t.id] || 0;
              let workDays = 0;
              for (const day of DAYS) {
                let first = -1;
                let last = -1;
                let occCount = 0;
                let idx = 0;
                for (const p of classPeriods) {
                  if (isPeriodDisabledOnDay(p, day.index)) continue;
                  const arr = busy0.get(`${t.id}__${day.index}__${p.id}`);
                  if (arr && arr.length > 0) {
                    if (first === -1) first = idx;
                    last = idx;
                    occCount++;
                    if (idx <= 1 && lowBottomUpIds0.has(t.id)) pen += 110;
                  }
                  idx++;
                }
                if (occCount > 0) {
                  workDays++;
                  if (occCount <= 2) {
                    pen += load >= 18 ? (day.index === 0 ? 220 : 480) : 60;
                  }
                  if (first >= 0 && last > first) {
                    const g = last - first + 1 - occCount;
                    if (g > 0) {
                      pen += (g >= 3 ? g * g * 350 : g === 2 ? 130 : g === 1 ? 25 : 0) + g * 130;
                    }
                  }
                }
              }
              if (load > 0 && load <= 26 && workDays >= 5) {
                pen += 380;
              }
              pen += workDays * 85;
            }
            return pen;
          };
          const totalPolishSc0 = (cid) => totalCourseSc0(cid) + mondayAbsencePen0() + teacherGapPen0();

          for (let pass = 0; pass < 14; pass++) {
            let anyImp0 = false;
            for (const c of state.courses) {
              for (let i = 0; i < windows0.length; i++) {
                for (let j = i + 1; j < windows0.length; j++) {
                  const w1 = windows0[i];
                  const w2 = windows0[j];
                  const o1 = placedW0[`${c.id}__${w1.day}__${w1.t}`];
                  const o2 = placedW0[`${c.id}__${w2.day}__${w2.t}`];
                  if (!o1 && !o2) continue;
                  if ((o1 && o1.block.fixedDay !== null) || (o2 && o2.block.fixedDay !== null)) continue;
                  const before = totalPolishSc0(c.id);
                  if (o1 && o2) {
                    const b1 = o1.block;
                    const b2 = o2.block;
                    if (isWindowForbidden0(b1, w2) || isWindowForbidden0(b2, w1)) continue;
                    const sw1Opts = b1.reqA.id === b1.reqB.id && b1.coA === b1.coB ? [false] : [false, true];
                    const sw2Opts = b2.reqA.id === b2.reqB.id && b2.coA === b2.coB ? [false] : [false, true];
                    const orig1 = o1.swapped;
                    const orig2 = o2.swapped;
                    clearW0(c.id, w1);
                    clearW0(c.id, w2);
                    let imp = false;
                    for (const sw1 of sw1Opts) {
                      if (imp) break;
                      const r1A = sw1 ? b1.reqB : b1.reqA;
                      const r1B = sw1 ? b1.reqA : b1.reqB;
                      const c1A = sw1 ? b1.coB : b1.coA;
                      const c1B = sw1 ? b1.coA : b1.coB;
                      if (isReqUnavail0(r1A, w2.day, w2.pA, c1A) || isReqUnavail0(r1B, w2.day, w2.pB, c1B)) continue;
                      if (
                        clashes0(r1A, w2.day, w2.pA, c.id, c1A).length > 0 ||
                        clashes0(r1B, w2.day, w2.pB, c.id, c1B).length > 0
                      )
                        continue;
                      for (const sw2 of sw2Opts) {
                        const r2A = sw2 ? b2.reqB : b2.reqA;
                        const r2B = sw2 ? b2.reqA : b2.reqB;
                        const c2A = sw2 ? b2.coB : b2.coA;
                        const c2B = sw2 ? b2.coA : b2.coB;
                        if (isReqUnavail0(r2A, w1.day, w1.pA, c2A) || isReqUnavail0(r2B, w1.day, w1.pB, c2B)) continue;
                        if (
                          clashes0(r2A, w1.day, w1.pA, c.id, c2A).length > 0 ||
                          clashes0(r2B, w1.day, w1.pB, c.id, c2B).length > 0
                        )
                          continue;
                        putW0(w2, b1, sw1);
                        putW0(w1, b2, sw2);
                        if (totalPolishSc0(c.id) < before) {
                          imp = true;
                          anyImp0 = true;
                          break;
                        }
                        clearW0(c.id, w2);
                        clearW0(c.id, w1);
                      }
                    }
                    if (!imp) {
                      putW0(w1, b1, orig1);
                      putW0(w2, b2, orig2);
                    }
                  } else {
                    const srcW = o1 ? w1 : w2;
                    const dstW = o1 ? w2 : w1;
                    const srcOcc = o1 || o2;
                    const b = srcOcc.block;
                    if (isWindowForbidden0(b, dstW)) continue;
                    const origSw = srcOcc.swapped;
                    const swOpts = b.reqA.id === b.reqB.id && b.coA === b.coB ? [false] : [false, true];
                    clearW0(c.id, srcW);
                    let moved = false;
                    for (const sw of swOpts) {
                      const rA = sw ? b.reqB : b.reqA;
                      const rB = sw ? b.reqA : b.reqB;
                      const cA = sw ? b.coB : b.coA;
                      const cB = sw ? b.coA : b.coB;
                      if (isReqUnavail0(rA, dstW.day, dstW.pA, cA) || isReqUnavail0(rB, dstW.day, dstW.pB, cB)) continue;
                      if (
                        clashes0(rA, dstW.day, dstW.pA, c.id, cA).length > 0 ||
                        clashes0(rB, dstW.day, dstW.pB, c.id, cB).length > 0
                      )
                        continue;
                      putW0(dstW, b, sw);
                      if (totalPolishSc0(c.id) < before) {
                        moved = true;
                        anyImp0 = true;
                        break;
                      }
                      clearW0(c.id, dstW);
                    }
                    if (!moved) putW0(srcW, b, origSw);
                  }
                }
              }
            }
            if (!anyImp0) break;
          }

          state.assignments = trialAssign;
          totalAdded = Object.keys(trialAssign).length;
          state.courses.forEach((c) => syncRequirementsFromAssignments(c.id));
          const pending0 = state.requirements.reduce(
            (acc, r) => acc + Math.max(0, Number(r.hoursPerWeek || 0) - getAssignedHoursForRequirement(r.id)),
            0
          );
          saveState();
          renderAll();
          if (notify) {
            if (pending0 === 0) {
              showToast(`🚀 Todos los cursos (1º a 8º) quedaron cuadrados al 100% en bloques de 90 min con 0 topones.`, 'success');
            } else {
              showToast(
                `🚀 Se ubicaron ${totalAdded} bloques en tramos de 90 min con 0 topones (${pending0} bloques libres en 5º a 8º).`,
                'info'
              );
            }
          }
          return { added: totalAdded, pending: pending0 };
        }
      }
    }
  }

  // Helper para ubicar hasta `maxBlocksToAdd` de un requerimiento específico usando el mismo motor de puntaje
  const placeUpToForReq = (req, maxBlocksToAdd) => {
    let addedHere = 0;
    const courseId = req.courseId;
    const candidateTeacherIds = getRequirementTeacherIds(req);
    const hasFixedDay = req.fixedDayIndex !== undefined && req.fixedDayIndex !== null && req.fixedDayIndex !== '';
    const fixedDayNum = hasFixedDay ? Number(req.fixedDayIndex) : null;
    const coTeacherId = req.coTeacherId ? String(req.coTeacherId).trim() : '';

    while (addedHere < maxBlocksToAdd) {
      const assigned = getAssignedHoursForRequirement(req.id);
      if (assigned >= Number(req.hoursPerWeek || 0)) break;

      let bestSlot = null;
      let bestScore = Infinity;

      for (const candTeacherId of candidateTeacherIds) {
        const teacher = state.teachers.find((t) => t.id === candTeacherId);
        if (!teacher) continue;
        const candAssignedInReq = getAssignedHoursForRequirementAndTeacher(req.id, candTeacherId);
        const balancePenalty = candidateTeacherIds.length > 1 ? candAssignedInReq * 35 : 0;

        for (const day of DAYS) {
          if (hasFixedDay && day.index !== fixedDayNum) continue;

          let sameSubjectOnDay = 0;
          let totalClassesOnDay = 0;
          classPeriods.forEach((p) => {
            const existing = state.assignments[slotKey(courseId, day.index, p.id)];
            if (existing) {
              totalClassesOnDay++;
              if (existing.reqId === req.id) sameSubjectOnDay++;
            }
          });

          for (let pIdx = 0; pIdx < classPeriods.length; pIdx++) {
            const period = classPeriods[pIdx];
            if (isPeriodDisabledOnDay(period, day.index)) continue;
            const key = slotKey(courseId, day.index, period.id);
            if (state.assignments[key]) continue;
            if (isTeacherUnavailable(candTeacherId, day.index, period.id)) continue;
            if (findTeacherConflict(candTeacherId, day.index, period.id, courseId)) continue;
            if (coTeacherId && coTeacherId !== candTeacherId) {
              if (isTeacherUnavailable(coTeacherId, day.index, period.id)) continue;
              if (findTeacherConflict(coTeacherId, day.index, period.id, courseId)) continue;
            }

            let adjacentBonus = 0;
            const partnerPeriod = classPeriods[pIdx ^ 1];
            const prevPeriod = classPeriods[pIdx - 1];
            const nextPeriod = classPeriods[pIdx + 1];
            if (partnerPeriod) {
              const partnerAssign = state.assignments[slotKey(courseId, day.index, partnerPeriod.id)];
              if (partnerAssign && partnerAssign.reqId === req.id && partnerAssign.teacherId === candTeacherId && (sameSubjectOnDay === 1 || hasFixedDay)) {
                adjacentBonus = -125;
              }
            }
            const codeUpper = String(req.shortCode || '').toUpperCase();
            const timeOfDayBias =
              codeUpper === 'LENG' || codeUpper === 'MAT'
                ? pIdx < 4
                  ? -22
                  : 22
                : codeUpper === 'TEC' || codeUpper === 'ORI'
                ? pIdx >= 4
                  ? -22
                  : 25
                : 0;

            const preferredPeriodBonus =
              Array.isArray(req.preferredPeriodIds) && req.preferredPeriodIds.includes(period.id) ? -160 : 0;

            let teacherGapScore = 0;
            if (!teacher.isMultiCourseWorkshop) {
              const hasPrevTeacher = prevPeriod && findTeacherAssignmentsAtSlot(candTeacherId, day.index, prevPeriod.id).length > 0;
              const hasNextTeacher = nextPeriod && findTeacherAssignmentsAtSlot(candTeacherId, day.index, nextPeriod.id).length > 0;
              const teacherHasAnyToday = classPeriods.some(
                (cp) => !isPeriodDisabledOnDay(cp, day.index) && findTeacherAssignmentsAtSlot(candTeacherId, day.index, cp.id).length > 0
              );
              if (hasPrevTeacher || hasNextTeacher) teacherGapScore = -30;
              else if (teacherHasAnyToday) teacherGapScore = 25;
            }

            const roomPenalty = req.room && findRoomConflict(req.room, day.index, period.id, courseId) ? 120 : 0;
            const maxSameDay = hasFixedDay ? Math.max(2, Number(req.hoursPerWeek || 2)) : 2;
            const score =
              (sameSubjectOnDay >= maxSameDay ? 500 : 0) +
              (hasFixedDay ? 0 : sameSubjectOnDay * 80) +
              totalClassesOnDay * 3 +
              pIdx +
              adjacentBonus +
              timeOfDayBias +
              preferredPeriodBonus +
              teacherGapScore +
              roomPenalty +
              balancePenalty;
            if (score < bestScore) {
              bestScore = score;
              bestSlot = { dayIndex: day.index, periodId: period.id, teacherId: candTeacherId };
            }
          }
        }
      }

      if (!bestSlot) break;
      const ok = assignRequirementToSlot(
        courseId,
        bestSlot.dayIndex,
        bestSlot.periodId,
        req.id,
        true,
        bestSlot.teacherId,
        req.coTeacherId || null,
        null,
        true
      );
      if (!ok) break;
      addedHere++;
      totalAdded++;
    }
  };

  // Fase 1: Asignar primero bloques con día fijo (ej. Taller Electivo Martes y Taller Rotativo Jueves)
  const fixedReqs = state.requirements.filter(
    (r) => r.fixedDayIndex !== undefined && r.fixedDayIndex !== null && r.fixedDayIndex !== ''
  );
  fixedReqs.forEach((r) => placeUpToForReq(r, Number(r.hoursPerWeek || 0)));

  // Fase 2: Asignar docentes especialistas compartidos entre varios cursos en rondas equitativas de 2 bloques
  const teacherCoursesCount = {};
  state.requirements.forEach((r) => {
    [r.teacherId, r.secondTeacherId, r.coTeacherId].filter(Boolean).forEach((tid) => {
      if (!teacherCoursesCount[tid]) teacherCoursesCount[tid] = new Set();
      teacherCoursesCount[tid].add(r.courseId);
    });
  });

  const sharedReqs = state.requirements
    .filter((r) => {
      if (r.fixedDayIndex !== undefined && r.fixedDayIndex !== null && r.fixedDayIndex !== '') return false;
      const t = state.teachers.find((x) => x.id === r.teacherId);
      if (t && t.isMultiCourseWorkshop) return false;
      return (
        (teacherCoursesCount[r.teacherId]?.size || 0) > 1 ||
        (r.coTeacherId && (teacherCoursesCount[r.coTeacherId]?.size || 0) > 1)
      );
    })
    .sort((a, b) => getPlannedHoursForTeacher(b.teacherId) - getPlannedHoursForTeacher(a.teacherId));

  for (let round = 0; round < 5; round++) {
    sharedReqs.forEach((r) => placeUpToForReq(r, 2));
  }

  // Fase 3: Completar los ramos restantes curso por curso (profesores jefes de un solo curso llenan 100% de huecos libres)
  let totalPending = 0;
  state.courses.forEach((course) => {
    const res = autoScheduleForCourse(course.id, false);
    totalAdded += res.added;
    totalPending += res.pending;
  });

  // Fase 4: Reparación por cadena de reubicación sin topones para cuadrar 38/38 cuando existen bloqueos cruzados
  if (totalPending > 0) {
    const teacherById = new Map(state.teachers.map((t) => [t.id, t]));
    const reqById = new Map(state.requirements.map((r) => [r.id, r]));
    const maxLimit = getTeacherClassHoursLimit();
    const validSlots = [];
    for (const day of DAYS) {
      for (let pi = 0; pi < classPeriods.length; pi++) {
        const p = classPeriods[pi];
        if (!isPeriodDisabledOnDay(p, day.index)) {
          validSlots.push({ day: day.index, periodId: p.id, pIdx: pi });
        }
      }
    }

    const hasFixed = (r) => r && r.fixedDayIndex !== undefined && r.fixedDayIndex !== null && r.fixedDayIndex !== '';
    const working = {};
    for (const k in state.assignments) {
      working[k] = { ...state.assignments[k] };
    }

    const busyMap = new Map();
    const teacherHours = {};
    const indexAssign = (a) => {
      [a.teacherId, a.coTeacherId].filter(Boolean).forEach((tid) => {
        teacherHours[tid] = (teacherHours[tid] || 0) + 1;
        if (teacherById.get(tid)?.isMultiCourseWorkshop) return;
        const bk = `${tid}__${a.dayIndex}__${a.periodId}`;
        let arr = busyMap.get(bk);
        if (!arr) {
          arr = [];
          busyMap.set(bk, arr);
        }
        arr.push(a);
      });
    };
    const unindexAssign = (a) => {
      [a.teacherId, a.coTeacherId].filter(Boolean).forEach((tid) => {
        teacherHours[tid] = Math.max(0, (teacherHours[tid] || 0) - 1);
        if (teacherById.get(tid)?.isMultiCourseWorkshop) return;
        const bk = `${tid}__${a.dayIndex}__${a.periodId}`;
        const arr = busyMap.get(bk);
        if (arr) {
          const idx = arr.indexOf(a);
          if (idx >= 0) arr.splice(idx, 1);
        }
      });
    };

    for (const k in working) indexAssign(working[k]);

    const addWork = (a) => {
      const k = slotKey(a.courseId, a.dayIndex, a.periodId);
      working[k] = a;
      indexAssign(a);
    };
    const removeWork = (k) => {
      const a = working[k];
      if (!a) return;
      delete working[k];
      unindexAssign(a);
    };
    const getClashes = (tid, day, pid, ignoreCourse) => {
      if (!tid || teacherById.get(tid)?.isMultiCourseWorkshop) return [];
      const arr = busyMap.get(`${tid}__${day}__${pid}`);
      if (!arr || arr.length === 0) return [];
      return arr.filter((a) => a.courseId !== ignoreCourse);
    };
    const makeWorkAssign = (req, day, pid) => ({
      courseId: req.courseId,
      dayIndex: day,
      periodId: pid,
      reqId: req.id,
      teacherId: req.teacherId,
      coTeacherId: req.coTeacherId || null,
      subject: req.subject,
      shortCode: req.shortCode || req.subject.slice(0, 4).toUpperCase(),
      room: (req.room || '').trim()
    });
    const exceedsTeacherCap = (tid) => {
      if (!tid || teacherById.get(tid)?.isMultiCourseWorkshop) return false;
      return (teacherHours[tid] || 0) >= maxLimit;
    };

    const reqCounts = {};
    for (const k in working) reqCounts[working[k].reqId] = (reqCounts[working[k].reqId] || 0) + 1;

    const unplaced = [];
    state.requirements.forEach((r) => {
      if (!r.teacherId || !teacherById.has(r.teacherId)) return;
      const need = Math.max(0, Number(r.hoursPerWeek || 0) - (reqCounts[r.id] || 0));
      for (let i = 0; i < need; i++) unplaced.push(r);
    });

    const placeDirect = (req) => {
      if (exceedsTeacherCap(req.teacherId) || (req.coTeacherId && exceedsTeacherCap(req.coTeacherId))) return false;
      const fixed = hasFixed(req);
      const fixedDay = fixed ? Number(req.fixedDayIndex) : null;
      let best = null;
      let bestScore = Infinity;
      for (const s of validSlots) {
        if (fixed && s.day !== fixedDay) continue;
        const k = slotKey(req.courseId, s.day, s.periodId);
        if (working[k]) continue;
        if (isTeacherUnavailable(req.teacherId, s.day, s.periodId)) continue;
        if (req.coTeacherId && isTeacherUnavailable(req.coTeacherId, s.day, s.periodId)) continue;
        if (getClashes(req.teacherId, s.day, s.periodId, req.courseId).length > 0) continue;
        if (req.coTeacherId && getClashes(req.coTeacherId, s.day, s.periodId, req.courseId).length > 0) continue;

        let sameDay = 0;
        for (const cp of classPeriods) {
          const ex = working[slotKey(req.courseId, s.day, cp.id)];
          if (ex && ex.reqId === req.id) sameDay++;
        }
        const partnerP = classPeriods[s.pIdx ^ 1];
        const adj =
          sameDay === 1 && partnerP && working[slotKey(req.courseId, s.day, partnerP.id)]?.reqId === req.id
            ? -125
            : 0;
        const codeUpper = String(req.shortCode || '').toUpperCase();
        const timeBias =
          codeUpper === 'LENG' || codeUpper === 'MAT'
            ? s.pIdx < 4
              ? -22
              : 22
            : codeUpper === 'TEC' || codeUpper === 'ORI'
            ? s.pIdx >= 4
              ? -22
              : 25
            : 0;
        const score = (sameDay >= 2 ? 500 : sameDay * 60) + adj + timeBias + s.pIdx;
        if (score < bestScore) {
          bestScore = score;
          best = s;
        }
      }
      if (best) {
        addWork(makeWorkAssign(req, best.day, best.periodId));
        return true;
      }
      return false;
    };

    let bestPlacedCount = Object.keys(working).length;
    let bestSnapshot = { ...working };
    let seed = 42;
    const rand = (n) => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed % n;
    };

    let iter = 0;
    const tabu = new Map();
    while (unplaced.length > 0 && iter < 40000) {
      iter++;
      const req = unplaced.shift();
      if (placeDirect(req)) {
        const curCount = Object.keys(working).length;
        if (curCount > bestPlacedCount) {
          bestPlacedCount = curCount;
          bestSnapshot = { ...working };
        }
        continue;
      }
      if (exceedsTeacherCap(req.teacherId) || (req.coTeacherId && exceedsTeacherCap(req.coTeacherId))) {
        continue;
      }
      if (hasFixed(req)) continue;

      let bestPick = null;
      let bestCost = Infinity;
      for (const s of validSlots) {
        if (isTeacherUnavailable(req.teacherId, s.day, s.periodId)) continue;
        if (req.coTeacherId && isTeacherUnavailable(req.coTeacherId, s.day, s.periodId)) continue;
        const k = slotKey(req.courseId, s.day, s.periodId);
        const occ = working[k];
        if (occ && hasFixed(reqById.get(occ.reqId))) continue;
        const c1 = getClashes(req.teacherId, s.day, s.periodId, req.courseId);
        const c2 = req.coTeacherId ? getClashes(req.coTeacherId, s.day, s.periodId, req.courseId) : [];
        const clashes = c2.length ? [...c1, ...c2] : c1;
        if (clashes.some((a) => hasFixed(reqById.get(a.reqId)))) continue;

        const evictedCount = (occ ? 1 : 0) + clashes.length;
        const tabuUntil = tabu.get(`${req.id}__${s.day}__${s.periodId}`) || 0;
        const cost = evictedCount * 10 + (tabuUntil > iter ? 100 : 0) + rand(5);
        if (cost < bestCost) {
          bestCost = cost;
          bestPick = { s, occ, clashes };
        }
      }
      if (!bestPick) continue;

      const { s, occ, clashes } = bestPick;
      const k = slotKey(req.courseId, s.day, s.periodId);
      if (occ) {
        removeWork(k);
        tabu.set(`${occ.reqId}__${s.day}__${s.periodId}`, iter + 15);
        const occReq = reqById.get(occ.reqId);
        if (occReq) unplaced.push(occReq);
      }
      for (const cl of clashes) {
        const ck = slotKey(cl.courseId, cl.dayIndex, cl.periodId);
        if (working[ck]) {
          removeWork(ck);
          tabu.set(`${cl.reqId}__${cl.dayIndex}__${cl.periodId}`, iter + 15);
          const clReq = reqById.get(cl.reqId);
          if (clReq) unplaced.push(clReq);
        }
      }
      addWork(makeWorkAssign(req, s.day, s.periodId));

      const curCount = Object.keys(working).length;
      if (curCount > bestPlacedCount) {
        bestPlacedCount = curCount;
        bestSnapshot = { ...working };
      }
    }

    if (Object.keys(working).length < bestPlacedCount) {
      for (const k in working) removeWork(k);
      for (const k in bestSnapshot) addWork({ ...bestSnapshot[k] });
    }

    // Pulido pedagógico intra-curso respetando tramos de 90 min entre recreos (p1+p2, p3+p4, p5+p6, p7+p8) y mañana troncal
    const courseCost = (courseId) => {
      let pen = 0;
      for (const day of DAYS) {
        const counts = {};
        for (let pi = 0; pi < classPeriods.length; pi++) {
          const a = working[slotKey(courseId, day.index, classPeriods[pi].id)];
          if (!a) continue;
          counts[a.reqId] = (counts[a.reqId] || 0) + 1;
          const code = String(a.shortCode || '').toUpperCase();
          if (code === 'LENG' || code === 'MAT') pen += pi < 4 ? -8 : 12;
          else if (code === 'TEC' || code === 'ORI') pen += pi >= 4 ? -8 : 15;
          if (pi % 2 === 1) {
            const partner = working[slotKey(courseId, day.index, classPeriods[pi - 1].id)];
            if (partner && partner.reqId === a.reqId) pen -= 65;
          } else if (pi > 0) {
            const acrossBreak = working[slotKey(courseId, day.index, classPeriods[pi - 1].id)];
            if (acrossBreak && acrossBreak.reqId === a.reqId) pen += 90;
          }
        }
        for (const rid in counts) {
          const r = reqById.get(rid);
          if (!hasFixed(r)) {
            if (counts[rid] > 2) pen += (counts[rid] - 2) * 240;
            else if (counts[rid] === 1 && Number(r?.hoursPerWeek || 0) % 2 === 0) pen += 55;
          }
        }
      }
      return pen;
    };

    for (const c of state.courses) {
      for (let pass = 0; pass < 2; pass++) {
        for (let i = 0; i < validSlots.length; i++) {
          for (let j = i + 1; j < validSlots.length; j++) {
            const s1 = validSlots[i];
            const s2 = validSlots[j];
            const k1 = slotKey(c.id, s1.day, s1.periodId);
            const k2 = slotKey(c.id, s2.day, s2.periodId);
            const a1 = working[k1];
            const a2 = working[k2];
            if (!a1 || !a2 || a1.reqId === a2.reqId) continue;
            if (hasFixed(reqById.get(a1.reqId)) || hasFixed(reqById.get(a2.reqId))) continue;
            if (isTeacherUnavailable(a1.teacherId, s2.day, s2.periodId)) continue;
            if (a1.coTeacherId && isTeacherUnavailable(a1.coTeacherId, s2.day, s2.periodId)) continue;
            if (isTeacherUnavailable(a2.teacherId, s1.day, s1.periodId)) continue;
            if (a2.coTeacherId && isTeacherUnavailable(a2.coTeacherId, s1.day, s1.periodId)) continue;
            if (getClashes(a1.teacherId, s2.day, s2.periodId, c.id).length > 0) continue;
            if (a1.coTeacherId && getClashes(a1.coTeacherId, s2.day, s2.periodId, c.id).length > 0) continue;
            if (getClashes(a2.teacherId, s1.day, s1.periodId, c.id).length > 0) continue;
            if (a2.coTeacherId && getClashes(a2.coTeacherId, s1.day, s1.periodId, c.id).length > 0) continue;

            const before = courseCost(c.id);
            removeWork(k1);
            removeWork(k2);
            addWork({ ...a1, dayIndex: s2.day, periodId: s2.periodId });
            addWork({ ...a2, dayIndex: s1.day, periodId: s1.periodId });
            if (courseCost(c.id) >= before) {
              removeWork(k1);
              removeWork(k2);
              addWork(a1);
              addWork(a2);
            }
          }
        }
      }
    }

    const prevCount = Object.keys(state.assignments).length;
    const newCount = Object.keys(working).length;
    if (newCount >= prevCount) {
      state.assignments = working;
      totalAdded += newCount - prevCount;
      state.courses.forEach((c) => syncRequirementsFromAssignments(c.id));
      saveState();
      totalPending = state.requirements.reduce(
        (acc, r) => acc + Math.max(0, Number(r.hoursPerWeek || 0) - getAssignedHoursForRequirement(r.id)),
        0
      );
    }
  }

  if (totalAdded > 0) {
    state.courses.forEach((c) => syncRequirementsFromAssignments(c.id));
    saveState();
  }

  renderAll();
  if (notify) {
    if (totalPending === 0) {
      showToast(`🚀 Todos los cursos (1º a 8º) están al 100% con 0 topones.`, 'success');
    } else {
      showToast(
        `🚀 Se asignaron ${totalAdded} bloques sin topones. Quedan ${totalPending} bloques pendientes por tope de 38 bloques semanales.`,
        'warn'
      );
    }
  }
  return { added: totalAdded, pending: totalPending };
}

/* ==========================================================================
   RENDERIZADO DE LA INTERFAZ
   ========================================================================== */
function updateGlobalCounters() {
  document.getElementById('navCountProfesores').textContent = state.teachers.length;
  document.getElementById('navCountCursos').textContent = state.courses.length;

  const conflicts = scanAllConflicts();
  const badge = document.getElementById('globalConflictBadge');
  const text = document.getElementById('globalConflictText');
  const dot = badge.querySelector('.dot');

  if (conflicts.length === 0) {
    dot.className = 'dot ok';
    text.textContent = '0 Topones';
  } else {
    dot.className = 'dot error';
    text.textContent = `${conflicts.length} Topón(es)`;
  }
}

