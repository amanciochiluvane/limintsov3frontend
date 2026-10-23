// Ligação entre as rotas da app e as páginas do editor de convites (em TypeScript).
import { useNavigate, useParams } from 'react-router-dom';
import { useCurrentUser } from '../../hooks/useEventos';
import { ConviteEditorPage } from '../../convite/pages/ConviteEditorPage';
import { TemplateEditorPage } from '../../convite/pages/TemplateEditorPage';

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
  return <TemplateEditorPage templateId={templateId === 'novo' ? null : Number(templateId)} onBack={() => navigate('/admin')} />;
}
