// Crystal — Maresia: o convite "vewedding" (Elementor, página 19050) como modelo do pacote Crystal.
// O desenho é o do original (convertido pelo importador); aqui só se trocam os dados pessoais por
// variáveis e blocos do painel, e as fotos dos noivos por fotos livres com o mesmo ambiente.
// Sem a secção de presentes: o pacote Crystal não os inclui.
import type { InviteDoc } from '../../../src/convite/documento/schema';
import { ICONES } from '../../../src/convite/editor/library/icones';
import { Doc, no } from './doc';
import type { Receita } from './index';

// fotos (ids do Unsplash, licença Unsplash: uso livre)
const FOTOS = {
  rochas: '1621829845053-c8114fc01eb3', // casal nas rochas ao fim da tarde (capa, boas-vindas)
  pretoBranco: '1684253866485-b26f847ff97e', // fundo do cartão do programa
  abraco: '1676257737673-d9358caf0982', // entre as declarações
  praia: '1606495186270-395860907235', // arco da contagem decrescente
  campo: '1692457799626-4477193123c6', // rodapé
};

// recursos da Limintso já copiados para o nosso armazenamento (ver Docs/import/templates/19050.json)
const SANITY = 'https://cdn.sanity.io';
const ANEIS = `${SANITY}/images/8qukz1b9/production/5580219ce0db5e70fc20038a9b87a1afc0a57d3f-251x251.png`;
const LOGO = `${SANITY}/images/8qukz1b9/production/202da07041e6353f19bdecf9dbf37fad2f171a69-745x172.png`;
const LOTTIE_SCROLL = `${SANITY}/files/8qukz1b9/production/912a9ac3b25c33b9d5626f66ee36b0104b47debe.json`;
const FONTE_ASSINATURA = `${SANITY}/files/8qukz1b9/production/80b42a01988fa6467f9ae842606c963c88f254d4.ttf`;

const icone = (key: string) => ICONES.find((i) => i.key === key)!.svg;
const pais = (rotulo: string) => `<p><span style="text-decoration: underline;">${rotulo}</span><br>Nome do Pai<br>e<br>Nome da Mãe</p>`;

// afinações que os estilos do editor não cobrem (os textos dentro dos blocos do painel, a música)
const CSS = `
.inv-n-eprograma .inv-programa-momento{font-family:'Montserrat',sans-serif;font-style:italic;font-weight:300;font-size:19px;letter-spacing:.5px}
.inv-n-eprograma .inv-programa-hora{font-size:17px;letter-spacing:.5px}
.inv-n-eprograma .inv-programa-local{font-size:22px}
.inv-n-eprograma .inv-programa-mapa-btn{font-family:'Quicksand',sans-serif;font-size:16px;padding:8px 32px;border-color:#FFFFFF}
.inv-n-eprograma .inv-programa-sep>span{width:30px;height:30px}
.inv-n-e95b651e .inv-countdown-unit{background:#FFFFFF;border:2px solid #B3AFA4;border-radius:15px;padding:10px 2px}
.inv-n-e95b651e .inv-countdown-label{font-family:'Josefin Sans',sans-serif;font-size:16px;letter-spacing:0;text-transform:none;color:#B3AFA4;opacity:1;margin-top:6px}
.inv-n-e95b651e .inv-countdown-done{font-family:'Josefin Sans',sans-serif;font-size:18px;font-weight:400;color:#9B9B9B;width:100%;padding:12px 0}
.inv-n-e2867648::first-letter{text-transform:uppercase}
.inv-music{left:25px;right:auto;bottom:67px;width:42px;height:42px;background:#DCB349;color:#FFFFFF;z-index:71}
.inv-n-e5c4f1903{bottom:-27px}
`.trim();

