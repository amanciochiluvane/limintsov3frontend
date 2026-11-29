import { useState, useRef ,useEffect} from "react";
import { FaSearch, FaFilter, FaPlus, FaWhatsapp, FaEdit, FaTrash, FaEye, FaPaperclip, FaFilePdf, FaSort, FaSortUp, FaSortDown } from "react-icons/fa";
import { motion, AnimatePresence } from "framer-motion";
import { useLanguage } from "../../../contexts/LanguageContext";
import toast, { Toaster } from "react-hot-toast";
import {useProtagonistas} from "../../../hooks/useProtagonistas";
import SendWhatsAppConfirm from "./SendWhatsAppConfirm";
import * as convidadosService from "../../../services/convidadosService";
import { FaFileWord } from "react-icons/fa"; // pode juntar aos outros imports de react-icons/fa

import {
  useSendBulkConvidadoInvite,
  useDeleteConvidado,useSendConvidadoInvitePDF
} from "../../../hooks/useConvidados";

import GenerateGuestPDFs, { generateSingleGuestPDF } from "./GenerateGuestPDFsNew";


import SectionConvidados from "./SectionConvidados";
import GuestAttendanceModal from "./GuestAttendanceModal";
import EditGuestForm from "./EditGuestForm";
import DeleteGuestConfirm from "./DeleteGuestConfirm";
import ExportGuestsPDFNew from "./ExportGuestsPDFNew";
import ExportGuestsExcel from "./ExportGuestExcel";

import "./GuestTable.css";

// Estado do envio por contacto: o principal vem das colunas do convidado e cada
// contacto extra do seu último envio (envios_extra, devolvido pelo backend)
const getContactStatuses = (guest) => [
  guest.whatsapp_message_status
    ? { contacto: guest.contacto, status: guest.whatsapp_message_status, viewedAt: guest.whatsapp_viewed_at }
    : { contacto: guest.contacto, status: guest.email_message_status, viewedAt: guest.email_viewed_at },
  ...(guest.contactos_extra || []).map((contacto) => {
    const envio = (guest.envios_extra || []).find((e) => e.contacto === contacto);
    return { contacto, status: envio?.status, viewedAt: envio?.viewed_at };
  }),
];

export default function GuestTable({ eventoId, guests, evento }) {
  const { language } = useLanguage();


  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("Todos");

  const [perPage, setPerPage] = useState(15);
  const [customPerPage, setCustomPerPage] = useState(perPage);
  const [page, setPage] = useState(1);

  const [isSendAllConfirmOpen, setIsSendAllConfirmOpen] = useState(false);
  const [isSendSingleConfirmOpen, setIsSendSingleConfirmOpen] = useState(false);
  const [singleWhatsAppGuest, setSingleWhatsAppGuest] = useState(null);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isAttendanceModalOpen, setIsAttendanceModalOpen] = useState(false);

  const [editingGuest, setEditingGuest] = useState(null);
  const [deletingGuest, setDeletingGuest] = useState(null);
  const [selectedGuestForAttendance, setSelectedGuestForAttendance] = useState(null);
  const [loading, setLoading] = useState(false);
  const [isExportLoading, setIsExportLoading] = useState(false);

  const [selectedIds, setSelectedIds] = useState(new Set());


  const sendBulkInvite = useSendBulkConvidadoInvite();
  const deleteConvidado = useDeleteConvidado();

  const { data: protagonistas = [] } = useProtagonistas(eventoId);
  const sendInvitePDF = useSendConvidadoInvitePDF();
  const tipoEvento = evento?.data.tipo_evento;
  const siteUrl = evento?.data.site_url;

  const selectAllRef = useRef(null);
 
  const normalizeSearch = (str) =>
  str
    ?.toString()
    .toLowerCase()
    .normalize("NFD") 
    .replace(/[\u0300-\u036f]/g, ""); 
  const normalizeDigits = (str) => str?.toString().replace(/\D/g, "");

  const t = {
    searchPlaceholder: language === "pt" ? "Pesquisar convidados..." : "Search guests...",
    all: language === "pt" ? "Todos" : "All",
    waGroup: language === "pt" ? "Status WhatsApp" : "WhatsApp Status",
    confirmed: language === "pt" ? "Confirmados" : "Confirmed",
    rejected: language === "pt" ? "Rejeitados" : "Rejected",
    pending: language === "pt" ? "Pendentes" : "Pending",
    partial: language === "pt" ? "Confirmações Parciais" : "Partial Confirmations",
    addGuests: language === "pt" ? "Adicionar Convidados" : "Add Guests",
    generateInvites: language === "pt" ? "Gerar convites em PDF" : "Generate PDF Invites",
    sendWhatsApp: language === "pt" ? "Enviar para todos" : "Send to All",
    name: language === "pt" ? "Nome" : "Name",
    contact: language === "pt" ? "Contacto" : "Contact",
    table: language === "pt" ? "Mesa" : "Table",
    people: language === "pt" ? "Pessoas" : "People",
    presence: language === "pt" ? "Presença" : "Presence",
    actions: language === "pt" ? "Ações" : "Actions",
    edit: language === "pt" ? "Editar" : "Edit",
    remove: language === "pt" ? "Remover" : "Remove",
    downloadPdf: language === "pt" ? "Baixar PDF" : "Download PDF",
    copyLink: language === "pt" ? "Copiar link do convite" : "Copy invite link",
    sendInvite: language === "pt" ? "Enviar convite por WhatsApp" : "Send invite via WhatsApp",
    managePresence: language === "pt" ? "Gerir Presença" : "Manage Presence",
    defaultStatus: language === "pt" ? "Pendente" : "Pending",
    notSent: language === "pt" ? "Não enviado" : "Not sent",
    linkOpened: language === "pt" ? "Abriu o convite" : "Opened the invite",
    sent: language === "pt" ? "Enviado" : "Sent",
    delivered: language === "pt" ? "Entregue" : "Delivered",
    read: language === "pt" ? "Visto" : "Seen",
    failed: language === "pt" ? "Falhou" : "Failed",
    statusConfirmado: language === "pt" ? "Confirmado" : "Confirmed",
    statusRejeitado: language === "pt" ? "Rejeitado" : "Rejected",
    statusPendente: language === "pt" ? "Pendente" : "Pending",
    selected: language === "pt" ? "convidados selecionados" : "guests selected",
    clearSelection: language === "pt" ? "Limpar" : "Clear",
    bulkDelete: language === "pt" ? "Eliminar" : "Delete",
    selectAll: language === "pt" ? "Selecionar todos" : "Select all",
    downloadLinks: language === "pt" ? "Baixar Links" : "Download Links",
linksDocTitle: language === "pt" ? "Links dos Convites" : "Invite Links",
linksDocGuestCol: language === "pt" ? "Nome do Convidado" : "Guest Name",
linksDocLinkCol: language === "pt" ? "Link do Convite" : "Invite Link",
linksGenerating: language === "pt" ? "Gerando links, aguarde..." : "Generating links, please wait...",
linksSuccess: language === "pt" ? "Documento com os links gerado com sucesso!" : "Links document generated successfully!",
linksError: language === "pt" ? "Erro ao gerar o documento de links." : "Error generating the links document.",
linksEmpty: language === "pt" ? "Nenhum convidado disponível para gerar links." : "No guests available to generate links.",
linksErrorLabel: language === "pt" ? "Erro ao gerar link" : "Error generating link",
  };

  const searchNormalized = normalizeSearch(search);
  const searchDigits = normalizeDigits(search);


