// Painel "Adicionar": elementos, secções prontas, decorações e imagens.
import { useEffect, useMemo, useState } from 'react';
import { LuPencil, LuSearch, LuTrash2, LuUpload } from 'react-icons/lu';
import { apiError, conviteApi, type AssetDTO, type SeccaoGuardada, type SeccoesPagina } from '../../api';
import { cloneSubtree, createNode } from '../../documento/factory';
import type { InviteDoc, Node } from '../../documento/schema';
import { isContainer } from '../../documento/schema';
import { layerTitle } from '../state/names';
import { InviteRenderer } from '../../render/InviteRenderer';
import { BUILTIN_DECORATIONS, DECORATION_CATEGORIES, insertColors, type BuiltinDecoration } from '../library/decorations';
import { ELEMENT_GROUPS } from '../library/elements';
import { SECTION_PRESETS, type SectionPreset, type Subtree } from '../library/sections';
import { usePickImage } from '../shell/ImagePicker';
import { useEditor, useEditorStore, type DragInsert } from '../state/store';
import { insertSubtree } from '../state/insert';
import { addCustomFonts } from '../state/ops';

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
      <div className="ed-tabs fill">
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
  const saving = useEditor((s) => s.savingSectionId);
  const [source, setSource] = useState<'basicas' | 'modelos' | 'guardadas'>(saving ? 'guardadas' : 'basicas');
  useEffect(() => { if (saving) setSource('guardadas'); }, [saving]);
  return (
    <>
      <div className="ed-seg ed-seg-block" role="tablist" aria-label="Origem das secções">
        <button className={source === 'basicas' ? 'on' : ''} onClick={() => setSource('basicas')}>Básicas</button>
        <button className={source === 'modelos' ? 'on' : ''} onClick={() => setSource('modelos')}>Modelos</button>
        <button className={source === 'guardadas' ? 'on' : ''} onClick={() => setSource('guardadas')}>Guardadas</button>
      </div>
      {source === 'basicas' && (
        <div className="ed-sections">
          {SECTION_PRESETS.map((p) => <BasicSection key={p.key} preset={p} />)}
        </div>
      )}
      {source === 'modelos' && <TemplateSections />}
      {source === 'guardadas' && <SavedSections />}
    </>
  );
}

/** A secção com tudo o que está dentro, pronta a guardar (só os nós dela). */
function sectionSubtree(doc: InviteDoc, id: string) {
  const nodes: Record<string, Node> = {};
  const visit = (nid: string) => {
    const n = doc.nodes[nid];
    if (!n) return;
    nodes[nid] = nid === id ? ({ ...n, parent: null } as Node) : n;
    if (isContainer(n)) n.children.forEach(visit);
  };
  visit(id);
  return nodes;
}

