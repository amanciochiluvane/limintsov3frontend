// Renderizador do convite: o mesmo componente desenha a tela do editor, a pré-visualização
// e o convite publicado que o convidado abre.
import { createContext, memo, useCallback, useContext, useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from 'react';
import type { Accordion, Action, InviteDoc, Node, NodeOf } from '../documento/schema';
import { sanitizeHtml } from '../documento/sanitize';
import { applyVariables, type InviteContext } from '../documento/variables';
import { color, documentCss, fillToCss, nodeClass, usedFonts } from './css';
import { useGoogleFonts } from './fonts';
import { recolorSvg, sanitizeSvg } from './svg';
import { Countdown, Gallery, MapEmbed, Rsvp, Video, type RsvpHandler, Calendario } from './widgets';
import { Guestbook, Lottie, MusicPlayer, type GuestbookHandler } from './extras';
import { SectionDividers } from './dividers';
import { DesktopLock, useIsDesktop } from './DesktopLock';
import { Envelope } from './Envelope';
import { Declaracoes, Presentes, Programa } from './dados';
import { cleanClassName } from './customCss';
import './invite.css';

export type RenderMode = 'edit' | 'preview' | 'live';

interface RenderEnv {
  nodes: Record<string, Node>;
  mode: RenderMode;
  ctx: InviteContext;
  rsvp?: RsvpHandler;
  guestbook?: GuestbookHandler;
  onAction?: (action: Action) => void;
  /** Nó em edição de texto no editor: em vez do texto, desenha o editor fornecido (no mesmo sítio e com as mesmas classes). */
  editingTextId?: string | null;
  textEditor?: (node: NodeOf<'text'>, attrs: Common) => ReactNode;
  /** Ecrã de abertura já fechado pelo convidado. */
  coverOpened: boolean;
  openCover: () => void;
  /** A página desceu do primeiro ecrã (barras fixas que só aparecem ao rolar). */
  scrolled: boolean;
}

const Env = createContext<RenderEnv | null>(null);
const useEnv = () => useContext(Env)!;

export interface InviteRendererProps {
  doc: InviteDoc;
  mode: RenderMode;
  ctx?: InviteContext;
  rsvp?: RsvpHandler;
  guestbook?: GuestbookHandler;
  onAction?: (action: Action) => void;
  editingTextId?: string | null;
  textEditor?: (node: NodeOf<'text'>, attrs: Common) => ReactNode;
  className?: string;
  style?: CSSProperties;
  /** Sem a abertura (envelope), ex.: nas miniaturas. */
  noOpening?: boolean;
}

export function InviteRenderer({ doc, mode, ctx = {}, rsvp, guestbook, onAction, editingTextId, textEditor, className, style, noOpening }: InviteRendererProps) {
  const css = useMemo(() => documentCss(doc), [doc]);
  const musicSrc = doc.page.music?.source === 'evento' ? ctx.evento?.musica : doc.page.music?.src;
  const isDesktop = useIsDesktop();
  // o convite é só para telemóvel: publicado, no computador mostra o código QR para o abrir lá
  const locked = mode === 'live' && isDesktop;
  useGoogleFonts(useMemo(() => usedFonts(doc), [doc]));
  const rootRef = useRef<HTMLDivElement>(null);
  const [coverOpened, setCoverOpened] = useState(false);
  // envelope: só para o convidado (convite publicado e pré-visualização), nunca na tela do editor
  const opening = mode !== 'edit' && !noOpening ? doc.page.opening : undefined;
  const [envelopeGone, setEnvelopeGone] = useState(false);
  // as animações só começam depois de abrir o convite (senão correm por trás da capa ou do envelope)
  const hasCover = useMemo(() => doc.root.some((id) => (doc.nodes[id] as NodeOf<'section'> | undefined)?.props.cover), [doc.root, doc.nodes]);
  const animate = (mode === 'live' || mode === 'preview') && (!opening || envelopeGone);
  useEntranceAnimations(rootRef, animate && (!hasCover || coverOpened));
  // o conteúdo da própria capa anima logo (é o que o convidado vê primeiro)
  useEntranceAnimations(rootRef, animate && hasCover && !coverOpened, '.inv-cover ');
  const scrolled = useScrolledPastFirstScreen(mode !== 'edit' && doc.root.some((id) => (doc.nodes[id] as NodeOf<'section'> | undefined)?.props.pinnedReveal));
  const startMusic = useCallback(() => window.dispatchEvent(new Event('inv:open')), []);
  const openCover = useCallback(() => {
    setCoverOpened(true);
    window.dispatchEvent(new Event('inv:open')); // o leitor de música começa a tocar
  }, []);

  const env = useMemo<RenderEnv>(
    () => ({ nodes: doc.nodes, mode, ctx: { ...ctx, locale: doc.meta.locale }, rsvp, guestbook, onAction, editingTextId, textEditor, coverOpened, openCover, scrolled }),
    [doc.nodes, mode, ctx, doc.meta.locale, rsvp, guestbook, onAction, editingTextId, textEditor, coverOpened, openCover, scrolled]
  );

  if (locked) {
    return (
      <>
        <style>{css}</style>
        <div className="inv-root" style={style}>
          <DesktopLock url={typeof window !== 'undefined' ? window.location.href : ''} />
        </div>
      </>
    );
  }

  return (
    <Env.Provider value={env}>
      <style>{css}</style>
      <div ref={rootRef} className={`inv-root${mode === 'edit' ? ' inv-editing' : ' inv-telemovel'}${className ? ` ${className}` : ''}`} style={style} lang={doc.meta.locale}>
        {doc.root.map((id) => <NodeView key={id} id={id} />)}
        {musicSrc && mode !== 'edit' && <MusicPlayer src={musicSrc} autoplay={doc.page.music!.autoplay} />}
      </div>
      {opening && !envelopeGone && (
        <Envelope opening={opening} ctx={env.ctx} live={mode === 'live'} onOpen={startMusic} onDone={() => setEnvelopeGone(true)} />
      )}
    </Env.Provider>
  );
}

/** A página já desceu mais de meio ecrã (as barras fixas "ao rolar" aparecem). */
function useScrolledPastFirstScreen(enabled: boolean) {
  const [past, setPast] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    // a janela (convite publicado) ou o contentor que rola (pré-visualização no editor)
    const check = (e?: Event) => {
      const el = e?.target instanceof Element ? e.target : null;
      setPast(el ? el.scrollTop > el.clientHeight * 0.5 : window.scrollY > window.innerHeight * 0.5);
    };
    check();
    document.addEventListener('scroll', check, { passive: true, capture: true });
    return () => document.removeEventListener('scroll', check, { capture: true });
  }, [enabled]);
  return past;
}

