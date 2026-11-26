// Painel de tema: cores e fontes partilhadas por todo o convite.
import { useEffect, useState } from 'react';
import { LuTrash2 } from 'react-icons/lu';
import type { SavedStyle, Theme } from '../../documento/schema';
import { deleteSavedStyle, renameSavedStyle, setTheme } from '../state/ops';
import { useEditor, useEditorStore } from '../state/store';
import { ColorField, FontField, Group, Row } from '../inspector/controls';
import { useGoogleFonts } from '../../render/fonts';

const PALETTES: { name: string; colors: Theme['colors'] }[] = [
  { name: 'Dourado clássico', colors: { primary: '#9c7c4e', secondary: '#2f3b2f', accent: '#c9a96e', text: '#3a3a3a', muted: '#8a8580', background: '#fbf8f3' } },
  { name: 'Verde sálvia', colors: { primary: '#5f7161', secondary: '#2c3a2e', accent: '#a3b18a', text: '#2f2f2f', muted: '#7d8a7f', background: '#f4f6f0' } },
  { name: 'Rosa antigo', colors: { primary: '#b5838d', secondary: '#6d6875', accent: '#e5989b', text: '#3d3437', muted: '#9a8b8f', background: '#fdf6f5' } },
  { name: 'Azul noite', colors: { primary: '#1d3557', secondary: '#0b1a2e', accent: '#c9a96e', text: '#1f2933', muted: '#6b7785', background: '#f7f8fa' } },
  { name: 'Terracota', colors: { primary: '#b5654a', secondary: '#4a2c21', accent: '#e0a96d', text: '#3b2a24', muted: '#8f7a70', background: '#fbf3ec' } },
  { name: 'Preto e branco', colors: { primary: '#111111', secondary: '#000000', accent: '#9a9a9a', text: '#222222', muted: '#777777', background: '#ffffff' } },
  { name: 'Lavanda', colors: { primary: '#7b6d8d', secondary: '#3c3450', accent: '#c3b1e1', text: '#2e2a35', muted: '#8d8796', background: '#f8f6fc' } },
  { name: 'Bordeaux', colors: { primary: '#7b2d3b', secondary: '#3a1219', accent: '#c9a96e', text: '#2d2224', muted: '#8a7a7d', background: '#fbf7f5' } },
];

const FONT_PAIRS: { name: string; fonts: Theme['fonts'] }[] = [
  { name: 'Clássico', fonts: { heading: 'Cormorant Garamond', body: 'Montserrat', script: 'Great Vibes' } },
  { name: 'Romântico', fonts: { heading: 'Playfair Display', body: 'Lato', script: 'Parisienne' } },
  { name: 'Elegante', fonts: { heading: 'Cinzel', body: 'Raleway', script: 'Pinyon Script' } },
  { name: 'Moderno', fonts: { heading: 'Marcellus', body: 'Jost', script: 'Allura' } },
  { name: 'Delicado', fonts: { heading: 'EB Garamond', body: 'Nunito Sans', script: 'Alex Brush' } },
];

const LABELS: Record<keyof Theme['colors'], string> = { primary: 'Principal', secondary: 'Secundária', accent: 'Destaque', text: 'Texto', muted: 'Suave', background: 'Fundo' };

