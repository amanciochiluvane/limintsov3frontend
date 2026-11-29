// Moldura do painel admin: barra lateral, barra de topo e pesquisa rápida (Ctrl+K).
import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  LuCalendarHeart, LuLayoutDashboard, LuLogOut, LuMenu, LuMessageCircle, LuPanelLeftClose, LuPanelLeftOpen, LuPalette, LuSearch, LuSend, LuUserCheck, LuUsers, LuX,
} from 'react-icons/lu';
import { Comandos } from './Comandos';
import { mensagemErro, terminarSessao, usePendentes, useResumoMensagens } from './dados';
import './admin.css';

export const NAV = [
  { grupo: '', itens: [{ to: '/admin', rotulo: 'Visão geral', icone: LuLayoutDashboard, end: true }] },
  {
    grupo: 'Gestão', itens: [
      { to: '/admin/eventos', rotulo: 'Eventos', icone: LuCalendarHeart },
      { to: '/admin/aprovacoes', rotulo: 'Aprovações', icone: LuUserCheck },
      { to: '/admin/gestores', rotulo: 'Gestores', icone: LuUsers },
    ],
  },
  { grupo: 'Convites', itens: [{ to: '/admin/catalogo-convites', rotulo: 'Catálogo', icone: LuPalette }] },
  {
    grupo: 'Comunicação', itens: [
      { to: '/admin/whatsapp', rotulo: 'WhatsApp', icone: LuMessageCircle },
      { to: '/admin/envio-manual', rotulo: 'Envio manual', icone: LuSend },
    ],
  },
] as { grupo: string; itens: { to: string; rotulo: string; icone: typeof LuSend; end?: boolean }[] }[];

const CHAVE = 'adm-recolhida';
const lerRecolhida = () => { try { return localStorage.getItem(CHAVE) === '1'; } catch { return false; } };
const TECLA = /Mac|iPhone|iPad/.test(navigator.userAgent) ? '⌘K' : 'Ctrl K';

export function AdminLayout() {
  const [recolhida, setRecolhida] = useState(lerRecolhida);
  const [menu, setMenu] = useState(false);
  const [comandos, setComandos] = useState(false);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { data: pendentes = [] } = usePendentes();
  const porVer = useResumoMensagens().data?.total ?? 0;

  useEffect(() => { setMenu(false); }, [pathname]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setComandos((v) => !v); }
      if (e.key === 'Escape') setMenu(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const recolher = () => setRecolhida((v) => {
    try { localStorage.setItem(CHAVE, v ? '0' : '1'); } catch { /* sem armazenamento */ }
    return !v;
  });
  const sair = async () => {
    try {
      await terminarSessao();
      navigate('/admin-login', { replace: true });
      qc.clear();
    } catch (e) { toast.error(mensagemErro(e, 'Não foi possível terminar a sessão.')); }
  };
  const atual = NAV.flatMap((g) => g.itens).filter((i) => (i.end ? pathname.replace(/\/$/, '') === i.to : pathname.startsWith(i.to))).pop();
  useEffect(() => {
    const antes = document.title;
    document.title = `${atual?.rotulo ?? 'Admin'} · Limintso`;
    return () => { document.title = antes; };
  }, [atual?.rotulo]);

  return (
    <div className={`adm${recolhida ? ' recolhida' : ''}${menu ? ' menu' : ''}`}>
      <a className="adm-saltar" href="#adm-conteudo">Saltar para o conteúdo</a>
      <aside className="adm-lado" id="adm-menu">
        <div className="adm-marca">
          <img src="/logo.png" alt="Limintso" className="adm-logo" />
          <button className="adm-icone adm-so-pc" onClick={recolher} aria-label={recolhida ? 'Expandir o menu' : 'Recolher o menu'}>
            {recolhida ? <LuPanelLeftOpen size={18} /> : <LuPanelLeftClose size={18} />}
          </button>
          <button className="adm-icone adm-so-tel" onClick={() => setMenu(false)} aria-label="Fechar o menu"><LuX size={20} /></button>
        </div>
        <nav aria-label="Painel admin">
          {NAV.map((g) => (
            <div key={g.grupo} className="adm-grupo">
              {g.grupo && <small>{g.grupo}</small>}
              {g.itens.map(({ to, rotulo, icone: Icone, end }) => (
                <NavLink key={to} to={to} end={end} title={recolhida ? rotulo : undefined} className={({ isActive }) => `adm-nav${isActive ? ' ativo' : ''}`}>
                  <Icone size={18} aria-hidden /><span>{rotulo}</span>
                  {to === '/admin/aprovacoes' && pendentes.length > 0 && <b aria-label={`${pendentes.length} por aprovar`}>{pendentes.length}</b>}
                  {to === '/admin/eventos' && porVer > 0 && <b aria-label={`${porVer} mensagens de convidados por ver`}>{porVer}</b>}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="adm-conta">
          <span className="adm-avatar">L</span>
          <span className="adm-conta-nome"><strong>Equipa Limintso</strong><small>Administração</small></span>
          <button className="adm-icone" onClick={sair} aria-label="Terminar sessão" title="Terminar sessão"><LuLogOut size={17} /></button>
        </div>
      </aside>
      {menu && <div className="adm-veu adm-so-tel" onClick={() => setMenu(false)} />}

      <div className="adm-corpo">
        <div className="adm-topo">
          <button className="adm-icone adm-so-tel" onClick={() => setMenu(true)} aria-label="Abrir o menu" aria-controls="adm-menu" aria-expanded={menu}><LuMenu size={20} /></button>
          <img src="/logo.png" alt="" className="adm-logo adm-so-tel" />
          <span className="adm-migalha adm-so-pc">Painel <i>/</i> <strong>{atual?.rotulo}</strong></span>
          <button className="adm-procurar" onClick={() => setComandos(true)}><LuSearch size={16} /><span>Procurar</span><kbd>{TECLA}</kbd></button>
        </div>
        <main id="adm-conteudo" className="adm-main" tabIndex={-1}><Outlet /></main>
      </div>
      {comandos && <Comandos onClose={() => setComandos(false)} />}
    </div>
  );
}
