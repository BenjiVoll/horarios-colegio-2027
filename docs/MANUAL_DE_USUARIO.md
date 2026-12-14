# Manual de Usuario — Sistema de Gestión de Horarios Escolares (Christian College)

Bienvenido(a) al **Sistema de Gestión de Horarios Escolares** de **Christian College**. Esta plataforma permite planificar los horarios de **1º a 8º Básico**, controlar la carga docente legal (proporción **65/35**, horas **SEP** y **PIE**), prevenir **topones horarios en tiempo real**, coordinar **reemplazos por licencia** y exportar documentos **PDF vectoriales oficiales** desde computador, tablet o celular.

---

## 1. Asignación Directa en el Calendario y Bloques de 90 min
El sistema está pensado para trabajar de forma visual y rápida sin topones:

1. **Clic directo en cualquier bloque (`🗓️ Horario por Curso` o `📊 Panorama General`)**:
   - Toca cualquier celda del calendario para elegir **Asignatura + Profesor disponible** (o usa los botones de 1 clic del curso).
   - **Doble bloque de 90 min**: Cuando el bloque siguiente dentro del mismo tramo (sin cruzar recreos) está libre, puedes marcar **`⚡ Doble hora`** o tocar **`⚡ 90m`** para asignar 2 bloques seguidos de una vez.
2. **Barra de asignaturas pendientes del curso (1 clic)**:
   - Si al curso le faltan horas planificadas, aparece arriba del horario la barra **`📌 Faltan en este curso`**.
   - Toca cualquier chip (ej. `HIST faltan 2h`) para activar el modo de ubicación rápida: los bloques libres se iluminan en **verde** y los topones en **rojo**.
3. **Co-docencia (3º–4º Básico), Apoyo SEP y Asistentes (`A:`)**:
   - Al editar un bloque puedes sumar un **Co-docente / Apoyo SEP** en la misma hora (por ejemplo Lenguaje/Matemática 3º–4º o Educación Física con DANI SEP). Ambos quedan validados sin topones.
   - En **`📚 Plan de Estudio`** puedes configurar el **Profesor(a) Jefe** y el **Asistente de Aula (`A:`)** de cada curso para vistas, WhatsApp, CSV y PDF oficial.
4. **Mover, intercambiar o quitar bloques**:
   - **Arrastrar y soltar (PC)**: Arrastra un bloque sobre otro para moverlo o hacer enroque.
   - **Modo `🔄 Mover` (PC, tablet y celular)**: Toca el bloque de origen y el sistema iluminará en **verde** los destinos válidos y en **rojo** los que generarían topón.
   - **Quitar o Deshacer**: Usa **`✕`**, **`🧹 Borrador`**, el botón **`↩️ Deshacer`** que aparece en las notificaciones o `Ctrl + Z`.

---

## 2. Horario por Profesor, Disponibilidad y Reemplazos
- **Edición en la misma vista (`👨‍🏫 Horario por Profesor`)**:
  - Toca un bloque libre para asignar curso y asignatura (con opción de **doble bloque 90 min**).
  - Toca un bloque ya asignado para editarlo sin salir de la pestaña (o presiona **`🏫 Ir al curso`** si deseas abrir el horario completo de ese curso).
  - Activa **`🔒 No Disponibles`** para bloquear horas en que un docente no puede hacer clases.
  - El sistema calcula y resalta automáticamente las **🪟 Ventanas** entre la primera y última clase de cada día.
- **Reemplazos y Licencias por X días (`🧑‍🏫 Reemplazos`)**:
  - Indica el **docente con licencia**, la **fecha de inicio** y la **cantidad de días** (hábiles escolares o corridos de licencia médica, ej. 3, 5, 7 o 15 días).
  - Puedes usar **`🪄 Auto-asignar libres`** (priorizando afinidad: `🏫 Prof. Jefe`, `⭐ Misma asignatura`, `📚 Mismo ciclo` y sin cruzar dos licencias), asignar un **reemplazante externo único para todos los días**, o elegir bloque por bloque.
  - Al presionar **`✅ Aplicar Reemplazo por X días`**, el reemplazo queda visible en los horarios durante esas fechas **sin modificar el horario base anual**, y caduca automáticamente al cumplirse la fecha de término. También puedes copiar el plan por **WhatsApp**.

---

## 3. Panorama General (Todos los Cursos)
En **`📊 Panorama General`**:
1. **Tarjetas de Avance (`1º` a `8º`)**: Muestran el progreso (`38 / 38 bloques`) y permiten saltar directo a cada curso.
2. **Vista por Día (`Lunes` a `Viernes`)**: Muestra los 8 cursos en paralelo con columna **`✅ Sin topón`** y edición directa al tocar cualquier celda.
3. **Vista `📅 Semana Compacta`** y filtro **`🔍 Destacar Profesor`**: Ilumina rápidamente todos los bloques de un docente durante la semana.

---

## 4. Autoguardado Seguro, Años Escolares y Respaldos
- **Borrador local y autoguardado en la nube**: Cada cambio se respalda automáticamente en tu navegador y se sincroniza a los pocos segundos con Firebase (verificando primero que otro directivo no haya guardado una versión más nueva). También puedes guardar al instante con **`💾 Guardar Cambios`** o `Ctrl + S`.
- **Años Escolares (`+`)**: Crea o clona nuevos años escolares (ej. `2028`) desde el selector superior.
- **Configuración UTP (`⚙️`)**: Accede a **Bloques y Recreos**, **Estado de Sincronización en la Nube**, copias locales **`.json`** y carga inicial del año escolar.

---

## 5. Carga Docente (65/35 y SEP) y Exportación Oficial
- **Carga Docente (`📑 Carga Docente`)**: Revisa horas en horario, proporción legal **65/35**, horas Kº/CRA, SEP y PIE. Al crear o editar un profesor verás el **cálculo 65/35 en vivo** mientras ingresas sus horas.
- **Exportar (`📤 Exportar`)**: Genera **PDF vectoriales oficiales** (por curso, todos los cursos, ficha/horario docente, panorama diario, sábana semanal y cuadro legal 65/35) en hoja **A4, Carta u Oficio**, o descarga planilla **`.csv`** para Excel / Google Sheets.
