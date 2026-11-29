import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// o CSS do site fica todo no mesmo ficheiro, pela ordem de src/estilos-site.js
const CSS_PROPRIO = /\/src\/(convite\/(?!painel\/)|admin\/|paginas\/EnvioManual\/|paginas\/AdminDashboard\/|index\.css|App\.css)/

// https://vite.dev/config/
export default defineConfig(({ command }) => ({
  plugins: [react()],
  resolve: {
    // o importador de convites lê a cópia CommonJS do react-icons/fa (no build fica num módulo à
    // parte, para as outras páginas não levarem os 1600 ícones). Em desenvolvimento o Vite servia-a
    // tal como está e o browser parava em "require is not defined": aí usa-se a versão normal.
    alias: command === 'serve' ? [{ find: /^(\.\.\/)+node_modules\/react-icons\/fa\/index\.js$/, replacement: 'react-icons/fa' }] : [],
  },
  // em desenvolvimento: bibliotecas que só se carregam quando se pedem (PDF e 3D do mapa de mesas).
  // Preparadas logo no arranque, o Vite não recarrega a página a meio ao descobri-las.
  optimizeDeps: {
    include: ['jspdf', 'svg2pdf.js', 'react-dom/server', 'three', 'three/addons/controls/OrbitControls.js', 'react-icons/fa'],
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: (id) => ((/\.css$/.test(id) && !CSS_PROPRIO.test(id)) || id.endsWith('/src/estilos-site.js') ? 'estilos-site' : undefined),
      },
    },
  },
}))
