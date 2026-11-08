import { useState } from 'react';
import { AuthService } from '../services/auth';
import { Pill, User, Lock, AlertCircle, CheckCircle2 } from 'lucide-react';

export default function Login({ onLoginSuccess }) {
  const [isRegistering, setIsRegistering] = useState(false);
  const [isRecovering, setIsRecovering] = useState(false);
  
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [nombre, setNombre] = useState('');
  
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (isRecovering) {
      const res = AuthService.recoverPassword(username);
      if (res.success) setSuccessMsg(res.message);
      else setErrorMsg(res.message);
      return;
    }

    if (isRegistering) {
      const res = AuthService.register(username, password, nombre);
      if (res.success) onLoginSuccess();
      else setErrorMsg(res.message);
    } else {
      const res = AuthService.login(username, password);
      if (res.success) onLoginSuccess();
      else setErrorMsg(res.message);
    }
  };

  return (
    <div className="bg-gray-100 dark:bg-gray-900 h-screen flex justify-center items-center p-4 transition-colors">
      <div className="w-full max-w-md bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-xl border border-gray-100 dark:border-gray-700 transition-colors">
        
        {/* Cabecera */}
        <div className="text-center mb-6">
          <div className="w-12 h-12 bg-blue-600 text-white rounded-xl mx-auto flex items-center justify-center mb-3 shadow-md">
            <Pill size={24} />
          </div>
          <h1 className="text-xl font-bold text-gray-800 dark:text-gray-100">MediTracker</h1>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Acceso Rápido - Modo Desarrollo</p>
        </div>

        {/* Alertas */}
        {errorMsg && (
          <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg flex items-center gap-2 text-red-700 dark:text-red-300 text-xs">
            <AlertCircle size={16} shrink="0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="mb-4 p-3 bg-green-50 dark:bg-green-900/30 border border-green-200 dark:border-green-800 rounded-lg flex items-center gap-2 text-green-700 dark:text-green-300 text-xs">
            <CheckCircle2 size={16} shrink="0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Formulario */}
        <form onSubmit={handleSubmit} className="space-y-4">
          
          {isRegistering && (
            <div>
              <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Nombre para mostrar</label>
              <div className="relative">
                <User className="absolute left-3 top-2.5 text-gray-400" size={18} />
                <input 
                  type="text" 
                  placeholder="Ej. Lenin"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  className="w-full pl-10 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-transparent text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Nombre de Usuario</label>
            <div className="relative">
              <User className="absolute left-3 top-2.5 text-gray-400" size={18} />
              <input 
                type="text" 
                placeholder="Ej. leninrx"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full pl-10 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-transparent text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
          </div>

          {!isRecovering && (
            <div>
              <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Contraseña</label>
              <div className="relative">
                <Lock className="absolute left-3 top-2.5 text-gray-400" size={18} />
                <input 
                  type="password" 
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-transparent text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
            </div>
          )}

          <button 
            type="submit" 
            className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold transition shadow-sm mt-2"
          >
            {isRecovering ? 'Restablecer Clave' : (isRegistering ? 'Crear Cuenta' : 'Iniciar Sesión')}
          </button>
        </form>

        {/* Navegación inferior del login */}
        <div className="mt-4 text-center space-y-2 text-xs">
          {!isRecovering ? (
            <>
              <button 
                onClick={() => { setIsRegistering(!isRegistering); setErrorMsg(''); setSuccessMsg(''); }}
                className="text-blue-600 dark:text-blue-400 hover:underline block w-full"
              >
                {isRegistering ? '¿Ya tienes cuenta? Inicia sesión' : '¿No tienes cuenta? Regístrate'}
              </button>
              
              {!isRegistering && (
                <button 
                  onClick={() => { setIsRecovering(true); setErrorMsg(''); setSuccessMsg(''); }}
                  className="text-gray-500 dark:text-gray-400 hover:underline block w-full"
                >
                  ¿Olvidaste tu contraseña?
                </button>
              )}
            </>
          ) : (
            <button 
              onClick={() => { setIsRecovering(false); setErrorMsg(''); setSuccessMsg(''); }}
              className="text-blue-600 dark:text-blue-400 hover:underline block w-full font-semibold"
            >
              Volver al inicio de sesión
            </button>
          )}
        </div>

      </div>
    </div>
  );
}