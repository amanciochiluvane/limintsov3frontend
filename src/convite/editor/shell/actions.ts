// Ações sobre a seleção, usadas pelos atalhos de teclado e pelo menu do botão direito
// (os dois mostram os mesmos nomes e atalhos).
import type { Node, NodeOf } from '../../documento/schema';
import { isContainer } from '../../documento/schema';
import { cloneSubtree } from '../../documento/factory';
import { resolveStyle } from '../../documento/responsive';
import {
  deleteNodes, duplicateNodes, groupIntoContainer, insertNodes, moveInOrder, pasteStyle, reorderZ, sectionOf,
  setNodeField, setStyle, transactLocal, ungroupContainer,
} from '../state/ops';
import type { EditorState } from '../state/store';
import { readDoc } from '../state/ydoc';

export const CLIPBOARD_MIME = 'application/x-limintso-convite';
const STORAGE_NODES = 'limintso-editor-copia';
const STORAGE_STYLE = 'limintso-editor-estilo';

type Clip = NonNullable<EditorState['clipboard']>;

const guardar = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sem espaço ou bloqueado */ } };
function ler<T>(k: string): T | null {
  try { const raw = localStorage.getItem(k); return raw ? (JSON.parse(raw) as T) : null; } catch { return null; }
}

/** Copia a seleção (com tudo o que está dentro). Fica também para outros convites abertos neste browser. */
export function copySelection(st: EditorState): Clip | null {
  if (st.selection.length === 0) return null;
  const nodes: Record<string, Node> = {};
  const collect = (id: string) => {
    const n = st.doc.nodes[id];
    if (!n) return;
    nodes[id] = n;
    if (isContainer(n)) n.children.forEach(collect);
  };
  // dentro de algo já copiado não se copia outra vez
  const roots = st.selection.filter((id) => !st.selection.some((o) => o !== id && isInside(st, id, o)));
  roots.forEach(collect);
  const clip = { roots, nodes };
  st.setClipboard(clip);
  guardar(STORAGE_NODES, clip);
  return clip;
}

export function cutSelection(st: EditorState) {
  if (!copySelection(st)) return;
  deleteNodes(st.ydoc, st.doc, st.selection.filter((id) => !st.doc.nodes[id]?.locked));
}

export const savedClipboard = (st: EditorState): Clip | null => st.clipboard ?? ler<Clip>(STORAGE_NODES);

/** Cola depois do elemento selecionado (ou dentro, se for um contentor). */
export function pasteNodes(st: EditorState, clip: Clip | null = savedClipboard(st)) {
  if (!clip || !Array.isArray(clip.roots) || !clip.nodes || clip.roots.some((r) => !clip.nodes[r])) return false;
  const target = st.selection.length === 1 ? st.doc.nodes[st.selection[0]] : undefined;
  const created: string[] = [];
  transactLocal(st.ydoc, () => {
    for (const rootId of clip.roots) {
      const copy = cloneSubtree(clip.nodes, rootId);
      const root = copy.nodes[copy.rootId];
      let parentId: string | null;
      let index: number | undefined;
      if (root.type === 'section') {
        parentId = null;
        index = target ? st.doc.root.indexOf(sectionOf(st.doc, target.id) ?? target.id) + 1 : undefined;
      } else if (target && isContainer(target)) {
        parentId = target.id;
      } else if (target?.parent) {
        parentId = target.parent;
        const siblings = (st.doc.nodes[target.parent] as NodeOf<'section'>).children;
        index = siblings.indexOf(target.id) + 1;
      } else {
        parentId = st.visibleSectionId ?? st.doc.root[0];
      }
      if (root.position === 'free' && parentId && st.doc.nodes[parentId]?.type !== 'section') {
        parentId = sectionOf(st.doc, parentId);
        index = undefined;
      }
      insertNodes(st.ydoc, copy.nodes, copy.rootId, parentId, index);
      created.push(copy.rootId);
    }
  });
  st.select(created);
  return true;
}

export function copyStyle(st: EditorState) {
  const n = st.doc.nodes[st.selection[0]];
  if (!n) return;
  const c = { type: n.type, style: n.style };
  st.setStyleClipboard(c);
  guardar(STORAGE_STYLE, c);
}

