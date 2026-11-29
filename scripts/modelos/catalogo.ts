// Os modelos do catálogo: 5 por pacote, cada um com a sua direção visual.
// As funcionalidades de cada pacote vêm da tabela "pacotes" (ver FUNCOES).
import type { Theme } from '../../src/convite/documento/schema';
import type { Estilo, Funcoes } from './blocos';

const tema = (primary: string, secondary: string, accent: string, background: string, heading: string, body: string, script: string, text = '#2e2a26', muted = '#8a8178'): Theme => ({
  colors: { primary, secondary, accent, text, muted, background },
  fonts: { heading, body, script },
});

// fotos (ids do Unsplash, licença Unsplash: uso livre)
const W = {
  maosAnel: '1529519195486-16945f0fb37f', beijoFlores: '1695281536457-01f9a07c575b', jardimRetrato: '1695281535578-ce371088bb3e',
  jardimPaisagem: '1633150747731-c945ec51b663', pretoBranco: '1684253866485-b26f847ff97e', praia: '1606495186270-395860907235',
  maosEscuro: '1507650029083-5092f9b2b2e6', rochas: '1621829845053-c8114fc01eb3', estudio: '1603214924133-5c2c78471b73',
  fatoAzul: '1551963474-cc9e699de3b4', paredeBranca: '1719499683843-721331f2495f', fatoBranco: '1664646449779-ee70428b3936',
  danca: '1483042673779-b26883c2100f', deitados: '1551963071-f21314365855', maosPeito: '1535428245347-3ab06a1b100a',
  tradicional: '1661332517932-2d441bfb2994', noivaCoral: '1618999114008-fbf937170cdb', ramoCasal: '1494955870715-979ca4f13bf0',
  sentados: '1511288702291-e55d6cfbe3b5', ramoVermelho: '1521543832500-49e69fb2bea2', beijoFormal: '1551963319-13ff32a5acd1',
};
const E = {
  casual: '1592599457454-e6ace3370314', campo: '1692457799626-4477193123c6', vermelho: '1611620004612-60be0a7838dd', parede: '1515015520803-1a2e0aadb290',
  rir: '1543260987-d0169ccf36f9', testa: '1526330690305-44075edade88', abraco: '1676257737673-d9358caf0982', anelPB: '1577947744466-acdebeff32d5',
  chapeu: '1515531980326-6244280b99c8', rosa: '1624228652393-eab1721b1899', anelPerto: '1633653331665-6397dceec7ae', escadas: '1633653332950-1557cf45c1fa',
};
const R = { escuro: '1605100804763-247f67b3557e', porDoSol: '1763129636638-615f11f1ad80', rosas: '1518370265276-f22b706aeac8', ouro: '1598560917807-1bae44bd2be8', peonias: '1515934751635-c81c6bc9a2d8' };
const F = { floral: '1561848355-890d054dc55a', ramo: '1595467959554-9ffcbf37f10f', corredor: '1469371670807-013ccf25f16a', rosa: '1572495754162-78a92305ea6a', hortensia: '1603026198288-6a94fa57e2af', paredeRosas: '1776437209317-e1f7bcff1300' };
const T = { papel: '1603484477859-abe6a73f9366', cartao: '1616410731303-6affae095a0a', branco: '1637325258040-d2f09636ecf6', kraft: '1787660474042-b64baafabaef' };
const M = { mesaFlores: '1511795409834-ef04bbd61622', mesaEscura: '1536392706976-e486e2ba97af', mesaAzul: '1519225421980-715cb0215aed', mesaRosa: '1525441273400-056e9c7517b3', velas: '1562050344-f7ad946cee35', menu: '1710587385270-08f30d66bf31', arco: '1769812343890-4e406a33cfbe', tapetes: '1677677403344-029c7fcd7300', corredorVerde: '1769812344081-92b3e2ac39c0', velasFlores: '1524777313293-86d2ab467344' };
const B = { baloes: '1530103862676-de8c9debad1d', confetis: '1513151233558-d860c5398176', boloEscuro: '1464349153735-7db50ed83c84', bolo: '1545696563-af8f6ec2295a', cupcakes: '1578922864601-79dcc7cbcea9', faiscas: '1513546493312-0066d7de3fd2', brinde: '1527529482837-4698179dc6ce', mulherBaloes: '1639304952143-32c399b22a53', vinteUm: '1611432579689-1955ddf44d00', pretoBaloes: '1758738180478-0fd260c86605', leopardo: '1758738180871-83c075d81fc6', lounge: '1792277872312-9eba6d1c56c4', criancas: '1765530950709-67e6af4ce3ad', mesaFesta: '1531956531700-dc0ee0f1f9a5', faisca: '1502035618526-6b2f1f5bca1b' };
const G = { sorriso: '1618355776464-8666794d2520', dois: '1594750852563-5ed8e0421d40', diploma: '1608485439523-25b28d982428', faixaVermelha: '1770028919746-f68e3095073f', caracois: '1623945194105-cd36c4433390', canudo: '1612214495858-4f32b96155a7', chapeuAr: '1623461482500-2cef002337b0', grupo: '1627556704243-5f0771d90783', retrato: '1559144975-22228b3bb1d3' };
const P = { bebe: '1566516171511-1c411a59c8ba', letras: '1638866406441-74dede2b2f51' };
const C = { plateia: '1540575467063-178a50c2df87', ecra: '1505373877841-8d25f7d46678', salao: '1511578314322-379afb476865', mesas: '1523580494863-6f3031224c94', palco: '1576085898323-218337e3e43c', orador: '1560439513-74b037a25d84', maos: '1550305080-4e029753abcf', conversa: '1775163560631-6ff15eb2fa1f' };

