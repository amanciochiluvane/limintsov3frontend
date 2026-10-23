import { useState, useEffect } from "react";
import axios from "axios";
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { 
  FaSearch, FaEdit, FaPaperPlane, FaPaperclip, FaTrash, 
  FaPlus, FaFilter, FaFilePdf, FaUsers, FaChair, 
  FaUtensils, FaDownload, FaTimes, FaEnvelope, FaSync, FaComment,FaWhatsapp,FaMicrophone,FaImage,FaVideo
} from "react-icons/fa";
import { motion, AnimatePresence } from "framer-motion";
import "./Convidados.css";
import "./suspensos.css";
import FormConvidados from "../DadosCasamento/FormConvidados";
import GenerateGuestPDFs, { generateSingleGuestPDF } from "./GenerateGuestPDFs";
import ExportGuestsPDF from "./ExportGuestsPDF";
import TableSeatingMap from "./TableSeatingMap";
import GuestRestrictions from "./GuestRestrictions";

export default function Convidados() {
  const [filter, setFilter] = useState("Todos"); 
  const [search, setSearch] = useState("");
  const [showAddPopup, setShowAddPopup] = useState(false);
  const [showEditPopup, setShowEditPopup] = useState(false);
  const [showSiteUrlWarning, setShowSiteUrlWarning] = useState(false);
  const [showDeleteAllPopup, setShowDeleteAllPopup] = useState(false);
  const [editingGuest, setEditingGuest] = useState(null);
  const [loading, setLoading] = useState(false);
  const [eventoId, setEventoId] = useState(null);
  const [tipoEvento, setTipoEvento] = useState("");
  const [siteUrl, setSiteUrl] = useState(null);
  const [hasInviteFeature, setHasInviteFeature] = useState(true);
  const [guests, setGuests] = useState([]);
  const [showAllColumns, setShowAllColumns] = useState(true);
  const [selectedGuests, setSelectedGuests] = useState([]);
  const [sortConfig, setSortConfig] = useState({ key: 'mesa', direction: 'asc' });
  const [pagination, setPagination] = useState({ page: 1, limit: 50, total: 0, totalPages: 0 });
  
// 1. Adicione este novo estado no topo do componente (junto com os outros useState)
const [stats, setStats] = useState({
  totalConvites: 0,        // ← novo: número total de linhas/convites
  totalPessoas: 0,         // ← novo: soma real de pessoas (validade)
  confirmados: 0,
  rejeitados: 0,
  pendentes: 0,
  sent: 0,
  delivered: 0,
  failed: 0,
  read: 0,
});
  const [evento, setEvento] = useState(null);
  const [guestsPerPage, setGuestsPerPage] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);
  const [activeTab, setActiveTab] = useState('gestaoConvidados');
  const [showWhatsappDisabledPopup, setShowWhatsappDisabledPopup] = useState(false);
  
const [mensagens, setMensagens] = useState([]);
const [searchMensagens, setSearchMensagens] = useState("");
const [selectedMensagens, setSelectedMensagens] = useState([]);
const [selectAllMensagens, setSelectAllMensagens] = useState(false);
const [deletingMensagens, setDeletingMensagens] = useState(false);

const filteredMensagens = mensagens.filter(msg => {
  const searchLower = searchMensagens.toLowerCase();
  const nome = (msg.nome_convidado || '').toLowerCase();
  const numero = msg.from_number || '';
  const conteudo = (msg.content || '').toLowerCase();

  return (
    nome.includes(searchLower) ||
    numero.includes(searchLower) ||
    conteudo.includes(searchLower)
  );
});

 const handleCopyConvidadoUrl = async (guest) => {
  // Se já tiver o short_url no objeto (caso tenha sido enviado antes), usa direto
  if (guest.short_url) {
    try {
      await navigator.clipboard.writeText(guest.short_url);
      toast.success(`Link do convite de ${guest.nome} copiado!`);
      return;
    } catch (err) {
      toast.error("Erro ao copiar link.");
      return;
    }
  }

  // Se não tiver → cria na hora
  setLoading(true);
  const url = await handleGetOrCreateConviteUrl(guest);

  setLoading(false);

  if (url) {
    try {
      await navigator.clipboard.writeText(url);
      toast.success(`Link do convite de ${guest.nome} gerado e copiado!`);
      // Atualiza o guest localmente para evitar recarregar tudo
      setGuests(prev => prev.map(g => 
        g.id === guest.id ? { ...g, short_url: url } : g
      ));
    } catch (err) {
      toast.error("Erro ao copiar o link gerado.");
    }
  }
};

  // Nova função: pega ou cria o convite URL dinamicamente
