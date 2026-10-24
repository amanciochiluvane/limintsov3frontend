// Carregamento de fontes do Google Fonts (só as usadas no documento).
import { useEffect } from 'react';

const loaded = new Set<string>();

// Fontes do sistema que não existem no Google Fonts (vêm, por exemplo, dos convites do Elementor)
const SYSTEM = new Set([
  'serif', 'sans-serif', 'monospace', 'cursive', 'fantasy', 'system-ui', 'inherit', 'initial',
  'georgia', 'arial', 'helvetica', 'helvetica neue', 'times new roman', 'times', 'verdana', 'tahoma',
  'trebuchet ms', 'courier new', 'segoe ui', 'blinkmacsystemfont', '-apple-system', 'apple color emoji',
]);

/** Família que vale a pena pedir ao Google (não do sistema, não uma lista "a, b, c"). */
export const isGoogleCandidate = (family: string) => {
  const f = family.trim();
  return !!f && !f.startsWith('-') && !f.startsWith('$') && !f.includes(',') && !SYSTEM.has(f.toLowerCase());
};

const familyParam = (f: string) => `family=${encodeURIComponent(f).replace(/%20/g, '+')}`;
const WEIGHTS = ':ital,wght@0,300;0,400;0,500;0,600;0,700;1,400';

/** Uma folha por família: se o Google não conhecer uma (ou um peso), as outras carregam na mesma. */
function loadFamily(family: string) {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = `https://fonts.googleapis.com/css2?${familyParam(family)}${WEIGHTS}&display=swap`;
  // algumas famílias não têm todos os pesos: tenta-se de novo só com o peso normal
  link.onerror = () => {
    const fallback = document.createElement('link');
    fallback.rel = 'stylesheet';
    fallback.href = `https://fonts.googleapis.com/css2?${familyParam(family)}&display=swap`;
    fallback.onerror = () => fallback.remove();
    document.head.appendChild(fallback);
    link.remove();
  };
  document.head.appendChild(link);
}

export function useGoogleFonts(families: string[]) {
  const key = [...new Set(families)].sort().join('|');
  useEffect(() => {
    const missing = key.split('|').filter((f) => isGoogleCandidate(f) && !loaded.has(f));
    for (const f of missing) {
      loaded.add(f);
      loadFamily(f);
    }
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
