// Página de desenvolvimento (não entra no build): desenha um documento recebido por
// window.__renderInvite(doc, ctx). Usada para comparar convites importados com os originais.
import { createRoot } from 'react-dom/client';
import { migrateDocument } from '../src/convite/documento/migrations';
import type { InviteContext } from '../src/convite/documento/variables';
import { InviteRenderer } from '../src/convite/render/InviteRenderer';

const root = createRoot(document.getElementById('root')!);

(window as unknown as { __renderInvite: (doc: unknown, ctx?: InviteContext) => void }).__renderInvite = (raw, ctx = {}) => {
  const doc = migrateDocument(raw);
  root.render(<InviteRenderer doc={doc} mode="preview" ctx={ctx} />);
};
document.body.dataset.ready = '1';
