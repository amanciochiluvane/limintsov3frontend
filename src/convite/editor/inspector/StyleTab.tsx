// Separador "Estilo". Aplica-se a todos os elementos selecionados, no aparelho atual.
import { LuAlignCenter, LuAlignJustify, LuAlignLeft, LuAlignRight, LuArrowDown, LuArrowRight } from 'react-icons/lu';
import type { Node } from '../../documento/schema';
import { usePickImage } from '../shell/ImagePicker';
import {
  ColorField, FillField, FontField, Group, LengthField, NumberField, Row, Segmented, Select, SpacingField, Toggle, useStyleField,
} from './controls';

const TYPO = new Set<Node['type']>(['text', 'button', 'countdown', 'calendar', 'divider', 'rsvp', 'program', 'statements']);
const BG = new Set<Node['type']>(['section', 'container', 'button', 'shape', 'text', 'rsvp']);
const LAYOUT = new Set<Node['type']>(['section', 'container']);

export function StyleTab({ ids, type }: { ids: string[]; type: Node['type'] }) {
  return (
    <>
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
