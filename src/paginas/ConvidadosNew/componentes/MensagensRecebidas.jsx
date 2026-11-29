import { useState, useMemo, useRef, useEffect } from "react";
import { toast } from "react-toastify";
import {
  FaSearch, FaTrash, FaTimes, FaEnvelope, FaSync,
  FaComment, FaWhatsapp, FaMicrophone, FaImage,
  FaVideo, FaPaperclip, FaUser, FaChevronLeft,
  FaPaperPlane, FaRegClock, FaLock, FaCheck, FaCheckDouble, FaExclamationCircle
} from "react-icons/fa";
import { motion, AnimatePresence } from "framer-motion";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { fonteCliente } from "../../../services/mensagensFonte";
import "./MensagensRecebidas.css";

/** Número só com dígitos (as mensagens recebidas e as enviadas juntam-se por número). */
const digitos = (n) => String(n || "").replace(/\D/g, "");

/** "5 h 12 min", "38 min" */
function tempoAte(iso, agora) {
  const ms = new Date(iso).getTime() - agora;
  if (ms <= 0) return null;
  const min = Math.ceil(ms / 60000);
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h === 0) return `${m} min`;
  return m ? `${h} h ${m} min` : `${h} h`;
}

function getInitials(name) {
  if (!name) return null;
  const parts = name.trim().split(" ");
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function formatTime(timestamp, locale) {
  return new Date(timestamp).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" });
}

function formatDateDivider(timestamp, locale) {
  return new Date(timestamp).toLocaleDateString(locale, { day: "2-digit", month: "long", year: "numeric" });
}

function isSameDay(a, b) {
  const da = new Date(a), db = new Date(b);
  return da.getFullYear() === db.getFullYear() && da.getMonth() === db.getMonth() && da.getDate() === db.getDate();
}

const AVATAR_COLORS = [
  { bg: "#FAEEDA", color: "#633806" },
  { bg: "#E1F5EE", color: "#085041" },
  { bg: "#EEEDFE", color: "#26215C" },
  { bg: "#FAECE7", color: "#4A1B0C" },
  { bg: "#EAF3DE", color: "#173404" },
  { bg: "#FBEAF0", color: "#4B1528" },
];

function getAvatarColor(str) {
  if (!str) return AVATAR_COLORS[0];
  let hash = 0;
  for (let i = 0; i < str.length; i++) hash = str.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

/**
 * Conversas com os convidados (WhatsApp): o que escreveram e as respostas livres, que só se podem
 * mandar até 24 h depois da última mensagem do convidado. Serve o cliente (painel) e a equipa
 * (admin): `fonte` traz a ligação ao servidor de cada um; `compacto` põe a lista e a conversa uma
 * de cada vez (painel lateral estreito).
 */
export default function MensagensRecebidas({ eventoId, language, fonte = fonteCliente, compacto = false }) {
  const [searchMensagens, setSearchMensagens] = useState("");
  const [selectedContact, setSelectedContact] = useState(null);
  const [mobileShowChat, setMobileShowChat] = useState(false);
  const messagesEndRef = useRef(null);
  const qc = useQueryClient();

  // novas mensagens e estados (entregue, lida) chegam pelo webhook: a caixa vai-se atualizando
  const kRecebidas = [fonte.chave, "mensagensRecebidas", eventoId];
  const kLivres = [fonte.chave, "mensagensLivres", eventoId];
  const { data: mensagens = [], refetch, isFetching } = useQuery({
    queryKey: kRecebidas, queryFn: () => fonte.recebidas(eventoId), enabled: !!eventoId, refetchInterval: 30000,
  });
  const { data: livres, refetch: refetchLivres } = useQuery({
    queryKey: kLivres, queryFn: () => fonte.livres(eventoId), enabled: !!eventoId, refetchInterval: 30000,
  });
  const { mutateAsync: deleteMensagens, isPending: deletingMensagens } = useMutation({
    mutationFn: ({ ids }) => fonte.apagar(eventoId, ids),
    onSuccess: () => qc.invalidateQueries({ queryKey: kRecebidas }),
  });
  const envio = useMutation({
    mutationFn: ({ numero, texto }) => fonte.enviar(eventoId, numero, texto),
    onSettled: () => qc.invalidateQueries({ queryKey: kLivres }),
  });
  // relógio da janela de 24 h
  const [agora, setAgora] = useState(() => Date.now());
  useEffect(() => { const id = setInterval(() => setAgora(Date.now()), 30000); return () => clearInterval(id); }, []);

  const t = {
    title:             language === "pt" ? "Mensagens Recebidas"                          : "Received Messages",
    messages:          language === "pt" ? "mensagens"                                    : "messages",
    refresh:           language === "pt" ? "Atualizar"                                    : "Refresh",
    refreshing:        language === "pt" ? "Atualizando..."                               : "Refreshing...",
    searchPlaceholder: language === "pt" ? "Pesquisar contacto..."                        : "Search contact...",
    deleteContact:     language === "pt" ? "Apagar conversa"                              : "Delete conversation",
    deleting:          language === "pt" ? "Apagando..."                                  : "Deleting...",
    confirmDelete:     (n) => language === "pt"
      ? `Tem certeza que deseja apagar ${n} mensagem(ns)? Esta ação não pode ser desfeita.`
      : `Are you sure you want to delete ${n} message(s)? This action cannot be undone.`,
    deleteSuccess:     language === "pt" ? "Mensagens apagadas com sucesso!"              : "Messages deleted successfully!",
    deleteError:       language === "pt" ? "Erro ao apagar mensagens"                     : "Error deleting messages",
    emptyTitle:        language === "pt" ? "Nenhuma mensagem recebida"                    : "No messages received",
    emptyDesc:         language === "pt" ? "As mensagens dos seus convidados aparecerão aqui." : "Your guests' messages will appear here.",
    noResultsTitle:    language === "pt" ? "Nenhum resultado encontrado"                  : "No results found",
    noResultsDesc:     language === "pt" ? "Tente ajustar a pesquisa."                    : "Try adjusting your search.",
    anonymous:         language === "pt" ? "Anónimo"                                      : "Anonymous",
    selectContact:     language === "pt" ? "Selecione um contacto"                        : "Select a contact",
    selectContactDesc: language === "pt" ? "Escolha uma conversa na lista à esquerda."    : "Choose a conversation from the list on the left.",
    clickToEnlarge:    language === "pt" ? "Clique para ampliar"                          : "Click to enlarge",
    clickToPlay:       language === "pt" ? "Clique para reproduzir"                       : "Click to play",
    audioNotSupported: language === "pt" ? "Seu navegador não suporta áudio."             : "Your browser does not support audio.",
    openDocument:      language === "pt" ? "Abrir Documento"                              : "Open Document",
    back:              language === "pt" ? "Voltar"                                       : "Back",
    contacts:          language === "pt" ? "contactos"                                    : "contacts",
    replyPlaceholder:  language === "pt" ? "Escreva uma resposta…"                        : "Write a reply…",
    send:              language === "pt" ? "Enviar"                                       : "Send",
    sending:           language === "pt" ? "A enviar…"                                    : "Sending…",
    windowOpen:        (t) => language === "pt" ? `Pode responder com texto livre · a janela fecha em ${t}` : `You can reply freely · the window closes in ${t}`,
    windowShort:       (t) => language === "pt" ? `fecha em ${t}` : `closes in ${t}`,
    windowClosed:      language === "pt"
      ? "A janela de 24 h fechou. Só pode voltar a responder com texto livre quando o convidado escrever de novo."
      : "The 24-hour window has closed. You can reply freely again once the guest writes again.",
    limitReached:      (d) => language === "pt"
      ? `Chegou-se ao limite mensal de mensagens livres. Volta a ser possível a ${d}.`
      : `The monthly limit of free-form messages has been reached. Sending resumes on ${d}.`,
    sendError:         language === "pt" ? "Não foi possível enviar a mensagem."          : "Could not send the message.",
    byTeam:            language === "pt" ? "Equipa Limintso"                              : "Limintso team",
    byClient:          language === "pt" ? "Cliente"                                      : "Client",
    failed:            language === "pt" ? "Não entregue"                                 : "Not delivered",
    hint:              language === "pt" ? "Enter envia · Shift+Enter muda de linha"      : "Enter sends · Shift+Enter for a new line",
  };

  const locale = language === "pt" ? "pt-PT" : "en-GB";

  const contactsMap = useMemo(() => {
    const map = {};
    const sorted = [...mensagens].sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
    sorted.forEach(msg => {
      const key = digitos(msg.from_number);
      if (!map[key]) {
        map[key] = {
          chave: key,
          from_number: msg.from_number,
          nome_convidado: msg.nome_convidado,
          messages: [],
          lastMessage: msg,
          unread: 0,
        };
      }
      map[key].messages.push(msg);
      map[key].lastMessage = msg;
    });
    // as respostas livres entram na conversa do número a que foram (só nas conversas que existem)
    for (const l of livres?.enviadas ?? []) {
      const c = map[l.para_numero];
      if (!c) continue;
      const m = { id: `l${l.id}`, type: "text", content: l.conteudo, timestamp: l.created_at, enviada: true, estado: l.estado, enviado_por: l.enviado_por };
      c.messages.push(m);
      if (new Date(m.timestamp) >= new Date(c.lastMessage.timestamp)) c.lastMessage = m;
    }
    return map;
  }, [mensagens, livres]);

  const contacts = useMemo(() => {
    return Object.values(contactsMap)
      .sort((a, b) => new Date(b.lastMessage.timestamp) - new Date(a.lastMessage.timestamp))
      .filter(c => {
        const q = searchMensagens.toLowerCase();
        return (
          (c.nome_convidado || "").toLowerCase().includes(q) ||
          (c.from_number || "").includes(q) ||
          c.messages.some(m => (m.content || "").toLowerCase().includes(q))
        );
      });
  }, [contactsMap, searchMensagens]);

  const chatMessages = useMemo(() => {
    if (!selectedContact) return [];
    return (contactsMap[selectedContact]?.messages || [])
      .slice()
      .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
  }, [selectedContact, contactsMap]);

  const selectedContactData = selectedContact ? contactsMap[selectedContact] : null;

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [chatMessages]);


  const handleSelectContact = (number) => {
    setSelectedContact(number);
    setMobileShowChat(true);
  };

  const fechaEm = selectedContact ? livres?.janelas?.[selectedContact] ?? null : null;
  const janelaAberta = !!fechaEm && new Date(fechaEm).getTime() > agora;
  const bloqueado = !!livres?.limite?.bloqueado;
  const renova = livres?.limite?.renova
    ? new Date(livres.limite.renova).toLocaleDateString(locale, { day: "numeric", month: "long" })
    : "";

  const enviarResposta = async (texto) => {
    if (!selectedContact) return false;
    try {
      await envio.mutateAsync({ numero: selectedContact, texto });
      return true;
    } catch (e) {
      const d = e?.response?.data;
      toast.error((language === "pt" ? d?.message_pt : d?.message_en) || d?.error || t.sendError);
      refetchLivres();
      return false;
    }
  };

  const handleDeleteConversation = async () => {
    if (!selectedContact) return;
    // as respostas enviadas ficam registadas (contam para o limite do mês): apagam-se as recebidas
    const ids = chatMessages.filter(m => !m.enviada).map(m => m.id);
    if (!window.confirm(t.confirmDelete(ids.length))) return;
    try {
      await deleteMensagens({ eventoId, ids });
      setSelectedContact(null);
      setMobileShowChat(false);
      toast.success(t.deleteSuccess);
    } catch {
      toast.error(t.deleteError);
    }
  };

  const getMessagePreview = (msg) => {
    if (msg.type === "text") return msg.content || "";
    if (msg.type === "image") return "📷 " + (language === "pt" ? "Imagem" : "Image");
    if (msg.type === "audio") return "🎤 " + (language === "pt" ? "Áudio" : "Audio");
    if (msg.type === "video") return "🎥 " + (language === "pt" ? "Vídeo" : "Video");
    if (msg.type === "document") return "📎 " + (language === "pt" ? "Documento" : "Document");
    return "";
  };

  const getTypeIcon = (type) => {
    if (type === "text")     return <FaComment />;
    if (type === "image")    return <FaImage />;
    if (type === "audio")    return <FaMicrophone />;
    if (type === "video")    return <FaVideo />;
    if (type === "document") return <FaPaperclip />;
    return null;
  };

  return (
    <div className={`mc-container${compacto ? " mc-compacto" : ""}`}>
      <div className={`mc-sidebar ${mobileShowChat ? "mc-sidebar--hidden" : ""}`}>
        <div className="mc-sidebar-header">
          <div className="mc-sidebar-top">
            <div className="mc-sidebar-title-row">
              <div className="mc-sidebar-icon"><FaEnvelope /></div>
              <div>
                <h3 className="mc-sidebar-title">{t.title}</h3>
                <span className="mc-badge mc-badge--total">{contacts.length} {t.contacts}</span>
              </div>
            </div>
            <button className="mc-btn-refresh" onClick={() => refetch()} disabled={isFetching}>
              <FaSync className={isFetching ? "mc-spin" : ""} />
              {isFetching ? t.refreshing : t.refresh}
            </button>
          </div>
          <div className="mc-search-box">
            <FaSearch className="mc-search-icon" />
            <input
              type="text"
              placeholder={t.searchPlaceholder}
              value={searchMensagens}
              onChange={(e) => setSearchMensagens(e.target.value)}
              className="mc-search-input"
            />
            {searchMensagens && (
              <button className="mc-search-clear" onClick={() => setSearchMensagens("")}>
                <FaTimes />
              </button>
            )}
          </div>
        </div>

        <div className="mc-contacts-list">
          {mensagens.length === 0 ? (
            <div className="mc-empty">
              <FaEnvelope className="mc-empty-icon" />
              <h4>{t.emptyTitle}</h4>
              <p>{t.emptyDesc}</p>
            </div>
          ) : contacts.length === 0 ? (
            <div className="mc-empty">
              <FaSearch className="mc-empty-icon" />
              <h4>{t.noResultsTitle}</h4>
              <p>{t.noResultsDesc}</p>
            </div>
          ) : (
            contacts.map(contact => {
              const initials = getInitials(contact.nome_convidado);
              const avatarColor = getAvatarColor(contact.from_number);
              const isActive = selectedContact === contact.chave;
              const preview = (contact.lastMessage.enviada ? "↪ " : "") + getMessagePreview(contact.lastMessage);
              const time = formatTime(contact.lastMessage.timestamp, locale);
              const fecha = livres?.janelas?.[contact.chave];
              const resta = fecha ? tempoAte(fecha, agora) : null;

              return (
                <motion.div
                  key={contact.chave}
                  className={`mc-contact-item ${isActive ? "mc-contact-item--active" : ""}`}
                  onClick={() => handleSelectContact(contact.chave)}
                  whileHover={{ backgroundColor: isActive ? undefined : "var(--color-background-secondary)" }}
                  layout
                >
                  <div
                    className="mc-avatar"
                    style={{ background: avatarColor.bg, color: avatarColor.color }}
                  >
                    {initials || <FaUser />}
                  </div>
                  <div className="mc-contact-info">
                    <div className="mc-contact-name">
                      {contact.nome_convidado || t.anonymous}
                    </div>
                    <div className="mc-contact-preview">{preview}</div>
                  </div>
                  <div className="mc-contact-meta">
                    <span className="mc-contact-time">{time}</span>
                    {resta
                      ? <span className="mc-janela-chip" title={t.windowOpen(resta)}><FaRegClock /> {resta}</span>
                      : <span className="mc-contact-count">{contact.messages.length}</span>}
                  </div>
                </motion.div>
              );
            })
          )}
        </div>
      </div>

      <div className={`mc-chat ${mobileShowChat ? "mc-chat--visible" : ""}`}>
        {!selectedContact ? (
          <div className="mc-chat-empty">
            <FaEnvelope className="mc-chat-empty-icon" />
            <h4>{t.selectContact}</h4>
            <p>{t.selectContactDesc}</p>
          </div>
        ) : (
          <>
            <div className="mc-chat-header">
              <button className="mc-btn-back" onClick={() => { setMobileShowChat(false); }}>
                <FaChevronLeft />
              </button>
              <div
                className="mc-avatar mc-avatar--sm"
                style={{
                  background: getAvatarColor(selectedContactData?.from_number).bg,
                  color: getAvatarColor(selectedContactData?.from_number).color,
                }}
              >
                {getInitials(selectedContactData?.nome_convidado) || <FaUser />}
              </div>
              <div className="mc-chat-header-info">
                <div className="mc-chat-header-name">
                  {selectedContactData?.nome_convidado || t.anonymous}
                </div>
                <div className="mc-chat-header-number">
                  <FaWhatsapp className="mc-whatsapp-icon" />
                  {selectedContactData?.from_number}
                </div>
              </div>
              <button
                className="mc-btn-delete"
                onClick={handleDeleteConversation}
                disabled={deletingMensagens}
              >
                <FaTrash />
                <span>{deletingMensagens ? t.deleting : t.deleteContact}</span>
              </button>
            </div>

            <div className="mc-messages-area">
              <AnimatePresence initial={false}>
                {chatMessages.map((msg, index) => {
                  const showDivider = index === 0 || !isSameDay(chatMessages[index - 1].timestamp, msg.timestamp);

                  return (
                    <div key={msg.id}>
                      {showDivider && (
                        <div className="mc-day-divider">
                          <span>{formatDateDivider(msg.timestamp, locale)}</span>
                        </div>
                      )}
                      <motion.div
                        className={`mc-msg-row${msg.enviada ? " mc-msg-row--enviada" : ""}`}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.18 }}
                      >
                        {msg.type !== "text" && (
                          <div className="mc-type-badge">
                            {getTypeIcon(msg.type)}
                          </div>
                        )}

                        {msg.type === "text" && (
                          <div className={`mc-bubble${msg.enviada ? " mc-bubble--enviada" : ""}${msg.estado === "failed" ? " mc-bubble--falhou" : ""}`}>{msg.content}</div>
                        )}
                        {msg.type === "image" && msg.media_url && (
                          <div className="mc-bubble mc-bubble--media">
                            <a href={msg.media_url} target="_blank" rel="noopener noreferrer">
                              <img src={msg.media_url} alt={t.clickToEnlarge} className="mc-media-image" />
                            </a>
                            <span className="mc-media-hint">{t.clickToEnlarge}</span>
                          </div>
                        )}
                        {msg.type === "audio" && msg.media_url && (
                          <div className="mc-bubble mc-bubble--media">
                            <audio controls >
                              <source src={msg.media_url} />
                              {t.audioNotSupported}
                            </audio>
                          </div>
                        )}
                        {msg.type === "video" && msg.media_url && (
                          <div className="mc-bubble mc-bubble--media">
                            <video controls className="mc-media-video">
                              <source src={msg.media_url} />
                            </video>
                            <span className="mc-media-hint">{t.clickToPlay}</span>
                          </div>
                        )}
                        {msg.type === "document" && msg.media_url && (
                          <a
                            href={msg.media_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mc-doc-link"
                          >
                            <FaPaperclip /> {t.openDocument}
                          </a>
                        )}

                        <div className="mc-msg-time">
                          {msg.enviada && (msg.enviado_por === "equipa" ? fonte.chave === "cliente" : fonte.chave !== "cliente") && (
                            <span className="mc-msg-autor">{msg.enviado_por === "equipa" ? t.byTeam : t.byClient} · </span>
                          )}
                          {formatTime(msg.timestamp, locale)}
                          {msg.enviada && <EstadoEnvio estado={msg.estado} falhou={t.failed} />}
                        </div>
                      </motion.div>
                    </div>
                  );
                })}
              </AnimatePresence>
              <div ref={messagesEndRef} />
            </div>

            <CaixaResposta
              key={selectedContact}
              t={t}
              aberta={janelaAberta}
              resta={janelaAberta ? tempoAte(fechaEm, agora) : null}
              bloqueado={bloqueado}
              renova={renova}
              aEnviar={envio.isPending}
              onEnviar={enviarResposta}
            />
          </>
        )}
      </div>
    </div>
  );
}

