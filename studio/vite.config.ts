import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { openDramaPlugin } from './vite-plugin-opendrama.mjs';

export default defineConfig({
  plugins: [react(), openDramaPlugin()],
  server: {
    host: '127.0.0.1',
    port: 5178,
    strictPort: true,
  },
});
