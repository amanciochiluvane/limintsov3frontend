// Desenho do salão, em centímetros: a mesma peça serve a tela, as miniaturas e o PDF.
//
// "Planta de autor": paredes a cheio, chão claro, mesas a traço fino com a toalha marcada, cadeiras
// vistas de cima (assento + encosto), números em serifada e rótulos em maiúsculas espaçadas, e um
// ícone desenhado para cada serviço (DJ, bar, bolo...). As cores vêm do estilo (temas.ts).
import type { ReactNode } from 'react';
import { cadeirasDe, eMesa, TAMANHO_CADEIRA, tipoDe } from './catalogo';
import type { Elemento, Lugar, Planta, Posicionado, Sala } from './modelo';
import { caixaDe, centroDe, metros, temPosicao, tituloMesa } from './modelo';
import { corLugar, letras, TINTA_INICIAIS, type Tema } from './temas';
import { caminho, zonaDoNome } from './mesaDesenhada';

export interface Ocupacao { pessoas: number; convites: number }

interface Opcoes {
  tema: Tema;
  /** píxeis de ecrã por cm (para traços finos que não desaparecem ao afastar) */
  s: number;
  impressao?: boolean;
}

/** Tamanho de letra que cabe numa caixa (cm). */
const caber = (txt: string, largura: number, altura: number, proporcao = 0.56) =>
  Math.max(4, Math.min(altura, largura / (Math.max(2, txt.length) * proporcao)));

/** Espessura do traço: a de desenho (cm), mas nunca menos de ~0,8 px no ecrã. */
const traco = (cm: number, s: number) => Math.max(cm, 0.8 / s);

// ─── Planta inteira ──────────────────────────────────────────────────────────

export function PlantaDesenho({ planta, tema, s, impressao, ocupacao, lugares, selecao, realce, aSentar, grelha = true }: Opcoes & {
  planta: Planta;
  ocupacao?: Map<string, Ocupacao>;
  /** Etiqueta de cada cadeira de cada mesa (nome de quem lá está). */
  lugares?: Map<string, Lugar[]>;
  selecao?: string[];
  realce?: string | null;
  aSentar?: boolean;
  grelha?: boolean;
}) {
  const visiveis = planta.elementos.filter(temPosicao).sort((a, b) => camada(a) - camada(b));
  return (
    <>
      <SalaDesenho sala={planta.sala} tema={tema} s={s} impressao={impressao} grelha={grelha} />
      {visiveis.map((e) => (
        <ElementoDesenho key={e.uid} e={e} tema={tema} s={s} impressao={impressao}
          ocup={ocupacao?.get(e.uid)} lugares={lugares?.get(e.uid)}
          selecionado={selecao?.includes(e.uid)} realce={realce === e.uid && (!aSentar || eMesa(e))} apagado={aSentar && !eMesa(e)} />
      ))}
    </>
  );
}

/** Ordem de desenho: zonas por baixo, depois serviços e decoração, mesas por cima. */
export function camada(e: Elemento) {
  const p = tipoDe(e.type).papel;
  if (p === 'zona') return 0;
  if (e.type === 'MONOGRAMA' || e.type === 'TEXTO') return 1;
  if (p === 'mesa') return 3;
  return 2;
}

export function SalaDesenho({ sala, tema, s, impressao, grelha }: Opcoes & { sala: Sala; grelha?: boolean }) {
  const L = sala.largura;
  const C = sala.comprimento;
  const linhas: string[] = [];
  if (grelha && !impressao) {
    for (let x = 100; x < L; x += 100) linhas.push(`M${x} 0V${C}`);
    for (let y = 100; y < C; y += 100) linhas.push(`M0 ${y}H${L}`);
  }
  const parede = 16;
  const fora = parede + (impressao ? 50 : 26 / s);
  return (
    <g pointerEvents="none">
      <rect x={0} y={0} width={L} height={C} fill={tema.chao} />
      {linhas.length > 0 && <path d={linhas.join('')} stroke={tema.grelha} strokeWidth={traco(1, s)} fill="none" />}
      {/* paredes a cheio, por fora do salão */}
      <path d={`M${-parede} ${-parede}H${L + parede}V${C + parede}H${-parede}Z M0 0V${C}H${L}V0Z`} fill={tema.tinta} fillRule="evenodd" />
      <Cota x1={0} y1={-fora} x2={L} y2={-fora} texto={metros(L)} tema={tema} s={s} impressao={impressao} />
      <Cota x1={-fora} y1={0} x2={-fora} y2={C} texto={metros(C)} tema={tema} s={s} impressao={impressao} vertical />
    </g>
  );
}

