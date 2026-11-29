// Blocos com os dados que o cliente preenche no painel: o programa do evento e os presentes
// (contas bancárias, carteiras móveis e lista de presentes). O convite atualiza-se sozinho
// quando o cliente muda esses dados no painel.
import { useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import type { NodeOf } from '../documento/schema';
import type { InviteContext, ProgramaItem } from '../documento/variables';
import { color } from './css';
import type { RenderMode } from './InviteRenderer';
import { sanitizeSvg } from './svg';

const TEXTOS = {
  pt: {
    semPrograma: 'Programa do evento: os momentos aparecem aqui quando forem preenchidos no painel (Evento › Programa).',
    semPresentes: 'Presentes: as contas, carteiras e a lista aparecem aqui quando forem preenchidas no painel.',
    semDeclaracoes: 'Declarações: aparecem aqui as que os protagonistas escreverem no painel (Protagonistas › Declaração).',
    verMapa: 'Ver no mapa', copiar: 'Copiar', copiado: 'Copiado',
    transferencia: 'Transferência bancária', carteira: 'Carteira móvel', lista: 'Lista de presentes',
    banco: 'Banco', titular: 'Titular', nib: 'NIB', conta: 'Conta', numero: 'Número', loja: 'Loja', contacto: 'Contacto', onde: 'Onde',
  },
  en: {
    semPrograma: 'Event schedule: moments appear here once they are filled in on the dashboard.',
    semPresentes: 'Gifts: bank accounts, mobile wallets and the gift list appear here once filled in on the dashboard.',
    semDeclaracoes: 'Statements: the ones written on the dashboard (Hosts › Statement) appear here.',
    verMapa: 'View on map', copiar: 'Copy', copiado: 'Copied',
    transferencia: 'Bank transfer', carteira: 'Mobile wallet', lista: 'Gift list',
    banco: 'Bank', titular: 'Account holder', nib: 'NIB', conta: 'Account', numero: 'Number', loja: 'Store', contacto: 'Contact', onde: 'Where',
  },
};

const textos = (ctx: InviteContext) => TEXTOS[ctx.locale === 'en' ? 'en' : 'pt'];
const destaque = (accent?: string): CSSProperties => ({ ['--inv-dados-acc' as string]: accent ? color(accent) : 'var(--inv-c-primary)' });

/**
 * Sem dados: no editor diz onde se preenchem; no convite, a secção pode desaparecer. Se a secção
 * tem mais conteúdo, fica um marcador (data-vazio) para o CSS do modelo esconder só o que é do bloco.
 */
function Vazio({ mode, texto, esconderSeccao, id }: { mode: RenderMode; texto: string; esconderSeccao: boolean; id?: string }) {
  if (mode === 'edit') return <div className="inv-dados-aviso">{texto}</div>;
  if (esconderSeccao) return <span className="inv-dados-vazio" hidden />;
  return id ? <span data-vazio={id} hidden /> : null;
}

function dataCurta(iso: string, locale: 'pt' | 'en') {
  const d = new Date(`${iso}T12:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(locale === 'en' ? 'en-GB' : 'pt-PT', { weekday: 'short', day: 'numeric', month: 'short' });
}

export function Programa({ node, ctx, mode }: { node: NodeOf<'program'>; ctx: InviteContext; mode: RenderMode }) {
  const t = textos(ctx);
  const itens = ctx.evento?.programa ?? [];
  const { variant, showLocal, showMap, accentColor, hideSectionWhenEmpty, timeFormat } = node.props;
  if (itens.length === 0) return <Vazio mode={mode} texto={t.semPrograma} esconderSeccao={hideSectionWhenEmpty} />;
  // em vários dias (ex.: lobolo e casamento), cada momento mostra a data
  const variosDias = new Set(itens.map((i) => i.data).filter(Boolean)).size > 1;
  const locale = ctx.locale ?? 'pt';
  const hora = (h: string | null) => (h && timeFormat === 'h' ? h.slice(0, 5).replace(':', 'H') : h?.slice(0, 5));
  if (variant === 'stacked') return <ProgramaEmpilhado node={node} itens={itens} hora={hora} variosDias={variosDias} locale={locale} mode={mode} dataEvento={ctx.evento?.data} />;
  return (
    <div className={`inv-programa inv-programa-${variant}`} style={destaque(accentColor)}>
      {itens.map((i, k) => (
        <div className="inv-programa-item" key={k}>
          <div className="inv-programa-hora">
            {hora(i.hora) ?? '—'}
            {variosDias && i.data && <small>{dataCurta(i.data, locale)}</small>}
          </div>
          <span className="inv-programa-linha" aria-hidden />
          <div className="inv-programa-texto">
            <strong>{i.momento}</strong>
            {showLocal && i.local && <span>{i.local}</span>}
            {showMap && i.coordenadas && (
              <a
                className="inv-programa-mapa"
                href={`https://www.google.com/maps/search/?api=1&query=${i.coordenadas[0]},${i.coordenadas[1]}`}
                target="_blank"
                rel="noreferrer"
                onClick={(e) => { if (mode === 'edit') e.preventDefault(); }}
              >
                {t.verMapa} →
              </a>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

const mapaUrl = (c: [number, number]) => `https://www.google.com/maps/search/?api=1&query=${c[0]},${c[1]}`;

type ParteProgama = NonNullable<NodeOf<'program'>['props']['order']>[number];
const ORDEM_PADRAO: ParteProgama[] = ['momento', 'hora', 'traco', 'local', 'mapa', 'separador'];

/** Data por extenso, em duas linhas: "Sábado" e "18 de Outubro de 2025". */
function dataLonga(iso: string, locale: 'pt' | 'en') {
  const d = new Date(`${iso.slice(0, 10)}T12:00:00`);
  if (Number.isNaN(d.getTime())) return [iso];
  const loc = locale === 'en' ? 'en-GB' : 'pt-PT';
  const maiuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  const mes = maiuscula(d.toLocaleDateString(loc, { month: 'long' }));
  return [maiuscula(d.toLocaleDateString(loc, { weekday: 'long' })), locale === 'en' ? `${d.getDate()} ${mes} ${d.getFullYear()}` : `${d.getDate()} de ${mes} de ${d.getFullYear()}`];
}

/** Ícone do tipo de momento (ex.: igreja na cerimónia religiosa, taças no copo d'água). */
function iconeDoMomento(icons: NonNullable<NodeOf<'program'>['props']['icons']> | undefined, momento: string) {
  const nome = momento.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  return icons?.find((i) => !i.match || i.match.split('|').some((m) => nome.includes(m)))?.svg;
}

/** Momentos centrados, uns por baixo dos outros; cada modelo escolhe o que mostram e por que ordem. */
function ProgramaEmpilhado({ node, itens, hora, variosDias, locale, mode, dataEvento }: {
  node: NodeOf<'program'>; itens: ProgramaItem[]; hora: (h: string | null) => string | undefined; variosDias: boolean; locale: 'pt' | 'en'; mode: RenderMode; dataEvento?: string | null;
}) {
  const { showLocal, showMap, accentColor, separatorIcon, mapLabel, order, icons, headerIcon } = node.props;
  const partes = order ?? ORDEM_PADRAO;
  const divisor = (svg: string | undefined, cls: string, k: string) => (
    <div className={`inv-programa-sep ${cls}`} key={k}>{svg ? <span dangerouslySetInnerHTML={{ __html: sanitizeSvg(svg) }} /> : <i />}</div>
  );
  return (
    <div className="inv-programa inv-programa-stacked" style={destaque(accentColor)}>
      {itens.map((i, k) => {
        const icone = iconeDoMomento(icons, i.momento);
        return (
          <div className="inv-programa-item" key={k}>
            {partes.map((p, n) => {
              const key = `${p}${n}`;
              switch (p) {
                case 'icone': return icone ? <span className="inv-programa-icone" key={key} aria-hidden dangerouslySetInnerHTML={{ __html: sanitizeSvg(icone) }} /> : null;
                case 'cabecalho': return divisor(headerIcon ?? icone, 'inv-programa-cabecalho', key);
                case 'data': {
                  const iso = i.data ?? dataEvento;
                  return iso ? <div className="inv-programa-dia" key={key}>{dataLonga(iso, locale).map((l) => <div key={l}>{l}</div>)}</div> : null;
                }
                case 'momento': return <div className="inv-programa-momento" key={key}>{i.momento}</div>;
                case 'hora': return i.hora ? (
                  <div className="inv-programa-hora" key={key}>
                    {hora(i.hora)}
                    {variosDias && i.data && !partes.includes('data') && <small>{dataCurta(i.data, locale)}</small>}
                  </div>
                ) : null;
                case 'traco': return <span className="inv-programa-traco" key={key} aria-hidden />;
                case 'local': return showLocal && i.local ? <div className="inv-programa-local" key={key}>{i.local}</div> : null;
                case 'mapa': return showMap && i.coordenadas ? (
                  <a className="inv-programa-mapa-btn" key={key} href={mapaUrl(i.coordenadas)} target="_blank" rel="noreferrer" onClick={(e) => { if (mode === 'edit') e.preventDefault(); }}>
                    <span className="inv-button-icon" aria-hidden dangerouslySetInnerHTML={{ __html: PINO }} />
                    {mapLabel || 'Mapa'}
                  </a>
                ) : null;
                case 'separador': return divisor(separatorIcon, '', key);
              }
            })}
          </div>
        );
      })}
    </div>
  );
}

const PINO = '<svg viewBox="0 0 288 512" xmlns="http://www.w3.org/2000/svg"><path d="M112 316.94v156.69l22.02 33.02c4.75 7.12 15.22 7.12 19.97 0L176 473.63V316.94c-10.39 1.92-21.06 3.06-32 3.06s-21.61-1.14-32-3.06zM144 0C64.47 0 0 64.47 0 144s64.47 144 144 144 144-64.47 144-144S223.53 0 144 0zm0 76c-37.5 0-68 30.5-68 68 0 6.62-5.38 12-12 12s-12-5.38-12-12c0-50.73 41.28-92 92-92 6.62 0 12 5.38 12 12s-5.38 12-12 12z"/></svg>';

/** Valor que o convidado pode copiar (NIB, número da carteira). */
function Copiavel({ rotulo, valor, mode, ctx }: { rotulo: string; valor: string; mode: RenderMode; ctx: InviteContext }) {
  const t = textos(ctx);
  const [copiado, setCopiado] = useState(false);
  const copiar = () => {
    if (mode === 'edit') return;
    navigator.clipboard?.writeText(valor.replace(/\s+/g, '')).then(() => {
      setCopiado(true);
      setTimeout(() => setCopiado(false), 1800);
    }).catch(() => {});
  };
  return (
    <div className="inv-presentes-linha">
      <span className="inv-presentes-rotulo">{rotulo}</span>
      <span className="inv-presentes-valor">
        {valor}
        <button type="button" className="inv-presentes-copiar" onClick={copiar} aria-label={`${t.copiar} ${rotulo}`}>
          {copiado ? t.copiado : t.copiar}
        </button>
      </span>
    </div>
  );
}

const Linha = ({ rotulo, valor }: { rotulo: string; valor: string | null }) =>
  valor ? (
    <div className="inv-presentes-linha">
      <span className="inv-presentes-rotulo">{rotulo}</span>
      <span className="inv-presentes-valor">{valor}</span>
    </div>
  ) : null;

const logoDe = (logos: NodeOf<'gifts'>['props']['logos'], nome: string | null) => {
  const n = (nome ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]/g, '');
  return n ? logos?.find((l) => n.includes(l.match))?.src : undefined;
};

function Cartoes({ node, ctx, mode }: { node: NodeOf<'gifts'>; ctx: InviteContext; mode: RenderMode }) {
  const t = textos(ctx);
  const { show, accentColor, layout, logos } = node.props;
  const contas = show.contas ? ctx.evento?.contas ?? [] : [];
  const carteiras = show.carteiras ? ctx.evento?.carteiras ?? [] : [];
  const presentes = show.presentes ? ctx.evento?.presentes ?? [] : [];
  const logo = (nome: string | null) => {
    const src = logoDe(logos, nome);
    return src ? <img className="inv-presentes-logo" src={src} alt="" /> : null;
  };
  return (
    <div className={`inv-presentes${layout === 'classic' ? ' inv-presentes-classic' : ''}`} style={destaque(accentColor)}>
      {contas.map((c, k) => (
        <div className="inv-presentes-cartao" key={`c${k}`}>
          {logo(c.banco)}
          <div className="inv-presentes-tipo">{layout === 'classic' ? c.banco ?? t.transferencia : t.transferencia}</div>
          {layout !== 'classic' && <Linha rotulo={t.banco} valor={c.banco} />}
          {c.nib && <Copiavel rotulo={t.nib} valor={c.nib} mode={mode} ctx={ctx} />}
          {c.conta && <Copiavel rotulo={t.conta} valor={c.conta} mode={mode} ctx={ctx} />}
          <Linha rotulo={t.titular} valor={c.titular} />
        </div>
      ))}
      {carteiras.map((c, k) => (
        <div className="inv-presentes-cartao" key={`m${k}`}>
          {logo(c.operadora)}
          <div className="inv-presentes-tipo">{c.operadora ?? t.carteira}</div>
          <Copiavel rotulo={t.numero} valor={c.numero} mode={mode} ctx={ctx} />
          <Linha rotulo={t.titular} valor={c.titular} />
        </div>
      ))}
      {presentes.length > 0 && (layout === 'classic'
        ? presentes.map((p, k) => (
          <div className="inv-presentes-cartao inv-presentes-loja" key={`p${k}`}>
            <div className="inv-presentes-tipo">{p.loja ?? p.artigo}</div>
            {p.localizacao && <div className="inv-presentes-info">{p.localizacao}</div>}
            {p.artigo && p.loja && <div className="inv-presentes-info">{p.artigo}</div>}
            {p.contacto && <a className="inv-presentes-ligar" href={`tel:${p.contacto.replace(/\s+/g, '')}`}>{p.contacto}</a>}
          </div>
        ))
        : (
          <div className="inv-presentes-cartao inv-presentes-lista">
            <div className="inv-presentes-tipo">{t.lista}</div>
            {presentes.map((p, k) => (
              <div className="inv-presentes-artigo" key={`p${k}`}>
                {p.artigo && <strong>{p.artigo}</strong>}
                {(p.loja || p.localizacao) && <span>{[p.loja, p.localizacao].filter(Boolean).join(' · ')}</span>}
                {p.contacto && <span>{p.contacto}</span>}
              </div>
            ))}
          </div>
        ))}
    </div>
  );
}

/** Botão que abre os dados numa janela (a janela vai para a raiz do convite, por cima de tudo). */
function PresentesPopup({ node, ctx, mode }: { node: NodeOf<'gifts'>; ctx: InviteContext; mode: RenderMode }) {
  const { label, labelIcon, popupTitle, popupText } = node.props;
  const [aberto, setAberto] = useState(false);
  const raiz = useRef<HTMLElement | null>(null);
  const abrir = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (mode === 'edit') return;
    raiz.current = e.currentTarget.closest('.inv-root');
    setAberto(true);
  };
  return (
    <>
      <button type="button" className="inv-presentes-abrir" onClick={abrir}>
        {labelIcon && <span className="inv-button-icon" aria-hidden="true" dangerouslySetInnerHTML={{ __html: sanitizeSvg(labelIcon) }} />}
        {label ?? 'Ver opções'}
      </button>
      {aberto && raiz.current && createPortal(
        <div className="inv-presentes-janela" role="dialog" aria-modal="true" aria-label={popupTitle ?? label} onClick={() => setAberto(false)}>
          <div className="inv-presentes-painel" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="inv-presentes-fechar" aria-label="Fechar" onClick={() => setAberto(false)}>×</button>
            {popupTitle && <h3 className="inv-presentes-titulo">{popupTitle}</h3>}
            {popupText && <p className="inv-presentes-texto">{popupText}</p>}
            <Cartoes node={node} ctx={ctx} mode={mode} />
          </div>
        </div>,
        raiz.current,
      )}
    </>
  );
}

export function Presentes({ node, ctx, mode }: { node: NodeOf<'gifts'>; ctx: InviteContext; mode: RenderMode }) {
  const t = textos(ctx);
  const { show, hideSectionWhenEmpty, display } = node.props;
  const ev = ctx.evento;
  const proprios = (show.contas ? ev?.contas?.length ?? 0 : 0) + (show.carteiras ? ev?.carteiras?.length ?? 0 : 0) + (show.presentes ? ev?.presentes?.length ?? 0 : 0);
  const todos = (ev?.contas?.length ?? 0) + (ev?.carteiras?.length ?? 0) + (ev?.presentes?.length ?? 0);
  if (proprios === 0) {
    // um de vários blocos sem dados só desaparece ele; a secção sai quando não há nada de todo
    if (mode !== 'edit' && todos > 0) return <span className="inv-presentes-vazio" hidden />;
    return <Vazio mode={mode} texto={t.semPresentes} esconderSeccao={hideSectionWhenEmpty} id={node.id} />;
  }
  return display === 'popup' ? <PresentesPopup node={node} ctx={ctx} mode={mode} /> : <Cartoes node={node} ctx={ctx} mode={mode} />;
}

/** Papel do protagonista para a etiqueta do cartão ("Noiva" → "A noiva"). */
function papel(p: string | null) {
  const v = (p ?? '').trim().toLowerCase();
  if (!v) return null;
  return `${/a$/.test(v) ? 'A' : 'O'} ${v}`;
}

export function Declaracoes({ node, ctx, mode }: { node: NodeOf<'statements'>; ctx: InviteContext; mode: RenderMode }) {
  const t = textos(ctx);
  const todas = ctx.evento?.declaracoes ?? [];
  const { variant, showNames, accentColor, hideSectionWhenEmpty, only } = node.props;
  const lista = only ? todas.slice(only - 1, only) : todas;
  if (lista.length === 0) return <Vazio mode={mode} texto={t.semDeclaracoes} esconderSeccao={hideSectionWhenEmpty} />;
  return (
    <div className={`inv-declaracoes inv-declaracoes-${variant}${lista.length > 1 ? ' inv-declaracoes-varias' : ''}`} style={destaque(accentColor)}>
      {lista.map((d, k) => (
        <figure className="inv-declaracao" key={k}>
          {variant === 'cards' && papel(d.papel) && <div className="inv-declaracao-papel">{papel(d.papel)}</div>}
          <span className="inv-declaracao-aspas" aria-hidden>“</span>
          <blockquote className="inv-declaracao-texto">{d.texto}</blockquote>
          {showNames && d.nome && <figcaption className="inv-declaracao-nome">{d.nome}</figcaption>}
        </figure>
      ))}
    </div>
  );
}
