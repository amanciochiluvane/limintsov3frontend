// Convites de aniversário do Elementor no pacote Thousand Things: os nós de cada um (ver padrao.ts).
// É uma só pessoa (o 1.º protagonista do painel) e a idade não fica escrita: o painel não a tem.
import type { Style } from '../../../src/convite/documento/schema';
import { no } from './doc';
import { FOTOS, padrao, type Config } from './padrao';

// o fundo da página destes convites (estava no CSS do tema, fora da página do Elementor)
const FUNDO = 'html{background:linear-gradient(135deg,#F9C2D8,#C2E4F9,#F9E4C2,#C2F9D8,#D8C2F9)!important;background-size:400% 400%!important;animation:gradientBG 15s ease infinite}\n@keyframes gradientBG{0%{background-position:0% 50%}50%{background-position:100% 50%}100%{background-position:0% 50%}}';
const COM_FUNDO = /docinho|gratidao|cha|elegante/;

const aniversario = (c: Config) => padrao({
  ...c,
  pacoteId: 18,
  tipo: 'aniversario',
  categoria: 'Aniversário',
  css: [COM_FUNDO.test(c.slug) ? FUNDO : '', c.css].filter(Boolean).join('\n'),
  depois: (d, img) => {
    for (const n of Object.values(d.doc.nodes)) {
      if (n.type !== 'guestbook' || n.props.mode === 'messages') continue;
      n.props.messageLabel = 'Por favor, digite uma mensagem de felicitação para o(a) aniversariante. *';
    }
    c.depois?.(d, img);
  },
});

/** A agenda num cartão, como em Ercília e Jherson. */
const CARTAO: Config['programa'] = {
  em: 'e9e6993d', sai: ['e1febb91'],
  ordem: ['data', 'traco', 'momento', 'hora', 'separador', 'local', 'mapa'],
  amostras: { item: 'e1febb91', data: 'e595ad72', traco: 'e84b8ab8', momento: 'e3a10ba9', hora: 'e48516e0', separador: 'e2551705', local: 'e021ad6b', mapa: 'e0bcf697' },
};

const nomeBianca: Style = { color: '#2F8F9D', fontFamily: 'Fredoka', fontSize: 40, fontWeight: 700, lineHeight: 1, textAlign: 'center' };

