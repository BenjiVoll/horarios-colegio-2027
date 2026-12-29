/**
 * Sistema de Gestión de Horarios Escolares
 * Dirección y UTP — Planificación Académica, Cursos (1º a 8º Básico), Panorama General y Carga Docente (65/35)
 */

// URL de Firebase Realtime Database y Credenciales de Autenticación (Firebase Auth)
const DEFAULT_FIREBASE_DB_URL = 'https://horarios-colegio-bc2db-default-rtdb.firebaseio.com';
const DEFAULT_FIREBASE_API_KEY = 'AIzaSyCNclZbblM7WV-TgYvcE9hAgsO2puyMybw';
const FIREBASE_URL_STORAGE_KEY = 'eduhorario_firebase_db_url_v1';
const FIREBASE_API_KEY_STORAGE_KEY = 'eduhorario_firebase_api_key_v1';
const AUTH_SESSION_STORAGE_KEY = 'eduhorario_auth_session_v1';
const SESSION_INACTIVITY_LIMIT_MS = 60 * 60 * 1000; // 60 minutos de inactividad máxima

const ACTIVE_YEAR_KEY = 'eduhorario_active_school_year_v5';
const AVAILABLE_YEARS_KEY = 'eduhorario_available_years_v2';
const STORAGE_PREFIX = 'eduhorario_school_data_v5_';
const CLIENT_SESSION_ID = 'client_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);

let authSession = null;
let inactivityTimer = null;
let tokenRefreshTimer = null;

const DAYS = [
  { index: 0, name: 'Lunes', short: 'LUN', maxClassBlocks: 8 },
  { index: 1, name: 'Martes', short: 'MAR', maxClassBlocks: 8 },
  { index: 2, name: 'Miércoles', short: 'MIÉ', maxClassBlocks: 8 },
  { index: 3, name: 'Jueves', short: 'JUE', maxClassBlocks: 8 },
  { index: 4, name: 'Viernes', short: 'VIE', maxClassBlocks: 6 }
];

const MAX_TEACHER_CLASS_HOURS = 38; // Máximo absoluto de bloques de clases semanales por docente
const TEACHER_HOURS_WARNING_THRESHOLD = 35; // Umbral de alerta preventiva al acercarse al máximo (35, 36, 37)

const SUBJECTS_CATALOG = [
  { shortCode: 'LENG', subject: 'LENGUAJE Y COMUNICACIÓN' },
  { shortCode: 'MAT', subject: 'MATEMÁTICA' },
  { shortCode: 'HIST', subject: 'HISTORIA, GEO. Y CS. SOCIALES' },
  { shortCode: 'CN', subject: 'CIENCIAS NATURALES' },
  { shortCode: 'ING', subject: 'INGLÉS' },
  { shortCode: 'EF', subject: 'EDUCACIÓN FÍSICA' },
  { shortCode: 'ART', subject: 'ARTES VISUALES' },
  { shortCode: 'MUS', subject: 'MÚSICA' },
  { shortCode: 'REL', subject: 'RELIGIÓN' },
  { shortCode: 'TEC', subject: 'TECNOLOGÍA' },
  { shortCode: 'ORI', subject: 'ORIENTACIÓN' },
  { shortCode: 'TE', subject: 'TALLER ELECTIVO' },
  { shortCode: 'TR', subject: 'TALLER ROTATIVO' },
  { shortCode: 'PIE', subject: 'PIE COORDINACIÓN' }
];

let currentSchoolYear = '2027';
let availableSchoolYears = ['2027'];
let lastSyncedUpdatedAt = 0;
let undoStack = [];
let redoStack = [];
let cloudSyncTimer = null;
let autoSaveTimer = null;
let isPushingToCloud = false;
let hasUnsavedChanges = false;

// Estado global
let state = {
  teachers: [],
  courses: [],
  periods: [],
  requirements: [],
  assignments: {},
  teacherUnavailable: {},
  leaves: [],
  updatedAt: 0,
  clientId: CLIENT_SESSION_ID
};

