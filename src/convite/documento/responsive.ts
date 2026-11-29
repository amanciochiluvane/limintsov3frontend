// Herança entre breakpoints: tablet herda do computador, telemóvel herda do tablet.
import type { Breakpoint, Frame, ResponsiveFrame, ResponsiveStyle, Style } from './schema';

/** Cadeia de breakpoints de que um breakpoint herda, do mais geral para o mais específico. */
export const INHERITANCE: Record<Breakpoint, Breakpoint[]> = {
  desktop: ['desktop'],
  tablet: ['desktop', 'tablet'],
  mobile: ['desktop', 'tablet', 'mobile'],
};

/** Estilo efetivo num breakpoint (com herança). */
export function resolveStyle(style: ResponsiveStyle, bp: Breakpoint): Style {
  const out: Style = {};
  for (const b of INHERITANCE[bp]) Object.assign(out, style[b]);
  return out;
}

/** Frame efetivo num breakpoint: o mais específico definido. */
export function resolveFrame(frame: ResponsiveFrame, bp: Breakpoint): Frame {
  const chain = INHERITANCE[bp];
  for (let i = chain.length - 1; i >= 0; i--) {
    const f = frame[chain[i]];
    if (f) return f;
  }
  return frame.desktop;
}

/** Breakpoint onde está definido o valor efetivo de uma propriedade (para o indicador "herdado"). */
export function styleSource<K extends keyof Style>(style: ResponsiveStyle, bp: Breakpoint, key: K): Breakpoint | null {
  const chain = INHERITANCE[bp];
  for (let i = chain.length - 1; i >= 0; i--) {
    const s = style[chain[i]];
    if (s && s[key] !== undefined) return chain[i];
  }
  return null;
}
