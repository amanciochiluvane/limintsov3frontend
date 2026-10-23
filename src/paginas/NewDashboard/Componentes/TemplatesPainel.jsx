import React, { useState } from "react";
import "./TemplatesPainel.css";
import { useTemplates } from "../../../hooks/useAdmin"; 
import { useEventoById } from "../../../hooks/useEventos";
import { useCurrentUser } from "../../../hooks/useEventos";
import { useUpdateSiteUrl } from "../../../hooks/useAdmin";
import toast from "react-hot-toast";
import { FaEye } from "react-icons/fa";   // ← Importado aqui
import {useNavigate} from "react-router-dom"

/* ── Mini template previews ── */
const PreviewFromUrl = ({ showcaseUrl, nome }) => (
  <img
    src={showcaseUrl}
    alt={nome}
    style={{ width: "100%", height: "100%", objectFit: "cover" }}
  />
);

const TemplatesPainel = ({ language }) => {
  const { data: currentUser } = useCurrentUser();
  const { mutateAsync: updateSiteUrL } = useUpdateSiteUrl();

  const [hovered, setHovered] = useState(null);
  const { data: evento } = useEventoById(currentUser?.user?.evento_id);
  const { data: templates = [], isLoading, isError } = useTemplates();
  const navigate = useNavigate();

  const organizados = {};

  templates.forEach((template) => {
    const pacote = template.pacote_id;
    if (!organizados[pacote]) {
      organizados[pacote] = [];
    }
    organizados[pacote].push({
      id: template.id,
      nome: template.nome_do_template,
      showCase: template.showcase,
      original: `${template.base_url_template}/${template.nome_do_template}`,
      url_exemplo: template.url_exemplo,
    });
  });

  const templatesDisponiveis = organizados[evento?.data?.pacote_id] || [];

  const t = {
    choose: language === "pt" ? "Escolha um template" : "Choose a template",
    selected: language === "pt" ? "Selecionado" : "Selected",
    loading: language === "pt" ? "A carregar templates..." : "Loading templates...",
    error: language === "pt" ? "Erro ao carregar templates." : "Failed to load templates.",
    useThis: language === "pt" ? "Usar este" : "Use this",
    preview: language === "pt" ? "Ver exemplo" : "Preview",
  };

  if (isLoading) return <p className="tp-section-label">{t.loading}</p>;
  if (isError) return <p className="tp-section-label">{t.error}</p>;

  const handleSelecionarTemplate = async (template) => {
    try {
      const novoSiteUrl = `${template.original}?id=${currentUser.user.evento_id}`;
      await updateSiteUrL({
        id: currentUser.user.evento_id,
        site_url: novoSiteUrl,
      });
    } catch (error) {
      console.error("Erro ao atualizar template:", error);
      toast.error(language === "pt" ? "Não foi possível atualizar o template" : "Failed to update the template");
    }
  };
const handlePreview = (url_exemplo) => {
  if (url_exemplo) {
    const cleanUrl = url_exemplo
      .trim()
      .replace(/[\u200B-\u200D\uFEFF\u2060]/g, "");

    window.open(cleanUrl, "_blank");
  } else {
    toast.error(
      language === "pt"
        ? "URL de exemplo não disponível"
        : "Preview URL not available"
    );
  }
};
  return (
    <div className="templates-painel-TP">
      <p className="tp-section-label">{t.choose}</p>

      <div className="tp-grid">
        {templatesDisponiveis.map((tpl) => {
          const baseTemplateOriginal = `${tpl.original}?id=${currentUser.user.evento_id}`;
          const baseSite = evento?.data?.site_url ? evento.data.site_url.split("/")[3] : null;
          const baseTemplate = baseTemplateOriginal ? baseTemplateOriginal.split("/")[3] : null;

          const isSelected = baseSite && baseTemplate && baseSite === baseTemplate;
          const isHovered = hovered === tpl.id;

          return (
            <button
              key={tpl.id}
              className={`tp-card ${isSelected ? "tp-card--selected" : ""}`}
              onClick={() => handleSelecionarTemplate(tpl)}
              onMouseEnter={() => setHovered(tpl.id)}
              onMouseLeave={() => setHovered(null)}
              aria-label={tpl.nome}
            >
              {/* Preview area */}
              <div className="tp-preview">
                {tpl.showCase ? (
                  <PreviewFromUrl showcaseUrl={tpl.showCase} nome={tpl.nome} />
                ) : (
                  <div style={{ width: "100%", height: "100%", background: "#eee" }} />
                )}

                {/* Botão de Preview com React Icon */}
                <a
                  type="button"
                  className="tp-preview-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    handlePreview(tpl.url_exemplo);
                  }}
                  title={t.preview}
                  aria-label="Ver exemplo"
                >
                  <FaEye />
                </a>

                {/* Overlay */}
                <div className={`tp-overlay ${isHovered || isSelected ? "tp-overlay--visible" : ""}`}>
                  <span className="tp-overlay-text">
                    {isSelected ? `✓ ${t.selected}` : t.useThis}
                  </span>
                </div>
              </div>

              {/* Selected tick */}
              {isSelected && (
                <span className="tp-tick" aria-hidden="true">✓</span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default TemplatesPainel;