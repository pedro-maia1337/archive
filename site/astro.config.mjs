import { defineConfig } from 'astro/config';
import preact from '@astrojs/preact';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  redirects: { '/temas': '/temas/poemas/', '/leitura': '/indice/' },
  integrations: [preact()],
  vite: { plugins: [tailwindcss()] },
});
