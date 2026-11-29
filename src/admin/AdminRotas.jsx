// Rotas do painel admin, todas dentro da mesma moldura.
import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { usePacotes } from '../hooks/usePacotes';
import { AdminLayout } from './AdminLayout';
import { Entrar } from './paginas/Entrar';
import { Eventos } from './paginas/Eventos';
import { Aprovacoes, Gestores } from './paginas/Pessoas';
import { VisaoGeral } from './paginas/VisaoGeral';
import { Esqueleto } from './ui';

const Catalogo = lazy(() => import('../paginas/ConviteEditor/ConviteEditorRoutes').then((m) => ({ default: m.TemplateCatalogRoute })));
const EnvioManual = lazy(() => import('../paginas/EnvioManual/EnvioManualPage'));
const WhatsApp = lazy(() => import('../paginas/AdminDashboard/WhatsappTemplateManager'));

const Espera = ({ children }) => <Suspense fallback={<Esqueleto />}>{children}</Suspense>;

function PaginaWhatsApp() {
  const { data: pacotes = [] } = usePacotes();
  return <Espera><WhatsApp pacotes={pacotes} /></Espera>;
}

export function AdminRotas() {
  return (
    <Routes>
      <Route element={<AdminLayout />}>
        <Route index element={<VisaoGeral />} />
        <Route path="eventos/:eventoId?" element={<Eventos />} />
        <Route path="aprovacoes" element={<Aprovacoes />} />
        <Route path="gestores" element={<Gestores />} />
        <Route path="whatsapp" element={<PaginaWhatsApp />} />
        <Route path="envio-manual/*" element={<Espera><EnvioManual /></Espera>} />
        <Route path="catalogo-convites" element={<Espera><Catalogo /></Espera>} />
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Route>
    </Routes>
  );
}

export const AdminEntrar = Entrar;
