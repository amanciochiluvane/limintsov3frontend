// Separador "Conteúdo": o que cada tipo de elemento mostra.
import { useMemo } from 'react';
import { GuestbookContent, RsvpContent } from './WidgetParts';
import { LuAlignCenter, LuAlignJustify, LuAlignLeft, LuAlignRight, LuPlus, LuTrash2 } from 'react-icons/lu';
import type { Accordion, Node, NodeOf } from '../../documento/schema';
import { createNode } from '../../documento/factory';
import { VARIABLES } from '../../documento/variables';
import { svgColors } from '../../render/svg';
import { deleteNodes, insertNode, setProps, transactLocal } from '../state/ops';
import { useEditor, useEditorStore } from '../state/store';
import { usePickImage } from '../shell/ImagePicker';
import { ICONES, iconeKey } from '../library/icones';
import { ActionField } from './ActionField';
import { ColorField, FillField, FontField, Group, NumberField, Row, Segmented, Select, TextField, Toggle, useStyleField } from './controls';

export function ContentTab({ node }: { node: Node }) {
  const store = useEditorStore();
  const set = (patch: Record<string, unknown>) => setProps(store.getState().ydoc, [node.id], patch);

  switch (node.type) {
    case 'text': return <TextContent node={node} set={set} />;
    case 'image': return <ImageContent node={node} set={set} />;
    case 'decoration': return <DecorationContent node={node} set={set} />;
    case 'button':
      return (
        <Group title="Botão">
          <Row label="Texto"><TextField value={node.props.label} onChange={(label) => set({ label })} /></Row>
          <Row label="Ícone"><IconSelect value={node.props.icon} onChange={(icon) => set({ icon })} /></Row>
          <ActionField value={node.props.action} onChange={(action) => set({ action })} />
        </Group>
      );
    case 'countdown': return <CountdownContent node={node} set={set} />;
    case 'map':
      return (
        <Group title="Mapa">
          <Row label="Local">
            <Segmented value={node.props.source} onChange={(source) => set({ source })} options={[{ value: 'evento', label: 'Do evento' }, { value: 'custom', label: 'Outro' }]} />
          </Row>
          {node.props.source === 'custom' && <Row label="Morada"><TextField value={node.props.query ?? ''} onChange={(query) => set({ query })} placeholder="Nome do local ou morada" /></Row>}
          <Row label="Zoom"><NumberField value={node.props.zoom} min={1} max={20} onChange={(zoom) => set({ zoom: zoom ?? 15 })} /></Row>
        </Group>
      );
    case 'rsvp': return <RsvpContent node={node} set={set} />;
    case 'video':
      return (
        <Group title="Vídeo">
          <Row label="Endereço"><TextField value={node.props.url} onChange={(url) => set({ url })} placeholder="YouTube, Vimeo ou .mp4" /></Row>
          <Row label="Automático"><Toggle value={node.props.autoplay} onChange={(autoplay) => set({ autoplay })} /></Row>
          <Row label="Sem som"><Toggle value={node.props.muted} onChange={(muted) => set({ muted })} /></Row>
          <Row label="Repetir"><Toggle value={node.props.loop} onChange={(loop) => set({ loop })} /></Row>
          <Row label="Controlos"><Toggle value={node.props.controls} onChange={(controls) => set({ controls })} /></Row>
        </Group>
      );
    case 'gallery': return <GalleryContent node={node} set={set} />;
    case 'divider':
      return (
        <Group title="Divisor">
          <Row label="Estilo">
            <Select value={node.props.variant} onChange={(variant) => set({ variant: variant ?? 'line' })} options={[{ value: 'line', label: 'Linha' }, { value: 'double', label: 'Dupla' }, { value: 'dots', label: 'Pontos' }, { value: 'ornament', label: 'Ornamento' }, { value: 'icon', label: 'Com ícone' }]} />
          </Row>
          {node.props.variant === 'ornament' && <Row label="Símbolo"><TextField value={node.props.ornament ?? '❦'} onChange={(ornament) => set({ ornament })} /></Row>}
          {node.props.variant === 'icon' && (
            <>
              <Row label="Ícone"><IconSelect value={node.props.icon} onChange={(icon) => set({ icon })} /></Row>
              <Row label="Tam. do ícone"><NumberField value={node.props.iconSize} min={6} max={200} unit="px" placeholder="20" onChange={(iconSize) => set({ iconSize })} /></Row>
            </>
          )}
          {node.props.variant !== 'dots' && node.props.variant !== 'ornament' && (
            <Row label="Espessura"><NumberField value={node.props.thickness} min={0.5} max={20} step={0.5} unit="px" placeholder="1" onChange={(thickness) => set({ thickness })} /></Row>
          )}
        </Group>
      );
    case 'shape':
      return (
        <Group title="Forma">
          <Row label="Tipo">
            <Select value={node.props.shape} onChange={(shape) => set({ shape: shape ?? 'rect' })} options={[{ value: 'rect', label: 'Retângulo' }, { value: 'ellipse', label: 'Elipse' }, { value: 'arch', label: 'Arco' }, { value: 'line', label: 'Linha' }]} />
          </Row>
        </Group>
      );
    case 'section':
      return (
        <Group title="Secção">
          <Row label="Conteúdo">
            <Segmented value={node.props.contentWidth} onChange={(contentWidth) => set({ contentWidth })} options={[{ value: 'boxed', label: 'Centrado' }, { value: 'full', label: 'Largura total' }]} />
          </Row>
          <Row label="Âncora"><TextField value={node.props.anchor ?? ''} onChange={(anchor) => set({ anchor: anchor.replace(/[^\w-]/g, '') || undefined })} placeholder="ex.: programa" /></Row>
          <div className="ed-hint">Use a âncora para criar botões que levam a esta secção.</div>
          <Row label="Fixa no ecrã">
            <Select value={node.props.pinned} placeholder="Não" onChange={(pinned) => set({ pinned, ...(pinned ? {} : { pinnedReveal: undefined }) })}
              options={[{ value: 'bottom', label: 'Em baixo' }, { value: 'top', label: 'Em cima' }]} />
          </Row>
          {node.props.pinned && <Row label="Só ao rolar"><Toggle value={!!node.props.pinnedReveal} onChange={(v) => set({ pinnedReveal: v || undefined })} /></Row>}
          {node.props.pinned && <div className="ed-hint">Ex.: barra de navegação. No editor aparece no seu lugar; "só ao rolar" esconde-a no primeiro ecrã.</div>}
          <Row label="Ecrã de abertura"><Toggle value={!!node.props.cover} onChange={(cover) => set({ cover: cover || undefined })} /></Row>
          <div className="ed-hint">Fica por cima do convite até o convidado carregar num botão com a ação "Abrir o convite". A música começa nesse momento.</div>
        </Group>
      );
    case 'lottie':
      return (
        <Group title="Animação Lottie">
          <Row label="Ficheiro"><TextField value={node.props.src} onChange={(src) => set({ src })} placeholder="https://…/animacao.json" /></Row>
          <Row label="Repetir"><Toggle value={node.props.loop} onChange={(loop) => set({ loop })} /></Row>
          <Row label="Velocidade"><NumberField value={node.props.speed} min={0.1} max={5} step={0.1} onChange={(speed) => set({ speed: speed ?? 1 })} /></Row>
          <div className="ed-hint">Animações em formato .json do LottieFiles (lottiefiles.com).</div>
        </Group>
      );
    case 'guestbook': return <GuestbookContent node={node} set={set} />;
    case 'program': return <ProgramContent node={node} set={set} />;
    case 'gifts': return <GiftsContent node={node} set={set} />;
    case 'statements': return <StatementsContent node={node} set={set} />;
    case 'container':
      return (
        <>
          {node.props.accordion
            ? <AccordionContent node={node} accordion={node.props.accordion} set={set} />
            : (
              <Group title="Contentor">
                <ActionField value={node.props.action} onChange={(action) => set({ action })} />
                <button className="ed-btn sm block" style={{ marginTop: 8 }} onClick={() => makeAccordion(node, set)}>Transformar em acordeão</button>
                <div className="ed-hint">Cada elemento dentro do contentor passa a ser um item que o convidado abre e fecha.</div>
              </Group>
            )}
        </>
      );
    default:
      return <div className="ed-empty">Sem opções de conteúdo.</div>;
  }
}

