// Painel da direita: propriedades da seleção (ou da página, sem seleção).
import {
  LuAlignCenterHorizontal, LuAlignCenterVertical, LuAlignEndHorizontal, LuAlignEndVertical, LuAlignHorizontalDistributeCenter,
  LuAlignStartHorizontal, LuAlignStartVertical, LuAlignVerticalDistributeCenter, LuCopy, LuLock, LuMail, LuMousePointer2, LuPlay, LuTrash2, LuX,
} from 'react-icons/lu';
import { alignAbility, alignSelection, distributeSelection, type AlignKind } from '../canvas/align';
import { defaultEnvelope } from '../../documento/factory';
import type { Opening } from '../../documento/schema';
import { LayerIcon } from '../panels/layerIcons';
import { layerTitle } from '../state/names';
import { deleteNodes, duplicateNodes, setPage } from '../state/ops';
import { useEditor, useEditorStore } from '../state/store';
import { usePickImage } from '../shell/ImagePicker';
import { AdvancedTab } from './AdvancedTab';
import { ContentTab } from './ContentTab';
import { ColorField, FillField, Group, NumberField, Row, TextField, Toggle } from './controls';
import { StyleTab } from './StyleTab';

type Tab = 'content' | 'style' | 'advanced';

export function Inspector({ onClose }: { onClose?: () => void }) {
  const store = useEditorStore();
  const selection = useEditor((s) => s.selection);
  const nodes = useEditor((s) => s.doc.nodes);
  const tab = useEditor((s) => s.inspectorTab);
  const setTab = useEditor((s) => s.setInspectorTab);
  const title = useEditor((s) => (s.selection.length === 1 ? layerTitle(s.doc, s.selection[0], s.context) : ''));
  const selected = selection.map((id) => nodes[id]).filter(Boolean);

  if (selected.length === 0) return <PageSettings onClose={onClose} />;

  const first = selected[0];
  const sameType = selected.every((n) => n.type === first.type);
  const single = selected.length === 1;
  const st = () => store.getState();
  const effectiveTab: Tab = !single && tab !== 'style' ? 'style' : tab;

  return (
    <>
      <div className="ed-sel-head">
        <div className="badge">{single ? <LayerIcon type={first.type} size={15} /> : <LuMousePointer2 size={15} />}</div>
        <div className="name" title={single ? title : undefined}>{single ? title : `${selected.length} elementos`}</div>
        {first.locked && <LuLock size={14} color="var(--ed-text-3)" />}
        <button className="ed-icon-btn sm" title="Duplicar (Ctrl+D)" onClick={() => st().select(duplicateNodes(st().ydoc, st().doc, selection))}><LuCopy size={15} /></button>
        <button className="ed-icon-btn sm" title="Apagar (Delete)" onClick={() => deleteNodes(st().ydoc, st().doc, selection.filter((id) => !nodes[id]?.locked))}><LuTrash2 size={15} /></button>
        {onClose && <button className="ed-icon-btn sm" onClick={onClose} aria-label="Fechar"><LuX size={16} /></button>}
      </div>
      <AlignBar />
      <div className="ed-tabs">
        {single && <button className={effectiveTab === 'content' ? 'on' : ''} onClick={() => setTab('content')}>Conteúdo</button>}
        <button className={effectiveTab === 'style' ? 'on' : ''} onClick={() => setTab('style')}>Estilo</button>
        {single && <button className={effectiveTab === 'advanced' ? 'on' : ''} onClick={() => setTab('advanced')}>Avançado</button>}
      </div>
      <div className="ed-panel-body">
        {effectiveTab === 'content' && single && <ContentTab node={first} />}
        {effectiveTab === 'style' && (sameType ? <StyleTab ids={selection} type={first.type} /> : <StyleTab ids={selection} type="container" />)}
        {effectiveTab === 'advanced' && single && <AdvancedTab node={first} />}
      </div>
    </>
  );
}

const ALIGN: { kind: AlignKind; icon: React.ReactNode; title: string }[] = [
  { kind: 'left', icon: <LuAlignStartVertical size={15} />, title: 'Alinhar à esquerda (Alt+A)' },
  { kind: 'hcenter', icon: <LuAlignCenterVertical size={15} />, title: 'Centrar na horizontal (Alt+H)' },
  { kind: 'right', icon: <LuAlignEndVertical size={15} />, title: 'Alinhar à direita (Alt+D)' },
  { kind: 'top', icon: <LuAlignStartHorizontal size={15} />, title: 'Alinhar em cima (Alt+W)' },
  { kind: 'vcenter', icon: <LuAlignCenterHorizontal size={15} />, title: 'Centrar na vertical (Alt+V)' },
  { kind: 'bottom', icon: <LuAlignEndHorizontal size={15} />, title: 'Alinhar em baixo (Alt+S)' },
];

