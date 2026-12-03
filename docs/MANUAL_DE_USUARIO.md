# Manual de Usuario — Sistema de Gestión de Horarios Escolares (Christian College)

Bienvenido(a) al **Sistema de Gestión de Horarios Escolares** de **Christian College**. Esta plataforma permite planificar los horarios de **1º a 8º Básico**, controlar la carga docente legal (proporción **65/35**, horas **SEP** y **PIE**), prevenir **topones horarios en tiempo real** y exportar documentos **PDF vectoriales oficiales** desde computador, tablet o celular.

---

## 1. Asignación Directa en el Calendario y 2 Profesores en 1º a 4º Básico
El sistema está diseñado para el flujo de trabajo de Dirección y UTP: **colocar primero a los profesores directamente en el calendario y revisar después cuántas horas tiene cada uno**, bloqueando únicamente topones reales de horario:

1. **Asignación libre en cualquier vista (`🗓️ Horario por Curso`, `📊 Panorama General` o `👨‍🏫 Horario por Profesor`)**:
   - **Clic directo en celda**: Toca cualquier bloque del calendario y elige libremente **Asignatura + Profesor disponible** (sin bloqueos por topes previos de horas).
   - **Desde el Horario por Profesor**: Entra a **`👨‍🏫 Horario por Profesor`**, toca cualquier bloque libre y elige el **Curso + Asignatura**, o activa el selector rápido superior para pintar varios bloques seguidos.
   - **Con la paleta lateral / arrastrar**: Selecciona o arrastra un ramo/profesor desde la columna izquierda hacia el calendario.
2. **2 Profesores en Lenguaje y Matemática (1º a 4º Básico — en bloques separados)**:
   - En los cursos de **1º a 4º Básico**, las asignaturas de **Lenguaje** y **Matemática** permiten asignar hasta **2 profesores distintos por curso**, repartiendo los bloques entre ambos.
   - Puedes habilitar el **2º Profesor** directamente desde el botón **`+ Agregar 2º Profesor`** en la paleta del curso, eligiendo al docente directo al tocar una celda del calendario, o desde **`📚 Plan de Estudio`**.
3. **Co-docencia / Apoyo SEP en Sala (mismo bloque) y Asistente de Aula (`A:`)**:
   - En asignaturas con apoyo en sala (como **Educación Física: Francisco / DANI SEP**), puedes seleccionar un **Apoyo SEP en sala** tanto en el pincel lateral como al tocar una celda o en **`📚 Plan de Estudio`**. El sistema valida que ninguno de los dos tenga topón en esa hora y suma las horas a ambos docentes.
   - Cada curso permite registrar su **Profesor(a) Jefe** y su **Asistente de Aula (`A:`)**, los cuales se muestran en el calendario, Panorama General, WhatsApp, CSV y en el encabezado oficial del **PDF**.
4. **Revisión automática de horas por profesor y Carga 2027**:
   - A medida que ubicas clases en el horario, el panel lateral **`📊 Horas por Profesor (En Vivo)`** y la pestaña **`📑 Docentes y Carga`** calculan en tiempo real cuántas horas pedagógicas y cronológicas acumula cada docente y en qué cursos/ramos está asignado.
   - En el año **2027** (o desde **`📖 Ayuda y Opciones UTP` ➔ `📅 Cargar Nómina y Carga Oficial 2027`**), puedes cargar con 1 clic la nómina docente 2027, jefaturas, asistentes (`Mary`, `Karina`, `Jeny`), **Taller Electivo (Martes)** y **Taller Rotativo (Jueves)**, ya sea con el calendario en blanco (`0/38`) o pre-armado sin topones.
5. **Mover, intercambiar o quitar bloques**:
   - **En PC**: Arrastra un bloque asignado sobre otro para moverlo o hacer enroque.
   - **En tablet y celular (2 toques)**: Activa **`🔄 Mover / Intercambiar`**, toca el bloque de origen y luego el bloque de destino.
   - **Quitar o Deshacer**: Usa el botón **`✕`**, **`🧹 Modo Borrador`** o **`↩️ Deshacer`**.

