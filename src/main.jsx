import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { LanguageProvider } from './contexts/LanguageContext'
import { QueryClient,QueryClientProvider } from "@tanstack/react-query"
import { Toaster } from 'react-hot-toast'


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
