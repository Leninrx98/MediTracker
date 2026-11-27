import { useState, useEffect } from 'react';
import {
  Pill,
  User,
  KeyRound,
  BadgeCheck,
  AlertCircle,
  Users,
  Sun,
  Moon,
  Smartphone
} from 'lucide-react';
import { AuthService } from '../../core/auth/auth';
import { ThemeService } from '../../core/theme/themeService';
import { useNavigate } from 'react-router-dom';

export default function Login({ onLogin }) {
  const navigate = useNavigate();
  const [modoRegistro, setModoRegistro] = useState(false);
  const [nombreCompleto, setNombreCompleto] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [perfilesLocales, setPerfilesLocales] = useState([]);
  const [temaPreferido, setTemaPreferido] = useState(() => ThemeService.getPreferencia());

  useEffect(() => {
    try {
      const raw = localStorage.getItem('meditracker_users');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setPerfilesLocales(parsed);
        } else if (typeof parsed === 'object' && parsed !== null) {
          setPerfilesLocales(Object.values(parsed));
        }
      }
    } catch {
      setPerfilesLocales([]);
    }
  }, []);

  const rotarTema = () => {
    const orden = ['system', 'light', 'dark'];
    const siguiente = orden[(orden.indexOf(temaPreferido) + 1) % orden.length];
    ThemeService.setPreferencia(siguiente);
    setTemaPreferido(siguiente);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError(null);

    const userClean = username.trim().toLowerCase().replace(/\s+/g, '_');
    const passClean = password.trim();

    if (!userClean || !passClean) {
      setError('Por favor completa usuario y contraseña.');
      return;
    }

    if (modoRegistro) {
      if (passClean.length < 4) {
        setError('La contraseña debe tener al menos 4 caracteres.');
        return;
      }
      const res = AuthService.register(
        userClean,
        passClean,
        nombreCompleto.trim() || username.trim()
      );
      if (res.success) {
        navigate('/', { replace: true });
        onLogin(AuthService.getCurrentUser());
      } else {
        setError(res.message);
      }
    } else {
      const res = AuthService.login(userClean, passClean);
      if (res.success) {
        navigate('/', { replace: true });
        onLogin(AuthService.getCurrentUser());
      } else {
        setError(res.message);
      }
    }
  };

  const cambiarModo = (nuevoModo) => {
    setModoRegistro(nuevoModo);
    setError(null);
  };

  const seleccionarPerfilExistente = (perfil) => {
    setModoRegistro(false);
    setUsername(perfil.username || '');
    setPassword('');
    setError(null);
  };

  const infoTema =
    temaPreferido === 'light'
      ? { label: 'Claro', Icono: Sun }
      : temaPreferido === 'dark'
        ? { label: 'Oscuro', Icono: Moon }
        : { label: 'Auto', Icono: Smartphone };

  const IconoTema = infoTema.Icono;

  return (
    <div className="min-h-dvh bg-stone-100 dark:bg-stone-950 flex items-center justify-center p-4 transition-colors duration-300">
      <div className="bg-white dark:bg-stone-900 w-full max-w-sm rounded-2xl p-6 shadow-2xl border border-stone-200 dark:border-stone-800 space-y-5 relative transition-colors duration-300">
        {/* Botón rápido de tema en esquina superior */}
        <button
          type="button"
          onClick={rotarTema}
          title="Cambiar tema (Automático / Claro / Oscuro)"
          className="absolute top-4 right-4 px-2.5 py-1.5 rounded-xl bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 border border-stone-200 dark:border-stone-700 text-stone-600 dark:text-amber-400 text-[11px] font-bold flex items-center gap-1.5 transition"
        >
          <IconoTema size={13} />
          <span>{infoTema.label}</span>
        </button>

        <div className="text-center space-y-2 pt-1">
          <div className="bg-amber-500 w-12 h-12 rounded-2xl flex items-center justify-center mx-auto shadow-lg shadow-amber-500/25">
            <Pill className="text-stone-950" size={26} />
          </div>
          <h1 className="text-2xl font-extrabold text-stone-800 dark:text-stone-100 tracking-tight">
            MediTracker
          </h1>
          <p className="text-xs text-stone-500 dark:text-stone-400">
            Gestión Clínica Multi-Perfil Offline
          </p>
        </div>

        {/* Selector Rápido de Perfiles Guardados en el Dispositivo */}
        {!modoRegistro && perfilesLocales.length > 0 && (
          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold text-stone-500 dark:text-stone-400 flex items-center gap-1.5">
              <Users size={13} className="text-amber-600 dark:text-amber-400" /> Perfiles en este dispositivo
            </p>
            <div className="flex flex-wrap gap-1.5">
              {perfilesLocales.map((p, idx) => {
                const activo = username.toLowerCase() === (p.username || '').toLowerCase();
                return (
                  <button
                    key={p.username || idx}
                    type="button"
                    onClick={() => seleccionarPerfilExistente(p)}
                    className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition flex items-center gap-1.5 ${
                      activo
                        ? 'bg-amber-500/15 border-amber-500 text-amber-800 dark:text-amber-300'
                        : 'bg-stone-50 dark:bg-stone-800/80 border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-300 hover:border-amber-400/60'
                    }`}
                  >
                    <span className="w-5 h-5 rounded-full bg-amber-500 text-stone-950 text-[10px] font-extrabold flex items-center justify-center uppercase">
                      {(p.nombre || p.username || 'U').charAt(0)}
                    </span>
                    <span>{p.nombre || p.username}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Selector Iniciar Sesión / Registro */}
        <div className="grid grid-cols-2 bg-stone-100 dark:bg-stone-950/70 p-1 rounded-xl border border-stone-200 dark:border-stone-800">
          <button
            type="button"
            onClick={() => cambiarModo(false)}
            className={`py-2 text-xs font-bold rounded-lg transition-all ${
              !modoRegistro
                ? 'bg-amber-500 text-stone-950 shadow-xs'
                : 'text-stone-500 dark:text-stone-400 hover:text-stone-800 dark:hover:text-stone-200'
            }`}
          >
            Iniciar Sesión
          </button>
          <button
            type="button"
            onClick={() => cambiarModo(true)}
            className={`py-2 text-xs font-bold rounded-lg transition-all ${
              modoRegistro
                ? 'bg-amber-500 text-stone-950 shadow-xs'
                : 'text-stone-500 dark:text-stone-400 hover:text-stone-800 dark:hover:text-stone-200'
            }`}
          >
            Crear Cuenta
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {modoRegistro && (
            <div>
              <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1">
                Nombre a mostrar
              </label>
              <div className="relative">
                <BadgeCheck className="absolute left-3 top-3 text-stone-400" size={18} />
                <input
                  type="text"
                  placeholder="Ej. Lenin"
                  value={nombreCompleto}
                  onChange={(e) => setNombreCompleto(e.target.value)}
                  className="w-full pl-10 pr-3 py-2.5 bg-stone-50 dark:bg-stone-800/80 border border-stone-300 dark:border-stone-700 rounded-xl text-sm text-stone-800 dark:text-stone-100 placeholder-stone-400 dark:placeholder-stone-500 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent transition-all"
                  required
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1">
              Nombre de Usuario
            </label>
            <div className="relative">
              <User className="absolute left-3 top-3 text-stone-400" size={18} />
              <input
                type="text"
                placeholder="Ej. leninrx"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full pl-10 pr-3 py-2.5 bg-stone-50 dark:bg-stone-800/80 border border-stone-300 dark:border-stone-700 rounded-xl text-sm text-stone-800 dark:text-stone-100 placeholder-stone-400 dark:placeholder-stone-500 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent transition-all"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1">
              Contraseña
            </label>
            <div className="relative">
              <KeyRound className="absolute left-3 top-3 text-stone-400" size={18} />
              <input
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-3 py-2.5 bg-stone-50 dark:bg-stone-800/80 border border-stone-300 dark:border-stone-700 rounded-xl text-sm text-stone-800 dark:text-stone-100 placeholder-stone-400 dark:placeholder-stone-500 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent transition-all"
                required
              />
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 p-2.5 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs">
              <AlertCircle size={16} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            className="w-full py-3 bg-amber-500 hover:bg-amber-600 active:scale-[0.98] text-stone-950 font-extrabold rounded-xl shadow-lg shadow-amber-500/25 transition-all text-sm mt-2"
          >
            {modoRegistro ? 'Registrar y Entrar' : 'Iniciar Sesión'}
          </button>
        </form>
      </div>
    </div>
  );
}