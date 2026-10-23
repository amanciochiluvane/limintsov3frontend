// Guardar automático do documento.
//
// Grava ~1 s depois da última alteração. Se outra pessoa/aba gravou entretanto (revisão
// diferente) não sobrescreve: passa a 'conflict' e o editor pergunta o que fazer.
// Sem rede, tenta de novo com intervalos crescentes.
import { useEffect, useRef } from 'react';
import axios from 'axios';
import type { InviteDoc } from '../../documento/schema';
import type { EditorStore } from './store';

export interface PersistenceAdapter {
  save: (doc: InviteDoc) => Promise<void>;
}

export class ConflictError extends Error {
  constructor(readonly latest: { documento: InviteDoc; revisao: number }) {
    super('conflito');
  }
}

const DEBOUNCE = 1200;

export function useAutosave(store: EditorStore, adapter: PersistenceAdapter | null) {
  const timer = useRef<number | undefined>(undefined);
  const saving = useRef(false);
  const retry = useRef(0);

  useEffect(() => {
    if (!adapter) return;

    const flush = async () => {
      if (saving.current) { schedule(400); return; }
      const st = store.getState();
      if (st.saveStatus !== 'dirty' && st.saveStatus !== 'offline' && st.saveStatus !== 'error') return;
      saving.current = true;
      const doc = st.doc;
      st.setSaveStatus('saving');
      try {
        await adapter.save(doc);
        retry.current = 0;
        // se houve alterações durante a gravação, fica 'dirty' para gravar de novo
        store.getState().setSaveStatus(store.getState().doc === doc ? 'saved' : 'dirty');
        if (store.getState().saveStatus === 'dirty') schedule(DEBOUNCE);
      } catch (e) {
        if (e instanceof ConflictError) {
          store.getState().setSaveStatus('conflict');
        } else {
          const offline = axios.isAxiosError(e) && !e.response;
          store.getState().setSaveStatus(offline ? 'offline' : 'error');
          retry.current = Math.min(retry.current + 1, 6);
          schedule(1000 * 2 ** retry.current);
        }
      } finally {
        saving.current = false;
      }
    };

    const schedule = (ms: number) => {
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(flush, ms);
    };

    const unsub = store.subscribe((s, prev) => {
      if (s.doc !== prev.doc && s.saveStatus === 'dirty') schedule(DEBOUNCE);
    });

    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      const status = store.getState().saveStatus;
      if (status === 'dirty' || status === 'saving' || status === 'offline' || status === 'error') {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    const onOnline = () => { if (store.getState().saveStatus === 'offline') schedule(0); };
    window.addEventListener('beforeunload', onBeforeUnload);
    window.addEventListener('online', onOnline);

    return () => {
      unsub();
      window.clearTimeout(timer.current);
      window.removeEventListener('beforeunload', onBeforeUnload);
      window.removeEventListener('online', onOnline);
    };
  }, [store, adapter]);

  /** Grava já (antes de publicar, ao sair). */
  return async () => {
    window.clearTimeout(timer.current);
    if (!adapter) return;
    const st = store.getState();
    if (st.saveStatus === 'saved') return;
    st.setSaveStatus('saving');
    await adapter.save(st.doc);
    store.getState().setSaveStatus('saved');
  };
}
