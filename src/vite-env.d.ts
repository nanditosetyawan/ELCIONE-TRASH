// ============================================================================
// SECTION: DEKLARASI TIPE VITE & MODUL KOMPONEN VUE (.vue)
// ============================================================================
/// <reference types="vite/client" />



// Mengenalkan import modul *.vue ke TypeScript language server
declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  const component: DefineComponent<Record<string, never>, Record<string, never>, unknown>
  export default component
}
