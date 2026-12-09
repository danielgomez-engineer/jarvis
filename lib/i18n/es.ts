// Central Spanish dictionary (spec section 7).
// Structure: area → entity → key. Keys in camelCase, values in Spanish.
// Exception: "errors" keys stay UPPER_CASE because they must match lib/errors/codes.ts exactly.
export const es = {
  // Texts shared by 2+ screens with the same meaning
  common: {
    // Form fields (login + register)
    emailLabel: "Correo electrónico",
    emailPlaceholder: "micorreo@gmail.com",
    passwordLabel: "Contraseña",
    passwordPlaceholder: "••••••••",
  },

  home: {
    badge: "Jarvis v1.0 • Sistema activo",
    headingStart: "Bienvenido a",
    headingAccent: "Jarvis",
    subtitle:
      "Tu centro de mando para organizar, priorizar y completar tus tareas.",
    loginButton: "Iniciar sesión",
    registerButton: "Crear cuenta",
  },

  auth: {
    login: {
      // Labels
      badge: "Acceso seguro • Jarvis",
      headingStart: "Iniciar",
      headingAccent: "sesión",
      subtitle: "Ingresa tus credenciales para acceder a tu panel",
      submit: "Ingresar",
      submitting: "Ingresando...",
      noAccountQuestion: "¿No tienes cuenta?",
      registerLink: "Regístrate",
    },

    register: {
      // Labels
      badge: "Nueva cuenta • Jarvis",
      headingStart: "Crear",
      headingAccent: "cuenta",
      subtitle: "Completa tus datos para acceder a tu centro de mando",
      nameLabel: "Nombre completo",
      namePlaceholder: "Escribe tu nombre",
      submit: "Crear cuenta",
      submitting: "Registrando...",
      hasAccountQuestion: "¿Ya tienes cuenta?",
      loginLink: "Inicia sesión",

      // Success messages
      success: "Cuenta creada. Ya puedes iniciar sesión",
    },

    logout: {
      // Labels
      button: "Cerrar sesión",
      buttonLoading: "Cerrando sesión...",

      // Success messages
      success: "Sesión cerrada correctamente",
    },
  },

  // JV-1 (C3): browser tab and search results. Each page adds its own name: "Tablero · Jarvis"
  meta: {
    appName: "Jarvis",
    description: "Tus tareas de la semana, ordenadas por área.",
    loginTitle: "Iniciar sesión",
    registerTitle: "Crear cuenta",
    dashboardTitle: "Tablero",
  },

  // JV-1 (C1): confirmation dialog, shared by every screen
  confirm: {
    cancel: "Cancelar",
  },

  dashboard: {
    user: {
      // Labels
      nameLoading: "Cargando",
      nameFallback: "Usuario",
    },

    // JV-1: weekly board (areas × days)
    board: {
      brand: "Jarvis",
      title: "Tablero de la semana",
      loading: "Cargando tablero...",
      loadError: "No pudimos cargar tu tablero",
      retry: "Reintentar",
      noDate: "Sin fecha",
      todaySuffix: "hoy",
      laneEmpty: "Sin tareas esta semana",
      addTaskIn: "Añadir tarea en {area}",
      cellLabel: "{area}, {day}",
      progressLabel: "{done} de {total} hechas esta semana",
      completedLabel: "Hecha",
      overdue: "atrasada",
      urgentLabel: "Urgente:",
      markedDone: "{title} marcada como hecha",
      markedPending: "{title} marcada como pendiente",
      undo: "Deshacer",
      // JV-1 (C1): delete
      deleteTaskLabel: "Eliminar tarea: {title}",
      deleteTitle: "¿Eliminar {title}?",
      deleteMessage: "Se borra para siempre. No se puede deshacer.",
      deleteRepeatMessage: "Desaparece de todas las semanas, también de las que ya hiciste. No se puede deshacer.",
      deleteConfirm: "Eliminar",
      deleted: "{title} eliminada",
      // JV-1 (U2.6.1): task menu "⋯"
      menuButton: "Más acciones: {title}",
      menuHint: "Mover, ordenar, urgente o eliminar (M)",
      menuLabel: "Acciones de {title}",
      hasNote: "Tiene nota",
      moveTo: "Mover a",
      moveToday: "Hoy",
      moveTomorrow: "Mañana",
      movePickDay: "Elegir día…",
      moveNoDate: "Sin fecha",
      moveOtherArea: "Otra área…",
      pickDayTitle: "Elegir día",
      pickDayLabel: "Día",
      pickDaySubmit: "Mover",
      pickAreaTitle: "Mover a otra área",
      back: "Volver",
      markUrgent: "Marcar como urgente",
      unmarkUrgent: "Quitar urgente",
      deleteAction: "Eliminar",
      // JV-1 (U2.6.3): reorder inside the cell
      stepUp: "Subir",
      stepDown: "Bajar",
      closeMenu: "Cancelar",
      moved: "{title} movida a {destination}",
      destinationToday: "hoy",
      destinationTomorrow: "mañana",
      // JV-3: where a repeated task goes when it moves ("Clase movida a los lunes"), Monday first like the board
      repeatWeekdays: ["los lunes", "los martes", "los miércoles", "los jueves", "los viernes", "los sábados", "los domingos"],
      // JV-1 (U2.6.2): drag and drop (desktop). A drag can change the day and the area at once
      dayInArea: "{day} en {area}",
      // Read by screen readers while dragging
      dragStart: "Moviendo {title}",
      dragOver: "{title} sobre {cell}",
      dragDropped: "{title} soltada en {cell}",
      dragCancel: "{title} vuelve a su sitio",
      // JV-1 (U2.6.3): reordering inside its own cell
      dragOverPlace: "{title}, puesto {position} de {total}",
      dragDroppedPlace: "{title} queda en el puesto {position}",
      dragInstructions: "Para mover una tarea sin arrastrar, abre su menú con la tecla M y elige Mover a.",
      markedUrgent: "{title} marcada como urgente",
      unmarkedUrgent: "{title} ya no es urgente",
      // JV-1 (U2.5.2): weekly repeat
      repeatsLabel: "Se repite cada semana",
      repeatAction: "Repetir cada semana",
      stopRepeatAction: "Dejar de repetir",
      markedRepeat: "{title} se repite cada semana",
      unmarkedRepeat: "{title} ya no se repite",
      // Done tasks in "Sin fecha" fold away so the inbox doesn't fill up
      showDoneOne: "Ver 1 hecha",
      showDoneMany: "Ver {count} hechas",
      hideDone: "Ocultar hechas",
    },

    week: {
      previous: "Semana anterior",
      next: "Semana siguiente",
      backToToday: "Hoy",
      srPrefix: "Semana del",
    },

    // JV-1 (U2.4.4): phone view, one day at a time (spec 2.2)
    phone: {
      dayPicker: "Elegir día",
      emptyToday: "Nada para hoy",
      emptyDay: "Nada para este día",
      emptyNoDate: "Nada sin fecha",
      dayProgressLabel: "{done} de {total} hechas este día",
    },

    // JV-1 (U2.4.3): first time, no areas yet (spec 5)
    firstArea: {
      title: "¿En qué estás trabajando?",
      hint: "Crea tu primera área. Justo después le añades su primera tarea.",
      placeholder: "Ej.: Inglés",
      suggestionsLabel: "Ideas para empezar",
      suggestions: ["Estudio", "Trabajo", "Casa", "Proyecto personal"],
      submit: "Crear área",
      submitting: "Creando...",
    },

    areas: {
      selectorLabel: "Filtrar por área",
      all: "Todas",
      add: "+ Área",
      nameLabel: "Nombre del área nueva",
      namePlaceholder: "Ej.: Inglés",
      created: "Área {name} creada",
      // JV-1 (U2.6.3): order of the areas
      orderButton: "Ordenar",
      orderTitle: "Orden de las áreas",
      orderHint: "Arrastra un área con el mouse para cambiarla de lugar",
      moveUp: "Subir {name}",
      moveDown: "Bajar {name}",
      orderDone: "Listo",
      // Read by screen readers after each move and while dragging a chip
      place: "{name}, puesto {position} de {total}",
      dragStart: "Moviendo {name}",
      dropped: "{name} queda en el puesto {position}",
      dragCancel: "{name} vuelve a su sitio",
    },

    newTask: {
      button: "Nueva tarea",
      shortcut: "N",
      titleLabel: "Título de la tarea nueva",
      placeholder: "Escribe la tarea",
      submit: "Crear",
      submitting: "Creando...",
      cancel: "Cancelar",
      needsArea: "Primero crea un área",
      targetPrefix: "en",
      created: "Tarea creada en {area} · Sin fecha",
    },
  },

  errors: {
    // API codes
    INVALID_JSON: "No se pudo procesar la solicitud",
    VALIDATION_ERROR: "Revisa los datos ingresados",
    INVALID_CREDENTIALS: "Correo o contraseña incorrectos",
    USER_ALREADY_EXISTS: "Ya existe una cuenta con este correo",
    UNAUTHORIZED: "Tu sesión expiró. Inicia sesión de nuevo",
    INVALID_TASK_ID: "No pudimos identificar esa tarea",
    TASK_NOT_FOUND: "No encontramos esa tarea. Puede que ya se haya eliminado",
    AREA_ALREADY_EXISTS: "Ya tienes un área con ese nombre",
    AREA_NOT_FOUND: "No encontramos esa área. Puede que ya se haya eliminado",
    // The board reloads the week on its own after this error (page.tsx, handleReorderAreas)
    INVALID_AREA_ORDER: "No pudimos guardar el nuevo orden: tus áreas cambiaron. Ya las actualizamos, inténtalo de nuevo",
    NOT_A_REPEAT_DAY: "Esa tarea no se repite ese día",
    // The board reloads the week on its own after this error (page.tsx, saveCellOrder)
    INVALID_TASK_ORDER: "No pudimos guardar el nuevo orden: el tablero cambió. Ya lo actualizamos, inténtalo de nuevo",
    USER_NOT_FOUND: "No encontramos tu cuenta",
    INTERNAL_ERROR: "Algo falló en el servidor. Intenta de nuevo en unos segundos",

    // UI codes
    NETWORK_ERROR: "Error de conexión",
    UNEXPECTED_RESPONSE: "Respuesta inesperada",

    // Fallback for unknown codes
    ERROR_UNEXPECTED: "Error inesperado",
  },

  fieldErrors: {
    REQUIRED: "Completa este campo",
    TOO_SHORT: "Mínimo {min} caracteres",
    TOO_LONG: "Máximo {max} caracteres",
    INVALID_FORMAT: "Revisa que esté bien escrito",
  },
};
