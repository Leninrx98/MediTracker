import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo
} from 'react';
import { useLocation } from 'react-router-dom';
import MascotTourOverlay from '../../shared/ui/MascotTourOverlay';

const TOUR_ENABLED_KEY = 'meditracker_tour_enabled';
const TOUR_COMPLETED_KEY = 'meditracker_tour_completed_modules';

const GUIA_POR_MODULO = {
  dashboard: [
    {
      id: 'dash-menu',
      target: '[data-tour="menu-drawer"]',
      pose: 'up',
      text: '¡Hola! Soy tu guía. Puedes apagar este tutorial cuando quieras en el menú ☰.'
    },
    {
      id: 'dash-profile',
      target: '[data-tour="profile-switch"]',
      pose: 'up',
      text: 'Aquí cambias rápidamente entre tus perfiles familiares guardados en el teléfono.'
    },
    {
      id: 'dash-bcv',
      target: '[data-tour="bcv-bar"]',
      pose: 'alert',
      text: 'Consulta aquí la tasa oficial BCV o sincronízala con un solo toque.'
    },
    {
      id: 'dash-card',
      target: '[data-tour="dashboard-specialists"]',
      pose: 'right',
      optional: true,
      text: 'Toca una tarjeta de especialista para revisar o confirmar tus tomas de hoy.'
    },
    {
      id: 'dash-nav',
      target: '[data-tour="bottom-nav"]',
      pose: 'down',
      text: 'Usa esta barra inferior para moverte entre tratamientos, consultas, exámenes y casos.'
    }
  ],
  tratamientos: [
    {
      id: 'trat-add',
      target: '[data-tour="tratamientos-add"]',
      pose: 'clipboard',
      text: 'Presiona Añadir para registrar un nuevo medicamento con sus horarios y dosis.'
    },
    {
      id: 'trat-scan',
      target: '[data-tour="tratamientos-scan"]',
      pose: 'scan',
      text: 'Usa Récipe IA para escanear un récipe PDF o foto automáticamente.'
    },
    {
      id: 'trat-card',
      target: '[data-tour="tratamientos-card"]',
      pose: 'right',
      optional: true,
      text: 'Toca una ficha para ver el registro semanal y marcar tus tomas.'
    },
    {
      id: 'trat-done',
      target: null,
      pose: 'celebrate',
      text: '¡Excelente! Ya sabes organizar y dar seguimiento a tus tratamientos diarios.'
    }
  ],
  consultas: [
    {
      id: 'cons-add',
      target: '[data-tour="consultas-add"]',
      pose: 'clipboard',
      text: 'Toca Cita para agendar tu próxima consulta médica o guardar un especialista.'
    },
    {
      id: 'cons-scan',
      target: '[data-tour="consultas-scan"]',
      pose: 'scan',
      text: 'Con Express puedes importar un informe médico completo en pocos segundos.'
    },
    {
      id: 'cons-done',
      target: null,
      pose: 'celebrate',
      text: '¡Excelente! Ya sabes gestionar tu directorio de médicos y próximas consultas.'
    }
  ],
  examenes: [
    {
      id: 'exam-add',
      target: '[data-tour="examenes-add"]',
      pose: 'clipboard',
      text: 'Presiona Añadir para guardar resultados de laboratorio, estudios y adjuntar su PDF.'
    },
    {
      id: 'exam-card',
      target: '[data-tour="examenes-card"]',
      pose: 'scan',
      optional: true,
      text: 'Toca cualquier estudio para abrir su archivo PDF y transcripción.'
    },
    {
      id: 'exam-done',
      target: null,
      pose: 'celebrate',
      text: '¡Excelente! Ya sabes organizar todos tus exámenes y estudios médicos.'
    }
  ],
  casos: [
    {
      id: 'caso-add',
      target: '[data-tour="casos-add"]',
      pose: 'clipboard',
      text: 'Pulsa Nota para registrar síntomas, efectos secundarios o indicaciones de tu médico.'
    },
    {
      id: 'caso-card',
      target: '[data-tour="casos-card"]',
      pose: 'right',
      optional: true,
      text: 'Toca una nota de la bitácora para leer el registro completo.'
    },
    {
      id: 'caso-done',
      target: null,
      pose: 'celebrate',
      text: '¡Excelente! Ya sabes llevar tu bitácora clínica paso a paso.'
    }
  ]
};

