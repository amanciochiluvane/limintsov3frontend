// Painéis do mapa: adicionar elementos, convidados (sentar), elemento selecionado e salão.
import { useMemo, useState } from 'react';
import {
  LuArmchair, LuCopy, LuPencil, LuPencilRuler, LuGripVertical, LuLayoutGrid, LuMinus, LuPlus, LuRotateCcw, LuRotateCw, LuSearch, LuTrash2, LuUserMinus, LuUserPlus, LuUtensils,
} from 'react-icons/lu';
import { eMesa, tamanhoPara, tipoDe, TIPOS, type Tipo } from './catalogo';
import { alterarElementos, apagar, apagarModelo, duplicar, mudarSala, useMapa } from './estado';
import { lugaresDoDesenho } from './mesaDesenhada';
import type { Convidado, Elemento, Posicionado, TipoElemento } from './modelo';
import { confirmou, lugaresDe, metros, recusou, temPosicao } from './modelo';
import { ElementoDesenho, type Ocupacao } from './desenho';
import { TEMAS, temaDe } from './temas';
import type { Estilo } from './modelo';

/** Mesa (uid) onde está cada convidado. */
export type Sentados = Map<number, string | null>;
type Sentar = (ids: number[], uid: string | null) => void;

const normalizar = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

// ─── Adicionar ───────────────────────────────────────────────────────────────

export function PainelAdicionar({ onAdicionar, onDesenhar, onEditarModelo }: {
  onAdicionar: (t: string) => void; onDesenhar: () => void; onEditarModelo: (id: string) => void;
}) {
  const modelos = useMapa((s) => s.planta.modelos) ?? [];
  const estilo = useMapa((s) => s.planta.sala.estilo);
  const mudar = useMapa((s) => s.mudar);
  return (
    <div className="mm-adicionar">
      <h3>As minhas mesas</h3>
      <div className="mm-mosaico">
        <button className="mm-peca mm-desenhar" onClick={onDesenhar} title="Desenhar uma mesa à medida">
          <LuPencilRuler size={26} aria-hidden="true" />
          <span>Desenhar mesa</span>
          <small>forma, lugares, toalha</small>
        </button>
        {modelos.map((m) => {
          const lado = Math.max(m.w, m.h) + 140;
          const exemplo: Posicionado = { uid: m.id, type: 'MESA_PERSONALIZADA', name: m.nome, numero: null, desenho: m.desenho, x: 0, y: 0, w: m.w, h: m.h, chairs: lugaresDoDesenho(m.desenho, m.w, m.h), rotation: 0 };
          return (
            <div key={m.id} className="mm-peca mm-modelo" role="button" tabIndex={0} title={`${m.nome} · ${lugaresDoDesenho(m.desenho, m.w, m.h)} lugares`} draggable
              onDragStart={(e) => { e.dataTransfer.setData('application/x-elemento', `modelo:${m.id}`); e.dataTransfer.effectAllowed = 'copy'; }}
              onClick={() => onAdicionar(`modelo:${m.id}`)} onKeyDown={(e) => { if (e.key === 'Enter') onAdicionar(`modelo:${m.id}`); }}>
              <svg viewBox={`${(m.w - lado) / 2} ${(m.h - lado) / 2} ${lado} ${lado}`} aria-hidden="true"><ElementoDesenho e={exemplo} s={1} tema={temaDe(estilo)} impressao /></svg>
              <span>{m.nome}</span>
              <small>{lugaresDoDesenho(m.desenho, m.w, m.h)} lugares</small>
              <span className="mm-modelo-acoes">
                <button className="mm-btn icone pequeno" title="Editar modelo" aria-label={`Editar ${m.nome}`} onClick={(e) => { e.stopPropagation(); onEditarModelo(m.id); }}><LuPencil size={13} /></button>
                <button className="mm-btn icone pequeno" title="Apagar modelo (as mesas no salão ficam)" aria-label={`Apagar ${m.nome}`} onClick={(e) => { e.stopPropagation(); mudar((p) => apagarModelo(p, m.id)); }}><LuTrash2 size={13} /></button>
              </span>
            </div>
          );
        })}
      </div>
      <h3>Mesas</h3>
      <div className="mm-mosaico">{TIPOS.filter((t) => t.grupo === 'mesas' && t.tipo !== 'MESA_PERSONALIZADA').map((t) => <Peca key={t.tipo} t={t} onAdicionar={onAdicionar} />)}</div>
      <h3>Espaços e serviço</h3>
      <div className="mm-mosaico">{TIPOS.filter((t) => t.grupo === 'espacos').map((t) => <Peca key={t.tipo} t={t} onAdicionar={onAdicionar} />)}</div>
      <h3>Decoração e texto</h3>
      <div className="mm-mosaico">{TIPOS.filter((t) => t.grupo === 'decoracao').map((t) => <Peca key={t.tipo} t={t} onAdicionar={onAdicionar} />)}</div>
      <p className="mm-dica">Toque para pôr no centro do ecrã, ou arraste para o sítio certo.</p>
    </div>
  );
}

