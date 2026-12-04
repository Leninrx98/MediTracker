import { useState, useRef, useEffect, useCallback } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import BottomNav from './BottomNav';
import { AuthService } from '../auth/auth';
import { RespaldoZipService } from '../backup/respaldoZipService';
import { CatalogoService } from '../db/catalogoService';
import { FichaClinicaService } from '../reports/fichaClinicaService';
import { ThemeService } from '../theme/themeService';
import { sanitizeText, FIELD_LIMITS } from '../security/sanitizer';
import { useTour } from '../tour/TourContext';
import { getMascotUrl } from '../../shared/utils/mascotAssets';
import LegalInfoModal from '../../features/legal/LegalInfoModal';
import {
  LogOut,
  Menu,
  X,
  ShieldCheck,
  Download,
  Upload,
  Receipt,
  Sun,
  Moon,
  Smartphone,
  Palette,
  ChevronDown,
  ChevronUp,
  UserPlus,
  Check,
  Stethoscope,
  ArrowRight,
  Users,
  Scale,
  Lock,
  FileText,
  Compass
} from 'lucide-react';

export default function MainLayout({ onLogout, onSwitchUser, user }) {
  const navigate = useNavigate();
  const {
    tourEnabled,
    setTourEnabled,
    registrarControlDrawer,
    notificarEstadoDrawer
  } = useTour();

  const [drawerAbierto, setDrawerAbierto] = useState(false);
  const [mensajeBackup, setMensajeBackup] = useState(null);
  const [procesandoBackup, setProcesandoBackup] = useState(null);
  const [ultimoRespaldo, setUltimoRespaldo] = useState(() =>
    RespaldoZipService.obtenerFechaUltimoRespaldo()
  );
  const [temaPreferido, setTemaPreferido] = useState(() => ThemeService.getPreferencia());
  const [documentoLegalAbierto, setDocumentoLegalAbierto] = useState(null);
  const fileInputRef = useRef(null);

  // Estados del selector multi-perfil en el drawer
  const [selectorPerfilAbierto, setSelectorPerfilAbierto] = useState(false);
  const [perfilesDisponibles, setPerfilesDisponibles] = useState([]);
  const [creandoPerfil, setCreandoPerfil] = useState(false);
  const [nuevoNombrePerfil, setNuevoNombrePerfil] = useState('');
  const [nuevoUsernamePerfil, setNuevoUsernamePerfil] = useState('');
  const [nuevaClavePerfil, setNuevaClavePerfil] = useState('');
  const [errorPerfil, setErrorPerfil] = useState(null);

  // Especialistas activos asociados al perfil en curso
  const [especialistasActivos, setEspecialistasActivos] = useState([]);

  const refrescarDatosDrawer = () => {
    setPerfilesDisponibles(AuthService.getAllUsers());
    setEspecialistasActivos(CatalogoService.getPerfilesMedicos());
    setUltimoRespaldo(RespaldoZipService.obtenerFechaUltimoRespaldo());
  };

  useEffect(() => {
    refrescarDatosDrawer();
  }, [user?.username, drawerAbierto]);

  const cerrarDrawer = useCallback(() => {
    setDrawerAbierto(false);
    setSelectorPerfilAbierto(false);
    setCreandoPerfil(false);
    setErrorPerfil(null);
  }, []);

  // Permitir que el motor de guía abra o cierre el menú lateral automáticamente
  useEffect(() => {
    registrarControlDrawer((debeAbrir) => {
      if (debeAbrir) {
        setDrawerAbierto(true);
      } else {
        cerrarDrawer();
      }
    });
  }, [registrarControlDrawer, cerrarDrawer]);

  // Informar al motor de guía cuando el menú lateral cambia de estado
  useEffect(() => {
    notificarEstadoDrawer(drawerAbierto);
  }, [drawerAbierto, notificarEstadoDrawer]);

  const handleLogoutClick = () => {
    AuthService.logout();
    onLogout();
  };

  const handleSeleccionarPerfil = (perfil) => {
    if (!perfil?.username) return;
    if (perfil.username === user?.username) {
      setSelectorPerfilAbierto(false);
      return;
    }
    const res = AuthService.switchUser(perfil.username);
    if (res.success && res.user) {
      cerrarDrawer();
      onSwitchUser?.(res.user);
    }
  };

  const handleCrearNuevoPerfil = (e) => {
    e.preventDefault();
    setErrorPerfil(null);

    const nombreTrim = sanitizeText(nuevoNombrePerfil, FIELD_LIMITS.nombre);
    if (!nombreTrim) {
      setErrorPerfil('Escribe un nombre válido para el perfil.');
      return;
    }

    const userInputSanitizado = sanitizeText(nuevoUsernamePerfil, 40);
    const baseUser =
      userInputSanitizado ||
      nombreTrim
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_|_$/g, '');

    const res = AuthService.register(
      baseUser || `perfil_${Date.now()}`,
      nuevaClavePerfil.trim() || '1234',
      nombreTrim
    );

    if (res.success && res.user) {
      setNuevoNombrePerfil('');
      setNuevoUsernamePerfil('');
      setNuevaClavePerfil('');
      cerrarDrawer();
      onSwitchUser?.(res.user);
    } else {
      setErrorPerfil(res.message || 'No se pudo crear el perfil.');
    }
  };

  const handleIrAEspecialista = (especialista) => {
    cerrarDrawer();
    const docKeyNormalizada = `${especialista.medico.toLowerCase()}_${especialista.especialidad.toLowerCase()}`;
    navigate(`/?doctor=${encodeURIComponent(docKeyNormalizada)}`, {
      state: { focusTs: Date.now() }
    });
  };

  const handleCambiarTema = (nuevoTema) => {
    const aplicado = ThemeService.setPreferencia(nuevoTema);
    setTemaPreferido(aplicado);
  };

  const handleToggleGuiaInteractiva = () => {
    const siguienteEstado = !tourEnabled;
    if (siguienteEstado) {
      cerrarDrawer();
      navigate('/', { replace: true });
    }
    setTourEnabled(siguienteEstado);
  };

  const handleExportar = async () => {
    setMensajeBackup(null);
    setProcesandoBackup('guardando');
    const res = await RespaldoZipService.exportarCopiaSeguridad();
    setProcesandoBackup(null);

    if (res.ok) {
      setUltimoRespaldo(res.fechaGuardado);
      setMensajeBackup({ tipo: 'exito', texto: res.mensaje });
    } else {
      setMensajeBackup({ tipo: 'error', texto: res.error });
    }
    setTimeout(() => setMensajeBackup(null), 4500);
  };

  const handleImportarClick = () => fileInputRef.current?.click();

  const handleArchivoSeleccionado = async (e) => {
    const archivo = e.target.files?.[0];
    if (!archivo) return;

    setMensajeBackup(null);
    setProcesandoBackup('recuperando');
    const res = await RespaldoZipService.restaurarCopiaSeguridad(archivo);
    setProcesandoBackup(null);

    if (res.ok) {
      refrescarDatosDrawer();
      setMensajeBackup({ tipo: 'exito', texto: res.mensaje });
      setTimeout(() => setMensajeBackup(null), 4500);
    } else {
      setMensajeBackup({ tipo: 'error', texto: res.error });
      setTimeout(() => setMensajeBackup(null), 4500);
    }
    e.target.value = '';
  };

  const handleGenerarFichaPdf = () => {
    const res = FichaClinicaService.generarYImprimir(user);
    if (!res.ok) {
      setMensajeBackup({ tipo: 'error', texto: res.error });
      setTimeout(() => setMensajeBackup(null), 4500);
    } else {
      cerrarDrawer();
    }
  };

  const initials = user?.nombre ? user.nombre.substring(0, 2).toUpperCase() : 'LR';

  const opcionesTema = [
    { id: 'system', label: 'Teléfono', Icono: Smartphone },
    { id: 'light', label: 'Claro', Icono: Sun },
    { id: 'dark', label: 'Oscuro', Icono: Moon }
  ];

  return (
    <div className="bg-stone-200/70 dark:bg-stone-950 h-dvh max-h-dvh flex justify-center overflow-hidden transition-colors duration-300">
      <div className="w-full max-w-md landscape:max-w-5xl bg-stone-50 dark:bg-stone-900 h-full max-h-dvh flex flex-col relative shadow-xl overflow-hidden border-x border-stone-200/80 dark:border-stone-800/80 transition-colors duration-300">
        
        {/* Fondo oscuro al abrir el menú lateral */}
        {drawerAbierto && (
          <div
            onClick={cerrarDrawer}
            className="absolute inset-0 bg-stone-950/60 backdrop-blur-[1px] z-30 transition-opacity"
            aria-hidden="true"
          />
        )}

        {/* Drawer Lateral Izquierdo con Safe Areas superior, lateral e inferior */}
        <aside
          className={`absolute top-0 left-0 h-full w-72 max-w-[86vw] bg-white dark:bg-stone-900 border-r border-stone-200 dark:border-stone-800 z-40 transform transition-transform duration-300 ease-out flex flex-col justify-between pt-[max(0.25rem,env(safe-area-inset-top))] pb-[max(0.25rem,env(safe-area-inset-bottom))] pl-[env(safe-area-inset-left)] ${
            drawerAbierto ? 'translate-x-0' : '-translate-x-full'
          }`}
          aria-label="Menú lateral de perfiles, especialistas y copia de seguridad"
        >
          <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar">
            {/* Cabecera con Emblema Oficial + Multi-Perfil Desplegable */}
            <div
              data-tour="drawer-profile"
              className="bg-stone-100 dark:bg-stone-800 border-b border-stone-200 dark:border-stone-700/70 text-stone-800 dark:text-stone-100 p-3.5 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSelectorPerfilAbierto((prev) => !prev);
                    setCreandoPerfil(false);
                    setErrorPerfil(null);
                  }}
                  className="flex-1 flex items-center justify-between gap-2 p-1.5 rounded-xl hover:bg-stone-200/70 dark:hover:bg-stone-700/70 transition min-w-0 text-left"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-white dark:bg-stone-900/90 border border-stone-200 dark:border-stone-700 p-0.5 flex items-center justify-center shrink-0 shadow-xs">
                      <img
                        src={getMascotUrl('base')}
                        alt="MediTracker"
                        className="w-full h-full object-contain"
                        draggable={false}
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-extrabold truncate leading-tight">
                        {user?.nombre || 'Usuario'}
                      </p>
                      <p className="text-[10px] text-stone-500 dark:text-stone-400 truncate">
                        @{user?.username || 'perfil'} • Cambiar perfil
                      </p>
                    </div>
                  </div>
                  {selectorPerfilAbierto ? (
                    <ChevronUp size={16} className="text-amber-600 dark:text-amber-400 shrink-0" />
                  ) : (
                    <ChevronDown size={16} className="text-stone-400 shrink-0" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={cerrarDrawer}
                  className="p-1.5 rounded-lg bg-stone-200/80 hover:bg-stone-200 dark:bg-stone-700/80 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-200 transition shrink-0"
                  aria-label="Cerrar menú lateral"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Lista Desplegable de Perfiles + Agregar Perfil */}
              {selectorPerfilAbierto && (
                <div className="pt-2 border-t border-stone-200 dark:border-stone-700/70 space-y-1.5">
                  <div className="flex items-center justify-between px-1">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-stone-500 dark:text-stone-400 flex items-center gap-1">
                      <Users size={11} className="text-amber-500" /> Perfiles Guardados
                    </span>
                    <span className="text-[10px] font-bold text-stone-400">
                      {perfilesDisponibles.length}
                    </span>
                  </div>

                  <div className="space-y-1 max-h-36 overflow-y-auto no-scrollbar">
                    {perfilesDisponibles.map((p) => {
                      const esActivo = p.username === user?.username;
                      return (
                        <button
                          key={p.username}
                          type="button"
                          onClick={() => handleSeleccionarPerfil(p)}
                          className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs transition ${
                            esActivo
                              ? 'bg-amber-500/20 border border-amber-500/50 text-amber-800 dark:text-amber-300 font-extrabold'
                              : 'bg-white dark:bg-stone-900/80 border border-stone-200/80 dark:border-stone-700/70 text-stone-700 dark:text-stone-200 hover:border-amber-400/60 font-semibold'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="w-6 h-6 rounded-full bg-stone-200 dark:bg-stone-800 text-stone-800 dark:text-amber-400 text-[10px] font-black flex items-center justify-center uppercase shrink-0">
                              {(p.nombre || p.username || 'U').charAt(0)}
                            </span>
                            <div className="text-left min-w-0">
                              <span className="block truncate">{p.nombre || p.username}</span>
                              <span className="block text-[9px] text-stone-400 truncate">
                                @{p.username}
                              </span>
                            </div>
                          </div>
                          {esActivo && (
                            <Check size={14} className="text-amber-600 dark:text-amber-400 shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {!creandoPerfil ? (
                    <button
                      type="button"
                      onClick={() => {
                        setCreandoPerfil(true);
                        setErrorPerfil(null);
                      }}
                      className="w-full py-2 px-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-stone-950 text-xs font-extrabold flex items-center justify-center gap-1.5 transition shadow-xs"
                    >
                      <UserPlus size={14} />
                      <span>+ Agregar perfil</span>
                    </button>
                  ) : (
                    <form
                      onSubmit={handleCrearNuevoPerfil}
                      className="p-2.5 rounded-xl bg-white dark:bg-stone-900 border border-amber-400/50 space-y-2"
                    >
                      <p className="text-[10px] font-extrabold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                        Nuevo Perfil Familiar
                      </p>
                      <input
                        type="text"
                        placeholder="Nombre (Ej. Mamá / Sofía)"
                        value={nuevoNombrePerfil}
                        onChange={(e) => setNuevoNombrePerfil(e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-stone-50 dark:bg-stone-800 border border-stone-300 dark:border-stone-700 text-xs text-stone-800 dark:text-stone-100 focus:outline-none focus:border-amber-500"
                        autoFocus
                        required
                      />
                      <div className="grid grid-cols-2 gap-1.5">
                        <input
                          type="text"
                          placeholder="Usuario (opcional)"
                          value={nuevoUsernamePerfil}
                          onChange={(e) => setNuevoUsernamePerfil(e.target.value)}
                          className="w-full px-2 py-1.5 rounded-lg bg-stone-50 dark:bg-stone-800 border border-stone-300 dark:border-stone-700 text-[11px] text-stone-800 dark:text-stone-100 focus:outline-none focus:border-amber-500"
                        />
                        <input
                          type="password"
                          placeholder="PIN (opc. 1234)"
                          value={nuevaClavePerfil}
                          onChange={(e) => setNuevaClavePerfil(e.target.value)}
                          className="w-full px-2 py-1.5 rounded-lg bg-stone-50 dark:bg-stone-800 border border-stone-300 dark:border-stone-700 text-[11px] text-stone-800 dark:text-stone-100 focus:outline-none focus:border-amber-500"
                        />
                      </div>

                      {errorPerfil && (
                        <p className="text-[10px] text-red-600 dark:text-red-400 font-semibold">
                          {errorPerfil}
                        </p>
                      )}

                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => setCreandoPerfil(false)}
                          className="flex-1 py-1.5 rounded-lg bg-stone-200 dark:bg-stone-800 text-stone-700 dark:text-stone-300 text-[11px] font-bold"
                        >
                          Cancelar
                        </button>
                        <button
                          type="submit"
                          className="flex-1 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-stone-950 text-[11px] font-extrabold"
                        >
                          Crear y Usar
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              )}
            </div>

            <div id="drawer-settings-slot" className="p-3.5 space-y-3">
              {/* Accesos Directos a Especialistas Activos del Perfil */}
              <div
                data-tour="drawer-specialists"
                className="p-3 rounded-2xl bg-stone-50 dark:bg-stone-800/90 border border-stone-200 dark:border-stone-700/70 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 bg-stone-100 dark:bg-stone-900 rounded-xl text-amber-600 dark:text-amber-400">
                      <Stethoscope size={15} />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-stone-800 dark:text-stone-100">
                        Especialistas Activos
                      </p>
                      <p className="text-[10px] text-stone-400">
                        Acceso directo a su ficha
                      </p>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-stone-200/80 dark:bg-stone-900 text-[10px] font-extrabold text-stone-600 dark:text-stone-300">
                    {especialistasActivos.length}
                  </span>
                </div>

                {especialistasActivos.length === 0 ? (
                  <p className="text-[11px] text-stone-400 italic py-1">
                    Sin especialistas registrados en este perfil.
                  </p>
                ) : (
                  <div className="space-y-1.5 max-h-40 overflow-y-auto no-scrollbar">
                    {especialistasActivos.map((esp) => (
                      <button
                        key={esp.key}
                        type="button"
                        onClick={() => handleIrAEspecialista(esp)}
                        className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl bg-white dark:bg-stone-900/85 hover:border-amber-500/70 border border-stone-200/80 dark:border-stone-700/70 text-left transition group"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-stone-800 dark:text-stone-100 truncate group-hover:text-amber-600 dark:group-hover:text-amber-400">
                            {esp.medico}
                          </p>
                          <p className="text-[10px] text-stone-500 dark:text-stone-400 truncate">
                            {esp.especialidad}
                          </p>
                        </div>
                        <ArrowRight
                          size={13}
                          className="text-stone-400 group-hover:text-amber-500 shrink-0 transition-transform group-hover:translate-x-0.5"
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Selector de Apariencia / Tema */}
              <div
                data-tour="drawer-appearance"
                className="p-3 rounded-2xl bg-stone-50 dark:bg-stone-800/90 border border-stone-200 dark:border-stone-700/70 space-y-2"
              >
                <div className="flex items-center gap-2">
                  <div className="p-1.5 bg-stone-100 dark:bg-stone-900 rounded-xl text-amber-600 dark:text-amber-400">
                    <Palette size={15} />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-stone-800 dark:text-stone-100">
                      Apariencia
                    </p>
                    <p className="text-[10px] text-stone-400">
                      Ajuste automático o manual
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-1.5 bg-stone-100 dark:bg-stone-900 p-1 rounded-xl border border-stone-200 dark:border-stone-700/80">
                  {opcionesTema.map(({ id, label, Icono }) => {
                    const activo = temaPreferido === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => handleCambiarTema(id)}
                        className={`py-1.5 px-1 rounded-lg text-[11px] font-bold flex flex-col items-center justify-center gap-1 transition ${
                          activo
                            ? 'bg-amber-500 text-stone-950 shadow-xs'
                            : 'text-stone-600 dark:text-stone-400 hover:text-stone-800 dark:hover:text-stone-200'
                        }`}
                      >
                        <Icono size={13} />
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Interruptor de Guía Interactiva Paso a Paso */}
              <div
                data-tour="drawer-tour-toggle"
                className="p-3 rounded-2xl bg-stone-50 dark:bg-stone-800/90 border border-stone-200 dark:border-stone-700/70"
              >
                <button
                  type="button"
                  role="switch"
                  aria-checked={tourEnabled}
                  onClick={handleToggleGuiaInteractiva}
                  className="w-full flex items-center justify-between gap-2 text-left"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="p-1.5 bg-stone-100 dark:bg-stone-900 rounded-xl text-amber-600 dark:text-amber-400 shrink-0">
                      <Compass size={15} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-stone-800 dark:text-stone-100 leading-tight">
                        Guía interactiva paso a paso
                      </p>
                      <p
                        className={`text-[10px] font-semibold mt-0.5 ${
                          tourEnabled
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-stone-400'
                        }`}
                      >
                        {tourEnabled ? 'Activada' : 'Desactivada'}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`w-10 h-5.5 rounded-full p-0.5 transition-colors flex items-center shrink-0 ${
                      tourEnabled
                        ? 'bg-amber-500 justify-end'
                        : 'bg-stone-300 dark:bg-stone-700 justify-start'
                    }`}
                  >
                    <span className="w-4.5 h-4.5 rounded-full bg-white shadow-xs block" />
                  </span>
                </button>
              </div>

              {/* Módulo de Copia de Seguridad y Ficha Médica */}
              <div
                data-tour="drawer-backup"
                className="p-3 rounded-2xl bg-stone-50 dark:bg-stone-800/90 border border-stone-200 dark:border-stone-700/70 space-y-2.5"
              >
                <div className="flex items-center gap-2">
                  <div className="p-1.5 bg-stone-100 dark:bg-stone-900 rounded-xl text-amber-600 dark:text-amber-400">
                    <ShieldCheck size={15} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-stone-800 dark:text-stone-100">
                      Copia de Seguridad y Ficha Médica
                    </p>
                    <p className="text-[10px] text-stone-400">
                      Tu historial y récipes en un solo archivo
                    </p>
                    {ultimoRespaldo && (
                      <p className="text-[9px] font-semibold text-emerald-600 dark:text-emerald-400 mt-0.5">
                        Última copia: {ultimoRespaldo}
                      </p>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <button
                    type="button"
                    disabled={procesandoBackup !== null}
                    onClick={handleExportar}
                    className="w-full flex items-center justify-center gap-2 py-2 px-3 bg-stone-800 dark:bg-stone-700 hover:bg-stone-700 dark:hover:bg-stone-600 disabled:opacity-60 text-stone-100 text-xs font-bold rounded-xl transition shadow-xs"
                  >
                    <Download size={14} />
                    <span>
                      {procesandoBackup === 'guardando'
                        ? 'Preparando copia...'
                        : 'Guardar copia de seguridad'}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={procesandoBackup !== null}
                    onClick={handleImportarClick}
                    className="w-full flex items-center justify-center gap-2 py-2 px-3 bg-stone-100 dark:bg-stone-900 hover:bg-stone-200 dark:hover:bg-stone-800 disabled:opacity-60 text-stone-700 dark:text-stone-200 text-xs font-bold rounded-xl transition border border-stone-200 dark:border-stone-700"
                  >
                    <Upload size={14} />
                    <span>
                      {procesandoBackup === 'recuperando'
                        ? 'Recuperando historial...'
                        : 'Recuperar copia de seguridad'}
                    </span>
                  </button>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".zip,.json,application/zip,application/json"
                    onChange={handleArchivoSeleccionado}
                    className="hidden"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleGenerarFichaPdf}
                  className="w-full flex items-center justify-center gap-2 py-2 px-3 bg-amber-500 hover:bg-amber-600 text-stone-950 text-xs font-extrabold rounded-xl transition shadow-xs"
                >
                  <Receipt size={14} />
                  <span>Descargar Ficha Médica (PDF)</span>
                </button>

                {mensajeBackup && (
                  <div
                    className={`p-2 rounded-lg text-[11px] font-medium text-center ${
                      mensajeBackup.tipo === 'exito'
                        ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                        : 'bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300'
                    }`}
                  >
                    {mensajeBackup.texto}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Pie del Drawer: Sección Legal Permanente + Cerrar Sesión */}
          <div className="shrink-0 p-3 border-t border-stone-200 dark:border-stone-800 space-y-2 bg-stone-50/70 dark:bg-stone-900">
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 px-1 text-[10px] font-extrabold uppercase tracking-wider text-stone-400">
                <Scale size={11} className="text-amber-500" />
                <span>Legal y Privacidad</span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                <button
                  type="button"
                  onClick={() => setDocumentoLegalAbierto('aviso_medico')}
                  className="py-1.5 px-1.5 rounded-lg bg-white dark:bg-stone-800 hover:border-amber-500/60 border border-stone-200 dark:border-stone-700/80 text-[10px] font-bold text-stone-700 dark:text-stone-300 flex flex-col items-center justify-center gap-0.5 transition"
                >
                  <ShieldCheck size={12} className="text-amber-600 dark:text-amber-400" />
                  <span className="truncate max-w-full">Aviso Médico</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDocumentoLegalAbierto('privacidad')}
                  className="py-1.5 px-1.5 rounded-lg bg-white dark:bg-stone-800 hover:border-amber-500/60 border border-stone-200 dark:border-stone-700/80 text-[10px] font-bold text-stone-700 dark:text-stone-300 flex flex-col items-center justify-center gap-0.5 transition"
                >
                  <Lock size={12} className="text-amber-600 dark:text-amber-400" />
                  <span className="truncate max-w-full">Privacidad</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDocumentoLegalAbierto('terminos')}
                  className="py-1.5 px-1.5 rounded-lg bg-white dark:bg-stone-800 hover:border-amber-500/60 border border-stone-200 dark:border-stone-700/80 text-[10px] font-bold text-stone-700 dark:text-stone-300 flex flex-col items-center justify-center gap-0.5 transition"
                >
                  <FileText size={12} className="text-amber-600 dark:text-amber-400" />
                  <span className="truncate max-w-full">Términos</span>
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogoutClick}
              className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400 border border-red-200/70 dark:border-red-900/40 text-xs font-bold hover:bg-red-100 dark:hover:bg-red-950/50 transition"
            >
              <LogOut size={15} />
              <span>Cerrar sesión</span>
            </button>
          </div>
        </aside>

        {/* Modal de Información Legal */}
        <LegalInfoModal
          documentoId={documentoLegalAbierto}
          onSelectDocumento={setDocumentoLegalAbierto}
          onClose={() => setDocumentoLegalAbierto(null)}
        />

        {/* Header Principal Unificado */}
        <header className="shrink-0 bg-white dark:bg-stone-800 border-b border-stone-200 dark:border-stone-700/70 text-stone-800 dark:text-stone-100 safe-area-header pb-2.5 landscape:pb-1.5 shadow-xs z-10 flex justify-between items-center gap-2 transition-colors duration-300">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              data-tour="menu-drawer"
              onClick={() => setDrawerAbierto(true)}
              title="Abrir menú lateral"
              aria-label="Abrir menú lateral"
              className="p-2 landscape:p-1.5 bg-stone-100 hover:bg-stone-200 dark:bg-stone-700/80 dark:hover:bg-stone-700 rounded-xl text-amber-600 dark:text-amber-400 transition active:scale-95 shrink-0"
            >
              <Menu size={18} />
            </button>
            <div className="min-w-0 flex flex-col landscape:flex-row landscape:items-baseline landscape:gap-2">
              <h1 className="text-base sm:text-lg landscape:text-base font-extrabold leading-tight text-stone-800 dark:text-stone-100 truncate">
                MediTracker
              </h1>
              <p className="text-[10px] text-stone-500 dark:text-stone-400 truncate">
                Perfil: {user?.nombre || 'Usuario'}
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              data-tour="profile-switch"
              onClick={() => {
                setDrawerAbierto(true);
                setSelectorPerfilAbierto(true);
              }}
              title="Cambiar perfil activo"
              className="w-8 h-8 landscape:w-7 landscape:h-7 bg-amber-500/15 hover:bg-amber-500/25 text-amber-700 dark:text-amber-300 border border-amber-500/30 rounded-full flex items-center justify-center text-xs font-extrabold shadow-xs transition"
            >
              {initials}
            </button>
            <button 
              type="button"
              onClick={handleLogoutClick}
              title="Cerrar sesión"
              className="p-1.5 bg-stone-100 hover:bg-stone-200 dark:bg-stone-700/80 dark:hover:bg-stone-700 rounded-lg text-stone-600 dark:text-stone-300 transition"
            >
              <LogOut size={16} />
            </button>
          </div>
        </header>

        {/* Escenario Fijo 100dvh */}
        <main className="flex-1 min-h-0 overflow-hidden flex flex-col py-2 landscape:py-1.5 pl-[max(0.875rem,env(safe-area-inset-left))] pr-[max(0.875rem,env(safe-area-inset-right))] text-stone-800 dark:text-stone-100">
          <Outlet /> 
        </main>

        {/* Barra Inferior */}
        <div className="shrink-0 w-full z-20">
          <BottomNav />
        </div>
      </div>
    </div>
  );
}