// Estado de interfaz (UI)
let ui = {
  activeCourseId: null,
  selectedPlanCourseId: null,
  selectedPaletteReqId: null, // null | 'ERASER' | 'SWAP' | 'BRUSH'
  selectedPaletteTeacherId: null,
  selectedPaletteCoMode: 'WITH_CO', // 'WITH_CO' | 'SOLO'
  brushSubjectCode: 'LENG', // Código del catálogo o 'CUSTOM'
  brushCustomSubject: '',
  brushCustomShortCode: '',
  brushTeacherId: '',
  brushCoTeacherId: '',
  brushShowCoTeacher: false,
  paletteSecondTeacherOpenReqId: null,
  activeViewTeacherId: null,
  selectedTeacherViewReqId: null,
  teacherViewQuickCourseId: '',
  teacherViewQuickSubjectCode: 'LENG',
  teacherViewQuickReqId: '',
  teacherViewModalSlot: null,
  availabilityEditMode: false,
  modalTargetSlot: null,
  swapSourceSlot: null,
  panoramaActiveDay: '0', // '0'..'4' o 'WEEK'
  panoramaHighlightTeacherId: '',
  teacherWorkloadFilter: 'ALL', // 'ALL' | 'ALERT_65' | 'WITH_HOURS' | 'NO_HOURS' | 'SEP'
  courseMobileDay: '0', // '0'..'4' o 'ALL' (solo afecta vista móvil <= 768px)
  teacherMobileDay: '0' // '0'..'4' o 'ALL' (solo afecta vista móvil <= 768px)
};

function getStorageKeyForYear(year) {
  return `${STORAGE_PREFIX}${year}`;
}

function getDraftFlagKeyForYear(year) {
  return `${STORAGE_PREFIX}draft_${year}`;
}

function getActiveFirebaseUrl() {
  const saved = (localStorage.getItem(FIREBASE_URL_STORAGE_KEY) || DEFAULT_FIREBASE_DB_URL || '').trim();
  if (!saved) return '';
  return saved.replace(/\/+$/, '').replace(/\.json$/i, '');
}

function getActiveFirebaseApiKey() {
  return (localStorage.getItem(FIREBASE_API_KEY_STORAGE_KEY) || DEFAULT_FIREBASE_API_KEY || '').trim();
}

function getCloudEndpoint(year) {
  const baseUrl = getActiveFirebaseUrl();
  if (!baseUrl) return '';
  return `${baseUrl}/sistema_horarios_${year}.json`;
}

function getCloudUpdatedAtEndpoint(year) {
  const baseUrl = getActiveFirebaseUrl();
  if (!baseUrl) return '';
  return `${baseUrl}/sistema_horarios_${year}/updatedAt.json`;
}

function getCloudYearsEndpoint() {
  const baseUrl = getActiveFirebaseUrl();
  if (!baseUrl) return '';
  return `${baseUrl}/sistema_horarios_years.json`;
}

const SCHOOL_YEAR_KEY_REGEX = /^[0-9]{4}(?:-[A-Za-z0-9]{1,8})?$/;

function isValidSchoolYearKey(val) {
  const s = String(val ?? '').trim();
  if (!SCHOOL_YEAR_KEY_REGEX.test(s)) return false;
  const baseYear = Number(s.slice(0, 4));
  return baseYear >= 2020 && baseYear <= 2099;
}

function loadAvailableSchoolYears() {
  try {
    const raw = localStorage.getItem(AVAILABLE_YEARS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const cleaned = [...new Set(parsed.map((y) => String(y).trim()).filter((y) => isValidSchoolYearKey(y)))].sort();
        if (cleaned.length > 0) {
          availableSchoolYears = cleaned;
          return availableSchoolYears;
        }
      }
    }
  } catch (e) {
    console.error('Error al cargar lista de años escolares:', e);
  }
  availableSchoolYears = ['2027'];
  return availableSchoolYears;
}

function saveAvailableSchoolYears() {
  availableSchoolYears = [...new Set(availableSchoolYears.map((y) => String(y).trim()).filter((y) => isValidSchoolYearKey(y)))].sort();
  if (availableSchoolYears.length === 0) availableSchoolYears = ['2027'];
  try {
    localStorage.setItem(AVAILABLE_YEARS_KEY, JSON.stringify(availableSchoolYears));
  } catch (e) {
    console.error('Error al guardar lista de años escolares:', e);
  }
}

function ensureYearInList(year) {
  const y = String(year ?? '').trim();
  if (!isValidSchoolYearKey(y)) return;
  if (!availableSchoolYears.includes(y)) {
    availableSchoolYears.push(y);
    saveAvailableSchoolYears();
  }
}

function renderSchoolYearSelector() {
  const selectYearEl = document.getElementById('selectSchoolYear');
  if (!selectYearEl) return;
  ensureYearInList(currentSchoolYear);
  selectYearEl.innerHTML = availableSchoolYears
    .map((y) => `<option value="${y}" ${y === String(currentSchoolYear) ? 'selected' : ''}>${y}</option>`)
    .join('');
  const delBtn = document.getElementById('btnDeleteSchoolYear');
  if (delBtn) {
    delBtn.disabled = availableSchoolYears.length <= 1;
    delBtn.title =
      availableSchoolYears.length <= 1
        ? 'No puedes eliminar el único año escolar activo'
        : `Eliminar el año / propuesta "${currentSchoolYear}"`;
  }
  if (typeof refreshAllRichSelects === 'function') {
    refreshAllRichSelects();
  }
}

