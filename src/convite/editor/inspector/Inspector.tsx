// Painel da direita: propriedades da seleção (ou da página, sem seleção).
import { useState } from 'react';
import { LuCopy, LuLock, LuMousePointer2, LuTrash2, LuX } from 'react-icons/lu';
import type { Node } from '../../documento/schema';
import { htmlToText } from '../../documento/sanitize';
import { labelOf } from '../canvas/useDrag';
import { deleteNodes, duplicateNodes, setPage } from '../state/ops';
import { useEditor, useEditorStore } from '../state/store';
import { usePickImage } from '../shell/ImagePicker';
import { AdvancedTab } from './AdvancedTab';
import { ContentTab } from './ContentTab';
import { FillField, Group, NumberField, Row, TextField, Toggle } from './controls';
import { StyleTab } from './StyleTab';

type Tab = 'content' | 'style' | 'advanced';

export function nodeTitle(n: Node): string {
  if (n.name) return n.name;
  if (n.type === 'text') return htmlToText(n.props.html).slice(0, 40) || 'Texto';
  return labelOf(n);
}

export function Inspector({ onClose }: { onClose?: () => void }) {
  const store = useEditorStore();
  const selection = useEditor((s) => s.selection);
  const nodes = useEditor((s) => s.doc.nodes);
  const [tab, setTab] = useState<Tab>('content');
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
        <div className="badge"><LuMousePointer2 size={15} /></div>
        <div className="name">{single ? nodeTitle(first) : `${selected.length} elementos`}</div>
        {first.locked && <LuLock size={14} color="var(--ed-text-3)" />}
        <button className="ed-icon-btn sm" title="Duplicar (Ctrl+D)" onClick={() => st().select(duplicateNodes(st().ydoc, st().doc, selection))}><LuCopy size={15} /></button>
        <button className="ed-icon-btn sm" title="Apagar (Delete)" onClick={() => deleteNodes(st().ydoc, st().doc, selection)}><LuTrash2 size={15} /></button>
        {onClose && <button className="ed-icon-btn sm" onClick={onClose} aria-label="Fechar"><LuX size={16} /></button>}
      </div>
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
        <Group title="Conteúdo">
          <Row label="Largura máx."><NumberField value={page.contentWidth} min={320} max={1920} unit="px" onChange={(v) => setPage(store.getState().ydoc, { ...page, contentWidth: v ?? 1100 })} /></Row>
          <div className="ed-hint">Largura do conteúdo centrado das secções no computador.</div>
        </Group>
        <Group title="Bloqueio no computador">
          <Row label="Bloquear">
            <Toggle value={!!page.desktopLock} onChange={(on) => setPage(store.getState().ydoc, { ...page, desktopLock: on || undefined })} />
          </Row>
          <div className="ed-hint">Num computador, o convidado vê um código QR para abrir o convite no telemóvel (onde o convite foi pensado para ser visto). Telemóveis e tablets veem o convite normalmente.</div>
        </Group>
        <Group title="Música de fundo">
          <Row label="Ficheiro">
            <TextField value={page.music?.src ?? ''} placeholder="https://…/musica.mp3" onChange={(src) => setPage(store.getState().ydoc, { ...page, music: src.trim() ? { src: src.trim(), autoplay: page.music?.autoplay ?? true } : undefined })} />
          </Row>
          {page.music && <Row label="Tocar ao abrir"><Toggle value={page.music.autoplay} onChange={(autoplay) => setPage(store.getState().ydoc, { ...page, music: { ...page.music!, autoplay } })} /></Row>}
          <div className="ed-hint">Aparece um botão de música no canto do convite. Por regra dos browsers, o som só começa depois do primeiro toque do convidado.</div>
        </Group>
        <div className="ed-insp-empty">
          <LuMousePointer2 size={22} />
          <h4>Nada selecionado</h4>
          Clique num elemento da tela para o editar, ou adicione elementos pelo painel da esquerda.
        </div>
      </div>
    </>
  );
}
