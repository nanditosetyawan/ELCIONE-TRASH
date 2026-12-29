// ============================================================================
// SECTION: KONFIGURASI VITE & BUNDLING ASET
// ============================================================================
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'



// Pengaturan build Vite: base path GitHub Pages, injeksi CSP build-only, pemisahan chunk vendor, dan subfolder aset video
export default defineConfig({
  base: '/ELCIONE-TRASH/',
  plugins: [
    vue(),
    {
      name: 'elcione-build-csp',
      apply: 'build',
      transformIndexHtml(html) {
        const cspMeta =
          `  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'">`
        return html.replace(/(<meta name="viewport"[^>]*>)/i, `$1\n${cspMeta}`)
      }
    }
  ],
  build: {
    target: 'es2022',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          vue: ['vue'],
          gsap: ['gsap']
        },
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
