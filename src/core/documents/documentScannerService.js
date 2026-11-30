// Servicio 100% Local y Offline de Escaneo Clínico (pdfjs-dist + Tesseract.js + IndexedDB)
// Cero envío de datos a servidores externos: toda la lectura ocurre en el dispositivo del usuario.
import { jsPDF } from 'jspdf';
import { createWorker } from 'tesseract.js';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { AuthService } from '../auth/auth';
import { parsearTextoClinicoLocal } from './localClinicalParser';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

const DB_NAME = 'MediTrackerDocsDB';
const STORE_NAME = 'documentos_pdf';
const DB_VERSION = 1;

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

export const esArchivoPdf = (file) =>
  Boolean(file && (file.type === 'application/pdf' || file.name?.toLowerCase().endsWith('.pdf')));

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
          ctx.filter = 'contrast(1.25) brightness(1.04) saturate(0.85)';
        }

        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        resolve({ dataUrl, width, height });
      };
      img.onerror = reject;
      img.src = ev.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

// Extrae texto nativo de un PDF digital (o renderiza sus páginas a imagen si el PDF es escaneado)
async function extraerTextoDesdePdfLocal(pdfFile, onProgreso = null) {
  const arrayBuffer = await pdfFile.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
  const pdf = await loadingTask.promise;

  const totalPaginas = pdf.numPages;
  const textosPorPagina = [];

  for (let p = 1; p <= totalPaginas; p++) {
    const page = await pdf.getPage(p);
    const textContent = await page.getTextContent();

    // Reconstruir líneas respetando coordenadas verticales (Y) del PDF impreso/digital
    const items = (textContent.items || []).filter((it) => it.str && it.str.trim());
    let ultimaY = null;
    let lineaActual = [];
    const lineasPagina = [];

    for (const item of items) {
      const y = Array.isArray(item.transform) ? Math.round(item.transform[5]) : null;
      if (ultimaY !== null && y !== null && Math.abs(y - ultimaY) > 6) {
        lineasPagina.push(lineaActual.join(' '));
        lineaActual = [item.str.trim()];
      } else {
        lineaActual.push(item.str.trim());
      }
      if (y !== null) ultimaY = y;
    }
    if (lineaActual.length > 0) {
      lineasPagina.push(lineaActual.join(' '));
    }

    const textoPagina = lineasPagina.join('\n').trim();
    if (textoPagina) {
      textosPorPagina.push(textoPagina);
    }

    if (onProgreso) {
      onProgreso(Math.round((p / totalPaginas) * 60));
    }
  }

  const textoDigitalCombinado = textosPorPagina.join('\n\n').trim();

  // Si el PDF tenía capa de texto digital (correos, informes, récipes generados en PC), retornarlo directo
  if (textoDigitalCombinado.length >= 25) {
    if (onProgreso) onProgreso(100);
    return textoDigitalCombinado;
  }

  // Si el PDF era una imagen escaneada sin capa de texto, renderizar hasta 3 páginas a Canvas para OCR local
  const paginasARenderizar = Math.min(totalPaginas, 3);
  const imagenesCanvas = [];

  for (let p = 1; p <= paginasARenderizar; p++) {
    const page = await pdf.getPage(p);
    const viewport = page.getViewport({ scale: 2.0 });
    const canvas = document.createElement('canvas');
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    const ctx = canvas.getContext('2d');
    await page.render({ canvasContext: ctx, viewport }).promise;
    imagenesCanvas.push(canvas.toDataURL('image/png'));
  }

  return await ejecutarOcrTesseractEnFuentes(imagenesCanvas, onProgreso);
}

async function ejecutarOcrTesseractEnFuentes(fuentes, onProgreso = null) {
  if (!fuentes || fuentes.length === 0) return '';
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
    for (let i = 0; i < fuentes.length; i++) {
      const { data } = await worker.recognize(fuentes[i]);
      const limpio = (data?.text || '').trim();
      if (limpio) {
        fragmentos.push(limpio);
      }
    }
    return fragmentos.join('\n\n');
  } finally {
    if (worker) {
      await worker.terminate();
    }
  }
}