type Setter = (patch: Record<string, unknown>) => void;

/** Ícone da lista (o SVG fica no documento). Um SVG que não é da lista aparece como "Personalizado". */
function IconSelect({ value, onChange }: { value: string | undefined; onChange: (svg: string | undefined) => void }) {
  const key = iconeKey(value);
  const options = [...(value && !key ? [{ value: 'custom', label: 'Personalizado' }] : []), ...ICONES.map((i) => ({ value: i.key, label: i.label }))];
  return (
    <Select value={value ? key ?? 'custom' : undefined} placeholder="Nenhum" options={options}
      onChange={(k) => { if (k !== 'custom') onChange(k ? ICONES.find((i) => i.key === k)?.svg : undefined); }} />
  );
}

/** Ecrã tátil (telemóvel, tablet): as dicas falam em "tocar" em vez de "clicar". */
const isTouch = () => typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;

const makeAccordion = (node: NodeOf<'container'>, set: Setter) =>
  set({ accordion: { titles: node.children.map((_, i) => `Item ${i + 1}`), open: 'none', icon: 'chevron' } satisfies Accordion });

/** Acordeão: título de cada item (um por filho), o que começa aberto, ícone e cores. */
function AccordionContent({ node, accordion, set }: { node: NodeOf<'container'>; accordion: Accordion; set: Setter }) {
  const store = useEditorStore();
  const nodes = useEditor((s) => s.doc.nodes);
  const patch = (p: Partial<Accordion>) => set({ accordion: { ...accordion, ...p } });
  const pick = usePickImage();
  const setTitle = (i: number, title: string) => {
    const titles = node.children.map((_, j) => accordion.titles[j] ?? `Item ${j + 1}`);
    titles[i] = title;
    patch({ titles });
  };
  const addItem = () => {
    const ydoc = store.getState().ydoc;
    transactLocal(ydoc, () => {
      const item = createNode('container', { style: { desktop: { direction: 'column', gap: 10, padding: [12, 16, 16, 16], width: '100%' } } } as never);
      const text = createNode('text', { props: { html: 'Escreva aqui o conteúdo deste item.', tag: 'p' } } as never);
      insertNode(ydoc, item, node.id);
      insertNode(ydoc, text, item.id);
      const titles = node.children.map((_, j) => accordion.titles[j] ?? `Item ${j + 1}`);
      setProps(ydoc, [node.id], { accordion: { ...accordion, titles: [...titles, `Item ${titles.length + 1}`] } });
    });
  };
  const removeItem = (i: number) => {
    const st = store.getState();
    transactLocal(st.ydoc, () => {
      deleteNodes(st.ydoc, st.doc, [node.children[i]]);
      setProps(st.ydoc, [node.id], { accordion: { ...accordion, titles: accordion.titles.filter((_, j) => j !== i) } });
    });
  };
  return (
    <>
      <Group title="Acordeão">
        {node.children.map((c, i) => (
          <Row key={c} label={`Item ${i + 1}`}>
            <div style={{ display: 'flex', gap: 4 }}>
              <TextField value={accordion.titles[i] ?? ''} placeholder={nodes[c]?.name ?? `Item ${i + 1}`} onChange={(v) => setTitle(i, v)} />
              <button className="ed-icon-btn sm" title="Retirar este item" onClick={() => removeItem(i)}><LuTrash2 size={14} /></button>
            </div>
          </Row>
        ))}
        <button className="ed-btn sm block" onClick={addItem}><LuPlus size={14} /> Adicionar item</button>
        <Row label="Abertos ao início">
          <Select value={accordion.open} onChange={(v) => patch({ open: v ?? 'none' })}
            options={[{ value: 'none', label: 'Nenhum' }, { value: 'first', label: 'O primeiro' }, { value: 'all', label: 'Todos' }]} />
        </Row>
        <Row label="Ícone">
          <Segmented value={accordion.icon} onChange={(icon) => patch({ icon })} options={[{ value: 'chevron', label: '⌄' }, { value: 'plus', label: '+' }]} />
        </Row>
        <div className="ed-hint">No editor os itens aparecem todos abertos; no convite o convidado abre-os um a um.</div>
      </Group>
      <Group title="Aspeto dos títulos">
        <FillField value={accordion.headerFill} onChange={(headerFill) => patch({ headerFill })} onPickImage={pick} />
        <Row label="Texto"><ColorField value={accordion.headerColor} onChange={(headerColor) => patch({ headerColor })} /></Row>
        <Row label="Contorno"><ColorField value={accordion.borderColor} onChange={(borderColor) => patch({ borderColor })} /></Row>
        <Row label="Cantos"><NumberField value={accordion.radius} min={0} max={60} unit="px" onChange={(radius) => patch({ radius })} /></Row>
        <button className="ed-btn sm block danger" onClick={() => set({ accordion: undefined })}>Deixar de ser acordeão</button>
      </Group>
    </>
  );
}

