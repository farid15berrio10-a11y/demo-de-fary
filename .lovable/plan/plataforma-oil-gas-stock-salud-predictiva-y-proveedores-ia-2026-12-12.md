# Plataforma Oil & Gas: Stock, Salud Predictiva y Proveedores IA

## Estilo
Industrial claro (#F8FAFC, tarjetas blancas, bordes #E2E8F0), cobalto #1D4ED8, titanio #334155, semáforo verde/ámbar/rojo. Inter + JetBrains Mono para SKU, telemetría y cifras.

## Navegación
Barra lateral con 5 módulos; cada módulo dividido en subpestañas para organizar la información.

1. Explorador de Planta (Gemelo Visual)
   - Subpestañas: Vista 3D | Esquema 2D | Telemetría
   - Selector de planta, nombre de máquina, modelo 3D interactivo (girar/zoom) con piezas resaltadas según salud y etiqueta flotante "Salud: Crítica - 42%". Equipos adyacentes al fondo, carrusel inferior de flota con transición.
2. Despiece y Cascada
   - Subpestañas: Despiece | Cascada de Dependencias | Ficha Técnica | Predicción
   - Vista explosionada clicable, grafo de nodos sobre cuadrícula de puntos, ficha técnica, contador de pérdida $/hora en vivo, sparkline de consumo, árbol expandible.
3. Inventario y Bodega
   - Subpestañas: Materiales | Críticos | Reservados
   - Búsqueda inteligente, filtros, tarjeta "Stock seleccionado", tabla con checkbox, panel lateral de referencia visual con "Cotizar vía IA".
4. Mantenimiento (estilo GitHub)
   - Subpestañas: Incidencias Abiertas | Órdenes en Curso | Historial Cerrado
   - Etiquetas, responsables, detalle con línea de tiempo, comentarios, piezas descontadas y botón "Validar Reparación".
5. Dashboard Ejecutivo
   - Subpestañas: Resumen | Reactivo vs Predictivo | Capital y Proveedores
   - KPI de producción mensual y ahorro, doble curva, indicadores radiales, distribución de capital, tiempos de respuesta, proyección trimestral.

Transversal: panel "Conexión IA Proveedores & Talleres" desde Despiece, Inventario y Mantenimiento, con 3 recomendaciones (ETA, costo, calificación, cercanía) y envío de cotización en un clic.

## Datos
Datos simulados realistas (Sulzer, motor Ex-Proof 450HP, SKF, separadores, intercambiadores) conectando todas las vistas, totalmente navegable desde el inicio. Se entrega además el esquema de tablas listo para Lovable Cloud (plantas, maquinas, componentes_despiece, nodos_cascada, inventario_repuestos, tickets_mantenimiento, proveedores_ia, metricas_financieras).

## Detalles técnicos
- TanStack Start, una ruta por módulo y subpestañas en la URL (?tab=).
- Tu modelo está en tu computadora (127.0.0.1), así que no puedo acceder a él. Mientras lo subes como archivo .glb, construiré una bomba centrífuga 3D provisional con sus piezas separadas (motor, carcasa, acople, base), y luego la cambiaré por la tuya.
- Modelo 3D con React Three Fiber + drei (OrbitControls), archivo .glb subido como asset; las piezas del modelo se colorean por nombre de malla según su salud.
- Gráficas con Recharts; grafo de cascada en SVG.
- Estado global con datos mock tipados en src/lib/data.
- Las imágenes 2D de equipos se generan como ilustraciones técnicas estilo CAD.

## Opcional
- Conectar a Lovable Cloud con datos reales y asistente IA real.
