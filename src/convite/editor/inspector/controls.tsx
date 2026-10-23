// Controlos do inspetor.
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { LuChevronDown, LuChevronRight, LuMonitor, LuSmartphone, LuTablet, LuUndo2 } from 'react-icons/lu';
import type { Breakpoint, Fill, Length, Spacing, Style } from '../../documento/schema';
import { resolveStyle, styleSource } from '../../documento/responsive';
import { FONT_LIBRARY } from '../../render/fonts';
import { setStyle } from '../state/ops';
import { useEditor, useEditorStore } from '../state/store';

// ─── Ligação ao estilo responsivo ─────────────────────────────────────────────

/** Valor efetivo de uma propriedade de estilo (do primeiro selecionado) no breakpoint atual. */
export function useStyleField<K extends keyof Style>(ids: string[], key: K) {
  const store = useEditorStore();
  const bp = useEditor((s) => s.breakpoint);
  const node = useEditor((s) => s.doc.nodes[ids[0]]);
  const value = node ? (resolveStyle(node.style, bp)[key] as Style[K]) : undefined;
  const source = node ? styleSource(node.style, bp, key) : null;
  return {
    value,
    source, // breakpoint onde o valor está definido (null = por omissão)
    overridden: source !== null && source === bp && bp !== 'desktop',
    set: (v: Style[K] | undefined) => setStyle(store.getState().ydoc, ids, bp, { [key]: v } as Partial<Style>),
    reset: () => setStyle(store.getState().ydoc, ids, bp, { [key]: undefined } as Partial<Style>),
  };
}

const BP_ICON: Record<Breakpoint, ReactNode> = { desktop: <LuMonitor size={11} />, tablet: <LuTablet size={11} />, mobile: <LuSmartphone size={11} /> };

/** Indicador "alterado só neste aparelho" com reposição. */
export function BpFlag({ field }: { field: { overridden: boolean; reset: () => void } }) {
  const bp = useEditor((s) => s.breakpoint);
  if (!field.overridden) return null;
  return (
    <button className="ed-bp-flag" title="Alterado só neste aparelho — clique para usar o valor herdado" onClick={field.reset}>
      {BP_ICON[bp]}
    </button>
  );
}

// ─── Estrutura ────────────────────────────────────────────────────────────────

export function Group({ title, children, defaultOpen = true, right }: { title: string; children: ReactNode; defaultOpen?: boolean; right?: ReactNode }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="ed-section">
      <div style={{ display: 'flex', alignItems: 'center' }}>
        <button className="ed-section-title" onClick={() => setOpen(!open)} style={{ marginBottom: open ? 10 : 0 }}>
          <span>{title}</span>
          {open ? <LuChevronDown size={14} /> : <LuChevronRight size={14} />}
        </button>
        {right}
      </div>
      {open && children}
    </div>
  );
}

export function Row({ label, children, flag }: { label: ReactNode; children: ReactNode; flag?: ReactNode }) {
  return (
    <div className="ed-row">
      <label>{label}{flag}</label>
      <div className="ed-ctl">{children}</div>
    </div>
  );
}

// ─── Números ──────────────────────────────────────────────────────────────────

export function NumberField({
  value, onChange, min, max, step = 1, unit, placeholder, scrubLabel,
}: {
  value: number | undefined; onChange: (v: number | undefined) => void; min?: number; max?: number; step?: number;
  unit?: string; placeholder?: string; scrubLabel?: string;
}) {
  const [draft, setDraft] = useState<string>(value === undefined ? '' : String(value));
  useEffect(() => { setDraft(value === undefined ? '' : String(round(value))); }, [value]);
  const clamp = (v: number) => Math.min(max ?? Infinity, Math.max(min ?? -Infinity, v));
  const commit = (s: string) => {
    if (s.trim() === '') return onChange(undefined);
    const n = Number(s.replace(',', '.'));
    if (Number.isFinite(n)) onChange(clamp(n));
    else setDraft(value === undefined ? '' : String(value));
  };

  // arrastar o rótulo muda o valor (como no Figma)
  const scrub = (e: React.PointerEvent) => {
    e.preventDefault();
    const startX = e.clientX;
    const start = value ?? 0;
    const move = (ev: PointerEvent) => {
      const mult = ev.shiftKey ? 10 : ev.altKey ? 0.1 : 1;
      onChange(clamp(round(start + Math.round((ev.clientX - startX) / 2) * step * mult)));
    };
    const up = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  };

  return (
    <div className="ed-num">
      <span className="ed-num-scrub" onPointerDown={scrub}>{scrubLabel ?? '↔'}</span>
      <input
        className="ed-input"
        inputMode="decimal"
        value={draft}
        placeholder={placeholder}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={(e) => commit(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') commit((e.target as HTMLInputElement).value);
          if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
            e.preventDefault();
            const d = (e.key === 'ArrowUp' ? 1 : -1) * step * (e.shiftKey ? 10 : 1);
            onChange(clamp(round((value ?? 0) + d)));
          }
        }}
        style={unit ? { paddingRight: 28 } : undefined}
      />
      {unit && <span className="ed-num-unit">{unit}</span>}
    </div>
  );
}

