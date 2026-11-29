// Confirmação e Felicitações: todos os textos (Conteúdo) e a aparência de cada parte (Estilo).
import { useEffect, useRef } from 'react';
import type { NodeOf, PartStyle } from '../../documento/schema';
import { GUESTBOOK_DEFAULT_TEXTS, RSVP_DEFAULT_TEXTS } from '../../render/parts';
import { setProps } from '../state/ops';
import { useEditor, useEditorStore } from '../state/store';
import { ColorField, FontField, Group, NumberField, Row, Segmented, Select, TextField, Toggle } from './controls';

type Setter = (patch: Record<string, unknown>) => void;
type WidgetNode = NodeOf<'rsvp'> | NodeOf<'guestbook'>;

/** Campo de texto que volta ao texto de origem quando fica vazio. */
function TextRow({ label, value, fallback, onChange }: { label: string; value: string | undefined; fallback: string; onChange: (v: string | undefined) => void }) {
  return (
    <Row label={label}>
      <TextField value={value ?? ''} placeholder={fallback} onChange={(v) => onChange(v.trim() ? v : undefined)} />
    </Row>
  );
}

/** Linha que se pode esconder (guardada como texto vazio). */
function OptionalTextRow({ label, value, fallback, onChange }: { label: string; value: string | undefined; fallback: string; onChange: (v: string | undefined) => void }) {
  const hidden = value === '';
  return (
    <>
      <Row label={label}>
        {hidden
          ? <span className="ed-hint" style={{ margin: 0 }}>Escondido</span>
          : <TextField value={value ?? ''} placeholder={fallback} onChange={(v) => onChange(v.trim() ? v : undefined)} />}
      </Row>
      <Row label="Mostrar"><Toggle value={!hidden} onChange={(on) => onChange(on ? undefined : '')} /></Row>
    </>
  );
}

function useTexts<K extends string>(texts: Partial<Record<K, string>> | undefined, set: Setter) {
  return (k: K, v: string | undefined) => {
    const next: Record<string, string | undefined> = { ...(texts ?? {}), [k]: v };
    if (v === undefined) delete next[k];
    set({ texts: Object.keys(next).length ? next : undefined });
  };
}

// ─── Conteúdo ─────────────────────────────────────────────────────────────────

type RsvpKey = keyof typeof RSVP_DEFAULT_TEXTS;

export function RsvpContent({ node, set }: { node: NodeOf<'rsvp'>; set: Setter }) {
  const preview = useEditor((s) => s.rsvpPreview);
  const setPreview = useEditor((s) => s.setRsvpPreview);
  const texts = node.props.texts ?? {};
  const setText = useTexts<RsvpKey>(texts, set);
  const row = (k: RsvpKey, label: string) => <TextRow key={k} label={label} value={texts[k]} fallback={RSVP_DEFAULT_TEXTS[k]} onChange={(v) => setText(k, v)} />;
  return (
    <>
      <Group title="Confirmação de presença">
        <Row label="Título"><TextField value={node.props.title} onChange={(title) => set({ title })} /></Row>
        <Row label="Estilo"><Segmented value={node.props.variant} onChange={(variant) => set({ variant })} options={[{ value: 'card', label: 'Cartão' }, { value: 'inline', label: 'Simples' }]} /></Row>
        <Row label="Cor"><ColorField value={node.props.accentColor} onChange={(accentColor) => set({ accentColor })} /></Row>
        <div className="ed-hint">O convidado confirma pelo link pessoal que recebe. As respostas aparecem na lista de convidados.</div>
      </Group>
      <Group title="Textos">
        <Row label="Ver como">
          <Segmented value={preview} onChange={setPreview} options={[
            { value: 'pending', label: 'Por responder' }, { value: 'confirmed', label: 'Confirmou' }, { value: 'declined', label: 'Recusou' },
          ]} />
        </Row>
        {preview === 'pending' && (
          <>
            <OptionalTextRow label="Pedido" value={texts.subtitle} fallback={RSVP_DEFAULT_TEXTS.subtitle} onChange={(v) => setText('subtitle', v)} />
            {row('people', 'Pessoas')}
            {row('confirm', 'Botão confirmar')}
            <OptionalTextRow label="Botão recusar" value={texts.decline} fallback={RSVP_DEFAULT_TEXTS.decline} onChange={(v) => setText('decline', v)} />
            {row('noGuest', 'Sem convidado')}
          </>
        )}
        {preview === 'confirmed' && (
          <>
            {row('confirmed', 'Confirmou (1)')}
            {row('confirmedMany', 'Confirmou (vários)')}
            {row('changeToNo', 'Botão mudar')}
          </>
        )}
        {preview === 'declined' && (
          <>
            {row('declined', 'Recusou')}
            {row('changeToYes', 'Botão mudar')}
          </>
        )}
        {row('error', 'Erro')}
        <div className="ed-hint">
          Vazio volta ao texto de origem (em cinzento). "Sem convidado" aparece a quem abre o convite sem o link pessoal.
          {preview === 'confirmed' && <> Em "vários", <code>{'{n}'}</code> é o número de pessoas.</>} Os textos aceitam <code>{'{{convidado.nome}}'}</code>.
        </div>
      </Group>
    </>
  );
}

