// Pesquisa rápida (Ctrl+K): páginas, ações, eventos e modelos, só com o teclado.
import { useMemo, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { LuCalendarHeart, LuLink, LuPalette, LuPlus, LuSearch, LuSend } from 'react-icons/lu';
import { NAV } from './AdminLayout';
import { fmtDia, nomesDe, semAcentos, useCatalogo, useEventos } from './dados';
import { Dialogo } from './ui';

interface Item { id: string; grupo: string; titulo: string; detalhe?: string; icone: ReactNode; para: string; texto: string }

export function Comandos({ onClose }: { onClose: () => void }) {
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(0);
  const navigate = useNavigate();
  const { data: eventos = [] } = useEventos();
  const { data: modelos = [] } = useCatalogo();

  const itens = useMemo<Item[]>(() => {
    const cria = (i: Omit<Item, 'texto'>, extra = ''): Item => ({ ...i, texto: semAcentos(`${i.titulo} ${i.detalhe ?? ''} ${extra}`) });
    return [
      ...NAV.flatMap((g) => g.itens).map(({ to, rotulo, icone: I }) => cria({ id: to, grupo: 'Ir para', titulo: rotulo, icone: <I size={16} />, para: to })),
      cria({ id: 'a1', grupo: 'Ações', titulo: 'Importar convite de link', icone: <LuLink size={16} />, para: '/admin/catalogo-convites?importar=1' }),
      cria({ id: 'a2', grupo: 'Ações', titulo: 'Novo modelo em branco', icone: <LuPlus size={16} />, para: '/admin/templates/novo' }),
      cria({ id: 'a3', grupo: 'Ações', titulo: 'Novo envio de mensagens', icone: <LuSend size={16} />, para: '/admin/envio-manual/novo' }),
      ...eventos.map((e) => cria({ id: `e${e.id}`, grupo: 'Eventos', titulo: nomesDe(e), detalhe: `${fmtDia(e.data_evento)} · ${e.user_email}`, icone: <LuCalendarHeart size={16} />, para: `/admin/eventos/${e.id}` },
        `${e.id} ${e.tipo_evento} ${e.protagonistas.map((p) => p.ultimo_nome).join(' ')}`)),
      ...modelos.map((m) => cria({ id: `m${m.id}`, grupo: 'Modelos', titulo: m.nome, detalhe: m.ativo ? m.categoria ?? undefined : 'Em revisão', icone: <LuPalette size={16} />, para: `/admin/templates/${m.id}` })),
    ];
  }, [eventos, modelos]);

  const lista = useMemo(() => {
    const termos = semAcentos(q.trim()).split(/\s+/).filter(Boolean);
    if (!termos.length) return itens.filter((i) => i.grupo === 'Ir para' || i.grupo === 'Ações');
    const contagem: Record<string, number> = {};
    return itens.filter((i) => termos.every((t) => i.texto.includes(t)) && (contagem[i.grupo] = (contagem[i.grupo] ?? 0) + 1) <= 6);
  }, [itens, q]);
  const atual = Math.min(sel, Math.max(0, lista.length - 1));

  const abrir = (i?: Item) => { if (i) { onClose(); navigate(i.para); } };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const n = lista.length ? (atual + (e.key === 'ArrowDown' ? 1 : -1) + lista.length) % lista.length : 0;
      setSel(n);
      document.getElementById(`cmd-${lista[n]?.id}`)?.scrollIntoView({ block: 'nearest' });
    }
    if (e.key === 'Enter') { e.preventDefault(); abrir(lista[atual]); }
  };

  return (
    <Dialogo onClose={onClose} className="adm-comandos" rotulo="Procurar">
      <label className="adm-comandos-campo"><LuSearch size={18} aria-hidden />
        <input
          autoFocus role="combobox" aria-expanded aria-controls="cmd-lista" aria-activedescendant={lista[atual] ? `cmd-${lista[atual].id}` : undefined}
          placeholder="Eventos, modelos, páginas…" value={q} onChange={(e) => { setQ(e.target.value); setSel(0); }} onKeyDown={onKey}
        />
        <kbd>Esc</kbd>
      </label>
      <div id="cmd-lista" role="listbox" aria-label="Resultados" className="adm-comandos-lista">
        {lista.map((i, n) => (
          <div key={i.id}>
            {i.grupo !== lista[n - 1]?.grupo && <small>{i.grupo}</small>}
            <button id={`cmd-${i.id}`} type="button" role="option" tabIndex={-1} aria-selected={n === atual} onPointerMove={() => setSel(n)} onClick={() => abrir(i)}>
              <span className="adm-comandos-icone">{i.icone}</span><span>{i.titulo}</span>{i.detalhe && <em>{i.detalhe}</em>}
            </button>
          </div>
        ))}
        {!lista.length && <p>Nada encontrado para “{q}”.</p>}
      </div>
    </Dialogo>
  );
}
