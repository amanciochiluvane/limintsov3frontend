// Menu do botão direito (tela e camadas): as ações da seleção com os seus atalhos.
import { useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useEditor, useEditorStore } from '../state/store';
import { menuFor } from './actions';

export function ContextMenu() {
  const store = useEditorStore();
  const pos = useEditor((s) => s.contextMenu);
  // o menu reflete a seleção no momento em que abre
  useEditor((s) => s.selection);
  const ref = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState<{ left: number; top: number } | null>(null);

  useLayoutEffect(() => {
    if (!pos) { setPlace(null); return; }
    const el = ref.current;
    const w = el?.offsetWidth ?? 240, h = el?.offsetHeight ?? 300;
    setPlace({
      left: Math.max(8, Math.min(pos.x, window.innerWidth - w - 8)),
      top: Math.max(8, pos.y + h > window.innerHeight - 8 ? pos.y - h : pos.y),
    });
    const close = (e: Event) => { if (!ref.current?.contains(e.target as Node)) store.getState().openContextMenu(null); };
    const closeNow = () => store.getState().openContextMenu(null);
    window.addEventListener('pointerdown', close, true);
    window.addEventListener('wheel', closeNow, { passive: true });
    window.addEventListener('resize', closeNow);
    window.addEventListener('blur', closeNow);
    return () => {
      window.removeEventListener('pointerdown', close, true);
      window.removeEventListener('wheel', closeNow);
      window.removeEventListener('resize', closeNow);
      window.removeEventListener('blur', closeNow);
    };
  }, [pos, store]);

  if (!pos) return null;
  const items = menuFor(store.getState());

  return createPortal(
    <div
      ref={ref}
      className="ed ed-menu"
      role="menu"
      style={{ left: place?.left ?? pos.x, top: place?.top ?? pos.y, visibility: place ? 'visible' : 'hidden' }}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
        e.preventDefault();
        const btns = [...(ref.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? [])];
        const i = btns.indexOf(document.activeElement as HTMLButtonElement);
        btns[(i + (e.key === 'ArrowDown' ? 1 : -1) + btns.length) % btns.length]?.focus();
      }}
    >
      {items.map((it, i) => it === 'sep' ? <div key={i} className="ed-menu-sep" role="separator" /> : (
        <button
          key={i}
          role="menuitem"
          className={it.danger ? 'danger' : ''}
          disabled={it.disabled}
          autoFocus={i === 0}
          onClick={() => { store.getState().openContextMenu(null); it.run(store.getState()); }}
        >
          <span>{it.label}</span>
          {it.keys && <kbd>{it.keys}</kbd>}
        </button>
      ))}
    </div>,
    document.body
  );
}
