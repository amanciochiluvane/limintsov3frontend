// Convites de casamento do Elementor no catálogo Crystal: os nós de cada um (ver padrao.ts).
import { padrao, type Config } from './padrao';

const ICONES_CASAMENTO = (religiosa: string, civil: string, copo: string): [string, string][] => [
  ['relig|igreja|paroquia|missa|culto', religiosa], ['civil|registo|conservatoria', civil], ['copo|agua|recep|festa|jantar|cocktail|almoco', copo], ['', civil],
];

// a mesma estrutura em dois convites (Yara & Sá, Dírcia & Allend)
const programaColunas: Config['programa'] = {
  em: 'e2b2d84d',
  sai: [],
  ordem: ['momento', 'hora', 'local', 'cabecalho', 'mapa', 'traco'],
  amostras: { momento: 'e7f7d4ea', hora: 'e67e3638', local: 'e763f02a', cabecalho: 'ec9d1ff0', mapa: 'e4fac7c0', traco: 'e125e232' },
  semUltimo: true,
};
const saiColunas = ['e7f7d4ea', 'e67e3638', 'e763f02a', 'ec9d1ff0', 'e4fac7c0', 'e99dcc4e', 'e125e232', 'ecac2ae4', 'edf3d66d', 'ee6fce8a', 'ef8fe31d', 'eeba4b2f', 'e6802db2'];

