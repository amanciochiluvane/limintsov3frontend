// Entrada do painel: o que precisa de atenção hoje.
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { LuArrowRight, LuCalendarClock, LuCalendarHeart, LuCheck, LuLink, LuMessageCircle, LuPalette, LuSend, LuUserCheck } from 'react-icons/lu';
import { diasAte, fmtDia, iniciais, nomesDe, quando, useAprovar, useCatalogo, useEventos, usePendentes, useResumoMensagens } from '../dados';
import { Esqueleto, Falha, Vazio } from '../ui';

const saudacao = () => { const h = new Date().getHours(); return h < 12 ? 'Bom dia' : h < 19 ? 'Boa tarde' : 'Boa noite'; };

export function VisaoGeral() {
  const eventos = useEventos();
  const pendentes = usePendentes();
  const catalogo = useCatalogo();
  const aprovar = useAprovar();
  const mensagens = useResumoMensagens();

  const proximos = useMemo(() => (eventos.data ?? [])
    .map((e) => ({ e, n: diasAte(e.data_evento) }))
    .filter((x): x is { e: typeof x.e; n: number } => x.n !== null && x.n >= 0)
    .sort((a, b) => a.n - b.n), [eventos.data]);
  const pacotes = useMemo(() => {
    const m = new Map<string, number>();
    for (const e of eventos.data ?? []) m.set(e.pacote_nome, (m.get(e.pacote_nome) ?? 0) + 1);
    return [...m].sort((a, b) => b[1] - a[1]);
  }, [eventos.data]);

  const emRevisao = (catalogo.data ?? []).filter((m) => !m.ativo).length;
  const num = (q: { isLoading: boolean; isError: boolean }, v: number) => (q.isLoading ? '…' : q.isError ? '—' : v.toLocaleString('pt-PT'));
  const cartoes = [
    { to: '/admin/eventos', icone: LuCalendarHeart, rotulo: 'Eventos', valor: num(eventos, eventos.data?.length ?? 0), nota: `${(eventos.data ?? []).filter((e) => e.editor_ativo).length} com o editor ativo` },
    { to: '/admin/eventos', icone: LuCalendarClock, rotulo: 'Próximos 30 dias', valor: num(eventos, proximos.filter((p) => p.n <= 30).length), nota: proximos[0] ? `O próximo: ${quando(proximos[0].e.data_evento).toLowerCase()}` : 'Nenhum evento marcado' },
    { to: '/admin/aprovacoes', icone: LuUserCheck, rotulo: 'Por aprovar', valor: num(pendentes, pendentes.data?.length ?? 0), nota: pendentes.data?.length ? 'À espera da equipa' : 'Está tudo em dia' },
    { to: '/admin/catalogo-convites', icone: LuPalette, rotulo: 'Modelos no catálogo', valor: num(catalogo, (catalogo.data?.length ?? 0) - emRevisao), nota: emRevisao ? `${emRevisao} em revisão` : 'Nenhum em revisão' },
  ];

  const lim = mensagens.data?.limite;
  const nomeDoEvento = (id: number) => { const ev = eventos.data?.find((x) => x.id === id); return ev ? nomesDe(ev) : `Evento ${id}`; };
  const renova = lim ? new Date(lim.renova).toLocaleDateString('pt-PT', { day: 'numeric', month: 'long' }) : '';

  return (
    <>
      <section className="adm-heroi">
        <div>
          <span className="adm-etiqueta">{new Date().toLocaleDateString('pt-PT', { weekday: 'long', day: 'numeric', month: 'long' })}</span>
          <h1>{saudacao()}, <em>Limintso</em></h1>
          <p>O que está a acontecer nos eventos e nos convites.</p>
        </div>
        <div className="adm-heroi-acoes">
          <Link className="adm-btn primario" to="/admin/catalogo-convites?importar=1"><LuLink size={16} /> Importar convite</Link>
          <Link className="adm-btn" to="/admin/envio-manual/novo"><LuSend size={16} /> Novo envio</Link>
        </div>
      </section>

      <section className="adm-kpis" aria-label="Resumo">
        {cartoes.map(({ to, icone: I, rotulo, valor, nota }) => (
          <Link key={rotulo} to={to} className="adm-kpi">
            <span className="adm-kpi-icone"><I size={18} /></span>
            <small>{rotulo}</small><strong>{valor}</strong><span>{nota}</span>
          </Link>
        ))}
      </section>

      <div className="adm-colunas">
        <section className="adm-cartao">
          <div className="adm-cartao-cab"><h2>Próximos eventos</h2><Link to="/admin/eventos">Ver todos <LuArrowRight size={14} /></Link></div>
          {eventos.isLoading ? <Esqueleto linhas={4} /> : eventos.isError ? <Falha onRepetir={() => eventos.refetch()} /> : proximos.length === 0 ? <Vazio titulo="Sem eventos marcados" /> : (
            <ul className="adm-lista">
              {proximos.slice(0, 6).map(({ e, n }) => (
                <li key={e.id}>
                  <Link to={`/admin/eventos/${e.id}`}>
                    <span className="adm-data"><b>{fmtDia(e.data_evento, { day: '2-digit' })}</b>{fmtDia(e.data_evento, { month: 'short' }).replace('.', '')}</span>
                    <span className="adm-lista-texto"><strong>{nomesDe(e)}</strong><small>{e.tipo_evento} · {e.pacote_nome}</small></span>
                    <span className={`adm-chip${n <= 30 ? ' ouro' : ''}`}>{quando(e.data_evento)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="adm-pilha">
          <section className="adm-cartao" aria-label="Mensagens dos convidados">
            <div className="adm-cartao-cab"><h2>Mensagens dos convidados</h2></div>
            {mensagens.isLoading ? <Esqueleto linhas={2} /> : mensagens.isError ? <Falha onRepetir={() => mensagens.refetch()} /> : lim && (
              <>
                {/* mensagens livres (texto normal na janela de 24 h): a Meta dá 1.000 por mês; ao chegar lá, o envio para */}
                <div className={`adm-contador${lim.bloqueado ? ' cheio' : lim.usadas >= lim.limite * 0.9 ? ' quase' : ''}`}>
                  <div className="adm-contador-topo">
                    <span><LuMessageCircle size={15} /> Mensagens livres este mês</span>
                    <b>{lim.usadas.toLocaleString('pt-PT')} <small>/ {lim.limite.toLocaleString('pt-PT')}</small></b>
                  </div>
                  <i role="progressbar" aria-valuemin={0} aria-valuemax={lim.limite} aria-valuenow={lim.usadas} aria-label="Mensagens livres usadas este mês">
                    <span style={{ width: `${Math.min(100, (lim.usadas / lim.limite) * 100)}%` }} />
                  </i>
                  <small>{lim.bloqueado ? `Limite atingido: ninguém pode enviar mensagens livres até ${renova}.` : `Restam ${lim.restantes.toLocaleString('pt-PT')} · o contador volta a zero a ${renova}.`}</small>
                </div>
                {mensagens.data!.porEvento.length === 0 ? (
                  <p className="adm-tudo-bem"><LuCheck size={16} /> Nenhuma mensagem nova.</p>
                ) : (
                  <ul className="adm-lista">
                    {mensagens.data!.porEvento.slice(0, 5).map((m) => (
                      <li key={m.evento_id}>
                        <Link to={`/admin/eventos/${m.evento_id}?aba=mensagens`}>
                          <span className="adm-avatar">{iniciais(nomeDoEvento(m.evento_id))}</span>
                          <span className="adm-lista-texto"><strong>{nomeDoEvento(m.evento_id)}</strong><small>Última {new Date(m.ultima_em).toLocaleString('pt-PT', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</small></span>
                          <span className="adm-chip novas">{m.por_ver} {m.por_ver === 1 ? 'nova' : 'novas'}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}
          </section>
          <section className="adm-cartao">
            <div className="adm-cartao-cab"><h2>Por aprovar</h2>{!!pendentes.data?.length && <Link to="/admin/aprovacoes">Ver todas <LuArrowRight size={14} /></Link>}</div>
            {pendentes.isLoading ? <Esqueleto linhas={2} /> : pendentes.isError ? <Falha onRepetir={() => pendentes.refetch()} /> : !pendentes.data?.length ? (
              <p className="adm-tudo-bem"><LuCheck size={16} /> Nenhuma conta à espera.</p>
            ) : (
              <ul className="adm-lista">
                {pendentes.data.slice(0, 4).map((u) => (
                  <li key={u.id} className="adm-lista-linha">
                    <span className="adm-avatar">{iniciais(u.email)}</span>
                    <span className="adm-lista-texto"><strong>{u.email}</strong><small>{u.is_event_manager ? 'Gestor' : u.pacote_nome ?? 'Cliente'}</small></span>
                    <button className="adm-btn pequeno" disabled={aprovar.isPending} onClick={() => aprovar.mutate(u.id)}>Aprovar</button>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section className="adm-cartao">
            <div className="adm-cartao-cab"><h2>Eventos por pacote</h2></div>
            {eventos.isLoading ? <Esqueleto linhas={3} /> : pacotes.length === 0 ? <p className="adm-fraco">Sem dados.</p> : (
              <ul className="adm-barras">
                {pacotes.map(([nome, n]) => (
                  <li key={nome}><span>{nome}</span><b>{n}</b><i style={{ width: `${(n / pacotes[0][1]) * 100}%` }} /></li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
