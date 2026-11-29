// Convite público (/c/:slug?token=...). Ficheiro à parte para o convidado não descarregar o editor.
import { useParams, useSearchParams } from 'react-router-dom';
import { PublicInvitePage } from '../../convite/pages/PublicInvitePage';

export default function PublicInviteRoute() {
  const { slug } = useParams();
  const [params] = useSearchParams();
  return <PublicInvitePage slug={slug} token={params.get('token')} />;
}
