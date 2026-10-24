// Pré-visualização em ecrã inteiro, com animações e um convidado de exemplo.
import { useState } from 'react';
import { LuMonitor, LuRotateCcw, LuSmartphone, LuTablet, LuX } from 'react-icons/lu';
import { InviteRenderer } from '../../render/InviteRenderer';
import { useEditor, useEditorStore } from '../state/store';

const WIDTHS = { mobile: 390, tablet: 820, desktop: '100%' } as const;

export function Preview() {
  const store = useEditorStore();
  const doc = useEditor((s) => s.doc);
  const context = useEditor((s) => s.context);
  const initialDevice = useEditor((s) => s.breakpoint);
  const [device, setDevice] = useState<keyof typeof WIDTHS>(initialDevice);
  const [key, setKey] = useState(0); // recomeça as animações ao mudar de aparelho

  return (
    <div className="ed ed-preview" style={{ display: 'flex', position: 'fixed' }}>
      <div className="ed-preview-bar">
        <span style={{ fontWeight: 600 }}>Pré-visualização</span>
        <div className="ed-seg">
          {(['mobile', 'tablet', 'desktop'] as const).map((d) => (
            <button key={d} className={device === d ? 'on' : ''} onClick={() => { setDevice(d); setKey((k) => k + 1); }}>
              {d === 'mobile' ? <LuSmartphone size={16} /> : d === 'tablet' ? <LuTablet size={16} /> : <LuMonitor size={16} />}
            </button>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 4 }}>
          <button className="ed-icon-btn" style={{ color: '#fff' }} onClick={() => setKey((k) => k + 1)} title="Ver de novo (abertura e animações)" aria-label="Ver de novo"><LuRotateCcw size={18} /></button>
          <button className="ed-icon-btn" style={{ color: '#fff' }} onClick={() => store.getState().setPreviewOpen(false)} aria-label="Fechar"><LuX size={20} /></button>
        </div>
      </div>
      <div className="ed-preview-frame">
        <div className="ed-preview-device" style={{ width: WIDTHS[device], maxWidth: '100%', borderRadius: device === 'desktop' ? 8 : 18 }}>
          <div className="ed-preview-scroll">
            <InviteRenderer key={key} doc={doc} mode="preview" ctx={{ ...context, convidado: context.convidado ?? { nome: 'Ana e Carlos', validade: 2 } }} />
          </div>
        </div>
      </div>
    </div>
  );
}
