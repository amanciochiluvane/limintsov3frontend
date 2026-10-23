// Painel "Adicionar": elementos, secções prontas, decorações e imagens.
import { useEffect, useMemo, useState } from 'react';
import { LuSearch, LuUpload } from 'react-icons/lu';
import { apiError, conviteApi, type AssetDTO } from '../../api';
import { createNode } from '../../documento/factory';
import type { InviteDoc } from '../../documento/schema';
import { InviteRenderer } from '../../render/InviteRenderer';
import { BUILTIN_DECORATIONS } from '../library/decorations';
import { ELEMENT_GROUPS } from '../library/elements';
import { SECTION_PRESETS, type SectionPreset } from '../library/sections';
import { usePickImage } from '../shell/ImagePicker';
import { useEditor, useEditorStore, type DragInsert } from '../state/store';
import { insertSubtree } from '../state/insert';

const TABS = [
  { key: 'elements', label: 'Elementos' },
  { key: 'sections', label: 'Secções' },
  { key: 'decorations', label: 'Decorações' },
  { key: 'uploads', label: 'Imagens' },
] as const;

/** Começa o arrasto (ou toque) de um elemento novo a partir do painel. */
function useInsertHandlers(insert: () => DragInsert) {
  const store = useEditorStore();
  return {
    onPointerDown: (e: React.PointerEvent) => {
      if (e.button !== 0) return;
      e.preventDefault();
      store.getState().beginInsertDrag(e.nativeEvent, insert());
    },
  };
}

export function AddPanel() {
  const tab = useEditor((s) => s.addTab);
  const setAddTab = useEditor((s) => s.setAddTab);
  return (
    <>
      <div className="ed-panel-head">Adicionar</div>
      <div className="ed-tabs">
        {TABS.map((t) => <button key={t.key} className={tab === t.key ? 'on' : ''} onClick={() => setAddTab(t.key)}>{t.label}</button>)}
      </div>
      <div className="ed-panel-body">
        {tab === 'elements' && <ElementsTab />}
        {tab === 'sections' && <SectionsTab />}
        {tab === 'decorations' && <DecorationsTab />}
        {tab === 'uploads' && <UploadsTab />}
      </div>
    </>
  );
}

function ElementsTab() {
  return (
    <>
      {ELEMENT_GROUPS.map((g) => (
        <div key={g.title}>
          <div className="ed-group-title">{g.title}</div>
          <div className="ed-tiles">
            {g.items.map((item) => <ElementTile key={item.key} item={item} />)}
          </div>
        </div>
      ))}
      <div className="ed-hint" style={{ marginTop: 16 }}>Toque para adicionar a seguir ao elemento selecionado, ou arraste para a tela.</div>
    </>
  );
}

function ElementTile({ item }: { item: (typeof ELEMENT_GROUPS)[number]['items'][number] }) {
  const handlers = useInsertHandlers(() => ({ label: item.label, type: item.type, build: item.build }));
  return (
    <button className="ed-tile" {...handlers} title={item.label}>
      {item.icon}
      <span>{item.label}</span>
    </button>
  );
}

function SectionsTab() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {SECTION_PRESETS.map((p) => <SectionPresetTile key={p.key} preset={p} />)}
    </div>
  );
}

function SectionPresetTile({ preset }: { preset: SectionPreset }) {
  const theme = useEditor((s) => s.doc.theme);
  const page = useEditor((s) => s.doc.page);
  const context = useEditor((s) => s.context);
  const store = useEditorStore();
  const handlers = useInsertHandlers(() => ({ label: preset.name, type: 'section', build: preset.build }));
  // miniatura real, desenhada pelo renderizador com o tema atual
  const thumbDoc = useMemo<InviteDoc>(() => {
    const sub = preset.build();
    return { schemaVersion: 1, meta: { title: preset.name, locale: 'pt' }, theme, page, root: [sub.rootId], nodes: sub.nodes };
  }, [preset, theme, page]);
  const W = 390;
  const scale = 270 / W;
  return (
    // div e não button: a miniatura contém botões reais do convite (botão dentro de botão é inválido)
    <div className="ed-preset" role="button" tabIndex={0} {...handlers} title={preset.name}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); insertSubtree(store, preset.build()); } }}>
      <div className="ed-preset-thumb" inert>
        <div style={{ width: W, transform: `scale(${scale})` }}>
          <InviteRenderer doc={thumbDoc} mode="edit" ctx={context} style={{ ['--inv-vh' as string]: '3px' }} />
        </div>
      </div>
      <div className="ed-preset-name">{preset.name}</div>
    </div>
  );
}