const round = (n: number) => Math.round(n * 100) / 100;

/** Comprimento com unidade (px, %, vh, auto). */
export function LengthField({ value, onChange, units = ['px', '%', 'auto'] }: { value: Length | undefined; onChange: (v: Length | undefined) => void; units?: string[] }) {
  const parsed = parseLength(value);
  return (
    <div style={{ display: 'flex', gap: 4, width: '100%' }}>
      {parsed.unit !== 'auto' && (
        <NumberField value={parsed.num} onChange={(n) => onChange(n === undefined ? undefined : parsed.unit === 'px' ? n : `${n}${parsed.unit}`)} min={0} />
      )}
      <select
        className="ed-select"
        style={{ width: parsed.unit === 'auto' ? '100%' : 64, flexShrink: 0 }}
        value={value === undefined ? '' : parsed.unit}
        onChange={(e) => {
          const u = e.target.value;
          if (u === '') onChange(undefined);
          else if (u === 'auto') onChange('auto');
          else if (u === 'px') onChange(parsed.num ?? 100);
          else onChange(`${parsed.num ?? 100}${u}`);
        }}
      >
        <option value="">—</option>
        {units.map((u) => <option key={u} value={u}>{u}</option>)}
      </select>
    </div>
  );
}

function parseLength(v: Length | undefined): { num?: number; unit: string } {
  if (v === undefined) return { unit: 'px' };
  if (typeof v === 'number') return { num: v, unit: 'px' };
  if (v === 'auto') return { unit: 'auto' };
  const m = v.match(/^(-?\d+(?:\.\d+)?)(px|%|vh|vw|em|rem)$/);
  return m ? { num: Number(m[1]), unit: m[2] } : { unit: 'auto' };
}

export function SpacingField({ value, onChange }: { value: Spacing | undefined; onChange: (v: Spacing | undefined) => void }) {
  const v = value ?? [0, 0, 0, 0];
  const [linked, setLinked] = useState(v.every((x) => x === v[0]));
  const set = (i: number, n: number | undefined) => {
    const next = [...v] as Spacing;
    if (linked) next.fill(n ?? 0);
    else next[i] = n ?? 0;
    onChange(next);
  };
  return (
    <div style={{ display: 'flex', gap: 4, width: '100%', alignItems: 'center' }}>
      {linked
        ? <NumberField value={v[0]} onChange={(n) => set(0, n)} min={0} unit="px" />
        : <div className="ed-grid4">{['↑', '→', '↓', '←'].map((l, i) => <NumberField key={i} value={v[i]} onChange={(n) => set(i, n)} min={0} scrubLabel={l} />)}</div>}
      <button className={`ed-icon-btn sm${linked ? ' on' : ''}`} title={linked ? 'Lados diferentes' : 'Todos os lados iguais'} onClick={() => setLinked(!linked)}>
        <span style={{ fontSize: 13 }}>{linked ? '▢' : '⊞'}</span>
      </button>
    </div>
  );
}

// ─── Escolhas ─────────────────────────────────────────────────────────────────

export function Select<T extends string>({ value, onChange, options, placeholder = '—' }: { value: T | undefined; onChange: (v: T | undefined) => void; options: { value: T; label: string }[]; placeholder?: string }) {
  return (
    <select className="ed-select" value={value ?? ''} onChange={(e) => onChange((e.target.value || undefined) as T | undefined)}>
      <option value="">{placeholder}</option>
      {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  );
}

export function Segmented<T extends string>({ value, onChange, options }: { value: T | undefined; onChange: (v: T) => void; options: { value: T; label: ReactNode; title?: string }[] }) {
  return (
    <div className="ed-seg" style={{ width: '100%', display: 'flex' }}>
      {options.map((o) => (
        <button key={o.value} className={value === o.value ? 'on' : ''} title={o.title} style={{ flex: 1, height: 26 }} onClick={() => onChange(o.value)}>{o.label}</button>
      ))}
    </div>
  );
}

export function Toggle({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return <button className={`ed-toggle${value ? ' on' : ''}`} role="switch" aria-checked={value} onClick={() => onChange(!value)} />;
}

export function TextField({ value, onChange, placeholder, multiline }: { value: string; onChange: (v: string) => void; placeholder?: string; multiline?: boolean }) {
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]);
  const Comp = multiline ? 'textarea' : 'input';
  return (
    <Comp
      className={multiline ? 'ed-textarea' : 'ed-input'}
      value={draft}
      placeholder={placeholder}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => draft !== value && onChange(draft)}
      onKeyDown={(e) => { if (e.key === 'Enter' && !multiline) (e.target as HTMLElement).blur(); }}
    />
  );
}

