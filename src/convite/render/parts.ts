// Partes dos blocos de confirmação e felicitações: textos de origem e aparência de cada parte.
import type { CSSProperties } from 'react';
import type { PartStyle } from '../documento/schema';
import { color, font } from './css';

/** Textos de origem da confirmação ({n} = número de pessoas). */
export const RSVP_DEFAULT_TEXTS = {
  subtitle: 'Por favor, confirme a sua presença através das opções abaixo:',
  noGuest: 'Abra o convite pelo link que recebeu para confirmar.',
  people: 'Número de pessoas',
  confirm: 'Confirmar presença',
  decline: 'Recusar convite',
  confirmed: 'Presença confirmada. Obrigado!',
  confirmedMany: 'Presença confirmada para {n} pessoas. Obrigado!',
  declined: 'Lamentamos que não possa estar presente.',
  changeToNo: 'Afinal não posso ir',
  changeToYes: 'Afinal vou',
  error: 'Não foi possível registar a resposta. Tente novamente.',
} as const;

/** Textos de origem das felicitações. */
export const GUESTBOOK_DEFAULT_TEXTS = {
  messagePlaceholder: 'Escreva a sua mensagem…',
  sending: 'A enviar…',
  sent: 'Obrigado pela sua mensagem!',
  error: 'Não foi possível enviar. Tente de novo.',
} as const;

/** O texto mudado pela pessoa ou o de origem (texto vazio também conta: esconde a linha). */
export function textOr<T extends Record<string, string>>(defaults: T, custom: Partial<Record<keyof T, string>> | undefined, key: keyof T): string {
  const v = custom?.[key];
  return v === undefined ? defaults[key] : v;
}

/** Aparência de uma parte como estilo inline (ganha ao CSS do convite). */
export function partCss(p: PartStyle | undefined): CSSProperties | undefined {
  if (!p) return undefined;
  const s: CSSProperties = {};
  if (p.fontFamily) s.fontFamily = font(p.fontFamily);
  if (p.fontSize) s.fontSize = p.fontSize;
  if (p.fontWeight) s.fontWeight = p.fontWeight;
  if (p.fontStyle) s.fontStyle = p.fontStyle;
  if (p.letterSpacing !== undefined) s.letterSpacing = p.letterSpacing;
  if (p.textTransform) s.textTransform = p.textTransform;
  if (p.textAlign) s.textAlign = p.textAlign;
  if (p.color) s.color = color(p.color);
  if (p.background) s.background = color(p.background);
  if (p.borderColor || p.borderWidth !== undefined) {
    s.borderStyle = 'solid';
    if (p.borderWidth !== undefined) s.borderWidth = p.borderWidth;
    if (p.borderColor) s.borderColor = color(p.borderColor);
  }
  if (p.radius !== undefined) s.borderRadius = p.radius;
  if (p.paddingY !== undefined) { s.paddingTop = p.paddingY; s.paddingBottom = p.paddingY; }
  if (p.paddingX !== undefined) { s.paddingLeft = p.paddingX; s.paddingRight = p.paddingX; }
  if (p.noShadow) s.boxShadow = 'none';
  return Object.keys(s).length ? s : undefined;
}
