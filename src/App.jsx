import { Routes, Route, Navigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { APP_MODULES } from './modules.config';
import { AuthService } from './core/auth/auth';
import { SystemBarsService } from './core/native/systemBarsService';

// 1. Núcleo (Core Layout)
import MainLayout from './core/layout/MainLayout';

// 2. Módulos Independientes (Features / Legos)
import Login from './features/auth/Login';
import Dashboard from './features/dashboard/Dashboard';
import Tratamientos from './features/tratamientos/Tratamientos';
import Consultas from './features/consultas/Consultas';
import Casos from './features/casos/Casos';
import Examenes from './features/examenes/Examenes';
import BannerAlarmaViva from './features/shared/BannerAlarmaViva';

export default function App() {
  const [usuario, setUsuario] = useState(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    const usuarioGuardado = AuthService.getCurrentUser();
    if (usuarioGuardado) {
      setUsuario(usuarioGuardado);
    }
    setCargando(false);
  }, []);

  // Sincronización reactiva de barras nativas de Android con el tema visual activo
  useEffect(() => {
    const sincronizarBarrasNativas = () => {
      const tieneClaseDark = document.documentElement.classList.contains('dark');
      const prefiereDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
      SystemBarsService.aplicarTema(tieneClaseDark || prefiereDark);
    };

    sincronizarBarrasNativas();

    const observer = new MutationObserver(sincronizarBarrasNativas);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    mediaQuery.addEventListener?.('change', sincronizarBarrasNativas);

    return () => {
      observer.disconnect();
      mediaQuery.removeEventListener?.('change', sincronizarBarrasNativas);
    };
  }, []);

  const handleLogin = (userObj) => {
    setUsuario(userObj);
  };

  const handleLogout = () => {
    AuthService.logout();
    setUsuario(null);
  };

  if (cargando) return null;

  if (!usuario) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <>
      <BannerAlarmaViva usuario={usuario} />
      <Routes key={usuario.username}>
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
    </>
  );
}