/** Secções que a pessoa guardou (a equipa partilha uma lista), para usar em qualquer convite. */
function SavedSections() {
  const store = useEditorStore();
  const ydoc = useEditor((s) => s.ydoc);
  const savingId = useEditor((s) => s.savingSectionId);
  const selectedSection = useEditor((s) => (s.selection.length === 1 && s.doc.nodes[s.selection[0]]?.type === 'section' ? s.selection[0] : null));
  const [items, setItems] = useState<SeccaoGuardada[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [renaming, setRenaming] = useState<{ id: number; nome: string } | null>(null);

  useEffect(() => {
    let alive = true;
    conviteApi.seccoesGuardadas()
      .then((d) => { if (alive) setItems(d); })
      .catch((e) => { if (alive) { setError(apiError(e)); setItems([]); } });
    return () => { alive = false; };
  }, []);

  // ao pedir para guardar, o nome começa com o nome da camada
  useEffect(() => {
    if (!savingId) return;
    const st = store.getState();
    setName(layerTitle(st.doc, savingId, st.context).slice(0, 80));
  }, [savingId, store]);

  const save = async () => {
    const st = store.getState();
    const id = st.savingSectionId;
    if (!id || !name.trim() || !st.doc.nodes[id]) return;
    setBusy(true);
    setError(null);
    try {
      const saved = await conviteApi.guardarSeccao({ nome: name.trim(), root_id: id, nodes: sectionSubtree(st.doc, id), custom_fonts: st.doc.customFonts ?? [] });
      setItems((cur) => [saved, ...(cur ?? [])]);
      st.setSavingSection(null);
    } catch (e) {
      setError(apiError(e));
    } finally {
      setBusy(false);
    }
  };

  const rename = async () => {
    const r0 = renaming;
    setRenaming(null);
    if (!r0 || !r0.nome.trim()) return;
    try {
      const r = await conviteApi.renomearSeccao(r0.id, r0.nome.trim());
      setItems((cur) => (cur ?? []).map((it) => (it.id === r.id ? { ...it, nome: r.nome } : it)));
    } catch (e) { setError(apiError(e)); }
  };

  const remove = async (it: SeccaoGuardada) => {
    if (!window.confirm(`Apagar a secção guardada "${it.nome}"? Os convites onde já foi usada não mudam.`)) return;
    try {
      await conviteApi.apagarSeccao(it.id);
      setItems((cur) => (cur ?? []).filter((x) => x.id !== it.id));
    } catch (e) { setError(apiError(e)); }
  };

  return (
    <>
      {savingId ? (
        <div className="ed-save-section">
          <div style={{ fontWeight: 600, fontSize: 12.5 }}>Guardar secção para outros convites</div>
          <input className="ed-input" autoFocus value={name} maxLength={80} placeholder="Nome (ex.: Capa com flores)" aria-label="Nome da secção"
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') save(); if (e.key === 'Escape') store.getState().setSavingSection(null); }} />
          <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
            <button className="ed-btn sm" onClick={() => store.getState().setSavingSection(null)}>Cancelar</button>
            <button className="ed-btn primary sm" disabled={busy || !name.trim()} onClick={save}>{busy ? 'A guardar…' : 'Guardar'}</button>
          </div>
        </div>
      ) : (
        <button className="ed-btn" style={{ marginTop: 10, width: '100%' }} disabled={!selectedSection}
          title={selectedSection ? undefined : 'Selecione uma secção na tela'}
          onClick={() => { if (selectedSection) store.getState().setSavingSection(selectedSection); }}>
          Guardar a secção selecionada
        </button>
      )}
      <div className="ed-sections">
        {items?.map((it) => (
          <div key={it.id}>
            <SectionThumb
              name={it.nome}
              height={160}
              customFonts={it.custom_fonts}
              preview={{ rootId: it.root_id, nodes: it.nodes }}
              build={() => {
                const sub = cloneSubtree(it.nodes, it.root_id);
                sub.nodes[sub.rootId] = { ...sub.nodes[sub.rootId], parent: null } as Node;
                addCustomFonts(ydoc, it.custom_fonts);
                return sub;
              }}
            />
            {renaming?.id === it.id ? (
              <input className="ed-input" autoFocus value={renaming.nome} maxLength={80} aria-label="Novo nome" style={{ marginTop: 4 }}
                onChange={(e) => setRenaming({ id: it.id, nome: e.target.value })} onBlur={rename}
                onKeyDown={(e) => { if (e.key === 'Enter') rename(); if (e.key === 'Escape') setRenaming(null); }} />
            ) : (
              <div className="ed-preset-actions">
                <button className="ed-icon-btn sm" title="Mudar o nome" aria-label={`Mudar o nome de ${it.nome}`} onClick={() => setRenaming({ id: it.id, nome: it.nome })}><LuPencil size={13} /></button>
                <button className="ed-icon-btn sm" title="Apagar" aria-label={`Apagar ${it.nome}`} onClick={() => remove(it)}><LuTrash2 size={13} /></button>
              </div>
            )}
          </div>
        ))}
      </div>
      {items === null && <div className="ed-empty">A carregar as secções guardadas…</div>}
      {items?.length === 0 && !error && <div className="ed-empty">Ainda não guardou secções. Clique com o botão direito numa secção e escolha "Guardar secção para outros convites".</div>}
      {error && <div className="ed-empty">{error}</div>}
      <div className="ed-hint">As secções guardadas ficam com as cores e as fontes do tema de cada convite onde forem usadas.</div>
    </>
  );
}

const PAGE = 12;

/** Secções dos templates do catálogo, por tipo, com as cores e fontes deste convite. */
function TemplateSections() {
  const ydoc = useEditor((s) => s.ydoc);
  const [tipo, setTipo] = useState<string | null>(null);
  const [data, setData] = useState<SeccoesPagina | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    setData(null);
    conviteApi.seccoes({ tipo: tipo ?? undefined, limit: PAGE })
      .then((d) => alive && setData(d))
      .catch((e) => alive && setError(apiError(e)));
    return () => { alive = false; };
  }, [tipo]);

  const more = async () => {
    if (!data) return;
    setLoadingMore(true);
    try {
      const next = await conviteApi.seccoes({ tipo: tipo ?? undefined, offset: data.items.length, limit: PAGE });
      setData({ ...next, items: [...data.items, ...next.items] });
    } catch (e) {
      setError(apiError(e));
    } finally {
      setLoadingMore(false);
    }
  };

  return (
    <>
      <div className="ed-deco-cats" style={{ marginTop: 10 }}>
        <button className={`ed-chip${!tipo ? ' on' : ''}`} onClick={() => setTipo(null)}>Todas</button>
        {(data?.tipos ?? []).map((t) => (
          <button key={t.key} className={`ed-chip${tipo === t.key ? ' on' : ''}`} onClick={() => setTipo(tipo === t.key ? null : t.key)}>{t.label}</button>
        ))}
      </div>
      <div className="ed-sections">
        {data?.items.map((it) => (
          <SectionThumb
            key={it.ref}
            name={`${data.tipos.find((t) => t.key === it.tipo)?.label ?? 'Secção'} · ${it.template_nome}`}
            height={200}
            customFonts={it.custom_fonts}
            preview={{ rootId: it.root_id, nodes: it.nodes }}
            build={() => {
              // cópia com ids novos; as fontes próprias da secção passam para este convite
              const sub = cloneSubtree(it.nodes, it.root_id);
              sub.nodes[sub.rootId] = { ...sub.nodes[sub.rootId], parent: null } as Node;
              addCustomFonts(ydoc, it.custom_fonts);
              return sub;
            }}
          />
        ))}
      </div>
      {data === null && !error && <div className="ed-empty">A carregar as secções dos modelos…</div>}
      {data && data.items.length === 0 && <div className="ed-empty">Ainda não há modelos ativos com secções deste tipo.</div>}
      {data && data.items.length < data.total && (
        <button className="ed-btn block" style={{ marginTop: 10 }} disabled={loadingMore} onClick={more}>
          {loadingMore ? 'A carregar…' : `Ver mais (${data.total - data.items.length})`}
        </button>
      )}
      {error && <div className="ed-empty">Não foi possível carregar: {error}</div>}
      <div className="ed-hint">As secções ficam com as cores e as fontes do tema deste convite.</div>
    </>
  );
}

