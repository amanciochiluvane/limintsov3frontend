// Operações sobre um documento convertido do Elementor, para as receitas dos modelos.
import type { Breakpoint, InviteDoc, Node, NodeOf, Style } from '../../../src/convite/documento/schema';
import { BREAKPOINT_MAX, isContainer } from '../../../src/convite/documento/schema';
import { styleDeclarations } from '../../../src/convite/render/css';

export class Doc {
  /** CSS acumulado pelas amostras: junta-se no fim ao CSS adicional da página. */
  readonly css: string[] = [];

  constructor(readonly doc: InviteDoc) {}

  get<T extends Node['type'] = Node['type']>(id: string): NodeOf<T> {
    const n = this.doc.nodes[id];
    if (!n) throw new Error(`nó em falta: ${id}`);
    return n as NodeOf<T>;
  }

  html(id: string, html: string) {
    this.get<'text'>(id).props.html = html;
  }

  /** Junta estilo a um aparelho (undefined apaga a propriedade). */
  style(id: string, bp: keyof Node['style'], st: Partial<Record<keyof Style, unknown>>) {
    const n = this.get(id);
    const cur = { ...(n.style[bp] ?? {}) } as Record<string, unknown>;
    for (const [k, v] of Object.entries(st)) {
      if (v === undefined) delete cur[k];
      else cur[k] = v;
    }
    (n.style as Record<string, unknown>)[bp] = cur;
  }

  /** Lista onde o nó está (filhos do pai ou raiz). */
  private siblings(n: Node): string[] {
    if (n.parent === null) return this.doc.root;
    return (this.get(n.parent) as NodeOf<'container'>).children;
  }

  /** Retira o nó e tudo o que tem dentro. */
  remove(id: string) {
    const n = this.get(id);
    const list = this.siblings(n);
    list.splice(list.indexOf(id), 1);
    const drop = (x: string) => {
      const m = this.doc.nodes[x];
      if (m && isContainer(m)) m.children.forEach(drop);
      delete this.doc.nodes[x];
    };
    drop(id);
  }

  /** Põe um nó novo depois de outro (mesmo pai), antes de outro ou dentro de um contentor. */
  insert(node: Node, where: { after: string } | { before: string } | { into: string; at?: number }) {
    this.doc.nodes[node.id] = node;
    if ('into' in where) {
      node.parent = where.into;
      const list = (this.get(where.into) as NodeOf<'container'>).children;
      list.splice(where.at ?? list.length, 0, node.id);
      return;
    }
    const refId = 'after' in where ? where.after : where.before;
    const ref = this.get(refId);
    node.parent = ref.parent;
    const list = this.siblings(ref);
    list.splice(list.indexOf(refId) + ('after' in where ? 1 : 0), 0, node.id);
  }

  /** Troca um nó (ex.: um monograma em imagem, com as letras de um casal) por texto, no mesmo sítio. */
  trocarPorTexto(id: string, html: string, style: Node['style'], tag: 'p' | 'h2' = 'p') {
    const antigo = this.get(id);
    const novo = no(`${id}-t`, 'text', { html, tag } as NodeOf<'text'>['props'], style, { animation: antigo.animation });
    this.insert(novo, { after: id });
    this.remove(id);
  }

  /** Muda um nó de sítio (para dentro de um contentor), no fluxo. */
  move(id: string, into: string, at?: number) {
    const n = this.get(id);
    const list = this.siblings(n);
    list.splice(list.indexOf(id), 1);
    n.parent = into;
    n.position = 'flow';
    delete n.frame;
    const dest = (this.get(into) as NodeOf<'container'>).children;
    dest.splice(at ?? dest.length, 0, id);
  }