/** Cota de arquiteto: linha com traços a 45° nas pontas e a medida por cima. */
function Cota({ x1, y1, x2, y2, texto, tema, s, impressao, vertical }: Opcoes & { x1: number; y1: number; x2: number; y2: number; texto: string; vertical?: boolean }) {
  const fs = impressao ? 30 : 11.5 / s;
  const t = impressao ? 12 : 6 / s;
  const lw = traco(1, s);
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const L = letras(impressao);
  return (
    <g stroke={tema.tinta2} strokeWidth={lw}>
      <line x1={x1} y1={y1} x2={x2} y2={y2} />
      <line x1={x1 - t} y1={y1 + t} x2={x1 + t} y2={y1 - t} />
      <line x1={x2 - t} y1={y2 + t} x2={x2 + t} y2={y2 - t} />
      <text x={mx} y={my} transform={vertical ? `rotate(-90 ${mx} ${my})` : undefined} dy={-fs * 0.45} textAnchor="middle"
        fontSize={fs} fill={tema.tinta2} stroke="none" style={{ fontFamily: L.rotulo }} letterSpacing={fs * 0.08}>{texto}</text>
    </g>
  );
}

// ─── Um elemento ─────────────────────────────────────────────────────────────

export function ElementoDesenho({ e, tema, s, impressao, ocup, lugares, selecionado, realce, apagado }: Opcoes & {
  e: Posicionado; ocup?: Ocupacao; lugares?: Lugar[]; selecionado?: boolean; realce?: boolean; apagado?: boolean;
}) {
  const t = tipoDe(e.type);
  const c = centroDe(e);
  const mesa = eMesa(e);
  const pessoas = ocup?.pessoas ?? 0;
  const excesso = mesa && pessoas > e.chairs;
  // todos os lugares ocupados (ou gente a mais): contorno vermelho e o selo "LOTADA" (só no ecrã; o PDF fica limpo)
  const lotada = mesa && !impressao && e.chairs > 0 && pessoas >= e.chairs;
  const o: Opcoes = { tema, s, impressao };
  return (
    <g data-uid={e.uid} transform={`translate(${c.x} ${c.y}) rotate(${e.rotation}) translate(${-e.w / 2} ${-e.h / 2})`} opacity={apagado ? 0.3 : 1} className="mm-el">
      {lotada && (
        <g pointerEvents="none">
          <g opacity={0.22}><Contorno e={e} cor={tema.aviso} largura={Math.max(16, 14 / s)} /></g>
        </g>
      )}
      {mesa
        ? <MesaDesenho e={e} pessoas={pessoas} lugares={lugares} excesso={excesso} {...o} />
        : <EspacoDesenho e={e} {...o} />}
      {lotada && (
        <g pointerEvents="none">
          <Contorno e={e} cor={tema.aviso} largura={traco(2.6, s)} />
          <SeloLotada rotacao={e.rotation} s={s} impressao={impressao} cor={tema.aviso} amais={pessoas - e.chairs} />
        </g>
      )}
      {realce && !impressao && <Contorno e={e} cor={tema.destaque} largura={traco(3, s)} preenchimento={tema.destaque} opacidade={0.12} />}
      {selecionado && !impressao && (
        <rect x={-10} y={-10} width={e.w + 20} height={e.h + 20} rx={6} fill="none" stroke={tema.destaque} strokeWidth={2 / s} strokeDasharray={`${6 / s} ${4 / s}`} pointerEvents="none" />
      )}
      {/* sem convidados ao pé, um toque no meio de uma mesa grande pode cair entre linhas: área de toque */}
      {t.papel !== 'zona' && <rect width={e.w} height={e.h} fill="transparent" />}
    </g>
  );
}

/**
 * Selo "LOTADA" (com "+N" se houver gente a mais) no canto de cima à esquerda da mesa, sempre direito (mesmo com a mesa rodada) e com
 * ~22 px de altura no ecrã, sem passar dos 45 cm quando se afasta muito.
 */
function SeloLotada({ rotacao, s, impressao, cor, amais }: { rotacao: number; s: number; impressao?: boolean; cor: string; amais: number }) {
  const alt = Math.min(45, Math.max(14, 22 / s));
  const texto = amais > 0 ? `LOTADA +${amais}` : 'LOTADA';
  const larg = alt * (1.1 + texto.length * 0.44);
  const fs = alt * 0.52;
  return (
    <g transform={`rotate(${-rotacao})`} className="mm-lotada">
      <rect x={-alt * 0.4} y={-alt / 2} width={larg} height={alt} rx={alt / 2} fill={cor} stroke="#ffffff" strokeWidth={alt * 0.07} />
      <text x={-alt * 0.4 + larg / 2} y={fs * 0.36} textAnchor="middle" fontSize={fs} fontWeight={700} fill="#ffffff" letterSpacing={fs * 0.12} style={{ fontFamily: letras(impressao).rotulo }}>{texto}</text>
    </g>
  );
}

