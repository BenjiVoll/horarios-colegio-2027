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
      contractChrono: 27,
      pieInfo: 'PIE',
      sepDetail: '21h aula en 1º Básico: Lenguaje (8h), Matemática (6h), Cs. Naturales (3h), Historia (3h), Orientación (1h).',
      nonTeachingDetail: stdNonTeaching,
      color: '#9333ea'
    },
    {
      id: 't_ml',
      initials: 'ML',
      name: 'MELISSA LUENGO',
      specialty: 'JEFATURA 2º AÑO — Ed. Básica / Cs. Naturales',
      maxHours: 29,
      otherLectivasHours: 0,
      sepHours: 0,
      contractChrono: 37,
      pieInfo: 'PIE',
      sepDetail: '29h aula: Lenguaje 2º (8h), Matemática 2º (6h), Historia 2º (3h), Cs. Naturales 2º (3h), Orientación 2º (1h), Cs. Naturales 6º (4h) y 7º (4h).',
      nonTeachingDetail: stdNonTeaching,
      color: '#2563eb'
    },
    {
      id: 't_dj',
      initials: 'DJ',
      name: 'DANIELA JEREZ',
      specialty: 'JEFATURA 3º AÑO — Ed. Básica',
      maxHours: 25,
      otherLectivasHours: 0,
      sepHours: 0,
      contractChrono: 32,
      pieInfo: 'PIE',
      sepDetail: '25h aula: Lenguaje 3º (8h), Matemática 3º (6h), Historia 3º (3h), Cs. Naturales 3º (3h), Orientación 3º (1h), Historia 5º (4h).',
      nonTeachingDetail: stdNonTeaching,
      color: '#0891b2'
    },
    {
      id: 't_ac',
      initials: 'AC',
      name: 'ARIEL CÁRDENAS',
      specialty: 'JEFATURA 4º AÑO — Ed. Básica / Artes Visuales',
      maxHours: 31,
      otherLectivasHours: 0,
      sepHours: 0,
      contractChrono: 39,
      pieInfo: 'PIE',
      sepDetail: '31h totales: 27h aula (Lenguaje 4º 8h, Historia 4º 3h, Cs. Naturales 4º 3h, Orientación 4º 1h, Artes 1º–5º y 7º 12h) + 4h taller (Mar y Jue 11:55).',
      nonTeachingDetail: stdNonTeaching,
      color: '#16a34a'
    },
    {
      id: 't_ps',
      initials: 'PS',
      name: 'PEDRO SILVA',
      specialty: 'JEFATURA 5º AÑO — Matemática / Religión',
      maxHours: 31,
      otherLectivasHours: 0,
      sepHours: 0,
      contractChrono: 39,
      pieInfo: 'PIE',
      sepDetail: '31h totales: 29h aula (Matemática 4º 6h, Matemática 5º 6h, Orientación 5º 1h, Religión 1º–8º 16h) + 2h taller (Jue 14:10).',
      nonTeachingDetail: stdNonTeaching,
      color: '#ca8a04'
    },
    {
      id: 't_mp',
      initials: 'MP',
      name: 'MANUEL PARRA',
      specialty: 'JEFATURA 6º AÑO — Matemática / Cs. Naturales',
      maxHours: 29,
      otherLectivasHours: 0,
      sepHours: 0,
      contractChrono: 37,
      pieInfo: 'PIE',
      sepDetail: '29h aula: Matemática 6º (6h), 7º (6h) y 8º (6h), Lenguaje 6º (6h), Cs. Naturales 5º (4h), Orientación 6º (1h).',
      nonTeachingDetail: stdNonTeaching,
      color: '#0284c7'
    },
    {
      id: 't_ff',
      initials: 'FF',
      name: 'FABIÁN FIGUEROA',
      specialty: 'JEFATURA 7º AÑO — Lenguaje / Historia / CRA',
      maxHours: 36,
      otherLectivasHours: 0,
      sepHours: 0,
      contractChrono: 44,
      pieInfo: 'PIE / CRA',
      sepDetail: '36h totales: 31h aula (Lenguaje 5º, 7º y 8º 18h, Historia 6º–8º 12h, Orientación 7º 1h) + 5h apoyo CRA coincidentes con Lenguaje 4º Básico.',
      nonTeachingDetail: stdNonTeaching,
      color: '#dc2626'
    },
    {
      id: 't_tc',
      initials: 'TC',
      name: 'TAMARA CAMUS',
      specialty: 'JEFATURA 8º AÑO — Tecnología / Artes / Cs. Naturales / CRA',
      maxHours: 26,
      otherLectivasHours: 0,
      sepHours: 0,
      contractChrono: 29,
      pieInfo: 'PIE / CRA',
      sepDetail: '26h totales: 17h aula (Cs. Naturales 8º 4h, Artes 6º y 8º 4h, Orientación 8º 1h, Tecnología 1º–8º 8h) + 4h taller (Mar y Jue 11:55) + 5h apoyo CRA coincidentes con Matemática 4º Básico.',
      nonTeachingDetail: stdNonTeaching,
      color: '#ea580c'
    },
    {
      id: 't_fa',
      initials: 'FA',
      name: 'FRANCISCO AGUILERA',
      specialty: 'EDUCACIÓN FÍSICA (1º a 8º) + Taller',
      maxHours: 26,
      otherLectivasHours: 0,
      sepHours: 0,
      contractChrono: 32,
      pieInfo: '',
      sepDetail: '26h totales: 24h aula (Ed. Física 1º–4º 16h, 5º–8º 8h; con co-docencia DANI SEP 1º–7º) + 2h taller (Mar 14:10).',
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
      id: 't_vm',
      initials: 'VM',
      name: 'VALESKA MARTÍNEZ',
      specialty: 'MÚSICA (1º a 8º) + Talleres',
      maxHours: 20,
      otherLectivasHours: 2,
      sepHours: 0,
      contractChrono: 28,
      pieInfo: '',
      sepDetail: '22h totales (20h en horario escolar): 16h aula Música 1º–8º (2h por curso) + 4h taller 1º ciclo (Mar y Jue 11:55) + 2h taller fuera de horario (Lun y Mar).',
      nonTeachingDetail: stdNonTeaching,
      color: '#db2777'
    },
    {
      id: 't_ap',
      initials: 'AP',
      name: 'ANGELA PETERS',
      specialty: 'INGLÉS (Kº a 8º) + Taller',
      maxHours: 26,
      otherLectivasHours: 2,
      sepHours: 0,
      contractChrono: 34,
      pieInfo: '',
      sepDetail: '28h totales (26h en básica + 2h Kínder): 8h Inglés 1º–4º (2h/curso) + 16h Inglés 5º–8º (4h/curso) + 2h taller (Jue 14:10) + 2h Inglés Kínder.',
      nonTeachingDetail: stdNonTeaching,
      color: '#7c3aed'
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
      sepDetail: 'Cubre los talleres simultáneos por ciclo junto a Ariel, Tamara, Valeska (1º ciclo Mar/Jue 11:55) y Francisco, Pedro, Angela (2º ciclo Mar/Jue 14:10).',
      nonTeachingDetail: '',
      color: '#64748b'
    }
  ];

  const courses = [
    { id: 'c1', short: '1º', name: '1º Año Básico', headTeacherId: 't_kh', assistantName: 'Mary' },
    { id: 'c2', short: '2º', name: '2º Año Básico', headTeacherId: 't_ml', assistantName: 'Karina' },
    { id: 'c3', short: '3º', name: '3º Año Básico', headTeacherId: 't_dj', assistantName: 'Jeny' },
    { id: 'c4', short: '4º', name: '4º Año Básico', headTeacherId: 't_ac', assistantName: '' },
    { id: 'c5', short: '5º', name: '5º Año Básico', headTeacherId: 't_ps', assistantName: '' },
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
      { shortCode: 'ART', subject: 'ARTES VISUALES', teacherId: 't_ac', hoursPerWeek: 2 },
      { shortCode: 'MUS', subject: 'MÚSICA', teacherId: 't_vm', hoursPerWeek: 2 },
      { shortCode: 'EF', subject: 'EDUCACIÓN FÍSICA', teacherId: 't_fa', coTeacherId: 't_dani', hoursPerWeek: 4 },
      { shortCode: 'REL', subject: 'RELIGIÓN', teacherId: 't_ps', hoursPerWeek: 2 },
      { shortCode: 'ORI', subject: 'ORIENTACIÓN', teacherId: 't_kh', hoursPerWeek: 1 },
      { shortCode: 'TE', subject: 'TALLER ELECTIVO', teacherId: 't_taller', coTeacherId: 't_ac', hoursPerWeek: 2, fixedDayIndex: 1, preferredPeriodIds: ['p5', 'p6'] },
      { shortCode: 'TR', subject: 'TALLER ROTATIVO', teacherId: 't_taller', coTeacherId: 't_ac', hoursPerWeek: 2, fixedDayIndex: 3, preferredPeriodIds: ['p5', 'p6'] }
    ],
    c2: [
      { shortCode: 'LENG', subject: 'LENGUAJE Y COMUNICACIÓN', teacherId: 't_ml', hoursPerWeek: 8 },
      { shortCode: 'ING', subject: 'INGLÉS', teacherId: 't_ap', hoursPerWeek: 2 },
      { shortCode: 'MAT', subject: 'MATEMÁTICA', teacherId: 't_ml', hoursPerWeek: 6 },
      { shortCode: 'HIST', subject: 'HISTORIA, GEO. Y CS. SOCIALES', teacherId: 't_ml', hoursPerWeek: 3 },
      { shortCode: 'CN', subject: 'CIENCIAS NATURALES', teacherId: 't_ml', hoursPerWeek: 3 },
      { shortCode: 'TEC', subject: 'TECNOLOGÍA', teacherId: 't_tc', hoursPerWeek: 1 },
      { shortCode: 'ART', subject: 'ARTES VISUALES', teacherId: 't_ac', hoursPerWeek: 2 },
      { shortCode: 'MUS', subject: 'MÚSICA', teacherId: 't_vm', hoursPerWeek: 2 },
      { shortCode: 'EF', subject: 'EDUCACIÓN FÍSICA', teacherId: 't_fa', coTeacherId: 't_dani', hoursPerWeek: 4 },
      { shortCode: 'REL', subject: 'RELIGIÓN', teacherId: 't_ps', hoursPerWeek: 2 },
      { shortCode: 'ORI', subject: 'ORIENTACIÓN', teacherId: 't_ml', hoursPerWeek: 1 },
      { shortCode: 'TE', subject: 'TALLER ELECTIVO', teacherId: 't_taller', coTeacherId: 't_tc', hoursPerWeek: 2, fixedDayIndex: 1, preferredPeriodIds: ['p5', 'p6'] },
      { shortCode: 'TR', subject: 'TALLER ROTATIVO', teacherId: 't_taller', coTeacherId: 't_tc', hoursPerWeek: 2, fixedDayIndex: 3, preferredPeriodIds: ['p5', 'p6'] }
    ],
    c3: [
      { shortCode: 'LENG', subject: 'LENGUAJE Y COMUNICACIÓN', teacherId: 't_dj', hoursPerWeek: 8 },
      { shortCode: 'ING', subject: 'INGLÉS', teacherId: 't_ap', hoursPerWeek: 2 },
      { shortCode: 'MAT', subject: 'MATEMÁTICA', teacherId: 't_dj', hoursPerWeek: 6 },
      { shortCode: 'HIST', subject: 'HISTORIA, GEO. Y CS. SOCIALES', teacherId: 't_dj', hoursPerWeek: 3 },
      { shortCode: 'CN', subject: 'CIENCIAS NATURALES', teacherId: 't_dj', hoursPerWeek: 3 },
      { shortCode: 'TEC', subject: 'TECNOLOGÍA', teacherId: 't_tc', hoursPerWeek: 1 },
      { shortCode: 'ART', subject: 'ARTES VISUALES', teacherId: 't_ac', hoursPerWeek: 2 },
      { shortCode: 'MUS', subject: 'MÚSICA', teacherId: 't_vm', hoursPerWeek: 2 },
      { shortCode: 'EF', subject: 'EDUCACIÓN FÍSICA', teacherId: 't_fa', coTeacherId: 't_dani', hoursPerWeek: 4 },
      { shortCode: 'REL', subject: 'RELIGIÓN', teacherId: 't_ps', hoursPerWeek: 2 },
      { shortCode: 'ORI', subject: 'ORIENTACIÓN', teacherId: 't_dj', hoursPerWeek: 1 },
      { shortCode: 'TE', subject: 'TALLER ELECTIVO', teacherId: 't_taller', coTeacherId: 't_vm', hoursPerWeek: 2, fixedDayIndex: 1, preferredPeriodIds: ['p5', 'p6'] },
      { shortCode: 'TR', subject: 'TALLER ROTATIVO', teacherId: 't_taller', coTeacherId: 't_vm', hoursPerWeek: 2, fixedDayIndex: 3, preferredPeriodIds: ['p5', 'p6'] }
    ],
    c4: [
      { shortCode: 'LENG', subject: 'LENGUAJE Y COMUNICACIÓN', teacherId: 't_ac', coTeacherId: 't_ff', coTeacherHours: 5, hoursPerWeek: 8 },
      { shortCode: 'ING', subject: 'INGLÉS', teacherId: 't_ap', hoursPerWeek: 2 },
      { shortCode: 'MAT', subject: 'MATEMÁTICA', teacherId: 't_ps', coTeacherId: 't_tc', coTeacherHours: 5, hoursPerWeek: 6 },
      { shortCode: 'HIST', subject: 'HISTORIA, GEO. Y CS. SOCIALES', teacherId: 't_ac', hoursPerWeek: 3 },
      { shortCode: 'CN', subject: 'CIENCIAS NATURALES', teacherId: 't_ac', hoursPerWeek: 3 },
      { shortCode: 'TEC', subject: 'TECNOLOGÍA', teacherId: 't_tc', hoursPerWeek: 1 },
      { shortCode: 'ART', subject: 'ARTES VISUALES', teacherId: 't_ac', hoursPerWeek: 2 },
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
      { shortCode: 'MAT', subject: 'MATEMÁTICA', teacherId: 't_ps', hoursPerWeek: 6 },
      { shortCode: 'HIST', subject: 'HISTORIA, GEO. Y CS. SOCIALES', teacherId: 't_dj', hoursPerWeek: 4 },
      { shortCode: 'CN', subject: 'CIENCIAS NATURALES', teacherId: 't_mp', hoursPerWeek: 4 },
      { shortCode: 'TEC', subject: 'TECNOLOGÍA', teacherId: 't_tc', hoursPerWeek: 1 },
      { shortCode: 'ART', subject: 'ARTES VISUALES', teacherId: 't_ac', hoursPerWeek: 2 },
      { shortCode: 'MUS', subject: 'MÚSICA', teacherId: 't_vm', hoursPerWeek: 2 },
      { shortCode: 'EF', subject: 'EDUCACIÓN FÍSICA', teacherId: 't_fa', coTeacherId: 't_dani', hoursPerWeek: 2 },
      { shortCode: 'REL', subject: 'RELIGIÓN', teacherId: 't_ps', hoursPerWeek: 2 },
      { shortCode: 'ORI', subject: 'ORIENTACIÓN', teacherId: 't_ps', hoursPerWeek: 1 },
      { shortCode: 'TE', subject: 'TALLER ELECTIVO', teacherId: 't_taller', coTeacherId: 't_fa', hoursPerWeek: 2, fixedDayIndex: 1, preferredPeriodIds: ['p7', 'p8'] },
      { shortCode: 'TR', subject: 'TALLER ROTATIVO', teacherId: 't_taller', coTeacherId: 't_ps', hoursPerWeek: 2, fixedDayIndex: 3, preferredPeriodIds: ['p7', 'p8'] }
    ],
    c6: [
      { shortCode: 'LENG', subject: 'LENGUAJE Y COMUNICACIÓN', teacherId: 't_mp', hoursPerWeek: 6 },
      { shortCode: 'ING', subject: 'INGLÉS', teacherId: 't_ap', hoursPerWeek: 4 },
      { shortCode: 'MAT', subject: 'MATEMÁTICA', teacherId: 't_mp', hoursPerWeek: 6 },
      { shortCode: 'HIST', subject: 'HISTORIA, GEO. Y CS. SOCIALES', teacherId: 't_ff', hoursPerWeek: 4 },
      { shortCode: 'CN', subject: 'CIENCIAS NATURALES', teacherId: 't_ml', hoursPerWeek: 4 },
      { shortCode: 'TEC', subject: 'TECNOLOGÍA', teacherId: 't_tc', hoursPerWeek: 1 },
      { shortCode: 'ART', subject: 'ARTES VISUALES', teacherId: 't_tc', hoursPerWeek: 2 },
      { shortCode: 'MUS', subject: 'MÚSICA', teacherId: 't_vm', hoursPerWeek: 2 },
      { shortCode: 'EF', subject: 'EDUCACIÓN FÍSICA', teacherId: 't_fa', coTeacherId: 't_dani', hoursPerWeek: 2 },
      { shortCode: 'REL', subject: 'RELIGIÓN', teacherId: 't_ps', hoursPerWeek: 2 },
      { shortCode: 'ORI', subject: 'ORIENTACIÓN', teacherId: 't_mp', hoursPerWeek: 1 },
      { shortCode: 'TE', subject: 'TALLER ELECTIVO', teacherId: 't_taller', hoursPerWeek: 2, fixedDayIndex: 1, preferredPeriodIds: ['p7', 'p8'] },
      { shortCode: 'TR', subject: 'TALLER ROTATIVO', teacherId: 't_taller', coTeacherId: 't_ap', hoursPerWeek: 2, fixedDayIndex: 3, preferredPeriodIds: ['p7', 'p8'] }
    ],
    c7: [
      { shortCode: 'LENG', subject: 'LENGUAJE Y COMUNICACIÓN', teacherId: 't_ff', hoursPerWeek: 6 },
      { shortCode: 'ING', subject: 'INGLÉS', teacherId: 't_ap', hoursPerWeek: 4 },
      { shortCode: 'MAT', subject: 'MATEMÁTICA', teacherId: 't_mp', hoursPerWeek: 6 },
      { shortCode: 'HIST', subject: 'HISTORIA, GEO. Y CS. SOCIALES', teacherId: 't_ff', hoursPerWeek: 4 },
      { shortCode: 'CN', subject: 'CIENCIAS NATURALES', teacherId: 't_ml', hoursPerWeek: 4 },
      { shortCode: 'TEC', subject: 'TECNOLOGÍA', teacherId: 't_tc', hoursPerWeek: 1 },
      { shortCode: 'ART', subject: 'ARTES VISUALES', teacherId: 't_ac', hoursPerWeek: 2 },
      { shortCode: 'MUS', subject: 'MÚSICA', teacherId: 't_vm', hoursPerWeek: 2 },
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
      { shortCode: 'CN', subject: 'CIENCIAS NATURALES', teacherId: 't_tc', hoursPerWeek: 4 },
      { shortCode: 'TEC', subject: 'TECNOLOGÍA', teacherId: 't_tc', hoursPerWeek: 1 },
      { shortCode: 'ART', subject: 'ARTES VISUALES', teacherId: 't_tc', hoursPerWeek: 2 },
      { shortCode: 'MUS', subject: 'MÚSICA', teacherId: 't_vm', hoursPerWeek: 2 },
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
          coTeacherHours: item.coTeacherHours || null,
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

    // Descomponer cada curso en bloques de 90 min (maneja coTeacherHours parciales en CRA y agrupa horas impares en [R1, R2])
    const courseBlocks = {};
    for (const c of courses) {
      const creqs = requirements.filter((r) => r.courseId === c.id);
      const blocks = [];
      const singles = [];

      for (const r of creqs) {
        const effHours = Number(r.hoursPerWeek || 0);
        if (effHours <= 0) continue;
        const pairs = Math.floor(effHours / 2);
        const rem = effHours % 2;
        let remainingCo = r.coTeacherId ? (r.coTeacherHours ? Number(r.coTeacherHours) : effHours) : 0;

        if (r.fixedDayIndex !== undefined && r.fixedDayIndex !== null) {
          const pref = Array.isArray(r.preferredPeriodIds) ? r.preferredPeriodIds : [];
          for (let i = 0; i < pairs; i++) {
            const subPref = pref.slice(i * 2, i * 2 + 2);
            const coA = remainingCo > 0 ? (remainingCo--, r.coTeacherId) : null;
            const coB = remainingCo > 0 ? (remainingCo--, r.coTeacherId) : null;
            blocks.push({
              courseId: c.id,
              reqA: r,
              reqB: r,
              coA,
              coB,
              fixedDay: Number(r.fixedDayIndex),
              prefPair: subPref.length === 2 ? subPref : null,
              isSplitSingle: false
            });
          }
        } else {
          for (let i = 0; i < pairs; i++) {
            const coA = remainingCo > 0 ? (remainingCo--, r.coTeacherId) : null;
            const coB = remainingCo > 0 ? (remainingCo--, r.coTeacherId) : null;
            blocks.push({
              courseId: c.id,
              reqA: r,
              reqB: r,
              coA,
              coB,
              fixedDay: null,
              prefPair: null,
              isSplitSingle: false
            });
          }
        }
        if (rem === 1) {
          const coS = remainingCo > 0 ? (remainingCo--, r.coTeacherId) : null;
          singles.push({ req: r, co: coS });
        }
      }

      const orderPriority = ['HIST', 'CN', 'ORI', 'TEC'];
      singles.sort((a, b) => orderPriority.indexOf(a.req.shortCode) - orderPriority.indexOf(b.req.shortCode));
      for (let i = 0; i + 1 < singles.length; i += 2) {
        blocks.push({
          courseId: c.id,
          reqA: singles[i].req,
          reqB: singles[i + 1].req,
          coA: singles[i].co,
          coB: singles[i + 1].co,
          fixedDay: null,
          prefPair: null,
          isSplitSingle: true
        });
      }
      courseBlocks[c.id] = blocks;
    }

    const placedWindow = {};
    const busyMap = new Map();

    const addSingle = (courseId, day, pid, req, coId) => {
      const a = {
        courseId,
        dayIndex: day,
        periodId: pid,
        reqId: req.id,
        teacherId: req.teacherId,
        coTeacherId: coId || null,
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
      const c1 = swapped ? block.coB : block.coA;
      const c2 = swapped ? block.coA : block.coB;
      placedWindow[`${block.courseId}__${w.day}__${w.t}`] = { block, swapped, w };
      addSingle(block.courseId, w.day, w.pA, r1, c1);
      addSingle(block.courseId, w.day, w.pB, r2, c2);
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

    const getClashesAt = (teacherId, coId, day, pid, ignoreCourse) => {
      const res = [];
      [teacherId, coId].filter(Boolean).forEach((tid) => {
        if (teacherById.get(tid)?.isMultiCourseWorkshop) return;
        const arr = busyMap.get(`${tid}__${day}__${pid}`) || [];
        for (const a of arr) {
          if (a.courseId !== ignoreCourse) res.push(a);
        }
      });
      return res;
    };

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

    const preferredDaysOff = {
      t_kh: new Set([1]),
      t_tc: new Set([4]),
      t_vm: new Set([2]),
      t_ap: new Set([3])
    };

    const isWindowForbiddenForBlock = (block, w) => {
      // Regla estricta: Educación Física NUNCA en los primeros 2 bloques (tramo 0: p1-p2)
      if (block.reqA.shortCode === 'EF' || block.reqB.shortCode === 'EF') {
        if (w.t === 0) return true;
      }
      const tids = [block.reqA.teacherId, block.coA, block.reqB.teacherId, block.coB].filter(Boolean);
      // Martes libre completo para Katherine (como en 2027-1B)
      if (w.day === 1 && tids.includes('t_kh')) {
        return true;
      }
      // Viernes libre completo para Tamara (lunes reforzado)
      if (w.day === 4 && tids.includes('t_tc')) {
        return true;
      }
      // Miércoles libre completo para Valeska (clases reubicadas a lunes y resto de la semana)
      if (w.day === 2 && tids.includes('t_vm')) {
        return true;
      }
      // 4º Básico: Matemática siempre en primeros 4 bloques (B1-B4)
      if (block.courseId === 'c4' && block.reqA.shortCode === 'MAT' && w.t >= 2) {
        return true;
      }
      // 4º Básico: Lenguaje (sin co-docencia completa de Fabián CRA) siempre en B1-B4 (priorizando B1-B2 para Ariel)
      if (
        block.courseId === 'c4' &&
        block.reqA.shortCode === 'LENG' &&
        !(block.coA === 't_ff' && block.coB === 't_ff') &&
        w.t >= 2
      ) {
        return true;
      }
      return false;
    };

    const blockTeachers = (b) =>
      [...new Set([b.reqA.teacherId, b.coA, b.reqB.teacherId, b.coB].filter((id) => id && !teacherById.get(id)?.isMultiCourseWorkshop))];

    const plannedLoad = {};
    for (const c of courses) {
      for (const b of courseBlocks[c.id]) {
        [b.reqA.teacherId, b.coA, b.reqB.teacherId, b.coB].filter(Boolean).forEach((tid) => {
          plannedLoad[tid] = (plannedLoad[tid] || 0) + 1;
        });
      }
    }

    // Ordenar bloques más restrictivos primero (docentes con más carga, EF, Tamara y Valeska con días libres fijos)
    unplaced.sort((a, b) => {
      const aT = blockTeachers(a);
      const bT = blockTeachers(b);
      const aMax =
        Math.max(0, ...aT.map((id) => plannedLoad[id] || 0)) +
        (a.reqA.shortCode === 'EF' ? 5 : 0) +
        (aT.includes('t_tc') ? 5 : 0) +
        (aT.includes('t_vm') ? 4 : 0);
      const bMax =
        Math.max(0, ...bT.map((id) => plannedLoad[id] || 0)) +
        (b.reqA.shortCode === 'EF' ? 5 : 0) +
        (bT.includes('t_tc') ? 5 : 0) +
        (bT.includes('t_vm') ? 4 : 0);
      return bMax - aMax;
    });

    const windowPrefScore = (block, w) => {
      const codes = [block.reqA.shortCode, block.reqB.shortCode];
      let score = 0;

      // Evitar repetir la misma asignatura en el mismo día para un curso
      for (let t = 0; t < 4; t++) {
        if (t === w.t) continue;
        const ex = placedWindow[`${block.courseId}__${w.day}__${t}`];
        if (!ex) continue;
        if (codes.includes(ex.block.reqA.shortCode) || codes.includes(ex.block.reqB.shortCode)) {
          score += 6000;
        }
      }

      const tids = blockTeachers(block);
      for (const tid of tids) {
        if (preferredDaysOff[tid] && preferredDaysOff[tid].has(w.day)) {
          score += 350;
        }
      }

      // 4º Básico: priorizar Lenguaje (Ariel) en primeras horas (B1-B2) y Matemática en B1-B4 (B3-B4 ayuda a entrada más tarde de Tamara)
      if (block.courseId === 'c4' && codes[0] === 'LENG') {
        score += w.t === 0 ? 0 : w.t === 1 ? 60 : w.t === 2 ? 750 : 850;
      } else if (block.courseId === 'c4' && codes[0] === 'MAT') {
        score += w.t === 1 ? 0 : w.t === 0 ? 15 : 9999;
      } else if (codes[0] === 'LENG' || codes[0] === 'MAT') {
        // Priorizar LENG y MAT en primeros 4 bloques (tramo 0 y 1)
        score += w.t === 0 ? 0 : w.t === 1 ? 5 : w.t === 2 ? 260 : 350;
      } else if (codes[0] === 'EF') {
        // EF de abajo hacia arriba (t3 -> t2 -> t1), nunca t0
        score += w.t === 3 ? 0 : w.t === 2 ? 25 : w.t === 1 ? 140 : 9999;
      } else {
        // Docentes con pocas horas (<= 26h): llenar de abajo hacia arriba para entrar más tarde
        // Docentes con más horas (>= 29h): neutral (sin priorizar bloques de clase o planificación)
        const allLow = tids.length > 0 && tids.every((tid) => (plannedLoad[tid] || 0) <= 26);
        if (allLow) {
          score += w.t === 3 ? 0 : w.t === 2 ? 8 : w.t === 1 ? 75 : 280;
        }
      }
      return score;
    };

    const tryDirectWindow = (block) => {
      let best = null;
      let bestScore = Infinity;
      const orientations = block.reqA.id === block.reqB.id && block.coA === block.coB ? [false] : [false, true];
      for (const w of windows) {
        if (isWindowForbiddenForBlock(block, w)) continue;
        if (placedWindow[`${block.courseId}__${w.day}__${w.t}`]) continue;
        for (const sw of orientations) {
          const r1 = sw ? block.reqB : block.reqA;
          const r2 = sw ? block.reqA : block.reqB;
          const c1 = sw ? block.coB : block.coA;
          const c2 = sw ? block.coA : block.coB;
          if (getClashesAt(r1.teacherId, c1, w.day, w.pA, block.courseId).length > 0) continue;
          if (getClashesAt(r2.teacherId, c2, w.day, w.pB, block.courseId).length > 0) continue;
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
    let seed = 2719;
    const rand = (n) => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed % n;
    };
    let iter = 0;
    const tabu = new Map();

    while (queue.length > 0 && iter < 60000) {
      iter++;
      const block = queue.shift();
      if (tryDirectWindow(block)) continue;

      const orientations = block.reqA.id === block.reqB.id && block.coA === block.coB ? [false] : [false, true];
      let bestPick = null;
      let bestCost = Infinity;

      for (const w of windows) {
        if (isWindowForbiddenForBlock(block, w)) continue;
        const wk = `${block.courseId}__${w.day}__${w.t}`;
        const occ = placedWindow[wk];
        if (occ && occ.block.fixedDay !== null) continue;

        for (const sw of orientations) {
          const r1 = sw ? block.reqB : block.reqA;
          const r2 = sw ? block.reqA : block.reqB;
          const c1 = sw ? block.coB : block.coA;
          const c2 = sw ? block.coA : block.coB;
          const cl1 = getClashesAt(r1.teacherId, c1, w.day, w.pA, block.courseId);
          const cl2 = getClashesAt(r2.teacherId, c2, w.day, w.pB, block.courseId);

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
          const pref = windowPrefScore(block, w) / 45;
          const cost = evictCount * 16 + pref + (tabuUntil > iter ? 140 : 0) + rand(5);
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
        tabu.set(`${eb.courseId}:${eb.reqA.shortCode}+${eb.reqB.shortCode}__${w.day}__${w.t}`, iter + 18);
        queue.push(eb);
      }
      for (const [, otherOcc] of clashingWindows) {
        const eb = clearWindowBlock(otherOcc.block.courseId, otherOcc.w);
        if (eb) {
          tabu.set(`${eb.courseId}:${eb.reqA.shortCode}+${eb.reqB.shortCode}__${otherOcc.w.day}__${otherOcc.w.t}`, iter + 18);
          queue.push(eb);
        }
      }
      putWindowBlock(w, block, sw);
    }

    // 3. Pulido intra-curso para optimizar reglas pedagógicas, evitar ventanas grandes y asegurar asistencia el lunes (Consejo de Profesores)
    const classPeriods = periods.filter((p) => p.type !== 'break');
    const humanTeachers = teachers.filter((t) => !t.isMultiCourseWorkshop);
    const lowBottomUpIds = new Set(['t_vm', 't_tc', 't_ap', 't_fa', 't_dani']);

    const computeTeacherGapMetrics = () => {
      let totalGaps = 0;
      let bigGapPenalty = 0;
      let totalDays = 0;
      let monMissing = 0;
      let lowEarly = 0;
      let singleClassPenalty = 0;
      let c4LateBlocks = 0;
      for (const w of windows) {
        const o = placedWindow[`c4__${w.day}__${w.t}`];
        if (o && o.block.reqA.shortCode === 'LENG' && w.t >= 2) c4LateBlocks++;
      }
      const c4LateExcess = c4LateBlocks > 1 ? (c4LateBlocks - 1) * 1800 : 0;

      for (const t of humanTeachers) {
        let monCount = 0;
        let tDays = 0;
        for (let d = 0; d < 5; d++) {
          const occ = [];
          classPeriods.forEach((p, idx) => {
            if (d === 4 && idx >= 6) return;
            if ((busyMap.get(`${t.id}__${d}__${p.id}`) || []).length > 0) {
              occ.push(idx);
              if (d === 0) monCount++;
              if (idx <= 1 && lowBottomUpIds.has(t.id)) lowEarly++;
            }
          });
          if (occ.length > 0) {
            tDays++;
            totalDays++;
            if (occ.length <= 2) {
              if ((plannedLoad[t.id] || 0) >= 18) {
                singleClassPenalty += d === 0 ? 220 : 480;
              } else {
                singleClassPenalty += 60;
              }
            }
            if (occ.length >= 2) {
              const g = Math.max(0, occ[occ.length - 1] - occ[0] + 1 - occ.length);
              totalGaps += g;
              if (g >= 3) bigGapPenalty += g * g * 350;
              else if (g === 2) bigGapPenalty += 130;
              else if (g === 1) bigGapPenalty += 25;
            }
          }
        }
        if (monCount === 0) monMissing++;
        if ((plannedLoad[t.id] || 0) <= 26 && tDays >= 5) {
          singleClassPenalty += 380;
        }
      }
      return { totalGaps, bigGapPenalty, totalDays, monMissing, lowEarly, singleClassPenalty, c4LateExcess };
    };

    const totalGlobalScore = () => {
      let total = 0;
      for (const c of courses) {
        for (const w of windows) {
          const occ = placedWindow[`${c.id}__${w.day}__${w.t}`];
          if (occ && occ.block.fixedDay === null) total += windowPrefScore(occ.block, w);
        }
      }
      const st = computeTeacherGapMetrics();
      total +=
        st.monMissing * 5000 +
        st.bigGapPenalty +
        st.singleClassPenalty +
        st.lowEarly * 110 +
        st.c4LateExcess +
        st.totalGaps * 70 +
        st.totalDays * 55;
      return total;
    };

    for (let pass = 0; pass < 16; pass++) {
      let anyImproved = false;
      for (const c of courses) {
        for (let i = 0; i < windows.length; i++) {
          for (let j = i + 1; j < windows.length; j++) {
            const w1 = windows[i];
            const w2 = windows[j];
            const o1 = placedWindow[`${c.id}__${w1.day}__${w1.t}`];
            const o2 = placedWindow[`${c.id}__${w2.day}__${w2.t}`];
            if (!o1 || !o2) continue;
            if (o1.block.fixedDay !== null || o2.block.fixedDay !== null) continue;
            if (isWindowForbiddenForBlock(o1.block, w2) || isWindowForbiddenForBlock(o2.block, w1)) continue;

            const before = totalGlobalScore();
            const b1 = o1.block;
            const b2 = o2.block;
            const sw1Orig = o1.swapped;
            const sw2Orig = o2.swapped;
            const sw1Opts = b1.reqA.id === b1.reqB.id && b1.coA === b1.coB ? [false] : [false, true];
            const sw2Opts = b2.reqA.id === b2.reqB.id && b2.coA === b2.coB ? [false] : [false, true];
            clearWindowBlock(c.id, w1);
            clearWindowBlock(c.id, w2);

            let improved = false;
            for (const sw1 of sw1Opts) {
              if (improved) break;
              const r1A = sw1 ? b1.reqB : b1.reqA;
              const r1B = sw1 ? b1.reqA : b1.reqB;
              const c1A = sw1 ? b1.coB : b1.coA;
              const c1B = sw1 ? b1.coA : b1.coB;
              if (getClashesAt(r1A.teacherId, c1A, w2.day, w2.pA, c.id).length > 0) continue;
              if (getClashesAt(r1B.teacherId, c1B, w2.day, w2.pB, c.id).length > 0) continue;
              for (const sw2 of sw2Opts) {
                const r2A = sw2 ? b2.reqB : b2.reqA;
                const r2B = sw2 ? b2.reqA : b2.reqB;
                const c2A = sw2 ? b2.coB : b2.coA;
                const c2B = sw2 ? b2.coA : b2.coB;
                if (getClashesAt(r2A.teacherId, c2A, w1.day, w1.pA, c.id).length > 0) continue;
                if (getClashesAt(r2B.teacherId, c2B, w1.day, w1.pB, c.id).length > 0) continue;
                putWindowBlock(w2, b1, sw1);
                putWindowBlock(w1, b2, sw2);
                if (totalGlobalScore() < before) {
                  improved = true;
                  anyImproved = true;
                  break;
                }
                clearWindowBlock(c.id, w2);
                clearWindowBlock(c.id, w1);
              }
            }
            if (!improved) {
              putWindowBlock(w1, b1, sw1Orig);
              putWindowBlock(w2, b2, sw2Orig);
            }
          }
        }
      }
      if (!anyImproved) break;
    }
  }

  return {
    teachers,
    courses,
    periods,
    requirements,
    assignments,
    teacherUnavailable: {},
    leaves: []
  };
}

function getInstitutional2027Data(includeOfficialPlan = true, includeScheduleAssignments = false) {
  return getInstitutionalBaseData(includeScheduleAssignments, includeOfficialPlan);
}

function getDefaultDataForYear(year, includeScheduleAssignments = true, includeOfficialPlan = null) {
  const shouldIncludePlan =
    includeOfficialPlan === null
      ? Boolean(includeScheduleAssignments) && String(year) === '2027'
      : Boolean(includeOfficialPlan);
  const shouldIncludeAssignments = Boolean(includeScheduleAssignments) && String(year) === '2027';
  return getInstitutionalBaseData(shouldIncludeAssignments, shouldIncludePlan);
}
