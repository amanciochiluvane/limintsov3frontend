// Painel lateral com tudo sobre um evento.
import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { LuDownload, LuExternalLink, LuLogIn, LuMapPin, LuTrash2, LuX } from 'react-icons/lu';
import { ConviteEditorAdminCard } from '../../convite/painel/ConviteEditorCard';
import {
  dia, entrarComoCliente, fmtDia, iniciais, linkSeguro, mensagemErro, nomesDe, quando,
  fonteAdmin, useApagarEvento, useFuncionalidade, useGestores, useMarcarVistas, useMudarPacote, useMudarSite, usePacotesAdmin,
  useResumoMensagens, type Evento,
} from '../dados';
import { Confirmar, Interruptor, type PedidoConfirmacao } from '../ui';

type Aba = 'geral' | 'pessoas' | 'programa' | 'presentes' | 'fotos' | 'mensagens';
const ABAS: Aba[] = ['geral', 'pessoas', 'programa', 'presentes', 'fotos', 'mensagens'];
// a caixa de conversas é a do painel do cliente (carrega só quando se abre o separador)
const MensagensRecebidas = lazy(() => import('../../paginas/ConvidadosNew/componentes/MensagensRecebidas'));
/** Pacotes sem presentes. */
const SEM_PRESENTES = ['Crystal', 'Noivado Essencial', 'Aniversário Essencial'];
/** Só nestes eventos se muda o pacote. */
const MUDA_PACOTE = 'Casamento/Lobolo';

const Factos = ({ linhas }: { linhas: [string, ReactNode][] }) => (
  <dl className="adm-factos">{linhas.map(([t, v]) => <div key={t}><dt>{t}</dt><dd>{v || <span className="adm-fraco">Por preencher</span>}</dd></div>)}</dl>
);
const Nada = ({ children }: { children: ReactNode }) => <p className="adm-fraco">{children}</p>;

