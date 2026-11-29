// Blocos com comportamento: contagem decrescente, mapa, vídeo, galeria e confirmação de presença.
import { useEffect, useState } from 'react';
import { partCss, RSVP_DEFAULT_TEXTS, textOr } from './parts';
import type { NodeOf } from '../documento/schema';
import { applyVariables, type InviteContext } from '../documento/variables';

// ─── Contagem decrescente ─────────────────────────────────────────────────────

function targetDate(target: string, ctx: InviteContext): Date | null {
  const iso = target === 'evento' ? (ctx.evento?.data ? `${ctx.evento.data.slice(0, 10)}T${(ctx.evento.hora ?? '00:00').slice(0, 5)}:00` : null) : target;
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function Countdown({ node, ctx }: { node: NodeOf<'countdown'>; ctx: InviteContext }) {
  const { props } = node;
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  // sem data do evento (ex.: template no catálogo) mostra 30 dias de exemplo
  const target = targetDate(props.target, ctx) ?? new Date(now + 30 * 86_400_000);
  const diff = Math.max(0, target.getTime() - now);
  if (diff === 0 && props.finishedText) return <div className="inv-countdown-done">{props.finishedText}</div>;

  const units = [
    ['days', Math.floor(diff / 86_400_000)],
    ['hours', Math.floor(diff / 3_600_000) % 24],
    ['minutes', Math.floor(diff / 60_000) % 60],
    ['seconds', Math.floor(diff / 1000) % 60],
  ] as const;

  return (
    <>
      {units
        .filter(([k]) => props.show[k])
        .map(([k, v]) => (
          <div key={k} className="inv-countdown-unit">
            <span className="inv-countdown-num">{String(v).padStart(2, '0')}</span>
            <span className="inv-countdown-label">{props.labels[k]}</span>
          </div>
        ))}
    </>
  );
}

// ─── Mapa ─────────────────────────────────────────────────────────────────────

export function MapEmbed({ node, ctx, interactive }: { node: NodeOf<'map'>; ctx: InviteContext; interactive: boolean }) {
  const query = node.props.source === 'evento' ? ctx.evento?.local || '' : node.props.query || '';
  if (!query) return <div className="inv-image-placeholder" style={{ height: '100%' }}>Local do evento</div>;
  const src = `https://www.google.com/maps?q=${encodeURIComponent(query)}&z=${node.props.zoom}&output=embed`;
  return <iframe title="Mapa" src={src} loading="lazy" style={{ pointerEvents: interactive ? 'auto' : 'none' }} referrerPolicy="no-referrer-when-downgrade" />;
}

// ─── Vídeo ────────────────────────────────────────────────────────────────────

export function videoEmbedUrl(url: string, opts: { autoplay: boolean; muted: boolean; loop: boolean; controls: boolean }): { kind: 'iframe' | 'video'; src: string } | null {
  if (!url) return null;
  const yt = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/);
  if (yt) {
    const q = new URLSearchParams({ autoplay: opts.autoplay ? '1' : '0', mute: opts.muted ? '1' : '0', controls: opts.controls ? '1' : '0', rel: '0', playsinline: '1' });
    if (opts.loop) { q.set('loop', '1'); q.set('playlist', yt[1]); }
    return { kind: 'iframe', src: `https://www.youtube-nocookie.com/embed/${yt[1]}?${q}` };
  }
  const vimeo = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vimeo) {
    const q = new URLSearchParams({ autoplay: opts.autoplay ? '1' : '0', muted: opts.muted ? '1' : '0', loop: opts.loop ? '1' : '0' });
    return { kind: 'iframe', src: `https://player.vimeo.com/video/${vimeo[1]}?${q}` };
  }
  return { kind: 'video', src: url };
}

export function Video({ node, interactive, live }: { node: NodeOf<'video'>; interactive: boolean; live?: boolean }) {
  const embed = videoEmbedUrl(node.props.url, node.props);
  if (!embed) return live ? null : <div className="inv-image-placeholder" style={{ height: '100%' }}>Vídeo</div>;
  const style = { pointerEvents: interactive ? ('auto' as const) : ('none' as const) };
  if (embed.kind === 'iframe') {
    return <iframe title="Vídeo" src={embed.src} style={style} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen loading="lazy" />;
  }
  return <video src={embed.src} style={style} autoPlay={node.props.autoplay} muted={node.props.muted} loop={node.props.loop} controls={node.props.controls} playsInline />;
}

// ─── Calendário ─