const filteredGuests = guests.filter((guest) => {
  const matchesSearch =
    normalizeSearch(guest.nome).includes(searchNormalized) ||
    (guest.contacto && searchDigits && normalizeDigits(guest.contacto).includes(searchDigits)) ||
    (searchDigits && (guest.contactos_extra || []).some(c => normalizeDigits(c).includes(searchDigits))) ||
    (guest.mesa_name && normalizeSearch(guest.mesa_name).includes(searchNormalized));

  if (filter === "Todos") return matchesSearch;
  if (filter === "Confirmado") return matchesSearch && guest.status === "Confirmado";
  if (filter === "Rejeitado") return matchesSearch && guest.status === "Rejeitado";
  if (filter === "Pendente") return matchesSearch && guest.status === "Pendente";
  if (filter === "Parcial") {
    return (
      matchesSearch &&
      guest.status === "Confirmado" &&
      guest.numero_confirmado &&
      parseInt(guest.numero_confirmado) < parseInt(guest.validade || 1)
    );
  }
  const isEmailFunction = (value) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value || "");

  if (filter === "email") {
  return matchesSearch && isEmailFunction(guest.contacto);
}

  // Filtros de status do WhatsApp: o convidado entra se algum dos seus contactos tiver o estado
  const contactStatuses = getContactStatuses(guest).map(c => c.status);
  if (filter === "wa_sent") return matchesSearch && contactStatuses.includes("sent");
  if (filter === "wa_delivered") return matchesSearch && contactStatuses.includes("delivered");
  if (filter === "wa_read") return matchesSearch && contactStatuses.includes("read");
  if (filter === "wa_failed") return matchesSearch && contactStatuses.includes("failed");
  if (filter === "wa_not_sent") return matchesSearch && contactStatuses.some(s => !s);

  return matchesSearch;
});


const [sortConfig, setSortConfig] = useState({ key: null, direction: "asc" });

const handleSort = (key) => {
  setSortConfig((prev) => {
    if (prev.key === key) {
      return { key, direction: prev.direction === "asc" ? "desc" : "asc" };
    }
    return { key, direction: "asc" };
  });
};

