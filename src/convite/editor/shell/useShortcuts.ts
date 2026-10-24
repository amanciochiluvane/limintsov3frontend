// Atalhos de teclado do editor.
import { useEffect } from 'react';
import type { Node } from '../../documento/schema';
import { isContainer } from '../../documento/schema';
import { cloneSubtree } from '../../documento/factory';
import { resolveFrame } from '../../documento/responsive';
import { deleteNodes, duplicateNodes, groupIntoContainer, insertNodes, setFrame, transactLocal } from '../state/ops';
import type { EditorStore } from '../state/store';

const CLIPBOARD_MIME = 'application/x-limintso-convite';

const isTyping = (e: KeyboardEvent) => {
  const t = e.target as HTMLElement | null;
  return !!t && (t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName));
};

export function useShortcuts(store: EditorStore) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isTyping(e)) return;
      const st = store.getState();
      if (st.previewOpen) { if (e.key === 'Escape') st.setPreviewOpen(false); return; }
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();
      const sel = st.selection;

      if (mod && key === 'z') { e.preventDefault(); return e.shiftKey ? st.redo() : st.undo(); }
      if (mod && key === 'y') { e.preventDefault(); return st.redo(); }
      if (mod && (key === '=' || key === '+')) { e.preventDefault(); return st.setZoom(st.zoom * 1.2); }
      if (mod && key === '-') { e.preventDefault(); return st.setZoom(st.zoom / 1.2); }
      if (mod && key === '0') { e.preventDefault(); return st.setZoom(1, true); }

      if (key === 'escape') {
        if (st.editingTextId) return st.setEditingText(null);
        const parent = sel.length === 1 ? st.doc.nodes[sel[0]]?.parent : null;
        return st.select(parent ? [parent] : []);
      }
      if (sel.length === 0) return;

      if (key === 'delete' || key === 'backspace') {
        e.preventDefault();
        const deletable = sel.filter((id) => !st.doc.nodes[id]?.locked);
        deleteNodes(st.ydoc, st.doc, deletable);
        return;
      }
      if (mod && key === 'd') { e.preventDefault(); return st.select(duplicateNodes(st.ydoc, st.doc, sel)); }
      if (mod && key === 'g') {
        e.preventDefault();
        const id = groupIntoContainer(st.ydoc, st.doc, sel);
        if (id) st.select([id]);
        return;
      }
      if (key === 'enter' && sel.length === 1 && st.doc.nodes[sel[0]]?.type === 'text') {
        e.preventDefault();
        return st.setEditingText(sel[0]);
      }

      // setas: move elementos livres (1 px, ou 10 px com Shift)
      if (key.startsWith('arrow')) {
        const free = sel.map((id) => st.doc.nodes[id]).filter((n): n is Node => !!n && n.position === 'free' && !!n.frame && !n.locked);
        if (free.length === 0) return;
        e.preventDefault();
        const step = e.shiftKey ? 10 : 1;
        const dx = key === 'arrowleft' ? -step : key === 'arrowright' ? step : 0;
        const dy = key === 'arrowup' ? -step : key === 'arrowdown' ? step : 0;
        transactLocal(st.ydoc, () => {
          for (const n of free) {
            const f = resolveFrame(n.frame!, st.breakpoint);
            const sx = f.anchorX === 'right' ? -dx : dx;
            const sy = f.anchorY === 'bottom' ? -dy : dy;
            setFrame(st.ydoc, n.id, st.breakpoint, { ...f, x: f.x + sx, y: f.y + sy });
          }
        });
      }
    };

    // copiar/colar: entre convites (área de transferência do sistema) e dentro do mesmo
    const onCopy = (e: ClipboardEvent) => {
      if (isTypingTarget(e.target)) return;
      const st = store.getState();
      if (st.selection.length === 0) return;
      const nodes: Record<string, Node> = {};
      const collect = (id: string) => {
        const n = st.doc.nodes[id];
        if (!n) return;
        nodes[id] = n;
        if (isContainer(n)) n.children.forEach(collect);
      };
      st.selection.forEach(collect);
      const payload = { roots: st.selection, nodes };
      st.setClipboard(payload);
      e.clipboardData?.setData(CLIPBOARD_MIME, JSON.stringify(payload));
      e.clipboardData?.setData('text/plain', `${st.selection.length} elemento(s) do convite`);
      e.preventDefault();
    };

    const onPaste = (e: ClipboardEvent) => {
      if (isTypingTarget(e.target)) return;
      const st = store.getState();
      const raw = e.clipboardData?.getData(CLIPBOARD_MIME);
      let clip = st.clipboard;
      if (raw) {
        try { clip = JSON.parse(raw) as typeof st.clipboard; } catch { return; }
      }
      if (!clip || !Array.isArray(clip.roots) || !clip.nodes || clip.roots.some((r) => !clip!.nodes[r])) return;
      e.preventDefault();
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
            index = target ? st.doc.root.indexOf(sectionOfTarget(st.doc, target)) + 1 : undefined;
          } else if (target && isContainer(target)) {
            parentId = target.id;
          } else if (target?.parent) {
            parentId = target.parent;
            const siblings = (st.doc.nodes[target.parent] as Node & { children: string[] }).children;
            index = siblings.indexOf(target.id) + 1;
          } else {
            parentId = st.visibleSectionId ?? st.doc.root[0];
          }
          if (root.position === 'free' && parentId && st.doc.nodes[parentId]?.type !== 'section') {
            parentId = sectionOfTarget(st.doc, st.doc.nodes[parentId]);
            index = undefined;
          }
          insertNodes(st.ydoc, copy.nodes, copy.rootId, parentId, index);
          created.push(copy.rootId);
        }
      });
      st.select(created);
    };

    window.addEventListener('keydown', onKey);
    document.addEventListener('copy', onCopy);
    document.addEventListener('paste', onPaste);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('copy', onCopy);
      document.removeEventListener('paste', onPaste);
    };
  }, [store]);
}

function isTypingTarget(t: EventTarget | null) {
  const el = t as HTMLElement | null;
  return !!el && (el.isContentEditable || ['INPUT', 'TEXTAREA'].includes(el.tagName));
}

function sectionOfTarget(doc: { nodes: Record<string, Node> }, n: Node): string {
  let cur: Node | undefined = n;
  while (cur && cur.type !== 'section') cur = cur.parent ? doc.nodes[cur.parent] : undefined;
  return cur?.id ?? n.id;
}
