// Eventos dos clientes: lista e, ao lado, os detalhes do evento aberto (/admin/eventos/:id).
import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { LuArrowDown, LuArrowUp, LuChevronRight, LuRotateCw } from 'react-icons/lu';
import { diasAte, fmtDia, iniciais, nomesDe, quando, semAcentos, useEventos, useFuncionalidade, useResumoMensagens, type Evento } from '../dados';
import { Cabecalho, Esqueleto, Falha, Interruptor, Paginas, Procura, Segmentos, Vazio } from '../ui';
import { EventoDetalhe } from './EventoDetalhe';

type Quando = 'todos' | 'proximos' | 'passados';
type Ordem = 'id' | 'nome' | 'tipo' | 'data';
const POR_PAGINA = 10;
const CHAVE: Record<Ordem, (e: Evento) => string | number> = {
  id: (e) => e.id, nome: (e) => semAcentos(nomesDe(e)), tipo: (e) => semAcentos(e.tipo_evento ?? ''), data: (e) => diasAte(e.data_evento) ?? Number.MAX_SAFE_INTEGER,
};

export function Eventos() {
  const { eventoId } = useParams();
  const navigate = useNavigate();
  const { data = [], isLoading, isError, isFetching, refetch } = useEventos();
  const funcionalidade = useFuncionalidade();
  const resumo = useResumoMensagens().data;
  const porVer = useMemo(() => new Map((resumo?.porEvento ?? []).map((x) => [x.evento_id, x.por_ver])), [resumo]);
  const [q, setQ] = useState('');
  const [periodo, setPeriodo] = useState<Quando>('todos');
  const [tipo, setTipo] = useState('');
  const [ordem, setOrdem] = useState<{ por: Ordem; desc: boolean }>({ por: 'data', desc: false });
  const [pagina, setPagina] = useState(0);

  const tipos = useMemo(() => [...new Set(data.map((e) => e.tipo_evento).filter((t): t is string => !!t))].sort(), [data]);
  const lista = useMemo(() => {
    const termos = semAcentos(q.trim()).split(/\s+/).filter(Boolean);
    const chave = CHAVE[ordem.por];
    return data.filter((e) => {
      const n = diasAte(e.data_evento);
      if (tipo && e.tipo_evento !== tipo) return false;
      if (periodo === 'proximos' && (n === null || n < 0)) return false;
      if (periodo === 'passados' && (n === null || n >= 0)) return false;
      const texto = semAcentos(`${e.id} ${e.tipo_evento} ${e.user_email} ${e.pacote_nome} ${e.protagonistas.map((p) => `${p.primeiro_nome} ${p.ultimo_nome}`).join(' ')}`);
      return termos.every((t) => texto.includes(t));
    }).sort((a, b) => {
      const x = chave(a), y = chave(b);
      return (x < y ? -1 : x > y ? 1 : a.id - b.id) * (ordem.desc ? -1 : 1);
    });
  }, [data, q, periodo, tipo, ordem]);
  const pg = Math.min(pagina, Math.max(0, Math.ceil(lista.length / POR_PAGINA) - 1));
  const mudar = <T,>(fn: (v: T) => void) => (v: T) => { fn(v); setPagina(0); };
  const aberto = eventoId ? data.find((e) => e.id === Number(eventoId)) : undefined;
  const abrir = (id: number) => navigate(`/admin/eventos/${id}`);

  const coluna = (por: Ordem, texto: string) => {
    const ativa = ordem.por === por;
    return (
      <th aria-sort={ativa ? (ordem.desc ? 'descending' : 'ascending') : 'none'}>
        <button type="button" onClick={() => setOrdem({ por, desc: ativa ? !ordem.desc : false })}>{texto}{ativa && (ordem.desc ? <LuArrowDown size={13} /> : <LuArrowUp size={13} />)}</button>
      </th>
    );
  };

  return (
    <>
      <Cabecalho titulo="Eventos" texto={isLoading ? 'A carregar…' : `${data.length} evento${data.length === 1 ? '' : 's'} de clientes aprovados`}>
        <button className="adm-btn" onClick={() => refetch()} disabled={isFetching}><LuRotateCw size={15} className={isFetching ? 'adm-roda' : ''} /> Atualizar</button>
      </Cabecalho>

      <div className="adm-filtros">
        <Procura valor={q} onChange={mudar(setQ)} placeholder="Nome, email ou número" />
        <Segmentos rotulo="Período" valor={periodo} onChange={mudar(setPeriodo)} opcoes={[['todos', 'Todos'], ['proximos', 'Próximos'], ['passados', 'Passados']]} />
        <select className="adm-select" aria-label="Tipo de evento" value={tipo} onChange={(e) => mudar(setTipo)(e.target.value)}>
          <option value="">Todos os tipos</option>
          {tipos.map((t) => <option key={t}>{t}</option>)}
        </select>
      </div>

      <section className="adm-cartao sem-margem">
        {isLoading ? <Esqueleto /> : isError ? <Falha onRepetir={() => refetch()} /> : lista.length === 0 ? (
          <Vazio titulo={data.length ? 'Nenhum evento corresponde' : 'Ainda não há eventos'} texto={data.length ? 'Ajuste a procura ou os filtros.' : undefined} />
        ) : (
          <div className="adm-tabela-caixa">
            <table className="adm-tabela">
              <thead><tr>{coluna('nome', 'Evento')}{coluna('tipo', 'Tipo')}<th>Pacote</th>{coluna('data', 'Data')}<th>WhatsApp</th>{coluna('id', 'N.º')}<th><span className="adm-oculto">Detalhes</span></th></tr></thead>
              <tbody>
                {lista.slice(pg * POR_PAGINA, (pg + 1) * POR_PAGINA).map((e) => (
                  <tr key={e.id} data-evento={e.id} className={aberto?.id === e.id ? 'aberta' : ''} onClick={() => abrir(e.id)}>
                    <td className="principal">
                      <span className="adm-pessoa">
                        {e.foto_perfil ? <img className="adm-avatar" src={e.foto_perfil} alt="" loading="lazy" /> : <span className="adm-avatar">{iniciais(nomesDe(e))}</span>}
                        <span><strong>{nomesDe(e)}</strong><small>{e.user_email}</small></span>
                        {!!porVer.get(e.id) && (
                          <button type="button" className="adm-chip novas" title="Ver as mensagens dos convidados"
                            onClick={(ev) => { ev.stopPropagation(); navigate(`/admin/eventos/${e.id}?aba=mensagens`); }}>
                            {porVer.get(e.id)} {porVer.get(e.id) === 1 ? 'mensagem nova' : 'mensagens novas'}
                          </button>
                        )}
                      </span>
                    </td>
                    <td data-t="Tipo">{e.tipo_evento ?? '—'}</td>
                    <td data-t="Pacote"><span className="adm-chip">{e.pacote_nome}</span></td>
                    <td data-t="Data"><span className="adm-dupla"><b>{fmtDia(e.data_evento)}</b><small>{quando(e.data_evento)}</small></span></td>
                    <td data-t="WhatsApp"><Interruptor ligado={e.whatsapp_enabled} rotulo={`WhatsApp de ${nomesDe(e)}`} onChange={(v) => funcionalidade.mutate({ id: e.id, feature: 'whatsapp', enabled: v })} /></td>
                    <td data-t="N.º" className="numero">{e.id}</td>
                    <td className="seta"><button className="adm-icone" aria-label={`Ver detalhes de ${nomesDe(e)}`} onClick={(ev) => { ev.stopPropagation(); abrir(e.id); }}><LuChevronRight size={18} /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Paginas pagina={pg} total={lista.length} porPagina={POR_PAGINA} onChange={setPagina} />
      </section>

      {aberto && <EventoDetalhe key={aberto.id} evento={aberto} onClose={() => navigate('/admin/eventos')} />}
    </>
  );
}
