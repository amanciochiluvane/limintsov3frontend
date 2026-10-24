// Barra superior: voltar, título, aparelho, desfazer/refazer, zoom, estado da gravação,
// pré-visualizar e publicar.
import { useState, type ReactNode } from 'react';
import {
  LuChevronLeft, LuCloud, LuCloudOff, LuEye, LuHistory, LuMinus, LuMonitor, LuPlus, LuRedo2, LuSmartphone, LuTablet, LuUndo2,
} from 'react-icons/lu';
import type { Breakpoint } from '../../documento/schema';
import { setMeta } from '../state/ops';
import { useEditor, useEditorStore, type SaveStatus } from '../state/store';

const STATUS: Record<SaveStatus, string> = {
  saved: 'Guardado', saving: 'A guardar…', dirty: 'Por guardar', offline: 'Sem ligação — tentará de novo', error: 'Erro ao guardar', conflict: 'Alterado noutro lado',
};

export interface TopbarProps {
  onBack: () => void;
  primaryAction: { label: string; icon?: ReactNode; onClick: () => void; busy?: boolean };
  onVersions?: () => void;
  extra?: ReactNode;
}

/** Quem mais está a editar agora (edição em tempo real). */
function Peers() {
  const peers = useEditor((s) => s.peers);
  if (peers.length === 0) return null;
  const shown = peers.slice(0, 4);
  return (
    <div className="ed-peers" aria-label={`A editar agora: ${peers.map((p) => p.name).join(', ')}`}>
      {shown.map((p) => (
        <span key={p.clientId} className="ed-peer" style={{ background: p.color }} title={`${p.name} está a editar`}>
          {p.name.trim().charAt(0).toUpperCase() || '?'}
        </span>
      ))}
      {peers.length > shown.length && <span className="ed-peer more" title={peers.slice(4).map((p) => p.name).join(', ')}>+{peers.length - shown.length}</span>}
    </div>
  );
}

export function Topbar({ onBack, primaryAction, onVersions, extra }: TopbarProps) {
  const store = useEditorStore();
  const title = useEditor((s) => s.doc.meta.title);
  const bp = useEditor((s) => s.breakpoint);
  const zoom = useEditor((s) => s.zoom);
  const canUndo = useEditor((s) => s.canUndo);
  const canRedo = useEditor((s) => s.canRedo);
  const status = useEditor((s) => s.saveStatus);
  const [draft, setDraft] = useState<string | null>(null);
  const st = () => store.getState();

  const devices: { bp: Breakpoint; icon: ReactNode; label: string }[] = [
    { bp: 'desktop', icon: <LuMonitor size={16} />, label: 'Computador' },
    { bp: 'tablet', icon: <LuTablet size={16} />, label: 'Tablet' },
    { bp: 'mobile', icon: <LuSmartphone size={16} />, label: 'Telemóvel' },
  ];

  return (
    <header className="ed-top">
      <div className="ed-top-left">
        <button className="ed-icon-btn" onClick={onBack} title="Voltar"><LuChevronLeft size={20} /></button>
        <img className="ed-logo ed-hide-narrow" src="/logo.png" alt="Limintso" />
        <span className="ed-sep ed-hide-narrow" />
        <input
          className="ed-title"
          value={draft ?? title}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={() => {
            if (draft !== null && draft.trim() && draft !== title) setMeta(st().ydoc, { ...st().doc.meta, title: draft.trim() });
            setDraft(null);
          }}
          onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
          aria-label="Nome do convite"
        />
        <span className={`ed-status ${status}`} title={STATUS[status]} role="status">
          {status === 'offline' ? <LuCloudOff size={14} /> : status === 'saved' ? <LuCloud size={14} /> : <span className="dot" />}
          {/* em ecrãs estreitos fica só o ícone */}
          <span className="ed-hide-narrow">{STATUS[status]}</span>
        </span>
        <Peers />
      </div>

      <div className="ed-top-center">
        <div className="ed-seg" role="radiogroup" aria-label="Aparelho">
          {devices.map((d) => (
            <button key={d.bp} className={bp === d.bp ? 'on' : ''} onClick={() => st().setBreakpoint(d.bp)} title={d.label} role="radio" aria-checked={bp === d.bp}>
              {d.icon}<span className="ed-hide-narrow">{d.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="ed-top-right">
        <button className="ed-icon-btn ed-hide-xs" disabled={!canUndo} onClick={() => st().undo()} title="Desfazer (Ctrl+Z)"><LuUndo2 size={17} /></button>
        <button className="ed-icon-btn ed-hide-xs" disabled={!canRedo} onClick={() => st().redo()} title="Refazer (Ctrl+Shift+Z)"><LuRedo2 size={17} /></button>
        <div className="ed-hide-narrow" style={{ display: 'flex', alignItems: 'center' }}>
          <button className="ed-icon-btn sm" onClick={() => st().setZoom(zoom / 1.2)} title="Diminuir"><LuMinus size={14} /></button>
          <button className="ed-btn ghost sm ed-zoom" onClick={() => st().setZoom(1, true)} title="Ajustar ao ecrã">{Math.round(zoom * 100)}%</button>
          <button className="ed-icon-btn sm" onClick={() => st().setZoom(zoom * 1.2)} title="Aumentar"><LuPlus size={14} /></button>
        </div>
        <span className="ed-sep ed-hide-narrow" />
        {onVersions && <button className="ed-icon-btn ed-hide-xs" onClick={onVersions} title="Histórico de versões"><LuHistory size={17} /></button>}
        <button className="ed-btn ed-hide-xs" onClick={() => st().setPreviewOpen(true)}><LuEye size={16} /> <span className="ed-hide-narrow">Pré-visualizar</span></button>
        {extra}
        <button className="ed-btn accent" onClick={primaryAction.onClick} disabled={primaryAction.busy}>
          {primaryAction.icon}{primaryAction.busy ? 'Aguarde…' : primaryAction.label}
        </button>
      </div>

      {/* telemóvel: sem teclado nem espaço na barra, desfazer/refazer/histórico flutuam sobre a tela */}
      <div className="ed-float-history" role="toolbar" aria-label="Desfazer e refazer">
        <button className="ed-icon-btn" disabled={!canUndo} onClick={() => st().undo()} aria-label="Desfazer"><LuUndo2 size={18} /></button>
        <button className="ed-icon-btn" disabled={!canRedo} onClick={() => st().redo()} aria-label="Refazer"><LuRedo2 size={18} /></button>
        {onVersions && <button className="ed-icon-btn" onClick={onVersions} aria-label="Histórico de versões"><LuHistory size={17} /></button>}
      </div>
    </header>
  );
}
