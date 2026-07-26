import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  
  base: process.env.NODE_ENV === 'production' ? '/Jungle_Trachery/' : '/',

  root: './src',

  publicDir: '../public',

  build: {
    outDir: '../dist',
    emptyOutDir: true
  }
});