const fn = (o: Partial<Funcoes>): Funcoes => ({
  declaracao: false, programa: false, galeria: 0, presentes: false, lojas: false, felicitacoes: false,
  dressCode: false, menu: false, videoPreWedding: false, direto: false, capsula: false, musica: true, ...o,
});

/** Funcionalidades de cada pacote (tabela pacotes). */
export const FUNCOES: Record<number, Funcoes> = {
  23: fn({ declaracao: true, programa: true, galeria: 5 }), // Crystal
  24: fn({ declaracao: true, programa: true, galeria: 5, presentes: true, lojas: true, felicitacoes: true, dressCode: true }), // Emerald
  25: fn({ declaracao: true, programa: true, galeria: 5, presentes: true, lojas: true, felicitacoes: true, dressCode: true, menu: true, videoPreWedding: true, direto: true, capsula: true }), // Diamond
  21: fn({ galeria: 3 }), // Noivado Essencial
  20: fn({ declaracao: true, galeria: 5, presentes: true, lojas: true, felicitacoes: true, capsula: true }), // Noivado Completo
  19: fn({ galeria: 3 }), // Aniversário Essencial
  18: fn({ declaracao: true, galeria: 5, presentes: true, lojas: true, felicitacoes: true, capsula: true }), // Thousand Things
  22: fn({ declaracao: true, galeria: 5, presentes: true, lojas: true, felicitacoes: true, capsula: true }), // Graduação
  26: fn({ declaracao: true, programa: true, dressCode: true, musica: false }), // Corporativo
};

export const PACOTES: Record<number, string> = {
  23: 'Crystal', 24: 'Emerald', 25: 'Diamond', 21: 'Noivado Essencial', 20: 'Noivado Completo',
  19: 'Aniversário Essencial', 18: 'Thousand Things', 22: 'Graduação', 26: 'Corporativo',
};

const casamento = { tipo: 'casamento' as const, categoria: 'Casamento' };
const noivado = { tipo: 'noivado' as const, categoria: 'Noivado' };
const aniversario = { tipo: 'aniversario' as const, categoria: 'Aniversário' };
const graduacao = { tipo: 'graduacao' as const, categoria: 'Graduação' };
const corporativo = { tipo: 'corporativo' as const, categoria: 'Corporativo' };

