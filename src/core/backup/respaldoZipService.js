// Servicio Integral de Copia de Seguridad (.zip) para MediTracker
// Empaqueta datos clínicos (localStorage) + documentos PDF/imágenes (IndexedDB)
// con validación anti Prototype Pollution, Zip-Slip y magic bytes.
import JSZip from 'jszip';
import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { AuthService } from '../auth/auth';
import {
  safeJsonParse,
  isSafeZipEntryPath,
  validateBackupPayload,
  validateRestoredBinaryFile,
  MAX_BACKUP_JSON_BYTES
} from '../security/sanitizer';

const PREFIJO_CLAVE_LEGACY = 'meditracker_';
const CLAVES_GLOBALES_EXCLUIDAS = new Set([
  'meditracker_users',
  'meditracker_current_user',
  'meditracker_session',
  'meditracker_theme',
  'meditracker_legal_accepted'
]);

const esPlataformaNativa = () => {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
};

const obtenerUsuarioActivo = () => {
  const user = AuthService.getCurrentUser();
  const username = user?.username ? user.username.toLowerCase().trim() : 'default';
  const nombreVisible = user?.nombre || user?.name || user?.username || 'Paciente';
  return { user, username, nombreVisible };
};

const formatearFechaArchivo = () => {
  const hoy = new Date();
  const dd = String(hoy.getDate()).padStart(2, '0');
  const mm = String(hoy.getMonth() + 1).padStart(2, '0');
  const yyyy = hoy.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
};

const sanitizarNombreArchivo = (texto) => {
  return String(texto || 'Paciente')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 32) || 'Paciente';
};

// Recopila todas las claves de localStorage pertenecientes al usuario activo
const recopilarLocalStorageUsuario = (username) => {
  const prefijoPerfil = `meditracker_${username}_`;
  const claveAdherencia = `meditracker_adherencia_${username}`;
  const datos = {};

  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key || CLAVES_GLOBALES_EXCLUIDAS.has(key)) continue;

    if (key.startsWith(prefijoPerfil)) {
      const subClave = key.slice(prefijoPerfil.length);
      datos[subClave] = localStorage.getItem(key);
    } else if (key === claveAdherencia) {
      datos.__adherencia__ = localStorage.getItem(key);
    } else if (
      username === 'default' &&
      key.startsWith(PREFIJO_CLAVE_LEGACY) &&
      !key.startsWith('meditracker_adherencia_')
    ) {
      const subClave = key.slice(PREFIJO_CLAVE_LEGACY.length);
      if (!(subClave in datos)) {
        datos[subClave] = localStorage.getItem(key);
      }
    }
  }

  return datos;
};

// Convierte Blob / ArrayBuffer / DataURL en datos listos para JSZip
const normalizarContenidoArchivo = async (valor) => {
  if (!valor) return null;

  if (valor instanceof Blob) {
    const buffer = await valor.arrayBuffer();
    return { tipo: 'binario', data: buffer, mimeType: valor.type || 'application/pdf' };
  }

  if (valor instanceof ArrayBuffer || ArrayBuffer.isView(valor)) {
    return { tipo: 'binario', data: valor, mimeType: 'application/pdf' };
  }

  if (typeof valor === 'string') {
    const matchDataUrl = valor.match(/^data:([^;]+);base64,(.+)$/);
    if (matchDataUrl) {
      return {
        tipo: 'base64',
        data: matchDataUrl[2],
        mimeType: matchDataUrl[1] || 'application/pdf'
      };
    }
    return { tipo: 'texto', data: valor, mimeType: 'application/json' };
  }

  return null;
};