export function EventoDetalhe({ evento: e, onClose }: { evento: Evento; onClose: () => void }) {
  // ?aba=mensagens abre logo as conversas (vindo das notificações)
  const [params] = useSearchParams();
  const pedida = params.get('aba') as Aba | null;
  const [aba, setAba] = useState<Aba>(pedida && ABAS.includes(pedida) ? pedida : 'geral');
  const porVer = useResumoMensagens().data?.porEvento.find((x) => x.evento_id === e.id)?.por_ver ?? 0;
  const { mutate: marcarVistas } = useMarcarVistas();
  const marcadas = useRef(0);
  useEffect(() => {
    // uma vez por cada lote de mensagens novas (o resumo demora um pouco a voltar a zero)
    if (aba === 'mensagens' && porVer > 0 && marcadas.current !== porVer) { marcadas.current = porVer; marcarVistas(e.id); }
  }, [aba, porVer, e.id, marcarVistas]);
  const [confirmar, setConfirmar] = useState<PedidoConfirmacao | null>(null);
  const navigate = useNavigate();
  const ref = useRef<HTMLElement>(null);
  const fechar = useRef(onClose);
  fechar.current = onClose;

  useEffect(() => {
    const antes = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    // os diálogos nativos tratam do seu próprio Esc
    const onKey = (ev: KeyboardEvent) => { if (ev.key === 'Escape' && !document.querySelector('dialog[open]')) fechar.current(); };
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); antes?.focus?.(); };
  }, []);

  const apagar = useApagarEvento();
  const abas: [Aba, string][] = [
    ['geral', 'Geral'], ['pessoas', 'Pessoas'], ['programa', 'Programa'],
    ...(SEM_PRESENTES.includes(e.pacote_nome) ? [] : [['presentes', 'Presentes'] as [Aba, string]]),
    ['fotos', 'Fotos'],
    ['mensagens', porVer > 0 ? `Mensagens (${porVer})` : 'Mensagens'],
  ];

  const pedirApagar = () => setConfirmar({
    titulo: 'Apagar evento e conta', perigo: true, acao: 'Apagar tudo', escrever: e.user_email,
    texto: <>O evento de <strong>{nomesDe(e)}</strong> e a conta do cliente são apagados, com os convidados e todos os dados. Não há volta.</>,
    confirmar: async () => { await apagar.mutateAsync(e.id); fechar.current(); },
  });
  const pedirEntrar = () => setConfirmar({
    titulo: 'Entrar como cliente', acao: 'Entrar',
    texto: <>Vai ver o painel como <strong>{e.user_email}</strong>. O que mudar fica guardado na conta do cliente. A sessão de admin mantém-se.</>,
    confirmar: async () => {
      try { await entrarComoCliente(e.user_email); window.location.href = '/dashboard'; } catch (x) { toast.error(mensagemErro(x)); throw x; }
    },
  });

  return (
    <>
      <div className="adm-veu" onClick={onClose} />
      <aside className="adm-gaveta" ref={ref} tabIndex={-1} role="dialog" aria-label={`Evento de ${nomesDe(e)}`}>
        <header>
          {e.foto_perfil ? <img className="adm-avatar grande" src={e.foto_perfil} alt="" /> : <span className="adm-avatar grande">{iniciais(nomesDe(e))}</span>}
          <div><h2>{nomesDe(e)}</h2><p>{fmtDia(e.data_evento, { day: 'numeric', month: 'long', year: 'numeric' })} · {quando(e.data_evento)}</p></div>
          <button className="adm-icone" onClick={onClose} aria-label="Fechar detalhes"><LuX size={19} /></button>
        </header>
        <div className="adm-abas" role="tablist" aria-label="Detalhes do evento">
          {abas.map(([id, t]) => <button key={id} role="tab" aria-selected={aba === id} onClick={() => setAba(id)}>{t}</button>)}
        </div>
        <div className="adm-gaveta-corpo" role="tabpanel">
          {aba === 'geral' && <Geral e={e} onEditor={() => navigate(`/admin/convites/${e.id}`)} />}
          {aba === 'pessoas' && <Pessoas e={e} />}
          {aba === 'programa' && <Programa e={e} />}
          {aba === 'presentes' && <Presentes e={e} />}
          {aba === 'fotos' && <Fotos e={e} />}
          {aba === 'mensagens' && (
            <Suspense fallback={<p className="adm-fraco">A carregar as conversas…</p>}>
              <div className="adm-mensagens"><MensagensRecebidas eventoId={e.id} language="pt" fonte={fonteAdmin} compacto /></div>
            </Suspense>
          )}
        </div>
        <footer>
          <button className="adm-btn" onClick={pedirEntrar}><LuLogIn size={15} /> Entrar como cliente</button>
          <button className="adm-btn perigo-leve" onClick={pedirApagar}><LuTrash2 size={15} /> Apagar</button>
        </footer>
      </aside>
      {confirmar && <Confirmar pedido={confirmar} onClose={() => setConfirmar(null)} />}
    </>
  );
}

