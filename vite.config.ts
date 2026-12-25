import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';

/** `--mode echt`: real films and posters (src/data/films.echt.ts) instead of the invented demo films. */
const realFilms: Plugin = {
  name: 'real-films',
  enforce: 'pre',
  resolveId(source, importer) {
    if (source === './films' && importer?.split('?')[0].endsWith('/src/data/demo.ts')) return fileURLToPath(new URL('./src/data/films.echt.ts', import.meta.url));
  },
};

/** The test version describes itself as such. */
const testPage: Plugin = {
  name: 'test-page',
  transformIndexHtml: (html) => html
    .replace(/<title>.*?<\/title>/, '<title>movie time · TEST</title>')
    .replace(/(name="claude:search" content=")[^"]*/, '$1movie time is a test version of a Dutch cinema app with real films and posters from TMDB: pick a film, compare example showings in Amsterdam, click a seat on the seat map and see the screen in 3D from that seat. Dark cinema look. Cinemas, times, prices and seats are examples; no tickets are sold.'),
};

export default defineConfig(({ mode }) => ({
  plugins: mode === 'echt' ? [realFilms, testPage] : [],
  base: './',
  server: { host: '127.0.0.1', port: 5173, strictPort: true },
  preview: { host: '127.0.0.1', port: 4173, strictPort: true },
  build: { target: 'es2020', chunkSizeWarningLimit: 1500 },
}));
