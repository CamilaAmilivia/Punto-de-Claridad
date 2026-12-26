import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  // Cambiar por el dominio real antes de publicar: arma las URLs para redes sociales.
  site: 'https://example.com',
  integrations: [react()],
  build: { inlineStylesheets: 'always' },
  vite: { plugins: [tailwindcss()] },
});
