// ============================================================================
// SECTION: KONFIGURASI VITE & BUNDLING ASET
// ============================================================================
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'



// Pengaturan build Vite: memisahkan output video ke folder dist/videos/ dan aset lain ke dist/assets/
export default defineConfig({
  plugins: [vue()],
  build: {
    rollupOptions: {
      output: {
        // Fungsi penentu subfolder output berdasarkan ekstensi file aset
        assetFileNames: (assetInfo) => {
          const fileName = assetInfo.names?.[0] ?? assetInfo.name ?? ''
          if (/\.(mp4|webm|mov)$/i.test(fileName)) {
            return 'videos/[name]-[hash][extname]'
          }
          return 'assets/[name]-[hash][extname]'
        }
      }
    }
  }
})