const sortedGuests = [...filteredGuests].sort((a, b) => {
  if (!sortConfig.key) return 0;

  let aVal, bVal;
  switch (sortConfig.key) {
    case "nome":
      aVal = normalizeSearch(a.nome) || "";
      bVal = normalizeSearch(b.nome) || "";
      break;
    case "contacto":
      aVal = a.contacto || "";
      bVal = b.contacto || "";
      break;
    case "mesa":
      aVal = a.mesa_name || "";
      bVal = b.mesa_name || "";
      break;
    case "pessoas":
      aVal = parseInt(a.validade) || 1;
      bVal = parseInt(b.validade) || 1;
      break;
    case "status":
      aVal = a.status || "";
      bVal = b.status || "";
      break;
    case "whatsapp":
      aVal = a.whatsapp_message_status || "";
      bVal = b.whatsapp_message_status || "";
      break;
    default:
      return 0;
  }

  if (typeof aVal === "number" && typeof bVal === "number") {
    return sortConfig.direction === "asc" ? aVal - bVal : bVal - aVal;
  }

  aVal = aVal.toString().toLowerCase();
  bVal = bVal.toString().toLowerCase();
  if (aVal < bVal) return sortConfig.direction === "asc" ? -1 : 1;
  if (aVal > bVal) return sortConfig.direction === "asc" ? 1 : -1;
  return 0;
});

 useEffect(() => {
    setPage(1);
  }, [search, filter, sortConfig.key]);


const SortIcon = ({ column }) => {
  if (sortConfig.key !== column) return <FaSort className="gt-sort-icon" />;
  return sortConfig.direction === "asc" ? (
    <FaSortUp className="gt-sort-icon active" />
  ) : (
    <FaSortDown className="gt-sort-icon active" />
  );
};

const effectivePerPage = perPage === "custom" ? customPerPage : perPage;

  const totalPages = Math.ceil(sortedGuests.length / effectivePerPage);
  const paginatedGuests = sortedGuests.slice(
    (page - 1) * effectivePerPage, 
    page * effectivePerPage
  );

 

  

const handlePerPageChange = (e) => {
    const value = e.target.value;
    setPerPage(value);
    setPage(1); // voltar para primeira página
  };

  const handleCustomPerPageChange = (e) => {
    const value = parseInt(e.target.value);
    if (value > 0) {
      setCustomPerPage(value);
      setPage(1);
    }
  };

 const allFilteredSelected = 
  filteredGuests.length > 0 && 
  filteredGuests.every((g) => selectedIds.has(g.id));

