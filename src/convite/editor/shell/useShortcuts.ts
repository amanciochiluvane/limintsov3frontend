// Atalhos de teclado do editor. As ações são as mesmas do menu do botão direito (actions.ts).
import { useEffect } from 'react';
import type { Node } from '../../documento/schema';
import { resolveFrame } from '../../documento/responsive';
import { setFrame, transactLocal } from '../state/ops';
import type { EditorStore } from '../state/store';
import { alignSelection, distributeSelection, type AlignKind } from '../canvas/align';
import {
  CLIPBOARD_MIME, changeOrder, copySelection, copyStyle, deleteSelection, duplicateSelection, groupSelection, pasteNodes,
  pasteStyleAction, renameSelection, selectAll, toggleHidden, toggleLock, ungroupSelection,
} from './actions';

/** Está a escrever num campo: as teclas são do campo, não do editor. */
function isTypingTarget(t: EventTarget | null) {
  const el = t as HTMLElement | null;
  return !!el && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName));
}

export function useShortcuts(store: EditorStore) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target)) return;
      const st = store.getState();
      if (st.previewOpen) { if (e.key === 'Escape') st.setPreviewOpen(false); return; }
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();
      // letras pela tecla física: funciona com qualquer disposição do teclado (e com Alt)
      const letter = e.code.startsWith('Key') ? e.code.slice(3).toLowerCase() : key;
      const sel = st.selection;
      const run = (fn: () => void) => { e.preventDefault(); fn(); };

      // com o menu aberto, as teclas são do menu
      if (st.contextMenu) { if (key === 'escape') st.openContextMenu(null); return; }
      if (mod && !e.altKey && letter === 'z') return run(() => (e.shiftKey ? st.redo() : st.undo()));
      if (mod && !e.altKey && letter === 'y') return run(st.redo);
      if (mod && (key === '=' || key === '+')) return run(() => st.setZoom(st.zoom * 1.2));
      if (mod && key === '-') return run(() => st.setZoom(st.zoom / 1.2));
      if (mod && key === '0') return run(() => st.setZoom(1, true));
      if (mod && !e.altKey && letter === 'a') return run(() => selectAll(st));
      if (mod && e.altKey && letter === 'v' && sel.length) return run(() => pasteStyleAction(st));

      if (key === 'escape') {
        if (st.editingTextId) return st.setEditingText(null);
        const parent = sel.length === 1 ? st.doc.nodes[sel[0]]?.parent : null;
        return st.select(parent ? [parent] : []);
      }
      if (sel.length === 0) return;

      if (key === 'delete' || key === 'backspace') return run(() => deleteSelection(st));
      if (key === 'f2') return run(() => renameSelection(st));
      if (mod && e.altKey && letter === 'c') return run(() => copyStyle(st));
      if (mod && !e.altKey && letter === 'd') return run(() => duplicateSelection(st));
      if (mod && !e.altKey && letter === 'g') return run(() => (e.shiftKey ? ungroupSelection(st) : groupSelection(st)));
      if (mod && e.shiftKey && letter === 'l') return run(() => toggleLock(st));
      if (mod && e.shiftKey && letter === 'h') return run(() => toggleHidden(st));
      if (mod && (key === 'arrowup' || key === 'arrowdown')) {
        const up = key === 'arrowup';
        return run(() => changeOrder(st, e.shiftKey ? (up ? 'front' : 'back') : up ? 'up' : 'down'));
      }
      // alinhar (Alt+letra, como no Figma); com Ctrl (ou AltGr) não: são outros atalhos ou carateres
      if (e.altKey && !mod) {
        if (e.shiftKey && (letter === 'h' || letter === 'v')) return run(() => distributeSelection(st, letter));
        const kind = ({ a: 'left', h: 'hcenter', d: 'right', w: 'top', v: 'vcenter', s: 'bottom' } as Record<string, AlignKind>)[letter];
        if (kind && !e.shiftKey) return run(() => alignSelection(st, kind));
      }
      if (key === 'enter' && sel.length === 1 && st.doc.nodes[sel[0]]?.type === 'text') return run(() => st.setEditingText(sel[0]));

      // setas: move elementos livres (1 px, ou 10 px com Shift)
      if (key.startsWith('arrow') && !mod) {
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

    // copiar/cortar/colar: também entre convites (área de transferência do sistema)
    const onCopy = (e: ClipboardEvent, cut = false) => {
      if (isTypingTarget(e.target)) return;
      const st = store.getState();
      const clip = copySelection(st);
      if (!clip) return;
      e.clipboardData?.setData(CLIPBOARD_MIME, JSON.stringify(clip));
      e.clipboardData?.setData('text/plain', `${clip.roots.length} elemento(s) do convite`);
      e.preventDefault();
      if (cut) deleteSelection(st);
    };
    const onCut = (e: ClipboardEvent) => onCopy(e, true);

    const onPaste = (e: ClipboardEvent) => {
      if (isTypingTarget(e.target)) return;
      const st = store.getState();
      const raw = e.clipboardData?.getData(CLIPBOARD_MIME);
      let clip = st.clipboard;
      if (raw) {
        try { clip = JSON.parse(raw) as typeof st.clipboard; } catch { return; }
      }
      if (pasteNodes(st, clip)) e.preventDefault();
    };

    window.addEventListener('keydown', onKey);
    document.addEventListener('copy', onCopy);
    document.addEventListener('cut', onCut);
    document.addEventListener('paste', onPaste);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('copy', onCopy);
      document.removeEventListener('cut', onCut);
      document.removeEventListener('paste', onPaste);
    };
  }, [store]);
}
