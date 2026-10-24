// Edição de texto no próprio sítio: o elemento é o mesmo do convite (mesma etiqueta e
// classes), apenas fica editável. As variáveis aparecem em bruto ({{convidado.nome}}).
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { LuBold, LuBraces, LuItalic, LuLink, LuRemoveFormatting, LuStrikethrough, LuUnderline } from 'react-icons/lu';
import type { NodeOf } from '../../documento/schema';
import { sanitizeHtml } from '../../documento/sanitize';
import { VARIABLES } from '../../documento/variables';
import type { Common } from '../../render/InviteRenderer';
import { setProps } from '../state/ops';
import { useEditor, useEditorStore } from '../state/store';

const COMMIT_DELAY = 350;

export function InlineTextEditor({ node, attrs }: { node: NodeOf<'text'>; attrs: Common }) {
  const ref = useRef<HTMLElement>(null);
  const store = useEditorStore();
  const timer = useRef<number | undefined>(undefined);
  const lastCommitted = useRef(node.props.html);

  // conteúdo inicial só uma vez: depois o DOM é a fonte enquanto se escreve
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.innerHTML = sanitizeHtml(node.props.html);
    el.focus();
    const range = document.createRange();
    range.selectNodeContents(el);
    const sel = window.getSelection();
    sel?.removeAllRanges();
    sel?.addRange(range);
    document.execCommand('styleWithCSS', false, 'true');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // alteração vinda de outra pessoa enquanto não há texto por gravar: aceita-a
  useEffect(() => {
    if (node.props.html !== lastCommitted.current && ref.current && document.activeElement !== ref.current) {
      ref.current.innerHTML = sanitizeHtml(node.props.html);
      lastCommitted.current = node.props.html;
    }
  }, [node.props.html]);

  const commit = () => {
    window.clearTimeout(timer.current);
    const el = ref.current;
    if (!el) return;
    const html = sanitizeHtml(el.innerHTML);
    if (html !== lastCommitted.current) {
      lastCommitted.current = html;
      setProps(store.getState().ydoc, [node.id], { html });
    }
  };

  useEffect(() => () => commit(), []); // eslint-disable-line react-hooks/exhaustive-deps

  const Tag = node.props.tag;
  return (
    <>
      <Tag
        {...attrs}
        ref={ref as never}
        className={`${attrs.className} ed-text-editing`}
        contentEditable
        suppressContentEditableWarning
        spellCheck
        onInput={() => {
          window.clearTimeout(timer.current);
          timer.current = window.setTimeout(commit, COMMIT_DELAY);
        }}
        onBlur={(e) => {
          // a barra de formatação não termina a edição
          if ((e.relatedTarget as HTMLElement | null)?.closest('.ed-float')) return;
          commit();
          store.getState().setEditingText(null);
        }}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === 'Escape') {
            commit();
            store.getState().setEditingText(null);
          }
        }}
        onPaste={(e) => {
          // colar só texto (o HTML de outras páginas traz estilos indesejados)
          e.preventDefault();
          document.execCommand('insertText', false, e.clipboardData.getData('text/plain'));
        }}
        onPointerDown={(e) => e.stopPropagation()}
      />
      <TextToolbar target={ref} onChange={() => { window.clearTimeout(timer.current); timer.current = window.setTimeout(commit, 50); }} />
    </>
  );
}

