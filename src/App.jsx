import './App.css'
import { lazy, Suspense } from 'react'
import { Navigate, Route, BrowserRouter, Routes } from 'react-router-dom'

import AdminRoute from './components/AdminRoute';
import UserRoute from './components/UserRoute';
import Carregando from './components/Carregando';
import { editorDoCliente } from './convite/disponivel';

// Cada página é um ficheiro à parte, carregado quando é aberta. O CSS do site entra primeiro
// (ver estilos-site.js); em desenvolvimento espera-se por ele, para a ordem ser a da versão final.
const estilos = () => import('./estilos-site');
const pagina = (carregar) => lazy(async () => {
  const css = estilos();
  if (import.meta.env.DEV) await css;
  const [, modulo] = await Promise.all([css, carregar()]);
  return modulo;
});
const daPagina = (carregar, nome) => pagina(() => carregar().then((m) => ({ default: m[nome] })));

const Home = pagina(() => import('./paginas/Home/Home'));
const Login = pagina(() => import('./paginas/Login/Login'));
const SignUp = pagina(() => import('./paginas/SignUp/SignUp'));
const ResetPassword = pagina(() => import('./paginas/resetPassword/resetPassword'));
const ManagerDashboard = pagina(() => import('./paginas/ManagerDashboard/ManagerDashboard'));
const AcceptManagerInvite = pagina(() => import('./paginas/AcceptManagerInvite/AcceptManagerInvite'));
const Impersonate = pagina(() => import('./paginas/Impersonate/Impersonate'));
const PrivacyPolicy = pagina(() => import('./paginas/Privacy-policy/Privacy-policy'));
const TermsOfService = pagina(() => import('./paginas/Terms-of-service/Terms-of-service'));
const NewDashboard = pagina(() => import('./paginas/NewDashboard/NewDashboard'));
const ConvidadosNew = pagina(() => import('./paginas/ConvidadosNew/ConvidadosNew'));
const MapaMesas = pagina(() => import('./mesas/MapaMesas'));

const editorRotas = () => import('./paginas/ConviteEditor/ConviteEditorRoutes');
const ConviteEditorRoute = daPagina(editorRotas, 'ConviteEditorRoute');
const TemplateEditorRoute = daPagina(editorRotas, 'TemplateEditorRoute');
const TemplateViewRoute = daPagina(editorRotas, 'TemplateViewRoute');

const adminRotas = () => import('./admin/AdminRotas');
const AdminRotas = daPagina(adminRotas, 'AdminRotas');
const AdminEntrar = daPagina(adminRotas, 'AdminEntrar');

// o convite do convidado não leva o CSS nem o código do site
const PublicInviteRoute = lazy(() => import('./paginas/ConviteEditor/PublicInviteRoute'));

function App() {

  return (
    <BrowserRouter>
      <Suspense fallback={<Carregando />}>
        <Routes>
          <Route path="/c/:slug" element={<PublicInviteRoute />} />

          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/criar-conta" element={<SignUp />} />
          <Route path="/reset-password/:token" element={<ResetPassword />} />
          <Route path="/manager-dashboard" element={<ManagerDashboard />} />
          <Route path="/manager/accept/:inviteToken" element={<AcceptManagerInvite />} />
          <Route path="/impersonate/:token" element={<Impersonate />} />
          <Route path="/privacy-policy" element={<PrivacyPolicy />} />
          <Route path="/terms-of-service" element={<TermsOfService />} />

          {/* Painel do cliente */}
          <Route path="/dashboard" element={<UserRoute><NewDashboard /></UserRoute>} />
          <Route path="/convidados" element={<UserRoute><ConvidadosNew /></UserRoute>} />
          <Route path="/mesas" element={<UserRoute><MapaMesas /></UserRoute>} />
          {/* fase 1: o editor do convite é só da equipa (admin); o cliente volta ao painel */}
          <Route path="/convite/editor" element={editorDoCliente ? <UserRoute><ConviteEditorRoute /></UserRoute> : <Navigate to="/dashboard" replace />} />
          <Route path="/modelos/:templateId/ver" element={<UserRoute><TemplateViewRoute /></UserRoute>} />

          {/* Equipa */}
          <Route path="/admin-login" element={<AdminEntrar />} />
          <Route path="/admin/*" element={<AdminRoute><AdminRotas /></AdminRoute>} />
          <Route path="/admin/convites/:eventoId" element={<AdminRoute><ConviteEditorRoute /></AdminRoute>} />
          <Route path="/admin/templates/:templateId" element={<AdminRoute><TemplateEditorRoute /></AdminRoute>} />
          <Route path="/admin/templates/:templateId/ver" element={<AdminRoute><TemplateViewRoute admin /></AdminRoute>} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}

export default App
