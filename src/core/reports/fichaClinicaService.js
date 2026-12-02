// Generador de Ficha Médica Imprimible / PDF para el Especialista
// Redactado en lenguaje clínico claro para consulta médica, con sanitización XSS y pie legal obligatorio.
import { StorageService } from '../db/storage';
import { AdherenciaService, obtenerProgresoVigencia } from '../db/adherenciaService';
import { ExamenesStorageService } from '../db/examenesStorage';
import { InventarioService } from '../inventory/inventarioService';
import { CurrencyService } from '../currency/currencyService';
import { sanitizeMultilineText, FIELD_LIMITS } from '../security/sanitizer';
import { FICHA_CLINICA_LEGAL_FOOTER } from '../legal/legalTexts';

const escaparHtml = (valor) => {
  const limpio = sanitizeMultilineText(valor, FIELD_LIMITS.textoLargo);
  return limpio
    .replace(/&/g, '&')
    .replace(/</g, '<')
    .replace(/>/g, '>')
    .replace(/"/g, '"')
   .replace(/'/g, ['&', '#39;'].join(''));
};

const formatearFechaCorta = (iso) => {
  if (!iso || !/^\d{4}-\d{2}-\d{2}/.test(iso)) return iso || '—';
  const [y, m, d] = iso.slice(0, 10).split('-');
  return `${d}/${m}/${y}`;
};

export const FichaClinicaService = {
  generarYImprimir: (user = null) => {
    try {
      const tratamientos = StorageService.getTratamientos();
      const historial = StorageService.getHistorial();
      const bitacora = StorageService.getBitacora();
      const examenes = ExamenesStorageService?.getExamenes
        ? ExamenesStorageService.getExamenes()
        : [];
      const tasas = CurrencyService.getTasas();

      if (
        tratamientos.length === 0 &&
        historial.length === 0 &&
        examenes.length === 0 &&
        bitacora.length === 0
      ) {
        return {
          ok: false,
          error: 'Aún no tienes tratamientos ni exámenes registrados para descargar tu Ficha Médica.'
        };
      }

      const nombrePaciente = escaparHtml(user?.nombre || user?.username || 'Paciente');
      const fechaEmision = new Date().toLocaleDateString('es-VE', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });

      // Calcular cumplimiento global y filas de tratamientos activos
      let sumaPorcentajes = 0;
      let conteoConMetricas = 0;
      const notasTomasRetrasadas = [];

      const filasTratamientosHtml = tratamientos
        .map((t) => {
          const vig = obtenerProgresoVigencia(t);
          const matriz = AdherenciaService.generarMatrizTratamiento(t);
          const runway = InventarioService.calcularRunwayMedicamento(t, tasas);
          const horas = AdherenciaService.resolverHorasTratamiento(t);

          const pct = matriz?.resumen?.sinMetricasEvaluables
            ? null
            : matriz?.resumen?.porcentajeCumplimiento;

          if (pct !== null && pct !== undefined) {
            sumaPorcentajes += pct;
            conteoConMetricas += 1;
          }

          (matriz?.etiquetasAmarillas || []).forEach((am) => {
            notasTomasRetrasadas.push({
              medicamento: t.medicamento,
              fecha: formatearFechaCorta(am.fechaISO),
              hora: am.hora,
              nota: am.notaContexto?.trim() || 'Toma aplicada fuera de la ventana puntual.'
            });
          });

          const estadoAdherencia =
            pct === null || pct === undefined
              ? 'En inicio'
              : `${pct}% (${matriz.resumen.verdes} puntuales / ${matriz.resumen.evaluadas} eval.)`;

          const textoInventario = runway.tieneControlStock
            ? runway.diasRestantes !== null
              ? `${runway.stockActual} ${runway.unidadStock} (~${runway.diasRestantes} d)`
              : `${runway.stockActual} ${runway.unidadStock}`
            : 'No registrado';

          return `
            <tr>
              <td>
                <strong>${escaparHtml(t.medicamento)}</strong>
                ${t.dosis ? `<div class="sub">${escaparHtml(t.dosis)}</div>` : ''}
              </td>
              <td>
                ${escaparHtml(
                  t.frecuencia ||
                    (t.intervaloHoras ? `Cada ${t.intervaloHoras} horas` : 'Según indicación')
                )}
                ${
                  horas.length > 0
                    ? `<div class="sub">Horarios: ${escaparHtml(horas.join(', '))}</div>`
                    : ''
                }
              </td>
              <td>
                ${escaparHtml(t.medico || 'General')}
                ${t.especialidad ? `<div class="sub">${escaparHtml(t.especialidad)}</div>` : ''}
              </td>
              <td>
                Inicio: ${escaparHtml(formatearFechaCorta(vig.inicioISO))}
                <div class="sub">${
                  vig.finISO
                    ? `Hasta: ${escaparHtml(formatearFechaCorta(vig.finISO))} (Día ${vig.diaActual}/${vig.diasTotales})`
                    : 'Uso continuo'
                }</div>
              </td>
              <td><strong>${escaparHtml(estadoAdherencia)}</strong></td>
              <td>${escaparHtml(textoInventario)}</td>
            </tr>
          `;
        })
        .join('');

      const adherenciaGlobal =
        conteoConMetricas > 0 ? `${Math.round(sumaPorcentajes / conteoConMetricas)}%` : 'En curso';

      // Ajustes de dosis / pauta registrados
      const cambiosDosis = bitacora.filter((n) => n.categoria === 'Cambio de Dosis');
      const observacionesGenerales = bitacora.filter((n) => n.categoria !== 'Cambio de Dosis');

      const seccionCambiosDosisHtml =
        cambiosDosis.length > 0
          ? `
            <h2>Ajustes de Dosis y Pauta</h2>
            <table>
              <thead>
                <tr>
                  <th style="width: 18%;">Fecha</th>
                  <th style="width: 28%;">Medicamento</th>
                  <th>Detalle del ajuste</th>
                </tr>
              </thead>
              <tbody>
                ${cambiosDosis
                  .slice(0, 15)
                  .map(
                    (c) => `
                    <tr>
                      <td>${escaparHtml(formatearFechaCorta(c.fecha))}</td>
                      <td><strong>${escaparHtml(c.medicamento || c.titulo || 'Tratamiento')}</strong></td>
                      <td>${escaparHtml(c.descripcion || c.texto || '')}</td>
                    </tr>
                  `
                  )
                  .join('')}
              </tbody>
            </table>
          `
          : '';

      const seccionContextoTomasHtml =
        notasTomasRetrasadas.length > 0
          ? `
            <h2>Tomas Fuera de Horario y Notas del Paciente</h2>
            <table>
              <thead>
                <tr>
                  <th style="width: 22%;">Fecha y Hora</th>
                  <th style="width: 26%;">Medicamento</th>
                  <th>Motivo / Contexto anotado</th>
                </tr>
              </thead>
              <tbody>
                ${notasTomasRetrasadas
                  .slice(0, 20)
                  .map(
                    (nt) => `
                    <tr>
                      <td>${escaparHtml(`${nt.fecha} • ${nt.hora}`)}</td>
                      <td><strong>${escaparHtml(nt.medicamento)}</strong></td>
                      <td>${escaparHtml(nt.nota)}</td>
                    </tr>
                  `
                  )
                  .join('')}
              </tbody>
            </table>
          `
          : '';

      const seccionExamenesHtml =
        examenes.length > 0
          ? `
            <h2>Exámenes y Estudios Médicos</h2>
            <table>
              <thead>
                <tr>
                  <th style="width: 16%;">Fecha</th>
                  <th style="width: 34%;">Estudio / Examen</th>
                  <th style="width: 26%;">Especialista</th>
                  <th style="width: 24%;">Centro / Informe</th>
                </tr>
              </thead>
              <tbody>
                ${examenes
                  .slice(0, 20)
                  .map(
                    (ex) => `
                    <tr>
                      <td>${escaparHtml(formatearFechaCorta(ex.fecha))}</td>
                      <td><strong>${escaparHtml(ex.estudio || 'Estudio')}</strong></td>
                      <td>${escaparHtml(ex.medico || 'General')}</td>
                      <td>
                        ${escaparHtml(ex.centro || '—')}
                        ${ex.documentoRef ? '<div class="sub">Con informe adjunto</div>' : ''}
                      </td>
                    </tr>
                  `
                  )
                  .join('')}
              </tbody>
            </table>
          `
          : '';

      const seccionNotasHistorialHtml =
        observacionesGenerales.length > 0 || historial.length > 0
          ? `
            <h2>Observaciones Clínicas y Antecedentes Recientes</h2>
            <ul class="lista-clinica">
              ${observacionesGenerales
                .slice(0, 12)
                .map(
                  (obs) => `
                  <li>
                    <strong>[${escaparHtml(formatearFechaCorta(obs.fecha))}] ${escaparHtml(
                      obs.medicamento || obs.titulo || 'Nota'
                    )}:</strong>
                    ${escaparHtml(obs.descripcion || obs.texto || '')}
                  </li>
                `
                )
                .join('')}
              ${historial
                .slice(0, 10)
                .map(
                  (h) => `
                  <li>
                    <strong>[Finalizado ${escaparHtml(h.fechaCierre || '')}] ${escaparHtml(
                      h.medicamento
                    )} ${escaparHtml(h.dosis || '')}:</strong>
                    ${escaparHtml(h.estatus || 'Completado')} • Dr(a). ${escaparHtml(
                      h.medico || 'General'
                    )}
                  </li>
                `
                )
                .join('')}
            </ul>
          `
          : '';

      const htmlDocumento = `
        <!DOCTYPE html>
        <html lang="es">
        <head>
          <meta charset="UTF-8" />
          <title>Ficha Médica - ${nombrePaciente}</title>
          <style>
            @page { margin: 14mm; size: A4; }
            * { box-sizing: border-box; }
            body {
              font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
              color: #1c1917;
              margin: 0;
              padding: 0;
              font-size: 11px;
              line-height: 1.45;
            }
            .cabecera {
              border-bottom: 2px solid #d97706;
              padding-bottom: 10px;
              margin-bottom: 14px;
              display: flex;
              justify-content: space-between;
              align-items: flex-end;
            }
            .cabecera h1 {
              margin: 0;
              font-size: 18px;
              color: #1c1917;
            }
            .cabecera .subtitulo {
              font-size: 11px;
              color: #57534e;
              margin-top: 2px;
            }
            .resumen-grid {
              display: flex;
              gap: 10px;
              margin-bottom: 16px;
            }
            .kpi {
              flex: 1;
              border: 1px solid #d6d3d1;
              border-radius: 8px;
              padding: 8px 10px;
              background: #fafaf9;
            }
            .kpi .etiqueta {
              font-size: 9px;
              text-transform: uppercase;
              color: #78716c;
              font-weight: 700;
            }
            .kpi .valor {
              font-size: 14px;
              font-weight: 800;
              color: #1c1917;
              margin-top: 2px;
            }
            h2 {
              font-size: 13px;
              color: #92400e;
              border-bottom: 1px solid #e7e5e4;
              padding-bottom: 4px;
              margin: 16px 0 8px 0;
              text-transform: uppercase;
              letter-spacing: 0.4px;
            }
            table {
              width: 100%;
              border-collapse: collapse;
              margin-bottom: 10px;
            }
            th, td {
              border: 1px solid #d6d3d1;
              padding: 6px 7px;
              text-align: left;
              vertical-align: top;
            }
            th {
              background: #f5f5f4;
              font-weight: 700;
              font-size: 10px;
              color: #44403c;
            }
            tr { page-break-inside: avoid; }
            .sub {
              font-size: 9.5px;
              color: #57534e;
              margin-top: 2px;
            }
            .lista-clinica {
              margin: 0;
              padding-left: 16px;
            }
            .lista-clinica li {
              margin-bottom: 4px;
            }
            .pie {
              margin-top: 20px;
              padding: 9px 12px;
              border-top: 1px solid #d6d3d1;
              background: #fafaf9;
              border-radius: 6px;
              font-size: 9.5px;
              color: #57534e;
              text-align: center;
              page-break-inside: avoid;
            }
          </style>
        </head>
        <body>
          <div class="cabecera">
            <div>
              <h1>Ficha Médica del Paciente</h1>
              <div class="subtitulo">Paciente: <strong>${nombrePaciente}</strong></div>
            </div>
            <div style="text-align: right; font-size: 10px; color: #57534e;">
              Fecha de emisión: <strong>${escaparHtml(fechaEmision)}</strong><br/>
              Resumen clínico personal • MediTracker
            </div>
          </div>

          <div class="resumen-grid">
            <div class="kpi">
              <div class="etiqueta">Tratamientos Activos</div>
              <div class="valor">${tratamientos.length}</div>
            </div>
            <div class="kpi">
              <div class="etiqueta">Cumplimiento Promedio</div>
              <div class="valor">${escaparHtml(adherenciaGlobal)}</div>
            </div>
            <div class="kpi">
              <div class="etiqueta">Exámenes Registrados</div>
              <div class="valor">${examenes.length}</div>
            </div>
          </div>

          <h2>Tratamientos Activos y Cumplimiento</h2>
          ${
            tratamientos.length === 0
              ? '<p>Sin tratamientos activos registrados actualmente.</p>'
              : `
                <table>
                  <thead>
                    <tr>
                      <th style="width: 20%;">Medicamento</th>
                      <th style="width: 22%;">Pauta y Horarios</th>
                      <th style="width: 18%;">Especialista</th>
                      <th style="width: 16%;">Vigencia</th>
                      <th style="width: 13%;">Cumplimiento</th>
                      <th style="width: 11%;">Inventario</th>
                    </tr>
                  </thead>
                  <tbody>${filasTratamientosHtml}</tbody>
                </table>
              `
          }

          ${seccionCambiosDosisHtml}
          ${seccionContextoTomasHtml}
          ${seccionExamenesHtml}
          ${seccionNotasHistorialHtml}

          <div class="pie">
            ${escaparHtml(FICHA_CLINICA_LEGAL_FOOTER)}
          </div>
        </body>
        </html>
      `;

      // Uso de iframe oculto para compatibilidad con impresión/PDF tanto en navegador como en Android WebView
      const iframePrevio = document.getElementById('meditracker-print-frame');
      if (iframePrevio) iframePrevio.remove();

      const iframe = document.createElement('iframe');
      iframe.id = 'meditracker-print-frame';
      iframe.style.position = 'fixed';
      iframe.style.right = '0';
      iframe.style.bottom = '0';
      iframe.style.width = '0';
      iframe.style.height = '0';
      iframe.style.border = '0';
      document.body.appendChild(iframe);

      const doc = iframe.contentWindow?.document;
      if (!doc) {
        return { ok: false, error: 'No se pudo preparar la vista de impresión de la Ficha Médica.' };
      }

      doc.open();
      doc.write(htmlDocumento);
      doc.close();

      setTimeout(() => {
        try {
          iframe.contentWindow.focus();
          iframe.contentWindow.print();
        } catch {
          window.print();
        }
      }, 250);

      return { ok: true };
    } catch (error) {
      console.error('Error generando Ficha Médica:', error);
      return {
        ok: false,
        error: 'Ocurrió un problema al preparar la Ficha Médica. Intenta nuevamente.'
      };
    }
  }
};