const handleGetOrCreateConviteUrl = async (guest) => {
  if (!siteUrl) {
    toast.error("O site do evento ainda não está disponível. Aguarde até que esteja pronto.");
    return null;
  }

  try {
    const token = sessionStorage.getItem('token');
    const response = await axios.get(
      `${import.meta.env.VITE_APP_BACKEND_URL}/api/convidados/${eventoId}/convidados/${guest.id}/convite-url`,
      { headers: { Authorization: `Bearer ${token}` } }
    );

    return response.data.convite_url;
  } catch (error) {
    console.error("Erro ao gerar link do convite:", error);
    toast.error("Erro ao gerar o link do convite. Tente novamente.");
    return null;
  }
};

  const handleSelectGuest = (guestId) => {
    setSelectedGuests((prev) =>
      prev.includes(guestId)
        ? prev.filter((id) => id !== guestId)
        : [...prev, guestId]
    );
  };

  const handleDeselectAll = () => {
    setSelectedGuests([]);
    toast.info("Todos os convidados foram desselecionados.");
  };

  const toggleColumns = () => {
    setShowAllColumns(!showAllColumns);
  };

  const handleSelectAll = () => {
    if (selectedGuests.length === filteredGuests.length) {
      setSelectedGuests([]);
    } else {
      setSelectedGuests(filteredGuests.map((guest) => guest.id));
    }
  };

  useEffect(() => {
    const fetchEventoData = async () => {
      try {
        setLoading(true);
        const token = sessionStorage.getItem('token');
        if (!token) {
          toast.error('Por favor, faça login novamente');
          return;
        }

        const eventoResponse = await axios.get(`${import.meta.env.VITE_APP_BACKEND_URL}/api/eventos`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (eventoResponse.data) {
          setEventoId(eventoResponse.data.id);
          setTipoEvento(eventoResponse.data.tipo_evento || "");
          setSiteUrl(eventoResponse.data.site_url || null);
          setEvento(eventoResponse.data);

          const pacoteId = eventoResponse.data.pacote_id;
          if (pacoteId) {
            const pacoteResponse = await axios.get(
              `${import.meta.env.VITE_APP_BACKEND_URL}/api/pacotes/${pacoteId}`,
              { headers: { Authorization: `Bearer ${token}` } }
            );
            const funcionalidades = pacoteResponse.data.funcionalidades || [];
            const hasInvites = funcionalidades.some(f =>
              f.includes('Enviar convites') || f.includes('Convites digitais')
            );
            setHasInviteFeature(hasInvites);
          }
        }

        const guestsResponse = await axios.get(`${import.meta.env.VITE_APP_BACKEND_URL}/api/convidados/${eventoResponse.data.id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        const sortedGuests = [...guestsResponse.data].sort((a, b) => 
          (a.mesa_name || '').localeCompare(b.mesa_name || '') * (sortConfig.direction === 'asc' ? 1 : -1)
        );
        setGuests(sortedGuests);
        updateStats(sortedGuests);
      } catch (error) {
        toast.error("Erro ao carregar dados do evento ou convidados");
      } finally {
        setLoading(false);
      }
    };

    fetchEventoData();
  }, []);

 const updateStats = (guestsList) => {
  const totalConvites = guestsList.length;

  const totalPessoas = guestsList.reduce((acc, guest) => {
    return acc + (parseInt(guest.validade) || 1);
  }, 0);

  const confirmados = guestsList.filter((g) => g.status === "Confirmado").length;
  const rejeitados = guestsList.filter((g) => g.status === "Rejeitado").length;
  const pendentes = guestsList.filter((g) => g.status === "Pendente").length;

  const sent = guestsList.filter((g) => g.whatsapp_message_status === "sent").length;
  const delivered = guestsList.filter((g) => g.whatsapp_message_status === "delivered").length;
  const failed = guestsList.filter((g) => g.whatsapp_message_status === "failed").length;
  const read = guestsList.filter((g) => g.whatsapp_message_status === "read").length;

  setStats({
    totalConvites,
    totalPessoas,
    confirmados,
    rejeitados,
    pendentes,
    sent,
    delivered,
    failed,
    read,
  });
};

  const handleSort = (key) => {
    setSortConfig((prevConfig) => {
      if (prevConfig.key === key && prevConfig.direction === 'asc') {
        return { key, direction: 'desc' };
      }
      return { key, direction: 'asc' };
    });

    setGuests((prevGuests) => {
      const sortedGuests = [...prevGuests].sort((a, b) => {
        if (key === 'nome') {
          return a.nome.localeCompare(b.nome) * (sortConfig.direction === 'asc' ? 1 : -1);
        } else if (key === 'contacto') {
          return (a.contacto || '').localeCompare(b.contacto || '') * (sortConfig.direction === 'asc' ? 1 : -1);
        } else if (key === 'mesa') {
          return (a.mesa_name || '').localeCompare(b.mesa_name || '') * (sortConfig.direction === 'asc' ? 1 : -1);
        } else if (key === 'validade') {
          return ((a.validade || 0) - (b.validade || 0)) * (sortConfig.direction === 'asc' ? 1 : -1);
        } else if (key === 'convite_enviado') {
          return ((a.convite_enviado ? 1 : 0) - (b.convite_enviado ? 1 : 0)) * (sortConfig.direction === 'asc' ? 1 : -1);
        } else if (key === 'status') {
          return (a.status || '').localeCompare(b.status || '') * (sortConfig.direction === 'asc' ? 1 : -1);
        } else if (key === 'whatsapp_message_status') {
          return (a.whatsapp_message_status || '').localeCompare(b.whatsapp_message_status || '') * (sortConfig.direction === 'asc' ? 1 : -1);
        }
        return 0;
      });
      return sortedGuests;
    });
    setCurrentPage(1);
  };

  const getSortIcon = (key) => {
    if (sortConfig.key !== key) {
      return (
        <svg className="sort-icon" width="12" height="12" viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M3 4L6 2L9 4" stroke="#666" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          <path d="M3 8L6 10L9 8" stroke="#666" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      );
    }
    return sortConfig.direction === 'asc' ? (
      <svg className="sort-icon" width="12" height="12" viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M3 8L6 5L9 8" stroke="#E9BE5D" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    ) : (
      <svg className="sort-icon" width="12" height="12" viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M3 4L6 7L9 4" stroke="#E9BE5D" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    );
  };

  const handleEditClick = (guest) => {
    setEditingGuest({ ...guest });
    setShowEditPopup(true);
  };

  const handleSaveEdit = async () => {
    try {
      setLoading(true);
      const token = sessionStorage.getItem('token');
      await axios.put(
        `${import.meta.env.VITE_APP_BACKEND_URL}/api/convidados/${editingGuest.id}`,
        editingGuest,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      await fetchGuests();
      toast.success("Convidado atualizado com sucesso!");
      setShowEditPopup(false);
    } catch (error) {
      toast.error(error.response?.data?.error || "Erro ao atualizar convidado");
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteGuest = async (id) => {
    try {
      setLoading(true);
      const token = sessionStorage.getItem('token');
      await axios.delete(`${import.meta.env.VITE_APP_BACKEND_URL}/api/convidados/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const updatedGuests = guests.filter((g) => g.id !== id);
      setGuests(updatedGuests);
      setSelectedGuests(selectedGuests.filter((selectedId) => selectedId !== id));
      updateStats(updatedGuests);
      toast.success("Convidado removido com sucesso!");
    } catch (error) {
      toast.error(error.response?.data?.error || "Erro ao remover convidado");
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteSelectedGuests = async () => {
    if (selectedGuests.length === 0) {
      toast.warning("Nenhum convidado selecionado para apagar.");
      return;
    }
    if (!window.confirm(`Tem certeza que deseja remover ${selectedGuests.length} convidado(s)?`)) {
      return;
    }
    try {
      setLoading(true);
      const token = sessionStorage.getItem('token');
      for (const id of selectedGuests) {
        await axios.delete(`${import.meta.env.VITE_APP_BACKEND_URL}/api/convidados/${id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
      }
      const updatedGuests = guests.filter((g) => !selectedGuests.includes(g.id));
      setGuests(updatedGuests);
      setSelectedGuests([]);
      updateStats(updatedGuests);
      toast.success("Convidados selecionados removidos com sucesso!");
    } catch (error) {
      toast.error(error.response?.data?.error || "Erro ao remover convidados selecionados");
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteAllGuests = async () => {
    try {
      setLoading(true);
      const token = sessionStorage.getItem('token');
      const response = await axios.delete(`${import.meta.env.VITE_APP_BACKEND_URL}/api/convidados/${eventoId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setGuests([]);
      setSelectedGuests([]);
      updateStats([]);
      toast.success(response.data.message || "Todos os convidados foram removidos com sucesso!");
      setShowDeleteAllPopup(false);
    } catch (error) {
      toast.error(error.response?.data?.error || "Erro ao remover todos os convidados");
    } finally {
      setLoading(false);
    }
  };

  
const fetchMensagens = async () => {
  if (!eventoId) return;
  try {
    const token = sessionStorage.getItem('token');
    const response = await axios.get(
      `${import.meta.env.VITE_APP_BACKEND_URL}/api/convidados/${eventoId}/mensagens`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
  
    setMensagens(response.data);
  } catch (error) {
    toast.error("Erro ao carregar mensagens recebidas");
  }
};

useEffect(() => {
  if (eventoId) {
    fetchMensagens();
  }
}, [eventoId]);

  const sendInvitesWithValidation = async (guestIds, actionName = 'convites') => {
  // 1. Verifica se site_url existe
  if (!siteUrl) {
    setShowSiteUrlWarning(true);
    return;
  }

  // 2. Verifica se WhatsApp está ativado
  if (!evento?.whatsapp_enabled) {
    setShowWhatsappDisabledPopup(true);
    return;
  }

  // 3. Prossegue com o envio
  try {
    setLoading(true);
    const token = sessionStorage.getItem('token');
    const response = await axios.post(
      `${import.meta.env.VITE_APP_BACKEND_URL}/api/convidados/bulk/enviar-convite`,
      { ids: guestIds, site_url: siteUrl },
      { headers: { Authorization: `Bearer ${token}` } }
    );
    toast.success(response.data.message || `Convites enviados com sucesso!`);
    setTimeout(fetchGuests, 2000);
  } catch (error) {
    toast.error(error.response?.data?.error || `Erro ao enviar ${actionName}`);
  } finally {
    setLoading(false);
  }
};

  const handleSendInvite = async (guest) => {
  await sendInvitesWithValidation([guest.id], `convite para ${guest.nome}`);
};

const handleSendSelectedInvites = async () => {
  if (selectedGuests.length === 0) {
    toast.warning("Nenhum convidado selecionado para enviar convites WhatsApp.");
    return;
  }
  await sendInvitesWithValidation(selectedGuests, "convites selecionados");
};

const handleSendAllInvites = async () => {
  if (guests.length === 0) {
    toast.warning("Nenhum convidado disponível para enviar convites WhatsApp.");
    return;
  }
  const allIds = guests.map(g => g.id);
  await sendInvitesWithValidation(allIds, "todos os convites");
};

  const handleDownloadSinglePDF = async (guest) => {
    if (!siteUrl) {
      setShowSiteUrlWarning(true);
      return;
    }
    try {
      setLoading(true);
      const protagonistasResponse = await axios.get(
        `${import.meta.env.VITE_APP_BACKEND_URL}/api/protagonistas/${eventoId}`,
        { headers: { Authorization: `Bearer ${sessionStorage.getItem('token')}` } }
      );
      await generateSingleGuestPDF(guest, siteUrl, tipoEvento, protagonistasResponse.data, evento);
      toast.success(`PDF gerado para ${guest.nome}`);
    } catch (error) {
      toast.error(error.response?.data?.error || error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadSelectedPDFs = async () => {
    if (selectedGuests.length === 0) {
      toast.warning("Nenhum convidado selecionado para gerar PDFs.");
      return;
    }
    if (!siteUrl) {
      setShowSiteUrlWarning(true);
      return;
    }
    try {
      setLoading(true);
      const protagonistasResponse = await axios.get(
        `${import.meta.env.VITE_APP_BACKEND_URL}/api/protagonistas/${eventoId}`,
        { headers: { Authorization: `Bearer ${sessionStorage.getItem('token')}` } }
      );
      for (const id of selectedGuests) {
        const guest = guests.find((g) => g.id === id);
        if (guest) {
          await generateSingleGuestPDF(guest, siteUrl, tipoEvento, protagonistasResponse.data, evento);
          toast.success(`PDF gerado para ${guest.nome}`);
        }
      }
    } catch (error) {
      toast.error(error.response?.data?.error || "Erro ao gerar PDFs selecionados");
    } finally {
      setLoading(false);
    }
  };

  const fetchGuests = async () => {
    if (!eventoId) return;
    try {
      setLoading(true);
      const token = sessionStorage.getItem('token');
      const response = await axios.get(`${import.meta.env.VITE_APP_BACKEND_URL}/api/convidados/${eventoId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const sortedGuests = [...response.data].sort((a, b) => {
        if (sortConfig.key === 'nome') {
          return a.nome.localeCompare(b.nome) * (sortConfig.direction === 'asc' ? 1 : -1);
        } else if (sortConfig.key === 'contacto') {
          return (a.contacto || '').localeCompare(b.contacto || '') * (sortConfig.direction === 'asc' ? 1 : -1);
        } else if (sortConfig.key === 'mesa') {
          return (a.mesa_name || '').localeCompare(b.mesa_name || '') * (sortConfig.direction === 'asc' ? 1 : -1);
        } else if (sortConfig.key === 'validade') {
          return ((a.validade || 0) - (b.validade || 0)) * (sortConfig.direction === 'asc' ? 1 : -1);
        } else if (sortConfig.key === 'convite_enviado') {
          return ((a.convite_enviado ? 1 : 0) - (b.convite_enviado ? 1 : 0)) * (sortConfig.direction === 'asc' ? 1 : -1);
        } else if (sortConfig.key === 'status') {
          return (a.status || '').localeCompare(b.status || '') * (sortConfig.direction === 'asc' ? 1 : -1);
        } else if (sortConfig.key === 'whatsapp_message_status') {
          return (a.whatsapp_message_status || '').localeCompare(b.whatsapp_message_status || '') * (sortConfig.direction === 'asc' ? 1 : -1);
        }
        return 0;
      });
      setGuests(sortedGuests);
      setSelectedGuests([]);
      updateStats(sortedGuests);
    } catch (error) {
      toast.error(error.response?.data?.error || "Erro ao carregar convidados");
    } finally {
      setLoading(false);
    }
  };

  const normalizeText = (text) => {
    return text
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  };

  const filteredGuests = guests.filter((guest) => {
    const statusFilter =
      filter === 'Todos' ||
      (filter === 'Enviado' && guest.convite_enviado === true) ||
      (filter === 'NaoEnviado' && guest.convite_enviado !== true) ||
      (filter === 'Sent' && guest.whatsapp_message_status === 'sent') ||
      (filter === 'Delivered' && guest.whatsapp_message_status === 'delivered') ||
      (filter === 'Failed' && guest.whatsapp_message_status === 'failed') ||
      (filter === 'Read' && guest.whatsapp_message_status === 'read') ||
      guest.status === filter;

    const searchFilter =
      normalizeText(guest.nome).includes(normalizeText(search)) ||
      (guest.email && normalizeText(guest.email).includes(normalizeText(search))) ||
      normalizeText(guest.contacto).includes(normalizeText(search));

    return statusFilter && searchFilter;
  });

  const indexOfLastGuest = currentPage * guestsPerPage;
  const indexOfFirstGuest = indexOfLastGuest - guestsPerPage;
  const currentGuests = filteredGuests.slice(indexOfFirstGuest, indexOfLastGuest);
  const totalPages = Math.ceil(filteredGuests.length / guestsPerPage);

  const renderGestaoConvidados = () => (
    <>
      <AnimatePresence>
        {selectedGuests.length > 0 && (
          <motion.div
            className="floating-buttons"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            transition={{ duration: 0.3 }}
          >
            <motion.button
              className="floating-button convidadoDeleteSelected"
              onClick={handleDeleteSelectedGuests}
              disabled={loading}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <FaTrash /> Apagar Selecionados ({selectedGuests.length})
            </motion.button>
            <motion.button
              className="floating-button convidadoSendSelected"
              onClick={handleSendSelectedInvites}
              disabled={loading}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <FaPaperPlane /> Enviar WhatsApp Selecionados ({selectedGuests.length})
            </motion.button>
            <motion.button
              className="floating-button convidadoDownloadSelectedPDFs"
              onClick={handleDownloadSelectedPDFs}
              disabled={loading}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <FaDownload /> Baixar Convites Selecionados ({selectedGuests.length})
            </motion.button>
            <motion.button
              className="floating-button convidadoDeselectAll"
              onClick={handleDeselectAll}
              disabled={loading}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <FaTimes /> Desmarcar Selecionados
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Popups */}
      <AnimatePresence>
        {showAddPopup && (
          <motion.div 
            className="popup" 
            onClick={(e) => e.target === e.currentTarget && setShowAddPopup(false)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div 
              className="popup-content2"
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={{ type: "spring", damping: 25 }}
            >
              <FaTimes className="close-popup" onClick={() => setShowAddPopup(false)} />
              <FormConvidados onSuccess={() => {
                fetchGuests();
                setShowAddPopup(false);
              }} />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showEditPopup && (
          <motion.div 
            className="popup" 
            onClick={(e) => e.target === e.currentTarget && setShowEditPopup(false)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div 
              className="popup-content" 
              id="guestPopUpAdd"
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={{ type: "spring", damping: 25 }}
            >
              <h3>Editar Convidado</h3>
              <article>
                <div>
                  <label>Nome</label>
                  <input
                    type="text"
                    value={editingGuest?.nome || ''}
                    onChange={(e) => setEditingGuest({ ...editingGuest, nome: e.target.value })}
                  />
                </div>
                <div>
                  <label>Contacto</label>
                  <input
                    type="text"
                    value={editingGuest?.contacto || ''}
                    onChange={(e) => setEditingGuest({ ...editingGuest, contacto: e.target.value })}
                  />
                </div>
                <div>
                  <label>Mesa</label>
                  <input
                    type="text"
                    value={editingGuest?.mesa_name || ''}
                    onChange={(e) => setEditingGuest({ ...editingGuest, mesa_name: e.target.value })}
                  />
                </div>
                <div>
                  <label>No. Convidados</label>
                  <input
                    type="number"
                    min="1"
                    value={editingGuest?.validade || '1'}
                    onChange={(e) => setEditingGuest({ ...editingGuest, validade: e.target.value })}
                  />
                </div>
              </article>
              <motion.button 
                onClick={handleSaveEdit} 
                disabled={loading}
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
              >
                {loading ? 'Salvando...' : 'Salvar'}
              </motion.button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showSiteUrlWarning && (
          <motion.div 
            className="popup" 
            onClick={() => setShowSiteUrlWarning(false)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div 
              className="popup-content"
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
            >
              <h3>Aviso</h3>
              <p>Não é possível enviar convites WhatsApp até que o site do evento esteja pronto.</p>
              <motion.button 
                onClick={() => setShowSiteUrlWarning(false)}
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
              >
                Fechar
              </motion.button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showDeleteAllPopup && (
          <motion.div 
            className="popup" 
            onClick={() => setShowDeleteAllPopup(false)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div 
              className="popup-content"
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
            >
              <h3>Confirmar Exclusão</h3>
              <p>Tem certeza que deseja apagar TODOS os convidados? Esta ação não pode ser desfeita.</p>
              <div className="popup-buttons">
                <motion.button
                  onClick={() => setShowDeleteAllPopup(false)}
                  disabled={loading}
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                >
                  Cancelar
                </motion.button>
                <motion.button
                  onClick={handleDeleteAllGuests}
                  disabled={loading}
                  className="delete-confirm"
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                >
                  {loading ? 'Apagando...' : 'Confirmar Exclusão'}
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
  {showWhatsappDisabledPopup && (
    <motion.div 
      className="popup" 
      onClick={() => setShowWhatsappDisabledPopup(false)}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <motion.div 
        className="popup-content"
        initial={{ scale: 0.9 }}
        animate={{ scale: 1 }}
        exit={{ scale: 0.9 }}
        style={{ maxWidth: '400px' }}
      >
        <h3 style={{ color: '#e95d5d', marginBottom: '1rem' }}>WhatsApp Desativado</h3>
        <p style={{ marginBottom: '1.5rem', lineHeight: '1.5' }}>
          O envio de convites via WhatsApp não está ativo no seu evento.<br />
          <strong>Por favor, contacte a nossa equipe técnica para solicitar aprovação.</strong>
        </p>
        
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <motion.a
            href="https://wa.me/258852932223?text=Olá!%20Gostaria%20de%20solicitar%20a%20aprovação%20para%20envio%20de%20convites%20via%20WhatsApp%20no%20meu%20evento.%20Obrigado!"
            target="_blank"
            rel="noopener noreferrer"
            className="action-btn"
            style={{
              backgroundColor: '#25D366',
              color: 'white',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              textDecoration: 'none',
              padding: '0.75rem 1rem',
              borderRadius: '8px',
              fontWeight: '500'
            }}
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
          >
            Contactar Suporte
          </motion.a>

          <motion.button
            onClick={() => setShowWhatsappDisabledPopup(false)}
            className="action-btn"
            style={{ backgroundColor: '#f0f0f0', color: '#333' }}
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
          >
            Fechar
          </motion.button>
        </div>
      </motion.div>
    </motion.div>
  )}
</AnimatePresence>

   
      <section className="guests-stats">
  <div className="stat-card">
    <p>Total de Convites</p>
    <h2>{stats.totalConvites}</h2>
  
  </div>
  <div className="stat-card total-pessoas">
    <p>Total de Convidados</p>
    <h2>{stats.totalPessoas}</h2>
    <small>Incluindo acompanhantes</small>
  </div>
  <div className="stat-card confirmed">
    <p>Confirmados</p>
    <h2>{stats.confirmados}</h2>
  </div>
  <div className="stat-card rejected">
    <p>Rejeitados</p>
    <h2>{stats.rejeitados}</h2>
  </div>
  <div className="stat-card pending">
    <p>Pendentes</p>
    <h2>{stats.pendentes}</h2>
  </div>
</section>

      <motion.section 
        className="convidadosPart2"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2, duration: 0.5 }}
      >
        <div className="guest-table-container">
          <div className="header-with-buttons">
            <div className="header-text">
              <h2>Todos Convidados</h2>
              <p>Lista dos convidados para seu evento</p>
            </div>
            <div className="action-buttons">
              <motion.button className="action-btn" onClick={() => setShowAddPopup(true)} disabled={loading} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <FaPlus /> Adicionar Convidados
              </motion.button>
              <GenerateGuestPDFs eventoId={eventoId} tipoEvento={tipoEvento} siteUrl={siteUrl} guests={guests} evento={evento} buttonClass="action-btn" icon={<FaFilePdf />} label="Gerar Todos PDFs" />
              <motion.button className="action-btn" onClick={handleSendAllInvites} disabled={loading} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <FaPaperPlane /> Enviar WhatsApp
              </motion.button>
            </div>
          </div>

          <div className="controls">
            <motion.div className="search-box" whileHover={{ boxShadow: '0 0 0 2px #E9BE5D' }}>
              <FaSearch className="search-icon" />
              <input type="text" placeholder="Pesquisar..." value={search} onChange={(e) => setSearch(e.target.value)} disabled={loading} />
            </motion.div>
            <motion.div className="filter-box" whileHover={{ boxShadow: '0 0 0 2px #E9BE5D' }}>
              <FaFilter className="filter-icon" />
              <select value={filter} onChange={(e) => setFilter(e.target.value)} disabled={loading}>
                <option value="Todos">Mostrar: Todos</option>
                
                <option value="Confirmado">Confirmados</option>
                <option value="Rejeitado">Rejeitados</option>
                <option value="Pendente">Pendentes</option>
                <option value="NaoEnviado">Não Enviados</option>
                <option value="Sent">Enviados</option>
                <option value="Delivered">Entregues </option>
                <option value="Failed">Falhas </option>
                <option value="Read">Vistos </option>
              </select>
            </motion.div>
            <motion.button
              className="refresh-btn"
              onClick={fetchGuests}
              disabled={loading}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              
            >
              <FaSync /> Atualizar Status
            </motion.button>
          </div>

          <ExportGuestsPDF guests={filteredGuests} filteredGuests tipoEvento={tipoEvento} loading={loading} setLoading={setLoading} filter={filter} buttonClass="action-btn" icon={<FaDownload />} label="Exportar Lista" />

          <div className="table-wrapper">
            {loading ? (
              <motion.div className="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <div className="loading-spinner"></div>
                Carregando convidados...
              </motion.div>
            ) : (
              <>
                <style>
                  {`
                    .toggle-columns-btn { margin-bottom: 1rem; padding: 0.5rem 1rem; background-color: #E9BE5D; color: white; border: none; border-radius: 4px; cursor: pointer; font-size: 1rem; font-weight: 500; transition: background-color 0.2s ease, transform 0.1s ease; }
                    .toggle-columns-btn:hover { background-color: #d4a84c; transform: translateY(-1px); }
                    .toggle-columns-btn:focus { outline: none; box-shadow: 0 0 0 3px rgba(233, 190, 93, 0.3); }
                    .toggle-columns-btn:active { transform: translateY(0); }
                    .status.sent { background-color: #ffeb3b; color: #000; }
                    .status.delivered { background-color: #4caf50; color: #fff; }
                    .status.failed { background-color: #f44336; color: #fff; }
                    .status.read { background-color: #2196f3; color: #fff; }
                    .refresh-btn { 
                      margin-left: 1rem; 
                      padding: 0.5rem 1rem; 
                      background-color: #E9BE5D; 
                      color: white; 
                      border: none; 
                      border-radius: 4px; 
                      cursor: pointer; 
                      font-size: 1rem; 
                      font-weight: 500; 
                      display: flex; 
                      align-items: center; 
                      gap: 0.5rem;
                      transition: background-color 0.2s ease, transform 0.1s ease; 
                    }
                    .refresh-btn:hover { background-color: #d4a84c; transform: translateY(-1px); }
                    .refresh-btn:disabled { background-color: #ccc; cursor: not-allowed; }


                    
                  `}
                  
                </style>
                <button onClick={toggleColumns} className="toggle-columns-btn">
                  {showAllColumns ? 'Mostrar Lista Simplificada' : 'Mostrar Lista Extendida'}
                </button>
                         {window.innerWidth <= 768 && (
  <div className="whatsapp-status-legend">
    <div className="legend-item">
      <span className="icon-pending">⏳</span> Não Enviado
    </div>
    <div className="legend-item">
      <span className="icon-sent">✓</span> Enviado
    </div>
    <div className="legend-item">
      <span className="icon-delivered">✓✓</span> Entregue
    </div>
    <div className="legend-item">
      <span className="icon-read">✓✓</span> Lido
    </div>
    <div className="legend-item">
      <span className="icon-failed">✗</span> Falhou
    </div>
  </div>
)}

                <table className="guest-table">
                  <thead>
                    <tr>
                      <th>
                        <input
                          type="checkbox"
                          checked={selectedGuests.length === filteredGuests.length && filteredGuests.length > 0}
                          onChange={handleSelectAll}
                          disabled={loading}
                        />
                      </th>
                      <th onClick={() => handleSort('nome')} style={{ cursor: 'pointer' }}>
                        Nome {getSortIcon('nome')}
                      </th>
                      {showAllColumns ?(
                        <>
                          <th onClick={() => handleSort('contacto')} style={{ cursor: 'pointer' }}>Contacto {getSortIcon('contacto')}</th>
                          <th onClick={() => handleSort('mesa')} style={{ cursor: 'pointer' }}>Mesa {getSortIcon('mesa')}</th>
                          <th onClick={() => handleSort('validade')} style={{ cursor: 'pointer' }}>Validade {getSortIcon('validade')}</th>
                          <th onClick={() => handleSort('convite_enviado')} style={{ cursor: 'pointer', display:'none' }}>Convite Enviado {getSortIcon('convite_enviado')}</th>
                          <th onClick={() => handleSort('status')} style={{ cursor: 'pointer' }}>Status {getSortIcon('status')}</th>
                          <th onClick={() => handleSort('whatsapp_message_status')} style={{ cursor: 'pointer' }}>Status WhatsApp {getSortIcon('whatsapp_message_status')}</th>
                          <th>Ações</th>
                        </>
                      ):(
                        <>
                          <th onClick={() => handleSort('status')} style={{ cursor: 'pointer' }}>Status {getSortIcon('status')}</th>
                          <th onClick={() => handleSort('whatsapp_message_status')} style={{ cursor: 'pointer' }}>Status WhatsApp {getSortIcon('whatsapp_message_status')}</th>
                          <th>Ações</th>
                        </>
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {currentGuests.length === 0 ? (
                      <tr>
                        <td colSpan={showAllColumns ? 9 : 3} style={{ textAlign: 'center', padding: '2rem' }}>
                          Nenhum convidado encontrado.
                        </td>
                      </tr>
                    ) : (
                      currentGuests.map((guest) => (
                        <motion.tr
                          key={guest.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.3 }}
                        >
                          <td>
                            <input
                              type="checkbox"
                              checked={selectedGuests.includes(guest.id)}
                              onChange={() => handleSelectGuest(guest.id)}
                              disabled={loading}
                            />
                          </td>
                          <td>{guest.nome}</td>
                          {showAllColumns ? (
                            <>
                              <td>{guest.contacto}</td>
                              <td>{guest.mesa_name || '-'}</td>
                              <td>{guest.validade || 1}</td>
                             
                             <td>
                                    <motion.span
                                      className={`status ${
                                        guest.status === "Confirmado"
                                          ? "confirmed"
                                          : guest.status === "Pendente"
                                          ? "pending"
                                          : "not-confirmed"
                                      }`}
                                      whileHover={{ scale: 1.05 }}
                                    >
                                      {guest.status}
                                    </motion.span>
                                  </td>

                              {/* Status WhatsApp - Mobile: Ícones | Desktop: Texto */}
<td>
  {window.innerWidth <= 768 ? (
    // MOBILE: Ícones do WhatsApp
    <div className="whatsapp-status-icons">
      {(() => {
        const status = guest.whatsapp_message_status;
        if (!status || status === 'pending') {
          return <span title="Pendente" className="icon-pending">⏳</span>;
        }
        switch (status) {
          case 'sent':
            return <span title="Enviado" className="icon-sent">✓</span>;
          case 'delivered':
            return (
              <span title="Entregue" className="icon-delivered">
                ✓✓
              </span>
            );
          case 'read':
            return (
              <span title="Lido" className="icon-read">
                ✓✓
              </span>
            );
          case 'failed':
            return <span title="Falhou" className="icon-failed">✗</span>;
          default:
            return <span title="Desconhecido" className="icon-pending">?</span>;
        }
      })()}
      {guest.whatsapp_viewed_at && guest.whatsapp_message_status === 'read'}
    </div>
  ) : (
    // DESKTOP: Texto atual
    <span
      className={`status ${
        guest.whatsapp_message_status || 'convite-status pendente'
      }`}
    >
      {(() => {
        const status = guest.whatsapp_message_status;
        if (!status) return 'Não enviado';
        switch (status) {
          case 'sent':
            return 'Enviado';
          case 'delivered':
            return 'Entregue';
          case 'read':
            return (
              <>
                Visto
                {guest.whatsapp_viewed_at && (
                  <span style={{ fontSize: '0.8em', marginLeft: '5px' }}>
                    (em: {new Date(guest.whatsapp_viewed_at).toLocaleString('pt-PT')})
                  </span>
                )}
              </>
            );
          case 'failed':
            return 'Falhou';
          case 'pending':
          default:
            return 'Pendente';
        }
      })()}
    </span>
  )}
</td>
                           
                                <td>
                                <div className="actions">
                                  <motion.div
                                    whileHover={{ scale: 1.2 }}
                                    whileTap={{ scale: 0.9 }}
                                  >
                                    <FaEdit
                                      className="edit-icon"
                                      onClick={() => handleEditClick(guest)}
                                      title="Editar"
                                    />
                                  </motion.div>
                                  <motion.div
                                    whileHover={{ scale: 1.2 }}
                                    whileTap={{ scale: 0.9 }}
                                  >
                                    <FaTrash
                                      className="delete-icon"
                                      onClick={() => {
                                        if (window.confirm(`Tem certeza que deseja remover ${guest.nome}?`)) {
                                          handleDeleteGuest(guest.id);
                                        }
                                      }}
                                      title="Remover"
                                    />
                                  </motion.div>
                                  <motion.div
                                    whileHover={{ scale: 1.2 }}
                                    whileTap={{ scale: 0.9 }}
                                  >
                                    <FaFilePdf
                                      className="pdf-icon"
                                      onClick={() => handleDownloadSinglePDF(guest)}
                                      title="Baixar PDF"
                                    />
                                  </motion.div>

                                   <motion.div
                                    whileHover={{ scale: 1.2 }}
                                    whileTap={{ scale: 0.9 }}
                                  >
                                   <FaPaperclip
                                      className="copy-icon"
                                      onClick={() => handleCopyConvidadoUrl(guest)}
                                      title="Copiar Link do convite"
                                    />
                                  </motion.div>

                                 
                                  <motion.div
                                    whileHover={{ scale: 1.2 }}
                                    whileTap={{ scale: 0.9 }}
                                  >
                                    <FaPaperPlane
                                      className="send-icon"
                                      onClick={() => handleSendInvite(guest)}
                                      title="Enviar convite por WhatsApp"
                                    />
                                  </motion.div>
                                </div>
                              </td>

                          
                            </>
                          ):(
                            <>
                               <td>
                                    <motion.span
                                      className={`status ${
                                        guest.status === "Confirmado"
                                          ? "confirmed"
                                          : guest.status === "Pendente"
                                          ? "pending"
                                          : "not-confirmed"
                                      }`}
                                      whileHover={{ scale: 1.05 }}
                                    >
                                      {guest.status}
                                    </motion.span>
                                  </td>

                             <td>
  {window.innerWidth <= 768 ? (
    // MOBILE: Ícones do WhatsApp
    <div className="whatsapp-status-icons">
      {(() => {
        const status = guest.whatsapp_message_status;
        if (!status || status === 'pending') {
          return <span title="Pendente" className="icon-pending">⏳</span>;
        }
        switch (status) {
          case 'sent':
            return <span title="Enviado" className="icon-sent">✓</span>;
          case 'delivered':
            return (
              <span title="Entregue" className="icon-delivered">
                ✓✓
              </span>
            );
          case 'read':
            return (
              <span title="Lido" className="icon-read">
                ✓✓
              </span>
            );
          case 'failed':
            return <span title="Falhou" className="icon-failed">✗</span>;
          default:
            return <span title="Desconhecido" className="icon-pending">?</span>;
        }
      })()}
      {guest.whatsapp_viewed_at && guest.whatsapp_message_status === 'read'}
    </div>
  ) : (
    // DESKTOP: Texto atual
    <span
      className={`status ${
        guest.whatsapp_message_status || 'convite-status pendente'
      }`}
    >
      {(() => {
        const status = guest.whatsapp_message_status;
        if (!status) return 'Não enviado';
        switch (status) {
          case 'sent':
            return 'Enviado';
          case 'delivered':
            return 'Entregue';
          case 'read':
            return (
              <>
                Visto
                {guest.whatsapp_viewed_at && (
                  <span style={{ fontSize: '0.8em', marginLeft: '5px' }}>
                    (em: {new Date(guest.whatsapp_viewed_at).toLocaleString('pt-PT')})
                  </span>
                )}
              </>
            );
          case 'failed':
            return 'Falhou';
          case 'pending':
          default:
            return 'Pendente';
        }
      })()}
    </span>
  )}
</td>
                           
                                <td>
                                <div className="actions">
                                  <motion.div
                                    whileHover={{ scale: 1.2 }}
                                    whileTap={{ scale: 0.9 }}
                                  >
                                    <FaEdit
                                      className="edit-icon"
                                      onClick={() => handleEditClick(guest)}
                                      title="Editar"
                                    />
                                  </motion.div>
                                  <motion.div
                                    whileHover={{ scale: 1.2 }}
                                    whileTap={{ scale: 0.9 }}
                                  >
                                    <FaTrash
                                      className="delete-icon"
                                      onClick={() => {
                                        if (window.confirm(`Tem certeza que deseja remover ${guest.nome}?`)) {
                                          handleDeleteGuest(guest.id);
                                        }
                                      }}
                                      title="Remover"
                                    />
                                  </motion.div>
                                  <motion.div
                                    whileHover={{ scale: 1.2 }}
                                    whileTap={{ scale: 0.9 }}
                                  >
                                    <FaFilePdf
                                      className="pdf-icon"
                                      onClick={() => handleDownloadSinglePDF(guest)}
                                      title="Baixar PDF"
                                    />
                                  </motion.div>

                                   <motion.div
                                    whileHover={{ scale: 1.2 }}
                                    whileTap={{ scale: 0.9 }}
                                  >
                                   <FaPaperclip
                                      className="copy-icon"
                                      onClick={() => handleCopyConvidadoUrl(guest.short_url)}
                                      title="Copiar Link do convite"
                                    />
                                  </motion.div>

                                 
                                  <motion.div
                                    whileHover={{ scale: 1.2 }}
                                    whileTap={{ scale: 0.9 }}
                                  >
                                    <FaPaperPlane
                                      className="send-icon"
                                      onClick={() => handleSendInvite(guest)}
                                      title="Enviar convite por WhatsApp"
                                    />
                                  </motion.div>
                                </div>
                              </td>
                            </>
                          )}
                        </motion.tr>
                      ))
                    )}
                  </tbody>
                </table>
       

                <motion.div 
              className="pagination"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.3 }}
            >
              <motion.button
                className={`page-btn ${currentPage === 1 ? 'disabled' : ''}`}
                onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
                whileHover={{ scale: currentPage === 1 ? 1 : 1.1 }}
                whileTap={{ scale: currentPage === 1 ? 1 : 0.9 }}
              >
                «
              </motion.button>
              
              <span className="page-info">
                {currentPage} de {totalPages}
              </span>
              
              <motion.button
                className={`page-btn ${currentPage === totalPages ? 'disabled' : ''}`}
                onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
                disabled={currentPage === totalPages}
                whileHover={{ scale: currentPage === totalPages ? 1 : 1.1 }}
                whileTap={{ scale: currentPage === totalPages ? 1 : 0.9 }}
              >
                »
              </motion.button>

              <motion.div 
                className="filter-boxBottom"
              >
                <span>Mostrar</span>
                <select
                  value={guestsPerPage}
                  onChange={(e) => {
                    setGuestsPerPage(Number(e.target.value));
                    setCurrentPage(1);
                  }}
                  disabled={loading}
                >
                  <option value="5">5 por página</option>
                  <option value="10">10 por página</option>
                  <option value="20">20 por página</option>
                  <option value="50">50 por página</option>
                </select>
              </motion.div>
            </motion.div>

              </>
            )}
          </div>
        </div>
      </motion.section>

    

<motion.section
  className="mensagens-recebidas"
  initial={{ opacity: 0, y: 20 }}
  animate={{ opacity: 1, y: 0 }}
  transition={{ duration: 0.4 }}
  style={{
    background: '#FFFFFF',
    borderRadius: '16px',
    padding: '1.5rem',
    marginTop: '2rem',
    boxShadow: '0 8px 25px rgba(233, 190, 93, 0.1)',
    overflow: 'hidden',
  }}
>
  {/* Cabeçalho com estatísticas */}
  <div style={{ 
    display: 'flex', 
    alignItems: 'center', 
    justifyContent: 'space-between', 
    marginBottom: '1.2rem',
    borderBottom: '1px solid #f0f0f0',
    paddingBottom: '0.8rem'
  }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
      <div style={{
        background: '#E9BE5D',
        borderRadius: '50%',
        width: '40px',
        height: '40px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'white',
        fontSize: '1.2rem'
      }}>
        <FaEnvelope />
      </div>
      <div>
        <h3 style={{ 
          margin: 0, 
          fontSize: '1.4rem', 
          fontWeight: '600', 
          color: '#333',
        }}>
          Mensagens Recebidas
        </h3>
        <p style={{ 
          margin: 0, 
          fontSize: '0.85rem', 
          color: '#666',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem'
        }}>
          <span style={{ 
            background: '#E9BE5D', 
            color: 'white',
            borderRadius: '12px',
            padding: '0.2rem 0.6rem',
            fontSize: '0.75rem'
          }}>
            {mensagens.length} mensagens
          </span>
          {selectedMensagens.length > 0 && (
            <span style={{ 
              background: '#e74c3c', 
              color: 'white',
              borderRadius: '12px',
              padding: '0.2rem 0.6rem',
              fontSize: '0.75rem'
            }}>
              {selectedMensagens.length} selecionadas
            </span>
          )}
        </p>
      </div>
    </div>

    <div style={{ display: 'flex', gap: '0.5rem' }}>
      {/* Filtro por tipo de mensagem */}
     

      <motion.button
        onClick={fetchMensagens}
        disabled={loading}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        style={{
          background: '#E9BE5D',
          color: 'white',
          border: 'none',
          padding: '0.5rem 1rem',
          borderRadius: '8px',
          fontSize: '0.9rem',
          fontWeight: '500',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          boxShadow: '0 2px 8px rgba(233, 190, 93, 0.3)',
        }}
      >
        <FaSync spin={loading} /> {loading ? 'Atualizando...' : 'Atualizar'}
      </motion.button>
    </div>
  </div>

  {/* Barra de Pesquisa e Ações */}
  <div style={{ 
    display: 'flex', 
    gap: '1rem', 
    marginBottom: '1rem',
    flexWrap: 'wrap'
  }}>
    <motion.div
      style={{
        flex: 1,
        minWidth: '250px',
        display: 'flex',
        alignItems: 'center',
        background: '#F5F5F5',
        borderRadius: '12px',
        padding: '0.6rem 1rem',
        border: '1px solid #E9BE5D',
        transition: 'all 0.2s'
      }}
      whileHover={{ borderColor: '#d4a84c', boxShadow: '0 0 0 3px rgba(233, 190, 93, 0.15)' }}
    >
      <FaSearch style={{ color: '#E9BE5D', marginRight: '0.5rem' }} />
      <input
        type="text"
        placeholder="Pesquisar por nome, número ou mensagem..."
        value={searchMensagens}
        onChange={(e) => setSearchMensagens(e.target.value)}
        style={{
          background: 'transparent',
          border: 'none',
          color: '#333',
          fontSize: '1rem',
          flex: 1,
          outline: 'none',
          fontWeight: '400',
        }}
      />
      {searchMensagens && (
        <button 
          onClick={() => setSearchMensagens('')}
          style={{
            background: 'none',
            border: 'none',
            color: '#999',
            cursor: 'pointer',
            padding: '0.2rem'
          }}
        >
          <FaTimes />
        </button>
      )}
    </motion.div>

    {/* Ordenação */}
   
  </div>

  {/* Ações em Massa */}
  <AnimatePresence>
    {selectedMensagens.length > 0 && (
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        style={{
          display: 'flex',
          gap: '0.5rem',
          marginBottom: '1rem',
          padding: '0.8rem',
          background: 'rgba(233, 190, 93, 0.1)',
          borderRadius: '12px',
          border: '1px solid #E9BE5D',
          alignItems: 'center',
          flexWrap: 'wrap'
        }}
      >
        <span style={{ 
          fontSize: '0.9rem', 
          fontWeight: '500', 
          color: '#333',
          marginRight: '0.5rem'
        }}>
          {selectedMensagens.length} mensagem(ns) selecionada(s)
        </span>
        
        <motion.button
          onClick={async () => {
            if (!window.confirm(`Tem certeza que deseja apagar ${selectedMensagens.length} mensagem(ns)? Esta ação não pode ser desfeita.`)) return;
            setDeletingMensagens(true);
            try {
              const token = sessionStorage.getItem('token');
              await axios.delete(
                `${import.meta.env.VITE_APP_BACKEND_URL}/api/convidados/${eventoId}/mensagens`,
                {
                  data: { ids: selectedMensagens },
                  headers: { Authorization: `Bearer ${token}` },
                }
              );
              await fetchMensagens();
              setSelectedMensagens([]);
              toast.success('Mensagens apagadas com sucesso!');
            } catch (error) {
              toast.error('Erro ao apagar mensagens');
            } finally {
              setDeletingMensagens(false);
            }
          }}
          disabled={deletingMensagens}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          style={{
            background: '#e74c3c',
            color: 'white',
            border: 'none',
            padding: '0.5rem 1rem',
            borderRadius: '8px',
            fontSize: '0.9rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            fontWeight: '500',
          }}
        >
          <FaTrash /> {deletingMensagens ? 'Apagando...' : 'Apagar Selecionadas'}
        </motion.button>

        <motion.button
          onClick={() => {
            setSelectedMensagens([]);
            setSelectAllMensagens(false);
          }}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          style={{
            background: '#f0f0f0',
            color: '#666',
            border: '1px solid #ddd',
            padding: '0.5rem 1rem',
            borderRadius: '8px',
            fontSize: '0.9rem',
            fontWeight: '500',
          }}
        >
          <FaTimes /> Cancelar Seleção
        </motion.button>
      </motion.div>
    )}
  </AnimatePresence>

  {/* Lista de Mensagens */}
  <div style={{ 
    maxHeight: '600px', 
    overflowY: 'auto', 
    paddingRight: '0.5rem',
    borderRadius: '12px',
    border: '1px solid #f0f0f0'
  }}>
    {mensagens.length === 0 ? (
      <div style={{ 
        textAlign: 'center', 
        padding: '3rem 0', 
        color: '#999',
        background: '#fafafa',
        borderRadius: '12px'
      }}>
        <FaEnvelope style={{ fontSize: '3rem', color: '#ddd', marginBottom: '1rem' }} />
        <h4 style={{ margin: '0 0 0.5rem 0', color: '#777' }}>Nenhuma mensagem recebida</h4>
        <p style={{ fontStyle: 'italic', margin: 0, fontSize: '0.9rem' }}>
          As mensagens dos seus convidados aparecerão aqui.
        </p>
      </div>
    ) : filteredMensagens.length === 0 ? (
      <div style={{ 
        textAlign: 'center', 
        padding: '3rem 0', 
        color: '#999',
        background: '#fafafa',
        borderRadius: '12px'
      }}>
        <FaSearch style={{ fontSize: '2.5rem', color: '#ddd', marginBottom: '1rem' }} />
        <h4 style={{ margin: '0 0 0.5rem 0', color: '#777' }}>Nenhum resultado encontrado</h4>
        <p style={{ fontStyle: 'italic', margin: 0, fontSize: '0.9rem' }}>
          Tente ajustar seus filtros de pesquisa.
        </p>
      </div>
    ) : (
      <div>
       
        <div style={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center',
          padding: '0.8rem 1rem',
          background: '#f9f9f9',
          borderBottom: '1px solid #eee',
          borderRadius: '12px 12px 0 0'
        }}>
          <label style={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: '0.5rem', 
            color: '#666', 
            fontSize: '0.9rem',
            fontWeight: '500',
            cursor: 'pointer'
          }}>
            <input
              type="checkbox"
              checked={selectAllMensagens}
              onChange={(e) => {
                const checked = e.target.checked;
                setSelectAllMensagens(checked);
                setSelectedMensagens(checked ? filteredMensagens.map(m => m.id) : []);
              }}
              style={{ 
                accentColor: '#E9BE5D',
                transform: 'scale(1.1)',
                cursor: 'pointer'
              }}
            />
            Selecionar todas ({filteredMensagens.length})
          </label>
          
          <span style={{ 
            fontSize: '0.8rem', 
            color: '#888',
            fontStyle: 'italic'
          }}>
            {filteredMensagens.length} de {mensagens.length} mensagens
          </span>
        </div>

        {filteredMensagens.map((msg, index) => (
          <motion.div
            key={msg.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.03 }}
            style={{
              background: selectedMensagens.includes(msg.id) ? 'rgba(233, 190, 93, 0.1)' : '#FFFFFF',
              borderRadius: '12px',
              padding: '1rem',
              margin: '0.5rem',
              position: 'relative',
              border: selectedMensagens.includes(msg.id) ? '2px solid #E9BE5D' : '1px solid #f0f0f0',
              boxShadow: '0 2px 6px rgba(0,0,0,0.04)',
              transition: 'all 0.2s ease',
            }}
            whileHover={{ 
              boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
              borderColor: selectedMensagens.includes(msg.id) ? '#E9BE5D' : '#ddd'
            }}
          >
            {/* Checkbox */}
            <div style={{ 
              position: 'absolute', 
              top: '1rem', 
              left: '1rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <input
                type="checkbox"
                checked={selectedMensagens.includes(msg.id)}
                onChange={() => {
                  setSelectedMensagens(prev =>
                    prev.includes(msg.id)
                      ? prev.filter(id => id !== msg.id)
                      : [...prev, msg.id]
                  );
                }}
                style={{ 
                  accentColor: '#E9BE5D',
                  transform: 'scale(1.2)',
                  cursor: 'pointer'
                }}
              />
            </div>

            <div style={{ marginLeft: '2.5rem' }}>
              {/* Cabeçalho da mensagem */}
              <div style={{ 
                display: 'flex', 
                justifyContent: 'space-between', 
                alignItems: 'flex-start',
                marginBottom: '0.5rem' 
              }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.3rem' }}>
                    <strong style={{ 
                      fontSize: '1.05rem',
                      color: '#333'
                    }}>
                      {msg.nome_convidado || 'Anônimo'}
                    </strong>
                    
                    {/* Badge de tipo de mensagem */}
                    <span style={{ 
                      fontSize: '0.7rem', 
                      background: '#f0f0f0',
                      color: '#666',
                      borderRadius: '10px',
                      padding: '0.2rem 0.5rem',
                      textTransform: 'uppercase',
                      fontWeight: '500'
                    }}>
                      {msg.type === 'text' && <FaComment style={{ marginRight: '0.2rem' }} />}
                      {msg.type === 'image' && <FaImage style={{ marginRight: '0.2rem' }} />}
                      {msg.type === 'audio' && <FaMicrophone style={{ marginRight: '0.2rem' }} />}
                      {msg.type === 'video' && <FaVideo style={{ marginRight: '0.2rem' }} />}
                      {msg.type === 'document' && <FaPaperclip style={{ marginRight: '0.2rem' }} />}
                    
                    </span>
                  </div>
                  
                  {/* Número e timestamp */}
                  <div style={{ 
                    fontSize: '0.85rem', 
                    color: '#666', 
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.8rem'
                  }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                      <FaWhatsapp style={{ color: '#25D366' }} />
                      {msg.from_number}
                    </span>
                    <span style={{ 
                      fontSize: '0.8rem', 
                      color: '#888'
                    }}>
                      {new Date(msg.timestamp).toLocaleString('pt-PT', {
                        hour: '2-digit',
                        minute: '2-digit',
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric'
                      })}
                    </span>
                  </div>
                </div>
                
           
              </div>

              {/* Conteúdo da mensagem */}
              <div style={{ marginTop: '0.8rem' }}>
                {msg.type === 'text' && (
                  <div style={{
                    background: '#f8f9fa',
                    color: '#333',
                    padding: '0.8rem 1rem',
                    borderRadius: '12px 12px 12px 4px',
                    display: 'inline-block',
                    maxWidth: '85%',
                    wordBreak: 'break-word',
                    border: '1px solid #e9ecef',
                    fontSize: '0.95rem',
                    lineHeight: '1.4'
                  }}>
                    {msg.content}
                  </div>
                )}

                {msg.type === 'image' && msg.media_url && (
                  <div>
                    <a href={msg.media_url} target="_blank" rel="noopener noreferrer">
                      <img
                        src={msg.media_url}
                        alt="Imagem recebida"
                        style={{
                          maxWidth: '220px',
                          maxHeight: '220px',
                          borderRadius: '12px',
                          cursor: 'pointer',
                          border: '2px solid #E9BE5D',
                          boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                        }}
                      />
                    </a>
                    <div style={{ 
                      fontSize: '0.8rem', 
                      color: '#666', 
                      marginTop: '0.3rem',
                      fontStyle: 'italic'
                    }}>
                      Clique para ampliar
                    </div>
                  </div>
                )}

                {msg.type === 'audio' && msg.media_url && (
                  <div>
                    <audio 
                      controls 
                      style={{ 
                        width: '100%', 
                        maxWidth: '300px', 
                        marginTop: '0.5rem',
                        accentColor: '#E9BE5D'
                      }}
                    >
                      <source src={msg.media_url} />
                      Seu navegador não suporta áudio.
                    </audio>
                  </div>
                )}

                {msg.type === 'video' && msg.media_url && (
                  <div>
                    <video 
                      controls 
                      style={{ 
                        maxWidth: '100%', 
                        maxHeight: '250px', 
                        borderRadius: '12px', 
                        marginTop: '0.5rem',
                        border: '2px solid #E9BE5D'
                      }}
                    >
                      <source src={msg.media_url} />
                    </video>
                    <div style={{ 
                      fontSize: '0.8rem', 
                      color: '#666', 
                      marginTop: '0.3rem',
                      fontStyle: 'italic'
                    }}>
                      Clique para reproduzir
                    </div>
                  </div>
                )}

                {msg.type === 'document' && msg.media_url && (
                  <a
                    href={msg.media_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                      background: '#25D366',
                      color: 'white',
                      padding: '0.75rem 1rem',
                      borderRadius: '12px',
                      textDecoration: 'none',
                      fontSize: '0.9rem',
                      marginTop: '0.5rem',
                      fontWeight: '500',
                    }}
                  >
                    <FaPaperclip /> {msg.content.includes('[') ? 'Abrir Documento' : 'Abrir Documento'}
                  </a>
                )}
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    )}
  </div>
</motion.section>
    </>
  );

 

  return (
    <div className="convidados-container">
      <ToastContainer />
      <div className="tab-buttons">
        <motion.button
          className={`tab-btn ${activeTab === 'gestaoConvidados' ? 'active' : ''}`}
          onClick={() => setActiveTab('gestaoConvidados')}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          <FaUsers /> Gestão de Convidados
        </motion.button>
       
        <motion.button
          className={`tab-btn ${activeTab === 'tableSeating' ? 'active' : ''}`}
          onClick={() => setActiveTab('tableSeating')}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          <FaChair /> Mapa de Mesas
        </motion.button>
        <motion.button
          className={`tab-btn ${activeTab === 'restricoes' ? 'active' : ''}`}
          onClick={() => setActiveTab('restricoes')}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          <FaUtensils /> Restrições Alimentares
        </motion.button>
      </div>

      {activeTab === 'gestaoConvidados' && renderGestaoConvidados()}
      {activeTab === 'relatorioEntrega' && renderRelatorioEntrega()}
      {activeTab === 'tableSeating' && (
        <TableSeatingMap
          guests={guests}
          eventoId={eventoId}
          fetchGuests={fetchGuests}
          loading={loading}
          setLoading={setLoading}
        />
      )}
      {activeTab === 'restricoes' && (
        <GuestRestrictions
          guests={guests}
          eventoId={eventoId}
          fetchGuests={fetchGuests}
          loading={loading}
          setLoading={setLoading}
        />
      )}
    </div>
  );
}