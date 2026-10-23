// Estrutura do editor: barra superior, separadores, painel da esquerda, tela, inspetor e,
// em ecrãs estreitos, a barra inferior com gavetas.
import { useEffect, useState, type ReactNode } from 'react';
import { LuLayers, LuPalette, LuPlus, LuSlidersHorizontal, LuEye } from 'react-icons/lu';
import { Canvas } from './canvas/Canvas';
import { Inspector } from './inspector/Inspector';
import { AddPanel } from './panels/AddPanel';
import { LayersPanel } from './panels/LayersPanel';
import { ThemePanel } from './panels/ThemePanel';
import { ImagePickerProvider } from './shell/ImagePicker';
import { Preview } from './shell/Preview';
import { Topbar, type TopbarProps } from './shell/Topbar';
import { useShortcuts } from './shell/useShortcuts';
import { EditorContext, useEditor, type EditorStore, type LeftTab } from './state/store';
import './editor.css';

function useNarrow() {
  const query = '(max-width: 900px)';
  const [narrow, setNarrow] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setNarrow(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return narrow;
}

export function EditorShell({ store, topbar, children }: { store: EditorStore; topbar: TopbarProps; children?: ReactNode }) {
  return (
    <EditorContext.Provider value={store}>
      <ImagePickerProvider>
        <ShellInner topbar={topbar} store={store} />
        {children}
      </ImagePickerProvider>
    </EditorContext.Provider>
  );
}

function ShellInner({ topbar, store }: { topbar: TopbarProps; store: EditorStore }) {
  useShortcuts(store);
  const narrow = useNarrow();
  const leftTab = useEditor((s) => s.leftTab);
  const rightOpen = useEditor((s) => s.rightOpen);
  const previewOpen = useEditor((s) => s.previewOpen);
  const hasSelection = useEditor((s) => s.selection.length > 0);
  const setLeftTab = useEditor((s) => s.setLeftTab);
  const setRightOpen = useEditor((s) => s.setRightOpen);

  // começa na vista do aparelho em que se está a editar
  useEffect(() => {
    const w = window.innerWidth;
    if (w <= 600) store.getState().setBreakpoint('mobile');
    else if (w <= 1024) store.getState().setBreakpoint('tablet');
  }, [store]);

  // em ecrãs estreitos começa com a tela livre: os painéis abrem como gavetas
  useEffect(() => {
    if (narrow) { setLeftTab(null); setRightOpen(false); }
    else { setRightOpen(true); if (!store.getState().leftTab) setLeftTab('add'); }
  }, [narrow, setLeftTab, setRightOpen, store]);

  // no telemóvel, inserir um elemento fecha a gaveta para se ver o resultado
  useEffect(() => {
    if (!narrow) return;
    return store.subscribe((s, prev) => {
      if (s.doc.root !== prev.doc.root || Object.keys(s.doc.nodes).length > Object.keys(prev.doc.nodes).length) {
        if (s.leftTab === 'add') s.setLeftTab(null);
      }
    });
  }, [narrow, store]);

  const toggleLeft = (tab: LeftTab) => {
    if (narrow) setRightOpen(false);
    setLeftTab(leftTab === tab ? null : tab);
  };

  const rail: { tab: LeftTab; icon: ReactNode; label: string }[] = [
    { tab: 'add', icon: <LuPlus size={20} />, label: 'Adicionar' },
    { tab: 'layers', icon: <LuLayers size={19} />, label: 'Camadas' },
    { tab: 'theme', icon: <LuPalette size={19} />, label: 'Tema' },
  ];

  return (
    <div className="ed ed-app">
      <Topbar {...topbar} />

      <nav className="ed-rail" aria-label="Painéis">
        {rail.map((r) => (
          <button key={r.tab} className={leftTab === r.tab ? 'on' : ''} onClick={() => toggleLeft(r.tab)}>{r.icon}{r.label}</button>
        ))}
      </nav>

      {leftTab && (
        <aside className="ed-panel">
          {leftTab === 'add' && <AddPanel />}
          {leftTab === 'layers' && <LayersPanel />}
          {leftTab === 'theme' && <ThemePanel />}
        </aside>
      )}

      <Canvas />

      {rightOpen && (
        <aside className="ed-inspector">
          <Inspector onClose={narrow ? () => setRightOpen(false) : undefined} />
        </aside>
      )}

      <nav className="ed-mobile-bar" aria-label="Ferramentas">
        {rail.map((r) => (
          <button key={r.tab} className={leftTab === r.tab ? 'on' : ''} onClick={() => toggleLeft(r.tab)}>{r.icon}{r.label}</button>
        ))}
        <button className={rightOpen ? 'on' : ''} disabled={!hasSelection} style={{ opacity: hasSelection ? 1 : 0.4 }} onClick={() => { setLeftTab(null); setRightOpen(!rightOpen); }}>
          <LuSlidersHorizontal size={19} />Editar
        </button>
        <button onClick={() => store.getState().setPreviewOpen(true)}><LuEye size={19} />Ver</button>
      </nav>

      {previewOpen && <Preview />}
    </div>
  );
}
