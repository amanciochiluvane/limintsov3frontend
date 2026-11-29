// Estado do editor (zustand) ligado ao Y.Doc.
//
// O Y.Doc é a fonte da verdade. O store guarda uma vista simples (InviteDoc) que é
// atualizada de forma incremental: só os nós alterados numa transação são relidos, os
// restantes mantêm a mesma referência e o React.memo do renderizador evita redesenhá-los.
import { createContext, useContext } from 'react';
import * as Y from 'yjs';
import { createStore, useStore, type StoreApi } from 'zustand';
import type { Breakpoint, InviteDoc, Node, ResponsiveStyle } from '../../documento/schema';
import type { InviteContext } from '../../documento/variables';
import { LOCAL } from './ops';
import { customFontsOf, docRoot, readDoc, savedStylesOf, writeDoc, yToNode } from './ydoc';

export type LeftTab = 'add' | 'layers' | 'theme';
export type AddTab = 'elements' | 'sections' | 'decorations' | 'uploads';
export type InspectorTab = 'content' | 'style' | 'advanced';
export type SaveStatus = 'saved' | 'saving' | 'dirty' | 'offline' | 'error' | 'conflict';

/** Outra pessoa a editar o mesmo documento (edição em tempo real). */
export interface Peer {
  clientId: number;
  name: string;
  color: string;
  /** Elementos que tem selecionados. */
  selection: string[];
}

/** Elemento a ser arrastado do painel "Adicionar" para a tela. */
export interface DragInsert {
  label: string;
  type: Node['type'];
  build: () => { rootId: string; nodes: Record<string, Node> };
  free?: boolean; // decorações: entram como elementos livres
}

export interface EditorState {
  ydoc: Y.Doc;
  undoManager: Y.UndoManager;
  doc: InviteDoc;
  context: InviteContext;
  /** Opções avançadas (CSS adicional, classes): só para a equipa. */
  advanced: boolean;

  selection: string[];
  hoverId: string | null;
  editingTextId: string | null;
  breakpoint: Breakpoint;
  zoom: number; // 1 = 100%
  fitZoom: boolean; // ajustar a tela à janela automaticamente
  leftTab: LeftTab | null;
  addTab: AddTab;
  rightOpen: boolean;
  previewOpen: boolean;
  saveStatus: SaveStatus;
  peers: Peer[];
  canUndo: boolean;
  canRedo: boolean;
  clipboard: { nodes: Record<string, Node>; roots: string[] } | null;
  /** Estilo copiado (Ctrl+Alt+C) para colar noutros elementos. */
  styleClipboard: { type: Node['type']; style: ResponsiveStyle } | null;
  /** Menu do botão direito aberto, na posição do ecrã. */
  contextMenu: { x: number; y: number } | null;
  /** Camada com o nome a ser mudado no painel de camadas. */
  renamingId: string | null;
  inspectorTab: InspectorTab;
  /** Secção a guardar para outros convites (o painel Secções › Guardadas pede o nome). */
  savingSectionId: string | null;
  /** Parte de um bloco (botão, título...) clicada na tela: o separador Estilo abre-a. */
  activePart: { id: string; part: string } | null;
  /** Como a confirmação aparece no editor (para editar os textos de cada resposta). */
  rsvpPreview: 'pending' | 'confirmed' | 'declined';
  dragInsert: DragInsert | null;
  /** Secção mais visível na tela (destino por omissão de novos elementos). */
  visibleSectionId: string | null;
  /** Registado pela tela: centra um nó no ecrã. */
  revealNode: (id: string) => void;
  /** Registado pela tela: começa a arrastar um elemento novo vindo do painel. */
  beginInsertDrag: (e: PointerEvent, insert: DragInsert) => void;