// Extrae todos los documentos almacenados en bases IndexedDB de MediTracker
const extraerDocumentosIndexedDB = async () => {
  const documentosExtraidos = [];
  if (typeof window === 'undefined' || !window.indexedDB) {
    return documentosExtraidos;
  }

  const nombresCandidatos = new Set([
    'meditracker_docs',
    'meditracker_documentos',
    'MediTrackerDocs',
    'MediTrackerDocuments',
    'meditracker_files'
  ]);

  try {
    if (typeof window.indexedDB.databases === 'function') {
      const dbs = await window.indexedDB.databases();
      dbs.forEach((dbInfo) => {
        if (dbInfo?.name && /meditracker/i.test(dbInfo.name)) {
          nombresCandidatos.add(dbInfo.name);
        }
      });
    }
  } catch {
    // Algunos WebViews no soportan indexedDB.databases(); usamos los candidatos conocidos
  }

  for (const dbName of nombresCandidatos) {
    try {
      const registrosDb = await leerTodosRegistrosDeDb(dbName);
      for (const item of registrosDb) {
        documentosExtraidos.push(item);
      }
    } catch {
      // Ignorar bases que no existan aún
    }
  }

  return documentosExtraidos;
};

const leerTodosRegistrosDeDb = (dbName) => {
  return new Promise((resolve) => {
    let req;
    try {
      req = window.indexedDB.open(dbName);
    } catch {
      resolve([]);
      return;
    }

    let creadaNueva = false;
    req.onupgradeneeded = () => {
      creadaNueva = true;
      try {
        req.transaction?.abort();
      } catch {
        // Ignorar
      }
    };

    req.onerror = () => resolve([]);

    req.onsuccess = async () => {
      const db = req.result;
      if (creadaNueva || !db.objectStoreNames || db.objectStoreNames.length === 0) {
        db.close();
        resolve([]);
        return;
      }

      const resultados = [];
      const storeNames = Array.from(db.objectStoreNames);

      for (const storeName of storeNames) {
        try {
          const items = await new Promise((resStore) => {
            const tx = db.transaction(storeName, 'readonly');
            const store = tx.objectStore(storeName);
            const getAllReq = store.getAll();
            const getKeysReq = store.getAllKeys();

            tx.oncomplete = () => {
              const vals = getAllReq.result || [];
              const keys = getKeysReq.result || [];
              const combinados = vals.map((val, idx) => ({
                dbName,
                storeName,
                key: keys[idx] ?? val?.id ?? val?.docId ?? `doc_${idx}`,
                value: val
              }));
              resStore(combinados);
            };
            tx.onerror = () => resStore([]);
          });

          resultados.push(...items);
        } catch {
          // Continuar con el siguiente objectStore
        }
      }

      db.close();
      resolve(resultados);
    };
  });
};

// Restaura un registro individual en IndexedDB creando la base/store si aún no existe
const escribirRegistroEnDb = (dbName, storeName, key, value) => {
  return new Promise((resolve) => {
    try {
      const checkReq = window.indexedDB.open(dbName);
      checkReq.onerror = () => resolve(false);

      checkReq.onsuccess = () => {
        const db = checkReq.result;
        const tieneStore = db.objectStoreNames.contains(storeName);
        const versionActual = db.version;
        db.close();

        const openReq = tieneStore
          ? window.indexedDB.open(dbName, versionActual)
          : window.indexedDB.open(dbName, versionActual + 1);

        openReq.onupgradeneeded = (ev) => {
          const upgradeDb = ev.target.result;
          if (!upgradeDb.objectStoreNames.contains(storeName)) {
            upgradeDb.createObjectStore(storeName);
          }
        };

        openReq.onerror = () => resolve(false);

        openReq.onsuccess = () => {
          const targetDb = openReq.result;
          try {
            const tx = targetDb.transaction(storeName, 'readwrite');
            const store = tx.objectStore(storeName);
            if (store.keyPath) {
              store.put(value);
            } else {
              store.put(value, key);
            }
            tx.oncomplete = () => {
              targetDb.close();
              resolve(true);
            };
            tx.onerror = () => {
              targetDb.close();
              resolve(false);
            };
          } catch {
            targetDb.close();
            resolve(false);
          }
        };
      };
    } catch {
      resolve(false);
    }
  });
};