/** Alinhar e distribuir: elementos livres entre si (ou à secção) e elementos no contentor. */
function AlignBar() {
  const store = useEditorStore();
  const can = useEditor((s) => { const a = alignAbility(s); return `${a.align ? 1 : 0}${a.distribute ? 1 : 0}`; });
  if (can[0] !== '1') return null;
  const st = () => store.getState();
  return (
    <div className="ed-align-bar" role="toolbar" aria-label="Alinhar">
      {ALIGN.map((a) => (
        <button key={a.kind} className="ed-icon-btn sm" title={a.title} aria-label={a.title} onClick={() => alignSelection(st(), a.kind)}>{a.icon}</button>
      ))}
      <span className="ed-align-sep" />
      <button className="ed-icon-btn sm" disabled={can[1] !== '1'} title="Distribuir na horizontal (Alt+Shift+H) · 3 ou mais elementos livres" aria-label="Distribuir na horizontal" onClick={() => distributeSelection(st(), 'h')}><LuAlignHorizontalDistributeCenter size={15} /></button>
      <button className="ed-icon-btn sm" disabled={can[1] !== '1'} title="Distribuir na vertical (Alt+Shift+V) · 3 ou mais elementos livres" aria-label="Distribuir na vertical" onClick={() => distributeSelection(st(), 'v')}><LuAlignVerticalDistributeCenter size={15} /></button>
    </div>
  );
}

function PageSettings({ onClose }: { onClose?: () => void }) {
  const store = useEditorStore();
  const page = useEditor((s) => s.doc.page);
  const pick = usePickImage();
  return (
    <>
      <div className="ed-panel-head">
        <span>Página</span>
        {onClose && <button className="ed-icon-btn sm" onClick={onClose} aria-label="Fechar"><LuX size={16} /></button>}
      </div>
      <div className="ed-panel-body">
        <Group title="Fundo da página">
          <FillField value={page.background} onChange={(background) => setPage(store.getState().ydoc, { ...page, background: background ?? { kind: 'none' } })} onPickImage={pick} />
        </Group>
        <OpeningSettings />
        <MusicSettings />
        <CustomCssSettings />
        <div className="ed-insp-empty">
          <LuMousePointer2 size={22} />
          <h4>Nada selecionado</h4>
          Clique num elemento da tela para o editar, ou adicione elementos pelo painel da esquerda.
        </div>
      </div>
    </>
  );
}

/** Música de fundo: a do evento (escolhida no painel, a partir do YouTube) ou um endereço. */
function MusicSettings() {
  const store = useEditorStore();
  const page = useEditor((s) => s.doc.page);
  const eventMusic = useEditor((s) => s.context.evento?.musica ?? null);
  const music = page.music;
  const mode = !music ? 'nenhuma' : music.source === 'evento' ? 'evento' : 'ficheiro';
  const set = (next: typeof music) => setPage(store.getState().ydoc, { ...page, music: next });
  const autoplay = music?.autoplay ?? true;
  return (
    <Group title="Música de fundo">
      <div className="ed-seg ed-seg-block" style={{ marginBottom: 8 }}>
        <button className={mode === 'evento' ? 'on' : ''} onClick={() => set({ source: 'evento', src: '', autoplay })}>Do evento</button>
        <button className={mode === 'ficheiro' ? 'on' : ''} onClick={() => set({ source: 'ficheiro', src: music?.source === 'evento' ? '' : music?.src ?? '', autoplay })}>Endereço</button>
        <button className={mode === 'nenhuma' ? 'on' : ''} onClick={() => set(undefined)}>Sem música</button>
      </div>
      {mode === 'evento' && (
        eventMusic
          ? <audio controls src={eventMusic} style={{ width: '100%', height: 32 }} />
          : <div className="ed-hint" style={{ marginTop: 0 }}>Ainda não há música do evento. No painel do convite, em "Música de Fundo", cole o link do YouTube: a música aparece aqui sozinha.</div>
      )}
      {mode === 'ficheiro' && (
        <Row label="Ficheiro">
          <TextField value={music?.src ?? ''} placeholder="https://…/musica.mp3" onChange={(src) => set({ source: 'ficheiro', src: src.trim(), autoplay })} />
        </Row>
      )}
      {music && <Row label="Tocar ao abrir"><Toggle value={autoplay} onChange={(v) => set({ ...music, autoplay: v })} /></Row>}
      <div className="ed-hint">Aparece um botão de música no canto do convite. Por regra dos browsers, o som só começa depois do primeiro toque do convidado.</div>
    </Group>
  );
}