/** Ativa as animações de entrada quando os nós entram no ecrã (scope: só dentro de um seletor). */
function useEntranceAnimations(rootRef: React.RefObject<HTMLDivElement | null>, enabled: boolean, scope = '') {
  useEffect(() => {
    const root = rootRef.current;
    if (!root || !enabled) return;
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add('inv-in');
          io.unobserve(e.target);
        }
      }),
      { threshold: 0.12, rootMargin: '0px 0px -5% 0px' }
    );
    const observe = () => root.querySelectorAll(`${scope}.inv-anim:not(.inv-in)`).forEach((el) => io.observe(el));
    observe();
    const mo = new MutationObserver(observe);
    mo.observe(root, { childList: true, subtree: true });
    return () => { io.disconnect(); mo.disconnect(); };
  }, [rootRef, enabled, scope]);
}

const NodeView = memo(function NodeView({ id }: { id: string }) {
  const env = useEnv();
  const node = env.nodes[id];
  if (!node) return null;
  return <NodeElement node={node} />;
});

function animationProps(node: Node, mode: RenderMode): { className: string; style?: CSSProperties } {
  const a = node.animation;
  if (!a || a.entrance === 'none' || mode === 'edit') return { className: '' };
  return {
    className: ` inv-anim inv-anim-${a.entrance}`,
    style: { transitionDuration: `${a.duration}ms`, transitionDelay: `${a.delay}ms` },
  };
}

function withLoop(node: Node, mode: RenderMode, children: ReactNode) {
  const loop = node.animation?.loop;
  if (!loop || loop === 'none' || mode === 'edit') return children;
  return <div className={`inv-loop inv-loop-${loop}`}>{children}</div>;
}

function actionHref(action: Action | undefined): string | undefined {
  if (!action) return undefined;
  switch (action.kind) {
    case 'url': return action.href;
    case 'whatsapp': return `https://wa.me/${action.phone.replace(/\D/g, '')}${action.text ? `?text=${encodeURIComponent(action.text)}` : ''}`;
    case 'scroll': return `#${action.target}`;
    default: return undefined;
  }
}