  select: (ids: string[], additive?: boolean) => void;
  setHover: (id: string | null) => void;
  setEditingText: (id: string | null) => void;
  setZoom: (zoom: number, fit?: boolean) => void;
  setLeftTab: (tab: LeftTab | null) => void;
  setAddTab: (tab: AddTab) => void;
  setRightOpen: (open: boolean) => void;
  setPreviewOpen: (open: boolean) => void;
  setSaveStatus: (s: SaveStatus) => void;
  setPeers: (peers: Peer[]) => void;
  setClipboard: (c: EditorState['clipboard']) => void;
  setStyleClipboard: (c: EditorState['styleClipboard']) => void;
  openContextMenu: (pos: { x: number; y: number } | null) => void;
  setRenaming: (id: string | null) => void;
  setInspectorTab: (tab: InspectorTab) => void;
  setSavingSection: (id: string | null) => void;
  setActivePart: (p: { id: string; part: string } | null) => void;
  setRsvpPreview: (v: EditorState['rsvpPreview']) => void;
  setContext: (ctx: InviteContext) => void;
  setDragInsert: (d: DragInsert | null) => void;
  setVisibleSection: (id: string | null) => void;
  undo: () => void;
  redo: () => void;
  /** Substitui o documento inteiro (restaurar versão, aplicar template). */
  replaceDocument: (doc: InviteDoc) => void;
  destroy: () => void;
}

export type EditorStore = StoreApi<EditorState>;