function TextContent({ node, set }: { node: NodeOf<'text'>; set: Setter }) {
  const store = useEditorStore();
  return (
    <>
      <Group title="Texto">
        <Row label="Tipo">
          <Select value={node.props.tag} onChange={(tag) => set({ tag: tag ?? 'p' })} options={[{ value: 'h1', label: 'Título principal' }, { value: 'h2', label: 'Título' }, { value: 'h3', label: 'Subtítulo' }, { value: 'p', label: 'Parágrafo' }, { value: 'div', label: 'Bloco' }]} />
        </Row>
        <button className="ed-btn block" onClick={() => store.getState().setEditingText(node.id)}>Editar texto</button>
        <div className="ed-hint">Dica: {isTouch() ? 'toque duas vezes' : 'faça duplo clique'} no texto para o editar diretamente na tela.</div>
      </Group>
      <TextLook ids={[node.id]} />
      <Group title="Dados dinâmicos" defaultOpen={false}>
        <div className="ed-hint" style={{ marginTop: 0 }}>Mudam para cada convidado. Ao editar o texto, use o botão {'{ }'} da barra.</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {VARIABLES.map((v) => (
            <button key={v.key} className="ed-chip" title={`Inserir no fim: {{${v.key}}}`} onClick={() => set({ html: `${node.props.html} {{${v.key}}}` })}>{v.label}</button>
          ))}
        </div>
      </Group>
    </>
  );
}

