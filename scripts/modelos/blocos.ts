// Blocos (secções) dos modelos, desenhados a partir de um "estilo": tema, tipo de capa,
// decorações, fotos e variantes de cada bloco. Os blocos só usam o que o editor já sabe
// desenhar e editar (texto, imagem, decoração, contagem, mapa, galeria, confirmação...).
import type { Action, Divider, Fill, Style, Theme } from '../../src/convite/documento/schema';
import { anim, caixa, deco, flutuar, foto, h, t, type Arvore } from './dsl';
import { TEXTOS, type Textos, type Tipo } from './textos';

export interface Estilo {
  slug: string;
  nome: string;
  pacoteId: number;
  tipo: Tipo;
  categoria: string;
  tema: Theme;
  /** Cores (ou $tokens) das secções, alternadas de cima para baixo. */
  fundos: string[];
  /** Fundo de textura (imagem) para as secções claras, se houver. */
  textura?: string;
  titulos: 'script' | 'serif' | 'caps';
  capa: 'foto' | 'arco' | 'dividida' | 'tipografica' | 'moldura';
  fotos: { capa: string; galeria: string[]; retrato?: string; contagem?: string };
  deco: { divisor?: string; canto?: string; simbolo?: string; moldura?: string };
  recorte?: Divider['shape'];
  contagem: 'boxes' | 'minimal' | 'circles';
  programa: 'linha' | 'cartoes';
  galeria: 'grid' | 'masonry' | 'carousel';
  /** Raio dos cartões e botões (999 = pílula). */
  raio: number;
  premium?: boolean;
  envelope?: { color: string; liner: string; seal: string };
  textos?: Partial<Textos>;
}

/** Funcionalidades do pacote que entram no convite. */
export interface Funcoes {
  declaracao: boolean;
  programa: boolean;
  galeria: number; // número de fotos (0 = sem galeria)
  presentes: boolean;
  lojas: boolean;
  felicitacoes: boolean;
  dressCode: boolean;
  menu: boolean;
  videoPreWedding: boolean;
  direto: boolean;
  capsula: boolean;
  musica: boolean;
}

/** URL de uma imagem (Unsplash por id; depois do envio, a cópia no nosso armazenamento). */
export type ResolverImagem = (id: string, largura?: number) => string;

const BRANCO = '#ffffff';
/** Fontes só com maiúsculas: não servem para parágrafos longos. */
const SO_MAIUSCULAS = new Set(['Cinzel', 'Cinzel Decorative']);

export class Construtor {
  private idx = 0;
  private fundoAnterior: string | null = null;
  readonly x: Textos;

  constructor(readonly S: Estilo, readonly img: ResolverImagem) {
    this.x = { ...TEXTOS[S.tipo], ...(S.textos ?? {}) };
  }

  private get c() { return this.S.tema.colors; }
  private resolverCor(c: string) { return c.startsWith('$') ? (this.c as Record<string, string>)[c.slice(1)] ?? c : c; }
  private escura(c: string) {
    const hex = this.resolverCor(c).replace('#', '');
    if (hex.length < 6) return false;
    const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
    return 0.299 * r + 0.587 * g + 0.114 * b < 140;
  }

  // ─── Peças comuns ──────────────────────────────────────────────────────────

  /** Secção; o fundo alterna pelas cores do estilo, salvo indicação. */
  seccao(nome: string, filhos: (Arvore | null | false | undefined)[], o: {
    fundo?: Fill; cor?: string; minH?: string | number; justify?: Style['justify']; padding?: [number, number, number, number];
    mobilePadding?: [number, number, number, number]; full?: boolean; anchor?: string; semRecorte?: boolean; gap?: number;
    /** Escondida até a equipa a ativar (funcionalidades opcionais do pacote). */
    escondida?: boolean;
  } = {}) {
    const S = this.S;
    const cor = o.cor ?? this.proximoFundo();
    this.idx++;
    const fundo: Fill = o.fundo ?? (S.textura && !this.escura(cor) && cor === S.fundos[0]
      ? { kind: 'image', src: this.img(S.textura, 1600), size: 'cover', position: 'center center', repeat: false }
      : { kind: 'color', color: cor });
    const dividers = S.recorte && !o.semRecorte && this.fundoAnterior && this.fundoAnterior !== cor
      ? { top: { shape: S.recorte, color: this.fundoAnterior, height: 48, heightMobile: 28, width: 100 } as Divider }
      : undefined;
    this.fundoAnterior = o.fundo?.kind === 'color' ? o.fundo.color : o.fundo ? null : cor;
    const sec = h('section', {
      name: nome,
      props: { contentWidth: o.full ? 'full' : 'boxed', anchor: o.anchor, ...(dividers ? { dividers } : {}) },
      style: {
        desktop: {
          direction: 'column', align: 'center', justify: o.justify ?? 'center', gap: o.gap ?? 22,
          padding: o.padding ?? [104, 24, 104, 24], background: fundo, overflow: 'hidden',
          ...(o.minH !== undefined ? { minHeight: o.minH } : {}),
        },
        mobile: { padding: o.mobilePadding ?? [72, 20, 72, 20], gap: Math.min(o.gap ?? 22, 18) },
      },
    }, filhos);
    if (o.escondida) sec.nodes[sec.rootId].style.desktop.hidden = true;
    return sec;
  }

