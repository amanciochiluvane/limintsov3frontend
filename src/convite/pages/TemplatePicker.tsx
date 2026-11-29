// Primeiro passo: escolher um template do catálogo ou começar em branco.
import { useEffect, useMemo, useState } from 'react';
import { LuArrowLeft, LuEye, LuFilePlus2, LuSearch, LuSparkles } from 'react-icons/lu';
import { apiError, conviteApi, type TemplateResumo } from '../api';
import { TemplatePreviewModal } from './TemplatePreviewModal';
import '../editor/editor.css';
import './catalog.css';

export function TemplatePicker({ eventoId, onPick, onBlank, onBack, busy }: {
  /** Evento do convite: a lista mostra só os modelos do seu pacote. */
  eventoId?: number | string;
  onPick: (t: TemplateResumo) => void;
  onBlank: () => void;
  onBack: () => void;
  busy: boolean;
}) {
  const [templates, setTemplates] = useState<TemplateResumo[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<string | null>(null);
  const [preview, setPreview] = useState<TemplateResumo | null>(null);

  useEffect(() => { conviteApi.templates({ evento: eventoId }).then(setTemplates).catch((e) => { setError(apiError(e)); setTemplates([]); }); }, [eventoId]);

  const categories = useMemo(() => [...new Set((templates ?? []).map((t) => t.categoria).filter(Boolean))] as string[], [templates]);
  const list = (templates ?? []).filter((t) =>
    (!cat || t.categoria === cat) && (!q || t.nome.toLowerCase().includes(q.toLowerCase()) || t.tags.some((g) => g.includes(q.toLowerCase())))
  );

  return (
    <div className="ed ed-screen">
      <div style={{ maxWidth: 1160, margin: '0 auto', padding: '24px 20px 64px' }}>
        <button className="ed-btn ghost" onClick={onBack}><LuArrowLeft size={16} /> Voltar</button>
        <h1 style={{ fontSize: 28, margin: '20px 0 6px', letterSpacing: '-.02em' }}>Escolha o ponto de partida</h1>
        <p style={{ color: 'var(--ed-text-2)', margin: '0 0 24px', fontSize: 15 }}>Comece com um dos nossos convites e personalize tudo — textos, cores, fotos e decorações.</p>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', marginBottom: 20 }}>
          <div className="ed-search" style={{ margin: 0, flex: '1 1 260px', maxWidth: 360, height: 40 }}>
            <LuSearch size={16} /><input placeholder="Procurar convites…" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <div className="ed-seg" style={{ flexWrap: 'wrap' }}>
            <button className={!cat ? 'on' : ''} onClick={() => setCat(null)}>Todos</button>
            {categories.map((c) => <button key={c} className={cat === c ? 'on' : ''} onClick={() => setCat(c)}>{c}</button>)}
          </div>
        </div>

        <div className="cat-grid">
          <button className="ed-preset" disabled={busy} onClick={onBlank} style={{ minHeight: 360, display: 'grid', placeItems: 'center', borderStyle: 'dashed', background: 'var(--ed-surface)', borderRadius: 16 }}>
            <div style={{ textAlign: 'center', color: 'var(--ed-text-2)' }}>
              <LuFilePlus2 size={30} />
              <div style={{ fontWeight: 600, marginTop: 10, color: 'var(--ed-text)' }}>Começar do zero</div>
              <div style={{ fontSize: 12.5, marginTop: 4 }}>Tela em branco com secções e elementos prontos</div>
            </div>
          </button>
          {list.map((t) => (
            <article key={t.id} className="cat-card">
              <button className="cat-thumb" disabled={busy} onClick={() => setPreview(t)} aria-label={`Ver ${t.nome}`}>
                {t.thumbnail_url
                  ? <img src={t.thumbnail_url} alt="" loading="lazy" draggable={false} />
                  : <span className="cat-thumb-empty">Sem miniatura</span>}
              </button>
              <div className="cat-card-body">
                <div className="cat-card-title" title={t.nome}>{t.nome}</div>
                <div className="cat-card-meta"><span>{t.categoria ?? ''}</span></div>
                <div className="cat-card-actions">
                  <button className="ed-btn sm ghost" disabled={busy} onClick={() => setPreview(t)}><LuEye size={14} /> Ver</button>
                  <button className="ed-btn sm primary" disabled={busy} onClick={() => onPick(t)}>Usar</button>
                </div>
              </div>
            </article>
          ))}
        </div>
        {templates === null && <div className="ed-empty">A carregar convites…</div>}
        {templates?.length === 0 && !error && <div className="ed-empty">Ainda não há templates no catálogo. Comece do zero.</div>}
        {error && <div className="ed-empty">Não foi possível carregar o catálogo: {error}</div>}
      </div>

      {preview && (
        <TemplatePreviewModal src={`/modelos/${preview.id}/ver`} title={preview.nome} subtitle={preview.categoria} onClose={() => setPreview(null)}>
          <p className="cat-note muted">
            Os nomes, a data e o local que vê são de exemplo: no seu convite aparecem os do seu evento.
            Depois pode mudar tudo — textos, cores, fotografias e decorações.
          </p>
          <button className="ed-btn primary block" disabled={busy} onClick={() => onPick(preview)}>
            <LuSparkles size={15} /> Usar este modelo
          </button>
        </TemplatePreviewModal>
      )}
    </div>
  );
}