/** O essencial do aspeto do texto; o resto está no separador Estilo. */
function TextLook({ ids }: { ids: string[] }) {
  const fontFamily = useStyleField(ids, 'fontFamily');
  const fontSize = useStyleField(ids, 'fontSize');
  const color = useStyleField(ids, 'color');
  const textAlign = useStyleField(ids, 'textAlign');
  return (
    <Group title="Aparência">
      <Row label="Fonte"><FontField value={fontFamily.value} onChange={fontFamily.set} /></Row>
      <Row label="Tamanho"><NumberField value={fontSize.value} onChange={fontSize.set} min={6} max={400} unit="px" /></Row>
      <Row label="Cor"><ColorField value={color.value} onChange={color.set} /></Row>
      <Row label="Alinhamento">
        <Segmented value={textAlign.value} onChange={textAlign.set} options={[
          { value: 'left', label: <LuAlignLeft size={14} />, title: 'Esquerda' }, { value: 'center', label: <LuAlignCenter size={14} />, title: 'Centro' },
          { value: 'right', label: <LuAlignRight size={14} />, title: 'Direita' }, { value: 'justify', label: <LuAlignJustify size={14} />, title: 'Justificado' },
        ]} />
      </Row>
      <div className="ed-hint">Peso, entrelinha e espaçamento estão no separador Estilo.</div>
    </Group>
  );
}

