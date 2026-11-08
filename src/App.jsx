import { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthService } from './services/auth';
import MainLayout from './layouts/MainLayout';
import Dashboard from './pages/Dashboard';
import Tratamientos from './pages/Tratamientos';
import Casos from './pages/Casos';
import Consultas from './pages/Consultas';
import Login from './pages/Login';

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const checkUser = () => {
    const currentUser = AuthService.getCurrentUser();
    setUser(currentUser);
    setLoading(false);
  };

  useEffect(() => {
    checkUser();
  }, []);

  if (loading) return null;

  return (
    <Router>
      <Routes>
        {!user ? (
          <Route path="*" element={<Login onLoginSuccess={checkUser} />} />
        ) : (
          <Route path="/" element={<MainLayout onLogout={checkUser} user={user} />}>
            <Route index element={<Dashboard />} />
            <Route path="tratamientos" element={<Tratamientos />} />
            <Route path="casos" element={<Casos />} />
            <Route path="consultas" element={<Consultas />} />
            <Route path="*" element={<Navigate to="/" />} />
          </Route>
        )}
      </Routes>
    </Router>
  );
}

export default App;