  /** Fundo da próxima secção (sem a avançar). */
  proximoFundo() { return this.S.fundos[this.idx % this.S.fundos.length]; }

  /** Avança até um fundo claro: formulários (confirmação, felicitações) leem-se melhor assim. */
  fundoClaro() {
    const S = this.S;
    for (let i = 0; i < S.fundos.length && this.escura(this.proximoFundo()); i++) this.idx++;
    return this.proximoFundo();
  }

  /** Cor do texto sobre um fundo. */
  tinta(fundo: string, suave = false) {
    if (this.escura(fundo)) return suave ? 'rgba(255,255,255,0.78)' : BRANCO;
    return suave ? '$muted' : '$text';
  }

  eyebrow(texto: string, cor = '$accent') {
    return t(texto, { fontFamily: '$body', fontSize: 12, fontWeight: 600, letterSpacing: 5, textTransform: 'uppercase', color: cor }, { anim: anim('fade-up') });
  }

  titulo(eyebrow: string | null, texto: string, fundo: string) {
    const S = this.S;
    const claro = this.escura(fundo);
    const corTitulo = claro ? BRANCO : '$primary';
    const titulo = S.titulos === 'script'
      ? t(texto, { fontFamily: '$script', fontSize: 64, lineHeight: 1.1, color: corTitulo }, { tag: 'h2', mobile: { fontSize: 46 }, anim: anim('fade-up', 120) })
      : S.titulos === 'serif'
        ? t(texto, { fontFamily: '$heading', fontSize: 44, fontWeight: 500, lineHeight: 1.15, letterSpacing: 1, color: corTitulo }, { tag: 'h2', mobile: { fontSize: 32 }, anim: anim('fade-up', 120) })
        : t(texto, { fontFamily: '$heading', fontSize: 36, fontWeight: 700, lineHeight: 1.15, letterSpacing: 6, textTransform: 'uppercase', color: corTitulo }, { tag: 'h2', mobile: { fontSize: 25, letterSpacing: 3 }, anim: anim('fade-up', 120) });
    const divisor = S.deco.divisor
      ? deco(S.deco.divisor, 200, { cor: claro ? BRANCO : '$accent', anim: anim('fade', 240) })
      : h('divider', { props: { variant: 'line' }, style: { desktop: { width: 64, color: claro ? BRANCO : '$accent', padding: [4, 0, 4, 0] } } });
    return caixa({ gap: 10 }, [eyebrow ? this.eyebrow(eyebrow, claro ? 'rgba(255,255,255,0.85)' : '$accent') : null, titulo, divisor]);
  }

  paragrafo(texto: string, fundo: string, extra: Style = {}) {
    return t(texto, { fontFamily: '$body', fontSize: 17, lineHeight: 1.85, color: this.tinta(fundo), maxWidth: 640, ...extra }, { mobile: { fontSize: 15.5 }, anim: anim('fade-up', 200) });
  }

  botao(label: string, action: Action, fundo: string, contorno = false) {
    const S = this.S;
    const claro = this.escura(fundo);
    const base = claro ? BRANCO : '$primary';
    return h('button', {
      props: { label, action },
      style: {
        desktop: {
          padding: [15, 34, 15, 34], radius: S.raio, fontFamily: '$body', fontSize: 13, fontWeight: 600, letterSpacing: 2, textTransform: 'uppercase',
          ...(contorno
            ? { background: { kind: 'none' }, color: base, border: { width: 1.5, style: 'solid', color: base } }
            : { background: { kind: 'color', color: base }, color: claro ? '$primary' : BRANCO }),
        },
      },
      animation: anim('fade-up', 300),
    });
  }