/** Contorno da forma (para o realce ao passar o rato ou ao escolher mesa). */
function Contorno({ e, cor, largura, preenchimento, opacidade }: { e: Posicionado; cor: string; largura: number; preenchimento?: string; opacidade?: number }) {
  const t = tipoDe(e.type);
  const props = { fill: preenchimento ?? 'none', fillOpacity: opacidade, stroke: cor, strokeWidth: largura, pointerEvents: 'none' as const };
  if (e.desenho) return <path d={caminho(e.w, e.h, e.desenho)} {...props} />;
  if (t.forma === 'redonda' || t.forma === 'oval') return <ellipse cx={e.w / 2} cy={e.h / 2} rx={e.w / 2} ry={e.h / 2} {...props} />;
  if (t.forma === 'meia-lua') return <path d={meiaLua(e.w, e.h)} {...props} />;
  if (t.forma === 'serpentina') return <path d={serpentina(e.w, e.h)} {...props} />;
  return <rect width={e.w} height={e.h} rx={6} {...props} />;
}

const meiaLua = (w: number, h: number) => `M0 0H${w}A${w / 2} ${h} 0 0 1 0 0Z`;
function serpentina(w: number, h: number) {
  const r1 = w / 2;
  const r0 = Math.max(10, r1 - h / 2);
  return `M0 ${h / 2}A${r1} ${h / 2} 0 0 0 ${w} ${h / 2}L${w / 2 + r0} ${h / 2}A${r0} ${h / 4} 0 0 1 ${w / 2 - r0} ${h / 2}Z`;
}

// ─── Mesas ───────────────────────────────────────────────────────────────────

function MesaDesenho({ e, pessoas, lugares, excesso, tema, s, impressao }: Opcoes & { e: Posicionado; pessoas: number; lugares?: Lugar[]; excesso: boolean }) {
  const t = tipoDe(e.type);
  const lw = traco(2.2, s);
  const contorno = excesso ? tema.aviso : tema.tinta;
  const cadeiras = cadeirasDe(e);
  const forma = (props: { inset?: number; fill: string; stroke: string; strokeWidth: number; opacity?: number; dash?: string }) => {
    const i = props.inset ?? 0;
    const comum = { fill: props.fill, stroke: props.stroke, strokeWidth: props.strokeWidth, opacity: props.opacity, strokeDasharray: props.dash };
    // mesa desenhada no editor: o seu contorno (a toalha por dentro só nas formas simples)
    if (e.desenho) {
      if (!i) return <path d={caminho(e.w, e.h, e.desenho)} {...comum} />;
      if (e.desenho.forma === 'u' || e.desenho.forma === 't' || e.desenho.forma === 'faixa') return null;
      return <path d={caminho(e.w - i * 2, e.h - i * 2, { ...e.desenho, cantos: Math.max(0, e.desenho.cantos - i) })} transform={`translate(${i} ${i})`} {...comum} />;
    }
    if (t.forma === 'redonda' || t.forma === 'oval') return <ellipse cx={e.w / 2} cy={e.h / 2} rx={Math.max(1, e.w / 2 - i)} ry={Math.max(1, e.h / 2 - i)} {...comum} />;
    if (t.forma === 'meia-lua') return i ? null : <path d={meiaLua(e.w, e.h)} {...comum} />;
    if (t.forma === 'serpentina') return i ? null : <path d={serpentina(e.w, e.h)} {...comum} />;
    return <rect x={i} y={i} width={Math.max(1, e.w - i * 2)} height={Math.max(1, e.h - i * 2)} rx={Math.max(0, 5 - i / 2)} {...comum} />;
  };
  // centro do texto: nas meias-luas fica na parte larga; nas mesas desenhadas, no tampo largo
  const zona = e.desenho ? zonaDoNome(e.w, e.h, e.desenho) : null;
  const cx = zona ? zona.x : e.w / 2;
  const cy = zona ? zona.y : t.forma === 'meia-lua' ? e.h * 0.36 : t.forma === 'serpentina' ? e.h * 0.62 : e.h / 2;
  return (
    <g>
      {cadeiras.map((ch, i) => (
        <CadeiraDesenho key={i} x={ch.x} y={ch.y} a={ch.a} rotacaoMesa={e.rotation} lugar={lugares?.[i]} indice={i} ocupada={i < pessoas} tema={tema} s={s} impressao={impressao} />
      ))}
      {/* mais pessoas do que cadeiras: no PDF, "+N" a vermelho por fora (no ecrã já o diz o selo LOTADA) */}
      {impressao && pessoas > cadeiras.length && cadeiras.length > 0 && (
        <text x={e.w / 2} y={-TAMANHO_CADEIRA * 1.6} textAnchor="middle" fontSize={16} style={{ fontFamily: letras(impressao).rotulo }} fontWeight={700} fill={tema.aviso}>+{pessoas - cadeiras.length}</text>
      )}
      {forma({ fill: e.desenho?.cor ?? tema.mesa, stroke: contorno, strokeWidth: excesso ? lw * 1.6 : lw })}
      {/* a toalha: um segundo contorno fino por dentro */}
      {Math.min(e.w, e.h) > 70 && forma({ inset: 7, fill: 'none', stroke: tema.tinta2, strokeWidth: traco(0.8, s), opacity: 0.55 })}
      <g transform={`translate(${cx} ${cy}) rotate(${-e.rotation})`} pointerEvents="none">
        <RotuloMesa e={e} pessoas={pessoas} excesso={excesso} tema={tema} impressao={impressao} />
      </g>
    </g>
  );
}

