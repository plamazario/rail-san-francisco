# Arquitectura y decisiones

Este documento explica **por qué** el rail funciona como funciona. Casi todo lo que
parece un detalle (un retardo, un doble cuadro de animación, un color neutro) salió de
un problema real visto en uso diario.

## Piezas

- `src/SfRail.vue`: el componente. Estado, temporizadores, teclado y posicionamiento.
- `src/sf-rail.css`: todo lo visual, gobernado por variables `--sf-rail-*`.
- `src/index.js`: exporta el componente y un plugin para registrarlo global.

El panel («flyout») es un hermano del `<aside>`, no un hijo: vive en la **capa
superior** del navegador (`popover="auto"`), así que ningún `overflow` ni `z-index` del
resto de la página lo puede tapar o recortar.

## Estados

- **Colapsado**: 56 px, solo íconos.
- **Expandido por hover**: 210 px mientras el cursor está encima.
- **Fijado**: 210 px siempre, por el alfiler.
- **Flotante** (`floating`, por defecto): expandido por hover, el rail pasa por encima
  del contenido y lleva sombra; el contenido no se mueve. Fijado, sí empuja. Para eso
  el componente escribe dos variables en `<html>`: `--sf-rail-width` (lo que el rail
  mide) y `--sf-rail-pad` (lo que el contenido debe correrse). Están separadas a
  propósito: sin eso, cada pasada del mouse movería toda la página.

## Intención de hover

### Gracia de 250 ms al salir del rail

El panel está pegado al rail (un píxel de solape), sin hueco. El clásico «triángulo de
intención» no sirve: al salir del rail el cursor ya está pasado el borde del panel.
Entonces, al salir del rail, el panel se queda abierto 250 ms esperando que el cursor
entre. Si entra, se cancela el cierre; si no, se cierra.

Además, el panel lleva un puente invisible de 20 px a su izquierda (`::before`) para
que el cursor no «muera» en la unión.

### Espera de 140 ms para cambiar de grupo

Con un panel abierto, el camino en diagonal hacia él cruza otros grupos del rail. Si
cada cruce cambiara el panel, sería imposible llegar. Por eso el cambio de grupo
espera 140 ms: si el cursor sigue de largo, el siguiente `mouseenter` cancela el
cambio. El primer panel se abre sin espera.

Lo mismo con las entradas simples intercaladas entre grupos: pasar por encima no
cierra el panel; detenerse 140 ms, sí. Y ese cierre es **solo del panel**: el cursor
sigue dentro del rail, así que el rail no se colapsa.

## Posicionamiento del panel

### CSS Anchor Positioning

Cada botón del rail declara un ancla propia (`anchor-name: --sf-rail-item-N`) y el
panel apunta a la del grupo abierto con `position-anchor`. El borde izquierdo lo ancla
el rail (`--sf-rail`). Si el panel no cabe hacia abajo, `@position-try` lo apoya al
fondo de la ventana. No hay `getBoundingClientRect` ni estimaciones de altura.

Por qué un ancla **por botón** y no una sola que se mueve: en Chrome, mover el mismo
`anchor-name` de un botón a otro no reposiciona el panel (su estilo no cambia y no se
vuelve a evaluar). Cambiar `position-anchor`, sí.

### El doble cuadro al cambiar de grupo

Chrome solo vuelve a evaluar las opciones de `@position-try` al **mostrar** el popover
(o al hacer scroll o cambiar el tamaño), no al cambiar `position-anchor`. Sin
intervenir, después de pasar por un grupo que necesitó apoyarse al fondo, los
siguientes quedaban desalineados. Cerrar y abrir en el mismo instante no alcanza, ni
forzar un reflow entre medio: hace falta que se **pinte** un cuadro con el panel
oculto. De ahí los dos `requestAnimationFrame` seguidos, con una bandera para que ese
cierre momentáneo no se confunda con un cierre real por clic afuera.

### Sin Anchor Positioning o sin Popover

Si el navegador no los tiene, el componente mide la posición del botón y del rail y
muestra el panel con una clase propia (`.sf-rail-flyout--fallback`). Funciona igual;
solo pierde la elegancia de no medir.

## Teclado

- En el rail, **un solo botón** está en el orden de tabulación (tabindex itinerante);
  las flechas mueven el foco, Inicio y Fin van a los extremos.
- Flecha derecha, Enter o espacio en un grupo abren el panel y llevan el foco a su
  primera entrada. El foco se mueve **recién cuando el panel se ve**: un elemento
  oculto no puede recibir foco.
- Dentro del panel, flechas, Inicio y Fin recorren; Escape o flecha izquierda cierran
  y devuelven el foco al botón del rail.
- Escape y el clic afuera también los resuelve el navegador (popover `auto`).

## Lo activo

Se marca la sección cuya entrada tiene el **prefijo de ruta más largo** que coincide
con `currentPath`. Así `/cobros/bancos` marca la sección que la contiene aunque otra
sección apunte a `/cobros`. Dentro del panel, igual: solo una entrada queda activa.

## Accesibilidad visual

- El contenido del botón activo va en el color de texto **neutro**, no en el acento:
  el acento sobre su propio tinte no llega al contraste 3:1 que pide WCAG 1.4.11 para
  elementos gráficos. El tinte y el borde ya identifican el activo.
- El foco se ve siempre (`:focus-visible` con contorno del acento).
- Con `prefers-reduced-motion` se apagan transiciones y animaciones.

## La marca que se desliza («blob»)

En vez de pintar un fondo de hover por botón, una sola capa se desliza al botón bajo
el cursor (en el rail y en el panel). Mientras el rail se ensancha o se angosta, la
capa se oculta 250 ms para no animarse hacia una posición que está cambiando.
