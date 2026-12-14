import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
export default defineConfig({ base: './', plugins: [vue(), tailwindcss()], build: { rollupOptions: { output: { manualChunks: { 'firebase-auth': ['firebase/auth'], 'firebase-data': ['firebase/firestore'] } } } } })