  /** Cartão (fundo claro translúcido sobre a secção). */
  cartao(filhos: (Arvore | null | false)[], fundo: string, extra: Style = {}, mobile: Style = {}) {
    const claro = this.escura(fundo);
    return caixa({
      gap: 10, padding: [30, 26, 30, 26], radius: Math.min(this.S.raio, 24),
      background: { kind: 'color', color: claro ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.72)' },
      border: { width: 1, style: 'solid', color: claro ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.07)' },
      ...extra,
    }, filhos, { mobile, anim: anim('fade-up', 150) });
  }

  /** Decorações nos cantos da secção (flores, folhas). */
  cantos(largura = 230): Arvore[] {
    const k = this.S.deco.canto;
    if (!k) return [];
    const a = this.S.premium ? flutuar('fade', 200) : anim('fade', 200);
    return [
      deco(k, largura, { free: { desktop: { anchorX: 'left', x: -30, y: -20 }, mobile: { x: -30, y: -16 } }, anim: a, style: { opacity: 0.9 } }),
      deco(k, largura, { free: { desktop: { anchorX: 'right', anchorY: 'bottom', x: -30, y: -20, flipX: true, flipY: true }, mobile: { x: -30, y: -16 } }, anim: a, style: { opacity: 0.9 } }),
    ];
  }

  // ─── Secções ───────────────────────────────────────────────────────────────

