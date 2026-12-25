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

export default defineConfig(({ mode }) => ({
  plugins: mode === 'echt' ? [realFilms] : [],
  base: './',
  server: { host: '127.0.0.1', port: 5173, strictPort: true },
  preview: { host: '127.0.0.1', port: 4173, strictPort: true },
  build: { target: 'es2020', chunkSizeWarningLimit: 1500 },
}));
