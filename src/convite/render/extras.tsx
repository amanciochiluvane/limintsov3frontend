// Blocos acrescentados com a importação dos convites do Elementor:
// animações Lottie, felicitações e música de fundo.
import { useEffect, useRef, useState } from 'react';
import { GUESTBOOK_DEFAULT_TEXTS, partCss, textOr } from './parts';
import { createPortal } from 'react-dom';
import { sanitizeSvg } from './svg';
import type { NodeOf } from '../documento/schema';
import { corsSafeUrl } from './media';

// ─── Lottie ───────────────────────────────────────────────────────────────────

export function Lottie({ node, play }: { node: NodeOf<'lottie'>; play: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const el = host.current;
    if (!el || !node.props.src) return;
    let anim: { destroy: () => void; setSpeed: (s: number) => void } | null = null;
    let cancelled = false;
    // a biblioteca só é descarregada quando um convite tem animações
    import('lottie-web/build/player/lottie_light')
      .then(({ default: lottie }) => {
        if (cancelled) return;
        anim = lottie.loadAnimation({ container: el, renderer: 'svg', loop: node.props.loop, autoplay: play, path: corsSafeUrl(node.props.src) });
        anim.setSpeed(node.props.speed);
        (anim as unknown as { addEventListener: (e: string, f: () => void) => void }).addEventListener('data_failed', () => setFailed(true));
      })
      .catch(() => setFailed(true));
    return () => { cancelled = true; anim?.destroy(); };
  }, [node.props.src, node.props.loop, node.props.speed, play]);

  if (!node.props.src || failed) return <div className="inv-image-placeholder" style={{ width: '100%', height: '100%', minHeight: 0 }}>Animação</div>;
  return <div ref={host} style={{ width: '100%', height: '100%' }} />;
}

// ─── Felicitações ─────────────────────────────────────────────────────────────

export interface GuestbookMessage { id: number | string; nome: string; mensagem: string; data?: string }

export interface GuestbookHandler {
  list: () => Promise<GuestbookMessage[]>;
  submit: (nome: string, mensagem: string) => Promise<void>;
}

const SAMPLE: GuestbookMessage[] = [
  { id: 1, nome: 'Ana e Carlos', mensagem: 'Muitas felicidades! Que este amor cresça a cada dia.' },
  { id: 2, nome: 'Tia Rosa', mensagem: 'Estamos muito felizes por vocês. Até ao grande dia!' },
];

type GuestbookProps = { node: NodeOf<'guestbook'>; handler?: GuestbookHandler; interactive: boolean; defaultName?: string };

/** O formulário no sítio ou, com display "popup", atrás de um botão (a janela vai para a raiz do convite). */
export function Guestbook(p: GuestbookProps) {
  const [aberto, setAberto] = useState(false);
  const raiz = useRef<HTMLElement | null>(null);
  const { display, label, labelIcon, title } = p.node.props;
  if (display !== 'popup') return <GuestbookCorpo {...p} />;
  const abrir = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!p.interactive) return;
    raiz.current = e.currentTarget.closest('.inv-root');
    setAberto(true);
  };
  return (
    <>
      <button type="button" className="inv-guestbook-abrir" style={partCss(p.node.props.parts?.open)} data-part="open" onClick={abrir}>
        {labelIcon && <span className="inv-button-icon" aria-hidden="true" dangerouslySetInnerHTML={{ __html: sanitizeSvg(labelIcon) }} />}
        {label ?? 'Felicitações'}
      </button>
      {aberto && raiz.current && createPortal(
        <div className="inv-presentes-janela" role="dialog" aria-modal="true" aria-label={title || label} onClick={() => setAberto(false)}>
          <div className="inv-presentes-painel" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="inv-presentes-fechar" aria-label="Fechar" onClick={() => setAberto(false)}>×</button>
            <GuestbookCorpo {...p} />
          </div>
        </div>,
        raiz.current,
      )}
    </>
  );
}

