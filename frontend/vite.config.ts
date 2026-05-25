import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss() // Menyuntikkan engine kompilasi Tailwind v4 ke dalam Vite
  ],
  server: {
    port: 5173,
    host: true
  }
});