type GuestbookKey = keyof typeof GUESTBOOK_DEFAULT_TEXTS;

export function GuestbookContent({ node, set }: { node: NodeOf<'guestbook'>; set: Setter }) {
  const p = node.props;
  const texts = p.texts ?? {};
  const setText = useTexts<GuestbookKey>(texts, set);
  const row = (k: GuestbookKey, label: string) => <TextRow key={k} label={label} value={texts[k]} fallback={GUESTBOOK_DEFAULT_TEXTS[k]} onChange={(v) => setText(k, v)} />;
  const opt = (k: 'nameLabel' | 'messageLabel' | 'namePlaceholder' | 'label') => (v: string) => set({ [k]: v.trim() ? v : undefined });
  const mode = p.mode ?? 'both';
  return (
    <>
      <Group title="Felicitações">
        <Row label="Título"><TextField value={p.title} placeholder="(sem título)" onChange={(title) => set({ title })} /></Row>
        <Row label="Mostra">
          <Segmented value={mode} onChange={(m) => set({ mode: m === 'both' ? undefined : m })} options={[
            { value: 'both', label: 'Tudo' }, { value: 'form', label: 'Formulário' }, { value: 'messages', label: 'Mensagens' },
          ]} />
        </Row>
        <Row label="Mensagens"><Toggle value={p.showMessages} onChange={(showMessages) => set({ showMessages })} /></Row>
        <Row label="Cor"><ColorField value={p.accentColor} onChange={(accentColor) => set({ accentColor })} /></Row>
        <Row label="Numa janela"><Toggle value={p.display === 'popup'} onChange={(on) => set({ display: on ? 'popup' : undefined })} /></Row>
        {p.display === 'popup' && <Row label="Botão de abrir"><TextField value={p.label ?? ''} placeholder="Felicitações" onChange={opt('label')} /></Row>}
      </Group>
      {mode !== 'messages' && (
        <Group title="Formulário">
          <Row label="Rótulo do nome"><TextField value={p.nameLabel ?? ''} placeholder="(sem rótulo)" onChange={opt('nameLabel')} /></Row>
          <Row label="Dentro do nome"><TextField value={p.namePlaceholder ?? ''} placeholder="O seu nome" onChange={opt('namePlaceholder')} /></Row>
          <Row label="Rótulo da mensagem"><TextField value={p.messageLabel ?? ''} placeholder="(sem rótulo)" onChange={opt('messageLabel')} /></Row>
          {row('messagePlaceholder', 'Dentro da mensagem')}
          <Row label="Botão"><TextField value={p.buttonLabel} onChange={(buttonLabel) => set({ buttonLabel: buttonLabel.trim() || 'Enviar felicitação' })} /></Row>
          {row('sending', 'A enviar')}
          {row('sent', 'Enviada')}
          {row('error', 'Erro')}
        </Group>
      )}
      {p.showMessages && (
        <Group title="Lista de mensagens">
          <Row label="Atrás de um botão"><Toggle value={!!p.messagesToggle} onChange={(on) => set({ messagesToggle: on ? 'Ver felicitações' : undefined })} /></Row>
          {p.messagesToggle && <Row label="Texto do botão"><TextField value={p.messagesToggle} onChange={(v) => set({ messagesToggle: v.trim() || 'Ver felicitações' })} /></Row>}
          <div className="ed-hint">No editor aparecem duas mensagens de exemplo. No convite aparecem as dos convidados, que ficam guardadas no evento.</div>
        </Group>
      )}
    </>
  );
}