export const ANIVERSARIOS = [
  aniversario({
    wpId: 22480, slug: 'thousand-docinho', nome: 'Docinho',
    casal: [], datas: [['e3a8f7b3', ' • ']],
    nomes: [['e73b6fe3'], []],
    programa: {
      em: 'e4e66192', sai: ['e4de8fc3', 'e8cc591b', 'ef908fa7', 'e6ef9c03', 'ed46f468', 'ed6ad26d', 'e8a004d1'],
      ordem: ['traco', 'momento', 'data', 'hora', 'separador', 'local', 'mapa'],
      amostras: { traco: 'e4de8fc3', momento: 'e8cc591b', data: 'e8cc591b', hora: 'e8cc591b', separador: 'ef908fa7', local: 'e6ef9c03', mapa: 'e8a004d1' },
    },
    textos: {
      e98455a5: 'Reviva connosco os momentos especiais da {{protagonista1}}, do mês 1 ao 11.',
      ec3068cd: 'Debaixo do Arco-íris nossa pequena estrela {{protagonista1}} está fazendo 1 aninho! Você está convidado para um dia mágico para celebrar seu primeiro ano de vida. Venha viver momentos de risos, cores e memórias inesquecíveis conosco. Quem sabe até encontramos um unicórnio ou dois!',
      e2c183df: 'Olá titios e amiguinhos! Eu sou a {{protagonista1}} e estou contando os dias... falta bem pouquinho para o meu 1º aninho! Quero muito que vocês venham comemorar comigo, vai ser um dia cheio de sorrisos, cores e brincadeiras!',
    },
    monogramas: [
      { no: 'e5dce520', html: '{{protagonista1}}<br><span style="font-size:15px;letter-spacing:1px">IS TURNING 1</span>', estilo: nomeBianca },
      { no: 'eeab79f5', html: '{{protagonista1}}<br><span style="font-size:13px;letter-spacing:1px">IS TURNING 1</span>', estilo: { ...nomeBianca, fontSize: 32 } },
    ],
    remover: ['eb43fcf3'],
    fotos: { eff7e7c2: 'bebe', eb48a3dd: 'bebe', eaa68f15: 'baloes', e408357d: 'bebe' },
    ancoras: { evento: 'e071fc3b', rsvp: 'ea53dd1d', casal: 'e006678e' },
    depois: (d, img) => {
      // o carrossel "Mês 01..." tinha as fotos da bebé: passa a galeria do evento
      d.remove('e7b98eed');
      d.insert(no('egaleria-fotos', 'gallery', { source: 'evento', images: [], layout: 'carousel', columns: 1 }, { desktop: { width: '100%', maxWidth: 420, alignSelf: 'center', gap: 10 } }), { into: 'e7b59599' });
      d.ancora('e7b59599', 'galeria');
      d.ancora('e9240835', 'inicio');
      d.get<'icon'>('e7d473fa-i').props.action = { kind: 'scroll', target: 'inicio' };
      d.css.push(
        // o CSS do original punha as bolas pastel por cima do fundo da capa: a foto fica à frente
        `.inv-n-eff7e7c2{background:linear-gradient(#FFFFFF00 240px,#FFFFFF 360px),url("${img(FOTOS.bebe, 1200)}") center top/125% auto no-repeat,#FFFFFF!important}`,
        '.inv-n-eff7e7c2::before{display:none}',
        '.inv-n-eeab79f5-t{width:100%}',
        '.inv-n-edb4e461{margin-top:16px!important}',
        '.inv-n-e4228ccd{font-size:30px!important}',
      );
    },
  }),
  aniversario({
    wpId: 50026, slug: 'thousand-gratidao', nome: 'Gratidão',
    casal: [], datas: [],
    nomes: [['e0994345', 'e2d9fdc9', 'e493c18f'], []],
    declaracoes: [['eca03038', 1]],
    programa: {
      em: 'e2d5eb04', sai: ['efb2e4e2', 'ea895d70', 'ea5d5774', 'e8ab0aa5', 'e43c4895'],
      ordem: ['momento', 'local', 'mapa', 'hora'],
      amostras: { momento: 'efb2e4e2', local: 'ea895d70', mapa: 'ea5d5774', hora: 'e43c4895' },
    },
    textos: {
      e1ecee56: '<span style="text-transform:capitalize">{{evento.mes}}</span> {{evento.ano}}',
      e9ab846b: '<p>Você é convidado(a) para esta celebração muito especial! Será um momento de alegria, carinho e boas memórias, partilhado com pessoas especiais.</p>',
    },
    calendario: { depois: 'e1ecee56', cor: '#C9A77C', corFonte: '#111111' },
    novaGaleria: { antes: 'e5d57b4a', titulo: 'ec6d01ff', texto: 'Galeria' },
    remover: ['eb43fcf3', 'e1fcd2e1'],
    fotos: { eff7e7c2: 'pretoBaloes', ecfdbf25: 'pretoBaloes', ead1de98: 'mulherBaloes', e9a32fbb: 'lounge', e5d57b4a: 'pretoBaloes' },
    ancoras: { evento: 'e7b59599', rsvp: 'eae20002', casal: 'e908116c' },
    logo: 'ee90eefa',
    css: [
      '.inv-n-e3f98b29{background:#C9A77C!important}',
      '.inv-n-eprograma .inv-programa-momento{color:#fff!important}',
      '.inv-n-eprograma .inv-programa-local,.inv-n-eprograma .inv-programa-hora{color:#fff!important}',
      '.inv-n-eprograma .inv-programa-local::before{content:"Local do evento:";display:block;font-size:.8em;font-weight:700;text-transform:none;margin-bottom:4px}',
      '.inv-n-eprograma .inv-programa-hora::before{content:"Horário:";display:block;font-size:.8em;font-weight:700;margin-bottom:4px}',
    ].join('\n'),
  }),
  aniversario({
    wpId: 11101, slug: 'thousand-ouro', nome: 'Ouro',
    casal: [], datas: [],
    nomes: [['eb02c443', 'eea64930', 'edab1f8d'], []],
    declaracoes: [['eca03038', 1]],
    programa: CARTAO,
    textos: {
      e9331bc2: 'Hello', e340e30a: 'Hello', e94b877b: 'Olá',
      e9ab846b: '<p>Nesta celebração de aniversário, decidi comemorar este momento com aqueles que muito amo. Por favor, vide a seguinte agenda:</p>',
      e492746f: '<p>Por favor, confirme a sua presença através do formulário abaixo.</p>',
    },
    novoRsvp: { depois: 'e492746f', cor: '#FFFFFF' },
    novaGaleria: { antes: 'e9e1ec64', titulo: 'e61b4cfc', texto: 'Galeria' },
    remover: ['eb3f6d15', 'eb43fcf3'],
    depois: (d) => { d.get<'button'>('e8f4c1d9').props.action = { kind: 'url', href: 'https://br.pinterest.com/dianegottsman/black-tie-men-women/', newTab: true }; },
    css: [
      '.inv-n-ersvp,.inv-n-ersvp .inv-rsvp-title,.inv-n-ersvp .guest-instruction{color:#FFFFFF!important}',
      '.inv-n-ersvp .inv-rsvp-btn{background:#DCB349!important;color:#000000!important;opacity:1!important}',
      '.inv-n-ersvp .inv-rsvp-btn + .inv-rsvp-btn{background:#FFFFFF!important}',
      '.inv-guestbook-msg{background:#FFFFFF!important}.inv-guestbook-msg blockquote{color:#222222!important}.inv-guestbook-msg figcaption{color:#555555!important}',
    ].join('\n'),
    fotos: { eff7e7c2: 'lounge', e9240835: 'lounge', e2a37ce9: 'leopardo', eaa68f15: 'lounge', e408357d: 'mulherBaloes', e9e1ec64: 'lounge' },
    ancoras: { evento: 'e7b59599', rsvp: 'ea53dd1d', casal: 'e908116c' },
    logo: 'ee90eefa',
  }),
  aniversario({
    wpId: 13946, slug: 'thousand-rosas', nome: 'Rosas',
    casal: [], datas: [],
    nomes: [['e5002a88', 'eea64930', 'edab1f8d'], []],
    declaracoes: [['eca03038', 1]],
    // o original não tinha agenda: entra uma, com o estilo da secção seguinte
    antes: (d) => {
      const base = d.get('e1f335a4');
      d.insert(no('eagenda', 'section', { contentWidth: 'boxed' }, { desktop: { direction: 'column', align: 'center', gap: 20, padding: [60, 25, 60, 25], background: base.style.desktop.background ?? { kind: 'color', color: '#FFFFFF' } }, ...(base.style.mobile?.background ? { mobile: { background: base.style.mobile.background } } : {}) }, { children: [] } as never), { before: 'e1f335a4' });
      const t = d.get('e690cec4');
      d.insert(no('eagenda-titulo', 'text', { html: 'Agenda', tag: 'h2' }, t.style, { animation: t.animation }), { into: 'eagenda' });
    },
    programa: {
      em: 'eagenda', sai: [],
      ordem: ['momento', 'data', 'hora', 'separador', 'local', 'mapa'],
      amostras: { momento: 'e690cec4', data: 'eda59ca8', hora: 'eda59ca8', local: 'eda59ca8' },
    },
    textos: {
      e93e2d16: '{{evento.diaNum}} de <span style="text-transform:uppercase">{{evento.mes}}</span>',
      e9331bc2: 'Hello', e94b877b: 'Hello', e4f6911f: 'Anos de gratidão', efc41bbe: 'Anos de gratidão', ef0cb44e: 'Anos de gratidão',
      e61b4cfc: 'Com gratidão no coração',
      e3a4553b: 'Com Amor, {{protagonista1}}!',
    },
    mover: [['eb3f6d15', 'ed978211']],
    novoRsvp: { depois: 'e176fc9c' },
    novaGaleria: { antes: 'e9e1ec64', titulo: 'e0fb89f9', texto: 'Galeria' },
    remover: ['eb43fcf3', 'e1f335a4'],
    css: [
      '.inv-n-eprograma .inv-programa-mapa-btn{background:#FFFFFF;color:#C9A77C;border-radius:999px;padding:8px 22px;font-size:12px;letter-spacing:2px}',
      '.inv-n-eprograma .inv-programa-sep{color:#FFFFFF}',
      '.inv-guestbook-msg{background:#FFFFFF!important}.inv-guestbook-msg blockquote{color:#222222!important}.inv-guestbook-msg figcaption{color:#555555!important}',
    ].join('\n'),
    fotos: { eff7e7c2: 'mulherBaloes', e9240835: 'mulherBaloes', e2a37ce9: 'mulherBaloes', eaa68f15: 'pretoBaloes', e73c6f62: 'mesaFesta', e9e1ec64: 'brinde' },
    ancoras: { evento: 'eagenda', rsvp: 'ea53dd1d', casal: 'e908116c' },
    logo: 'ee90eefa',
  }),
  aniversario({
    wpId: 46276, slug: 'thousand-cha', nome: 'Chá',
    casal: [], datas: [],
    nomes: [['edaac275', 'eea64930', 'edab1f8d'], []],
    declaracoes: [['eca03038', 1]],
    programa: {
      em: 'e3f98b29', sai: ['ebe3cb91', 'e8fbc395', 'e70a6255'],
      ordem: ['hora', 'momento', 'local', 'mapa'],
      amostras: { mapa: 'e33c3f5a' },
    },
    novaGaleria: { antes: 'e9e1ec64', titulo: 'e9d5ebc7', texto: 'Galeria' },
    remover: ['eb43fcf3'],
    fotos: { eff7e7c2: 'leopardo', e9240835: 'leopardo', e2a37ce9: 'leopardo', eaa68f15: 'pretoBaloes', e408357d: 'lounge', e9e1ec64: 'leopardo' },
    ancoras: { evento: 'e7b59599', rsvp: 'e9d3b033', casal: 'e908116c' },
    logo: 'ee90eefa',
    // a linha do tempo do original: a hora ao alto, à esquerda de cada momento
    css: [
      '.inv-n-e3f98b29{background:#CFCFCF!important}',
      '.inv-guestbook-msg{background:#FFFFFF!important}.inv-guestbook-msg blockquote{color:#222222!important}.inv-guestbook-msg figcaption{color:#555555!important}',
      '.inv-n-ed84e644{color:#FFFFFF!important;text-shadow:0 1px 6px rgba(0,0,0,.6)}',
      '.inv-n-eprograma .inv-programa-item{display:grid;grid-template-columns:30px 1fr;column-gap:12px;justify-items:start;text-align:left;border-bottom:1px solid rgba(0,0,0,.2);padding-bottom:12px}',
      '.inv-n-eprograma .inv-programa-hora{grid-row:1 / span 3;writing-mode:vertical-rl;transform:rotate(180deg);font:700 14px "Josefin Sans",sans-serif;text-align:center;align-self:center;color:#111}',
      '.inv-n-eprograma .inv-programa-momento{font:600 15px "Josefin Sans",sans-serif;text-transform:uppercase;color:#111;text-align:left}',
      '.inv-n-eprograma .inv-programa-local{font:400 13px "Josefin Sans",sans-serif;color:#333;text-align:left;max-width:100%}',
    ].join('\n'),
  }),
  aniversario({
    wpId: 42102, slug: 'thousand-elegante', nome: 'Elegante',
    casal: [], datas: [],
    nomes: [['eb02c443', 'eea64930', 'edab1f8d'], []],
    apelidos: ['e6835a84'],
    programa: CARTAO,
    novaGaleria: { antes: 'ee0ea5cf', titulo: 'e0fb89f9', texto: 'Galeria' },
    remover: ['eb43fcf3'],
    css: '.inv-n-e9331bc2,.inv-n-eb02c443{color:#FFFFFF!important;text-shadow:0 1px 6px rgba(0,0,0,.6)}',
    fotos: { eff7e7c2: 'homemBege', e9240835: 'homemCouro', e2a37ce9: 'homemBege', e408357d: 'homemCouro' },
    ancoras: { evento: 'e7b59599', rsvp: 'ea53dd1d', casal: 'e908116c' },
    logo: 'ee90eefa',
  }),
];
