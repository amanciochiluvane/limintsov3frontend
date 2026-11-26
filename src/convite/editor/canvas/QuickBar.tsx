// Barra rápida junto ao texto selecionado: fonte, tamanho, negrito, itálico, cor e
// alinhamento sem ir ao painel da direita (como no Canva e no Figma).
import { useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { LuAlignCenter, LuAlignJustify, LuAlignLeft, LuAlignRight, LuBold, LuItalic, LuMinus, LuPlus, LuSlidersHorizontal } from 'react-icons/lu';
import type { Node } from '../../documento/schema';
import { ColorField, FontField, NumberField, useStyleField } from '../inspector/controls';
import { useEditor, useEditorStore } from '../state/store';

const TYPES = new Set<Node['type']>(['text', 'button']);
const ALIGNS = ['left', 'center', 'right', 'justify'] as const;
const ALIGN_ICON = { left: LuAlignLeft, center: LuAlignCenter, right: LuAlignRight, justify: LuAlignJustify };
const ALIGN_LABEL = { left: 'à esquerda', center: 'ao centro', right: 'à direita', justify: 'justificado' };

export function QuickBar({ version }: { version: number }) {
  const ids = useEditor((s) => s.selection);
  const show = useEditor((s) =>
    s.selection.length > 0 && !s.editingTextId && !s.previewOpen && !s.contextMenu &&
    s.selection.every((id) => { const n = s.doc.nodes[id]; return !!n && TYPES.has(n.type) && !n.locked; }));
  if (!show) return null;
  return <Bar ids={ids} version={version} />;
}

function Bar({ ids, version }: { ids: string[]; version: number }) {
  const store = useEditorStore();
  const doc = useEditor((s) => s.doc);
  const zoom = useEditor((s) => s.zoom);
  const bp = useEditor((s) => s.breakpoint);
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);

  const fontFamily = useStyleField(ids, 'fontFamily');
  const fontSize = useStyleField(ids, 'fontSize');
  const fontWeight = useStyleField(ids, 'fontWeight');
  const fontStyle = useStyleField(ids, 'fontStyle');
  const color = useStyleField(ids, 'color');
  const textAlign = useStyleField(ids, 'textAlign');

  useLayoutEffect(() => {
    const update = () => {
      const canvas = document.querySelector('.ed-canvas')?.getBoundingClientRect();
      const el = document.querySelector(`.ed-artboard [data-node-id="${CSS.escape(ids[0])}"]`)?.getBoundingClientRect();
      if (!canvas || !el) return setPos(null);
      const w = ref.current?.offsetWidth ?? 400, h = ref.current?.offsetHeight ?? 42;
      // por baixo do texto; se não couber, por cima (acima da etiqueta do elemento)
      const below = el.bottom + 12;
      let top = below + h <= canvas.bottom - 8 ? below : el.top - h - 30;
      top = Math.max(canvas.top + 8, Math.min(top, canvas.bottom - h - 8));
      const left = Math.max(canvas.left + 8, Math.min(el.left, canvas.right - w - 8));
      setPos((p) => (p && p.top === top && p.left === left ? p : { top, left }));
    };
    update();
    window.addEventListener('scroll', update, true);
    window.addEventListener('resize', update);
    return () => { window.removeEventListener('scroll', update, true); window.removeEventListener('resize', update); };
  }, [ids, doc, zoom, bp, version]);

  const size = fontSize.value;
  const bold = (fontWeight.value ?? 400) >= 600;
  const italic = fontStyle.value === 'italic';
  const align = textAlign.value ?? 'left';
  const AlignIcon = ALIGN_ICON[align];
  const nextAlign = ALIGNS[(ALIGNS.indexOf(align) + 1) % ALIGNS.length];

  return createPortal(
    <div
      ref={ref}
      className="ed ed-float ed-quickbar"
      style={{ position: 'fixed', top: pos?.top ?? 0, left: pos?.left ?? 0, visibility: pos ? 'visible' : 'hidden' }}
      onPointerDown={(e) => e.stopPropagation()}
      onContextMenu={(e) => e.stopPropagation()}
      aria-label="Formatação rápida"
    >
      <div className="ed-qb-font" title="Fonte"><FontField value={fontFamily.value} onChange={fontFamily.set} /></div>
      <span className="ed-sep" />
      <button className="ed-icon-btn" title="Diminuir letra" onClick={() => fontSize.set(Math.max(6, Math.round((size ?? 16) - 1)))}><LuMinus size={14} /></button>
      <div className="ed-qb-size" title="Tamanho da letra"><NumberField value={size} min={6} max={400} placeholder="16" onChange={fontSize.set} scrubLabel="" /></div>
      <button className="ed-icon-btn" title="Aumentar letra" onClick={() => fontSize.set(Math.min(400, Math.round((size ?? 16) + 1)))}><LuPlus size={14} /></button>
      <span className="ed-sep" />
      <button className={`ed-icon-btn${bold ? ' on' : ''}`} title="Negrito" aria-pressed={bold} onClick={() => fontWeight.set(bold ? 400 : 700)}><LuBold size={15} /></button>
      <button className={`ed-icon-btn${italic ? ' on' : ''}`} title="Itálico" aria-pressed={italic} onClick={() => fontStyle.set(italic ? 'normal' : 'italic')}><LuItalic size={15} /></button>
      <div className="ed-qb-color" title="Cor da letra"><ColorField value={color.value} onChange={color.set} compact /></div>
      <button className="ed-icon-btn" title={`Alinhado ${ALIGN_LABEL[align]} (clique para ${ALIGN_LABEL[nextAlign]})`} onClick={() => textAlign.set(nextAlign)}><AlignIcon size={15} /></button>
      <span className="ed-sep" />
      <button
        className="ed-icon-btn"
        title="Mais opções de estilo"
        onClick={() => { const st = store.getState(); st.setInspectorTab('style'); st.setRightOpen(true); st.setLeftTab(window.matchMedia('(max-width: 900px)').matches ? null : st.leftTab); }}
      >
        <LuSlidersHorizontal size={15} />
      </button>
    </div>,
    document.body
  );
}
