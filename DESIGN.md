# Dirección visual de Shellf

**Asunto:** herramienta diaria para guardar y reencontrar piezas técnicas. **Público:** quien programa y vuelve varias veces al día. Se usa más de lo que se visita, así que el espectáculo se limita a un momento.

## Conceptos valorados

| Territorio | Idea | Ancla | O/E/V/P |
|---|---|---|---|
| Nombre | La biblioteca es una estantería real: cada recurso es un libro con su título en el lomo | *shell + shelf*, y cada recurso ya tiene un tipo con color | 4/5/5/2 |
| Material | Todo es una línea de terminal que se completa | *shell* | 3/3/4/4 |
| Proceso | Fichas de préstamo que se sellan con cada uso | volver a lo guardado | 4/3/3/3 |

(Originalidad, encaje, viabilidad, portabilidad: en la última, menos es mejor.) Gana la estantería: es el nombre y ya es el modelo de datos.

## Ficha

- **Idea:** tu conocimiento son libros en una balda; sacas uno y se abre.
- **Momento propio:** el lomo que pulsas crece hasta ser la portada de su página.
- **Verbo de movimiento:** *sacar de la balda*. Lo que se puede pulsar sube un poco; lo que se suelta, se posa.
- **Captura:** la portada con los lomos, y el acceso con SHELLF escrito en seis libros.

## Sistema

- **El color solo significa tipo.** La interfaz es blanco y negro. Telas: cobalto `#2347d9` (código), verde `#0b7a4b` (comando), mostaza `#f4b41a` (nota), ciruela `#6d3486` (configuración), rosa `#f59ab5` (bookmark). Cada tela tiene una versión para texto e iconos que cumple AA.
- **Fondo** `#eff1f4`, **tinta** `#15171c`; en oscuro se invierten y las telas se mantienen.
- **Tipografía:** Archivo, una sola familia con eje de anchura. Estrecha y pesada en lomos y títulos, normal al leer. JetBrains Mono solo en el código.
- **Lomos en vertical de abajo arriba,** como se rotulan los libros en español.
- **Forma:** radio de 3 px, como una tapa. La balda es una línea gruesa de tinta, y todo se apoya en ella.
- **Móvil:** los libros se tumban y se apilan, con el título en horizontal.
- **Curva única:** `cubic-bezier(.2,.8,.2,1)`; 200 ms en controles, 450 ms al abrir un libro. El cambio de tema es la excepción: un círculo que crece desde su botón en 600 ms con `ease-in-out`, para que se vea recorrer la pantalla.

## Decisiones

- En reposo no se mueve nada: quien trabaja no necesita que la pantalla respire.
- Sin GSAP, WebGL, scroll suave ni pantalla de carga: CSS y View Transitions bastan. Sin soporte, la navegación es normal.
- Con movimiento reducido no hay animaciones y no se pierde contenido.
