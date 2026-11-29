// Tela do mapa: o salão à escala (cm) em SVG, com zoom, deslocar, mover, rodar e redimensionar.
//
// Arrastar no vazio desloca a vista (rato e dedo). Com o rato, arrastar um elemento move-o logo;
// com o dedo, o primeiro toque seleciona e só um elemento já selecionado se arrasta (assim deslocar
// o mapa não mexe em mesas sem querer). Dois dedos: zoom. Ctrl/⌘ + roda: zoom; roda: deslocar.
import { useCallback, useEffect, useImperativeHandle, useRef, useState, forwardRef } from 'react';
import { eMesa, tipoDe } from './catalogo';
import { camada, PlantaDesenho, type Ocupacao } from './desenho';
import { temaDe } from './temas';
import type { Lugar, Posicionado } from './modelo';
import { caixaDe, centroDe, contem, metros, temPosicao } from './modelo';
import { alterarElementos, useMapa, type Vista } from './estado';

export type { Ocupacao };

export interface TelaRef {
  /** Mostra o salão inteiro. */
  ajustar: () => void;
  /** Ponto do salão (cm) no centro do ecrã. */
  centroVisivel: () => { x: number; y: number };
  zoom: (fator: number) => void;
  /** Elemento debaixo de um ponto do ecrã. */
  elementoEm: (clientX: number, clientY: number) => string | null;
  /** Ponto do salão (cm) debaixo de um ponto do ecrã. */
  paraSala: (clientX: number, clientY: number) => { x: number; y: number };
}

interface Props {
  ocupacao: Map<string, Ocupacao>;
  /** Quem está em cada cadeira, por mesa. */
  lugares: Map<string, Lugar[]>;
  /** Toque numa mesa enquanto há convidados escolhidos para sentar. */
  onSentarEm: (uid: string) => void;
  /** Convidados largados numa mesa (arrastados da lista). */
  onLargarConvidados: (uid: string, ids: number[]) => void;
  /** Elemento novo largado do painel "Adicionar". */
  onLargarNovo: (tipo: string, x: number, y: number) => void;
}

type Acao =
  | { tipo: 'deslocar'; sx: number; sy: number; tx0: number; ty0: number; moveu: boolean; tocou?: string | null }
  | { tipo: 'mover'; ids: string[]; inicio: Map<string, { x: number; y: number }>; wx0: number; wy0: number; moveu: boolean; chave: string }
  | { tipo: 'rodar'; uid: string; chave: string }
  | { tipo: 'redimensionar'; uid: string; canto: string; e0: Posicionado; chave: string }
  | { tipo: 'retangulo'; wx0: number; wy0: number; base: string[] }
  | { tipo: 'pinca' };

const ZOOM_MIN = 0.02;
const ZOOM_MAX = 3;
const ENCAIXE_PX = 8;

