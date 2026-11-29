// Pré-visualização de um template do catálogo: o convite num telemóvel (iframe com a página
// do template) e, ao lado, as informações e ações (escolher, editar, ativar...).
import { useEffect, type ReactNode } from 'react';
import { LuX } from 'react-icons/lu';
import './catalog.css';

export function TemplatePreviewModal({ src, title, subtitle, onClose, children }: {
  /** Endereço da página do template (ex.: /modelos/12/ver). */
  src: string;
  title: string;
  subtitle?: ReactNode;
  onClose: () => void;
  /** Painel ao lado do telemóvel. */
  children?: ReactNode;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="ed ed-modal-back" style={{ display: 'grid', position: 'fixed' }} onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="cat-preview" role="dialog" aria-label={title}>
        <div className="cat-phone">
          <iframe title={`Pré-visualização de ${title}`} src={src} />
        </div>
        <aside className="cat-preview-aside">
          <div className="cat-preview-head">
            <div>
              <h3>{title}</h3>
              {subtitle && <div className="cat-preview-sub">{subtitle}</div>}
            </div>
            <button className="ed-icon-btn" onClick={onClose} aria-label="Fechar"><LuX size={18} /></button>
          </div>
          {children}
        </aside>
      </div>
    </div>
  );
}