/** Número em serifada; o nome (se não for só o número) em itálico por baixo; os lugares em pequeno. */
function RotuloMesa({ e, pessoas, excesso, tema, impressao }: { e: Posicionado; pessoas: number; excesso: boolean; tema: Tema; impressao?: boolean }) {
  const t = tipoDe(e.type);
  const c = caixaDe(e);
  const zona = e.desenho ? zonaDoNome(e.w, e.h, e.desenho) : null;
  const larg = zona ? Math.min(zona.largura, c.w) : (t.forma === 'redonda' || t.forma === 'oval' ? Math.min(c.w, e.w) * 0.8 : c.w * 0.88);
  const alt = zona ? Math.min(zona.altura, c.h) : t.forma === 'meia-lua' ? e.h * 0.62 : c.h * 0.9;
  // o nome da mesa é o título ("Positano"); sem nome, "Mesa 3"
  const titulo = tituloMesa(e);
  const lugares = `${pessoas}/${e.chairs}`;
  const L = letras(impressao);
  const fNome = caber(titulo, larg, alt * 0.4, 0.46);
  const fLug = Math.max(8, Math.min(fNome * 0.48, 18));
  return (
    <g textAnchor="middle">
      <text y={fNome * 0.12} fontSize={fNome} style={{ fontFamily: L.numero, fontVariantNumeric: 'lining-nums' }} fontStyle="italic" fontWeight={L.peso(600)} fill={tema.tinta}>{titulo}</text>
      <text y={fNome * 0.12 + fLug * 1.55} fontSize={fLug} style={{ fontFamily: L.rotulo }} fill={excesso ? tema.aviso : tema.tinta2} fontWeight={L.peso(excesso ? 700 : 500)} letterSpacing={fLug * 0.05}>{impressao && pessoas === 0 ? `${e.chairs} lugares` : lugares}</text>
    </g>
  );
}

/**
 * Cadeira vista de cima: assento arredondado e encosto (a mesa fica do lado do assento). Ocupada,
 * fica com a cor do lugar e as iniciais de quem lá está (sempre direitas, mesmo com a mesa rodada).
 */
function CadeiraDesenho({ x, y, a, rotacaoMesa, lugar, indice, ocupada, tema, s, impressao }: {
  x: number; y: number; a: number; rotacaoMesa: number; lugar?: Lugar; indice: number; ocupada: boolean; tema: Tema; s: number; impressao?: boolean;
}) {
  const lw = traco(1.2, s);
  const cor = ocupada ? corLugar(indice) : tema.cadeira;
  const L = letras(impressao);
  const texto = lugar ? lugar.iniciais : '';
  return (
    <g transform={`translate(${x} ${y}) rotate(${a})`}>
      <rect x={-19} y={-18} width={38} height={33} rx={9} fill={cor} stroke={tema.tinta} strokeWidth={lw} />
      <rect x={-21} y={12} width={42} height={9} rx={4.5} fill={tema.tinta} />
      {texto && (
        <g transform={`translate(0 -1.5) rotate(${-(a + rotacaoMesa)})`}>
          <text textAnchor="middle" dy={5.5} fontSize={texto.length > 2 ? 12 : 15} style={{ fontFamily: L.rotulo }} fontWeight={L.peso(700)}
            fill={TINTA_INICIAIS} opacity={lugar?.acompanhante ? 0.65 : 1} letterSpacing={0.5}>{texto}</text>
        </g>
      )}
    </g>
  );
}

// ─── Espaços, serviço e decoração ────────────────────────────────────────────