const SEMANA: Record<string, string[]> = { pt: ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'], en: ['S', 'M', 'T', 'W', 'T', 'F', 'S'] };

/** O mês do evento em grelha, a começar ao domingo, com o dia marcado. */
export function Calendario({ node, ctx }: { node: NodeOf<'calendar'>; ctx: InviteContext }) {
  const m = ctx.evento?.data?.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return null;
  const [ano, mes, dia] = [Number(m[1]), Number(m[2]) - 1, Number(m[3])];
  const inicio = new Date(ano, mes, 1).getDay();
  const total = new Date(ano, mes + 1, 0).getDate();
  const anterior = new Date(ano, mes, 0).getDate();
  const celulas = Math.ceil((inicio + total) / 7) * 7;
  const accent = (c?: string) => (c ? (c.startsWith('$') ? `var(--inv-c-${c.slice(1)})` : c) : undefined);
  const style = { ['--inv-cal-bg' as string]: accent(node.props.accentColor) ?? 'var(--inv-c-primary)', ['--inv-cal-fg' as string]: accent(node.props.accentText) ?? '#fff' };
  return (
    <div className="inv-calendar" style={style}>
      {(SEMANA[ctx.locale ?? 'pt'] ?? SEMANA.pt).map((d, i) => <span key={i} className="inv-calendar-semana">{d}</span>)}
      {Array.from({ length: celulas }, (_, i) => {
        const n = i - inicio + 1;
        const fora = n < 1 || n > total;
        const valor = n < 1 ? anterior + n : n > total ? n - total : n;
        return <span key={i} className={`inv-calendar-dia${fora ? ' fora' : ''}${n === dia ? ' marcado' : ''}`}>{valor}</span>;
      })}
    </div>
  );
}

// ─── Galeria ──────────────────────────────────────────────────────────────────

export function Gallery({ node, ctx, live }: { node: NodeOf<'gallery'>; ctx: InviteContext; live?: boolean }) {
  const images = node.props.source === 'evento'
    ? (ctx.evento?.galeria ?? []).map((src) => ({ src, alt: '' }))
    : node.props.images;
  // sem fotos: no editor mostra onde fica a galeria; no convite publicado não mostra nada, e a
  // galeria do evento ainda vazia esconde a sua secção (não fica só o título)
  if (images.length === 0) {
    if (!live) return <div className="inv-image-placeholder">Galeria de fotos</div>;
    if (node.props.source !== 'evento') return null;
    return node.props.hideSectionWhenEmpty === false ? <span data-vazio={node.id} hidden /> : <span className="inv-dados-vazio" hidden />;
  }
  return (
    <>
      {images.map((img, i) => (
        <img key={`${img.src}-${i}`} src={img.src} alt={img.alt} loading="lazy" draggable={false} />
      ))}
    </>
  );
}

// ─── Confirmação de presença ──────────────────────────────────────────────────

export interface RsvpState {
  status: 'Pendente' | 'Confirmado' | 'Rejeitado';
  maxPeople: number;
  confirmedPeople?: number | null;
}

export interface RsvpHandler {
  state: RsvpState | null; // null = sem convidado (link sem token)
  submit: (attending: boolean, people: number) => Promise<void>;
}

export function Rsvp({ node, handler, interactive, ctx }: { node: NodeOf<'rsvp'>; handler?: RsvpHandler; interactive: boolean; ctx?: InviteContext }) {
  const { props } = node;
  const [busy, setBusy] = useState(false);
  const [people, setPeople] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const state = handler?.state;
  const parts = props.parts ?? {};
  // os textos aceitam variáveis (ex.: o nome do convidado); sem convidado ficam vazias
  const vars = (t: string) => (ctx ? applyVariables(t, ctx, interactive ? 'empty' : 'sample') : t);
  const t = (k: keyof typeof RSVP_DEFAULT_TEXTS) => vars(textOr(RSVP_DEFAULT_TEXTS, props.texts, k));

  useEffect(() => {
    if (state?.maxPeople) setPeople(state.confirmedPeople || state.maxPeople);
  }, [state?.maxPeople, state?.confirmedPeople]);

  const send = async (attending: boolean) => {
    if (!handler || !interactive) return;
    setBusy(true);
    setError(null);
    try {
      await handler.submit(attending, people);
    } catch {
      setError(t('error'));
    } finally {
      setBusy(false);
    }
  };

  const accent = props.accentColor ? ({ ['--inv-rsvp-accent' as string]: props.accentColor.startsWith('$') ? `var(--inv-c-${props.accentColor.slice(1)})` : props.accentColor }) : undefined;
  const answered = state && state.status !== 'Pendente';
  const card = props.variant === 'card';
  const confirmedText = state?.confirmedPeople && state.confirmedPeople > 1 ? t('confirmedMany').replace(/\{n\}/g, String(state.confirmedPeople)) : t('confirmed');
  const subtitle = state === null && interactive ? t('noGuest') : t('subtitle');

  return (
    <div className={card ? 'inv-rsvp-card' : ''} style={{ ...accent, ...partCss(parts.card) }} data-part="card">
      <div className="inv-rsvp-title" style={partCss(parts.title)} data-part="title">{vars(props.title)}</div>
      {answered ? (
        <>
          <div className="inv-rsvp-done" style={partCss(parts.done)} data-part="done">
            {state.status === 'Confirmado' ? confirmedText : t('declined')}
          </div>
          <div className="inv-rsvp-actions" style={{ marginTop: 16 }}>
            <button type="button" className="inv-rsvp-btn" style={partCss(parts.buttonSecondary)} data-part="buttonSecondary" disabled={busy} onClick={() => send(state.status !== 'Confirmado')}>
              {state.status === 'Confirmado' ? t('changeToNo') : t('changeToYes')}
            </button>
          </div>
        </>
      ) : (
        <>
          {subtitle && <div className="inv-rsvp-sub" style={partCss(parts.subtitle)} data-part="subtitle">{subtitle}</div>}
          {state && state.maxPeople > 1 && (
            <label className="inv-rsvp-people" style={partCss(parts.people)} data-part="people">
              {t('people')}
              <select value={people} onChange={(e) => setPeople(Number(e.target.value))} disabled={busy}>
                {Array.from({ length: state.maxPeople }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </label>
          )}
          <div className="inv-rsvp-actions">
            <button type="button" className="inv-rsvp-btn primary" style={partCss(parts.button)} data-part="button" disabled={busy || (interactive && !state)} onClick={() => send(true)}>{t('confirm')}</button>
            {t('decline') && <button type="button" className="inv-rsvp-btn" style={partCss(parts.buttonSecondary)} data-part="buttonSecondary" disabled={busy || (interactive && !state)} onClick={() => send(false)}>{t('decline')}</button>}
          </div>
        </>
      )}
      {error && <div className="inv-rsvp-sub" style={{ marginTop: 12, color: '#b42318' }}>{error}</div>}
    </div>
  );
}