// ─── Estilo de cada parte ─────────────────────────────────────────────────────

type Kind = 'text' | 'box' | 'frame';
interface PartDef { key: string; label: string; kind: Kind }

const RSVP_PART_LIST: PartDef[] = [
  { key: 'card', label: 'Cartão', kind: 'frame' },
  { key: 'title', label: 'Título', kind: 'text' },
  { key: 'subtitle', label: 'Pedido', kind: 'text' },
  { key: 'people', label: 'Número de pessoas', kind: 'text' },
  { key: 'button', label: 'Botão confirmar', kind: 'box' },
  { key: 'buttonSecondary', label: 'Botão recusar / mudar', kind: 'box' },
  { key: 'done', label: 'Resposta dada', kind: 'text' },
];

const GUESTBOOK_PART_LIST: PartDef[] = [
  { key: 'open', label: 'Botão de abrir', kind: 'box' },
  { key: 'title', label: 'Título', kind: 'text' },
  { key: 'label', label: 'Rótulos', kind: 'text' },
  { key: 'field', label: 'Campos', kind: 'box' },
  { key: 'button', label: 'Botão enviar', kind: 'box' },
  { key: 'toggle', label: 'Botão ver mensagens', kind: 'box' },
  { key: 'message', label: 'Cartão da mensagem', kind: 'frame' },
  { key: 'messageText', label: 'Texto da mensagem', kind: 'text' },
  { key: 'messageAuthor', label: 'Quem escreveu', kind: 'text' },
];

const WEIGHTS = [300, 400, 500, 600, 700, 800].map((w) => ({ value: String(w), label: String(w) }));

