// Editor de mesas: desenhar uma mesa à medida (forma, lugares em cada lado, medidas, toalha) e
// guardá-la como modelo do evento, pô-la no salão ou aplicá-la a uma mesa que já lá está.
import { useMemo, useRef, useState } from 'react';
import { LuEraser, LuHand, LuMinus, LuPlus, LuShapes, LuX } from 'react-icons/lu';
import { detetar, detetarPecas, type Ponto } from './detetar';
import { ElementoDesenho } from './desenho';
import { useMapa } from './estado';
import { cadeirasDoDesenho, DESENHO_INICIAL, LADOS, ladosDoDesenho, linhasFeitas, lugaresDoDesenho, soPorFora, tamanhoDoDesenho, type DesenhoMesa, type FormaDesenho, type ModeloMesa } from './mesaDesenhada';
import type { Posicionado } from './modelo';
import { metros, novoUid } from './modelo';
import { temaDe } from './temas';

const FORMAS: { forma: FormaDesenho; nome: string; icone: string; faixa?: 'arco' | 's' | 'duas' }[] = [
  { forma: 'retangulo', nome: 'Retangular', icone: 'M4 9h24v14H4z' },
  { forma: 'redonda', nome: 'Redonda', icone: 'M16 6a10 10 0 1 0 0.01 0z' },
  { forma: 'oval', nome: 'Oval', icone: 'M3 16a13 8 0 1 0 26 0a13 8 0 1 0 -26 0z' },
  { forma: 'u', nome: 'Em U', icone: 'M4 6h24v20h-7V13H11v13H4z' },
  { forma: 't', nome: 'Em T', icone: 'M4 6h24v7h-8.5v13h-7V13H4z' },
  // faixas: o ícone é a linha do meio, grossa
  { forma: 'faixa', faixa: 'arco', nome: 'Meia-lua', icone: 'M6 24a10 10 0 0 1 20 0' },
  { forma: 'faixa', faixa: 's', nome: 'Em S', icone: 'M3 15a6.5 6.5 0 0 0 13 0a6.5 6.5 0 0 1 13 0' },
  { forma: 'faixa', faixa: 'duas', nome: 'Duas meias-luas', icone: 'M4 16a6.5 6.5 0 0 0 13 0M12 16a6.5 6.5 0 0 1 13 0' },
];

const TOALHAS: { cor: string | null; nome: string }[] = [
  { cor: null, nome: 'Do estilo' }, { cor: '#ffffff', nome: 'Branco' }, { cor: '#f7f1e3', nome: 'Marfim' }, { cor: '#efe0c1', nome: 'Champanhe' },
  { cor: '#dcc28c', nome: 'Dourado' }, { cor: '#f3d6dc', nome: 'Rosa' }, { cor: '#d6e2cf', nome: 'Sálvia' }, { cor: '#cfdbe8', nome: 'Azul' },
  { cor: '#e8dcef', nome: 'Lilás' }, { cor: '#2b2b2b', nome: 'Preto' },
];

export interface Resultado { nome: string; w: number; h: number; desenho: DesenhoMesa }

interface Props {
  /** O que se está a editar: um modelo novo, um modelo existente ou uma mesa do salão. */
  inicial?: { nome?: string; w: number; h: number; desenho: DesenhoMesa };
  modo: 'novo' | 'modelo' | 'mesa';
  onFechar: () => void;
  /** Pôr uma mesa deste desenho no salão (modo novo). */
  onPorNoSalao?: (r: Resultado) => void;
  /** Aplicar à mesa que está a ser editada (modo mesa). */
  onAplicar?: (r: Resultado) => void;
  /** Id do modelo a substituir (modo modelo). */
  modeloId?: string;
}