const someFilteredSelected = 
  filteredGuests.some((g) => selectedIds.has(g.id)) && !allFilteredSelected;

  useEffect(() => {
  if (selectAllRef.current) {
    selectAllRef.current.indeterminate = someFilteredSelected;
  }
}, [someFilteredSelected]);

  const selectedGuests = guests.filter((g) => selectedIds.has(g.id));

  const toggleSelect = (id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

 const toggleSelectAll = () => {
  setSelectedIds((prev) => {
    const next = new Set(prev);
    
    if (allFilteredSelected) {
      // Desmarcar todos os filtrados
      filteredGuests.forEach((g) => next.delete(g.id));
    } else {
      // Marcar todos os filtrados
      filteredGuests.forEach((g) => next.add(g.id));
    }
    
    return next;
  });
};

  const clearSelection = () => setSelectedIds(new Set());

  const getTranslatedStatus = (status) => {
    if (status === "Confirmado") return t.statusConfirmado;
    if (status === "Rejeitado") return t.statusRejeitado;
    if (status === "Pendente") return t.statusPendente;
    return status;
  };

  const StatusBadge = ({ guest }) => {
    const { status, validade, numero_confirmado } = guest;

    if (
      status === "Confirmado" &&
      validade > 1 &&
      numero_confirmado &&
      numero_confirmado !== validade
    ) {
      return (
        <span className="gt-badge gt-badge-confirmado">
          {t.statusConfirmado} {numero_confirmado}/{validade}
        </span>
      );
    }

    const translated = getTranslatedStatus(status);
    const cls = status?.toLowerCase() || "pendente";

    return <span className={`gt-badge gt-badge-${cls}`}>{translated}</span>;
  };

  const WaBadge = ({ status, viewedAt }) => {
    const labels = {
      sent: t.sent,
      delivered: t.delivered,
      read: t.read,
      failed: t.failed,
      pending: t.pending,
    };

    return (
      <span className={`gt-wa gt-wa-${status || "none"}`}>
        <span className="gt-wa-dot" />
        {status ? labels[status] : t.notSent}
        {status === "read" && viewedAt && (
          <span className="gt-wa-time">
            ({new Date(viewedAt).toLocaleString(language === "pt" ? "pt-PT" : "en-US")})
          </span>
        )}
      </span>
    );
  };

  // Um badge por contacto; com mais de um contacto, mostra a que contacto pertence cada estado
  // Por baixo dos estados, indica se o convidado já abriu o link do convite (qualquer canal)
  const ContactStatusBadges = ({ guest }) => {
    const contactos = getContactStatuses(guest);
    const linkAberto = guest.link_aberto_em && (
      <span className="gt-link-opened" title={`${guest.link_aberturas || 1}x`}>
        {t.linkOpened} ({new Date(guest.link_aberto_em).toLocaleString(language === "pt" ? "pt-PT" : "en-US")})
      </span>
    );

    if (contactos.length === 1) {
      return (
        <div className="gt-wa-list">
          <WaBadge status={contactos[0].status} viewedAt={contactos[0].viewedAt} />
          {linkAberto}
        </div>
      );
    }

    return (
      <div className="gt-wa-list">
        {contactos.map(({ contacto, status, viewedAt }) => (
          <div key={contacto} className="gt-wa-item">
            <span className="gt-wa-contact">{contacto}</span>
            <WaBadge status={status} viewedAt={viewedAt} />
          </div>
        ))}
        {linkAberto}
      </div>
    );
  };

  // Chama o serviço diretamente com o id do convidado (o refetch do hook usava o id
  // do render anterior, devolvendo links errados/vazios na geração em massa)
  const getOrFetchConviteUrl = async (guest, tentativas = 2) => {
  if (guest.short_url) return guest.short_url;

  for (let i = 0; i < tentativas; i++) {
    try {
      const data = await convidadosService.getConvidadoConviteUrl(eventoId, guest.id);
      if (data?.convite_url) return data.convite_url;
    } catch (error) {
      console.error(`Erro ao obter link de ${guest.nome}:`, error);
    }
  }
  return null;
};



  const handleDownloadSinglePDF = async (guest) => {
  if (!siteUrl) {
    toast.error(
      language === "pt"
        ? "O site do evento ainda não está disponível."
        : "The event site is not ready yet."
    );
    return;
  }
  try {
    setLoading(true);
    await generateSingleGuestPDF(guest, siteUrl, tipoEvento, protagonistas, evento,sendInvitePDF,language );
    toast.success(
      language === "pt"
        ? `PDF gerado para ${guest.nome}`
        : `PDF generated for ${guest.nome}`
    );
  } catch (error) {
     console.error(error);
    toast.error(
     
      error.response?.data?.error ||
        (language === "pt" ? "Erro ao gerar PDF." : "Error generating PDF.")
    );
  } finally {
    setLoading(false);
  }
};

const handleDownloadLinksWord = async (guestsToExport) => {
  const targetGuests = guestsToExport && guestsToExport.length > 0
    ? guestsToExport
    : filteredGuests;

  if (targetGuests.length === 0) {
    toast.error(t.linksEmpty);
    return;
  }

  if (!siteUrl) {
    toast.error(
      language === "pt"
        ? "O site do evento ainda não está disponível."
        : "The event site is not ready yet."
    );
    return;
  }

  try {
    setLoading(true);
    toast.loading(t.linksGenerating, { id: "links-loading" });

    // Nome dos protagonistas (mesma lógica: 2 protagonistas invertem a ordem)
    const protagonistasNomes = Array.isArray(protagonistas) && protagonistas.length > 0
      ? (protagonistas.length === 2
          ? [
              protagonistas[1].nome_completo || protagonistas[1].primeiro_nome,
              protagonistas[0].nome_completo || protagonistas[0].primeiro_nome,
            ].join(" & ")
          : protagonistas.map((p) => p.nome_completo || p.primeiro_nome).join(" & "))
      : "";

    const tituloDocumento = protagonistasNomes
      ? `${t.linksDocTitle} — ${protagonistasNomes}`
      : t.linksDocTitle;

    // Obtém os links (sequencialmente, pois o hook usa estado partilhado)
    const rows = [];
    for (const guest of targetGuests) {
      const link = await getOrFetchConviteUrl(guest);
      rows.push({ nome: guest.nome, link: link || t.linksErrorLabel });
    }

    const [{ Document, Packer, Table, TableRow, TableCell, Paragraph, TextRun, WidthType, HeadingLevel, AlignmentType }, { saveAs }] = await Promise.all([import("docx"), import("file-saver")]);
    const tableRows = [
      new TableRow({
        tableHeader: true,
        children: [
          new TableCell({
            width: { size: 40, type: WidthType.PERCENTAGE },
            children: [new Paragraph({ children: [new TextRun({ text: t.linksDocGuestCol, bold: true })] })],
          }),
          new TableCell({
            width: { size: 60, type: WidthType.PERCENTAGE },
            children: [new Paragraph({ children: [new TextRun({ text: t.linksDocLinkCol, bold: true })] })],
          }),
        ],
      }),
      ...rows.map(
        (row) =>
          new TableRow({
            children: [
              new TableCell({ children: [new Paragraph(row.nome)] }),
              new TableCell({ children: [new Paragraph(row.link)] }),
            ],
          })
      ),
    ];

    const doc = new Document({
      sections: [
        {
          children: [
            new Paragraph({
              heading: HeadingLevel.HEADING_1,
              alignment: AlignmentType.CENTER,
              children: [new TextRun({ text: tituloDocumento, bold: true })],
            }),
            new Paragraph({ text: "" }),
            new Table({
              width: { size: 100, type: WidthType.PERCENTAGE },
              rows: tableRows,
            }),
          ],
        },
      ],
    });

    const blob = await Packer.toBlob(doc);
    const nomeArquivo = protagonistasNomes
      ? `links-convites-${protagonistasNomes.replace(/\s+/g, "-").toLowerCase()}.docx`
      : `links-convites-${new Date().toISOString().slice(0, 10)}.docx`;

    saveAs(blob, nomeArquivo);
    toast.success(t.linksSuccess, { id: "links-loading" });
  } catch (error) {
    console.error(error);
    toast.error(t.linksError, { id: "links-loading" });
  } finally {
    setLoading(false);
  }
};

const handleDownloadSelectedPDFs = async () => {
 
  if (selectedGuests.length === 0) {
    toast.error(
      language === "pt"
        ? "Nenhum convidado selecionado para gerar PDFs."
        : "No guests selected to generate PDFs."
    );
    return;
  }

  try {
    setLoading(true);
    for (const gu of selectedGuests) {
      
      const guest = guests.find((g) => g.id === gu.id);
      if (guest) {       
        await generateSingleGuestPDF(guest, siteUrl, tipoEvento, protagonistas, evento,sendInvitePDF,language );
        toast.success(
          language === "pt"
            ? `PDF gerado para ${guest.nome}`
            : `PDF generated for ${guest.nome}`
        );
      }
    }
  } catch (error) {
    toast.error(
      error.response?.data?.error ||
        (language === "pt" ? "Erro ao gerar PDFs selecionados." : "Error generating selected PDFs.")
    );
  } finally {
    setLoading(false);
  }
};

  const handleOpenSendAllConfirm = () => {
  if (!filteredGuests.length) {
    toast.error(language === "pt" ? "Não há convidados para enviar convite." : "No guests to send invite.");
    return;
  }
  setIsSendAllConfirmOpen(true);
};

// Mensagem depois de enviar: o WhatsApp sai logo; os emails ficam na fila e saem aos poucos
const avisarEnvio = (res, totalConvidados) => {
  const emails = res?.filaEmail?.total ?? 0;
  if (!emails) {
    toast.success(
      language === "pt"
        ? `Convites enviados com sucesso para ${totalConvidados} convidados!`
        : `Invites sent successfully to ${totalConvidados} guests!`
    );
    return;
  }
  const whats = res?.whatsapp ?? 0;
  toast.success(
    language === "pt"
      ? `${whats ? `${whats} convites enviados por WhatsApp. ` : ""}${emails} convites por email vão sair aos poucos (o Gmail não aceita muitos de uma vez). Acompanhe no aviso em baixo, à esquerda.`
      : `${whats ? `${whats} invites sent via WhatsApp. ` : ""}${emails} email invites will go out gradually (Gmail doesn't accept many at once). Follow the progress at the bottom left.`,
    { duration: 7000 }
  );
};

const handleConfirmSendAll = async () => {
  const ids = filteredGuests.map((g) => g.id);

  try {
    const res = await sendBulkInvite.mutateAsync({ ids, site_url: siteUrl });
    avisarEnvio(res, ids.length);
    setIsSendAllConfirmOpen(false);
  } catch {
    toast.error(language === "pt" ? "Erro ao enviar convites." : "Error sending invites.");
  }
};

  const handleSendSingleWhatsApp = async (guest) => {
    if (!guest?.id) return;

    try {
      await sendBulkInvite.mutateAsync({ ids: [guest.id], site_url: siteUrl });
      toast.success(language === "pt" ? `Convite enviado para ${guest.nome}` : `Invite sent to ${guest.nome}`);
    } catch {
      toast.error(language === "pt" ? "Erro ao enviar convite." : "Error sending invite.");
    }
  };

  const handleOpenSingleWhatsAppConfirm = (guest) => {
    if (!guest?.id) return;
    setSingleWhatsAppGuest(guest);
    setIsSendSingleConfirmOpen(true);
  };

  const handleCloseSingleWhatsAppConfirm = () => {
    setIsSendSingleConfirmOpen(false);
    setSingleWhatsAppGuest(null);
  };

  const handleConfirmSendSingle = async () => {
    if (!singleWhatsAppGuest) return;
    await handleSendSingleWhatsApp(singleWhatsAppGuest);
    handleCloseSingleWhatsAppConfirm();
  };

  const handleBulkWhatsApp = async () => {
    const ids = [...selectedIds];
    try {
      const res = await sendBulkInvite.mutateAsync({ ids, site_url: siteUrl });
      avisarEnvio(res, ids.length);
      clearSelection();
    } catch {
      toast.error(language === "pt" ? "Erro ao enviar convites." : "Error sending invites.");
    }
  };
const handleBulkDelete = () => {
  if (selectedIds.size === 0) return;

  if (selectedIds.size === 1) {
    handleDelete(selectedGuests[0]); 
    return;
  }

  setDeletingGuest(selectedGuests);
  setIsDeleteOpen(true);
};

  const handleBulkPdf = () => {
    setIsExportLoading(true);
  };

const handleCopyConvidadoUrl = async (guest) => {
  if (guest.short_url) {
    try {
      await navigator.clipboard.writeText(guest.short_url);
      toast.success(
        language === "pt"
          ? `Link do convite de ${guest.nome} copiado!`
          : `${guest.nome}'s invite link copied!`
      );
    } catch {
      toast.error(
        language === "pt"
          ? "Erro ao copiar link."
          : "Error copying link."
      );
    }
    return;
  }

  setLoading(true);

  try {
    const url = await getOrFetchConviteUrl(guest);

    if (url) {
      await navigator.clipboard.writeText(url);
      toast.success(
        language === "pt"
          ? "Link copiado!"
          : "Link copied!"
      );
    } else {
      toast.error(
        language === "pt"
          ? "URL do convite não encontrada."
          : "Invite URL not found."
      );
    }
  } catch {
    toast.error(
      language === "pt"
        ? "Erro ao gerar o link do convite. Tente novamente."
        : "Error generating invite link. Please try again."
    );
  } finally {
    setLoading(false);
  }
};

  const ActionBtns = ({ guest }) => (
    <>
      {[
        { icon: <FaEdit />, cls: "", title: t.edit, onClick: () => handleEdit(guest) },
        { icon: <FaTrash />, cls: "danger", title: t.remove, onClick: () => handleDelete(guest) },
        {
          icon: <FaFilePdf />,
          cls: "blue",
          title: t.downloadPdf,
          onClick: () => handleDownloadSinglePDF(guest),
          disabled: !evento?.data.site_url || sendBulkInvite.isPending,
        },
        {
          icon: <FaPaperclip />,
          cls: "",
          title: t.copyLink,
          onClick: () => handleCopyConvidadoUrl(guest),
          disabled: !evento?.data.site_url || sendBulkInvite.isPending || loading,
        },
        {
          icon: <FaWhatsapp />,
          cls: "green",
          title: t.sendInvite,
          onClick: () => handleOpenSingleWhatsAppConfirm(guest),
          disabled:
            !evento?.data.whatsapp_enabled ||
            !evento?.data.site_url ||
            sendBulkInvite.isPending,
        },
        {
          icon: <FaEye />,
          cls: "",
          title: t.managePresence,
          onClick: () => handleManagePresence(guest),
        },
      ].map(({ icon, cls, title, onClick, disabled }, i) => (
        <motion.button
          key={i}
          className={`gt-icon-btn ${cls}`}
          title={title}
          onClick={onClick}
          whileHover={{ scale: 1.15 }}
          whileTap={{ scale: 0.9 }}
          disabled={disabled}
        >
          {sendBulkInvite.isPending ? "..." : icon}
        </motion.button>
      ))}
    </>
  );

  const Pagination = ({ page, totalPages, total, perPage, setPage }) => {
    const start = (page - 1) * perPage + 1;
    const end = Math.min(page * perPage, total);
    const pages = Array.from({ length: totalPages }, (_, i) => i + 1);
    return (
      <div className="gt-pagination">
        <span className="gt-pg-info">
          {start}–{end}
        </span>
        <div className="gt-pg-controls">
          <button className="gt-pg-btn" onClick={() => setPage((p) => p - 1)} disabled={page === 1}>
            ‹
          </button>
          {pages.map((p) => (
            <button
              key={p}
              className={`gt-pg-btn ${p === page ? "active" : ""}`}
              onClick={() => setPage(p)}
            >
              {p}
            </button>
          ))}
          <button className="gt-pg-btn" onClick={() => setPage((p) => p + 1)} disabled={page === totalPages}>
            ›
          </button>
        </div>
      </div>
    );
  };

  const handleFormSuccess = () => setIsFormOpen(false);

  const handleEdit = (guest) => {
    setEditingGuest(guest);
    setIsEditOpen(true);
  };

  const handleEditSuccess = () => {
    setIsEditOpen(false);
    setEditingGuest(null);
  };

  const handleDelete = (guest) => {
    setDeletingGuest(guest);
    setIsDeleteOpen(true);
  };

  const handleDeleteSuccess = () => {
    clearSelection();
    setIsDeleteOpen(false);
    setDeletingGuest(null);
  };

  const handleManagePresence = (guest) => {
    setSelectedGuestForAttendance(guest);
    setIsAttendanceModalOpen(true);
  };

  const handleAttendanceUpdated = () => {};

  return (
    <div className="table-side-newConvidado">


      <div className="info-controls-newConvidado">
        <button className="sdb-btn-cancel" onClick={() => setIsFormOpen(true)}>
          <FaPlus size={14} /> {t.addGuests}
        </button>

     <button
  className="sdb-btn-cancel"
  onClick={handleOpenSendAllConfirm}
  disabled={
    sendBulkInvite.isPending ||
    filteredGuests.length === 0 ||
    !evento?.data.site_url ||
    !evento?.data.whatsapp_enabled
  }
>
  <FaWhatsapp size={14} /> {t.sendWhatsApp}
  {sendBulkInvite.isPending && " ..."}
</button>


        <GenerateGuestPDFs eventoId={eventoId} tipoEvento={tipoEvento} siteUrl={siteUrl} guests={guests} evento={evento} buttonClass="sdb-btn-cancel" icon={<FaFilePdf />} label={t.generateInvites} />

             <button
    className="sdb-btn-cancel"
    onClick={() => handleDownloadLinksWord(filteredGuests)}
    disabled={loading || !siteUrl || filteredGuests.length === 0}
  >
    <FaFileWord size={14} /> {t.downloadLinks}
  </button>         
      </div>

      <div className="controls-newConvidado">
        <div className="search-box-newConvidado">
          <FaSearch />
          <input
            type="text"
            placeholder={t.searchPlaceholder}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="filter-box-newConvidado">
          <FaFilter />
         <select value={filter} onChange={(e) => setFilter(e.target.value)}>
        <option value="Todos">{t.all}</option>
        <option value="email">
  {language === "pt" ? "Somente E-mails" : "Email Contacts"}
</option>
        <option value="Confirmado">{t.confirmed}</option>
        <option value="Rejeitado">{t.rejected}</option>
        <option value="Pendente">{t.pending}</option>
        <option value="Parcial">{t.partial}</option>
        <optgroup label={t.waGroup}>
          <option value="wa_sent">{t.sent}</option>
          <option value="wa_delivered">{t.delivered}</option>
          <option value="wa_read">{t.read}</option>
          <option value="wa_failed">{t.failed}</option>
          <option value="wa_not_sent">{t.notSent}</option>
        </optgroup>
      </select>
        </div>
      </div>

      <div className="info-controls-newConvidado">
        <ExportGuestsExcel
          guests={filteredGuests}
          loading={isExportLoading}
          setLoading={setIsExportLoading}
          filter={filter}
          language={language}
        />

        <ExportGuestsPDFNew
          guests={selectedIds.size > 0 ? selectedGuests : filteredGuests}
          isSelection={selectedIds.size > 0}
          loading={isExportLoading}
          setLoading={setIsExportLoading}
          filter={filter}
          language={language}
        />
      </div>

      <AnimatePresence>
        {selectedIds.size > 0 && (
          <motion.div
            className="gt-bulk-bar"
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.2 }}
          >
            <span className="gt-bulk-count">{selectedIds.size}</span>
            <span className="gt-bulk-label">{t.selected}</span>

            <motion.button
              className="gt-bulk-btn gt-bulk-wa"
              onClick={handleBulkWhatsApp}
              disabled={sendBulkInvite.isPending || !evento?.data.whatsapp_enabled || !evento?.data.site_url}
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
            >
              <FaWhatsapp size={13} /> WhatsApp
            </motion.button>

            <motion.button
              className="gt-bulk-btn gt-bulk-pdf"
              onClick={handleDownloadSelectedPDFs}
              disabled={!evento?.data.site_url}
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
            >
              <FaFilePdf size={13} /> PDF
            </motion.button>

            <motion.button
              className="gt-bulk-btn gt-bulk-del"
              onClick={handleBulkDelete}
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
            >
              <FaTrash size={12} /> {t.bulkDelete}
            </motion.button>

            <motion.button
              className="gt-bulk-btn gt-bulk-clear"
              onClick={clearSelection}
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
            >
              ✕ {t.clearSelection}
            </motion.button>


<motion.button
  className="gt-bulk-btn gt-bulk-pdf"
  onClick={() => handleDownloadLinksWord(selectedGuests)}
  disabled={!evento?.data.site_url}
  whileHover={{ scale: 1.04 }}
  whileTap={{ scale: 0.96 }}
>
  <FaFileWord size={13} /> {t.downloadLinks}
</motion.button>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="gt-wrapper">
        <table className="gt">
          <thead>
  <tr>
    <th className="gt-th-check">
      <input
        type="checkbox"
        ref={selectAllRef}
        checked={allFilteredSelected}
        onChange={toggleSelectAll}
        title={t.selectAll}
      />
    </th>
    <th className="gt-th-sortable" onClick={() => handleSort("nome")}>
      <span className="gt-th-sort-label">{t.name} <SortIcon column="nome" /></span>
    </th>
    <th className="gt-th-sortable" onClick={() => handleSort("contacto")}>
      <span className="gt-th-sort-label">{t.contact} <SortIcon column="contacto" /></span>
    </th>
    <th className="gt-th-sortable" onClick={() => handleSort("mesa")}>
      <span className="gt-th-sort-label">{t.table} <SortIcon column="mesa" /></span>
    </th>
    <th className="gt-th-sortable" onClick={() => handleSort("pessoas")}>
      <span className="gt-th-sort-label">{t.people} <SortIcon column="pessoas" /></span>
    </th>
    <th className="gt-th-sortable" onClick={() => handleSort("status")}>
      <span className="gt-th-sort-label">{t.presence} <SortIcon column="status" /></span>
    </th>
    <th className="gt-th-sortable" onClick={() => handleSort("whatsapp")}>
      <span className="gt-th-sort-label">Status WhatsApp <SortIcon column="whatsapp" /></span>
    </th>
    <th>{t.actions}</th>
  </tr>
</thead>
          <tbody>
            {paginatedGuests.map((guest) => (
              <tr
                key={guest.id}
                className={selectedIds.has(guest.id) ? "gt-row-selected" : ""}
              >
                <td className="gt-td-check">
                  <input
                    type="checkbox"
                    checked={selectedIds.has(guest.id)}
                    onChange={() => toggleSelect(guest.id)}
                  />
                </td>
                <td>
                  <div className="gt-name-cell">
                    <span>{guest.nome}</span>
                  </div>
                </td>
                <td className="gt-muted">
                  {guest.contacto}
                  {(guest.contactos_extra || []).map(c => (
                    <div key={c} style={{ fontSize: "0.85em" }}>{c}</div>
                  ))}
                </td>
                <td className="gt-muted">{guest.mesa_name || "—"}</td>
                <td className="gt-center">{guest.validade || 1}</td>
                <td>
                  <StatusBadge guest={guest} />
                </td>
                <td>
                  <ContactStatusBadges guest={guest} />
            </td>
                <td>
                  <div className="gt-actions">
                    <ActionBtns guest={guest} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <Pagination
          page={page}
        totalPages={totalPages}
        total={filteredGuests.length}
        perPage={effectivePerPage}
        setPage={setPage}
        />
        <div className="gt-page-size-container">
          <span>Mostrar:</span>
          <select value={perPage} onChange={handlePerPageChange} className="gt-per-page-select">
            <option value={15}>15</option>
            <option value={20}>20</option>
            <option value={25}>25</option>
            <option value={30}>30</option>
            <option value={35}>35</option>
            <option value="custom">Personalizado</option>
          </select>

          {perPage === "custom" && (
            <input
              type="number"
              min="1"
              max="200"
              value={customPerPage}
              onChange={handleCustomPerPageChange}
              className="gt-custom-per-page"
            />
          )}
          <span>por página</span>
        </div>
        
      </div>

      <div className="gt-cards">
        {paginatedGuests.length > 0 && (
    <div className="gt-cards-select-all" style={{marginBottom:"20px"}}>
      <input
        type="checkbox"
        ref={selectAllRef}
        checked={allFilteredSelected}
        onChange={toggleSelectAll}
      />
      <span>{t.selectAll}</span>
      {selectedIds.size > 0 && (
        <span className="gt-cards-selected-count">
          ({selectedIds.size} {t.selected})
        </span>
      )}
    </div>
  )}
      
        {paginatedGuests.map((guest) => (
          <div
            key={guest.id}
            className={`gt-card ${selectedIds.has(guest.id) ? "gt-card-selected" : ""}`}
          >
            <div className="gt-card-header">
              <input
                type="checkbox"
                className="gt-card-checkbox"
                checked={selectedIds.has(guest.id)}
                onChange={() => toggleSelect(guest.id)}
              />
              <div style={{ flex: 1 }}>
                <div className="gt-card-name">{guest.nome}</div>
                <div className="gt-card-contact">
                  {[guest.contacto, ...(guest.contactos_extra || [])].join(" · ")}
                </div>
              </div>
              <StatusBadge guest={guest} />
            </div>
            <div className="gt-card-body">
              <div>
                <div className="gt-card-label">{t.table}</div>
                <div className="gt-card-val">{guest.mesa_name || "—"}</div>
              </div>
              <div>
                <div className="gt-card-label">{t.people}</div>
                <div className="gt-card-val">{guest.validade || 1}</div>
              </div>
              <div className="gt-card-full">
                <div className="gt-card-label">WhatsApp</div>
                <ContactStatusBadges guest={guest} />
              </div>
            </div>
            <div className="gt-card-footer">
              <ActionBtns guest={guest} />
            </div>
          </div>
        ))}
        <Pagination
         page={page}
        totalPages={totalPages}
        total={filteredGuests.length}
        perPage={effectivePerPage}
        setPage={setPage}
        />
        <div className="gt-page-size-container">
          <span>Mostrar:</span>
          <select value={perPage} onChange={handlePerPageChange} className="gt-per-page-select">
            <option value={15}>15</option>
            <option value={20}>20</option>
            <option value={25}>25</option>
            <option value={30}>30</option>
            <option value={35}>35</option>
            <option value="custom">Personalizado</option>
          </select>

          {perPage === "custom" && (
            <input
              type="number"
              min="1"
              max="200"
              value={customPerPage}
              onChange={handleCustomPerPageChange}
              className="gt-custom-per-page"
            />
          )}
          <span>por página</span>
        </div>
        
        
      </div>
      
        
     
      

      <SectionConvidados
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        onSuccess={handleFormSuccess}
        eventoId={eventoId}
      />

      <EditGuestForm
        isOpen={isEditOpen}
        onClose={() => {
          setIsEditOpen(false);
          setEditingGuest(null);
        }}
        guest={editingGuest}
        onSuccess={handleEditSuccess}
      />

      <DeleteGuestConfirm
        isOpen={isDeleteOpen}
        onClose={() => {
          setIsDeleteOpen(false);
          setDeletingGuest(null);
        }}
        guest={deletingGuest}
        onSuccess={handleDeleteSuccess}
      />
      <SendWhatsAppConfirm
  isOpen={isSendAllConfirmOpen}
  onClose={() => setIsSendAllConfirmOpen(false)}
  onConfirm={handleConfirmSendAll}
  count={filteredGuests.length}
  loading={sendBulkInvite.isPending}
/>

      <SendWhatsAppConfirm
        isOpen={isSendSingleConfirmOpen}
        onClose={handleCloseSingleWhatsAppConfirm}
        onConfirm={handleConfirmSendSingle}
        count={1}
        guestName={singleWhatsAppGuest?.nome}
        loading={sendBulkInvite.isPending}
      />

      <GuestAttendanceModal
        isOpen={isAttendanceModalOpen}
        onClose={() => {
          setIsAttendanceModalOpen(false);
          setSelectedGuestForAttendance(null);
        }}
        guest={selectedGuestForAttendance}
        eventoId={eventoId}
        onAttendanceUpdated={handleAttendanceUpdated}
        language={language}
      />
    </div>
  );
}