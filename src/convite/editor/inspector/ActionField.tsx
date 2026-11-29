import { useMemo } from 'react';
import type { Action } from '../../documento/schema';
import { Row, Select, TextField, Toggle } from './controls';
import { useEditor } from '../state/store';
import { htmlToText } from '../../documento/sanitize';

const KINDS: { value: Action['kind']; label: string }[] = [
  { value: 'none', label: 'Nenhuma' },
  { value: 'rsvp', label: 'Ir para a confirmação' },
  { value: 'map', label: 'Abrir o local no mapa' },
  { value: 'calendar', label: 'Adicionar ao calendário' },
  { value: 'url', label: 'Abrir endereço' },
  { value: 'whatsapp', label: 'Enviar WhatsApp' },
  { value: 'scroll', label: 'Ir para secção' },
  { value: 'open', label: 'Abrir o convite (ecrã de abertura)' },
];

export function ActionField({ value, onChange }: { value: Action | undefined; onChange: (a: Action) => void }) {
  // o seletor devolve referências da store (um array novo em cada leitura faria o React repetir o render sem fim)
  const root = useEditor((s) => s.doc.root);
  const nodes = useEditor((s) => s.doc.nodes);
  const sections = useMemo(() => root.map((id) => nodes[id]).filter(Boolean), [root, nodes]);
  const a = value ?? { kind: 'none' as const };
  return (
    <>
      <Row label="Ao clicar">
        <Select
          value={a.kind}
          options={KINDS}
          placeholder="Nenhuma"
          onChange={(k) => {
            switch (k) {
              case 'url': return onChange({ kind: 'url', href: 'https://', newTab: true });
              case 'whatsapp': return onChange({ kind: 'whatsapp', phone: '', text: '' });
              case 'scroll': return onChange({ kind: 'scroll', target: sections[0]?.id ?? '' });
              case 'rsvp': case 'map': case 'calendar': case 'open': return onChange({ kind: k });
              default: return onChange({ kind: 'none' });
            }
          }}
        />
      </Row>
      {a.kind === 'url' && (
        <>
          <Row label="Endereço"><TextField value={a.href} onChange={(href) => onChange({ ...a, href })} placeholder="https://…" /></Row>
          <Row label="Novo separador"><Toggle value={a.newTab} onChange={(newTab) => onChange({ ...a, newTab })} /></Row>
        </>
      )}
      {a.kind === 'whatsapp' && (
        <>
          <Row label="Número"><TextField value={a.phone} onChange={(phone) => onChange({ ...a, phone })} placeholder="+258 84 …" /></Row>
          <Row label="Mensagem"><TextField value={a.text ?? ''} onChange={(text) => onChange({ ...a, text })} multiline /></Row>
        </>
      )}
      {a.kind === 'scroll' && (
        <Row label="Secção">
          <Select
            value={a.target}
            onChange={(target) => onChange({ kind: 'scroll', target: target ?? '' })}
            options={sections.map((s) => ({ value: s.id, label: s.name || htmlToText(s.type) }))}
          />
        </Row>
      )}
    </>
  );
}
