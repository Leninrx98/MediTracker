import { NavLink } from 'react-router-dom';
import { Home, Pill, ClipboardList, FolderKanban } from 'lucide-react';

export default function BottomNav() {
  const navItems = [
    { name: 'Inicio', path: '/', icon: <Home size={24} /> },
    { name: 'Tratamientos', path: '/tratamientos', icon: <Pill size={24} /> },
    { name: 'Consultas', path: '/consultas', icon: <ClipboardList size={24} /> },
    { name: 'Casos', path: '/casos', icon: <FolderKanban size={24} /> },
  ];

  return (
    // Agregamos dark:bg-gray-900 y dark:border-gray-700
    <nav className="bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-700 flex justify-around items-center h-16 pb-safe transition-colors duration-300">
      {navItems.map((item) => (
        <NavLink
          key={item.name}
          to={item.path}
          className={({ isActive }) =>
            `flex flex-col items-center justify-center w-full h-full space-y-1 transition-colors ${
              // Ajustamos los colores de los textos para los estados activo e inactivo en modo oscuro
              isActive 
                ? 'text-blue-600 dark:text-blue-400' 
                : 'text-gray-400 hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300'
            }`
          }
        >
          {item.icon}
          <span className="text-[10px] font-medium">{item.name}</span>
        </NavLink>
      ))}
    </nav>
  );
}