function ImageContent({ node, set }: { node: NodeOf<'image'>; set: Setter }) {
  const pick = usePickImage();
  return (
    <Group title="Imagem">
      <button className="ed-thumb" style={{ backgroundImage: node.props.src ? `url("${node.props.src}")` : undefined, cursor: 'pointer', marginBottom: 10 }} onClick={() => pick((src) => set({ src }))}>
        {!node.props.src && <span style={{ color: 'var(--ed-text-3)' }}>Escolher imagem</span>}
      </button>
      <Row label="Descrição"><TextField value={node.props.alt} onChange={(alt) => set({ alt })} placeholder="Para leitores de ecrã" /></Row>
      <Row label="Máscara">
        <Select value={node.props.mask} onChange={(mask) => set({ mask: mask ?? 'none' })} options={[{ value: 'none', label: 'Nenhuma' }, { value: 'rounded', label: 'Cantos redondos' }, { value: 'circle', label: 'Círculo' }, { value: 'oval', label: 'Oval' }, { value: 'arch', label: 'Arco' }, { value: 'heart', label: 'Coração' }]} />
      </Row>
      <ActionField value={node.props.action} onChange={(action) => set({ action })} />
    </Group>
  );
}

function DecorationContent({ node, set }: { node: NodeOf<'decoration'>; set: Setter }) {
  const colors = useMemo(() => (node.props.svg ? svgColors(node.props.svg) : []), [node.props.svg]);
  const map = node.props.colors ?? {};
  const store = useEditorStore();
  return (
    <Group title="Decoração">
      {colors.length > 0 ? (
        <>
          <div className="ed-hint" style={{ marginTop: 0 }}>Cores da decoração</div>
          {colors.map((c) => (
            <Row key={c} label={<span style={{ width: 16, height: 16, borderRadius: 4, background: c, display: 'inline-block', border: '1px solid rgba(0,0,0,.12)' }} />}>
              <ColorField value={map[c]} onChange={(v) => set({ colors: { ...map, [c]: v } })} />
            </Row>
          ))}
        </>
      ) : (
        <div className="ed-hint" style={{ marginTop: 0 }}>Imagem decorativa. Ajuste a opacidade e a mistura no separador Estilo.</div>
      )}
      <button className="ed-btn block" style={{ marginTop: 8 }} onClick={() => store.getState().setAddTab('decorations')}>Ver mais decorações</button>
    </Group>
  );
}

function CountdownContent({ node, set }: { node: NodeOf<'countdown'>; set: Setter }) {
  const p = node.props;
  const unitLabels = { days: 'Dias', hours: 'Horas', minutes: 'Minutos', seconds: 'Segundos' } as const;
  return (
    <>
      <Group title="Contagem">
        <Row label="Até">
          <Segmented value={p.target === 'evento' ? 'evento' : 'custom'} onChange={(v) => set({ target: v === 'evento' ? 'evento' : new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 16) })} options={[{ value: 'evento', label: 'Data do evento' }, { value: 'custom', label: 'Outra' }]} />
        </Row>
        {p.target !== 'evento' && (
          <Row label="Data"><input className="ed-input" type="datetime-local" value={p.target.slice(0, 16)} onChange={(e) => set({ target: e.target.value })} /></Row>
        )}
        <Row label="Estilo">
          <Select value={p.variant} onChange={(variant) => set({ variant: variant ?? 'boxes' })} options={[{ value: 'boxes', label: 'Caixas' }, { value: 'minimal', label: 'Simples' }, { value: 'circles', label: 'Círculos' }]} />
        </Row>
        <Row label="Ao terminar"><TextField value={p.finishedText} onChange={(finishedText) => set({ finishedText })} /></Row>
      </Group>
      <Group title="Unidades" defaultOpen={false}>
        {(Object.keys(unitLabels) as (keyof typeof unitLabels)[]).map((k) => (
          <Row key={k} label={unitLabels[k]}>
            <Toggle value={p.show[k]} onChange={(v) => set({ show: { ...p.show, [k]: v } })} />
            <TextField value={p.labels[k]} onChange={(v) => set({ labels: { ...p.labels, [k]: v } })} />
          </Row>
        ))}
      </Group>
    </>
  );
}

