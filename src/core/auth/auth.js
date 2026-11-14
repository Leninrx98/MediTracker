// Servicio de autenticación local simplificado con nombre de usuario para MediTracker

const AUTH_KEY = 'meditracker_current_user';
const USERS_KEY = 'meditracker_registered_users';

export const AuthService = {
  // Obtener el usuario actual con sesión activa
  getCurrentUser: () => {
    try {
      const user = localStorage.getItem(AUTH_KEY);
      return user ? JSON.parse(user) : null;
    } catch (error) {
      console.error("Error al obtener sesión:", error);
      return null;
    }
  },

  // Registrar un nuevo usuario por nombre de usuario
  register: (username, password, nombre) => {
    try {
      const users = JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
      if (users.find(u => u.username === username)) {
        return { success: false, message: "El nombre de usuario ya existe." };
      }
      
      const newUser = { username, password, nombre: nombre || username };
      users.push(newUser);
      localStorage.setItem(USERS_KEY, JSON.stringify(users));
      
      // Autenticar automáticamente al registrarse
      localStorage.setItem(AUTH_KEY, JSON.stringify(newUser));
      return { success: true };
    } catch (error) {
      console.error("Error en registro:", error);
      return { success: false, message: "Error interno en el registro." };
    }
  },

  // Iniciar sesión con usuario y contraseña
  login: (username, password) => {
    try {
      const users = JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
      const user = users.find(u => u.username === username && u.password === password);
      
      if (user) {
        localStorage.setItem(AUTH_KEY, JSON.stringify(user));
        return { success: true };
      }
      return { success: false, message: "Usuario o contraseña incorrectos." };
    } catch (error) {
      console.error("Error en login:", error);
      return { success: false, message: "Error interno al iniciar sesión." };
    }
  },

  // Cerrar sesión
  logout: () => {
    localStorage.removeItem(AUTH_KEY);
  },

  // Recuperación simulada por usuario
  recoverPassword: (username) => {
    try {
      const users = JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
      const user = users.find(u => u.username === username);
      if (user) {
        return { success: true, message: `Clave temporal generada para el usuario: ${username} (Simulación)` };
      }
      return { success: false, message: "El usuario no está registrado." };
    } catch (error) {
      return { success: false, message: "Error al procesar la solicitud." };
    }
  }
};