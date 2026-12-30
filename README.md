# Proyecto XQC

**El ratón del queso 3D** es un juego con Three.js y física real con Cannon-es. El ratón rueda sobre un queso gigante con agujeros, salta, recoge cubos de queso y cae si se sale de la plataforma.

## Jugar sin servidor

Abre directamente el **`index.html`** de la raíz con Chrome, Edge o Firefox. Ese archivo incluye el CSS, JavaScript, Three.js y la física; no necesita instalaciones ni una dirección local.

## Desarrollo

```bash
npm install
npm run dev
```

Para regenerar el `index.html` autocontenido:

```bash
npm run build
```

## Controles

- **WASD** o **flechas:** rodar en cuatro direcciones.
- **Espacio:** saltar.
- **P** o **Escape:** pausar.
- En pantallas táctiles, usa los botones de movimiento y **Salto**.

## Verificación

```bash
npm run check
npm test
npm run build
```
