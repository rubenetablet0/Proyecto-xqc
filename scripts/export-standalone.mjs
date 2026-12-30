import { copyFile } from 'node:fs/promises';

await copyFile(
  new URL('../dist/index.html', import.meta.url),
  new URL('../index.html', import.meta.url)
);

console.log('Archivo autocontenido generado: index.html');
