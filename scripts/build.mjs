import { catalog, locales } from '../src/core.js';
import datos from '../public/data/items.json' with { type: 'json' };
import { mkdir, cp, copyFile, writeFile } from 'node:fs/promises';
await mkdir('dist', { recursive: true });
await cp('public', 'dist', { recursive: true });
await cp('src', 'dist/src', { recursive: true });
// El Worker solo necesita las recetas y los nombres regionales del mismo parche.
const objetos = catalog(datos.data, 'es_AR').map(({ id, name, from }) => ({ id, name, from }));
const ids = new Set(objetos.flatMap(({ id, from }) => [id, ...(from || [])]));
const nombres = Object.fromEntries(
  [...ids].map((id) => [
    id,
    Object.fromEntries(locales.map((region) => [region, datos.data[region].data[id].name])),
  ]),
);
await writeFile(
  'dist/data/duelo.json',
  JSON.stringify({ version: datos.version, objetos, nombres }),
);
await copyFile('index.html', 'dist/index.html');
console.log('Sitio compilado en dist/ sin dependencias externas.');
