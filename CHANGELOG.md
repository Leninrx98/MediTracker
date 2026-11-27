# Changelog — MediTracker

Todos los cambios notables de este proyecto se documentan en este archivo.

## [2026-11-26] — Interfaz Estilo Monopoly, Bloques Semanales de 7 Días y Tema Unificado

### Agregado
- **Selector de Tema (`ThemeService`):** Soporte reactivo para modo **Teléfono (Automático)**, **Claro** y **Oscuro** tanto desde la pantalla de inicio de sesión (`Login.jsx`) como desde el menú lateral (`MainLayout.jsx`), sincronizando las barras nativas de Android.
- **Notificación de Cierre de Tratamiento (`Dashboard.jsx`):** Alerta automática en el resumen principal cuando un medicamento alcanza el final de su vigencia programada, con acceso directo a su **Resumen Final**.
- **Bloques Semanales de 7 Días (`Tratamientos.jsx`):** Agrupación exacta en semanas de 7 días contados desde la fecha de inicio del tratamiento, mostrando a la izquierda las semanas completadas (con su porcentaje y resumen de notas de contexto) y a la derecha la semana activa en curso.
- **Resumen Total Inferior (`Tratamientos.jsx`):** Ficha consolidada de cumplimiento acumulado ubicada al pie del desglose semanal para mantener limpia la vista superior.

### Modificado
- **Tarjetas Verticales Estilo Monopoly (`Dashboard.jsx` y `Tratamientos.jsx`):** Rediseño de las fichas de especialistas, medicamentos y semanas con proporciones verticales más amplias, franja superior de color y filas limpias separadas por divisores.
- **Dashboard Enfocado en el Día Actual (`Dashboard.jsx`):** La vista principal muestra únicamente el cumplimiento de **Hoy** por especialista y medicamento, dejando la estadística acumulada como un panel opcional colapsado.
- **Tabla Transpuesta Semanal (`Tratamientos.jsx`):** Reorientación de la cuadrícula de tomas colocando las **horas en columna vertical fija a la izquierda** y los **días de la semana en fila horizontal arriba**.
- **Paleta Visual Unificada (`stone` + `amber`):** Eliminación de tonos azules/grises fríos en `Login.jsx`, `MainLayout.jsx`, `BottomNav.jsx` e `index.html`.

### Corregido
- **Desborde Horizontal de `BottomNav`:** Ajuste al ancho exacto del contenedor principal (`max-w-md`) y adaptación de altura con `h-dvh` y `safe-area-inset-bottom` para dispositivos Android.