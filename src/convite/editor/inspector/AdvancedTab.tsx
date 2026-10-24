// Separador "Avançado": posição livre/fluxo, frame, ordem, animação e visibilidade.
import { LuArrowDownToLine, LuArrowUpToLine, LuChevronDown, LuChevronUp, LuFlipHorizontal2, LuFlipVertical2, LuMonitor, LuSmartphone, LuTablet } from 'react-icons/lu';
import type { Animation, Breakpoint, Frame, Node } from '../../documento/schema';
import { BREAKPOINTS } from '../../documento/schema';
import { resolveFrame } from '../../documento/responsive';
import { measureNode } from '../canvas/geometry';
import { reorderZ, resetFrameOverride, sectionOf, setFrame, setNodeField, setPositionMode, setStyle } from '../state/ops';
import { useEditor, useEditorStore } from '../state/store';
import { BpFlag, Group, NumberField, Row, Segmented, Select, TextField, Toggle, useStyleField } from './controls';

const BP_LABEL: Record<Breakpoint, string> = { desktop: 'Computador', tablet: 'Tablet', mobile: 'Telemóvel' };
const BP_ICON = { desktop: <LuMonitor size={13} />, tablet: <LuTablet size={13} />, mobile: <LuSmartphone size={13} /> };

export function AdvancedTab({ node }: { node: Node }) {
  const store = useEditorStore();
  const advanced = useEditor((s) => s.advanced);
  const field = (name: 'name' | 'locked' | 'className', value: unknown) => setNodeField(store.getState().ydoc, [node.id], name, value);
  return (
    <>
      {node.type !== 'section' && <PositionGroup node={node} />}
      <AnimationGroup node={node} />
      <VisibilityGroup node={node} />
      <Group title="Camada">
        <Row label="Nome"><TextField value={node.name ?? ''} onChange={(v) => field('name', v.trim() || undefined)} placeholder="Nome nas camadas" /></Row>
        <Row label="Bloquear"><Toggle value={!!node.locked} onChange={(v) => field('locked', v || undefined)} /></Row>
        {advanced && (
          <Row label="Classes CSS"><TextField value={node.className ?? ''} onChange={(v) => field('className', v.trim() || undefined)} placeholder="ex.: cartao-dourado" /></Row>
        )}
      </Group>
    </>
  );
}

