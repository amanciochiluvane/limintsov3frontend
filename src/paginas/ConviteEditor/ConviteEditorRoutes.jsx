// Ligação entre as rotas da app e as páginas do editor de convites (em TypeScript).
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useCurrentUser } from '../../hooks/useEventos';
import { ConviteEditorPage } from '../../convite/pages/ConviteEditorPage';
import { TemplateEditorPage } from '../../convite/pages/TemplateEditorPage';
import { TemplateCatalogPage } from '../../convite/pages/TemplateCatalogPage';
import { TemplateViewPage } from '../../convite/pages/TemplateViewPage';

const CATALOGO = '/admin/catalogo-convites';

/** Editor do convite do evento do utilizador (ou de outro evento, para admin: /admin/convites/:eventoId). */
export function ConviteEditorRoute() {
  const navigate = useNavigate();
  const { eventoId: param } = useParams();
  const { data: currentUser } = useCurrentUser();
  const eventoId = param || currentUser?.user?.evento_id;
  if (!eventoId) return null;
  return <ConviteEditorPage eventoId={eventoId} onBack={() => navigate(param ? '/admin' : '/dashboard')} />;
}

export function TemplateEditorRoute() {
  const navigate = useNavigate();
  const { templateId } = useParams();
  return <TemplateEditorPage templateId={templateId === 'novo' ? null : Number(templateId)} onBack={() => navigate(CATALOGO)} />;
}

/** Catálogo de templates (admin). */
export function TemplateCatalogRoute() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  return (
    <TemplateCatalogPage
      importar={params.get('importar') === '1'}
      onImportarFechado={() => setParams({}, { replace: true })}
      onBack={() => navigate('/admin')}
      onEdit={(id) => navigate(`/admin/templates/${id}`)}
      onNew={() => navigate('/admin/templates/novo')}
    />
  );
}

/** Template com dados de exemplo, em ecrã inteiro (aberto num iframe na pré-visualização). */
export function TemplateViewRoute({ admin = false }) {
  const { templateId } = useParams();
  return <TemplateViewPage templateId={Number(templateId)} admin={admin} />;
}
