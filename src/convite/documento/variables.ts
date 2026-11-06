// Variáveis dinâmicas no texto: {{convidado.nome}}, {{evento.data}}, ...
// No convite publicado vêm do convidado (pelo token do link) e do evento;
// no editor mostram os dados do evento e um convidado de exemplo.

/** Dados que o cliente preenche no painel (blocos "Programa" e "Presentes"). */
export interface ProgramaItem { momento: string; data: string | null; hora: string | null; local: string | null; coordenadas: [number, number] | null }
export interface ContaBancaria { banco: string | null; titular: string | null; nib: string | null; conta: string | null }
export interface CarteiraMovel { numero: string; titular: string | null; operadora: string | null }
export interface Declaracao { nome: string | null; papel: string | null; texto: string }
export interface PresenteItem { artigo: string | null; loja: string | null; contacto: string | null; localizacao: string | null }

export interface InviteContext {
  convidado?: { nome?: string; mesa?: string | null; validade?: number | null } | null;
  evento?: {
    tipo?: string | null;
    data?: string | null; // ISO yyyy-mm-dd
    hora?: string | null; // HH:MM[:SS]
    local?: string | null;
    organizacao?: string | null;
    mapa?: string | null;
    galeria?: string[];
    /** Música de fundo escolhida no painel. */
    musica?: string | null;
    protagonistas?: string[];
    programa?: ProgramaItem[];
    contas?: ContaBancaria[];
    carteiras?: CarteiraMovel[];
    presentes?: PresenteItem[];
    declaracoes?: Declaracao[];
  } | null;
  locale?: 'pt' | 'en';
}

export interface VariableDef {
  key: string;
  label: string;
  sample: string;
}

export const VARIABLES: VariableDef[] = [
  { key: 'convidado.nome', label: 'Nome do convidado', sample: 'Ana e Carlos' },
  { key: 'convidado.mesa', label: 'Mesa do convidado', sample: 'Mesa 7' },
  { key: 'convidado.lugares', label: 'Nº de lugares', sample: '2' },
  { key: 'protagonistas', label: 'Nomes dos protagonistas', sample: 'Maria & João' },
  { key: 'protagonista1', label: '1.º protagonista', sample: 'Maria' },
  { key: 'protagonista2', label: '2.º protagonista', sample: 'João' },
  { key: 'protagonistas.iniciais', label: 'Iniciais dos protagonistas', sample: 'M & J' },
  { key: 'evento.data', label: 'Data do evento', sample: '12 de dezembro de 2026' },
  { key: 'evento.dia', label: 'Dia', sample: '12' },
  { key: 'evento.mes', label: 'Mês', sample: 'dezembro' },
  { key: 'evento.ano', label: 'Ano', sample: '2026' },
  { key: 'evento.diaNum', label: 'Dia (2 dígitos)', sample: '12' },
  { key: 'evento.mesNum', label: 'Mês (2 dígitos)', sample: '12' },
  { key: 'evento.diaSemana', label: 'Dia da semana', sample: 'sábado' },
  { key: 'evento.diaSemanaTitulo', label: 'Dia da semana (com maiúscula)', sample: 'Sábado' },
  { key: 'evento.dataTitulo', label: 'Data (mês com maiúscula)', sample: '12 de Dezembro de 2026' },
  { key: 'evento.hora', label: 'Hora', sample: '15:00' },
  { key: 'evento.local', label: 'Local', sample: 'Quinta das Flores, Maputo' },
  { key: 'evento.organizacao', label: 'Organização', sample: 'Família Silva' },
];

const VAR_RE = /\{\{\s*([\w.]+)\s*\}\}/g;

function dateParts(iso: string | null | undefined, locale: 'pt' | 'en') {
  if (!iso) return null;
  const d = new Date(`${iso.slice(0, 10)}T12:00:00`);
  if (Number.isNaN(d.getTime())) return null;
  const loc = locale === 'en' ? 'en-GB' : 'pt-PT';
  return {
    data: d.toLocaleDateString(loc, { day: 'numeric', month: 'long', year: 'numeric' }),
    dia: String(d.getDate()),
    mes: d.toLocaleDateString(loc, { month: 'long' }),
    ano: String(d.getFullYear()),
    diaSemana: d.toLocaleDateString(loc, { weekday: 'long' }),
    diaNum: String(d.getDate()).padStart(2, '0'),
    mesNum: String(d.getMonth() + 1).padStart(2, '0'),
  };
}

function joinNames(names: string[] | undefined, locale: 'pt' | 'en') {
  if (!names?.length) return '';
  if (names.length === 1) return names[0];
  return `${names.slice(0, -1).join(', ')} ${locale === 'en' ? '&' : '&'} ${names[names.length - 1]}`;
}

function initials(names: string[] | undefined) {
  const letters = (names ?? []).map((n) => n.trim().charAt(0).toLocaleUpperCase()).filter(Boolean).slice(0, 2);
  return letters.length ? letters.join(' & ') : null;
}

/** Valor de uma variável; `null` quando não há dados (o editor mostra o exemplo). */
export function variableValue(key: string, ctx: InviteContext): string | null {
  const locale = ctx.locale ?? 'pt';
  const ev = ctx.evento ?? {};
  const cv = ctx.convidado ?? {};
  const parts = dateParts(ev.data, locale);
  switch (key) {
    case 'convidado.nome': return cv.nome?.trim() || null;
    case 'convidado.mesa': return cv.mesa?.trim() || null;
    case 'convidado.lugares': return cv.validade != null ? String(cv.validade) : null;
    case 'protagonistas': return joinNames(ev.protagonistas, locale) || null;
    case 'protagonista1': return ev.protagonistas?.[0]?.trim() || null;
    case 'protagonista2': return ev.protagonistas?.[1]?.trim() || null;
    case 'protagonistas.iniciais': return initials(ev.protagonistas);
    case 'evento.data': return parts?.data ?? null;
    case 'evento.dia': return parts?.dia ?? null;
    case 'evento.mes': return parts?.mes ?? null;
    case 'evento.ano': return parts?.ano ?? null;
    case 'evento.diaSemana': return parts?.diaSemana ?? null;
    case 'evento.diaSemanaTitulo': return parts ? parts.diaSemana.charAt(0).toUpperCase() + parts.diaSemana.slice(1) : null;
    case 'evento.dataTitulo': return parts ? parts.data.replace(parts.mes, parts.mes.charAt(0).toUpperCase() + parts.mes.slice(1)) : null;
    case 'evento.diaNum': return parts?.diaNum ?? null;
    case 'evento.mesNum': return parts?.mesNum ?? null;
    case 'evento.hora': return ev.hora ? ev.hora.slice(0, 5) : null;
    case 'evento.local': return ev.local?.trim() || null;
    case 'evento.organizacao': return ev.organizacao?.trim() || null;
    default: return null;
  }
}

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * Substitui as variáveis num HTML já sanitizado. `fallback`:
 *  - 'sample' (editor): mostra o valor de exemplo quando não há dados;
 *  - 'empty' (convite publicado): remove a variável.
 */
export function applyVariables(html: string, ctx: InviteContext, fallback: 'sample' | 'empty'): string {
  return html.replace(VAR_RE, (_m, key: string) => {
    const value = variableValue(key, ctx);
    if (value != null) return escapeHtml(value);
    if (fallback === 'sample') return escapeHtml(VARIABLES.find((v) => v.key === key)?.sample ?? '');
    return '';
  });
}

export const hasVariables = (html: string) => /\{\{\s*[\w.]+\s*\}\}/.test(html);
