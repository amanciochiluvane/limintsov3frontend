// Recortes nas margens das secções ("shape dividers"): curva, ondas, inclinação, zigue-zague.
import type { Divider } from '../documento/schema';
import { color } from './css';

// caminhos num viewBox 1000×100, desenhados para a borda de baixo (a de cima usa rotação)
const PATHS: Record<Divider['shape'], { normal: string; negative: string }> = {
  curve: {
    normal: 'M0,100 C200,0 800,0 1000,100 Z',
    negative: 'M0,0 C250,133 750,133 1000,0 L1000,100 L0,100 Z',
  },
  'curve-asymmetrical': {
    normal: 'M0,100 C300,-10 800,20 1000,100 Z',
    negative: 'M0,0 C300,130 800,120 1000,0 L1000,100 L0,100 Z',
  },
  waves: {
    normal: 'M0,100 V60 C125,20 250,20 375,60 S625,100 750,60 S1000,20 1000,60 V100 Z',
    negative: 'M0,0 V60 C125,20 250,20 375,60 S625,100 750,60 S1000,20 1000,60 V0 Z',
  },
  tilt: {
    normal: 'M0,100 L1000,0 L1000,100 Z',
    negative: 'M0,0 L1000,0 L0,100 Z',
  },
  triangle: {
    normal: 'M0,100 L500,0 L1000,100 Z',
    negative: 'M0,0 L500,100 L1000,0 Z',
  },
  zigzag: {
    normal: 'M0,100 ' + Array.from({ length: 20 }, (_, i) => `L${i * 50 + 25},40 L${(i + 1) * 50},100`).join(' ') + ' Z',
    negative: 'M0,0 L0,60 ' + Array.from({ length: 20 }, (_, i) => `L${i * 50 + 25},0 L${(i + 1) * 50},60`).join(' ') + ' L1000,0 Z',
  },
};

export function SectionDividers({ top, bottom }: { top?: Divider; bottom?: Divider }) {
  return (
    <>
      {top && <DividerSvg d={top} edge="top" />}
      {bottom && <DividerSvg d={bottom} edge="bottom" />}
    </>
  );
}

function DividerSvg({ d, edge }: { d: Divider; edge: 'top' | 'bottom' }) {
  const p = PATHS[d.shape] ?? PATHS.curve;
  // a forma é desenhada para a borda de baixo. Em cima roda 180°, o que também a espelha
  // na horizontal: por isso em cima o "espelhar" funciona ao contrário.
  const mirror = edge === 'top' ? !d.flip : !!d.flip;
  const transform = [edge === 'top' ? 'rotate(180deg)' : '', mirror ? 'scaleX(-1)' : ''].filter(Boolean).join(' ');
  return (
    <div
      className={`inv-divider-shape inv-divider-shape-${edge}`}
      style={{
        // altura por aparelho via variáveis (o CSS escolhe a do breakpoint, com herança)
        ['--inv-dh-d' as string]: `${d.height}px`,
        ...(d.heightTablet !== undefined ? { ['--inv-dh-t' as string]: `${d.heightTablet}px` } : {}),
        ...(d.heightMobile !== undefined ? { ['--inv-dh-m' as string]: `${d.heightMobile}px` } : {}),
        zIndex: d.front ? 2 : 0,
        transform: transform || undefined,
      }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 1000 100" preserveAspectRatio="none" style={{ width: `${d.width}%` }}>
        <path d={d.negative ? p.negative : p.normal} fill={color(d.color)} />
      </svg>
    </div>
  );
}
