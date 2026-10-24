import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { ConviteEditorCard } from "../../convite/painel/ConviteEditorCard";
import NewMockupInvite from "./Componentes/NewMockupInvite";
import NewInfoEvent from "./Componentes/NewInfoEvent";
import "./NewDashboard.css";
import { useLanguage } from "../../contexts/LanguageContext";
import Header from "../../components/Header/Header";
import CoresPainel from "./Componentes/CoresPainel";
import TemplatesPainel from "./Componentes/TemplatesPainel";
import { IoColorPaletteOutline } from "react-icons/io5";
import { HiOutlineSquares2X2 } from "react-icons/hi2";

import { useCurrentUser } from "../../hooks/useEventos";
import { useEventoById, useUpdatePaletaEscolhida,useUpdateEventoPATCH } from "../../hooks/useEventos";


const NewDashboard = () => {
  const [activeSectionId, setActiveSectionId] = useState("");
  const [mobilePreviewOpen, setMobilePreviewOpen] = useState(false);
  const [activeTab, setActiveTab] = useState(null);
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [customColors, setCustomColors] = useState(["#c9a87c", "#f0e4c8", "#000", "#8a7055"]);
const [paletaKey, setPaletaKey] = useState(0);
  const { language } = useLanguage();
  const { data: currentUser } = useCurrentUser();
  const { mutate: updateEventoPatch } = useUpdateEventoPATCH();
  const navigate = useNavigate();


  const eventoId = currentUser?.user.evento_id;
  

  const { data: evento } = useEventoById(eventoId);




  const coresRef = useRef(null);
  const templatesRef = useRef(null);

  const t = {
    fabLabel: language === "pt" ? "Ver convite" : "View invite",
    closeMobile: language === "pt" ? "Fechar" : "Close",
  };

  const handleSectionClick = (id) => {
    setActiveSectionId((prev) => (prev === id ? "" : id));
  };



  // Fecha popups ao clicar fora
  useEffect(() => {
    const handler = (e) => {
      if (
        coresRef.current && !coresRef.current.contains(e.target) &&
        templatesRef.current && !templatesRef.current.contains(e.target)
      ) {
        setActiveTab(null);
      }
    };

    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);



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

  // convite feito no editor (o admin ativa o editor evento a evento)
  const editorAtivo = !!evento?.data?.editor_ativo;
  const conviteNoEditor = evento?.data?.convite_modo === 'editor';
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
          {!evento?.data.convite_manual && !conviteNoEditor && evento?.data.pacote_id==23 &&  (
                <div className="mockup-toolbar-NewDashboard">
            <div className="toolbar-popup-anchor-NewDashboard" ref={coresRef}>
             {iframeSrc && (
                 <button
                className={`mockup-tool-btn-NewDashboard ${activeTab === 'cores' ? 'active' : ''}`}
                onClick={() => setActiveTab(prev => prev === 'cores' ? null : 'cores')}
              >
                <IoColorPaletteOutline />
              </button>
             )}
             

               {iframeSrc && !evento?.data?.paleta_escolhida && activeTab !== 'cores' && (
    <div className="templates-hint-NewDashboard">
      {language === "pt" ? "Escolha uma paleta!" : "Choose a palette!"}
    </div>
  )}


              {activeTab === 'cores' && eventoId && evento?.data  && (
                <div className="toolbar-popup-NewDashboard toolbar-popup--left-NewDashboard">
                  <CoresPainel
                    eventoId={eventoId}
                    siteUrl={evento.data.site_url}
                    paletaescolhida={ evento.data.paleta_escolhida}
                    language={language}
                    onPaletaChange={() => setPaletaKey(k => k + 1)}
                  />
                </div>
              )}
            </div>

            <div className="toolbar-popup-anchor-NewDashboard" ref={templatesRef}>
              <button
                className={`mockup-tool-btn-NewDashboard ${activeTab === 'templates' ? 'active' : ''}`}
                onClick={() => setActiveTab(prev => prev === 'templates' ? null : 'templates')}
              >
                <HiOutlineSquares2X2 />
              </button>

              {!iframeSrc && activeTab !== 'templates' && (
              <div className="templates-hint-NewDashboard">
                {language === "pt" ? "Escolha um template!" : "Choose a template!"}
              </div>
            )}

              {activeTab === 'templates' && (
                <div className="toolbar-popup-NewDashboard toolbar-popup--left-NewDashboard">
                  <TemplatesPainel
                    selected={selectedTemplate}
                    onSelect={setSelectedTemplate}
                    language={language}
                  />
                </div>
              )}
            </div>
          </div>
          )
            
          }
        

          <NewMockupInvite key={ paletaKey || evento?.data?.updated_at}  iframeSrc={iframeSrc} language={language} evento={evento} />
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
            onPaletaChange={() => setPaletaKey(k => k + 1)}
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

       {!evento?.data.convite_manual && !conviteNoEditor &&(
 <div className="mockup-toolbar-NewDashboard">
        <div className="toolbar-popup-anchor-NewDashboard">
          {iframeSrc && (
                 <button
                className={`mockup-tool-btn-NewDashboard ${activeTab === 'cores' ? 'active' : ''}`}
                onClick={() => setActiveTab(prev => prev === 'cores' ? null : 'cores')}
              >
                <IoColorPaletteOutline />
              </button>
             )}
                 {iframeSrc && !evento?.data?.paleta_escolhida && activeTab !== 'cores' && (
    <div className="templates-hint-NewDashboard">
      {language === "pt" ? "Escolha uma paleta!" : "Choose a palette!"}
    </div>
  )}

          {activeTab === 'cores' && eventoId && evento?.data && (
            <div className="toolbar-popup-NewDashboard toolbar-popup--left-NewDashboard">
              <CoresPainel
                eventoId={eventoId}
                siteUrl={evento.data.site_url}
                paletaescolhida={evento.data.paleta_escolhida}
                language={language}
                onPaletaChange={() => setPaletaKey(k => k + 1)}
              />
            </div>
          )}
        </div>

        <div className="toolbar-popup-anchor-NewDashboard">
          <button
            className={`mockup-tool-btn-NewDashboard ${activeTab === 'templates' ? 'active' : ''}`}
            onClick={() => setActiveTab(prev => prev === 'templates' ? null : 'templates')}
          >
            <HiOutlineSquares2X2 />
          </button>
           {!iframeSrc && activeTab !== 'templates' && (
              <div className="templates-hint-NewDashboard">
                {language === "pt" ? "Escolha um template!" : "Choose a template!"}
              </div>
            )}

          {activeTab === 'templates' && (
            <div className="toolbar-popup-NewDashboard toolbar-popup--left-NewDashboard">
              <TemplatesPainel
                selected={selectedTemplate}
                onSelect={setSelectedTemplate}
                language={language}
              />
            </div>
          )}
        </div>
      </div>
       )}

     

      <NewMockupInvite key={ paletaKey || evento?.data?.updated_at} iframeSrc={iframeSrc} language={language} evento={evento} />
    </div>
  </div>
)}
    </div>
  );
};

export default NewDashboard;