function PositionGroup({ node }: { node: Node }) {
  const store = useEditorStore();
  const bp = useEditor((s) => s.breakpoint);
  const free = node.position === 'free' && node.frame;
  const f = free ? resolveFrame(node.frame!, bp) : null;
  const overridden = !!(free && bp !== 'desktop' && node.frame![bp]);

  const toggleMode = (mode: 'flow' | 'free') => {
    const st = store.getState();
    const board = document.querySelector<HTMLElement>('.ed-artboard');
    const sec = sectionOf(st.doc, node.id);
    let measured;
    if (mode === 'free' && board && sec) {
      const r = measureNode(board, node.id, st.zoom);
      const s = measureNode(board, sec, st.zoom);
      if (r && s) measured = { x: r.x - s.x, y: r.y - s.y, w: r.w, h: r.h, sectionWidth: s.w };
    }
    setPositionMode(st.ydoc, st.doc, node.id, mode, measured);
  };

  const setF = (patch: Partial<Frame>) => {
    if (!f) return;
    const next = { ...f, ...patch };
    for (const k of Object.keys(next) as (keyof Frame)[]) if (next[k] === undefined) delete next[k];
    setFrame(store.getState().ydoc, node.id, bp, next);
  };

  return (
    <Group title="Posição">
      <Row label="Modo">
        <Segmented value={node.position} onChange={toggleMode} options={[{ value: 'flow', label: 'No fluxo' }, { value: 'free', label: 'Livre' }]} />
      </Row>
      {node.position === 'flow' && <OrderRow id={node.id} />}
      <div className="ed-hint" style={{ marginTop: -2 }}>
        {node.position === 'flow' ? 'Segue a ordem dos outros elementos e adapta-se sozinho a cada ecrã.' : 'Posicionado à mão dentro da secção — ideal para flores, anéis e outras decorações.'}
      </div>
      {f && (
        <>
          {overridden && (
            <div className="ed-hint" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              {BP_ICON[bp]} Posição própria em {BP_LABEL[bp].toLowerCase()}.
              <button className="ed-chip" onClick={() => resetFrameOverride(store.getState().ydoc, node.id, bp)}>Usar a do {bp === 'mobile' ? 'tablet' : 'computador'}</button>
            </div>
          )}
          <Row label="Âncora">
            <Segmented value={f.anchorX} onChange={(anchorX) => {
              // mantém o elemento no mesmo sítio ao trocar de âncora
              const st = store.getState();
              const board = document.querySelector<HTMLElement>('.ed-artboard');
              const sec = sectionOf(st.doc, node.id);
              const sw = board && sec ? measureNode(board, sec, st.zoom)?.w ?? 0 : 0;
              const left = f.anchorX === 'left' ? f.x : f.anchorX === 'right' ? sw - f.x - f.w : sw / 2 + f.x - f.w / 2;
              const x = anchorX === 'left' ? left : anchorX === 'right' ? sw - left - f.w : left + f.w / 2 - sw / 2;
              setF({ anchorX, x });
            }} options={[{ value: 'left', label: 'Esq.' }, { value: 'center', label: 'Centro' }, { value: 'right', label: 'Dir.' }]} />
          </Row>
          <Row label="Vertical">
            <Segmented value={f.anchorY ?? 'top'} onChange={(anchorY) => {
              // mantém o elemento no mesmo sítio ao trocar de âncora
              const st = store.getState();
              const board = document.querySelector<HTMLElement>('.ed-artboard');
              const sec = sectionOf(st.doc, node.id);
              const sh = board && sec ? measureNode(board, sec, st.zoom)?.h ?? 0 : 0;
              const top = f.anchorY === 'bottom' ? sh - f.y - f.h : f.y;
              setF({ anchorY: anchorY === 'top' ? undefined : 'bottom', y: anchorY === 'bottom' ? sh - top - f.h : top });
            }} options={[{ value: 'top', label: 'Topo' }, { value: 'bottom', label: 'Fundo' }]} />
          </Row>
          <div className="ed-grid2" style={{ marginBottom: 8 }}>
            <NumberField value={f.x} onChange={(x) => setF({ x: x ?? 0 })} scrubLabel="X" />
            <NumberField value={f.y} onChange={(y) => setF({ y: y ?? 0 })} scrubLabel={f.anchorY === 'bottom' ? '↧' : 'Y'} />
            <NumberField value={f.w} onChange={(w) => setF({ w: Math.max(8, w ?? 8), stretch: undefined })} scrubLabel="L" min={8} />
            <NumberField value={f.h} onChange={(h) => setF({ h: Math.max(8, h ?? 8), autoHeight: undefined })} scrubLabel="A" min={8} />
          </div>
          <Row label="Largura da secção"><Toggle value={!!f.stretch} onChange={(on) => setF({ stretch: on || undefined })} /></Row>
          {node.type === 'container' && (
            <Row label="Altura automática"><Toggle value={!!f.autoHeight} onChange={(on) => setF({ autoHeight: on || undefined })} /></Row>
          )}
          <Row label="Rotação"><NumberField value={f.rotation} onChange={(rotation) => setF({ rotation: rotation ?? 0 })} min={-180} max={180} unit="°" /></Row>
          <Row label="Espelhar">
            <button className={`ed-icon-btn sm${f.flipX ? ' on' : ''}`} title="Horizontal" onClick={() => setF({ flipX: !f.flipX })}><LuFlipHorizontal2 size={15} /></button>
            <button className={`ed-icon-btn sm${f.flipY ? ' on' : ''}`} title="Vertical" onClick={() => setF({ flipY: !f.flipY })}><LuFlipVertical2 size={15} /></button>
          </Row>
          <Row label="Ordem">
            <button className="ed-icon-btn sm" title="Para a frente de tudo" onClick={() => reorderZ(store.getState().ydoc, store.getState().doc, node.id, bp, 'front')}><LuArrowUpToLine size={15} /></button>
            <button className="ed-icon-btn sm" title="Um nível acima" onClick={() => reorderZ(store.getState().ydoc, store.getState().doc, node.id, bp, 'up')}><LuChevronUp size={15} /></button>
            <button className="ed-icon-btn sm" title="Um nível abaixo" onClick={() => reorderZ(store.getState().ydoc, store.getState().doc, node.id, bp, 'down')}><LuChevronDown size={15} /></button>
            <button className="ed-icon-btn sm" title="Para trás do conteúdo" onClick={() => reorderZ(store.getState().ydoc, store.getState().doc, node.id, bp, 'back')}><LuArrowDownToLine size={15} /></button>
            <span style={{ color: 'var(--ed-text-3)', fontSize: 11 }}>{f.z < 0 ? 'atrás do texto' : 'à frente'}</span>
          </Row>
        </>
      )}
    </Group>
  );
}