function Peca({ t, onAdicionar }: { t: Tipo; onAdicionar: (t: string) => void }) {
  const estilo = useMapa((s) => s.planta.sala.estilo);
  const tam = t.tamanhoPorLugares ? tamanhoPara(t.tipo, t.lugares) : { w: t.w, h: t.h };
  const nome = t.tipo === 'MONOGRAMA' ? 'A & B' : t.tipo === 'TEXTO' ? 'Texto' : t.grupo === 'mesas' ? '' : t.nome;
  const exemplo: Posicionado = { uid: t.tipo, type: t.tipo, name: nome, numero: t.grupo === 'mesas' && t.tipo !== 'MESA_PRINCIPAL' ? 1 : null, x: 0, y: 0, w: tam.w, h: tam.h, chairs: t.lugares, rotation: 0 };
  const ext = t.grupo === 'mesas' ? 70 : t.tipo === 'BAR' || t.tipo === 'ENTRADA' || t.tipo === 'BOLO' ? Math.max(tam.w, tam.h) * 0.35 : 10;
  const lado = Math.max(tam.w, tam.h) + ext * 2;
  return (
    <button className="mm-peca" title={t.ajuda} draggable
      onDragStart={(e) => { e.dataTransfer.setData('application/x-elemento', t.tipo); e.dataTransfer.effectAllowed = 'copy'; }}
      onClick={() => onAdicionar(t.tipo)}>
      <svg viewBox={`${-ext - (lado - tam.w - ext * 2) / 2} ${-ext - (lado - tam.h - ext * 2) / 2} ${lado} ${lado}`} aria-hidden="true">
        <ElementoDesenho e={exemplo} s={1} tema={temaDe(estilo)} impressao />
      </svg>
      <span>{t.nome}</span>
      {t.lugares > 0 && <small>{t.lugares} lugares</small>}
    </button>
  );
}

// ─── Convidados ──────────────────────────────────────────────────────────────

type Filtro = 'por-sentar' | 'sentados' | 'todos';