  /** Troca a imagem de um nó: a de uma imagem, ou a de todas as camadas de fundo. */
  foto(id: string, src: string) {
    const n = this.get(id);
    if (n.type === 'image') n.props.src = src;
    // o tamanho e a posição à medida eram os da foto original: a nova ficaria fora do enquadramento
    const normal = ['cover', 'contain', 'auto'];
    for (const st of Object.values(n.style)) {
      const b = st?.background;
      if (b?.kind !== 'image') continue;
      st!.background = {
        ...b, src,
        size: normal.includes(b.size) ? b.size : 'cover',
        position: /\d/.test(b.position) ? 'center center' : b.position,
      };
    }
  }

  /** Alias antigo de foto(), só para fundos. */
  backgroundImage(id: string, src: string) {
    this.foto(id, src);
  }

  /** Âncora de uma secção (retirada da que a tivesse antes). */
  ancora(id: string, anchor: string) {
    for (const r of this.doc.root) {
      const sec = this.get<'section'>(r);
      if (sec.props.anchor === anchor) delete sec.props.anchor;
    }
    this.get<'section'>(id).props.anchor = anchor;
  }

  /** Se o bloco ficar sem dados (marcador data-vazio), estes nós desaparecem com ele. */
  esconderSeVazio(bloco: string, ids: string[]) {
    if (ids.length) this.css.push(`html:has([data-vazio="${bloco}"]) :is(${ids.map((id) => `.inv-n-${id}`).join(',')}){display:none}`);
  }

  /** O seletor passa a ter o estilo do nó de amostra, em cada aparelho. */
  amostra(selector: string, id: string, opts: { sem?: (keyof Style)[]; extra?: string } = {}) {
    const n = this.get(id);
    const limpo = (bp: Breakpoint) => {
      const st = { ...(n.style[bp] ?? {}) };
      for (const k of opts.sem ?? []) delete st[k];
      return styleDeclarations(st);
    };
    const base = [limpo('desktop'), opts.extra].filter(Boolean).join(';');
    if (base) this.css.push(`${selector}{${base}}`);
    for (const bp of ['tablet', 'mobile'] as const) {
      const d = limpo(bp);
      if (d) this.css.push(`@container inv (max-width:${BREAKPOINT_MAX[bp]}px){${selector}{${d}}}`);
    }
  }

  /** O seletor passa a ter a linha do divisor de amostra (largura, espessura, cor, espaço). */
  amostraDivisor(selector: string, id: string, tipo: 'traco' | 'separador') {
    const n = this.get<'divider'>(id);
    const fora: (keyof Style)[] = ['alignSelf', 'padding', 'margin'];
    const w = n.props.thickness ?? 1;
    const borda = n.props.variant === 'double' ? `${w}px double currentColor` : `${w}px solid currentColor`;
    for (const bp of ['desktop', 'tablet', 'mobile'] as const) {
      const st = n.style[bp];
      if (!st) continue;
      const pad = st.padding;
      const mar = st.margin ?? [0, 0, 0, 0];
      const decl = [
        styleDeclarations(Object.fromEntries(Object.entries(st).filter(([k]) => !fora.includes(k as keyof Style))) as Style),
        pad && `margin:${pad[0] + mar[0]}px 0 ${pad[2] + mar[2]}px`,
        bp === 'desktop' && tipo === 'traco' && `border-top:${borda}`,
      ].filter(Boolean).join(';');
      const rule = `${selector}{${decl}}`;
      this.css.push(bp === 'desktop' ? rule : `@container inv (max-width:${BREAKPOINT_MAX[bp]}px){${rule}}`);
    }
    if (tipo === 'separador') {
      this.css.push(`${selector}::before,${selector}::after{border-top:${borda}}`);
      const size = n.props.iconSize ?? 20;
      this.css.push(`${selector}>span{width:${size}px;height:${size}px}`);
    }
  }
}

/** Nó novo no fluxo. */
export function no<T extends Node['type']>(id: string, type: T, props: NodeOf<T>['props'], style: Node['style'], extra: Partial<Node> = {}): NodeOf<T> {
  return { id, type, parent: null, position: 'flow', style, props, ...extra } as unknown as NodeOf<T>;
}
