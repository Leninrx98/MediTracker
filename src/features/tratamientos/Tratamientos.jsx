import { useState, useEffect } from 'react';
import { Clock, Plus, Trash2, History, QrCode, Stethoscope, ChevronDown, ChevronUp, Edit2, Banknote, Bell, FileText, ExternalLink } from 'lucide-react';
import { StorageService } from '../../core/db/storage';
import { CurrencyService } from '../../core/currency/currencyService';
import { AlarmService } from '../../core/alarms/alarmService';
import { DocumentScannerService } from '../../core/documents/documentScannerService';
import ModalNuevoTratamiento from './ModalNuevoTratamiento';
import ModalConfirmarBorrado from '../../shared/ui/ModalConfirmarBorrado';
import ModalGenerarQR from '../../shared/ui/ModalGenerarQR';

export default function Tratamientos() {
  const [tratamientos, setTratamientos] = useState([]);
  const [historial, setHistorial] = useState([]);
  const [tabActiva, setTabActiva] = useState('activos');
  const [gruposColapsados, setGruposColapsados] = useState({});
  const [alertaAlarma, setAlertaAlarma] = useState(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isQRModalOpen, setIsQRModalOpen] = useState(false);

  const [tratamientoAEditar, setTratamientoAEditar] = useState(null);
  const [tratamientoAEliminar, setTratamientoAEliminar] = useState(null);
  const [tratamientoSeleccionadoQR, setTratamientoSeleccionadoQR] = useState(null);

  const cargarDatos = () => {
    setTratamientos(StorageService.getTratamientos());
    setHistorial(StorageService.getHistorial());
  };

  useEffect(() => {
    cargarDatos();
  }, []);

  const abrirNuevoTratamiento = () => {
    setTratamientoAEditar(null);
    setIsModalOpen(true);
  };

  const abrirEditarTratamiento = (tratamiento) => {
    setTratamientoAEditar(tratamiento);
    setIsModalOpen(true);
  };

  const abrirConfirmacionBorrado = (tratamiento) => {
    setTratamientoAEliminar(tratamiento);
    setIsDeleteModalOpen(true);
  };

  const abrirGeneradorQR = (tratamiento) => {
    setTratamientoSeleccionadoQR(tratamiento);
    setIsQRModalOpen(true);
  };

  const handleExportarAlarma = (tratamiento) => {
    const res = AlarmService.descargarAlarmasICS(tratamiento);
    if (res.ok) {
      setAlertaAlarma(`Archivo de alarmas generado para ${tratamiento.medicamento}. Ábrelo para añadirlo al calendario/reloj de tu teléfono.`);
    } else {
      setAlertaAlarma(res.error);
    }
    setTimeout(() => setAlertaAlarma(null), 5000);
  };

  const handleAbrirRecipePdf = async (documentoRef) => {
    const res = await DocumentScannerService.abrirPdfPorReferencia(documentoRef);
    if (!res.ok) {
      setAlertaAlarma(res.error);
      setTimeout(() => setAlertaAlarma(null), 5500);
    }
  };

  const confirmarBorrado = () => {
    if (tratamientoAEliminar) {
      StorageService.archivarTratamiento(tratamientoAEliminar.id, 'Eliminado / Suspendido');
      setIsDeleteModalOpen(false);
      setTratamientoAEliminar(null);
      cargarDatos();
    }
  };

  const toggleGrupo = (grupoKey) => {
    setGruposColapsados((prev) => ({
      ...prev,
      [grupoKey]: !prev[grupoKey]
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

  const agruparTratamientos = (lista) => {
    return lista.reduce((acc, t) => {
      const medicoNom = normalizarTexto(t.medico) || 'General / Sin Médico';
      const especialidadNom = normalizarTexto(t.especialidad) || 'General';
      const normalizedKey = `${medicoNom.toLowerCase()}_${especialidadNom.toLowerCase()}`;

      if (!acc[normalizedKey]) {
        acc[normalizedKey] = {
          medico: medicoNom,
          especialidad: especialidadNom,
          items: []
        };
      }
      acc[normalizedKey].items.push(t);
      return acc;
    }, {});
  };

  const renderCostoTratamiento = (t) => {
    if (!t.costo || t.costo <= 0) return null;

    let montoPrincipal = '';
    let extraInfo = '';

    if (t.moneda === 'VES') {
      montoPrincipal = `Bs. ${CurrencyService.formatVes(t.costo)}`;
      const usd = t.montoUsd ?? CurrencyService.convertFromVes(t.costo, 'USD_BCV');
      if (usd > 0) extraInfo = `$ ${CurrencyService.formatVes(usd)} (BCV)`;
    } else {
      const isEur = t.moneda === 'EUR_BCV';
      montoPrincipal = `${isEur ? '€' : '$'} ${CurrencyService.formatVes(t.costo)} (BCV)`;
      const ves = t.montoVes ?? CurrencyService.convertToVes(t.costo, t.moneda || 'USD_BCV');
      if (ves > 0) extraInfo = `Bs. ${CurrencyService.formatVes(ves)}`;
    }

    return (
      <div className="flex items-center justify-between text-[11px] mt-2 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-100 dark:border-emerald-800/50 px-2 py-1 rounded-md">
        <span className="flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400">
          <Banknote size={13} />
          {montoPrincipal}
        </span>
        {extraInfo && <span className="font-medium text-emerald-600 dark:text-emerald-300">{extraInfo}</span>}
      </div>
    );
  };

  const gruposActivos = agruparTratamientos(tratamientos);

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100 transition-colors">Tratamientos</h2>
        <button
          onClick={abrirNuevoTratamiento}
          className="bg-blue-600 dark:bg-blue-700 text-white px-3 py-1.5 rounded-lg text-sm font-medium shadow-sm transition-colors flex items-center gap-1"
        >
          <Plus size={16} /> Añadir
        </button>
      </div>

      {alertaAlarma && (
        <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-800 text-xs font-medium text-blue-800 dark:text-blue-300">
          {alertaAlarma}
        </div>
      )}

      {/* Pestañas de Navegación */}
      <div className="flex bg-gray-200 dark:bg-gray-700 p-1 rounded-xl text-xs font-semibold">
        <button
          onClick={() => setTabActiva('activos')}
          className={`flex-1 py-2 rounded-lg transition ${
            tabActiva === 'activos' ? 'bg-white dark:bg-gray-800 text-blue-600 dark:text-blue-400 shadow-sm' : 'text-gray-600 dark:text-gray-400'
          }`}
        >
          Activos ({tratamientos.length})
        </button>
        <button
          onClick={() => setTabActiva('historial')}
          className={`flex-1 py-2 rounded-lg transition flex items-center justify-center gap-1 ${
            tabActiva === 'historial' ? 'bg-white dark:bg-gray-800 text-blue-600 dark:text-blue-400 shadow-sm' : 'text-gray-600 dark:text-gray-400'
          }`}
        >
          <History size={14} /> Historial ({historial.length})
        </button>
      </div>

      {/* Lista Agrupada por Médico */}
      {tabActiva === 'activos' ? (
        <div className="space-y-4">
          {tratamientos.length === 0 ? (
            <div className="bg-white dark:bg-gray-700 p-8 rounded-xl text-center border border-gray-100 dark:border-gray-600 transition-colors">
              <p className="text-gray-500 dark:text-gray-400 text-sm">No hay tratamientos activos.</p>
            </div>
          ) : (
            Object.keys(gruposActivos).map((key) => {
              const grupo = gruposActivos[key];
              const estaColapsado = gruposColapsados[key];

              return (
                <div key={key} className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden transition-colors">
                  <div
                    onClick={() => toggleGrupo(key)}
                    className="bg-gray-50 dark:bg-gray-700/60 p-3 flex justify-between items-center cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 transition"
                  >
                    <div className="flex items-center gap-2">
                      <Stethoscope size={18} className="text-blue-600 dark:text-blue-400" />
                      <div>
                        <h3 className="text-sm font-bold text-gray-800 dark:text-gray-100 leading-tight capitalize">{grupo.medico}</h3>
                        <p className="text-[11px] text-gray-500 dark:text-gray-400 font-medium">
                          {grupo.especialidad} • <span className="text-blue-600 dark:text-blue-400 font-bold">{grupo.items.length} receta(s)</span>
                        </p>
                      </div>
                    </div>
                    {estaColapsado ? <ChevronDown size={18} className="text-gray-400" /> : <ChevronUp size={18} className="text-gray-400" />}
                  </div>

                  {!estaColapsado && (
                    <div className="p-3 space-y-3 border-t border-gray-100 dark:border-gray-700">
                      {grupo.items.map((t) => (
                        <div key={t.id} className="bg-gray-50/50 dark:bg-gray-700/40 p-3 rounded-lg border border-gray-100 dark:border-gray-600">
                          <div className="flex justify-between items-start">
                            <div>
                              <h4 className="text-base font-bold text-gray-800 dark:text-gray-100 leading-tight">
                                {t.medicamento} <span className="text-xs font-normal text-gray-500 dark:text-gray-400">{t.dosis}</span>
                              </h4>
                              <p className="text-gray-500 dark:text-gray-400 text-xs flex items-center gap-1 mt-1">
                                <Clock size={13} /> {t.frecuencia || 'Sin frecuencia'}
                              </p>
                            </div>

                            <div className="flex items-center gap-1">
                              {t.horasCalculadas?.length > 0 && (
                                <button
                                  onClick={() => handleExportarAlarma(t)}
                                  className="text-amber-500 hover:text-amber-600 p-1 rounded-lg transition"
                                  title="Exportar alarmas al teléfono (.ics)"
                                >
                                  <Bell size={16} />
                                </button>
                              )}
                              <button
                                onClick={() => abrirEditarTratamiento(t)}
                                className="text-gray-400 hover:text-blue-500 p-1 rounded-lg transition"
                                title="Editar tratamiento"
                              >
                                <Edit2 size={16} />
                              </button>
                              <button
                                onClick={() => abrirGeneradorQR(t)}
                                className="text-gray-400 hover:text-blue-500 p-1 rounded-lg transition"
                                title="Generar código QR"
                              >
                                <QrCode size={16} />
                              </button>
                              <button
                                onClick={() => abrirConfirmacionBorrado(t)}
                                className="text-gray-400 hover:text-red-500 p-1 rounded-lg transition"
                                title="Archivar / Eliminar"
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                          </div>

                          {/* Horas de Toma Programadas */}
                          {t.horasCalculadas?.length > 0 && (
                            <div className="mt-2 flex flex-wrap items-center gap-1.5">
                              {t.horasCalculadas.map((hora) => (
                                <span
                                  key={hora}
                                  className="px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-900/30 border border-blue-100 dark:border-blue-800/50 text-[11px] font-bold text-blue-700 dark:text-blue-300"
                                >
                                  {hora}
                                </span>
                              ))}
                              <span className="text-[10px] text-gray-400 ml-1">{AlarmService.formatearDias(t.diasSemana)}</span>
                            </div>
                          )}

                          {/* Acceso Directo al Récipe PDF Anexado */}
                          {t.documentoRef && (
                            <button
                              type="button"
                              onClick={() => handleAbrirRecipePdf(t.documentoRef)}
                              className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-900/30 border border-blue-100 dark:border-blue-800/50 text-blue-700 dark:text-blue-300 text-[11px] font-bold hover:bg-blue-100 dark:hover:bg-blue-900/50 transition"
                            >
                              <FileText size={13} />
                              <span>Ver Récipe PDF ({t.documentoRef.paginas} pág.)</span>
                              <ExternalLink size={11} />
                            </button>
                          )}

                          {renderCostoTratamiento(t)}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {historial.length === 0 ? (
            <div className="bg-white dark:bg-gray-700 p-8 rounded-xl text-center border border-gray-100 dark:border-gray-600 transition-colors">
              <p className="text-gray-500 dark:text-gray-400 text-sm">El historial está vacío.</p>
            </div>
          ) : (
            historial.map((h) => (
              <div key={h.id} className="bg-white dark:bg-gray-700 p-4 rounded-xl shadow-sm border border-gray-100 dark:border-gray-600 opacity-80 transition-colors">
                <div className="flex justify-between items-start mb-2 border-b border-gray-100 dark:border-gray-600 pb-2">
                  <div>
                    <h3 className="text-base font-bold text-gray-800 dark:text-gray-100 line-through">
                      {h.medicamento} <span className="text-xs font-normal text-gray-500">{h.dosis}</span>
                    </h3>
                    <p className="text-[11px] text-gray-400">{h.medico} ({h.especialidad})</p>
                  </div>
                  <span className="bg-red-100 dark:bg-red-900/40 text-red-800 dark:text-red-300 text-[10px] px-2 py-0.5 rounded font-bold uppercase">
                    {h.estatus}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      <ModalNuevoTratamiento
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onTratamientoAgregado={cargarDatos}
        tratamientoAEditar={tratamientoAEditar}
      />

      <ModalConfirmarBorrado
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={confirmarBorrado}
        medicamentoNombre={tratamientoAEliminar?.medicamento}
      />

      <ModalGenerarQR
        isOpen={isQRModalOpen}
        onClose={() => setIsQRModalOpen(false)}
        tratamiento={tratamientoSeleccionadoQR}
      />
    </div>
  );
}