export const Tela = forwardRef<TelaRef, Props>(function Tela({ ocupacao, lugares, onSentarEm, onLargarConvidados, onLargarNovo }, ref) {
  const planta = useMapa((s) => s.planta);
  const selecao = useMapa((s) => s.selecao);
  const vista = useMapa((s) => s.vista);
  const aSentar = useMapa((s) => s.aSentar);
  const svgRef = useRef<SVGSVGElement>(null);
  const acao = useRef<Acao | null>(null);
  const toques = useRef(new Map<number, { x: number; y: number }>());
  const pinca = useRef<{ d: number; m: { x: number; y: number } } | null>(null);
  const [guias, setGuias] = useState<{ v: number[]; h: number[] }>({ v: [], h: [] });
  const [retangulo, setRetangulo] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [medida, setMedida] = useState<{ x: number; y: number; texto: string } | null>(null);
  const [sobre, setSobre] = useState<string | null>(null);

  const rect = () => svgRef.current!.getBoundingClientRect();
  const paraSala = useCallback((cx: number, cy: number, v: Vista = useMapa.getState().vista) => {
    const r = rect();
    return { x: (cx - r.left - v.tx) / v.escala, y: (cy - r.top - v.ty) / v.escala };
  }, []);

  const elementoEm = useCallback((cx: number, cy: number) => {
    const p = paraSala(cx, cy);
    const els = useMapa.getState().planta.elementos.filter(temPosicao);
    // de cima para baixo: as mesas e serviços ficam por cima das zonas
    const ordem = [...els].sort((a, b) => camada(b) - camada(a));
    const folga = 6 / useMapa.getState().vista.escala;
    return ordem.find((e) => contem(e, p.x, p.y, folga))?.uid ?? null;
  }, [paraSala]);

  const zoomEm = useCallback((cx: number, cy: number, fator: number) => {
    const v = useMapa.getState().vista;
    const escala = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, v.escala * fator));
    const r = rect();
    const px = cx - r.left;
    const py = cy - r.top;
    useMapa.getState().setVista({ escala, tx: px - ((px - v.tx) / v.escala) * escala, ty: py - ((py - v.ty) / v.escala) * escala });
  }, []);

  const ajustar = useCallback(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const { sala, elementos } = useMapa.getState().planta;
    // o salão e o que estiver fora dele (mesas por arrumar à direita)
    let x1 = sala.largura;
    let y1 = sala.comprimento;
    for (const e of elementos.filter(temPosicao)) { const c = caixaDe(e); x1 = Math.max(x1, c.x + c.w); y1 = Math.max(y1, c.y + c.h); }
    const r = svg.getBoundingClientRect();
    const margem = Math.min(48, r.width * 0.06);
    const escala = Math.min((r.width - margem * 2) / (x1 + 120), (r.height - margem * 2) / (y1 + 120));
    useMapa.getState().setVista({ escala, tx: (r.width - x1 * escala) / 2, ty: margem + 40 * escala });
  }, []);

  useImperativeHandle(ref, () => ({
    ajustar,
    centroVisivel: () => { const r = rect(); return paraSala(r.left + r.width / 2, r.top + r.height / 2); },
    zoom: (f) => { const r = rect(); zoomEm(r.left + r.width / 2, r.top + r.height / 2, f); },
    elementoEm,
    paraSala: (x, y) => paraSala(x, y),
  }), [ajustar, elementoEm, paraSala, zoomEm]);

  // roda: Ctrl/⌘ (e a pinça dos trackpads) faz zoom; sem tecla desloca
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (e.ctrlKey || e.metaKey) zoomEm(e.clientX, e.clientY, Math.exp(-e.deltaY * 0.01));
      else {
        const v = useMapa.getState().vista;
        useMapa.getState().setVista({ ...v, tx: v.tx - (e.shiftKey ? e.deltaY : e.deltaX), ty: v.ty - (e.shiftKey ? 0 : e.deltaY) });
      }
    };
    svg.addEventListener('wheel', onWheel, { passive: false });
    return () => svg.removeEventListener('wheel', onWheel);
  }, [zoomEm]);

  // ─── ponteiro ───────────────────────────────────────────────────────────────

  const comecarMover = (e: React.PointerEvent, ids: string[]) => {
    const st = useMapa.getState();
    const p = paraSala(e.clientX, e.clientY);
    const inicio = new Map(st.planta.elementos.filter((x) => ids.includes(x.uid) && temPosicao(x)).map((x) => [x.uid, { x: x.x!, y: x.y! }]));
    acao.current = { tipo: 'mover', ids, inicio, wx0: p.x, wy0: p.y, moveu: false, chave: `mover:${Date.now()}` };
  };

  const onPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    (e.target as Element).setPointerCapture?.(e.pointerId);
    if (e.pointerType === 'touch') {
      toques.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (toques.current.size === 2) {
        // segundo dedo: passa a zoom/deslocar com dois dedos (cancela o que estava a fazer)
        const [a, b] = [...toques.current.values()];
        pinca.current = { d: Math.hypot(a.x - b.x, a.y - b.y), m: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } };
        acao.current = { tipo: 'pinca' };
        return;
      }
    }
    if (e.button !== 0 && e.pointerType === 'mouse') {
      // botão do meio: deslocar
      if (e.button === 1) { const v = useMapa.getState().vista; acao.current = { tipo: 'deslocar', sx: e.clientX, sy: e.clientY, tx0: v.tx, ty0: v.ty, moveu: false }; }
      return;
    }
    const st = useMapa.getState();
    const pega = (e.target as Element).closest<SVGElement>('[data-pega]')?.dataset.pega;
    const uidPega = (e.target as Element).closest<SVGElement>('[data-uid]')?.dataset.uid;
    if (pega && uidPega) {
      const el = st.planta.elementos.find((x) => x.uid === uidPega);
      if (!el || !temPosicao(el)) return;
      if (pega === 'rodar') acao.current = { tipo: 'rodar', uid: uidPega, chave: `rodar:${Date.now()}` };
      else acao.current = { tipo: 'redimensionar', uid: uidPega, canto: pega, e0: el, chave: `tamanho:${Date.now()}` };
      return;
    }
    const uid = elementoEm(e.clientX, e.clientY);
    // a sentar convidados: o toque numa mesa senta-os
    if (st.aSentar.length && uid) {
      const el = st.planta.elementos.find((x) => x.uid === uid);
      if (el && eMesa(el)) { onSentarEm(uid); return; }
    }
    if (uid) {
      if (e.shiftKey || e.ctrlKey || e.metaKey) { st.selecionar([uid], true); return; }
      const jaSel = st.selecao.includes(uid);
      if (e.pointerType === 'touch' && !jaSel) {
        // dedo num elemento não selecionado: se arrastar desloca o mapa; se só tocar, seleciona
        acao.current = { tipo: 'deslocar', sx: e.clientX, sy: e.clientY, tx0: st.vista.tx, ty0: st.vista.ty, moveu: false, tocou: uid };
        return;
      }
      if (!jaSel) st.selecionar([uid]);
      comecarMover(e, jaSel ? st.selecao : [uid]);
      return;
    }
    // vazio: Shift + arrastar faz um retângulo de seleção; senão desloca
    if (e.shiftKey && e.pointerType === 'mouse') {
      const p = paraSala(e.clientX, e.clientY);
      acao.current = { tipo: 'retangulo', wx0: p.x, wy0: p.y, base: st.selecao };
      return;
    }
    acao.current = { tipo: 'deslocar', sx: e.clientX, sy: e.clientY, tx0: st.vista.tx, ty0: st.vista.ty, moveu: false, tocou: null };
  };

  const onPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.pointerType === 'touch') toques.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const a = acao.current;
    const st = useMapa.getState();
    if (!a) {
      if (e.pointerType === 'mouse') { const u = elementoEm(e.clientX, e.clientY); if (u !== sobre) setSobre(u); }
      return;
    }
    if (a.tipo === 'pinca') {
      const pts = [...toques.current.values()];
      if (pts.length < 2 || !pinca.current) return;
      const [p1, p2] = pts;
      const d = Math.hypot(p1.x - p2.x, p1.y - p2.y);
      const m = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };
      const v = st.vista;
      st.setVista({ ...v, tx: v.tx + (m.x - pinca.current.m.x), ty: v.ty + (m.y - pinca.current.m.y) });
      zoomEm(m.x, m.y, d / pinca.current.d);
      pinca.current = { d, m };
      return;
    }
    if (a.tipo === 'deslocar') {
      const dx = e.clientX - a.sx;
      const dy = e.clientY - a.sy;
      if (!a.moveu && Math.hypot(dx, dy) < 6) return;
      a.moveu = true;
      st.setVista({ ...st.vista, tx: a.tx0 + dx, ty: a.ty0 + dy });
      return;
    }
    const p = paraSala(e.clientX, e.clientY);
    if (a.tipo === 'retangulo') {
      const r = { x: Math.min(a.wx0, p.x), y: Math.min(a.wy0, p.y), w: Math.abs(p.x - a.wx0), h: Math.abs(p.y - a.wy0) };
      setRetangulo(r);
      const dentro = st.planta.elementos.filter(temPosicao).filter((el) => { const c = caixaDe(el); return c.x < r.x + r.w && c.x + c.w > r.x && c.y < r.y + r.h && c.y + c.h > r.y; }).map((el) => el.uid);
      st.selecionar([...new Set([...a.base, ...dentro])]);
      return;
    }
    if (a.tipo === 'mover') {
      let dx = p.x - a.wx0;
      let dy = p.y - a.wy0;
      if (!a.moveu && Math.hypot(dx, dy) * st.vista.escala < 4) return;
      a.moveu = true;
      // encaixe: o centro do grupo alinha com o centro de outros elementos e do salão; senão de 5 em 5 cm
      const movidos = st.planta.elementos.filter((x): x is Posicionado => a.ids.includes(x.uid) && temPosicao(x));
      const ref0 = movidos[0];
      const g: { v: number[]; h: number[] } = { v: [], h: [] };
      if (ref0 && !e.altKey) {
        const ini = a.inicio.get(ref0.uid)!;
        const cx = ini.x + ref0.w / 2 + dx;
        const cy = ini.y + ref0.h / 2 + dy;
        const limiar = ENCAIXE_PX / st.vista.escala;
        const alvosX = [st.planta.sala.largura / 2];
        const alvosY = [st.planta.sala.comprimento / 2];
        for (const o of st.planta.elementos) if (temPosicao(o) && !a.ids.includes(o.uid)) { const c = centroDe(o); alvosX.push(c.x); alvosY.push(c.y); }
        const ax = alvosX.reduce((m, t) => (Math.abs(t - cx) < Math.abs(m - cx) ? t : m), Infinity);
        const ay = alvosY.reduce((m, t) => (Math.abs(t - cy) < Math.abs(m - cy) ? t : m), Infinity);
        if (Math.abs(ax - cx) <= limiar) { dx += ax - cx; g.v.push(ax); } else dx = Math.round((ini.x + dx) / 5) * 5 - ini.x;
        if (Math.abs(ay - cy) <= limiar) { dy += ay - cy; g.h.push(ay); } else dy = Math.round((ini.y + dy) / 5) * 5 - ini.y;
      }
      setGuias(g);
      st.mudar((pl) => alterarElementos(pl, a.ids, (el) => { const i = a.inicio.get(el.uid); return i ? { ...el, x: i.x + dx, y: i.y + dy } : el; }), a.chave);
      if (ref0) { const i = a.inicio.get(ref0.uid)!; setMedida({ x: i.x + dx, y: i.y + dy - 30 / st.vista.escala, texto: `${metros(i.x + dx)} · ${metros(i.y + dy)}` }); }
      return;
    }
    if (a.tipo === 'rodar') {
      const el = st.planta.elementos.find((x) => x.uid === a.uid);
      if (!el || !temPosicao(el)) return;
      const c = centroDe(el);
      let ang = (Math.atan2(p.y - c.y, p.x - c.x) * 180) / Math.PI + 90;
      ang = ((ang % 360) + 360) % 360;
      // de 15 em 15 graus (Shift: livre)
      if (!e.shiftKey) ang = (Math.round(ang / 15) * 15) % 360;
      st.mudar((pl) => alterarElementos(pl, [a.uid], (x) => ({ ...x, rotation: Math.round(ang) })), a.chave);
      setMedida({ x: c.x, y: c.y - el.h / 2 - 60 / st.vista.escala, texto: `${Math.round(ang)}°` });
      return;
    }
    if (a.tipo === 'redimensionar') {
      const e0 = a.e0;
      // no referencial do elemento (rodado)
      const c0 = centroDe(e0);
      const ang = (-e0.rotation * Math.PI) / 180;
      const lx = (p.x - c0.x) * Math.cos(ang) - (p.y - c0.y) * Math.sin(ang);
      const ly = (p.x - c0.x) * Math.sin(ang) + (p.y - c0.y) * Math.cos(ang);
      const sx = a.canto.includes('e') ? 1 : -1;
      const sy = a.canto.includes('s') ? 1 : -1;
      // o canto oposto fica fixo
      const ox = -sx * e0.w / 2;
      const oy = -sy * e0.h / 2;
      const w = Math.max(30, Math.round(Math.abs(lx - ox) / 5) * 5);
      const h = Math.max(30, Math.round(Math.abs(ly - oy) / 5) * 5);
      const mx = ox + (sx * w) / 2;
      const my = oy + (sy * h) / 2;
      const r = (e0.rotation * Math.PI) / 180;
      const nc = { x: c0.x + mx * Math.cos(r) - my * Math.sin(r), y: c0.y + mx * Math.sin(r) + my * Math.cos(r) };
      st.mudar((pl) => alterarElementos(pl, [a.uid], (x) => ({ ...x, w, h, x: nc.x - w / 2, y: nc.y - h / 2 })), a.chave);
      setMedida({ x: nc.x - w / 2, y: nc.y + h / 2 + 20 / st.vista.escala, texto: `${metros(w)} × ${metros(h)}` });
    }
  };

  const onPointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.pointerType === 'touch') {
      toques.current.delete(e.pointerId);
      if (toques.current.size < 2) pinca.current = null;
      if (acao.current?.tipo === 'pinca') { if (toques.current.size === 0) acao.current = null; return; }
    }
    const a = acao.current;
    acao.current = null;
    setGuias({ v: [], h: [] });
    setRetangulo(null);
    setMedida(null);
    if (!a) return;
    const st = useMapa.getState();
    if (a.tipo === 'deslocar' && !a.moveu) {
      // toque/clique sem arrastar
      if (a.tocou) st.selecionar([a.tocou]);
      else if (!e.shiftKey) st.selecionar([]);
    }
  };

  // ─── largar da lista de convidados ou do painel "Adicionar" ─────────────────

  const onDragOver = (e: React.DragEvent) => {
    if (!e.dataTransfer.types.includes('application/x-convidados') && !e.dataTransfer.types.includes('application/x-elemento')) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = e.dataTransfer.types.includes('application/x-elemento') ? 'copy' : 'move';
    const u = elementoEm(e.clientX, e.clientY);
    if (u !== sobre) setSobre(u);
  };
  const onDrop = (e: React.DragEvent) => {
    const novo = e.dataTransfer.getData('application/x-elemento');
    if (novo) {
      e.preventDefault();
      const p = paraSala(e.clientX, e.clientY);
      onLargarNovo(novo, p.x, p.y);
      return;
    }
    const raw = e.dataTransfer.getData('application/x-convidados');
    if (!raw) return;
    e.preventDefault();
    const uid = elementoEm(e.clientX, e.clientY);
    const el = uid ? useMapa.getState().planta.elementos.find((x) => x.uid === uid) : null;
    if (uid && el && eMesa(el)) onLargarConvidados(uid, JSON.parse(raw) as number[]);
    setSobre(null);
  };

  // ─── desenho ────────────────────────────────────────────────────────────────

  const { sala } = planta;
  const s = vista.escala;
  const tema = temaDe(sala.estilo);
  const unico = selecao.length === 1 ? planta.elementos.filter(temPosicao).find((e) => e.uid === selecao[0]) : undefined;
  const aSentarAtivo = aSentar.length > 0;

  return (
    <svg
      ref={svgRef}
      className={`mm-tela${aSentarAtivo ? ' a-sentar' : ''}`}
      style={{ background: tema.fundo }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onPointerLeave={() => setSobre(null)}
      onDragOver={onDragOver}
      onDrop={onDrop}
      role="application"
      aria-label="Mapa do salão"
    >
      <g transform={`translate(${vista.tx} ${vista.ty}) scale(${s})`}>
        <PlantaDesenho planta={planta} tema={tema} s={s} ocupacao={ocupacao} lugares={lugares}
          selecao={selecao} realce={sobre} aSentar={aSentarAtivo} />

        {guias.v.map((x, i) => <line key={`v${i}`} x1={x} y1={-200} x2={x} y2={sala.comprimento + 200} stroke="#e8467c" strokeWidth={1.5 / s} strokeDasharray={`${6 / s} ${4 / s}`} />)}
        {guias.h.map((y, i) => <line key={`h${i}`} x1={-200} y1={y} x2={sala.largura + 200} y2={y} stroke="#e8467c" strokeWidth={1.5 / s} strokeDasharray={`${6 / s} ${4 / s}`} />)}
        {retangulo && <rect x={retangulo.x} y={retangulo.y} width={retangulo.w} height={retangulo.h} fill={tema.destaque} fillOpacity={0.1} stroke={tema.destaque} strokeWidth={1.5 / s} />}

        {unico && !aSentarAtivo && <Pegas e={unico} s={s} cor={tema.destaque} />}
        {medida && (
          <g transform={`translate(${medida.x} ${medida.y}) scale(${1 / s})`} pointerEvents="none">
            <rect x={0} y={-16} width={medida.texto.length * 7 + 14} height={22} rx={5} fill="#1d1a16" />
            <text x={7} y={-1} fontSize={12} fill="#fff" fontFamily="system-ui, sans-serif">{medida.texto}</text>
          </g>
        )}
      </g>
    </svg>
  );
});

