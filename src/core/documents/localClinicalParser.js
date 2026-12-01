// Analizador Clínico Determinista y Conservador (100% Local / Sin IA en la Nube)
// Diseñado exclusivamente para documentos digitales (PDF/correos) e impresos legibles.

const MESES_ES = {
  enero: '01',
  febrero: '02',
  marzo: '03',
  abril: '04',
  mayo: '05',
  junio: '06',
  julio: '07',
  agosto: '08',
  septiembre: '09',
  setiembre: '09',
  octubre: '10',
  noviembre: '11',
  diciembre: '12'
};

const ESPECIALIDADES_CONOCIDAS = [
  'Medicina Interna',
  'Cardiología',
  'Pediatría',
  'Ginecología y Obstetricia',
  'Ginecología',
  'Obstetricia',
  'Oftalmología',
  'Traumatología',
  'Ortopedia',
  'Fisiatría',
  'Dermatología',
  'Gastroenterología',
  'Endocrinología',
  'Neurología',
  'Neumonología',
  'Urología',
  'Otorrinolaringología',
  'Nefrología',
  'Hematología',
  'Oncología',
  'Reumatología',
  'Psiquiatría',
  'Psicología',
  'Odontología',
  'Nutrición',
  'Medicina General'
];

const REGEX_DOSIS =
  /\b(\d+(?:[.,]\d+)?\s*(?:mg|g|gr|mcg|µg|ml|cc|ui|%|gotas?|tabletas?|tabs?|cápsulas?|caps?|comprimidos?|comp|ampollas?|amp|sobres?|puffs?|aplicaciones?|cucharadas?|cdas?))\b/i;

const REGEX_INTERVALO =
  /\b(?:cada|c\/)\s*(\d+(?:[.,]\d+)?)\s*(horas?|hrs?|h|minutos?|mins?|min)\b/i;

const REGEX_FRECUENCIA_TEXTO =
  /\b(?:cada\s+\d+(?:[.,]\d+)?\s*(?:horas?|hrs?|h|minutos?|mins?)|c\/\s*\d+\s*h(?:rs)?|\d+\s*(?:veces|vez|tabletas?|tabs?|cápsulas?|caps?|comprimidos?|gotas?|cucharadas?|sobres?)\s+al\s+d[ií]a|una\s+vez\s+al\s+d[ií]a|dos\s+veces\s+al\s+d[ií]a|tres\s+veces\s+al\s+d[ií]a|en\s+ayunas|antes\s+de\s+(?:dormir|acostarse|desayunar|almorzar|cenar)|con\s+(?:las\s+)?comidas|mañana\s+y\s+noche|diario|interdiario)\b/i;

const REGEX_DURACION =
  /\b(?:por|durante|x)\s*(\d+)\s*(d[ií]as?|semanas?|mes(?:es)?)\b/i;

const PALABRAS_CLAVE_EXAMEN =
  /\b(?:hematolog[ií]a|perfil\s*(?:20|lip[ií]dico|tiroideo|hep[aá]tico|renal|preoperatorio)|glucemia|glicemia|hemoglobina\s*glicosilada|hba1c|urea|creatinina|[aá]cido\s*[uú]rico|colesterol|triglic[eé]ridos|transaminasas|tgo|tgp|bilirrubina|tsh|t3|t4|examen\s+de\s+(?:orina|heces)|uroan[aá]lisis|urocultivo|coprocultivo|rayos\s*x|rx\b|radiograf[ií]a|ecograf[ií]a|ecosonograma|eco\s+(?:abdominal|renal|p[eé]lvico|mamario|tiroideo|doppler)|tomograf[ií]a|tac\b|resonancia|rmn\b|electrocardiograma|ekg\b|ecg\b|holter|mapa\b|ecocardiograma|endoscopia|colonoscopia|densitometr[ií]a|audiometr[ií]a|espirometr[ií]a|prueba\s+de\s+esfuerzo|biopsia|citolog[ií]a)\b/i;

const LINEAS_IGNORAR_MEDICAMENTO =
  /^(?:paciente|nombre|c[eé]dula|c\.?i\.?|edad|fecha|diagn[oó]stico|dx|motivo|antecedentes|examen\s+f[ií]sico|plan|indicaciones\s+generales|r[eé]cipe|rp\/?|firma|sello|tel[eé]fono|direcci[oó]n|rif|correo|email|corporaci[oó]n|cl[ií]nica|centro\s+m[eé]dico|hospital|consultorio)\b/i;

