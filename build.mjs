// Packs everything into one page: dist/index.html
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const r = await build({ entryPoints: ['src/main.js'], bundle: true, format: 'esm', write: false, target: 'es2022', charset: 'utf8', legalComments: 'inline' });
const js = r.outputFiles[0].text.replaceAll('</script', '<\\/script');
mkdirSync('dist', { recursive: true });
writeFileSync('dist/index.html', readFileSync('src/index.html', 'utf8').replace('/*APP*/', () => js));
console.log('dist/index.html', Math.round(js.length / 1024) + ' KB');
