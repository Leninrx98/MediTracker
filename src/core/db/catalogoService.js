// Servicio centralizado de relaciones clínicas: Médico + Especialidad -> Tratamientos y Exámenes
import { StorageService } from './storage';
import { ConsultasStorageService } from './consultasStorage';
import { ExamenesStorageService } from './examenesStorage';

const normalizar = (str) => {
  if (!str) return '';
  return str
    .toLowerCase()
    .trim()
    .split(' ')
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
};

export const CatalogoService = {
  normalizarTexto: normalizar,

  // Devuelve perfiles únicos diferenciados por la dupla (Médico + Especialidad)
  // Ej: "Carlos G. — Cardiólogo" y "Carlos G. — Neumonólogo" coexisten sin pisarse
  getPerfilesMedicos: () => {
    const consultas = ConsultasStorageService.getConsultas ? ConsultasStorageService.getConsultas() : [];
    const tratamientos = StorageService.getTratamientos ? StorageService.getTratamientos() : [];
    const historial = StorageService.getHistorial ? StorageService.getHistorial() : [];
    const examenes = ExamenesStorageService.getExamenes ? ExamenesStorageService.getExamenes() : [];

    const mapa = new Map();

    const registrar = (medRaw, espRaw) => {
      const medico = normalizar(medRaw);
      const especialidad = normalizar(espRaw) || 'General';

      if (!medico || medico === 'General / Sin Médico' || medico === 'Sin Indicar' || medico === 'Control Propio') {
        return;
      }

      // Clave compuesta para diferenciar homónimos con distinta especialidad
      const key = `${medico.toLowerCase()}__${especialidad.toLowerCase()}`;
      if (!mapa.has(key)) {
        mapa.set(key, {
          key,
          medico,
          especialidad,
          etiqueta: `${medico} — ${especialidad}`
        });
      }
    };

    consultas.forEach((c) => registrar(c.medico, c.especialidad));
    [...tratamientos, ...historial].forEach((t) => registrar(t.medico, t.especialidad));
    examenes.forEach((e) => registrar(e.medico, e.especialidad));

    return Array.from(mapa.values()).sort((a, b) => a.medico.localeCompare(b.medico));
  },

  // Devuelve todas las especialidades únicas registradas
  getEspecialidades: () => {
    const perfiles = CatalogoService.getPerfilesMedicos();
    const set = new Set(perfiles.map((p) => p.especialidad).filter((e) => e && e !== 'General'));
    return Array.from(set).sort();
  },

  // Devuelve tratamientos activos enriquecidos con su etiqueta relacional completa
  getTratamientosEnriquecidos: () => {
    const tratamientos = StorageService.getTratamientos ? StorageService.getTratamientos() : [];
    return tratamientos.map((t) => {
      const medico = normalizar(t.medico) || 'General / Sin Médico';
      const especialidad = normalizar(t.especialidad) || 'General';
      const medBase = t.dosis ? `${t.medicamento} (${t.dosis})` : t.medicamento;
      const tieneMedico = medico !== 'General / Sin Médico';

      return {
        ...t,
        medicoNorm: medico,
        especialidadNorm: especialidad,
        etiquetaMedicamento: medBase,
        etiquetaCompleta: tieneMedico ? `${medBase} • ${medico} (${especialidad})` : medBase
      };
    });
  }
};