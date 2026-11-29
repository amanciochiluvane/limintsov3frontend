// Convites de casamento do Elementor no catálogo Diamond: os nós de cada um (ver padrao.ts).
// Ficam como no original, ligados ao painel; o vídeo dos noivos é opcional e entra pelo editor.
import type { Style } from '../../../src/convite/documento/schema';
import { Doc, no } from './doc';
import { FOTOS, padrao, type Config } from './padrao';

const PINTEREST = 'https://br.pinterest.com/dianegottsman/black-tie-men-women/';

/** Além da receita comum: as famílias sem apelidos e os botões de sugestões de vestuário (o anonimizador tira as ligações). */
const diamond = ({ links, ...c }: Config & { links?: Record<string, string> }) => padrao({
  ...c,
  pacoteId: 25,
  depois: (d, img) => {
    for (const n of Object.values(d.doc.nodes)) {
      if (n.type !== 'text') continue;
      n.props.html = n.props.html.replace(
        /(fam[ií]lias)(?:\s|&nbsp;|<[^>]+>|\bde\b)*[A-ZÀ-Ú](?:[^,<]|<[^>]+>|&amp;)*?(?=\s*(?:,|t[êe]m\b|sob\b|convidam\b))/,
        '$1 Apelido e Apelido',
      );
    }
    for (const [id, href] of Object.entries(links ?? {})) d.get<'button'>(id).props.action = { kind: 'url', href, newTab: true };
    c.depois?.(d, img);
  },
});

const ANCORAS = { evento: 'ea0e5ac9', rsvp: 'e26759d84', casal: 'e79811504' };

/** Os dois cartões do programa, com o dia, o momento, a hora e o local (a maioria destes convites). */
const CARTOES = {
  em: 'e361b7bb',
  sai: ['ef8dca62', 'ef01796f'],
  ordem: ['cabecalho', 'data', 'traco', 'momento', 'hora', 'separador', 'local', 'mapa'] as Config['programa']['ordem'],
  amostras: { item: 'ef8dca62', interior: 'e151f9ad', cabecalho: 'e2799640', data: 'ea5e335e', traco: 'e3798eab', momento: 'e67f77cf', hora: 'e5e29b8e', separador: 'ef9b85ed', local: 'e4ac6c62', mapa: 'e5a85c7d' },
};

/** O padrão do cartão da agenda repete-se por todo o cartão. */
const padraoAgenda = (d: Doc) => {
  const b = d.get('e4e27811').style.mobile?.background;
  if (b?.kind === 'image') d.style('e4e27811', 'mobile', { background: { ...b, repeat: true } });
};

const iniciais = (estilo: Style, css?: string) => ({ estilo: { textAlign: 'center', ...estilo } as Style, css });

