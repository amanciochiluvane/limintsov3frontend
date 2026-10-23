import React, { useState } from "react";
import "./CoresPainel.css";
import { useTemplates } from "../../../hooks/useAdmin";
import {
  usePaletaByEvento,
  useCreatePaletaSugerida,
  useDeletePaletaSugerida,
  useUpdatePaletaSugerida,
} from "../../../hooks/useAdmin";
import { useUpdatePaletaEscolhida } from "../../../hooks/useEventos";

const CoresPainel = ({ eventoId, siteUrl, paletaescolhida, language, onPaletaChange }) => {
  const [customSlots, setCustomSlots] = useState([]);
  const [savedCustom, setSavedCustom] = useState(false);
  const [currentPaleta, setCurrentPaleta] = useState(paletaescolhida);
  const [showCustomCreator, setShowCustomCreator] = useState(false);

  // editingId: id of the "minha paleta" being edited, null when not editing
  const [editingId, setEditingId] = useState(null);
  const [editSlots, setEditSlots] = useState([]);
  const [savedEdit, setSavedEdit] = useState(false);

  const { data: templates } = useTemplates();
  const { mutate: updatePaleta } = useUpdatePaletaEscolhida();
  const { data: minhasPaletas = [], refetch: refetchMinhas } = usePaletaByEvento(eventoId);
  const { mutate: createPaleta } = useCreatePaletaSugerida();
  const { mutate: deletePaleta } = useDeletePaletaSugerida();
  const { mutate: updatePaletaSugerida } = useUpdatePaletaSugerida();

  const selectedTemplate = React.useMemo(() => {
    if (!templates || !siteUrl) return null;
    try {
      const sitePath = new URL(siteUrl).pathname.split("/")[1];
      return templates.find((t) => {
        const tPath = new URL(`${t.base_url_template}/${t.nome_do_template}`)
          .pathname.split("/")[1];
        return tPath === sitePath;
      }) ?? null;
    } catch {
      return null;
    }
  }, [templates, siteUrl]);

  const numCores = selectedTemplate?.numero_cores_paleta;

  const isCurrentPaletaInList = React.useMemo(() => {
    if (!selectedTemplate?.paletas_de_cores || !currentPaleta) return false;
    return selectedTemplate.paletas_de_cores.some(
      (p) => JSON.stringify(p) === JSON.stringify(currentPaleta)
    );
  }, [selectedTemplate, currentPaleta]);

  React.useEffect(() => {
    if (!numCores) return;
    if (!isCurrentPaletaInList && currentPaleta && currentPaleta.length === numCores) {
      setCustomSlots(currentPaleta);
    } else {
      setCustomSlots(Array(numCores).fill(""));
    }
  }, [numCores]);

  const handleChangePaleta = (paleta) => {
    updatePaleta(
      { eventoId, paleta_escolhida: paleta },
      {
        onSuccess: () => {
          setCurrentPaleta(paleta);
          onPaletaChange?.();
        },
      }
    );
  };

  const handleColorChange = (index, value) => {
    const updated = [...customSlots];
    updated[index] = value;
    setCustomSlots(updated);
  };

  const handleSaveCustom = () => {
    if (customSlots.length !== numCores || customSlots.some((c) => !c)) {
      alert(`Preenche todas as ${numCores} cores!`);
      return;
    }

    const jaExiste = minhasPaletas.some(
      (p) => JSON.stringify(p.paleta_sugerida) === JSON.stringify(customSlots)
    );

    if (!jaExiste) {
      createPaleta(
        {
          evento_id: eventoId,
          template_id: selectedTemplate?.id,
          paleta_sugerida: customSlots,
        },
        {
          onSuccess: () => {
            refetchMinhas();
            handleChangePaleta(customSlots);
            setSavedCustom(true);
            setTimeout(() => {
              setSavedCustom(false);
              setShowCustomCreator(false); // collapse after save
            }, 1500);
          },
        }
      );
    } else {
      handleChangePaleta(customSlots);
      setSavedCustom(true);
      setTimeout(() => {
        setSavedCustom(false);
        setShowCustomCreator(false); // collapse after save
      }, 1500);
    }
  };

  // ── Edit handlers ──
  const handleStartEdit = (item, e) => {
    e.stopPropagation();
    setEditingId(item.id);
    setEditSlots([...item.paleta_sugerida]);
  };

  const handleEditColorChange = (index, value) => {
    const updated = [...editSlots];
    updated[index] = value;
    setEditSlots(updated);
  };

  const handleSaveEdit = (e) => {
    e.stopPropagation();
    if (editSlots.some((c) => !c)) {
      alert("Preenche todas as cores!");
      return;
    }
    updatePaletaSugerida(
      { id: editingId, paleta_sugerida: editSlots },
      {
        onSuccess: () => {
          refetchMinhas();
          // If this edited palette was the active one, update it
          const edited = minhasPaletas.find((p) => p.id === editingId);
          if (edited && JSON.stringify(currentPaleta) === JSON.stringify(edited.paleta_sugerida)) {
            handleChangePaleta(editSlots);
          }
          setSavedEdit(true);
          setTimeout(() => {
            setSavedEdit(false);
            setEditingId(null);
          }, 1200);
        },
      }
    );
  };

  const handleCancelEdit = (e) => {
    e.stopPropagation();
    setEditingId(null);
    setEditSlots([]);
  };

  const handleDeleteMinhas = (id, e) => {
    e.stopPropagation();
    deletePaleta(id, {
      onSuccess: () => refetchMinhas(),
    });
  };

  const t = {
    suggested: language === "pt" ? "Paletas sugeridas" : "Suggested palettes",
    mine: language === "pt" ? "As minhas paletas" : "My palettes",
    mineEmpty: language === "pt" ? "Nenhuma paleta guardada ainda." : "No saved palettes yet.",
    custom: language === "pt" ? "Criar paleta personalizada" : "Create custom palette",
    use: language === "pt" ? "Usar esta paleta" : "Use this palette",
    saved: language === "pt" ? "Paleta aplicada!" : "Palette applied!",
    or: language === "pt" ? "ou" : "or",
    edit: language === "pt" ? "Editar" : "Edit",
    saveEdit: language === "pt" ? "Guardar" : "Save",
    cancel: language === "pt" ? "Cancelar" : "Cancel",
    savedEdit: language === "pt" ? "Guardado!" : "Saved!",
  };

  return (
    <div className="cores-painel-CP">
      {/* ── Paletas sugeridas ── */}
      <p className="cp-section-label">{t.suggested}</p>
      <div className="cp-palettes-grid">
        {selectedTemplate?.paletas_de_cores?.map((paleta, index) => (
          <button
            key={index}
            className={`cp-palette-card ${
              JSON.stringify(currentPaleta) === JSON.stringify(paleta)
                ? "cp-palette-card--selected"
                : ""
            }`}
            onClick={() => handleChangePaleta(paleta)}
          >
            <div className="cp-swatches">
              {paleta.map((cor, i) => (
                <span key={i} className="cp-swatch" style={{ background: cor }} />
              ))}
            </div>
            {JSON.stringify(currentPaleta) === JSON.stringify(paleta) && (
              <span className="cp-selected-tick" aria-hidden="true">✓</span>
            )}
          </button>
        ))}
      </div>

      {/* ── As minhas paletas ── */}
      <div className="cp-divider">
        <span className="cp-divider-label">{t.or}</span>
      </div>

      <p className="cp-section-label">{t.mine}</p>
      {minhasPaletas.length === 0 ? (
        <p className="cp-mine-empty">{t.mineEmpty}</p>
      ) : (
        <div className="cp-palettes-grid">
          {minhasPaletas.map((item) => {
            const paleta = item.paleta_sugerida;
            const isSelected = JSON.stringify(currentPaleta) === JSON.stringify(paleta);
            const isEditing = editingId === item.id;

            return (
              <div key={item.id} className={`cp-mine-item ${isEditing ? "cp-mine-item--editing" : ""}`}>
                {isEditing ? (
                  /* ── Inline edit mode ── */
                  <div className="cp-inline-edit" onClick={(e) => e.stopPropagation()}>
                    <div className="cp-inline-edit-swatches">
                      {editSlots.map((color, i) => (
                        <div key={i} className="cp-inline-edit-slot">
                          <div
                            className="cp-color-preview"
                            style={{ background: color || "transparent" }}
                          >
                            <input
                              type="color"
                              value={color || "#000000"}
                              onChange={(e) => handleEditColorChange(i, e.target.value)}
                              className="cp-color-input"
                              aria-label={`Cor ${i + 1}`}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="cp-inline-edit-actions">
                      <button
                        className={`cp-edit-save-btn ${savedEdit ? "cp-edit-save-btn--saved" : ""}`}
                        onClick={handleSaveEdit}
                      >
                        {savedEdit ? (
                          <>
                            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                              <polyline points="20 6 9 17 4 12" />
                            </svg>
                            {t.savedEdit}
                          </>
                        ) : t.saveEdit}
                      </button>
                      <button className="cp-edit-cancel-btn" onClick={handleCancelEdit}>
                        {t.cancel}
                      </button>
                    </div>
                  </div>
                ) : (
                  /* ── Normal card ── */
                  <>
                  
                     <section className="actionsPaleta">
                           <button
                      className="cp-edit-mine-btn"
                      onClick={(e) => handleStartEdit(item, e)}
                      aria-label="Editar paleta"
                      title={t.edit}
                    >
                      <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                        <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                      </svg>
                    </button>
                    <button
                      className="cp-delete-mine-btn"
                      onClick={(e) => handleDeleteMinhas(item.id, e)}
                      aria-label="Remover paleta"
                    >
                      ×
                    </button>
                    </section>

                    <button
                    className={`cp-palette-card ${isSelected ? "cp-palette-card--selected" : ""}`}
                    onClick={() => handleChangePaleta(paleta)}
                  >
                    <div className="cp-swatches">
                      {paleta.map((cor, i) => (
                        <span key={i} className="cp-swatch" style={{ background: cor }} />
                      ))}
                    </div>
                    {isSelected && (
                      <span className="cp-selected-tick" aria-hidden="true">✓</span>
                    )}
                   
               
                  </button>
                  </>
                  
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* ── Criar paleta personalizada ── */}
      <div className="cp-divider">
        <span className="cp-divider-label">{t.or}</span>
      </div>

      {!showCustomCreator ? (
        <button
          className="cp-create-palette-btn"
          onClick={() => {
            setShowCustomCreator(true);
            // reset slots
            setCustomSlots(Array(numCores || 0).fill(""));
          }}
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          {t.custom}
        </button>
      ) : (
        <div className="cp-custom-area cp-custom-area--open">
          <div className="cp-custom-slots">
            {customSlots.map((color, i) => (
              <div key={i} className="cp-color-slot">
                <div className="cp-color-preview" style={{ background: color || "transparent" }}>
                  <input
                    type="color"
                    value={color || "#000000"}
                    onChange={(e) => handleColorChange(i, e.target.value)}
                    className="cp-color-input"
                    aria-label={`Cor ${i + 1}`}
                  />
                </div>
                <span className="cp-color-hex">{color ? color.toUpperCase() : "—"}</span>
              </div>
            ))}
          </div>

          <div className="cp-custom-preview-row">
            <div className="cp-custom-preview-bar">
              {customSlots.map((c, i) => (
                <div key={i} style={{ flex: 1, background: c || "transparent" }} />
              ))}
            </div>
            <button
              className="cp-edit-cancel-btn"
              onClick={() => setShowCustomCreator(false)}
            >
              {t.cancel}
            </button>
            <button
              className={`cp-use-btn ${savedCustom ? "cp-use-btn--saved" : ""}`}
              onClick={handleSaveCustom}
            >
              {savedCustom ? (
                <>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                  {t.saved}
                </>
              ) : (
                t.use
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default CoresPainel;