function BasicSection({ preset }: { preset: SectionPreset }) {
  const preview = useMemo(() => preset.build(), [preset]);
  return <SectionThumb name={preset.name} preview={preview} build={preset.build} />;
}

/** Miniatura real de uma secção (desenhada com o tema atual), que se insere com clique ou arrasto. */
function SectionThumb({ name, preview, build, height = 112, customFonts }: {
  name: string;
  /** O que a miniatura mostra. */
  preview: Subtree;
  /** Cria a cópia a inserir (com ids novos). */
  build: () => Subtree;
  height?: number;
  customFonts?: InviteDoc['customFonts'];
}) {
  const theme = useEditor((s) => s.doc.theme);
  const page = useEditor((s) => s.doc.page);
  const docFonts = useEditor((s) => s.doc.customFonts);
  const context = useEditor((s) => s.context);
  const store = useEditorStore();
  const handlers = useInsertHandlers(() => ({ label: name, type: 'section', build }));
  const thumbDoc = useMemo<InviteDoc>(() => {
    const fonts = [...(docFonts ?? []), ...(customFonts ?? [])];
    return {
      schemaVersion: 1, meta: { title: name, locale: 'pt' }, theme, page,
      root: [preview.rootId], nodes: preview.nodes,
      ...(fonts.length ? { customFonts: fonts } : {}),
    };
  }, [preview, theme, page, name, docFonts, customFonts]);
  const W = 390;
  const scale = 270 / W;
  return (
    // div e não button: a miniatura contém botões reais do convite (botão dentro de botão é inválido)
    <div className="ed-preset" role="button" tabIndex={0} {...handlers} title={name}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); insertSubtree(store, build()); } }}>
      <div className="ed-preset-thumb" style={{ height }} inert>
        <div style={{ width: W, transform: `scale(${scale})` }}>
          <InviteRenderer doc={thumbDoc} mode="edit" ctx={context} style={{ ['--inv-vh' as string]: '3px' }} />
        </div>
      </div>
      <div className="ed-preset-name">{name}</div>
    </div>
  );
}