  capa(): Arvore {
    const S = this.S;
    const x = this.x;
    const nomes = (cor: string, tamanho = 104) => S.titulos === 'caps' || S.tipo === 'corporativo'
      ? t(x.capaTitulo, { fontFamily: '$heading', fontSize: tamanho * 0.62, fontWeight: 700, lineHeight: 1.05, letterSpacing: 2, color: cor, textTransform: 'uppercase' }, { tag: 'h1', mobile: { fontSize: 40, letterSpacing: 1 }, anim: anim('fade-up', 200, 1100) })
      : S.titulos === 'serif'
        ? t(x.capaTitulo, { fontFamily: '$heading', fontSize: tamanho * 0.78, fontWeight: 400, lineHeight: 1.05, color: cor }, { tag: 'h1', mobile: { fontSize: 54 }, anim: anim('fade-up', 200, 1100) })
        : t(x.capaTitulo, { fontFamily: '$script', fontSize: tamanho, lineHeight: 1.05, color: cor }, { tag: 'h1', mobile: { fontSize: 66 }, anim: anim('fade-up', 200, 1100) });
    const data = (cor: string) => t(x.capaSub, { fontFamily: '$heading', fontSize: 22, letterSpacing: 6, color: cor }, { mobile: { fontSize: 17, letterSpacing: 4 }, anim: anim('fade-up', 450) });
    const local = (cor: string) => t('{{evento.local}}', { fontFamily: '$body', fontSize: 13, letterSpacing: 3, textTransform: 'uppercase', color: cor }, { anim: anim('fade-up', 600) });
    const divisor = (cor: string) => S.deco.divisor ? deco(S.deco.divisor, 220, { cor, anim: anim('fade', 350) }) : h('divider', { props: { variant: 'line' }, style: { desktop: { width: 90, color: cor } } });
    const bt = S.tipo === 'corporativo' ? this.botao('Confirmar participação', { kind: 'rsvp' }, S.capa === 'foto' ? '#000000' : S.fundos[0]) : null;

    if (S.capa === 'foto') {
      this.idx++;
      this.fundoAnterior = '#000000';
      return h('section', {
        name: 'Capa',
        props: { contentWidth: 'boxed' },
        style: {
          desktop: {
            minHeight: '100vh', direction: 'column', align: 'center', justify: 'end', gap: 18, padding: [96, 24, 110, 24], overflow: 'hidden',
            background: { kind: 'image', src: this.img(S.fotos.capa, 2000), size: 'cover', position: 'center center', repeat: false,
              overlayGradient: { angle: 180, stops: [{ color: 'rgba(0,0,0,0.05)', at: 0 }, { color: 'rgba(0,0,0,0.2)', at: 45 }, { color: 'rgba(0,0,0,0.72)', at: 100 }] } },
          },
          mobile: { padding: [80, 20, 84, 20], gap: 14 },
        },
      }, [this.eyebrow(x.capaEyebrow, 'rgba(255,255,255,0.9)'), nomes(BRANCO), divisor(BRANCO), data(BRANCO), local('rgba(255,255,255,0.85)'), bt]);
    }

    const fundo = S.capa === 'tipografica' ? S.fundos[S.fundos.length - 1] : S.fundos[0];
    const tinta = this.escura(fundo) ? BRANCO : '$primary';
    const suave = this.tinta(fundo, true);

    if (S.capa === 'dividida') {
      this.idx++;
      this.fundoAnterior = fundo;
      return h('section', {
        name: 'Capa',
        props: { contentWidth: 'full' },
        style: {
          desktop: { minHeight: '100vh', direction: 'row', align: 'stretch', gap: 0, padding: [0, 0, 0, 0], background: { kind: 'color', color: fundo }, overflow: 'hidden' },
          mobile: { direction: 'column' },
        },
      }, [
        foto(this.img(S.fotos.capa, 1600), { width: '50%', height: '100vh', aspectRatio: 'auto' }, { mobile: { width: '100%', height: '62vh' }, anim: anim('fade', 0, 1400) }),
        caixa({ width: '50%', justify: 'center', gap: 18, padding: [64, 56, 64, 56] }, [
          this.eyebrow(x.capaEyebrow), nomes(tinta, 92), divisor(this.escura(fundo) ? BRANCO : '$accent'), data(this.tinta(fundo)), local(suave), bt,
        ], { mobile: { width: '100%', padding: [48, 20, 56, 20] } }),
      ]);
    }

    if (S.capa === 'tipografica') {
      const cor = this.escura(fundo) ? BRANCO : '$primary';
      return this.seccao('Capa', [
        S.deco.moldura ? deco(S.deco.moldura, 440, { cor: this.escura(fundo) ? '$accent' : '$accent', free: { desktop: { anchorX: 'center', x: 0, y: 70 }, mobile: { w: 330, y: 60 } }, anim: anim('fade', 0, 1400), style: { opacity: 0.9 } }) : null,
        S.deco.simbolo ? deco(S.deco.simbolo, 110, { cor: '$accent', anim: S.premium ? flutuar('fade-down', 100) : anim('fade-down', 100) }) : null,
        this.eyebrow(x.capaEyebrow, this.escura(fundo) ? '$accent' : '$accent'),
        nomes(cor, 96), divisor(this.escura(fundo) ? '$accent' : '$accent'), data(this.tinta(fundo)), local(suave), bt,
        ...this.cantos(260),
      ], { cor: fundo, minH: '100vh', padding: [150, 24, 150, 24], mobilePadding: [130, 20, 130, 20], semRecorte: true });
    }

    if (S.capa === 'moldura') {
      return this.seccao('Capa', [
        this.eyebrow(x.capaEyebrow),
        caixa({ width: 'auto', padding: [14, 14, 54, 14], background: { kind: 'color', color: BRANCO }, shadow: { x: 0, y: 24, blur: 60, spread: -18, color: 'rgba(40,30,20,0.35)' }, gap: 0 }, [
          foto(this.img(S.fotos.capa, 1200), { width: 340, aspectRatio: '4 / 5' }, { mobile: { width: 260 } }),
        ], { anim: anim('zoom', 100, 1200) }),
        nomes(tinta, 88), data(this.tinta(fundo)), local(suave), bt,
        ...this.cantos(250),
      ], { cor: fundo, minH: '100vh', semRecorte: true });
    }

    // arco
    return this.seccao('Capa', [
      this.eyebrow(x.capaEyebrow),
      foto(this.img(S.fotos.capa, 1200), { width: 330, aspectRatio: '3 / 4', border: { width: 1, style: 'solid', color: '$accent' }, padding: [8, 8, 8, 8] }, { mask: 'arch', mobile: { width: 250 }, anim: anim('fade-up', 0, 1300) }),
      nomes(tinta, 96), divisor('$accent'), data(this.tinta(fundo)), local(suave), bt,
      ...this.cantos(250),
    ], { cor: fundo, minH: '100vh', padding: [96, 24, 96, 24], semRecorte: true });
  }

  boasVindas(): Arvore {
    const fundo = this.proximoFundo();
    const S = this.S;
    const saudacao = S.tipo === 'corporativo' ? 'Exmo(a). {{convidado.nome}}' : 'Querido(a) {{convidado.nome}}';
    return this.seccao('Boas-vindas', [
      S.deco.simbolo && S.capa !== 'tipografica' ? deco(S.deco.simbolo, 84, { anim: anim('fade-down') }) : null,
      this.eyebrow(S.tipo === 'corporativo' ? 'Convite' : 'Com muito carinho'),
      t(saudacao, S.titulos === 'script'
        ? { fontFamily: '$script', fontSize: 50, color: this.escura(fundo) ? BRANCO : '$primary' }
        : { fontFamily: '$heading', fontSize: 34, fontStyle: S.titulos === 'serif' ? 'italic' : 'normal', color: this.escura(fundo) ? BRANCO : '$primary' },
      { tag: 'h2', mobile: { fontSize: S.titulos === 'script' ? 40 : 27 }, anim: anim('fade-up', 100) }),
      this.paragrafo(this.x.boasVindas, fundo),
    ]);
  }

