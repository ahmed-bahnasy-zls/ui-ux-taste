import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// GitHub Pages serves the site from /ui-ux-taste/, local dev from /.
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/ui-ux-taste/' : '/',
  plugins: [react()],
  server: { port: 5173 },
}));
