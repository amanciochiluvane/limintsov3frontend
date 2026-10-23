// Painel de camadas: árvore do convite.
import { useState } from 'react';
import { LuChevronDown, LuChevronRight, LuEye, LuEyeOff, LuLock, LuLockOpen } from 'react-icons/lu';
import type { InviteDoc, Node } from '../../documento/schema';
import { isContainer } from '../../documento/schema';
import { resolveStyle } from '../../documento/responsive';
import { nodeTitle } from '../inspector/Inspector';
import { moveNode, setNodeField, setStyle } from '../state/ops';
import { useEditor, useEditorStore } from '../state/store';

type Drop = { id: string; where: 'before' | 'after' | 'inside' } | null;

export function LayersPanel() {
  const doc = useEditor((s) => s.doc);
  const [drop, setDrop] = useState<Drop>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const store = useEditorStore();

  const onDrop = () => {
    if (!dragId || !drop || dragId === drop.id) return;
    const st = store.getState();
    const target = st.doc.nodes[drop.id];
    const dragged = st.doc.nodes[dragId];
    if (!target || !dragged || isAncestor(st.doc, dragId, drop.id)) return;
    if (drop.where === 'inside' && isContainer(target)) {
      if (dragged.type === 'section') return;
      moveNode(st.ydoc, dragId, target.id, target.children.length);
    } else {
      const parentId = target.parent;
      if ((parentId === null) !== (dragged.type === 'section')) return; // secções só na raiz
      const siblings = parentId === null ? st.doc.root : (st.doc.nodes[parentId] as Node & { children: string[] }).children;
      const i = siblings.indexOf(target.id) + (drop.where === 'after' ? 1 : 0);
      moveNode(st.ydoc, dragId, parentId, i);
    }
  };

  return (
    <>
      <div className="ed-panel-head">Camadas</div>
      <div className="ed-panel-body" onDragEnd={() => { setDrop(null); setDragId(null); }}>
        {doc.root.map((id) => (
          <LayerRow key={id} id={id} depth={0} drop={drop} setDrop={setDrop} onDragStart={setDragId} onDrop={() => { onDrop(); setDrop(null); setDragId(null); }} />
        ))}
        <div className="ed-hint" style={{ marginTop: 12 }}>Arraste as camadas para mudar a ordem. Os elementos livres ficam por cima do conteúdo.</div>
      </div>
    </>
  );
}

function isAncestor(doc: InviteDoc, ancestor: string, id: string) {
  let cur: Node | undefined = doc.nodes[id];
  while (cur) {
    if (cur.id === ancestor) return true;
    cur = cur.parent ? doc.nodes[cur.parent] : undefined;
  }
  return false;
}

function LayerRow({ id, depth, drop, setDrop, onDragStart, onDrop }: {
  id: string; depth: number; drop: Drop; setDrop: (d: Drop) => void; onDragStart: (id: string) => void; onDrop: () => void;
}) {
  const store = useEditorStore();
  const node = useEditor((s) => s.doc.nodes[id]);
  const selected = useEditor((s) => s.selection.includes(id));
  const bp = useEditor((s) => s.breakpoint);
  const [open, setOpen] = useState(depth === 0);
  if (!node) return null;

  const container = isContainer(node);
  const hidden = !!resolveStyle(node.style, bp).hidden;
  const dropClass = drop?.id === id ? ` drop-${drop.where}` : '';

  return (
    <>
      <div
        className={`ed-layer${selected ? ' sel' : ''}${hidden ? ' hidden-bp' : ''}${dropClass}`}
        style={{ paddingLeft: 4 + depth * 14 }}
        draggable
        onDragStart={(e) => { e.dataTransfer.effectAllowed = 'move'; onDragStart(id); }}
        onDragOver={(e) => {
          e.preventDefault();
          const r = e.currentTarget.getBoundingClientRect();
          const y = (e.clientY - r.top) / r.height;
          setDrop({ id, where: container && y > 0.3 && y < 0.7 ? 'inside' : y < 0.5 ? 'before' : 'after' });
        }}
        onDrop={(e) => { e.preventDefault(); onDrop(); }}
        onClick={(e) => {
          store.getState().select([id], e.shiftKey || e.metaKey || e.ctrlKey);
          store.getState().revealNode(id);
        }}
        onPointerEnter={() => store.getState().setHover(id)}
        onPointerLeave={() => store.getState().setHover(null)}
      >
        {container ? (
          <button className="ed-layer-caret" onClick={(e) => { e.stopPropagation(); setOpen(!open); }} aria-label={open ? 'Fechar' : 'Abrir'}>
            {open ? <LuChevronDown size={13} /> : <LuChevronRight size={13} />}
          </button>
        ) : <span style={{ width: 18 }} />}
        <span className="ed-layer-name">
          {nodeTitle(node)}
          {node.position === 'free' && <span style={{ color: 'var(--ed-text-3)', marginLeft: 6, fontSize: 11 }}>livre</span>}
        </span>
        <button className={`ed-icon-btn sm${node.locked ? ' on' : ''}`} title={node.locked ? 'Desbloquear' : 'Bloquear'}
          onClick={(e) => { e.stopPropagation(); setNodeField(store.getState().ydoc, [id], 'locked', node.locked ? undefined : true); }}>
          {node.locked ? <LuLock size={13} /> : <LuLockOpen size={13} />}
        </button>
        <button className={`ed-icon-btn sm${hidden ? ' on' : ''}`} title={hidden ? 'Mostrar neste aparelho' : 'Ocultar neste aparelho'}
          onClick={(e) => { e.stopPropagation(); setStyle(store.getState().ydoc, [id], bp, { hidden: hidden ? (bp === 'desktop' ? undefined : false) : true }); }}>
          {hidden ? <LuEyeOff size={13} /> : <LuEye size={13} />}
        </button>
      </div>
      {container && open && node.children.map((c) => (
        <LayerRow key={c} id={c} depth={depth + 1} drop={drop} setDrop={setDrop} onDragStart={onDragStart} onDrop={onDrop} />
      ))}
    </>
  );
}