  declaracao(): Arvore {
    const S = this.S;
    const fundo = this.proximoFundo();
    const tinta = this.tinta(fundo);
    const retrato = S.fotos.retrato
      ? foto(this.img(S.fotos.retrato, 1000), { width: 300, aspectRatio: '4 / 5', radius: Math.min(S.raio, 200) }, { mask: S.raio >= 999 ? 'arch' : 'none', mobile: { width: 240 }, anim: anim('fade-right', 0, 1100) })
      : null;
    const texto = caixa({ gap: 18, width: retrato ? '52%' : '100%', align: retrato ? 'start' : 'center' }, [
      t('“', { fontFamily: '$heading', fontSize: 90, lineHeight: 0.6, color: '$accent', textAlign: retrato ? 'left' : 'center' }, { mobile: { textAlign: 'center' } }),
      t(this.x.declaracao, { fontFamily: SO_MAIUSCULAS.has(S.tema.fonts.heading) ? '$body' : '$heading', fontSize: SO_MAIUSCULAS.has(S.tema.fonts.heading) ? 19 : 23, fontStyle: 'italic', lineHeight: 1.65, color: tinta, textAlign: retrato ? 'left' : 'center', maxWidth: 620 }, { mobile: { fontSize: 18.5, textAlign: 'center' }, anim: anim('fade-up', 150) }),
      t(this.x.assinatura, { fontFamily: '$script', fontSize: 36, color: this.escura(fundo) ? BRANCO : '$primary', textAlign: retrato ? 'left' : 'center' }, { mobile: { textAlign: 'center' }, anim: anim('fade-up', 300) }),
    ], { mobile: { width: '100%', align: 'center' } });
    return this.seccao('Declaração', [
      this.titulo(null, this.x.declaracaoTitulo, fundo),
      retrato
        ? caixa({ direction: 'row', gap: 56, justify: 'center', align: 'center', maxWidth: 980 }, [retrato, texto], { mobile: { direction: 'column', gap: 28 } })
        : texto,
    ]);
  }

  contagem(): Arvore {
    const S = this.S;
    const comFoto = !!S.fotos.contagem;
    const fundo = comFoto ? '#000000' : '$secondary';
    const corNum = BRANCO;
    const sec = this.seccao('Contagem', [
      this.titulo(S.tipo === 'corporativo' ? 'Falta pouco' : 'Contagem decrescente', S.tipo === 'corporativo' ? 'Faltam' : 'Faltam apenas', fundo),
      h('countdown', {
        props: { variant: S.contagem, labels: { days: 'Dias', hours: 'Horas', minutes: 'Min', seconds: 'Seg' }, finishedText: S.tipo === 'corporativo' ? 'O evento já começou!' : 'Chegou o grande dia!' },
        style: { desktop: { color: corNum, fontFamily: '$heading', fontSize: 52, gap: 22 }, mobile: { fontSize: 34, gap: 10 } },
        animation: anim('zoom', 200),
      }),
      t('{{evento.diaSemana}}, {{evento.data}} · {{evento.hora}}', { fontFamily: '$body', fontSize: 14, letterSpacing: 3, textTransform: 'uppercase', color: 'rgba(255,255,255,0.85)' }, { mobile: { fontSize: 12, letterSpacing: 2 } }),
    ], {
      fundo: comFoto
        ? { kind: 'image', src: this.img(S.fotos.contagem!, 1800), size: 'cover', position: 'center center', repeat: false, overlay: 'rgba(15,12,10,0.6)' }
        : { kind: 'color', color: '$secondary' },
    });
    return sec;
  }

