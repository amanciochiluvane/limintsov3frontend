// Página do mapa de mesas: barra de cima, painel "Adicionar" à esquerda, tela ao centro e, à
// direita, convidados / elemento selecionado / salão. Em ecrãs estreitos os painéis abrem por baixo.
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import {
  LuArrowLeft, LuBox, LuCloud, LuCloudOff, LuFileDown, LuLayoutGrid, LuLoader, LuMaximize, LuMinus, LuPlus, LuRedo2, LuRuler, LuSquarePlus, LuUndo2, LuUsers, LuX,
} from 'react-icons/lu';
import { useConvidadosMapa, useEvento, useUtilizador } from './dados';
import { erroDe, mesasApi } from './api';
import { cadeirasDe, eMesa } from './catalogo';
import { arrumarPorArrumar, foraDoSalao, temPorArrumar } from './disposicao';
import { adicionar, apagar, duplicar, elementoDeModelo, elementoNovo, useMapa, alterarElementos } from './estado';
import { EditorMesa, type Resultado } from './EditorMesa';
import { desenhoDe, lugaresDoDesenho, type DesenhoMesa } from './mesaDesenhada';
import { useGravacao } from './gravacao';
import type { Convidado, Elemento, TipoElemento } from './modelo';
import { iniciaisDe, lugaresDe, nomeCurto, recusou, temPosicao, type Lugar } from './modelo';
import { PainelAdicionar, PainelConvidados, PainelElemento, PainelSala, type Sentados } from './paineis';
import { DialogoDisposicao } from './DialogoDisposicao';
import { Tela, type Ocupacao, type TelaRef } from './Tela';
import { carregarLetras } from './temas';
import './mesas.css';

// o 3D (three.js) só se carrega quando se abre
const Vista3D = lazy(() => import('./Vista3D'));

