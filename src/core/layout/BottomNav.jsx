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
    <nav
      data-tour="bottom-nav"
      className="w-full bg-white/95 dark:bg-stone-900/95 backdrop-blur-xs border-t border-stone-200 dark:border-stone-800 pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] transition-colors"
    >
      <div className="flex justify-around items-center h-15 landscape:h-10">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              state={{ resetTs: Date.now() }}
              className={({ isActive }) =>
                `flex flex-col landscape:flex-row items-center justify-center landscape:gap-1.5 w-full h-full text-[11px] font-medium transition-colors ${
                  isActive
                    ? 'text-amber-600 dark:text-amber-400 font-extrabold'
                    : 'text-stone-500 dark:text-stone-400 hover:text-stone-800 dark:hover:text-stone-200'
                }`
              }
            >
              <Icon size={19} className="mb-0.5 landscape:mb-0 landscape:w-4 landscape:h-4" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}