export function EditorMesa({ inicial, modo, onFechar, onPorNoSalao, onAplicar, modeloId }: Props) {
  const estilo = useMapa((s) => s.planta.sala.estilo);
  const tema = temaDe(estilo);
  const [nome, setNome] = useState(inicial?.nome ?? '');
  const [d, setD] = useState<DesenhoMesa>(() => inicial?.desenho ?? DESENHO_INICIAL);
  const [auto, setAuto] = useState(!inicial);
  const [manual, setManual] = useState(() => (inicial ? { w: inicial.w, h: inicial.h } : tamanhoDoDesenho(DESENHO_INICIAL)));
  const tam = auto ? tamanhoDoDesenho(d) : manual;
  const lugares = lugaresDoDesenho(d, tam.w, tam.h);
  // desenhar à mão: o que foi reconhecido (ou porque não foi)
  const [modoForma, setModoForma] = useState<'escolher' | 'mao'>(inicial?.desenho.forma === 'livre' || inicial?.desenho.forma === 'faixa' ? 'mao' : 'escolher');
  const [reconhecido, setReconhecido] = useState<string | null>(null);

  /** Traços feitos na folha (cm) → forma limpa, com os lugares postos. Várias peças abertas: uma mesa em várias peças. */
  const aoDesenhar = (pecas: Ponto[][]) => {
    setFeita(null);
    const r = pecas.length > 1 ? detetarPecas(pecas) : pecas[0] ? detetar(pecas[0]) : null;
    if (!r) { setReconhecido('Não reconheci a forma: desenhe o contorno inteiro (ou a linha do meio de uma mesa curva) de uma só vez, um pouco maior.'); return; }
    const esp = d.espaco ?? 60;
    if (r.forma === 'redonda' || r.forma === 'oval') {
      const a = r.w / 2; const b = r.h / 2;
      // perímetro do bordo da mesa (Ramanujan); à volta cabe um pouco mais do que nos lados retos
      const perimetro = Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b)));
      setD((x) => ({ ...x, forma: r.forma, volta: Math.max(2, Math.round(perimetro / (esp * 0.92))) }));
    } else if (r.forma === 'retangulo') {
      const lado = (v: number) => Math.max(0, Math.floor((v - 10) / esp));
      setD((x) => ({ ...x, forma: 'retangulo', cantos: 6, lados: { cima: Math.max(1, lado(r.w)), baixo: Math.max(1, lado(r.w)), esquerda: lado(r.h), direita: lado(r.h) } }));
    } else if (r.forma === 'livre') {
      const { pontos, curva, bicos } = r;
      setD((x) => ({ ...x, forma: 'livre', pontos, curva, bicos, semLugares: [], espaco: esp }));
    } else if (r.forma === 'faixa') {
      const { linhas, largura } = r;
      setD((x) => ({ ...x, forma: 'faixa', linha: undefined, linhas, largura, semLugares: [], espaco: esp }));
    }
    setAuto(false);
    setManual({ w: r.w, h: r.h });
    setReconhecido(`Reconhecida: mesa ${r.descricao} · ${metros(r.w)} × ${metros(r.h)}`);
  };
  /** Forma livre: tocar num lado tira-lhe ou repõe os lugares. */
  const alternarLado = (i: number) => setD((x) => {
    const sem = new Set(x.semLugares ?? []);
    if (sem.has(i)) sem.delete(i); else sem.add(i);
    return { ...x, semLugares: [...sem].sort((a, b) => a - b) };
  });
  const set = (p: Partial<DesenhoMesa>) => setD((x) => ({ ...x, ...p }));
  const setLado = (k: keyof DesenhoMesa['lados'], v: number) => setD((x) => ({ ...x, lados: { ...x.lados, [k]: Math.max(0, Math.min(60, v)) } }));

  // meia-lua e S feitos (sem desenhar): pontas direitas e lugares só por fora, como nos salões
  const [feita, setFeita] = useState<'arco' | 's' | 'duas' | null>(null);
  const porFaixa = (tipo: 'arco' | 's' | 'duas') => {
    const base: DesenhoMesa = { ...d, forma: 'faixa', linha: undefined, linhas: linhasFeitas(tipo), largura: 60, pontas: 'direitas', semLugares: [], espaco: d.espaco ?? 60 };
    const t = tamanhoDoDesenho(base);
    setD({ ...base, semLugares: soPorFora(base, t.w, t.h) });
    setFeita(tipo);
    setAuto(true);
  };
  const mudarForma = (forma: FormaDesenho) => {
    setFeita(null);
    // lugares de partida que fazem sentido para cada forma
    const base: Record<FormaDesenho, Partial<DesenhoMesa>> = {
      retangulo: { lados: { cima: 4, baixo: 4, esquerda: 1, direita: 1 } },
      redonda: { volta: 10 },
      oval: { volta: 12 },
      u: { lados: { cima: 8, baixo: 0, esquerda: 5, direita: 5 }, braco: 100 },
      t: { lados: { cima: 8, baixo: 4, esquerda: 4, direita: 4 }, braco: 100 },
      livre: {},
      faixa: {},
    };
    setD((x) => ({ ...x, forma, ...base[forma] }));
    setAuto(true);
  };

  // pré-visualização: a mesa desenhada como no salão, com as cadeiras
  const ladosTocar = ladosDoDesenho(tam.w, tam.h, d);
  /** Faixa: mudar a largura do tampo muda as medidas na mesma conta (a linha do meio fica igual). */
  const mudarLargura = (largura: number) => {
    const antes = d.largura ?? 75;
    set({ largura });
    setManual((m) => ({ w: m.w + largura - antes, h: m.h + largura - antes }));
  };
  const exemplo: Posicionado = { uid: 'editor', type: 'MESA_PERSONALIZADA', name: nome || 'Mesa', numero: null, desenho: d, x: 0, y: 0, w: tam.w, h: tam.h, chairs: lugares, rotation: 0 };
  const caixa = useMemo(() => {
    const cs = cadeirasDoDesenho(tam.w, tam.h, d);
    const xs = [0, tam.w, ...cs.map((c) => c.x)];
    const ys = [0, tam.h, ...cs.map((c) => c.y)];
    const m = 50;
    return { x: Math.min(...xs) - m, y: Math.min(...ys) - m, w: Math.max(...xs) - Math.min(...xs) + m * 2, h: Math.max(...ys) - Math.min(...ys) + m * 2 };
  }, [tam.w, tam.h, d]);

  const resultado = (): Resultado => ({ nome: nome.trim() || (FORMAS.find((f) => f.forma === d.forma)?.nome ?? 'Mesa desenhada'), w: tam.w, h: tam.h, desenho: d });
  const guardarModelo = () => {
    const r = resultado();
    const m: ModeloMesa = { id: modeloId ?? novoUid(), nome: r.nome, w: r.w, h: r.h, desenho: r.desenho };
    useMapa.getState().mudar((p) => ({ ...p, modelos: [...(p.modelos ?? []).filter((x) => x.id !== m.id), m] }));
    return m;
  };

  return (
    <div className="mm-fundo" onClick={onFechar}>
      <div className="mm-dialogo mm-editor-mesa" role="dialog" aria-modal="true" aria-label="Desenhar mesa" onClick={(e) => e.stopPropagation()}>
        <div className="mm-dialogo-topo">
          <h2>{modo === 'mesa' ? 'Redesenhar mesa' : modo === 'modelo' ? 'Editar modelo de mesa' : 'Desenhar mesa'}</h2>
          <button className="mm-btn icone" onClick={onFechar} aria-label="Fechar"><LuX size={18} /></button>
        </div>
        <div className="mm-editor-corpo">
          <div className="mm-editor-vista" style={{ background: tema.chao }}>
            <svg viewBox={`${caixa.x} ${caixa.y} ${caixa.w} ${caixa.h}`} aria-label="Pré-visualização da mesa">
              <ElementoDesenho e={exemplo} tema={tema} s={1.2} impressao />
              {ladosTocar.map(({ i, pts }, k) => {
                const sem = d.semLugares?.includes(i);
                const linha = pts.map((q) => `${q.x},${q.y}`).join(' ');
                return (
                  <g key={k} className="mm-lado" onClick={() => alternarLado(i)}>
                    <title>{sem ? 'Pôr lugares neste lado' : 'Tirar os lugares deste lado'}</title>
                    {sem && <polyline points={linha} fill="none" stroke="#c0392b" strokeWidth={5} strokeDasharray="14 10" />}
                    <polyline points={linha} fill="none" stroke="transparent" strokeWidth={46} />
                  </g>
                );
              })}
            </svg>
            <div className="mm-editor-medidas">{metros(tam.w)} × {metros(tam.h)} · {lugares} {lugares === 1 ? 'lugar' : 'lugares'}</div>
          </div>
          <div className="mm-editor-campos">
            {modo !== 'mesa' && (
              <div className="mm-campo">
                <label htmlFor="mm-ed-nome">Nome do modelo</label>
                <input id="mm-ed-nome" value={nome} maxLength={40} placeholder="ex.: Imperial em U" onChange={(e) => setNome(e.target.value)} />
              </div>
            )}
            <div className="mm-seg" role="tablist" aria-label="Como fazer a forma">
              <button className={modoForma === 'escolher' ? 'on' : ''} onClick={() => setModoForma('escolher')}><LuShapes size={14} /> Escolher forma</button>
              <button className={modoForma === 'mao' ? 'on' : ''} onClick={() => setModoForma('mao')}><LuHand size={14} /> Desenhar à mão</button>
            </div>
            {modoForma === 'mao' && (
              <div className="mm-campo">
                <FolhaDesenho onTraco={aoDesenhar} />
                {reconhecido && <p className={`mm-reconhecido${reconhecido.startsWith('Não') ? ' aviso' : ''}`}>{reconhecido}</p>}
              </div>
            )}
            {modoForma === 'escolher' && (
            <div className="mm-campo">
              <label>Forma</label>
              <div className="mm-formas">
                {FORMAS.map((f) => {
                  const on = f.faixa ? d.forma === 'faixa' && feita === f.faixa : d.forma === f.forma;
                  return (
                  <button key={f.faixa ?? f.forma} className={on ? 'on' : ''} onClick={() => (f.faixa ? porFaixa(f.faixa) : mudarForma(f.forma))} aria-pressed={on}>
                    <svg viewBox="0 0 32 32" aria-hidden="true">
                      {f.faixa
                        ? <path d={f.icone} fill="none" stroke="currentColor" strokeWidth={f.faixa === 'duas' ? 3.6 : 5} />
                        : <path d={f.icone} fill="currentColor" fillOpacity={0.12} stroke="currentColor" strokeWidth={1.6} strokeLinejoin="round" />}
                    </svg>
                    <span>{f.nome}</span>
                  </button>
                  );
                })}
              </div>
            </div>
            )}

            {(d.forma === 'livre' || d.forma === 'faixa') && (
              <div className="mm-campo">
                {d.forma === 'faixa' && (
                  <>
                    <label style={{ marginTop: 0 }}>Largura do tampo</label>
                    <Regua valor={d.largura ?? 75} min={50} max={150} onChange={mudarLargura} />
                    <button className="mm-btn pequeno" style={{ marginTop: 8 }} onClick={() => set({ semLugares: soPorFora(d, tam.w, tam.h) })}>Lugares só por fora</button>
                    <label style={{ marginTop: 8 }}>Pontas</label>
                    <div className="mm-seg" role="group" aria-label="Pontas da mesa">
                      <button className={d.pontas !== 'direitas' ? 'on' : ''} aria-pressed={d.pontas !== 'direitas'} onClick={() => set({ pontas: 'redondas' })}>Redondas</button>
                      <button className={d.pontas === 'direitas' ? 'on' : ''} aria-pressed={d.pontas === 'direitas'} onClick={() => set({ pontas: 'direitas' })}>Direitas</button>
                    </div>
                  </>
                )}
                {(d.forma === 'livre' || d.forma === 'faixa') && (
                  <>
                    <label style={{ marginTop: 8 }}>Espaço por pessoa</label>
                    <Regua valor={d.espaco ?? 60} min={45} max={100} onChange={(espaco) => set({ espaco })} />
                    <p className="mm-dica" style={{ marginTop: 4 }}>Toque num lado da mesa (na pré-visualização) para lhe tirar ou repor os lugares.</p>
                  </>
                )}
              </div>
            )}

            {d.forma !== 'livre' && d.forma !== 'faixa' && (
            <div className="mm-campo">
              <label>Lugares</label>
              {d.forma === 'redonda' || d.forma === 'oval'
                ? <Passo nome="À volta" valor={d.volta} onChange={(v) => set({ volta: Math.max(1, Math.min(60, v)) })} />
                : LADOS[d.forma].map((l) => <Passo key={l.k} nome={l.nome} valor={d.lados[l.k]} onChange={(v) => setLado(l.k, v)} />)}
            </div>
            )}

            {(d.forma === 'u' || d.forma === 't') && (
              <div className="mm-campo">
                <label>Largura do tampo</label>
                <Regua valor={d.braco} min={60} max={200} onChange={(braco) => set({ braco })} />
              </div>
            )}
            {d.forma === 'retangulo' && (
              <div className="mm-campo">
                <label>Cantos arredondados</label>
                <Regua valor={d.cantos} min={0} max={60} onChange={(cantos) => set({ cantos })} />
              </div>
            )}

            <div className="mm-campo">
              <label>Medidas</label>
              <label className="mm-check" style={{ margin: '0 0 6px' }}><input type="checkbox" checked={auto} onChange={(e) => { setAuto(e.target.checked); if (!e.target.checked) setManual(tamanhoDoDesenho(d)); }} /> Automáticas (60 cm por pessoa)</label>
              {!auto && (
                <div className="mm-dois">
                  <label className="mm-inline">Largura <input type="number" inputMode="decimal" step={0.1} min={0.5} max={30} value={manual.w / 100} onChange={(e) => setManual((m) => ({ ...m, w: Math.max(50, Math.round(Number(e.target.value) * 100) || 50) }))} /> m</label>
                  <label className="mm-inline">Fundo <input type="number" inputMode="decimal" step={0.1} min={0.5} max={30} value={manual.h / 100} onChange={(e) => setManual((m) => ({ ...m, h: Math.max(50, Math.round(Number(e.target.value) * 100) || 50) }))} /> m</label>
                </div>
              )}
            </div>

            <div className="mm-campo">
              <label>Toalha</label>
              <div className="mm-toalhas">
                {TOALHAS.map((t) => (
                  <button key={t.nome} title={t.nome} aria-label={t.nome} aria-pressed={d.cor === t.cor} className={d.cor === t.cor ? 'on' : ''}
                    style={{ background: t.cor ?? `linear-gradient(135deg, ${tema.mesa} 50%, ${tema.chao} 50%)` }} onClick={() => set({ cor: t.cor })} />
                ))}
              </div>
            </div>
          </div>
        </div>
        <div className="mm-dialogo-fundo">
          <button className="mm-btn" onClick={onFechar}>Cancelar</button>
          {modo === 'novo' && <button className="mm-btn" disabled={lugares === 0} onClick={() => { guardarModelo(); onFechar(); }}>Guardar modelo</button>}
          {modo === 'novo' && <button className="mm-btn escuro" disabled={lugares === 0} onClick={() => { guardarModelo(); onPorNoSalao?.(resultado()); onFechar(); }}>Guardar e pôr no salão</button>}
          {modo === 'modelo' && <button className="mm-btn escuro" disabled={lugares === 0} onClick={() => { guardarModelo(); onFechar(); }}>Guardar modelo</button>}
          {modo === 'mesa' && <button className="mm-btn" disabled={lugares === 0} onClick={() => { guardarModelo(); onAplicar?.(resultado()); onFechar(); }}>Aplicar e guardar modelo</button>}
          {modo === 'mesa' && <button className="mm-btn escuro" disabled={lugares === 0} onClick={() => { onAplicar?.(resultado()); onFechar(); }}>Aplicar a esta mesa</button>}
        </div>
      </div>
    </div>
  );
}

