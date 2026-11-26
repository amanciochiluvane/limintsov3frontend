// Separador "Estilo". Aplica-se a todos os elementos selecionados, no aparelho atual.
import { LuAlignCenter, LuAlignJustify, LuAlignLeft, LuAlignRight, LuArrowDown, LuArrowRight } from 'react-icons/lu';
import { useState } from 'react';
import { LuBookmarkPlus, LuRefreshCw, LuUnlink, LuUndo2 } from 'react-icons/lu';
import type { Node, SavedStyle } from '../../documento/schema';
import { applySavedStyle, differsFromSavedStyle, saveStyleFrom, setNodeField, updateSavedStyle } from '../state/ops';
import { useEditor, useEditorStore } from '../state/store';
import { layerTitle } from '../state/names';
import { WidgetPartsStyle } from './WidgetParts';
import { usePickImage } from '../shell/ImagePicker';
import {
  ColorField, FillField, FontField, Group, LengthField, NumberField, Row, Segmented, Select, SpacingField, Toggle, useStyleField,
} from './controls';

const TYPO = new Set<Node['type']>(['text', 'button', 'countdown', 'calendar', 'divider', 'rsvp', 'program', 'statements']);
const BG = new Set<Node['type']>(['section', 'container', 'button', 'shape', 'text', 'rsvp']);
const LAYOUT = new Set<Node['type']>(['section', 'container']);

export function StyleTab({ ids, type }: { ids: string[]; type: Node['type'] }) {
  const widget = useEditor((s) => {
    const n = ids.length === 1 ? s.doc.nodes[ids[0]] : undefined;
    return n && (n.type === 'rsvp' || n.type === 'guestbook') ? n : null;
  });
  return (
    <>
      {widget && <WidgetPartsStyle node={widget} />}
      {type !== 'section' && <SavedStyleGroup ids={ids} />}
      {LAYOUT.has(type) && <LayoutGroup ids={ids} />}
      <SizeGroup ids={ids} type={type} />
      <SpacingGroup ids={ids} type={type} />
      {TYPO.has(type) && <TypographyGroup ids={ids} paragraphs={type === 'text'} />}
      {type === 'image' && <ImageGroup ids={ids} />}
      {(BG.has(type)) && <BackgroundGroup ids={ids} />}
      <BorderGroup ids={ids} />
      <EffectsGroup ids={ids} />
    </>
  );
}

/**
 * Estilo guardado: aplicar um estilo do convite, guardar a aparência deste elemento como
 * estilo novo, ou levar as alterações deste elemento a todos os que usam o mesmo estilo.
 */
