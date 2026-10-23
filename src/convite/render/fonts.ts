// Carregamento de fontes do Google Fonts (só as usadas no documento).
import { useEffect } from 'react';

const loaded = new Set<string>();

// Fontes do sistema que não se pedem ao Google
const SYSTEM = new Set(['serif', 'sans-serif', 'system-ui', 'Georgia', 'Arial', 'Helvetica', 'Times New Roman']);

export function fontsHref(families: string[]): string | null {
  const wanted = families.filter((f) => f && !SYSTEM.has(f));
  if (wanted.length === 0) return null;
  const params = wanted
    .map((f) => `family=${encodeURIComponent(f).replace(/%20/g, '+')}:ital,wght@0,300;0,400;0,500;0,600;0,700;1,400`)
    .join('&');
  return `https://fonts.googleapis.com/css2?${params}&display=swap`;
}

export function useGoogleFonts(families: string[]) {
  const key = [...new Set(families)].sort().join('|');
  useEffect(() => {
    const missing = key.split('|').filter((f) => f && !loaded.has(f));
    if (missing.length === 0) return;
    const href = fontsHref(missing);
    if (!href) return;
    missing.forEach((f) => loaded.add(f));
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    // algumas famílias podem não ter todos os pesos: o Google ignora o pedido inteiro,
    // por isso tenta-se de novo só com o peso normal
    link.onerror = () => {
      const fallback = document.createElement('link');
      fallback.rel = 'stylesheet';
      fallback.href = `https://fonts.googleapis.com/css2?${missing.map((f) => `family=${encodeURIComponent(f).replace(/%20/g, '+')}`).join('&')}&display=swap`;
      document.head.appendChild(fallback);
    };
    document.head.appendChild(link);
  }, [key]);
}

/** Fontes sugeridas no editor (Google Fonts, licença OFL). */
export const FONT_LIBRARY: { family: string; category: 'script' | 'serif' | 'sans' | 'display' }[] = [
  { family: 'Great Vibes', category: 'script' },
  { family: 'Parisienne', category: 'script' },
  { family: 'Alex Brush', category: 'script' },
  { family: 'Allura', category: 'script' },
  { family: 'Pinyon Script', category: 'script' },
  { family: 'Dancing Script', category: 'script' },
  { family: 'Sacramento', category: 'script' },
  { family: 'Tangerine', category: 'script' },
  { family: 'Italianno', category: 'script' },
  { family: 'Monsieur La Doulaise', category: 'script' },
  { family: 'Cormorant Garamond', category: 'serif' },
  { family: 'Playfair Display', category: 'serif' },
  { family: 'Cinzel', category: 'serif' },
  { family: 'Libre Baskerville', category: 'serif' },
  { family: 'Lora', category: 'serif' },
  { family: 'EB Garamond', category: 'serif' },
  { family: 'Bodoni Moda', category: 'serif' },
  { family: 'Marcellus', category: 'serif' },
  { family: 'Prata', category: 'serif' },
  { family: 'Montserrat', category: 'sans' },
  { family: 'Lato', category: 'sans' },
  { family: 'Raleway', category: 'sans' },
  { family: 'Poppins', category: 'sans' },
  { family: 'Josefin Sans', category: 'sans' },
  { family: 'Jost', category: 'sans' },
  { family: 'Quicksand', category: 'sans' },
  { family: 'Nunito Sans', category: 'sans' },
  { family: 'Abril Fatface', category: 'display' },
  { family: 'Cinzel Decorative', category: 'display' },
];
