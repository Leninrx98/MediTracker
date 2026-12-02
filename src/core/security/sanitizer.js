// Capa centralizada de sanitización XSS, validación de esquemas y seguridad de respaldos para MediTracker

const DANGEROUS_OBJECT_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

// Caracteres de control invisibles (preservando salto de línea \n y tabulación \t en textos largos)
const CONTROL_CHARS_SINGLE_LINE =
  /[\u0000-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g;
const CONTROL_CHARS_MULTILINE =
  /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g;

// Etiquetas ejecutables o incrustables cuyo contenido completo debe descartarse
const EXECUTABLE_BLOCKS_REGEX =
  /<\s*(script|style|iframe|object|embed|svg|math|form|base|meta|link)\b[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi;

// Cualquier etiqueta HTML residual de apertura o cierre
const HTML_TAGS_REGEX = /<\/?[a-zA-Z][^>]*>/g;

// Atributos de eventos inline o esquemas URI peligrosos
const DANGEROUS_PATTERNS_REGEX =
  /(\bon[a-z]+\s*=|javascript\s*:|vbscript\s*:|data\s*:\s*text\/html)/gi;

export const FIELD_LIMITS = {
  nombre: 80,
  medicamento: 120,
  dosis: 80,
  frecuencia: 160,
  medico: 100,
  especialidad: 80,
  estudio: 160,
  centro: 140,
  direccion: 200,
  titulo: 140,
  nota: 1000,
  textoCorto: 120,
  textoLargo: 1500
};

export const MAX_BACKUP_JSON_BYTES = 10 * 1024 * 1024; // 10 MB para JSON clínico
export const MAX_BINARY_DOC_BYTES = 25 * 1024 * 1024; // 25 MB por documento PDF/imagen
export const MAX_BACKUP_DOCS_COUNT = 200;

const esObjetoPlano = (valor) => {
  if (!valor || typeof valor !== 'object' || Array.isArray(valor)) return false;
  const proto = Object.getPrototypeOf(valor);
  return proto === Object.prototype || proto === null;
};

/**
 * Sanitiza una cadena de texto de una sola línea eliminando HTML, scripts,
 * caracteres de control y aplicando un límite máximo de longitud.
 */
export const sanitizeText = (valor, maxLength = FIELD_LIMITS.textoCorto) => {
  if (valor === null || valor === undefined) return '';
  const limpio = String(valor)
    .replace(EXECUTABLE_BLOCKS_REGEX, '')
    .replace(HTML_TAGS_REGEX, '')
    .replace(DANGEROUS_PATTERNS_REGEX, '')
    .replace(/[<>]/g, '')
    .replace(CONTROL_CHARS_SINGLE_LINE, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();

  return maxLength > 0 && limpio.length > maxLength ? limpio.slice(0, maxLength).trim() : limpio;
};

/**
 * Sanitiza textos multilínea (notas clínicas, descripciones, contexto de tomas)
 * conservando saltos de línea legibles pero neutralizando cualquier HTML o script.
 */
export const sanitizeMultilineText = (valor, maxLength = FIELD_LIMITS.nota) => {
  if (valor === null || valor === undefined) return '';
  const limpio = String(valor)
    .replace(/\r\n?/g, '\n')
    .replace(EXECUTABLE_BLOCKS_REGEX, '')
    .replace(HTML_TAGS_REGEX, '')
    .replace(DANGEROUS_PATTERNS_REGEX, '')
    .replace(/[<>]/g, '')
    .replace(CONTROL_CHARS_MULTILINE, '')
    .trim();

  return maxLength > 0 && limpio.length > maxLength ? limpio.slice(0, maxLength).trim() : limpio;
};

/**
 * Recorre recursivamente objetos y arreglos eliminando claves peligrosas
 * de Prototype Pollution y sanitizando cadenas de texto.
 */
export const sanitizeObjectDeep = (valor, { maxDepth = 8, currentDepth = 0 } = {}) => {
  if (currentDepth > maxDepth) return null;

  if (typeof valor === 'string') {
    return sanitizeMultilineText(valor, FIELD_LIMITS.textoLargo);
  }

  if (typeof valor === 'number') {
    return Number.isFinite(valor) ? valor : null;
  }

  if (typeof valor === 'boolean' || valor === null || valor === undefined) {
    return valor ?? null;
  }

  if (Array.isArray(valor)) {
    return valor
      .slice(0, 2000)
      .map((item) => sanitizeObjectDeep(item, { maxDepth, currentDepth: currentDepth + 1 }));
  }

  if (esObjetoPlano(valor)) {
    const limpio = {};
    for (const [clave, val] of Object.entries(valor)) {
      if (DANGEROUS_OBJECT_KEYS.has(clave)) continue;
      const claveSegura = sanitizeText(clave, 80);
      if (!claveSegura || DANGEROUS_OBJECT_KEYS.has(claveSegura)) continue;
      limpio[claveSegura] = sanitizeObjectDeep(val, {
        maxDepth,
        currentDepth: currentDepth + 1
      });
    }
    return limpio;
  }

  return null;
};

/**
 * Sanitiza específicamente un objeto de tratamiento médico antes de persistirlo.
 */
export const sanitizeTratamiento = (tratamiento) => {
  if (!tratamiento || typeof tratamiento !== 'object') return {};
  const base = sanitizeObjectDeep(tratamiento);

  return {
    ...base,
    medicamento: sanitizeText(tratamiento.medicamento, FIELD_LIMITS.medicamento),
    dosis: sanitizeText(tratamiento.dosis, FIELD_LIMITS.dosis),
    frecuencia: sanitizeText(tratamiento.frecuencia, FIELD_LIMITS.frecuencia),
    medico: sanitizeText(tratamiento.medico, FIELD_LIMITS.medico),
    especialidad: sanitizeText(tratamiento.especialidad, FIELD_LIMITS.especialidad),
    unidadStock: tratamiento.unidadStock
      ? sanitizeText(tratamiento.unidadStock, 30)
      : tratamiento.unidadStock,
    estatus: tratamiento.estatus ? sanitizeText(tratamiento.estatus, 60) : tratamiento.estatus
  };
};

/**
 * Sanitiza una entrada de bitácora clínica antes de guardarla.
 */
export const sanitizeNotaBitacora = (nota) => {
  if (!nota || typeof nota !== 'object') return {};
  const base = sanitizeObjectDeep(nota);

  return {
    ...base,
    categoria: nota.categoria ? sanitizeText(nota.categoria, 60) : 'General',
    medicamento: nota.medicamento ? sanitizeText(nota.medicamento, FIELD_LIMITS.medicamento) : '',
    medico: nota.medico ? sanitizeText(nota.medico, FIELD_LIMITS.medico) : '',
    especialidad: nota.especialidad
      ? sanitizeText(nota.especialidad, FIELD_LIMITS.especialidad)
      : '',
    titulo: nota.titulo ? sanitizeText(nota.titulo, FIELD_LIMITS.titulo) : '',
    descripcion: nota.descripcion
      ? sanitizeMultilineText(nota.descripcion, FIELD_LIMITS.nota)
      : '',
    texto: nota.texto ? sanitizeMultilineText(nota.texto, FIELD_LIMITS.nota) : ''
  };
};

/**
 * Sanitiza un examen o estudio médico antes de guardarlo.
 */
export const sanitizeExamen = (examen) => {
  if (!examen || typeof examen !== 'object') return {};
  const base = sanitizeObjectDeep(examen);

  return {
    ...base,
    estudio: sanitizeText(examen.estudio, FIELD_LIMITS.estudio),
    medico: sanitizeText(examen.medico, FIELD_LIMITS.medico),
    especialidad: sanitizeText(examen.especialidad, FIELD_LIMITS.especialidad),
    centro: sanitizeText(examen.centro, FIELD_LIMITS.centro),
    direccion: sanitizeText(examen.direccion, FIELD_LIMITS.direccion),
    notas: examen.notas ? sanitizeMultilineText(examen.notas, FIELD_LIMITS.nota) : ''
  };
};

/**
 * Detecta recursivamente si un objeto contiene claves de Prototype Pollution.
 */
export const hasPrototypePollutionKeys = (obj, visited = new WeakSet()) => {
  if (!obj || typeof obj !== 'object') return false;
  if (visited.has(obj)) return false;
  visited.add(obj);

  if (Array.isArray(obj)) {
    return obj.some((item) => hasPrototypePollutionKeys(item, visited));
  }

  for (const key of Object.keys(obj)) {
    if (DANGEROUS_OBJECT_KEYS.has(key)) return true;
    if (hasPrototypePollutionKeys(obj[key], visited)) return true;
  }

  return false;
};

/**
 * Parsea JSON de forma segura bloqueando claves de Prototype Pollution.
 */
export const safeJsonParse = (rawText) => {
  if (typeof rawText !== 'string') {
    throw new Error('Contenido JSON inválido.');
  }
  if (rawText.length > MAX_BACKUP_JSON_BYTES) {
    throw new Error('El archivo de respaldo excede el tamaño máximo permitido.');
  }

  const parsed = JSON.parse(rawText, (key, value) => {
    if (DANGEROUS_OBJECT_KEYS.has(key)) {
      return undefined;
    }
    return value;
  });

  if (hasPrototypePollutionKeys(parsed)) {
    throw new Error('Se detectó una estructura no segura en el archivo.');
  }

  return parsed;
};

/**
 * Valida que una ruta interna dentro de un archivo .zip no contenga traversal (Zip-Slip)
 * ni apuntadores fuera de la carpeta esperada.
 */
export const isSafeZipEntryPath = (entryPath) => {
  if (typeof entryPath !== 'string') return false;
  const trimmed = entryPath.trim();
  if (!trimmed || trimmed.length > 260) return false;
  if (trimmed.includes('\0')) return false;

  // Bloquear rutas absolutas Unix, Windows o esquemas URI
  if (
    trimmed.startsWith('/') ||
    trimmed.startsWith('\\') ||
    /^[a-zA-Z]:/.test(trimmed) ||
    /^[a-zA-Z]+:\/\//.test(trimmed)
  ) {
    return false;
  }

  const segmentos = trimmed.split(/[/\\]+/);
  for (const seg of segmentos) {
    if (seg === '..' || seg === '.') return false;
  }

  // Solo permitir database.json en raíz o archivos dentro de documentos/
  if (trimmed === 'database.json') return true;
  if (segmentos.length === 2 && segmentos[0] === 'documentos' && segmentos[1].length > 0) {
    return /^[a-zA-Z0-9._-]+$/.test(segmentos[1]);
  }

  return false;
};

const CLAVES_COLECCION_ARRAY = new Set([
  'tratamientos',
  'historial',
  'bitacora',
  'examenes',
  'consultas',
  'casos'
]);

const CLAVES_COLECCION_OBJETO = new Set(['__adherencia__', 'adherencia', 'tasas', 'tasa_bcv']);

/**
 * Valida la estructura completa de un respaldo JSON/ZIP antes de escribirlo en almacenamiento.
 */
export const validateBackupPayload = (payload) => {
  if (!esObjetoPlano(payload)) {
    return {
      valid: false,
      error: 'El formato del archivo de respaldo no es válido.'
    };
  }

  if (hasPrototypePollutionKeys(payload)) {
    return {
      valid: false,
      error: 'El respaldo fue rechazado por contener propiedades no permitidas.'
    };
  }

  const datosPerfil = payload.datosPerfil !== undefined ? payload.datosPerfil : payload;
  if (!esObjetoPlano(datosPerfil)) {
    return {
      valid: false,
      error: 'La estructura de datos del perfil en el respaldo es inválida.'
    };
  }

  const datosSanitizados = {};
  let registrosValidos = 0;

  for (const [clave, valorCrudo] of Object.entries(datosPerfil)) {
    if (
      ['app', 'versionEsquema', 'fechaCreacionISO', 'usuarioOrigen', 'manifiestoDocumentos'].includes(
        clave
      )
    ) {
      continue;
    }

    if (DANGEROUS_OBJECT_KEYS.has(clave)) {
      return { valid: false, error: 'El respaldo contiene claves no permitidas.' };
    }

    const claveSegura = sanitizeText(clave, 80);
    if (!claveSegura || valorCrudo === null || valorCrudo === undefined) continue;

    let valorParseado = valorCrudo;
    if (typeof valorCrudo === 'string') {
      const trimmed = valorCrudo.trim();
      if (
        (trimmed.startsWith('[') && trimmed.endsWith(']')) ||
        (trimmed.startsWith('{') && trimmed.endsWith('}'))
      ) {
        try {
          valorParseado = safeJsonParse(trimmed);
        } catch {
          return {
            valid: false,
            error: `El bloque "${claveSegura}" del respaldo está corrupto o mal formado.`
          };
        }
      }
    }

    if (CLAVES_COLECCION_ARRAY.has(claveSegura)) {
      if (!Array.isArray(valorParseado)) {
        return {
          valid: false,
          error: `La colección "${claveSegura}" del respaldo tiene un formato inválido.`
        };
      }
      const coleccionLimpia = sanitizeObjectDeep(valorParseado);
      datosSanitizados[claveSegura] = JSON.stringify(coleccionLimpia);
      registrosValidos++;
    } else if (CLAVES_COLECCION_OBJETO.has(claveSegura)) {
      if (!esObjetoPlano(valorParseado)) {
        return {
          valid: false,
          error: `El registro "${claveSegura}" del respaldo tiene un formato inválido.`
        };
      }
      const objetoLimpio = sanitizeObjectDeep(valorParseado);
      datosSanitizados[claveSegura] = JSON.stringify(objetoLimpio);
      registrosValidos++;
    } else if (typeof valorParseado === 'string') {
      datosSanitizados[claveSegura] = sanitizeMultilineText(valorParseado, FIELD_LIMITS.textoLargo);
      registrosValidos++;
    } else if (typeof valorParseado === 'number' || typeof valorParseado === 'boolean') {
      datosSanitizados[claveSegura] = String(valorParseado);
      registrosValidos++;
    } else if (Array.isArray(valorParseado) || esObjetoPlano(valorParseado)) {
      datosSanitizados[claveSegura] = JSON.stringify(sanitizeObjectDeep(valorParseado));
      registrosValidos++;
    }
  }

  // Validar manifiesto de documentos adjuntos si existe
  const manifiestoSanitizado = [];
  if (payload.manifiestoDocumentos !== undefined) {
    if (!Array.isArray(payload.manifiestoDocumentos)) {
      return {
        valid: false,
        error: 'El índice de documentos adjuntos del respaldo es inválido.'
      };
    }

    if (payload.manifiestoDocumentos.length > MAX_BACKUP_DOCS_COUNT) {
      return {
        valid: false,
        error: `El respaldo supera el límite máximo de ${MAX_BACKUP_DOCS_COUNT} documentos.`
      };
    }

    for (const item of payload.manifiestoDocumentos) {
      if (!esObjetoPlano(item)) continue;
      if (item.rutaZip && !isSafeZipEntryPath(item.rutaZip)) {
        return {
          valid: false,
          error: 'Se bloqueó una ruta de documento no segura dentro del archivo comprimido.'
        };
      }

      const dbName = sanitizeText(item.dbName, 60);
      const storeName = sanitizeText(item.storeName, 60);
      if (!dbName || !storeName) continue;

      manifiestoSanitizado.push({
        dbName,
        storeName,
        key:
          typeof item.key === 'number'
            ? item.key
            : sanitizeText(String(item.key ?? ''), 80) || undefined,
        rutaZip: item.rutaZip || null,
        mimeType: sanitizeText(item.mimeType || 'application/pdf', 60),
        esBlobDirecto: Boolean(item.esBlobDirecto),
        campoOrigen: sanitizeText(item.campoOrigen || 'blob', 30),
        metadatos: item.metadatos ? sanitizeObjectDeep(item.metadatos) : {},
        valorDirecto:
          item.valorDirecto !== undefined ? sanitizeObjectDeep(item.valorDirecto) : undefined
      });
    }
  }

  return {
    valid: true,
    registrosValidos,
    sanitizedPayload: {
      datosPerfil: datosSanitizados,
      manifiestoDocumentos: manifiestoSanitizado
    }
  };
};

/**
 * Verifica que un ArrayBuffer restaurado corresponda a un PDF válido (o imagen clínica permitida)
 * mediante inspección de firma binaria (magic bytes) y tamaño máximo seguro.
 */
export const validateRestoredBinaryFile = (buffer, mimeType = 'application/pdf') => {
  if (!(buffer instanceof ArrayBuffer)) {
    return { valid: false, error: 'El documento adjunto no tiene un formato binario válido.' };
  }

  if (buffer.byteLength < 5) {
    return { valid: false, error: 'El documento adjunto está vacío o incompleto.' };
  }

  if (buffer.byteLength > MAX_BINARY_DOC_BYTES) {
    return {
      valid: false,
      error: 'Uno de los documentos adjuntos supera el tamaño máximo permitido (25 MB).'
    };
  }

  const bytes = new Uint8Array(buffer);
  const mimeLower = String(mimeType || 'application/pdf').toLowerCase();

  if (mimeLower.includes('pdf')) {
    // La especificación PDF permite bytes iniciales antes de %PDF- dentro de los primeros 1024 bytes
    const limiteCabecera = Math.min(bytes.length - 5, 1024);
    let tieneFirmaPdf = false;
    for (let i = 0; i <= limiteCabecera; i++) {
      if (
        bytes[i] === 0x25 && // %
        bytes[i + 1] === 0x50 && // P
        bytes[i + 2] === 0x44 && // D
        bytes[i + 3] === 0x46 && // F
        bytes[i + 4] === 0x2d // -
      ) {
        tieneFirmaPdf = true;
        break;
      }
    }

    if (!tieneFirmaPdf) {
      return {
        valid: false,
        error: 'Se bloqueó un archivo adjunto porque no corresponde a un documento PDF auténtico.'
      };
    }

    return { valid: true };
  }

  // Soporte controlado para imágenes médicas adjuntas (JPEG, PNG, WebP)
  const esJpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const esPng =
    bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
  const esWebp =
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50;

  if (esJpeg || esPng || esWebp) {
    return { valid: true };
  }

  return {
    valid: false,
    error: 'Tipo de archivo adjunto no permitido en la restauración.'
  };
};