// Convites de casamento do Elementor no catálogo Emerald: os nós de cada um (ver padrao.ts).
// O Emerald inclui felicitações, presentes e dress code, que ficam como no original, ligados ao painel.
import { padrao, type Config } from './padrao';

const emerald = (c: Config) => padrao({ ...c, pacoteId: 24 });

export const EMERALD = [
  emerald({
    wpId: 39370, slug: 'emerald-graca', nome: 'Graça',
    casal: ['e4ed632cb'], datas: [['e48072249', ' • ']], dataLonga: ['efc1c1be'],
    nomes: [['e688c604'], ['e7f9c9aa']],
    textos: { e32a53d2: '{{protagonistas.iniciais}}' },
    programa: {
      em: 'e6e72f1d',
      sai: ['e0622195', 'ea6b434c', 'ee3e4b2f', 'e0b490f1', 'e7a2189f', 'e0fd946b', 'e5a37eeb', 'e30ed4e3', 'e3b16ffa', 'e207d5a1'],
      ordem: ['traco', 'momento', 'hora', 'separador', 'local', 'mapa'],
      amostras: { traco: 'e0622195', momento: 'ea6b434c', hora: 'ee3e4b2f', separador: 'e5a37eeb', local: 'e30ed4e3', mapa: 'e207d5a1' },
    },
    presentes: {
      contas: { em: 'efa616d4', sai: ['ed56ce7b'], cartao: 'ed56ce7b', logo: 'ed60215f', tipo: 'ed0f8085', linha: 'eed543a0' },
      lojas: { em: 'e9a54ca2', sai: ['e23a4c7e'], cartao: 'e44de1ff', nome: 'e44de1ff-t', info: 'e44de1ff-d' },
    },
    contagem: ['ed215689', 'eb02c84c'],
    remover: ['ef24bcdf'],
    fotos: { e5b7869a3: 'beijoFlores', e54447133: 'beijoFlores', e1d3c393: 'jardimRetrato', eb02c84c: 'fatoAzul', ec588c40: 'ramoCasal' },
    ancoras: { evento: 'ea0e5ac9', rsvp: 'e34d0735', casal: 'e79811504' },
    galeria: { no: 'eb26f513', seccao: 'e2db39b8', esconder: [] },
    logo: 'eb79a676',
  }),
  emerald({
    wpId: 32039, slug: 'emerald-estreia', nome: 'Estreia',
    casal: ['e6f290f9'], datas: [],
    nomes: [['ec5d7439'], ['e4d9aeae']],
    declaracoes: [['e6dbd962', 1], ['e66307b3', 2]],
    programa: {
      em: 'e842f316',
      sai: ['e4e27811', 'ea975435', 'ea724446'],
      ordem: ['data', 'icone', 'momento', 'hora', 'separador', 'local', 'mapa'],
      amostras: { item: 'e4e27811', data: 'e803314f', icone: 'eb0079ba', momento: 'edd767bd', hora: 'e2e71299', separador: 'efb32d96', local: 'e1b8ca5a', mapa: 'e3a737e9' },
      icones: [['', 'eb0079ba']],
    },
    presentes: {
      contas: { em: 'e456d424', sai: ['eb60da84', 'e70d7e42'], cartao: 'eb60da84', logo: 'e47ec416', tipo: 'e1df9c5d', linha: 'e66bce08' },
      lojas: { em: 'ebdd9c73', sai: ['e3d1e2f7', 'e5a49018'], cartao: 'ed056d8a', nome: 'ed056d8a-t', info: 'e9753974' },
    },
    mensagens: { em: 'ed427681', formulario: 'e415beec' },
    contagem: ['ea79e35f', 'e7b242be'],
    remover: ['e45ea085'],
    fotos: { e7826fe0: 'vermelho', e9731370: 'vermelho', e7b242be: 'pretoBranco', e916fc65: 'pretoBranco' },
    ancoras: { evento: 'e56722c8', rsvp: 'e2d12ba22', casal: 'ee833699' },
    novaGaleria: { antes: 'e916fc65', titulo: 'e47ef645' },
    logo: 'ed97153b',
  }),
  emerald({
    wpId: 6013, slug: 'emerald-fidelidade', nome: 'Fidelidade',
    casal: ['e8a4b0a8', 'e60a755f5'], datas: [['e3f26d0f2', ' • ']], dataLonga: ['e803314f'],
    nomes: [['ec5d7439'], ['e4d9aeae']], apelidos: ['e39c9831', 'e44e64e7'],
    declaracoes: [['e8a53b3c', 1], ['e21bc29d', 2]],
    programa: {
      em: 'e4e27811',
      sai: ['e2f88495', 'ed5cf4c5', 'ef5fb35d', 'efb32d96', 'e1b8ca5a', 'e5434923', 'e3a737e9'],
      ordem: ['momento', 'hora', 'traco', 'separador', 'local', 'mapa'],
      amostras: { momento: 'e2f88495', hora: 'ed5cf4c5', traco: 'ef5fb35d', separador: 'efb32d96', local: 'e1b8ca5a', mapa: 'e3a737e9' },
    },
    presentes: { botoes: [{ no: 'e53cf5e0', mostra: 'tudo' }] },
    // o formulário a seguir ao RSVP era o da confirmação; as felicitações tinham só a lista
    mover: [['e5b597d84', 'ed427681']],
    novoRsvp: { depois: 'e32225183' },
    depois: (d) => {
      // a data limite era a daquele casamento
      const aviso = d.get<'text'>('e32225183');
      aviso.props.html = aviso.props.html.replace(/,\s*preenchendo os campos abaixo at[ée] o dia[\s\S]*?2025\.(?:<\/\w+>)?/, ', abaixo.');
      d.get<'container'>('ef4ef24d').props.accordion!.titles = ['{{protagonista1}}'];
      d.get<'container'>('ecf27f3d').props.accordion!.titles = ['{{protagonista2}}'];
    },
    remover: ['e33bb22c', 'e45ea085'],
    fotos: { e1234de87: 'fatoBranco', e48564460: 'fatoBranco' },
    ancoras: { evento: 'e56722c8', rsvp: 'e2d12ba22', casal: 'ee833699' },
    galeria: { no: 'e356fa02', seccao: 'e58a09cd', esconder: [] },
    logo: 'ed97153b',
  }),
  emerald({
    wpId: 26248, slug: 'emerald-horizonte', nome: 'Horizonte',
    casal: ['e4ed632cb'], datas: [], dataLonga: ['e2867648'],
    nomes: [['e7f9c9aa'], ['e688c604']],
    declaracoes: [['e5e9f892', 1], ['e6e59cd8', 2]],
    programa: {
      em: 'e6e72f1d',
      sai: ['e5e8c7a5', 'ef946894', 'eb143997', 'e6485bd8', 'ea64c712', 'e18ae896', 'e06ab70c', 'ec8b3ba4', 'e5ea725a', 'ea0278e8', 'eeab0d54', 'eddabe96', 'e3aea9e1', 'e94133d6', 'ed3bba46', 'e30ed4e3', 'eee77756', 'ed67dd0b'],
      ordem: ['momento', 'hora', 'separador', 'local', 'mapa', 'traco'],
      amostras: { momento: 'e5e8c7a5', hora: 'ef946894', traco: 'eb143997', separador: 'ed3bba46', local: 'e30ed4e3', mapa: 'eee77756' },
      semUltimo: true,
    },
    presentes: { botoes: [{ no: 'e0914e17', mostra: 'tudo' }] },
    remover: ['ef24bcdf'],
    fotos: { e5b7869a3: 'jardimPaisagem', e54447133: 'jardimPaisagem', e6e72f1d: 'jardimPaisagem', ea0545f7: 'testa', ec588c40: 'beijoFormal' },
    ancoras: { evento: 'ea0e5ac9', rsvp: 'e2db39b8', casal: 'e79811504' },
    galeria: { no: 'e3629858', seccao: 'ec9227b8', esconder: ['e5b9f90a'] },
    // a contagem da capa é uma caixa pequena e centrada
    depois: (d) => {
      d.style('e886295a', 'desktop', { alignSelf: 'center' });
      d.css.push('.inv-n-e886295a .inv-countdown-unit{padding:12px 18px}');
    },
  }),
  emerald({
    wpId: 28643, slug: 'emerald-rute', nome: 'Rute',
    casal: ['e5bab65c1'], datas: [['eee9bf98', ' • ']],
    nomes: [['ec5d7439'], ['e4d9aeae']], apelidos: ['e39c9831', 'e44e64e7'],
    declaracoes: [['e2cf769d', 1], ['eadba7f9', 2]],
    programa: {
      em: 'e7c87b44',
      sai: ['e2b2d84d', 'ebb0fb9a'],
      ordem: ['data', 'traco', 'momento', 'hora', 'separador', 'local', 'mapa'],
      amostras: { item: 'e2b2d84d', data: 'e2430ad9', traco: 'e8f43088', momento: 'e007065d', hora: 'e15fec74', separador: 'e3ef1f35', local: 'ebd33023', mapa: 'e4fac7c0' },
    },
    presentes: { botoes: [{ no: 'e53cf5e0', mostra: 'tudo' }] },
    remover: ['e45ea085'],
    fotos: { e1234de87: 'rochas', e48564460: 'rochas', e0e9291a: 'abraco', e72b0c67: 'estudio' },
    ancoras: { evento: 'e28bbf70', rsvp: 'e2d12ba22', casal: 'ee833699' },
    galeria: { no: 'e5df5b8e', seccao: 'ef157f2f' },
    logo: 'ed97153b',
    depois: (d) => {
      d.move('ef7a1b69', 'ef157f2f', 0); // o título "Galeria" desaparece com a galeria vazia
      // o nome do casal era uma imagem com as letras: passa a texto
      const m = d.get('e6611a7d');
      d.doc.nodes.enomes = { id: 'enomes', type: 'text', parent: m.parent, position: 'flow', animation: m.animation, style: { desktop: { fontFamily: 'Whispering Signature', fontSize: 44, lineHeight: 1.2, color: '#FFFFFF', textAlign: 'center' } }, props: { html: '{{protagonistas}}', tag: 'h2' } };
      const pai = d.get<'container'>(m.parent!);
      pai.children.splice(pai.children.indexOf(m.id), 0, 'enomes');
      d.remove(m.id);
    },
  }),
  emerald({
    wpId: 28179, slug: 'emerald-cantico', nome: 'Cântico',
    casal: ['e8a4b0a8', 'e5bab65c1'], datas: [['eee9bf98', ' • ']], dataLonga: ['ed086ae8'],
    nomes: [['ec5d7439'], ['e4d9aeae']], apelidos: ['e39c9831', 'e44e64e7'],
    declaracoes: [['eabf8084', 1], ['e16f37e5', 2]],
    programa: {
      em: 'e2b2d84d',
      sai: ['e7f7d4ea', 'e28beb5c', 'e007065d', 'e15fec74', 'eee11ba5', 'e9b8388f', 'ebd33023', 'e3ef1f35', 'e99dcc4e', 'e4fac7c0'],
      ordem: ['momento', 'hora', 'local', 'separador', 'mapa'],
      amostras: { momento: 'e7f7d4ea', hora: 'e28beb5c', local: 'ebd33023', separador: 'e3ef1f35', mapa: 'e4fac7c0' },
    },
    presentes: { botoes: [{ no: 'e53cf5e0', mostra: 'contas' }, { no: 'ec7d5d01', mostra: 'artigos' }], esconder: ['e306fd38', 'ed8a2882'] },
    galeriasFixas: { e2e1a7aa: ['rir', 'maosPeito', 'anelPerto'], e8eb99ca: ['fatoBranco', 'fatoAzul', 'paredeBranca'] },
    remover: ['e32225183', 'e45ea085'],
    fotos: { e1234de87: 'tradicional', e48564460: 'noivaCoral', e2b2d84d: 'tradicional', e0e9291a: 'noivaCoral', e72b0c67: 'tradicional' },
    ancoras: { evento: 'e28bbf70', rsvp: 'e2d12ba22', casal: 'ee833699' },
    galeria: { no: 'e8eb0986', seccao: 'e0c875a9', esconder: ['e916a961'] },
    logo: 'ed97153b',
    // o anonimizador confunde "companhia" com um nome
    depois: (d) => {
      const t = d.get<'text'>('e3e5b68e');
      t.props.html = t.props.html.replace('sua Nome para', 'sua companhia para');
    },
  }),
  emerald({
    wpId: 23048, slug: 'emerald-ternura', nome: 'Ternura',
    casal: ['e4ed632cb'], datas: [['e48072249', ' • ']], dataLonga: ['e2867648'],
    nomes: [['e688c604'], ['e7f9c9aa']],
    declaracoes: [['e6e59cd8', 1], ['e5e9f892', 2]],
    programa: {
      em: 'e6e72f1d',
      sai: ['e5e8c7a5', 'ef946894', 'e7960f20', 'ef759098', 'e4391539', 'ec354e4a', 'e67d58b6', 'e6485bd8', 'ea64c712', 'e7ebe085', 'e7a2189f', 'e0fd946b', 'e23a6a26', 'e30ed4e3', 'eee77756', 'ed67dd0b'],
      ordem: ['momento', 'hora', 'separador', 'local', 'mapa', 'traco'],
      amostras: { momento: 'e5e8c7a5', hora: 'ef946894', separador: 'e7960f20', local: 'ef759098', mapa: 'e4391539', traco: 'e67d58b6' },
      semUltimo: true,
    },
    presentes: { botoes: [{ no: 'e6e88661', mostra: 'tudo' }], esconder: ['e0283007'] },
    contagem: ['ed215689', 'eb02c84c'],
    remover: ['ef24bcdf'],
    fotos: { e5b7869a3: 'sentados', e54447133: 'sentados', ea0545f7: 'maosPeito', eb02c84c: 'beijoFormal', ec588c40: 'fatoBranco' },
    ancoras: { evento: 'ea0e5ac9', rsvp: 'e6e48057', casal: 'e79811504' },
    novaGaleria: { antes: 'ec588c40', titulo: 'ecc35e42' },
  }),
  emerald({
    wpId: 19184, slug: 'emerald-juramento', nome: 'Juramento',
    casal: ['e4ed632cb'], datas: [['e48072249', ' • ']], dataLonga: ['efc1c1be'],
    nomes: [['e73e9173'], ['e7e8f156']],
    declaracoes: [['ec7dbe95', 1], ['e435b630', 2]],
    programa: {
      em: 'e6e72f1d',
      sai: ['e0622195', 'e5e8c7a5', 'ef946894', 'e21e66e3', 'eedd6b04', 'ead137a1', 'e23e21b0', 'e5a37eeb', 'e30ed4e3', 'e3b16ffa', 'e207d5a1'],
      ordem: ['traco', 'momento', 'hora', 'separador', 'local', 'mapa'],
      amostras: { traco: 'e0622195', momento: 'e5e8c7a5', hora: 'ef946894', separador: 'e5a37eeb', local: 'e30ed4e3', mapa: 'e207d5a1' },
    },
    presentes: { botoes: [{ no: 'e9fe4b12', mostra: 'tudo' }], esconder: ['eb8a435f', 'ea4d446c'] },
    contagem: ['ed215689', 'eb02c84c'],
    remover: ['ef24bcdf'],
    fotos: { e5b7869a3: 'escadas', e54447133: 'parede', e1d3c393: 'rosa', e6e72f1d: 'parede', eb02c84c: 'escadas', ec588c40: 'rir' },
    ancoras: { evento: 'ea0e5ac9', rsvp: 'e2db39b8', casal: 'e79811504' },
    novaGaleria: { antes: 'ec588c40', titulo: 'ecc35e42' },
    // o ficheiro desta fonte já não existe no WordPress: o original também usa a alternativa
    depois: (d) => { d.doc.customFonts = d.doc.customFonts?.filter((f) => !/wtvolkolak/i.test(f.src)); },
  }),
  emerald({
    wpId: 19308, slug: 'emerald-aurora', nome: 'Aurora',
    casal: ['e4ed632cb', 'e32a53d2'], datas: [['e48072249', ' • ']], dataLonga: ['e2344aba'],
    nomes: [['e688c604'], ['e7f9c9aa']],
    declaracoes: [['ed031e5e', 1], ['ed3685a7', 2]],
    programa: {
      em: 'e64e11d4',
      sai: ['eeeef2aa', 'e980639d', 'e24bdd2a', 'e6a4cb5a', 'e4873b60', 'ecf8539d', 'e43d8318', 'e7d2685e', 'ebfd1cf0', 'eb21b90e', 'e7d847ee', 'ebaafeee', 'ebc1622f', 'e5f2226b'],
      ordem: ['traco', 'momento', 'hora', 'separador', 'local', 'mapa'],
      amostras: { traco: 'eeeef2aa', momento: 'e980639d', hora: 'e24bdd2a', separador: 'e7d847ee', local: 'ebaafeee', mapa: 'e5f2226b' },
    },
    presentes: { botoes: [{ no: 'e698de25', mostra: 'tudo' }] },
    // o primeiro formulário era o da confirmação
    novoRsvp: { em: 'e37e954c' },
    mensagens: { em: 'eb6749bd', formulario: 'e4a7b536' },
    contagem: ['ed215689', 'eb02c84c'],
    remover: ['eecc585a', 'ef24bcdf'],
    fotos: { ec2d196d: 'campo', e54447133: 'campo', e1d3c393: 'deitados', eb02c84c: 'abraco', ec588c40: 'campo' },
    ancoras: { evento: 'e208e1d6', rsvp: 'efa68d7a', casal: 'e79811504' },
    novaGaleria: { antes: 'ec588c40', titulo: 'e5830c6d4' },
    // o degradé era em percentagem: com mais momentos a data ficava sobre o branco; passa a contar do topo
    depois: (d) => {
      d.css.push('.inv-n-e64e11d4{background-image:linear-gradient(180deg,#5D654600 147px,#6A8A63 661px)!important}');
      d.style('ec2d196d', 'desktop', { alignSelf: 'center' }); // o círculo da capa fica ao centro
    },
    logo: 'eb79a676',
  }),
  emerald({
    wpId: 38672, slug: 'emerald-noite', nome: 'Noite',
    casal: ['e4ed632cb'], datas: [['e48072249', ' • ']],
    nomes: [['e71aa1dc'], ['e6462f40']],
    programa: {
      em: 'e361b7bb',
      sai: ['e368f9d9', 'ec508a2f'],
      ordem: ['cabecalho', 'data', 'momento', 'hora', 'separador', 'local', 'mapa'],
      amostras: { item: 'e368f9d9', cabecalho: 'ea30b9fb', data: 'ed4795cd', momento: 'e9553825', hora: 'e103722f', separador: 'eefb2b8e', local: 'e9f90301', mapa: 'e2739418' },
    },
    presentes: {
      contas: { em: 'e2d2928c', sai: ['eef98f03', 'eb87a549', 'e3d8bdf1', 'ee2bffe3'], cartao: 'eef98f03', logo: 'ef831167', tipo: 'ee9ca93f', linha: 'e9be5dd1' },
      esconder: ['e6e120c4'],
    },
    galeriasFixas: { e254d1b4: ['pretoBranco', 'danca', 'maosPeito'] },
    remover: ['ef24bcdf'],
    fotos: { e5b7869a3: 'danca', e54447133: 'danca', e1d3c393: 'pretoBranco', e36977c9: 'beijoFormal', ec588c40: 'pretoBranco' },
    ancoras: { evento: 'ea0e5ac9', rsvp: 'e26759d84', casal: 'e79811504' },
    galeria: { no: 'e03d73ff', seccao: 'e90859ca' },
    logo: 'eb79a676',
  }),
  emerald({
    wpId: 19227, slug: 'emerald-uniao', nome: 'União',
    casal: ['e4ed632cb'], datas: [['e48072249', ' • ']], dataLonga: ['ec6a3755'],
    nomes: [['e71aa1dc'], ['e6462f40']],
    declaracoes: [['ed09d69e', 1], ['e3291385', 2]],
    programa: {
      em: 'e2702d9d',
      sai: ['e3a252e5', 'e82d6d0d', 'e17ee575', 'e514ad70', 'e734ee3b', 'e705744a', 'ede1efbb', 'eb3e8883', 'e15117cf', 'e1befbd7', 'e580daea', 'ee013794', 'efe3bf08', 'e797db0c', 'e3c52877', 'ef245ff6', 'e30e205f', 'eac2cd8d', 'ed16c8a9', 'e890713e', 'e385968c', 'e8b77ce7', 'ecae636f'],
      ordem: ['momento', 'hora', 'separador', 'local', 'mapa', 'traco'],
      amostras: { momento: 'e3a252e5', hora: 'e82d6d0d', separador: 'e17ee575', local: 'e514ad70', mapa: 'e734ee3b', traco: 'ede1efbb' },
      semUltimo: true,
    },
    presentes: { botoes: [{ no: 'e0e3ab8f', mostra: 'contas' }, { no: 'ec63e37d', mostra: 'artigos' }], esconder: ['e331b2ac'] },
    contagem: ['e2f81765', 'e7ccbcbf'],
    remover: ['ef3af578', 'e8426f57', 'ef24bcdf'],
    fotos: { e5b7869a3: 'jardimRetrato', e54447133: 'beijoFlores', e1d3c393: 'fatoAzul', e7ccbcbf: 'jardimRetrato', ec588c40: 'jardimPaisagem' },
    ancoras: { evento: 'e79811504', casal: 'e79811504' },
    galeria: { no: 'e254d1b4', seccao: 'e1f352354', esconder: ['e1b05319'] },
    logo: 'eb79a676',
  }),
  emerald({
    wpId: 9778, slug: 'emerald-lacos', nome: 'Laços',
    casal: ['e8a4b0a8', 'e5bab65c1'], datas: [['eee9bf98', ' • ']], dataLonga: [],
    nomes: [['ec5d7439'], ['e4d9aeae']], apelidos: ['e39c9831', 'e44e64e7'],
    declaracoes: [['eabf8084', 1], ['e16f37e5', 2]],
    textos: {
      e60680022: '<p>O Casamento de</p>',
      ebb9888f: '{{protagonistas.iniciais}}, uma história de dois',
      // o original celebrava também as bodas de papel daquele casal
      e3e5b68e: '<p>Gostávamos de convidá-lo(a) a comemorar a celebração do nosso <strong>Casamento</strong>. <br />Venha juntar-se a nós e ajudar-nos a celebrar de acordo com a agenda abaixo:</p>',
    },
    programa: {
      em: 'e7c87b44',
      sai: ['e2b2d84d', 'e71c0bc3'],
      ordem: ['data', 'traco', 'momento', 'hora', 'separador', 'local', 'mapa'],
      amostras: { item: 'e2b2d84d', data: 'e2430ad9', traco: 'e8f43088', momento: 'e7f7d4ea', hora: 'e28beb5c', separador: 'e3ef1f35', local: 'ebd33023', mapa: 'e4fac7c0' },
    },
    presentes: { botoes: [{ no: 'e53cf5e0', mostra: 'contas' }, { no: 'e225d167', mostra: 'artigos' }] },
    galeriasFixas: { e2e1a7aa: ['testa', 'casual', 'chapeu'] },
    remover: ['e45ea085'],
    fotos: { e1234de87: 'paredeBranca', e48564460: 'estudio', e0e9291a: 'beijoFlores', e72b0c67: 'paredeBranca' },
    ancoras: { evento: 'e28bbf70', rsvp: 'e2d12ba22', casal: 'ee833699' },
    novaGaleria: { antes: 'eafa6204', titulo: 'e5de57b1' },
    // com "justify" a primeira linha do nome abria um buraco entre as palavras
    depois: (d) => {
      d.style('e8a4b0a8', 'desktop', { textAlign: 'left' });
      d.style('e8a4b0a8', 'mobile', { textAlign: 'left' });
    },
    logo: 'ed97153b',
  }),
];
