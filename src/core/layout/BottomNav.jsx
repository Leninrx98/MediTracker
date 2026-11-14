import { NavLink } from 'react-router-dom';
import { Home, Pill, Stethoscope, ClipboardList, FileText } from 'lucide-react';

export default function BottomNav() {
  const navItems = [
    { to: '/', label: 'Inicio', icon: Home },
    { to: '/tratamientos', label: 'Tratamientos', icon: Pill },
    { to: '/consultas', label: 'Consultas', icon: Stethoscope },
    { to: '/examenes', label: 'Exámenes', icon: FileText }, // 👈 Nuevo Ítem
    { to: '/casos', label: 'Casos', icon: ClipboardList },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 z-40 transition-colors">
      <div className="max-w-md mx-auto flex justify-around items-center h-16">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center w-full h-full text-[11px] font-medium transition-colors ${
                  isActive
                    ? 'text-blue-600 dark:text-blue-400 font-bold'
                    : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
                }`
              }
            >
              <Icon size={20} className="mb-0.5" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}