const arrayBufferABase64 = (buffer) => {
  const bytes = new Uint8Array(buffer);
  let binario = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const sub = bytes.subarray(i, i + chunkSize);
    binario += String.fromCharCode.apply(null, sub);
  }
  return btoa(binario);
};

export const RespaldoZipService = {
  // Devuelve la fecha legible de la última copia de seguridad realizada por este usuario
  obtenerFechaUltimoRespaldo: () => {
    const { username } = obtenerUsuarioActivo();
    return localStorage.getItem(`meditracker_${username}_ultimo_respaldo`) || null;
  },

  // Genera y exporta el paquete .zip completo (database.json + /documentos/)
  exportarCopiaSeguridad: async () => {
    try {
      const { username, nombreVisible } = obtenerUsuarioActivo();
      const zip = new JSZip();

      // 1. Recopilar registros clínicos de localStorage
      const datosPerfil = recopilarLocalStorageUsuario(username);

      // 2. Recopilar documentos PDF/imágenes de IndexedDB
      const registrosDocs = await extraerDocumentosIndexedDB();
      const carpetaDocs = zip.folder('documentos');
      const manifiestoDocs = [];

      for (let i = 0; i < registrosDocs.length; i++) {
        const reg = registrosDocs[i];
        const val = reg.value;
        const nombreOriginal =
          val?.nombreArchivo || val?.fileName || val?.nombre || `documento_${i + 1}.pdf`;
        const nombreSeguro = `${i + 1}_${sanitizarNombreArchivo(
          nombreOriginal.replace(/\.[^.]+$/, '')
        )}.pdf`;

        const candidatoArchivo =
          val?.blob || val?.archivo || val?.pdfData || val?.dataUrl || val?.contenido || val;
        const normalizado = await normalizarContenidoArchivo(candidatoArchivo);

        if (normalizado && normalizado.tipo !== 'texto') {
          if (normalizado.tipo === 'base64') {
            carpetaDocs.file(nombreSeguro, normalizado.data, { base64: true });
          } else {
            carpetaDocs.file(nombreSeguro, normalizado.data);
          }

          const metadatosLimpios =
            typeof val === 'object' && val !== null && !(val instanceof Blob)
              ? { ...val }
              : {};
          delete metadatosLimpios.blob;
          delete metadatosLimpios.archivo;
          delete metadatosLimpios.pdfData;
          delete metadatosLimpios.dataUrl;
          delete metadatosLimpios.contenido;

          manifiestoDocs.push({
            dbName: reg.dbName,
            storeName: reg.storeName,
            key: reg.key,
            rutaZip: `documentos/${nombreSeguro}`,
            mimeType: normalizado.mimeType,
            esBlobDirecto: val instanceof Blob,
            campoOrigen: val?.blob
              ? 'blob'
              : val?.archivo
                ? 'archivo'
                : val?.pdfData
                  ? 'pdfData'
                  : val?.dataUrl
                    ? 'dataUrl'
                    : val?.contenido
                      ? 'contenido'
                      : 'directo',
            metadatos: metadatosLimpios
          });
        } else {
          manifiestoDocs.push({
            dbName: reg.dbName,
            storeName: reg.storeName,
            key: reg.key,
            rutaZip: null,
            valorDirecto: val
          });
        }
      }

      const payloadDatabase = {
        app: 'MediTracker',
        versionEsquema: 4,
        fechaCreacionISO: new Date().toISOString(),
        usuarioOrigen: {
          username,
          nombre: nombreVisible
        },
        datosPerfil,
        manifiestoDocumentos: manifiestoDocs
      };

      zip.file('database.json', JSON.stringify(payloadDatabase, null, 2));

      const nombreArchivo = `Respaldo_MediTracker_${sanitizarNombreArchivo(
        nombreVisible
      )}_${formatearFechaArchivo()}.zip`;

      const ahoraLegible = new Date().toLocaleString('es-VE', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
      localStorage.setItem(`meditracker_${username}_ultimo_respaldo`, ahoraLegible);

      // 3. Entrega nativa (Android Share Sheet) o descarga en navegador web
      if (esPlataformaNativa()) {
        const base64Zip = await zip.generateAsync({
          type: 'base64',
          compression: 'DEFLATE',
          compressionOptions: { level: 6 }
        });

        const resultadoEscritura = await Filesystem.writeFile({
          path: nombreArchivo,
          data: base64Zip,
          directory: Directory.Cache,
          recursive: true
        });

        await Share.share({
          title: 'Copia de seguridad MediTracker',
          text: `Respaldo completo de tratamientos, historial y ${manifiestoDocs.length} documento(s) médico(s).`,
          url: resultadoEscritura.uri,
          dialogTitle: 'Guardar copia de seguridad'
        });

        return {
          ok: true,
          nativo: true,
          nombreArchivo,
          totalDocumentos: manifiestoDocs.length,
          fechaGuardado: ahoraLegible,
          mensaje: 'Copia de seguridad lista. Elige dónde guardarla o enviarla.'
        };
      }

      const blobZip = await zip.generateAsync({
        type: 'blob',
        compression: 'DEFLATE',
        compressionOptions: { level: 6 }
      });

      const url = URL.createObjectURL(blobZip);
      const enlace = document.createElement('a');
      enlace.href = url;
      enlace.download = nombreArchivo;
      document.body.appendChild(enlace);
      enlace.click();
      document.body.removeChild(enlace);
      URL.revokeObjectURL(url);

      return {
        ok: true,
        nativo: false,
        nombreArchivo,
        totalDocumentos: manifiestoDocs.length,
        fechaGuardado: ahoraLegible,
        mensaje: 'Copia de seguridad descargada correctamente en tu dispositivo.'
      };
    } catch (error) {
      console.error('Error creando copia de seguridad:', error);
      return {
        ok: false,
        error: 'No se pudo generar la copia de seguridad. Intenta nuevamente.'
      };
    }
  },

  // Restaura un respaldo .zip (o archivo .json antiguo) validando esquema, rutas y firmas binarias
  restaurarCopiaSeguridad: async (archivo) => {
    if (!archivo) {
      return { ok: false, error: 'Selecciona un archivo de respaldo válido.' };
    }

    try {
      const { username } = obtenerUsuarioActivo();
      const nombreLower = (archivo.name || '').toLowerCase();

      let payloadCrudo = null;
      let zipCargado = null;

      if (nombreLower.endsWith('.zip')) {
        zipCargado = await JSZip.loadAsync(archivo);

        // 1. Verificar que ninguna entrada del .zip contenga traversal (Zip-Slip)
        const entradasZip = Object.keys(zipCargado.files);
        for (const entryName of entradasZip) {
          const entryObj = zipCargado.files[entryName];
          if (entryObj?.dir && entryName === 'documentos/') continue;
          if (!isSafeZipEntryPath(entryName)) {
            return {
              ok: false,
              error: 'El archivo comprimido contiene rutas no válidas y fue bloqueado por seguridad.'
            };
          }
        }

        const archivoDb = zipCargado.file('database.json');
        if (!archivoDb) {
          return {
            ok: false,
            error: 'El archivo seleccionado no contiene un respaldo válido de MediTracker.'
          };
        }

        const textoDb = await archivoDb.async('string');
        payloadCrudo = safeJsonParse(textoDb);
      } else {
        if (archivo.size > MAX_BACKUP_JSON_BYTES) {
          return {
            ok: false,
            error: 'El archivo de respaldo supera el tamaño máximo permitido (10 MB).'
          };
        }
        const textoPlano = await archivo.text();
        payloadCrudo = safeJsonParse(textoPlano);
      }

      // 2. Validar esquema, tipos de datos y sanitizar XSS / Prototype Pollution
      const validacion = validateBackupPayload(payloadCrudo);
      if (!validacion.valid) {
        return {
          ok: false,
          error: validacion.error
        };
      }

      const { datosPerfil, manifiestoDocumentos } = validacion.sanitizedPayload;

      // 3. Validar integridad binaria (magic bytes y tamaño) de todos los documentos antes de escribir
      const archivosBinariosVerificados = [];
      if (zipCargado && manifiestoDocumentos.length > 0) {
        for (const itemDoc of manifiestoDocumentos) {
          if (!itemDoc.rutaZip) {
            archivosBinariosVerificados.push({ itemDoc, buffer: null });
            continue;
          }

          const entradaZip = zipCargado.file(itemDoc.rutaZip);
          if (!entradaZip) continue;

          const buffer = await entradaZip.async('arraybuffer');
          const checkBinario = validateRestoredBinaryFile(buffer, itemDoc.mimeType);
          if (!checkBinario.valid) {
            return {
              ok: false,
              error: checkBinario.error
            };
          }

          archivosBinariosVerificados.push({ itemDoc, buffer });
        }
      }

      // 4. Escribir registros clínicos sanitizados en localStorage bajo el perfil activo
      let clavesRestauradas = 0;
      Object.entries(datosPerfil).forEach(([subClave, valorSerializado]) => {
        if (valorSerializado === null || valorSerializado === undefined) return;

        if (subClave === '__adherencia__') {
          localStorage.setItem(`meditracker_adherencia_${username}`, valorSerializado);
          clavesRestauradas++;
        } else {
          localStorage.setItem(`meditracker_${username}_${subClave}`, valorSerializado);
          clavesRestauradas++;
        }
      });

      // 5. Restaurar documentos verificados en IndexedDB
      let documentosRestaurados = 0;
      for (const { itemDoc, buffer } of archivosBinariosVerificados) {
        if (buffer) {
          const mime = itemDoc.mimeType || 'application/pdf';
          const blobRestaurado = new Blob([buffer], { type: mime });

          let valorARestaurar;
          if (itemDoc.esBlobDirecto || itemDoc.campoOrigen === 'directo') {
            valorARestaurar = blobRestaurado;
          } else if (itemDoc.campoOrigen === 'dataUrl' || itemDoc.campoOrigen === 'pdfData') {
            const b64 = arrayBufferABase64(buffer);
            valorARestaurar = {
              ...(itemDoc.metadatos || {}),
              [itemDoc.campoOrigen]: `data:${mime};base64,${b64}`
            };
          } else {
            const campo = itemDoc.campoOrigen || 'blob';
            valorARestaurar = {
              ...(itemDoc.metadatos || {}),
              [campo]: blobRestaurado
            };
          }

          const okDb = await escribirRegistroEnDb(
            itemDoc.dbName,
            itemDoc.storeName,
            itemDoc.key,
            valorARestaurar
          );
          if (okDb) documentosRestaurados++;
        } else if (itemDoc.valorDirecto !== undefined) {
          const okDb = await escribirRegistroEnDb(
            itemDoc.dbName,
            itemDoc.storeName,
            itemDoc.key,
            itemDoc.valorDirecto
          );
          if (okDb) documentosRestaurados++;
        }
      }

      if (clavesRestauradas === 0 && documentosRestaurados === 0) {
        return {
          ok: false,
          error: 'El archivo seleccionado no contenía registros médicos válidos para restaurar.'
        };
      }

      // Notificar a toda la aplicación para refrescar vistas y reprogramar alarmas 48h
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('meditracker:datos-actualizados'));
        window.dispatchEvent(new CustomEvent('meditracker:adherencia-actualizada'));
      }

      return {
        ok: true,
        clavesRestauradas,
        documentosRestaurados,
        mensaje:
          documentosRestaurados > 0
            ? `Tu historial y ${documentosRestaurados} documento(s) médico(s) se restauraron de forma segura.`
            : 'Tu historial clínico se restauró de forma segura.'
      };
    } catch (error) {
      console.error('Error restaurando copia de seguridad:', error);
      return {
        ok: false,
        error:
          error?.message && error.message.includes('estructura no segura')
            ? error.message
            : 'El archivo está dañado o no corresponde a una copia de seguridad válida de MediTracker.'
      };
    }
  }
};