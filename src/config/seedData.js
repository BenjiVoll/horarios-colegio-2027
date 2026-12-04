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
      maxHours: 41,
      otherLectivasHours: 0,
      sepHours: 0,
      contractChrono: 44,
      pieInfo: 'PIE',
      sepDetail:
        'Matemática 5º a 8º (24h), Cs. Naturales 5º a 8º (16h), Orientación 6º (1h). Observación: suma 41h pedag. (jornada tiene 38 bloques).',
      nonTeachingDetail: stdNonTeaching,
      color: '#0284c7'
    },
    {
      id: 't_ff',
      initials: 'FF',
      name: 'FABIÁN FIGUEROA',
      specialty: 'JEFATURA 7º AÑO — Lenguaje / Historia',
      maxHours: 41,
      otherLectivasHours: 0,
      sepHours: 0,
      contractChrono: 44,
      pieInfo: 'PIE',
      sepDetail:
        'Lenguaje 5º a 8º (24h), Historia 5º a 8º (16h), Orientación 7º (1h). Observación: suma 41h pedag. (jornada tiene 38 bloques).',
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
      maxHours: 36,
      otherLectivasHours: 0,
      sepHours: 0,
      contractChrono: 36,
      pieInfo: 'Simultáneo por Ciclo',
      isMultiCourseWorkshop: true,
      sepDetail: 'Taller Electivo Martes (1º a 4º: 2h, 5º a 8º: 4h) y Taller Rotativo Jueves (1º a 8º: 2h).',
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
      { shortCode: 'TE', subject: 'TALLER ELECTIVO', teacherId: 't_taller', hoursPerWeek: 4, fixedDayIndex: 1, preferredPeriodIds: ['p5', 'p6', 'p7', 'p8'] },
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
      { shortCode: 'TE', subject: 'TALLER ELECTIVO', teacherId: 't_taller', hoursPerWeek: 4, fixedDayIndex: 1, preferredPeriodIds: ['p5', 'p6', 'p7', 'p8'] },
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
      { shortCode: 'TE', subject: 'TALLER ELECTIVO', teacherId: 't_taller', hoursPerWeek: 4, fixedDayIndex: 1, preferredPeriodIds: ['p5', 'p6', 'p7', 'p8'] },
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
      { shortCode: 'TE', subject: 'TALLER ELECTIVO', teacherId: 't_taller', hoursPerWeek: 4, fixedDayIndex: 1, preferredPeriodIds: ['p5', 'p6', 'p7', 'p8'] },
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
    const classPeriods = periods.filter((p) => p.type !== 'break');
    const teacherById = new Map(teachers.map((t) => [t.id, t]));
    const plannedLoadByTeacher = {};
    const coursesByTeacher = {};

    requirements.forEach((r) => {
      [r.teacherId, r.coTeacherId].filter(Boolean).forEach((tid) => {
        plannedLoadByTeacher[tid] = (plannedLoadByTeacher[tid] || 0) + Number(r.hoursPerWeek || 0);
        if (!coursesByTeacher[tid]) coursesByTeacher[tid] = new Set();
        coursesByTeacher[tid].add(r.courseId);
      });
    });

    const isSlotDisabled = (period, dayIdx) =>
      period.type === 'break' || (dayIdx === 4 && period.type === 'class_mon_thu');

    const hasTeacherClash = (tid, dayIdx, periodId, ignoreCourseId) => {
      if (!tid) return false;
      const tObj = teacherById.get(tid);
      if (tObj && tObj.isMultiCourseWorkshop) return false;
      for (const k in assignments) {
        const a = assignments[k];
        if (
          (a.teacherId === tid || a.coTeacherId === tid) &&
          a.dayIndex === dayIdx &&
          a.periodId === periodId &&
          a.courseId !== ignoreCourseId
        ) {
          return true;
        }
      }
      return false;
    };

    const teacherHasSlotAt = (tid, dayIdx, periodId) => {
      for (const k in assignments) {
        const a = assignments[k];
        if ((a.teacherId === tid || a.coTeacherId === tid) && a.dayIndex === dayIdx && a.periodId === periodId) {
          return true;
        }
      }
      return false;
    };

    const countAssignedForReq = (reqId) => {
      let c = 0;
      for (const k in assignments) {
        if (assignments[k].reqId === reqId) c++;
      }
      return c;
    };

    const placeUpTo = (req, limit) => {
      let placed = 0;
      const hasFixedDay = req.fixedDayIndex !== undefined && req.fixedDayIndex !== null;
      const fixedDay = hasFixedDay ? Number(req.fixedDayIndex) : null;
      const tObj = teacherById.get(req.teacherId);

      while (placed < limit && countAssignedForReq(req.id) < req.hoursPerWeek) {
        let best = null;
        let bestScore = Infinity;

        for (let dIdx = 0; dIdx < 5; dIdx++) {
          if (hasFixedDay && dIdx !== fixedDay) continue;

          let sameSubjDay = 0;
          let totalCourseDay = 0;
          classPeriods.forEach((cp) => {
            const ex = assignments[`${req.courseId}__${dIdx}__${cp.id}`];
            if (ex) {
              totalCourseDay++;
              if (ex.reqId === req.id) sameSubjDay++;
            }
          });

          for (let pIdx = 0; pIdx < classPeriods.length; pIdx++) {
            const period = classPeriods[pIdx];
            if (isSlotDisabled(period, dIdx)) continue;
            const sKey = `${req.courseId}__${dIdx}__${period.id}`;
            if (assignments[sKey]) continue;

            if (hasTeacherClash(req.teacherId, dIdx, period.id, req.courseId)) continue;
            if (req.coTeacherId && hasTeacherClash(req.coTeacherId, dIdx, period.id, req.courseId)) continue;

            let adjBonus = 0;
            const prevP = classPeriods[pIdx - 1];
            const nextP = classPeriods[pIdx + 1];
            if (prevP) {
              const prevA = assignments[`${req.courseId}__${dIdx}__${prevP.id}`];
              if (prevA && prevA.reqId === req.id && (sameSubjDay === 1 || hasFixedDay)) adjBonus = -45;
            }
            if (!adjBonus && nextP) {
              const nextA = assignments[`${req.courseId}__${dIdx}__${nextP.id}`];
              if (nextA && nextA.reqId === req.id && (sameSubjDay === 1 || hasFixedDay)) adjBonus = -45;
            }

            const prefBonus =
              Array.isArray(req.preferredPeriodIds) && req.preferredPeriodIds.includes(period.id) ? -160 : 0;

            let gapScore = 0;
            if (tObj && !tObj.isMultiCourseWorkshop) {
              const prevBusy = prevP && teacherHasSlotAt(req.teacherId, dIdx, prevP.id);
              const nextBusy = nextP && teacherHasSlotAt(req.teacherId, dIdx, nextP.id);
              const anyToday = classPeriods.some(
                (cp) => !isSlotDisabled(cp, dIdx) && teacherHasSlotAt(req.teacherId, dIdx, cp.id)
              );
              if (prevBusy || nextBusy) gapScore = -30;
              else if (anyToday) gapScore = 25;
            }

            const maxSameDay = hasFixedDay ? Math.max(2, req.hoursPerWeek) : 2;
            const score =
              (sameSubjDay >= maxSameDay ? 500 : 0) +
              (hasFixedDay ? 0 : sameSubjDay * 80) +
              totalCourseDay * 3 +
              pIdx +
              adjBonus +
              prefBonus +
              gapScore;

            if (score < bestScore) {
              bestScore = score;
              best = { dayIndex: dIdx, periodId: period.id };
            }
          }
        }

        if (!best) break;
        assignments[`${req.courseId}__${best.dayIndex}__${best.periodId}`] = {
          courseId: req.courseId,
          dayIndex: best.dayIndex,
          periodId: best.periodId,
          reqId: req.id,
          teacherId: req.teacherId,
          coTeacherId: req.coTeacherId || null,
          subject: req.subject,
          shortCode: req.shortCode,
          room: ''
        };
        placed++;
      }
    };

    // 1. Fijar primero talleres con día fijo (Martes TE, Jueves TR)
    requirements
      .filter((r) => r.fixedDayIndex !== undefined && r.fixedDayIndex !== null)
      .forEach((r) => placeUpTo(r, r.hoursPerWeek));

    // 2. Especialistas que atienden múltiples cursos en rondas equitativas de 2 bloques
    const sharedReqs = requirements
      .filter((r) => {
        if (r.fixedDayIndex !== undefined && r.fixedDayIndex !== null) return false;
        const t = teacherById.get(r.teacherId);
        if (t && t.isMultiCourseWorkshop) return false;
        return (
          (coursesByTeacher[r.teacherId]?.size || 0) > 1 ||
          (r.coTeacherId && (coursesByTeacher[r.coTeacherId]?.size || 0) > 1)
        );
      })
      .sort((a, b) => (plannedLoadByTeacher[b.teacherId] || 0) - (plannedLoadByTeacher[a.teacherId] || 0));

    for (let round = 0; round < 5; round++) {
      sharedReqs.forEach((r) => placeUpTo(r, 2));
    }

    // 3. Completar todos los ramos restantes (jefaturas de curso único llenan 100% de huecos)
    requirements
      .slice()
      .sort((a, b) => b.hoursPerWeek - a.hoursPerWeek)
      .forEach((r) => placeUpTo(r, r.hoursPerWeek));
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
