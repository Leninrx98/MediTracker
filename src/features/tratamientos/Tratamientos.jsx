import { useState, useEffect } from 'react';
import {
  Clock,
  Plus,
  Trash2,
  History,
  QrCode,
  Stethoscope,
  ChevronDown,
  ChevronUp,
  Edit2,
  Banknote,
  Bell,
  FileText,
  ExternalLink,
  Package,
  CheckCircle2,
  StickyNote,
  Send,
  AlertTriangle
} from 'lucide-react';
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
  const [bitacora, setBitacora] = useState([]);
  const [tabActiva, setTabActiva] = useState('activos');
  // Los grupos de especialistas inician colapsados por defecto; solo se abren al tocarlos
  const [gruposExpandidos, setGruposExpandidos] = useState({});
  const [alertaAlarma, setAlertaAlarma] = useState(null);

  // Estados para control de stock inline y observaciones por ficha
  const [stockEditandoId, setStockEditandoId] = useState(null);
  const [stockForm, setStockForm] = useState({ stockActual: '', stockMinimo: '3', unidadStock: 'tabletas' });
  const [notasAbiertasId, setNotasAbiertasId] = useState(null);
  const [textoNota, setTextoNota] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isQRModalOpen, setIsQRModalOpen] = useState(false);

  const [tratamientoAEditar, setTratamientoAEditar] = useState(null);
  const [tratamientoAEliminar, setTratamientoAEliminar] = useState(null);
  const [tratamientoSeleccionadoQR, setTratamientoSeleccionadoQR] = useState(null);

  const cargarDatos = () => {
    setTratamientos(StorageService.getTratamientos());
    setHistorial(StorageService.getHistorial());
    setBitacora(StorageService.getBitacora());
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

  const handleCompletarTratamiento = (tratamiento) => {
    StorageService.archivarTratamiento(tratamiento.id, 'Completado');
    setAlertaAlarma(`"${tratamiento.medicamento}" marcado como completado y movido al historial.`);
    setTimeout(() => setAlertaAlarma(null), 4000);
    cargarDatos();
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
    setGruposExpandidos((prev) => ({
      ...prev,
      [grupoKey]: !prev[grupoKey]
    }));
  };

  // Gestión de Inventario / Stock
  const abrirConfigStock = (t) => {
    if (stockEditandoId === t.id) {
      setStockEditandoId(null);
      return;
    }
    setStockEditandoId(t.id);
    setStockForm({
      stockActual: t.stockActual !== null && t.stockActual !== undefined ? String(t.stockActual) : '',
      stockMinimo: t.stockMinimo !== null && t.stockMinimo !== undefined ? String(t.stockMinimo) : '3',
      unidadStock: t.unidadStock || 'tabletas'
    });
  };

  const guardarConfigStock = (e, tratamientoId) => {
    e.preventDefault();
    StorageService.establecerStockTratamiento(tratamientoId, stockForm);
    setStockEditandoId(null);
    cargarDatos();
  };

  const handleAjustarStock = (tratamientoId, delta) => {
    StorageService.ajustarStockTratamiento(tratamientoId, delta);
    cargarDatos();
  };

  // Gestión de Observaciones / Notas Clínicas por Ficha
  const toggleNotasFicha = (tratamientoId) => {
    setNotasAbiertasId((prev) => (prev === tratamientoId ? null : tratamientoId));
    setTextoNota('');
  };

  const handleGuardarObservacion = (e, t) => {
    e.preventDefault();
    if (!textoNota.trim()) return;
    StorageService.saveNotaBitacora({
      tratamientoId: t.id,
      medicamento: t.medicamento,
      medico: t.medico,
      texto: textoNota.trim()
    });
    setTextoNota('');
    cargarDatos();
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
      <div className="flex items-center justify-between text-[11px] bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200/70 dark:border-emerald-800/50 px-2.5 py-1.5 rounded-lg">
        <span className="flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-400">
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
        <div>
          <h2 className="text-xl font-bold text-stone-800 dark:text-stone-100 transition-colors">Tratamientos</h2>
          <p className="text-[11px] text-stone-500 dark:text-stone-400">Fichas clínicas, stock y observaciones</p>
        </div>
        <button
          onClick={abrirNuevoTratamiento}
          className="bg-amber-500 hover:bg-amber-600 text-stone-950 px-3 py-1.5 rounded-xl text-xs font-extrabold shadow-xs transition-colors flex items-center gap-1"
        >
          <Plus size={16} /> Añadir
        </button>
      </div>

      {alertaAlarma && (
        <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-700/60 text-xs font-medium text-amber-800 dark:text-amber-300">
          {alertaAlarma}
        </div>
      )}

      {/* Pestañas de Navegación */}
      <div className="flex bg-stone-200/80 dark:bg-stone-800 p-1 rounded-xl text-xs font-semibold border border-stone-300/50 dark:border-stone-700/70">
        <button
          onClick={() => setTabActiva('activos')}
          className={`flex-1 py-2 rounded-lg transition ${
            tabActiva === 'activos'
              ? 'bg-white dark:bg-stone-700 text-amber-700 dark:text-amber-400 shadow-xs font-bold'
              : 'text-stone-600 dark:text-stone-400'
          }`}
        >
          Activos ({tratamientos.length})
        </button>
        <button
          onClick={() => setTabActiva('historial')}
          className={`flex-1 py-2 rounded-lg transition flex items-center justify-center gap-1 ${
            tabActiva === 'historial'
              ? 'bg-white dark:bg-stone-700 text-amber-700 dark:text-amber-400 shadow-xs font-bold'
              : 'text-stone-600 dark:text-stone-400'
          }`}
        >
          <History size={14} /> Historial ({historial.length})
        </button>
      </div>

      {/* Lista Agrupada por Médico en Formato de Viñetas / Fichas */}
      {tabActiva === 'activos' ? (
        <div className="space-y-4">
          {tratamientos.length === 0 ? (
            <div className="bg-white dark:bg-stone-800/90 p-8 rounded-2xl text-center border border-stone-200 dark:border-stone-700/70 transition-colors">
              <p className="text-stone-500 dark:text-stone-400 text-sm">No hay tratamientos activos.</p>
            </div>
          ) : (
            Object.keys(gruposActivos).map((key) => {
              const grupo = gruposActivos[key];
              const estaExpandido = Boolean(gruposExpandidos[key]);

              return (
                <div
                  key={key}
                  className="bg-white dark:bg-stone-800/90 rounded-2xl shadow-sm border border-stone-200 dark:border-stone-700/70 overflow-hidden transition-colors"
                >
                  <div
                    onClick={() => toggleGrupo(key)}
                    className="bg-stone-50 dark:bg-stone-800 p-3 flex justify-between items-center cursor-pointer hover:bg-stone-100 dark:hover:bg-stone-700/70 transition"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="p-2 rounded-xl bg-amber-100/80 dark:bg-amber-500/15 text-amber-700 dark:text-amber-400">
                        <Stethoscope size={17} />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-stone-800 dark:text-stone-100 leading-tight capitalize">
                          {grupo.medico}
                        </h3>
                        <p className="text-[11px] text-stone-500 dark:text-stone-400 font-medium">
                          {grupo.especialidad} •{' '}
                          <span className="text-amber-700 dark:text-amber-400 font-bold">
                            {grupo.items.length} ficha(s)
                          </span>
                        </p>
                      </div>
                    </div>
                    {estaExpandido ? (
                      <ChevronUp size={18} className="text-stone-400" />
                    ) : (
                      <ChevronDown size={18} className="text-stone-400" />
                    )}
                  </div>

                  {estaExpandido && (
                    <div className="p-3 space-y-3 border-t border-stone-100 dark:border-stone-700/70">
                      {grupo.items.map((t) => {
                        const tieneStock = t.stockActual !== null && t.stockActual !== undefined;
                        const stockBajo = tieneStock && Number(t.stockActual) <= Number(t.stockMinimo ?? 3);
                        const notasTratamiento = bitacora.filter((n) => n.tratamientoId === t.id);

                        return (
                          <div
                            key={t.id}
                            className="bg-stone-50/80 dark:bg-stone-900/75 p-3.5 rounded-xl border border-stone-200/80 dark:border-stone-700/70 border-l-4 border-l-amber-500 dark:border-l-amber-400 space-y-2.5"
                          >
                            {/* Cabecera de la Ficha */}
                            <div className="flex justify-between items-start gap-2">
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <h4 className="text-base font-bold text-stone-800 dark:text-stone-100 leading-tight">
                                    {t.medicamento}
                                  </h4>
                                  {t.dosis && (
                                    <span className="px-2 py-0.5 rounded-md bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-[11px] font-semibold text-stone-600 dark:text-stone-300">
                                      {t.dosis}
                                    </span>
                                  )}
                                </div>
                                <p className="text-[10px] text-stone-400 mt-0.5">
                                  Inicio: {t.fechaInicio || 'Registrado'}
                                </p>
                              </div>

                              {/* Acciones Rápidas de Ficha */}
                              <div className="flex items-center gap-0.5 shrink-0">
                                {t.horasCalculadas?.length > 0 && (
                                  <button
                                    onClick={() => handleExportarAlarma(t)}
                                    className="text-amber-500 hover:bg-amber-500/10 p-1.5 rounded-lg transition"
                                    title="Exportar alarmas al teléfono (.ics)"
                                  >
                                    <Bell size={15} />
                                  </button>
                                )}
                                <button
                                  onClick={() => abrirEditarTratamiento(t)}
                                  className="text-stone-400 hover:text-amber-500 p-1.5 rounded-lg transition"
                                  title="Editar tratamiento"
                                >
                                  <Edit2 size={15} />
                                </button>
                                <button
                                  onClick={() => abrirGeneradorQR(t)}
                                  className="text-stone-400 hover:text-amber-500 p-1.5 rounded-lg transition"
                                  title="Generar código QR"
                                >
                                  <QrCode size={15} />
                                </button>
                                <button
                                  onClick={() => handleCompletarTratamiento(t)}
                                  className="text-stone-400 hover:text-emerald-500 p-1.5 rounded-lg transition"
                                  title="Marcar tratamiento como completado"
                                >
                                  <CheckCircle2 size={15} />
                                </button>
                                <button
                                  onClick={() => abrirConfirmacionBorrado(t)}
                                  className="text-stone-400 hover:text-red-500 p-1.5 rounded-lg transition"
                                  title="Archivar / Eliminar"
                                >
                                  <Trash2 size={15} />
                                </button>
                              </div>
                            </div>

                            {/* Desglose en Viñetas Clínicas */}
                            <ul className="space-y-1.5 text-xs text-stone-600 dark:text-stone-300 pl-1">
                              <li className="flex items-start gap-2">
                                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-1.5 shrink-0" />
                                <span>
                                  <strong className="text-stone-700 dark:text-stone-200">Pauta:</strong>{' '}
                                  {t.frecuencia || 'Sin indicaciones adicionales'}
                                </span>
                              </li>

                              {t.horasCalculadas?.length > 0 && (
                                <li className="flex items-start gap-2">
                                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-1.5 shrink-0" />
                                  <div className="flex flex-wrap items-center gap-1">
                                    <strong className="text-stone-700 dark:text-stone-200 mr-1">Horario:</strong>
                                    {t.horasCalculadas.map((hora) => (
                                      <span
                                        key={hora}
                                        className="px-1.5 py-0.5 rounded bg-amber-100/80 dark:bg-amber-500/15 border border-amber-300/50 dark:border-amber-500/30 text-[10px] font-bold text-amber-800 dark:text-amber-300"
                                      >
                                        {hora}
                                      </span>
                                    ))}
                                    <span className="text-[10px] text-stone-400 ml-1">
                                      ({AlarmService.formatearDias(t.diasSemana)})
                                    </span>
                                  </div>
                                </li>
                              )}
                            </ul>

                            {/* Barra de Control de Stock / Inventario */}
                            <div className="p-2 rounded-xl bg-white dark:bg-stone-800/90 border border-stone-200/80 dark:border-stone-700/70 space-y-2">
                              <div className="flex items-center justify-between gap-2">
                                <button
                                  type="button"
                                  onClick={() => abrirConfigStock(t)}
                                  className="flex items-center gap-1.5 text-[11px] font-bold text-stone-700 dark:text-stone-200 hover:text-amber-600 dark:hover:text-amber-400 transition"
                                >
                                  <Package
                                    size={14}
                                    className={stockBajo ? 'text-orange-500' : 'text-emerald-500'}
                                  />
                                  {tieneStock ? (
                                    <span className="flex items-center gap-1.5">
                                      <span>
                                        Stock: {t.stockActual} {t.unidadStock || 'unidades'}
                                      </span>
                                      {stockBajo && (
                                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-orange-100 dark:bg-orange-950/60 text-orange-700 dark:text-orange-300 text-[9px] font-extrabold">
                                          <AlertTriangle size={10} /> Reponer
                                        </span>
                                      )}
                                    </span>
                                  ) : (
                                    <span className="text-stone-400 font-semibold">
                                      + Configurar stock disponible
                                    </span>
                                  )}
                                </button>

                                {tieneStock && (
                                  <div className="flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => handleAjustarStock(t.id, -1)}
                                      className="w-6 h-6 rounded-lg bg-stone-100 dark:bg-stone-700 hover:bg-orange-500/20 text-stone-700 dark:text-stone-200 text-xs font-extrabold transition"
                                      title="Descontar 1 unidad"
                                    >
                                      -1
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleAjustarStock(t.id, 1)}
                                      className="w-6 h-6 rounded-lg bg-stone-100 dark:bg-stone-700 hover:bg-emerald-500/20 text-stone-700 dark:text-stone-200 text-xs font-extrabold transition"
                                      title="Sumar 1 unidad"
                                    >
                                      +1
                                    </button>
                                  </div>
                                )}
                              </div>

                              {stockEditandoId === t.id && (
                                <form
                                  onSubmit={(e) => guardarConfigStock(e, t.id)}
                                  className="pt-2 border-t border-stone-100 dark:border-stone-700 grid grid-cols-3 gap-1.5"
                                >
                                  <div>
                                    <label className="block text-[9px] font-bold text-stone-400 uppercase mb-0.5">
                                      Disponible
                                    </label>
                                    <input
                                      type="number"
                                      min="0"
                                      placeholder="Ej. 20"
                                      value={stockForm.stockActual}
                                      onChange={(e) =>
                                        setStockForm((s) => ({ ...s, stockActual: e.target.value }))
                                      }
                                      className="w-full px-2 py-1 rounded-lg bg-stone-50 dark:bg-stone-900 border border-stone-300 dark:border-stone-600 text-xs font-bold text-stone-800 dark:text-stone-100"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[9px] font-bold text-stone-400 uppercase mb-0.5">
                                      Alerta en
                                    </label>
                                    <input
                                      type="number"
                                      min="0"
                                      placeholder="3"
                                      value={stockForm.stockMinimo}
                                      onChange={(e) =>
                                        setStockForm((s) => ({ ...s, stockMinimo: e.target.value }))
                                      }
                                      className="w-full px-2 py-1 rounded-lg bg-stone-50 dark:bg-stone-900 border border-stone-300 dark:border-stone-600 text-xs font-bold text-stone-800 dark:text-stone-100"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[9px] font-bold text-stone-400 uppercase mb-0.5">
                                      Unidad
                                    </label>
                                    <select
                                      value={stockForm.unidadStock}
                                      onChange={(e) =>
                                        setStockForm((s) => ({ ...s, unidadStock: e.target.value }))
                                      }
                                      className="w-full px-1.5 py-1 rounded-lg bg-stone-50 dark:bg-stone-900 border border-stone-300 dark:border-stone-600 text-xs font-semibold text-stone-800 dark:text-stone-100"
                                    >
                                      <option value="tabletas">tabletas</option>
                                      <option value="cápsulas">cápsulas</option>
                                      <option value="ml">ml</option>
                                      <option value="gotas">gotas</option>
                                      <option value="unidades">unidades</option>
                                    </select>
                                  </div>
                                  <button
                                    type="submit"
                                    className="col-span-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-stone-950 text-[11px] font-extrabold transition"
                                  >
                                    Guardar Inventario
                                  </button>
                                </form>
                              )}
                            </div>

                            {/* Fila de Acciones Secundarias: Récipe PDF + Observaciones */}
                            <div className="flex flex-wrap items-center gap-2">
                              {t.documentoRef && (
                                <button
                                  type="button"
                                  onClick={() => handleAbrirRecipePdf(t.documentoRef)}
                                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-amber-700 dark:text-amber-300 text-[11px] font-bold hover:bg-stone-200/70 dark:hover:bg-stone-700 transition"
                                >
                                  <FileText size={13} />
                                  <span>Récipe PDF ({t.documentoRef.paginas} pág.)</span>
                                  <ExternalLink size={11} />
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() => toggleNotasFicha(t.id)}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-300 text-[11px] font-semibold hover:border-amber-400/60 transition"
                              >
                                <StickyNote size={13} className="text-amber-500" />
                                <span>Observaciones ({notasTratamiento.length})</span>
                              </button>
                            </div>

                            {/* Panel Desplegable de Observaciones Clínicas */}
                            {notasAbiertasId === t.id && (
                              <div className="p-2.5 rounded-xl bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 space-y-2">
                                <form
                                  onSubmit={(e) => handleGuardarObservacion(e, t)}
                                  className="flex items-center gap-1.5"
                                >
                                  <input
                                    type="text"
                                    placeholder="Anotar evolución, síntoma o ajuste..."
                                    value={textoNota}
                                    onChange={(e) => setTextoNota(e.target.value)}
                                    className="flex-1 px-2.5 py-1.5 rounded-lg bg-stone-50 dark:bg-stone-900 border border-stone-300 dark:border-stone-600 text-xs text-stone-800 dark:text-stone-100 focus:outline-none focus:border-amber-500"
                                  />
                                  <button
                                    type="submit"
                                    className="p-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-stone-950 transition"
                                    title="Guardar observación"
                                  >
                                    <Send size={14} />
                                  </button>
                                </form>

                                {notasTratamiento.length === 0 ? (
                                  <p className="text-[11px] text-stone-400 text-center py-1">
                                    Sin observaciones registradas para esta ficha.
                                  </p>
                                ) : (
                                  <ul className="space-y-1.5 max-h-32 overflow-y-auto no-scrollbar">
                                    {notasTratamiento.map((nota) => (
                                      <li
                                        key={nota.id}
                                        className="p-2 rounded-lg bg-stone-50 dark:bg-stone-900/80 text-[11px] border border-stone-100 dark:border-stone-800"
                                      >
                                        <p className="text-stone-700 dark:text-stone-200">{nota.texto}</p>
                                        <span className="text-[9px] text-stone-400 block mt-0.5">
                                          {new Date(nota.fecha).toLocaleString('es-VE', {
                                            day: '2-digit',
                                            month: 'short',
                                            hour: '2-digit',
                                            minute: '2-digit'
                                          })}
                                        </span>
                                      </li>
                                    ))}
                                  </ul>
                                )}
                              </div>
                            )}

                            {renderCostoTratamiento(t)}
                          </div>
                        );
                      })}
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
            <div className="bg-white dark:bg-stone-800/90 p-8 rounded-2xl text-center border border-stone-200 dark:border-stone-700/70 transition-colors">
              <p className="text-stone-500 dark:text-stone-400 text-sm">El historial está vacío.</p>
            </div>
          ) : (
            historial.map((h) => (
              <div
                key={h.id}
                className="bg-white dark:bg-stone-800/90 p-4 rounded-2xl shadow-sm border border-stone-200 dark:border-stone-700/70 space-y-2 transition-colors"
              >
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-stone-800 dark:text-stone-100">
                      {h.medicamento}{' '}
                      <span className="text-xs font-normal text-stone-500 dark:text-stone-400">{h.dosis}</span>
                    </h3>
                    <p className="text-[11px] text-stone-400">
                      {h.medico} ({h.especialidad}) • Cierre: {h.fechaCierre || 'Archivado'}
                    </p>
                  </div>
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-md font-bold uppercase shrink-0 ${
                      h.estatus === 'Completado'
                        ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                        : 'bg-red-100 dark:bg-red-950/50 text-red-700 dark:text-red-300'
                    }`}
                  >
                    {h.estatus}
                  </span>
                </div>
                {h.frecuencia && (
                  <p className="text-[11px] text-stone-500 dark:text-stone-400 flex items-center gap-1">
                    <Clock size={12} /> {h.frecuencia}
                  </p>
                )}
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