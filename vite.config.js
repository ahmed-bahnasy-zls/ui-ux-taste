import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// GitHub Pages serves the site from /ui-ux-taste/, local dev from /.
export default defineConfig(async ({ command }) => ({
  base: command === 'build' ? '/ui-ux-taste/' : '/',
  plugins: [react(), command === 'serve' && (await import('./server/plugin.mjs')).default()],
  server: { port: 5173 },
}));