export function PainelConvidados({ convidados, sentados, ocupacao, onSentar, onEscolherMesa }: {
  convidados: Convidado[]; sentados: Sentados; ocupacao: Map<string, Ocupacao>; onSentar: Sentar; onEscolherMesa: () => void;
}) {
  const planta = useMapa((s) => s.planta);
  const aSentar = useMapa((s) => s.aSentar);
  const [filtro, setFiltro] = useState<Filtro>('por-sentar');
  const [soConfirmados, setSoConfirmados] = useState(false);
  const [q, setQ] = useState('');
  const [escolhidos, setEscolhidos] = useState<number[]>([]);
  const nomeMesa = useMemo(() => new Map(planta.elementos.map((e) => [e.uid, e.name])), [planta.elementos]);

  const ativos = convidados.filter((c) => !recusou(c));
  const pessoas = ativos.reduce((t, c) => t + lugaresDe(c), 0);
  const pessoasSentadas = ativos.filter((c) => sentados.get(c.id)).reduce((t, c) => t + lugaresDe(c), 0);
  const mesas = planta.elementos.filter(eMesa);
  const lugares = mesas.reduce((t, m) => t + m.chairs, 0);
  const cheias = mesas.filter((m) => (ocupacao.get(m.uid)?.pessoas ?? 0) > m.chairs).length;

  const termo = normalizar(q.trim());
  const lista = ativos
    .filter((c) => (filtro === 'todos' ? true : filtro === 'sentados' ? !!sentados.get(c.id) : !sentados.get(c.id)))
    .filter((c) => !soConfirmados || confirmou(c))
    .filter((c) => !termo || normalizar(`${c.nome} ${nomeMesa.get(sentados.get(c.id) ?? '') ?? ''}`).includes(termo));
  const escolhidosVisiveis = escolhidos.filter((id) => lista.some((c) => c.id === id));
  const pessoasEscolhidas = escolhidosVisiveis.reduce((t, id) => t + lugaresDe(convidados.find((c) => c.id === id)!), 0);
  const alternar = (id: number) => setEscolhidos((e) => (e.includes(id) ? e.filter((x) => x !== id) : [...e, id]));

  return (
    <div className="mm-convidados">
      <div className="mm-resumo">
        <div><b>{pessoasSentadas}</b> de {pessoas} pessoas sentadas</div>
        <div className="mm-barra"><span style={{ width: `${pessoas ? Math.min(100, (pessoasSentadas / pessoas) * 100) : 0}%` }} /></div>
        <div className="mm-resumo-linha">
          <span>{mesas.length} mesas · {lugares} lugares</span>
          <span className={lugares < pessoas ? 'aviso' : ''}>{lugares >= pessoas ? `${lugares - pessoasSentadas} livres` : `faltam ${pessoas - lugares} lugares`}</span>
        </div>
        {cheias > 0 && <div className="mm-resumo-linha aviso">{cheias} {cheias === 1 ? 'mesa tem' : 'mesas têm'} mais pessoas do que lugares</div>}
      </div>

      <label className="mm-procura"><LuSearch size={15} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Procurar convidado ou mesa" /></label>
      <div className="mm-seg">
        {([['por-sentar', 'Por sentar'], ['sentados', 'Sentados'], ['todos', 'Todos']] as const).map(([k, l]) => (
          <button key={k} className={filtro === k ? 'on' : ''} onClick={() => { setFiltro(k); setEscolhidos([]); }}>{l}</button>
        ))}
      </div>
      <label className="mm-check"><input type="checkbox" checked={soConfirmados} onChange={(e) => setSoConfirmados(e.target.checked)} /> Só quem confirmou</label>

      {escolhidosVisiveis.length > 0 && (
        <div className="mm-acoes-escolha">
          <span>{escolhidosVisiveis.length} {escolhidosVisiveis.length === 1 ? 'convite' : 'convites'} · {pessoasEscolhidas} {pessoasEscolhidas === 1 ? 'pessoa' : 'pessoas'}</span>
          <button className="mm-btn pequeno escuro" onClick={() => { useMapa.getState().setASentar(escolhidosVisiveis); setEscolhidos([]); onEscolherMesa(); }}>
            <LuArmchair size={14} /> Escolher mesa
          </button>
          {escolhidosVisiveis.some((id) => sentados.get(id)) && (
            <button className="mm-btn pequeno" onClick={() => { onSentar(escolhidosVisiveis.filter((id) => sentados.get(id)), null); setEscolhidos([]); }}><LuUserMinus size={14} /> Levantar</button>
          )}
        </div>
      )}

      <ul className="mm-lista">
        {lista.map((c) => {
          const uid = sentados.get(c.id);
          const escolhido = escolhidos.includes(c.id) || aSentar.includes(c.id);
          return (
            <li key={c.id} className={escolhido ? 'escolhido' : ''} draggable
              onDragStart={(e) => {
                const ids = escolhidos.includes(c.id) ? escolhidos : [c.id];
                e.dataTransfer.setData('application/x-convidados', JSON.stringify(ids));
                e.dataTransfer.effectAllowed = 'move';
              }}>
              <label>
                <input type="checkbox" checked={escolhido} onChange={() => alternar(c.id)} aria-label={`Escolher ${c.nome}`} />
                <LuGripVertical className="mm-pega-lista" size={14} aria-hidden="true" />
                <span className="mm-nome">
                  {c.nome}
                  <small>
                    <i className={`mm-ponto ${confirmou(c) ? 'sim' : 'talvez'}`} />{confirmou(c) ? 'Confirmou' : 'Por responder'}
                    {uid ? ` · ${nomeMesa.get(uid) ?? 'mesa'}` : ''}
                    {c.restricao_alimentar ? <> · <LuUtensils size={11} aria-label="Restrição alimentar" /></> : null}
                  </small>
                </span>
                <span className="mm-pessoas" title="Pessoas neste convite">{lugaresDe(c)}</span>
              </label>
            </li>
          );
        })}
        {lista.length === 0 && <li className="mm-lista-vazia">{filtro === 'por-sentar' && !termo ? 'Toda a gente está sentada. 🎉' : 'Nenhum convidado.'}</li>}
      </ul>
      <p className="mm-dica">Escolha convidados e toque numa mesa, ou arraste-os para a mesa. Um convite com várias pessoas ocupa esses lugares todos.</p>
    </div>
  );
}

