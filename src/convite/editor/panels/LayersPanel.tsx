// Painel de camadas: árvore do convite, com nomes legíveis, ícones, procura e mudar o nome.
import { useEffect, useMemo, useRef, useState } from 'react';
import { LuChevronDown, LuChevronRight, LuEye, LuEyeOff, LuLock, LuLockOpen, LuSearch, LuX } from 'react-icons/lu';
import type { InviteDoc, Node } from '../../documento/schema';
import { isContainer } from '../../documento/schema';
import { resolveStyle } from '../../documento/responsive';
import type { InviteContext } from '../../documento/variables';
import { labelOf } from '../canvas/useDrag';
import { layerName } from '../state/names';
import { moveNode, sectionOf, setNodeField, setStyle } from '../state/ops';
import { useEditor, useEditorStore } from '../state/store';
import { LayerIcon } from './layerIcons';

type Drop = { id: string; where: 'before' | 'after' | 'inside' } | null;

const normalizar = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

/** Camadas cujo nome, texto ou tipo contém a procura. */
function procurar(doc: InviteDoc, ctx: InviteContext, q: string): string[] {
  const termo = normalizar(q.trim());
  const out: string[] = [];
  const visit = (id: string) => {
    const n = doc.nodes[id];
    if (!n || out.length >= 200) return;
    const l = layerName(doc, id, ctx);
    if (normalizar(`${l.name} ${l.hint ?? ''} ${labelOf(n)}`).includes(termo)) out.push(id);
    if (isContainer(n)) n.children.forEach(visit);
  };
  doc.root.forEach(visit);
  return out;
}

