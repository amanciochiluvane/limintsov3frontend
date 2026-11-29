import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ConviteEditorCard } from "../../convite/painel/ConviteEditorCard";
import { editorDoCliente } from "../../convite/disponivel";
import NewMockupInvite from "./Componentes/NewMockupInvite";
import NewInfoEvent from "./Componentes/NewInfoEvent";
import "./NewDashboard.css";
import { useLanguage } from "../../contexts/LanguageContext";
import Header from "../../components/Header/Header";

import { useCurrentUser } from "../../hooks/useEventos";
import { useEventoById, useUpdateEventoPATCH } from "../../hooks/useEventos";

const NewDashboard = () => {
  const [activeSectionId, setActiveSectionId] = useState("");
  const [mobilePreviewOpen, setMobilePreviewOpen] = useState(false);
  // o convite no telemóvel recarrega quando o cliente grava uma secção
  const [versaoConvite, setVersaoConvite] = useState(0);
  const { language } = useLanguage();
  const { data: currentUser } = useCurrentUser();
  const { mutate: updateEventoPatch } = useUpdateEventoPATCH();
  const navigate = useNavigate();

  const eventoId = currentUser?.user.evento_id;
  

  const { data: evento } = useEventoById(eventoId);

  const t = {
    fabLabel: language === "pt" ? "Ver convite" : "View invite",
    closeMobile: language === "pt" ? "Fechar" : "Close",
  };

  const handleSectionClick = (id) => {
    setActiveSectionId((prev) => (prev === id ? "" : id));
  };

  const iframeSrc = evento?.data.site_url 
    ? `${evento.data.site_url}` 
    : "";

    
const protagonistasUnicos = React.useMemo(() => {
  if (!evento?.data?.protagonistas || !Array.isArray(evento.data.protagonistas)) 
    return [];

  const seen = new Set();
  return evento.data.protagonistas.filter((prot) => {
    if (seen.has(prot.id)) return false;
    seen.add(prot.id);
    return true;
  });
}, [evento?.data?.protagonistas]);

const coupleName = protagonistasUnicos
  .map(p => p.primeiro_nome)
  .join(' & ') || "";
  
  const eventDate = evento?.data.data_evento ;
  const couplePhoto = evento?.data.foto_perfil;

  // convite feito no editor (fase 1: só a equipa o edita; depois o admin ativa-o evento a evento)
  const editorAtivo = editorDoCliente && !!evento?.data?.editor_ativo;
  const editorCard = editorAtivo && eventoId && (
    <div className="dashboard-editor-card-NewDashboard">
      <ConviteEditorCard eventoId={eventoId} language={language} onOpen={() => navigate('/convite/editor')} />
    </div>
  );

  return (
    <div className="dashboard-root-NewDashboard">
      <Header />
 
      <div className="dashboard-grid-NewDashboard">
        <div className="dashboard-left-NewDashboard">
          <NewMockupInvite key={`${evento?.data?.updated_at}-${versaoConvite}`}  iframeSrc={iframeSrc} language={language} evento={evento} />
        </div>

        <div className="dashboard-right-NewDashboard">
          {editorCard}
          <NewInfoEvent
            coupleName={coupleName}
            eventDate={eventDate}
            couplePhoto={couplePhoto}
            language={language}
            onSectionClick={handleSectionClick}
            activeSectionId={activeSectionId}
            evento={evento}
            updateEventoPatch={updateEventoPatch}
            onPaletaChange={() => setVersaoConvite((v) => v + 1)}
          />
        </div>
      </div>

      <div className="dashboard-mobile-info-NewDashboard">
        {editorCard}
        <NewInfoEvent
          coupleName={coupleName}
          eventDate={eventDate}
          couplePhoto={couplePhoto}
          language={language}
          onSectionClick={handleSectionClick}
          activeSectionId={activeSectionId}
          evento={evento}
        />
      </div>

      <button
        className="dashboard-fab-NewDashboard"
        onClick={() => setMobilePreviewOpen(true)}
        aria-label={t.fabLabel}
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
          <rect x="5" y="2" width="14" height="20" rx="3" ry="3" />
          <circle cx="12" cy="18" r="1" />
        </svg>
        <span>{t.fabLabel}</span>
      </button>

     {mobilePreviewOpen && (
  <div
    className="dashboard-overlay-NewDashboard"
    onClick={() => setMobilePreviewOpen(false)}
  >
    <div
      className="dashboard-overlay-inner-NewDashboard"
      onClick={(e) => e.stopPropagation()}
    >
      <button
        className="dashboard-overlay-close-NewDashboard"
        onClick={() => setMobilePreviewOpen(false)}
        aria-label={t.closeMobile}
      >
        ✕
      </button>

      <NewMockupInvite key={`${evento?.data?.updated_at}-${versaoConvite}`} iframeSrc={iframeSrc} language={language} evento={evento} />
    </div>
  </div>
)}
    </div>
  );
};

export default NewDashboard;