---

## 2. Prevención de Topones, Alertas Pedagógicas y Ventanas
- **Bloqueo automático de Topones (`⛔ Topón`)**: Al seleccionar una asignatura, el calendario marca en rojo los bloques donde el profesor ya hace clases en otro curso. El indicador superior **`🟢 0 Topones detectados`** confirma en todo momento la validez global.
- **Aviso pedagógico no bloqueante**: Si una misma asignatura queda con **3 o más bloques consecutivos** en un mismo día, aparece un aviso amarillo informativo sobre el calendario del curso.
- **Detector de Ventanas Docentes (`🪟 Ventanas`)**: En **`👨‍🏫 Horario por Profesor`**, el sistema calcula automáticamente las horas libres intermedias entre la primera y última clase de cada día y las resalta visualmente.

---

## 3. Panorama General (Todos los Cursos)
En la pestaña **`📊 Panorama General (Todos los Cursos)`**:
1. **Tarjetas de Avance (`1º` a `8º`)**: Muestran el porcentaje de completitud (`38 / 38 hrs`). Al tocar cualquiera, te lleva directo a ese curso.
2. **Vista Comparativa por Día (`Lunes` a `Viernes`)**: Muestra los 8 cursos en paralelo con columna de verificación **`✅ Sin topón`** y edición directa al tocar cualquier celda.
3. **Vista `📅 Semana Compacta`**: Muestra los 38 bloques semanales de todos los cursos en una sola matriz.
4. **Filtro `🔍 Destacar Profesor`**: Ilumina todos los bloques donde un docente tiene clases en la semana.

---

## 4. Años Escolares Dinámicos, Guardado en la Nube y Respaldos
- **Crear o clonar un nuevo Año Escolar (`+`)**: En la barra superior, junto al selector de año (`2026`, `2027`), presiona **`+`** para crear un nuevo año escolar (ej. `2028`) eligiendo si deseas clonar docentes, cursos y planes de estudio del año actual.
- **Guardar en la Nube (`💾 Guardar Cambios`)**: Cuando realizas modificaciones, el botón superior cambia a naranja. Presiónalo (o usa `Ctrl + S`) para publicar los cambios en Firebase. Si otro usuario guardó una versión más reciente mientras editabas, el sistema te avisará antes de sobrescribir.
- **Herramientas avanzadas y respaldos**: En **`📖 Ayuda y Opciones UTP`** encontrarás el acceso a **Bloques y Recreos**, **Descargar/Restaurar copia de seguridad (`.json`)**, **Estado de Base de Datos**, **Cargar Horario Base Propuesto (38/38)** y **Reiniciar Todo el Año a Cero (0/38)**.

---

## 5. Carga Docente (65/35 y SEP) y Plan de Estudio
- **Dashboard 65/35 (`📑 Carga Docente`)**: Muestra en la parte superior el resumen de planta docente, cumplimiento legal 65/35, avance global de horas y ventanas totales. Desde la tabla (o tarjetas en móvil) puedes abrir la **`📋 Ficha`** detallada o editar horas de contrato, Kº/CRA, SEP y PIE.
- **Plan de Estudio (`📚 Plan de Estudio por Curso`)**: Permite agregar, editar o eliminar cursos y asignaturas, asignar el docente encargado y controlar las horas planificadas vs. asignadas en calendario.

---

## 6. Exportación PDF Oficial y Planilla CSV
- **Exportar PDF Oficial (`📄 Exportar PDF Oficial`)**: Abre el Centro de Exportación vectorial para generar y previsualizar documentos exactos en hoja **A4, Carta u Oficio** (horario por curso, carpeta de todos los cursos, ficha/horario docente, panorama diario, sábana semanal y cuadro legal 65/35).
- **Exportar Planilla (`📊 Exportar Planilla`)**: Descarga el archivo `.csv` compatible con Excel y Google Sheets.
