// Cartão do convite feito no editor, para o painel do cliente e para os detalhes do evento no admin:
// estado (por criar, rascunho, publicado, alterações por publicar) e acesso ao editor.
// No admin também liga/desliga o editor para o cliente.
import { useCallback, useEffect, useState } from 'react';
import { LuExternalLink, LuPenLine, LuSparkles } from 'react-icons/lu';
import { apiError, conviteApi, type ConviteDTO, type EventoContexto } from '../api';
import { editorDoCliente } from '../disponivel';
import './painel.css';

type Estado = 'por_criar' | 'rascunho' | 'publicado' | 'alteracoes';

const TEXT = {
  pt: {
    title: 'Convite digital',
    subtitle: 'Desenhe o seu convite com os nossos modelos: textos, cores, fotografias e decorações.',
    por_criar: 'Por criar',
    rascunho: 'Rascunho',
    publicado: 'Publicado',
    alteracoes: 'Alterações por publicar',
    criar: 'Criar o meu convite',
    continuar: 'Continuar a editar',
    ver: 'Ver convite',
    publicadoEm: (d: string) => `Publicado a ${d}`,
    guardadoEm: (d: string) => `Guardado a ${d}`,
    porPublicar: 'Os convidados ainda veem a versão anterior: publique para atualizar.',
    erro: 'Não foi possível carregar o convite.',
  },
  en: {
    title: 'Digital invitation',
    subtitle: 'Design your invitation from our templates: texts, colours, photos and decorations.',
    por_criar: 'Not created',
    rascunho: 'Draft',
    publicado: 'Published',
    alteracoes: 'Unpublished changes',
    criar: 'Create my invitation',
    continuar: 'Continue editing',
    ver: 'View invitation',
    publicadoEm: (d: string) => `Published on ${d}`,
    guardadoEm: (d: string) => `Saved on ${d}`,
    porPublicar: 'Guests still see the previous version: publish to update it.',
    erro: 'Could not load the invitation.',
  },
};

function estadoDe(c: ConviteDTO | null): Estado {
  if (!c) return 'por_criar';
  if (!c.publicado_em) return 'rascunho';
  // guardar depois de publicar deixa alterações por publicar (margem para a própria publicação)
  return new Date(c.updated_at).getTime() - new Date(c.publicado_em).getTime() > 5000 ? 'alteracoes' : 'publicado';
}

const fmt = (iso: string, lang: 'pt' | 'en') =>
  new Date(iso).toLocaleString(lang === 'pt' ? 'pt-PT' : 'en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

/** Painel do cliente: só aparece quando o admin ativou o editor para o evento. */
export function ConviteEditorCard({ eventoId, language = 'pt', onOpen }: {
  eventoId: number | string;
  language?: 'pt' | 'en';
  onOpen: () => void;
}) {
  const t = TEXT[language];
  const [data, setData] = useState<{ convite: ConviteDTO | null } | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    conviteApi.doEvento(eventoId).then(setData).catch(() => setError(true));
  }, [eventoId]);

  if (error) return <section className="pce-card"><p className="pce-muted">{t.erro}</p></section>;
  if (!data) return <section className="pce-card pce-loading" aria-busy="true" />;
  const estado = estadoDe(data.convite);
  const c = data.convite;

  return (
    <section className="pce-card">
      <div className="pce-head">
        <span className="pce-icon"><LuSparkles size={18} /></span>
        <div className="pce-head-text">
          <h3>{t.title}</h3>
          <span className={`pce-badge pce-${estado}`}>{t[estado]}</span>
        </div>
      </div>
      {estado === 'por_criar' && <p className="pce-muted">{t.subtitle}</p>}
      {c?.publicado_em && <p className="pce-muted">{t.publicadoEm(fmt(c.publicado_em, language))}</p>}
      {estado === 'rascunho' && c && <p className="pce-muted">{t.guardadoEm(fmt(c.updated_at, language))}</p>}
      {estado === 'alteracoes' && <p className="pce-warn">{t.porPublicar}</p>}
      <div className="pce-actions">
        <button className="pce-btn primary" onClick={onOpen}>
          <LuPenLine size={15} /> {estado === 'por_criar' ? t.criar : t.continuar}
        </button>
        {c?.publicado_em && (
          <a className="pce-btn" href={c.url_publica} target="_blank" rel="noopener noreferrer">
            <LuExternalLink size={15} /> {t.ver}
          </a>
        )}
      </div>
    </section>
  );
}

/** Detalhes do evento no admin: ligar o editor para o cliente e abrir o editor do evento. */
export function ConviteEditorAdminCard({ eventoId, onOpen }: { eventoId: number | string; onOpen: () => void }) {
  const [data, setData] = useState<{ convite: ConviteDTO | null; evento: EventoContexto } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    conviteApi.doEvento(eventoId).then(setData).catch((e) => setError(apiError(e)));
  }, [eventoId]);
  useEffect(load, [load]);

  const toggle = async () => {
    if (!data) return;
    setSaving(true);
    try {
      const r = await conviteApi.ativarEditor(eventoId, !data.evento.editorAtivo);
      setData({ ...data, evento: { ...data.evento, editorAtivo: r.editor_ativo } });
    } catch (e) {
      setError(apiError(e));
    } finally {
      setSaving(false);
    }
  };

  if (error) return <section className="pce-card"><p className="pce-warn">{error}</p></section>;
  if (!data) return <section className="pce-card pce-loading" aria-busy="true" />;
  const estado = estadoDe(data.convite);
  const ativo = !!data.evento.editorAtivo;
  const c = data.convite;

  return (
    <section className="pce-card">
      <div className="pce-head">
        <span className="pce-icon"><LuSparkles size={18} /></span>
        <div className="pce-head-text">
          <h3>Convite no editor</h3>
          <span className={`pce-badge pce-${estado}`}>{TEXT.pt[estado]}</span>
        </div>
      </div>

      {editorDoCliente ? (
        <label className="pce-switch-row">
          <span>
            <strong>Cliente pode usar o editor</strong>
            <small>{ativo ? 'O cliente vê o editor no painel.' : 'O cliente não vê o editor; o convite continua o atual.'}</small>
          </span>
          <button className={`pce-switch${ativo ? ' on' : ''}`} role="switch" aria-checked={ativo} disabled={saving} onClick={toggle} />
        </label>
      ) : (
        <p className="pce-muted">Nesta fase só a equipa vê e edita o convite no editor; o cliente não tem acesso ao editor.</p>
      )}

      <dl className="pce-facts">
        <dt>Convite que os convidados abrem</dt>
        <dd>{data.evento.conviteModo === 'editor' ? 'Feito no editor' : 'Link externo (WordPress)'}</dd>
        {c?.publicado_em && (<><dt>Última publicação</dt><dd>{fmt(c.publicado_em, 'pt')}</dd></>)}
      </dl>
      {estado === 'alteracoes' && <p className="pce-warn">Há alterações guardadas que os convidados ainda não veem.</p>}

      <div className="pce-actions">
        <button className="pce-btn primary" onClick={onOpen}><LuPenLine size={15} /> {c ? 'Abrir editor' : 'Criar no editor'}</button>
        {c?.publicado_em && (
          <a className="pce-btn" href={c.url_publica} target="_blank" rel="noopener noreferrer"><LuExternalLink size={15} /> Ver convite</a>
        )}
      </div>
    </section>
  );
}
