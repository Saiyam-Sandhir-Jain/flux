import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The component source tree predates the Vite migration and uses plain
// `.js` extensions for files containing JSX (App.js, ui.js, toolbar.js,
// etc). Renaming every file to `.jsx` would touch ~15 files for zero
// behavioral change, so instead esbuild is told to parse `.js` as JSX
// directly — same approach CRA's babel loader used implicitly.
export default defineConfig({
  plugins: [react()],
  esbuild: {
    loader: 'jsx',
    include: /src\/.*\.jsx?$/,
    exclude: [],
  },
  optimizeDeps: {
    esbuildOptions: {
      loader: { '.js': 'jsx' },
    },
  },
  server: {
    port: 3000,
    open: false,
  },
  build: {
    outDir: 'build',
  },
});