/** Pega de rodar e, nos espaços, pegas de tamanho. */
function Pegas({ e, s, cor }: { e: Posicionado; s: number; cor: string }) {
  const t = tipoDe(e.type);
  const c = centroDe(e);
  const r = 7 / s;
  const redimensiona = !t.tamanhoPorLugares && t.forma !== 'redonda';
  const roda = t.forma !== 'redonda' || e.w !== e.h;
  const cantos = [['nw', 0, 0], ['ne', e.w, 0], ['se', e.w, e.h], ['sw', 0, e.h]] as const;
  return (
    <g data-uid={e.uid} transform={`translate(${c.x} ${c.y}) rotate(${e.rotation}) translate(${-e.w / 2} ${-e.h / 2})`}>
      {roda && (
        <>
          <line x1={e.w / 2} y1={-8} x2={e.w / 2} y2={-40 / s} stroke={cor} strokeWidth={1.5 / s} />
          <circle data-pega="rodar" cx={e.w / 2} cy={-40 / s} r={r * 1.4} fill="#fff" stroke={cor} strokeWidth={2 / s} className="mm-pega rodar" />
        </>
      )}
      {redimensiona && cantos.map(([k, x, y]) => (
        <rect key={k} data-pega={k} x={x - r} y={y - r} width={r * 2} height={r * 2} fill="#fff" stroke={cor} strokeWidth={2 / s} className={`mm-pega ${k}`} />
      ))}
    </g>
  );
}
