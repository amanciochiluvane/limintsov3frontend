import React, { useState, useRef, useCallback } from "react";
import "./NewMockupInvite.css";
import { CiCircleAlert } from "react-icons/ci";

const NewMockupInvite = ({ iframeSrc , language,evento  }) => {
  const [zoom, setZoom] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const containerRef = useRef(null);

  const ZOOM_STEP = 0.15;
  const MIN_ZOOM = 0.5;
  const MAX_ZOOM = 2;

  const zoomIn = useCallback(() => {
    setZoom((z) => Math.min(+(z + ZOOM_STEP).toFixed(2), MAX_ZOOM));
  }, []);

  const zoomOut = useCallback(() => {
    setZoom((z) => Math.max(+(z - ZOOM_STEP).toFixed(2), MIN_ZOOM));
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (!isFullscreen) {
      if (containerRef.current?.requestFullscreen) {
        containerRef.current.requestFullscreen();
      }
      setIsFullscreen(true);
    } else { 
      if (document.exitFullscreen) {
        document.exitFullscreen();
      }
      setIsFullscreen(false);
    }
  }, [isFullscreen]);

  // Sync state when user presses Escape key
  React.useEffect(() => {
    const handler = () => {
      if (!document.fullscreenElement) setIsFullscreen(false);
    };
    document.addEventListener("fullscreenchange", handler);
    return () => document.removeEventListener("fullscreenchange", handler);
  }, []);

  const t = {
    fullscreen: language === "pt" ? "Modo tela cheia" : "Fullscreen mode",
    exitFullscreen: language === "pt" ? "Sair da tela cheia" : "Exit fullscreen",
    zoomIn: language === "pt" ? "Ampliar" : "Zoom in",
    zoomOut: language === "pt" ? "Reduzir" : "Zoom out",
  };

  return (
    <div
      className={`mockup-wrapper-NewMockupInvite${isFullscreen ? " fullscreen-NewMockupInvite" : ""}`}
      ref={containerRef}
    >
      {/* Phone frame */}
      <div
        className="mockup-scaler-NewMockupInvite"
        style={{ transform: `scale(${zoom})` }}
      >
        <div className="phone-frame-NewMockupInvite">
          {/* Notch */}
          <div className="phone-notch-NewMockupInvite">
            <span className="phone-notch-time-NewMockupInvite">9:41</span>
            <div className="phone-notch-island-NewMockupInvite" />
            <div className="phone-notch-icons-NewMockupInvite">
              <span>▲</span>
              <span>WiFi</span>
              <span>⬡</span>
            </div>
          </div>

          {/* Screen / iframe */}
          <div className="phone-screen-NewMockupInvite">
            {iframeSrc ? (
              <iframe
                src={iframeSrc}
                title="Invite"
                className="phone-iframe-NewMockupInvite"
                allow="autoplay; fullscreen "
                sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals"
                frameBorder="0"
              />
            ) : (
              <div className="phone-placeholder-NewMockupInvite">
                <span className="placeholder-icon-NewMockupInvite"><CiCircleAlert /></span>
                {evento?.data.pacote_id !== 23 ? (
  // Pacote diferente de 23(crystal) → sempre mostrar mensagem com contato
  <p>
    {language === "pt" 
      ? "Convite não disponível. Por favor aguarde até que fique pronto ou contacte +258 85 293 2223" 
      : "Invitation not available. Please wait until it is ready or contact +258 85 293 2223."}
  </p>
) : (
  // Pacote ID = 23 → mantém a lógica original
  evento?.data.convite_manual ? (
    <p>
      {language === "pt" 
        ? "Convite não disponível. Por favor aguarde até que fique pronto ou contacte +258 85 293 2223" 
        : "Invitation not available. Please wait until it is ready or contact +258 85 293 2223."}
    </p>
  ) : (
    <p>
      {language === "pt" 
        ? "Convite não disponível. Por favor selecione um template" 
        : "Invite not available. Please select a template"}
    </p>
  )
)}
                  </div>
            )}
          </div>

          {/* Home bar */}
          <div className="phone-home-bar-NewMockupInvite" />
        </div>
      </div>

      {/* Controls bar */}
      <div className="mockup-controls-NewMockupInvite">
        <button
          className="ctrl-btn-NewMockupInvite fullscreen-btn-NewMockupInvite"
          onClick={toggleFullscreen}
          title={isFullscreen ? t.exitFullscreen : t.fullscreen}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            {isFullscreen ? (
              <>
                <path d="M8 3v3a2 2 0 0 1-2 2H3" />
                <path d="M21 8h-3a2 2 0 0 1-2-2V3" />
                <path d="M3 16h3a2 2 0 0 1 2 2v3" />
                <path d="M16 21v-3a2 2 0 0 1 2-2h3" />
              </>
            ) : (
              <>
                <path d="M3 7V3h4" />
                <path d="M21 7V3h-4" />
                <path d="M3 17v4h4" />
                <path d="M21 17v4h-4" />
              </>
            )}
          </svg>
          {isFullscreen ? t.exitFullscreen : t.fullscreen}
        </button>

        <div className="zoom-group-NewMockupInvite">
          <button
            className="ctrl-btn-NewMockupInvite zoom-btn-NewMockupInvite"
            onClick={zoomOut}
            disabled={zoom <= MIN_ZOOM}
            title={t.zoomOut}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
              <line x1="8" y1="11" x2="14" y2="11" />
            </svg>
          </button>

          <span className="zoom-label-NewMockupInvite">{Math.round(zoom * 100)}%</span>

          <button
            className="ctrl-btn-NewMockupInvite zoom-btn-NewMockupInvite"
            onClick={zoomIn}
            disabled={zoom >= MAX_ZOOM}
            title={t.zoomIn}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
              <line x1="11" y1="8" x2="11" y2="14" />
              <line x1="8" y1="11" x2="14" y2="11" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
};

export default NewMockupInvite;