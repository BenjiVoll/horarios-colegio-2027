/* ==========================================================================
   DATOS INSTITUCIONALES OFICIALES — CARGA HORARIA 2027
   (Nómina Docente, Jefaturas, Asistentes de Aula, Co-docencia y Horario Pre-armado)
   ========================================================================== */
function getInstitutionalBaseData(includeScheduleAssignments = true, includeOfficialPlan = true) {
  const periods = [
    { id: 'p1', num: 1, label: 'Bloque 1', start: '08:15', end: '09:00', friStart: '08:15', friEnd: '09:00', type: 'class' },
    { id: 'p2', num: 2, label: 'Bloque 2', start: '09:00', end: '09:45', friStart: '09:00', friEnd: '09:45', type: 'class' },
    { id: 'b1', num: null, label: 'RECREO 1', start: '09:45', end: '10:05', friStart: '09:45', friEnd: '10:15', type: 'break' },
    { id: 'p3', num: 3, label: 'Bloque 3', start: '10:05', end: '10:50', friStart: '10:15', friEnd: '11:00', type: 'class' },
    { id: 'p4', num: 4, label: 'Bloque 4', start: '10:50', end: '11:35', friStart: '11:00', friEnd: '11:45', type: 'class' },
    { id: 'b2', num: null, label: 'RECREO 2 (Vie: Almuerzo)', start: '11:35', end: '11:55', friStart: '11:45', friEnd: '12:30', type: 'break' },
    { id: 'p5', num: 5, label: 'Bloque 5', start: '11:55', end: '12:40', friStart: '12:30', friEnd: '13:15', type: 'class' },
    { id: 'p6', num: 6, label: 'Bloque 6', start: '12:40', end: '13:25', friStart: '13:15', friEnd: '14:00', type: 'class' },
    { id: 'b3', num: null, label: 'ALMUERZO (Lun a Jue)', start: '13:25', end: '14:10', friStart: '14:00', friEnd: 'Salida', type: 'break' },
    { id: 'p7', num: 7, label: 'Bloque 7', start: '14:10', end: '14:55', friStart: '—', friEnd: '—', type: 'class_mon_thu' },
    { id: 'p8', num: 8, label: 'Bloque 8', start: '14:55', end: '15:40', friStart: '—', friEnd: '—', type: 'class_mon_thu' }
  ];

  const stdNonTeaching =
    'Planificación 40% | Consejo Profesores | DPD Depto/ABP | DPD Evaluación Docente | Atención Apoderados';

  const teachers = [
    {
      id: 't_kh',
      initials: 'KH',
      name: 'KATHERINE HENRÍQUEZ',
      specialty: 'JEFATURA 1º AÑO — Ed. Básica',
      maxHours: 21,
      otherLectivasHours: 0,
      sepHours: 0,
      contractChrono: 38,
      pieInfo: 'PIE',
      sepDetail: 'Lenguaje 1º (8h), Matemática 1º (6h), Historia 1º (3h), Cs. Naturales 1º (3h), Orientación 1º (1h).',
      nonTeachingDetail: stdNonTeaching,
      color: '#9333ea'
    },
    {
      id: 't_ml',
      initials: 'ML',
      name: 'MELISSA LUENGO',
      specialty: 'JEFATURA 2º AÑO — Ed. Básica',
      maxHours: 21,
      otherLectivasHours: 0,
      sepHours: 0,
      contractChrono: 38,
      pieInfo: 'PIE',
      sepDetail: 'Lenguaje 2º (8h), Matemática 2º (6h), Historia 2º (3h), Cs. Naturales 2º (3h), Orientación 2º (1h).',
      nonTeachingDetail: stdNonTeaching,
      color: '#2563eb'
    },
    {
      id: 't_dj',
      initials: 'DJ',
      name: 'DANIELA JEREZ',
      specialty: 'JEFATURA 3º AÑO — Ed. Básica',
      maxHours: 21,
      otherLectivasHours: 0,
      sepHours: 0,
      contractChrono: 38,
      pieInfo: 'PIE',
      sepDetail: 'Lenguaje 3º (8h), Matemática 3º (6h), Historia 3º (3h), Cs. Naturales 3º (3h), Orientación 3º (1h).',
      nonTeachingDetail: stdNonTeaching,
      color: '#0891b2'
    },
    {
      id: 't_ac',
      initials: 'AC',
      name: 'ARIEL CÁRDENAS',
      specialty: 'JEFATURA 4º AÑO — Ed. Básica',
      maxHours: 15,
      otherLectivasHours: 0,
      sepHours: 0,
      contractChrono: 38,
      pieInfo: 'PIE',
      sepDetail: 'Lenguaje 4º (8h), Historia 4º (3h), Cs. Naturales 4º (3h), Orientación 4º (1h).',
      nonTeachingDetail: stdNonTeaching,
      color: '#16a34a'
    },
    {
      id: 't_ro',
      initials: 'RO',
      name: 'ROSALET',
      specialty: 'JEFATURA 5º AÑO — Orientación',
      maxHours: 1,
      otherLectivasHours: 0,
      sepHours: 0,
      contractChrono: 30,
      pieInfo: '',
      sepDetail: 'Jefatura y Orientación 5º Básico (1h).',
      nonTeachingDetail: stdNonTeaching,
      color: '#059669'
    },
    {
      id: 't_mp',
      initials: 'MP',
      name: 'MANUEL PARRA',
      specialty: 'JEFATURA 6º AÑO — Matemática / Cs. Naturales',
      maxHours: 38,
      otherLectivasHours: 0,
      sepHours: 0,
      contractChrono: 44,
      pieInfo: 'PIE',
      sepDetail:
        'Matemática 5º a 8º (24h), Cs. Naturales 5º a 8º (16h), Orientación 6º (1h). Se ubican 34h en horario (7h pendientes para directiva por talleres simultáneos).',
      nonTeachingDetail: stdNonTeaching,
      color: '#0284c7'
    },
    {
      id: 't_ff',
      initials: 'FF',
      name: 'FABIÁN FIGUEROA',
      specialty: 'JEFATURA 7º AÑO — Lenguaje / Historia',
      maxHours: 38,
      otherLectivasHours: 0,
      sepHours: 0,
      contractChrono: 44,
      pieInfo: 'PIE',
      sepDetail:
        'Lenguaje 5º a 8º (24h), Historia 5º a 8º (16h), Orientación 7º (1h). Se ubican 34h en horario (7h pendientes para directiva por talleres simultáneos).',
      nonTeachingDetail: stdNonTeaching,
      color: '#dc2626'
    },
    {
      id: 't_tc',
      initials: 'TC',
      name: 'TAMARA CAMUS',
      specialty: 'JEFATURA 8º AÑO — Artes / Tecnología',
      maxHours: 25,
      otherLectivasHours: 0,
      sepHours: 0,
      contractChrono: 38,
      pieInfo: 'PIE',
      sepDetail: 'Tecnología 1º a 8º (8h), Artes Visuales 1º a 8º (16h), Orientación 8º (1h).',
      nonTeachingDetail: stdNonTeaching,
      color: '#ea580c'
    },
    {
      id: 't_ap',
      initials: 'AP',
      name: 'ANGELA PETERS',
      specialty: 'INGLÉS (Kº a 8º)',
      maxHours: 24,
      otherLectivasHours: 2,
      sepHours: 0,
      contractChrono: 32,
      pieInfo: '',
      sepDetail: 'Inglés 1º a 4º (8h), Inglés 5º a 8º (16h) + Otras Lectivas: Inglés Kº (2h).',
      nonTeachingDetail: stdNonTeaching,
      color: '#7c3aed'
    },
    {
      id: 't_vm',
      initials: 'VM',
      name: 'VALESKA MARTÍNEZ',
      specialty: 'MÚSICA (1º a 8º)',
      maxHours: 14,
      otherLectivasHours: 0,
      sepHours: 0,
      contractChrono: 26,
      pieInfo: '',
      sepDetail: 'Música 1º a 6º Básico (12h) y Música 7º y 8º Básico (2h).',
      nonTeachingDetail: stdNonTeaching,
      color: '#db2777'
    },
    {
      id: 't_fa',
      initials: 'FA',
      name: 'FRANCISCO AGUILERA',
      specialty: 'EDUCACIÓN FÍSICA (Kº a 8º — 26 hrs)',
      maxHours: 24,
      otherLectivasHours: 2,
      sepHours: 0,
      contractChrono: 35,
      pieInfo: '',
      sepDetail:
        '26 hrs de Kº a 8º: Ed. Física 1º a 4º (16h), 5º a 8º (8h) + Ed. Física Kº (2h). Con co-docencia DANI (SEP) de 1º a 7º.',
      nonTeachingDetail: stdNonTeaching,
      color: '#0d9488'
    },
    {
      id: 't_dani',
      initials: 'DAN',
      name: 'DANI (SEP)',
      specialty: 'APOYO SEP EDUCACIÓN FÍSICA (1º a 7º)',
      maxHours: 22,
      otherLectivasHours: 0,
      sepHours: 0,
      contractChrono: 30,
      pieInfo: 'SEP',
      sepDetail: 'Co-docencia / Apoyo SEP en el mismo bloque junto a Francisco Aguilera en Ed. Física: 1º a 4º (16h) y 5º a 7º (6h).',
      nonTeachingDetail: stdNonTeaching,
      color: '#14b8a6'
    },
    {
      id: 't_ps',
      initials: 'PS',
      name: 'PEDRO SILVA',
      specialty: 'RELIGIÓN / MATEMÁTICA',
      maxHours: 22,
      otherLectivasHours: 0,
      sepHours: 0,
      contractChrono: 38,
      pieInfo: '',
      sepDetail: 'Matemática 4º Básico (6h) + Religión 1º a 8º Básico (16h).',
      nonTeachingDetail: stdNonTeaching,
      color: '#ca8a04'
    },
    {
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
      sepDetail: 'Taller Electivo Martes y Taller Rotativo Jueves (1º a 4º: 11:55-13:25 [2h]; 5º a 8º: 14:10-15:40 [2h]).',
      nonTeachingDetail: '',
      color: '#64748b'
    }
  ];

  const courses = [
    { id: 'c1', short: '1º', name: '1º Año Básico', headTeacherId: 't_kh', assistantName: 'Mary' },
    { id: 'c2', short: '2º', name: '2º Año Básico', headTeacherId: 't_ml', assistantName: 'Karina' },
    { id: 'c3', short: '3º', name: '3º Año Básico', headTeacherId: 't_dj', assistantName: 'Jeny' },
    { id: 'c4', short: '4º', name: '4º Año Básico', headTeacherId: 't_ac', assistantName: '' },
    { id: 'c5', short: '5º', name: '5º Año Básico', headTeacherId: 't_ro', assistantName: '' },
    { id: 'c6', short: '6º', name: '6º Año Básico', headTeacherId: 't_mp', assistantName: '' },
    { id: 'c7', short: '7º', name: '7º Año Básico', headTeacherId: 't_ff', assistantName: '' },
    { id: 'c8', short: '8º', name: '8º Año Básico', headTeacherId: 't_tc', assistantName: '' }
  ];

  const coursePlans2027 = {
    c1: [
      { shortCode: 'LENG', subject: 'LENGUAJE Y COMUNICACIÓN', teacherId: 't_kh', hoursPerWeek: 8 },
      { shortCode: 'ING', subject: 'INGLÉS', teacherId: 't_ap', hoursPerWeek: 2 },
      { shortCode: 'MAT', subject: 'MATEMÁTICA', teacherId: 't_kh', hoursPerWeek: 6 },
      { shortCode: 'HIST', subject: 'HISTORIA, GEO. Y CS. SOCIALES', teacherId: 't_kh', hoursPerWeek: 3 },
      { shortCode: 'CN', subject: 'CIENCIAS NATURALES', teacherId: 't_kh', hoursPerWeek: 3 },
      { shortCode: 'TEC', subject: 'TECNOLOGÍA', teacherId: 't_tc', hoursPerWeek: 1 },
      { shortCode: 'ART', subject: 'ARTES VISUALES', teacherId: 't_tc', hoursPerWeek: 2 },
      { shortCode: 'MUS', subject: 'MÚSICA', teacherId: 't_vm', hoursPerWeek: 2 },
      { shortCode: 'EF', subject: 'EDUCACIÓN FÍSICA', teacherId: 't_fa', coTeacherId: 't_dani', hoursPerWeek: 4 },
      { shortCode: 'REL', subject: 'RELIGIÓN', teacherId: 't_ps', hoursPerWeek: 2 },
      { shortCode: 'ORI', subject: 'ORIENTACIÓN', teacherId: 't_kh', hoursPerWeek: 1 },
      { shortCode: 'TE', subject: 'TALLER ELECTIVO', teacherId: 't_taller', hoursPerWeek: 2, fixedDayIndex: 1, preferredPeriodIds: ['p5', 'p6'] },
      { shortCode: 'TR', subject: 'TALLER ROTATIVO', teacherId: 't_taller', hoursPerWeek: 2, fixedDayIndex: 3, preferredPeriodIds: ['p5', 'p6'] }
    ],
    c2: [
      { shortCode: 'LENG', subject: 'LENGUAJE Y COMUNICACIÓN', teacherId: 't_ml', hoursPerWeek: 8 },
      { shortCode: 'ING', subject: 'INGLÉS', teacherId: 't_ap', hoursPerWeek: 2 },
      { shortCode: 'MAT', subject: 'MATEMÁTICA', teacherId: 't_ml', hoursPerWeek: 6 },
      { shortCode: 'HIST', subject: 'HISTORIA, GEO. Y CS. SOCIALES', teacherId: 't_ml', hoursPerWeek: 3 },
      { shortCode: 'CN', subject: 'CIENCIAS NATURALES', teacherId: 't_ml', hoursPerWeek: 3 },
      { shortCode: 'TEC', subject: 'TECNOLOGÍA', teacherId: 't_tc', hoursPerWeek: 1 },
      { shortCode: 'ART', subject: 'ARTES VISUALES', teacherId: 't_tc', hoursPerWeek: 2 },
      { shortCode: 'MUS', subject: 'MÚSICA', teacherId: 't_vm', hoursPerWeek: 2 },
      { shortCode: 'EF', subject: 'EDUCACIÓN FÍSICA', teacherId: 't_fa', coTeacherId: 't_dani', hoursPerWeek: 4 },
      { shortCode: 'REL', subject: 'RELIGIÓN', teacherId: 't_ps', hoursPerWeek: 2 },
      { shortCode: 'ORI', subject: 'ORIENTACIÓN', teacherId: 't_ml', hoursPerWeek: 1 },
      { shortCode: 'TE', subject: 'TALLER ELECTIVO', teacherId: 't_taller', hoursPerWeek: 2, fixedDayIndex: 1, preferredPeriodIds: ['p5', 'p6'] },
      { shortCode: 'TR', subject: 'TALLER ROTATIVO', teacherId: 't_taller', hoursPerWeek: 2, fixedDayIndex: 3, preferredPeriodIds: ['p5', 'p6'] }
    ],
    c3: [
      { shortCode: 'LENG', subject: 'LENGUAJE Y COMUNICACIÓN', teacherId: 't_dj', hoursPerWeek: 8 },
      { shortCode: 'ING', subject: 'INGLÉS', teacherId: 't_ap', hoursPerWeek: 2 },
      { shortCode: 'MAT', subject: 'MATEMÁTICA', teacherId: 't_dj', hoursPerWeek: 6 },
      { shortCode: 'HIST', subject: 'HISTORIA, GEO. Y CS. SOCIALES', teacherId: 't_dj', hoursPerWeek: 3 },
      { shortCode: 'CN', subject: 'CIENCIAS NATURALES', teacherId: 't_dj', hoursPerWeek: 3 },
      { shortCode: 'TEC', subject: 'TECNOLOGÍA', teacherId: 't_tc', hoursPerWeek: 1 },
      { shortCode: 'ART', subject: 'ARTES VISUALES', teacherId: 't_tc', hoursPerWeek: 2 },
      { shortCode: 'MUS', subject: 'MÚSICA', teacherId: 't_vm', hoursPerWeek: 2 },
      { shortCode: 'EF', subject: 'EDUCACIÓN FÍSICA', teacherId: 't_fa', coTeacherId: 't_dani', hoursPerWeek: 4 },
      { shortCode: 'REL', subject: 'RELIGIÓN', teacherId: 't_ps', hoursPerWeek: 2 },
      { shortCode: 'ORI', subject: 'ORIENTACIÓN', teacherId: 't_dj', hoursPerWeek: 1 },
      { shortCode: 'TE', subject: 'TALLER ELECTIVO', teacherId: 't_taller', hoursPerWeek: 2, fixedDayIndex: 1, preferredPeriodIds: ['p5', 'p6'] },
      { shortCode: 'TR', subject: 'TALLER ROTATIVO', teacherId: 't_taller', hoursPerWeek: 2, fixedDayIndex: 3, preferredPeriodIds: ['p5', 'p6'] }
    ],
    c4: [
      { shortCode: 'LENG', subject: 'LENGUAJE Y COMUNICACIÓN', teacherId: 't_ac', hoursPerWeek: 8 },
      { shortCode: 'ING', subject: 'INGLÉS', teacherId: 't_ap', hoursPerWeek: 2 },
      { shortCode: 'MAT', subject: 'MATEMÁTICA', teacherId: 't_ps', hoursPerWeek: 6 },
      { shortCode: 'HIST', subject: 'HISTORIA, GEO. Y CS. SOCIALES', teacherId: 't_ac', hoursPerWeek: 3 },
      { shortCode: 'CN', subject: 'CIENCIAS NATURALES', teacherId: 't_ac', hoursPerWeek: 3 },
      { shortCode: 'TEC', subject: 'TECNOLOGÍA', teacherId: 't_tc', hoursPerWeek: 1 },
      { shortCode: 'ART', subject: 'ARTES VISUALES', teacherId: 't_tc', hoursPerWeek: 2 },
      { shortCode: 'MUS', subject: 'MÚSICA', teacherId: 't_vm', hoursPerWeek: 2 },
      { shortCode: 'EF', subject: 'EDUCACIÓN FÍSICA', teacherId: 't_fa', coTeacherId: 't_dani', hoursPerWeek: 4 },
      { shortCode: 'REL', subject: 'RELIGIÓN', teacherId: 't_ps', hoursPerWeek: 2 },
      { shortCode: 'ORI', subject: 'ORIENTACIÓN', teacherId: 't_ac', hoursPerWeek: 1 },
      { shortCode: 'TE', subject: 'TALLER ELECTIVO', teacherId: 't_taller', hoursPerWeek: 2, fixedDayIndex: 1, preferredPeriodIds: ['p5', 'p6'] },
      { shortCode: 'TR', subject: 'TALLER ROTATIVO', teacherId: 't_taller', hoursPerWeek: 2, fixedDayIndex: 3, preferredPeriodIds: ['p5', 'p6'] }
    ],
    c5: [
      { shortCode: 'LENG', subject: 'LENGUAJE Y COMUNICACIÓN', teacherId: 't_ff', hoursPerWeek: 6 },
      { shortCode: 'ING', subject: 'INGLÉS', teacherId: 't_ap', hoursPerWeek: 4 },
      { shortCode: 'MAT', subject: 'MATEMÁTICA', teacherId: 't_mp', hoursPerWeek: 6 },
      { shortCode: 'HIST', subject: 'HISTORIA, GEO. Y CS. SOCIALES', teacherId: 't_ff', hoursPerWeek: 4 },
      { shortCode: 'CN', subject: 'CIENCIAS NATURALES', teacherId: 't_mp', hoursPerWeek: 4 },
      { shortCode: 'TEC', subject: 'TECNOLOGÍA', teacherId: 't_tc', hoursPerWeek: 1 },
      { shortCode: 'ART', subject: 'ARTES VISUALES', teacherId: 't_tc', hoursPerWeek: 2 },
      { shortCode: 'MUS', subject: 'MÚSICA', teacherId: 't_vm', hoursPerWeek: 2 },
      { shortCode: 'EF', subject: 'EDUCACIÓN FÍSICA', teacherId: 't_fa', coTeacherId: 't_dani', hoursPerWeek: 2 },
      { shortCode: 'REL', subject: 'RELIGIÓN', teacherId: 't_ps', hoursPerWeek: 2 },
      { shortCode: 'ORI', subject: 'ORIENTACIÓN', teacherId: 't_ro', hoursPerWeek: 1 },
      { shortCode: 'TE', subject: 'TALLER ELECTIVO', teacherId: 't_taller', hoursPerWeek: 2, fixedDayIndex: 1, preferredPeriodIds: ['p7', 'p8'] },
      { shortCode: 'TR', subject: 'TALLER ROTATIVO', teacherId: 't_taller', hoursPerWeek: 2, fixedDayIndex: 3, preferredPeriodIds: ['p7', 'p8'] }
    ],
    c6: [
      { shortCode: 'LENG', subject: 'LENGUAJE Y COMUNICACIÓN', teacherId: 't_ff', hoursPerWeek: 6 },
      { shortCode: 'ING', subject: 'INGLÉS', teacherId: 't_ap', hoursPerWeek: 4 },
      { shortCode: 'MAT', subject: 'MATEMÁTICA', teacherId: 't_mp', hoursPerWeek: 6 },
      { shortCode: 'HIST', subject: 'HISTORIA, GEO. Y CS. SOCIALES', teacherId: 't_ff', hoursPerWeek: 4 },
      { shortCode: 'CN', subject: 'CIENCIAS NATURALES', teacherId: 't_mp', hoursPerWeek: 4 },
      { shortCode: 'TEC', subject: 'TECNOLOGÍA', teacherId: 't_tc', hoursPerWeek: 1 },
      { shortCode: 'ART', subject: 'ARTES VISUALES', teacherId: 't_tc', hoursPerWeek: 2 },
      { shortCode: 'MUS', subject: 'MÚSICA', teacherId: 't_vm', hoursPerWeek: 2 },
      { shortCode: 'EF', subject: 'EDUCACIÓN FÍSICA', teacherId: 't_fa', coTeacherId: 't_dani', hoursPerWeek: 2 },
      { shortCode: 'REL', subject: 'RELIGIÓN', teacherId: 't_ps', hoursPerWeek: 2 },
      { shortCode: 'ORI', subject: 'ORIENTACIÓN', teacherId: 't_mp', hoursPerWeek: 1 },
      { shortCode: 'TE', subject: 'TALLER ELECTIVO', teacherId: 't_taller', hoursPerWeek: 2, fixedDayIndex: 1, preferredPeriodIds: ['p7', 'p8'] },
      { shortCode: 'TR', subject: 'TALLER ROTATIVO', teacherId: 't_taller', hoursPerWeek: 2, fixedDayIndex: 3, preferredPeriodIds: ['p7', 'p8'] }
    ],
    c7: [
      { shortCode: 'LENG', subject: 'LENGUAJE Y COMUNICACIÓN', teacherId: 't_ff', hoursPerWeek: 6 },
      { shortCode: 'ING', subject: 'INGLÉS', teacherId: 't_ap', hoursPerWeek: 4 },
      { shortCode: 'MAT', subject: 'MATEMÁTICA', teacherId: 't_mp', hoursPerWeek: 6 },
      { shortCode: 'HIST', subject: 'HISTORIA, GEO. Y CS. SOCIALES', teacherId: 't_ff', hoursPerWeek: 4 },
      { shortCode: 'CN', subject: 'CIENCIAS NATURALES', teacherId: 't_mp', hoursPerWeek: 4 },
      { shortCode: 'TEC', subject: 'TECNOLOGÍA', teacherId: 't_tc', hoursPerWeek: 1 },
      { shortCode: 'ART', subject: 'ARTES VISUALES', teacherId: 't_tc', hoursPerWeek: 2 },
      { shortCode: 'MUS', subject: 'MÚSICA', teacherId: 't_vm', hoursPerWeek: 1 },
      { shortCode: 'EF', subject: 'EDUCACIÓN FÍSICA', teacherId: 't_fa', coTeacherId: 't_dani', hoursPerWeek: 2 },
      { shortCode: 'REL', subject: 'RELIGIÓN', teacherId: 't_ps', hoursPerWeek: 2 },
      { shortCode: 'ORI', subject: 'ORIENTACIÓN', teacherId: 't_ff', hoursPerWeek: 1 },
      { shortCode: 'TE', subject: 'TALLER ELECTIVO', teacherId: 't_taller', hoursPerWeek: 2, fixedDayIndex: 1, preferredPeriodIds: ['p7', 'p8'] },
      { shortCode: 'TR', subject: 'TALLER ROTATIVO', teacherId: 't_taller', hoursPerWeek: 2, fixedDayIndex: 3, preferredPeriodIds: ['p7', 'p8'] }
    ],
    c8: [
      { shortCode: 'LENG', subject: 'LENGUAJE Y COMUNICACIÓN', teacherId: 't_ff', hoursPerWeek: 6 },
      { shortCode: 'ING', subject: 'INGLÉS', teacherId: 't_ap', hoursPerWeek: 4 },
      { shortCode: 'MAT', subject: 'MATEMÁTICA', teacherId: 't_mp', hoursPerWeek: 6 },
      { shortCode: 'HIST', subject: 'HISTORIA, GEO. Y CS. SOCIALES', teacherId: 't_ff', hoursPerWeek: 4 },
      { shortCode: 'CN', subject: 'CIENCIAS NATURALES', teacherId: 't_mp', hoursPerWeek: 4 },
      { shortCode: 'TEC', subject: 'TECNOLOGÍA', teacherId: 't_tc', hoursPerWeek: 1 },
      { shortCode: 'ART', subject: 'ARTES VISUALES', teacherId: 't_tc', hoursPerWeek: 2 },
      { shortCode: 'MUS', subject: 'MÚSICA', teacherId: 't_vm', hoursPerWeek: 1 },
      { shortCode: 'EF', subject: 'EDUCACIÓN FÍSICA', teacherId: 't_fa', hoursPerWeek: 2 },
      { shortCode: 'REL', subject: 'RELIGIÓN', teacherId: 't_ps', hoursPerWeek: 2 },
      { shortCode: 'ORI', subject: 'ORIENTACIÓN', teacherId: 't_tc', hoursPerWeek: 1 },
      { shortCode: 'TE', subject: 'TALLER ELECTIVO', teacherId: 't_taller', hoursPerWeek: 2, fixedDayIndex: 1, preferredPeriodIds: ['p7', 'p8'] },
      { shortCode: 'TR', subject: 'TALLER ROTATIVO', teacherId: 't_taller', hoursPerWeek: 2, fixedDayIndex: 3, preferredPeriodIds: ['p7', 'p8'] }
    ]
  };

  const requirements = [];
  if (includeOfficialPlan || includeScheduleAssignments) {
    Object.keys(coursePlans2027).forEach((courseId) => {
      coursePlans2027[courseId].forEach((item) => {
        requirements.push({
          id: `req_${courseId}_${item.shortCode}`,
          courseId,
          shortCode: item.shortCode,
          subject: item.subject,
          teacherId: item.teacherId,
          secondTeacherId: null,
          coTeacherId: item.coTeacherId || null,
          hasConfiguredCoTeacher: Boolean(item.coTeacherId),
          hoursPerWeek: item.hoursPerWeek,
          fixedDayIndex: item.fixedDayIndex ?? null,
          preferredPeriodIds: item.preferredPeriodIds || null,
          room: '',
          isManualPlan: true
        });
      });
    });
  }

  const assignments = {};

  if (includeScheduleAssignments && requirements.length > 0) {
    const teacherById = new Map(teachers.map((t) => [t.id, t]));

    // 19 tramos naturales de 90 minutos entre recreos (evita partir clases de 2h a través de un recreo):
    // Tramo 1: p1+p2 (08:15-09:45), Tramo 2: p3+p4 (10:05-11:35), Tramo 3: p5+p6 (11:55-13:25), Tramo 4: p7+p8 (14:10-15:40, Lun-Jue)
    const TRAMO_PAIRS = [
      ['p1', 'p2'],
      ['p3', 'p4'],
      ['p5', 'p6'],
      ['p7', 'p8']
    ];
    const windows = [];
    for (let day = 0; day < 5; day++) {
      const maxT = day === 4 ? 3 : 4;
      for (let t = 0; t < maxT; t++) {
        windows.push({ day, t, pA: TRAMO_PAIRS[t][0], pB: TRAMO_PAIRS[t][1] });
      }
    }

    // Calcular tope físico real por docente según talleres simultáneos de sus cursos (ej. 5º-8º tienen 4 bloques simultáneos de taller -> máx. 34h)
    const schedHoursByReqId = new Map();
    requirements.forEach((r) => schedHoursByReqId.set(r.id, Number(r.hoursPerWeek || 0)));

    const fixedSlotByCourse = new Set();
    requirements
      .filter((r) => r.fixedDayIndex !== undefined && r.fixedDayIndex !== null && Array.isArray(r.preferredPeriodIds))
      .forEach((r) => {
        r.preferredPeriodIds.forEach((pid) => fixedSlotByCourse.add(`${r.courseId}__${Number(r.fixedDayIndex)}__${pid}`));
      });

    const coursesOfTeacher = {};
    const plannedOfTeacher = {};
    requirements.forEach((r) => {
      [r.teacherId, r.coTeacherId].filter(Boolean).forEach((tid) => {
        if (teacherById.get(tid)?.isMultiCourseWorkshop) return;
        if (!coursesOfTeacher[tid]) coursesOfTeacher[tid] = new Set();
        coursesOfTeacher[tid].add(r.courseId);
        plannedOfTeacher[tid] = (plannedOfTeacher[tid] || 0) + Number(r.hoursPerWeek || 0);
      });
    });

    const maxReachableByTeacher = {};
    Object.keys(coursesOfTeacher).forEach((tid) => {
      const tCourses = Array.from(coursesOfTeacher[tid]);
      let reachable = 0;
      for (const w of windows) {
        if (tCourses.some((cid) => !fixedSlotByCourse.has(`${cid}__${w.day}__${w.pA}`))) reachable++;
        if (tCourses.some((cid) => !fixedSlotByCourse.has(`${cid}__${w.day}__${w.pB}`))) reachable++;
      }
      maxReachableByTeacher[tid] = Math.min(38, reachable);
    });

    // Si Manuel (t_mp) y Fabián (t_ff) superan los 34 bloques físicos de 2º ciclo (41h -> sobran 7h c/u),
    // ubicar sus 34h máximas posibles dejando pendientes en blanco 7h de Historia y 7h de Ciencias repartidas en tramos limpios de 90 min
    if ((plannedOfTeacher.t_ff || 0) > (maxReachableByTeacher.t_ff || 38)) {
      const ffCut = { req_c5_HIST: 2, req_c6_HIST: 2, req_c7_HIST: 2, req_c8_HIST: 1 };
      Object.keys(ffCut).forEach((rid) => {
        if (schedHoursByReqId.has(rid)) schedHoursByReqId.set(rid, Math.max(0, schedHoursByReqId.get(rid) - ffCut[rid]));
      });
    }
    if ((plannedOfTeacher.t_mp || 0) > (maxReachableByTeacher.t_mp || 38)) {
      const mpCut = { req_c5_CN: 2, req_c6_CN: 2, req_c7_CN: 1, req_c8_CN: 2 };
      Object.keys(mpCut).forEach((rid) => {
        if (schedHoursByReqId.has(rid)) schedHoursByReqId.set(rid, Math.max(0, schedHoursByReqId.get(rid) - mpCut[rid]));
      });
    }

    // Descomponer cada curso en bloques de 90 min (ramos pares en [R, R] y horas impares agrupadas en [R1, R2], ej. HIST+TEC, CN+ORI, TEC+ORI)
    const courseBlocks = {};
    for (const c of courses) {
      const creqs = requirements.filter((r) => r.courseId === c.id);
      const blocks = [];
      const singles = [];

      for (const r of creqs) {
        const effHours = schedHoursByReqId.get(r.id) ?? r.hoursPerWeek;
        if (effHours <= 0) continue;
        const pairs = Math.floor(effHours / 2);
        const rem = effHours % 2;
        if (r.fixedDayIndex !== undefined && r.fixedDayIndex !== null) {
          const pref = Array.isArray(r.preferredPeriodIds) ? r.preferredPeriodIds : [];
          for (let i = 0; i < pairs; i++) {
            const subPref = pref.slice(i * 2, i * 2 + 2);
            blocks.push({
              courseId: c.id,
              reqA: r,
              reqB: r,
              fixedDay: Number(r.fixedDayIndex),
              prefPair: subPref.length === 2 ? subPref : null,
              isSplitSingle: false
            });
          }
        } else {
          for (let i = 0; i < pairs; i++) {
            blocks.push({ courseId: c.id, reqA: r, reqB: r, fixedDay: null, prefPair: null, isSplitSingle: false });
          }
        }
        if (rem === 1) singles.push(r);
      }

      const orderPriority = ['HIST', 'TEC', 'CN', 'ORI', 'MUS'];
      singles.sort((a, b) => orderPriority.indexOf(a.shortCode) - orderPriority.indexOf(b.shortCode));
      if (singles.length === 4 && singles.some((s) => s.shortCode === 'MUS')) {
        const tec = singles.find((s) => s.shortCode === 'TEC');
        const ori = singles.find((s) => s.shortCode === 'ORI');
        const others = singles.filter((s) => s !== tec && s !== ori);
        blocks.push({
          courseId: c.id,
          reqA: others[0],
          reqB: others[1],
          fixedDay: null,
          prefPair: null,
          isSplitSingle: true
        });
        blocks.push({
          courseId: c.id,
          reqA: tec,
          reqB: ori,
          fixedDay: null,
          prefPair: null,
          isSplitSingle: true
        });
      } else {
        for (let i = 0; i + 1 < singles.length; i += 2) {
          blocks.push({
            courseId: c.id,
            reqA: singles[i],
            reqB: singles[i + 1],
            fixedDay: null,
            prefPair: null,
            isSplitSingle: true
          });
        }
      }
      courseBlocks[c.id] = blocks;
    }

    const placedWindow = {};
    const busyMap = new Map();

    const addSingle = (courseId, day, pid, req) => {
      const a = {
        courseId,
        dayIndex: day,
        periodId: pid,
        reqId: req.id,
        teacherId: req.teacherId,
        coTeacherId: req.coTeacherId || null,
        subject: req.subject,
        shortCode: req.shortCode,
        room: req.room || ''
      };
      assignments[`${courseId}__${day}__${pid}`] = a;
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

    const removeSingle = (courseId, day, pid) => {
      const k = `${courseId}__${day}__${pid}`;
      const a = assignments[k];
      if (!a) return;
      delete assignments[k];
      [a.teacherId, a.coTeacherId].filter(Boolean).forEach((tid) => {
        if (teacherById.get(tid)?.isMultiCourseWorkshop) return;
        const bk = `${tid}__${day}__${pid}`;
        const arr = busyMap.get(bk);
        if (arr) {
          const idx = arr.indexOf(a);
          if (idx >= 0) arr.splice(idx, 1);
        }
      });
    };

    const putWindowBlock = (w, block, swapped = false) => {
      const r1 = swapped ? block.reqB : block.reqA;
      const r2 = swapped ? block.reqA : block.reqB;
      placedWindow[`${block.courseId}__${w.day}__${w.t}`] = { block, swapped, w };
      addSingle(block.courseId, w.day, w.pA, r1);
      addSingle(block.courseId, w.day, w.pB, r2);
    };

    const clearWindowBlock = (courseId, w) => {
      const wk = `${courseId}__${w.day}__${w.t}`;
      const cur = placedWindow[wk];
      if (!cur) return null;
      delete placedWindow[wk];
      removeSingle(courseId, w.day, w.pA);
      removeSingle(courseId, w.day, w.pB);
      return cur.block;
    };

    const getClashesAt = (req, day, pid, ignoreCourse) => {
      const res = [];
      [req.teacherId, req.coTeacherId].filter(Boolean).forEach((tid) => {
        if (teacherById.get(tid)?.isMultiCourseWorkshop) return;
        const arr = busyMap.get(`${tid}__${day}__${pid}`) || [];
        for (const a of arr) {
          if (a.courseId !== ignoreCourse) res.push(a);
        }
      });
      return res;
    };

    const plannedLoadByTeacher = {};
    requirements.forEach((r) => {
      const eff = schedHoursByReqId.get(r.id) ?? Number(r.hoursPerWeek || 0);
      [r.teacherId, r.coTeacherId].filter(Boolean).forEach((tid) => {
        plannedLoadByTeacher[tid] = (plannedLoadByTeacher[tid] || 0) + eff;
      });
    });

    // 1. Fijar talleres de día fijo (Martes TE y Jueves TR) en sus tramos de 90 min
    const unplaced = [];
    for (const c of courses) {
      for (const b of courseBlocks[c.id]) {
        if (b.fixedDay !== null) {
          const candW =
            windows.find((w) => w.day === b.fixedDay && b.prefPair && w.pA === b.prefPair[0] && w.pB === b.prefPair[1]) ||
            windows.find((w) => w.day === b.fixedDay && !placedWindow[`${c.id}__${w.day}__${w.t}`]);
          if (candW) putWindowBlock(candW, b, false);
        } else {
          unplaced.push(b);
        }
      }
    }

    const blockMaxLoad = (b) => {
      const ids = [b.reqA.teacherId, b.reqA.coTeacherId, b.reqB.teacherId, b.reqB.coTeacherId].filter(Boolean);
      return Math.max(...ids.map((id) => plannedLoadByTeacher[id] || 0));
    };
    unplaced.sort((a, b) => blockMaxLoad(b) - blockMaxLoad(a));

    // Puntaje pedagógico: Lenguaje y Matemática en la mañana (Tramos 1-2), bloques 1h+1h y artístico-culturales en Tramos 3-4, sin repetir ramo en el día
    const windowPrefScore = (block, w) => {
      const isFirstCycle = ['c1', 'c2', 'c3', 'c4'].includes(block.courseId);
      const codes = [block.reqA.shortCode, block.reqB.shortCode];
      let score = 0;

      for (let t = 0; t < 4; t++) {
        if (t === w.t) continue;
        const ex = placedWindow[`${block.courseId}__${w.day}__${t}`];
        if (!ex) continue;
        if (codes.includes(ex.block.reqA.shortCode) || codes.includes(ex.block.reqB.shortCode)) {
          score += 400;
        }
      }

      if (codes[0] === 'LENG' || codes[0] === 'MAT') {
        score += isFirstCycle ? (w.t <= 1 ? w.t * 5 : 90 + w.t * 20) : w.t <= 1 ? w.t * 5 : w.t === 2 ? 20 : 55;
      } else if (block.isSplitSingle) {
        score += isFirstCycle ? (w.t >= 2 ? 0 : 220) : w.t >= 1 ? 0 : 40;
      } else if (['ART', 'MUS', 'REL', 'EF'].includes(codes[0])) {
        score += isFirstCycle
          ? codes[0] === 'EF'
            ? w.t * 5
            : w.t >= 2
            ? 0
            : w.t === 1
            ? 15
            : 45
          : w.t <= 2
          ? w.t * 4
          : 25;
      } else {
        score += w.t <= 2 ? w.t * 4 : 30;
      }
      return score;
    };

    const tryDirectWindow = (block) => {
      let best = null;
      let bestScore = Infinity;
      const orientations = block.reqA.id === block.reqB.id ? [false] : [false, true];
      for (const w of windows) {
        if (placedWindow[`${block.courseId}__${w.day}__${w.t}`]) continue;
        for (const sw of orientations) {
          const r1 = sw ? block.reqB : block.reqA;
          const r2 = sw ? block.reqA : block.reqB;
          if (getClashesAt(r1, w.day, w.pA, block.courseId).length > 0) continue;
          if (getClashesAt(r2, w.day, w.pB, block.courseId).length > 0) continue;
          const sc = windowPrefScore(block, w);
          if (sc < bestScore) {
            bestScore = sc;
            best = { w, sw };
          }
        }
      }
      if (best) {
        putWindowBlock(best.w, block, best.sw);
        return true;
      }
      return false;
    };

    const queue = [];
    for (const b of unplaced) {
      if (!tryDirectWindow(b)) queue.push(b);
    }

    // 2. Resolución exacta sobre tramos de 90 min con búsqueda tabú determinista
    let seed = 77;
    const rand = (n) => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed % n;
    };
    let iter = 0;
    const tabu = new Map();

    while (queue.length > 0 && iter < 30000) {
      iter++;
      const block = queue.shift();
      if (tryDirectWindow(block)) continue;

      const orientations = block.reqA.id === block.reqB.id ? [false] : [false, true];
      let bestPick = null;
      let bestCost = Infinity;

      for (const w of windows) {
        const wk = `${block.courseId}__${w.day}__${w.t}`;
        const occ = placedWindow[wk];
        if (occ && occ.block.fixedDay !== null) continue;

        for (const sw of orientations) {
          const r1 = sw ? block.reqB : block.reqA;
          const r2 = sw ? block.reqA : block.reqB;
          const cl1 = getClashesAt(r1, w.day, w.pA, block.courseId);
          const cl2 = getClashesAt(r2, w.day, w.pB, block.courseId);

          const clashingWindows = new Map();
          let touchesFixed = false;
          for (const a of [...cl1, ...cl2]) {
            const otherWk = `${a.courseId}__${w.day}__${w.t}`;
            const otherOcc = placedWindow[otherWk];
            if (!otherOcc || otherOcc.block.fixedDay !== null) {
              touchesFixed = true;
              break;
            }
            clashingWindows.set(otherWk, otherOcc);
          }
          if (touchesFixed) continue;

          const evictCount = (occ ? 1 : 0) + clashingWindows.size;
          const bKey = `${block.courseId}:${block.reqA.shortCode}+${block.reqB.shortCode}`;
          const tabuUntil = tabu.get(`${bKey}__${w.day}__${w.t}`) || 0;
          const pref = windowPrefScore(block, w) / 40;
          const cost = evictCount * 14 + pref + (tabuUntil > iter ? 120 : 0) + rand(5);
          if (cost < bestCost) {
            bestCost = cost;
            bestPick = { w, sw, occ, clashingWindows };
          }
        }
      }
      if (!bestPick) continue;

      const { w, sw, occ, clashingWindows } = bestPick;
      if (occ) {
        const eb = clearWindowBlock(block.courseId, w);
        const eKey = `${eb.courseId}:${eb.reqA.shortCode}+${eb.reqB.shortCode}`;
        tabu.set(`${eKey}__${w.day}__${w.t}`, iter + 16);
        queue.push(eb);
      }
      for (const [, otherOcc] of clashingWindows) {
        const eb = clearWindowBlock(otherOcc.block.courseId, otherOcc.w);
        if (eb) {
          const eKey = `${eb.courseId}:${eb.reqA.shortCode}+${eb.reqB.shortCode}`;
          tabu.set(`${eKey}__${w.day}__${w.t}`, iter + 16);
          queue.push(eb);
        }
      }
      putWindowBlock(w, block, sw);
    }

    // 3. Pulido pedagógico intra-curso permutando tramos completos de 90 min (mañana sin huecos, tramos libres en la tarde para directiva)
    const emptyWindowPenalty = (w) => (w.t === 0 ? 180 : w.t === 1 ? 140 : w.t === 2 ? 45 : 0);
    const totalCourseWindowScore = (courseId) => {
      let total = 0;
      for (const w of windows) {
        const occ = placedWindow[`${courseId}__${w.day}__${w.t}`];
        if (occ) {
          if (occ.block.fixedDay === null) total += windowPrefScore(occ.block, w);
        } else {
          total += emptyWindowPenalty(w);
        }
      }
      return total;
    };

    for (const c of courses) {
      for (let pass = 0; pass < 4; pass++) {
        for (let i = 0; i < windows.length; i++) {
          for (let j = i + 1; j < windows.length; j++) {
            const w1 = windows[i];
            const w2 = windows[j];
            const o1 = placedWindow[`${c.id}__${w1.day}__${w1.t}`];
            const o2 = placedWindow[`${c.id}__${w2.day}__${w2.t}`];
            if (!o1 && !o2) continue;
            if ((o1 && o1.block.fixedDay !== null) || (o2 && o2.block.fixedDay !== null)) continue;

            const before = totalCourseWindowScore(c.id);
            if (o1 && o2) {
              const b1 = o1.block;
              const b2 = o2.block;
              const sw1Opts = b1.reqA.id === b1.reqB.id ? [false] : [false, true];
              const sw2Opts = b2.reqA.id === b2.reqB.id ? [false] : [false, true];
              const origSw1 = o1.swapped;
              const origSw2 = o2.swapped;
              clearWindowBlock(c.id, w1);
              clearWindowBlock(c.id, w2);

              let improved = false;
              for (const sw1 of sw1Opts) {
                if (improved) break;
                const r1A = sw1 ? b1.reqB : b1.reqA;
                const r1B = sw1 ? b1.reqA : b1.reqB;
                if (getClashesAt(r1A, w2.day, w2.pA, c.id).length > 0) continue;
                if (getClashesAt(r1B, w2.day, w2.pB, c.id).length > 0) continue;
                for (const sw2 of sw2Opts) {
                  const r2A = sw2 ? b2.reqB : b2.reqA;
                  const r2B = sw2 ? b2.reqA : b2.reqB;
                  if (getClashesAt(r2A, w1.day, w1.pA, c.id).length > 0) continue;
                  if (getClashesAt(r2B, w1.day, w1.pB, c.id).length > 0) continue;

                  putWindowBlock(w2, b1, sw1);
                  putWindowBlock(w1, b2, sw2);
                  if (totalCourseWindowScore(c.id) < before) {
                    improved = true;
                    break;
                  }
                  clearWindowBlock(c.id, w2);
                  clearWindowBlock(c.id, w1);
                }
              }
              if (!improved) {
                putWindowBlock(w1, b1, origSw1);
                putWindowBlock(w2, b2, origSw2);
              }
            } else {
              // Mover un bloque hacia un tramo vacío si mejora el orden (ej. cubrir mañana y dejar libre la tarde para directiva)
              const srcW = o1 ? w1 : w2;
              const dstW = o1 ? w2 : w1;
              const srcOcc = o1 || o2;
              const b = srcOcc.block;
              const origSw = srcOcc.swapped;
              const swOpts = b.reqA.id === b.reqB.id ? [false] : [false, true];
              clearWindowBlock(c.id, srcW);
              let moved = false;
              for (const sw of swOpts) {
                const rA = sw ? b.reqB : b.reqA;
                const rB = sw ? b.reqA : b.reqB;
                if (getClashesAt(rA, dstW.day, dstW.pA, c.id).length > 0) continue;
                if (getClashesAt(rB, dstW.day, dstW.pB, c.id).length > 0) continue;
                putWindowBlock(dstW, b, sw);
                if (totalCourseWindowScore(c.id) < before) {
                  moved = true;
                  break;
                }
                clearWindowBlock(c.id, dstW);
              }
              if (!moved) putWindowBlock(srcW, b, origSw);
            }
          }
        }
      }
    }
  }

  return {
    teachers,
    courses,
    periods,
    requirements,
    assignments,
    teacherUnavailable: {}
  };
}

function getInstitutional2027Data(includeOfficialPlan = true, includeScheduleAssignments = false) {
  return getInstitutionalBaseData(includeScheduleAssignments, includeOfficialPlan);
}

function getDefaultDataForYear(year, includeScheduleAssignments = true) {
  return getInstitutionalBaseData(includeScheduleAssignments, true);
}