/** Visto(s) como no WhatsApp: enviada, entregue, lida; ou não entregue. */
function EstadoEnvio({ estado, falhou }) {
  if (estado === "failed") return <span className="mc-estado mc-estado--falhou" title={falhou}><FaExclamationCircle /> {falhou}</span>;
  if (estado === "read") return <span className="mc-estado mc-estado--lida" aria-label="lida"><FaCheckDouble /></span>;
  if (estado === "delivered") return <span className="mc-estado" aria-label="entregue"><FaCheckDouble /></span>;
  return <span className="mc-estado" aria-label="enviada"><FaCheck /></span>;
}

/**
 * Resposta livre: só com a janela de 24 h aberta e enquanto o mês não chegou ao limite. Enter
 * envia; Shift+Enter muda de linha.
 */
function CaixaResposta({ t, aberta, resta, bloqueado, renova, aEnviar, onEnviar }) {
  const [texto, setTexto] = useState("");
  const pode = aberta && !bloqueado;
  const enviar = async () => {
    const v = texto.trim();
    if (!v || !pode || aEnviar) return;
    if (await onEnviar(v)) setTexto("");
  };
  return (
    <div className={`mc-resposta${pode ? "" : " mc-resposta--fechada"}`}>
      <div className={`mc-janela${pode ? "" : " mc-janela--fechada"}`} role="status">
        {bloqueado ? <><FaLock /> {t.limitReached(renova)}</>
          : aberta ? <><FaRegClock /> {t.windowOpen(resta)}</>
          : <><FaLock /> {t.windowClosed}</>}
      </div>
      {pode && (
        <div className="mc-resposta-linha">
          <textarea
            className="mc-resposta-texto"
            value={texto}
            rows={1}
            maxLength={4096}
            placeholder={t.replyPlaceholder}
            aria-label={t.replyPlaceholder}
            onChange={(e) => setTexto(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); enviar(); } }}
          />
          <button className="mc-resposta-enviar" onClick={enviar} disabled={!texto.trim() || aEnviar} aria-label={t.send} title={t.hint}>
            <FaPaperPlane /> <span>{aEnviar ? t.sending : t.send}</span>
          </button>
        </div>
      )}
    </div>
  );
}
