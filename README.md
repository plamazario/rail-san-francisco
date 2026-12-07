# Rail San Francisco

Menú lateral angosto («rail») para **Vue 3**. Colapsado mide 56 px y muestra solo
íconos; al pasar el mouse se ensancha a 210 px y cada grupo abre un panel flotante con
sus entradas. Se puede fijar abierto, se maneja completo con el teclado y el panel se
posiciona con **CSS Anchor Positioning** y la **Popover API** del navegador: sin
librerías de posicionamiento ni `z-index` a mano.

> *English summary:* a collapsible navigation rail for Vue 3 with hover-intent
> flyout panels, pinning, full keyboard support and CSS Anchor Positioning. Zero
> runtime dependencies besides Vue. MIT licensed. Docs below are in Spanish; props,
> events and CSS variables are listed in tables that read the same in any language.

Nació como el menú principal del BackOffice de Transportes San Francisco (Chile) y se
publica como componente independiente. No contiene código de ninguna plantilla
comercial.

## Qué trae

- **Rail de 56 px que se ensancha a 210 px** al pasar el mouse, con transición suave.
- **Panel por grupo («flyout»)** con título, etiquetas de subgrupo y contadores.
- **Intención de hover**: al salir del rail el panel espera 250 ms a que el cursor
  llegue; pasar por encima de otro grupo no lo cambia salvo que el cursor se detenga
  140 ms. Así el movimiento en diagonal hacia el panel no lo cierra.
- **Modo flotante** (por defecto): al ensancharse por hover el rail pasa por encima del
  contenido sin empujarlo; fijado con el alfiler, sí lo empuja.
- **Fijado recordado** en `localStorage` (opcional).
- **Teclado completo**: tabindex itinerante, flechas, Inicio/Fin, flecha derecha o
  Enter para abrir un grupo, Escape o flecha izquierda para volver.
- **Activo por ruta**: marca la sección y la entrada cuyo prefijo de ruta es el más
  largo (`/cobros/bancos` gana sobre `/cobros`).
- **Contadores** («badges») en secciones, entradas y pie; pasan a «99+».
- **Tema por variables CSS**, con modo oscuro incluido.
- **Accesible**: `aria-current`, `aria-expanded`, `aria-haspopup`, `role="menu"`,
  contraste del activo cuidado (ver [docs/ARQUITECTURA.md](docs/ARQUITECTURA.md)) y
  respeto por `prefers-reduced-motion`.
- Sin dependencias en tiempo de ejecución salvo Vue. Unos 7 kB comprimido (JS y CSS).

## Instalación

Desde GitHub (todavía no está en npm):

```bash
npm install github:plamazario/rail-san-francisco
```

## Uso

```vue
<script setup>
import { ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { SfRail } from 'rail-san-francisco';
import 'rail-san-francisco/style.css';
import { LayoutDashboard, Truck, Map, Users, Settings } from '@lucide/vue';

const route = useRoute();
const router = useRouter();

const sections = [
  { id: 'inicio', label: 'Inicio', icon: LayoutDashboard, to: '/inicio' },
  {
    id: 'operacion', label: 'Operación', icon: Truck,
    items: [
      { label: 'Viajes del día', icon: Map, to: '/operacion/viajes', group: 'En curso' },
      { label: 'Personas', icon: Users, to: '/operacion/personas', group: 'Recursos' },
    ],
  },
];
const footer = [{ id: 'ajustes', label: 'Ajustes', icon: Settings, to: '/ajustes' }];
</script>

<template>
  <SfRail
    :sections="sections"
    :footer="footer"
    :brand="{ logo: '/logo.svg', text: 'Mi aplicación', to: '/inicio' }"
    :current-path="route.path"
    @navigate="(item) => item.to && router.push(item.to)"
  />
  <main class="contenido"><RouterView /></main>
</template>

<style>
/* El rail es fijo: el contenido se corre lo que el rail ocupa. */
@media (min-width: 1024px) {
  .contenido { padding-left: var(--sf-rail-pad); transition: padding-left 0.45s; }
}
</style>
```

El componente **no depende de vue-router**: recibe la ruta actual en `currentPath` y
avisa con `navigate`; tú decides cómo navegar. Los enlaces externos (`external: true`)
los abre él mismo en otra pestaña.

También se puede registrar global: `app.use(RailSanFrancisco)` deja disponible
`<SfRail>` en toda la app.

## Forma de los datos

**Sección** (cada elemento de `sections`):

| Campo | Tipo | Para qué |
|---|---|---|
| `id` | `string` | Identificador estable. Si falta, se arma con el `label`. |
| `label` | `string` | Texto visible y nombre accesible. |
| `icon` | componente | Ícono (por ejemplo, de `@lucide/vue`). Recibe `size`. |
| `to` | `string` | Ruta interna. Marca activo y viaja en `navigate`. |
| `href` | `string` | Enlace. Con `external: true` se abre en otra pestaña. |
| `external` | `boolean` | Abre `href` en una pestaña nueva (`noopener`). |
| `badge` | `number \| string` | Contador. `0`, `''` o `null` no se muestran. |
| `divider` | `true \| string` | Línea divisoria antes de la sección; si es texto, se muestra como título al expandir. |
| `items` | `Entrada[]` | Si tiene entradas, la sección es un **grupo** y abre panel. |