function EspacoDesenho({ e, tema, s, impressao }: Opcoes & { e: Posicionado }) {
  const t = tipoDe(e.type);
  const L = letras(impressao);
  const { w, h } = e;
  const lw = traco(1.8, s);
  const fino = traco(1, s);
  const tinta = tema.tinta;
  const rotulo = (texto: string, cx: number, cy: number, maxW: number, maxH: number, extra: Record<string, unknown> = {}) => {
    const fs = caber(texto, maxW, maxH, 0.72);
    return (
      <g transform={`translate(${cx} ${cy}) rotate(${-e.rotation})`} pointerEvents="none">
        <text textAnchor="middle" dy={fs * 0.35} fontSize={fs} style={{ fontFamily: L.rotulo }} fontWeight={L.peso(600)} letterSpacing={fs * 0.18} fill={tinta} {...extra}>{texto.toUpperCase()}</text>
      </g>
    );
  };
  const nomeOuRotulo = e.name && e.name !== t.nome ? e.name : t.rotulo ?? e.name;
  let corpo: ReactNode;
  switch (e.type) {
    case 'PISTA_DANCA': {
      // parquet: tábuas de 30 cm desencontradas
      const d: string[] = [];
      for (let y = 30; y < h; y += 30) d.push(`M6 ${y}H${w - 6}`);
      for (let y = 0, r = 0; y < h; y += 30, r++) for (let x = (r % 2) * 60 + 120; x < w - 6; x += 120) d.push(`M${x} ${y}V${Math.min(h, y + 30)}`);
      const fs = caber(nomeOuRotulo, w * 0.7, Math.min(h * 0.12, 60), 0.72);
      corpo = (
        <>
          <rect width={w} height={h} fill={tema.suave} stroke={tinta} strokeWidth={lw} />
          <path d={d.join('')} stroke={tema.tinta2} strokeWidth={fino} opacity={0.35} fill="none" />
          <rect x={8} y={8} width={w - 16} height={h - 16} fill="none" stroke={tinta} strokeWidth={fino} opacity={0.6} />
          <g transform={`translate(${w / 2} ${h / 2}) rotate(${-e.rotation})`} pointerEvents="none">
            <rect x={-nomeOuRotulo.length * fs * 0.48} y={-fs * 0.95} width={nomeOuRotulo.length * fs * 0.96} height={fs * 1.9} fill={tema.suave} />
            <text textAnchor="middle" dy={fs * 0.35} fontSize={fs} style={{ fontFamily: L.rotulo }} fontWeight={L.peso(600)} letterSpacing={fs * 0.18} fill={tinta}>{nomeOuRotulo.toUpperCase()}</text>
          </g>
        </>
      );
      break;
    }
    case 'PALCO': {
      // tracejado a 45° (cortado à mão, sem máscaras: o PDF fica igual)
      const linhas: string[] = [];
      for (let k = 30; k < w + h; k += 30) {
        const x0 = Math.max(0, k - h); const y0 = Math.min(h, k);
        const x1 = Math.min(w, k); const y1 = Math.max(0, k - w);
        linhas.push(`M${x0} ${y0}L${x1} ${y1}`);
      }
      corpo = (
        <>
          <rect width={w} height={h} fill={tema.suave} stroke={tinta} strokeWidth={lw * 1.3} />
          <path d={linhas.join('')} stroke={tema.tinta2} strokeWidth={fino} opacity={0.35} />
          <g transform={`translate(${w / 2} ${h / 2 - Math.min(h, w) * 0.12})`}><Microfone r={Math.min(w, h) * 0.13} tema={tema} lw={fino} /></g>
          {rotulo(nomeOuRotulo, w / 2, h / 2 + Math.min(h, w) * 0.2, w * 0.7, h * 0.14)}
        </>
      );
      break;
    }
    case 'MESA_SOM': {
      const r = Math.min(h * 0.3, w * 0.15);
      corpo = (
        <>
          <rect width={w} height={h} rx={6} fill={tema.mesa} stroke={tinta} strokeWidth={lw} />
          {[0.24, 0.76].map((fx) => (
            <g key={fx}><circle cx={w * fx} cy={h * 0.45} r={r} fill={tema.suave} stroke={tinta} strokeWidth={fino} /><circle cx={w * fx} cy={h * 0.45} r={r * 0.18} fill={tinta} /></g>
          ))}
          <rect x={w * 0.42} y={h * 0.2} width={w * 0.16} height={h * 0.5} rx={3} fill="none" stroke={tinta} strokeWidth={fino} />
          {[0.3, 0.45, 0.6].map((fy) => <line key={fy} x1={w * 0.46} x2={w * 0.54} y1={h * fy} y2={h * fy} stroke={tinta} strokeWidth={fino} />)}
          {rotulo(nomeOuRotulo, w / 2, h + 20, w * 0.6, 20)}
        </>
      );
      break;
    }
    case 'BAR': {
      const n = Math.max(2, Math.floor(w / 70));
      corpo = (
        <>
          <rect width={w} height={h} rx={8} fill={tema.mesa} stroke={tinta} strokeWidth={lw} />
          <rect x={8} y={8} width={w - 16} height={h * 0.32} rx={4} fill={tema.suave} stroke="none" />
          {Array.from({ length: n }, (_, i) => <circle key={i} cx={(w / n) * (i + 0.5)} cy={h + 26} r={16} fill={tema.cadeira} stroke={tinta} strokeWidth={traco(1.2, s)} />)}
          {rotulo(nomeOuRotulo, w / 2, h * 0.66, w * 0.6, h * 0.3)}
        </>
      );
      break;
    }
    case 'MESA_BUFFET': {
      const n = Math.max(2, Math.floor(w / 85));
      corpo = (
        <>
          <rect width={w} height={h} rx={6} fill={tema.mesa} stroke={tinta} strokeWidth={lw} />
          {Array.from({ length: n }, (_, i) => <ellipse key={i} cx={(w / n) * (i + 0.5)} cy={h * 0.38} rx={Math.min(32, w / n / 2.6)} ry={h * 0.18} fill={tema.suave} stroke={tinta} strokeWidth={fino} />)}
          {rotulo(nomeOuRotulo, w / 2, h * 0.8, w * 0.6, h * 0.2)}
        </>
      );
      break;
    }
    case 'BOLO': {
      const r = Math.min(w, h) / 2;
      corpo = (
        <>
          <circle cx={w / 2} cy={h / 2} r={r} fill={tema.mesa} stroke={tinta} strokeWidth={lw} />
          {[0.62, 0.42, 0.22].map((f) => <circle key={f} cx={w / 2} cy={h / 2} r={r * f} fill={f === 0.22 ? tema.ocupada : 'none'} stroke={tinta} strokeWidth={fino} />)}
          {rotulo(nomeOuRotulo, w / 2, h + 20, w * 1.6, 18)}
        </>
      );
      break;
    }
    case 'MESA_PRESENTES': {
      const g = Math.min(h * 0.55, w * 0.25);
      corpo = (
        <>
          <rect width={w} height={h} rx={6} fill={tema.mesa} stroke={tinta} strokeWidth={lw} />
          <g transform={`translate(${w * 0.22} ${h / 2})`}><Presente t={g} tema={tema} lw={fino} /></g>
          {rotulo(nomeOuRotulo, w * 0.62, h / 2, w * 0.6, h * 0.3)}
        </>
      );
      break;
    }
    case 'FOTOS': {
      corpo = (
        <>
          <rect width={w} height={h} rx={8} fill={tema.suave} fillOpacity={0.5} stroke={tinta} strokeWidth={lw} strokeDasharray="14 8" />
          <g transform={`translate(${w / 2} ${h * 0.42})`}><Camara t={Math.min(w, h) * 0.34} tema={tema} lw={fino} /></g>
          {rotulo(nomeOuRotulo, w / 2, h * 0.82, w * 0.8, h * 0.12)}
        </>
      );
      break;
    }
    case 'LOUNGE': {
      const sw = w * 0.62;
      corpo = (
        <>
          <rect width={w} height={h} rx={10} fill={tema.suave} fillOpacity={0.45} stroke={tinta} strokeWidth={fino} strokeDasharray="10 7" />
          <Sofa x={(w - sw) / 2} y={18} w={sw} tema={tema} lw={fino} />
          <Sofa x={(w - sw) / 2} y={h - 18 - 70} w={sw} tema={tema} lw={fino} virado />
          <rect x={w / 2 - sw * 0.22} y={h / 2 - 22} width={sw * 0.44} height={44} rx={6} fill={tema.mesa} stroke={tinta} strokeWidth={fino} />
          {rotulo(nomeOuRotulo, w / 2, h / 2, sw * 0.4, 16)}
        </>
      );
      break;
    }
    case 'ENTRADA': {
      // porta de duas folhas a abrir para dentro (+y) e seta de entrada
      const f = w / 2;
      corpo = (
        <>
          <rect width={w} height={h} fill={tema.chao} stroke="none" />
          <line x1={0} y1={0} x2={0} y2={h} stroke={tinta} strokeWidth={lw} />
          <line x1={w} y1={0} x2={w} y2={h} stroke={tinta} strokeWidth={lw} />
          <path d={`M0 ${h}L0 ${h + f}M0 ${h + f}A${f} ${f} 0 0 0 ${f} ${h}M${w} ${h}L${w} ${h + f}M${w} ${h + f}A${f} ${f} 0 0 1 ${f} ${h}`} fill="none" stroke={tinta} strokeWidth={fino} />
          <path d={`M${w / 2} ${h + f * 0.25}V${h + f * 0.85}M${w / 2 - 12} ${h + f * 0.7}L${w / 2} ${h + f * 0.85}L${w / 2 + 12} ${h + f * 0.7}`} fill="none" stroke={tema.destaque} strokeWidth={traco(2, s)} />
          {rotulo(nomeOuRotulo, w / 2, h + f + 22, w * 1.2, 20)}
        </>
      );
      break;
    }
    case 'WC': {
      const t2 = Math.min(w, h) * 0.32;
      corpo = (
        <>
          <rect width={w} height={h} rx={6} fill={tema.suave} fillOpacity={0.6} stroke={tinta} strokeWidth={lw} />
          <line x1={w / 2} y1={h * 0.15} x2={w / 2} y2={h * 0.62} stroke={tinta} strokeWidth={fino} />
          <g transform={`translate(${w * 0.32} ${h * 0.4})`}><Pessoa t={t2} tema={tema} vestido /></g>
          <g transform={`translate(${w * 0.68} ${h * 0.4})`}><Pessoa t={t2} tema={tema} /></g>
          {rotulo(nomeOuRotulo, w / 2, h * 0.82, w * 0.6, h * 0.14)}
        </>
      );
      break;
    }
    case 'COLUNA':
      corpo = <rect width={w} height={h} rx={w === h ? Math.min(w, h) * 0.12 : 3} fill={tema.tinta} />;
      break;
    case 'ZONA':
      corpo = (
        <>
          <rect width={w} height={h} rx={12} fill={tema.suave} fillOpacity={0.55} stroke={tema.destaque} strokeWidth={lw} strokeDasharray="18 10" />
          {rotulo(e.name || 'Zona', w / 2, h / 2, w * 0.8, Math.min(h * 0.2, 50))}
        </>
      );
      break;
    case 'PLANTA':
      corpo = <Planta w={w} h={h} tema={tema} lw={fino} />;
      break;
    case 'ARCO': {
      const n = 11;
      const pts = Array.from({ length: n }, (_, i) => { const a = Math.PI - (i / (n - 1)) * Math.PI; return { x: w / 2 + Math.cos(a) * (w / 2 - 18), y: h - 18 - Math.sin(a) * (h - 36) }; });
      corpo = (
        <>
          <path d={`M18 ${h - 18}A${w / 2 - 18} ${h - 36} 0 0 1 ${w - 18} ${h - 18}`} fill="none" stroke={tinta} strokeWidth={lw} />
          {pts.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={i % 2 ? 9 : 13} fill={i % 2 ? tema.suave : tema.ocupada} stroke={tinta} strokeWidth={fino} />)}
          <circle cx={18} cy={h - 18} r={12} fill={tema.tinta} />
          <circle cx={w - 18} cy={h - 18} r={12} fill={tema.tinta} />
        </>
      );
      break;
    }
    case 'MONOGRAMA': {
      const fs = caber(e.name, w * 0.95, h * 0.72, 0.42);
      corpo = (
        <g transform={`translate(${w / 2} ${h / 2}) rotate(${-e.rotation})`}>
          <text textAnchor="middle" dy={fs * 0.32} fontSize={fs} style={{ fontFamily: L.monograma }} fill={tema.destaque}>{e.name}</text>
          <line x1={-w * 0.3} x2={-w * 0.08} y1={fs * 0.62} y2={fs * 0.62} stroke={tema.destaque} strokeWidth={fino} />
          <line x1={w * 0.08} x2={w * 0.3} y1={fs * 0.62} y2={fs * 0.62} stroke={tema.destaque} strokeWidth={fino} />
          <circle cx={0} cy={fs * 0.62} r={3.5} fill={tema.destaque} />
        </g>
      );
      break;
    }
    case 'TEXTO':
      corpo = rotulo(e.name || 'Texto', w / 2, h / 2, w, h * 0.6);
      break;
    default:
      corpo = (
        <>
          <rect width={w} height={h} rx={6} fill={tema.mesa} stroke={tinta} strokeWidth={lw} />
          {rotulo(nomeOuRotulo, w / 2, h / 2, w * 0.8, h * 0.35)}
        </>
      );
  }
  return <g>{corpo}</g>;
}

