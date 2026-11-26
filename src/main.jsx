import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { LanguageProvider } from './contexts/LanguageContext'
import { QueryClient,QueryClientProvider } from "@tanstack/react-query"
import { Toaster } from 'react-hot-toast'


// depois de uma nova versão, os ficheiros antigos deixam de existir: recarrega uma vez
window.addEventListener('vite:preloadError', (e) => {
  try {
    if (Date.now() - Number(sessionStorage.getItem('recarregado') || 0) < 60_000) return;
    sessionStorage.setItem('recarregado', String(Date.now()));
  } catch { return; }
  e.preventDefault();
  window.location.reload();
});

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60, 
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
      refetchInterval: false,
      retry: 2,
    },
  },
});

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <LanguageProvider>
      <QueryClientProvider client={queryClient}>

        <Toaster
  position="bottom-right"
  reverseOrder={false}
/>
          <App/>
      </QueryClientProvider>
        
    </LanguageProvider>
  </StrictMode>,
)
