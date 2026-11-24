import { useState, useEffect } from 'react';
import {
  Plus,
  Calendar,
  Phone,
  Stethoscope,
  Trash2,
  Clock,
  Banknote,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { ConsultasStorageService } from '../../core/db/consultasStorage';
import { CurrencyService, getHoyISO } from '../../core/currency/currencyService';
import ModalNuevaConsulta from './ModalNuevaConsulta';

export default function Consultas() {
  const [consultas, setConsultas] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  // Tarjetas de especialistas colapsadas por defecto; se despliegan al tocarlas
  const [gruposExpandidos, setGruposExpandidos] = useState({});

  const cargarConsultas = () => {
    setConsultas(ConsultasStorageService.getConsultas());
  };

  useEffect(() => {
    cargarConsultas();
  }, []);

  const handleEliminar = (id) => {
    ConsultasStorageService.deleteConsulta(id);
    cargarConsultas();
  };

  const toggleGrupo = (key) => {
    setGruposExpandidos((prev) => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  const normalizarTexto = (str) => {
    if (!str) return '';
    return str
      .toLowerCase()
      .trim()
      .split(' ')
      .filter(Boolean)
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  const hoyISO = getHoyISO();

  const gruposConsultas = consultas.reduce((acc, c) => {
    const medicoNom = normalizarTexto(c.medico) || 'Médico sin especificar';
    const espNom = normalizarTexto(c.especialidad) || 'General';
    const key = `${medicoNom.toLowerCase()}_${espNom.toLowerCase()}`;

    if (!acc[key]) {
      acc[key] = {
        medico: medicoNom,
        especialidad: espNom,
        items: []
      };
    }
    acc[key].items.push(c);
    return acc;
  }, {});

  const renderCostoDual = (c) => {
    if (!c.costo || c.costo <= 0) return null;

    let montoPrincipal = '';
    let extraInfo = '';

    if (c.moneda === 'VES') {
      montoPrincipal = `Bs. ${CurrencyService.formatVes(c.costo)}`;
      const usd = c.montoUsd ?? CurrencyService.convertFromVes(c.costo, 'USD_BCV');
      if (usd > 0) extraInfo = `$ ${CurrencyService.formatVes(usd)} (Ref. BCV)`;
    } else {
      const isEur = c.moneda?.includes('EUR');
      const etiqueta = c.moneda?.includes('BIN') ? 'BIN' : 'BCV';
      montoPrincipal = `${isEur ? '€' : '$'} ${CurrencyService.formatVes(c.costo)} (${etiqueta})`;

      const ves = c.montoVes ?? CurrencyService.convertToVes(c.costo, c.moneda);
      if (ves > 0) extraInfo = `Bs. ${CurrencyService.formatVes(ves)}`;
    }

    return (
      <div className="flex items-center justify-between text-xs mt-2 bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200/70 dark:border-emerald-800/50 px-2.5 py-1.5 rounded-lg">
        <span className="flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400">
          <Banknote size={14} />
          {montoPrincipal}
        </span>
        {extraInfo && (
          <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-300">
            {extraInfo}
          </span>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-xl font-bold text-stone-800 dark:text-stone-100 transition-colors">
            Consultas y Médicos
          </h2>
          <p className="text-xs text-stone-500 dark:text-stone-400">
            Directorio de especialistas y próximas citas
          </p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="bg-amber-500 hover:bg-amber-600 text-stone-950 px-3 py-1.5 rounded-xl text-xs font-extrabold shadow-xs transition-colors flex items-center gap-1"
        >
          <Plus size={16} /> Cita
        </button>
      </div>

      {consultas.length === 0 ? (
        <div className="bg-white dark:bg-stone-800/90 p-8 rounded-2xl text-center border border-stone-200 dark:border-stone-700/70 transition-colors">
          <Stethoscope className="mx-auto text-stone-400 mb-2" size={32} />
          <p className="text-stone-500 dark:text-stone-400 text-sm">
            No tienes citas o médicos registrados.
          </p>
          <p className="text-xs text-stone-400 dark:text-stone-500 mt-1">
            Presiona "+ Cita" para agendar tu primera consulta.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {Object.keys(gruposConsultas).map((key) => {
            const grupo = gruposConsultas[key];
            const estaExpandido = Boolean(gruposExpandidos[key]);
            const citasOrdenadas = [...grupo.items].sort((a, b) =>
              (b.fecha || '').localeCompare(a.fecha || '')
            );
            const proxima =
              [...grupo.items]
                .filter((c) => c.fecha && c.fecha >= hoyISO)
                .sort((a, b) => a.fecha.localeCompare(b.fecha))[0] || null;

            return (
              <div
                key={key}
                className="bg-white dark:bg-stone-800/90 rounded-2xl shadow-sm border border-stone-200 dark:border-stone-700/70 overflow-hidden transition-colors"
              >
                <div
                  onClick={() => toggleGrupo(key)}
                  className="bg-stone-50 dark:bg-stone-800 p-3 flex justify-between items-center cursor-pointer hover:bg-stone-100 dark:hover:bg-stone-700/70 transition gap-2"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="p-2 rounded-xl bg-amber-100/80 dark:bg-amber-500/15 text-amber-700 dark:text-amber-400 shrink-0">
                      <Stethoscope size={17} />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-stone-800 dark:text-stone-100 leading-tight truncate">
                        {grupo.medico}
                      </h3>
                      <p className="text-[11px] text-stone-500 dark:text-stone-400 font-medium truncate">
                        {grupo.especialidad} •{' '}
                        <span className="text-amber-700 dark:text-amber-400 font-bold">
                          {grupo.items.length} cita(s)
                        </span>
                        {proxima ? ` • Próx: ${proxima.fecha}` : ''}
                      </p>
                    </div>
                  </div>
                  {estaExpandido ? (
                    <ChevronUp size={18} className="text-stone-400 shrink-0" />
                  ) : (
                    <ChevronDown size={18} className="text-stone-400 shrink-0" />
                  )}
                </div>

                {estaExpandido && (
                  <div className="p-3 space-y-2.5 border-t border-stone-100 dark:border-stone-700/70">
                    {citasOrdenadas.map((c) => (
                      <div
                        key={c.id}
                        className="bg-stone-50/80 dark:bg-stone-900/75 p-3 rounded-xl border border-stone-200/80 dark:border-stone-700/70 border-l-4 border-l-amber-500 dark:border-l-amber-400"
                      >
                        <div className="flex justify-between items-start gap-2">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-stone-700 dark:text-stone-200">
                            {c.fecha && (
                              <span className="flex items-center gap-1 font-bold">
                                <Calendar size={13} className="text-amber-500" /> {c.fecha}
                              </span>
                            )}
                            {c.hora && (
                              <span className="flex items-center gap-1 font-semibold text-stone-500 dark:text-stone-400">
                                <Clock size={13} className="text-amber-500" /> {c.hora}
                              </span>
                            )}
                          </div>
                          <button
                            onClick={() => handleEliminar(c.id)}
                            className="text-stone-400 hover:text-red-500 p-1 rounded-lg transition shrink-0"
                            title="Eliminar registro"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>

                        {renderCostoDual(c)}

                        {c.telefono && (
                          <p className="text-xs text-stone-500 dark:text-stone-400 flex items-center gap-1 mt-2">
                            <Phone size={13} className="text-stone-400" /> {c.telefono}
                          </p>
                        )}
                        {c.motivo && (
                          <p className="text-xs text-stone-600 dark:text-stone-300 mt-1.5 italic">
                            "{c.motivo}"
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <ModalNuevaConsulta
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onConsultaAgregada={cargarConsultas}
      />
    </div>
  );
}