function GuestbookCorpo({ node, handler, interactive, defaultName }: GuestbookProps) {
  const { props } = node;
  const [messages, setMessages] = useState<GuestbookMessage[]>(handler ? [] : SAMPLE);
  const [nome, setNome] = useState(defaultName ?? '');
  const [mensagem, setMensagem] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [verMensagens, setVerMensagens] = useState(false);

  useEffect(() => { if (defaultName) setNome(defaultName); }, [defaultName]);
  // o formulário e a lista podem ser blocos diferentes: a mensagem enviada aparece logo na lista
  useEffect(() => {
    if (props.mode !== 'messages') return;
    const nova = (e: Event) => setMessages((m) => [(e as CustomEvent<GuestbookMessage>).detail, ...m]);
    window.addEventListener('inv:felicitacao', nova);
    return () => window.removeEventListener('inv:felicitacao', nova);
  }, [props.mode]);
  useEffect(() => {
    if (handler && props.showMessages) handler.list().then(setMessages).catch(() => setMessages([]));
  }, [handler, props.showMessages]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!handler || !interactive || nome.trim().length < 2 || mensagem.trim().length < 5) return;
    setState('sending');
    try {
      await handler.submit(nome.trim(), mensagem.trim());
      const nova = { id: Date.now(), nome: nome.trim(), mensagem: mensagem.trim() };
      setMessages((m) => [nova, ...m]);
      window.dispatchEvent(new CustomEvent('inv:felicitacao', { detail: nova }));
      setMensagem('');
      setState('sent');
    } catch {
      setState('error');
    }
  };

  const accent = props.accentColor ? (props.accentColor.startsWith('$') ? `var(--inv-c-${props.accentColor.slice(1)})` : props.accentColor) : undefined;
  const parts = props.parts ?? {};
  const t = (k: keyof typeof GUESTBOOK_DEFAULT_TEXTS) => textOr(GUESTBOOK_DEFAULT_TEXTS, props.texts, k);
  const field = partCss(parts.field);
  const label = partCss(parts.label);
  const mostrarFormulario = props.mode !== 'messages';
  const lista = props.showMessages && messages.length > 0 && (!props.messagesToggle || verMensagens) && (
    <div className="inv-guestbook-list">
      {messages.map((m) => (
        <figure key={m.id} className="inv-guestbook-msg" style={partCss(parts.message)} data-part="message">
          <blockquote style={partCss(parts.messageText)} data-part="messageText">{m.mensagem}</blockquote>
          <figcaption style={partCss(parts.messageAuthor)} data-part="messageAuthor">— {m.nome}</figcaption>
        </figure>
      ))}
    </div>
  );

  return (
    <div className="inv-guestbook" style={accent ? ({ ['--inv-rsvp-accent' as string]: accent }) : undefined}>
      <div className="inv-rsvp-title" style={partCss(parts.title)} data-part="title">{props.title}</div>
      {mostrarFormulario && <form className="inv-guestbook-form" onSubmit={send}>
        {props.nameLabel && <label className="inv-guestbook-label" style={label} data-part="label">{props.nameLabel}</label>}
        <input style={field} data-part="field" placeholder={props.namePlaceholder ?? (props.nameLabel ? '' : 'O seu nome')} aria-label={props.nameLabel ?? 'O seu nome'} value={nome} onChange={(e) => setNome(e.target.value)} disabled={!interactive} maxLength={120} />
        {props.messageLabel && <label className="inv-guestbook-label" style={label} data-part="label">{props.messageLabel}</label>}
        <textarea style={field} data-part="field" placeholder={props.texts?.messagePlaceholder ?? (props.messageLabel ? '' : t('messagePlaceholder'))} aria-label={props.messageLabel ?? 'A sua mensagem'} value={mensagem} onChange={(e) => setMensagem(e.target.value)} disabled={!interactive} rows={4} maxLength={2000} />
        <button type="submit" className="inv-rsvp-btn primary" style={partCss(parts.button)} data-part="button" disabled={!interactive || state === 'sending'}>
          {state === 'sending' ? t('sending') : props.buttonLabel}
        </button>
        {state === 'sent' && <div className="inv-rsvp-sub" style={{ margin: 0 }}>{t('sent')}</div>}
        {state === 'error' && <div className="inv-rsvp-sub" style={{ margin: 0, color: '#b42318' }}>{t('error')}</div>}
      </form>}
      {props.showMessages && props.messagesToggle && messages.length > 0 && (
        <button type="button" className="inv-guestbook-ver" style={partCss(parts.toggle)} data-part="toggle" aria-expanded={verMensagens} onClick={() => setVerMensagens((v) => !v)}>
          {props.messagesToggleIcon && <span className="inv-button-icon" aria-hidden="true" dangerouslySetInnerHTML={{ __html: sanitizeSvg(props.messagesToggleIcon) }} />}
          {props.messagesToggle}
        </button>
      )}
      {lista}
    </div>
  );
}

// ─── Música de fundo ──────────────────────────────────────────────────────────

/**
 * Botão flutuante de música. Os browsers só deixam tocar som depois de um toque,
 * por isso com autoplay a música começa no primeiro toque em qualquer parte do convite.
 */
export function MusicPlayer({ src, autoplay }: { src: string; autoplay: boolean }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!autoplay) return;
    const start = () => {
      audio.current?.play().then(() => setPlaying(true)).catch(() => {});
      window.removeEventListener('pointerdown', start);
      window.removeEventListener('inv:open', start);
    };
    window.addEventListener('pointerdown', start);
    window.addEventListener('inv:open', start); // ao abrir o convite pelo ecrã de abertura
    return () => { window.removeEventListener('pointerdown', start); window.removeEventListener('inv:open', start); };
  }, [autoplay]);

  const toggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    const a = audio.current;
    if (!a) return;
    if (a.paused) a.play().then(() => setPlaying(true)).catch(() => {});
    else { a.pause(); setPlaying(false); }
  };

  return (
    <>
      <audio ref={audio} src={src} loop preload="none" />
      <button type="button" className={`inv-music${playing ? ' playing' : ''}`} onClick={toggle} onPointerDown={(e) => e.stopPropagation()} aria-label={playing ? 'Pausar música' : 'Tocar música'}>
        {playing ? (
          <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1" /><rect x="14" y="5" width="4" height="14" rx="1" /></svg>
        ) : (
          <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M9 18V6l10-2v12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /><circle cx="6" cy="18" r="3" /><circle cx="16" cy="16" r="3" /></svg>
        )}
      </button>
    </>
  );
}
