import { useState, useEffect, useRef, useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import {
  Plus,
  FileText,
  Building2,
  MapPin,
  Trash2,
  Edit2,
  Calendar,
  ExternalLink,
  ScanText,
  ChevronDown,
  ChevronUp,
  Check,
  X,
  ArrowLeft,
  BrainCircuit,
  CheckCircle2
} from 'lucide-react';
import { ExamenesStorageService } from '../../core/db/examenesStorage';
import { CurrencyService, getHoyISO } from '../../core/currency/currencyService';
import { CatalogoService } from '../../core/db/catalogoService';
import { DocumentScannerService } from '../../core/documents/documentScannerService';
import ModalNuevoExamen from './ModalNuevoExamen';
import ModalEscanerPdf from '../shared/ModalEscanerPdf';
import { formatearFechaLargaVE } from '../shared/VistaVerificacionEscaneo';

export default function Examenes() {
  const location = useLocation();
  const [examenes, setExamenes] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEscanerOpen, setIsEscanerOpen] = useState(false);
  const [examenAEditar, setExamenAEditar] = useState(null);
  const [avisoDoc, setAvisoDoc] = useState(null);
  const [bannerAutocompletar, setBannerAutocompletar] = useState(null);

  // Nivel 2: examen enfocado en el mapa conceptual
  const [examenActivoId, setExamenActivoId] = useState(null);
  const [indiceCarrusel, setIndiceCarrusel] = useState(0);
  const carruselRef = useRef(null);

  // Control de desplegado del texto OCR revisado por examen
  const [ocrAbiertoId, setOcrAbiertoId] = useState(null);
  const [ocrEditandoId, setOcrEditandoId] = useState(null);
  const [ocrTextoTemp, setOcrTextoTemp] = useState('');

  const cargarExamenes = () => {
    setExamenes(ExamenesStorageService.getExamenes());
  };

  useEffect(() => {
    cargarExamenes();
  }, []);

  useEffect(() => {
    setExamenActivoId(null);
    setOcrAbiertoId(null);
    setOcrEditandoId(null);
    setIndiceCarrusel(0);
  }, [location.pathname, location.key]);

  const handleScrollCarrusel = () => {
    const el = carruselRef.current;
    if (!el) return;
    const anchoPaso = (el.firstElementChild?.clientWidth || 272) + 12;
    const idx = Math.round(el.scrollLeft / anchoPaso);
    setIndiceCarrusel(Math.max(0, idx));
  };

  const irASlide = (idx) => {
    const el = carruselRef.current;
    if (!el) return;
    const anchoPaso = (el.firstElementChild?.clientWidth || 272) + 12;
    el.scrollTo({ left: idx * anchoPaso, behavior: 'smooth' });
    setIndiceCarrusel(idx);
  };

  const abrirNuevoExamen = () => {
    setExamenAEditar(null);
    setIsModalOpen(true);
  };

  const abrirEditarExamen = (examen) => {
    setExamenAEditar(examen);
    setIsModalOpen(true);
  };

  const handleAutocompletarExamenes = (ref) => {
    const est = ref?.datosEstructurados;
    const hoyISO = getHoyISO();
    const docRef = {
      docId: ref.docId,
      nombreArchivo: ref.nombreArchivo,
      paginas: ref.paginas,
      fecha: ref.fecha,
      textoExtraido: ref.textoExtraido || null
    };

    if (!est) {
      ExamenesStorageService.saveExamen({
        estudio: ref.nombreArchivo || 'Orden / Estudio PDF',
        fecha: hoyISO,
        hora: '',
        esControlPropio: true,
        medico: 'Control Propio',
        especialidad: 'Chequeo Preventivo',
        centro: 'Laboratorio / Centro Médico',
        direccion: '',
        documentoRef: docRef,
        tipoMoneda: 'USD_BCV',
        fechaTasa: hoyISO,
        montoBs: 0,
        tasaBcv: 0,
        montoUsd: 0
      });
      cargarExamenes();
      setBannerAutocompletar(`PDF "${ref.nombreArchivo}" guardado en Exámenes.`);
      setTimeout(() => setBannerAutocompletar(null), 4500);
      return;
    }

    const tieneMedico = Boolean(est.medico?.nombre?.trim());
    const medicoNorm = tieneMedico
      ? CatalogoService.normalizarTexto(est.medico.nombre)
      : 'Control Propio';
    const espNorm = tieneMedico
      ? CatalogoService.normalizarTexto(est.medico?.especialidad) || 'General'
      : 'Chequeo Preventivo';
    const fechaDoc = est.fecha_documento?.valor_iso || hoyISO;
    const vinculos = est.registros_vinculados || [];
    const listaEx = est.examenes_detectados || [];

    if (listaEx.length > 0) {
      listaEx.forEach((ex) => {
        const nombreCompleto = ex.indicaciones
          ? `${ex.nombre_estudio} (${ex.indicaciones})`
          : ex.nombre_estudio;
        ExamenesStorageService.saveExamen({
          estudio: nombreCompleto,
          fecha: fechaDoc,
          hora: '',
          esControlPropio: !tieneMedico,
          medico: medicoNorm,
          especialidad: espNorm,
          centro: ex.centro_sugerido || 'Laboratorio / Centro Médico',
          direccion: '',
          documentoRef: docRef,
          registrosVinculados: vinculos,
          tipoMoneda: 'USD_BCV',
          fechaTasa: fechaDoc,
          montoBs: 0,
          tasaBcv: 0,
          montoUsd: 0
        });
      });
    } else {
      ExamenesStorageService.saveExamen({
        estudio: ref.nombreArchivo || 'Orden Médica / Estudio',
        fecha: fechaDoc,
        hora: '',
        esControlPropio: !tieneMedico,
        medico: medicoNorm,
        especialidad: espNorm,
        centro: 'Laboratorio / Centro Médico',
        direccion: '',
        documentoRef: docRef,
        registrosVinculados: vinculos,
        tipoMoneda: 'USD_BCV',
        fechaTasa: fechaDoc,
        montoBs: 0,
        tasaBcv: 0,
        montoUsd: 0
      });
    }

    cargarExamenes();
    const totalCreados = listaEx.length > 0 ? listaEx.length : 1;
    setBannerAutocompletar(
      `Autocompletado (${formatearFechaLargaVE(fechaDoc)}): ${totalCreados} estudio(s) registrado(s)`
    );
    setTimeout(() => setBannerAutocompletar(null), 5000);
  };

  const handleEliminar = async (examen) => {
    if (examen.documentoRef?.docId) {
      await DocumentScannerService.eliminarPdfPorReferencia(examen.documentoRef.docId);
    }
    ExamenesStorageService.deleteExamen(examen.id);
    if (examenActivoId === examen.id) {
      setExamenActivoId(null);
    }
    cargarExamenes();
  };

  const handleAbrirPdf = async (documentoRef) => {
    const res = await DocumentScannerService.abrirPdfPorReferencia(documentoRef);
    if (!res.ok) {
      setAvisoDoc(res.error);
      setTimeout(() => setAvisoDoc(null), 5000);
    }
  };

  const iniciarEdicionOcr = (examen) => {
    setOcrEditandoId(examen.id);
    setOcrTextoTemp(examen.documentoRef?.textoExtraido || '');
  };

  const guardarEdicionOcr = (examen) => {
    if (!examen.documentoRef) return;
    ExamenesStorageService.actualizarExamen(examen.id, {
      documentoRef: {
        ...examen.documentoRef,
        textoExtraido: ocrTextoTemp.trim() || null
      }
    });
    setOcrEditandoId(null);
    cargarExamenes();
  };

  const totalUsd = examenes.reduce((acc, e) => acc + (e.montoUsd || 0), 0);
  const totalBs = examenes.reduce((acc, e) => acc + (e.montoBs || 0), 0);

  const examenSeleccionado = useMemo(
    () => examenes.find((e) => e.id === examenActivoId) || null,
    [examenes, examenActivoId]
  );

  return (
    <div className="h-full min-h-0 flex flex-col justify-between gap-2 overflow-hidden">
      {/* Cabecera Fija Compacta */}
      {!examenSeleccionado && (
        <div className="shrink-0 space-y-2 landscape:space-y-1.5">
          <div className="flex justify-between items-center gap-2">
            <div className="min-w-0">
              <h2 className="text-lg landscape:text-base font-bold text-stone-800 dark:text-stone-100 leading-tight transition-colors truncate">
                Exámenes y Estudios
              </h2>
              <p className="text-[11px] text-stone-500 dark:text-stone-400 truncate">
                Radiografías, laboratorios y paraclínicos
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                data-tour="examenes-scan"
                onClick={() => setIsEscanerOpen(true)}
                className="bg-emerald-600 hover:bg-emerald-500 text-white px-2.5 py-1.5 landscape:py-1 rounded-xl text-xs font-extrabold shadow-xs transition flex items-center gap-1"
                title="Extraer estudios automáticamente desde una foto o PDF"
              >
                <BrainCircuit size={15} />
                <span>Autocompletar</span>
              </button>
              <button
                type="button"
                data-tour="examenes-add"
                onClick={abrirNuevoExamen}
                className="bg-amber-500 hover:bg-amber-600 text-stone-950 px-3 py-1.5 landscape:py-1 rounded-xl text-xs font-extrabold shadow-xs transition-colors flex items-center gap-1"
              >
                <Plus size={16} /> Añadir
              </button>
            </div>
          </div>

          {bannerAutocompletar && (
            <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-400/60 text-xs font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
              <CheckCircle2 size={15} className="shrink-0 text-emerald-500" />
              <span className="truncate">{bannerAutocompletar}</span>
            </div>
          )}

          {examenes.length > 0 && (
            <div className="bg-white dark:bg-stone-800/90 border border-stone-200 dark:border-stone-700/70 px-3.5 py-2 landscape:py-1.5 rounded-2xl shadow-xs flex justify-between items-center gap-2">
              <div>
                <p className="text-[9px] font-extrabold text-amber-700 dark:text-amber-400 uppercase tracking-wider">
                  Inversión en Estudios ({examenes.length})
                </p>
                <h3 className="text-lg landscape:text-base font-black text-stone-800 dark:text-stone-100 leading-tight">
                  ${totalUsd.toFixed(2)}
                </h3>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-stone-400 block">Bs. Acumulado</span>
                <span className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400">
                  Bs. {CurrencyService.formatVes(totalBs)}
                </span>
              </div>
            </div>
          )}
        </div>
      )}

      {avisoDoc && (
        <div className="shrink-0 p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-700/60 text-xs text-amber-800 dark:text-amber-300">
          {avisoDoc}
        </div>
      )}

      {/* Escenario Central 100dvh */}
      <div className="flex-1 min-h-0 flex flex-col justify-center overflow-hidden">
        {examenes.length === 0 ? (
          <div className="bg-white dark:bg-stone-800/90 p-8 rounded-2xl text-center border border-stone-200 dark:border-stone-700/70 transition-colors my-auto space-y-2">
            <FileText className="mx-auto text-stone-400 mb-1" size={32} />
            <p className="text-stone-500 dark:text-stone-400 text-sm">
              No has registrado exámenes o laboratorios.
            </p>
            <p className="text-xs text-stone-400 dark:text-stone-500">
              Usa <strong>Autocompletar</strong> para extraer estudios desde un PDF o <strong>+ Añadir</strong> para registrarlos manualmente.
            </p>
          </div>
        ) : !examenSeleccionado ? (
          /* NIVEL 1: CARRUSEL CENTRADO DE ESTUDIOS */
          <section className="flex-1 min-h-0 flex flex-col justify-center gap-2">
            <div className="shrink-0 flex items-center justify-between px-0.5">
              <span className="text-[11px] font-bold text-stone-500 dark:text-stone-400 truncate">
                Toca un estudio para abrir su ficha, PDF y OCR
              </span>
              <span className="px-2 py-0.5 rounded-full bg-stone-200/80 dark:bg-stone-800 text-[10px] font-extrabold text-amber-500 shrink-0 ml-2">
                {examenes.length}
              </span>
            </div>

            <div
              ref={carruselRef}
              onScroll={handleScrollCarrusel}
              className="flex-1 min-h-0 max-h-[310px] landscape:max-h-[195px] flex gap-3 overflow-x-auto snap-x snap-mandatory no-scrollbar items-stretch px-0.5"
            >
              {examenes.map((e, idx) => {
                const esPropio =
                  e.esControlPropio || e.medico === 'Control Propio' || e.medico === 'Sin Indicar';

                return (
                  <div
                    key={e.id}
                    data-tour={idx === 0 ? 'examenes-card' : undefined}
                    onClick={() => {
                      setOcrAbiertoId(null);
                      setOcrEditandoId(null);
                      setExamenActivoId(e.id);
                    }}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(eKey) => {
                      if (eKey.key === 'Enter' || eKey.key === ' ') {
                        setOcrAbiertoId(null);
                        setOcrEditandoId(null);
                        setExamenActivoId(e.id);
                      }
                    }}
                    className="snap-center shrink-0 w-72 landscape:w-80 h-full rounded-2xl border-2 border-stone-300 dark:border-stone-700/90 shadow-md hover:border-amber-500/70 cursor-pointer transition-all active:scale-[0.98] flex flex-col justify-between overflow-hidden bg-white dark:bg-stone-900"
                  >
                    <div className="w-full min-h-0 flex-1 flex flex-col">
                      <div
                        className={`shrink-0 px-3.5 py-2 landscape:py-1.5 text-center border-b-2 ${
                          e.documentoRef
                            ? 'bg-amber-500 border-amber-600 text-stone-950'
                            : 'bg-stone-800 border-stone-700 text-stone-100'
                        }`}
                      >
                        <span className="text-[9px] font-black uppercase tracking-widest block opacity-85 truncate">
                          {e.documentoRef
                            ? `PDF ADJUNTO (${e.documentoRef.paginas} PÁG.)`
                            : 'ESTUDIO PARACLÍNICO'}
                        </span>
                        <h3 className="text-base landscape:text-sm font-black leading-tight truncate mt-0.5">
                          {e.estudio}
                        </h3>
                      </div>

                      <div className="p-3.5 landscape:p-2.5 flex-1 flex flex-col justify-between gap-2 text-xs overflow-hidden">
                        <div className="divide-y divide-stone-200/80 dark:divide-stone-800">
                          <div className="pb-2 landscape:pb-1 flex items-center justify-between gap-2">
                            <span className="text-stone-500 dark:text-stone-400">Origen:</span>
                            <span
                              className={`font-bold truncate ${
                                esPropio
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : 'text-stone-800 dark:text-stone-100'
                              }`}
                            >
                              {esPropio ? 'Control Preventivo' : e.medico}
                            </span>
                          </div>

                          <div className="py-2 landscape:py-1 flex items-center justify-between gap-2">
                            <span className="text-stone-500 dark:text-stone-400">Centro:</span>
                            <span className="font-semibold text-stone-700 dark:text-stone-200 truncate">
                              {e.centro || 'No indicado'}
                            </span>
                          </div>

                          <div className="pt-2 landscape:pt-1 flex items-center justify-between gap-2">
                            <span className="text-stone-500 dark:text-stone-400">Fecha / Monto:</span>
                            <span className="font-extrabold text-emerald-600 dark:text-emerald-400">
                              {e.fechaRegistro} • ${e.montoUsd ? e.montoUsd.toFixed(2) : '0.00'}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="shrink-0 px-3.5 py-2 landscape:py-1.5 bg-stone-50 dark:bg-stone-950/70 border-t border-stone-200 dark:border-stone-800 text-center">
                      <span className="text-[10px] font-black uppercase tracking-wider text-amber-600 dark:text-amber-400">
                        Tocar para abrir detalle
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {examenes.length > 1 && (
              <div className="shrink-0 flex items-center justify-center gap-1.5 pt-0.5">
                {examenes.map((ex, idx) => (
                  <button
                    key={ex.id}
                    type="button"
                    aria-label={`Ir a ${ex.estudio}`}
                    onClick={() => irASlide(idx)}
                    className={`h-1.5 rounded-full transition-all ${
                      indiceCarrusel === idx
                        ? 'w-5 bg-amber-500'
                        : 'w-1.5 bg-stone-300 dark:bg-stone-700'
                    }`}
                  />
                ))}
              </div>
            )}
          </section>
        ) : (
          /* NIVEL 2: MODO ENFOQUE AISLADO (MAPA CONCEPTUAL EN PORTRAIT / 2 COLUMNAS EN LANDSCAPE) */
          (() => {
            const e = examenSeleccionado;
            const esPropio =
              e.esControlPropio || e.medico === 'Control Propio' || e.medico === 'Sin Indicar';
            const tieneOcr = Boolean(e.documentoRef?.textoExtraido);
            const ocrDesplegado = ocrAbiertoId === e.id;

            return (
              <div className="flex-1 min-h-0 flex flex-col justify-between gap-2 overflow-hidden">
                <div className="shrink-0 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setExamenActivoId(null)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 landscape:py-1 rounded-xl bg-stone-200/80 dark:bg-stone-800 text-stone-700 dark:text-stone-200 hover:text-amber-500 text-xs font-extrabold transition"
                  >
                    <ArrowLeft size={14} />
                    <span>Todos los estudios</span>
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => abrirEditarExamen(e)}
                      className="p-1.5 rounded-xl bg-stone-200/80 dark:bg-stone-800 text-stone-700 dark:text-stone-200 hover:text-amber-500 transition"
                      title="Editar estudio"
                    >
                      <Edit2 size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleEliminar(e)}
                      className="p-1.5 rounded-xl bg-stone-200/80 dark:bg-stone-800 text-stone-700 dark:text-stone-200 hover:text-red-500 transition"
                      title="Eliminar registro"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                <div className="flex-1 min-h-0 overflow-hidden flex flex-col landscape:grid landscape:grid-cols-12 landscape:gap-3 landscape:items-stretch">
                  {/* NODO PADRE (ESTUDIO) */}
                  <div className="shrink-0 landscape:col-span-5 flex flex-col items-center justify-center">
                    <div
                      onClick={() => setExamenActivoId(null)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(eKey) => {
                        if (eKey.key === 'Enter' || eKey.key === ' ') setExamenActivoId(null);
                      }}
                      className="animate-enfocar-carta w-full max-w-[285px] landscape:max-w-none rounded-2xl border-2 border-amber-500 ring-4 ring-amber-400/20 shadow-lg cursor-pointer overflow-hidden bg-white dark:bg-stone-900"
                    >
                      <div className="px-3.5 py-2.5 bg-amber-500 border-b-2 border-amber-600 text-stone-950 text-center">
                        <span className="text-[9px] font-black uppercase tracking-widest block opacity-85 truncate">
                          {esPropio
                            ? 'CONTROL PREVENTIVO'
                            : `${e.medico}${
                                e.especialidad && e.especialidad !== 'General'
                                  ? ` (${e.especialidad})`
                                  : ''
                              }`}
                        </span>
                        <h3 className="text-base font-black leading-tight mt-0.5 break-words">
                          {e.estudio}
                        </h3>
                      </div>

                      <div className="px-3.5 py-2 flex items-center justify-between text-xs">
                        <span className="text-stone-500 dark:text-stone-400 flex items-center gap-1">
                          <Calendar size={12} className="text-amber-500" /> {e.fechaRegistro}
                        </span>
                        <span className="font-black text-emerald-600 dark:text-emerald-400">
                          ${e.montoUsd ? e.montoUsd.toFixed(2) : '0.00'}
                        </span>
                      </div>
                    </div>

                    {/* Conector animado en T (Portrait) */}
                    <div className="animate-conector-t flex flex-col items-center landscape:hidden">
                      <div className="w-0.5 h-3.5 bg-amber-500/80" />
                      <div className="w-44 h-0.5 bg-amber-500/60 rounded-full" />
                    </div>
                  </div>

                  {/* NODO HIJO (CENTRO, PDF, OCR Y FINANZAS) */}
                  <div className="flex-1 min-h-0 landscape:col-span-7 overflow-y-auto no-scrollbar pt-2 landscape:pt-0 pb-1">
                    <div className="animate-emerger-carta bg-white dark:bg-stone-900 p-3.5 rounded-2xl border-2 border-stone-200 dark:border-stone-700/80 shadow-sm space-y-3">
                      <div className="space-y-1.5 text-xs text-stone-600 dark:text-stone-300">
                        <p className="flex items-start gap-2 font-semibold text-stone-800 dark:text-stone-100">
                          <Building2 size={15} className="text-amber-500 shrink-0 mt-0.5" />
                          <span>{e.centro}</span>
                        </p>

                        {e.direccion && (
                          <p className="flex items-start gap-2 text-stone-500 dark:text-stone-400">
                            <MapPin size={15} className="text-stone-400 shrink-0 mt-0.5" />
                            <span>{e.direccion}</span>
                          </p>
                        )}
                      </div>

                      {e.documentoRef && (
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => handleAbrirPdf(e.documentoRef)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-700 dark:text-amber-300 text-xs font-extrabold hover:bg-amber-500/25 transition"
                          >
                            <FileText size={14} />
                            <span>Ver PDF ({e.documentoRef.paginas} pág.)</span>
                            <ExternalLink size={12} />
                          </button>

                          {tieneOcr && (
                            <button
                              type="button"
                              onClick={() =>
                                setOcrAbiertoId((prev) => (prev === e.id ? null : e.id))
                              }
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200/70 dark:border-emerald-800/50 text-emerald-700 dark:text-emerald-300 text-xs font-extrabold transition"
                            >
                              <ScanText size={14} />
                              <span>Texto OCR</span>
                              {ocrDesplegado ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                            </button>
                          )}
                        </div>
                      )}

                      {/* Visor / Editor del Texto OCR Revisado */}
                      {tieneOcr && ocrDesplegado && (
                        <div className="p-2.5 rounded-xl bg-stone-50 dark:bg-stone-950/80 border border-stone-200 dark:border-stone-800 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-bold uppercase text-emerald-600 dark:text-emerald-400">
                              Transcripción OCR del Estudio
                            </span>
                            {ocrEditandoId !== e.id && (
                              <button
                                type="button"
                                onClick={() => iniciarEdicionOcr(e)}
                                className="text-[10px] font-bold text-amber-600 dark:text-amber-400 hover:underline"
                              >
                                Corregir texto
                              </button>
                            )}
                          </div>

                          {ocrEditandoId === e.id ? (
                            <div className="space-y-1.5">
                              <textarea
                                rows={4}
                                value={ocrTextoTemp}
                                onChange={(ev) => setOcrTextoTemp(ev.target.value)}
                                className="w-full p-2 rounded-lg bg-white dark:bg-stone-800 border border-stone-300 dark:border-stone-600 text-xs text-stone-800 dark:text-stone-100"
                              />
                              <div className="flex justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setOcrEditandoId(null)}
                                  className="px-2 py-1 rounded-md bg-stone-200 dark:bg-stone-700 text-stone-700 dark:text-stone-200 text-[11px] font-semibold flex items-center gap-1"
                                >
                                  <X size={12} /> Cancelar
                                </button>
                                <button
                                  type="button"
                                  onClick={() => guardarEdicionOcr(e)}
                                  className="px-2.5 py-1 rounded-md bg-amber-500 text-stone-950 text-[11px] font-extrabold flex items-center gap-1"
                                >
                                  <Check size={12} /> Guardar
                                </button>
                              </div>
                            </div>
                          ) : (
                            <p className="text-xs text-stone-700 dark:text-stone-200 whitespace-pre-line leading-relaxed">
                              {e.documentoRef.textoExtraido}
                            </p>
                          )}
                        </div>
                      )}

                      {/* Ficha Financiera */}
                      <div className="pt-2 border-t border-stone-100 dark:border-stone-800 flex justify-between items-center bg-stone-50 dark:bg-stone-950/70 p-2.5 rounded-xl">
                        <div>
                          <span className="text-xs font-extrabold text-stone-700 dark:text-stone-200">
                            Bs. {CurrencyService.formatVes(e.montoBs)}
                          </span>
                          {e.tasaBcv > 0 && (
                            <span className="text-[10px] text-stone-400 block">
                              Tasa: Bs. {CurrencyService.formatTasa(e.tasaBcv)}
                            </span>
                          )}
                        </div>
                        <div className="text-right">
                          <span className="text-sm font-black text-emerald-600 dark:text-emerald-400">
                            ${e.montoUsd ? e.montoUsd.toFixed(2) : '0.00'}
                          </span>
                          <span className="text-[10px] text-stone-400 block">Equivalente BCV</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })()
        )}
      </div>

      <ModalNuevoExamen
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onExamenAgregado={cargarExamenes}
        examenAEditar={examenAEditar}
      />

      <ModalEscanerPdf
        isOpen={isEscanerOpen}
        onClose={() => setIsEscanerOpen(false)}
        tituloSugerido="Orden_Examenes"
        etiquetaContexto="Autocompletar: Exámenes y Estudios"
        tourScope="autocompletar-examenes"
        onPdfGenerado={handleAutocompletarExamenes}
      />
    </div>
  );
}