function GalleryContent({ node, set }: { node: NodeOf<'gallery'>; set: Setter }) {
  const pick = usePickImage();
  const p = node.props;
  return (
    <Group title="Galeria">
      <Row label="Fotos">
        <Segmented value={p.source} onChange={(source) => set({ source })} options={[{ value: 'evento', label: 'Do evento' }, { value: 'custom', label: 'Escolher' }]} />
      </Row>
      {p.source === 'custom' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6, marginBottom: 10 }}>
          {p.images.map((img, i) => (
            <div key={`${img.src}-${i}`} style={{ position: 'relative', aspectRatio: '1', borderRadius: 6, background: `#eee url("${img.src}") center / cover` }}>
              <button className="ed-icon-btn sm" style={{ position: 'absolute', top: 2, right: 2, background: 'rgba(255,255,255,.9)' }} onClick={() => set({ images: p.images.filter((_, j) => j !== i) })} aria-label="Remover"><LuTrash2 size={13} /></button>
            </div>
          ))}
          <button className="ed-upload" style={{ aspectRatio: '1', padding: 0, display: 'grid', placeItems: 'center' }} onClick={() => pick((src) => set({ images: [...p.images, { src, alt: '' }] }))} aria-label="Adicionar foto"><LuPlus size={18} /></button>
        </div>
      )}
      <Row label="Disposição">
        <Select value={p.layout} onChange={(layout) => set({ layout: layout ?? 'grid' })} options={[{ value: 'grid', label: 'Grelha' }, { value: 'masonry', label: 'Mosaico' }, { value: 'carousel', label: 'Carrossel' }]} />
      </Row>
      {p.layout !== 'carousel' && <Row label="Colunas"><NumberField value={p.columns} min={1} max={6} onChange={(columns) => set({ columns: columns ?? 3 })} /></Row>}
    </Group>
  );
}

export function useSelectedNode(): Node | undefined {
  return useEditor((s) => (s.selection.length === 1 ? s.doc.nodes[s.selection[0]] : undefined));
}

/** Quantos itens o evento tem no painel (para dizer ao cliente o que vai aparecer). */
function useDadosDoPainel() {
  const ev = useEditor((s) => s.context.evento);
  return { declaracoes: ev?.declaracoes?.length ?? 0, programa: ev?.programa?.length ?? 0, contas: ev?.contas?.length ?? 0, carteiras: ev?.carteiras?.length ?? 0, presentes: ev?.presentes?.length ?? 0 };
}

function ProgramContent({ node, set }: { node: NodeOf<'program'>; set: (p: Record<string, unknown>) => void }) {
  const p = node.props;
  const dados = useDadosDoPainel();
  return (
    <Group title="Programa">
      <div className="ed-hint" style={{ marginTop: 0 }}>
        Os momentos vêm do painel do evento (Programa): o convite atualiza-se sozinho quando os muda.
        {dados.programa ? ` Agora: ${dados.programa} momento(s).` : ' Ainda não há momentos no painel.'}
      </div>
      <Row label="Estilo"><Select value={p.variant} onChange={(variant) => set({ variant: variant ?? 'timeline' })} options={[{ value: 'timeline', label: 'Linha do tempo' }, { value: 'cards', label: 'Cartões' }, { value: 'stacked', label: 'Centrado' }]} /></Row>
      <Row label="Hora"><Segmented value={p.timeFormat ?? 'colon'} onChange={(timeFormat) => set({ timeFormat })} options={[{ value: 'colon', label: '11:00' }, { value: 'h', label: '11H00' }]} /></Row>
      <Row label="Mostrar local"><Toggle value={p.showLocal} onChange={(showLocal) => set({ showLocal })} /></Row>
      <Row label="Botão do mapa"><Toggle value={p.showMap} onChange={(showMap) => set({ showMap })} /></Row>
      {p.variant === 'stacked' && (
        <>
          {p.showMap && <Row label="Texto do mapa"><TextField value={p.mapLabel ?? ''} placeholder="Mapa" onChange={(mapLabel) => set({ mapLabel: mapLabel || undefined })} /></Row>}
          <Row label="Ícone entre momentos"><IconSelect value={p.separatorIcon} onChange={(separatorIcon) => set({ separatorIcon })} /></Row>
        </>
      )}
      <Row label="Destaque"><ColorField value={p.accentColor} onChange={(accentColor) => set({ accentColor })} /></Row>
      <Row label="Esconder sem dados"><Toggle value={p.hideSectionWhenEmpty} onChange={(hideSectionWhenEmpty) => set({ hideSectionWhenEmpty })} /></Row>
      <div className="ed-hint">Sem momentos no painel, a secção deste bloco não aparece ao convidado.</div>
    </Group>
  );
}

