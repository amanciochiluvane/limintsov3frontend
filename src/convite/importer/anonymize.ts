// Anonimização dos convites importados, para servirem de templates a outros clientes.
// Os nomes dos protagonistas e a data do evento passam a variáveis (o template preenche-se
// sozinho com os dados de quem o usa); outros nomes, contactos, contas e fotografias pessoais
// são trocados por texto/imagens de exemplo. O que não se consegue decidir com segurança
// fica no relatório ("suspeitos") para revisão manual.
import type { Action, InviteDoc, Node } from '../documento/schema';

// ---------------------------------------------------------------------------------------------
// Texto

export const norm = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

const ENTITIES: Record<string, string> = { amp: '&', nbsp: ' ', lt: '<', gt: '>', quot: '"', '#039': "'", apos: "'", '#8217': '’', '#038': '&' };
export const plainText = (html: string) =>
  html
    .replace(/<br\s*\/?>|<\/(p|div|h[1-6]|li|ul|ol|tr|td|blockquote)>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&(#?\w+);/g, (m, e: string) => ENTITIES[e.toLowerCase()] ?? m)
    .replace(/\s+/g, ' ')
    .trim();

/** Aplica `fn` só ao texto entre as tags de um HTML. */
const mapText = (html: string, fn: (text: string) => string) =>
  html.split(/(<[^>]+>)/).map((part) => (part.startsWith('<') ? part : fn(part))).join('');

/** Palavras que nunca são nomes de pessoas, mesmo com maiúscula. */
const NOT_NAMES = new Set(
  `nova novo novas novos deus jesus cristo senhor senhora nossa nosso santo santa sao convite convites casamento casamentos wedding birthday
  aniversario anos years save date the and our of cha panela lobolo noivado baby shower familia family love amor forever
  sempre story historia celebration party festa welcome bem vindo vinda programa program rsvp menu dress code gift
  presente presentes noiva noivo noivos bride groom pais mae pai filho filha mr mrs sr sra dr dra eng engo the
  confirmar confirme presenca local data hora cerimonia civil religiosa copo agua recepcao copo d'agua dia mes
  invitation invite you are invited reception ceremony dinner jantar almoco evento gala obrigado obrigada amen
  aleluia graca paz fe esperanca allah ala festas eventos estetica entretenimento decoracoes decoracao catering servicos aprenda cante culto jubilo apresentacao lancamento hiper vaseline camiseta camisa jeans calca calcas vestido fato gravata social casual elegante branco preto dourado hello ola birthday happy welcome agenda detalhes`.split(/\s+/).filter(Boolean),
);

/** Palavras de locais e instituições: uma sequência com elas é um local, não uma pessoa. */
const PLACE_WORDS = new Set(
  `paroquia igreja hotel catedral salao salão restaurante avenida av rua bairro escola universidade centro quinta jardim
  jardins capela santuario basilica templo mesquita complexo resort lodge lounge clube club villa vila praia
  casa cidade provincia distrito rotunda estrada largo praca pavilhao auditorio sala hall terraco espaco
  missao ministerio congregacao comunidade assembleia sao santo santa saint st conferencias conferencia`.split(/\s+/).filter(Boolean),
);

const NAME_TOKEN = /^[\p{L}'’-]{2,}$/u;
/** Palavra normalizada, sem o possessivo inglês ("Telma's" → "telma"). */
const nameKey = (token: string) => norm(token).replace(/['’]s$/, '');
const isNameWord = (token: string, dict: NameDictionary) => {
  const n = nameKey(token);
  return dict.names.has(n) && !dict.generic.has(n) && !NOT_NAMES.has(n);
};

// sequência de palavras com maiúscula, com partículas (da, de, dos...) entre elas
const RUN_RE = /(?<![\p{L}\p{N}])\p{Lu}[\p{L}'’-]*(?:\s+(?:(?:da|de|do|das|dos|del|van|von|dí)\s+)?\p{Lu}[\p{L}'’-]*)*/gu;

// "Telma & Ernesto", "Ana e Carlos", "Joe and Mary"
const COUPLE_RE = /^([\p{L}'’.-]{2,}(?:\s+[\p{L}'’.-]{2,})?)\s*(?:&|\+|\be\b|\band\b|\by\b)\s*([\p{L}'’.-]{2,}(?:\s+[\p{L}'’.-]{2,})?)$/iu;

/** Os dois nomes de um título do tipo "Ana & Carlos" (ou null). */
export function coupleNames(plain: string, generic: Set<string> = new Set()): [string, string] | null {
  const m = COUPLE_RE.exec(plain.trim());
  if (!m) return null;
  const names = [m[1], m[2]].map((s) => s.trim());
  const firsts = names.map((s) => norm(s.split(/\s+/)[0]));
  if (firsts.some((f) => NOT_NAMES.has(f) || generic.has(f) || PLACE_WORDS.has(f) || f.length < 2)) return null;
  return [names[0], names[1]];
}

// ---------------------------------------------------------------------------------------------
// Dicionário de nomes, construído com todo o conjunto de convites

export interface NameDictionary {
  /** Nomes próprios e apelidos conhecidos (normalizados). */
  names: Set<string>;
  /** Nomes de fontes seguras (base de dados, revisão manual): os únicos procurados também em minúsculas. */
  people: Set<string>;
  /** Primeiros nomes (da base de dados e dos títulos "A & B"): os únicos aceites como protagonistas por adivinhação. */
  firstNames: Set<string>;
  /** Palavras comuns (aparecem em minúsculas em vários convites): nunca se tratam como nomes. */
  generic: Set<string>;
}

const textsOf = (doc: InviteDoc): string[] => {
  const out: string[] = [];
  for (const n of Object.values(doc.nodes)) {
    if (n.type === 'text') out.push(n.props.html);
    else if (n.type === 'button') out.push(n.props.label);
  }
  return out;
};

/**
 * `people`: nomes completos vindos da base de dados (protagonistas e pais).
 * Junta-lhes os nomes dos títulos "A & B" de todos os convites e os dos títulos das páginas.
 */
export function buildNameDictionary(docs: { title: string; doc: InviteDoc }[], people: string[]): NameDictionary {
  // palavras em minúsculas no meio do texto, por nº de convites onde aparecem
  const lowerDocs = new Map<string, number>();
  for (const { doc } of docs) {
    const seen = new Set<string>();
    for (const html of textsOf(doc)) {
      for (const w of plainText(html).match(/(?<![\p{L}])\p{Ll}[\p{L}'’-]+/gu) ?? []) seen.add(norm(w));
    }
    for (const w of seen) lowerDocs.set(w, (lowerDocs.get(w) ?? 0) + 1);
  }
  const generic = new Set([...lowerDocs].filter(([, n]) => n >= 2).map(([w]) => w));

  const names = new Set<string>();
  const addName = (full: string) => {
    for (const t of full.split(/[\s/]+/)) {
      const n = norm(t.replace(/[().,]/g, ''));
      if (!NAME_TOKEN.test(n) || n.length < 3 || NOT_NAMES.has(n) || PLACE_WORDS.has(n) || LEAD_WORDS.has(n) || generic.has(n)) continue;
      names.add(n);
    }
  };
  const firstNames = new Set<string>();
  const addFirst = (full: string) => {
    const n = norm(full.trim().split(/\s+/)[0] ?? '');
    if (n.length >= 3 && !generic.has(n) && !NOT_NAMES.has(n)) firstNames.add(n);
  };
  for (const p of people) { addName(p); addFirst(p); }
  const known = new Set(names);
  for (const { title, doc } of docs) {
    const pair = coupleNames(plainText(title), generic);
    if (pair) pair.forEach((s) => { addName(s); addFirst(s); });
    for (const html of textsOf(doc)) {
      const plain = plainText(html);
      const c = coupleNames(plain, generic);
      if (c) c.forEach((s) => { addName(s); addFirst(s); });
      // pais, titulares, famílias: as sequências de 2+ nomes próprios são nomes de pessoas
      if (textContext(plain).people && !textContext(plain).music) {
        for (const run of plain.match(RUN_RE) ?? []) {
          const proper = run.split(/\s+/).filter((t) => !PARTICLES.has(t) && !LEAD_WORDS.has(norm(t)));
          if (proper.length >= 2 && !proper.some((t) => PLACE_WORDS.has(norm(t)))) addName(proper.join(' '));
        }
      }
    }
  }
  return { names, generic, people: known, firstNames };
}

/** Títulos de convites e livros da Bíblia: nunca são nomes a retirar. */
const TITULOS = new Set(`mapa galeria sabado domingo segunda terca quarta quinta sexta feira dias horas minutos segundos felicitacoes felicitacao
  sugestoes monetario artigos direcoes direccoes declaracao declaracoes local agenda programa musica music background padrinhos madrinhas
  genesis exodo levitico numeros deuteronomio josue juizes rute samuel reis cronicas esdras neemias ester jo salmo salmos proverbios eclesiastes
  canticos cantares isaias jeremias ezequiel daniel oseias joel amos mateus marcos lucas joao atos romanos corintios galatas efesios filipenses
  colossenses tessalonicenses timoteo hebreus tiago pedro apocalipse`.split(/\s+/));

/**
 * Nomes de pessoas que parecem estar no convite, para o admin confirmar (importação por link).
 * fortes: títulos "A & B", nomes sozinhos num título e textos de pais, famílias e titulares.
 */
export function candidatosNomes(titulo: string, doc: InviteDoc, comuns: Iterable<string> = []): { fortes: string[]; fracos: string[] } {
  const generic = new Set(comuns);
  const bom = (t: string) => { const n = norm(t.replace(/['’]s$/, '')); return n.length >= 3 && !generic.has(n) && !NOT_NAMES.has(n) && !PLACE_WORDS.has(n) && !LEAD_WORDS.has(n) && monthOf(n) === 0; };
  const fortes = new Map<string, string>();
  const fracos = new Map<string, string>();
  const limpar = (run: string) => {
    const ts = run.trim().split(/\s+/);
    while (ts.length && !bom(ts[0])) ts.shift();
    while (ts.length && !bom(ts[ts.length - 1])) ts.pop();
    return ts.join(' ');
  };
  const por = (m: Map<string, string>, run: string) => { const n = limpar(run); if (n) m.set(norm(n), m.get(norm(n)) ?? n); };
  const inteiroDe = (run: string, plain: string) => limpar(run).length >= plain.replace(/[^\p{L}\s]/gu, '').trim().length - 4;
  const dupla = (plain: string) => { const c = coupleNames(plain, generic); c?.forEach((n) => por(fortes, n)); return !!c; };
  dupla(plainText(titulo).replace(/\s+(wedding|casamento|birthday|noivado).*$/i, ''));
  const sozinhos = new Map<string, number>();
  const doTitulo = new Set(plainText(titulo).split(/[^\p{L}]+/u).map(norm));
  const locais: string[] = [];
  for (const html of textsOf(doc)) {
    for (const bloco of html.split(/<br\s*\/?>|<\/(?:p|div|h\d|li)>/i)) {
      const plain = plainText(bloco).trim();
      if (!plain) continue;
      const ctx = textContext(plain);
      if (ctx.music) continue;
      if (dupla(plain)) continue;
      for (const m of plain.matchAll(RUN_RE)) {
        const run = m[0];
        const ts = run.split(/\s+/).filter((t) => /^\p{Lu}/u.test(t));
        if (ts.some((t) => PLACE_WORDS.has(norm(t)))) { locais.push(run); continue; }
        const bons = ts.filter(bom);
        if (!bons.length) continue;
        // uma palavra de título sozinha, ou uma referência bíblica
        if (bons.length === 1 && TITULOS.has(norm(bons[0])) && (inteiroDe(run, plain) || /^\s*\d/.test(plain.slice(m.index! + run.length)))) continue;
        const inteiro = inteiroDe(run, plain);
        if (ctx.people && (bons.length >= 2 || inteiro)) por(fortes, run);
        else if (bons.some((t) => doTitulo.has(norm(t)))) por(fortes, run);
        else if (inteiro && bons.length === ts.length && ts.length <= 4) sozinhos.set(limpar(run), (sozinhos.get(limpar(run)) ?? 0) + 1);
        else if (bons.length >= 2) por(fracos, run);
      }
    }
  }
  for (const [n, k] of sozinhos) por(k >= 2 || n.split(' ').length >= 3 ? fortes : fracos, n);
  // a mesma família: um apelido que já se sabe ser de alguém
  const partes = new Set([...fortes.keys()].flatMap((k) => k.split(/\s+/)).filter((p) => p.length > 3));
  for (const [k, n] of fracos) if (k.split(/\s+/).some((p) => partes.has(p))) por(fortes, n);
  for (const k of fortes.keys()) fracos.delete(k);
  return { fortes: [...fortes.values()], fracos: [...fracos.values()] };
}

// ---------------------------------------------------------------------------------------------
// Datas

const MONTHS: [RegExp, number][] = [
  [/^(janeiro|january|jan)$/, 1], [/^(fevereiro|february|fev|feb)$/, 2], [/^(marco|march|mar)$/, 3],
  [/^(abril|april|abr|apr)$/, 4], [/^(maio|may|mai)$/, 5], [/^(junho|june|jun)$/, 6], [/^(julho|july|jul)$/, 7],
  [/^(agosto|august|ago|aug)$/, 8], [/^(setembro|september|set|sep|sept)$/, 9], [/^(outubro|october|out|oct)$/, 10],
  [/^(novembro|november|nov)$/, 11], [/^(dezembro|december|dez|dec)$/, 12],
];
const MONTH_ALT = 'janeiro|january|jan|fevereiro|february|fev|feb|março|marco|march|mar|abril|april|abr|apr|maio|may|mai|junho|june|jun|julho|july|jul|agosto|august|ago|aug|setembro|september|set|sept|sep|outubro|october|out|oct|novembro|november|nov|dezembro|december|dez|dec';
const monthOf = (s: string) => MONTHS.find(([re]) => re.test(norm(s)))?.[1] ?? 0;

const DAY_MONTH_RE = new RegExp(`(?<![\\p{L}\\p{N}])(\\d{1,2})(?:º|ª|st|nd|rd|th)?(\\s*(?:de|of)?\\s*)(${MONTH_ALT})\\.?(?:(\\s*,?\\s*(?:de\\s+)?)(\\d{4}))?(?![\\p{L}\\p{N}])`, 'giu');
const MONTH_DAY_RE = new RegExp(`(?<![\\p{L}])(${MONTH_ALT})\\.?(,?\\s+)(\\d{1,2})(?:st|nd|rd|th)?(,?\\s+)(\\d{4})(?!\\d)`, 'giu');
const MONTH_YEAR_RE = new RegExp(`(?<![\\p{L}])(${MONTH_ALT})(\\s*(?:de\\s+|,\\s*)?)(\\d{4})(?!\\d)`, 'giu');
const NUMERIC_RE = /(?<![\d{])(\d{1,2})(\s*[./|•·–-]\s*)(\d{1,2})(\s*[./|•·–-]\s*)(\d{4}|\d{2})(?![\d}])/g;
const WEEKDAY_RE = /(?<![\p{L}])(segunda|terça|terca|quarta|quinta|sexta)(?:[\s-]*feira)?(?![\p{L}])|(?<![\p{L}])(sábado|sabado|domingo|monday|tuesday|wednesday|thursday|friday|saturday|sunday)(?![\p{L}])/giu;

export interface EventDate { d: number; m: number; y: number }
const fullYear = (y: string) => (y.length === 2 ? 2000 + Number(y) : Number(y));

/** Todas as datas completas (dia, mês, ano) de um texto. */
export function findDates(text: string): EventDate[] {
  const out: EventDate[] = [];
  for (const m of text.matchAll(DAY_MONTH_RE)) if (m[5]) out.push({ d: +m[1], m: monthOf(m[3]), y: +m[5] });
  for (const m of text.matchAll(MONTH_DAY_RE)) out.push({ d: +m[3], m: monthOf(m[1]), y: +m[5] });
  for (const m of text.matchAll(NUMERIC_RE)) out.push({ d: +m[1], m: +m[3], y: fullYear(m[5]) });
  return out.filter((x) => x.d >= 1 && x.d <= 31 && x.m >= 1 && x.m <= 12 && x.y >= 2000 && x.y <= 2100);
}

/**
 * Texto que é só uma data (capa, "Sábado / 26 de Julho, 2025 / 18H00"): num template mostra sempre
 * a data do evento, mesmo que seja outra (convites copiados de outro cliente ficam com datas antigas).
 * Datas no meio de frases ("confirmar até 03.11.2025") ficam como estão.
 */
export function isDateOnly(plain: string): boolean {
  if (findDates(plain).length === 0 && !MONTH_YEAR_RE.test(plain)) return false;
  MONTH_YEAR_RE.lastIndex = 0;
  const rest = plain
    .replace(DAY_MONTH_RE, '').replace(MONTH_DAY_RE, '').replace(NUMERIC_RE, '').replace(MONTH_YEAR_RE, '')
    .replace(WEEKDAY_RE, '')
    .replace(/\d{1,2}\s*[hH:]\s*\d{0,2}\s*(am|pm)?/gi, '')
    .replace(/[^\p{L}]/gu, '');
  return rest.length <= 3;
}

/** A data do evento: a data completa que mais vezes aparece no convite. */
export function mainDate(doc: InviteDoc): EventDate | null {
  const count = new Map<string, { date: EventDate; n: number }>();
  for (const html of textsOf(doc)) {
    for (const date of findDates(plainText(html))) {
      const k = `${date.y}-${date.m}-${date.d}`;
      count.set(k, { date, n: (count.get(k)?.n ?? 0) + 1 });
    }
  }
  return [...count.values()].sort((a, b) => b.n - a.n)[0]?.date ?? null;
}

/**
 * Troca a data do evento por variáveis. Conta como data do evento o mesmo dia e mês, seja qual
 * for o ano: há convites com o ano errado num dos sítios, ou com outro ano na base de dados.
 */
function replaceDates(text: string, ev: EventDate, stats: AnonymizeReport, anyDate = false): string {
  const same = (d: number, m: number) => anyDate || (d === ev.d && m === ev.m);
  const hit = (s: string) => { stats.datas++; return s; };
  return text
    .replace(DAY_MONTH_RE, (all, d, sep1, month, sep2, y) => {
      if (!same(+d, monthOf(month))) return all;
      return hit(y ? '{{evento.data}}' : `{{evento.dia}}${sep1}{{evento.mes}}`);
    })
    .replace(MONTH_DAY_RE, (all, month, _s, d, _s2, y) =>
      same(+d, monthOf(month)) ? hit('{{evento.data}}') : all)
    .replace(MONTH_YEAR_RE, (all, month, sep, y) =>
      anyDate || (monthOf(month) === ev.m && Math.abs(+y - ev.y) <= 1) ? hit(`{{evento.mes}}${sep}{{evento.ano}}`) : all)
    .replace(NUMERIC_RE, (all, d, s1, m, s2, y) =>
      same(+d, +m) && fullYear(y) >= 2000 ? hit(`{{evento.diaNum}}${s1}{{evento.mesNum}}${s2}{{evento.ano}}`) : all);
}

// ---------------------------------------------------------------------------------------------
// Contactos e números

const EMAIL_RE = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g;
// 7 ou mais algarismos seguidos (com espaços/hífens): telefones, NIB, contas, NUIT...
const LONG_NUMBER_RE = /(?<![\d{}\p{L}])\+?\d(?:[\d  -]*\d)?(?![\d}\p{L}])/gu;

function replaceNumbers(text: string, stats: AnonymizeReport): string {
  return text
    .replace(EMAIL_RE, () => { stats.contactos++; return 'email@exemplo.com'; })
    .replace(LONG_NUMBER_RE, (m) => {
      if (m.replace(/\D/g, '').length < 7) return m;
      stats.contactos++;
      return m.replace(/\d/g, '0');
    });
}

// ---------------------------------------------------------------------------------------------
// Nomes

interface DocNames {
  /** Primeiro nome (normalizado) de cada protagonista, pela ordem do convite. */
  protagonists: string[];
}

// palavras de ligação antes de um nome ("Filho de", "Titular", "Com amor"): ficam
const LEAD_WORDS = new Set('filho filha filhos filhas son daughter titular com by from of familia familias family pais parents neto neta marhum late saudoso saudosa declaracao declaracoes mensagem carta votos'.split(' '));
const PARTICLES = new Set(['da', 'de', 'do', 'das', 'dos', 'del', 'van', 'von']);
// frases sobre os pais: os nomes nunca são os protagonistas (o pai pode ter o nome do filho)
const PARENTS_RE = /(filh[oa]s?|son|daughter|pais|parents|net[oa]s?)\s+(de|of|da|do)\b/i;
// contextos em que qualquer nome próprio é de uma pessoa (pais, titular da conta, famílias)
const PEOPLE_RE = /(filh[oa]s?|son|daughter|pais|parents|net[oa]s?)\s+(de|of|da|do)\b|titular|familias?\b|families\b|in loving memory|em memoria/i;
// créditos de música: artistas não são dados pessoais
const MUSIC_RE = /music|musica|song|cancao/i;
const ACRONYM_RE = /^\p{Lu}{2,4}$/u;

/** Contexto do nó de texto inteiro (as tags podem separar "Filho de" do nome). */
export interface TextContext { parents: boolean; people: boolean; music: boolean }
export const textContext = (plain: string): TextContext => ({
  parents: PARENTS_RE.test(norm(plain)), people: PEOPLE_RE.test(norm(plain)), music: MUSIC_RE.test(norm(plain)),
});

const PLACEHOLDER = String.raw`\{\{protagonista\d\}\}|Nome Apelido|Nome`;
// "Nome flora Nome", "{{protagonista2}} júnior Nome": palavras em minúsculas entre/depois de nomes trocados
const ABSORB_RE = new RegExp(String.raw`(${PLACEHOLDER})((?:\s+(?:(?:da|de|do|das|dos)\s+)?\p{Ll}[\p{L}'’-]+)+)(?:(\s+)(${PLACEHOLDER}))?`, 'gu');
const LOWER_WORD_RE = /(?<![\p{L}{])\p{Ll}[\p{L}'’-]{2,}(?![\p{L}}])/gu;

function replaceNames(text: string, dict: NameDictionary, who: DocNames, stats: AnonymizeReport, ctx: TextContext): string {
  if (ctx.music) return text;
  const replaced = text.replace(RUN_RE, (run, offset: number, whole: string) => {
    const tokens = run.split(/\s+/).filter((t) => /^\p{Lu}/u.test(t) || PARTICLES.has(t));
    // um local começa pela palavra do local ("Mesquita Hassan", "Grand Hotel ... Lucia");
    // depois do nome é um apelido ("Joana da Conceição Mesquita")
    const firstPlace = tokens.findIndex((t) => PLACE_WORDS.has(norm(t)));
    const firstKnown = tokens.findIndex((t) => isNameWord(t, dict) || who.protagonists.includes(norm(t)));
    if (firstPlace >= 0 && (firstKnown < 0 || firstPlace < firstKnown)) return run;
    // referências bíblicas: "João 3:16", "1 Coríntios 13:4"
    if (/^\s*\d+\s*[:.,]\s*\d/.test(whole.slice(offset + run.length))) return run;
    // "Av. Karl Marx", "Centro de conferências Joaquim Chissano": nome de um local
    const before = whole.slice(0, offset);
    const prevWord = norm(before.match(/([\p{L}]+)\.?\s*$/u)?.[1] ?? '');
    if (PLACE_WORDS.has(prevWord)) return run;
    const proper = tokens.filter((t) => !PARTICLES.has(t) && !LEAD_WORDS.has(norm(t)));
    const isName = (t: string) => !ACRONYM_RE.test(t) && (who.protagonists.includes(nameKey(t)) || isNameWord(t, dict));
    // nos contextos de pessoas, qualquer nome próprio que não seja uma palavra comum
    const sentenceStart = /(^|[.!?:])\s*$/.test(before);
    const forced = ctx.people && proper.length > 0 && !(sentenceStart && tokens.length === 1) &&
      proper.every((t) => !dict.generic.has(norm(t)) && !NOT_NAMES.has(norm(t)) && !ACRONYM_RE.test(t));
    if (!forced && !tokens.some(isName)) {
      // várias palavras próprias desconhecidas: pode ser um nome; fica para revisão
      if (proper.length >= 2 && proper.every((t) => !dict.generic.has(norm(t)) && !NOT_NAMES.has(norm(t)))) stats.suspeitos.add(run);
      return run;
    }
    // o nome é a sequência toda, menos as palavras de ligação do início ("Filho de Tomás Langa")
    let start = 0;
    // palavras de ligação e palavras comuns no início ("Declaração da Telma") ficam
    const lead = (t: string) => LEAD_WORDS.has(norm(t)) || (dict.generic.has(norm(t)) && !isName(t));
    while (start < tokens.length - 1 && (lead(tokens[start]) || (PARTICLES.has(norm(tokens[start])) && start > 0))) start++;
    const at = start === 0 ? 0 : run.indexOf(tokens[start], run.indexOf(tokens[start - 1]) + tokens[start - 1].length);
    const prefix = run.slice(0, at);
    const rest = tokens.slice(start).filter((t) => !PARTICLES.has(norm(t)) || tokens.length === 1);
    stats.nomes++;
    const idx = who.protagonists.indexOf(nameKey(rest[0] ?? ''));
    if (idx >= 0 && idx < 2 && !ctx.parents) return `${prefix}{{protagonista${idx + 1}}}`;
    return `${prefix}${tokens.length - start === 1 ? 'Nome' : 'Nome Apelido'}`;
  });

  // nomes escritos em minúsculas
  const plainWord = (w: string) => {
    const n = norm(w);
    return !dict.generic.has(n) && !NOT_NAMES.has(n) && !PLACE_WORDS.has(n) && !LEAD_WORDS.has(n) && !PARTICLES.has(n);
  };
  const known = replaced.replace(LOWER_WORD_RE, (w) => {
    // "sarà", "você": palavras com a última vogal acentuada não são nomes
    if (!plainWord(w) || !dict.people.has(norm(w)) || /[àáâãèéêìíòóôõùú]$/i.test(w)) return w;
    stats.nomes++;
    return 'Nome';
  });
  return known.replace(ABSORB_RE, (all, head: string, tail: string, _gap: string | undefined, next: string | undefined, offset: number, whole: string) => {
    const words = tail.trim().split(/\s+/);
    // entre dois nomes trocados, qualquer palavra que não seja comum; depois de um, só em contextos
    // de pessoas e no fim do texto ("Titular da conta: Ernesto bata")
    const atEnd = /^[\s.,;:!?)]*$/.test(whole.slice(offset + all.length));
    const absorb = words.every((w) => PARTICLES.has(w) || plainWord(w)) && (!!next || (ctx.people && atEnd && words.length <= 2));
    if (!absorb) return all;
    stats.nomes++;
    if (head.startsWith('{{')) return head;
    return next?.startsWith('{{') ? next : 'Nome Apelido';
  }).replace(new RegExp(String.raw`(\{\{protagonista\d\}\})(?:\s+(?:Nome Apelido|Nome))+`, 'g'), '$1');
}

// ---------------------------------------------------------------------------------------------
// Documento

export type ImageClass = 'pessoal' | 'neutra' | 'indisponivel';

export interface AnonymizeOptions {
  dict: NameDictionary;
  /** Nome do template (substitui o título do convite). */
  title: string;
  /** Título/slug da página original: ajudam a encontrar os nomes dos protagonistas. */
  sourceTitle?: string;
  /** Protagonistas conhecidos pela base de dados (nome completo), pela ordem do evento. */
  protagonists?: string[];
  /** Data do evento na base de dados (yyyy-mm-dd). */
  eventDate?: string | null;
  /** Classificação das imagens (com rostos = pessoal). */
  images: Record<string, ImageClass>;
  /** Imagens copiadas para o nosso armazenamento: URL original → URL novo. */
  assetMap: Record<string, string>;
  placeholders: { photo: string; background: string };
}

export interface AnonymizeReport {
  nomes: number;
  datas: number;
  contactos: number;
  ligacoes: number;
  imagensPessoais: number;
  imagensIndisponiveis: number;
  imagensCopiadas: number;
  /** Decorações (PNG recortados, monogramas) com pessoas ou iniciais: são retiradas. */
  decoracoesRemovidas: number;
  galerias: number;
  videos: number;
  mapas: number;
  protagonistas: string[];
  dataEvento: string | null;
  suspeitos: Set<string>;
}

const IMAGE_URL_RE = /^(https?:)?\/\/[^\s"']+\.(jpe?g|png|webp|gif|svg)(\?[^\s"']*)?$/i;

function anonymizeAction(a: Action, stats: AnonymizeReport, text: (s: string) => string): Action {
  if (a.kind === 'whatsapp') { stats.ligacoes++; return { kind: 'whatsapp', phone: '', text: a.text ? text(a.text) : a.text }; }
  if (a.kind === 'url') {
    if (a.href.startsWith('#')) return a;
    stats.ligacoes++;
    if (/google\.[^/]+\/maps|maps\.app\.goo\.gl|goo\.gl\/maps|maps\.google|waze\.com/i.test(a.href)) return { kind: 'map' };
    return { kind: 'none' };
  }
  return a;
}

/** Devolve uma cópia anonimizada do documento. Não altera o original. */
export function anonymizeDocument(source: InviteDoc, opts: AnonymizeOptions): { doc: InviteDoc; report: AnonymizeReport } {
  const doc: InviteDoc = structuredClone(source);
  const report: AnonymizeReport = {
    nomes: 0, datas: 0, contactos: 0, ligacoes: 0, imagensPessoais: 0, imagensIndisponiveis: 0, imagensCopiadas: 0,
    decoracoesRemovidas: 0, galerias: 0, videos: 0, mapas: 0, protagonistas: [], dataEvento: null, suspeitos: new Set(),
  };
  const { dict } = opts;

  // protagonistas, pela ordem em que aparecem no convite:
  // título "A & B" > base de dados > nomes sozinhos em títulos ("Ana" / "&" / "Carlos") > título da página
  const first = (s: string) => norm(s.trim().split(/\s+/)[0] ?? '');
  const isKnown = (w: string) => /^\p{L}{3,}$/u.test(w) && dict.firstNames.has(norm(w));
  let protagonists: string[] = [];
  for (const html of textsOf(doc)) {
    const pair = coupleNames(plainText(html), dict.generic);
    if (pair) { protagonists = pair.map(first); break; }
  }
  if (!protagonists.length) {
    // da base de dados só os nomes que aparecem mesmo no convite (a página pode ser de outro evento)
    const words = new Set((textsOf(doc).map(plainText).join(' ').match(/\p{L}+/gu) ?? []).map(norm));
    protagonists = (opts.protagonists ?? []).map(first).filter((n) => n.length >= 3 && words.has(n) && !NOT_NAMES.has(n));
  }
  if (!protagonists.length) {
    for (const html of textsOf(doc)) {
      const words = plainText(html).split(' ');
      if (words.length <= 2 && isKnown(words[0]) && !protagonists.includes(norm(words[0]))) protagonists.push(norm(words[0]));
      if (protagonists.length === 2) break;
    }
  }
  if (!protagonists.length) {
    // aniversários: o nome sozinho num título, repetido (capa e secção). "Telma" / "Telma"
    const alone = new Map<string, number>();
    for (const html of textsOf(doc)) {
      const t = plainText(html);
      if (!/^\p{Lu}[\p{L}'’-]{2,}$/u.test(t)) continue; // "Telma" e "TELMA" contam como o mesmo
      const n = norm(t);
      if (dict.generic.has(n) || NOT_NAMES.has(n) || PLACE_WORDS.has(n)) continue;
      alone.set(n, (alone.get(n) ?? 0) + 1);
    }
    const repeated = [...alone].filter(([, c]) => c >= 2).sort((a, b) => b[1] - a[1]);
    if (repeated.length) protagonists = [repeated[0][0]];
  }
  if (!protagonists.length && opts.sourceTitle) {
    const pair = coupleNames(plainText(opts.sourceTitle), dict.generic);
    if (pair) protagonists = pair.map(first);
    else {
      const single = opts.sourceTitle.split(/[\s_-]+/).find(isKnown);
      if (single) protagonists = [norm(single)];
    }
  }
  const who: DocNames = { protagonists };
  report.protagonistas = protagonists;
  // os nomes deste convite contam como nomes, mesmo que sejam palavras comuns noutros
  const localDict: NameDictionary = { ...dict, names: new Set([...dict.names, ...protagonists]), people: new Set([...dict.people, ...protagonists]), generic: new Set([...dict.generic].filter((w) => !protagonists.includes(w))) };

  const dbDate = opts.eventDate ? opts.eventDate.slice(0, 10).split('-').map(Number) : null;
  // a data escrita no convite primeiro: várias páginas do WordPress são partilhadas por vários eventos,
  // por isso o evento da base de dados (encontrado pelo endereço) pode não ser o deste convite
  const ev: EventDate | null = mainDate(doc) ?? (dbDate ? { y: dbDate[0], m: dbDate[1], d: dbDate[2] } : null);
  report.dataEvento = ev ? `${ev.y}-${String(ev.m).padStart(2, '0')}-${String(ev.d).padStart(2, '0')}` : null;

  const anonText = (text: string, ctx: TextContext = textContext(text), dateOnly = false) => {
    let t = ev ? replaceDates(text, ev, report, dateOnly) : text;
    t = replaceNumbers(t, report);
    return replaceNames(t, localDict, who, report, ctx);
  };
  const anonHtml = (source: string) => {
    // &nbsp; como carácter: as datas e os nomes procuram-se com \s, que o inclui
    const html = source.replace(/&nbsp;/g, ' ');
    const plain = plainText(html);
    const ctx = textContext(plain);
    // título só com os nomes: passa a variável inteira, mantendo as tags à volta
    const pair = coupleNames(plain, localDict.generic);
    if (pair && protagonists.length >= 2 && pair.every((s) => protagonists.includes(norm(s.split(/\s+/)[0])))) {
      const m = /^((?:\s*<[^>]+>)*)([\s\S]*?)((?:<\/[^>]+>\s*)*)$/.exec(html)!;
      report.nomes += 2;
      return `${m[1]}{{protagonistas}}${m[3]}`;
    }
    const dateOnly = isDateOnly(plain);
    let out = mapText(html, (t) => anonText(t, ctx, dateOnly));
    if (ev) out = out.replace(new RegExp(`${WEEKDAY_RE.source}(?=(?:[\\s,.|–-]|&nbsp;|<[^>]+>)*\\{\\{evento\\.(?:data|dia|diaNum)\\}\\})`, 'giu'), () => '{{evento.diaSemana}}');
    return stripLinks(out);
  };
  // ligações (telefone, email, redes sociais) deixam de apontar para a pessoa
  const stripLinks = (html: string) =>
    html.replace(/(<a\b[^>]*\bhref=)("[^"]*"|'[^']*')/gi, (_m, a, href: string) => {
      if (/^["']#/.test(href)) return `${a}${href}`;
      report.ligacoes++;
      return `${a}"#"`;
    });

  const ours = new Set([...Object.values(opts.assetMap), opts.placeholders.photo, opts.placeholders.background]);
  const image = (url: string, kind: 'photo' | 'background'): string => {
    if (!IMAGE_URL_RE.test(url) || ours.has(url)) return url;
    const cls = opts.images[url];
    // SVG são ilustrações (nunca fotografias): ficam, copiadas quando possível
    if (cls === 'neutra' || (!cls && /\.svg(\?|$)/i.test(url))) {
      const copied = opts.assetMap[url];
      if (copied) { report.imagensCopiadas++; return copied; }
      return url;
    }
    if (cls === 'pessoal') report.imagensPessoais++;
    else report.imagensIndisponiveis++;
    return kind === 'photo' ? opts.placeholders.photo : opts.placeholders.background;
  };
  // percorre estilos/props e troca todos os URLs de imagem
  const walkImages = <T>(value: T, kind: 'photo' | 'background'): T => {
    if (typeof value === 'string') return image(value, kind) as T;
    if (Array.isArray(value)) return value.map((v) => walkImages(v, kind)) as T;
    if (value && typeof value === 'object') {
      return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, walkImages(v, kind)])) as T;
    }
    return value;
  };

  const removed: string[] = [];
  for (const node of Object.values(doc.nodes) as Node[]) {
    if (node.name) node.name = anonText(node.name);
    node.style = walkImages(node.style, 'background');
    switch (node.type) {
      case 'text':
        node.props.html = anonHtml(node.props.html);
        break;
      case 'button':
        node.props.label = anonText(node.props.label);
        node.props.action = anonymizeAction(node.props.action, report, anonText);
        break;
      case 'image':
        node.props.src = image(node.props.src, 'photo');
        node.props.alt = '';
        if (node.props.action) node.props.action = anonymizeAction(node.props.action, report, anonText);
        break;
      case 'icon':
        if (node.props.action) node.props.action = anonymizeAction(node.props.action, report, anonText);
        break;
      case 'container':
        if (node.props.action) node.props.action = anonymizeAction(node.props.action, report, anonText);
        // títulos do acordeão ("Declaração da …")
        if (node.props.accordion) node.props.accordion = { ...node.props.accordion, titles: node.props.accordion.titles.map((t) => anonText(t)) };
        break;
      case 'decoration':
        // uma decoração é transparente e tem o tamanho da imagem: a fotografia de exemplo
        // ficaria uma caixa opaca enorme. Uma decoração pessoal (casal recortado, monograma) sai.
        if (node.props.src) {
          const src = image(node.props.src, 'photo');
          if (src === opts.placeholders.photo) removed.push(node.id);
          else node.props.src = src;
        }
        // SVG embutido (às vezes com HTML à volta, vindo de widgets HTML): sem ligações nem contactos
        if (node.props.svg) node.props.svg = stripLinks(mapText(node.props.svg, (t) => replaceNumbers(t, report)));
        break;
      case 'gallery':
        node.props = { ...node.props, source: 'evento', images: [] };
        report.galerias++;
        break;
      case 'video':
        if (node.props.url) report.videos++;
        node.props.url = '';
        break;
      case 'map':
        node.props = { ...node.props, source: 'evento', query: undefined };
        report.mapas++;
        break;
      case 'countdown':
        node.props.target = 'evento';
        break;
      case 'rsvp':
      case 'guestbook':
        node.props.title = anonText(node.props.title);
        break;
      default:
        break;
    }
    node.props = walkImages(node.props, node.type === 'image' || node.type === 'decoration' ? 'photo' : 'background');
  }
  for (const id of removed) {
    const parent = doc.nodes[id].parent;
    delete doc.nodes[id];
    const p = parent ? doc.nodes[parent] : null;
    if (p && 'children' in p) p.children = p.children.filter((c) => c !== id);
    doc.root = doc.root.filter((c) => c !== id);
  }
  report.decoracoesRemovidas = removed.length;
  doc.page.background = walkImages(doc.page.background, 'background');
  doc.meta.title = opts.title;
  return { doc, report };
}