export const savedStyle = (st: EditorState) => st.styleClipboard ?? ler<NonNullable<EditorState['styleClipboard']>>(STORAGE_STYLE);

export function pasteStyleAction(st: EditorState) {
  const c = savedStyle(st);
  if (c) pasteStyle(st.ydoc, st.doc, st.selection, c.style);
}

function isInside(st: EditorState, id: string, ancestor: string) {
  let cur = st.doc.nodes[id]?.parent;
  while (cur) {
    if (cur === ancestor) return true;
    cur = st.doc.nodes[cur]?.parent ?? null;
  }
  return false;
}

/** Ctrl+A: os irmãos do que está selecionado (ou todas as secções). */
export function selectAll(st: EditorState) {
  const first = st.doc.nodes[st.selection[0]];
  const ids = !first || first.parent === null ? st.doc.root : (st.doc.nodes[first.parent] as NodeOf<'section'>).children;
  st.select([...ids]);
}

export type Order = 'front' | 'up' | 'down' | 'back';

/** Frente/trás nos elementos livres; acima/abaixo na ordem nos outros. */
export function changeOrder(st: EditorState, where: Order) {
  const doc0 = st.doc;
  const ids = st.selection.filter((id) => doc0.nodes[id] && !doc0.nodes[id].locked);
  // pela ordem em que estão, ao contrário quando descem: assim não trocam entre si
  const ordered = where === 'down' || where === 'front' ? [...ids].reverse() : ids;
  for (const id of ordered) {
    // cada passo lê o documento já com o passo anterior (o desfazer junta-os num só)
    const doc = readDoc(st.ydoc)!;
    const n = doc.nodes[id];
    if (!n) continue;
    if (n.position === 'free') { reorderZ(st.ydoc, doc, id, st.breakpoint, where); continue; }
    if (where === 'up' || where === 'down') {
      // não salta por cima de outro selecionado que já não pode andar (ficam juntos)
      const siblings = n.parent === null ? doc.root : (doc.nodes[n.parent] as NodeOf<'section'>).children;
      const neighbour = siblings[siblings.indexOf(id) + (where === 'up' ? -1 : 1)];
      if (neighbour && ids.includes(neighbour)) continue;
    }
    moveInOrder(st.ydoc, doc, id, ({ front: 'first', up: 'up', down: 'down', back: 'last' } as const)[where]);
  }
}

export function toggleLock(st: EditorState) {
  const lock = !st.selection.every((id) => st.doc.nodes[id]?.locked);
  setNodeField(st.ydoc, st.selection, 'locked', lock ? true : undefined);
}

export function toggleHidden(st: EditorState) {
  const bp = st.breakpoint;
  const hidden = st.selection.every((id) => { const n = st.doc.nodes[id]; return !!n && !!resolveStyle(n.style, bp).hidden; });
  setStyle(st.ydoc, st.selection, bp, { hidden: hidden ? (bp === 'desktop' ? undefined : false) : true });
}

export function groupSelection(st: EditorState) {
  const id = groupIntoContainer(st.ydoc, st.doc, st.selection);
  if (id) st.select([id]);
}

export function ungroupSelection(st: EditorState) {
  const out: string[] = [];
  transactLocal(st.ydoc, () => {
    for (const id of st.selection) out.push(...ungroupContainer(st.ydoc, st.doc, id));
  });
  if (out.length) st.select(out);
}

export const canGroup = (st: EditorState) => {
  const nodes = st.selection.map((id) => st.doc.nodes[id]);
  return nodes.length > 0 && nodes.every((n) => n && n.position === 'flow' && n.type !== 'section' && n.parent === nodes[0]!.parent);
};
export const canUngroup = (st: EditorState) => st.selection.some((id) => { const n = st.doc.nodes[id]; return n?.type === 'container' && n.position === 'flow'; });

export function duplicateSelection(st: EditorState) {
  st.select(duplicateNodes(st.ydoc, st.doc, st.selection));
}

export function deleteSelection(st: EditorState) {
  deleteNodes(st.ydoc, st.doc, st.selection.filter((id) => !st.doc.nodes[id]?.locked));
}

/** Abre o nome da camada para editar (no painel de camadas). */
export function renameSelection(st: EditorState) {
  if (st.selection.length !== 1) return;
  st.setLeftTab('layers');
  st.setRenaming(st.selection[0]);
}