// ─── Elemento selecionado ────────────────────────────────────────────────────

const TIPOS_MESA = TIPOS.filter((t) => t.grupo === 'mesas' && t.tipo !== 'MESA_PERSONALIZADA');

export function PainelElemento({ convidados, sentados, ocupacao, onSentar, onRedesenhar }: { convidados: Convidado[]; sentados: Sentados; ocupacao: Map<string, Ocupacao>; onSentar: Sentar; onRedesenhar: (uid: string) => void }) {
  const planta = useMapa((s) => s.planta);
  const selecao = useMapa((s) => s.selecao);
  const els = planta.elementos.filter((e) => selecao.includes(e.uid));
  const mudar = useMapa((s) => s.mudar);
  if (els.length === 0) return <p className="mm-dica">Toque num elemento do salão para o editar.</p>;
  const ids = els.map((e) => e.uid);
  const comuns = (
    <div className="mm-linha-botoes">
      <button className="mm-btn" onClick={() => mudar((p) => alterarElementos(p, ids, (x) => ({ ...x, rotation: (x.rotation + 345) % 360 })))} title="Rodar 15° para a esquerda"><LuRotateCcw size={15} /></button>
      <button className="mm-btn" onClick={() => mudar((p) => alterarElementos(p, ids, (x) => ({ ...x, rotation: (x.rotation + 15) % 360 })))} title="Rodar 15° para a direita"><LuRotateCw size={15} /></button>
      <button className="mm-btn" onClick={() => { const r = duplicar(useMapa.getState().planta, ids); mudar(() => r.planta); useMapa.getState().selecionar(r.novos); }} title="Duplicar (Ctrl+D)"><LuCopy size={15} /> Duplicar</button>
      <button className="mm-btn perigo" onClick={() => { mudar((p) => apagar(p, ids)); useMapa.getState().selecionar([]); }} title="Apagar (Delete)"><LuTrash2 size={15} /> Apagar</button>
    </div>
  );
  if (els.length > 1) {
    const pessoas = els.reduce((t, e) => t + (ocupacao.get(e.uid)?.pessoas ?? 0), 0);
    const lugares = els.filter(eMesa).reduce((t, e) => t + e.chairs, 0);
    return (
      <div className="mm-elemento">
        <p><b>{els.length}</b> elementos selecionados{lugares ? ` · ${pessoas}/${lugares} lugares ocupados` : ''}.</p>
        {comuns}
        <p className="mm-dica">Arraste qualquer um para mover todos. Shift + clique junta ou tira da seleção.</p>
      </div>
    );
  }
  const e = els[0];
  return <UmElemento key={e.uid} e={e} comuns={comuns} convidados={convidados} sentados={sentados} ocup={ocupacao.get(e.uid)} onSentar={onSentar} onRedesenhar={() => onRedesenhar(e.uid)} />;
}

