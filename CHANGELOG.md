## [2026-11-27] — Modo Enfoque Aislado, Mapa Conceptual Responsivo y Auto-Contracción

### Agregado
- **Modo Enfoque Aislado (`Dashboard.jsx` y `Tratamientos.jsx`):** Al tocar la ficha de un especialista (en Inicio) o de un tratamiento (en Registro), se oculta temporalmente toda la información ajena (cabecera, barra BCV y demás fichas), centrando la tarjeta seleccionada en pantalla con conectores visuales hacia sus fichas hijas.
- **Ampliación Interactiva de Fichas Hijas (`Dashboard.jsx` y `Tratamientos.jsx`):** Cuadrícula compacta de 2 columnas ajustada al 100% del ancho móvil para comparar tratamientos o semanas sin recortes laterales, con expansión a ancho completo (`w-full`) al tocar una ficha específica y selector rápido para alternar o volver a la vista comparativa.
- **Animaciones Nativas CSS (`src/index.css`):** Keyframes ligeros (`animate-enfocar-carta` y `animate-emerger-carta`) para transiciones suaves al centrar cartas y desplegar niveles inferiores sin sobrecargar el rendimiento en Android.

### Modificado
- **Aterrizaje Siempre en Inicio (`Login.jsx`):** Redirección forzada hacia `/` (`navigate('/', { replace: true })`) al autenticar o registrar un perfil, evitando que React Router restaure rutas previas de sesiones anteriores.
- **Auto-Contracción Entre Módulos y Filtros (`Dashboard.jsx` y `Tratamientos.jsx`):** Reinicio automático del estado colapsado (fichas enfocadas, acordeones de doctores, semanas abiertas y panel BCV) cada vez que el usuario cambia de pestaña en `BottomNav`, cambia de submódulo o filtra por otro especialista.