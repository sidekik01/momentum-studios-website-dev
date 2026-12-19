import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        home: fileURLToPath(new URL('./index.html', import.meta.url)),
        services: fileURLToPath(new URL('./services.html', import.meta.url)),
        clean: fileURLToPath(new URL('./clean/index.html', import.meta.url)),
      },
    },
  },
});