function useActionHandler(action: Action | undefined) {
  const { mode, onAction, openCover } = useEnv();
  return (e: MouseEvent) => {
    if (mode === 'edit') { e.preventDefault(); return; }
    if (!action || action.kind === 'none') return;
    if (action.kind === 'open') { e.preventDefault(); openCover(); return; }
    if (action.kind === 'scroll') {
      e.preventDefault();
      // o destino é um nó ou a âncora de uma secção (ex.: "#rsvp" nas barras de navegação importadas)
      const el = document.querySelector(`[data-node-id="${CSS.escape(action.target)}"]`) ?? document.getElementById(action.target);
      el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    if (action.kind === 'url' || action.kind === 'whatsapp') return; // o <a> trata
    e.preventDefault();
    onAction?.(action);
  };
}

function NodeElement({ node }: { node: Node }) {
  const env = useEnv();
  const anim = animationProps(node, env.mode);
  const common = {
    className: `${nodeClass(node.id)}${node.className ? ` ${cleanClassName(node.className)}` : ''}${anim.className}`,
    style: anim.style,
    'data-node-id': node.id,
    'data-node-type': node.type,
    ...(node.position === 'free' ? { 'data-free': '' } : {}),
  };

  switch (node.type) {
    case 'section': {
      // ecrã de abertura: fixo por cima do convite até ser aberto (no editor é uma secção normal)
      const cover = node.props.cover && env.mode !== 'edit';
      if (cover && env.coverOpened) return null;
      const pinned = node.props.pinned && env.mode !== 'edit'
        ? ` inv-pinned-${node.props.pinned}${node.props.pinnedReveal && !env.scrolled ? ' inv-pinned-hidden' : ''}`
        : '';
      return (
        <section {...common} className={`inv-section ${common.className}${cover ? ' inv-cover' : ''}${pinned}`} id={node.props.anchor || undefined}>
          <SectionDividers top={node.props.dividers?.top} bottom={node.props.dividers?.bottom} />
          <div className="inv-sec-inner">
            {node.children.filter((c) => env.nodes[c]?.position !== 'free').map((c) => <NodeView key={c} id={c} />)}
          </div>
          {node.children.filter((c) => env.nodes[c]?.position === 'free').map((c) => <NodeView key={c} id={c} />)}
        </section>
      );
    }
    case 'container':
      return <ContainerElement node={node} common={common} />;
    case 'text':
      return <TextElement node={node} common={common} />;
    case 'image':
      return <ImageElement node={node} common={common} />;
    case 'decoration':
      return <DecorationElement node={node} common={common} />;
    case 'shape':
      return <div {...common} className={`inv-shape inv-shape-${node.props.shape} ${common.className}`}>{withLoop(node, env.mode, null)}</div>;
    case 'button':
      return <ButtonElement node={node} common={common} />;
    case 'divider':
      return (
        <div {...common} className={`inv-divider ${common.className}`}>
          {node.props.variant === 'ornament'
            ? <div className="inv-divider-ornament"><span>{node.props.ornament || '❦'}</span></div>
            : node.props.variant === 'icon'
              ? (
                <div className="inv-divider-icon">
                  {node.props.icon?.startsWith('http')
                    ? <span><img src={node.props.icon} alt="" /></span>
                    : <span dangerouslySetInnerHTML={{ __html: sanitizeSvg(node.props.icon ?? '') }} />}
                </div>
              )
              : <div className={`inv-divider-${node.props.variant}`} />}
        </div>
      );
    case 'spacer':
      return <div {...common} className={`inv-spacer ${common.className}`} />;
    case 'calendar':
      return <div {...common} className={`inv-calendar-wrap ${common.className}`}><Calendario node={node} ctx={env.ctx} /></div>;
    case 'countdown':
      return (
        <div {...common} className={`inv-countdown inv-countdown-${node.props.variant} ${common.className}`}>
          <Countdown node={node} ctx={env.ctx} />
        </div>
      );
    case 'map':
      return <div {...common} className={`inv-map ${common.className}`}><MapEmbed node={node} ctx={env.ctx} interactive={env.mode !== 'edit'} /></div>;
    case 'rsvp':
      return <div {...common} className={`inv-rsvp ${common.className}`} id="confirmar"><Rsvp node={node} handler={env.rsvp} interactive={env.mode === 'live'} ctx={env.ctx} /></div>;
    case 'video':
      return <div {...common} className={`inv-video ${common.className}`}><Video node={node} interactive={env.mode !== 'edit'} live={env.mode === 'live'} /></div>;
    case 'gallery':
      return (
        <div {...common} className={`inv-gallery inv-gallery-${node.props.layout} ${common.className}`} style={{ ...common.style, ['--inv-cols' as string]: node.props.columns }}>
          <Gallery node={node} ctx={env.ctx} live={env.mode === 'live'} />
        </div>
      );
    case 'icon':
      return <IconElement node={node} common={common} />;
    case 'lottie':
      return <div {...common} className={`inv-lottie ${common.className}`}>{withLoop(node, env.mode, <Lottie node={node} play={env.mode !== 'edit'} />)}</div>;
    case 'program':
      return <div {...common} className={`inv-programa-wrap ${common.className}`}><Programa node={node} ctx={env.ctx} mode={env.mode} /></div>;
    case 'gifts':
      return <div {...common} className={`inv-presentes-wrap ${common.className}`}><Presentes node={node} ctx={env.ctx} mode={env.mode} /></div>;
    case 'statements':
      return <div {...common} className={`inv-declaracoes-wrap ${common.className}`}><Declaracoes node={node} ctx={env.ctx} mode={env.mode} /></div>;
    case 'guestbook':
      return (
        <div {...common} className={`inv-guestbook-wrap ${common.className}`}>
          <Guestbook node={node} handler={env.guestbook} interactive={env.mode === 'live'} defaultName={env.ctx.convidado?.nome ?? undefined} />
        </div>
      );
  }
}

export type Common = { className: string; style?: CSSProperties; 'data-node-id': string; 'data-node-type': string };

function ContainerElement({ node, common }: { node: NodeOf<'container'>; common: Common }) {
  if (node.props.accordion) return <AccordionElement node={node} accordion={node.props.accordion} common={common} />;
  return <PlainContainer node={node} common={common} />;
}

/** Acordeão: cada filho é um item com título; no editor ficam todos abertos para se editar. */
function AccordionElement({ node, accordion, common }: { node: NodeOf<'container'>; accordion: Accordion; common: Common }) {
  const env = useEnv();
  const editing = env.mode === 'edit';
  const [open, setOpen] = useState<Set<number>>(() => new Set(
    node.children.map((_, i) => i).filter((i) => accordion.open === 'all' || (accordion.open === 'first' && i === 0)),
  ));
  const toggle = (i: number) => setOpen((prev) => {
    const next = new Set(prev);
    if (next.has(i)) next.delete(i); else next.add(i);
    return next;
  });
  const vars = {
    ...(accordion.headerFill && accordion.headerFill.kind !== 'none' ? { '--acc-bg': fillToCss(accordion.headerFill) } : {}),
    ...(accordion.headerColor ? { '--acc-fg': color(accordion.headerColor) } : {}),
    ...(accordion.borderColor ? { '--acc-border': color(accordion.borderColor) } : {}),
    ...(accordion.radius !== undefined ? { '--acc-radius': `${accordion.radius}px` } : {}),
  } as CSSProperties;
  const lead = accordion.leadIcon ? <span className="inv-button-icon" aria-hidden="true" dangerouslySetInnerHTML={{ __html: sanitizeSvg(accordion.leadIcon) }} /> : null;
  return (
    <div {...common} className={`inv-container inv-accordion ${common.className}`} style={{ ...common.style, ...vars }}>
      {node.children.map((c, i) => {
        const isOpen = editing || open.has(i);
        const title = applyVariables(accordion.titles[i]?.trim() || `Item ${i + 1}`, env.ctx, env.mode === 'live' ? 'empty' : 'sample');
        return (
          <div key={c} className={`inv-acc-item${isOpen ? ' open' : ''}`}>
            <button type="button" className={`inv-acc-head${accordion.centered ? ' center' : ''}`} aria-expanded={isOpen} onClick={editing ? undefined : () => toggle(i)}>
              {accordion.leadIcon && !accordion.leadIconEnd && lead}
              <span>{title}</span>
              {accordion.leadIcon && accordion.leadIconEnd && lead}
              {!accordion.leadIcon && <span className={`inv-acc-icon ${accordion.icon}`} aria-hidden="true" />}
            </button>
            <div className="inv-acc-panel"><div><NodeView id={c} /></div></div>
          </div>
        );
      })}
    </div>
  );
}

function PlainContainer({ node, common }: { node: NodeOf<'container'>; common: Common }) {
  const env = useEnv();
  const onClick = useActionHandler(node.props.action);
  const children = (
    <>
      <SectionDividers top={node.props.dividers?.top} bottom={node.props.dividers?.bottom} />
      {node.children.map((c) => <NodeView key={c} id={c} />)}
    </>
  );
  const href = actionHref(node.props.action);
  if (node.props.action && node.props.action.kind !== 'none') {
    return <a {...common} className={`inv-container ${common.className}`} href={href ?? '#'} onClick={onClick} target={node.props.action.kind === 'url' && node.props.action.newTab ? '_blank' : undefined} rel="noopener noreferrer">{withLoop(node, env.mode, children)}</a>;
  }
  return <div {...common} className={`inv-container ${common.className}`}>{children}</div>;
}

function TextElement({ node, common }: { node: NodeOf<'text'>; common: Common }) {
  const env = useEnv();
  const html = useMemo(
    () => applyVariables(sanitizeHtml(node.props.html), env.ctx, env.mode === 'live' ? 'empty' : 'sample'),
    [node.props.html, env.ctx, env.mode]
  );
  if (env.editingTextId === node.id && env.textEditor) {
    return <>{env.textEditor(node, { ...common, className: `inv-text ${common.className}` })}</>;
  }
  const Tag = node.props.tag;
  return <Tag {...common} className={`inv-text ${common.className}`} dangerouslySetInnerHTML={{ __html: html }} />;
}

function ImageElement({ node, common }: { node: NodeOf<'image'>; common: Common }) {
  const env = useEnv();
  const onClick = useActionHandler(node.props.action);
  const mask = node.props.mask !== 'none' ? ` inv-mask-${node.props.mask}` : '';
  if (!node.props.src) {
    if (env.mode === 'live') return null;
    return <div {...common} className={`inv-image inv-image-placeholder${mask} ${common.className}`}>Imagem</div>;
  }
  const img = <img src={node.props.src} alt={node.props.alt} loading="lazy" draggable={false} />;
  const href = actionHref(node.props.action);
  if (node.props.action && node.props.action.kind !== 'none') {
    return <a {...common} className={`inv-image${mask} ${common.className}`} href={href ?? '#'} onClick={onClick} target="_blank" rel="noopener noreferrer">{withLoop(node, env.mode, img)}</a>;
  }
  return <div {...common} className={`inv-image${mask} ${common.className}`}>{withLoop(node, env.mode, img)}</div>;
}

function DecorationElement({ node, common }: { node: NodeOf<'decoration'>; common: Common }) {
  const env = useEnv();
  const svg = useMemo(() => (node.props.svg ? recolorSvg(sanitizeSvg(node.props.svg), node.props.colors) : null), [node.props.svg, node.props.colors]);
  let content: ReactNode = null;
  if (svg) content = <span style={{ display: 'contents' }} dangerouslySetInnerHTML={{ __html: svg }} />;
  else if (node.props.src) content = <img src={node.props.src} alt="" loading="lazy" draggable={false} />;
  else if (env.mode !== 'live') content = <div className="inv-image-placeholder" style={{ width: '100%', height: '100%', minHeight: 0 }}>Decoração</div>;
  return <div {...common} className={`inv-decoration ${common.className}`} aria-hidden="true">{withLoop(node, env.mode, content)}</div>;
}

function ButtonElement({ node, common }: { node: NodeOf<'button'>; common: Common }) {
  const onClick = useActionHandler(node.props.action);
  const href = actionHref(node.props.action);
  const external = node.props.action.kind === 'url' ? node.props.action.newTab : node.props.action.kind === 'whatsapp';
  const icon = useMemo(() => (node.props.icon ? sanitizeSvg(node.props.icon) : ''), [node.props.icon]);
  return (
    <a {...common} className={`inv-button ${common.className}`} href={href ?? '#'} onClick={onClick} target={external ? '_blank' : undefined} rel="noopener noreferrer" role="button">
      {icon && <span className="inv-button-icon" aria-hidden="true" dangerouslySetInnerHTML={{ __html: icon }} />}
      {node.props.label}
    </a>
  );
}

function IconElement({ node, common }: { node: NodeOf<'icon'>; common: Common }) {
  const svg = useMemo(() => sanitizeSvg(node.props.svg), [node.props.svg]);
  const onClick = useActionHandler(node.props.action);
  const inner = <span style={{ display: 'block', width: '100%', height: '100%', fill: 'currentColor' }} dangerouslySetInnerHTML={{ __html: svg }} />;
  if (node.props.action && node.props.action.kind !== 'none') {
    return <a {...common} href={actionHref(node.props.action) ?? '#'} onClick={onClick} target="_blank" rel="noopener noreferrer">{inner}</a>;
  }
  return <div {...common}>{inner}</div>;
}