function TextToolbar({ target, onChange }: { target: React.RefObject<HTMLElement | null>; onChange: () => void }) {
  const theme = useEditor((s) => s.doc.theme);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const [menu, setMenu] = useState<'vars' | 'color' | null>(null);

  useLayoutEffect(() => {
    const update = () => {
      const el = target.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      // por cima do texto, sem ficar debaixo da barra superior nem sair do ecrã
      const topbar = document.querySelector('.ed-top')?.getBoundingClientRect().bottom ?? 0;
      const above = r.top - 48;
      setPos({
        top: above >= topbar + 8 ? above : Math.min(r.bottom + 8, window.innerHeight - 56),
        left: Math.max(8, Math.min(window.innerWidth - (window.matchMedia('(pointer: coarse)').matches ? 372 : 300), r.left)),
      });
    };
    update();
    window.addEventListener('scroll', update, true);
    window.addEventListener('resize', update);
    return () => { window.removeEventListener('scroll', update, true); window.removeEventListener('resize', update); };
  }, [target]);

  const exec = (cmd: string, value?: string) => {
    target.current?.focus();
    document.execCommand(cmd, false, value);
    onChange();
  };

  if (!pos) return null;
  const keep = (e: React.PointerEvent | React.MouseEvent) => e.preventDefault(); // não tira o foco do texto

  return createPortal(
    <div className="ed ed-float" style={{ position: 'fixed', top: pos.top, left: pos.left, zIndex: 110, display: 'flex' }} onPointerDown={keep} onMouseDown={keep}>
      <button className="ed-icon-btn" title="Negrito (Ctrl+B)" onClick={() => exec('bold')}><LuBold size={16} /></button>
      <button className="ed-icon-btn" title="Itálico (Ctrl+I)" onClick={() => exec('italic')}><LuItalic size={16} /></button>
      <button className="ed-icon-btn" title="Sublinhado (Ctrl+U)" onClick={() => exec('underline')}><LuUnderline size={16} /></button>
      <button className="ed-icon-btn" title="Riscado" onClick={() => exec('strikeThrough')}><LuStrikethrough size={16} /></button>
      <span className="ed-sep" style={{ height: 20 }} />
      <div style={{ position: 'relative' }}>
        <button className="ed-icon-btn" title="Cor do texto" onClick={() => setMenu(menu === 'color' ? null : 'color')}>
          <span style={{ width: 16, height: 16, borderRadius: 4, background: theme.colors.primary, boxShadow: 'inset 0 0 0 1px rgba(0,0,0,.15)' }} />
        </button>
        {menu === 'color' && (
          <div className="ed-popover" style={{ position: 'absolute', top: 38, left: 0, width: 220 }}>
            <div className="ed-palette">
              {Object.entries(theme.colors).map(([k, c]) => (
                <button key={k} title={k} style={{ background: c }} onClick={() => { exec('foreColor', c); setMenu(null); }} />
              ))}
              {['#ffffff', '#000000'].map((c) => <button key={c} style={{ background: c }} onClick={() => { exec('foreColor', c); setMenu(null); }} />)}
            </div>
            <input className="ed-input" type="color" onChange={(e) => exec('foreColor', e.target.value)} />
          </div>
        )}
      </div>
      <button className="ed-icon-btn" title="Ligação" onClick={() => {
        const url = window.prompt('Endereço da ligação (https://...)');
        if (url && /^(https?:|mailto:|tel:)/i.test(url)) exec('createLink', url);
      }}><LuLink size={16} /></button>
      <div style={{ position: 'relative' }}>
        <button className="ed-icon-btn" title="Inserir dado dinâmico" onClick={() => setMenu(menu === 'vars' ? null : 'vars')}><LuBraces size={16} /></button>
        {menu === 'vars' && (
          <div className="ed-popover" style={{ position: 'absolute', top: 38, left: 0, width: 240, padding: 6 }}>
            {VARIABLES.map((v) => (
              <button key={v.key} className="ed-btn ghost block" style={{ justifyContent: 'space-between', height: 32 }} onClick={() => { exec('insertText', `{{${v.key}}}`); setMenu(null); }}>
                <span>{v.label}</span><span style={{ color: 'var(--ed-text-3)', fontSize: 11 }}>{v.sample}</span>
              </button>
            ))}
          </div>
        )}
      </div>
      <button className="ed-icon-btn" title="Limpar formatação" onClick={() => exec('removeFormat')}><LuRemoveFormatting size={16} /></button>
    </div>,
    document.body
  );
}