function SavedStyleGroup({ ids }: { ids: string[] }) {
  const store = useEditorStore();
  const styles = useEditor((s) => s.doc.styles) ?? NO_STYLES;
  const nodes = useEditor((s) => s.doc.nodes);
  const [naming, setNaming] = useState<string | null>(null);
  const selected = ids.map((id) => nodes[id]).filter((n): n is Node => !!n);
  const refs = new Set(selected.map((n) => n.styleRef ?? ''));
  const current = refs.size === 1 ? styles.find((x) => x.id === [...refs][0]) : undefined;
  const mixed = refs.size > 1;
  const first = selected[0];
  const modified = !!current && selected.some((n) => differsFromSavedStyle(n, current));
  const uses = current ? Object.values(nodes).filter((n) => n.styleRef === current.id).length : 0;
  const st = () => store.getState();
  // os do mesmo tipo primeiro
  const ordered = [...styles].sort((a, b) => Number(b.type === first?.type) - Number(a.type === first?.type));

  const save = () => {
    const name = (naming ?? '').trim();
    if (!name || !first) return;
    saveStyleFrom(st().ydoc, st().doc, first.id, name);
    if (ids.length > 1) {
      const id = st().doc.nodes[first.id]?.styleRef;
      if (id) applySavedStyle(st().ydoc, st().doc, ids, id);
    }
    setNaming(null);
  };

  return (
    <Group title="Estilo guardado"
      right={modified ? <span className="ed-tag-mod" title="Este elemento foi mudado depois de aplicar o estilo">alterado</span> : undefined}>
      <div className="ed-saved-style">
        {naming === null ? (
          <div className="row">
            <select className="ed-select" aria-label="Estilo guardado" value={mixed ? '*' : current?.id ?? ''}
              onChange={(e) => {
                const v = e.target.value;
                if (v === '') setNodeField(st().ydoc, ids, 'styleRef', undefined);
                else if (v !== '*') applySavedStyle(st().ydoc, st().doc, ids, v);
              }}>
              <option value="">Nenhum</option>
              {mixed && <option value="*" disabled>Vários</option>}
              {ordered.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
            </select>
            <button className="ed-icon-btn sm" title="Guardar a aparência como estilo novo" aria-label="Guardar como estilo"
              onClick={() => setNaming(first ? defaultStyleName(st(), first.id) : '')}><LuBookmarkPlus size={15} /></button>
          </div>
        ) : (
          <div className="row">
            <input className="ed-input" autoFocus value={naming} maxLength={40} placeholder="Nome do estilo (ex.: Título)"
              onChange={(e) => setNaming(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') save(); if (e.key === 'Escape') setNaming(null); }} />
            <button className="ed-btn primary sm" disabled={!naming.trim()} onClick={save}>Guardar</button>
            <button className="ed-btn sm" onClick={() => setNaming(null)}>Cancelar</button>
          </div>
        )}
        {current && modified && naming === null && (
          <div className="row">
            <button className="ed-btn sm" title={`Passa estas alterações para os ${uses} elementos com "${current.name}"`}
              onClick={() => first && updateSavedStyle(st().ydoc, st().doc, current.id, first.id)}><LuRefreshCw size={13} /> Atualizar estilo</button>
            <button className="ed-btn sm" title="Volta a pôr este elemento igual ao estilo"
              onClick={() => applySavedStyle(st().ydoc, st().doc, ids, current.id)}><LuUndo2 size={13} /> Repor</button>
          </div>
        )}
        {current && naming === null && (
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <span className="ed-hint" style={{ margin: 0 }}>{uses === 1 ? 'Só este elemento usa' : `${uses} elementos usam`} "{current.name}".</span>
            <button className="ed-icon-btn sm" title="Desligar do estilo (fica com a aparência atual)" aria-label="Desligar do estilo"
              onClick={() => setNodeField(st().ydoc, ids, 'styleRef', undefined)}><LuUnlink size={14} /></button>
          </div>
        )}
        {!current && !mixed && styles.length === 0 && naming === null && (
          <div className="ed-hint" style={{ margin: 0 }}>Guarde a aparência deste elemento (fonte, cores, bordas) para a aplicar a outros e mudar todos de uma vez.</div>
        )}
      </div>
    </Group>
  );
}

function defaultStyleName(st: ReturnType<ReturnType<typeof useEditorStore>['getState']>, id: string) {
  const n = st.doc.nodes[id];
  if (n?.type === 'text') {
    const tag = (n.props as { tag?: string }).tag;
    if (tag && tag.startsWith('h')) return 'Título';
    return 'Texto';
  }
  return layerTitle(st.doc, id, st.context).slice(0, 40);
}

function LayoutGroup({ ids }: { ids: string[] }) {
  const direction = useStyleField(ids, 'direction');
  const justify = useStyleField(ids, 'justify');
  const align = useStyleField(ids, 'align');
  const gap = useStyleField(ids, 'gap');
  const wrap = useStyleField(ids, 'wrap');
  const columns = useStyleField(ids, 'columns');
  const row = direction.value?.startsWith('row');
  return (
    <Group title="Disposição">
      <Row label="Direção">
        <Segmented value={row ? 'row' : 'column'} onChange={(v) => direction.set(v)} options={[{ value: 'column', label: <LuArrowDown size={14} />, title: 'Em coluna' }, { value: 'row', label: <LuArrowRight size={14} />, title: 'Em linha' }]} />
      </Row>
      <Row label={row ? 'Horizontal' : 'Vertical'}>
        <Select value={justify.value} onChange={justify.set} options={[{ value: 'start', label: 'Início' }, { value: 'center', label: 'Centro' }, { value: 'end', label: 'Fim' }, { value: 'space-between', label: 'Espalhar' }, { value: 'space-evenly', label: 'Distribuir' }]} />
      </Row>
      <Row label={row ? 'Vertical' : 'Horizontal'}>
        <Select value={align.value} onChange={align.set} options={[{ value: 'start', label: 'Início' }, { value: 'center', label: 'Centro' }, { value: 'end', label: 'Fim' }, { value: 'stretch', label: 'Esticar' }]} />
      </Row>
      <Row label="Espaço entre"><NumberField value={gap.value} onChange={gap.set} min={0} unit="px" /></Row>
      {row && <Row label="Quebrar linha"><Toggle value={!!wrap.value} onChange={wrap.set} /></Row>}
      <Row label="Grelha (colunas)"><NumberField value={columns.value} onChange={columns.set} min={1} max={12} /></Row>
    </Group>
  );
}

function SizeGroup({ ids, type }: { ids: string[]; type: Node['type'] }) {
  const width = useStyleField(ids, 'width');
  const maxWidth = useStyleField(ids, 'maxWidth');
  const height = useStyleField(ids, 'height');
  const minHeight = useStyleField(ids, 'minHeight');
  return (
    <Group title="Tamanho">
      {type !== 'section' && <Row label="Largura"><LengthField value={width.value} onChange={width.set} /></Row>}
      <Row label={type === 'section' ? 'Larg. conteúdo' : 'Larg. máxima'}><LengthField value={maxWidth.value} onChange={maxWidth.set} /></Row>
      {type !== 'section' && type !== 'text' && <Row label="Altura"><LengthField value={height.value} onChange={height.set} units={['px', 'vh', 'auto']} /></Row>}
      {(type === 'section' || type === 'container') && <Row label="Altura mín."><LengthField value={minHeight.value} onChange={minHeight.set} units={['px', 'vh', 'auto']} /></Row>}
      {type === 'section' && <div className="ed-hint">Altura mínima 100vh = ecrã inteiro.</div>}
    </Group>
  );
}

function SpacingGroup({ ids, type }: { ids: string[]; type: Node['type'] }) {
  const padding = useStyleField(ids, 'padding');
  const margin = useStyleField(ids, 'margin');
  return (
    <Group title="Espaçamento">
      <Row label="Interior"><SpacingField value={padding.value} onChange={padding.set} /></Row>
      {type !== 'section' && <Row label="Exterior"><SpacingField value={margin.value} onChange={margin.set} /></Row>}
    </Group>
  );
}

function TypographyGroup({ ids, paragraphs }: { ids: string[]; paragraphs: boolean }) {
  const paragraphSpacing = useStyleField(ids, 'paragraphSpacing');
  const wordSpacing = useStyleField(ids, 'wordSpacing');
  const fontFamily = useStyleField(ids, 'fontFamily');
  const fontSize = useStyleField(ids, 'fontSize');
  const fontWeight = useStyleField(ids, 'fontWeight');
  const fontStyle = useStyleField(ids, 'fontStyle');
  const lineHeight = useStyleField(ids, 'lineHeight');
  const letterSpacing = useStyleField(ids, 'letterSpacing');
  const textAlign = useStyleField(ids, 'textAlign');
  const textTransform = useStyleField(ids, 'textTransform');
  const color = useStyleField(ids, 'color');
  return (
    <Group title="Tipografia">
      <Row label="Fonte"><FontField value={fontFamily.value} onChange={fontFamily.set} /></Row>
      <Row label="Tamanho"><NumberField value={fontSize.value} onChange={fontSize.set} min={6} max={400} unit="px" /></Row>
      <Row label="Peso">
        <Select value={fontWeight.value ? String(fontWeight.value) : undefined} onChange={(v) => fontWeight.set(v ? Number(v) : undefined)} options={[['300', 'Leve'], ['400', 'Normal'], ['500', 'Médio'], ['600', 'Semi-negrito'], ['700', 'Negrito']].map(([value, label]) => ({ value, label }))} />
      </Row>
      <Row label="Itálico"><Toggle value={fontStyle.value === 'italic'} onChange={(v) => fontStyle.set(v ? 'italic' : 'normal')} /></Row>
      <Row label="Entrelinha"><NumberField value={lineHeight.value} onChange={lineHeight.set} min={0.5} max={4} step={0.05} /></Row>
      <Row label="Espaçamento"><NumberField value={letterSpacing.value} onChange={letterSpacing.set} min={-5} max={40} step={0.5} unit="px" /></Row>
      <Row label="Entre palavras"><NumberField value={wordSpacing.value} onChange={wordSpacing.set} min={-10} max={60} step={0.5} unit="px" /></Row>
      {paragraphs && <Row label="Após parágrafo"><NumberField value={paragraphSpacing.value} onChange={paragraphSpacing.set} min={0} max={10} step={0.1} unit="em" /></Row>}
      <Row label="Alinhamento">
        <Segmented value={textAlign.value} onChange={textAlign.set} options={[
          { value: 'left', label: <LuAlignLeft size={14} />, title: 'Esquerda' }, { value: 'center', label: <LuAlignCenter size={14} />, title: 'Centro' },
          { value: 'right', label: <LuAlignRight size={14} />, title: 'Direita' }, { value: 'justify', label: <LuAlignJustify size={14} />, title: 'Justificado' },
        ]} />
      </Row>
      <Row label="Maiúsculas">
        <Select value={textTransform.value} onChange={textTransform.set} options={[{ value: 'none', label: 'Normal' }, { value: 'uppercase', label: 'MAIÚSCULAS' }, { value: 'lowercase', label: 'minúsculas' }, { value: 'capitalize', label: 'Iniciais' }]} />
      </Row>
      <Row label="Cor"><ColorField value={color.value} onChange={color.set} /></Row>
    </Group>
  );
}

function ImageGroup({ ids }: { ids: string[] }) {
  const objectFit = useStyleField(ids, 'objectFit');
  const aspectRatio = useStyleField(ids, 'aspectRatio');
  const objectPosition = useStyleField(ids, 'objectPosition');
  return (
    <Group title="Imagem">
      <Row label="Proporção">
        <Select value={aspectRatio.value} onChange={aspectRatio.set} options={[['auto', 'Original'], ['1 / 1', 'Quadrada'], ['4 / 5', 'Retrato 4:5'], ['3 / 4', 'Retrato 3:4'], ['2 / 3', 'Retrato 2:3'], ['16 / 9', 'Paisagem 16:9'], ['3 / 2', 'Paisagem 3:2']].map(([value, label]) => ({ value, label }))} />
      </Row>
      <Row label="Ajuste">
        <Segmented value={objectFit.value ?? 'cover'} onChange={objectFit.set} options={[{ value: 'cover', label: 'Preencher' }, { value: 'contain', label: 'Conter' }]} />
      </Row>
      <Row label="Foco">
        <Select value={objectPosition.value} onChange={objectPosition.set} options={[['center', 'Centro'], ['top', 'Topo'], ['bottom', 'Fundo'], ['left', 'Esquerda'], ['right', 'Direita']].map(([value, label]) => ({ value, label }))} />
      </Row>
    </Group>
  );
}

function BackgroundGroup({ ids }: { ids: string[] }) {
  const background = useStyleField(ids, 'background');
  const pick = usePickImage();
  return (
    <Group title="Fundo">
      <FillField value={background.value} onChange={background.set} onPickImage={pick} />
    </Group>
  );
}

function BorderGroup({ ids }: { ids: string[] }) {
  const border = useStyleField(ids, 'border');
  const radius = useStyleField(ids, 'radius');
  const b = border.value;
  return (
    <Group title="Borda e cantos" defaultOpen={false}>
      <Row label="Cantos"><NumberField value={typeof radius.value === 'number' ? radius.value : radius.value?.[0]} onChange={radius.set} min={0} unit="px" /></Row>
      <Row label="Espessura">
        <NumberField value={b?.width} min={0} unit="px" onChange={(w) => border.set(w ? { width: w, style: b?.style ?? 'solid', color: b?.color ?? '$accent' } : undefined)} />
      </Row>
      {b && b.width > 0 && (
        <>
          <Row label="Estilo">
            <Select value={b.style} onChange={(style) => border.set({ ...b, style: style ?? 'solid' })} options={[{ value: 'solid', label: 'Contínua' }, { value: 'dashed', label: 'Tracejada' }, { value: 'dotted', label: 'Pontilhada' }, { value: 'double', label: 'Dupla' }]} />
          </Row>
          <Row label="Cor"><ColorField value={b.color} allowEmpty={false} onChange={(color) => border.set({ ...b, color: color ?? b.color })} /></Row>
        </>
      )}
    </Group>
  );
}

function EffectsGroup({ ids }: { ids: string[] }) {
  const opacity = useStyleField(ids, 'opacity');
  const shadow = useStyleField(ids, 'shadow');
  const blendMode = useStyleField(ids, 'blendMode');
  const blur = useStyleField(ids, 'blur');
  const zIndex = useStyleField(ids, 'zIndex');
  const s = shadow.value;
  return (
    <Group title="Efeitos" defaultOpen={false}>
      <Row label="Opacidade">
        <input className="ed-range" type="range" min={0} max={1} step={0.01} value={opacity.value ?? 1} onChange={(e) => opacity.set(Number(e.target.value))} />
        <span style={{ width: 36, textAlign: 'right', color: 'var(--ed-text-2)' }}>{Math.round((opacity.value ?? 1) * 100)}%</span>
      </Row>
      <Row label="Sombra">
        <Toggle value={!!s} onChange={(on) => shadow.set(on ? { x: 0, y: 10, blur: 30, spread: 0, color: 'rgba(0,0,0,.12)' } : undefined)} />
      </Row>
      {s && (
        <>
          <Row label="Desfoque"><NumberField value={s.blur} min={0} unit="px" onChange={(v) => shadow.set({ ...s, blur: v ?? 0 })} /></Row>
          <Row label="Posição Y"><NumberField value={s.y} unit="px" onChange={(v) => shadow.set({ ...s, y: v ?? 0 })} /></Row>
          <Row label="Cor"><ColorField value={s.color} allowEmpty={false} onChange={(c) => shadow.set({ ...s, color: c ?? s.color })} /></Row>
        </>
      )}
      <Row label="Mistura">
        <Select value={blendMode.value} onChange={blendMode.set} options={([['normal', 'Normal'], ['multiply', 'Multiplicar'], ['screen', 'Ecrã'], ['overlay', 'Sobrepor'], ['soft-light', 'Luz suave'], ['darken', 'Escurecer'], ['lighten', 'Clarear']] as const).map(([value, label]) => ({ value, label }))} />
      </Row>
      <Row label="Desfocar"><NumberField value={blur.value} min={0} max={40} unit="px" onChange={blur.set} /></Row>
      <Row label="Camada"><NumberField value={zIndex.value} min={-10} max={100} onChange={zIndex.set} /></Row>
    </Group>
  );
}

const NO_STYLES: SavedStyle[] = [];