function UmElemento({ e, comuns, convidados, sentados, ocup, onSentar, onRedesenhar }: { e: Elemento; comuns: React.ReactNode; convidados: Convidado[]; sentados: Sentados; ocup?: Ocupacao; onSentar: Sentar; onRedesenhar: () => void }) {
  const mudar = useMapa((s) => s.mudar);
  const t = tipoDe(e.type);
  const mesa = eMesa(e);
  const set = (patch: Partial<Elemento>, chave?: string) => mudar((p) => alterarElementos(p, [e.uid], (x) => ({ ...x, ...patch })), chave);
  const [nome, setNome] = useState(e.name);
  const texto = e.type === 'MONOGRAMA' || e.type === 'TEXTO';
  const [aJuntar, setAJuntar] = useState(false);
  const [q, setQ] = useState('');
  const aqui = convidados.filter((c) => sentados.get(c.id) === e.uid && !recusou(c)).sort((a, b) => a.nome.localeCompare(b.nome, 'pt'));
  const pessoas = ocup?.pessoas ?? 0;

  const mudarLugares = (n: number) => {
    const lugares = Math.max(1, Math.min(60, n));
    set(t.tamanhoPorLugares ? { chairs: lugares, ...tamanhoPara(e.type, lugares) } : { chairs: lugares }, `lugares:${e.uid}`);
  };
  const mudarTipo = (type: TipoElemento) => set({ type, ...(tipoDe(type).tamanhoPorLugares ? tamanhoPara(type, e.chairs) : {}) });

  const porSentar = convidados.filter((c) => !recusou(c) && !sentados.get(c.id) && (!q || normalizar(c.nome).includes(normalizar(q))));

  return (
    <div className="mm-elemento">
      <div className="mm-campo">
        <label htmlFor="mm-nome">{texto ? 'Texto' : mesa ? 'Nome (opcional, ex.: Paris)' : 'Nome'}</label>
        <input id="mm-nome" value={nome} maxLength={60} onChange={(ev) => setNome(ev.target.value)}
          onBlur={() => nome.trim() && nome.trim() !== e.name ? set({ name: nome.trim() }) : setNome(e.name)}
          onKeyDown={(ev) => { if (ev.key === 'Enter') (ev.target as HTMLInputElement).blur(); }} />
      </div>
      {mesa && e.type !== 'MESA_PRINCIPAL' && (
        <div className="mm-campo">
          <label htmlFor="mm-numero">Número</label>
          <input id="mm-numero" type="number" inputMode="numeric" min={0} max={9999} value={e.numero ?? ''} placeholder="—"
            onChange={(ev) => set({ numero: ev.target.value === '' ? null : Math.max(0, Math.min(9999, Math.round(Number(ev.target.value)))) }, `numero:${e.uid}`)} />
        </div>
      )}
      {mesa && e.type === 'MESA_PERSONALIZADA' && (
        <p className="mm-dica" style={{ marginTop: 0 }}>Mesa desenhada · {e.chairs} lugares · {metros(e.w)} × {metros(e.h)}</p>
      )}
      {mesa && (
        <button className="mm-btn bloco" style={{ marginTop: 0, marginBottom: 12 }} onClick={onRedesenhar}><LuPencilRuler size={15} /> Redesenhar mesa</button>
      )}
      {mesa && e.type !== 'MESA_PERSONALIZADA' && (
        <>
          <div className="mm-campo">
            <label htmlFor="mm-tipo">Tipo de mesa</label>
            <select id="mm-tipo" value={e.type} onChange={(ev) => mudarTipo(ev.target.value as TipoElemento)}>
              {TIPOS_MESA.map((x) => <option key={x.tipo} value={x.tipo}>{x.nome}</option>)}
            </select>
          </div>
          <div className="mm-campo">
            <label>Lugares</label>
            <div className="mm-passo">
              <button className="mm-btn icone" onClick={() => mudarLugares(e.chairs - 1)} aria-label="Menos um lugar"><LuMinus size={15} /></button>
              <input type="number" inputMode="numeric" min={1} max={60} value={e.chairs} onChange={(ev) => mudarLugares(Number(ev.target.value) || 1)} aria-label="Lugares" />
              <button className="mm-btn icone" onClick={() => mudarLugares(e.chairs + 1)} aria-label="Mais um lugar"><LuPlus size={15} /></button>
            </div>
          </div>
        </>
      )}
      {(!t.tamanhoPorLugares || !mesa) && e.type !== 'MESA_PERSONALIZADA' && (
        <div className="mm-campo duplo">
          <label>Medidas</label>
          <div>
            <MedidaCampo valor={e.w} onChange={(w) => set(t.forma === 'redonda' && !mesa ? { w, h: w } : { w })} rotulo={t.forma === 'redonda' ? 'Diâmetro' : 'Largura'} />
            {t.forma !== 'redonda' && <MedidaCampo valor={e.h} onChange={(h) => set({ h })} rotulo="Profundidade" />}
          </div>
        </div>
      )}
      {mesa && t.tamanhoPorLugares && <p className="mm-dica">{t.forma === 'redonda' ? `Ø ${metros(e.w)}` : `${metros(e.w)} × ${metros(e.h)}`} · o tamanho acompanha os lugares.</p>}
      {comuns}

      {mesa && (
        <div className="mm-na-mesa">
          <div className="mm-na-mesa-topo">
            <b>Nesta mesa</b>
            <span className={pessoas > e.chairs ? 'aviso' : ''}>{pessoas}/{e.chairs} lugares</span>
          </div>
          <ul className="mm-lista curta">
            {aqui.map((c) => (
              <li key={c.id}>
                <span className="mm-nome">{c.nome}<small>{confirmou(c) ? 'Confirmou' : 'Por responder'}{c.restricao_alimentar ? ` · ${c.alimentos || 'restrição alimentar'}` : ''}</small></span>
                <span className="mm-pessoas">{lugaresDe(c)}</span>
                <button className="mm-btn icone pequeno" onClick={() => onSentar([c.id], null)} title="Tirar da mesa" aria-label={`Tirar ${c.nome} da mesa`}><LuUserMinus size={14} /></button>
              </li>
            ))}
            {aqui.length === 0 && <li className="mm-lista-vazia">Ainda ninguém nesta mesa.</li>}
          </ul>
          {!aJuntar ? (
            <button className="mm-btn bloco" onClick={() => setAJuntar(true)}><LuUserPlus size={15} /> Sentar convidados aqui</button>
          ) : (
            <div className="mm-juntar">
              <label className="mm-procura"><LuSearch size={15} /><input autoFocus value={q} onChange={(ev) => setQ(ev.target.value)} placeholder="Procurar quem ainda não tem mesa" /></label>
              <ul className="mm-lista curta">
                {porSentar.slice(0, 80).map((c) => (
                  <li key={c.id}>
                    <span className="mm-nome">{c.nome}<small>{confirmou(c) ? 'Confirmou' : 'Por responder'}</small></span>
                    <span className="mm-pessoas">{lugaresDe(c)}</span>
                    <button className="mm-btn pequeno escuro" onClick={() => onSentar([c.id], e.uid)}>Sentar</button>
                  </li>
                ))}
                {porSentar.length === 0 && <li className="mm-lista-vazia">Toda a gente tem mesa.</li>}
              </ul>
              <button className="mm-btn bloco" onClick={() => setAJuntar(false)}>Fechar</button>
            </div>
          )}
        </div>
      )}
      {!temPosicao(e) && <p className="mm-dica">Este elemento ainda não está no salão: use "Arrumar" no aviso por cima do mapa.</p>}
    </div>
  );
}

