// Abertura em envelope: fica por cima do convite até o convidado tocar. O lacre quebra,
// a aba abre, o cartão sobe e o envelope desaparece, deixando o convite por baixo.
// Desenhado só com CSS (cores do documento), sem imagens.
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import type { Opening } from '../documento/schema';
import { applyVariables, type InviteContext, variableValue } from '../documento/variables';
import { color, fillToCss } from './css';

type Phase = 'closed' | 'opening' | 'leaving';

// duração de cada passo (ms); no CSS, as transições seguem estes tempos
const OPEN_MS = 1500;
const LEAVE_MS = 650;

const VAR_KEYS = /\{\{\s*([\w.]+)\s*\}\}/g;

/** Texto com variáveis; no convite publicado, vazio se faltar algum dado (ex.: link sem convidado). */
function resolve(text: string, ctx: InviteContext, live: boolean): string {
  if (live && [...text.matchAll(VAR_KEYS)].some((m) => variableValue(m[1], ctx) == null)) return '';
  return applyVariables(text, ctx, live ? 'empty' : 'sample')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"');
}

export function Envelope({ opening, ctx, live, onOpen, onDone }: {
  opening: Opening;
  ctx: InviteContext;
  live: boolean;
  /** No toque (ainda dentro do gesto do convidado: a música pode começar). */
  onOpen: () => void;
  /** Quando o envelope já desapareceu. */
  onDone: () => void;
}) {
  const [phase, setPhase] = useState<Phase>('closed');
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const open = () => {
    if (phase !== 'closed') return;
    onOpen();
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const leaveAt = reduced ? 0 : OPEN_MS;
    if (!reduced) setPhase('opening');
    timers.current.push(window.setTimeout(() => setPhase('leaving'), leaveAt));
    timers.current.push(window.setTimeout(onDone, leaveAt + LEAVE_MS));
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); }
  };

  const seal = resolve(opening.sealText, ctx, live);
  const label = resolve(opening.label, ctx, live);
  const vars = {
    '--env': color(opening.color),
    '--env-liner': color(opening.liner),
    '--env-seal': color(opening.seal),
    '--env-text': color(opening.textColor),
    background: fillToCss(opening.background),
  } as CSSProperties;

  return (
    <div
      className={`inv-opening inv-opening-${phase}`}
      style={vars}
      role="button"
      tabIndex={0}
      aria-label="Abrir o convite"
      onClick={open}
      onKeyDown={onKey}
    >
      <div className="inv-env" aria-hidden>
        <div className="inv-env-back" />
        <div className="inv-env-letter">
          {seal && <span className="inv-env-letter-mark">{seal}</span>}
          <span className="inv-env-letter-line" />
        </div>
        <div className="inv-env-side left" />
        <div className="inv-env-side right" />
        <div className="inv-env-pocket" />
        <div className="inv-env-flap">
          <div className="inv-env-flap-front" />
          <div className="inv-env-flap-back" />
        </div>
        <div className="inv-env-seal"><span>{seal}</span></div>
      </div>
      {label && <div className="inv-env-label">{label}</div>}
      <div className="inv-env-hint">Toque para abrir</div>
    </div>
  );
}
