import { useState, useEffect } from 'react';
import { BellRing, X, CheckCircle2 } from 'lucide-react';
import { LiveAlertService } from '../../core/alarms/liveAlertService';

export default function BannerAlarmaViva({ usuario }) {
  const [alertasActivas, setAlertasActivas] = useState([]);

  useEffect(() => {
    const username = usuario?.username || 'default';

    const revisar = () => {
      const nuevas = LiveAlertService.verificarTomasAhora(username);
      if (nuevas.length > 0) {
        LiveAlertService.reproducirTimbre();
        setAlertasActivas((prev) => [...nuevas, ...prev]);
      }
    };

    revisar();
    const intervalo = setInterval(revisar, 15000); // Evalúa cada 15 segundos
    return () => clearInterval(intervalo);
  }, [usuario]);

  const cerrarAlerta = (key) => {
    setAlertasActivas((prev) => prev.filter((a) => a.key !== key));
  };

  if (alertasActivas.length === 0) return null;

  return (
    <div className="fixed top-3 left-1/2 -translate-x-1/2 z-50 w-[92%] max-w-sm space-y-2">
      {alertasActivas.map((alerta) => (
        <div
          key={alerta.key}
          className="bg-blue-600 dark:bg-blue-700 text-white p-3.5 rounded-2xl shadow-2xl border border-blue-400/40 flex items-start justify-between gap-3 animate-bounce"
        >
          <div className="flex items-start gap-2.5">
            <div className="p-2 bg-white/20 rounded-xl shrink-0 mt-0.5">
              <BellRing size={18} />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-extrabold uppercase tracking-wider bg-white/20 px-1.5 py-0.5 rounded">
                  Hora de Toma • {alerta.hora}
                </span>
              </div>
              <p className="text-sm font-bold mt-1">{alerta.medicamento}</p>
              {alerta.dosis && <p className="text-xs text-blue-100">{alerta.dosis}</p>}
            </div>
          </div>

          <button
            type="button"
            onClick={() => cerrarAlerta(alerta.key)}
            className="flex items-center gap-1 px-2.5 py-1.5 bg-white text-blue-700 rounded-xl text-xs font-bold shadow-sm hover:bg-blue-50 transition shrink-0"
            title="Confirmar toma"
          >
            <CheckCircle2 size={14} /> Listo
          </button>
        </div>
      ))}
    </div>
  );
}