function extraerFechaISO(texto) {
  // 1. Formato YYYY-MM-DD
  const matchIso = texto.match(/\b(20\d{2})[-/](0[1-9]|1[0-2])[-/](0[1-9]|[12]\d|3[01])\b/);
  if (matchIso) {
    return `${matchIso[1]}-${matchIso[2]}-${matchIso[3]}`;
  }

  // 2. Formato DD/MM/YYYY o DD-MM-YYYY
  const matchLatam = texto.match(/\b(0?[1-9]|[12]\d|3[01])[-/](0?[1-9]|1[0-2])[-/](20\d{2})\b/);
  if (matchLatam) {
    const d = matchLatam[1].padStart(2, '0');
    const m = matchLatam[2].padStart(2, '0');
    return `${matchLatam[3]}-${m}-${d}`;
  }

  // 3. Formato textual: "30 de noviembre de 2026"
  const matchTexto = texto.match(
    /\b(0?[1-9]|[12]\d|3[01])\s+de\s+(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre)\s+(?:de|del)\s+(20\d{2})\b/i
  );
  if (matchTexto) {
    const d = matchTexto[1].padStart(2, '0');
    const m = MESES_ES[matchTexto[2].toLowerCase()];
    if (m) return `${matchTexto[3]}-${m}-${d}`;
  }

  return null;
}