// ─── Ícones (desenhados à volta de (0, 0)) ────────────────────────────────────

function Microfone({ r, tema, lw }: { r: number; tema: Tema; lw: number }) {
  return (
    <g fill="none" stroke={tema.tinta} strokeWidth={lw * 1.4}>
      <rect x={-r * 0.32} y={-r} width={r * 0.64} height={r * 1.15} rx={r * 0.32} fill={tema.mesa} />
      <path d={`M${-r * 0.6} ${-r * 0.1}A${r * 0.6} ${r * 0.6} 0 0 0 ${r * 0.6} ${-r * 0.1}M0 ${r * 0.5}V${r * 0.85}M${-r * 0.35} ${r * 0.85}H${r * 0.35}`} />
    </g>
  );
}

function Presente({ t, tema, lw }: { t: number; tema: Tema; lw: number }) {
  return (
    <g stroke={tema.tinta} strokeWidth={lw * 1.3} fill="none">
      <rect x={-t / 2} y={-t * 0.3} width={t} height={t * 0.75} rx={3} fill={tema.ocupada} />
      <rect x={-t * 0.58} y={-t * 0.42} width={t * 1.16} height={t * 0.2} rx={3} fill={tema.mesa} />
      <path d={`M0 ${-t * 0.42}V${t * 0.45}M0 ${-t * 0.42}C${-t * 0.4} ${-t * 0.85} ${-t * 0.45} ${-t * 0.35} 0 ${-t * 0.42}C${t * 0.45} ${-t * 0.35} ${t * 0.4} ${-t * 0.85} 0 ${-t * 0.42}`} />
    </g>
  );
}