**Entrada** (cada elemento de `items`): `label`, `icon`, `to`, `href`, `external`,
`badge` y **`group`**: entradas seguidas con el mismo `group` quedan bajo un título de
subgrupo dentro del panel.

**Pie** (`footer`): igual que una sección simple, más `title` (tooltip) y
`badgeClass` (clase extra para el contador).

## Propiedades

| Propiedad | Tipo | Por defecto | Descripción |
|---|---|---|---|
| `sections` | `Array` | `[]` | Secciones del rail. |
| `footer` | `Array` | `[]` | Entradas fijas al pie. |
| `brand` | `Object` | `{}` | `{ logo, logoDark, text, to }`. |
| `version` | `String` | `''` | Texto chico al pie. |
| `versionDetail` | `String` | `''` | Tooltip de la versión. |
| `currentPath` | `String` | `''` | Ruta actual, para marcar lo activo. |
| `dark` | `Boolean` | `false` | Usa `brand.logoDark`. Los colores los ponen las variables CSS. |
| `floating` | `Boolean` | `true` | El hover ensancha el rail sin empujar el contenido. |
| `pinned` | `Boolean` | `undefined` | Fijado (`v-model:pinned`). Sin valor, lo maneja el componente. |
| `persistKey` | `String \| null` | `'sf-rail-pinned'` | Clave de `localStorage` del fijado. `null` = no guardar. |
| `rootVars` | `Boolean` | `true` | Escribe `--sf-rail-width` y `--sf-rail-pad` en `<html>`. |
| `labels` | `Object` | ver abajo | Textos accesibles: `nav`, `pin`, `unpin`. |

Textos por defecto de `labels`: `nav: 'Navegación principal'`,
`pin: 'Fijar el menú abierto'`, `unpin: 'Soltar el menú'`.

## Eventos

| Evento | Carga | Cuándo |
|---|---|---|
| `navigate` | la entrada | Clic o Enter en una entrada, sección simple, pie o marca. |
| `update:pinned` | `boolean` | Al apretar el alfiler. |
| `expand` | `boolean` | Cuando el rail se ensancha o se angosta. |

Métodos expuestos (con `ref`): `hideFlyout()` y `togglePin()`.

## Tema

Todo color sale de variables CSS. Redefínelas en `:root` (o en un ancestro) para
adaptarlo a tu marca:

| Variable | Uso |
|---|---|
| `--sf-rail-bg` | Fondo del rail. |
| `--sf-rail-overlay-bg` | Fondo del panel. |
| `--sf-rail-border` | Bordes y divisores. |
| `--sf-rail-text` | Texto principal y contenido del activo. |
| `--sf-rail-muted` | Texto secundario (títulos de sección, versión, entradas). |
| `--sf-rail-icon` | Íconos en reposo. |
| `--sf-rail-accent` | Acento: hover, activo, foco, contadores. |
| `--sf-rail-on-accent` | Texto sobre el acento (contadores). |
| `--sf-rail-flyout-head-bg` / `--sf-rail-flyout-head-text` | Cabecera del panel. |
| `--sf-rail-shadow` | Sombra del modo flotante. |
| `--sf-rail-font` | Tipografía. |
| `--sf-rail-speed` / `--sf-rail-ease` | Velocidad y curva de la transición. |
| `--sf-rail-radius` | Radio de esquinas. |
| `--sf-rail-z` | `z-index` del rail. |

El **modo oscuro** se activa con la clase `dark` o `data-theme="dark"` en un ancestro
(normalmente `<html>`). Las variables de salida `--sf-rail-width` (ancho visible) y
`--sf-rail-pad` (cuánto debe correrse el contenido) las escribe el componente.

## Pantallas chicas

Bajo 1024 px el rail se oculta: en un teléfono un rail fijo come la pantalla. Usa tu
propio menú móvil en ese ancho. El toque sí funciona en tabletas grandes: tocar un
grupo abre su panel.

## Navegadores

El panel usa **CSS Anchor Positioning** (Chrome y Edge 125+, Safari 26+, Firefox 147+)
y la **Popover API**. Donde falten, el componente mide con `getBoundingClientRect` y
muestra el panel con una clase propia, así que sigue funcionando.

## Demostración local

```bash
npm install
npm run dev      # abre la demostración
npm test         # pruebas (Vitest)
npm run build    # compila la librería en dist/
```

## Documentación

- [docs/ARQUITECTURA.md](docs/ARQUITECTURA.md): por qué cada temporizador, cómo se
  posiciona el panel y las decisiones de accesibilidad.
- [CHANGELOG.md](CHANGELOG.md): cambios por versión.
- [CONTRIBUTING.md](CONTRIBUTING.md): cómo proponer cambios.

## Licencia

[MIT](LICENSE) © 2026 Mario Plaza Araya.