  programa(): Arvore {
    const S = this.S;
    const fundo = this.proximoFundo();
    const tinta = this.tinta(fundo);
    const itens = this.x.programa;
    const titulo = this.titulo(S.tipo === 'corporativo' ? 'Agenda' : 'O grande dia', S.tipo === 'corporativo' ? 'Programa do dia' : 'Programa', fundo);
    if (S.programa === 'cartoes') {
      return this.seccao('Programa', [
        titulo,
        caixa({ direction: 'row', wrap: true, justify: 'center', gap: 18, maxWidth: 1000, align: 'stretch' }, itens.map(([hora, nome, detalhe], i) =>
          this.cartao([
            deco('relogio', 44, { cor: '$accent' }),
            t(hora, { fontFamily: '$heading', fontSize: 30, color: this.escura(fundo) ? BRANCO : '$primary' }),
            t(nome, { fontFamily: '$body', fontSize: 15, fontWeight: 600, letterSpacing: 1.5, textTransform: 'uppercase', color: tinta }),
            detalhe ? t(detalhe, { fontFamily: '$body', fontSize: 14, color: this.tinta(fundo, true) }) : null,
          ], fundo, { width: 230 }, { width: '47%', padding: [20, 10, 20, 10], gap: 6 })
          ).map((c, i) => ({ ...c, nodes: { ...c.nodes, [c.rootId]: { ...c.nodes[c.rootId], animation: anim('fade-up', i * 120) } } }))),
      ]);
    }
    return this.seccao('Programa', [
      titulo,
      caixa({ gap: 0, maxWidth: 560 }, itens.map(([hora, nome, detalhe], i) =>
        caixa({ direction: 'row', align: 'center', gap: 22, padding: [14, 0, 14, 0] }, [
          t(hora, { fontFamily: '$heading', fontSize: 28, color: this.escura(fundo) ? BRANCO : '$primary', width: 96, textAlign: 'right' }, { mobile: { fontSize: 22, width: 70 } }),
          h('shape', { props: { shape: 'rect' }, style: { desktop: { width: 1, height: 52, background: { kind: 'color', color: '$accent' } } } }),
          caixa({ align: 'start', gap: 2, width: 'auto', grow: 1 }, [
            t(nome, { fontFamily: '$body', fontSize: 16, fontWeight: 600, letterSpacing: 1, textAlign: 'left', color: tinta }, { mobile: { fontSize: 14.5 } }),
            detalhe ? t(detalhe, { fontFamily: '$body', fontSize: 14, textAlign: 'left', color: this.tinta(fundo, true) }, { mobile: { fontSize: 13 } }) : null,
          ]),
        ], { anim: anim('fade-up', i * 110) }))),
    ]);
  }

  local(): Arvore {
    const fundo = this.proximoFundo();
    return this.seccao('Local', [
      this.titulo('Onde', this.S.tipo === 'corporativo' ? 'Local do evento' : 'Local', fundo),
      deco('local', 46, { cor: '$accent' }),
      t('{{evento.local}}', { fontFamily: '$heading', fontSize: 26, color: this.escura(fundo) ? BRANCO : '$primary' }, { mobile: { fontSize: 21 } }),
      t('{{evento.diaSemana}}, {{evento.data}} às {{evento.hora}}', { fontFamily: '$body', fontSize: 15, letterSpacing: 1, color: this.tinta(fundo, true) }),
      h('map', { style: { desktop: { width: '100%', maxWidth: 760, height: 340, radius: Math.min(this.S.raio, 20) }, mobile: { height: 260 } }, animation: anim('fade-up', 150) }),
      caixa({ direction: 'row', justify: 'center', gap: 12, wrap: true, width: 'auto' }, [
        this.botao('Ver no mapa', { kind: 'map' }, fundo),
        this.botao('Guardar na agenda', { kind: 'calendar' }, fundo, true),
      ]),
    ]);
  }

  galeria(n: number): Arvore {
    const S = this.S;
    const fundo = this.proximoFundo();
    const fotos = S.fotos.galeria.slice(0, n);
    const layout = S.galeria === 'grid' && n === 5 ? 'masonry' : S.galeria;
    return this.seccao('Galeria', [
      this.titulo('Momentos', S.tipo === 'graduacao' ? 'Memórias' : S.tipo === 'aniversario' || S.tipo === 'batizado' ? 'Galeria' : 'A nossa galeria', fundo),
      h('gallery', {
        props: { source: 'custom', images: fotos.map((id) => ({ src: this.img(id, 1200), alt: '' })), layout, columns: layout === 'carousel' ? 1 : n === 3 ? 3 : 3 },
        style: { desktop: { width: '100%', maxWidth: layout === 'carousel' ? 720 : 1000, gap: 10, radius: Math.min(S.raio, 16) } },
        animation: anim('fade-up', 150),
      }),
    ]);
  }

