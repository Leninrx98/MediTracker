// Servicio de autenticación y gestión multi-perfil local para MediTracker

const AUTH_KEY = 'meditracker_current_user';
const USERS_KEY = 'meditracker_registered_users';
const LEGACY_USERS_KEY = 'meditracker_users';

const leerListaUsuarios = () => {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    let lista = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(lista)) lista = [];

    // Migración transparente si existían perfiles en la clave heredada
    const legacyRaw = localStorage.getItem(LEGACY_USERS_KEY);
    if (legacyRaw) {
      const parsedLegacy = JSON.parse(legacyRaw);
      const legacyArr = Array.isArray(parsedLegacy)
        ? parsedLegacy
        : typeof parsedLegacy === 'object' && parsedLegacy !== null
          ? Object.values(parsedLegacy)
          : [];

      legacyArr.forEach((u) => {
        if (u?.username && !lista.some((x) => x.username === u.username)) {
          lista.push(u);
        }
      });
      localStorage.setItem(USERS_KEY, JSON.stringify(lista));
    }

    return lista;
  } catch (error) {
    console.error('Error al leer perfiles locales:', error);
    return [];
  }
};

export const AuthService = {
  // Obtener el usuario actual con sesión activa
  getCurrentUser: () => {
    try {
      const user = localStorage.getItem(AUTH_KEY);
      return user ? JSON.parse(user) : null;
    } catch (error) {
      console.error('Error al obtener sesión:', error);
      return null;
    }
  },

  // Obtener todos los perfiles registrados en el dispositivo
  getAllUsers: () => {
    return leerListaUsuarios();
  },

  // Registrar un nuevo perfil (titular o familiar) y activarlo de inmediato
  register: (username, password, nombre) => {
    try {
      const users = leerListaUsuarios();
      const userClean = (username || '').trim().toLowerCase().replace(/\s+/g, '_');

      if (!userClean) {
        return { success: false, message: 'El nombre de usuario es obligatorio.' };
      }

      if (users.find((u) => u.username === userClean)) {
        return { success: false, message: 'Ese usuario ya existe en este dispositivo.' };
      }

      const newUser = {
        username: userClean,
        password: (password || '1234').trim(),
        nombre: (nombre || userClean).trim()
      };

      users.push(newUser);
      localStorage.setItem(USERS_KEY, JSON.stringify(users));
      localStorage.setItem(AUTH_KEY, JSON.stringify(newUser));

      return { success: true, user: newUser };
    } catch (error) {
      console.error('Error en registro:', error);
      return { success: false, message: 'Error interno al registrar el perfil.' };
    }
  },

  // Cambiar de perfil activo de forma instantánea desde el menú lateral
  switchUser: (username) => {
    try {
      const users = leerListaUsuarios();
      const target = users.find(
        (u) => u.username?.toLowerCase() === (username || '').toLowerCase()
      );
      if (!target) {
        return { success: false, message: 'Perfil no encontrado.' };
      }
      localStorage.setItem(AUTH_KEY, JSON.stringify(target));
      return { success: true, user: target };
    } catch (error) {
      console.error('Error al cambiar de perfil:', error);
      return { success: false, message: 'No se pudo cambiar de perfil.' };
    }
  },

  // Iniciar sesión con usuario y contraseña
  login: (username, password) => {
    try {
      const users = leerListaUsuarios();
      const user = users.find((u) => u.username === username && u.password === password);

      if (user) {
        localStorage.setItem(AUTH_KEY, JSON.stringify(user));
        return { success: true, user };
      }
      return { success: false, message: 'Usuario o contraseña incorrectos.' };
    } catch (error) {
      console.error('Error en login:', error);
      return { success: false, message: 'Error interno al iniciar sesión.' };
    }
  },

  // Cerrar sesión
  logout: () => {
    localStorage.removeItem(AUTH_KEY);
  },

  // Recuperación simulada por usuario
  recoverPassword: (username) => {
    try {
      const users = leerListaUsuarios();
      const user = users.find((u) => u.username === username);
      if (user) {
        return {
          success: true,
          message: `Clave temporal generada para el usuario: ${username} (Simulación)`
        };
      }
      return { success: false, message: 'El usuario no está registrado.' };
    } catch {
      return { success: false, message: 'Error al procesar la solicitud.' };
    }
  }
};