import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// o CSS do site fica todo no mesmo ficheiro, pela ordem de src/estilos-site.js
const CSS_PROPRIO = /\/src\/(convite\/(?!painel\/)|admin\/|paginas\/EnvioManual\/|paginas\/AdminDashboard\/|index\.css|App\.css)/

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: (id) => ((/\.css$/.test(id) && !CSS_PROPRIO.test(id)) || id.endsWith('/src/estilos-site.js') ? 'estilos-site' : undefined),
      },
    },
  },
})