export function ThemePanel() {
  const store = useEditorStore();
  const theme = useEditor((s) => s.doc.theme);
  const set = (t: Theme) => setTheme(store.getState().ydoc, t);
  useGoogleFonts(FONT_PAIRS.map((p) => p.fonts.script));

  return (
    <>
      <div className="ed-panel-head">Tema</div>
      <div className="ed-panel-body">
        <Group title="Paletas">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            {PALETTES.map((p) => (
              <button key={p.name} className="ed-preset" onClick={() => set({ ...theme, colors: p.colors })} style={{ padding: 8 }}>
                <div style={{ display: 'flex', height: 26, borderRadius: 6, overflow: 'hidden', marginBottom: 6 }}>
                  {(['background', 'accent', 'primary', 'secondary'] as const).map((k) => <span key={k} style={{ flex: 1, background: p.colors[k] }} />)}
                </div>
                <span style={{ fontSize: 11.5, fontWeight: 500 }}>{p.name}</span>
              </button>
            ))}
          </div>
        </Group>
        <Group title="Cores">
          {(Object.keys(LABELS) as (keyof Theme['colors'])[]).map((k) => (
            <Row key={k} label={LABELS[k]}>
              <ColorField value={theme.colors[k]} allowEmpty={false} onChange={(c) => c && !c.startsWith('$') && set({ ...theme, colors: { ...theme.colors, [k]: c } })} />
            </Row>
          ))}
          <div className="ed-hint">Os elementos que usam as cores do tema mudam todos de uma vez.</div>
        </Group>
        <Group title="Pares de fontes">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {FONT_PAIRS.map((p) => (
              <button key={p.name} className="ed-preset" style={{ padding: '10px 12px' }} onClick={() => set({ ...theme, fonts: p.fonts })}>
                <div style={{ fontFamily: `'${p.fonts.script}', cursive`, fontSize: 22, lineHeight: 1.2 }}>{p.name}</div>
                <div style={{ fontSize: 11, color: 'var(--ed-text-3)' }}>{p.fonts.heading} · {p.fonts.body} · {p.fonts.script}</div>
              </button>
            ))}
          </div>
        </Group>
        <SavedStyles />
        <Group title="Fontes">
          <Row label="Títulos"><FontField value={theme.fonts.heading} onChange={(f) => f && !f.startsWith('$') && set({ ...theme, fonts: { ...theme.fonts, heading: f } })} /></Row>
          <Row label="Texto"><FontField value={theme.fonts.body} onChange={(f) => f && !f.startsWith('$') && set({ ...theme, fonts: { ...theme.fonts, body: f } })} /></Row>
          <Row label="Caligrafia"><FontField value={theme.fonts.script} onChange={(f) => f && !f.startsWith('$') && set({ ...theme, fonts: { ...theme.fonts, script: f } })} /></Row>
        </Group>
      </div>
    </>
  );
}

/** Estilos guardados deste convite: mudar o nome e apagar (aplicam-se no separador Estilo). */
function SavedStyles() {
  const styles = useEditor((s) => s.doc.styles) ?? NO_STYLES;
  const nodes = useEditor((s) => s.doc.nodes);
  return (
    <Group title="Estilos guardados" defaultOpen={styles.length > 0}>
      {styles.length === 0
        ? <div className="ed-hint" style={{ marginTop: 0 }}>Ainda não há estilos. Selecione um texto ou botão e, em Estilo › Estilo guardado, guarde a aparência dele.</div>
        : (
          <div className="ed-style-list">
            {styles.map((st) => <SavedStyleItem key={st.id} style={st} uses={Object.values(nodes).filter((n) => n.styleRef === st.id).length} />)}
          </div>
        )}
    </Group>
  );
}

function SavedStyleItem({ style, uses }: { style: SavedStyle; uses: number }) {
  const store = useEditorStore();
  const [name, setName] = useState(style.name);
  useEffect(() => setName(style.name), [style.name]);
  const commit = () => { if (name.trim() && name.trim() !== style.name) renameSavedStyle(store.getState().ydoc, style.id, name); else setName(style.name); };
  return (
    <div className="ed-style-item">
      <input className="ed-input" value={name} maxLength={40} aria-label="Nome do estilo" onChange={(e) => setName(e.target.value)} onBlur={commit}
        onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); if (e.key === 'Escape') { setName(style.name); } }} />
      <span className="uses">{uses} em uso</span>
      <button className="ed-icon-btn sm" title="Apagar o estilo (os elementos ficam como estão)" aria-label={`Apagar ${style.name}`}
        onClick={() => { const st = store.getState(); deleteSavedStyle(st.ydoc, st.doc, style.id); }}><LuTrash2 size={14} /></button>
    </div>
  );
}

const NO_STYLES: SavedStyle[] = [];
