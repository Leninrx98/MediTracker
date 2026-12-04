import { useState, useEffect, useMemo, useRef } from 'react';
import {
  ZoomIn,
  ZoomOut,
  RotateCcw,
  AlertTriangle,
  CheckCircle2,
  Plus,
  Trash2,
  Stethoscope,
  Pill,
  FileSpreadsheet,
  Sparkles,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Clock,
  Calendar,
  Link2,
  UserCheck
} from 'lucide-react';
import { CatalogoService } from '../../core/db/catalogoService';
import { StorageService } from '../../core/db/storage';
import { ConsultasStorageService } from '../../core/db/consultasStorage';
import { ExamenesStorageService } from '../../core/db/examenesStorage';
import SelectorHoraTactil from './SelectorHoraTactil';
import SelectorFechaTactil from './SelectorFechaTactil';

const MESES_LARGOS = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre'
];

const OPCIONES_INTERVALO = [
  { value: '24', label: '1 vez al día (24h)' },
  { value: '12', label: 'Cada 12 horas' },
  { value: '8', label: 'Cada 8 horas' },
  { value: '6', label: 'Cada 6 horas' },
  { value: '4', label: 'Cada 4 horas' },
  { value: '1', label: 'Cada 1 hora' },
  { value: '0.5', label: 'Cada 30 min' },
  { value: '', label: 'Sin alarma / Manual' }
];

const MODOS_TEMPORALES = [
  { key: 'nuevo', label: 'Nuevo', desc: 'Inicia hoy o a futuro' },
  { key: 'en_curso', label: 'En curso', desc: 'Ya iniciado (marca tomas previas)' },
  { key: 'historial', label: 'Historial', desc: 'Ya finalizado (va al Archivo)' }
];

export function formatearFechaLargaVE(fechaISO) {
  if (!fechaISO || !/^\d{4}-\d{2}-\d{2}$/.test(fechaISO)) return '';
  const [y, m, d] = fechaISO.split('-');
  const diaNum = parseInt(d, 10);
  const mesNombre = MESES_LARGOS[parseInt(m, 10) - 1] || m;
  return `${diaNum} de ${mesNombre} de ${y}`;
}

