import { NavLink } from 'react-router-dom';
import { Home, Pill, Stethoscope, ClipboardList, FileText } from 'lucide-react';

export default function BottomNav() {
  const navItems = [
    { to: '/', label: 'Inicio', icon: Home },
    { to: '/tratamientos', label: 'Tratamientos', icon: Pill },
    { to: '/consultas', label: 'Consultas', icon: Stethoscope },
    { to: '/examenes', label: 'Exámenes', icon: FileText },
    { to: '/casos', label: 'Casos', icon: ClipboardList },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white dark:bg-stone-900 border-t border-stone-200 dark:border-stone-800 z-40 transition-colors">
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
                    ? 'text-blue-600 dark:text-amber-400 font-bold'
                    : 'text-stone-500 dark:text-stone-400 hover:text-stone-700 dark:hover:text-stone-200'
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