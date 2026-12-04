import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef
} from 'react';
import { useLocation } from 'react-router-dom';
import MascotTourOverlay from '../../shared/ui/MascotTourOverlay';
import { preloadMascotAssets } from '../../shared/utils/mascotAssets';

const TOUR_ENABLED_PREFIX = 'meditracker_tour_enabled_v2_';
const TOUR_COMPLETED_PREFIX = 'meditracker_tour_completed_v2_';

const GUIA_POR_SCOPE = {
  // 1. Recorrido inicial al iniciar sesión: Menú Lateral (☰) + Inicio (Dashboard)
  dashboard: [
    {
      id: 'dash-menu',
      target: '[data-tour="menu-drawer"]',
      pose: 'up',
      requiresDrawer: false,
      text: '¡Hola! Soy tu asistente médico. Toca las tres rayitas (☰) o pulsa Siguiente para conocer tu menú de configuración.'
    },
    {
      id: 'drawer-profile',
      target: '[data-tour="drawer-profile"]',
      pose: 'left',
      requiresDrawer: true,
      text: 'Aquí arriba a la izquierda verás tu perfil activo. Tócalo para cambiar entre perfiles familiares o crear uno nuevo.'
    },
    {
      id: 'drawer-specialists',
      target: '[data-tour="drawer-specialists"]',
      pose: 'left',
      requiresDrawer: true,
      text: 'En Especialistas Activos encontrarás los doctores asignados a tus tratamientos y citas para ir directo a su ficha.'
    },
    {
      id: 'drawer-appearance',
      target: '[data-tour="drawer-appearance"]',
      pose: 'left',
      requiresDrawer: true,
      text: 'En Apariencia puedes escoger entre el tema automático de tu teléfono, modo claro u oscuro.'
    },
    {
      id: 'drawer-tour-toggle',
      target: '[data-tour="drawer-tour-toggle"]',
      pose: 'left',
      requiresDrawer: true,
      text: 'Si en algún momento la guía te resulta redundante o te incomoda, puedes desactivarla aquí y volver a activarla cuando quieras.'
    },
    {
      id: 'drawer-backup',
      target: '[data-tour="drawer-backup"]',
      pose: 'left',
      requiresDrawer: true,
      text: 'Aquí puedes guardar o cargar copias de seguridad de tus configuraciones e historial, y descargar tu Ficha Médica en PDF.'
    },
    {
      id: 'dash-bcv',
      target: '[data-tour="bcv-bar"]',
      pose: 'up',
      requiresDrawer: false,
      text: 'Ahora en Inicio: aquí consultas las tasas oficiales BCV del día, las sincronizas o abres el resumen de gastos.'
    },
    {
      id: 'dash-card',
      target: '[data-tour="dashboard-specialists"]',
      pose: 'down',
      requiresDrawer: false,
      text: 'En esta sección central aparecen tus especialistas y las dosis del día para confirmar tus tomas con un toque.'
    },
    {
      id: 'dash-nav',
      target: '[data-tour="bottom-nav"]',
      pose: 'down',
      requiresDrawer: false,
      text: 'Usa esta barra inferior para entrar a Tratamientos, Consultas, Exámenes y Casos. ¡En cada módulo te guiaré paso a paso!'
    },
    {
      id: 'dash-done',
      target: null,
      pose: 'celebrate',
      requiresDrawer: false,
      text: '¡Listo! Ya conoces el menú y la pantalla principal. Entra a cualquier módulo o pulsa Añadir/Nota para ver cómo rellenarlo.'
    }
  ],

  // 2. Vistas principales de cada módulo clínico
  tratamientos: [
    {
      id: 'trat-add',
      target: '[data-tour="tratamientos-add"]',
      pose: 'clipboard',
      text: 'Pulsa Añadir para registrar manualmente un medicamento con su dosis, frecuencia y alarmas.'
    },
    {
      id: 'trat-scan',
      target: '[data-tour="tratamientos-scan"]',
      pose: 'scan',
      text: 'Usa Récipe IA para escanear un récipe en foto o PDF y cargar todos los medicamentos automáticamente.'
    },
    {
      id: 'trat-card',
      target: '[data-tour="tratamientos-card"]',
      pose: 'right',
      optional: true,
      text: 'Toca cualquier tarjeta para ver su cumplimiento semanal, stock disponible y observaciones.'
    }
  ],

  consultas: [
    {
      id: 'cons-add',
      target: '[data-tour="consultas-add"]',
      pose: 'clipboard',
      text: 'Pulsa Cita para agendar una nueva consulta médica y guardar los datos del especialista.'
    },
    {
      id: 'cons-scan',
      target: '[data-tour="consultas-scan"]',
      pose: 'scan',
      text: 'Con Express puedes importar un informe médico completo y registrar consulta, récipes y exámenes a la vez.'
    }
  ],

  examenes: [
    {
      id: 'exam-add',
      target: '[data-tour="examenes-add"]',
      pose: 'clipboard',
      text: 'Pulsa Añadir para guardar resultados de laboratorio o estudios paraclínicos y adjuntar su PDF.'
    },
    {
      id: 'exam-card',
      target: '[data-tour="examenes-card"]',
      pose: 'scan',
      optional: true,
      text: 'Toca un estudio para abrir su ficha completa, ver el PDF adjunto y revisar el texto extraído.'
    }
  ],

  casos: [
    {
      id: 'caso-add',
      target: '[data-tour="casos-add"]',
      pose: 'clipboard',
      text: 'Pulsa Nota para registrar síntomas, efectos secundarios o indicaciones médicas en tu bitácora.'
    },
    {
      id: 'caso-card',
      target: '[data-tour="casos-card"]',
      pose: 'right',
      optional: true,
      text: 'Toca cualquier nota de la bitácora para leer el relato completo y sus vínculos clínicos.'
    }
  ],

  // 3. Guías paso a paso dentro de los formularios (Modales)
  'modal-tratamiento': [
    {
      id: 'm-trat-med',
      target: '[data-tour="modal-trat-medicamento"]',
      pose: 'clipboard',
      text: 'Paso 1: Escribe el nombre del medicamento y su presentación o dosis (ej. Losartán 50 mg).'
    },
    {
      id: 'm-trat-medico',
      target: '[data-tour="modal-trat-medico"]',
      pose: 'right',
      text: 'Paso 2: Indica el médico tratante y su especialidad para agruparlo en tu panel principal.'
    },
    {
      id: 'm-trat-horario',
      target: '[data-tour="modal-trat-horario"]',
      pose: 'alert',
      text: 'Paso 3: Configura la hora de inicio, cada cuántas horas se toma y los días de duración.'
    },
    {
      id: 'm-trat-costo',
      target: '[data-tour="modal-trat-costo"]',
      pose: 'down',
      optional: true,
      text: 'Paso 4 (Opcional): Registra el costo en Bs. o divisas para llevar el control de gastos.'
    },
    {
      id: 'm-trat-guardar',
      target: '[data-tour="modal-trat-guardar"]',
      pose: 'celebrate',
      text: '¡Todo listo! Pulsa Guardar para activar el tratamiento y sus recordatorios.'
    }
  ],

  'modal-consulta': [
    {
      id: 'm-cons-medico',
      target: '[data-tour="modal-cons-medico"]',
      pose: 'clipboard',
      text: 'Paso 1: Escribe el nombre del especialista y la especialidad médica.'
    },
    {
      id: 'm-cons-fecha',
      target: '[data-tour="modal-cons-fecha"]',
      pose: 'right',
      text: 'Paso 2: Selecciona la fecha y hora de la cita médica.'
    },
    {
      id: 'm-cons-motivo',
      target: '[data-tour="modal-cons-motivo"]',
      pose: 'down',
      text: 'Paso 3: Anota el motivo de la consulta, dirección o teléfono del consultorio.'
    },
    {
      id: 'm-cons-guardar',
      target: '[data-tour="modal-cons-guardar"]',
      pose: 'celebrate',
      text: '¡Perfecto! Pulsa Guardar Cita para registrarla en tu directorio.'
    }
  ],

  'modal-examen': [
    {
      id: 'm-exam-estudio',
      target: '[data-tour="modal-exam-estudio"]',
      pose: 'clipboard',
      text: 'Paso 1: Escribe el nombre del examen o estudio (ej. Hematología completa, Eco abdominal).'
    },
    {
      id: 'm-exam-origen',
      target: '[data-tour="modal-exam-origen"]',
      pose: 'right',
      text: 'Paso 2: Indica el laboratorio o centro médico y qué especialista lo solicitó.'
    },
    {
      id: 'm-exam-pdf',
      target: '[data-tour="modal-exam-pdf"]',
      pose: 'scan',
      optional: true,
      text: 'Paso 3: Adjunta o escanea el PDF del resultado para tenerlo siempre disponible sin internet.'
    },
    {
      id: 'm-exam-guardar',
      target: '[data-tour="modal-exam-guardar"]',
      pose: 'celebrate',
      text: '¡Listo! Pulsa Guardar Estudio para archivarlo en tu historial.'
    }
  ],

  'modal-caso': [
    {
      id: 'm-caso-cat',
      target: '[data-tour="modal-caso-categoria"]',
      pose: 'clipboard',
      text: 'Paso 1: Elige la categoría del registro (Síntoma, Efecto Secundario, Indicación Médica o General).'
    },
    {
      id: 'm-caso-vinculo',
      target: '[data-tour="modal-caso-vinculo"]',
      pose: 'right',
      optional: true,
      text: 'Paso 2: Puedes vincular esta nota a un medicamento o especialista específico.'
    },
    {
      id: 'm-caso-desc',
      target: '[data-tour="modal-caso-descripcion"]',
      pose: 'down',
      text: 'Paso 3: Describe con detalle cómo te sientes o las indicaciones recibidas.'
    },
    {
      id: 'm-caso-guardar',
      target: '[data-tour="modal-caso-guardar"]',
      pose: 'celebrate',
      text: '¡Excelente! Pulsa Guardar Nota para añadirla a tu bitácora clínica.'
    }
  ]
};