// ─── Cores ────────────────────────────────────────────────────────────────────

function usePopover() {
  const anchor = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ top: 0, left: 0 });
  useLayoutEffect(() => {
    if (!open || !anchor.current) return;
    const r = anchor.current.getBoundingClientRect();
    setPos({ top: Math.min(window.innerHeight - 340, r.bottom + 6), left: Math.max(8, Math.min(window.innerWidth - 260, r.right - 248)) });
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => {
      if (!(e.target as HTMLElement).closest('.ed-popover') && !anchor.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener('pointerdown', close);
    return () => window.removeEventListener('pointerdown', close);
  }, [open]);
  return { anchor, open, setOpen, pos };
}

/** Converte "$primary" na cor real para mostrar no botão. */
export function useResolvedColor(value: string | undefined) {
  const colors = useEditor((s) => s.doc.theme.colors);
  if (!value) return undefined;
  return value.startsWith('$') ? colors[value.slice(1) as keyof typeof colors] : value;
}

const TOKEN_LABEL: Record<string, string> = { primary: 'Principal', secondary: 'Secundária', accent: 'Destaque', text: 'Texto', muted: 'Suave', background: 'Fundo' };

export function ColorField({ value, onChange, allowEmpty = true }: { value: string | undefined; onChange: (v: string | undefined) => void; allowEmpty?: boolean }) {
  const colors = useEditor((s) => s.doc.theme.colors);
  const resolved = useResolvedColor(value);
  const pop = usePopover();
  const [hex, setHex] = useState(resolved ?? '');
  useEffect(() => setHex(value && !value.startsWith('$') ? value : ''), [value]);

  return (
    <div className="ed-color">
      <button ref={pop.anchor} className="ed-swatch" onClick={() => pop.setOpen(!pop.open)} title="Escolher cor">
        <span style={{ background: resolved ?? 'transparent' }} />
      </button>
      <span style={{ flex: 1, minWidth: 0, color: 'var(--ed-text-2)', fontSize: 12, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
        {value ? (value.startsWith('$') ? `Tema · ${TOKEN_LABEL[value.slice(1)] ?? value}` : value) : 'Sem cor'}
      </span>
      {pop.open && createPortal(
        <div className="ed ed-popover" style={{ top: pop.pos.top, left: pop.pos.left, inset: 'auto', position: 'fixed', display: 'block' }}>
          <div className="ed-group-title" style={{ margin: '0 0 8px' }}>Cores do tema</div>
          <div className="ed-palette">
            {Object.entries(colors).map(([k, c]) => (
              <button key={k} title={TOKEN_LABEL[k]} className={value === `$${k}` ? 'on' : ''} style={{ background: c }} onClick={() => { onChange(`$${k}`); pop.setOpen(false); }} />
            ))}
            <button title="Branco" style={{ background: '#ffffff' }} onClick={() => { onChange('#ffffff'); pop.setOpen(false); }} />
            <button title="Preto" style={{ background: '#000000' }} onClick={() => { onChange('#000000'); pop.setOpen(false); }} />
          </div>
          <div className="ed-group-title" style={{ margin: '4px 0 8px' }}>Personalizada</div>
          <div style={{ display: 'flex', gap: 6 }}>
            <input type="color" value={/^#[0-9a-f]{6}$/i.test(resolved ?? '') ? resolved : '#000000'} onChange={(e) => onChange(e.target.value)} style={{ width: 36, height: 30, border: 0, padding: 0, background: 'none' }} />
            <input className="ed-input" value={hex} placeholder="#hex ou rgba()" onChange={(e) => setHex(e.target.value)} onBlur={() => hex && onChange(hex)} onKeyDown={(e) => e.key === 'Enter' && hex && onChange(hex)} />
          </div>
          {allowEmpty && <button className="ed-btn sm ghost block" style={{ marginTop: 8 }} onClick={() => { onChange(undefined); pop.setOpen(false); }}>Remover cor</button>}
        </div>,
        document.body
      )}
    </div>
  );
}

// ─── Fundo ────────────────────────────────────────────────────────────────────

export function FillField({ value, onChange, onPickImage }: { value: Fill | undefined; onChange: (v: Fill | undefined) => void; onPickImage: (cb: (url: string) => void) => void }) {
  const kind = value?.kind ?? 'none';
  return (
    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 8 }}>
      <Segmented
        value={kind}
        onChange={(k) => {
          if (k === 'none') onChange(undefined);
          else if (k === 'color') onChange({ kind: 'color', color: '$background' });
          else if (k === 'gradient') onChange({ kind: 'gradient', type: 'linear', angle: 180, stops: [{ color: '$background', at: 0 }, { color: '$accent', at: 100 }] });
          else onPickImage((src) => onChange({ kind: 'image', src, size: 'cover', position: 'center center', repeat: false }));
        }}
        options={[{ value: 'none', label: 'Nenhum' }, { value: 'color', label: 'Cor' }, { value: 'gradient', label: 'Gradiente' }, { value: 'image', label: 'Imagem' }]}
      />
      {value?.kind === 'color' && <ColorField value={value.color} onChange={(c) => onChange(c ? { kind: 'color', color: c } : undefined)} />}
      {value?.kind === 'gradient' && (
        <>
          {value.stops.map((s, i) => (
            <div key={i} style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              <div style={{ flex: 1 }}><ColorField value={s.color} allowEmpty={false} onChange={(c) => onChange({ ...value, stops: value.stops.map((x, j) => (j === i ? { ...x, color: c ?? x.color } : x)) })} /></div>
              <div style={{ width: 70 }}><NumberField value={s.at} min={0} max={100} unit="%" onChange={(n) => onChange({ ...value, stops: value.stops.map((x, j) => (j === i ? { ...x, at: n ?? 0 } : x)) })} /></div>
            </div>
          ))}
          <Row label="Ângulo"><NumberField value={value.angle} min={0} max={360} unit="°" onChange={(n) => onChange({ ...value, angle: n ?? 0 })} /></Row>
        </>
      )}
      {value?.kind === 'image' && (
        <>
          <button className="ed-thumb" style={{ backgroundImage: `url("${value.src}")`, cursor: 'pointer' }} onClick={() => onPickImage((src) => onChange({ ...value, src }))} title="Trocar imagem" />
          <Row label="Ajuste">
            <Select value={value.size} onChange={(s) => onChange({ ...value, size: s ?? 'cover' })} options={[{ value: 'cover', label: 'Preencher' }, { value: 'contain', label: 'Conter' }, { value: 'auto', label: 'Original' }]} />
          </Row>
          <Row label="Posição">
            <Select value={value.position} onChange={(s) => onChange({ ...value, position: s ?? 'center center' })} options={['center center', 'center top', 'center bottom', 'left center', 'right center'].map((p) => ({ value: p, label: p }))} />
          </Row>
          <Row label="Sobrepor"><ColorField value={value.overlay} onChange={(c) => onChange({ ...value, overlay: c })} /></Row>
          <Row label="Fixo ao rolar"><Toggle value={!!value.fixed} onChange={(f) => onChange({ ...value, fixed: f })} /></Row>
        </>
      )}
    </div>
  );
}

// ─── Fontes ───────────────────────────────────────────────────────────────────

export function FontField({ value, onChange }: { value: string | undefined; onChange: (v: string | undefined) => void }) {
  const fonts = useEditor((s) => s.doc.theme.fonts);
  return (
    <select className="ed-select" value={value ?? ''} onChange={(e) => onChange(e.target.value || undefined)}>
      <option value="">—</option>
      <optgroup label="Fontes do tema">
        <option value="$heading">Títulos · {fonts.heading}</option>
        <option value="$body">Texto · {fonts.body}</option>
        <option value="$script">Caligrafia · {fonts.script}</option>
      </optgroup>
      {(['script', 'serif', 'sans', 'display'] as const).map((cat) => (
        <optgroup key={cat} label={{ script: 'Caligrafia', serif: 'Serifadas', sans: 'Sem serifa', display: 'Decorativas' }[cat]}>
          {FONT_LIBRARY.filter((f) => f.category === cat).map((f) => <option key={f.family} value={f.family}>{f.family}</option>)}
        </optgroup>
      ))}
    </select>
  );
}

export { LuUndo2 };
