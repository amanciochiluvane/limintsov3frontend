// Primeiro passo: escolher um template do catálogo ou começar em branco.
import { useEffect, useMemo, useState } from 'react';
import { LuArrowLeft, LuFilePlus2, LuSearch } from 'react-icons/lu';
import { apiError, conviteApi, type TemplateResumo } from '../api';
import '../editor/editor.css';

export function TemplatePicker({ onPick, onBlank, onBack, busy }: {
  onPick: (t: TemplateResumo) => void;
  onBlank: () => void;
  onBack: () => void;
  busy: boolean;
}) {
  const [templates, setTemplates] = useState<TemplateResumo[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<string | null>(null);

  useEffect(() => { conviteApi.templates().then(setTemplates).catch((e) => { setError(apiError(e)); setTemplates([]); }); }, []);

  const categories = useMemo(() => [...new Set((templates ?? []).map((t) => t.categoria).filter(Boolean))] as string[], [templates]);
  const list = (templates ?? []).filter((t) =>
    (!cat || t.categoria === cat) && (!q || t.nome.toLowerCase().includes(q.toLowerCase()) || t.tags.some((g) => g.includes(q.toLowerCase())))
  );

  return (
    <div className="ed" style={{ display: 'block', overflow: 'auto', userSelect: 'auto' }}>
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

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 18 }}>
          <button className="ed-preset" disabled={busy} onClick={onBlank} style={{ minHeight: 360, display: 'grid', placeItems: 'center', borderStyle: 'dashed', background: 'var(--ed-surface)' }}>
            <div style={{ textAlign: 'center', color: 'var(--ed-text-2)' }}>
              <LuFilePlus2 size={30} />
              <div style={{ fontWeight: 600, marginTop: 10, color: 'var(--ed-text)' }}>Começar do zero</div>
              <div style={{ fontSize: 12.5, marginTop: 4 }}>Tela em branco com secções e elementos prontos</div>
            </div>
          </button>
          {list.map((t) => (
            <button key={t.id} className="ed-preset" disabled={busy} onClick={() => onPick(t)} style={{ background: 'var(--ed-surface)' }}>
              <div style={{ aspectRatio: '9 / 14', background: `var(--ed-bg) url("${t.thumbnail_url ?? ''}") top center / cover`, display: 'grid', placeItems: 'center', color: 'var(--ed-text-3)' }}>
                {!t.thumbnail_url && 'Sem miniatura'}
              </div>
              <div className="ed-preset-name" style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                <span>{t.nome}</span>{t.categoria && <span style={{ color: 'var(--ed-text-3)', fontWeight: 400 }}>{t.categoria}</span>}
              </div>
            </button>
          ))}
        </div>
        {templates === null && <div className="ed-empty">A carregar convites…</div>}
        {templates?.length === 0 && !error && <div className="ed-empty">Ainda não há templates no catálogo. Comece do zero.</div>}
        {error && <div className="ed-empty">Não foi possível carregar o catálogo: {error}</div>}
      </div>
    </div>
  );
}
