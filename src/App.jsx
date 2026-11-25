import './App.css'
import { lazy, Suspense } from 'react'
import { Route, BrowserRouter, Routes } from 'react-router-dom'

import Login from './paginas/Login/Login';
import SignUp from './paginas/SignUp/SignUp';
import AdminRoute from './components/AdminRoute';
import './estilos-partilhados.css';
import ResetPassword from './paginas/resetPassword/resetPassword';
import UserRoute from './components/UserRoute';

import Home from './paginas/Home/Home';
import DashboardCasamentos from './paginas/DashboardCasamentos/DashboardCasamentos';
import ManagerDashboard from './paginas/ManagerDashboard/ManagerDashboard';
import AcceptManagerInvite from './paginas/AcceptManagerInvite/AcceptManagerInvite';
import Impersonate from './paginas/Impersonate/Impersonate';
import PrivacyPolicy from './paginas/Privacy-policy/Privacy-policy';
import TermsOfService from './paginas/Terms-of-service/Terms-of-service';
import NewDashboard from './paginas/NewDashboard/NewDashboard';
import ConvidadosNew from './paginas/ConvidadosNew/ConvidadosNew';

import EventFloorPlan from './paginas/Mesas/Eventfloorplan';

import Crystalv14 from './paginas/Templates/Crystal/Crystal-V1/crystalv14';
import CrystalV2 from './paginas/Templates/Crystal/Crystal-V2/CrystalV2';
import CrystalV3 from "./paginas/Templates/Crystal/Crystal-V3/CrystalV3"
import CrystalV4 from './paginas/Templates/Crystal/Crystal-V4/CrystalV4';


// Editor de convites e convite público: carregados só quando são abertos
const editorRoutes = () => import('./paginas/ConviteEditor/ConviteEditorRoutes');
const ConviteEditorRoute = lazy(() => editorRoutes().then((m) => ({ default: m.ConviteEditorRoute })));
const TemplateEditorRoute = lazy(() => editorRoutes().then((m) => ({ default: m.TemplateEditorRoute })));
const TemplateViewRoute = lazy(() => editorRoutes().then((m) => ({ default: m.TemplateViewRoute })));
// Painel admin: só é carregado pela equipa
const adminRotas = () => import('./admin/AdminRotas');
const AdminRotas = lazy(() => adminRotas().then((m) => ({ default: m.AdminRotas })));
const AdminEntrar = lazy(() => adminRotas().then((m) => ({ default: m.AdminEntrar })));
const PublicInviteRoute = lazy(() => import('./paginas/ConviteEditor/PublicInviteRoute'));

function App() {

  return (
    <>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/convidados" element={<UserRoute><ConvidadosNew /></UserRoute>} />
          <Route path='/criar-conta' element={<SignUp />} />
          <Route path="/admin-login" element={<Suspense fallback={null}><AdminEntrar /></Suspense>} />
          <Route path="/reset-password/:token" element={<ResetPassword />} />
          <Route path='/manager-dashboard' element={<ManagerDashboard />} />
          <Route path="/admin/*" element={<AdminRoute><Suspense fallback={null}><AdminRotas /></Suspense></AdminRoute>} />

          <Route path="/manager/accept/:inviteToken" element={<AcceptManagerInvite />} />
          <Route path="/impersonate/:token" element={<Impersonate />} />
          <Route path="/privacy-policy" element={<PrivacyPolicy />} />
          <Route path="/terms-of-service" element={<TermsOfService />} />
          <Route path="/dashboard" element={<UserRoute><NewDashboard /></UserRoute>} />
          <Route path='/mesas' element={<UserRoute><EventFloorPlan /></UserRoute>} />

          {/* Editor de convites */}
          <Route path="/convite/editor" element={<UserRoute><Suspense fallback={null}><ConviteEditorRoute /></Suspense></UserRoute>} />
          <Route path="/admin/convites/:eventoId" element={<AdminRoute><Suspense fallback={null}><ConviteEditorRoute /></Suspense></AdminRoute>} />
          <Route path="/admin/templates/:templateId" element={<AdminRoute><Suspense fallback={null}><TemplateEditorRoute /></Suspense></AdminRoute>} />
          <Route path="/admin/templates/:templateId/ver" element={<AdminRoute><Suspense fallback={null}><TemplateViewRoute admin /></Suspense></AdminRoute>} />
          <Route path="/modelos/:templateId/ver" element={<UserRoute><Suspense fallback={null}><TemplateViewRoute /></Suspense></UserRoute>} />
          <Route path="/c/:slug" element={<Suspense fallback={null}><PublicInviteRoute /></Suspense>} />

        </Routes>
      </BrowserRouter>
    </>
  )
}

export default App