export const ESTILOS: Estilo[] = [
  // ─── Crystal (design básico) ────────────────────────────────────────────────
  { ...casamento, pacoteId: 23, slug: 'crystal-perola', nome: 'Pérola',
    tema: tema('#8a6a3f', '#3b2f25', '#c9a96e', '#fbf8f3', 'Cormorant Garamond', 'Montserrat', 'Great Vibes'),
    fundos: ['#fbf8f3', '#ffffff'], titulos: 'script', capa: 'arco',
    fotos: { capa: W.jardimRetrato, retrato: W.paredeBranca, galeria: [W.beijoFlores, W.fatoAzul, W.ramoCasal, W.fatoBranco, W.maosAnel] },
    deco: { divisor: 'divisor-ornamental', canto: 'canto-floral', simbolo: 'aneis' }, contagem: 'minimal', programa: 'linha', galeria: 'grid', raio: 999 },
  { ...casamento, pacoteId: 23, slug: 'crystal-jardim', nome: 'Jardim',
    tema: tema('#55664a', '#2f3a2a', '#a3b58f', '#f4f1ea', 'Playfair Display', 'Lato', 'Pinyon Script'),
    fundos: ['#f4f1ea', '#ffffff'], titulos: 'script', capa: 'foto',
    fotos: { capa: W.jardimPaisagem, retrato: W.fatoAzul, contagem: M.corredorVerde, galeria: [W.jardimRetrato, M.arco, W.beijoFlores, W.ramoCasal, W.maosAnel] },
    deco: { divisor: 'floreado', canto: 'eucalipto', simbolo: 'coroa-folhas' }, recorte: 'curve', contagem: 'circles', programa: 'cartoes', galeria: 'grid', raio: 16 },
  { ...casamento, pacoteId: 23, slug: 'crystal-blush', nome: 'Blush',
    tema: tema('#a8586b', '#5a2b36', '#e2a9ad', '#fdf6f4', 'Cormorant Garamond', 'Raleway', 'Parisienne'),
    fundos: ['#fdf6f4', '#ffffff'], titulos: 'script', capa: 'moldura',
    fotos: { capa: W.estudio, retrato: W.beijoFlores, galeria: [W.ramoVermelho, W.fatoBranco, R.peonias, W.paredeBranca, W.deitados] },
    deco: { divisor: 'divisor-coracao', canto: 'peonia', simbolo: 'coracao-aneis' }, contagem: 'boxes', programa: 'linha', galeria: 'carousel', raio: 999 },
  { ...casamento, pacoteId: 23, slug: 'crystal-mar', nome: 'Mar & Areia',
    tema: tema('#2f5d6b', '#1f3c46', '#c8a97e', '#f7f3ec', 'Josefin Sans', 'Josefin Sans', 'Sacramento'),
    fundos: ['#f7f3ec', '#ffffff'], titulos: 'serif', capa: 'foto',
    fotos: { capa: W.praia, retrato: W.rochas, contagem: W.praia, galeria: [W.rochas, W.maosAnel, W.jardimRetrato, M.mesaAzul, W.fatoAzul] },
    deco: { divisor: 'divisor-losangos', simbolo: 'rings' }, recorte: 'waves', contagem: 'minimal', programa: 'cartoes', galeria: 'grid', raio: 999 },
  { ...casamento, pacoteId: 23, slug: 'crystal-essencia', nome: 'Essência',
    tema: tema('#1d1d1b', '#1d1d1b', '#b89b72', '#ffffff', 'Bodoni Moda', 'Jost', 'Allura'),
    fundos: ['#ffffff', '#f6f4f0'], titulos: 'serif', capa: 'dividida',
    fotos: { capa: W.paredeBranca, retrato: W.pretoBranco, galeria: [W.pretoBranco, W.fatoBranco, W.maosPeito, W.beijoFormal, W.danca] },
    deco: {}, contagem: 'minimal', programa: 'linha', galeria: 'grid', raio: 0 },

  // ─── Emerald (design personalizado) ─────────────────────────────────────────
  { ...casamento, pacoteId: 24, slug: 'emerald-esmeralda', nome: 'Esmeralda',
    tema: tema('#0f5c45', '#0d3a2d', '#c9a227', '#f6f3ea', 'Cinzel', 'Montserrat', 'Great Vibes'),
    fundos: ['#f6f3ea', '#ffffff', '#0d3a2d'], titulos: 'serif', capa: 'tipografica',
    fotos: { capa: W.maosPeito, retrato: W.maosPeito, contagem: M.velas, galeria: [W.fatoBranco, W.beijoFormal, W.danca, W.maosEscuro, M.mesaEscura] },
    deco: { divisor: 'deco-divider', canto: 'deco-corner', simbolo: 'diamond', moldura: 'moldura-art-deco' },
    contagem: 'circles', programa: 'cartoes', galeria: 'masonry', raio: 4, envelope: { color: '#f3ecdc', liner: '$primary', seal: '$accent' } },
  { ...casamento, pacoteId: 24, slug: 'emerald-capulana', nome: 'Capulana',
    tema: tema('#b5532f', '#263d2f', '#e0a43a', '#fbf3e6', 'Marcellus', 'Lato', 'Allura'),
    fundos: ['#fbf3e6', '#ffffff'], titulos: 'serif', capa: 'foto',
    fotos: { capa: W.tradicional, retrato: W.noivaCoral, contagem: M.tapetes, galeria: [W.noivaCoral, W.tradicional, W.sentados, W.maosEscuro, W.beijoFlores] },
    deco: { divisor: 'capulana-band', canto: 'acacia', simbolo: 'capulana-diamond' }, recorte: 'zigzag',
    contagem: 'boxes', programa: 'linha', galeria: 'grid', raio: 12, textos: { capaEyebrow: 'Lobolo & Casamento' } },
  { ...casamento, pacoteId: 24, slug: 'emerald-boho', nome: 'Terracota',
    tema: tema('#9c4a2f', '#4a2c22', '#d9a066', '#f6ede3', 'DM Serif Display', 'Jost', 'Alex Brush'),
    fundos: ['#f6ede3', '#fffaf4'], textura: T.cartao, titulos: 'script', capa: 'arco',
    fotos: { capa: W.rochas, retrato: W.sentados, contagem: M.tapetes, galeria: [M.tapetes, W.rochas, W.jardimPaisagem, F.floral, W.maosAnel] },
    deco: { divisor: 'ramo', canto: 'palm-leaf', simbolo: 'louros' },
    contagem: 'minimal', programa: 'cartoes', galeria: 'masonry', raio: 999, envelope: { color: '#d9b48f', liner: '$accent', seal: '#7a2e1f' } },
  { ...casamento, pacoteId: 24, slug: 'emerald-editorial', nome: 'Editorial',
    tema: tema('#111111', '#111111', '#a78b5f', '#f5f5f2', 'Bodoni Moda', 'Inter', 'Pinyon Script'),
    fundos: ['#f5f5f2', '#ffffff'], titulos: 'caps', capa: 'dividida',
    fotos: { capa: W.pretoBranco, retrato: W.fatoBranco, contagem: W.danca, galeria: [W.fatoBranco, W.danca, W.maosPeito, W.paredeBranca, W.beijoFormal] },
    deco: {}, contagem: 'boxes', programa: 'linha', galeria: 'carousel', raio: 0 },
  { ...casamento, pacoteId: 24, slug: 'emerald-bordeaux', nome: 'Bordeaux',
    tema: tema('#6d1a2b', '#3c0d17', '#c6a15b', '#fbf6f1', 'Playfair Display', 'Montserrat', 'Great Vibes'),
    fundos: ['#fbf6f1', '#ffffff'], titulos: 'script', capa: 'foto',
    fotos: { capa: W.sentados, retrato: W.ramoVermelho, contagem: M.velasFlores, galeria: [W.ramoVermelho, W.beijoFlores, R.rosas, W.danca, W.maosAnel] },
    deco: { divisor: 'floreado', canto: 'rosa-linha', simbolo: 'coracao-aneis' }, recorte: 'curve',
    contagem: 'circles', programa: 'linha', galeria: 'grid', raio: 999 },

  // ─── Diamond (design premium) ───────────────────────────────────────────────
  { ...casamento, pacoteId: 25, slug: 'diamond-noite', nome: 'Noite Art Déco',
    tema: tema('#1d2b4f', '#0f1830', '#d4b26a', '#f7f4ee', 'Cinzel', 'Montserrat', 'Great Vibes'),
    fundos: ['#f7f4ee', '#ffffff', '#0f1830'], titulos: 'serif', capa: 'tipografica', premium: true,
    fotos: { capa: W.fatoBranco, retrato: W.fatoBranco, contagem: M.mesaEscura, galeria: [W.danca, W.beijoFormal, W.maosEscuro, W.pretoBranco, M.velas] },
    deco: { divisor: 'deco-divider', canto: 'deco-corner', simbolo: 'deco-fan', moldura: 'moldura-art-deco' },
    contagem: 'circles', programa: 'cartoes', galeria: 'masonry', raio: 4, envelope: { color: '#1d2b4f', liner: '$accent', seal: '$accent' } },
  { ...casamento, pacoteId: 25, slug: 'diamond-cristal', nome: 'Cristal',
    tema: tema('#5f6b7a', '#2e3640', '#aab6c2', '#fbfcfd', 'Cormorant Garamond', 'Raleway', 'Pinyon Script'),
    fundos: ['#fbfcfd', '#ffffff'], textura: T.branco, titulos: 'script', capa: 'moldura', premium: true,
    fotos: { capa: W.fatoBranco, retrato: W.estudio, contagem: M.mesaAzul, galeria: [W.estudio, F.hortensia, W.paredeBranca, R.peonias, W.ramoCasal] },
    deco: { divisor: 'divisor-losangos', canto: 'gipsofila', simbolo: 'diamond' },
    contagem: 'minimal', programa: 'linha', galeria: 'carousel', raio: 999, envelope: { color: '#eef1f4', liner: '$accent', seal: '$primary' } },
  { ...casamento, pacoteId: 25, slug: 'diamond-black-tie', nome: 'Black Tie',
    tema: tema('#111111', '#0b0b0b', '#c9a227', '#faf7f0', 'Prata', 'Montserrat', 'Alex Brush'),
    fundos: ['#faf7f0', '#0b0b0b'], titulos: 'caps', capa: 'foto', premium: true,
    fotos: { capa: W.sentados, retrato: W.maosPeito, contagem: M.mesaEscura, galeria: [W.maosPeito, W.danca, W.pretoBranco, M.velas, W.maosEscuro] },
    deco: { divisor: 'divisor-ornamental', canto: 'nouveau-corner', simbolo: 'tacas' },
    contagem: 'boxes', programa: 'cartoes', galeria: 'grid', raio: 0, envelope: { color: '#111111', liner: '$accent', seal: '$accent' } },
  { ...casamento, pacoteId: 25, slug: 'diamond-champanhe', nome: 'Champanhe',
    tema: tema('#8c6d46', '#4b3a28', '#d8bf8f', '#fbf7f0', 'Cormorant Garamond', 'Lato', 'Great Vibes'),
    fundos: ['#fbf7f0', '#ffffff'], textura: T.branco, titulos: 'script', capa: 'arco', premium: true,
    fotos: { capa: W.beijoFlores, retrato: W.ramoCasal, contagem: M.mesaFlores, galeria: [W.ramoCasal, M.mesaRosa, W.jardimRetrato, F.paredeRosas, W.maosAnel] },
    deco: { divisor: 'floreado', canto: 'canto-floral', simbolo: 'brilhos' },
    contagem: 'circles', programa: 'linha', galeria: 'masonry', raio: 999, envelope: { color: '#efe2c8', liner: '$accent', seal: '$primary' } },
  { ...casamento, pacoteId: 25, slug: 'diamond-botanico', nome: 'Jardim Real',
    tema: tema('#3f5a3c', '#1f2e1e', '#c2a36b', '#f6f2e9', 'Playfair Display', 'Jost', 'Pinyon Script'),
    fundos: ['#f6f2e9', '#ffffff'], titulos: 'script', capa: 'dividida', premium: true,
    fotos: { capa: W.fatoAzul, retrato: W.jardimRetrato, contagem: M.arco, galeria: [M.arco, W.jardimPaisagem, W.jardimRetrato, F.ramo, M.corredorVerde] },
    deco: { divisor: 'ramo', canto: 'eucalipto', simbolo: 'louros' }, recorte: 'curve',
    contagem: 'boxes', programa: 'cartoes', galeria: 'carousel', raio: 12, envelope: { color: '#e9e3d3', liner: '$primary', seal: '$accent' } },

  // ─── Noivado Essencial ──────────────────────────────────────────────────────
  { ...noivado, pacoteId: 21, slug: 'noivado-promessa', nome: 'Promessa',
    tema: tema('#9b6b43', '#4a3424', '#d9b38c', '#fcf7f2', 'Cormorant Garamond', 'Montserrat', 'Great Vibes'),
    fundos: ['#fcf7f2', '#ffffff'], titulos: 'script', capa: 'arco',
    fotos: { capa: E.rosa, galeria: [E.anelPerto, E.testa, E.escadas] },
    deco: { divisor: 'divisor-coracao', canto: 'rosa-linha', simbolo: 'rings' }, contagem: 'minimal', programa: 'linha', galeria: 'grid', raio: 999 },
  { ...noivado, pacoteId: 21, slug: 'noivado-por-do-sol', nome: 'Pôr do Sol',
    tema: tema('#c0613a', '#4a2618', '#f0a868', '#fff7f0', 'DM Serif Display', 'Poppins', 'Sacramento'),
    fundos: ['#fff7f0', '#ffffff'], titulos: 'serif', capa: 'foto',
    fotos: { capa: R.porDoSol, contagem: R.porDoSol, galeria: [E.campo, E.casual, E.rir] },
    deco: { divisor: 'ramo', simbolo: 'heart-outline' }, recorte: 'waves', contagem: 'boxes', programa: 'linha', galeria: 'carousel', raio: 999 },
  { ...noivado, pacoteId: 21, slug: 'noivado-linho', nome: 'Linho',
    tema: tema('#6b5a4a', '#3d3229', '#b49b7f', '#f3ede4', 'EB Garamond', 'Lato', 'Alex Brush'),
    fundos: ['#f3ede4', '#fbf8f3'], textura: T.cartao, titulos: 'script', capa: 'moldura',
    fotos: { capa: E.campo, galeria: [E.abraco, R.ouro, E.parede] },
    deco: { divisor: 'floreado', canto: 'gipsofila', simbolo: 'ring' }, contagem: 'minimal', programa: 'linha', galeria: 'grid', raio: 4 },
  { ...noivado, pacoteId: 21, slug: 'noivado-oliva', nome: 'Oliva',
    tema: tema('#59623c', '#2d321f', '#a5ae76', '#f6f5ee', 'Fraunces', 'Inter', 'Pinyon Script'),
    fundos: ['#f6f5ee', '#ffffff'], titulos: 'serif', capa: 'dividida',
    fotos: { capa: E.abraco, contagem: M.corredorVerde, galeria: [E.escadas, E.anelPB, E.campo] },
    deco: { divisor: 'olive', simbolo: 'laurel' }, contagem: 'circles', programa: 'linha', galeria: 'grid', raio: 12 },
  { ...noivado, pacoteId: 21, slug: 'noivado-lilas', nome: 'Lilás',
    tema: tema('#6b5b95', '#3b2f5c', '#c3b1e1', '#faf8fd', 'Cormorant Garamond', 'Raleway', 'Parisienne'),
    fundos: ['#faf8fd', '#ffffff', '#3b2f5c'], titulos: 'script', capa: 'tipografica',
    fotos: { capa: E.parede, galeria: [E.parede, E.escadas, E.anelPerto] },
    deco: { divisor: 'divisor-losangos', canto: 'sakura', simbolo: 'diamond', moldura: 'moldura-oval' }, contagem: 'boxes', programa: 'linha', galeria: 'carousel', raio: 999 },

  // ─── Noivado Completo ───────────────────────────────────────────────────────
  { ...noivado, pacoteId: 20, slug: 'noivado-anel-de-ouro', nome: 'Anel de Ouro',
    tema: tema('#1f1a17', '#14110f', '#c8a35b', '#faf6ef', 'Cinzel', 'Montserrat', 'Great Vibes'),
    fundos: ['#faf6ef', '#ffffff', '#14110f'], titulos: 'serif', capa: 'foto',
    fotos: { capa: R.escuro, retrato: E.vermelho, contagem: R.escuro, galeria: [E.vermelho, E.anelPerto, E.parede, E.testa, R.ouro] },
    deco: { divisor: 'divisor-ornamental', simbolo: 'ring' },
    contagem: 'circles', programa: 'cartoes', galeria: 'masonry', raio: 4, envelope: { color: '#1f1a17', liner: '$accent', seal: '$accent' } },
  { ...noivado, pacoteId: 20, slug: 'noivado-paixao', nome: 'Paixão',
    tema: tema('#8e1b2c', '#4a0e17', '#d98c8c', '#fdf5f4', 'Playfair Display', 'Lato', 'Alex Brush'),
    fundos: ['#fdf5f4', '#ffffff'], titulos: 'script', capa: 'foto',
    fotos: { capa: R.rosas, retrato: E.rosa, galeria: [E.rosa, E.testa, R.rosas, E.abraco, E.anelPB] },
    deco: { divisor: 'divisor-coracao', canto: 'rosa-linha', simbolo: 'heart' }, recorte: 'curve', contagem: 'boxes', programa: 'linha', galeria: 'grid', raio: 999 },
  { ...noivado, pacoteId: 20, slug: 'noivado-jardim-ingles', nome: 'Jardim Inglês',
    tema: tema('#6c7a5a', '#3a4430', '#e3a7a1', '#f8f5ef', 'Cormorant Garamond', 'Jost', 'Pinyon Script'),
    fundos: ['#f8f5ef', '#ffffff'], textura: T.branco, titulos: 'script', capa: 'arco',
    fotos: { capa: E.escadas, retrato: E.campo, galeria: [E.campo, F.ramo, E.casual, R.peonias, E.chapeu] },
    deco: { divisor: 'floreado', canto: 'peonia', simbolo: 'coroa-folhas' }, contagem: 'minimal', programa: 'cartoes', galeria: 'carousel', raio: 999 },
  { ...noivado, pacoteId: 20, slug: 'noivado-grafite', nome: 'Grafite',
    tema: tema('#2b2b2b', '#1c1c1c', '#c47f4f', '#f4f2ef', 'Bodoni Moda', 'Manrope', 'Italiana'),
    fundos: ['#f4f2ef', '#ffffff'], titulos: 'caps', capa: 'dividida',
    fotos: { capa: E.parede, retrato: E.chapeu, contagem: E.anelPB, galeria: [E.chapeu, E.rir, E.anelPB, E.vermelho, E.testa] },
    deco: {}, contagem: 'boxes', programa: 'linha', galeria: 'grid', raio: 0 },
  { ...noivado, pacoteId: 20, slug: 'noivado-capulana', nome: 'Capulana Turquesa',
    tema: tema('#1e5b6e', '#12323d', '#e8a33d', '#fbf4e8', 'Marcellus', 'Lato', 'Allura'),
    fundos: ['#fbf4e8', '#ffffff'], titulos: 'serif', capa: 'moldura',
    fotos: { capa: E.abraco, retrato: E.rir, galeria: [E.rir, E.casual, E.campo, E.escadas, E.anelPerto] },
    deco: { divisor: 'capulana-band', canto: 'acacia', simbolo: 'capulana-diamond' }, recorte: 'zigzag', contagem: 'circles', programa: 'cartoes', galeria: 'masonry', raio: 12 },

  // ─── Aniversário Essencial ──────────────────────────────────────────────────
  { ...aniversario, pacoteId: 19, slug: 'aniversario-baloes', nome: 'Balões',
    tema: tema('#d36b8c', '#5b3a6e', '#f4b6c8', '#fff8fb', 'Fredoka', 'Nunito', 'Sacramento'),
    fundos: ['#fff8fb', '#ffffff'], titulos: 'serif', capa: 'foto',
    fotos: { capa: B.baloes, galeria: [B.mulherBaloes, B.vinteUm, B.cupcakes] },
    deco: { divisor: 'divisor-coracao', simbolo: 'baloes' }, recorte: 'waves', contagem: 'boxes', programa: 'linha', galeria: 'grid', raio: 999 },
  { ...aniversario, pacoteId: 19, slug: 'aniversario-confetis', nome: 'Confetis',
    tema: tema('#0f7c8c', '#0b4f59', '#ffbe3d', '#f2fbfc', 'Baloo 2', 'Poppins', 'Pacifico'),
    fundos: ['#f2fbfc', '#ffffff'], titulos: 'caps', capa: 'foto',
    fotos: { capa: B.confetis, contagem: B.confetis, galeria: [B.mesaFesta, B.brinde, B.bolo] },
    deco: { simbolo: 'confetis' }, contagem: 'circles', programa: 'linha', galeria: 'carousel', raio: 16 },
  { ...aniversario, pacoteId: 19, slug: 'aniversario-glam', nome: 'Glam',
    tema: tema('#111111', '#0a0a0a', '#d4af37', '#faf7f0', 'Playfair Display', 'Montserrat', 'Great Vibes'),
    fundos: ['#faf7f0', '#0a0a0a'], titulos: 'script', capa: 'dividida',
    fotos: { capa: B.pretoBaloes, contagem: B.faisca, galeria: [B.lounge, B.leopardo, B.faiscas] },
    deco: { divisor: 'divisor-ornamental', simbolo: 'brilhos' }, contagem: 'minimal', programa: 'linha', galeria: 'grid', raio: 0 },
  { ...aniversario, pacoteId: 19, slug: 'aniversario-rosa', nome: 'Rosa Chiclete',
    tema: tema('#e0457b', '#6b1d3d', '#ffb3cd', '#fff5f8', 'Abril Fatface', 'Poppins', 'Satisfy'),
    fundos: ['#fff5f8', '#ffffff'], titulos: 'serif', capa: 'moldura',
    fotos: { capa: B.vinteUm, galeria: [B.mulherBaloes, B.cupcakes, B.bolo] },
    deco: { divisor: 'divisor-coracao', simbolo: 'bolo' }, contagem: 'boxes', programa: 'linha', galeria: 'masonry', raio: 999,
    textos: { capaSub: 'faz 21 anos', boasVindas: 'Vinte e um anos merecem uma festa inesquecível! Venha dançar, brindar e celebrar comigo esta nova fase.' } },
  { ...aniversario, pacoteId: 19, slug: 'aniversario-arco-iris', nome: 'Arco-íris',
    tema: tema('#4a6fdc', '#2d3f8a', '#ffcc4d', '#f7f9ff', 'Fredoka', 'Nunito', 'Sacramento'),
    fundos: ['#f7f9ff', '#ffffff'], titulos: 'caps', capa: 'foto',
    fotos: { capa: B.criancas, galeria: [B.mesaFesta, B.cupcakes, B.baloes] },
    deco: { simbolo: 'star' }, recorte: 'waves', contagem: 'circles', programa: 'linha', galeria: 'carousel', raio: 24,
    textos: { capaEyebrow: 'Festa de aniversário', capaSub: 'faz 5 anos', boasVindas: 'Vai haver balões, bolo, jogos e muita diversão! Venha brincar connosco e ajudar a soprar as velas.', rodape: 'Esperamos por ti!' } },

  // ─── Thousand Things ────────────────────────────────────────────────────────
  { ...aniversario, pacoteId: 18, slug: 'thousand-estrelas', nome: 'Mil Estrelas',
    tema: tema('#1c2a5a', '#0d1533', '#e5c07b', '#f6f4ef', 'Cinzel', 'Montserrat', 'Great Vibes'),
    fundos: ['#f6f4ef', '#ffffff', '#0d1533'], titulos: 'serif', capa: 'foto',
    fotos: { capa: B.faiscas, retrato: B.lounge, contagem: B.faisca, galeria: [B.lounge, B.brinde, B.boloEscuro, B.pretoBaloes, B.faiscas] },
    deco: { divisor: 'divisor-losangos', simbolo: 'sparkle' }, contagem: 'circles', programa: 'cartoes', galeria: 'masonry', raio: 4 },
  { ...aniversario, pacoteId: 18, slug: 'thousand-leopardo', nome: 'Leopardo Chic',
    tema: tema('#2b2118', '#17110b', '#c79a4b', '#f7f1e8', 'Bodoni Moda', 'Jost', 'Alex Brush'),
    fundos: ['#f7f1e8', '#ffffff'], titulos: 'caps', capa: 'dividida',
    fotos: { capa: B.lounge, retrato: B.pretoBaloes, contagem: B.leopardo, galeria: [B.leopardo, B.pretoBaloes, B.boloEscuro, B.brinde, B.faiscas] },
    deco: { simbolo: 'tacas' }, contagem: 'minimal', programa: 'linha', galeria: 'grid', raio: 0 },
  { ...aniversario, pacoteId: 18, slug: 'thousand-aquarela', nome: 'Aquarela',
    tema: tema('#b25d73', '#5c2f3c', '#f0b7a4', '#fdf8f5', 'Cormorant Garamond', 'Lato', 'Parisienne'),
    fundos: ['#fdf8f5', '#ffffff'], textura: T.branco, titulos: 'script', capa: 'arco',
    fotos: { capa: B.mulherBaloes, retrato: B.vinteUm, galeria: [B.vinteUm, B.bolo, F.paredeRosas, B.cupcakes, F.floral] },
    deco: { divisor: 'floreado', canto: 'peonia', simbolo: 'bolo' }, contagem: 'boxes', programa: 'cartoes', galeria: 'carousel', raio: 999 },
  { ...aniversario, pacoteId: 18, slug: 'thousand-neon', nome: 'Neon',
    tema: tema('#7b2ff7', '#1b0b3a', '#ff4fa3', '#faf7ff', 'Syne', 'Manrope', 'Sacramento'),
    fundos: ['#faf7ff', '#ffffff', '#1b0b3a'], titulos: 'caps', capa: 'foto',
    fotos: { capa: B.brinde, retrato: B.pretoBaloes, contagem: B.confetis, galeria: [B.mesaFesta, B.brinde, B.faisca, B.confetis, B.boloEscuro] },
    deco: { simbolo: 'bubbles' }, recorte: 'tilt', contagem: 'boxes', programa: 'linha', galeria: 'masonry', raio: 16 },
  { tipo: 'batizado', categoria: 'Batizado', pacoteId: 18, slug: 'thousand-batizado', nome: 'Céu (batizado)',
    tema: tema('#4f7cac', '#29486b', '#a9c6e8', '#f5f9fd', 'Cormorant Garamond', 'Raleway', 'Great Vibes'),
    fundos: ['#f5f9fd', '#ffffff'], titulos: 'script', capa: 'arco',
    fotos: { capa: P.bebe, galeria: [P.letras, F.hortensia, F.rosa, F.ramo, B.bolo] },
    deco: { divisor: 'divisor-ornamental', canto: 'nuvem', simbolo: 'pomba' }, contagem: 'minimal', programa: 'linha', galeria: 'grid', raio: 999 },

  // ─── Graduação ──────────────────────────────────────────────────────────────
  { ...graduacao, pacoteId: 22, slug: 'graduacao-beca', nome: 'Beca Clássica',
    tema: tema('#8b1e2b', '#111111', '#d4af37', '#faf7f2', 'Cinzel', 'Montserrat', 'Great Vibes'),
    fundos: ['#faf7f2', '#ffffff', '#111111'], titulos: 'serif', capa: 'foto',
    fotos: { capa: G.faixaVermelha, retrato: G.caracois, contagem: G.grupo, galeria: [G.chapeuAr, G.grupo, G.dois, G.canudo, G.sorriso] },
    deco: { divisor: 'divisor-ornamental', simbolo: 'beca' }, contagem: 'circles', programa: 'cartoes', galeria: 'masonry', raio: 4 },
  { ...graduacao, pacoteId: 22, slug: 'graduacao-academico', nome: 'Académico',
    tema: tema('#1f3a68', '#0f1f3a', '#c9a227', '#f5f7fb', 'Libre Baskerville', 'Inter', 'Pinyon Script'),
    fundos: ['#f5f7fb', '#ffffff'], titulos: 'caps', capa: 'dividida',
    fotos: { capa: G.diploma, retrato: G.dois, contagem: G.grupo, galeria: [G.dois, G.grupo, G.canudo, G.retrato, G.chapeuAr] },
    deco: { simbolo: 'louros' }, contagem: 'boxes', programa: 'linha', galeria: 'grid', raio: 8,
    textos: { declaracaoTitulo: 'Mensagem do graduado', capaSub: 'Licenciatura em Engenharia Civil · Turma de {{evento.ano}}' } },
  { ...graduacao, pacoteId: 22, slug: 'graduacao-esperanca', nome: 'Esperança',
    tema: tema('#24614a', '#133528', '#9fd3a9', '#f4f9f5', 'DM Serif Display', 'Lato', 'Sacramento'),
    fundos: ['#f4f9f5', '#ffffff'], titulos: 'serif', capa: 'arco',
    fotos: { capa: G.caracois, retrato: G.canudo, galeria: [G.canudo, G.sorriso, G.chapeuAr, G.retrato, G.faixaVermelha] },
    deco: { divisor: 'olive', canto: 'eucalipto', simbolo: 'laurel' }, recorte: 'curve', contagem: 'minimal', programa: 'cartoes', galeria: 'carousel', raio: 999 },
  { ...graduacao, pacoteId: 22, slug: 'graduacao-bold', nome: 'Bold',
    tema: tema('#111111', '#111111', '#ffc93c', '#fffdf5', 'Space Grotesk', 'Inter', 'Sacramento'),
    fundos: ['#fffdf5', '#ffffff', '#111111'], titulos: 'caps', capa: 'foto',
    fotos: { capa: G.chapeuAr, retrato: G.retrato, contagem: G.grupo, galeria: [G.grupo, G.retrato, G.sorriso, G.dois, G.canudo] },
    deco: { simbolo: 'star' }, recorte: 'tilt', contagem: 'boxes', programa: 'linha', galeria: 'grid', raio: 0 },
  { ...graduacao, pacoteId: 22, slug: 'graduacao-bordo', nome: 'Bordô',
    tema: tema('#6d2433', '#3a1119', '#d7b98e', '#fbf6f2', 'Playfair Display', 'Raleway', 'Great Vibes'),
    fundos: ['#fbf6f2', '#ffffff'], titulos: 'script', capa: 'moldura',
    fotos: { capa: G.sorriso, retrato: G.faixaVermelha, galeria: [G.faixaVermelha, G.caracois, G.chapeuAr, G.canudo, G.grupo] },
    deco: { divisor: 'floreado', canto: 'louros', simbolo: 'beca' }, contagem: 'circles', programa: 'cartoes', galeria: 'masonry', raio: 999 },

  // ─── Corporativo ────────────────────────────────────────────────────────────
  { ...corporativo, pacoteId: 26, slug: 'corporativo-executivo', nome: 'Executivo',
    tema: tema('#0b3d91', '#071f4a', '#3fa9f5', '#f5f8fc', 'Montserrat', 'Inter', 'Great Vibes', '#1d2433', '#66708a'),
    fundos: ['#f5f8fc', '#ffffff'], titulos: 'caps', capa: 'foto',
    fotos: { capa: C.salao, contagem: C.plateia, galeria: [] },
    deco: {}, contagem: 'boxes', programa: 'cartoes', galeria: 'grid', raio: 8 },
  { ...corporativo, pacoteId: 26, slug: 'corporativo-gala', nome: 'Gala',
    tema: tema('#111111', '#0b0b0b', '#c9a227', '#faf8f3', 'Cinzel', 'Montserrat', 'Great Vibes'),
    fundos: ['#faf8f3', '#ffffff', '#0b0b0b'], titulos: 'serif', capa: 'tipografica',
    fotos: { capa: C.conversa, contagem: C.conversa, galeria: [] },
    deco: { divisor: 'deco-divider', simbolo: 'deco-fan', moldura: 'moldura-art-deco' }, contagem: 'circles', programa: 'linha', galeria: 'grid', raio: 0,
    textos: { capaTitulo: 'Gala Anual {{evento.ano}}', capaEyebrow: '{{evento.organizacao}} convida', declaracao: 'Uma noite para celebrar as pessoas que fazem a nossa história: reconhecimento das equipas, jantar de gala e música ao vivo.', programa: [['19:00', 'Recepção & cocktail', ''], ['20:00', 'Discurso de boas-vindas', 'Presidente do Conselho'], ['20:30', 'Jantar de gala', ''], ['22:00', 'Prémios de mérito', ''], ['23:00', 'Música ao vivo', '']] } },
  { ...corporativo, pacoteId: 26, slug: 'corporativo-tech', nome: 'Tech Summit',
    tema: tema('#5b3df5', '#0e0b2a', '#00d1b2', '#f6f5ff', 'Space Grotesk', 'Inter', 'Sacramento', '#1b1838', '#6e6a8f'),
    fundos: ['#f6f5ff', '#ffffff'], titulos: 'caps', capa: 'foto',
    fotos: { capa: C.ecra, contagem: C.maos, galeria: [] },
    deco: {}, recorte: 'tilt', contagem: 'boxes', programa: 'cartoes', galeria: 'grid', raio: 14,
    textos: { capaTitulo: 'Tech Summit Maputo' } },
  { ...corporativo, pacoteId: 26, slug: 'corporativo-lancamento', nome: 'Lançamento',
    tema: tema('#e2574c', '#1f2933', '#f4a259', '#ffffff', 'Syne', 'Manrope', 'Sacramento', '#1f2933', '#6b7783'),
    fundos: ['#ffffff', '#fbf3ef'], titulos: 'caps', capa: 'dividida',
    fotos: { capa: C.orador, contagem: C.palco, galeria: [] },
    deco: {}, contagem: 'minimal', programa: 'linha', galeria: 'grid', raio: 999,
    textos: { capaTitulo: 'Lançamento da Nova Linha', declaracaoTitulo: 'O que vai descobrir', declaracao: 'Apresentamos em primeira mão a nossa nova linha de produtos, com demonstrações ao vivo, conversas com a equipa e um cocktail de celebração.' } },
  { ...corporativo, pacoteId: 26, slug: 'corporativo-sustentabilidade', nome: 'Fórum Verde',
    tema: tema('#1f6f50', '#0f3a2a', '#8bc34a', '#f5faf6', 'Fraunces', 'Inter', 'Sacramento', '#1d2a24', '#61756b'),
    fundos: ['#f5faf6', '#ffffff'], titulos: 'serif', capa: 'foto',
    fotos: { capa: C.mesas, contagem: C.plateia, galeria: [] },
    deco: { divisor: 'olive', simbolo: 'herb' }, recorte: 'waves', contagem: 'circles', programa: 'cartoes', galeria: 'grid', raio: 16,
    textos: { capaTitulo: 'Fórum Verde {{evento.ano}}', declaracao: 'Um dia dedicado a negócios mais sustentáveis: casos reais de empresas moçambicanas, painéis sobre energia limpa e economia circular, e espaço para criar parcerias.' } },
];

/** Todas as fotos usadas (para enviar para o nosso armazenamento). */
export const fotosUsadas = () => [...new Set(ESTILOS.flatMap((s) => [s.fotos.capa, s.fotos.retrato, s.fotos.contagem, s.textura, ...s.fotos.galeria].filter(Boolean) as string[]))];
