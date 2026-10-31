// Página que mostra um template do catálogo com os dados de exemplo, em ecrã inteiro.
// É aberta dentro de um iframe com a largura de um telemóvel (pré-visualização do catálogo),
// para a capa, as secções fixas e as alturas em "vh" se comportarem como num telemóvel real.
import { useEffect, useState } from 'react';
import { apiError, conviteApi } from '../api';
import { migrateDocument } from '../documento/migrations';
import { sampleContext } from '../documento/sample';
import type { InviteDoc } from '../documento/schema';
import { InviteRenderer } from '../render/InviteRenderer';

export function TemplateViewPage({ templateId, admin }: { templateId: number; admin: boolean }) {
  const [doc, setDoc] = useState<InviteDoc | null>(null);
  const [categoria, setCategoria] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = admin ? conviteApi.templateAdmin(templateId) : conviteApi.template(templateId);
    load.then((t) => { setCategoria(t.categoria); setDoc(migrateDocument(t.documento)); }).catch((e) => setError(apiError(e)));
  }, [templateId, admin]);

  if (error) return <p style={{ font: '14px Montserrat, sans-serif', color: '#555', textAlign: 'center', padding: 32 }}>{error}</p>;
  if (!doc) return null;
  return <InviteRenderer doc={doc} mode="preview" ctx={sampleContext(categoria)} />;
}