function Camara({ t, tema, lw }: { t: number; tema: Tema; lw: number }) {
  return (
    <g stroke={tema.tinta} strokeWidth={lw * 1.3}>
      <rect x={-t / 2} y={-t * 0.28} width={t} height={t * 0.62} rx={t * 0.1} fill={tema.mesa} />
      <rect x={-t * 0.18} y={-t * 0.4} width={t * 0.36} height={t * 0.14} rx={2} fill={tema.mesa} />
      <circle cx={0} cy={t * 0.03} r={t * 0.2} fill={tema.suave} />
      <circle cx={0} cy={t * 0.03} r={t * 0.08} fill={tema.tinta} />
    </g>
  );
}

function Pessoa({ t, tema, vestido }: { t: number; tema: Tema; vestido?: boolean }) {
  return (
    <g fill={tema.tinta}>
      <circle cx={0} cy={-t * 0.42} r={t * 0.15} />
      {vestido
        ? <path d={`M${-t * 0.12} ${-t * 0.22}H${t * 0.12}L${t * 0.3} ${t * 0.3}H${-t * 0.3}Z M${-t * 0.1} ${t * 0.3}V${t * 0.6}H${-t * 0.02}V${t * 0.3}Z M${t * 0.02} ${t * 0.3}V${t * 0.6}H${t * 0.1}V${t * 0.3}Z`} />
        : <path d={`M${-t * 0.2} ${-t * 0.22}H${t * 0.2}V${t * 0.22}H${t * 0.12}V${t * 0.6}H${t * 0.02}V${t * 0.22}H${-t * 0.02}V${t * 0.6}H${-t * 0.12}V${t * 0.22}H${-t * 0.2}Z`} />}
    </g>
  );
}