  presentes(lojas: boolean): Arvore {
    const fundo = this.proximoFundo();
    const tinta = this.tinta(fundo);
    const suave = this.tinta(fundo, true);
    const linha = (rotulo: string, valor: string) => caixa({ gap: 2 }, [
      t(rotulo, { fontFamily: '$body', fontSize: 11, letterSpacing: 3, textTransform: 'uppercase', color: suave }),
      t(valor, { fontFamily: '$heading', fontSize: 19, color: tinta }, { mobile: { fontSize: 17 } }),
    ]);
    const cartoes = [
      this.cartao([deco('envelope', 52, { cor: '$accent' }), t('Transferência bancária', { fontFamily: '$body', fontSize: 14, fontWeight: 700, letterSpacing: 2, textTransform: 'uppercase', color: tinta }),
        linha('Banco', 'BCI'), linha('Titular', this.S.tipo === 'casamento' || this.S.tipo === 'noivado' ? '{{protagonistas}}' : this.S.tipo === 'batizado' ? 'Pais de {{protagonista1}}' : '{{protagonista1}}'), linha('NIB', '0008 0000 1234 5678 9012 3')], fundo, { width: 300 }, { width: '100%' }),
      this.cartao([deco('presente', 50, { cor: '$accent' }), t('Carteira móvel', { fontFamily: '$body', fontSize: 14, fontWeight: 700, letterSpacing: 2, textTransform: 'uppercase', color: tinta }),
        linha('M-Pesa', '84 123 4567'), linha('e-Mola', '86 123 4567')], fundo, { width: 300 }, { width: '100%' }),
      lojas ? this.cartao([deco('presente', 50, { cor: '$accent' }), t('Lista de presentes', { fontFamily: '$body', fontSize: 14, fontWeight: 700, letterSpacing: 2, textTransform: 'uppercase', color: tinta }),
        linha('Loja', 'Casa & Ideias — Av. Julius Nyerere'), linha('Online', 'listadepresentes.co.mz/casal')], fundo, { width: 300 }, { width: '100%' }) : null,
    ];
    return this.seccao('Presentes', [
      this.titulo('Com gratidão', 'Presentes', fundo),
      this.paragrafo(this.x.presentes, fundo),
      caixa({ direction: 'row', wrap: true, justify: 'center', gap: 18, maxWidth: 1000, align: 'stretch' }, cartoes),
    ]);
  }

  felicitacoes(): Arvore {
    const fundo = this.fundoClaro();
    return this.seccao('Felicitações', [
      this.titulo('Deixe o seu carinho', 'Felicitações', fundo),
      this.paragrafo('Escreva uma mensagem para guardarmos para sempre. As felicitações aparecem aqui para todos os convidados.', fundo),
      h('guestbook', { props: { title: 'Escreva a sua mensagem', buttonLabel: 'Enviar felicitação', showMessages: true, accentColor: '$primary' }, style: { desktop: { width: '100%', maxWidth: 600 } }, animation: anim('fade-up', 150) }),
    ]);
  }

  dressCode(): Arvore {
    const fundo = this.proximoFundo();
    const [nome, desc] = this.x.dressCode;
    const c = this.S.tema.colors;
    const cores = [c.primary, c.accent, c.secondary, c.muted];
    return this.seccao('Dress code', [
      this.titulo('Como vir', 'Dress code', fundo),
      caixa({ direction: 'row', justify: 'center', gap: 20, width: 'auto' }, [deco('vestido', 60, { cor: '$accent' }), deco('fato', 64, { cor: '$accent' })]),
      t(nome, { fontFamily: '$heading', fontSize: 30, color: this.escura(fundo) ? BRANCO : '$primary' }, { mobile: { fontSize: 24 } }),
      this.paragrafo(desc, fundo),
      caixa({ direction: 'row', justify: 'center', gap: 12, width: 'auto' }, cores.map((cor) =>
        h('shape', { props: { shape: 'ellipse' }, style: { desktop: { width: 42, height: 42, background: { kind: 'color', color: cor }, border: { width: 2, style: 'solid', color: BRANCO }, shadow: { x: 0, y: 4, blur: 12, spread: 0, color: 'rgba(0,0,0,0.15)' } } } }))),
    ]);
  }

  menu(): Arvore {
    const fundo = this.proximoFundo();
    const prato = (tipo: string, nome: string, desc: string) => caixa({ gap: 6 }, [
      t(tipo, { fontFamily: '$body', fontSize: 11, fontWeight: 600, letterSpacing: 4, textTransform: 'uppercase', color: '$accent' }),
      t(nome, { fontFamily: '$heading', fontSize: 24, fontStyle: 'italic', color: this.escura(fundo) ? BRANCO : '$primary' }, { mobile: { fontSize: 20 } }),
      t(desc, { fontFamily: '$body', fontSize: 14, color: this.tinta(fundo, true), maxWidth: 420 }),
    ], { anim: anim('fade-up', 100) });
    return this.seccao('Sugestão gastronómica', [
      this.titulo('À mesa', 'Sugestão gastronómica', fundo),
      deco('tacas', 70, { cor: '$accent' }),
      prato('Entrada', 'Carpaccio de peixe-serra', 'com lima, coentros e azeite de malagueta'),
      prato('Prato principal', 'Caril de caranguejo à moda de Inhambane', 'com arroz de coco e matapa'),
      prato('Sobremesa', 'Mousse de maracujá', 'com crumble de castanha de caju'),
    ]);
  }

