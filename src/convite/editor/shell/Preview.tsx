// Pré-visualização em ecrã inteiro, com animações e um convidado de exemplo.
import { useState } from 'react';
import { LuRotateCcw, LuX } from 'react-icons/lu';
import { BREAKPOINT_CANVAS } from '../../documento/schema';
import { InviteRenderer } from '../../render/InviteRenderer';
import { useEditor, useEditorStore } from '../state/store';

export function Preview() {
  const store = useEditorStore();
  const doc = useEditor((s) => s.doc);
  const context = useEditor((s) => s.context);
  const [key, setKey] = useState(0); // recomeça a abertura e as animações

  return (
    <div className="ed ed-preview" style={{ display: 'flex', position: 'fixed' }}>
      <div className="ed-preview-bar">
        <span style={{ fontWeight: 600 }}>Pré-visualização</span>
        <div style={{ display: 'flex', gap: 4 }}>
          <button className="ed-icon-btn" style={{ color: '#fff' }} onClick={() => setKey((k) => k + 1)} title="Ver de novo (abertura e animações)" aria-label="Ver de novo"><LuRotateCcw size={18} /></button>
          <button className="ed-icon-btn" style={{ color: '#fff' }} onClick={() => store.getState().setPreviewOpen(false)} aria-label="Fechar"><LuX size={20} /></button>
        </div>
      </div>
      <div className="ed-preview-frame">
        <div className="ed-preview-device" style={{ width: BREAKPOINT_CANVAS.mobile, maxWidth: '100%', borderRadius: 18 }}>
          <div className="ed-preview-scroll">
            <InviteRenderer key={key} doc={doc} mode="preview" ctx={{ ...context, convidado: context.convidado ?? { nome: 'Ana e Carlos', validade: 2 } }} />
          </div>
        </div>
      </div>
    </div>
  );
}
