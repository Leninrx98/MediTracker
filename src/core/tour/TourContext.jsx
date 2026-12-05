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
      pose: 'up',
      requiresDrawer: true,
      text: 'Aquí arriba a la izquierda verás tu perfil activo. Tócalo para cambiar entre perfiles familiares o crear uno nuevo.'
    },
    {
      id: 'drawer-specialists',
      target: '[data-tour="drawer-specialists"]',
      pose: 'up',
      requiresDrawer: true,
      text: 'En Especialistas Activos encontrarás los doctores asignados a tus tratamientos y citas para ir directo a su ficha.'
    },
    {
      id: 'drawer-appearance',
      target: '[data-tour="drawer-appearance"]',
      pose: 'up',
      requiresDrawer: true,
      text: 'En Apariencia puedes escoger entre el tema automático de tu teléfono, modo claro u oscuro.'
    },
    {
      id: 'drawer-tour-toggle',
      target: '[data-tour="drawer-tour-toggle"]',
      pose: 'down',
      requiresDrawer: true,
      text: 'Si en algún momento la guía te resulta redundante o te incomoda, puedes desactivarla aquí y volver a activarla cuando quieras.'
    },
    {
      id: 'drawer-backup',
      target: '[data-tour="drawer-backup"]',
      pose: 'down',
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

  // 2. Vistas exteriores de cada módulo clínico (Botones unificados Autocompletar y + Añadir / + Cita)
  tratamientos: [
    {
      id: 'trat-scan',
      target: '[data-tour="tratamientos-scan"]',
      pose: 'scan',
      text: 'Pulsa Autocompletar para cargar tus medicamentos automáticamente desde una foto o PDF.'
    },
    {
      id: 'trat-add',
      target: '[data-tour="tratamientos-add"]',
      pose: 'clipboard',
      text: 'Pulsa Añadir si prefieres registrar tu tratamiento manualmente paso a paso.'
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
      id: 'cons-scan',
      target: '[data-tour="consultas-scan"]',
      pose: 'scan',
      text: 'Pulsa Autocompletar para cargar los datos de tu consulta desde una foto o PDF.'
    },
    {
      id: 'cons-add',
      target: '[data-tour="consultas-add"]',
      pose: 'clipboard',
      text: 'Pulsa Cita si prefieres agendar manualmente tu consulta médica paso a paso.'
    },
    {
      id: 'cons-card',
      target: '[data-tour="consultas-card"]',
      pose: 'right',
      optional: true,
      text: 'Toca la tarjeta de cualquier especialista para desplegar su historial de consultas y próximas citas.'
    }
  ],

  examenes: [
    {
      id: 'exam-scan',
      target: '[data-tour="examenes-scan"]',
      pose: 'scan',
      text: 'Pulsa Autocompletar para extraer tus estudios automáticamente desde una foto o PDF.'
    },
    {
      id: 'exam-add',
      target: '[data-tour="examenes-add"]',
      pose: 'clipboard',
      text: 'Pulsa Añadir si prefieres registrar tus exámenes manualmente paso a paso.'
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

  // 3A. Sub-tutoriales contextuales al pulsar "Autocompletar" (por módulo)
  'autocompletar-tratamientos': [
    {
      id: 'auto-trat-1',
      target: '[data-tour="escaner-fuente"]',
      pose: 'scan',
      text: 'Toma una foto o sube el PDF de tu récipe para leerlo.'
    },
    {
      id: 'auto-trat-2',
      target: '[data-tour="verif-confirmar"], [data-tour="escaner-procesar"]',
      pose: 'clipboard',
      text: 'Revisa los datos detectados y confirma; siempre puedes corregirlos antes de guardar.'
    },
    {
      id: 'auto-trat-3',
      target: null,
      pose: 'celebrate',
      text: '¡Listo! Tus medicamentos quedaron verificados y listos para guardarse.'
    }
  ],

  'autocompletar-consultas': [
    {
      id: 'auto-cons-1',
      target: '[data-tour="escaner-fuente"]',
      pose: 'scan',
      text: 'Toma una foto o sube el PDF del informe médico para leerlo.'
    },
    {
      id: 'auto-cons-2',
      target: '[data-tour="verif-confirmar"], [data-tour="escaner-procesar"]',
      pose: 'clipboard',
      text: 'Revisa los campos detectados y confirma; puedes corregir cualquier dato antes de guardar.'
    },
    {
      id: 'auto-cons-3',
      target: null,
      pose: 'celebrate',
      text: '¡Perfecto! Tu consulta y documentos quedaron verificados correctamente.'
    }
  ],

  'autocompletar-examenes': [
    {
      id: 'auto-exam-1',
      target: '[data-tour="escaner-fuente"]',
      pose: 'scan',
      text: 'Toma una foto o sube el PDF de tu orden médica para extraer los estudios.'
    },
    {
      id: 'auto-exam-2',
      target: '[data-tour="verif-confirmar"], [data-tour="escaner-procesar"]',
      pose: 'clipboard',
      text: 'Revisa los estudios detectados y confirma; siempre puedes corregirlos antes de guardar.'
    },
    {
      id: 'auto-exam-3',
      target: null,
      pose: 'celebrate',
      text: '¡Todo listo! Tus exámenes quedaron verificados y listos en tu historial.'
    }
  ],

  // 3B. Sub-tutoriales contextuales completos al pulsar "+ Añadir" / "+ Cita" (Registro Manual)
  'manual-tratamientos': [
    {
      id: 'man-trat-modo',
      target: '[data-tour="modal-trat-modo"]',
      pose: 'clipboard',
      text: 'Paso 1: Elige el estado del tratamiento: Nuevo (inicia hoy), En curso (ya lo empezaste días atrás) o Historial (fase anterior ya terminada para tu expediente).'
    },
    {
      id: 'man-trat-1',
      target: '[data-tour="modal-trat-medicamento"]',
      pose: 'clipboard',
      text: 'Paso 2: Escribe el nombre del medicamento o terapia, la dosis e indicaciones de toma.'
    },
    {
      id: 'man-trat-2',
      target: '[data-tour="modal-trat-duracion"]',
      pose: 'down',
      text: 'Paso 3: Define la fecha de inicio, fecha de fin o usa los botones rápidos (7, 15, 30 días o Continuo).'
    },
    {
      id: 'man-trat-3',
      target: '[data-tour="modal-trat-horario"]',
      pose: 'down',
      text: 'Paso 4: Activa esta sección si deseas programar frecuencia por horas, días y recordatorios.'
    },
    {
      id: 'man-trat-4',
      target: '[data-tour="modal-trat-medico"]',
      pose: 'right',
      text: 'Paso 5: Asigna o escribe el médico tratante y su especialidad para agrupar la ficha.'
    },
    {
      id: 'man-trat-5',
      target: '[data-tour="modal-trat-stock"]',
      pose: 'down',
      optional: true,
      text: 'Paso 6 (Opcional): Despliega Control de Stock para llevar inventario y recibir alertas antes de quedarte sin dosis.'
    },
    {
      id: 'man-trat-6',
      target: '[data-tour="modal-trat-costo"]',
      pose: 'down',
      optional: true,
      text: 'Paso 7 (Opcional): Despliega Costo y Tasa BCV para registrar el gasto con conversión automática.'
    },
    {
      id: 'man-trat-7',
      target: '[data-tour="modal-trat-guardar"]',
      pose: 'celebrate',
      text: '¡Listo! Pulsa Guardar Tratamiento (o Archivar en Expediente si elegiste Historial) para registrarlo.'
    }
  ],

  'manual-consultas': [
    {
      id: 'man-cons-1',
      target: '[data-tour="modal-cons-medico"]',
      pose: 'clipboard',
      text: 'Paso 1: Ingresa el nombre del médico (o elige uno ya registrado) y su especialidad.'
    },
    {
      id: 'man-cons-2',
      target: '[data-tour="modal-cons-fecha"]',
      pose: 'down',
      text: 'Paso 2: Selecciona la fecha de la consulta y, si lo deseas, la hora de la cita.'
    },
    {
      id: 'man-cons-3',
      target: '[data-tour="modal-cons-costo"]',
      pose: 'down',
      optional: true,
      text: 'Paso 3 (Opcional): Registra el costo de la consulta en bolívares o divisas con conversión automática a tasa BCV.'
    },
    {
      id: 'man-cons-4',
      target: '[data-tour="modal-cons-motivo"]',
      pose: 'right',
      text: 'Paso 4: Añade el teléfono de contacto y el motivo o resumen de la consulta.'
    },
    {
      id: 'man-cons-5',
      target: '[data-tour="modal-cons-guardar"]',
      pose: 'celebrate',
      text: '¡Listo! Pulsa Guardar para registrar la cita en tu directorio médico.'
    }
  ],

  'manual-examenes': [
    {
      id: 'man-exam-1',
      target: '[data-tour="modal-exam-estudio"]',
      pose: 'clipboard',
      text: 'Paso 1: Escribe el nombre del estudio y la fecha de realización.'
    },
    {
      id: 'man-exam-2',
      target: '[data-tour="modal-exam-origen"]',
      pose: 'down',
      text: 'Paso 2: Elige Orden Médica o Control Propio y vincula el especialista si aplica.'
    },
    {
      id: 'man-exam-3',
      target: '[data-tour="modal-exam-centro"]',
      pose: 'right',
      optional: true,
      text: 'Paso 3 (Opcional): Indica el laboratorio o centro médico y su dirección.'
    },
    {
      id: 'man-exam-4',
      target: '[data-tour="modal-exam-costo"]',
      pose: 'down',
      optional: true,
      text: 'Paso 4 (Opcional): Registra el costo del examen con cálculo automático a tasa BCV.'
    },
    {
      id: 'man-exam-5',
      target: '[data-tour="modal-exam-guardar"]',
      pose: 'celebrate',
      text: '¡Todo listo! Pulsa Guardar para archivar tu examen.'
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
      id: 'm-caso-desc',
      target: '[data-tour="modal-caso-descripcion"]',
      pose: 'down',
      text: 'Paso 2: Escribe un título corto y describe con detalle cómo te sientes o las indicaciones recibidas.'
    },
    {
      id: 'm-caso-vinculo',
      target: '[data-tour="modal-caso-vinculo"]',
      pose: 'right',
      optional: true,
      text: 'Paso 3 (Opcional): Vincula un tratamiento o especialista. Al elegir un medicamento, su médico y especialidad se autocompletan automáticamente.'
    },
    {
      id: 'm-caso-guardar',
      target: '[data-tour="modal-caso-guardar"]',
      pose: 'celebrate',
      text: '¡Excelente! Pulsa Guardar Nota para añadirla a tu bitácora clínica.'
    }
  ],

  // 4. Fallback genérico del escáner cuando se abre desde dentro de un formulario
  'modal-escaner': [
    {
      id: 'esc-fuente',
      target: '[data-tour="escaner-fuente"]',
      pose: 'scan',
      text: 'Toma una foto o sube el PDF del documento para leerlo.'
    },
    {
      id: 'esc-procesar',
      target: '[data-tour="verif-confirmar"], [data-tour="escaner-procesar"]',
      pose: 'clipboard',
      text: 'Revisa los datos detectados y confirma; siempre puedes corregirlos antes de guardar.'
    },
    {
      id: 'esc-done',
      target: null,
      pose: 'celebrate',
      text: '¡Listo! Tus datos quedaron verificados y listos para el formulario.'
    }
  ],

  'vista-verificacion': [
    {
      id: 'verif-items',
      target: '[data-tour="verif-lista-items"]',
      pose: 'clipboard',
      text: 'Revisa cada dato extraído y corrige o elimina duplicados antes de confirmar.'
    },
    {
      id: 'verif-confirm',
      target: '[data-tour="verif-confirmar"]',
      pose: 'celebrate',
      text: '¡Listo! Pulsa Confirmar para aplicar los datos verificados.'
    }
  ]
};

// Orden de prioridad: primero los sub-tutoriales contextuales bifurcados
const MODAL_SCOPES_ORDEN = [
  'autocompletar-tratamientos',
  'autocompletar-consultas',
  'autocompletar-examenes',
  'manual-tratamientos',
  'manual-consultas',
  'manual-examenes',
  'vista-verificacion',
  'modal-escaner',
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
  const cierreProgramaticoRef = useRef(false);

  // Refs sincronizados para que los callbacks del drawer nunca cambien de identidad
  const pasosActivosRef = useRef([]);
  const indicePasoRef = useRef(0);
  const pasoActualRef = useRef(null);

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

  // Cargar los pasos del scope activo (sub-tutorial o ruta) y limpiar al cerrar modales
  useEffect(() => {
    setPasosActivos([]);
    setIndicePaso(0);

    if (!tourEnabled) {
      return;
    }

    if (completedScopes.includes(scopeActual)) {
      return;
    }

    const delayMs = modalScopeActivo ? 220 : 360;
    const timer = setTimeout(() => {
      if (
        modalScopeActivo &&
        !document.querySelector(`[data-tour-scope="${modalScopeActivo}"]`)
      ) {
        setPasosActivos([]);
        setIndicePaso(0);
        return;
      }

      const definicion = GUIA_POR_SCOPE[scopeActual] || [];
      const filtrados = definicion.filter((paso) => {
        if (!paso.target) return true;
        if (paso.requiresDrawer) return true;
        return Boolean(document.querySelector(paso.target));
      });

      setPasosActivos(filtrados);
      setIndicePaso(0);
    }, delayMs);

    return () => clearTimeout(timer);
  }, [tourEnabled, completedScopes, scopeActual, modalScopeActivo, reinicioCounter]);

  const pasoActual =
    tourEnabled && pasosActivos.length > 0 ? pasosActivos[indicePaso] || null : null;

  pasosActivosRef.current = pasosActivos;
  indicePasoRef.current = indicePaso;
  pasoActualRef.current = pasoActual;

  // Sincronizar apertura/cierre automático del menú lateral (☰) y centrado automático en modales con scroll
  useEffect(() => {
    if (!pasoActual) return;

    if (typeof pasoActual.requiresDrawer === 'boolean' && drawerControlRef.current) {
      if (pasoActual.requiresDrawer && !drawerAbiertoRef.current) {
        cierreProgramaticoRef.current = false;
        drawerControlRef.current(true);
      } else if (!pasoActual.requiresDrawer && drawerAbiertoRef.current) {
        cierreProgramaticoRef.current = true;
        drawerControlRef.current(false);
      }
    }

    let timerRecalculo = null;
    const timerScroll = setTimeout(() => {
      if (!pasoActual.target) return;
      const el = document.querySelector(pasoActual.target);
      if (el && typeof el.scrollIntoView === 'function') {
        el.scrollIntoView({
          behavior: 'smooth',
          block: modalScopeActivo ? 'center' : 'nearest',
          inline: 'nearest'
        });

        timerRecalculo = setTimeout(() => {
          window.dispatchEvent(new Event('resize'));
        }, 320);
      }
    }, pasoActual.requiresDrawer ? 340 : 100);

    return () => {
      clearTimeout(timerScroll);
      if (timerRecalculo) clearTimeout(timerRecalculo);
    };
  }, [pasoActual, modalScopeActivo]);

  const marcarScopeCompletado = useCallback(
    (scopeKey) => {
      if (drawerAbiertoRef.current && drawerControlRef.current) {
        cierreProgramaticoRef.current = true;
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
    let nextIdx = indicePaso + 1;
    while (
      nextIdx < pasosActivos.length &&
      pasosActivos[nextIdx].target &&
      !pasosActivos[nextIdx].requiresDrawer &&
      !document.querySelector(pasosActivos[nextIdx].target)
    ) {
      nextIdx += 1;
    }

    if (nextIdx < pasosActivos.length) {
      setIndicePaso(nextIdx);
    } else {
      marcarScopeCompletado(scopeActual);
    }
  }, [indicePaso, pasosActivos, marcarScopeCompletado, scopeActual]);

  const anteriorPaso = useCallback(() => {
    let prevIdx = indicePaso - 1;
    while (
      prevIdx >= 0 &&
      pasosActivos[prevIdx].target &&
      !pasosActivos[prevIdx].requiresDrawer &&
      !document.querySelector(pasosActivos[prevIdx].target)
    ) {
      prevIdx -= 1;
    }

    if (prevIdx >= 0) {
      setIndicePaso(prevIdx);
    }
  }, [indicePaso, pasosActivos]);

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

  const notificarEstadoDrawer = useCallback((abierto) => {
    const estabaAbierto = drawerAbiertoRef.current;
    drawerAbiertoRef.current = abierto;

    if (abierto === estabaAbierto) return;

    const actual = pasoActualRef.current;
    const listaPasos = pasosActivosRef.current;
    const idxActual = indicePasoRef.current;

    if (abierto && actual?.id === 'dash-menu') {
      setIndicePaso((prev) => (prev + 1 < listaPasos.length ? prev + 1 : prev));
      return;
    }

    if (!abierto && cierreProgramaticoRef.current) {
      cierreProgramaticoRef.current = false;
      return;
    }

    if (!abierto && actual?.requiresDrawer) {
      const idxSiguienteFuera = listaPasos.findIndex(
        (p, idx) => idx > idxActual && !p.requiresDrawer
      );
      if (idxSiguienteFuera !== -1) {
        setIndicePaso(idxSiguienteFuera);
      }
    }
  }, []);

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