import { useState, useEffect, useRef, useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import {
  Plus,
  Calendar,
  Phone,
  Stethoscope,
  Trash2,
  Clock,
  Banknote,
  ArrowLeft,
  BrainCircuit,
  CheckCircle2,
  Link2
} from 'lucide-react';
import { ConsultasStorageService } from '../../core/db/consultasStorage';
import { StorageService } from '../../core/db/storage';
import { ExamenesStorageService } from '../../core/db/examenesStorage';
import { AlarmService } from '../../core/alarms/alarmService';
import { sumarDiasISO } from '../../core/db/adherenciaService';
import { CurrencyService, getHoyISO } from '../../core/currency/currencyService';
import ModalNuevaConsulta from './ModalNuevaConsulta';
import ModalEscanerPdf from '../shared/ModalEscanerPdf';
import { formatearFechaLargaVE } from '../shared/VistaVerificacionEscaneo';

export default function Consultas() {
  const location = useLocation();
  const [consultas, setConsultas] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isExpressOpen, setIsExpressOpen] = useState(false);
  const [bannerExpress, setBannerExpress] = useState(null);

  const [grupoActivoKey, setGrupoActivoKey] = useState(null);
  const [indiceCarrusel, setIndiceCarrusel] = useState(0);
  const carruselRef = useRef(null);

  const cargarConsultas = () => {
    setConsultas(ConsultasStorageService.getConsultas());
  };

  useEffect(() => {
    cargarConsultas();
  }, []);

  useEffect(() => {
    setGrupoActivoKey(null);
    setIndiceCarrusel(0);
  }, [location.pathname, location.key]);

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

  const handleRegistroExpressCompletado = (ref) => {
    const est = ref?.datosEstructurados;
    if (!est) {
      setBannerExpress(`PDF "${ref.nombreArchivo}" guardado.`);
      setTimeout(() => setBannerExpress(null), 4000);
      return;
    }

    const medicoNorm = normalizarTexto(est.medico?.nombre) || 'Médico Registrado';
    const espNorm = normalizarTexto(est.medico?.especialidad) || 'General';
    const fechaDoc = est.fecha_documento?.valor_iso || hoyISO;
    const modoElegido = est.modo_temporal || 'nuevo';
    const vinculos = est.registros_vinculados || [];

    const listaMed = est.tratamientos_detectados || [];
    const listaEx = est.examenes_detectados || [];

    const resumenMotivo = [
      listaMed.length > 0 ? `${listaMed.length} tratamiento(s)` : null,
      listaEx.length > 0 ? `${listaEx.length} examen(es)` : null
    ]
      .filter(Boolean)
      .join(' • ');

    ConsultasStorageService.saveConsulta({
      medico: medicoNorm,
      especialidad: espNorm,
      telefono: '',
      fecha: fechaDoc,
      hora: '',
      motivo: resumenMotivo
        ? `Autocompletado (${resumenMotivo}) • Ref: ${ref.nombreArchivo}`
        : `Documento clínico • Ref: ${ref.nombreArchivo}`,
      documentoRef: {
        docId: ref.docId,
        nombreArchivo: ref.nombreArchivo,
        paginas: ref.paginas,
        fecha: ref.fecha
      },
      registrosVinculados: vinculos,
      fechaRegistroISO: new Date().toISOString()
    });

    listaMed.forEach((t) => {
      const interv = Number(t.intervalo_horas) || null;
      const horaToma = t.hora_inicio || '08:00';
      const horas =
        interv && modoElegido !== 'historial'
          ? AlarmService.calcularHorasToma(horaToma, interv)
          : [];
      const finISO =
        t.duracion_dias && Number(t.duracion_dias) > 0
          ? sumarDiasISO(fechaDoc, Number(t.duracion_dias))
          : modoElegido === 'historial'
            ? hoyISO
            : null;
      const [y, m, d] = fechaDoc.split('-');

      StorageService.saveTratamiento({
        modoTemporal: modoElegido,
        esHistorialExpediente: modoElegido === 'historial',
        retroactivoCerrado: modoElegido === 'en_curso',
        medicamento: t.medicamento,
        dosis: t.dosis || '',
        frecuencia: [t.frecuencia, t.indicaciones].filter(Boolean).join(' • ') || '',
        medico: medicoNorm,
        especialidad: espNorm,
        documentoRef: {
          docId: ref.docId,
          nombreArchivo: ref.nombreArchivo,
          paginas: ref.paginas,
          fecha: ref.fecha
        },
        registrosVinculados: vinculos,
        horaInicio: horas.length > 0 ? horaToma : null,
        intervaloHoras: horas.length > 0 ? interv : null,
        diasSemana: horas.length > 0 ? ['LU', 'MA', 'MI', 'JU', 'VI', 'SA', 'DO'] : [],
        horasCalculadas: horas,
        fechaInicioISO: fechaDoc,
        fechaFinISO: finISO,
        duracionDias: t.duracion_dias ? Number(t.duracion_dias) : null,
        fechaRegistroISO: `${fechaDoc}T08:00:00.000Z`,
        fechaInicio: `${d}/${m}/${y.slice(-2)}`
      });
    });

    listaEx.forEach((ex) => {
      ExamenesStorageService.saveExamen({
        estudio: ex.indicaciones
          ? `${ex.nombre_estudio} (${ex.indicaciones})`
          : ex.nombre_estudio,
        fecha: fechaDoc,
        hora: '',
        esControlPropio: false,
        medico: medicoNorm,
        especialidad: espNorm,
        centro: ex.centro_sugerido || 'Laboratorio / Centro Médico',
        direccion: '',
        documentoRef: {
          docId: ref.docId,
          nombreArchivo: ref.nombreArchivo,
          paginas: ref.paginas,
          fecha: ref.fecha
        },
        registrosVinculados: vinculos
      });
    });

    cargarConsultas();
    setBannerExpress(
      `Autocompletado (${formatearFechaLargaVE(fechaDoc)}): Consulta con ${medicoNorm}${
        listaMed.length ? `, ${listaMed.length} trat.` : ''
      }${listaEx.length ? `, ${listaEx.length} exam.` : ''}`
    );
    setTimeout(() => setBannerExpress(null), 5000);
  };

  const handleEliminar = (id, totalEnGrupo) => {
    ConsultasStorageService.deleteConsulta(id);
    if (totalEnGrupo <= 1) {
      setGrupoActivoKey(null);
    }
    cargarConsultas();
  };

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

  const listaGrupos = useMemo(() => {
    const mapa = consultas.reduce((acc, c) => {
      const medicoNom = normalizarTexto(c.medico) || 'Médico sin especificar';
      const espNom = normalizarTexto(c.especialidad) || 'General';
      const key = `${medicoNom.toLowerCase()}_${espNom.toLowerCase()}`;

      if (!acc[key]) {
        acc[key] = {
          key,
          medico: medicoNom,
          especialidad: espNom,
          items: []
        };
      }
      acc[key].items.push(c);
      return acc;
    }, {});

    return Object.values(mapa).map((g) => {
      const citasOrdenadas = [...g.items].sort((a, b) =>
        (b.fecha || '').localeCompare(a.fecha || '')
      );
      const proxima =
        [...g.items]
          .filter((c) => c.fecha && c.fecha >= hoyISO)
          .sort((a, b) => a.fecha.localeCompare(b.fecha))[0] || null;

      return {
        ...g,
        citasOrdenadas,
        proxima
      };
    });
  }, [consultas, hoyISO]);

  const grupoSeleccionado = useMemo(
    () => listaGrupos.find((g) => g.key === grupoActivoKey) || null,
    [listaGrupos, grupoActivoKey]
  );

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
    <div className="h-full min-h-0 flex flex-col justify-between gap-2 overflow-hidden">
      {/* Cabecera Fija Compacta */}
      {!grupoSeleccionado && (
        <div className="shrink-0 space-y-2">
          <div className="flex justify-between items-center gap-2">
            <div className="min-w-0">
              <h2 className="text-lg landscape:text-base font-bold text-stone-800 dark:text-stone-100 leading-tight transition-colors truncate">
                Consultas y Médicos
              </h2>
              <p className="text-[11px] text-stone-500 dark:text-stone-400 truncate">
                Directorio de especialistas y próximas citas
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                data-tour="consultas-scan"
                onClick={() => setIsExpressOpen(true)}
                className="bg-emerald-600 hover:bg-emerald-500 text-white px-2.5 py-1.5 landscape:py-1 rounded-xl text-xs font-extrabold shadow-xs transition flex items-center gap-1"
                title="Autocompletar consulta, récipes y órdenes desde una foto o PDF"
              >
                <BrainCircuit size={15} />
                <span>Autocompletar</span>
              </button>
              <button
                type="button"
                data-tour="consultas-add"
                onClick={() => setIsModalOpen(true)}
                className="bg-amber-500 hover:bg-amber-600 text-stone-950 px-3 py-1.5 landscape:py-1 rounded-xl text-xs font-extrabold shadow-xs transition-colors flex items-center gap-1"
              >
                <Plus size={16} /> Cita
              </button>
            </div>
          </div>

          {bannerExpress && (
            <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-400/60 text-xs font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
              <CheckCircle2 size={15} className="shrink-0 text-emerald-500" />
              <span className="truncate">{bannerExpress}</span>
            </div>
          )}
        </div>
      )}

      {/* Escenario Central 100dvh */}
      <div className="flex-1 min-h-0 flex flex-col justify-center overflow-hidden">
        {consultas.length === 0 ? (
          <div className="bg-white dark:bg-stone-800/90 p-8 rounded-2xl text-center border border-stone-200 dark:border-stone-700/70 transition-colors my-auto space-y-2">
            <Stethoscope className="mx-auto text-stone-400 mb-1" size={32} />
            <p className="text-stone-500 dark:text-stone-400 text-sm">
              No tienes citas o médicos registrados.
            </p>
            <p className="text-xs text-stone-400 dark:text-stone-500">
              Usa <strong>Autocompletar</strong> para importar un informe PDF o <strong>+ Cita</strong> para agendar manualmente.
            </p>
          </div>
        ) : !grupoSeleccionado ? (
          <section className="flex-1 min-h-0 flex flex-col justify-center gap-2">
            <div className="shrink-0 flex items-center justify-between px-0.5">
              <span className="text-[11px] font-bold text-stone-500 dark:text-stone-400 truncate">
                Toca un especialista para ver sus citas
              </span>
              <span className="px-2 py-0.5 rounded-full bg-stone-200/80 dark:bg-stone-800 text-[10px] font-extrabold text-amber-500 shrink-0 ml-2">
                {listaGrupos.length}
              </span>
            </div>

            <div
              ref={carruselRef}
              onScroll={handleScrollCarrusel}
              className="flex-1 min-h-0 max-h-[345px] landscape:max-h-[215px] flex gap-3 overflow-x-auto snap-x snap-mandatory no-scrollbar items-stretch px-0.5"
            >
              {listaGrupos.map((grupo, idx) => {
                const ultimaCita = grupo.citasOrdenadas[0];

                return (
                  <div
                    key={grupo.key}
                    data-tour={idx === 0 ? 'consultas-card' : undefined}
                    onClick={() => setGrupoActivoKey(grupo.key)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') setGrupoActivoKey(grupo.key);
                    }}
                    className="snap-center shrink-0 w-72 landscape:w-80 h-full rounded-2xl border-2 border-stone-300 dark:border-stone-700/90 shadow-md hover:border-amber-500/70 cursor-pointer transition-all active:scale-[0.98] flex flex-col justify-between overflow-hidden bg-white dark:bg-stone-900"
                  >
                    <div className="w-full min-h-0 flex-1 flex flex-col">
                      <div
                        className={`shrink-0 px-3.5 py-2.5 landscape:py-1.5 text-center border-b-2 ${
                          grupo.proxima
                            ? 'bg-amber-500 border-amber-600 text-stone-950'
                            : 'bg-stone-800 border-stone-700 text-stone-100'
                        }`}
                      >
                        <span className="text-[9px] font-black uppercase tracking-widest block opacity-85 truncate">
                          {grupo.especialidad}
                        </span>
                        <h3 className="text-base landscape:text-sm font-black leading-tight truncate mt-0.5">
                          {grupo.medico}
                        </h3>
                      </div>

                      <div className="p-3.5 landscape:p-2.5 flex-1 flex flex-col justify-between gap-2 text-xs overflow-hidden">
                        <div className="divide-y divide-stone-200/80 dark:divide-stone-800">
                          <div className="pb-2 landscape:pb-1.5 flex items-center justify-between gap-2">
                            <span className="text-stone-500 dark:text-stone-400">
                              Historial:
                            </span>
                            <span className="font-extrabold text-stone-800 dark:text-stone-100">
                              {grupo.items.length} consulta(s)
                            </span>
                          </div>

                          <div className="py-2 landscape:py-1.5 flex items-center justify-between gap-2">
                            <span className="text-stone-500 dark:text-stone-400">
                              Próxima cita:
                            </span>
                            {grupo.proxima ? (
                              <span className="font-black text-emerald-600 dark:text-emerald-400">
                                {formatearFechaLargaVE(grupo.proxima.fecha) || grupo.proxima.fecha}
                                {grupo.proxima.hora ? ` • ${grupo.proxima.hora}` : ''}
                              </span>
                            ) : (
                              <span className="text-stone-400 font-semibold">Sin agendar</span>
                            )}
                          </div>

                          {ultimaCita?.motivo && (
                            <div className="pt-2 landscape:pt-1.5">
                              <p className="text-[11px] text-stone-600 dark:text-stone-300 italic line-clamp-2">
                                "{ultimaCita.motivo}"
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="shrink-0 px-3.5 py-2 landscape:py-1.5 bg-stone-50 dark:bg-stone-950/70 border-t border-stone-200 dark:border-stone-800 text-center">
                      <span className="text-[10px] font-black uppercase tracking-wider text-amber-600 dark:text-amber-400">
                        Tocar para desplegar citas
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {listaGrupos.length > 1 && (
              <div className="shrink-0 flex items-center justify-center gap-1.5 pt-0.5">
                {listaGrupos.map((g, idx) => (
                  <button
                    key={g.key}
                    type="button"
                    aria-label={`Ir a ${g.medico}`}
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
          <div className="flex-1 min-h-0 flex flex-col justify-between gap-2 overflow-hidden">
            <div className="shrink-0 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setGrupoActivoKey(null)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 landscape:py-1 rounded-xl bg-stone-200/80 dark:bg-stone-800 text-stone-700 dark:text-stone-200 hover:text-amber-500 text-xs font-extrabold transition"
              >
                <ArrowLeft size={14} />
                <span>Especialistas</span>
              </button>

              <button
                type="button"
                onClick={() => setIsModalOpen(true)}
                className="bg-amber-500 hover:bg-amber-600 text-stone-950 px-2.5 py-1.5 landscape:py-1 rounded-xl text-xs font-extrabold shadow-xs transition flex items-center gap-1"
              >
                <Plus size={14} /> Nueva Cita
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-hidden flex flex-col landscape:grid landscape:grid-cols-12 landscape:gap-3 landscape:items-stretch">
              <div className="shrink-0 landscape:col-span-5 flex flex-col items-center justify-center">
                <div
                  onClick={() => setGrupoActivoKey(null)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') setGrupoActivoKey(null);
                  }}
                  className="animate-enfocar-carta w-full max-w-[280px] landscape:max-w-none rounded-2xl border-2 border-amber-500 ring-4 ring-amber-400/20 shadow-lg cursor-pointer overflow-hidden bg-white dark:bg-stone-900"
                >
                  <div className="px-3.5 py-2.5 bg-amber-500 border-b-2 border-amber-600 text-stone-950 text-center">
                    <span className="text-[9px] font-black uppercase tracking-widest block opacity-85 truncate">
                      {grupoSeleccionado.especialidad}
                    </span>
                    <h3 className="text-base font-black leading-tight truncate mt-0.5">
                      {grupoSeleccionado.medico}
                    </h3>
                  </div>

                  <div className="px-3.5 py-2 flex items-center justify-between text-xs">
                    <span className="text-stone-500 dark:text-stone-400">Citas registradas:</span>
                    <span className="font-extrabold text-amber-600 dark:text-amber-400">
                      {grupoSeleccionado.items.length}
                    </span>
                  </div>
                </div>

                <div className="animate-conector-t flex flex-col items-center landscape:hidden">
                  <div className="w-0.5 h-3.5 bg-amber-500/80" />
                  <div className="w-44 h-0.5 bg-amber-500/60 rounded-full" />
                </div>
              </div>

              <div className="flex-1 min-h-0 landscape:col-span-7 overflow-y-auto no-scrollbar space-y-2.5 pt-2 landscape:pt-0 pb-1">
                {grupoSeleccionado.citasOrdenadas.map((c) => {
                  const esFutura = c.fecha && c.fecha >= hoyISO;

                  return (
                    <div
                      key={c.id}
                      className={`animate-emerger-carta bg-white dark:bg-stone-900 p-3.5 rounded-2xl border-2 shadow-sm ${
                        esFutura
                          ? 'border-emerald-500/60 border-l-4 border-l-emerald-500'
                          : 'border-stone-200 dark:border-stone-700/80 border-l-4 border-l-amber-500'
                      }`}
                    >
                      <div className="flex justify-between items-start gap-2">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-stone-700 dark:text-stone-200">
                          {c.fecha && (
                            <span className="flex items-center gap-1 font-extrabold">
                              <Calendar size={13} className="text-amber-500" />{' '}
                              {formatearFechaLargaVE(c.fecha) || c.fecha}
                            </span>
                          )}
                          {c.hora && (
                            <span className="flex items-center gap-1 font-semibold text-stone-500 dark:text-stone-400">
                              <Clock size={13} className="text-amber-500" /> {c.hora}
                            </span>
                          )}
                          {esFutura && (
                            <span className="px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[9px] font-black uppercase">
                              Próxima
                            </span>
                          )}
                        </div>
                        <button
                          onClick={() => handleEliminar(c.id, grupoSeleccionado.items.length)}
                          className="text-stone-400 hover:text-red-500 p-1 rounded-lg transition shrink-0"
                          title="Eliminar registro"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>

                      {renderCostoDual(c)}

                      {c.telefono && (
                        <p className="text-xs text-stone-500 dark:text-stone-400 flex items-center gap-1.5 mt-2">
                          <Phone size={13} className="text-stone-400 shrink-0" />
                          <span>{c.telefono}</span>
                        </p>
                      )}
                      {c.motivo && (
                        <p className="text-xs text-stone-600 dark:text-stone-300 mt-1.5 leading-relaxed italic">
                          "{c.motivo}"
                        </p>
                      )}

                      {Array.isArray(c.registrosVinculados) && c.registrosVinculados.length > 0 && (
                        <div className="mt-2 pt-2 border-t border-stone-200/70 dark:border-stone-800 flex flex-wrap gap-1">
                          {c.registrosVinculados.map((v) => (
                            <span
                              key={v.uid}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-sky-500/15 text-sky-700 dark:text-sky-300 text-[10px] font-bold"
                            >
                              <Link2 size={10} />
                              <span>
                                {v.etiquetaModulo}: {v.titulo}
                              </span>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      <ModalNuevaConsulta
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onConsultaAgregada={cargarConsultas}
      />

      <ModalEscanerPdf
        isOpen={isExpressOpen}
        onClose={() => setIsExpressOpen(false)}
        tituloSugerido="Informe_Consulta"
        etiquetaContexto="Autocompletar: Consulta, Récipes y Órdenes"
        tourScope="autocompletar-consultas"
        onPdfGenerado={handleRegistroExpressCompletado}
      />
    </div>
  );
}