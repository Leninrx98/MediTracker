import { Routes, Route, Navigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { APP_MODULES } from './modules.config';

// 1. Núcleo (Core Layout)
import MainLayout from './core/layout/MainLayout';

// 2. Módulos Independientes (Features / Legos)
import Login from './features/auth/Login';
import Dashboard from './features/dashboard/Dashboard';
import Tratamientos from './features/tratamientos/Tratamientos';
import Consultas from './features/consultas/Consultas';
import Casos from './features/casos/Casos';
import Examenes from './features/examenes/Examenes';

export default function App() {
  const [usuario, setUsuario] = useState(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    const usuarioGuardado = localStorage.getItem('meditracker_usuario');
    if (usuarioGuardado) {
      setUsuario(usuarioGuardado);
    }
    setCargando(false);
  }, []);

  const handleLogin = (nombre) => {
    localStorage.setItem('meditracker_usuario', nombre);
    setUsuario(nombre);
  };

  const handleLogout = () => {
    localStorage.removeItem('meditracker_usuario');
    setUsuario(null);
  };

  if (cargando) return null;

  if (!usuario) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <Routes>
      <Route element={<MainLayout user={usuario} onLogout={handleLogout} />}>
        {APP_MODULES.dashboard.enabled && (
          <Route path={APP_MODULES.dashboard.path} element={<Dashboard usuario={usuario} />} />
        )}
        {APP_MODULES.tratamientos.enabled && (
          <Route path={APP_MODULES.tratamientos.path} element={<Tratamientos />} />
        )}
        {APP_MODULES.consultas.enabled && (
          <Route path={APP_MODULES.consultas.path} element={<Consultas />} />
        )}
        {APP_MODULES.casos.enabled && (
          <Route path={APP_MODULES.casos.path} element={<Casos />} />
        )}
        {APP_MODULES.examenes.enabled && (
          <Route path={APP_MODULES.examenes.path} element={<Examenes />} />
        )}
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}