export const maresia: Receita = {
  wpId: 19050,
  slug: 'crystal-maresia',
  nome: 'Maresia',
  pacoteId: 23,
  tipo: 'casamento',
  categoria: 'Casamento',
  aplicar(doc: InviteDoc, img) {
    const d = new Doc(doc);
    doc.meta.title = 'Crystal — Maresia';

    // ─── capa e boas-vindas ────────────────────────────────────────────────
    d.html('e4ed632cb', '{{protagonistas}}');
    d.html('e48072249', '<p>{{evento.diaNum}} • {{evento.mesNum}} • {{evento.ano}}</p>');
    d.backgroundImage('e5b7869a3', img(FOTOS.rochas));
    d.backgroundImage('e54447133', img(FOTOS.rochas));
    // no telemóvel o escurecimento das boas-vindas começa mais abaixo (55% → 100%)
    const bv = d.get('e54447133').style.desktop.background;
    if (bv?.kind === 'image') d.style('e54447133', 'mobile', { background: { ...bv, overlayGradient: { angle: 180, stops: [{ color: 'rgba(255,255,255,0)', at: 55 }, { color: '#000102', at: 100 }] } } });
    // "Bem-vindo/a" (Josefin, negrito) e o nome do convidado (Cinzel, como o h2 do original)
    d.html('e629547b', 'Bem-vindo/a');
    d.style('e629547b', 'desktop', { fontFamily: 'Josefin Sans', fontWeight: 700, fontSize: 20, lineHeight: 1.5, color: '#FFFFFF', margin: [0, 0, 22, 0] });
    d.insert(no('econvidado', 'text', { html: '{{convidado.nome}}', tag: 'h2' }, {
      desktop: { fontFamily: 'Cinzel', fontSize: 20, lineHeight: 1.2, letterSpacing: 0.6, textTransform: 'uppercase', color: '#FFFFFF', textAlign: 'center', margin: [0, 0, 16, 0] },
    }), { after: 'e629547b' });
    d.get<'lottie'>('e34959243').props.src = LOTTIE_SCROLL;

    // ─── versículo ─────────────────────────────────────────────────────────
    d.get<'image'>('ecbd6e19').props.src = ANEIS;
    d.html('eacf884b', '<p>“Para que todos vejam, e saibam, e considerem, e juntamente entendam que a mão do Senhor fez isto.”</p><p><strong>Isaías 41:20</strong></p>');

    // ─── os noivos ─────────────────────────────────────────────────────────
    // a imagem de fundo do telemóvel estava tapada por uma sobreposição opaca: fica a cor
    d.style('e79811504', 'desktop', { background: { kind: 'color', color: '#E2E2E2' } });
    d.style('e79811504', 'mobile', { background: undefined });
    d.html('e688c604', '{{protagonista1}}');
    d.html('e5c3cb1c', pais('Filha de'));
    d.html('e7f9c9aa', '{{protagonista2}}');
    d.html('e6f3da68', pais('Filho de'));

    // declarações do painel, uma de cada lado da foto (como as duas cartas do original)
    for (const [ordem, id] of [[1, 'e7415447'], [2, 'ee22533c']] as const) {
      const antigo = d.get(id);
      const decl = no(`edeclaracao${ordem}`, 'statements', { variant: 'classic', showNames: true, accentColor: '#B3AFA4', hideSectionWhenEmpty: false, only: ordem }, {
        desktop: { fontFamily: '$body', fontSize: 17, lineHeight: 1.69, color: '#000000', width: '35%', padding: [10, 0, 10, 0] },
        mobile: { width: '100%', padding: [20, 20, 20, 20] },
      }, { animation: antigo.animation });
      d.insert(decl, { after: id });
      d.remove(id);
    }
    d.get<'image'>('e72b02a5').props.src = img(FOTOS.abraco, 1200);

    // ─── convite e programa ───────────────────────────────────────────────
    d.get<'section'>('ea0e5ac9').props.anchor = 'evento';
    d.backgroundImage('e6e72f1d', img(FOTOS.pretoBranco));
    d.html('e2867648', '{{evento.diaSemana}}<br>{{evento.data}}'); // "Sábado" (::first-letter no CSS abaixo)
    // os momentos passam a vir do painel: o bloco Programa (centrado) substitui os textos fixos
    const card = d.get<'container'>('e6e72f1d');
    for (const id of card.children.slice(card.children.indexOf('e271b1a1') + 1)) d.remove(id);
    d.insert(no('eprograma', 'program', {
      variant: 'stacked', showLocal: true, showMap: true, accentColor: '#B0B0B0', hideSectionWhenEmpty: false,
      separatorIcon: icone('seta'), mapLabel: 'Mapa', timeFormat: 'h',
    }, { desktop: { width: '100%', fontFamily: 'Josefin Sans', fontSize: 17, color: '#FFFFFF' } }), { into: 'e6e72f1d' });

    // ─── confirmação, contagem e versículo final ──────────────────────────
    d.get<'section'>('e2db39b8').props.anchor = 'rsvp';
    d.remove('e1ea16f7'); // presentes: não fazem parte do Crystal
    // contagem por cima do fundo do arco (no Elementor era um contentor absoluto dentro dele)
    d.move('ed215689', 'eb02c84c');
    d.style('ed215689', 'desktop', { width: '100%', padding: [0, 10, 0, 10] });
    d.style('ed215689', 'mobile', { minHeight: undefined, padding: [0, 10, 0, 10] });
    d.style('eb02c84c', 'desktop', { justify: 'end', align: 'stretch' });
    d.style('eb02c84c', 'mobile', { justify: 'end', align: 'stretch' });
    d.backgroundImage('eb02c84c', img(FOTOS.praia));
    d.style('e95b651e', 'mobile', { margin: [0, 0, 10, 0] });

    // ─── galeria (o Crystal tem 5 fotos; a barra de navegação já levava a "#galeria") ──
    d.insert(no('egaleria', 'section', { contentWidth: 'boxed', anchor: 'galeria' }, {
      desktop: { direction: 'column', align: 'center', gap: 30, padding: [60, 20, 60, 20], background: { kind: 'color', color: '#FFFFFF' } },
    }, { children: [] } as never), { after: 'e2db39b8' });
    d.insert(no('egaleria-titulo', 'text', { html: 'Os nossos momentos', tag: 'h2' }, {
      desktop: { fontFamily: '$script', fontSize: 60, lineHeight: 1.2, wordSpacing: 12, color: '#000000', textAlign: 'center' },
      mobile: { fontSize: 45, wordSpacing: 9 },
    }, { animation: { entrance: 'fade-up', duration: 1250, delay: 0 } }), { into: 'egaleria' });
    d.insert(no('egaleria-fotos', 'gallery', { source: 'evento', images: [], layout: 'grid', columns: 3 }, {
      desktop: { width: '100%', maxWidth: 900, gap: 10 },
    }), { into: 'egaleria' });

    // ─── rodapé ────────────────────────────────────────────────────────────
    d.backgroundImage('ec588c40', img(FOTOS.campo));
    d.remove('ef24bcdf'); // o nome da música do original: a música é a que o cliente escolhe no painel
    d.get<'image'>('e0e638ee').props.src = LOGO;

    // ─── página ────────────────────────────────────────────────────────────
    doc.page.music = { source: 'evento', src: '', autoplay: true };
    doc.page.customCss = [doc.page.customCss, CSS].filter(Boolean).join('\n\n');
    doc.customFonts = (doc.customFonts ?? []).map((f) => (f.family === 'Whispering Signature' ? { ...f, src: FONTE_ASSINATURA } : f));
    return doc;
  },
};
