// Disposição automática: escolhas (pessoas, tipo de mesa, lugares, honra, pista, DJ, xadrez) com
// a contagem de mesas antes de aplicar. Aplicar é um passo só no desfazer.
import { useMemo, useState } from 'react';
import { LuX } from 'react-icons/lu';
import { eMesa, TIPOS } from './catalogo';
import { disporSala, type OpcoesDisposicao } from './disposicao';
import { useMapa } from './estado';
import type { Convidado } from './modelo';
import { confirmou, lugaresDe, metros, recusou } from './modelo';

export function DialogoDisposicao({ convidados, onFechar, onAplicar }: { convidados: Convidado[]; onFechar: () => void; onAplicar: () => void }) {
  const planta = useMapa((s) => s.planta);
  const todas = convidados.filter((c) => !recusou(c)).reduce((t, c) => t + lugaresDe(c), 0);
  const confirmadas = convidados.filter(confirmou).reduce((t, c) => t + lugaresDe(c), 0);
  const [contar, setContar] = useState<'todos' | 'confirmados' | 'numero'>('todos');
  const [numero, setNumero] = useState(Math.max(todas, 100));
  const pessoas = contar === 'todos' ? todas : contar === 'confirmados' ? confirmadas : numero;
  const [o, setO] = useState<Omit<OpcoesDisposicao, 'pessoas'>>({
    tipoMesa: 'MESA_CIRCULAR', lugaresPorMesa: 10, honra: true, lugaresHonra: 8, pista: true, dj: true, xadrez: true,
  });
  const set = (p: Partial<typeof o>) => setO((x) => ({ ...x, ...p }));
  const r = useMemo(() => disporSala(planta.sala, planta.elementos, { ...o, pessoas: Math.max(1, pessoas) }), [planta, o, pessoas]);
  const existentes = planta.elementos.filter((e) => eMesa(e) && e.type !== 'MESA_PRINCIPAL').length;

  const aplicar = () => {
    useMapa.getState().mudar((p) => ({ ...p, elementos: r.elementos }));
    useMapa.getState().selecionar([]);
    onAplicar();
  };

  return (
    <div className="mm-fundo" onClick={onFechar}>
      <div className="mm-dialogo" role="dialog" aria-modal="true" aria-label="Disposição automática" onClick={(e) => e.stopPropagation()}>
        <div className="mm-dialogo-topo">
          <h2>Disposição automática</h2>
          <button className="mm-btn icone" onClick={onFechar} aria-label="Fechar"><LuX size={18} /></button>
        </div>
        <div className="mm-dialogo-corpo">
          <div className="mm-campo">
            <label>Contar</label>
            <div className="mm-seg">
              <button className={contar === 'todos' ? 'on' : ''} onClick={() => setContar('todos')}>Convidados ({todas})</button>
              <button className={contar === 'confirmados' ? 'on' : ''} onClick={() => setContar('confirmados')}>Só confirmados ({confirmadas})</button>
              <button className={contar === 'numero' ? 'on' : ''} onClick={() => setContar('numero')}>Outro número</button>
            </div>
            {contar === 'numero' && <input type="number" inputMode="numeric" min={1} max={3000} value={numero} onChange={(e) => setNumero(Math.max(1, Number(e.target.value) || 1))} aria-label="Número de pessoas" />}
          </div>
          <div className="mm-campo">
            <label htmlFor="mm-d-tipo">Mesas</label>
            <div className="mm-dois">
              <select id="mm-d-tipo" value={o.tipoMesa} onChange={(e) => set({ tipoMesa: e.target.value as OpcoesDisposicao['tipoMesa'], lugaresPorMesa: e.target.value === 'MESA_CIRCULAR' ? 10 : 8 })}>
                {TIPOS.filter((t) => ['MESA_CIRCULAR', 'MESA_QUADRADA', 'MESA_RETANGULAR'].includes(t.tipo)).map((t) => <option key={t.tipo} value={t.tipo}>{t.nome}</option>)}
              </select>
              <label className="mm-inline">de <input type="number" inputMode="numeric" min={2} max={20} value={o.lugaresPorMesa} onChange={(e) => set({ lugaresPorMesa: Math.max(2, Math.min(20, Number(e.target.value) || 2)) })} /> lugares</label>
            </div>
          </div>
          <label className="mm-check"><input type="checkbox" checked={o.honra} onChange={(e) => set({ honra: e.target.checked })} /> Mesa de honra com
            <input className="mm-num" type="number" inputMode="numeric" min={2} max={30} value={o.lugaresHonra} disabled={!o.honra} onChange={(e) => set({ lugaresHonra: Math.max(2, Math.min(30, Number(e.target.value) || 2)) })} /> lugares</label>
          <label className="mm-check"><input type="checkbox" checked={o.pista} onChange={(e) => set({ pista: e.target.checked })} /> Pista de dança ao centro</label>
          <label className="mm-check"><input type="checkbox" checked={o.dj} disabled={!o.pista} onChange={(e) => set({ dj: e.target.checked })} /> DJ junto à pista</label>
          <label className="mm-check"><input type="checkbox" checked={o.xadrez} onChange={(e) => set({ xadrez: e.target.checked })} /> Mesas em xadrez (mais gente vê a pista)</label>

          <div className={`mm-previsao${r.semEspaco ? ' aviso' : ''}`}>
            <b>{r.mesas} mesas</b> para {pessoas} pessoas
            {r.semEspaco
              ? <> — só cabem {r.mesas - r.semEspaco} no salão ({metros(planta.sala.largura)} × {metros(planta.sala.comprimento)}). As outras ficam fora, à direita: aumente o salão, use mesas maiores ou tire a pista.</>
              : <> — cabem no salão.</>}
          </div>
          {existentes > 0 && <p className="mm-dica">As {existentes} mesas que já existem são reaproveitadas (por número) e os convidados continuam sentados nelas. Bar, buffet, entrada e outros espaços ficam onde estão.</p>}
        </div>
        <div className="mm-dialogo-fundo">
          <button className="mm-btn" onClick={onFechar}>Cancelar</button>
          <button className="mm-btn escuro" onClick={aplicar}>Aplicar</button>
        </div>
      </div>
    </div>
  );
}