function resolverModuloDesdeRuta(pathname) {
  if (!pathname || pathname === '/') return 'dashboard';
  if (pathname.startsWith('/tratamientos')) return 'tratamientos';
  if (pathname.startsWith('/consultas')) return 'consultas';
  if (pathname.startsWith('/examenes')) return 'examenes';
  if (pathname.startsWith('/casos')) return 'casos';
  return 'dashboard';
}

function leerTourHabilitadoInicial() {
  try {
    const raw = localStorage.getItem(TOUR_ENABLED_KEY);
    if (raw === null) {
      localStorage.setItem(TOUR_ENABLED_KEY, 'true');
      return true;
    }
    return raw === 'true';
  } catch {
    return true;
  }
}

function leerModulosCompletados() {
  try {
    const raw = localStorage.getItem(TOUR_COMPLETED_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

const TourContext = createContext(null);

export function TourProvider({ children }) {
  const location = useLocation();
  const [tourEnabled, setTourEnabledState] = useState(leerTourHabilitadoInicial);
  const [completedModules, setCompletedModules] = useState(leerModulosCompletados);
  const [pasosActivos, setPasosActivos] = useState([]);
  const [indicePaso, setIndicePaso] = useState(0);
  const [tourPausado, setTourPausado] = useState(false);
  const [reinicioCounter, setReinicioCounter] = useState(0);

  const moduloActual = useMemo(
    () => resolverModuloDesdeRuta(location.pathname),
    [location.pathname]
  );

  // Preparar pasos del módulo actual cuando cambia la ruta o se reactiva el tutorial
  useEffect(() => {
    if (!tourEnabled) {
      setPasosActivos([]);
      setIndicePaso(0);
      return;
    }

    if (completedModules.includes(moduloActual)) {
      setPasosActivos([]);
      setIndicePaso(0);
      return;
    }

    const timer = setTimeout(() => {
      const definicion = GUIA_POR_MODULO[moduloActual] || [];
      const filtrados = definicion.filter((paso) => {
        if (!paso.target) return true;
        const existeEnDom = Boolean(document.querySelector(paso.target));
        return paso.optional ? existeEnDom : existeEnDom;
      });

      setPasosActivos(filtrados);
      setIndicePaso(0);
    }, 360);

    return () => clearTimeout(timer);
  }, [tourEnabled, completedModules, moduloActual, reinicioCounter]);

  const marcarModuloCompletado = useCallback((modKey) => {
    setCompletedModules((prev) => {
      if (prev.includes(modKey)) return prev;
      const actualizado = [...prev, modKey];
      try {
        localStorage.setItem(TOUR_COMPLETED_KEY, JSON.stringify(actualizado));
      } catch {
        // Ignorar error de cuota
      }
      return actualizado;
    });
    setPasosActivos([]);
    setIndicePaso(0);
  }, []);

  const siguientePaso = useCallback(() => {
    if (indicePaso + 1 < pasosActivos.length) {
      setIndicePaso((prev) => prev + 1);
    } else {
      marcarModuloCompletado(moduloActual);
    }
  }, [indicePaso, pasosActivos.length, marcarModuloCompletado, moduloActual]);

  const omitirGuiaModulo = useCallback(() => {
    marcarModuloCompletado(moduloActual);
  }, [marcarModuloCompletado, moduloActual]);

  const setTourEnabled = useCallback((activo) => {
    const nuevoEstado = Boolean(activo);
    setTourEnabledState(nuevoEstado);

    try {
      localStorage.setItem(TOUR_ENABLED_KEY, nuevoEstado ? 'true' : 'false');
      if (nuevoEstado) {
        localStorage.setItem(TOUR_COMPLETED_KEY, JSON.stringify([]));
      }
    } catch {
      // Ignorar error de almacenamiento
    }

    if (nuevoEstado) {
      setCompletedModules([]);
      setReinicioCounter((n) => n + 1);
    } else {
      setPasosActivos([]);
      setIndicePaso(0);
    }
  }, []);

  const pasoActual =
    tourEnabled && !tourPausado && pasosActivos.length > 0
      ? pasosActivos[indicePaso] || null
      : null;

  const value = useMemo(
    () => ({
      tourEnabled,
      setTourEnabled,
      setTourPausado,
      pasoActual,
      indicePaso,
      totalPasos: pasosActivos.length,
      siguientePaso,
      omitirGuiaModulo
    }),
    [
      tourEnabled,
      setTourEnabled,
      pasoActual,
      indicePaso,
      pasosActivos.length,
      siguientePaso,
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
      setTourPausado: () => {},
      pasoActual: null,
      indicePaso: 0,
      totalPasos: 0,
      siguientePaso: () => {},
      omitirGuiaModulo: () => {}
    };
  }
  return ctx;
}