/** Abertura em envelope: o convidado toca no envelope e o convite aparece. */
function OpeningSettings() {
  const store = useEditorStore();
  const page = useEditor((s) => s.doc.page);
  const pick = usePickImage();
  const opening = page.opening;
  const set = (next: Opening | undefined) => setPage(store.getState().ydoc, { ...page, opening: next });
  const patch = (p: Partial<Opening>) => opening && set({ ...opening, ...p });
  return (
    <Group title="Abertura">
      <div className="ed-seg ed-seg-block" style={{ marginBottom: 8 }}>
        <button className={!opening ? 'on' : ''} onClick={() => set(undefined)}>Nenhuma</button>
        <button className={opening ? 'on' : ''} onClick={() => !opening && set(defaultEnvelope())}><LuMail size={14} /> Envelope</button>
      </div>
      {opening && (
        <>
          <Row label="Envelope"><ColorField value={opening.color} allowEmpty={false} onChange={(c) => c && patch({ color: c })} /></Row>
          <Row label="Forro"><ColorField value={opening.liner} allowEmpty={false} onChange={(c) => c && patch({ liner: c })} /></Row>
          <Row label="Lacre"><ColorField value={opening.seal} allowEmpty={false} onChange={(c) => c && patch({ seal: c })} /></Row>
          <Row label="No lacre"><TextField value={opening.sealText} placeholder="M & J" onChange={(sealText) => patch({ sealText })} /></Row>
          <Row label="Legenda"><TextField value={opening.label} placeholder="Para {{convidado.nome}}" onChange={(label) => patch({ label })} /></Row>
          <Row label="Texto"><ColorField value={opening.textColor} allowEmpty={false} onChange={(c) => c && patch({ textColor: c })} /></Row>
          <div className="ed-hint" style={{ marginTop: 0 }}>Fundo atrás do envelope:</div>
          <FillField value={opening.background} onChange={(background) => patch({ background: background ?? { kind: 'none' } })} onPickImage={pick} />
          <button className="ed-btn" style={{ width: '100%', marginTop: 10 }} onClick={() => store.getState().setPreviewOpen(true)}>
            <LuPlay size={14} /> Ver a abertura
          </button>
        </>
      )}
      <div className="ed-hint">
        {opening
          ? <>O convidado vê o envelope fechado com o seu nome e toca para o abrir; a música começa nesse toque. <code>{'{{convidado.nome}}'}</code> e <code>{'{{protagonistas.iniciais}}'}</code> mudam para cada convidado.</>
          : 'Antes do convite, o convidado vê um envelope fechado com o seu nome e abre-o com um toque.'}
      </div>
    </Group>
  );
}

/** CSS adicional da página (equipa): efeitos que o editor não tem, presos ao convite. */
function CustomCssSettings() {
  const store = useEditorStore();
  const advanced = useEditor((s) => s.advanced);
  const page = useEditor((s) => s.doc.page);
  if (!advanced && !page.customCss) return null;
  return (
    <Group title="CSS adicional" defaultOpen={false}>
      {advanced ? (
        <>
          <textarea
            className="ed-input ed-code"
            rows={10}
            spellCheck={false}
            value={page.customCss ?? ''}
            placeholder={'.minha-classe {\n  border-radius: 24px;\n}'}
            onChange={(e) => setPage(store.getState().ydoc, { ...page, customCss: e.target.value || undefined })}
          />
          <div className="ed-hint">Aplica-se só a este convite. Use as classes de cada elemento (Avançado › Camada) ou <code>body</code> para o convite inteiro. Endereços só com https.</div>
        </>
      ) : (
        <div className="ed-hint" style={{ marginTop: 0 }}>Este convite tem efeitos feitos à mão pela equipa Limintso.</div>
      )}
    </Group>
  );
}