function Passo({ nome, valor, onChange }: { nome: string; valor: number; onChange: (v: number) => void }) {
  return (
    <div className="mm-passo-linha">
      <span>{nome}</span>
      <div className="mm-passo">
        <button className="mm-btn icone" onClick={() => onChange(valor - 1)} aria-label={`Menos um lugar (${nome})`}><LuMinus size={14} /></button>
        <input type="number" inputMode="numeric" min={0} max={60} value={valor} onChange={(e) => onChange(Number(e.target.value) || 0)} aria-label={`Lugares: ${nome}`} />
        <button className="mm-btn icone" onClick={() => onChange(valor + 1)} aria-label={`Mais um lugar (${nome})`}><LuPlus size={14} /></button>
      </div>
    </div>
  );
}

function Regua({ valor, min, max, onChange }: { valor: number; min: number; max: number; onChange: (v: number) => void }) {
  return (
    <div className="mm-regua">
      <input type="range" min={min} max={max} step={5} value={valor} onChange={(e) => onChange(Number(e.target.value))} />
      <span>{valor} cm</span>
    </div>
  );
}

/**
 * Folha quadriculada (8 × 6 m, quadrados de 50 cm) para desenhar a mesa com o dedo ou o rato.
 * Um traço que começa na ponta de outro continua-o; um traço aberto longe das pontas é mais uma
 * peça da mesma mesa (duas meias-luas encaixadas); um contorno fechado é a mesa inteira. A cada
 * traço entrega as peças, em cm.
 */
