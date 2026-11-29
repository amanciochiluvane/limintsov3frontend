// Contas por aprovar e gestores de eventos.
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { LuCheck, LuTrash2 } from 'react-icons/lu';
import { fmtDia, iniciais, semAcentos, useApagarUtilizador, useAprovar, useGestores, usePendentes } from '../dados';
import { Cabecalho, Confirmar, Esqueleto, Falha, Paginas, Procura, Vazio, type PedidoConfirmacao } from '../ui';

const POR_PAGINA = 10;
const Conta = ({ email, nota }: { email: string; nota?: string }) => (
  <span className="adm-pessoa"><span className="adm-avatar">{iniciais(email)}</span><span><strong>{email}</strong>{nota && <small>{nota}</small>}</span></span>
);

export function Aprovacoes() {
  const { data = [], isLoading, isError, refetch } = usePendentes();
  const aprovar = useAprovar();
  const apagar = useApagarUtilizador();
  const [confirmar, setConfirmar] = useState<PedidoConfirmacao | null>(null);
  const [pagina, setPagina] = useState(0);
  const pg = Math.min(pagina, Math.max(0, Math.ceil(data.length / POR_PAGINA) - 1));
  return (
    <>
      <Cabecalho titulo="Aprovações" texto="Contas novas à espera de entrar na plataforma" />
      <section className="adm-cartao sem-margem">
        {isLoading ? <Esqueleto /> : isError ? <Falha onRepetir={() => refetch()} /> : data.length === 0 ? <Vazio titulo="Está tudo em dia" texto="Nenhuma conta à espera de aprovação." /> : (
          <div className="adm-tabela-caixa"><table className="adm-tabela">
            <thead><tr><th>Conta</th><th>Tipo</th><th>Pacote</th><th>Criada</th><th><span className="adm-oculto">Ações</span></th></tr></thead>
            <tbody>{data.slice(pg * POR_PAGINA, (pg + 1) * POR_PAGINA).map((u) => (
              <tr key={u.id}>
                <td className="principal"><Conta email={u.email} nota={u.is_event_manager ? 'Gestor' : 'Cliente'} /></td>
                <td data-t="Tipo">{(!u.is_event_manager && u.tipo_evento) || '—'}</td>
                <td data-t="Pacote">{!u.is_event_manager && u.pacote_nome ? <span className="adm-chip">{u.pacote_nome}</span> : '—'}</td>
                <td data-t="Criada">{fmtDia(u.created_at)}</td>
                <td className="acoes">
                  <button className="adm-btn primario pequeno" disabled={aprovar.isPending} onClick={() => aprovar.mutate(u.id)}><LuCheck size={14} /> Aprovar</button>
                  <button className="adm-icone perigo" aria-label={`Apagar ${u.email}`} onClick={() => setConfirmar({
                    titulo: 'Apagar conta', perigo: true, acao: 'Apagar', texto: <>A conta <strong>{u.email}</strong> e os seus dados são apagados. Não há volta.</>, confirmar: () => apagar.mutateAsync(u.id),
                  })}><LuTrash2 size={16} /></button>
                </td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
        <Paginas pagina={pg} total={data.length} porPagina={POR_PAGINA} onChange={setPagina} />
      </section>
      {confirmar && <Confirmar pedido={confirmar} onClose={() => setConfirmar(null)} />}
    </>
  );
}

export function Gestores() {
  const { data = [], isLoading, isError, refetch } = useGestores();
  const apagar = useApagarUtilizador();
  const [q, setQ] = useState('');
  const [pagina, setPagina] = useState(0);
  const [confirmar, setConfirmar] = useState<PedidoConfirmacao | null>(null);
  const lista = useMemo(() => {
    const t = semAcentos(q.trim());
    return data.filter((g) => semAcentos(`${g.id} ${g.email} ${g.eventos.map((e) => e.user_email).join(' ')}`).includes(t)).sort((a, b) => a.email.localeCompare(b.email));
  }, [data, q]);
  const pg = Math.min(pagina, Math.max(0, Math.ceil(lista.length / POR_PAGINA) - 1));
  return (
    <>
      <Cabecalho titulo="Gestores" texto="Quem ajuda os clientes a gerir os eventos" />
      {data.length > 0 && <div className="adm-filtros"><Procura valor={q} onChange={(v) => { setQ(v); setPagina(0); }} placeholder="Email do gestor ou do cliente" /></div>}
      <section className="adm-cartao sem-margem">
        {isLoading ? <Esqueleto /> : isError ? <Falha onRepetir={() => refetch()} /> : lista.length === 0 ? (
          <Vazio titulo={data.length ? 'Nenhum gestor corresponde' : 'Ainda não há gestores'} texto={data.length ? undefined : 'Aparecem aqui quando um cliente os convida e aceitam.'} />
        ) : (
          <div className="adm-tabela-caixa"><table className="adm-tabela">
            <thead><tr><th>Gestor</th><th>Eventos</th><th>Desde</th><th><span className="adm-oculto">Ações</span></th></tr></thead>
            <tbody>{lista.slice(pg * POR_PAGINA, (pg + 1) * POR_PAGINA).map((g) => (
              <tr key={g.id}>
                <td className="principal"><Conta email={g.email} /></td>
                <td data-t="Eventos">{g.eventos.length ? <span className="adm-chips">{g.eventos.map((e) => <Link key={e.evento_id} className="adm-chip" to={`/admin/eventos/${e.evento_id}`}>{e.user_email}</Link>)}</span> : '—'}</td>
                <td data-t="Desde">{fmtDia(g.created_at)}</td>
                <td className="acoes"><button className="adm-icone perigo" aria-label={`Apagar ${g.email}`} onClick={() => setConfirmar({
                  titulo: 'Apagar gestor', perigo: true, acao: 'Apagar', texto: <>A conta <strong>{g.email}</strong> deixa de ter acesso aos eventos. Não há volta.</>, confirmar: () => apagar.mutateAsync(g.id),
                })}><LuTrash2 size={16} /></button></td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
        <Paginas pagina={pg} total={lista.length} porPagina={POR_PAGINA} onChange={setPagina} />
      </section>
      {confirmar && <Confirmar pedido={confirmar} onClose={() => setConfirmar(null)} />}
    </>
  );
}