export function LayersPanel() {
  const doc = useEditor((s) => s.doc);
  const ctx = useEditor((s) => s.context);
  const [drop, setDrop] = useState<Drop>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const store = useEditorStore();
  const results = useMemo(() => (query.trim() ? procurar(doc, ctx, query) : null), [doc, ctx, query]);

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

  const rowProps = { drop, setDrop, onDragStart: setDragId, onDrop: () => { onDrop(); setDrop(null); setDragId(null); } };

  return (
    <>
      <div className="ed-panel-head">Camadas</div>
      <div className="ed-layers-search">
        <label className="ed-search">
          <LuSearch size={14} />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Procurar camada ou texto" aria-label="Procurar camadas"
            onKeyDown={(e) => { if (e.key === 'Escape') setQuery(''); }} />
          {query && <button className="ed-icon-btn sm" onClick={() => setQuery('')} aria-label="Limpar procura"><LuX size={13} /></button>}
        </label>
      </div>
      <div className="ed-panel-body" onDragEnd={() => { setDrop(null); setDragId(null); }}>
        {results
          ? results.length
            ? results.map((id) => <LayerRow key={id} id={id} depth={0} flat {...rowProps} />)
            : <div className="ed-empty">Nenhuma camada com "{query.trim()}".</div>
          : doc.root.map((id) => <LayerRow key={id} id={id} depth={0} {...rowProps} />)}
        {!results && (
          <div className="ed-hint" style={{ marginTop: 12 }}>
            Arraste para mudar a ordem. Duplo clique no nome para o mudar. Botão direito para mais ações.
          </div>
        )}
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

const SEP = '\u0001';

function LayerRow({ id, depth, drop, setDrop, onDragStart, onDrop, flat }: {
  id: string; depth: number; drop: Drop; setDrop: (d: Drop) => void; onDragStart: (id: string) => void; onDrop: () => void; flat?: boolean;
}) {
  const store = useEditorStore();
  const node = useEditor((s) => s.doc.nodes[id]);
  const selected = useEditor((s) => s.selection.includes(id));
  // o nome depende do que está dentro (ex.: a secção do programa): guarda-se como texto para não redesenhar à toa
  const nameKey = useEditor((s) => {
    const l = layerName(s.doc, id, s.context);
    const where = flat ? (() => { const sec = sectionOf(s.doc, id); return sec && sec !== id ? layerName(s.doc, sec, s.context).name : ''; })() : '';
    const hint = (flat ? where : l.hint) ?? '';
    return [l.name, hint === l.name ? '' : hint, l.custom ? '1' : ''].join(SEP);
  });
  const containsSelection = useEditor((s) => !flat && s.selection.some((sid) => sid !== id && isAncestor(s.doc, id, sid)));
  const renaming = useEditor((s) => s.renamingId === id);
  const bp = useEditor((s) => s.breakpoint);
  const [open, setOpen] = useState(depth === 0 && !flat);
  const rowRef = useRef<HTMLDivElement>(null);

  // ao selecionar na tela, a árvore abre até ao elemento e mostra-o
  useEffect(() => { if (containsSelection) setOpen(true); }, [containsSelection]);
  useEffect(() => { if (selected) rowRef.current?.scrollIntoView({ block: 'nearest' }); }, [selected]);

  if (!node) return null;
  const [name, hint] = nameKey.split(SEP);
  const container = isContainer(node);
  const hidden = !!resolveStyle(node.style, bp).hidden;
  const dropClass = drop?.id === id ? ` drop-${drop.where}` : '';

  return (
    <>
      <div
        ref={rowRef}
        className={`ed-layer${selected ? ' sel' : ''}${hidden ? ' hidden-bp' : ''}${node.type === 'section' ? ' section' : ''}${dropClass}`}
        style={{ paddingLeft: 4 + depth * 14 }}
        draggable={!flat && !renaming}
        onDragStart={(e) => { e.dataTransfer.effectAllowed = 'move'; onDragStart(id); }}
        onDragOver={(e) => {
          if (flat) return;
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
        onContextMenu={(e) => {
          e.preventDefault();
          const st = store.getState();
          if (!st.selection.includes(id)) st.select([id]);
          st.openContextMenu({ x: e.clientX, y: e.clientY });
        }}
        onPointerEnter={() => store.getState().setHover(id)}
        onPointerLeave={() => store.getState().setHover(null)}
      >
        {container && !flat ? (
          <button className="ed-layer-caret" onClick={(e) => { e.stopPropagation(); setOpen(!open); }} aria-label={open ? 'Fechar' : 'Abrir'}>
            {open ? <LuChevronDown size={13} /> : <LuChevronRight size={13} />}
          </button>
        ) : <span style={{ width: flat ? 4 : 18, flexShrink: 0 }} />}
        <span className="ed-layer-icon"><LayerIcon type={node.type} size={14} /></span>
        {renaming
          ? <RenameField id={id} initial={node.name ?? ''} placeholder={name} />
          : (
            <span className="ed-layer-name" title={hint ? `${name} · ${hint}` : name}
              onDoubleClick={(e) => { e.stopPropagation(); store.getState().setRenaming(id); }}>
              {name}
              {hint && <span className="ed-layer-hint">{hint}</span>}
              {node.position === 'free' && <span className="ed-layer-hint">livre</span>}
            </span>
          )}
        <button className={`ed-icon-btn sm${node.locked ? ' on' : ''}`} title={node.locked ? 'Desbloquear' : 'Bloquear'}
          onClick={(e) => { e.stopPropagation(); setNodeField(store.getState().ydoc, [id], 'locked', node.locked ? undefined : true); }}>
          {node.locked ? <LuLock size={13} /> : <LuLockOpen size={13} />}
        </button>
        <button className={`ed-icon-btn sm${hidden ? ' on' : ''}`} title={hidden ? 'Mostrar neste aparelho' : 'Ocultar neste aparelho'}
          onClick={(e) => { e.stopPropagation(); setStyle(store.getState().ydoc, [id], bp, { hidden: hidden ? (bp === 'desktop' ? undefined : false) : true }); }}>
          {hidden ? <LuEyeOff size={13} /> : <LuEye size={13} />}
        </button>
      </div>
      {container && open && !flat && node.children.map((c) => (
        <LayerRow key={c} id={c} depth={depth + 1} drop={drop} setDrop={setDrop} onDragStart={onDragStart} onDrop={onDrop} />
      ))}
    </>
  );
}

/** Nome da camada a ser mudado. Vazio volta ao nome automático. */
function RenameField({ id, initial, placeholder }: { id: string; initial: string; placeholder: string }) {
  const store = useEditorStore();
  const [value, setValue] = useState(initial);
  const done = useRef(false);
  const finish = (save: boolean) => {
    if (done.current) return;
    done.current = true;
    const st = store.getState();
    const name = value.trim().slice(0, 60);
    if (save && name !== initial) setNodeField(st.ydoc, [id], 'name', name || undefined);
    st.setRenaming(null);
  };
  return (
    <input
      className="ed-input ed-layer-rename"
      autoFocus
      value={value}
      placeholder={placeholder}
      maxLength={60}
      onFocus={(e) => e.currentTarget.select()}
      onChange={(e) => setValue(e.target.value)}
      onClick={(e) => e.stopPropagation()}
      onBlur={() => finish(true)}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === 'Enter') finish(true);
        if (e.key === 'Escape') finish(false);
      }}
    />
  );
}
