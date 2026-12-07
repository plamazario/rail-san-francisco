# Cambios

Todos los cambios notables de este proyecto se anotan acá. El formato sigue
[Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y el proyecto usa
[Versionado Semántico](https://semver.org/lang/es/).

## [Sin publicar]

## [0.1.0] - 2026-12-03

### Agregado

- Primera versión pública, extraída del menú principal del BackOffice de Transportes
  San Francisco y separada de todo lo propio de ese sistema (API, avisos en vivo,
  contadores, plantilla visual).
- Componente `<SfRail>`: rail de 56 px que se ensancha a 210 px, panel por grupo con
  subgrupos y contadores, pie fijo, marca y versión.
- Intención de hover: 250 ms de gracia al salir del rail y 140 ms de espera para
  cambiar de grupo.
- Modo flotante, fijado con alfiler (`v-model:pinned`) recordado en `localStorage`.
- Teclado completo con tabindex itinerante.
- Posicionamiento del panel con CSS Anchor Positioning y Popover API, con respaldo
  medido para navegadores que no los tengan.
- Tema por variables `--sf-rail-*` con modo oscuro.
- Demostración (`npm run dev`) y 13 pruebas con Vitest.

[Sin publicar]: https://github.com/plamazario/rail-san-francisco/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/plamazario/rail-san-francisco/releases/tag/v0.1.0