function DecorationsTab() {
  const [assets, setAssets] = useState<AssetDTO[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState('');
  useEffect(() => {
    conviteApi.assets({ tipo: undefined }).then(setAssets).catch((e) => { setError(apiError(e)); setAssets([]); });
  }, []);

  const query = q.trim().toLowerCase();
  const builtin = BUILTIN_DECORATIONS.filter((d) => !query || d.name.toLowerCase().includes(query) || d.category.includes(query));
  const remote = (assets ?? []).filter((a) => !query || a.nome.toLowerCase().includes(query) || a.tags.some((t) => t.includes(query)) || (a.categoria ?? '').includes(query));
  const categories = [...new Set(remote.map((a) => a.categoria || 'outras'))];

  return (
    <>
      <div className="ed-search"><LuSearch size={15} /><input placeholder="Procurar flores, anéis, molduras…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      <div className="ed-group-title">Essenciais</div>
      <div className="ed-decos">
        {builtin.map((d) => (
          <DecoTile key={d.key} name={d.name} preview={<span style={{ display: 'contents' }} dangerouslySetInnerHTML={{ __html: d.svg }} />} make={() => createNode('decoration', { name: d.name, props: { svg: d.svg }, style: { desktop: { width: d.w, height: d.h } } })} />
        ))}
      </div>
      {categories.map((cat) => (
        <div key={cat}>
          <div className="ed-group-title">{cat}</div>
          <div className="ed-decos">
            {remote.filter((a) => (a.categoria || 'outras') === cat).map((a) => (
              <DecoTile key={a.id} name={a.nome}
                preview={a.svg ? <span style={{ display: 'contents' }} dangerouslySetInnerHTML={{ __html: a.svg }} /> : <img src={a.url ?? ''} alt="" loading="lazy" />}
                make={() => createNode('decoration', { name: a.nome, props: { assetId: a.id, svg: a.svg ?? undefined, src: a.svg ? undefined : a.url ?? undefined }, style: { desktop: { width: a.largura ?? 200, height: a.altura ?? 200 } } })} />
            ))}
          </div>
        </div>
      ))}
      {assets === null && <div className="ed-empty">A carregar a biblioteca…</div>}
      {error && <div className="ed-empty">Biblioteca indisponível: {error}</div>}
    </>
  );
}

function DecoTile({ name, preview, make }: { name: string; preview: React.ReactNode; make: () => ReturnType<typeof createNode> }) {
  const handlers = useInsertHandlers(() => ({
    label: name,
    type: 'decoration',
    free: true,
    build: () => { const n = make(); return { rootId: n.id, nodes: { [n.id]: n } }; },
  }));
  return <button className="ed-deco" {...handlers} title={name}>{preview}</button>;
}

function UploadsTab() {
  const store = useEditorStore();
  const pick = usePickImage();
  const galeria = useEditor((s) => s.context.evento?.galeria ?? []);
  const addImage = (src: string) => {
    const n = createNode('image', { props: { src } });
    insertSubtree(store, { rootId: n.id, nodes: { [n.id]: n } });
  };
  return (
    <>
      <button className="ed-upload" onClick={() => pick(addImage)}>
        <LuUpload size={20} />
        <div style={{ fontWeight: 600, marginTop: 6 }}>Carregar imagem</div>
        <div className="ed-hint" style={{ margin: 0 }}>Entra a seguir ao elemento selecionado</div>
      </button>
      <div className="ed-group-title">Fotos do evento</div>
      {galeria.length === 0 ? <div className="ed-empty">Sem fotos na galeria do evento.</div> : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
          {galeria.map((src) => <GalleryTile key={src} src={src} />)}
        </div>
      )}
    </>
  );
}

function GalleryTile({ src }: { src: string }) {
  const handlers = useInsertHandlers(() => ({
    label: 'Imagem',
    type: 'image',
    build: () => { const n = createNode('image', { props: { src } }); return { rootId: n.id, nodes: { [n.id]: n } }; },
  }));
  return <button className="ed-deco" {...handlers} style={{ padding: 0, background: `#eee url("${src}") center / cover` }} aria-label="Adicionar foto" />;
}