// ─── Lista para o menu ────────────────────────────────────────────────────────

export interface MenuItem {
  label: string;
  keys?: string;
  run: (st: EditorState) => void;
  disabled?: boolean;
  danger?: boolean;
}

export function menuFor(st: EditorState): (MenuItem | 'sep')[] {
  const sel = st.selection.map((id) => st.doc.nodes[id]).filter((n): n is Node => !!n);
  const hasClip = !!savedClipboard(st);
  if (sel.length === 0) {
    return [
      { label: 'Colar', keys: 'Ctrl+V', run: (s) => pasteNodes(s), disabled: !hasClip },
      { label: 'Selecionar todas as secções', keys: 'Ctrl+A', run: selectAll },
    ];
  }
  const single = sel.length === 1;
  const free = sel.every((n) => n.position === 'free');
  const flow = sel.every((n) => n.position !== 'free');
  const locked = sel.every((n) => n.locked);
  const hidden = sel.every((n) => !!resolveStyle(n.style, st.breakpoint).hidden);
  const items: (MenuItem | 'sep')[] = [
    { label: 'Copiar', keys: 'Ctrl+C', run: (s) => { copySelection(s); } },
    { label: 'Cortar', keys: 'Ctrl+X', run: cutSelection, disabled: locked },
    { label: 'Colar', keys: 'Ctrl+V', run: (s) => pasteNodes(s), disabled: !hasClip },
    { label: 'Duplicar', keys: 'Ctrl+D', run: duplicateSelection },
    'sep',
    { label: 'Copiar estilo', keys: 'Ctrl+Alt+C', run: copyStyle, disabled: !single },
    { label: 'Colar estilo', keys: 'Ctrl+Alt+V', run: pasteStyleAction, disabled: !savedStyle(st) || locked },
    'sep',
  ];
  if (free) {
    items.push(
      { label: 'Trazer para a frente', keys: 'Ctrl+Shift+↑', run: (s) => changeOrder(s, 'front') },
      { label: 'Avançar uma camada', keys: 'Ctrl+↑', run: (s) => changeOrder(s, 'up') },
      { label: 'Recuar uma camada', keys: 'Ctrl+↓', run: (s) => changeOrder(s, 'down') },
      { label: 'Enviar para trás', keys: 'Ctrl+Shift+↓', run: (s) => changeOrder(s, 'back') },
    );
  } else if (flow) {
    items.push(
      { label: 'Mover para cima', keys: 'Ctrl+↑', run: (s) => changeOrder(s, 'up') },
      { label: 'Mover para baixo', keys: 'Ctrl+↓', run: (s) => changeOrder(s, 'down') },
    );
  }
  items.push('sep');
  if (canGroup(st)) items.push({ label: 'Agrupar num contentor', keys: 'Ctrl+G', run: groupSelection });
  if (canUngroup(st)) items.push({ label: 'Desagrupar', keys: 'Ctrl+Shift+G', run: ungroupSelection });
  items.push(
    { label: locked ? 'Desbloquear' : 'Bloquear', keys: 'Ctrl+Shift+L', run: toggleLock },
    { label: hidden ? 'Mostrar neste aparelho' : 'Ocultar neste aparelho', keys: 'Ctrl+Shift+H', run: toggleHidden },
  );
  if (single) items.push({ label: 'Mudar o nome', keys: 'F2', run: renameSelection });
  const sec = single ? sectionOf(st.doc, sel[0].id) : null;
  if (sec) items.push({ label: sel[0].type === 'section' ? 'Guardar secção para outros convites' : 'Guardar a secção deste elemento', run: (s) => s.setSavingSection(sec) });
  if (sel.some((n) => n.parent)) {
    items.push({ label: 'Selecionar o contentor', keys: 'Esc', run: (s) => { const p = s.doc.nodes[s.selection[0]]?.parent; if (p) s.select([p]); } });
  }
  items.push('sep', { label: 'Apagar', keys: 'Delete', run: deleteSelection, disabled: locked, danger: true });
  // sem separadores seguidos nem no fim
  return items.filter((it, i, a) => it !== 'sep' || (i > 0 && a[i - 1] !== 'sep' && i < a.length - 1));
}
