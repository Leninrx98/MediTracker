// Generador de Ficha Clínica Imprimible / PDF Offline por Perfil con Adherencia Real
import { StorageService } from '../db/storage';
import { ExamenesStorageService } from '../db/examenesStorage';
import { ConsultasStorageService } from '../db/consultasStorage';
import { CatalogoService } from '../db/catalogoService';
import { AdherenciaService } from '../db/adherenciaService';

const escaparHtml = (str) => {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
};

export const FichaClinicaService = {
  generarYImprimir: (usuario) => {
    const nombrePaciente = escaparHtml(usuario?.nombre || usuario?.username || 'Paciente');
    const fechaEmision = new Date().toLocaleString('es-VE', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

    const tratamientos = StorageService.getTratamientos ? StorageService.getTratamientos() : [];
    const examenes = ExamenesStorageService.getExamenes ? ExamenesStorageService.getExamenes() : [];
    const consultas = ConsultasStorageService.getConsultas ? ConsultasStorageService.getConsultas() : [];
    const bitacora = StorageService.getBitacora ? StorageService.getBitacora() : [];
    const perfilesMedicos = CatalogoService.getPerfilesMedicos ? CatalogoService.getPerfilesMedicos() : [];

    const filasTratamientos =
      tratamientos.length === 0
        ? '<tr><td colspan="5" class="vacio">Sin tratamientos activos registrados.</td></tr>'
        : tratamientos
            .map((t) => {
              const med = escaparHtml(t.medicamento);
              const dosis = escaparHtml(t.dosis || '—');
              const frec = escaparHtml(
                t.horasCalculadas?.length > 0
                  ? `${t.frecuencia || ''} (${t.horasCalculadas.join(', ')})`
                  : t.frecuencia || 'Según indicación'
              );
              const doc =
                t.medico && t.medico !== 'General / Sin Médico'
                  ? `${escaparHtml(t.medico)}${t.especialidad && t.especialidad !== 'General' ? ` (${escaparHtml(t.especialidad)})` : ''}`
                  : 'Sin especificar';

              const adh = AdherenciaService.calcularAdherenciaTratamiento(t, 7);
              const adhTexto = adh
                ? `<strong>${adh.porcentaje}%</strong> (${adh.cumplidas}/${adh.esperadas})`
                : 'Sin horario';

              return `<tr>
                <td><strong>${med}</strong></td>
                <td>${dosis}</td>
                <td>${frec}</td>
                <td>${adhTexto}</td>
                <td>${doc}</td>
              </tr>`;
            })
            .join('');

    const filasExamenes =
      examenes.length === 0
        ? '<tr><td colspan="4" class="vacio">Sin exámenes o estudios registrados.</td></tr>'
        : examenes
            .map((e) => {
              const esPropio = e.esControlPropio || e.medico === 'Control Propio' || e.medico === 'Sin Indicar';
              const origen = esPropio
                ? 'Control Preventivo / Propio'
                : `${escaparHtml(e.medico)}${e.especialidad && e.especialidad !== 'General' ? ` (${escaparHtml(e.especialidad)})` : ''}`;
              return `<tr>
                <td><strong>${escaparHtml(e.estudio)}</strong></td>
                <td>${origen}</td>
                <td>${escaparHtml(e.centro || '—')}</td>
                <td>${escaparHtml(e.fechaRegistro || '—')}</td>
              </tr>`;
            })
            .join('');

    const filasBitacora =
      bitacora.length === 0
        ? '<tr><td colspan="4" class="vacio">Sin observaciones en la bitácora.</td></tr>'
        : bitacora
            .slice(0, 15)
            .map((n) => {
              const fecha = n.fecha
                ? new Date(n.fecha).toLocaleDateString('es-VE', { day: '2-digit', month: '2-digit', year: 'numeric' })
                : '—';
              const contexto = [
                n.medicamento ? `Trat: ${escaparHtml(n.medicamento)}` : '',
                n.medico
                  ? `Méd: ${escaparHtml(n.medico)}${n.especialidad && n.especialidad !== 'General' ? ` (${escaparHtml(n.especialidad)})` : ''}`
                  : ''
              ]
                .filter(Boolean)
                .join(' • ');

              return `<tr>
                <td>${fecha}</td>
                <td><span class="tag">${escaparHtml(n.categoria)}</span></td>
                <td><strong>${escaparHtml(n.titulo)}:</strong> ${escaparHtml(n.descripcion)}</td>
                <td>${contexto || '—'}</td>
              </tr>`;
            })
            .join('');

    const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <title>Ficha Clínica - ${nombrePaciente}</title>
  <style>
    * {
      box-sizing: border-box;
      font-family: Arial, Helvetica, sans-serif;
      -webkit-font-smoothing: antialiased;
    }
    body { color: #1f2937; margin: 24px; font-size: 12px; line-height: 1.45; }
    header { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2px solid #2563eb; padding-bottom: 10px; margin-bottom: 18px; }
    h1 { margin: 0; font-size: 20px; color: #1e3a8a; }
    .sub { color: #6b7280; font-size: 11px; margin-top: 2px; }
    .meta { text-align: right; font-size: 11px; color: #374151; }
    .resumen-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 18px; }
    .kpi { border: 1px solid #e5e7eb; border-radius: 6px; padding: 8px 10px; background: #f9fafb; }
    .kpi span { display: block; font-size: 10px; color: #6b7280; text-transform: uppercase; font-weight: 700; }
    .kpi strong { font-size: 15px; color: #111827; }
    h2 { font-size: 13px; text-transform: uppercase; letter-spacing: 0.03em; color: #1e40af; border-bottom: 1px solid #dbeafe; padding-bottom: 4px; margin: 16px 0 8px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 12px; }
    th, td { border: 1px solid #e5e7eb; padding: 6px 8px; text-align: left; vertical-align: top; }
    th { background: #f3f4f6; font-size: 11px; font-weight: 700; color: #374151; }
    .vacio { text-align: center; color: #9ca3af; font-style: italic; padding: 10px; }
    .tag { display: inline-block; padding: 2px 6px; border-radius: 4px; background: #eff6ff; color: #1d4ed8; font-weight: 700; font-size: 10px; }
    footer { margin-top: 24px; padding-top: 8px; border-top: 1px solid #e5e7eb; font-size: 10px; color: #9ca3af; text-align: center; }
    @media print {
      body { margin: 12px; }
      @page { margin: 12mm; }
    }
  </style>
</head>
<body>
  <header>
    <div>
      <h1>MediTracker • Resumen Clínico</h1>
      <div class="sub">Paciente: <strong>${nombrePaciente}</strong></div>
    </div>
    <div class="meta">
      <div><strong>Fecha de emisión:</strong></div>
      <div>${escaparHtml(fechaEmision)}</div>
    </div>
  </header>

  <div class="resumen-grid">
    <div class="kpi"><span>Tratamientos Activos</span><strong>${tratamientos.length}</strong></div>
    <div class="kpi"><span>Médicos Tratantes</span><strong>${perfilesMedicos.length}</strong></div>
    <div class="kpi"><span>Exámenes / Estudios</span><strong>${examenes.length}</strong></div>
    <div class="kpi"><span>Consultas Registradas</span><strong>${consultas.length}</strong></div>
  </div>

  <h2>1. Tratamientos Activos, Horarios y Adherencia</h2>
  <table>
    <thead>
      <tr>
        <th style="width:24%">Medicamento / Terapia</th>
        <th style="width:15%">Dosis</th>
        <th style="width:25%">Frecuencia / Horarios</th>
        <th style="width:14%">Adherencia (7d)</th>
        <th style="width:22%">Médico Tratante</th>
      </tr>
    </thead>
    <tbody>${filasTratamientos}</tbody>
  </table>

  <h2>2. Exámenes y Estudios Paraclínicos</h2>
  <table>
    <thead>
      <tr>
        <th style="width:28%">Estudio</th>
        <th style="width:30%">Origen / Indicación Médica</th>
        <th style="width:28%">Centro / Laboratorio</th>
        <th style="width:14%">Fecha</th>
      </tr>
    </thead>
    <tbody>${filasExamenes}</tbody>
  </table>

  <h2>3. Bitácora de Síntomas y Evolución (Últimos registros)</h2>
  <table>
    <thead>
      <tr>
        <th style="width:12%">Fecha</th>
        <th style="width:18%">Categoría</th>
        <th style="width:44%">Detalle Clínico</th>
        <th style="width:26%">Contexto Vinculado</th>
      </tr>
    </thead>
    <tbody>${filasBitacora}</tbody>
  </table>

  <footer>
    Documento generado localmente desde MediTracker Offline • Uso informativo para consulta médica.
  </footer>
</body>
</html>`;

    const ventana = window.open('', '_blank', 'width=900,height=700');
    if (!ventana) {
      return { ok: false, error: 'El navegador bloqueó la ventana emergente. Permite pop-ups para imprimir o guardar PDF.' };
    }

    ventana.document.open();
    ventana.document.write(html);
    ventana.document.close();
    ventana.focus();
    setTimeout(() => {
      ventana.print();
    }, 250);

    return { ok: true };
  }
};