function GiftsContent({ node, set }: { node: NodeOf<'gifts'>; set: (p: Record<string, unknown>) => void }) {
  const p = node.props;
  const dados = useDadosDoPainel();
  const mostrar = (k: keyof typeof p.show, v: boolean) => set({ show: { ...p.show, [k]: v } });
  return (
    <Group title="Presentes">
      <div className="ed-hint" style={{ marginTop: 0 }}>
        Vêm do painel do evento: contas bancárias ({dados.contas}), carteiras móveis ({dados.carteiras}) e lista de presentes ({dados.presentes}).
        Os convidados podem copiar o NIB e os números.
      </div>
      <Row label="Contas bancárias"><Toggle value={p.show.contas} onChange={(v) => mostrar('contas', v)} /></Row>
      <Row label="Carteiras móveis"><Toggle value={p.show.carteiras} onChange={(v) => mostrar('carteiras', v)} /></Row>
      <Row label="Lista de presentes"><Toggle value={p.show.presentes} onChange={(v) => mostrar('presentes', v)} /></Row>
      <Row label="Destaque"><ColorField value={p.accentColor} onChange={(accentColor) => set({ accentColor })} /></Row>
      <Row label="Esconder sem dados"><Toggle value={p.hideSectionWhenEmpty} onChange={(hideSectionWhenEmpty) => set({ hideSectionWhenEmpty })} /></Row>
    </Group>
  );
}

function StatementsContent({ node, set }: { node: NodeOf<'statements'>; set: (p: Record<string, unknown>) => void }) {
  const p = node.props;
  const dados = useDadosDoPainel();
  return (
    <Group title="Declarações">
      <div className="ed-hint" style={{ marginTop: 0 }}>
        Vêm do painel do evento: a declaração de cada protagonista (noivos, aniversariante...).
        {dados.declaracoes ? ` Agora: ${dados.declaracoes} declaração(ões).` : ' Ainda não há declarações no painel.'}
      </div>
      <Row label="Estilo"><Select value={p.variant} onChange={(variant) => set({ variant: variant ?? 'quote' })} options={[{ value: 'quote', label: 'Citação' }, { value: 'cards', label: 'Cartões' }, { value: 'classic', label: 'Clássico' }]} /></Row>
      <Row label="Mostrar">
        <Select value={p.only ? String(p.only) : undefined} placeholder="Todas" onChange={(v) => set({ only: v ? Number(v) : undefined })}
          options={[1, 2, 3, 4].map((n) => ({ value: String(n), label: `Só a ${n}.ª` }))} />
      </Row>
      <div className="ed-hint">Mostrar só uma permite pôr uma foto entre as declarações (um bloco para cada).</div>
      <Row label="Mostrar nomes"><Toggle value={p.showNames} onChange={(showNames) => set({ showNames })} /></Row>
      <Row label="Destaque"><ColorField value={p.accentColor} onChange={(accentColor) => set({ accentColor })} /></Row>
      <Row label="Esconder sem dados"><Toggle value={p.hideSectionWhenEmpty} onChange={(hideSectionWhenEmpty) => set({ hideSectionWhenEmpty })} /></Row>
    </Group>
  );
}
