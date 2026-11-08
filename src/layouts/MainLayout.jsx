import { Outlet } from 'react-router-dom';
import BottomNav from '../components/BottomNav';
import { AuthService } from '../services/auth';
import { LogOut } from 'lucide-react';

export default function MainLayout({ onLogout, user }) {
  const handleLogoutClick = () => {
    AuthService.logout();
    onLogout();
  };

  // Iniciales del usuario para el avatar
  const initials = user?.nombre ? user.nombre.substring(0, 2).toUpperCase() : 'LR';

  return (
    <div className="bg-gray-100 dark:bg-gray-900 h-screen flex justify-center overflow-hidden transition-colors duration-300">
      <div className="w-full max-w-md bg-gray-50 dark:bg-gray-800 h-full flex flex-col relative shadow-xl transition-colors duration-300">
        
        <header className="bg-blue-600 dark:bg-blue-800 text-white p-4 shadow-md z-10 flex justify-between items-center transition-colors duration-300">
          <div>
            <h1 className="text-xl font-bold">MediTracker</h1>
            <p className="text-[10px] text-blue-100">Hola, {user?.nombre || 'Usuario'}</p>
          </div>
          
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-blue-400 dark:bg-blue-500 rounded-full flex items-center justify-center text-sm font-bold shadow-sm">
              {initials}
            </div>
            <button 
              onClick={handleLogoutClick}
              title="Cerrar sesión"
              className="p-1.5 bg-blue-700 hover:bg-blue-800 rounded-lg text-white transition"
            >
              <LogOut size={16} />
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 pb-20 no-scrollbar">
          <Outlet /> 
        </main>

        <div className="absolute bottom-0 w-full">
          <BottomNav />
        </div>
      </div>
    </div>
  );
}