const normalize = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const CATEGORY_LABEL = Object.fromEntries(DECORATION_CATEGORIES.map((c) => [c.key, c.label])) as Record<string, string>;

function DecorationsTab() {
  const [assets, setAssets] = useState<AssetDTO[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<string | null>(null);
  useEffect(() => {
    conviteApi.assets({ tipo: undefined }).then(setAssets).catch((e) => { setError(apiError(e)); setAssets([]); });
  }, []);

  // decorações incluídas e as da biblioteca do catálogo, juntas por categoria
  const items = useMemo(() => {
    const builtin = BUILTIN_DECORATIONS.map((d) => ({
      key: `b:${d.key}`, name: d.name, category: d.category as string,
      search: normalize([d.name, CATEGORY_LABEL[d.category], ...(d.tags ?? [])].join(' ')),
      preview: <span style={{ display: 'contents' }} dangerouslySetInnerHTML={{ __html: d.svg }} />,
      make: () => makeBuiltin(d),
    }));
    const remote = (assets ?? []).map((a) => ({
      key: `a:${a.id}`, name: a.nome, category: a.categoria || 'outras',
      search: normalize([a.nome, a.categoria ?? '', ...a.tags].join(' ')),
      preview: a.svg ? <span style={{ display: 'contents' }} dangerouslySetInnerHTML={{ __html: a.svg }} /> : <img src={a.url ?? ''} alt="" loading="lazy" />,
      make: () => createNode('decoration', { name: a.nome, props: { assetId: a.id, svg: a.svg ?? undefined, src: a.svg ? undefined : a.url ?? undefined }, style: { desktop: { width: a.largura ?? 200, height: a.altura ?? 200 } } }),
    }));
    return [...builtin, ...remote];
  }, [assets]);

  const query = normalize(q.trim());
  const visible = items.filter((d) => (!cat || d.category === cat) && (!query || d.search.includes(query)));
  // pela ordem da biblioteca; categorias novas do catálogo no fim
  const present = new Set(items.map((d) => d.category));
  const categories = [...DECORATION_CATEGORIES.map((c) => c.key as string).filter((c) => present.has(c)), ...[...present].filter((c) => !CATEGORY_LABEL[c])];
  const groups = (cat ? [cat] : categories).map((c) => ({ c, list: visible.filter((d) => d.category === c) })).filter((g) => g.list.length);

  return (
    <>
      <div className="ed-search"><LuSearch size={15} /><input placeholder="Procurar flores, alianças, molduras…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      <div className="ed-deco-cats">
        <button className={`ed-chip${!cat ? ' on' : ''}`} onClick={() => setCat(null)}>Todas</button>
        {categories.map((c) => (
          <button key={c} className={`ed-chip${cat === c ? ' on' : ''}`} onClick={() => setCat(cat === c ? null : c)}>{CATEGORY_LABEL[c] ?? c}</button>
        ))}
      </div>
      {groups.map(({ c, list }) => (
        <div key={c}>
          <div className="ed-group-title">{CATEGORY_LABEL[c] ?? c}</div>
          <div className="ed-decos">
            {list.map((d) => <DecoTile key={d.key} name={d.name} preview={d.preview} make={d.make} />)}
          </div>
        </div>
      ))}
      {groups.length === 0 && assets !== null && <div className="ed-empty">Nenhuma decoração encontrada.</div>}
      {assets === null && <div className="ed-empty">A carregar a biblioteca…</div>}
      {error && <div className="ed-empty">Biblioteca do catálogo indisponível: {error}</div>}
      <div className="ed-hint">Dica: as decorações de linha seguem a cor de destaque do tema. Pode mudar cada cor no painel da direita.</div>
    </>
  );
}

/** Decoração incluída no editor, já com a cor base ligada à cor de destaque do tema. */
const makeBuiltin = (d: BuiltinDecoration) =>
  createNode('decoration', { name: d.name, props: { svg: d.svg, colors: insertColors(d) }, style: { desktop: { width: d.w, height: d.h } } });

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
  const galeria = useEditor((s) => s.context.evento?.galeria) ?? NO_PHOTOS;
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

const NO_PHOTOS: string[] = [];
