import { useState, useEffect, useCallback } from 'react';
import { BellRing, CheckCircle2, Clock } from 'lucide-react';
import { LiveAlertService } from '../../core/alarms/liveAlertService';
import { AlarmService } from '../../core/alarms/alarmService';
import { AdherenciaService } from '../../core/db/adherenciaService';

export default function BannerAlarmaViva({ usuario }) {
  const [alertasActivas, setAlertasActivas] = useState([]);
  const [avisoAccion, setAvisoAccion] = useState(null);

  const username = usuario?.username || 'default';

  const mostrarAvisoBreve = useCallback((texto) => {
    setAvisoAccion(texto);
    setTimeout(() => setAvisoAccion(null), 3500);
  }, []);

  // Inicializar canal nativo de alta importancia (importance: 5) y acciones en segundo plano
  useEffect(() => {
    let montado = true;

    const iniciarNativo = async () => {
      await AlarmService.inicializarNotificacionesNativas({
        onAccionEjecutada: ({ tipo, extra }) => {
          if (!montado) return;
          if (tipo === AlarmService.ACCION_MARCAR_TOMADA) {
            setAlertasActivas((prev) =>
              prev.filter(
                (a) =>
                  !(
                    String(a.id) === String(extra?.tratamientoId) &&
                    a.hora === extra?.horaProgramada
                  )
              )
            );
            mostrarAvisoBreve(`✓ Toma registrada: ${extra?.medicamento || 'Medicamento'}`);
          } else if (tipo === AlarmService.ACCION_POSPONER_15) {
            mostrarAvisoBreve(
              `⏰ Pospuesta 15 min: ${extra?.medicamento || 'Medicamento'}`
            );
          }
          LiveAlertService.sincronizarProgramacion48h(username);
        }
      });

      await LiveAlertService.sincronizarProgramacion48h(username);
    };

    iniciarNativo();

    const handleReprogramar = () => {
      LiveAlertService.sincronizarProgramacion48h(username);
    };

    window.addEventListener('meditracker:datos-actualizados', handleReprogramar);
    window.addEventListener('meditracker:adherencia-actualizada', handleReprogramar);

    return () => {
      montado = false;
      window.removeEventListener('meditracker:datos-actualizados', handleReprogramar);
      window.removeEventListener('meditracker:adherencia-actualizada', handleReprogramar);
    };
  }, [username, mostrarAvisoBreve]);

  // Vigilancia en primer plano cada 15 segundos (complementa notificaciones nativas)
  useEffect(() => {
    const revisar = () => {
      const nuevas = LiveAlertService.verificarTomasAhora(username);
      if (nuevas.length > 0) {
        LiveAlertService.reproducirTimbre();
        setAlertasActivas((prev) => [...nuevas, ...prev]);
      }
    };

    revisar();
    const intervalo = setInterval(revisar, 15000);
    return () => clearInterval(intervalo);
  }, [username]);

  const handleMarcarTomada = (alerta) => {
    AdherenciaService.marcarTomaDesdeNotificacion(
      alerta.id,
      alerta.hora,
      alerta.fechaISO,
      username
    );
    setAlertasActivas((prev) => prev.filter((a) => a.key !== alerta.key));
    mostrarAvisoBreve(`✓ ${alerta.medicamento} registrada`);
  };

  const handlePosponer15Min = async (alerta) => {
    await LiveAlertService.posponerAlerta15Min(alerta, (reactivada) => {
      setAlertasActivas((prev) => [reactivada, ...prev]);
    });
    setAlertasActivas((prev) => prev.filter((a) => a.key !== alerta.key));
    mostrarAvisoBreve(`⏰ ${alerta.medicamento} pospuesta 15 min`);
  };

  if (alertasActivas.length === 0 && !avisoAccion) return null;

  return (
    <div className="fixed top-3 left-1/2 -translate-x-1/2 z-50 w-[92%] max-w-sm space-y-2">
      {avisoAccion && (
        <div className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-extrabold shadow-lg text-center">
          {avisoAccion}
        </div>
      )}

      {alertasActivas.map((alerta) => (
        <div
          key={alerta.key}
          className="bg-stone-900 text-stone-100 p-3.5 rounded-2xl shadow-2xl border-2 border-amber-500 space-y-2.5"
        >
          <div className="flex items-start gap-2.5">
            <div className="p-2 bg-amber-500/20 text-amber-400 rounded-xl shrink-0 mt-0.5">
              <BellRing size={18} />
            </div>
            <div className="min-w-0 flex-1">
              <span className="text-[10px] font-extrabold uppercase tracking-wider bg-amber-500/20 text-amber-300 px-1.5 py-0.5 rounded">
                {alerta.pospuesta ? 'Recordatorio pospuesto' : 'Hora de Toma'} • {alerta.hora}
              </span>
              <p className="text-sm font-black mt-1 truncate">{alerta.medicamento}</p>
              {alerta.dosis && (
                <p className="text-xs text-stone-300 truncate">{alerta.dosis}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handlePosponer15Min(alerta)}
              className="flex items-center justify-center gap-1.5 py-2 px-2.5 bg-stone-800 hover:bg-stone-700 text-stone-200 border border-stone-700 rounded-xl text-xs font-bold transition"
            >
              <Clock size={13} className="text-amber-400" />
              <span>Posponer 15 min</span>
            </button>
            <button
              type="button"
              onClick={() => handleMarcarTomada(alerta)}
              className="flex items-center justify-center gap-1.5 py-2 px-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-extrabold shadow-sm transition"
            >
              <CheckCircle2 size={14} />
              <span>Marcar tomada</span>
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}