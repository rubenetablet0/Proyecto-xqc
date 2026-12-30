# Proyecto XQC

**El ratón del queso** es un juego HTML5 en el que ruedas sobre un queso gigante, saltas agujeros y recoges virutas para sumar puntos.

## Cómo jugar

- Usa **← →** o **A D** para moverte.
- Pulsa **Espacio**, **↑** o **W** para saltar.
- Pulsa **P** o **Escape** para pausar.
- En pantallas táctiles, usa los botones de la parte inferior.
- Cada viruta vale 10 puntos. Tienes tres vidas y la velocidad aumenta con el tiempo.

## Ejecutar

Abre `index.html` en un navegador o sirve la carpeta en local:

```bash
python3 -m http.server 8000
```

Después visita `http://localhost:8000`.

## Verificación

No hay dependencias externas. Con Node.js instalado:

```bash
npm run check
npm test
```
