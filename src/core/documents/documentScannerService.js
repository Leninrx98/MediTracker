// Servicio Híbrido de Escaneo (IA Vision Estructurada + Respaldo Offline PDF/OCR en IndexedDB)
import { jsPDF } from 'jspdf';
import { createWorker } from 'tesseract.js';
import { AuthService } from '../auth/auth';

const DB_NAME = 'MediTrackerDocsDB';
const STORE_NAME = 'documentos_pdf';
const DB_VERSION = 1;
const GEMINI_KEY_STORAGE = 'meditracker_gemini_api_key';

const abrirDB = () => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
};

// Procesa una imagen (File) en Canvas: redimensiona sin perder lectura y mejora contraste si es modo escáner
export const procesarImagenCanvas = (file, modoDocumento = true) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const MAX_WIDTH = 1600;
        let width = img.width;
        let height = img.height;

        if (width > MAX_WIDTH) {
          height = Math.round((height * MAX_WIDTH) / width);
          width = MAX_WIDTH;
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');

        if (modoDocumento) {
          // Realza texto sobre papel blanco o pantalla sin destruir sellos ni firmas
          ctx.filter = 'contrast(1.22) brightness(1.04) saturate(0.85)';
        }

        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
        resolve({ dataUrl, width, height });
      };
      img.onerror = reject;
      img.src = ev.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

// Esquema JSON estricto (Structured Outputs) para extracción clínica segura
const ESQUEMA_ANALISIS_CLINICO = {
  type: 'OBJECT',
  properties: {
    tipo_documento: {
      type: 'STRING',
      description: 'Clasificación: recipe, orden_examenes, informe_consulta o mixto'
    },
    medico: {
      type: 'OBJECT',
      properties: {
        nombre: { type: 'STRING', nullable: true },
        especialidad: { type: 'STRING', nullable: true },
        legible: { type: 'BOOLEAN' }
      },
      required: ['nombre', 'especialidad', 'legible']
    },
    fecha_documento: {
      type: 'OBJECT',
      properties: {
        valor_iso: {
          type: 'STRING',
          nullable: true,
          description: 'Fecha en formato YYYY-MM-DD si es claramente visible, de lo contrario null'
        },
        legible: { type: 'BOOLEAN' }
      },
      required: ['valor_iso', 'legible']
    },
    tratamientos_detectados: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          medicamento: { type: 'STRING', nullable: true },
          dosis: { type: 'STRING', nullable: true },
          frecuencia: { type: 'STRING', nullable: true },
          intervalo_horas: { type: 'NUMBER', nullable: true },
          duracion_dias: { type: 'INTEGER', nullable: true },
          indicaciones: { type: 'STRING', nullable: true },
          legible: { type: 'BOOLEAN' },
          motivo_duda: { type: 'STRING', nullable: true }
        },
        required: [
          'medicamento',
          'dosis',
          'frecuencia',
          'intervalo_horas',
          'duracion_dias',
          'indicaciones',
          'legible',
          'motivo_duda'
        ]
      }
    },
    examenes_detectados: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          nombre_estudio: { type: 'STRING', nullable: true },
          indicaciones: { type: 'STRING', nullable: true },
          centro_sugerido: { type: 'STRING', nullable: true },
          legible: { type: 'BOOLEAN' },
          motivo_duda: { type: 'STRING', nullable: true }
        },
        required: [
          'nombre_estudio',
          'indicaciones',
          'centro_sugerido',
          'legible',
          'motivo_duda'
        ]
      }
    }
  },
  required: [
    'tipo_documento',
    'medico',
    'fecha_documento',
    'tratamientos_detectados',
    'examenes_detectados'
  ]
};

const PROMPT_TRANSCRIPTOR_CONSERVADOR = `Eres un transcriptor clínico conservador de alta precisión para la app médica MediTracker.
Analiza las imágenes proporcionadas (pueden ser récipes impresos, récipes manuscritos, órdenes de laboratorio o fotografías tomadas a la pantalla de una computadora/teléfono con correos o récipes digitales).

REGLAS ESTRICTAS ANTI-ALUCINACIÓN (OBLIGATORIAS):
1. TIENES PROHIBIDO ADIVINAR, INFERIR O COMPLETAR PALABRAS ILEGIBLES.
2. Si un nombre de medicamento, gramaje/dosis, frecuencia, duración en días, nombre de examen o datos del médico está borroso, tachado, cortado, con caligrafía médica ilegible o genera la más mínima duda:
   - Devuelve estrictamente null en ese campo específico.
   - Marca "legible": false en ese ítem y describe brevemente en "motivo_duda" qué parte no se entiende.
3. Solo marca "legible": true cuando el texto sea 100% claro e inequívoco.
4. Si la frecuencia indica "cada 8 horas", coloca "intervalo_horas": 8; si es "cada 12 horas", 12; si es "cada 24 horas" o "1 vez al día", 24. Si no está explícito en horas, devuelve null en "intervalo_horas".
5. No inventes tratamientos ni exámenes que no aparezcan escritos en el documento. Si una sección no aplica (ej. solo hay exámenes), devuelve su arreglo vacío [].`;

