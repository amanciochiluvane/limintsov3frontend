// Peças de interface do painel admin.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { LuChevronLeft, LuChevronRight, LuInbox, LuRotateCw, LuSearch, LuTriangleAlert } from 'react-icons/lu';

export function Cabecalho({ titulo, texto, children }: { titulo: ReactNode; texto?: ReactNode; children?: ReactNode }) {
  return (
    <header className="adm-cab">
      <div><h1>{titulo}</h1>{texto && <p>{texto}</p>}</div>
      {children && <div className="adm-cab-acoes">{children}</div>}
    </header>
  );
}

export function Procura({ valor, onChange, placeholder }: { valor: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <label className="adm-procura">
      <LuSearch size={16} aria-hidden />
      <input type="search" value={valor} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} />
    </label>
  );
}

export function Segmentos<T extends string>({ valor, opcoes, onChange, rotulo }: { valor: T; opcoes: [T, string][]; onChange: (v: T) => void; rotulo: string }) {
  return (
    <div className="adm-seg" role="group" aria-label={rotulo}>
      {opcoes.map(([v, t]) => <button type="button" key={v} aria-pressed={valor === v} onClick={() => onChange(v)}>{t}</button>)}
    </div>
  );
}

export function Interruptor({ ligado, onChange, rotulo }: { ligado: boolean; onChange: (v: boolean) => void; rotulo: string }) {
  return <button type="button" className="adm-switch" role="switch" aria-checked={ligado} aria-label={rotulo} title={rotulo} onClick={(e) => { e.stopPropagation(); onChange(!ligado); }} />;
}

export function Vazio({ titulo, texto, children }: { titulo: string; texto?: string; children?: ReactNode }) {
  return <div className="adm-vazio"><span><LuInbox size={22} /></span><strong>{titulo}</strong>{texto && <p>{texto}</p>}{children}</div>;
}

export function Falha({ onRepetir }: { onRepetir: () => void }) {
  return (
    <div className="adm-vazio" role="alert">
      <span><LuTriangleAlert size={22} /></span><strong>Não foi possível carregar</strong><p>Verifique a ligação e tente novamente.</p>
      <button className="adm-btn" onClick={onRepetir}><LuRotateCw size={15} /> Tentar novamente</button>
    </div>
  );
}

export const Esqueleto = ({ linhas = 5 }: { linhas?: number }) => (
  <div className="adm-esq" aria-busy="true" aria-label="A carregar">{Array.from({ length: linhas }, (_, i) => <span key={i} />)}</div>
);

export function Paginas({ pagina, total, porPagina, onChange }: { pagina: number; total: number; porPagina: number; onChange: (p: number) => void }) {
  const ultimas = Math.max(0, Math.ceil(total / porPagina) - 1);
  if (ultimas === 0) return null;
  return (
    <nav className="adm-paginas" aria-label="Páginas">
      <span>{pagina * porPagina + 1}–{Math.min(total, (pagina + 1) * porPagina)} de {total}</span>
      <button className="adm-icone" disabled={pagina === 0} onClick={() => onChange(pagina - 1)} aria-label="Página anterior"><LuChevronLeft size={17} /></button>
      <button className="adm-icone" disabled={pagina >= ultimas} onClick={() => onChange(pagina + 1)} aria-label="Página seguinte"><LuChevronRight size={17} /></button>
    </nav>
  );
}

/** Diálogo nativo: prende o foco, fecha com Esc e devolve o foco a quem o abriu. */
export function Dialogo({ onClose, className = '', rotulo, children }: { onClose: () => void; className?: string; rotulo: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    if (!d.open) d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={ref} className={`adm-dialogo ${className}`} aria-label={rotulo}
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onPointerDown={(e) => { if (e.target === ref.current) onClose(); }}
    >
      <div className="adm-dialogo-dentro">{children}</div>
    </dialog>
  );
}

export interface PedidoConfirmacao {
  titulo: string;
  texto: ReactNode;
  acao: string;
  perigo?: boolean;
  /** Para ações sem volta: só avança depois de escrever isto. */
  escrever?: string;
  /** Devolve false para deixar o diálogo aberto. */
  confirmar: () => Promise<unknown>;
}

export function Confirmar({ pedido, onClose }: { pedido: PedidoConfirmacao; onClose: () => void }) {
  const [texto, setTexto] = useState('');
  const [aCorrer, setACorrer] = useState(false);
  const pronto = !pedido.escrever || texto.trim() === pedido.escrever;
  const fechar = () => { if (!aCorrer) onClose(); };
  const enviar = async () => {
    setACorrer(true);
    try { await pedido.confirmar(); onClose(); } catch { setACorrer(false); /* o aviso já apareceu */ }
  };
  return (
    <Dialogo onClose={fechar} rotulo={pedido.titulo}>
      <form onSubmit={(e) => { e.preventDefault(); if (pronto && !aCorrer) enviar(); }}>
        <h2>{pedido.titulo}</h2>
        <p>{pedido.texto}</p>
        {pedido.escrever && (
          <label className="adm-campo">Para confirmar, escreva <strong>{pedido.escrever}</strong>
            <input className="adm-input" autoFocus autoComplete="off" value={texto} onChange={(e) => setTexto(e.target.value)} />
          </label>
        )}
        <div className="adm-dialogo-acoes">
          <button type="button" className="adm-btn" onClick={fechar} disabled={aCorrer}>Cancelar</button>
          <button className={`adm-btn ${pedido.perigo ? 'perigo' : 'primario'}`} disabled={!pronto || aCorrer}>{aCorrer ? 'Um momento…' : pedido.acao}</button>
        </div>
      </form>
    </Dialogo>
  );
}