/** Um grupo por parte no separador Estilo. A parte clicada na tela abre e aparece. */
export function WidgetPartsStyle({ node }: { node: WidgetNode }) {
  const store = useEditorStore();
  const active = useEditor((s) => (s.activePart?.id === node.id ? s.activePart.part : null));
  const list = node.type === 'rsvp' ? RSVP_PART_LIST : GUESTBOOK_PART_LIST.filter((p) => {
    if (p.key === 'open') return node.props.display === 'popup';
    if (p.key === 'toggle') return !!node.props.messagesToggle;
    return true;
  });
  const parts = (node.props.parts ?? {}) as Record<string, PartStyle | undefined>;
  const activeRef = useRef<HTMLDivElement>(null);
  useEffect(() => { activeRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, [active]);

  const setPart = (key: string, patch: Partial<PartStyle>) => {
    const cur: Record<string, unknown> = { ...(parts[key] ?? {}), ...patch };
    for (const k of Object.keys(cur)) if (cur[k] === undefined) delete cur[k];
    const next: Record<string, unknown> = { ...parts, [key]: cur };
    if (Object.keys(cur).length === 0) delete next[key];
    for (const k of Object.keys(next)) if (next[k] === undefined) delete next[k];
    setProps(store.getState().ydoc, [node.id], { parts: Object.keys(next).length ? next : undefined });
  };

  return (
    <>
      <div className="ed-hint" style={{ margin: '4px 16px 8px' }}>Clique numa parte do bloco na tela (um botão, o título…) para a abrir aqui.</div>
      {list.map((p) => {
        const value = parts[p.key] ?? {};
        const changed = Object.keys(value).length > 0;
        const on = active === p.key;
        return (
          <div key={`${p.key}-${on}`} ref={on ? activeRef : undefined} className={on ? 'ed-part-active' : undefined}>
            <Group title={`${p.label}${changed ? ' •' : ''}`} defaultOpen={on}
              right={changed ? <button className="ed-btn ghost sm" title="Voltar ao estilo de origem" onClick={() => setPart(p.key, Object.fromEntries(Object.keys(value).map((k) => [k, undefined])))}>Repor</button> : undefined}>
              <PartFields kind={p.kind} value={value} onChange={(patch) => setPart(p.key, patch)} />
            </Group>
          </div>
        );
      })}
    </>
  );
}

function PartFields({ kind, value: v, onChange }: { kind: Kind; value: PartStyle; onChange: (p: Partial<PartStyle>) => void }) {
  return (
    <>
      {kind !== 'frame' && (
        <>
          <Row label="Fonte"><FontField value={v.fontFamily} onChange={(fontFamily) => onChange({ fontFamily })} /></Row>
          <Row label="Tamanho"><NumberField value={v.fontSize} min={6} max={200} unit="px" placeholder="—" onChange={(fontSize) => onChange({ fontSize })} /></Row>
          <Row label="Peso"><Select value={v.fontWeight ? String(v.fontWeight) : undefined} options={WEIGHTS} onChange={(w) => onChange({ fontWeight: w ? Number(w) : undefined })} /></Row>
          <Row label="Itálico"><Toggle value={v.fontStyle === 'italic'} onChange={(on) => onChange({ fontStyle: on ? 'italic' : undefined })} /></Row>
          <Row label="Maiúsculas"><Toggle value={v.textTransform === 'uppercase'} onChange={(on) => onChange({ textTransform: on ? 'uppercase' : undefined })} /></Row>
          <Row label="Entre letras"><NumberField value={v.letterSpacing} min={-5} max={30} step={0.5} unit="px" placeholder="—" onChange={(letterSpacing) => onChange({ letterSpacing })} /></Row>
        </>
      )}
      {kind === 'text' && (
        <Row label="Alinhar">
          <Segmented value={v.textAlign} onChange={(textAlign) => onChange({ textAlign: textAlign === v.textAlign ? undefined : textAlign })} options={[
            { value: 'left', label: 'Esq.' }, { value: 'center', label: 'Centro' }, { value: 'right', label: 'Dir.' },
          ]} />
        </Row>
      )}
      <Row label={kind === 'frame' ? 'Cor do texto' : 'Cor'}><ColorField value={v.color} onChange={(color) => onChange({ color })} /></Row>
      {kind !== 'text' && (
        <>
          <Row label="Fundo"><ColorField value={v.background} onChange={(background) => onChange({ background })} /></Row>
          <Row label="Borda"><ColorField value={v.borderColor} onChange={(borderColor) => onChange({ borderColor })} /></Row>
          <Row label="Espessura"><NumberField value={v.borderWidth} min={0} max={20} unit="px" placeholder="—" onChange={(borderWidth) => onChange({ borderWidth })} /></Row>
          <Row label="Cantos"><NumberField value={v.radius} min={0} max={200} unit="px" placeholder="—" onChange={(radius) => onChange({ radius })} /></Row>
          <Row label="Espaço vertical"><NumberField value={v.paddingY} min={0} max={200} unit="px" placeholder="—" onChange={(paddingY) => onChange({ paddingY })} /></Row>
          <Row label="Espaço lateral"><NumberField value={v.paddingX} min={0} max={200} unit="px" placeholder="—" onChange={(paddingX) => onChange({ paddingX })} /></Row>
        </>
      )}
      {kind === 'frame' && <Row label="Sem sombra"><Toggle value={!!v.noShadow} onChange={(on) => onChange({ noShadow: on || undefined })} /></Row>}
    </>
  );
}