function MedidaCampo({ valor, onChange, rotulo }: { valor: number; onChange: (cm: number) => void; rotulo: string }) {
  const [txt, setTxt] = useState(String(Math.round(valor) / 100).replace('.', ','));
  const gravar = () => {
    const n = Number(txt.replace(',', '.'));
    if (Number.isFinite(n) && n > 0) onChange(Math.round(Math.min(200, Math.max(0.2, n)) * 100));
    else setTxt(String(Math.round(valor) / 100).replace('.', ','));
  };
  return (
    <label className="mm-medida">
      <small>{rotulo}</small>
      <span><input inputMode="decimal" value={txt} onChange={(e) => setTxt(e.target.value)} onBlur={gravar} onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }} /> m</span>
    </label>
  );
}

// ─── Salão ───────────────────────────────────────────────────────────────────

export function PainelSala({ onDisposicao }: { onDisposicao: () => void }) {
  const sala = useMapa((s) => s.planta.sala);
  const mudar = useMapa((s) => s.mudar);
  const atual = sala.estilo ?? 'dourado';
  return (
    <div className="mm-elemento">
      <div className="mm-campo">
        <label>Estilo do desenho</label>
        <div className="mm-estilos">
          {(Object.keys(TEMAS) as Estilo[]).map((k) => {
            const t = TEMAS[k];
            return (
              <button key={k} className={atual === k ? 'on' : ''} onClick={() => mudar((p) => mudarSala(p, { ...p.sala, estilo: k }))} aria-pressed={atual === k} title={t.nome}>
                <svg viewBox="0 0 60 40" aria-hidden="true">
                  <rect width="60" height="40" fill={t.fundo} />
                  <rect x="5" y="5" width="50" height="30" fill={t.chao} stroke={t.tinta} strokeWidth="2.5" />
                  <circle cx="22" cy="20" r="7" fill={t.mesa} stroke={t.tinta} strokeWidth="1.2" />
                  <circle cx="22" cy="11.5" r="1.8" fill={t.ocupada} stroke={t.tinta} strokeWidth=".6" />
                  <rect x="34" y="13" width="15" height="14" fill={t.suave} stroke={t.destaque} strokeWidth="1" />
                </svg>
                <span>{t.nome}</span>
              </button>
            );
          })}
        </div>
      </div>
      <p className="mm-dica" style={{ marginTop: 0 }}>Medidas do salão por dentro das paredes. Peça-as ao espaço do evento (ou meça os passos: um passo ≈ 0,75 m).</p>
      <div className="mm-campo duplo">
        <label>Salão</label>
        <div>
          <MedidaCampo key={`l${sala.largura}`} valor={sala.largura} rotulo="Largura" onChange={(largura) => mudar((p) => mudarSala(p, { ...p.sala, largura: Math.max(300, largura) }))} />
          <MedidaCampo key={`c${sala.comprimento}`} valor={sala.comprimento} rotulo="Comprimento" onChange={(comprimento) => mudar((p) => mudarSala(p, { ...p.sala, comprimento: Math.max(300, comprimento) }))} />
        </div>
      </div>
      <p className="mm-dica">Área: {Math.round((sala.largura * sala.comprimento) / 10000)} m² · cabem cerca de {Math.floor((sala.largura * sala.comprimento) / 10000 / 1.4)} convidados sentados (1,4 m² por pessoa).</p>
      <button className="mm-btn bloco escuro" onClick={onDisposicao}><LuLayoutGrid size={15} /> Disposição automática</button>
      <p className="mm-dica">Propõe a mesa de honra, a pista, o DJ e as mesas dos convidados. Os convidados já sentados ficam nas mesas deles.</p>
    </div>
  );
}

