# Cómo contribuir

Gracias por querer mejorar Rail San Francisco.

## Antes de empezar

- Para un error, abre un *issue* con los pasos para reproducirlo, el navegador y su
  versión. Si es de posición del panel o de hover, una captura o un video corto ayuda
  mucho.
- Para una función nueva, abre primero un *issue* y conversemos el alcance: el
  componente quiere seguir siendo chico y sin dependencias.

## Entorno

```bash
npm install
npm run dev     # demostración con recarga en caliente
npm test        # pruebas
npm run build   # librería en dist/
```

## Reglas del código

- **Sin dependencias en tiempo de ejecución** salvo Vue.
- **Ningún color fijo en el componente**: todo color va por una variable `--sf-rail-*`
  con su valor en `src/sf-rail.css`, en los dos temas.
- **Cada temporizador o truco de posicionamiento lleva su porqué** en un comentario y
  en `docs/ARQUITECTURA.md`. Son decisiones medidas; sin el porqué, alguien las
  «simplifica» y rompe el hover.
- **Toda corrección lleva su prueba**, y la prueba tiene que caer si se revierte la
  corrección (pruébalo antes de abrir el *pull request*).
- Lo que se ve se prueba también en la demostración, con mouse y con teclado, en tema
  claro y oscuro.
- Textos y comentarios en español neutro.

## *Pull requests*

1. Una rama por cambio, con un nombre que lo describa.
2. `npm test` y `npm run build` sin errores.
3. Una línea en `CHANGELOG.md`, bajo «Sin publicar».
4. Describe qué cambia, por qué y cómo lo probaste.

Al contribuir aceptas que tu aporte se publique bajo la [licencia MIT](LICENSE) del
proyecto.
