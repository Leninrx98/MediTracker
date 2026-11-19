// Servicio Offline de Escaneo a PDF y Almacenamiento Ligero en IndexedDB por Perfil
import { jsPDF } from 'jspdf';
import { AuthService } from '../auth/auth';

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

// Procesa una imagen (File) en Canvas: redimensiona sin perder lectura y mejora contraste si es modo escáner
const procesarImagenCanvas = (file, modoDocumento = true) => {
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
          // Realza texto sobre papel blanco sin destruir sellos ni firmas
          ctx.filter = 'contrast(1.22) brightness(1.04) saturate(0.85)';
        }

        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.78);
        resolve({ dataUrl, width, height });
      };
      img.onerror = reject;
      img.src = ev.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

export const DocumentScannerService = {
  // Genera el PDF desde 1 o varias imágenes, lo descarga al dispositivo y guarda referencia ligera
  crearYGuardarPdf: async ({ archivos, tituloDocumento, modoDocumento = true, descargarAlDispositivo = true }) => {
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
    const docId = `${username}_doc_${Date.now()}`;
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