export const CASAMENTOS = [
  padrao({
    wpId: 27652, slug: 'crystal-arcada', nome: 'Arcada',
    casal: ['e8a4b0a8', 'e5bab65c1'], datas: [['eee9bf98', ' • ']], dataLonga: ['e2430ad9'],
    nomes: [['ea20e318'], ['ee5b5ae4']],
    declaracoes: [['e82abc05', 1], ['e39996fe', 2]],
    programa: { ...programaColunas, sai: [...saiColunas, 'e353ea44', 'e7026530'] },
    remover: ['e87bb543', 'eb85f4b8', 'e45ea085'],
    fotos: { e1234de87: 'paredeBranca', e48564460: 'paredeBranca', e273cc29: 'paredeBranca', e2b2d84d: 'pretoBranco', e0e9291a: 'estudio', e72b0c67: 'fatoBranco' },
    ancoras: { evento: 'e28bbf70', rsvp: 'e2d12ba22', casal: 'eefef440' },
    galeria: { no: 'e8ce4e7b', seccao: 'e338b86b' },
    logo: 'ed97153b',
    // o título "Galeria" ficava noutra secção: tem de desaparecer com a galeria vazia
    depois: (d) => d.move('ee4521bd', 'e338b86b', 0),
  }),
  padrao({
    wpId: 18166, slug: 'crystal-ebenezer', nome: 'Ebenézer',
    casal: ['e8a4b0a8', 'e5bab65c1'], datas: [['eee9bf98', ' • ']], dataLonga: ['e2430ad9'],
    nomes: [['ea20e318'], ['ee5b5ae4']],
    programa: { ...programaColunas, sai: saiColunas },
    remover: ['e87bb543', 'eb85f4b8', 'e45ea085'],
    fotos: { e1234de87: 'parede', e48564460: 'vermelho', e273cc29: 'estudio', e2b2d84d: 'fatoBranco', e0e9291a: 'paredeBranca', e72b0c67: 'estudio' },
    ancoras: { evento: 'e28bbf70', rsvp: 'e2d12ba22', casal: 'eefef440' },
    galeria: { no: 'e894250f', seccao: 'eac7fdd4' },
    logo: 'ed97153b',
  }),
  padrao({
    wpId: 27734, slug: 'crystal-alianca', nome: 'Aliança',
    casal: ['e8c5bf9b'], datas: [['e48072249', ' • ']], dataLonga: ['ed7f5bb2'],
    nomes: [['e285f8b8'], ['ed7ffa07']],
    declaracoes: [['eae29fc4', 1], ['e5d92a15', 2]],
    programa: {
      em: 'ee019db3',
      sai: ['e0004db5', 'e18c0c33', 'ecc14ca1', 'ecda30c8', 'e608d85b', 'ec899398', 'e976979b', 'e30e8e73', 'ed2501eb', 'e2fc8a9b', 'ea1c5962', 'e7e9ef34', 'edeca9df', 'ef33702d', 'ebe687de', 'ed7d923f', 'ed3b8df9', 'e06d8aad', 'ebc07934'],
      ordem: ['icone', 'momento', 'hora', 'local', 'mapa', 'traco'],
      amostras: { icone: 'e0004db5', momento: 'e18c0c33', hora: 'ecc14ca1', local: 'ed3b8df9', mapa: 'e06d8aad', traco: 'ecda30c8' },
      icones: [['discurso|palavra|fala', 'e608d85b'], ['foto|sessao', 'ed2501eb'], ...ICONES_CASAMENTO('e0004db5', 'e0004db5', 'edeca9df')],
      semUltimo: true,
    },
    remover: ['ee291d84', 'e4de3a4d2', 'e40aa05c7'],
    fotos: { e5b7869a3: 'parede', e54447133: 'parede', e5eeb317: 'vermelho', ef9f4348: 'rosa', eec0b8dc: 'chapeu', e24b8c0c: 'escadas', e39e5d93: 'jardimRetrato', e5b2ab45: 'parede' },
    ancoras: { evento: 'e955fce6', rsvp: 'e26759d84', casal: 'e6a44142' },
    novaGaleria: { antes: 'e5b2ab45', titulo: 'e5c42057' },
  }),
  padrao({
    wpId: 31296, slug: 'crystal-peonia', nome: 'Peónia',
    casal: ['e62e93ae'], datas: [['ebabe2c4', '.']],
    programa: {
      em: 'ee915e41',
      sai: ['ee72b040', 'e2cfb1da'],
      ordem: ['cabecalho', 'data', 'momento', 'hora', 'separador', 'local', 'mapa'],
      amostras: { item: 'ee72b040', cabecalho: 'e551688b', data: 'ed6e904c', momento: 'e53e5a12', hora: 'e0af825d', separador: 'e244a18f', local: 'e5b13f0e', mapa: 'ed032695' },
    },
    remover: ['e26759d84'],
    fotos: {},
    ancoras: { evento: 'ed1366d1', rsvp: 'e4bfd00e5', casal: 'e955fce6' },
    novaGaleria: { antes: 'e3d57506', titulo: 'e5c42057' },
    logo: undefined,
  }),
  padrao({
    wpId: 19719, slug: 'crystal-oliveira', nome: 'Oliveira',
    casal: ['e8a4b0a8', 'ee29c71c'], datas: [['e3f26d0f2', ' • ']], dataLonga: ['e803314f'],
    nomes: [['ec5d7439'], ['e4d9aeae']], apelidos: ['e39c9831', 'e44e64e7'],
    programa: {
      em: 'e4e27811',
      sai: ['e2f88495', 'ed5cf4c5', 'ef5fb35d', 'e1b47771', 'ed9036e0', 'ee91c4f3', 'efb32d96', 'ef1a1fcb', 'e61ce016', 'efc4ea7e', 'e1b8ca5a', 'e642a45d', 'e3a737e9', 'e5434923'],
      ordem: ['momento', 'hora', 'traco', 'local', 'mapa', 'separador'],
      amostras: { momento: 'e2f88495', hora: 'ed5cf4c5', traco: 'ef5fb35d', local: 'e1b47771', mapa: 'ed9036e0', separador: 'efb32d96' },
      semUltimo: true,
    },
    remover: ['e88cd80f', 'e97c1752', 'e45ea085'],
    fotos: {},
    ancoras: { evento: 'e56722c8', rsvp: 'e2d12ba22', casal: 'ee833699' },
    novaGaleria: { antes: 'eafa6204', titulo: 'ee25cfdb' },
    logo: 'ed97153b',
    depois: (d) => {
      // contagem por cima do arco (no Elementor era absoluta dentro dele)
      d.move('e913bf65', 'eba75ec1');
      d.style('e913bf65', 'desktop', { width: '100%' });
      d.style('e913bf65', 'mobile', { minHeight: undefined });
      d.style('eba75ec1', 'desktop', { justify: 'end', align: 'stretch' });
      d.style('eba75ec1', 'mobile', { justify: 'end', align: 'stretch' });
    },
  }),
  padrao({
    wpId: 20838, slug: 'crystal-areia', nome: 'Areia',
    casal: ['e8a4b0a8'], datas: [['e3f26d0f2', ' • ']], dataLonga: ['e36c1529'],
    nomes: [['ec5d7439'], ['e4d9aeae']],
    declaracoes: [['e0924675', 1], ['eb4d0fa6', 2]],
    programa: {
      em: 'ea975435',
      sai: ['e812e4e1', 'e37b3798', 'ecd38216', 'eac999d6', 'e98bdc83', 'e45d010e', 'eaa28e8e', 'e4610d93', 'e4344a11'],
      ordem: ['momento', 'hora', 'traco', 'local', 'mapa', 'separador'],
      amostras: { momento: 'e812e4e1', hora: 'e37b3798', traco: 'ecd38216', local: 'eaa28e8e', mapa: 'e4610d93', separador: 'e45d010e' },
      semUltimo: true,
    },
    remover: ['e71eb9d9e', 'ee026b24', 'e45ea085'],
    fotos: { e1234de87: 'casual', ed97c7e2: 'casual', eafa6204: 'pretoBranco' },
    ancoras: { evento: 'e56722c8', rsvp: 'e2d12ba22', casal: 'ee833699' },
    novaGaleria: { antes: 'eafa6204', titulo: 'ecab2bb9' },
    logo: 'ed97153b',
  }),
  padrao({
    wpId: 25550, slug: 'crystal-dourado', nome: 'Dourado',
    casal: ['e62e93ae'], datas: [],
    programa: {
      em: 'e22783c0',
      sai: ['e3a37910', 'ee917ed6'],
      ordem: ['icone', 'momento', 'traco', 'data', 'hora', 'traco', 'local', 'mapa'],
      amostras: { item: 'e3a37910', icone: 'ed7c31ca', momento: 'ebf4555a', traco: 'e67ecbc1', data: 'ee9cd6de', hora: 'ee9cd6de', local: 'ebfa47b1', mapa: 'e87ffb9c' },
      icones: ICONES_CASAMENTO('ed7c31ca', 'ed7c31ca', 'e70804b2'),
    },
    remover: ['e518be8f'],
    fotos: {},
    ancoras: { evento: 'e955fce6', rsvp: 'e4bfd00e5' },
    novaGaleria: { antes: 'e312d9e9d', titulo: 'e5c42057' },
    depois: (d) => {
      // o monograma do casal era uma imagem com as iniciais: passa a texto
      const m = d.get('e74680c7');
      d.doc.nodes.emonograma = { id: 'emonograma', type: 'text', parent: m.parent, position: 'flow', animation: m.animation, style: { desktop: { fontFamily: '$script', fontSize: 64, lineHeight: 1.2, color: '#FFFFFF', textAlign: 'center' } }, props: { html: '{{protagonistas.iniciais}}', tag: 'p' } };
      const pai = d.get<'container'>(m.parent!);
      pai.children.splice(pai.children.indexOf(m.id), 0, 'emonograma');
      d.remove(m.id);
    },
  }),
  padrao({
    wpId: 10612, slug: 'crystal-marmore', nome: 'Mármore',
    casal: ['e4ed632cb', 'e32a53d2'], datas: [['e48072249', ' • '], ['e577708ac', ' • ']],
    nomes: [['e688c604'], ['e7f9c9aa']],
    programa: {
      em: 'e7538189',
      sai: ['e5970915', 'ea80720e', 'e8516800', 'e3031285', 'efa48a09', 'e8a970f8', 'e6fa7ff9', 'e7fa7a1c', 'e3413598', 'e734b1a3'],
      ordem: ['cabecalho', 'data', 'momento', 'hora', 'separador', 'local', 'mapa'],
      amostras: { cabecalho: 'e5970915', data: 'ea80720e', momento: 'e8516800', hora: 'e3031285', separador: 'e7fa7a1c', local: 'e3413598', mapa: 'e734b1a3' },
      icones: ICONES_CASAMENTO('e5970915', 'e5970915', 'efa48a09'),
    },
    remover: ['edb15960', 'ecd4305e', 'ef24bcdf'],
    fotos: { e5b7869a3: 'sentados', e54447133: 'pretoBranco', e34a047b: 'jardimRetrato', e1d3c393: 'beijoFormal', eb02c84c: 'abraco', ec588c40: 'danca' },
    ancoras: { evento: 'ea0e5ac9', rsvp: 'e2db39b8', casal: 'e79811504' },
    novaGaleria: { antes: 'ec588c40', titulo: 'ecc35e42' },
    logo: 'eb79a676',
    depois: (d) => {
      d.move('ed215689', 'eb02c84c');
      d.style('ed215689', 'desktop', { width: '100%' });
      d.style('ed215689', 'mobile', { minHeight: undefined });
      d.style('eb02c84c', 'desktop', { justify: 'end', align: 'stretch' });
      d.style('eb02c84c', 'mobile', { justify: 'end', align: 'stretch' });
    },
  }),
  padrao({
    wpId: 11565, slug: 'crystal-serena', nome: 'Serena',
    casal: ['e4ed632cb'], datas: [['e48072249', ' • ']],
    nomes: [['e688c604'], ['e7f9c9aa']],
    declaracoes: [['e5a1aa61a', 1], ['e5125245b', 2]],
    programa: {
      em: 'e4005f302',
      sai: ['e62dea9e6', 'e93a9102', 'e7a4daf48'],
      ordem: ['icone', 'momento', 'traco', 'data', 'hora', 'traco', 'local', 'mapa'],
      amostras: { item: 'e62dea9e6', icone: 'e688f62ae', momento: 'e4d2cce12', traco: 'e5ed61484', data: 'e1729fbd', hora: 'e1729fbd', local: 'ed062876', mapa: 'e63b6b3c7' },
      icones: ICONES_CASAMENTO('e688f62ae', 'eb5b28bf', 'ee99eb0a'),
    },
    remover: ['e4de3a4d2', 'e40aa05c7'],
    fotos: { e5b7869a3: 'estudio', e54447133: 'estudio', e1a3e04eb: 'paredeBranca', e298f7583: 'fatoBranco', ec588c40: 'chapeu' },
    ancoras: { evento: 'e140e3e8f', rsvp: 'e4bfd00e5', casal: 'e79811504' },
    novaGaleria: { antes: 'ec588c40', titulo: 'e5830c6d4' },
  }),
];