export const DocumentScannerService = {
  getGeminiApiKey: () => {
    const envKey = import.meta.env?.VITE_GEMINI_API_KEY?.trim();
    if (envKey) return envKey;
    try {
      return localStorage.getItem(GEMINI_KEY_STORAGE)?.trim() || '';
    } catch {
      return '';
    }
  },

  setGeminiApiKey: (apiKey) => {
    try {
      const limpia = (apiKey || '').trim();
      if (limpia) {
        localStorage.setItem(GEMINI_KEY_STORAGE, limpia);
      } else {
        localStorage.removeItem(GEMINI_KEY_STORAGE);
      }
    } catch {
      // Ignorar fallo de almacenamiento
    }
  },

  // Análisis inteligente con Gemini Vision (Structured Outputs JSON)
  analizarDocumentoConIA: async ({ archivos, modoDocumento = true, apiKeyOverride = '' }) => {
    if (!archivos || archivos.length === 0) {
      throw new Error('No hay imágenes para analizar.');
    }

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      return {
        ok: false,
        offline: true,
        error: 'Sin conexión a internet. Se usará el respaldo offline.'
      };
    }

    const apiKey = (apiKeyOverride || '').trim() || DocumentScannerService.getGeminiApiKey();
    if (!apiKey) {
      return {
        ok: false,
        sinApiKey: true,
        error: 'Configura tu clave API de Gemini para habilitar la lectura inteligente.'
      };
    }

    const partesImagen = [];
    for (let i = 0; i < archivos.length; i++) {
      const { dataUrl } = await procesarImagenCanvas(archivos[i], modoDocumento);
      const base64Data = dataUrl.split(',')[1];
      partesImagen.push({
        inlineData: {
          mimeType: 'image/jpeg',
          data: base64Data
        }
      });
    }

    const modelos = ['gemini-2.5-flash', 'gemini-2.0-flash'];
    let ultimoError = null;

    for (const modelo of modelos) {
      try {
        const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent?key=${encodeURIComponent(
          apiKey
        )}`;

        const response = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: {
              parts: [{ text: PROMPT_TRANSCRIPTOR_CONSERVADOR }]
            },
            contents: [
              {
                role: 'user',
                parts: [
                  {
                    text: 'Extrae los datos clínicos estructurados de este documento respetando estrictamente la regla de devolver null y legible: false ante cualquier duda.'
                  },
                  ...partesImagen
                ]
              }
            ],
            generationConfig: {
              temperature: 0.1,
              responseMimeType: 'application/json',
              responseSchema: ESQUEMA_ANALISIS_CLINICO
            }
          })
        });

        if (!response.ok) {
          const errBody = await response.json().catch(() => ({}));
          ultimoError =
            errBody?.error?.message || `Error HTTP ${response.status} al consultar IA Vision.`;
          continue;
        }

        const data = await response.json();
        const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!rawText) {
          ultimoError = 'La IA devolvió una respuesta vacía.';
          continue;
        }

        const parsed = JSON.parse(rawText);
        return {
          ok: true,
          modeloUsado: modelo,
          resultado: {
            tipo_documento: parsed.tipo_documento || 'mixto',
            medico: {
              nombre: parsed.medico?.nombre || null,
              especialidad: parsed.medico?.especialidad || null,
              legible: Boolean(parsed.medico?.legible)
            },
            fecha_documento: {
              valor_iso: parsed.fecha_documento?.valor_iso || null,
              legible: Boolean(parsed.fecha_documento?.legible)
            },
            tratamientos_detectados: Array.isArray(parsed.tratamientos_detectados)
              ? parsed.tratamientos_detectados
              : [],
            examenes_detectados: Array.isArray(parsed.examenes_detectados)
              ? parsed.examenes_detectados
              : []
          }
        };
      } catch (err) {
        ultimoError = err?.message || 'Fallo de red durante el análisis con IA.';
      }
    }

    return {
      ok: false,
      error: ultimoError || 'No se pudo completar el análisis inteligente.'
    };
  },

  // Respaldo OCR local opcional con Tesseract.js cuando se trabaja sin conexión
  extraerTextoOfflineTesseract: async (archivos, onProgreso = null) => {
    if (!archivos || archivos.length === 0) return '';
    let worker = null;
    try {
      worker = await createWorker('spa', 1, {
        logger: (m) => {
          if (m.status === 'recognizing text' && typeof m.progress === 'number' && onProgreso) {
            onProgreso(Math.round(m.progress * 100));
          }
        }
      });

      const fragmentos = [];
      for (let i = 0; i < archivos.length; i++) {
        const { data } = await worker.recognize(archivos[i]);
        const limpio = (data?.text || '').trim();
        if (limpio) {
          fragmentos.push(archivos.length > 1 ? `[Pág. ${i + 1}]\n${limpio}` : limpio);
        }
      }
      return fragmentos.join('\n\n');
    } catch (err) {
      console.error('Error en OCR local tesseract:', err);
      return '';
    } finally {
      if (worker) {
        await worker.terminate();
      }
    }
  },

  // Genera el PDF desde 1 o varias imágenes, lo descarga al dispositivo y guarda referencia ligera
  crearYGuardarPdf: async ({
    archivos,
    tituloDocumento,
    modoDocumento = true,
    descargarAlDispositivo = true
  }) => {
    if (!archivos || archivos.length === 0) {
      throw new Error('Selecciona o captura al menos una imagen.');
    }

    const user = AuthService.getCurrentUser();
    const username = user?.username ? user.username.toLowerCase() : 'default';

    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 10;

    for (let i = 0; i < archivos.length; i++) {
      if (i > 0) doc.addPage();
      const { dataUrl, width, height } = await procesarImagenCanvas(archivos[i], modoDocumento);

      const maxW = pageWidth - margin * 2;
      const maxH = pageHeight - margin * 2;
      const ratio = Math.min(maxW / width, maxH / height);
      const finalW = width * ratio;
      const finalH = height * ratio;
      const x = (pageWidth - finalW) / 2;
      const y = (pageHeight - finalH) / 2;

      doc.addImage(dataUrl, 'JPEG', x, y, finalW, finalH, undefined, 'FAST');
    }

    const limpio = (tituloDocumento || 'Documento_Medico')
      .trim()
      .replace(/[^a-zA-Z0-9áéíóúÁÉÍÓÚñÑ_-]+/g, '_')
      .slice(0, 35);
    const fechaCorta = new Date().toISOString().split('T')[0];
    const nombreArchivo = `MediTracker_${limpio}_${fechaCorta}.pdf`;

    const pdfBlob = doc.output('blob');

    // 1. Descargar copia física en carpeta Descargas del dispositivo / Android
    if (descargarAlDispositivo) {
      doc.save(nombreArchivo);
    }

    // 2. Guardar Blob en IndexedDB (fuera de localStorage) para apertura rápida
    const docId = `${username}_doc_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    const db = await abrirDB();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put({
        id: docId,
        username,
        nombreArchivo,
        blob: pdfBlob,
        fecha: new Date().toISOString()
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });

    // 3. Retornar solo metadatos ligeros para guardar en Tratamiento o Examen
    return {
      docId,
      nombreArchivo,
      paginas: archivos.length,
      fecha: new Date().toLocaleDateString('es-VE')
    };
  },

  // Abre el PDF referenciado en una pestaña / visor nativo
  abrirPdfPorReferencia: async (documentoRef) => {
    if (!documentoRef?.docId) return { ok: false, error: 'Referencia de documento no válida.' };

    try {
      const db = await abrirDB();
      const registro = await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).get(documentoRef.docId);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });

      if (!registro?.blob) {
        return {
          ok: false,
          error: `El archivo local no está en caché. Búscalo en tu carpeta Descargas como: ${documentoRef.nombreArchivo}`
        };
      }

      const url = URL.createObjectURL(registro.blob);
      window.open(url, '_blank');
      return { ok: true };
    } catch (error) {
      console.error('Error al abrir PDF:', error);
      return {
        ok: false,
        error: `No se pudo abrir el visor. Revisa tu carpeta Descargas: ${documentoRef.nombreArchivo}`
      };
    }
  },

  // Elimina el Blob de IndexedDB si el usuario quita el adjunto
  eliminarPdfPorReferencia: async (docId) => {
    if (!docId) return;
    try {
      const db = await abrirDB();
      await new Promise((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(docId);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    } catch {
      // Ignorar error de limpieza
    }
  }
};