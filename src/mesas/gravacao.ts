// Gravação automática da planta: ~1 s depois da última alteração grava a planta inteira.
// Sem rede ou com erro tenta de novo com intervalos crescentes; avisa antes de fechar a página.
import { useCallback, useEffect, useRef } from 'react';
import { mesasApi } from './api';
import { useMapa } from './estado';

const ESPERA = 900;

/** Devolve `gravarJa` (antes de sentar convidados numa mesa nova, antes do PDF). */
export function useGravacao(eventoId: number | null, aoGravar: (resposta: Awaited<ReturnType<typeof mesasApi.guardar>>) => void) {
  const temporizador = useRef<number | undefined>(undefined);
  const emCurso = useRef<Promise<void> | null>(null);
  const tentativas = useRef(0);
  const aoGravarRef = useRef(aoGravar);
  aoGravarRef.current = aoGravar;

  const gravar = useCallback(async (): Promise<void> => {
    if (!eventoId) return;
    if (emCurso.current) { await emCurso.current; if (useMapa.getState().gravacao === 'gravado') return; }
    const st = useMapa.getState();
    if (st.gravacao === 'gravado') return;
    const planta = st.planta;
    st.setGravacao('a-gravar');
    const tarefa = (async () => {
      try {
        const r = await mesasApi.guardar(eventoId, planta);
        tentativas.current = 0;
        aoGravarRef.current(r);
        // alterações feitas durante a gravação ficam por gravar
        useMapa.getState().setGravacao(useMapa.getState().planta === planta ? 'gravado' : 'por-gravar');
      } catch (e) {
        useMapa.getState().setGravacao('erro');
        tentativas.current = Math.min(tentativas.current + 1, 6);
        window.clearTimeout(temporizador.current);
        temporizador.current = window.setTimeout(() => { void gravar(); }, 1000 * 2 ** tentativas.current);
        throw e;
      }
    })();
    emCurso.current = tarefa.catch(() => {});
    try { await tarefa; } finally { emCurso.current = null; }
    if (useMapa.getState().gravacao === 'por-gravar') agendar();
  }, [eventoId]); // eslint-disable-line react-hooks/exhaustive-deps

  const agendar = useCallback(() => {
    window.clearTimeout(temporizador.current);
    temporizador.current = window.setTimeout(() => { void gravar().catch(() => {}); }, ESPERA);
  }, [gravar]);

  useEffect(() => {
    const fora = useMapa.subscribe((s, antes) => {
      if (s.planta !== antes.planta && s.gravacao === 'por-gravar') agendar();
    });
    const sair = (e: BeforeUnloadEvent) => {
      if (useMapa.getState().gravacao !== 'gravado') { e.preventDefault(); e.returnValue = ''; }
    };
    const online = () => { if (useMapa.getState().gravacao === 'erro') void gravar().catch(() => {}); };
    window.addEventListener('beforeunload', sair);
    window.addEventListener('online', online);
    return () => { fora(); window.clearTimeout(temporizador.current); window.removeEventListener('beforeunload', sair); window.removeEventListener('online', online); };
  }, [agendar, gravar]);

  return useCallback(async () => {
    window.clearTimeout(temporizador.current);
    await gravar();
  }, [gravar]);
}