const ENTRANCES: { value: Animation['entrance']; label: string }[] = [
  { value: 'none', label: 'Nenhuma' }, { value: 'fade', label: 'Aparecer' }, { value: 'fade-up', label: 'Subir' }, { value: 'fade-down', label: 'Descer' },
  { value: 'fade-left', label: 'Da direita' }, { value: 'fade-right', label: 'Da esquerda' }, { value: 'zoom', label: 'Aproximar' }, { value: 'flip', label: 'Virar' }, { value: 'slide-up', label: 'Deslizar' },
];

function AnimationGroup({ node }: { node: Node }) {
  const store = useEditorStore();
  const a: Animation = node.animation ?? { entrance: 'none', duration: 900, delay: 0 };
  const set = (patch: Partial<Animation>) => {
    const next = { ...a, ...patch };
    setNodeField(store.getState().ydoc, [node.id], 'animation', next.entrance === 'none' && (!next.loop || next.loop === 'none') ? undefined : next);
  };
  return (
    <Group title="Animação" defaultOpen={!!node.animation}>
      <Row label="Entrada"><Select value={a.entrance} onChange={(entrance) => set({ entrance: entrance ?? 'none' })} options={ENTRANCES} /></Row>
      {a.entrance !== 'none' && (
        <>
          <Row label="Duração"><NumberField value={a.duration} onChange={(duration) => set({ duration: duration ?? 900 })} min={0} max={5000} step={50} unit="ms" /></Row>
          <Row label="Atraso"><NumberField value={a.delay} onChange={(delay) => set({ delay: delay ?? 0 })} min={0} max={10000} step={50} unit="ms" /></Row>
        </>
      )}
      <Row label="Contínua">
        <Select value={a.loop ?? 'none'} onChange={(loop) => set({ loop: loop ?? 'none' })} options={[{ value: 'none', label: 'Nenhuma' }, { value: 'float', label: 'Flutuar' }, { value: 'sway', label: 'Balançar' }, { value: 'pulse', label: 'Pulsar' }, { value: 'spin', label: 'Girar devagar' }]} />
      </Row>
      <div className="ed-hint">As animações veem-se na pré-visualização e no convite publicado.</div>
    </Group>
  );
}

/** Ordem entre os irmãos neste aparelho (ex.: a foto antes do texto só no telemóvel). */
function OrderRow({ id }: { id: string }) {
  const order = useStyleField([id], 'order');
  const value = !order.value ? 'normal' : order.value < 0 ? 'first' : 'last';
  return (
    <Row label="Ordem" flag={<BpFlag field={order} />}>
      <Segmented value={value} onChange={(v) => order.set(v === 'first' ? -99999 : v === 'last' ? 99999 : order.overridden || order.source === null ? undefined : 0)}
        options={[{ value: 'normal', label: 'Normal' }, { value: 'first', label: 'Primeiro' }, { value: 'last', label: 'Último' }]} />
    </Row>
  );
}

function VisibilityGroup({ node }: { node: Node }) {
  const store = useEditorStore();
  return (
    <Group title="Visibilidade" defaultOpen={false}>
      {BREAKPOINTS.map((bp) => {
        // valor efetivo com herança, mas grava só no breakpoint em causa
        const hidden = (bp === 'desktop' ? node.style.desktop.hidden : node.style[bp]?.hidden ?? (bp === 'mobile' ? node.style.tablet?.hidden ?? node.style.desktop.hidden : node.style.desktop.hidden)) ?? false;
        return (
          <Row key={bp} label={<>{BP_ICON[bp]} {BP_LABEL[bp]}</>}>
            <Toggle value={!hidden} onChange={(show) => setStyle(store.getState().ydoc, [node.id], bp, { hidden: show ? (bp === 'desktop' ? undefined : false) : true })} />
          </Row>
        );
      })}
    </Group>
  );
}
