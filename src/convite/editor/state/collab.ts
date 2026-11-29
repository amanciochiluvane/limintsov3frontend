// Edição em tempo real: liga o Y.Doc do editor ao servidor de colaboração (Hocuspocus).
// O servidor grava o documento; aqui só se mantém o estado da ligação, quem mais está a
// editar e o que cada um tem selecionado.
import { useEffect, useState } from 'react';
import { HocuspocusProvider } from '@hocuspocus/provider';
import * as Y from 'yjs';
import type { EditorStore, Peer } from './store';

export interface CollabUser { name: string; color: string }

export type CollabConnection =
  | { kind: 'connecting' }
  | { kind: 'ready'; ydoc: Y.Doc; provider: HocuspocusProvider }
  /** Sem ligação em tempo real: o editor grava pela API, como antes. */
  | { kind: 'fallback' }
  /** O documento foi substituído entretanto (outra geração): é preciso recarregar. */
  | { kind: 'stale' };

const PALETTE = ['#E9BE5D', '#4F8A8B', '#C0607A', '#5B7FD6', '#7DA453', '#B5774A', '#8E6CC9', '#D9534F'];

/** Cor estável para cada pessoa (a mesma em todas as sessões). */
export function colorFor(name: string): string {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return PALETTE[h % PALETTE.length];
}

const wsUrl = () => `${String(import.meta.env.VITE_APP_BACKEND_URL).replace(/^http/, 'ws').replace(/\/+$/, '')}/colaboracao`;

/** Liga ao documento colaborativo e espera pela primeira sincronização (ou desiste). */
export function useCollabConnection(name: string | undefined, me: CollabUser, timeoutMs = 7000): CollabConnection {
  const [state, setState] = useState<CollabConnection>(name ? { kind: 'connecting' } : { kind: 'fallback' });

  useEffect(() => {
    if (!name) { setState({ kind: 'fallback' }); return; }
    let settled = false;
    const ydoc = new Y.Doc();
    const settle = (s: CollabConnection) => { if (!settled) { settled = true; setState(s); } };
    const provider = new HocuspocusProvider({
      url: wsUrl(),
      name,
      document: ydoc,
      onSynced: () => settle({ kind: 'ready', ydoc, provider }),
      onAuthenticationFailed: () => {
        // antes de abrir: não há colaboração para este documento; depois: foi substituído
        if (!settled) settle({ kind: 'fallback' });
        else setState({ kind: 'stale' });
      },
    });
    provider.setAwarenessField('user', me);
    const timer = window.setTimeout(() => settle({ kind: 'fallback' }), timeoutMs);
    return () => {
      window.clearTimeout(timer);
      provider.destroy();
      ydoc.destroy();
    };
    // a pessoa (me) não muda durante a sessão
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name]);

  useEffect(() => {
    if (state.kind !== 'ready') return;
    const onFailed = () => setState({ kind: 'stale' });
    // o servidor avisa quando o documento foi substituído fora da edição em tempo real
    const onStateless = ({ payload }: { payload: string }) => {
      try { if (JSON.parse(payload).tipo === 'desatualizado') setState({ kind: 'stale' }); } catch { /* outra mensagem */ }
    };
    state.provider.on('authenticationFailed', onFailed);
    state.provider.on('stateless', onStateless);
    return () => {
      state.provider.off('authenticationFailed', onFailed);
      state.provider.off('stateless', onStateless);
    };
  }, [state]);

  return state;
}

/** Estado da gravação, outras pessoas e seleção partilhada, enquanto o editor está ligado. */
export function useCollaboration(store: EditorStore | null, provider: HocuspocusProvider | null) {
  useEffect(() => {
    if (!store || !provider) return;
    const st = () => store.getState();

    // gravação: alterações por enviar → "a guardar"; tudo enviado → "guardado"; sem ligação → "offline"
    let connected = true; // o editor só abre depois da primeira sincronização
    const onUnsynced = ({ number }: { number: number }) => {
      if (connected) st().setSaveStatus(number > 0 ? 'saving' : 'saved');
    };
    const onStatus = ({ status }: { status: string }) => {
      connected = status === 'connected';
      if (status === 'disconnected') st().setSaveStatus('offline');
      else if (connected) st().setSaveStatus(provider.unsyncedChanges > 0 ? 'saving' : 'saved');
    };
    provider.on('unsyncedChanges', onUnsynced);
    provider.on('status', onStatus);

    // quem mais está a editar
    const awareness = provider.awareness!;
    const readPeers = () => {
      const peers: Peer[] = [];
      awareness.getStates().forEach((s, clientId) => {
        if (clientId === awareness.clientID || !s.user) return;
        peers.push({ clientId, name: s.user.name, color: s.user.color, selection: Array.isArray(s.selection) ? s.selection : [] });
      });
      st().setPeers(peers);
    };
    awareness.on('change', readPeers);
    readPeers();

    // a minha seleção, para os outros verem
    provider.setAwarenessField('selection', st().selection);
    const unsub = store.subscribe((s, prev) => {
      if (s.selection !== prev.selection) provider.setAwarenessField('selection', s.selection);
    });

    return () => {
      provider.off('unsyncedChanges', onUnsynced);
      provider.off('status', onStatus);
      awareness.off('change', readPeers);
      unsub();
      st().setPeers([]);
    };
  }, [store, provider]);
}

/** Espera que todas as alterações cheguem ao servidor (antes de publicar). */
export function waitForSync(provider: HocuspocusProvider, timeoutMs = 8000): Promise<void> {
  if (provider.unsyncedChanges === 0) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => { provider.off('unsyncedChanges', on); reject(new Error('Sem ligação ao servidor')); }, timeoutMs);
    const on = ({ number }: { number: number }) => {
      if (number > 0) return;
      window.clearTimeout(timer);
      provider.off('unsyncedChanges', on);
      resolve();
    };
    provider.on('unsyncedChanges', on);
  });
}
