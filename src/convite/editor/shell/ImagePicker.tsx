// Escolha de imagens: carregar do aparelho, fotos do evento ou endereço.
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { LuUpload, LuX } from 'react-icons/lu';
import { apiError, conviteApi } from '../../api';
import { useEditor } from '../state/store';

type Pick = (onPicked: (url: string) => void) => void;
const PickerContext = createContext<Pick>(() => {});
export const usePickImage = () => useContext(PickerContext);

export function ImagePickerProvider({ children }: { children: ReactNode }) {
  const [cb, setCb] = useState<((url: string) => void) | null>(null);
  const pick = useCallback<Pick>((onPicked) => setCb(() => onPicked), []);
  return (
    <PickerContext.Provider value={pick}>
      {children}
      {cb && <ImagePickerModal onClose={() => setCb(null)} onPick={(url) => { cb(url); setCb(null); }} />}
    </PickerContext.Provider>
  );
}

function ImagePickerModal({ onClose, onPick }: { onClose: () => void; onPick: (url: string) => void }) {
  const galeria = useEditor((s) => s.context.evento?.galeria) ?? NO_PHOTOS;
  const [tab, setTab] = useState<'upload' | 'evento' | 'url'>(galeria.length ? 'evento' : 'upload');
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [url, setUrl] = useState('');
  const input = useRef<HTMLInputElement>(null);

  const upload = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) return setError('Escolha um ficheiro de imagem.');
    if (file.size > 15 * 1024 * 1024) return setError('A imagem tem mais de 15 MB.');
    setError(null);
    setProgress(0);
    try {
      onPick(await conviteApi.upload(file, setProgress));
    } catch (e) {
      setError(apiError(e));
    } finally {
      setProgress(null);
    }
  };

  return createPortal(
    <div className="ed ed-modal-back" style={{ display: 'grid', position: 'fixed' }} onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="ed-modal" style={{ width: 'min(640px, 100%)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <h3>Escolher imagem</h3>
          <button className="ed-icon-btn" onClick={onClose} aria-label="Fechar"><LuX size={18} /></button>
        </div>
        <div className="ed-tabs" style={{ padding: 0 }}>
          <button className={tab === 'upload' ? 'on' : ''} onClick={() => setTab('upload')}>Carregar</button>
          <button className={tab === 'evento' ? 'on' : ''} onClick={() => setTab('evento')}>Fotos do evento ({galeria.length})</button>
          <button className={tab === 'url' ? 'on' : ''} onClick={() => setTab('url')}>Endereço</button>
        </div>

        {tab === 'upload' && (
          <div
            className="ed-upload"
            onClick={() => input.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => { e.preventDefault(); upload(e.dataTransfer.files[0]); }}
            style={{ padding: 40 }}
          >
            <LuUpload size={24} />
            <div style={{ marginTop: 8, fontWeight: 600 }}>{progress !== null ? `A carregar… ${progress}%` : 'Clique ou arraste uma imagem para aqui'}</div>
            <div className="ed-hint">JPG, PNG, WebP ou SVG até 15 MB</div>
            <input ref={input} type="file" accept="image/*" hidden onChange={(e) => upload(e.target.files?.[0])} />
          </div>
        )}

        {tab === 'evento' && (
          galeria.length === 0
            ? <div className="ed-empty">Este evento ainda não tem fotos na galeria.</div>
            : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: 8, maxHeight: 420, overflow: 'auto' }}>
                {galeria.map((src) => (
                  <button key={src} onClick={() => onPick(src)} style={{ padding: 0, border: '1px solid var(--ed-border)', borderRadius: 8, overflow: 'hidden', cursor: 'pointer', aspectRatio: '1', background: `#eee url("${src}") center / cover` }} aria-label="Usar esta foto" />
                ))}
              </div>
            )
        )}

        {tab === 'url' && (
          <div style={{ display: 'flex', gap: 8 }}>
            <input className="ed-input" style={{ height: 36 }} placeholder="https://…" value={url} onChange={(e) => setUrl(e.target.value)} />
            <button className="ed-btn primary" disabled={!/^https?:\/\/\S+$/i.test(url)} onClick={() => onPick(url)}>Usar</button>
          </div>
        )}

        {error && <div style={{ color: 'var(--ed-danger)', marginTop: 12 }}>{error}</div>}
      </div>
    </div>,
    document.body
  );
}

const NO_PHOTOS: string[] = [];