function FolhaDesenho({ onTraco }: { onTraco: (pecas: Ponto[][]) => void }) {
  const svg = useRef<SVGSVGElement>(null);
  const [pecas, setPecas] = useState<Ponto[][]>([]);
  const [aDesenhar, setADesenhar] = useState(false);
  const L = 800;
  const A = 600;
  const paraCm = (ev: React.PointerEvent) => {
    const m = svg.current!.getScreenCTM()!.inverse();
    const p = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(m);
    return { x: Math.max(0, Math.min(L, p.x)), y: Math.max(0, Math.min(A, p.y)) };
  };
  const perto = (p: Ponto, q: Ponto) => Math.hypot(p.x - q.x, p.y - q.y) < 45;
  const aberto = (t: Ponto[]) => t.length > 1 && Math.hypot(t[0].x - t[t.length - 1].x, t[0].y - t[t.length - 1].y) > 40;
  const grelha: string[] = [];
  for (let x = 50; x < L; x += 50) grelha.push(`M${x} 0V${A}`);
  for (let y = 50; y < A; y += 50) grelha.push(`M0 ${y}H${L}`);
  const metro: string[] = [];
  for (let x = 100; x < L; x += 100) metro.push(`M${x} 0V${A}`);
  for (let y = 100; y < A; y += 100) metro.push(`M0 ${y}H${L}`);

  const comecar = (p: Ponto) => setPecas((ps) => {
    const abertas = ps.filter(aberto);
    // na ponta de uma peça aberta: continua essa (fica a última, que é a que se está a desenhar)
    const k = ps.findIndex((t) => aberto(t) && (perto(p, t[t.length - 1]) || perto(p, t[0])));
    if (k >= 0) {
      const t = ps[k];
      const seguida = perto(p, t[t.length - 1]) ? [...t, p] : [...[...t].reverse(), p];
      return [...ps.filter((_, i) => i !== k), seguida];
    }
    // longe das pontas: mais uma peça (se o que lá está são peças abertas); senão começa de novo
    return abertas.length && abertas.length === ps.length ? [...ps, [p]] : [[p]];
  });
  const acabar = () => {
    setADesenhar(false);
    setPecas((ps) => {
      const ult = ps[ps.length - 1];
      // um contorno fechado é uma mesa inteira: fica sozinho
      const novas = ult && ult.length > 1 && !aberto(ult) && ps.length > 1 ? [ult] : ps;
      queueMicrotask(() => onTraco(novas));
      return novas;
    });
  };

  const pontas = aDesenhar ? [] : pecas.filter(aberto).flatMap((t) => [t[0], t[t.length - 1]]);
  return (
    <div className="mm-folha">
      <svg ref={svg} viewBox={`0 0 ${L} ${A}`} aria-label="Folha para desenhar a mesa"
        onPointerDown={(ev) => { ev.currentTarget.setPointerCapture(ev.pointerId); setADesenhar(true); comecar(paraCm(ev)); }}
        onPointerMove={(ev) => {
          if (!aDesenhar) return;
          const p = paraCm(ev);
          setPecas((ps) => {
            const t = ps[ps.length - 1];
            if (!t || Math.hypot(t[t.length - 1].x - p.x, t[t.length - 1].y - p.y) < 3) return ps;
            return [...ps.slice(0, -1), [...t, p]];
          });
        }}
        onPointerUp={() => { if (aDesenhar) acabar(); }}
        onPointerCancel={() => setADesenhar(false)}>
        <rect width={L} height={A} fill="#fffdf9" />
        <path d={grelha.join('')} stroke="#efe7d8" strokeWidth={1} />
        <path d={metro.join('')} stroke="#e2d6bf" strokeWidth={1.5} />
        {pecas.map((t, i) => t.length > 1 && <polyline key={i} points={t.map((p) => `${p.x},${p.y}`).join(' ')} fill="none" stroke="#b08a4a" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" opacity={0.75} />)}
        {/* traços abertos: as pontas por onde se pode continuar */}
        {pontas.length > 0 && (
          <g pointerEvents="none">
            {pontas.map((q, i) => <circle key={i} className="mm-ponta" cx={q.x} cy={q.y} r={14} fill="#b08a4a" fillOpacity={0.18} stroke="#b08a4a" strokeWidth={2} />)}
            <text x={L / 2} y={A - 62} textAnchor="middle" fontSize={21} fontWeight={600} fill="#8a6a32" style={{ fontFamily: "'Montserrat', sans-serif" }}>
              <tspan x={L / 2}>Numa ponta marcada: continua o traço</tspan>
              <tspan x={L / 2} dy={26}>Noutro sítio: mais uma peça da mesma mesa</tspan>
            </text>
          </g>
        )}
        {pecas.length === 0 && <text x={L / 2} y={A / 2} textAnchor="middle" fontSize={22} fill="#a59a88" style={{ fontFamily: "'Montserrat', sans-serif" }}>
          <tspan x={L / 2}>Desenhe o contorno da mesa</tspan>
          <tspan x={L / 2} dy={30} fontSize={17}>ou, numa mesa curva, só a linha do meio</tspan>
        </text>}
        <text x={8} y={A - 10} fontSize={14} fill="#a59a88" style={{ fontFamily: "'Montserrat', sans-serif" }}>cada quadrado = 50 cm</text>
      </svg>
      {pecas.length > 0 && <button className="mm-btn pequeno" onClick={() => setPecas([])}><LuEraser size={13} /> Apagar</button>}
    </div>
  );
}