function Sofa({ x, y, w, tema, lw, virado }: { x: number; y: number; w: number; tema: Tema; lw: number; virado?: boolean }) {
  const h = 70;
  const costas = virado ? `M${x} ${y + h - 18}H${x + w}V${y + h}H${x}Z` : `M${x} ${y}H${x + w}V${y + 18}H${x}Z`;
  return (
    <g stroke={tema.tinta} strokeWidth={lw}>
      <rect x={x} y={y} width={w} height={h} rx={12} fill={tema.mesa} />
      <path d={costas} fill={tema.tinta} />
      <rect x={x} y={y} width={18} height={h} rx={6} fill={tema.suave} />
      <rect x={x + w - 18} y={y} width={18} height={h} rx={6} fill={tema.suave} />
    </g>
  );
}

/** Planta vista de cima: folhas à volta de um centro. */
function Planta({ w, h, tema, lw }: { w: number; h: number; tema: Tema; lw: number }) {
  const r = Math.min(w, h) / 2;
  const folhas = 9;
  return (
    <g transform={`translate(${w / 2} ${h / 2})`} stroke={tema.tinta} strokeWidth={lw}>
      {Array.from({ length: folhas }, (_, i) => (
        <ellipse key={i} cx={0} cy={-r * 0.52} rx={r * 0.26} ry={r * 0.48} transform={`rotate(${(360 / folhas) * i})`} fill={tema.suave} />
      ))}
      {Array.from({ length: folhas }, (_, i) => (
        <line key={`n${i}`} x1={0} y1={-r * 0.15} x2={0} y2={-r * 0.9} transform={`rotate(${(360 / folhas) * i})`} opacity={0.5} />
      ))}
      <circle r={r * 0.22} fill={tema.ocupada} />
    </g>
  );
}