export const DIAMOND = [
  diamond({
    wpId: 34392, slug: 'diamond-promessa', nome: 'Promessa',
    casal: ['e9605565', 'efa7f738'], datas: [['e49e5513', '.'], ['efe98da3', ' • ']],
    nomes: [['ec5d7439'], ['e1e306e1']], apelidos: ['e4866af3', 'e4d9aeae'],
    programa: {
      em: 'e842f316', sai: ['e4e27811', 'ea975435'],
      ordem: ['data', 'icone', 'momento', 'hora', 'separador', 'local', 'mapa'],
      amostras: { item: 'e4e27811', data: 'e803314f', icone: 'eb0079ba', momento: 'edd767bd', hora: 'ed5cf4c5', separador: 'efb32d96', local: 'e1b8ca5a', mapa: 'e3a737e9' },
      icones: [['', 'eb0079ba']],
    },
    presentes: {
      contas: { em: 'e70df803', sai: ['ef5b7beb'], cartao: 'e5265408', logo: 'e738a5d8', tipo: 'e932fcf6', linha: 'e6369230' },
      esconder: ['e306fd38'],
    },
    mensagens: { em: 'ed427681', formulario: 'e415beec' },
    monogramas: [{ no: 'eba029a2', ...iniciais({ color: '#FFFFFF', fontFamily: 'Philosopher', fontSize: 34 }) }],
    remover: ['e5df9a13'],
    textos: { ec3dfe83: 'Nome Apelido<br>e de<br>Nome Apelido' },
    links: { e26fa8ff: PINTEREST },
    // o fundo tinha as iniciais daquele casal
    cssSem: /cen-fundo/,
    fotos: { efb4a10b: 'jardimRetrato', eb8df5d7: 'beijoFlores', e84102b0: 'ramoCasal', e27abc17: 'jardimPaisagem' },
    ancoras: { evento: 'e56722c8', rsvp: 'e2d12ba22', casal: 'ee833699' },
    novaGaleria: { antes: 'e27abc17', titulo: 'ecab2bb9' },
    logo: 'ed97153b',
  }),
  diamond({
    wpId: 9526, slug: 'diamond-embarque', nome: 'Embarque',
    casal: ['ebe6278c'], datas: [['e1bf577d', '.']],
    nomes: [['e688c604'], ['e7f9c9aa']],
    declaracoes: [['e318d521', 1], ['e7f91845', 2]],
    programa: {
      em: 'e361b7bb', sai: ['e0cb62a1'],
      ordem: ['momento', 'data', 'hora', 'separador', 'local', 'mapa'],
      amostras: { mapa: 'ecd124a4' },
    },
    presentes: { botoes: [{ no: 'e7557c01', mostra: 'tudo' }] },
    mensagens: { em: 'eb6749bd', formulario: 'ecb0acd6' },
    contagem: ['ed215689', 'eb02c84c'],
    monogramas: [{ no: 'eb7400d5', html: '{{protagonistas.iniciais}}<br><span style="font-size:18px;font-family:Josefin Sans;letter-spacing:1px">airlines</span>', ...iniciais({ color: '#C9A227', fontFamily: 'Philosopher', fontSize: 44, lineHeight: 1 }, 'margin:36px auto 194px') }],
    remover: ['ef24bcdf', 'eccdbad4', 'e652fccf', 'ea18e42c'],
    fotos: { e54447133: 'fatoBranco', e1d3c393: 'rosa', eb02c84c: 'jardimRetrato' },
    ancoras: ANCORAS,
    galeria: { no: 'e254d1b4', seccao: 'e1f352354', esconder: [] },
    logo: 'eb79a676',
    depois: (d, img) => {
      // o anel é o botão que abre o convite
      d.get<'container'>('ecc21966').props.action = { kind: 'open' };
      d.css.push('.inv-n-ecc21966{cursor:pointer}');
      // o cartão de embarque era uma imagem com os dados daquele casal: agora é desenhado e vem do painel
      const aviao = d.get('e9ee5591');
      if (aviao.type === 'icon') d.get<'program'>('eprograma').props.separatorIcon = aviao.props.svg;
      const t = '.inv-n-eprograma';
      d.css.push(
        `${t} .inv-programa-item{background:#fff;border:4px dashed #D0B577;padding:18px 14px 0;gap:6px!important;align-items:stretch;text-align:left;overflow:hidden}`,
        `${t} .inv-programa-item::before{content:"";display:block;height:42px;width:62%;margin:0 auto 12px;background:repeating-linear-gradient(90deg,#000 0 2px,transparent 2px 4px,#000 4px 5px,transparent 5px 9px)}`,
        `${t} .inv-programa-item::after{content:"CLASSE EXECUTIVA  •  ROTEIRO DE VOO";display:block;margin:12px -14px 0;padding:10px;background:#D0B577;color:#fff;font:700 11px 'Josefin Sans',sans-serif;letter-spacing:1px;text-align:center}`,
        `${t} .inv-programa-momento{color:#D0B577;font:700 15px 'Josefin Sans',sans-serif;text-transform:uppercase;text-align:left}`,
        `${t} .inv-programa-dia,${t} .inv-programa-hora{color:#000;font:700 14px 'Josefin Sans',sans-serif;text-align:left}`,
        `${t} .inv-programa-sep{color:#000;margin:8px 0}`,
        `${t} .inv-programa-sep>span{width:26px;height:26px;flex:none}`,
        `${t} .inv-programa-mapa-btn{align-self:center;width:88%;box-sizing:border-box;margin:8px auto 0!important}`,
        `${t} .inv-programa-sep::before{content:"NOIVOS";border:0!important;flex:1;font:800 15px 'Josefin Sans',sans-serif}`,
        `${t} .inv-programa-sep::after{content:"CASADOS";border:0!important;flex:1;text-align:right;font:800 15px 'Josefin Sans',sans-serif}`,
        `${t} .inv-programa-local{color:#000;font:800 15px 'Josefin Sans',sans-serif;text-align:left;max-width:100%}`,
        `${t} .inv-programa-local::before{content:"LOCAL DE PARTIDA";display:block;color:#D0B577;font-size:11px}`,
        '.inv-n-edeclaracao1,.inv-n-edeclaracao2{background:#D0B577;border-radius:10px;padding:16px}',
        '.inv-n-edeclaracao1 .inv-declaracao-aspas,.inv-n-edeclaracao2 .inv-declaracao-aspas{display:none}',
        '.inv-n-edeclaracao1 *,.inv-n-edeclaracao2 *{color:#fff!important}',
      );
      // "Save the Date" era uma imagem com a data
      const foto = { kind: 'image', src: img(FOTOS.beijoFormal, 1600), size: 'cover', position: 'center center', repeat: false, overlayGradient: { angle: 180, stops: [{ color: 'rgba(0,0,0,.2)', at: 40 }, { color: 'rgba(0,0,0,1)', at: 92 }] } } as const;
      d.style('ec588c40', 'desktop', { background: foto });
      d.style('ec588c40', 'mobile', { background: foto, justify: 'space-between', padding: [60, 0, 110, 0] });
      const claro = { color: '#FFFFFF', textAlign: 'center', fontFamily: 'Philosopher' } as const;
      d.insert(no('esavedate', 'text', { html: 'SAVE <em>the</em> DATE', tag: 'p' }, { desktop: { ...claro, fontSize: 30, letterSpacing: 6 } }), { into: 'ec588c40', at: 0 });
      d.insert(no('esavedata', 'text', { html: '{{evento.diaNum}} • {{evento.mesNum}} • {{evento.ano}}', tag: 'p' }, { desktop: { ...claro, fontSize: 22, letterSpacing: 2 } }), { into: 'ec588c40', at: 1 });
    },
  }),
  diamond({
    wpId: 30351, slug: 'diamond-bencao', nome: 'Bênção',
    casal: [], datas: [['e9d33cec', '. ']],
    nomes: [['e688c604'], ['e7f9c9aa']],
    declaracoes: [['e4779f0d', 1], ['e3928472', 2]],
    programa: { ...CARTOES, sai: [...CARTOES.sai], fotosItem: ['maosPeito', 'anelPerto'] },
    felicitacoes: { botoes: ['e30a8a71'] },
    monogramas: [{ no: 'eb418d43', html: '{{protagonistas}}', ...iniciais({ color: '#FFFFFF', fontFamily: 'Great Vibes', fontSize: 44, lineHeight: 1.1 }) }],
    contagem: ['ed215689', 'eb02c84c'],
    remover: ['ef24bcdf'],
    links: { ea4f4817: PINTEREST },
    fotos: { e5b7869a3: 'sentados', e54447133: 'chapeu', eb02c84c: 'abraco', ec588c40: 'fatoBranco' },
    ancoras: ANCORAS,
    galeria: { no: 'e254d1b4', seccao: 'e1f352354' },
    logo: 'eb79a676',
  }),
  diamond({
    wpId: 26041, slug: 'diamond-cantares', nome: 'Cantares',
    casal: ['eff2e96f', 'e32a53d2'], datas: [['ea5c48e7', '.'], ['e577708ac', ' • ']],
    nomes: [['eca96f01'], ['e7f9c9aa']],
    programa: { ...CARTOES, sai: [...CARTOES.sai], fotosItem: ['maosPeito', 'parede'] },
    presentes: { botoes: [{ no: 'e5078719', mostra: 'tudo' }], esconder: ['e3a74db2'] },
    felicitacoes: { botoes: ['e30a8a71'] },
    links: { e5778bfa: 'https://pin.it/5JYSvZzhP' },
    contagem: ['ed215689', 'eb02c84c'],
    remover: ['ef24bcdf', 'ef33c678'],
    fotos: { e5b7869a3: 'paredeBranca', e54447133: 'fatoAzul', ec8b6f34: 'testa', e6bdf684: 'rir', eb02c84c: 'casual', ec588c40: 'maosPeito' },
    ancoras: ANCORAS,
    galeria: { no: 'e254d1b4', seccao: 'e1f352354' },
    logo: 'eb79a676',
  }),
  diamond({
    wpId: 36965, slug: 'diamond-miragem', nome: 'Miragem',
    casal: [], datas: [['e9d33cec', '. ']],
    nomes: [['e688c604'], ['e7f9c9aa']],
    declaracoes: [['e4779f0d', 1], ['e3928472', 2]],
    programa: { ...CARTOES, sai: [...CARTOES.sai], fotosItem: ['jardimPaisagem', 'beijoFlores'] },
    presentes: { botoes: [{ no: 'e5078719', mostra: 'tudo' }], esconder: ['e3a74db2'] },
    felicitacoes: { botoes: ['e30a8a71'] },
    monogramas: [{ no: 'eb418d43', html: '{{protagonistas}}', ...iniciais({ color: '#111111', fontFamily: 'Great Vibes', fontSize: 44, lineHeight: 1.1 }) }],
    textos: { eb53a7d9: '<span style="text-transform:capitalize">{{evento.mes}}</span> {{evento.ano}}' },
    calendario: { depois: 'ebf78a20', cor: '#FF0000' },
    contagem: ['ed215689', 'eb02c84c'],
    remover: ['ef24bcdf'],
    fotos: { e5b7869a3: 'rochas', e54447133: 'jardimPaisagem', eb02c84c: 'fatoAzul', ec588c40: 'beijoFormal' },
    ancoras: ANCORAS,
    galeria: { no: 'e254d1b4', seccao: 'e1f352354' },
    logo: 'eb79a676',
    // o padrão de fundo eram os nomes do casal repetidos
    cssSem: /karinajay-title/,
    depois: (d) => {
      const t = d.get<'text'>('e5e5a4b0');
      t.props.html = t.props.html.replace(/Nome(?=(?:<[^>]+>|\s)*:)/, 'Mulheres');
    },
  }),
  diamond({
    wpId: 25717, slug: 'diamond-elo', nome: 'Elo',
    casal: ['eff2e96f', 'e32a53d2'], datas: [['ea5c48e7', '.'], ['e577708ac', ' • ']],
    nomes: [['e688c604'], ['e7f9c9aa']],
    programa: { ...CARTOES, sai: [...CARTOES.sai], fotosItem: ['rosa', 'escadas'] },
    presentes: { botoes: [{ no: 'e5078719', mostra: 'tudo' }], esconder: ['e3a74db2'] },
    felicitacoes: { botoes: ['e30a8a71'] },
    contagem: ['ed215689', 'eb02c84c'],
    remover: ['ef24bcdf', 'ef33c678'],
    fotos: { e5b7869a3: 'escadas', e54447133: 'parede', e1d3c393: 'rosa', eb02c84c: 'vermelho', ec588c40: 'rir' },
    ancoras: ANCORAS,
    galeria: { no: 'e254d1b4', seccao: 'e1f352354' },
    logo: 'eb79a676',
  }),
  diamond({
    wpId: 24841, slug: 'diamond-esplendor', nome: 'Esplendor',
    casal: ['e386462b', 'e7846669'], datas: [['e4bd107e', ' • '], ['e462b0c6', ' • ']],
    nomes: [['ec5d7439'], ['e4d9aeae']], apelidos: ['e39c9831', 'e44e64e7'],
    declaracoes: [['e1ee0a02', 1], ['efbf84fe', 2]],
    programa: {
      em: 'e4e27811',
      sai: ['eb0079ba', 'e0ee367a', 'ed5cf4c5', 'ef5fb35d', 'e1b8ca5a', 'e3a737e9', 'e5434923', 'ec577fd2', 'e5b2fa41', 'e8c49f64', 'e02e3d7b', 'eb5eca85', 'e33f2d2e', 'e2c16b00', 'ed1289c6', 'e7d51f52', 'e5ff5fe4', 'ee6c5670', 'e4e98c38', 'efb32d96', 'ea5deda3', 'e904efe0', 'ef3e3b06'],
      ordem: ['icone', 'momento', 'hora', 'separador', 'local', 'mapa', 'traco'],
      amostras: { icone: 'eb0079ba', momento: 'e0ee367a', hora: 'ed5cf4c5', separador: 'ef5fb35d', local: 'e1b8ca5a', mapa: 'e3a737e9', traco: 'ec577fd2' },
      icones: [['', 'eb0079ba']],
      semUltimo: true,
    },
    textos: { edecb091: '{{evento.dataTitulo}}' },
    presentes: { botoes: [{ no: 'e1efc204', mostra: 'tudo' }], esconder: ['e8f6bf9f'] },
    mensagens: { em: 'e93b371b', formulario: 'e0894ef3' },
    galeriasFixas: { e63f7746: ['estudio', 'rir'] },
    remover: ['e5df9a13'],
    fotos: { e7bf87d1: 'fatoBranco', ee6371e3: 'casual', e86ebb0f: 'jardimRetrato' },
    ancoras: { evento: 'e56722c8', rsvp: 'e460bff4', casal: 'ee833699' },
    galeria: { no: 'e04644a5', seccao: 'e53e3978', esconder: ['e217c7d1'] },
    logo: 'ed97153b',
    depois: (d) => padraoAgenda(d),
  }),
  diamond({
    wpId: 15013, slug: 'diamond-serenidade', nome: 'Serenidade',
    casal: ['e32a53d2', 'e7b00a3e'], datas: [['e577708ac', ' • ']],
    nomes: [['e688c604'], ['e7f9c9aa']],
    programa: {
      em: 'e5f15ed0', sai: ['e71741d7'],
      ordem: ['data', 'traco', 'momento', 'hora', 'local', 'mapa'],
      amostras: { item: 'e71741d7', data: 'e0cbca84', traco: 'e73f9a21', momento: 'e2fe44aa', hora: 'eef7db76', local: 'eb51b77a', mapa: 'e721d578' },
      fotosItem: ['maosPeito'],
    },
    presentes: { botoes: [{ no: 'ef106c20', mostra: 'tudo' }] },
    videos: ['e443927e'],
    contagem: ['ed215689', 'eb02c84c'],
    remover: ['ef24bcdf'],
    fotos: { e5b7869a3: 'pretoBranco', e54447133: 'pretoBranco', e1d3c393: 'estudio', eb02c84c: 'parede' },
    ancoras: ANCORAS,
    galeria: { no: 'e254d1b4', seccao: 'e1f352354', esconder: ['e1b5f320a'] },
    logo: 'eb79a676',
    depois: (d, img) => {
      // a capa desta página é um fundo com as letras e a data: passa a foto, com a mesma faixa branca e o botão de abrir
      // sem vídeo fica uma foto no sítio dele
      d.style('e9956bc1', 'desktop', { width: '80%', minHeight: 560, alignSelf: 'center', radius: 24, background: { kind: 'image', src: img(FOTOS.paredeBranca, 1200), size: 'cover', position: 'center center', repeat: false } });
      d.get<'section'>('e5b7869a3').props.cover = true;
      d.get<'button'>('e82345ef').props.action = { kind: 'open' };
      const letra = { color: '#111111', textAlign: 'center', fontFamily: 'Philosopher' } as const;
      d.insert(no('efaixa', 'container', {}, { desktop: { width: 104, minHeight: 420, alignSelf: 'center', direction: 'column', justify: 'space-between', align: 'center', padding: [28, 6, 16, 6], background: { kind: 'color', color: '#FFFFFF' }, radius: 52 } }, { children: [] } as never), { into: 'e5b7869a3' });
      d.insert(no('efaixa-i', 'text', { html: '{{protagonistas.iniciais}}', tag: 'p' }, { desktop: { ...letra, fontSize: 30, lineHeight: 1 } }), { into: 'efaixa' });
      d.css.push('.inv-n-e5b7869a3{position:relative}', '.inv-n-efaixa{position:absolute!important;top:17%;left:50%;transform:translateX(-50%);height:52%}');
      d.insert(no('efaixa-d', 'text', { html: '<strong>{{evento.diaNum}}.{{evento.mesNum}}<br>{{evento.ano}}</strong>', tag: 'p' }, { desktop: { ...letra, fontSize: 20, lineHeight: 1.1 } }), { into: 'efaixa' });
    },
  }),
  diamond({
    wpId: 16481, slug: 'diamond-laco', nome: 'Laço',
    casal: ['eff2e96f', 'e32a53d2'], datas: [['ea5c48e7', '.'], ['e577708ac', ' • ']],
    nomes: [['e688c604'], ['e7f9c9aa']],
    declaracoes: [['e57b9141', 1], ['e06da478', 2]],
    programa: { ...CARTOES, sai: [...CARTOES.sai], fotosItem: ['anelPerto', 'maosPeito'] },
    presentes: { botoes: [{ no: 'ef106c20', mostra: 'contas' }, { no: 'ef5b1d89', mostra: 'artigos' }], esconder: ['e31e47ed'] },
    felicitacoes: { botoes: ['e30a8a71'] },
    videos: ['eac7c8d7'],
    links: { ee9982f9: PINTEREST },
    contagem: ['ed215689', 'eb02c84c'],
    remover: ['ef24bcdf'],
    textos: { e314d223: '<p>Caro(a),</p>' },
    depois: (d) => {
      const t = d.get<'text'>('e37f7df2');
      t.props.html = t.props.html.replace(/,?\s*sob testemunho[\s\S]*?(?=t[êe]m a honra)/, ' ');
    },
    fotos: { e5b7869a3: 'beijoFormal', e54447133: 'sentados', e1d3c393: 'casual', eb02c84c: 'noivaCoral', ec588c40: 'anelPerto' },
    ancoras: ANCORAS,
    galeria: { no: 'e254d1b4', seccao: 'e1f352354', esconder: ['e5830c6d4'] },
    logo: 'eb79a676',
  }),
  diamond({
    wpId: 11952, slug: 'diamond-jardim', nome: 'Jardim',
    casal: ['e8a4b0a8'], datas: [],
    nomes: [['ec5d7439'], ['e4d9aeae']], apelidos: ['e39c9831', 'e44e64e7'],
    programa: {
      em: 'e4e27811',
      sai: ['eb0079ba', 'e0ee367a', 'ed5cf4c5', 'ef5fb35d', 'e1b8ca5a', 'e3a737e9', 'e5434923', 'ec577fd2', 'eb5eca85', 'e0296aa3', 'e28f89e4', 'e7c4748a', 'e904efe0', 'e9201e9b', 'e6d5b527', 'ea7715df', 'ea9b797b', 'efb32d96', 'ea5deda3', 'e3d1e2dc', 'ef3e3b06'],
      ordem: ['icone', 'momento', 'hora', 'separador', 'local', 'mapa'],
      amostras: { icone: 'eb0079ba', momento: 'e0ee367a', hora: 'ed5cf4c5', separador: 'ef5fb35d', local: 'e1b8ca5a', mapa: 'e3a737e9' },
      icones: [['', 'eb0079ba']],
    },
    textos: { edecb091: '{{evento.dataTitulo}}' },
    presentes: { botoes: [{ no: 'e7ccecb3', mostra: 'tudo' }] },
    mensagens: { em: 'e93b371b', formulario: 'e73f5203' },
    remover: ['ed32b1fd', 'e5df9a13', 'eea3e3b5'],
    fotos: { e48564460: 'paredeBranca', e0faa87f: 'jardimRetrato', e552512d3: 'beijoFlores' },
    ancoras: { evento: 'e56722c8', rsvp: 'e460bff4', casal: 'ee833699' },
    galeria: { no: 'e04644a5', seccao: 'e53e3978' },
    logo: 'ed97153b',
    depois: (d) => {
      padraoAgenda(d);
      // as flores: ao canto do cartão, sem repetir (as posições eram para a altura do original)
      for (const [id, bp] of [['e1a996f83', 'mobile'], ['e140eadf', 'mobile']] as const) {
        const b = d.get(id).style[bp]?.background ?? d.get(id).style.desktop.background;
        if (b?.kind === 'image') d.style(id, bp, { background: { ...b, size: id === 'e1a996f83' ? '120px auto' : '197px auto', position: 'right bottom', repeat: false } });
      }
    },
  }),
  diamond({
    wpId: 32822, slug: 'diamond-selo', nome: 'Selo',
    casal: ['e32a53d2'], datas: [['ea5c48e7', '.'], ['e577708ac', ' • ']],
    nomes: [['e688c604'], ['e7f9c9aa']],
    programa: {
      ...CARTOES, sai: [...CARTOES.sai],
      ordem: ['cabecalho', 'momento', 'traco', 'data', 'hora', 'separador', 'local', 'mapa'],
      amostras: { ...CARTOES.amostras, hora: 'ea5e335e' },
    },
    presentes: { botoes: [{ no: 'ef106c20', mostra: 'tudo' }] },
    novoRsvp: { depois: 'e4fe907c6' },
    videos: ['eac7c8d7'],
    monogramas: [{ no: 'e31265fe', ...iniciais({ color: '#555555', fontFamily: 'Great Vibes', fontSize: 17 }, 'white-space:nowrap;align-self:center;width:64px;height:64px;margin:0 auto;display:flex;align-items:center;justify-content:center;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff,#c9c9c9 75%);box-shadow:0 2px 6px rgba(0,0,0,.35)') }],
    contagem: ['ed215689', 'eb02c84c'],
    remover: ['eaeeeb26', 'ef24bcdf'],
    fotos: { e54447133: 'escadas', e1d3c393: 'vermelho', eb02c84c: 'ramoCasal', ec588c40: 'maosPeito' },
    ancoras: ANCORAS,
    galeria: { no: 'e254d1b4', seccao: 'e1f352354', esconder: ['e5830c6d4', 'e1b5f320a'] },
    logo: 'eb79a676',
    depois: (d) => {
      // a data limite era a daquele casamento; a localização passa a abrir o convite (o mapa vem do programa)
      const t = d.get<'text'>('e4fe907c6');
      t.props.html = t.props.html.replace(/\s*at[ée] o dia[\s\S]*?(?:clicando no bot[ãa]o abaixo)?\.?\s*(<\/p>|$)/i, ' abaixo.$1');
      d.get<'button'>('e6ca03cc').props.action = { kind: 'open' };
      d.css.push('.inv-n-e689d85e{width:100%;display:flex;justify-content:center}');
    },
  }),
  diamond({
    wpId: 12240, slug: 'diamond-borboleta', nome: 'Borboleta',
    casal: ['e8a4b0a8'], datas: [],
    nomes: [['e5308dc2'], ['e1046b55']], apelidos: ['e0e6e516', 'e0006cec'],
    declaracoes: [['e41864dd', 1], ['ecf8bbff', 2]],
    programa: {
      em: 'e842f316', sai: ['e4e27811'],
      ordem: ['data', 'traco', 'momento', 'hora', 'separador', 'local', 'mapa'],
      amostras: { item: 'e4e27811', data: 'e060d66d', traco: 'e5e8b5e2', momento: 'e49c080f', hora: 'ed5cf4c5', separador: 'efb32d96', local: 'e1b8ca5a', mapa: 'e3a737e9' },
    },
    presentes: { botoes: [{ no: 'ede7d935', mostra: 'tudo' }] },
    monogramas: [{ no: 'e4c906aa', ...iniciais({ color: '#FFFFFF', fontFamily: 'Great Vibes', fontSize: 40 }) }],
    remover: ['e5df9a13'],
    fotos: { e1234de87: 'casual', e48564460: 'paredeBranca', ebbe8a8f: 'beijoFlores', e96c9313: 'testa', e1a3e0d5: 'casual' },
    ancoras: { evento: 'e56722c8', rsvp: 'e276fef7', casal: 'e600dc52b' },
    galeria: { no: 'e04644a5', seccao: 'e53e3978' },
    logo: 'ed97153b',
  }),
  diamond({
    wpId: 52788, slug: 'diamond-petala', nome: 'Pétala',
    casal: [], datas: [['e8f6f3d9', '.']],
    nomes: [['e688c604'], ['e7f9c9aa']],
    declaracoesTexto: [['e3382244', 'e726dcfa', 1], ['ebde9403', 'efc00216', 2]],
    programa: {
      em: 'e5fc8c30', sai: ['ec571314', 'ea90e9fd'],
      ordem: CARTOES.ordem,
      amostras: { item: 'ec571314', interior: 'ea3c197b', cabecalho: 'ebae577b', data: 'e0c9c442', traco: 'e78a8019', momento: 'e3dc8929', hora: 'e92b30ba', separador: 'e7a5851a', local: 'e91d09af', mapa: 'ed225e87' },
      fotosItem: ['estudio', 'fatoBranco'],
    },
    textos: { e12d9b62: '<span style="text-transform:uppercase">{{evento.mes}} {{evento.ano}}</span>', ea6b2002: 'A partir das {{evento.hora}}', e3b97881: '<p>Nome Apelido<br>Nome Apelido<br>&amp;<br>Nome Apelido<br>Nome Apelido</p>' },
    presentes: { botoes: [{ no: 'e83e3158', mostra: 'contas' }, { no: 'e53a4b45', mostra: 'artigos' }], esconder: ['e09d20a0'] },
    felicitacoes: { botoes: ['e30a8a71', 'eb1b4011'] },
    calendario: { depois: 'ec692110', cor: '#333333' },
    monogramas: [
      { no: 'e33b3bae', ...iniciais({ color: '#FFFFFF', fontFamily: 'Philosopher', fontSize: 72, lineHeight: 1 }) },
      { no: 'e4460a32', ...iniciais({ color: '#E8DFD5', fontFamily: 'Philosopher', fontSize: 72, lineHeight: 1 }) },
      { no: 'e766d15c', ...iniciais({ color: '#5E5548', fontFamily: 'Great Vibes', fontSize: 17 }, 'white-space:nowrap;align-self:center;width:64px;height:64px;margin:0 auto;display:flex;align-items:center;justify-content:center;border-radius:50%;background:radial-gradient(circle at 35% 30%,#d9d2c5,#8f8675 75%);box-shadow:0 2px 6px rgba(0,0,0,.35)') },
    ],
    remover: ['e561bd25', 'ef24bcdf'],
    fotos: { e54447133: 'estudio', e6526ea4: 'casual', e60d6fbf: 'rir', ec588c40: 'rosa' },
    ancoras: { evento: 'ea014336', rsvp: 'e26759d84', casal: 'e79811504' },
    galeria: { no: 'e254d1b4', seccao: 'e1f352354' },
    logo: 'eb79a676',
    depois: (d) => {
      d.get<'button'>('ec992d57').props.label = 'Abrir convite';
      d.get<'program'>('eprograma').props.mapLabel = 'Mapa'; // o anonimizador confundiu a palavra com um nome
      // a data limite era a daquele casamento
      const t = d.get<'text'>('efc0a542');
      t.props.html = t.props.html.replace(/<p>\s*Por favor,[\s\S]*?\d{4}\.?(?:<\/\w+>)?\s*<\/p>/i, '');
    },
  }),
];
