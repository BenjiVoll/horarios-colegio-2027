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
        'Matemática 5º a 8º (24h), Cs. Naturales 5º, 6º y 8º (9h) + 7º (4h), Orientación 6º (1h).',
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
        'Lenguaje 5º a 8º (24h), Historia 5º a 7º (9h) + 8º (4h), Orientación 7º (1h).',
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
      { shortCode: 'HIST', subject: 'HISTORIA, GEO. Y CS. SOCIALES', teacherId: 't_ff', hoursPerWeek: 3 },
      { shortCode: 'CN', subject: 'CIENCIAS NATURALES', teacherId: 't_mp', hoursPerWeek: 3 },
      { shortCode: 'TEC', subject: 'TECNOLOGÍA', teacherId: 't_tc', hoursPerWeek: 1 },
      { shortCode: 'ART', subject: 'ARTES VISUALES', teacherId: 't_tc', hoursPerWeek: 2 },
      { shortCode: 'MUS', subject: 'MÚSICA', teacherId: 't_vm', hoursPerWeek: 2 },
      { shortCode: 'EF', subject: 'EDUCACIÓN FÍSICA', teacherId: 't_fa', coTeacherId: 't_dani', hoursPerWeek: 2 },
      { shortCode: 'REL', subject: 'RELIGIÓN', teacherId: 't_ps', hoursPerWeek: 2 },
      { shortCode: 'ORI', subject: 'ORIENTACIÓN', teacherId: 't_ro', hoursPerWeek: 1 },
      { shortCode: 'TE', subject: 'TALLER ELECTIVO', teacherId: 't_taller', hoursPerWeek: 4, fixedDayIndex: 1, preferredPeriodIds: ['p1', 'p2', 'p3', 'p4'] },
      { shortCode: 'TR', subject: 'TALLER ROTATIVO', teacherId: 't_taller', hoursPerWeek: 2, fixedDayIndex: 3, preferredPeriodIds: ['p5', 'p6'] }
    ],
    c6: [
      { shortCode: 'LENG', subject: 'LENGUAJE Y COMUNICACIÓN', teacherId: 't_ff', hoursPerWeek: 6 },
      { shortCode: 'ING', subject: 'INGLÉS', teacherId: 't_ap', hoursPerWeek: 4 },
      { shortCode: 'MAT', subject: 'MATEMÁTICA', teacherId: 't_mp', hoursPerWeek: 6 },
      { shortCode: 'HIST', subject: 'HISTORIA, GEO. Y CS. SOCIALES', teacherId: 't_ff', hoursPerWeek: 3 },
      { shortCode: 'CN', subject: 'CIENCIAS NATURALES', teacherId: 't_mp', hoursPerWeek: 3 },
      { shortCode: 'TEC', subject: 'TECNOLOGÍA', teacherId: 't_tc', hoursPerWeek: 1 },
      { shortCode: 'ART', subject: 'ARTES VISUALES', teacherId: 't_tc', hoursPerWeek: 2 },
      { shortCode: 'MUS', subject: 'MÚSICA', teacherId: 't_vm', hoursPerWeek: 2 },
      { shortCode: 'EF', subject: 'EDUCACIÓN FÍSICA', teacherId: 't_fa', coTeacherId: 't_dani', hoursPerWeek: 2 },
      { shortCode: 'REL', subject: 'RELIGIÓN', teacherId: 't_ps', hoursPerWeek: 2 },
      { shortCode: 'ORI', subject: 'ORIENTACIÓN', teacherId: 't_mp', hoursPerWeek: 1 },
      { shortCode: 'TE', subject: 'TALLER ELECTIVO', teacherId: 't_taller', hoursPerWeek: 4, fixedDayIndex: 1, preferredPeriodIds: ['p1', 'p2', 'p3', 'p4'] },
      { shortCode: 'TR', subject: 'TALLER ROTATIVO', teacherId: 't_taller', hoursPerWeek: 2, fixedDayIndex: 3, preferredPeriodIds: ['p5', 'p6'] }
    ],
    c7: [
      { shortCode: 'LENG', subject: 'LENGUAJE Y COMUNICACIÓN', teacherId: 't_ff', hoursPerWeek: 6 },
      { shortCode: 'ING', subject: 'INGLÉS', teacherId: 't_ap', hoursPerWeek: 4 },
      { shortCode: 'MAT', subject: 'MATEMÁTICA', teacherId: 't_mp', hoursPerWeek: 6 },
      { shortCode: 'HIST', subject: 'HISTORIA, GEO. Y CS. SOCIALES', teacherId: 't_ff', hoursPerWeek: 3 },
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
      { shortCode: 'CN', subject: 'CIENCIAS NATURALES', teacherId: 't_mp', hoursPerWeek: 3 },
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
    const reqById = new Map(requirements.map((r) => [r.id, r]));
    const isSlotDisabled = (period, dayIdx) =>
      period.type === 'break' || (dayIdx === 4 && period.type === 'class_mon_thu');

    const slots = [];
    for (let day = 0; day < 5; day++) {
      for (let pi = 0; pi < classPeriods.length; pi++) {
        const p = classPeriods[pi];
        if (!isSlotDisabled(p, day)) slots.push({ day, periodId: p.id, pIdx: pi });
      }
    }

    const busyMap = new Map();
    const addAssign = (a) => {
      const k = `${a.courseId}__${a.dayIndex}__${a.periodId}`;
      assignments[k] = a;
      [a.teacherId, a.coTeacherId].filter(Boolean).forEach((tid) => {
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

    const removeAssign = (k) => {
      const a = assignments[k];
      if (!a) return;
      delete assignments[k];
      [a.teacherId, a.coTeacherId].filter(Boolean).forEach((tid) => {
        if (teacherById.get(tid)?.isMultiCourseWorkshop) return;
        const bk = `${tid}__${a.dayIndex}__${a.periodId}`;
        const arr = busyMap.get(bk);
        if (arr) {
          const idx = arr.indexOf(a);
          if (idx >= 0) arr.splice(idx, 1);
        }
      });
    };

    const getClashes = (tid, day, pid, ignoreCourse) => {
      if (!tid || teacherById.get(tid)?.isMultiCourseWorkshop) return [];
      const arr = busyMap.get(`${tid}__${day}__${pid}`);
      if (!arr || arr.length === 0) return [];
      return arr.filter((a) => a.courseId !== ignoreCourse);
    };

    const makeAssign = (req, day, pid) => ({
      courseId: req.courseId,
      dayIndex: day,
      periodId: pid,
      reqId: req.id,
      teacherId: req.teacherId,
      coTeacherId: req.coTeacherId || null,
      subject: req.subject,
      shortCode: req.shortCode,
      room: req.room || ''
    });

    // 1. Fijar primero talleres con día fijo (Martes TE, Jueves TR) en sus bloques preferidos
    requirements
      .filter((r) => r.fixedDayIndex !== undefined && r.fixedDayIndex !== null)
      .forEach((r) => {
        const day = Number(r.fixedDayIndex);
        const pref = Array.isArray(r.preferredPeriodIds) ? r.preferredPeriodIds : [];
        const ordered = [
          ...classPeriods.filter((p) => pref.includes(p.id)),
          ...classPeriods.filter((p) => !pref.includes(p.id))
        ];
        let placed = 0;
        for (const p of ordered) {
          if (placed >= r.hoursPerWeek) break;
          if (isSlotDisabled(p, day)) continue;
          const k = `${r.courseId}__${day}__${p.id}`;
          if (!assignments[k]) {
            addAssign(makeAssign(r, day, p.id));
            placed++;
          }
        }
      });

    // 2. Ordenar unidades de clase priorizando docentes con carga de 38h para garantizar 38/38
    const plannedLoadByTeacher = {};
    requirements.forEach((r) => {
      [r.teacherId, r.coTeacherId].filter(Boolean).forEach((tid) => {
        plannedLoadByTeacher[tid] = (plannedLoadByTeacher[tid] || 0) + Number(r.hoursPerWeek || 0);
      });
    });

    const units = [];
    requirements
      .filter((r) => r.fixedDayIndex === undefined || r.fixedDayIndex === null)
      .forEach((r) => {
        for (let i = 0; i < r.hoursPerWeek; i++) units.push(r);
      });

    units.sort((a, b) => {
      const la = Math.max(
        plannedLoadByTeacher[a.teacherId] || 0,
        a.coTeacherId ? plannedLoadByTeacher[a.coTeacherId] || 0 : 0
      );
      const lb = Math.max(
        plannedLoadByTeacher[b.teacherId] || 0,
        b.coTeacherId ? plannedLoadByTeacher[b.coTeacherId] || 0 : 0
      );
      return lb - la || b.hoursPerWeek - a.hoursPerWeek;
    });

    const placeDirect = (req) => {
      let best = null;
      let bestScore = Infinity;
      for (const s of slots) {
        const k = `${req.courseId}__${s.day}__${s.periodId}`;
        if (assignments[k]) continue;
        if (getClashes(req.teacherId, s.day, s.periodId, req.courseId).length > 0) continue;
        if (req.coTeacherId && getClashes(req.coTeacherId, s.day, s.periodId, req.courseId).length > 0) continue;

        let sameDay = 0;
        for (const p of classPeriods) {
          const ex = assignments[`${req.courseId}__${s.day}__${p.id}`];
          if (ex && ex.reqId === req.id) sameDay++;
        }
        const prevP = classPeriods[s.pIdx - 1];
        const nextP = classPeriods[s.pIdx + 1];
        const adj =
          sameDay === 1 &&
          ((prevP && assignments[`${req.courseId}__${s.day}__${prevP.id}`]?.reqId === req.id) ||
            (nextP && assignments[`${req.courseId}__${s.day}__${nextP.id}`]?.reqId === req.id))
            ? -45
            : 0;
        const score = (sameDay >= 2 ? 500 : sameDay * 60) + adj + s.pIdx;
        if (score < bestScore) {
          bestScore = score;
          best = s;
        }
      }
      if (best) {
        addAssign(makeAssign(req, best.day, best.periodId));
        return true;
      }
      return false;
    };

    const unplaced = [];
    for (const u of units) {
      if (!placeDirect(u)) unplaced.push(u);
    }

    // 3. Resolución exacta por cadena de reubicación (ejection chain con búsqueda tabú determinista)
    let seed = 42;
    const rand = (n) => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed % n;
    };

    let iter = 0;
    const tabu = new Map();
    while (unplaced.length > 0 && iter < 25000) {
      iter++;
      const req = unplaced.shift();
      if (placeDirect(req)) continue;

      let bestPick = null;
      let bestCost = Infinity;
      for (const s of slots) {
        const k = `${req.courseId}__${s.day}__${s.periodId}`;
        const occ = assignments[k];
        if (occ && reqById.get(occ.reqId)?.fixedDayIndex != null) continue;
        const c1 = getClashes(req.teacherId, s.day, s.periodId, req.courseId);
        const c2 = req.coTeacherId ? getClashes(req.coTeacherId, s.day, s.periodId, req.courseId) : [];
        const clashes = c2.length ? [...c1, ...c2] : c1;
        if (clashes.some((a) => reqById.get(a.reqId)?.fixedDayIndex != null)) continue;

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
      const k = `${req.courseId}__${s.day}__${s.periodId}`;
      if (occ) {
        removeAssign(k);
        tabu.set(`${occ.reqId}__${s.day}__${s.periodId}`, iter + 15);
        unplaced.push(reqById.get(occ.reqId));
      }
      for (const cl of clashes) {
        const ck = `${cl.courseId}__${cl.dayIndex}__${cl.periodId}`;
        if (assignments[ck]) {
          removeAssign(ck);
          tabu.set(`${cl.reqId}__${cl.dayIndex}__${cl.periodId}`, iter + 15);
          unplaced.push(reqById.get(cl.reqId));
        }
      }
      addAssign(makeAssign(req, s.day, s.periodId));
    }

    // 4. Pulido pedagógico intra-curso: evitar >2 bloques diarios del mismo ramo y agrupar pares contiguos
    const courseCost = (courseId) => {
      let pen = 0;
      for (let day = 0; day < 5; day++) {
        const counts = {};
        for (let pi = 0; pi < classPeriods.length; pi++) {
          const a = assignments[`${courseId}__${day}__${classPeriods[pi].id}`];
          if (!a) continue;
          counts[a.reqId] = (counts[a.reqId] || 0) + 1;
          const prev = pi > 0 ? assignments[`${courseId}__${day}__${classPeriods[pi - 1].id}`] : null;
          if (prev && prev.reqId === a.reqId) pen -= 15;
        }
        for (const rid in counts) {
          const r = reqById.get(rid);
          if ((r.fixedDayIndex === undefined || r.fixedDayIndex === null) && counts[rid] > 2) {
            pen += (counts[rid] - 2) * 200;
          }
        }
      }
      return pen;
    };

    for (const c of courses) {
      for (let pass = 0; pass < 3; pass++) {
        for (let i = 0; i < slots.length; i++) {
          for (let j = i + 1; j < slots.length; j++) {
            const s1 = slots[i];
            const s2 = slots[j];
            const k1 = `${c.id}__${s1.day}__${s1.periodId}`;
            const k2 = `${c.id}__${s2.day}__${s2.periodId}`;
            const a1 = assignments[k1];
            const a2 = assignments[k2];
            if (!a1 || !a2 || a1.reqId === a2.reqId) continue;
            if (reqById.get(a1.reqId)?.fixedDayIndex != null || reqById.get(a2.reqId)?.fixedDayIndex != null) continue;
            if (getClashes(a1.teacherId, s2.day, s2.periodId, c.id).length > 0) continue;
            if (a1.coTeacherId && getClashes(a1.coTeacherId, s2.day, s2.periodId, c.id).length > 0) continue;
            if (getClashes(a2.teacherId, s1.day, s1.periodId, c.id).length > 0) continue;
            if (a2.coTeacherId && getClashes(a2.coTeacherId, s1.day, s1.periodId, c.id).length > 0) continue;

            const before = courseCost(c.id);
            removeAssign(k1);
            removeAssign(k2);
            addAssign({ ...a1, dayIndex: s2.day, periodId: s2.periodId });
            addAssign({ ...a2, dayIndex: s1.day, periodId: s1.periodId });
            if (courseCost(c.id) >= before) {
              removeAssign(k1);
              removeAssign(k2);
              addAssign(a1);
              addAssign(a2);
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