const MODAL_SCOPES_ORDEN = [
  'modal-tratamiento',
  'modal-consulta',
  'modal-examen',
  'modal-caso'
];

function resolverModuloDesdeRuta(pathname) {
  if (!pathname || pathname === '/') return 'dashboard';
  if (pathname.startsWith('/tratamientos')) return 'tratamientos';
  if (pathname.startsWith('/consultas')) return 'consultas';
  if (pathname.startsWith('/examenes')) return 'examenes';
  if (pathname.startsWith('/casos')) return 'casos';
  return 'dashboard';
}

function getStorageKeys(username) {
  const userKey = (username || 'default').toLowerCase().trim();
  return {
    enabledKey: `${TOUR_ENABLED_PREFIX}${userKey}`,
    completedKey: `${TOUR_COMPLETED_PREFIX}${userKey}`
  };
}

function leerTourHabilitado(username) {
  try {
    const { enabledKey } = getStorageKeys(username);
    const raw = localStorage.getItem(enabledKey);
    if (raw === null) {
      localStorage.setItem(enabledKey, 'true');
      return true;
    }
    return raw === 'true';
  } catch {
    return true;
  }
}

function leerScopesCompletados(username) {
  try {
    const { completedKey } = getStorageKeys(username);
    const raw = localStorage.getItem(completedKey);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

const TourContext = createContext(null);

export function TourProvider({ children, usuario }) {
  const location = useLocation();
  const username = usuario?.username || 'default';

  const [tourEnabled, setTourEnabledState] = useState(() => leerTourHabilitado(username));
  const [completedScopes, setCompletedScopes] = useState(() => leerScopesCompletados(username));
  const [modalScopeActivo, setModalScopeActivo] = useState(null);
  const [pasosActivos, setPasosActivos] = useState([]);
  const [indicePaso, setIndicePaso] = useState(0);
  const [reinicioCounter, setReinicioCounter] = useState(0);

  const drawerControlRef = useRef(null);
  const drawerAbiertoRef = useRef(false);

  // Precargar los 9 stickers del hámster en memoria
  useEffect(() => {
    preloadMascotAssets();
  }, []);

  // Recargar preferencias y progreso cada vez que cambia el usuario activo
  useEffect(() => {
    setTourEnabledState(leerTourHabilitado(username));
    setCompletedScopes(leerScopesCompletados(username));
    setModalScopeActivo(null);
    setPasosActivos([]);
    setIndicePaso(0);
  }, [username]);

  // Detectar apertura/cierre de modales con guía paso a paso en el DOM
  useEffect(() => {
    if (!tourEnabled) {
      setModalScopeActivo(null);
      return;
    }

    const detectarModalAbierto = () => {
      let encontrado = null;
      for (const scope of MODAL_SCOPES_ORDEN) {
        if (document.querySelector(`[data-tour-scope="${scope}"]`)) {
          encontrado = scope;
          break;
        }
      }
      setModalScopeActivo((prev) => (prev === encontrado ? prev : encontrado));
    };

    detectarModalAbierto();
    const observer = new MutationObserver(detectarModalAbierto);
    observer.observe(document.body, { childList: true, subtree: true });

    return () => observer.disconnect();
  }, [tourEnabled, location.pathname]);

  const rutaScope = useMemo(
    () => resolverModuloDesdeRuta(location.pathname),
    [location.pathname]
  );

  const scopeActual = modalScopeActivo || rutaScope;

  // Cargar los pasos del scope activo (modal o ruta) si aún no ha sido completado por este usuario
  useEffect(() => {
    if (!tourEnabled) {
      setPasosActivos([]);
      setIndicePaso(0);
      return;
    }

    if (completedScopes.includes(scopeActual)) {
      setPasosActivos([]);
      setIndicePaso(0);
      return;
    }

    const delayMs = modalScopeActivo ? 260 : 380;
    const timer = setTimeout(() => {
      const definicion = GUIA_POR_SCOPE[scopeActual] || [];
      const filtrados = definicion.filter((paso) => {
        if (!paso.target) return true;
        // Los pasos dentro del menú lateral se montan cuando se abre el drawer
        if (paso.requiresDrawer) return true;
        const existeEnDom = Boolean(document.querySelector(paso.target));
        return existeEnDom;
      });

      setPasosActivos(filtrados);
      setIndicePaso(0);
    }, delayMs);

    return () => clearTimeout(timer);
  }, [tourEnabled, completedScopes, scopeActual, modalScopeActivo, reinicioCounter]);

  const pasoActual =
    tourEnabled && pasosActivos.length > 0 ? pasosActivos[indicePaso] || null : null;

  // Sincronizar apertura/cierre automático del menú lateral (☰) y scroll al elemento objetivo
  useEffect(() => {
    if (!pasoActual) return;

    if (typeof pasoActual.requiresDrawer === 'boolean' && drawerControlRef.current) {
      if (pasoActual.requiresDrawer && !drawerAbiertoRef.current) {
        drawerControlRef.current(true);
      } else if (!pasoActual.requiresDrawer && drawerAbiertoRef.current) {
        drawerControlRef.current(false);
      }
    }

    const timerScroll = setTimeout(() => {
      if (!pasoActual.target) return;
      const el = document.querySelector(pasoActual.target);
      if (el && typeof el.scrollIntoView === 'function') {
        el.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
      }
    }, pasoActual.requiresDrawer ? 320 : 100);

    return () => clearTimeout(timerScroll);
  }, [pasoActual]);

  const marcarScopeCompletado = useCallback(
    (scopeKey) => {
      if (drawerAbiertoRef.current && drawerControlRef.current) {
        drawerControlRef.current(false);
      }

      setCompletedScopes((prev) => {
        if (prev.includes(scopeKey)) return prev;
        const actualizado = [...prev, scopeKey];
        try {
          const { completedKey } = getStorageKeys(username);
          localStorage.setItem(completedKey, JSON.stringify(actualizado));
        } catch {
          // Ignorar error de almacenamiento
        }
        return actualizado;
      });

      setPasosActivos([]);
      setIndicePaso(0);
    },
    [username]
  );

  const siguientePaso = useCallback(() => {
    if (indicePaso + 1 < pasosActivos.length) {
      setIndicePaso((prev) => prev + 1);
    } else {
      marcarScopeCompletado(scopeActual);
    }
  }, [indicePaso, pasosActivos.length, marcarScopeCompletado, scopeActual]);

  const anteriorPaso = useCallback(() => {
    if (indicePaso > 0) {
      setIndicePaso((prev) => prev - 1);
    }
  }, [indicePaso]);

  const omitirGuiaModulo = useCallback(() => {
    marcarScopeCompletado(scopeActual);
  }, [marcarScopeCompletado, scopeActual]);

  const setTourEnabled = useCallback(
    (activo) => {
      const nuevoEstado = Boolean(activo);
      setTourEnabledState(nuevoEstado);

      try {
        const { enabledKey, completedKey } = getStorageKeys(username);
        localStorage.setItem(enabledKey, nuevoEstado ? 'true' : 'false');
        if (nuevoEstado) {
          localStorage.setItem(completedKey, JSON.stringify([]));
        }
      } catch {
        // Ignorar error de almacenamiento
      }

      if (nuevoEstado) {
        setCompletedScopes([]);
        setModalScopeActivo(null);
        setReinicioCounter((n) => n + 1);
      } else {
        setPasosActivos([]);
        setIndicePaso(0);
      }
    },
    [username]
  );

  const registrarControlDrawer = useCallback((fnControl) => {
    drawerControlRef.current = fnControl;
  }, []);

  const notificarEstadoDrawer = useCallback(
    (abierto) => {
      drawerAbiertoRef.current = abierto;

      // Si el usuario toca manualmente ☰ en el paso 1, avanzar al interior del menú
      if (abierto && pasoActual?.id === 'dash-menu') {
        setIndicePaso((prev) => (prev + 1 < pasosActivos.length ? prev + 1 : prev));
        return;
      }

      // Si el usuario cierra manualmente el menú mientras recorría el drawer, saltar a Inicio
      if (!abierto && pasoActual?.requiresDrawer) {
        const idxSiguienteFuera = pasosActivos.findIndex(
          (p, idx) => idx > indicePaso && !p.requiresDrawer
        );
        if (idxSiguienteFuera !== -1) {
          setIndicePaso(idxSiguienteFuera);
        }
      }
    },
    [pasoActual, pasosActivos, indicePaso]
  );

  const value = useMemo(
    () => ({
      tourEnabled,
      setTourEnabled,
      registrarControlDrawer,
      notificarEstadoDrawer,
      pasoActual,
      indicePaso,
      totalPasos: pasosActivos.length,
      siguientePaso,
      anteriorPaso,
      omitirGuiaModulo
    }),
    [
      tourEnabled,
      setTourEnabled,
      registrarControlDrawer,
      notificarEstadoDrawer,
      pasoActual,
      indicePaso,
      pasosActivos.length,
      siguientePaso,
      anteriorPaso,
      omitirGuiaModulo
    ]
  );

  return (
    <TourContext.Provider value={value}>
      {children}
      <MascotTourOverlay />
    </TourContext.Provider>
  );
}

export function useTour() {
  const ctx = useContext(TourContext);
  if (!ctx) {
    return {
      tourEnabled: false,
      setTourEnabled: () => {},
      registrarControlDrawer: () => {},
      notificarEstadoDrawer: () => {},
      pasoActual: null,
      indicePaso: 0,
      totalPasos: 0,
      siguientePaso: () => {},
      anteriorPaso: () => {},
      omitirGuiaModulo: () => {}
    };
  }
  return ctx;
}