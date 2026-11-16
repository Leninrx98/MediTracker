import { useState, useMemo } from 'react';
import { X, Receipt, Pill, Stethoscope, FileText, Calendar, TrendingUp } from 'lucide-react';
import { StorageService } from '../../core/db/storage';
import { ConsultasStorageService } from '../../core/db/consultasStorage';
import { ExamenesStorageService } from '../../core/db/examenesStorage';
import { CurrencyService } from '../../core/currency/currencyService';

export default function ModalDetalleGastos({ isOpen, onClose }) {
  const [filtro, setFiltro] = useState('TODOS');

  const registrosConsolidados = useMemo(() => {
    if (!isOpen) return [];

    const tratamientosActivos = StorageService.getTratamientos() || [];
    const tratamientosHistorial = StorageService.getHistorial() || [];
    const consultas = ConsultasStorageService.getConsultas() || [];
    const examenes = ExamenesStorageService.getExamenes() || [];

    const lista = [];

    // 1. Tratamientos (activos e historial)
    [...tratamientosActivos, ...tratamientosHistorial].forEach((t) => {
      if (t.costo && Number(t.costo) > 0) {
        lista.push({
          id: `trat_${t.id}`,
          categoria: 'TRATAMIENTOS',
          titulo: t.medicamento,
          subtitulo: `${t.medico || 'General'} ${t.dosis ? `• ${t.dosis}` : ''}`,
          fecha: t.fechaInicio || 'Sin fecha',
          fechaOrden: t.fechaRegistroISO || '',
          monedaOrigen: t.moneda || 'USD_BCV',
          montoOriginal: Number(t.costo),
          montoUsd: Number(t.montoUsd || 0),
          montoVes: Number(t.montoVes || 0),
          tasaAplicada: t.tasaAplicada || null,
          fechaTasa: t.fechaTasa || null
        });
      }
    });

    // 2. Consultas Médicas
    consultas.forEach((c) => {
      if (c.costo && Number(c.costo) > 0) {
        lista.push({
          id: `cons_${c.id}`,
          categoria: 'CONSULTAS',
          titulo: c.medico,
          subtitulo: c.especialidad || 'Consulta Médica',
          fecha: c.fecha || (c.fechaRegistroISO ? new Date(c.fechaRegistroISO).toLocaleDateString('es-VE') : 'Sin fecha'),
          fechaOrden: c.fechaRegistroISO || c.fecha || '',
          monedaOrigen: c.moneda || 'USD_BCV',
          montoOriginal: Number(c.costo),
          montoUsd: Number(c.montoUsd || 0),
          montoVes: Number(c.montoVes || 0),
          tasaAplicada: c.tasaRegistrada || c.tasaAplicada || null,
          fechaTasa: c.fechaTasa || null
        });
      }
    });

    // 3. Exámenes y Estudios
    examenes.forEach((e) => {
      const usd = Number(e.montoUsd || 0);
      const ves = Number(e.montoBs || 0);
      if (usd > 0 || ves > 0) {
        lista.push({
          id: `exam_${e.id}`,
          categoria: 'EXAMENES',
          titulo: e.estudio,
          subtitulo: `${e.centro || 'Laboratorio'} • ${e.metodoPago || ''}`,
          fecha: e.fechaRegistro || 'Sin fecha',
          fechaOrden: e.fechaRegistro || '',
          monedaOrigen: e.tipoMoneda || 'USD_BCV',
          montoOriginal: usd > 0 ? usd : ves,
          montoUsd: usd,
          montoVes: ves,
          tasaAplicada: e.tasaBcv || null,
          fechaTasa: null
        });
      }
    });

    return lista;
  }, [isOpen]);

  if (!isOpen) return null;

  const filtrados = filtro === 'TODOS'
    ? registrosConsolidados
    : registrosConsolidados.filter((item) => item.categoria === filtro);

  const totalUsd = filtrados.reduce((acc, item) => acc + item.montoUsd, 0);
  const totalVes = filtrados.reduce((acc, item) => acc + item.montoVes, 0);

  const renderIconoCategoria = (cat) => {
    switch (cat) {
      case 'TRATAMIENTOS':
        return <Pill size={15} className="text-blue-600 dark:text-blue-400" />;
      case 'CONSULTAS':
        return <Stethoscope size={15} className="text-emerald-600 dark:text-emerald-400" />;
      case 'EXAMENES':
        return <FileText size={15} className="text-indigo-600 dark:text-indigo-400" />;
      default:
        return <Receipt size={15} className="text-gray-500" />;
    }
  };

  const formatearEtiquetaMoneda = (item) => {
    if (item.monedaOrigen === 'VES') {
      return `Registrado en Bs. ${CurrencyService.formatVes(item.montoOriginal)}`;
    }
    const simbolo = item.monedaOrigen === 'EUR_BCV' ? '€' : '$';
    const tipo = item.monedaOrigen === 'EUR_BCV' ? 'EUR BCV' : 'USD BCV';
    return `Registrado en ${simbolo}${CurrencyService.formatVes(item.montoOriginal)} (${tipo})`;
  };

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-800 w-full max-w-md rounded-2xl p-5 shadow-2xl border border-gray-100 dark:border-gray-700 flex flex-col max-h-[88vh]">
        {/* Encabezado */}
        <div className="flex justify-between items-center pb-3 border-b border-gray-100 dark:border-gray-700">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-emerald-50 dark:bg-emerald-900/30 rounded-xl text-emerald-600 dark:text-emerald-400">
              <Receipt size={20} />
            </div>
            <div>
              <h3 className="text-base font-bold text-gray-800 dark:text-gray-100">Auditoría de Gastos Médicos</h3>
              <p className="text-[11px] text-gray-500 dark:text-gray-400">Histórico con tasa BCV congelada por registro</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 p-1 rounded-lg transition"
          >
            <X size={20} />
          </button>
        </div>

        {/* Tarjeta Resumen Consolidado */}
        <div className="mt-3 bg-gradient-to-r from-emerald-600 to-teal-700 dark:from-emerald-800 dark:to-teal-900 text-white p-4 rounded-xl shadow-sm flex justify-between items-center">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-100 block">
              Total Acumulado ({filtrados.length})
            </span>
            <span className="text-2xl font-extrabold mt-0.5 block">
              ${totalUsd.toFixed(2)}
            </span>
          </div>
          <div className="text-right">
            <span className="text-[10px] text-emerald-200 block">Equivalente Histórico</span>
            <span className="text-sm font-bold">Bs. {CurrencyService.formatVes(totalVes)}</span>
          </div>
        </div>

        {/* Filtros por Módulo */}
        <div className="grid grid-cols-4 gap-1.5 mt-3 shrink-0">
          {[
            { key: 'TODOS', label: 'Todos' },
            { key: 'TRATAMIENTOS', label: 'Tratam.' },
            { key: 'CONSULTAS', label: 'Consultas' },
            { key: 'EXAMENES', label: 'Exámenes' }
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFiltro(tab.key)}
              className={`py-2 px-1 rounded-lg text-[11px] font-semibold text-center truncate transition ${
                filtro === tab.key
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Listado Detallado */}
        <div className="mt-3 flex-1 overflow-y-auto no-scrollbar space-y-2.5 pr-0.5">
          {filtrados.length === 0 ? (
            <div className="text-center py-8 bg-gray-50 dark:bg-gray-700/30 rounded-xl border border-dashed border-gray-200 dark:border-gray-700">
              <TrendingUp className="mx-auto text-gray-400 mb-2" size={28} />
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
                No hay gastos registrados en esta categoría.
              </p>
            </div>
          ) : (
            filtrados.map((item) => (
              <div
                key={item.id}
                className="p-3 rounded-xl bg-gray-50 dark:bg-gray-700/50 border border-gray-100 dark:border-gray-600/80 space-y-1.5"
              >
                <div className="flex justify-between items-start gap-2">
                  <div className="flex items-start gap-2">
                    <div className="mt-0.5 p-1.5 bg-white dark:bg-gray-800 rounded-lg shadow-xs">
                      {renderIconoCategoria(item.categoria)}
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-gray-800 dark:text-gray-100 leading-tight">
                        {item.titulo}
                      </h4>
                      <p className="text-[11px] text-gray-500 dark:text-gray-400">{item.subtitulo}</p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400 block">
                      ${item.montoUsd.toFixed(2)}
                    </span>
                    <span className="text-[11px] font-semibold text-gray-600 dark:text-gray-300 block">
                      Bs. {CurrencyService.formatVes(item.montoVes)}
                    </span>
                  </div>
                </div>

                {/* Pie de Auditoría Histórica */}
                <div className="pt-1.5 border-t border-gray-200/60 dark:border-gray-600/60 flex flex-wrap justify-between items-center gap-1 text-[10px] text-gray-500 dark:text-gray-400">
                  <span className="flex items-center gap-1 font-medium">
                    <Calendar size={10} /> {item.fecha}
                  </span>
                  <span>{formatearEtiquetaMoneda(item)}</span>
                  {item.tasaAplicada > 0 && (
                    <span className="w-full text-right text-[10px] text-emerald-700 dark:text-emerald-400 font-semibold">
                      Tasa aplicada ese día: Bs. {CurrencyService.formatVes(item.tasaAplicada)}
                    </span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}