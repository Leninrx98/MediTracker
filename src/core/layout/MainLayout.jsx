import { useState, useRef } from 'react';
import { Outlet } from 'react-router-dom';
import BottomNav from './BottomNav';
import { AuthService } from '../auth/auth';
import { BackupService } from '../db/backupService';
import { FichaClinicaService } from '../reports/fichaClinicaService';
import { ThemeService } from '../theme/themeService';
import {
  LogOut,
  Menu,
  X,
  Database,
  Download,
  Upload,
  Receipt,
  Sun,
  Moon,
  Smartphone,
  Palette
} from 'lucide-react';

export default function MainLayout({ onLogout, user }) {
  const [drawerAbierto, setDrawerAbierto] = useState(false);
  const [mensajeBackup, setMensajeBackup] = useState(null);
  const [temaPreferido, setTemaPreferido] = useState(() => ThemeService.getPreferencia());
  const fileInputRef = useRef(null);

  const handleLogoutClick = () => {
    AuthService.logout();
    onLogout();
  };

  const handleCambiarTema = (nuevoTema) => {
    const aplicado = ThemeService.setPreferencia(nuevoTema);
    setTemaPreferido(aplicado);
  };

  const handleExportar = () => {
    const res = BackupService.exportarDatos();
    if (res.ok) setMensajeBackup({ tipo: 'exito', texto: 'Copia JSON descargada.' });
    else setMensajeBackup({ tipo: 'error', texto: res.error });
    setTimeout(() => setMensajeBackup(null), 4000);
  };

  const handleImportarClick = () => fileInputRef.current?.click();

  const handleArchivoSeleccionado = async (e) => {
    const archivo = e.target.files?.[0];
    if (!archivo) return;
    const res = await BackupService.importarDatos(archivo);
    if (res.ok) {
      setMensajeBackup({ tipo: 'exito', texto: 'Datos restaurados. Recargando...' });
      setTimeout(() => window.location.reload(), 1200);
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
      setDrawerAbierto(false);
    }
  };

  const initials = user?.nombre ? user.nombre.substring(0, 2).toUpperCase() : 'LR';

  const opcionesTema = [
    { id: 'system', label: 'Teléfono', Icono: Smartphone },
    { id: 'light', label: 'Claro', Icono: Sun },
    { id: 'dark', label: 'Oscuro', Icono: Moon }
  ];

  return (
    <div className="bg-stone-200/70 dark:bg-stone-950 h-dvh flex justify-center overflow-hidden transition-colors duration-300">
      <div className="w-full max-w-md bg-stone-50 dark:bg-stone-900 h-full flex flex-col relative shadow-xl overflow-hidden border-x border-stone-200/80 dark:border-stone-800/80 transition-colors duration-300">
        
        {/* Fondo oscuro al abrir el menú lateral */}
        {drawerAbierto && (
          <div
            onClick={() => setDrawerAbierto(false)}
            className="absolute inset-0 bg-stone-950/60 backdrop-blur-[1px] z-30 transition-opacity"
            aria-hidden="true"
          />
        )}

        {/* Drawer Lateral Izquierdo */}
        <aside
          className={`absolute top-0 left-0 h-full w-72 bg-white dark:bg-stone-900 border-r border-stone-200 dark:border-stone-800 z-40 transform transition-transform duration-300 ease-out flex flex-col justify-between ${
            drawerAbierto ? 'translate-x-0' : '-translate-x-full'
          }`}
          aria-label="Menú lateral de configuración y respaldo"
        >
          <div className="overflow-y-auto no-scrollbar">
            {/* Cabecera del Drawer */}
            <div className="bg-stone-100 dark:bg-stone-800 border-b border-stone-200 dark:border-stone-700/70 text-stone-800 dark:text-stone-100 p-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30 rounded-full flex items-center justify-center text-sm font-extrabold shrink-0">
                  {initials}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold truncate">{user?.nombre || 'Usuario'}</p>
                  <p className="text-[10px] text-stone-500 dark:text-stone-400 truncate">
                    @{user?.username || 'perfil'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDrawerAbierto(false)}
                className="p-1.5 rounded-lg bg-stone-200/80 hover:bg-stone-200 dark:bg-stone-700/80 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-200 transition"
                aria-label="Cerrar menú lateral"
              >
                <X size={16} />
              </button>
            </div>

            <div id="drawer-settings-slot" className="p-4 space-y-3">
              {/* Selector de Apariencia / Tema */}
              <div className="p-3.5 rounded-2xl bg-stone-50 dark:bg-stone-800/90 border border-stone-200 dark:border-stone-700/70 space-y-2.5">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-stone-100 dark:bg-stone-900 rounded-xl text-amber-600 dark:text-amber-400">
                    <Palette size={16} />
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

              {/* Módulo de Respaldo y Reporte Clínico */}
              <div className="p-3.5 rounded-2xl bg-stone-50 dark:bg-stone-800/90 border border-stone-200 dark:border-stone-700/70 space-y-3">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-stone-100 dark:bg-stone-900 rounded-xl text-amber-600 dark:text-amber-400">
                    <Database size={16} />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-stone-800 dark:text-stone-100">
                      Respaldo y Reporte Clínico
                    </p>
                    <p className="text-[10px] text-stone-400">
                      Datos 100% locales en tu dispositivo
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleExportar}
                    className="flex items-center justify-center gap-1.5 py-2 px-2.5 bg-stone-800 dark:bg-stone-700 hover:bg-stone-700 dark:hover:bg-stone-600 text-stone-100 text-[11px] font-semibold rounded-xl transition shadow-xs"
                  >
                    <Download size={13} />
                    <span>Exportar JSON</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleImportarClick}
                    className="flex items-center justify-center gap-1.5 py-2 px-2.5 bg-stone-100 dark:bg-stone-900 hover:bg-stone-200 dark:hover:bg-stone-800 text-stone-700 dark:text-stone-200 text-[11px] font-semibold rounded-xl transition border border-stone-200 dark:border-stone-700"
                  >
                    <Upload size={13} />
                    <span>Restaurar JSON</span>
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".json,application/json"
                    onChange={handleArchivoSeleccionado}
                    className="hidden"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleGenerarFichaPdf}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-3 bg-amber-500 hover:bg-amber-600 text-stone-950 text-xs font-extrabold rounded-xl transition shadow-xs"
                >
                  <Receipt size={14} />
                  <span>Generar Ficha Clínica (PDF)</span>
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

          <div className="p-4 border-t border-stone-200 dark:border-stone-800">
            <button
              type="button"
              onClick={handleLogoutClick}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400 border border-red-200/70 dark:border-red-900/40 text-xs font-bold hover:bg-red-100 dark:hover:bg-red-950/50 transition"
            >
              <LogOut size={15} />
              <span>Cerrar sesión</span>
            </button>
          </div>
        </aside>

        {/* Header Principal Unificado */}
        <header className="bg-white dark:bg-stone-800 border-b border-stone-200 dark:border-stone-700/70 text-stone-800 dark:text-stone-100 p-4 shadow-xs z-10 flex justify-between items-center transition-colors duration-300">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setDrawerAbierto(true)}
              title="Abrir menú lateral"
              aria-label="Abrir menú lateral"
              className="p-2 bg-stone-100 hover:bg-stone-200 dark:bg-stone-700/80 dark:hover:bg-stone-700 rounded-xl text-amber-600 dark:text-amber-400 transition active:scale-95"
            >
              <Menu size={18} />
            </button>
            <div>
              <h1 className="text-xl font-extrabold leading-tight text-stone-800 dark:text-stone-100">
                MediTracker
              </h1>
              <p className="text-[10px] text-stone-500 dark:text-stone-400">
                Hola, {user?.nombre || 'Usuario'}
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 rounded-full flex items-center justify-center text-sm font-extrabold shadow-xs">
              {initials}
            </div>
            <button 
              onClick={handleLogoutClick}
              title="Cerrar sesión"
              className="p-1.5 bg-stone-100 hover:bg-stone-200 dark:bg-stone-700/80 dark:hover:bg-stone-700 rounded-lg text-stone-600 dark:text-stone-300 transition"
            >
              <LogOut size={16} />
            </button>
          </div>
        </header>

        {/* Área de Contenido con Scroll */}
        <main className="flex-1 overflow-y-auto p-4 pb-20 no-scrollbar text-stone-800 dark:text-stone-100">
          <Outlet /> 
        </main>

        {/* Barra Inferior Contenida Exactamente en el Ancho de la App */}
        <div className="shrink-0 w-full z-20">
          <BottomNav />
        </div>
      </div>
    </div>
  );
}