function extraerMedicoYEspecialidad(lineas, textoCompleto) {
  let nombreMedico = null;
  let especialidad = null;

  for (const linea of lineas) {
    if (!nombreMedico) {
      const matchDr = linea.match(/\b(Dra?\.?\s+[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+(?:\s+[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+){1,3})/);
      if (matchDr) {
        nombreMedico = matchDr[1].replace(/\s+/g, ' ').trim();
      } else {
        const matchEtiqueta = linea.match(
          /^(?:m[eé]dico(?:\s+tratante)?|especialista|doctor(?:a)?)\s*:\s*(.+)$/i
        );
        if (matchEtiqueta && matchEtiqueta[1].trim().length >= 4) {
          nombreMedico = matchEtiqueta[1].trim().slice(0, 55);
        }
      }
    }

    if (!especialidad) {
      const matchEspEtiqueta = linea.match(/^especialidad\s*:\s*(.+)$/i);
      if (matchEspEtiqueta && matchEspEtiqueta[1].trim().length >= 4) {
        especialidad = matchEspEtiqueta[1].trim().slice(0, 45);
      }
    }
  }

  if (!especialidad) {
    for (const esp of ESPECIALIDADES_CONOCIDAS) {
      const rx = new RegExp(`\\b${esp.replace(/\s+/g, '\\s+')}\\b`, 'i');
      if (rx.test(textoCompleto)) {
        especialidad = esp;
        break;
      }
    }
  }

  return {
    nombre: nombreMedico,
    especialidad,
    legible: Boolean(nombreMedico)
  };
}

function parsearDuracionDias(texto) {
  const m = texto.match(REGEX_DURACION);
  if (!m) return null;
  const cantidad = parseInt(m[1], 10);
  if (Number.isNaN(cantidad) || cantidad <= 0) return null;
  const unidad = m[2].toLowerCase();
  if (unidad.startsWith('semana')) return cantidad * 7;
  if (unidad.startsWith('mes')) return cantidad * 30;
  return cantidad;
}

function parsearIntervaloHoras(texto) {
  const m = texto.match(REGEX_INTERVALO);
  if (m) {
    const val = parseFloat(m[1].replace(',', '.'));
    const unit = m[2].toLowerCase();
    if (!Number.isNaN(val) && val > 0) {
      if (unit.startsWith('min')) {
        return Number((val / 60).toFixed(2));
      }
      return val <= 24 ? val : null;
    }
  }
  if (
    /\b(?:una\s+vez\s+al\s+d[ií]a|1\s+vez\s+al\s+d[ií]a|1\s+(?:tableta|tab|cápsula|caps|comprimido|gota|cucharada|sobre)\s+al\s+d[ií]a|diario|en\s+ayunas|antes\s+de\s+(?:dormir|acostarse))\b/i.test(
      texto
    )
  ) {
    return 24;
  }
  if (/\b(?:dos\s+veces\s+al\s+d[ií]a|2\s+veces\s+al\s+d[ií]a|mañana\s+y\s+noche)\b/i.test(texto))
    return 12;
  if (/\b(?:tres\s+veces\s+al\s+d[ií]a|3\s+veces\s+al\s+d[ií]a)\b/i.test(texto)) return 8;
  return null;
}

function extraerHoraInicio24h(texto) {
  const matchExplicita = texto.match(
    /\b(?:a\s+las\s+)?(\d{1,2})(?::(\d{2}))?\s*(am|pm|a\.m\.|p\.m\.|de\s+la\s+mañana|de\s+la\s+tarde|de\s+la\s+noche)\b/i
  );
  if (matchExplicita) {
    let h = parseInt(matchExplicita[1], 10);
    const m = matchExplicita[2] ? parseInt(matchExplicita[2], 10) : 0;
    const sufijo = matchExplicita[3].toLowerCase();
    if (!Number.isNaN(h) && h >= 0 && h <= 23 && m <= 59) {
      if (sufijo.includes('p') || sufijo.includes('tarde') || sufijo.includes('noche')) {
        if (h < 12) h += 12;
      } else if (sufijo.includes('a') || sufijo.includes('mañana')) {
        if (h === 12) h = 0;
      }
      return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    }
  }

  const match24h = texto.match(/\b(?:a\s+las\s+)([01]?\d|2[0-3]):([0-5]\d)\b/i);
  if (match24h) {
    return `${match24h[1].padStart(2, '0')}:${match24h[2]}`;
  }

  if (/\ben\s+ayunas\b/i.test(texto)) return '07:00';
  if (/\bantes\s+de\s+(?:dormir|acostarse)\b/i.test(texto)) return '21:00';

  return null;
}

export function parsearTextoClinicoLocal(textoCrudo) {
  const limpio = (textoCrudo || '').replace(/\r/g, '\n');
  const lineas = limpio
    .split('\n')
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter((l) => l.length >= 3);

  const medico = extraerMedicoYEspecialidad(lineas, limpio);
  const fechaISO = extraerFechaISO(limpio);

  const tratamientos = [];
  const examenes = [];
  const vistosTrat = new Set();
  const vistosExam = new Set();

  let seccionActual = 'general'; // 'general' | 'tratamientos' | 'examenes'

  for (let i = 0; i < lineas.length; i++) {
    const linea = lineas[i];
    const siguienteLinea = lineas[i + 1] || '';

    // Detectar encabezados de sección en el documento
    if (/^(?:r[eé]cipe|rp\/?|tratamiento|medicamentos|indicaciones\s+m[eé]dicas)\b/i.test(linea)) {
      seccionActual = 'tratamientos';
      if (linea.length < 28) continue;
    } else if (
      /^(?:orden\s+de\s+ex[aá]menes|ex[aá]menes\s+solicitados|estudios\s+solicitados|laboratorio|paracl[ií]nicos)\b/i.test(
        linea
      )
    ) {
      seccionActual = 'examenes';
      if (linea.length < 32) continue;
    }

    // 1. Evaluar si la línea corresponde a un Examen / Estudio de Laboratorio
    const esExamenPorClave = PALABRAS_CLAVE_EXAMEN.test(linea);
    const esExamenPorSeccion =
      seccionActual === 'examenes' &&
      !LINEAS_IGNORAR_MEDICAMENTO.test(linea) &&
      !REGEX_DOSIS.test(linea) &&
      linea.length <= 90;

    if (esExamenPorClave || esExamenPorSeccion) {
      const sinVinetas = linea.replace(/^(?:\d+[.)]\s*|[-•*]\s*)/, '').trim();
      const partesParen = sinVinetas.match(/^([^(]+)\(([^)]+)\)/);
      const nombreEstudio = (partesParen ? partesParen[1] : sinVinetas).trim();
      const indicacionesEx = partesParen ? partesParen[2].trim() : null;

      const keyEx = nombreEstudio.toLowerCase();
      if (nombreEstudio.length >= 4 && !vistosExam.has(keyEx)) {
        vistosExam.add(keyEx);
        examenes.push({
          nombre_estudio: nombreEstudio,
          indicaciones: indicacionesEx,
          centro_sugerido: null,
          legible: true,
          motivo_duda: null
        });
      }
      continue;
    }

    // 2. Evaluar si la línea corresponde a un Medicamento / Tratamiento
    if (LINEAS_IGNORAR_MEDICAMENTO.test(linea)) continue;

    const bloqueCombinado =
      REGEX_INTERVALO.test(siguienteLinea) ||
      REGEX_FRECUENCIA_TEXTO.test(siguienteLinea) ||
      REGEX_DURACION.test(siguienteLinea)
        ? `${linea} ${siguienteLinea}`
        : linea;

    const matchDosis = linea.match(REGEX_DOSIS);
    const tienePautaHoraria =
      REGEX_INTERVALO.test(bloqueCombinado) || REGEX_FRECUENCIA_TEXTO.test(bloqueCombinado);

    const esItemNumeradoEnRecipe =
      seccionActual === 'tratamientos' && /^(?:\d+[.)]\s+|[-•*]\s+)/.test(linea);

    if (matchDosis || (tienePautaHoraria && linea.length <= 110) || esItemNumeradoEnRecipe) {
      let sinVinetas = linea.replace(/^(?:\d+[.)]\s*|[-•*]\s*)/, '').trim();
      let dosisDetectada = matchDosis ? matchDosis[1].trim() : null;

      let nombreMed = sinVinetas;
      if (matchDosis && typeof matchDosis.index === 'number') {
        const antesDosis = sinVinetas.slice(0, matchDosis.index).replace(/[-–:,]+$/, '').trim();
        if (antesDosis.length >= 3) {
          nombreMed = antesDosis;
        }
      } else {
        const cortePauta = sinVinetas.search(REGEX_FRECUENCIA_TEXTO);
        if (cortePauta > 2) {
          nombreMed = sinVinetas.slice(0, cortePauta).replace(/[-–:,]+$/, '').trim();
        }
      }

      // Evitar falsos positivos de encabezados largos o párrafos narrativos de diagnóstico
      if (nombreMed.length < 3 || nombreMed.length > 65 || nombreMed.split(' ').length > 7) {
        continue;
      }

      const matchFrec = bloqueCombinado.match(REGEX_FRECUENCIA_TEXTO);
      const intervaloHoras = parsearIntervaloHoras(bloqueCombinado);
      const duracionDias = parsearDuracionDias(bloqueCombinado);
      const horaExplicita = extraerHoraInicio24h(bloqueCombinado);
      // Garantiza hora explícita por defecto (08:00) si la pauta es diaria o periódica sin hora escrita
      const horaInicio = horaExplicita || (intervaloHoras ? '08:00' : null);

      const frecuenciaTexto = matchFrec
        ? matchFrec[0].trim()
        : intervaloHoras === 24
          ? '1 vez al día'
          : intervaloHoras
            ? `Cada ${intervaloHoras} horas`
            : null;

      const keyMed = `${nombreMed.toLowerCase()}_${(dosisDetectada || '').toLowerCase()}`;
      if (!vistosTrat.has(keyMed)) {
        vistosTrat.add(keyMed);
        tratamientos.push({
          medicamento: nombreMed,
          dosis: dosisDetectada,
          frecuencia: frecuenciaTexto,
          intervalo_horas: intervaloHoras,
          hora_inicio: horaInicio,
          hora_sugerida_defecto: Boolean(!horaExplicita && horaInicio),
          duracion_dias: duracionDias,
          indicaciones: null,
          legible: Boolean(nombreMed && (dosisDetectada || frecuenciaTexto)),
          motivo_duda:
            !dosisDetectada && !frecuenciaTexto
              ? 'Verifica la dosis y frecuencia en el documento original'
              : null
        });
      }
    }
  }

  let tipoDocumento = 'mixto';
  if (tratamientos.length > 0 && examenes.length === 0) tipoDocumento = 'recipe';
  else if (examenes.length > 0 && tratamientos.length === 0) tipoDocumento = 'orden_examenes';

  return {
    tipo_documento: tipoDocumento,
    medico,
    fecha_documento: {
      valor_iso: fechaISO,
      legible: Boolean(fechaISO)
    },
    tratamientos_detectados: tratamientos,
    examenes_detectados: examenes,
    texto_crudo: limpio.trim()
  };
}