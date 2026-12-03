import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { useState, useEffect, useRef, useCallback } from 'react';
import { APP_MODULES } from './modules.config';
import { AuthService } from './core/auth/auth';
import { ThemeService } from './core/theme/themeService';
import { hasAcceptedCurrentLegalTerms } from './core/legal/legalTexts';
import { TourProvider } from './core/tour/TourContext';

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
import LegalDisclaimerModal from './features/legal/LegalDisclaimerModal';
import SplashOverlay from './shared/ui/SplashOverlay';

export default function App() {
  const navigate = useNavigate();
  const [usuario, setUsuario] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [mostrarSplash, setMostrarSplash] = useState(true);
  const [terminosAceptados, setTerminosAceptados] = useState(() =>
    hasAcceptedCurrentLegalTerms()
  );
  const coldStartEjecutadoRef = useRef(false);

  useEffect(() => {
    if (coldStartEjecutadoRef.current) return;
    coldStartEjecutadoRef.current = true;

    const usuarioGuardado = AuthService.getCurrentUser();
    if (usuarioGuardado) {
      setUsuario(usuarioGuardado);
    }
    setCargando(false);

    // Regla estricta: únicamente en el arranque en frío (cold start) aterrizar en Inicio (/)
    if (window.location.pathname !== '/') {
      navigate('/', { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Inicialización y escucha reactiva del tema (Automático del teléfono / Claro / Oscuro)
  useEffect(() => {
    const cleanup = ThemeService.init();
    return cleanup;
  }, []);

  const handleFinalizarSplash = useCallback(() => {
    setMostrarSplash(false);
  }, []);

  const handleLogin = (userObj) => {
    setUsuario(userObj);
    navigate('/', { replace: true, state: { resetTs: Date.now() } });
  };

  const handleSwitchUser = (userObj) => {
    if (!userObj) return;
    setUsuario(userObj);
    navigate('/', { replace: true, state: { resetTs: Date.now() } });
  };

  const handleLogout = () => {
    AuthService.logout();
    setUsuario(null);
    navigate('/', { replace: true });
  };

  if (cargando) return null;

  // Splash Screen de 1.2s coordinado antes del modal legal o pantalla de acceso
  if (mostrarSplash) {
    return <SplashOverlay onFinish={handleFinalizarSplash} duracionMs={1200} />;
  }

  if (!terminosAceptados) {
    return <LegalDisclaimerModal onAceptar={() => setTerminosAceptados(true)} />;
  }

  if (!usuario) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <TourProvider usuario={usuario}>
      <BannerAlarmaViva usuario={usuario} />
      <Routes key={usuario.username}>
        <Route
          element={
            <MainLayout
              user={usuario}
              onLogout={handleLogout}
              onSwitchUser={handleSwitchUser}
            />
          }
        >
          {APP_MODULES.dashboard.enabled && (
            <Route path={APP_MODULES.dashboard.path} element={<Dashboard usuario={usuario} />} />
          )}
          {APP_MODULES.tratamientos.enabled && (
            <Route path={APP_MODULES.tratamientos.path} element={<Tratamientos usuario={usuario} />} />
          )}
          {APP_MODULES.consultas.enabled && (
            <Route path={APP_MODULES.consultas.path} element={<Consultas usuario={usuario} />} />
          )}
          {APP_MODULES.casos.enabled && (
            <Route path={APP_MODULES.casos.path} element={<Casos usuario={usuario} />} />
          )}
          {APP_MODULES.examenes.enabled && (
            <Route path={APP_MODULES.examenes.path} element={<Examenes usuario={usuario} />} />
          )}
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </TourProvider>
  );
}