export function createEditorStore(initial: InviteDoc, context: InviteContext, ydoc = new Y.Doc(), opts: { advanced?: boolean } = {}): EditorStore {
  if (readDoc(ydoc) === null) writeDoc(ydoc, initial);

  const r = docRoot(ydoc);
  const undoManager = new Y.UndoManager([r.meta, r.root, r.nodes], {
    trackedOrigins: new Set([LOCAL]),
    captureTimeout: 400, // alterações seguidas (arrastar, escrever) contam como uma só
  });

  const store = createStore<EditorState>()((set, get) => ({
    ydoc,
    undoManager,
    doc: readDoc(ydoc)!,
    context,
    advanced: !!opts.advanced,
    selection: [],
    hoverId: null,
    editingTextId: null,
    breakpoint: 'mobile', // o convite é só para telemóvel
    zoom: 1,
    fitZoom: true,
    leftTab: 'add',
    addTab: 'elements',
    rightOpen: true,
    previewOpen: false,
    saveStatus: 'saved',
    peers: [],
    canUndo: false,
    canRedo: false,
    clipboard: null,
    styleClipboard: null,
    contextMenu: null,
    renamingId: null,
    inspectorTab: 'content',
    savingSectionId: null,
    activePart: null,
    rsvpPreview: 'pending',
    dragInsert: null,
    visibleSectionId: null,
    revealNode: () => {},
    beginInsertDrag: () => {},

    select: (ids, additive) => {
      const valid = ids.filter((id) => get().doc.nodes[id]);
      if (additive) {
        const cur = new Set(get().selection);
        valid.forEach((id) => (cur.has(id) ? cur.delete(id) : cur.add(id)));
        set({ selection: [...cur], editingTextId: null });
      } else set({ selection: valid, editingTextId: get().editingTextId && valid.includes(get().editingTextId!) ? get().editingTextId : null });
    },
    setHover: (hoverId) => set({ hoverId }),
    setEditingText: (editingTextId) => set({ editingTextId }),
    setZoom: (zoom, fit = false) => set({ zoom: Math.min(4, Math.max(0.1, zoom)), fitZoom: fit }),
    setLeftTab: (leftTab) => set({ leftTab }),
    setAddTab: (addTab) => set({ addTab, leftTab: 'add' }),
    setRightOpen: (rightOpen) => set({ rightOpen }),
    setPreviewOpen: (previewOpen) => set({ previewOpen, selection: previewOpen ? [] : get().selection }),
    setSaveStatus: (saveStatus) => set({ saveStatus }),
    setPeers: (peers) => set({ peers }),
    setClipboard: (clipboard) => set({ clipboard }),
    setStyleClipboard: (styleClipboard) => set({ styleClipboard }),
    openContextMenu: (contextMenu) => set({ contextMenu }),
    setRenaming: (renamingId) => set({ renamingId }),
    setInspectorTab: (inspectorTab) => set({ inspectorTab }),
    setActivePart: (activePart) => set({ activePart }),
    setRsvpPreview: (rsvpPreview) => set({ rsvpPreview }),
    setSavingSection: (savingSectionId) => set(savingSectionId ? { savingSectionId, addTab: 'sections', leftTab: 'add' } : { savingSectionId }),
    setContext: (ctx) => set({ context: ctx }),
    setDragInsert: (dragInsert) => set({ dragInsert }),
    setVisibleSection: (visibleSectionId) => set({ visibleSectionId }),
    undo: () => { undoManager.undo(); },
    redo: () => { undoManager.redo(); },
    replaceDocument: (doc) => {
      writeDoc(ydoc, doc, LOCAL);
      set({ selection: [], editingTextId: null });
    },
    destroy: () => {
      ydoc.off('afterTransaction', onTransaction);
      undoManager.destroy();
    },
  }));

  // vista incremental: relê só o que a transação alterou
  const onTransaction = (tr: Y.Transaction) => {
    if (tr.changed.size === 0 && tr.changedParentTypes.size === 0) return;
    const prev = store.getState().doc;
    const changedNodes = new Set<string>();
    let metaChanged = false;
    let rootChanged = false;
    let nodesKeysChanged = false;

    const nodesType = r.nodes as unknown;
    tr.changed.forEach((_keys, changedType) => {
      const type = changedType as unknown;
      if (type === r.meta) metaChanged = true;
      else if (type === r.root) rootChanged = true;
      else if (type === nodesType) nodesKeysChanged = true;
      // sobe até ao Y.Map do nó para saber qual nó mudou
      let t = changedType as Y.AbstractType<unknown> | null;
      while (t && t._item && (t._item.parent as unknown) !== nodesType) t = t._item.parent as Y.AbstractType<unknown>;
      if (t && t._item && (t._item.parent as unknown) === nodesType) changedNodes.add(t._item.parentSub as string);
    });

    let nodes = prev.nodes;
    if (nodesKeysChanged || changedNodes.size > 0) {
      nodes = { ...prev.nodes };
      if (nodesKeysChanged) {
        for (const id of Object.keys(nodes)) if (!r.nodes.has(id)) delete nodes[id];
        r.nodes.forEach((m, id) => { if (!nodes[id]) changedNodes.add(id); });
      }
      for (const id of changedNodes) {
        const m = r.nodes.get(id);
        if (m) nodes[id] = yToNode(m);
      }
    }

    const { customFonts: _previousFonts, styles: _previousStyles, ...prevRest } = prev;
    const doc: InviteDoc = {
      ...(metaChanged ? prevRest : prev),
      ...(metaChanged
        ? {
            meta: r.meta.get('meta') as InviteDoc['meta'],
            theme: r.meta.get('theme') as InviteDoc['theme'],
            page: r.meta.get('page') as InviteDoc['page'],
            ...customFontsOf(r.meta),
            ...savedStylesOf(r.meta),
          }
        : {}),
      root: rootChanged ? r.root.toArray() : prev.root,
      nodes,
    };

    const sel = store.getState().selection.filter((id) => nodes[id]);
    store.setState({
      doc,
      selection: sel.length === store.getState().selection.length ? store.getState().selection : sel,
      canUndo: undoManager.undoStack.length > 0,
      canRedo: undoManager.redoStack.length > 0,
      // só as alterações feitas aqui ficam por guardar (as que chegam de outros editores já estão guardadas)
      saveStatus: tr.local && tr.origin !== 'remote' && tr.origin !== 'system' ? 'dirty' : store.getState().saveStatus,
    });
  };
  ydoc.on('afterTransaction', onTransaction);

  // o undo/redo restaura também a seleção que existia nesse momento
  undoManager.on('stack-item-added', (e: { stackItem: { meta: Map<string, unknown> } }) => {
    e.stackItem.meta.set('selection', store.getState().selection);
  });
  undoManager.on('stack-item-popped', (e: { stackItem: { meta: Map<string, unknown> } }) => {
    const sel = e.stackItem.meta.get('selection') as string[] | undefined;
    if (sel) store.getState().select(sel);
    store.setState({ canUndo: undoManager.undoStack.length > 0, canRedo: undoManager.redoStack.length > 0 });
  });

  return store;
}

export const EditorContext = createContext<EditorStore | null>(null);

export function useEditor<T>(selector: (s: EditorState) => T): T {
  const store = useContext(EditorContext);
  if (!store) throw new Error('useEditor fora do EditorContext');
  return useStore(store, selector);
}

export function useEditorStore(): EditorStore {
  const store = useContext(EditorContext);
  if (!store) throw new Error('useEditorStore fora do EditorContext');
  return store;
}
