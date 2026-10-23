import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  FaSearch,
  FaTrash,
  FaSync,
  FaEnvelopeOpenText,
  FaCheck,
  FaPaperPlane,
  FaLayerGroup,
  FaArrowLeft,
} from 'react-icons/fa';

import {
  useMensagensRecebidasManuais,
  useMarcarMensagensComoLidas,
  useDeleteMensagensRecebidasManuais,
  useTodosEnvios,
} from '../../../hooks/useMensagensManuais';
import { formatDateTime, phoneKey } from '../utils/loteUtils';

const SEM_LOTE = '__sem_lote__';

/**
 * Central de respostas recebidas, organizada POR LOTE de envio.
 * O cruzamento é feito no frontend: cada mensagem recebida é associada ao
 * lote mais recente (anterior à mensagem) que contenha aquele número.
 */
const MensagensRecebidas = ({ loteFixo = null }) => {
  const navigate = useNavigate();

  const [loteAtivo, setLoteAtivo] = useState(loteFixo || null);
  const [contactoAtivo, setContactoAtivo] = useState(null);
  const [search, setSearch] = useState('');

  const { data: mensagens = [], refetch, isFetching } = useMensagensRecebidasManuais();
  const { data: envios = [] } = useTodosEnvios();
  const marcarComoLidas = useMarcarMensagensComoLidas();
  const deleteMensagens = useDeleteMensagensRecebidasManuais();

  useEffect(() => {
    if (loteFixo) setLoteAtivo(loteFixo);
  }, [loteFixo]);

  // ── Índice: número → envios (mais recente primeiro) ───────────────────────
  const enviosPorNumero = useMemo(() => {
    const map = new Map();
    envios.forEach((r) => {
      const k = phoneKey(r.contacto);
      if (!k) return;
      if (!map.has(k)) map.set(k, []);
      map.get(k).push(r);
    });
    map.forEach((lista) => lista.sort((a, b) => new Date(b.created_at) - new Date(a.created_at)));
    return map;
  }, [envios]);

  // ── Mensagens agrupadas por lote → contacto ───────────────────────────────
  const lotes = useMemo(() => {
    const acc = new Map();

    const garantirLote = (id, nome, canal) => {
      if (!acc.has(id)) {
        acc.set(id, {
          lote_id: id,
          nome_lote: nome,
          canal,
          contactos: new Map(),
          total: 0,
          naoLidas: 0,
          ultima: null,
        });
      }
      return acc.get(id);
    };

    [...mensagens]
      .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp))
      .forEach((msg) => {
        const candidatos = enviosPorNumero.get(phoneKey(msg.from_number)) || [];
        const envio =
          candidatos.find((c) => new Date(c.created_at) <= new Date(msg.timestamp)) || candidatos[0] || null;

        const lote = envio
          ? garantirLote(envio.lote_id, envio.nome_lote || 'Sem nome', envio.canal)
          : garantirLote(SEM_LOTE, 'Sem lote associado', 'whatsapp');

        const chave = msg.from_number;
        if (!lote.contactos.has(chave)) {
          lote.contactos.set(chave, {
            from_number: chave,
            nome_contacto: msg.nome_contacto || envio?.nome_destinatario || chave,
            convidado_id: envio?.convidado_id || null,
            evento_id: envio?.evento_id || null,
            messages: [],
            naoLidas: 0,
            ultima: null,
          });
        }
        const contacto = lote.contactos.get(chave);
        contacto.messages.push(msg);
        contacto.ultima = msg;
        if (!msg.lida) contacto.naoLidas += 1;

        lote.total += 1;
        lote.ultima = msg;
        if (!msg.lida) lote.naoLidas += 1;
      });

    return Array.from(acc.values()).sort(
      (a, b) => new Date(b.ultima?.timestamp || 0) - new Date(a.ultima?.timestamp || 0)
    );
  }, [mensagens, enviosPorNumero]);

  const lotesVisiveis = useMemo(() => {
    if (loteFixo) return lotes.filter((l) => l.lote_id === loteFixo);
    const q = search.trim().toLowerCase();
    if (!q) return lotes;
    return lotes.filter(
      (l) =>
        (l.nome_lote || '').toLowerCase().includes(q) ||
        Array.from(l.contactos.values()).some(
          (c) =>
            (c.nome_contacto || '').toLowerCase().includes(q) ||
            (c.from_number || '').includes(q) ||
            c.messages.some((m) => (m.content || '').toLowerCase().includes(q))
        )
    );
  }, [lotes, search, loteFixo]);

  const loteSelecionado = lotesVisiveis.find((l) => l.lote_id === loteAtivo) || null;
  const contactos = loteSelecionado
    ? Array.from(loteSelecionado.contactos.values()).sort(
        (a, b) => new Date(b.ultima?.timestamp || 0) - new Date(a.ultima?.timestamp || 0)
      )
    : [];
  const contacto = contactos.find((c) => c.from_number === contactoAtivo) || null;
  const chat = contacto
    ? [...contacto.messages].sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp))
    : [];

  const abrirContacto = async (numero) => {
    setContactoAtivo(numero);
    const alvo = contactos.find((c) => c.from_number === numero);
    const naoLidas = (alvo?.messages || []).filter((m) => !m.lida).map((m) => m.id);
    if (naoLidas.length > 0) {
      try {
        await marcarComoLidas.mutateAsync(naoLidas);
      } catch {
        /* silencioso */
      }
    }
  };

  const apagarConversa = async () => {
    if (!contacto) return;
    const ids = chat.map((m) => m.id);
    if (!window.confirm(`Apagar ${ids.length} mensagem(ns) desta conversa?`)) return;
    try {
      await deleteMensagens.mutateAsync(ids);
      setContactoAtivo(null);
      toast.success('Mensagens apagadas.');
    } catch {
      toast.error('Erro ao apagar mensagens.');
    }
  };

  const responder = () => {
    if (!contacto) return;
    navigate('/admin/envio-manual/individual', {
      state: {
        destinatario: {
          key: `resp-${contacto.from_number}`,
          nome: contacto.nome_contacto,
          contacto: contacto.from_number,
          email: '',
          convidado_id: contacto.convidado_id,
        },
        eventoId: contacto.evento_id,
      },
    });
  };

  return (
    <div className={`emm-recebidas${loteFixo ? ' emm-recebidas-embed' : ''}`}>
      {/* Coluna 1 — lotes */}
      {!loteFixo && (
        <aside className="emm-col emm-col-lotes">
          <div className="emm-col-head">
            <div>
              <h3>Por lote</h3>
              <span className="emm-hint">{lotesVisiveis.length} lote(s) com respostas</span>
            </div>
            <button className="emm-btn-ghost-sm" onClick={() => refetch()} disabled={isFetching}>
              <FaSync className={isFetching ? 'emm-spin' : ''} />
            </button>
          </div>

          <div className="emm-search-box">
            <FaSearch />
            <input
              placeholder="Pesquisar lote, contacto ou mensagem…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="emm-col-lista">
            {lotesVisiveis.length === 0 && (
              <div className="emm-empty">
                <FaEnvelopeOpenText />
                <p>Nenhuma mensagem recebida ainda.</p>
              </div>
            )}
            {lotesVisiveis.map((l) => (
              <button
                key={l.lote_id}
                className={`emm-lote-item${loteAtivo === l.lote_id ? ' active' : ''}`}
                onClick={() => {
                  setLoteAtivo(l.lote_id);
                  setContactoAtivo(null);
                }}
              >
                <div className="emm-lote-item-top">
                  <FaLayerGroup />
                  <span className="emm-lote-item-nome">{l.nome_lote}</span>
                  {l.naoLidas > 0 && <span className="emm-unread-badge">{l.naoLidas}</span>}
                </div>
                <div className="emm-lote-item-meta">
                  <span>{l.contactos.size} contacto(s)</span>
                  <span>{l.total} mensagem(ns)</span>
                  <span>{formatDateTime(l.ultima?.timestamp)}</span>
                </div>
              </button>
            ))}
          </div>
        </aside>
      )}

      {/* Coluna 2 — contactos do lote */}
      <aside className="emm-col emm-col-contactos">
        <div className="emm-col-head">
          <div>
            <h3>Contactos</h3>
            <span className="emm-hint">
              {loteSelecionado ? loteSelecionado.nome_lote : 'Seleccione um lote'}
            </span>
          </div>
          {loteFixo && (
            <button className="emm-btn-ghost-sm" onClick={() => refetch()} disabled={isFetching}>
              <FaSync className={isFetching ? 'emm-spin' : ''} />
            </button>
          )}
        </div>

        <div className="emm-col-lista">
          {!loteSelecionado && (
            <div className="emm-empty">
              <FaLayerGroup />
              <p>Escolha um lote à esquerda.</p>
            </div>
          )}
          {loteSelecionado && contactos.length === 0 && (
            <div className="emm-empty">
              <FaEnvelopeOpenText />
              <p>Sem respostas neste lote.</p>
            </div>
          )}
          {contactos.map((c) => (
            <button
              key={c.from_number}
              className={`emm-contacto-item${contactoAtivo === c.from_number ? ' active' : ''}`}
              onClick={() => abrirContacto(c.from_number)}
            >
              <div className="emm-avatar">{(c.nome_contacto || c.from_number || '?')[0]?.toUpperCase()}</div>
              <div className="emm-contacto-info">
                <div className="emm-contacto-top">
                  <span className="emm-contacto-nome">{c.nome_contacto}</span>
                  <span className="emm-contacto-hora">{formatDateTime(c.ultima?.timestamp)}</span>
                </div>
                <p className="emm-contacto-preview">{c.ultima?.content || `[${c.ultima?.type}]`}</p>
              </div>
              {c.naoLidas > 0 && <span className="emm-unread-badge">{c.naoLidas}</span>}
            </button>
          ))}
        </div>
      </aside>

      {/* Coluna 3 — conversa */}
      <section className="emm-col emm-col-chat">
        {!contacto ? (
          <div className="emm-empty emm-empty-chat">
            <FaEnvelopeOpenText />
            <p>Seleccione um contacto para ver a conversa.</p>
          </div>
        ) : (
          <>
            <div className="emm-chat-header">
              <div className="emm-chat-header-info">
                <button className="emm-btn-link emm-only-mobile" onClick={() => setContactoAtivo(null)}>
                  <FaArrowLeft />
                </button>
                <div>
                  <h4>{contacto.nome_contacto}</h4>
                  <span className="emm-hint">{contacto.from_number}</span>
                </div>
              </div>
              <div className="emm-chat-header-actions">
                <button className="emm-btn-ghost-sm" onClick={responder} title="Enviar mensagem a este contacto">
                  <FaPaperPlane /> Enviar mensagem
                </button>
                <button className="emm-icon-btn" onClick={apagarConversa} title="Apagar conversa">
                  <FaTrash />
                </button>
              </div>
            </div>

            <div className="emm-chat-body">
              {chat.map((m) => (
                <div key={m.id} className="emm-chat-bubble">
                  {m.type === 'image' && m.media_url ? (
                    <img src={m.media_url} alt="Imagem recebida" className="emm-chat-media" />
                  ) : m.type === 'audio' && m.media_url ? (
                    <audio controls src={m.media_url} />
                  ) : m.type === 'video' && m.media_url ? (
                    <video controls src={m.media_url} className="emm-chat-media" />
                  ) : (
                    <p>{m.content}</p>
                  )}
                  <span className="emm-chat-time">
                    {formatDateTime(m.timestamp)} {m.lida && <FaCheck className="emm-read-icon" />}
                  </span>
                </div>
              ))}
            </div>
          </>
        )}
      </section>
    </div>
  );
};

export default MensagensRecebidas;