function obtenerHoyLocalISO() {
  const hoy = new Date();
  const y = hoy.getFullYear();
  const m = String(hoy.getMonth() + 1).padStart(2, '0');
  const d = String(hoy.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function normalizarClaveMedico(str) {
  if (!str) return '';
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/^(dra?\.?|doctora?)\s+/i, '')
    .trim();
}

const crearTratamientoVacio = () => ({
  idTemp: `trat_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
  medicamento: '',
  dosis: '',
  frecuencia: '',
  intervalo_horas: '24',
  hora_inicio: '08:00',
  duracion_dias: '',
  indicaciones: '',
  legible: false,
  motivo_duda: 'Agregado manualmente'
});

const crearExamenVacio = () => ({
  idTemp: `exam_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
  nombre_estudio: '',
  indicaciones: '',
  centro_sugerido: '',
  legible: false,
  motivo_duda: 'Agregado manualmente'
});

export default function VistaVerificacionEscaneo({
  paginas = [],
  datosIniciales,
  moduloOrigen = null,
  modoDocumento = true,
  onToggleModoDocumento,
  onVolverACaptura,
  onConfirmarVerificacion
}) {
  const rutaActual = typeof window !== 'undefined' ? window.location.pathname : '';
  const moduloEfectivo =
    moduloOrigen ||
    (rutaActual.includes('/examenes')
      ? 'examenes'
      : rutaActual.includes('/tratamientos')
        ? 'tratamientos'
        : rutaActual.includes('/consultas')
          ? 'consultas'
          : 'general');

  const [paginaActiva, setPaginaActiva] = useState(0);
  const [zoom, setZoom] = useState(1);

  const [modoTemporal, setModoTemporal] = useState(
    datosIniciales?.modo_temporal || 'nuevo'
  );

  // Catálogo de médicos y especialidades registradas
  const [perfilesMedicos, setPerfilesMedicos] = useState([]);
  const [sugerenciasEspecialidades, setSugerenciasEspecialidades] = useState([]);
  const [mostrarSugMedicos, setMostrarSugMedicos] = useState(false);
  const [mostrarSugEspecialidades, setMostrarSugEspecialidades] = useState(false);
  const medicoBoxRef = useRef(null);
  const especialidadBoxRef = useRef(null);

  const [medicoNombre, setMedicoNombre] = useState(datosIniciales?.medico?.nombre || '');
  const [medicoEspecialidad, setMedicoEspecialidad] = useState(
    datosIniciales?.medico?.especialidad || ''
  );
  const [medicoLegible, setMedicoLegible] = useState(Boolean(datosIniciales?.medico?.legible));

  const [fechaDocISO, setFechaDocISO] = useState(
    datosIniciales?.fecha_documento?.valor_iso || obtenerHoyLocalISO()
  );

  const [tratamientos, setTratamientos] = useState(() =>
    (datosIniciales?.tratamientos_detectados || []).map((t, idx) => {
      const intervDetectado =
        t.intervalo_horas !== null && t.intervalo_horas !== undefined && t.intervalo_horas !== ''
          ? String(t.intervalo_horas)
          : /1\s*vez\s*al\s*d[ií]a|una\s*vez\s*al\s*d[ií]a|diario/i.test(t.frecuencia || '')
            ? '24'
            : '';

      return {
        idTemp: `t_${idx}_${Date.now()}`,
        medicamento: t.medicamento || '',
        dosis: t.dosis || '',
        frecuencia: t.frecuencia || (intervDetectado === '24' ? '1 vez al día' : ''),
        intervalo_horas: intervDetectado,
        hora_inicio: t.hora_inicio || '08:00',
        duracion_dias: t.duracion_dias ?? '',
        indicaciones: t.indicaciones || '',
        legible: Boolean(t.legible && t.medicamento),
        motivo_duda: t.motivo_duda || ''
      };
    })
  );

  const [examenes, setExamenes] = useState(() =>
    (datosIniciales?.examenes_detectados || []).map((ex, idx) => ({
      idTemp: `e_${idx}_${Date.now()}`,
      nombre_estudio: ex.nombre_estudio || '',
      indicaciones: ex.indicaciones || '',
      centro_sugerido: ex.centro_sugerido || '',
      legible: Boolean(ex.legible && ex.nombre_estudio),
      motivo_duda: ex.motivo_duda || ''
    }))
  );

  // Control de visibilidad e inclusión de bloques secundarios según el módulo
  const [secundarioExpandido, setSecundarioExpandido] = useState(false);
  const [incluirSecundarios, setIncluirSecundarios] = useState(
    moduloEfectivo !== 'examenes' && moduloEfectivo !== 'tratamientos'
  );

  // Vínculos cruzados con registros ya existentes de la misma especialista
  const [vinculosDesmarcados, setVinculosDesmarcados] = useState({});
  const [errorValidacion, setErrorValidacion] = useState(null);

  useEffect(() => {
    const perfiles = CatalogoService.getPerfilesMedicos?.() || [];
    const especialidades = CatalogoService.getEspecialidades?.() || [];
    setPerfilesMedicos(perfiles);
    setSugerenciasEspecialidades(especialidades);

    // Autocompletar coincidencia inicial si el OCR detectó nombre parcial (ej. "Veronica" -> "Dra. Verónica" / "Internista")
    if (datosIniciales?.medico?.nombre && perfiles.length > 0) {
      const claveDetectada = normalizarClaveMedico(datosIniciales.medico.nombre);
      if (claveDetectada) {
        const match = perfiles.find((p) => {
          const clavePerfil = normalizarClaveMedico(p.medico);
          return (
            clavePerfil === claveDetectada ||
            clavePerfil.includes(claveDetectada) ||
            claveDetectada.includes(clavePerfil)
          );
        });
        if (match) {
          setMedicoNombre(match.medico);
          setMedicoLegible(true);
          if (
            match.especialidad &&
            match.especialidad !== 'General' &&
            (!datosIniciales?.medico?.especialidad ||
              datosIniciales.medico.especialidad.toLowerCase() === 'general')
          ) {
            setMedicoEspecialidad(match.especialidad);
          }
        }
      }
    }
  }, [datosIniciales]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (medicoBoxRef.current && !medicoBoxRef.current.contains(e.target)) {
        setMostrarSugMedicos(false);
      }
      if (especialidadBoxRef.current && !especialidadBoxRef.current.contains(e.target)) {
        setMostrarSugEspecialidades(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Registros previos en otros módulos pertenecientes a la misma especialista
  const registrosPreviosEspecialista = useMemo(() => {
    const claveActual = normalizarClaveMedico(medicoNombre);
    if (!claveActual || claveActual.length < 3) return [];

    const coincideMedico = (nombreReg) => {
      const claveReg = normalizarClaveMedico(nombreReg);
      if (!claveReg) return false;
      return (
        claveReg === claveActual ||
        claveReg.includes(claveActual) ||
        claveActual.includes(claveReg)
      );
    };

    const lista = [];

    if (moduloEfectivo !== 'tratamientos') {
      const tratsGuardados = StorageService.getTratamientos?.() || [];
      tratsGuardados.forEach((t) => {
        if (coincideMedico(t.medico)) {
          lista.push({
            uid: `trat_${t.id}`,
            id: t.id,
            modulo: 'tratamientos',
            etiquetaModulo: 'Tratamiento',
            titulo: `${t.medicamento}${t.dosis ? ` (${t.dosis})` : ''}`,
            subtitulo: t.frecuencia || t.especialidad || 'Registrado',
            especialidad: t.especialidad || ''
          });
        }
      });
    }

    if (moduloEfectivo !== 'consultas') {
      const consGuardadas = ConsultasStorageService.getConsultas?.() || [];
      consGuardadas.forEach((c) => {
        if (coincideMedico(c.medico)) {
          lista.push({
            uid: `cons_${c.id}`,
            id: c.id,
            modulo: 'consultas',
            etiquetaModulo: 'Consulta',
            titulo: c.motivo || `Consulta • ${c.especialidad || 'General'}`,
            subtitulo: c.fecha ? formatearFechaLargaVE(c.fecha) || c.fecha : 'Registrada',
            especialidad: c.especialidad || ''
          });
        }
      });
    }

    if (moduloEfectivo !== 'examenes') {
      const examsGuardados = ExamenesStorageService.getExamenes?.() || [];
      examsGuardados.forEach((ex) => {
        if (coincideMedico(ex.medico)) {
          lista.push({
            uid: `exam_${ex.id}`,
            id: ex.id,
            modulo: 'examenes',
            etiquetaModulo: 'Examen',
            titulo: ex.estudio || 'Estudio clínico',
            subtitulo: ex.fecha ? formatearFechaLargaVE(ex.fecha) || ex.fecha : 'Registrado',
            especialidad: ex.especialidad || ''
          });
        }
      });
    }

    return lista;
  }, [medicoNombre, moduloEfectivo]);

  const toggleVinculo = (uid) => {
    setVinculosDesmarcados((prev) => ({
      ...prev,
      [uid]: !prev[uid]
    }));
  };

  const perfilesFiltrados = useMemo(() => {
    const q = normalizarClaveMedico(medicoNombre);
    if (!q) return perfilesMedicos;
    return perfilesMedicos.filter(
      (p) =>
        normalizarClaveMedico(p.medico).includes(q) ||
        normalizarClaveMedico(p.especialidad).includes(q)
    );
  }, [perfilesMedicos, medicoNombre]);

  const especialidadesFiltradas = useMemo(() => {
    const q = normalizarClaveMedico(medicoEspecialidad);
    if (!q) return sugerenciasEspecialidades;
    return sugerenciasEspecialidades.filter((esp) =>
      normalizarClaveMedico(esp).includes(q)
    );
  }, [sugerenciasEspecialidades, medicoEspecialidad]);

  const seleccionarPerfilMedico = (perfil) => {
    setMedicoNombre(perfil.medico);
    setMedicoLegible(true);
    if (perfil.especialidad && perfil.especialidad !== 'General') {
      setMedicoEspecialidad(perfil.especialidad);
    }
    setMostrarSugMedicos(false);
  };

  const actualizarTratamiento = (idTemp, campo, valor) => {
    setErrorValidacion(null);
    setTratamientos((prev) =>
      prev.map((item) => {
        if (item.idTemp !== idTemp) return item;
        const actualizado = { ...item, [campo]: valor };
        if (campo === 'medicamento' && valor.trim()) {
          actualizado.legible = true;
        }
        if (campo === 'intervalo_horas') {
          const opcion = OPCIONES_INTERVALO.find((o) => o.value === valor);
          if (opcion && valor) {
            actualizado.frecuencia = valor === '24' ? '1 vez al día' : opcion.label;
          }
        }
        return actualizado;
      })
    );
  };

  const eliminarTratamiento = (idTemp) => {
    setTratamientos((prev) => prev.filter((item) => item.idTemp !== idTemp));
  };

  const actualizarExamen = (idTemp, campo, valor) => {
    setErrorValidacion(null);
    setExamenes((prev) =>
      prev.map((item) => {
        if (item.idTemp !== idTemp) return item;
        const actualizado = { ...item, [campo]: valor };
        if (campo === 'nombre_estudio' && valor.trim()) {
          actualizado.legible = true;
        }
        return actualizado;
      })
    );
  };

  const eliminarExamen = (idTemp) => {
    setExamenes((prev) => prev.filter((item) => item.idTemp !== idTemp));
  };

  const handleConfirmar = () => {
    const importarTratamientos =
      moduloEfectivo !== 'examenes' || incluirSecundarios;
    const importarExamenes =
      moduloEfectivo !== 'tratamientos' || incluirSecundarios;

    const tratamientosActivos = importarTratamientos ? tratamientos : [];
    const examenesActivos = importarExamenes ? examenes : [];

    const hayIncompletosTrat = tratamientosActivos.some((t) => !t.medicamento.trim());
    const hayIncompletosExam = examenesActivos.some((e) => !e.nombre_estudio.trim());

    if (hayIncompletosTrat || hayIncompletosExam) {
      setErrorValidacion(
        'Completa o elimina los ítems marcados en ámbar sin nombre antes de confirmar.'
      );
      return;
    }

    const tratamientosValidos = tratamientosActivos.filter((t) => t.medicamento.trim());
    const examenesValidos = examenesActivos.filter((e) => e.nombre_estudio.trim());

    const vinculosActivos = registrosPreviosEspecialista
      .filter((r) => !vinculosDesmarcados[r.uid])
      .map(({ uid, id, modulo, etiquetaModulo, titulo, subtitulo }) => ({
        uid,
        id,
        modulo,
        etiquetaModulo,
        titulo,
        subtitulo
      }));

    const payloadVerificado = {
      modulo_origen: moduloEfectivo,
      modo_temporal: modoTemporal,
      tipo_documento: datosIniciales?.tipo_documento || 'mixto',
      medico: {
        nombre: medicoNombre.trim() || null,
        especialidad: medicoEspecialidad.trim() || null,
        legible: true
      },
      fecha_documento: {
        valor_iso: fechaDocISO,
        legible: true
      },
      registros_vinculados: vinculosActivos,
      tratamientos_detectados: tratamientosValidos.map((t) => {
        const intervNum =
          t.intervalo_horas !== '' && !Number.isNaN(Number(t.intervalo_horas))
            ? Number(t.intervalo_horas)
            : null;
        return {
          medicamento: t.medicamento.trim(),
          dosis: t.dosis.trim() || null,
          frecuencia:
            t.frecuencia.trim() ||
            (intervNum === 24 ? '1 vez al día' : intervNum ? `Cada ${intervNum}h` : null),
          intervalo_horas: intervNum,
          hora_inicio: intervNum ? t.hora_inicio || '08:00' : null,
          duracion_dias:
            t.duracion_dias !== '' && !Number.isNaN(Number(t.duracion_dias))
              ? parseInt(t.duracion_dias, 10)
              : null,
          indicaciones: t.indicaciones.trim() || null,
          legible: true
        };
      }),
      examenes_detectados: examenesValidos.map((ex) => ({
        nombre_estudio: ex.nombre_estudio.trim(),
        indicaciones: ex.indicaciones.trim() || null,
        centro_sugerido: ex.centro_sugerido.trim() || null,
        legible: true
      }))
    };

    const lineasTexto = [];
    if (payloadVerificado.medico.nombre) {
      lineasTexto.push(
        `Médico: ${payloadVerificado.medico.nombre}${
          payloadVerificado.medico.especialidad ? ` (${payloadVerificado.medico.especialidad})` : ''
        }`
      );
    }
    payloadVerificado.examenes_detectados.forEach((ex, i) => {
      lineasTexto.push(
        `Examen ${i + 1}: ${ex.nombre_estudio}${ex.indicaciones ? ` (${ex.indicaciones})` : ''}`
      );
    });
    payloadVerificado.tratamientos_detectados.forEach((t, i) => {
      lineasTexto.push(
        `${i + 1}. ${t.medicamento}${t.dosis ? ` ${t.dosis}` : ''}${
          t.frecuencia ? ` - ${t.frecuencia}` : ''
        }${t.hora_inicio ? ` (${t.hora_inicio})` : ''}${
          t.duracion_dias ? ` [${t.duracion_dias} días]` : ''
        }`
      );
    });

    onConfirmarVerificacion({
      datosVerificados: payloadVerificado,
      textoResumen: lineasTexto.join('\n')
    });
  };

  const paginaActualObj = paginas[paginaActiva] || paginas[0];
  const evaluarTratamientos = moduloEfectivo !== 'examenes' || incluirSecundarios;
  const evaluarExamenes = moduloEfectivo !== 'tratamientos' || incluirSecundarios;

  const totalDudosos =
    (!medicoLegible && !medicoNombre ? 1 : 0) +
    (evaluarTratamientos
      ? tratamientos.filter((t) => !t.legible || !t.medicamento.trim()).length
      : 0) +
    (evaluarExamenes
      ? examenes.filter((e) => !e.legible || !e.nombre_estudio.trim()).length
      : 0);

  const renderBloqueTratamientos = () => (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-extrabold text-stone-800 dark:text-stone-100 flex items-center gap-1.5">
          <Pill size={14} className="text-amber-500" />
          <span>Medicamentos Detectados ({tratamientos.length})</span>
        </h4>
        <button
          type="button"
          onClick={() => {
            setIncluirSecundarios(true);
            setTratamientos((prev) => [...prev, crearTratamientoVacio()]);
          }}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[11px] font-extrabold hover:bg-amber-500/25 transition"
        >
          <Plus size={12} />
          <span>Añadir Medicamento</span>
        </button>
      </div>

      {tratamientos.length === 0 ? (
        <p className="text-[11px] text-stone-500 dark:text-stone-400 bg-white dark:bg-stone-800/60 p-3 rounded-xl border border-dashed border-stone-300 dark:border-stone-700 text-center">
          No se detectaron medicamentos en este documento.
        </p>
      ) : (
        tratamientos.map((item, idx) => {
          const requiereRevision = !item.legible || !item.medicamento.trim();
          return (
            <div
              key={item.idTemp}
              className={`p-3 rounded-2xl border space-y-2 ${
                requiereRevision
                  ? 'bg-amber-50/90 dark:bg-amber-950/30 border-amber-400 dark:border-amber-500/70'
                  : 'bg-white dark:bg-stone-800/90 border-stone-200 dark:border-stone-700/80'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="text-[10px] font-black uppercase text-stone-400">
                    #{idx + 1}
                  </span>
                  {requiereRevision ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500 text-stone-950 text-[10px] font-black">
                      <AlertTriangle size={11} />
                      <span>Verificar dosis / horario</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                      <CheckCircle2 size={11} />
                      <span>Legible</span>
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => eliminarTratamiento(item.idTemp)}
                  className="p-1 text-stone-400 hover:text-red-500 transition"
                  title="Descartar ítem"
                >
                  <Trash2 size={14} />
                </button>
              </div>

              {item.motivo_duda && requiereRevision && (
                <p className="text-[10px] text-amber-800 dark:text-amber-300 font-medium">
                  Nota: {item.motivo_duda}
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-bold text-stone-500 dark:text-stone-400 mb-0.5">
                    Medicamento *
                  </label>
                  <input
                    type="text"
                    placeholder="Ej. Vitamina C"
                    value={item.medicamento}
                    onChange={(e) =>
                      actualizarTratamiento(item.idTemp, 'medicamento', e.target.value)
                    }
                    className={`w-full px-2.5 py-1.5 rounded-xl bg-stone-50 dark:bg-stone-900 border text-xs font-bold text-stone-800 dark:text-stone-100 focus:outline-none ${
                      !item.medicamento.trim()
                        ? 'border-amber-500 ring-1 ring-amber-400/50'
                        : 'border-stone-300 dark:border-stone-700 focus:border-amber-500'
                    }`}
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-stone-500 dark:text-stone-400 mb-0.5">
                    Dosis / Concentración
                  </label>
                  <input
                    type="text"
                    placeholder="Ej. 1000 mg / 1 tab"
                    value={item.dosis}
                    onChange={(e) =>
                      actualizarTratamiento(item.idTemp, 'dosis', e.target.value)
                    }
                    className="w-full px-2.5 py-1.5 rounded-xl bg-stone-50 dark:bg-stone-900 border border-stone-300 dark:border-stone-700 text-xs text-stone-800 dark:text-stone-100 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-stone-500 dark:text-stone-400 mb-0.5">
                    Frecuencia / Alarma
                  </label>
                  <select
                    value={String(item.intervalo_horas ?? '')}
                    onChange={(e) =>
                      actualizarTratamiento(item.idTemp, 'intervalo_horas', e.target.value)
                    }
                    className="w-full px-2 py-2 rounded-xl bg-stone-50 dark:bg-stone-900 border border-stone-300 dark:border-stone-700 text-xs font-semibold text-stone-800 dark:text-stone-100 focus:outline-none focus:border-amber-500"
                  >
                    {OPCIONES_INTERVALO.map((op) => (
                      <option key={op.value} value={op.value}>
                        {op.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-12 gap-1.5">
                  <div className="col-span-8">
                    <label className="block text-[10px] font-bold text-stone-500 dark:text-stone-400 mb-0.5 flex items-center gap-0.5">
                      <Clock size={10} className="text-amber-500" />
                      <span>Hora del día</span>
                    </label>
                    <SelectorHoraTactil
                      disabled={!item.intervalo_horas || modoTemporal === 'historial'}
                      value={item.hora_inicio || '08:00'}
                      onChange={(nuevaHora) =>
                        actualizarTratamiento(item.idTemp, 'hora_inicio', nuevaHora)
                      }
                    />
                  </div>
                  <div className="col-span-4">
                    <label className="block text-[10px] font-bold text-stone-500 dark:text-stone-400 mb-0.5">
                      Días
                    </label>
                    <input
                      type="number"
                      inputMode="numeric"
                      min="1"
                      max="365"
                      placeholder="Cont."
                      value={item.duracion_dias}
                      onChange={(e) =>
                        actualizarTratamiento(item.idTemp, 'duracion_dias', e.target.value)
                      }
                      className="w-full px-2 py-2 rounded-xl bg-stone-50 dark:bg-stone-900 border border-stone-300 dark:border-stone-700 text-xs font-bold text-center text-stone-800 dark:text-stone-100 focus:outline-none focus:border-amber-500"
                    />
                  </div>
                </div>
              </div>
            </div>
          );
        })
      )}
    </div>
  );

  const renderBloqueExamenes = () => (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-extrabold text-stone-800 dark:text-stone-100 flex items-center gap-1.5">
          <FileSpreadsheet size={14} className="text-emerald-500" />
          <span>Órdenes de Exámenes Detectadas ({examenes.length})</span>
        </h4>
        <button
          type="button"
          onClick={() => {
            setIncluirSecundarios(true);
            setExamenes((prev) => [...prev, crearExamenVacio()]);
          }}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[11px] font-extrabold hover:bg-emerald-500/25 transition"
        >
          <Plus size={12} />
          <span>Añadir Examen</span>
        </button>
      </div>

      {examenes.length === 0 ? (
        <p className="text-[11px] text-stone-500 dark:text-stone-400 bg-white dark:bg-stone-800/60 p-3 rounded-xl border border-dashed border-stone-300 dark:border-stone-700 text-center">
          No se detectaron órdenes de exámenes en este documento.
        </p>
      ) : (
        examenes.map((ex, idx) => {
          const requiereRevision = !ex.legible || !ex.nombre_estudio.trim();
          return (
            <div
              key={ex.idTemp}
              className={`p-3 rounded-2xl border space-y-2 ${
                requiereRevision
                  ? 'bg-amber-50/90 dark:bg-amber-950/30 border-amber-400 dark:border-amber-500/70'
                  : 'bg-white dark:bg-stone-800/90 border-stone-200 dark:border-stone-700/80'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-black uppercase text-stone-400">
                    Examen #{idx + 1}
                  </span>
                  {!requiereRevision && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                      <CheckCircle2 size={11} />
                      <span>Legible</span>
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => eliminarExamen(ex.idTemp)}
                  className="p-1 text-stone-400 hover:text-red-500 transition"
                >
                  <Trash2 size={14} />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-bold text-stone-500 dark:text-stone-400 mb-0.5">
                    Estudio / Examen *
                  </label>
                  <input
                    type="text"
                    placeholder="Ej. Hematología Completa"
                    value={ex.nombre_estudio}
                    onChange={(e) =>
                      actualizarExamen(ex.idTemp, 'nombre_estudio', e.target.value)
                    }
                    className="w-full px-2.5 py-1.5 rounded-xl bg-stone-50 dark:bg-stone-900 border border-stone-300 dark:border-stone-700 text-xs font-bold text-stone-800 dark:text-stone-100 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-stone-500 dark:text-stone-400 mb-0.5">
                    Preparación / Indicaciones
                  </label>
                  <input
                    type="text"
                    placeholder="Ej. En ayunas"
                    value={ex.indicaciones}
                    onChange={(e) =>
                      actualizarExamen(ex.idTemp, 'indicaciones', e.target.value)
                    }
                    className="w-full px-2.5 py-1.5 rounded-xl bg-stone-50 dark:bg-stone-900 border border-stone-300 dark:border-stone-700 text-xs text-stone-800 dark:text-stone-100 focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>
            </div>
          );
        })
      )}
    </div>
  );

  return (
    <div
      data-tour-scope="vista-verificacion"
      className="fixed inset-0 bg-stone-950 z-[70] flex flex-col overflow-hidden"
    >
      {/* Barra Superior Fija */}
      <div className="shrink-0 px-3 py-2.5 bg-stone-900 border-b border-stone-800 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onVolverACaptura}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-stone-800 text-stone-200 hover:text-amber-400 text-xs font-bold transition"
        >
          <ArrowLeft size={14} />
          <span>Volver</span>
        </button>

        <div className="text-center min-w-0">
          <h3 className="text-xs font-extrabold text-stone-100 truncate">
            Verificación Clínica (Vista Dividida)
          </h3>
          <p className="text-[10px] text-amber-400 font-semibold truncate">
            {totalDudosos > 0
              ? `${totalDudosos} campo(s) requieren tu revisión`
              : 'Verifica y ajusta antes de confirmar'}
          </p>
        </div>

        <button
          type="button"
          data-tour="verif-confirmar"
          onClick={handleConfirmar}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-stone-950 text-xs font-extrabold shadow-sm transition shrink-0"
        >
          <CheckCircle2 size={14} />
          <span>Confirmar</span>
        </button>
      </div>

      {/* Escenario Dividido: Arriba Documento / Abajo Formulario */}
      <div className="flex-1 min-h-0 flex flex-col landscape:grid landscape:grid-cols-12 overflow-hidden">
        {/* MITAD 1: VISOR DE PDF O IMAGEN */}
        <div
          data-tour="verif-documento"
          className="h-[38%] landscape:h-full landscape:col-span-5 bg-stone-950 border-b landscape:border-b-0 landscape:border-r border-stone-800 flex flex-col overflow-hidden"
        >
          <div className="shrink-0 px-3 py-1.5 bg-stone-900/90 border-b border-stone-800 flex items-center justify-between gap-2 text-[11px]">
            {paginaActualObj?.esPdf ? (
              <div className="flex items-center justify-between w-full gap-2">
                <span className="text-stone-300 font-bold truncate">
                  {paginaActualObj.nombre || 'Documento PDF'}
                </span>
                <a
                  href={paginaActualObj.previewUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-500/20 text-amber-300 text-[10px] font-bold shrink-0"
                >
                  <span>Abrir aparte</span>
                  <ExternalLink size={11} />
                </a>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.max(1, Number((z - 0.35).toFixed(2))))}
                    disabled={zoom <= 1}
                    className="p-1 rounded-lg bg-stone-800 text-stone-200 disabled:opacity-40"
                    title="Alejar"
                  >
                    <ZoomOut size={14} />
                  </button>
                  <span className="text-stone-300 font-bold w-11 text-center">
                    {Math.round(zoom * 100)}%
                  </span>
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.min(3.1, Number((z + 0.35).toFixed(2))))}
                    className="p-1 rounded-lg bg-stone-800 text-stone-200"
                    title="Acercar"
                  >
                    <ZoomIn size={14} />
                  </button>
                  {zoom > 1 && (
                    <button
                      type="button"
                      onClick={() => setZoom(1)}
                      className="p-1 rounded-lg bg-stone-800 text-amber-400"
                      title="Restablecer zoom"
                    >
                      <RotateCcw size={13} />
                    </button>
                  )}
                </div>

                {paginas.length > 1 && (
                  <div className="flex items-center gap-1 text-stone-200 font-bold">
                    <button
                      type="button"
                      onClick={() => setPaginaActiva((p) => Math.max(0, p - 1))}
                      disabled={paginaActiva === 0}
                      className="p-1 rounded bg-stone-800 disabled:opacity-40"
                    >
                      <ChevronLeft size={13} />
                    </button>
                    <span className="text-[10px]">
                      Pág {paginaActiva + 1}/{paginas.length}
                    </span>
                    <button
                      type="button"
                      onClick={() => setPaginaActiva((p) => Math.min(paginas.length - 1, p + 1))}
                      disabled={paginaActiva === paginas.length - 1}
                      className="p-1 rounded bg-stone-800 disabled:opacity-40"
                    >
                      <ChevronRight size={13} />
                    </button>
                  </div>
                )}

                {onToggleModoDocumento && (
                  <button
                    type="button"
                    onClick={onToggleModoDocumento}
                    className={`px-2 py-1 rounded-lg text-[10px] font-bold inline-flex items-center gap-1 transition ${
                      modoDocumento
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                        : 'bg-stone-800 text-stone-400'
                    }`}
                  >
                    <Sparkles size={11} />
                    <span>Contraste</span>
                  </button>
                )}
              </>
            )}
          </div>

          <div className="flex-1 min-h-0 overflow-auto p-2 flex items-center justify-center bg-stone-950">
            {paginaActualObj ? (
              paginaActualObj.esPdf ? (
                <iframe
                  src={`${paginaActualObj.previewUrl}#toolbar=0`}
                  title="Vista previa PDF"
                  className="w-full h-full rounded-lg border border-stone-800 bg-white"
                />
              ) : (
                <img
                  src={paginaActualObj.previewUrl}
                  alt={`Documento página ${paginaActiva + 1}`}
                  style={{
                    transform: `scale(${zoom})`,
                    transformOrigin: 'top center'
                  }}
                  className={`max-h-full max-w-full object-contain rounded-lg transition-transform duration-150 ${
                    modoDocumento ? 'contrast-125 brightness-105' : ''
                  }`}
                />
              )
            ) : (
              <p className="text-xs text-stone-500">Sin vista previa disponible</p>
            )}
          </div>
        </div>

        {/* MITAD 2: FORMULARIO ESTRUCTURADO EDITABLE */}
        <div className="flex-1 min-h-0 landscape:col-span-7 bg-stone-100 dark:bg-stone-900 overflow-y-auto no-scrollbar p-3.5 space-y-3.5 pb-8">
          {errorValidacion && (
            <div className="p-2.5 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-300 dark:border-red-800 text-xs font-semibold text-red-700 dark:text-red-300 flex items-center gap-2">
              <AlertTriangle size={15} className="shrink-0" />
              <span>{errorValidacion}</span>
            </div>
          )}

          {/* Selector de Estado Temporal: solo visible cuando se van a registrar tratamientos */}
          {evaluarTratamientos && tratamientos.length > 0 && (
            <div className="p-3 rounded-2xl bg-white dark:bg-stone-800/90 border border-amber-400/50 space-y-1.5">
              <span className="block text-[10px] font-extrabold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                ¿Cómo deseas registrar este tratamiento?
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {MODOS_TEMPORALES.map((m) => {
                  const activo = modoTemporal === m.key;
                  return (
                    <button
                      key={m.key}
                      type="button"
                      onClick={() => setModoTemporal(m.key)}
                      className={`py-1.5 px-2 rounded-xl text-[11px] font-extrabold transition border ${
                        activo
                          ? 'bg-amber-500 text-stone-950 border-amber-500 shadow-xs'
                          : 'bg-stone-50 dark:bg-stone-900 text-stone-600 dark:text-stone-300 border-stone-200 dark:border-stone-700'
                      }`}
                    >
                      {m.label}
                    </button>
                  );
                })}
              </div>
              <p className="text-[10px] text-stone-500 dark:text-stone-400">
                {MODOS_TEMPORALES.find((m) => m.key === modoTemporal)?.desc}
              </p>
            </div>
          )}

          {/* Bloque 1: Especialista (con Autocompletado de Directorio) y Fecha */}
          <div
            data-tour="verif-medico-fecha"
            className={`p-3 rounded-2xl border space-y-2.5 ${
              !medicoLegible && !medicoNombre
                ? 'bg-amber-50/80 dark:bg-amber-950/25 border-amber-400 dark:border-amber-500/60'
                : 'bg-white dark:bg-stone-800/90 border-stone-200 dark:border-stone-700/80'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-stone-800 dark:text-stone-100 flex items-center gap-1.5">
                <Stethoscope size={14} className="text-amber-500" />
                <span>Médico y Fecha del Documento</span>
              </span>
              {!medicoLegible && !medicoNombre ? (
                <span className="px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-700 dark:text-amber-300 text-[10px] font-extrabold">
                  Verificar firma / sello
                </span>
              ) : (
                perfilesMedicos.length > 0 && (
                  <span className="text-[10px] font-bold text-stone-400">
                    {perfilesMedicos.length} registrado(s)
                  </span>
                )
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              {/* Input Médico con Sugerencias Rápidas */}
              <div className="relative" ref={medicoBoxRef}>
                <label className="block text-[10px] font-bold text-stone-500 dark:text-stone-400 mb-0.5">
                  Médico Tratante
                </label>
                <input
                  type="text"
                  placeholder="Ej. Dra. Verónica"
                  value={medicoNombre}
                  onFocus={() => setMostrarSugMedicos(true)}
                  onChange={(e) => {
                    setMedicoNombre(e.target.value);
                    setMostrarSugMedicos(true);
                    if (e.target.value.trim()) setMedicoLegible(true);
                  }}
                  className="w-full px-2.5 py-1.5 rounded-xl bg-stone-50 dark:bg-stone-900 border border-stone-300 dark:border-stone-700 text-xs font-semibold text-stone-800 dark:text-stone-100 focus:outline-none focus:border-amber-500"
                />

                {mostrarSugMedicos && perfilesFiltrados.length > 0 && (
                  <div className="absolute left-0 right-0 top-full mt-1 bg-white dark:bg-stone-900 border border-amber-500/50 rounded-xl shadow-xl z-40 max-h-36 overflow-y-auto no-scrollbar">
                    {perfilesFiltrados.map((perfil) => (
                      <button
                        key={perfil.key}
                        type="button"
                        onClick={() => seleccionarPerfilMedico(perfil)}
                        className="w-full text-left px-2.5 py-2 text-xs text-stone-700 dark:text-stone-200 hover:bg-amber-50 dark:hover:bg-stone-800 transition border-b border-stone-100 dark:border-stone-800 last:border-0 flex items-center justify-between gap-1"
                      >
                        <span className="font-bold truncate">{perfil.medico}</span>
                        <span className="text-[10px] font-extrabold text-amber-500 shrink-0">
                          {perfil.especialidad}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Input Especialidad con Sugerencias Rápidas */}
              <div className="relative" ref={especialidadBoxRef}>
                <label className="block text-[10px] font-bold text-stone-500 dark:text-stone-400 mb-0.5">
                  Especialidad
                </label>
                <input
                  type="text"
                  placeholder="Ej. Internista"
                  value={medicoEspecialidad}
                  onFocus={() => setMostrarSugEspecialidades(true)}
                  onChange={(e) => {
                    setMedicoEspecialidad(e.target.value);
                    setMostrarSugEspecialidades(true);
                  }}
                  className="w-full px-2.5 py-1.5 rounded-xl bg-stone-50 dark:bg-stone-900 border border-stone-300 dark:border-stone-700 text-xs font-semibold text-stone-800 dark:text-stone-100 focus:outline-none focus:border-amber-500"
                />

                {mostrarSugEspecialidades && especialidadesFiltradas.length > 0 && (
                  <div className="absolute left-0 right-0 top-full mt-1 bg-white dark:bg-stone-900 border border-amber-500/50 rounded-xl shadow-xl z-40 max-h-36 overflow-y-auto no-scrollbar">
                    {especialidadesFiltradas.map((esp, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          setMedicoEspecialidad(esp);
                          setMostrarSugEspecialidades(false);
                        }}
                        className="w-full text-left px-2.5 py-2 text-xs font-semibold text-stone-700 dark:text-stone-200 hover:bg-amber-50 dark:hover:bg-stone-800 transition border-b border-stone-100 dark:border-stone-800 last:border-0"
                      >
                        {esp}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <label className="text-[10px] font-bold text-stone-500 dark:text-stone-400 flex items-center gap-1">
                  <Calendar size={11} className="text-amber-500" />
                  <span>Fecha de Emisión</span>
                </label>
                <span className="text-[10px] font-extrabold text-amber-600 dark:text-amber-400">
                  {formatearFechaLargaVE(fechaDocISO)}
                </span>
              </div>
              <SelectorFechaTactil
                value={fechaDocISO}
                onChange={(nuevaFecha) => setFechaDocISO(nuevaFecha)}
                permitirLimpiar={false}
              />
            </div>
          </div>

          {/* Tarjeta de Vínculo Clínico Cruzado con Registros Previos de la Especialista */}
          {registrosPreviosEspecialista.length > 0 && (
            <div className="p-3 rounded-2xl bg-sky-500/10 border border-sky-500/40 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-sky-700 dark:text-sky-300 flex items-center gap-1.5">
                  <Link2 size={14} className="shrink-0" />
                  <span>
                    Registros vinculados de {CatalogoService.normalizarTexto(medicoNombre)}
                  </span>
                </span>
                <span className="px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-700 dark:text-sky-300 text-[10px] font-black">
                  {registrosPreviosEspecialista.filter((r) => !vinculosDesmarcados[r.uid]).length}/
                  {registrosPreviosEspecialista.length}
                </span>
              </div>

              <p className="text-[10px] text-stone-600 dark:text-stone-300 leading-snug">
                Esta especialista ya tiene registros cargados en otros módulos. Márcalos para
                mantenerlos enlazados como referencia sin duplicarlos:
              </p>

              <div className="space-y-1.5 max-h-36 overflow-y-auto no-scrollbar">
                {registrosPreviosEspecialista.map((reg) => {
                  const vinculado = !vinculosDesmarcados[reg.uid];
                  return (
                    <button
                      key={reg.uid}
                      type="button"
                      onClick={() => toggleVinculo(reg.uid)}
                      className={`w-full text-left p-2 rounded-xl border transition flex items-center justify-between gap-2 ${
                        vinculado
                          ? 'bg-white dark:bg-stone-800/90 border-sky-500/60'
                          : 'bg-stone-100/70 dark:bg-stone-900/50 border-stone-200 dark:border-stone-800 opacity-60'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-700 dark:text-sky-300 text-[9px] font-black uppercase">
                            {reg.etiquetaModulo}
                          </span>
                          <span className="text-xs font-bold text-stone-800 dark:text-stone-100 truncate">
                            {reg.titulo}
                          </span>
                        </div>
                        <span className="text-[10px] text-stone-500 dark:text-stone-400 block truncate mt-0.5">
                          {reg.subtitulo}
                        </span>
                      </div>

                      <span
                        className={`px-2 py-0.5 rounded-lg text-[10px] font-extrabold shrink-0 inline-flex items-center gap-1 ${
                          vinculado
                            ? 'bg-sky-500 text-stone-950'
                            : 'bg-stone-200 dark:bg-stone-800 text-stone-500'
                        }`}
                      >
                        <UserCheck size={11} />
                        <span>{vinculado ? 'Vinculado' : 'Enlazar'}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* ORDEN DINÁMICO SEGÚN MÓDULO DE ORIGEN */}
          <div data-tour="verif-lista-items" className="space-y-3.5">
            {moduloEfectivo === 'examenes' ? (
              <>
                {/* 1° Prioridad en Exámenes: Órdenes de Exámenes */}
                {renderBloqueExamenes()}

                {/* 2° Bloque Secundario en Exámenes: Medicamentos detectados en la misma hoja */}
                {tratamientos.length > 0 && (
                  <div className="rounded-2xl border border-stone-300 dark:border-stone-700 bg-white/80 dark:bg-stone-800/60 overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setSecundarioExpandido((prev) => !prev)}
                      className="w-full p-3 flex items-center justify-between gap-2 text-left"
                    >
                      <div className="min-w-0">
                        <span className="text-xs font-extrabold text-stone-700 dark:text-stone-200 flex items-center gap-1.5">
                          <Pill size={14} className="text-amber-500 shrink-0" />
                          <span>
                            También hay {tratamientos.length} medicamento(s) en esta hoja
                          </span>
                        </span>
                        <span className="text-[10px] text-stone-500 dark:text-stone-400 block mt-0.5">
                          {incluirSecundarios
                            ? 'Se incluirán junto con los exámenes'
                            : 'Omitidos para no duplicar tratamientos ya cargados'}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span
                          onClick={(e) => {
                            e.stopPropagation();
                            setIncluirSecundarios((prev) => !prev);
                            if (!incluirSecundarios) setSecundarioExpandido(true);
                          }}
                          className={`px-2 py-1 rounded-lg text-[10px] font-extrabold ${
                            incluirSecundarios
                              ? 'bg-amber-500 text-stone-950'
                              : 'bg-stone-200 dark:bg-stone-700 text-stone-700 dark:text-stone-200'
                          }`}
                        >
                          {incluirSecundarios ? 'Incluidos' : 'Incluir'}
                        </span>
                        {secundarioExpandido ? (
                          <ChevronUp size={15} className="text-stone-400" />
                        ) : (
                          <ChevronDown size={15} className="text-stone-400" />
                        )}
                      </div>
                    </button>

                    {secundarioExpandido && (
                      <div className="p-3 pt-0 border-t border-stone-200 dark:border-stone-700/70">
                        {renderBloqueTratamientos()}
                      </div>
                    )}
                  </div>
                )}
              </>
            ) : moduloEfectivo === 'tratamientos' ? (
              <>
                {/* 1° Prioridad en Tratamientos: Medicamentos Detectados */}
                {renderBloqueTratamientos()}

                {/* 2° Bloque Secundario en Tratamientos: Exámenes detectados en la misma hoja */}
                {examenes.length > 0 && (
                  <div className="rounded-2xl border border-stone-300 dark:border-stone-700 bg-white/80 dark:bg-stone-800/60 overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setSecundarioExpandido((prev) => !prev)}
                      className="w-full p-3 flex items-center justify-between gap-2 text-left"
                    >
                      <div className="min-w-0">
                        <span className="text-xs font-extrabold text-stone-700 dark:text-stone-200 flex items-center gap-1.5">
                          <FileSpreadsheet size={14} className="text-emerald-500 shrink-0" />
                          <span>
                            También hay {examenes.length} orden(es) de exámenes en esta hoja
                          </span>
                        </span>
                        <span className="text-[10px] text-stone-500 dark:text-stone-400 block mt-0.5">
                          {incluirSecundarios
                            ? 'Se incluirán junto con los tratamientos'
                            : 'Omitidos para no duplicar órdenes ya cargadas'}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span
                          onClick={(e) => {
                            e.stopPropagation();
                            setIncluirSecundarios((prev) => !prev);
                            if (!incluirSecundarios) setSecundarioExpandido(true);
                          }}
                          className={`px-2 py-1 rounded-lg text-[10px] font-extrabold ${
                            incluirSecundarios
                              ? 'bg-emerald-500 text-stone-950'
                              : 'bg-stone-200 dark:bg-stone-700 text-stone-700 dark:text-stone-200'
                          }`}
                        >
                          {incluirSecundarios ? 'Incluidos' : 'Incluir'}
                        </span>
                        {secundarioExpandido ? (
                          <ChevronUp size={15} className="text-stone-400" />
                        ) : (
                          <ChevronDown size={15} className="text-stone-400" />
                        )}
                      </div>
                    </button>

                    {secundarioExpandido && (
                      <div className="p-3 pt-0 border-t border-stone-200 dark:border-stone-700/70">
                        {renderBloqueExamenes()}
                      </div>
                    )}
                  </div>
                )}
              </>
            ) : (
              <>
                {/* Modo Express / General: Muestra ambos bloques completos */}
                {renderBloqueTratamientos()}
                {renderBloqueExamenes()}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}