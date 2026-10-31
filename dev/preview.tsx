// Página de desenvolvimento (não entra no build): desenha um documento recebido por
// window.__renderInvite(doc, ctx). Usada para comparar convites importados com os originais
// e para gerar as miniaturas dos templates (scripts/gerar-miniaturas.ts).
import { createRoot } from 'react-dom/client';
import { migrateDocument } from '../src/convite/documento/migrations';
import type { InviteContext } from '../src/convite/documento/variables';
import { InviteRenderer } from '../src/convite/render/InviteRenderer';
import { captureThumbnail } from '../src/convite/editor/shell/thumbnail';

const root = createRoot(document.getElementById('root')!);

type Mode = 'preview' | 'live';
let renders = 0;
(window as unknown as { __renderInvite: (doc: unknown, ctx?: InviteContext, mode?: Mode, opcoes?: { noOpening?: boolean }) => void }).__renderInvite = (raw, ctx = {}, mode = 'preview', opcoes = {}) => {
  const doc = migrateDocument(raw);
  // chave nova a cada documento: o estado (ex.: capa aberta) não passa de um para o outro
  root.render(<InviteRenderer key={++renders} doc={doc} mode={mode} ctx={ctx} noOpening={opcoes.noOpening} />);
};
// miniatura feita no browser (a mesma do editor de templates), devolvida como data URL
(window as unknown as { __thumbnail: (doc: unknown, ctx?: InviteContext) => Promise<string> }).__thumbnail = async (raw, ctx = {}) => {
  const blob = await captureThumbnail(migrateDocument(raw), ctx);
  return new Promise((resolve) => { const r = new FileReader(); r.onload = () => resolve(String(r.result)); r.readAsDataURL(blob); });
};
document.body.dataset.ready = '1';
