import { Calendar, MapPin, Phone, User, Clock } from 'lucide-react';

export default function Consultas() {
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100 transition-colors">
          Consultas y Médicos
        </h2>
        <button className="bg-blue-600 dark:bg-blue-700 text-white px-3 py-1.5 rounded-lg text-sm font-medium shadow-sm transition-colors">
          + Agendar
        </button>
      </div>

      {/* Próxima Cita Destacada */}
      <section>
        <h3 className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-3 transition-colors">
          Próxima Cita
        </h3>
        <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-xl shadow-sm border border-blue-100 dark:border-blue-800/50 transition-colors">
          <div className="flex items-start gap-4">
            <div className="bg-blue-600 dark:bg-blue-700 text-white p-3 rounded-xl text-center min-w-[64px] shadow-sm transition-colors">
              <p className="text-xs uppercase font-semibold">Nov</p>
              <p className="text-xl font-bold">12</p>
            </div>
            <div className="flex-1">
              <h4 className="font-bold text-gray-800 dark:text-gray-100 transition-colors">Dra. María González</h4>
              <p className="text-sm text-gray-600 dark:text-gray-400 transition-colors">Cardiología</p>
              <div className="mt-2 space-y-1.5">
                <p className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1.5 transition-colors">
                  <Clock size={14} /> 10:00 AM
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1.5 transition-colors">
                  <MapPin size={14} /> Clínica Ávila, Consultorio 214
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Directorio Médico */}
      <section>
        <h3 className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-3 transition-colors">
          Mi Directorio
        </h3>
        <div className="space-y-3">
          
          {/* Tarjeta Médico 1 */}
          <div className="bg-white dark:bg-gray-700 p-4 rounded-xl shadow-sm border border-gray-100 dark:border-gray-600 flex items-center justify-between transition-colors">
            <div className="flex items-center gap-3">
              <div className="bg-gray-100 dark:bg-gray-600 p-2.5 rounded-full transition-colors">
                <User className="text-gray-500 dark:text-gray-300" size={20} />
              </div>
              <div>
                <h4 className="font-bold text-gray-800 dark:text-gray-100 text-sm transition-colors">Dr. Carlos Mendoza</h4>
                <p className="text-xs text-gray-500 dark:text-gray-400 transition-colors">Neumonólogo</p>
              </div>
            </div>
            <button className="p-2.5 bg-green-50 dark:bg-green-900/30 text-green-600 dark:text-green-400 rounded-full transition-colors">
              <Phone size={18} />
            </button>
          </div>

          {/* Tarjeta Médico 2 */}
          <div className="bg-white dark:bg-gray-700 p-4 rounded-xl shadow-sm border border-gray-100 dark:border-gray-600 flex items-center justify-between transition-colors">
            <div className="flex items-center gap-3">
              <div className="bg-gray-100 dark:bg-gray-600 p-2.5 rounded-full transition-colors">
                <User className="text-gray-500 dark:text-gray-300" size={20} />
              </div>
              <div>
                <h4 className="font-bold text-gray-800 dark:text-gray-100 text-sm transition-colors">Dra. Elena Suárez</h4>
                <p className="text-xs text-gray-500 dark:text-gray-400 transition-colors">Médico Internista</p>
              </div>
            </div>
            <button className="p-2.5 bg-green-50 dark:bg-green-900/30 text-green-600 dark:text-green-400 rounded-full transition-colors">
              <Phone size={18} />
            </button>
          </div>

        </div>
      </section>
    </div>
  );
}