import { useState } from 'react';
import { Pill, User, KeyRound, BadgeCheck, AlertCircle } from 'lucide-react';
import { AuthService } from '../../core/auth/auth';

export default function Login({ onLogin }) {
  const [modoRegistro, setModoRegistro] = useState(false);
  const [nombreCompleto, setNombreCompleto] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);

  const handleSubmit = (e) => {
    e.preventDefault();
    setError(null);

    const userClean = username.trim().toLowerCase();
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
      const res = AuthService.register(userClean, passClean, nombreCompleto.trim() || username.trim());
      if (res.success) {
        onLogin(AuthService.getCurrentUser());
      } else {
        setError(res.message);
      }
    } else {
      const res = AuthService.login(userClean, passClean);
      if (res.success) {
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

  return (
    <div className="min-h-screen bg-gray-900 flex items-center justify-center p-4">
      <div className="bg-gray-800 w-full max-w-sm rounded-2xl p-6 shadow-2xl border border-gray-700 space-y-6">
        <div className="text-center space-y-2">
          <div className="bg-blue-600 w-12 h-12 rounded-2xl flex items-center justify-center mx-auto shadow-lg shadow-blue-500/30">
            <Pill className="text-white" size={28} />
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">MediTracker</h1>
          <p className="text-xs text-gray-400">Gestión Clínica Offline</p>
        </div>

        {/* Selector Iniciar Sesión / Registro */}
        <div className="grid grid-cols-2 bg-gray-900/70 p-1 rounded-xl border border-gray-700">
          <button
            type="button"
            onClick={() => cambiarModo(false)}
            className={`py-2 text-xs font-semibold rounded-lg transition-all ${
              !modoRegistro
                ? 'bg-blue-600 text-white shadow'
                : 'text-gray-400 hover:text-gray-200'
            }`}
          >
            Iniciar Sesión
          </button>
          <button
            type="button"
            onClick={() => cambiarModo(true)}
            className={`py-2 text-xs font-semibold rounded-lg transition-all ${
              modoRegistro
                ? 'bg-blue-600 text-white shadow'
                : 'text-gray-400 hover:text-gray-200'
            }`}
          >
            Crear Cuenta
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {modoRegistro && (
            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1">
                Nombre a mostrar
              </label>
              <div className="relative">
                <BadgeCheck className="absolute left-3 top-3 text-gray-400" size={18} />
                <input
                  type="text"
                  placeholder="Ej. Lenin"
                  value={nombreCompleto}
                  onChange={(e) => setNombreCompleto(e.target.value)}
                  className="w-full pl-10 pr-3 py-2.5 bg-gray-900/60 border border-gray-700 rounded-xl text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                  required
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1">
              Nombre de Usuario
            </label>
            <div className="relative">
              <User className="absolute left-3 top-3 text-gray-400" size={18} />
              <input
                type="text"
                placeholder="Ej. leninrx"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full pl-10 pr-3 py-2.5 bg-gray-900/60 border border-gray-700 rounded-xl text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1">
              Contraseña
            </label>
            <div className="relative">
              <KeyRound className="absolute left-3 top-3 text-gray-400" size={18} />
              <input
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-3 py-2.5 bg-gray-900/60 border border-gray-700 rounded-xl text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                required
              />
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 p-2.5 rounded-xl bg-red-900/40 border border-red-800 text-red-300 text-xs">
              <AlertCircle size={16} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            className="w-full py-3 bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white font-semibold rounded-xl shadow-lg shadow-blue-600/30 transition-all text-sm mt-2"
          >
            {modoRegistro ? 'Registrar y Entrar' : 'Iniciar Sesión'}
          </button>
        </form>
      </div>
    </div>
  );
}