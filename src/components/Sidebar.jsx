import { NavLink } from 'react-router-dom';
import { Home, Stethoscope, Pill, ClipboardList, FolderKanban } from 'lucide-react';

export default function Sidebar() {
  const menuItems = [
    { name: 'Inicio', path: '/', icon: <Home size={20} /> },
    { name: 'Mis Doctores', path: '/doctores', icon: <Stethoscope size={20} /> },
    { name: 'Tratamientos', path: '/tratamientos', icon: <Pill size={20} /> },
    { name: 'Consultas', path: '/consultas', icon: <ClipboardList size={20} /> },
    { name: 'Casos Médicos', path: '/casos', icon: <FolderKanban size={20} /> },
  ];

  return (
    <aside className="w-64 bg-white border-r border-gray-200 flex flex-col h-full">
      <div className="p-4 border-b border-gray-200">
        <h1 className="text-2xl font-bold text-blue-600">MediTracker</h1>
        <p className="text-xs text-gray-500 mt-1">Perfil: Lenin</p>
      </div>
      
      <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
        {menuItems.map((item) => (
          <NavLink
            key={item.name}
            to={item.path}
            className={({ isActive }) =>
              `flex items-center space-x-3 p-3 rounded-lg transition-colors ${
                isActive 
                  ? 'bg-blue-50 text-blue-600 font-semibold' 
                  : 'text-gray-600 hover:bg-gray-100'
              }`
            }
          >
            {item.icon}
            <span>{item.name}</span>
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}