function useEstreito() {
  const q = '(max-width: 900px)';
  const [v, setV] = useState(() => window.matchMedia(q).matches);
  useEffect(() => {
    const mq = window.matchMedia(q);
    const on = () => setV(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return v;
}

export default function MapaMesas() {
  const { data: utilizador } = useUtilizador();
  const eventoId: number | null = utilizador?.user?.evento_id ?? null;
  const { data: evento } = useEvento(eventoId);
  const { data: convidadosData, dataUpdatedAt } = useConvidadosMapa(eventoId);
  const convidados = useMemo(() => convidadosData ?? [], [convidadosData]);
  const queryClient = useQueryClient();
  const estreito = useEstreito();
  const tela = useRef<TelaRef>(null);

  const planta = useMapa((s) => s.planta);
  const selecao = useMapa((s) => s.selecao);
  const painel = useMapa((s) => s.painel);
  const gravacao = useMapa((s) => s.gravacao);
  const aSentar = useMapa((s) => s.aSentar);
  const podeDesfazer = useMapa((s) => s.passado.length > 0);
  const podeRefazer = useMapa((s) => s.futuro.length > 0);
  const [carregado, setCarregado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [disposicao, setDisposicao] = useState(false);
  const [aExportar, setAExportar] = useState(false);
  const [em3d, setEm3d] = useState(false);

  // id da mesa no servidor → uid (os convidados guardam o id)
  const [uidDeId, setUidDeId] = useState<Map<number, string>>(new Map());
  // convidados sentados aqui e ainda não vistos na lista do servidor
  const [pendentes, setPendentes] = useState<{ t: number; mudancas: Map<number, string | null> }>({ t: 0, mudancas: new Map() });

  useEffect(carregarLetras, []);

  // ─── carregar ───────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!eventoId) return;
    let vivo = true;
    mesasApi.planta(eventoId).then((r) => {
      if (!vivo) return;
      setUidDeId(new Map(r.elementos.filter((e) => e.id).map((e) => [e.id!, e.uid])));
      const elementos: Elemento[] = r.elementos.map(({ id: _id, ...e }) => ({ ...e, rotation: Math.round(e.rotation) }));
      useMapa.getState().carregar({ sala: r.sala, elementos, modelos: r.modelos ?? [] });
      useMapa.getState().setPainel(estreito ? null : 'convidados');
      setCarregado(true);
      requestAnimationFrame(() => tela.current?.ajustar());
    }).catch((e) => vivo && setErro(erroDe(e)));
    return () => { vivo = false; };
  }, [eventoId]); // eslint-disable-line react-hooks/exhaustive-deps

  const gravarJa = useGravacao(eventoId, (r) => setUidDeId(new Map(r.elementos.filter((e) => e.id).map((e) => [e.id!, e.uid]))));

  // a lista do servidor já traz o que foi sentado aqui: esquece as alterações locais
  useEffect(() => {
    if (pendentes.mudancas.size && dataUpdatedAt > pendentes.t) setPendentes({ t: 0, mudancas: new Map() });
  }, [dataUpdatedAt]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Mesa (uid) de cada convidado, com as alterações ainda a caminho do servidor. */
  const sentados: Sentados = useMemo(() => {
    const m = new Map<number, string | null>();
    for (const c of convidados) m.set(c.id, c.mesa_id ? uidDeId.get(c.mesa_id) ?? null : null);
    for (const [id, uid] of pendentes.mudancas) m.set(id, uid);
    return m;
  }, [convidados, uidDeId, pendentes]);

  const ocupacao = useMemo(() => {
    const m = new Map<string, Ocupacao>();
    for (const c of convidados) {
      const uid = sentados.get(c.id);
      if (!uid || recusou(c)) continue;
      const o = m.get(uid) ?? { pessoas: 0, convites: 0 };
      o.pessoas += lugaresDe(c);
      o.convites += 1;
      m.set(uid, o);
    }
    return m;
  }, [convidados, sentados]);

  /** Quem está em cada cadeira: o convidado e, a seguir, os acompanhantes ("+1"). */
  const lugares = useMemo(() => {
    const porMesa = new Map<string, Convidado[]>();
    for (const c of convidados) {
      const uid = sentados.get(c.id);
      if (!uid || recusou(c)) continue;
      porMesa.set(uid, [...(porMesa.get(uid) ?? []), c]);
    }
    const m = new Map<string, Lugar[]>();
    for (const [uid, lista] of porMesa) {
      const etiquetas: Lugar[] = [];
      for (const c of [...lista].sort((a, b) => a.nome.localeCompare(b.nome, 'pt'))) {
        etiquetas.push({ nome: nomeCurto(c.nome), iniciais: iniciaisDe(c.nome), acompanhante: false });
        for (let i = 1; i < lugaresDe(c); i++) etiquetas.push({ nome: '+1', iniciais: '+1', acompanhante: true });
      }
      m.set(uid, etiquetas);
    }
    return m;
  }, [convidados, sentados]);

  // ─── sentar ─────────────────────────────────────────────────────────────────
  const sentar = useCallback(async (ids: number[], uid: string | null) => {
    if (!eventoId || ids.length === 0) return;
    const antes = new Map(pendentes.mudancas);
    const novo = new Map(pendentes.mudancas);
    ids.forEach((id) => novo.set(id, uid));
    setPendentes({ t: Date.now(), mudancas: novo });
    useMapa.getState().setASentar([]);
    try {
      // uma mesa acabada de criar tem de existir no servidor primeiro
      if (uid) await gravarJa();
      await mesasApi.sentar(eventoId, ids.map((convidadoId) => ({ convidadoId, mesaUid: uid })));
      setPendentes({ t: Date.now(), mudancas: novo });
      void queryClient.invalidateQueries({ queryKey: ['convidados', eventoId] });
      if (uid) {
        const mesa = useMapa.getState().planta.elementos.find((e) => e.uid === uid);
        const pessoas = ids.reduce((t, id) => t + lugaresDe(convidados.find((c) => c.id === id)!), 0);
        const ocupadas = (ocupacao.get(uid)?.pessoas ?? 0) + pessoas;
        if (mesa && ocupadas > mesa.chairs) toast.warn(`${mesa.name} fica com ${ocupadas} pessoas para ${mesa.chairs} lugares.`);
      }
    } catch (e) {
      setPendentes({ t: Date.now(), mudancas: antes });
      toast.error(`Não foi possível sentar: ${erroDe(e)}`);
    }
  }, [eventoId, pendentes, gravarJa, queryClient, convidados, ocupacao]);

  // ─── adicionar ──────────────────────────────────────────────────────────────
  /** Tipo do catálogo, ou "modelo:<id>" (mesa desenhada guardada), ou um desenho acabado de fazer. */
  const adicionarTipo = useCallback((tipo: string, onde?: { x: number; y: number }, desenho?: Resultado) => {
    const st = useMapa.getState();
    const c = onde ?? tela.current?.centroVisivel() ?? { x: st.planta.sala.largura / 2, y: st.planta.sala.comprimento / 2 };
    const modelo = tipo.startsWith('modelo:') ? st.planta.modelos?.find((m) => `modelo:${m.id}` === tipo) : desenho ? { id: '', nome: desenho.nome, w: desenho.w, h: desenho.h, desenho: desenho.desenho } : undefined;
    if (tipo.startsWith('modelo:') && !modelo) return;
    let e = modelo ? elementoDeModelo(st.planta, modelo, c.x, c.y) : elementoNovo(st.planta, tipo as TipoElemento, c.x, c.y);
    // clique (sem sítio escolhido): não fica por cima de outro elemento
    if (!onde) {
      const ocupado = (x: number, y: number) => st.planta.elementos.some((o) => temPosicao(o) && Math.abs(o.x + o.w / 2 - x) < (o.w + e.w) / 2 && Math.abs(o.y + o.h / 2 - y) < (o.h + e.h) / 2);
      for (let i = 0; i < 30 && ocupado(e.x! + e.w / 2, e.y! + e.h / 2); i++) e = { ...e, x: e.x! + 60, y: e.y! + 60 };
    }
    st.mudar((p) => adicionar(p, e));
    st.selecionar([e.uid]);
    if (estreito) st.setPainel(null);
  }, [estreito]);

  // ─── editor de mesas ────────────────────────────────────────────────────────
  const [editor, setEditor] = useState<{ modo: 'novo' | 'modelo' | 'mesa'; inicial?: { nome?: string; w: number; h: number; desenho: DesenhoMesa }; modeloId?: string; uid?: string } | null>(null);
  const redesenhar = (uid: string) => {
    const e = useMapa.getState().planta.elementos.find((x) => x.uid === uid);
    if (!e) return;
    setEditor({ modo: 'mesa', uid, inicial: { w: e.w, h: e.h, desenho: e.desenho ?? desenhoDe(e, cadeirasDe(e)) } });
  };
  const aplicarDesenho = (uid: string, r: Resultado) => {
    useMapa.getState().mudar((p) => alterarElementos(p, [uid], (x) => {
      // a mesa muda de forma sem sair do sítio: mantém o centro
      const cx = (x.x ?? 0) + x.w / 2;
      const cy = (x.y ?? 0) + x.h / 2;
      return { ...x, type: 'MESA_PERSONALIZADA', desenho: r.desenho, w: r.w, h: r.h, chairs: lugaresDoDesenho(r.desenho, r.w, r.h), x: x.x === null ? null : Math.round(cx - r.w / 2), y: x.y === null ? null : Math.round(cy - r.h / 2) };
    }));
  };

  // ─── atalhos ────────────────────────────────────────────────────────────────
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const alvo = e.target as HTMLElement;
      if (alvo.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(alvo.tagName)) return;
      // com o 3D ou um diálogo abertos, as teclas são deles (as setas andam no 3D, não mexem mesas)
      if (document.querySelector('.mm-3d, .mm-fundo')) return;
      const st = useMapa.getState();
      const mod = e.ctrlKey || e.metaKey;
      const k = e.key.toLowerCase();
      if (mod && k === 'z') { e.preventDefault(); if (e.shiftKey) st.refazer(); else st.desfazer(); return; }
      if (mod && k === 'y') { e.preventDefault(); st.refazer(); return; }
      if (k === 'escape') { if (st.aSentar.length) st.setASentar([]); else st.selecionar([]); return; }
      if (mod && k === 'a') { e.preventDefault(); st.selecionar(st.planta.elementos.filter(temPosicao).map((x) => x.uid)); return; }
      if (!st.selecao.length) return;
      if (k === 'delete' || k === 'backspace') { e.preventDefault(); st.mudar((p) => apagar(p, st.selecao)); st.selecionar([]); return; }
      if (mod && k === 'd') { e.preventDefault(); const r = duplicar(st.planta, st.selecao); st.mudar(() => r.planta); st.selecionar(r.novos); return; }
      if (k === 'r') { e.preventDefault(); st.mudar((p) => alterarElementos(p, st.selecao, (x) => ({ ...x, rotation: (x.rotation + (e.shiftKey ? 270 : 90)) % 360 }))); return; }
      if (k.startsWith('arrow')) {
        e.preventDefault();
        const passo = e.shiftKey ? 50 : 5;
        const dx = k === 'arrowleft' ? -passo : k === 'arrowright' ? passo : 0;
        const dy = k === 'arrowup' ? -passo : k === 'arrowdown' ? passo : 0;
        st.mudar((p) => alterarElementos(p, st.selecao, (x) => (temPosicao(x) ? { ...x, x: x.x + dx, y: x.y + dy } : x)), 'setas');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const exportar = async () => {
    setAExportar(true);
    try {
      await gravarJa().catch(() => {});
      const { gerarPdf } = await import('./pdf');
      await gerarPdf({ planta: useMapa.getState().planta, convidados, sentados, lugares, evento });
    } catch (e) {
      toast.error(`Não foi possível criar o PDF: ${erroDe(e)}`);
    } finally {
      setAExportar(false);
    }
  };

  if (!eventoId && utilizador) return <div className="mm-vazio">Este utilizador não tem um evento.</div>;
  if (erro) return <div className="mm-vazio">Não foi possível abrir o mapa: {erro}</div>;

  const porArrumar = planta.elementos.filter((e) => !temPosicao(e)).length;
  const fora = foraDoSalao(planta.sala, planta.elementos).length;
  const pessoasASentar = aSentar.reduce((t, id) => t + lugaresDe(convidados.find((c) => c.id === id) ?? ({ validade: 1 } as Convidado)), 0);
  const painelDireito = painel === 'adicionar' ? null : painel;
  const abrir = (p: typeof painel) => useMapa.getState().setPainel(painel === p && estreito ? null : p);

  const abrirEditorNovo = () => setEditor({ modo: 'novo' });
  const editarModelo = (id: string) => {
    const m = planta.modelos?.find((x) => x.id === id);
    if (m) setEditor({ modo: 'modelo', modeloId: id, inicial: { nome: m.nome, w: m.w, h: m.h, desenho: m.desenho } });
  };

  const conteudoPainel = (p: typeof painel) => {
    if (p === 'adicionar') return <PainelAdicionar onAdicionar={adicionarTipo} onDesenhar={abrirEditorNovo} onEditarModelo={editarModelo} />;
    if (p === 'convidados') return <PainelConvidados convidados={convidados} sentados={sentados} ocupacao={ocupacao} onSentar={sentar} onEscolherMesa={() => estreito && useMapa.getState().setPainel(null)} />;
    if (p === 'elemento') return <PainelElemento convidados={convidados} sentados={sentados} ocupacao={ocupacao} onSentar={sentar} onRedesenhar={redesenhar} />;
    if (p === 'sala') return <PainelSala onDisposicao={() => setDisposicao(true)} />;
    return null;
  };

  return (
    <div className="mm-app">
      <header className="mm-topo">
        <Link to="/dashboard" className="mm-btn icone" title="Voltar ao painel" aria-label="Voltar ao painel"><LuArrowLeft size={18} /></Link>
        <div className="mm-titulo">
          <strong>Mapa de mesas</strong>
          <EstadoGravacao g={gravacao} />
        </div>
        <div className="mm-grupo">
          <button className="mm-btn icone" disabled={!podeDesfazer} onClick={() => useMapa.getState().desfazer()} title="Desfazer (Ctrl+Z)" aria-label="Desfazer"><LuUndo2 size={17} /></button>
          <button className="mm-btn icone" disabled={!podeRefazer} onClick={() => useMapa.getState().refazer()} title="Refazer (Ctrl+Y)" aria-label="Refazer"><LuRedo2 size={17} /></button>
        </div>
        {!estreito && (
          <div className="mm-grupo">
            <button className="mm-btn icone" onClick={() => tela.current?.zoom(1 / 1.25)} title="Afastar" aria-label="Afastar"><LuMinus size={16} /></button>
            <button className="mm-btn icone" onClick={() => tela.current?.ajustar()} title="Ver o salão inteiro" aria-label="Ver o salão inteiro"><LuMaximize size={16} /></button>
            <button className="mm-btn icone" onClick={() => tela.current?.zoom(1.25)} title="Aproximar" aria-label="Aproximar"><LuPlus size={16} /></button>
          </div>
        )}
        <span className="mm-espaco" />
        {!estreito && <button className="mm-btn" onClick={() => setDisposicao(true)}><LuLayoutGrid size={16} /> Disposição automática</button>}
        <button className="mm-btn" onClick={() => setEm3d(true)} disabled={!carregado} title="Ver o salão montado, em 3D"><LuBox size={16} /> 3D</button>
        <button className="mm-btn escuro" onClick={exportar} disabled={aExportar || !carregado}>
          {aExportar ? <LuLoader size={16} className="mm-roda" /> : <LuFileDown size={16} />}{estreito ? 'PDF' : 'Exportar PDF'}
        </button>
      </header>

      {!estreito && (
        <aside className="mm-esquerda">
          <PainelAdicionar onAdicionar={adicionarTipo} onDesenhar={abrirEditorNovo} onEditarModelo={editarModelo} />
        </aside>
      )}

      <main className="mm-centro">
        {carregado
          ? <Tela ref={tela} ocupacao={ocupacao} lugares={lugares} onSentarEm={(uid) => sentar(useMapa.getState().aSentar, uid)} onLargarConvidados={(uid, ids) => sentar(ids, uid)} onLargarNovo={(t, x, y) => adicionarTipo(t as TipoElemento, { x, y })} />
          : <div className="mm-vazio"><LuLoader className="mm-roda" /> A abrir o mapa…</div>}

        <div className="mm-avisos">
          {aSentar.length > 0 && (
            <div className="mm-aviso escolher">
              <LuUsers size={16} />
              <span>Toque na mesa onde sentar <b>{pessoasASentar} {pessoasASentar === 1 ? 'pessoa' : 'pessoas'}</b></span>
              <button className="mm-btn pequeno" onClick={() => useMapa.getState().setASentar([])}><LuX size={14} /> Cancelar</button>
            </div>
          )}
          {porArrumar > 0 && aSentar.length === 0 && (
            <div className="mm-aviso">
              <span><b>{porArrumar}</b> {porArrumar === 1 ? 'mesa ainda não está' : 'mesas ainda não estão'} no salão (vieram da lista de convidados).</span>
              <button className="mm-btn pequeno escuro" onClick={() => { useMapa.getState().mudar((p) => ({ ...p, elementos: arrumarPorArrumar(p.sala, p.elementos) })); requestAnimationFrame(() => tela.current?.ajustar()); }}>Arrumar</button>
            </div>
          )}
          {fora > 0 && porArrumar === 0 && aSentar.length === 0 && (
            <div className="mm-aviso">
              <span><b>{fora}</b> {fora === 1 ? 'elemento está' : 'elementos estão'} fora do salão. Arraste para dentro, aumente o salão ou use a disposição automática.</span>
              <button className="mm-btn pequeno" onClick={() => useMapa.getState().setPainel('sala')}>Salão</button>
              <button className="mm-btn pequeno escuro" onClick={() => setDisposicao(true)}>Disposição</button>
            </div>
          )}
          {carregado && planta.elementos.filter(eMesa).length === 0 && !temPorArrumar(planta.elementos) && (
            <div className="mm-aviso">
              <span>O salão está vazio. Comece pela disposição automática ou adicione mesas.</span>
              <button className="mm-btn pequeno escuro" onClick={() => setDisposicao(true)}>Disposição automática</button>
            </div>
          )}
        </div>

        {estreito && (
          <div className="mm-zoom-flutuante">
            <button className="mm-btn icone" onClick={() => tela.current?.zoom(1.25)} aria-label="Aproximar"><LuPlus size={18} /></button>
            <button className="mm-btn icone" onClick={() => tela.current?.ajustar()} aria-label="Ver o salão inteiro"><LuMaximize size={16} /></button>
            <button className="mm-btn icone" onClick={() => tela.current?.zoom(1 / 1.25)} aria-label="Afastar"><LuMinus size={18} /></button>
          </div>
        )}
      </main>

      {!estreito && (
        <aside className="mm-direita">
          <nav className="mm-separadores">
            <button className={painelDireito === 'convidados' || !painelDireito ? 'on' : ''} onClick={() => useMapa.getState().setPainel('convidados')}>Convidados</button>
            <button className={painelDireito === 'elemento' ? 'on' : ''} disabled={!selecao.length} onClick={() => useMapa.getState().setPainel('elemento')}>{selecao.length > 1 ? `${selecao.length} selecionados` : 'Selecionado'}</button>
            <button className={painelDireito === 'sala' ? 'on' : ''} onClick={() => useMapa.getState().setPainel('sala')}>Salão</button>
          </nav>
          <div className="mm-painel-corpo">{conteudoPainel(painelDireito ?? 'convidados')}</div>
        </aside>
      )}

      {estreito && painel && (
        <div className="mm-gaveta" role="dialog" aria-label="Painel">
          <div className="mm-gaveta-topo">
            <span>{{ adicionar: 'Adicionar', convidados: 'Convidados', elemento: selecao.length > 1 ? `${selecao.length} selecionados` : 'Selecionado', sala: 'Salão' }[painel]}</span>
            <button className="mm-btn icone" onClick={() => useMapa.getState().setPainel(null)} aria-label="Fechar"><LuX size={18} /></button>
          </div>
          <div className="mm-painel-corpo">{conteudoPainel(painel)}</div>
        </div>
      )}

      {estreito && (
        <nav className="mm-barra-baixo">
          <button className={painel === 'adicionar' ? 'on' : ''} onClick={() => abrir('adicionar')}><LuSquarePlus size={20} />Adicionar</button>
          <button className={painel === 'convidados' ? 'on' : ''} onClick={() => abrir('convidados')}><LuUsers size={20} />Convidados</button>
          <button className={painel === 'elemento' ? 'on' : ''} disabled={!selecao.length} onClick={() => abrir('elemento')}><LuRuler size={20} />Editar</button>
          <button className={painel === 'sala' ? 'on' : ''} onClick={() => abrir('sala')}><LuLayoutGrid size={20} />Salão</button>
        </nav>
      )}

      {editor && (
        <EditorMesa
          modo={editor.modo}
          inicial={editor.inicial}
          modeloId={editor.modeloId}
          onFechar={() => setEditor(null)}
          onPorNoSalao={(r) => adicionarTipo('', undefined, r)}
          onAplicar={(r) => editor.uid && aplicarDesenho(editor.uid, r)}
        />
      )}

      {em3d && (
        <Suspense fallback={<div className="mm-3d"><div className="mm-vazio"><LuLoader className="mm-roda" /> A montar o salão em 3D…</div></div>}>
          <Vista3D planta={planta} ocupacao={ocupacao} lugares={lugares} onFechar={() => setEm3d(false)} />
        </Suspense>
      )}

      {disposicao && (
        <DialogoDisposicao
          convidados={convidados}
          onFechar={() => setDisposicao(false)}
          onAplicar={() => { setDisposicao(false); requestAnimationFrame(() => tela.current?.ajustar()); }}
        />
      )}
    </div>
  );
}

function EstadoGravacao({ g }: { g: ReturnType<typeof useMapa.getState>['gravacao'] }) {
  if (g === 'erro') return <span className="mm-estado erro"><LuCloudOff size={13} /> Sem gravar — a tentar de novo</span>;
  if (g === 'gravado') return <span className="mm-estado"><LuCloud size={13} /> Gravado</span>;
  return <span className="mm-estado"><LuLoader size={13} className="mm-roda" /> A gravar…</span>;
}