function Geral({ e, onEditor }: { e: Evento; onEditor: () => void }) {
  const funcionalidade = useFuncionalidade();
  const { data: pacotes = [] } = usePacotesAdmin();
  const mudarPacote = useMudarPacote();
  const mudarSite = useMudarSite();
  const [site, setSite] = useState(e.site_url ?? '');
  useEffect(() => setSite(e.site_url ?? ''), [e.site_url]);
  const mapa = linkSeguro(e.localizacao_google_maps), link = linkSeguro(e.site_url);
  return (
    <>
      <ConviteEditorAdminCard eventoId={e.id} onOpen={onEditor} />

      <section>
        <h3>Funcionalidades</h3>
        <div className="adm-opcao"><span><strong>WhatsApp</strong><small>Envio de convites e lembretes por WhatsApp</small></span><Interruptor rotulo="WhatsApp" ligado={e.whatsapp_enabled} onChange={(v) => funcionalidade.mutate({ id: e.id, feature: 'whatsapp', enabled: v })} /></div>
      </section>

      <section>
        <h3>Configuração</h3>
        <label className="adm-campo">Pacote
          {e.tipo_evento === MUDA_PACOTE ? (
            <select className="adm-input" value={e.pacote_id ?? ''} disabled={mudarPacote.isPending} onChange={(ev) => mudarPacote.mutate({ id: e.id, pacote_id: Number(ev.target.value) })}>
              {!e.pacote_id && <option value="">Sem pacote</option>}
              {pacotes.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
            </select>
          ) : <input className="adm-input" value={e.pacote_nome} readOnly />}
        </label>
        <form className="adm-campo" onSubmit={(ev) => { ev.preventDefault(); mudarSite.mutate({ id: e.id, site_url: site.trim() }); }}>
          <label htmlFor="adm-site">Endereço do convite</label>
          <span className="adm-campo-linha">
            <input id="adm-site" className="adm-input" inputMode="url" placeholder="https://in.limintso.com/…" value={site} onChange={(ev) => setSite(ev.target.value)} />
            {site.trim() !== (e.site_url ?? '')
              ? <button className="adm-btn primario pequeno" disabled={mudarSite.isPending}>Guardar</button>
              : link && <a className="adm-icone borda" href={link} target="_blank" rel="noopener noreferrer" aria-label="Abrir o convite"><LuExternalLink size={16} /></a>}
          </span>
        </form>
      </section>

      <section>
        <h3>Informações</h3>
        <Factos linhas={[
          ['Cliente', e.user_email], ['Tipo', e.tipo_evento],
          ['Local', e.local_evento && <>{e.local_evento} {mapa && <a href={mapa} target="_blank" rel="noopener noreferrer" aria-label="Ver no mapa"><LuMapPin size={14} /></a>}</>],
          ['Organização', e.organizacao], ['Dress code', e.dress_code], ['Música', e.musica_fundo && (linkSeguro(e.musica_fundo) ? <a href={e.musica_fundo} target="_blank" rel="noopener noreferrer">Ouvir</a> : e.musica_fundo)],
          ['Versículo', e.versiculos], ['Características', e.caracteristicas_convite], ['Cores', e.cores?.join(', ')],
        ]} />
      </section>
    </>
  );
}

function Pessoas({ e }: { e: Evento }) {
  const { data: gestores = [] } = useGestores();
  return (
    <>
      <section>
        <h3>Protagonistas</h3>
        {e.protagonistas.length === 0 && <Nada>Nenhum protagonista registado.</Nada>}
        {e.protagonistas.map((p) => {
          const nome = [p.primeiro_nome, p.ultimo_nome].filter(Boolean).join(' ');
          return (
            <article key={p.id} className="adm-ficha">
              <span className="adm-pessoa"><span className="adm-avatar">{iniciais(nome)}</span><span><strong>{nome}</strong><small>{p.tipo}</small></span></span>
              <Factos linhas={[['Contacto', p.contacto], ['Email', p.email], ['Pai', p.nome_pai], ['Mãe', p.nome_mae]]} />
              {p.declaracao && <blockquote>{p.declaracao}</blockquote>}
            </article>
          );
        })}
      </section>
      <section>
        <h3>Gestores</h3>
        {e.gestores.length === 0 ? <Nada>Nenhum gestor neste evento.</Nada> : (
          <ul className="adm-lista">{e.gestores.map((g) => {
            const email = gestores.find((x) => x.id === g.user_id)?.email ?? `Conta ${g.user_id}`;
            return <li key={g.id} className="adm-lista-linha"><span className="adm-avatar">{iniciais(email)}</span><span className="adm-lista-texto"><strong>{email}</strong></span></li>;
          })}</ul>
        )}
      </section>
    </>
  );
}

function Programa({ e }: { e: Evento }) {
  const quandoDe = (p: Evento['programas_evento'][number]) => (dia(p.data_programa)?.getTime() ?? 0) + Number((p.hora_programa ?? '').replace(/\D/g, '').slice(0, 4) || 0);
  const lista = [...new Map(e.programas_evento.map((p) => [p.id, p])).values()].sort((a, b) => quandoDe(a) - quandoDe(b));
  if (!lista.length) return <Nada>O cliente ainda não preencheu o programa.</Nada>;
  return (
    <ol className="adm-tempo">
      {lista.map((p) => <li key={p.id}><time>{p.hora_programa?.slice(0, 5) ?? '—'}</time><div><strong>{p.tipo_programa}</strong><small>{fmtDia(p.data_programa)}{p.local_programa && ` · ${p.local_programa}`}</small></div></li>)}
    </ol>
  );
}

function Presentes({ e }: { e: Evento }) {
  return (
    <>
      <section><h3>Contas bancárias</h3>
        {e.contas_bancarias.length === 0 && <Nada>Nenhuma conta.</Nada>}
        {e.contas_bancarias.map((c) => <article key={c.id} className="adm-ficha"><strong>{c.nome_banco ?? 'Banco por indicar'}</strong><Factos linhas={[['Titular', c.titular], ['NIB', c.nib]]} /></article>)}
      </section>
      <section><h3>Carteiras móveis</h3>
        {e.carteiras_moveis.length === 0 && <Nada>Nenhuma carteira.</Nada>}
        {e.carteiras_moveis.map((c) => <article key={c.id} className="adm-ficha"><Factos linhas={[['Titular', c.titular], ['Contacto', c.contacto]]} /></article>)}
      </section>
      <section><h3>Lista de presentes</h3>
        {e.lista_presentes.length === 0 && <Nada>Lista vazia.</Nada>}
        {e.lista_presentes.map((p) => (
          <article key={p.id} className="adm-ficha">
            <strong>{p.artigo ?? p.loja}</strong>
            {p.loja && <Factos linhas={[...(p.artigo ? [['Loja', p.loja] as [string, ReactNode]] : []), ['Contacto', p.contacto], ['Localização', p.localizacao]]} />}
          </article>
        ))}
      </section>
    </>
  );
}

function Fotos({ e }: { e: Evento }) {
  const [aBaixar, setABaixar] = useState(false);
  const fotos = e.galeria_fotos.filter((u) => typeof u === 'string');
  if (!fotos.length) return <Nada>O cliente ainda não carregou fotos.</Nada>;
  const baixar = async () => {
    setABaixar(true);
    try {
      const { default: JSZip } = await import('jszip');
      const zip = new JSZip();
      await Promise.all(fotos.map(async (u, i) => {
        const r = await fetch(u);
        if (!r.ok) throw new Error(String(r.status));
        zip.file(`foto-${i + 1}.${u.split('?')[0].split('.').pop()}`, await r.blob());
      }));
      const url = URL.createObjectURL(await zip.generateAsync({ type: 'blob' }));
      Object.assign(document.createElement('a'), { href: url, download: `fotos-evento-${e.id}.zip` }).click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch { toast.error('Não foi possível baixar todas as fotos.'); } finally { setABaixar(false); }
  };
  return (
    <>
      <div className="adm-cartao-cab"><h3>{fotos.length} foto{fotos.length === 1 ? '' : 's'}</h3><button className="adm-btn pequeno" onClick={baixar} disabled={aBaixar}><LuDownload size={14} /> {aBaixar ? 'A preparar…' : 'Baixar todas'}</button></div>
      <div className="adm-fotos">{fotos.map((u) => <a key={u} href={u} target="_blank" rel="noopener noreferrer"><img src={u} alt="" loading="lazy" /></a>)}</div>
    </>
  );
}