  video(titulo: string, eyebrow: string, texto: string): Arvore {
    const fundo = this.proximoFundo();
    return this.seccao(`${titulo} (opcional)`, [
      this.titulo(eyebrow, titulo, fundo),
      this.paragrafo(texto, fundo),
      // sem endereço o vídeo não aparece no convite publicado: a equipa cola o link do YouTube/Vimeo
      h('video', { props: { url: '', autoplay: false, muted: false, loop: false, controls: true }, style: { desktop: { width: '100%', maxWidth: 820, aspectRatio: '16 / 9', radius: Math.min(this.S.raio, 18) } } }),
    ], { escondida: true });
  }

  capsula(): Arvore {
    const fundo = this.proximoFundo();
    return this.seccao('Cápsula do tempo', [
      deco('camera', 70, { cor: '$accent' }),
      this.titulo('Durante o evento', 'Cápsula do tempo', fundo),
      this.paragrafo('Fotografou um momento especial? No dia, aponte a câmara do telemóvel para o código QR nas mesas e partilhe as suas fotos connosco. Vamos guardá-las todas numa cápsula do tempo.', fundo),
    ]);
  }

  rsvp(): Arvore {
    const fundo = this.fundoClaro();
    return this.seccao('Confirmação de presença', [
      this.titulo('RSVP', this.S.tipo === 'corporativo' ? 'Confirme a sua participação' : 'Confirme a sua presença', fundo),
      this.paragrafo(this.x.rsvp, fundo),
      h('rsvp', { props: { variant: 'card', title: 'Vai estar connosco?', accentColor: '$primary' }, style: { desktop: { width: '100%', maxWidth: 540 } }, animation: anim('fade-up', 150) }),
    ], { anchor: 'confirmar' });
  }

  sobreCorporativo(): Arvore {
    const fundo = this.proximoFundo();
    const tinta = this.tinta(fundo);
    const numero = (n: string, rotulo: string) => caixa({ gap: 4, width: 'auto' }, [
      t(n, { fontFamily: '$heading', fontSize: 48, fontWeight: 700, color: this.escura(fundo) ? BRANCO : '$primary' }, { mobile: { fontSize: 30 } }),
      t(rotulo, { fontFamily: '$body', fontSize: 12, letterSpacing: 3, textTransform: 'uppercase', color: this.tinta(fundo, true) }),
    ], { anim: anim('fade-up', 100) });
    return this.seccao('Sobre o evento', [
      this.titulo('O encontro', this.x.declaracaoTitulo, fundo),
      t(this.x.declaracao, { fontFamily: '$body', fontSize: 18, lineHeight: 1.8, color: tinta, maxWidth: 720 }, { mobile: { fontSize: 16 } }),
      caixa({ direction: 'row', justify: 'center', gap: 64, wrap: true, padding: [16, 0, 0, 0] }, [numero('12', 'Oradores'), numero('4', 'Painéis'), numero('+300', 'Participantes')], { mobile: { gap: 18, wrap: false } }),
    ]);
  }

  rodape(): Arvore {
    const S = this.S;
    const fundo = S.tipo === 'corporativo' ? '$secondary' : S.fundos[S.fundos.length - 1];
    const cor = this.escura(fundo) ? BRANCO : '$primary';
    return this.seccao('Rodapé', [
      S.deco.simbolo ? deco(S.deco.simbolo, 70, { cor: this.escura(fundo) ? BRANCO : '$accent' }) : null,
      S.tipo === 'corporativo'
        ? t(this.x.capaTitulo, { fontFamily: '$heading', fontSize: 30, fontWeight: 700, letterSpacing: 2, textTransform: 'uppercase', color: cor }, { mobile: { fontSize: 22 } })
        : t(this.x.capaTitulo, { fontFamily: '$script', fontSize: 58, color: cor }, { mobile: { fontSize: 44 } }),
      t(this.x.rodape, { fontFamily: '$body', fontSize: 15, color: this.tinta(fundo, true) }),
      t('{{evento.data}} · {{evento.local}}', { fontFamily: '$body', fontSize: 12, letterSpacing: 3, textTransform: 'uppercase', color: this.tinta(fundo, true) }),
      ...this.cantos(200),
    ], { cor: fundo, padding: [80, 24, 72, 24] });
  }
}
