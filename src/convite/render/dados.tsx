// Blocos com os dados que o cliente preenche no painel: o programa do evento e os presentes
// (contas bancárias, carteiras móveis e lista de presentes). O convite atualiza-se sozinho
// quando o cliente muda esses dados no painel.
import { useState, type CSSProperties } from 'react';
import type { NodeOf } from '../documento/schema';
import type { InviteContext } from '../documento/variables';
import { color } from './css';
import type { RenderMode } from './InviteRenderer';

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

/** Sem dados: no editor diz onde se preenchem; no convite, a secção pode desaparecer. */
function Vazio({ mode, texto, esconderSeccao }: { mode: RenderMode; texto: string; esconderSeccao: boolean }) {
  if (mode === 'edit') return <div className="inv-dados-aviso">{texto}</div>;
  return esconderSeccao ? <span className="inv-dados-vazio" hidden /> : null;
}

function dataCurta(iso: string, locale: 'pt' | 'en') {
  const d = new Date(`${iso}T12:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(locale === 'en' ? 'en-GB' : 'pt-PT', { weekday: 'short', day: 'numeric', month: 'short' });
}

export function Programa({ node, ctx, mode }: { node: NodeOf<'program'>; ctx: InviteContext; mode: RenderMode }) {
  const t = textos(ctx);
  const itens = ctx.evento?.programa ?? [];
  const { variant, showLocal, showMap, accentColor, hideSectionWhenEmpty } = node.props;
  if (itens.length === 0) return <Vazio mode={mode} texto={t.semPrograma} esconderSeccao={hideSectionWhenEmpty} />;
  // em vários dias (ex.: lobolo e casamento), cada momento mostra a data
  const variosDias = new Set(itens.map((i) => i.data).filter(Boolean)).size > 1;
  const locale = ctx.locale ?? 'pt';
  return (
    <div className={`inv-programa inv-programa-${variant}`} style={destaque(accentColor)}>
      {itens.map((i, k) => (
        <div className="inv-programa-item" key={k}>
          <div className="inv-programa-hora">
            {i.hora ?? '—'}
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

export function Presentes({ node, ctx, mode }: { node: NodeOf<'gifts'>; ctx: InviteContext; mode: RenderMode }) {
  const t = textos(ctx);
  const { show, accentColor, hideSectionWhenEmpty } = node.props;
  const contas = show.contas ? ctx.evento?.contas ?? [] : [];
  const carteiras = show.carteiras ? ctx.evento?.carteiras ?? [] : [];
  const presentes = show.presentes ? ctx.evento?.presentes ?? [] : [];
  if (contas.length + carteiras.length + presentes.length === 0) {
    return <Vazio mode={mode} texto={t.semPresentes} esconderSeccao={hideSectionWhenEmpty} />;
  }
  return (
    <div className="inv-presentes" style={destaque(accentColor)}>
      {contas.map((c, k) => (
        <div className="inv-presentes-cartao" key={`c${k}`}>
          <div className="inv-presentes-tipo">{t.transferencia}</div>
          <Linha rotulo={t.banco} valor={c.banco} />
          <Linha rotulo={t.titular} valor={c.titular} />
          {c.nib && <Copiavel rotulo={t.nib} valor={c.nib} mode={mode} ctx={ctx} />}
          {c.conta && <Copiavel rotulo={t.conta} valor={c.conta} mode={mode} ctx={ctx} />}
        </div>
      ))}
      {carteiras.map((c, k) => (
        <div className="inv-presentes-cartao" key={`m${k}`}>
          <div className="inv-presentes-tipo">{c.operadora ?? t.carteira}</div>
          <Linha rotulo={t.titular} valor={c.titular} />
          <Copiavel rotulo={t.numero} valor={c.numero} mode={mode} ctx={ctx} />
        </div>
      ))}
      {presentes.length > 0 && (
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
      )}
    </div>
  );
}

/** Papel do protagonista para a etiqueta do cartão ("Noiva" → "A noiva"). */
function papel(p: string | null) {
  const v = (p ?? '').trim().toLowerCase();
  if (!v) return null;
  return `${/a$/.test(v) ? 'A' : 'O'} ${v}`;
}

export function Declaracoes({ node, ctx, mode }: { node: NodeOf<'statements'>; ctx: InviteContext; mode: RenderMode }) {
  const t = textos(ctx);
  const lista = ctx.evento?.declaracoes ?? [];
  const { variant, showNames, accentColor, hideSectionWhenEmpty } = node.props;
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