export const DocumentScannerService = {
  // Analiza localmente (100% offline) un PDF o conjunto de imágenes impresas
  analizarDocumentoLocal: async ({ archivos, modoDocumento = true, onProgreso = null }) => {
    if (!archivos || archivos.length === 0) {
      return { ok: false, error: 'Selecciona o captura un documento primero.' };
    }

    try {
      let textoExtraido = '';

      if (archivos.length === 1 && esArchivoPdf(archivos[0])) {
        textoExtraido = await extraerTextoDesdePdfLocal(archivos[0], onProgreso);
      } else {
        const soloImagenes = archivos.filter((f) => !esArchivoPdf(f));
        const fuentesProcesadas = [];
        for (const imgFile of soloImagenes) {
          const { dataUrl } = await procesarImagenCanvas(imgFile, modoDocumento);
          fuentesProcesadas.push(dataUrl);
        }
        textoExtraido = await ejecutarOcrTesseractEnFuentes(fuentesProcesadas, onProgreso);
      }

      if (!textoExtraido || textoExtraido.trim().length < 5) {
        return {
          ok: false,
          error:
            'No se detectó texto impreso legible en este archivo. Si es un récipe manuscrito, anexa el PDF y llena los campos manualmente.'
        };
      }

      const resultadoEstructurado = parsearTextoClinicoLocal(textoExtraido);

      return {
        ok: true,
        textoExtraido: textoExtraido.trim(),
        resultado: resultadoEstructurado
      };
    } catch (err) {
      console.error('Error en lectura local de documento:', err);
      return {
        ok: false,
        error:
          'No se pudo leer el contenido del archivo localmente. Puedes anexar el PDF como respaldo y completar los datos manualmente.'
      };
    }
  },

  // Guarda directamente un PDF existente o genera un PDF desde imágenes en IndexedDB
  crearYGuardarPdf: async ({
    archivos,
    tituloDocumento,
    modoDocumento = true,
    descargarAlDispositivo = true
  }) => {
    if (!archivos || archivos.length === 0) {
      throw new Error('Selecciona o captura al menos una imagen o archivo PDF.');
    }

    const user = AuthService.getCurrentUser();
    const username = user?.username ? user.username.toLowerCase() : 'default';

    let pdfBlob = null;
    let nombreArchivo = '';
    let paginasContadas = archivos.length;

    if (archivos.length === 1 && esArchivoPdf(archivos[0])) {
      pdfBlob = archivos[0];
      nombreArchivo = archivos[0].name || `MediTracker_${tituloDocumento || 'Documento'}.pdf`;
      paginasContadas = 1;

      if (descargarAlDispositivo) {
        const url = URL.createObjectURL(pdfBlob);
        const a = document.createElement('a');
        a.href = url;
        a.download = nombreArchivo;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
      }
    } else {
      const soloImagenes = archivos.filter((f) => !esArchivoPdf(f));
      if (soloImagenes.length === 0) {
        throw new Error('Si subes varios archivos, selecciona únicamente imágenes o un solo PDF.');
      }

      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      const margin = 10;

      for (let i = 0; i < soloImagenes.length; i++) {
        if (i > 0) doc.addPage();
        const { dataUrl, width, height } = await procesarImagenCanvas(soloImagenes[i], modoDocumento);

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
      nombreArchivo = `MediTracker_${limpio}_${fechaCorta}.pdf`;
      pdfBlob = doc.output('blob');
      paginasContadas = soloImagenes.length;

      if (descargarAlDispositivo) {
        doc.save(nombreArchivo);
      }
    }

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

    return {
      docId,
      nombreArchivo,
      paginas: paginasContadas,
      fecha: new Date().toLocaleDateString('es-VE')
    };
  },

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