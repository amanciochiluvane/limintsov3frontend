import React, { useEffect, useState } from "react";
import { useTemplates, useCreateTemplate, useUpdateTemplate, useDeleteTemplate } from "../../hooks/useAdmin";
import { usePacotes } from "../../hooks/usePacotes";
import "./AdminTemplates.css";

const AdminTemplates = () => {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [showcaseFile, setShowcaseFile] = useState(null);
  const [showcasePreview, setShowcasePreview] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedFilter, setSelectedFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);

  const itemsPerPage = 6;

  const [form, setForm] = useState({
    nome_do_template: "",
    numero_fotos: "",
    showcase: "",
    numero_cores_paleta: "",
    paletas_de_cores: "",
    url_exemplo: "",
    base_url_template: "",
    pacote_id: "",
  });

  const [paletas, setPaletas] = useState([]);

  const { data: templates = [], isLoading } = useTemplates();
  const { data: pacotes = [] } = usePacotes();

  const createTemplate = useCreateTemplate();
  const updateTemplate = useUpdateTemplate();
  const deleteTemplateMutation = useDeleteTemplate();

  useEffect(() => {
    if (editing) {
      if (Array.isArray(editing.paletas_de_cores)) {
        setPaletas(editing.paletas_de_cores);
      } else {
        setPaletas([]);
      }
    } else {
      setPaletas([]);
    }
  }, [editing]);

  useEffect(() => {
    if (!editing) return;

    const numCores = parseInt(form.numero_cores_paleta) || 0;
    if (numCores <= 0 || paletas.length === 0) return;

    const paletasAjustadas = paletas.map((paleta) => {
      if (paleta.length === numCores) return paleta;
      if (paleta.length > numCores) return paleta.slice(0, numCores);
      return [...paleta, ...Array(numCores - paleta.length).fill("")];
    });

    setPaletas(paletasAjustadas);
    atualizarCampoPaletas(paletasAjustadas);
  }, [form.numero_cores_paleta, editing]);

  // Resetar página ao mudar filtro ou busca
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, selectedFilter]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleShowcaseChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setShowcaseFile(file);
    setShowcasePreview(URL.createObjectURL(file));
  };

  const adicionarPaleta = () => {
    const numCores = parseInt(form.numero_cores_paleta) || 0;
    if (numCores === 0) {
      alert("Defina primeiro o número de cores por paleta");
      return;
    }
    const novaPaleta = Array(numCores).fill("");
    const novasPaletas = [...paletas, novaPaleta];
    setPaletas(novasPaletas);
    atualizarCampoPaletas(novasPaletas);
  };

  const removerPaleta = (indexPaleta) => {
    const novasPaletas = paletas.filter((_, index) => index !== indexPaleta);
    setPaletas(novasPaletas);
    atualizarCampoPaletas(novasPaletas);
  };

  const atualizarCor = (indexPaleta, indexCor, valor) => {
    const novasPaletas = [...paletas];
    novasPaletas[indexPaleta][indexCor] = valor;
    setPaletas(novasPaletas);
    atualizarCampoPaletas(novasPaletas);
  };

  const atualizarCampoPaletas = (novasPaletas) => {
    setForm({ ...form, paletas_de_cores: novasPaletas });
  };

  const openCreate = () => {
    setEditing(null);
    setShowcaseFile(null);
    setShowcasePreview("");
    setForm({
      nome_do_template: "",
      numero_fotos: "",
      showcase: "",
      numero_cores_paleta: "",
      paletas_de_cores: "",
      url_exemplo: "",
      base_url_template: "https://in.limintso.com",
      pacote_id: "",
    });
    setPaletas([]);
    setModalOpen(true);
  };

  const openEdit = (template) => {
    setEditing(template);
    setShowcaseFile(null);
    setShowcasePreview(template.showcase || "");
    setForm({
      nome_do_template: template.nome_do_template || "",
      numero_fotos: template.numero_fotos ?? "",
      showcase: template.showcase || "",
      numero_cores_paleta: template.numero_cores_paleta || "",
      paletas_de_cores: "",
      url_exemplo: template.url_exemplo || "",
      base_url_template: template.base_url_template || "",
      pacote_id: template.pacote_id || "",
    });
    setModalOpen(true);
  };

  const saveTemplate = () => {
    const formData = new FormData();
    formData.append("nome_do_template", form.nome_do_template);
    formData.append("numero_fotos", form.numero_fotos);
    formData.append("numero_cores_paleta", form.numero_cores_paleta);
    formData.append("paletas_de_cores", JSON.stringify(paletas));
    formData.append("url_exemplo", form.url_exemplo);
    formData.append("base_url_template", form.base_url_template);
    formData.append("pacote_id", form.pacote_id ? Number(form.pacote_id) : "");

    if (showcaseFile) {
      formData.append("showcase", showcaseFile);
    } else if (form.showcase) {
      formData.append("showcase", form.showcase);
    }

    if (editing) {
      updateTemplate.mutate({ id: editing.id, data: formData });
    } else {
      createTemplate.mutate(formData);
    }

    setModalOpen(false);
  };

  const handleDelete = (id) => {
    if (!window.confirm("Deseja mesmo apagar este template?")) return;
    deleteTemplateMutation.mutate(id);
  };

  const renderPaletasPreview = (paletasData) => {
    if (!Array.isArray(paletasData) || !paletasData.every((item) => Array.isArray(item))) {
      return <small style={{ color: "#e53e3e", fontStyle: "italic" }}>Formato de paletas inválido ou vazio</small>;
    }

    return (
      <div className="paletasPreviewAdminTemplate">
        {paletasData.map((paleta, idxPaleta) => (
          <div key={idxPaleta} className="paletaPreviewAdminTemplate">
            <small>Paleta {idxPaleta + 1}:</small>
            <div className="coresListAdminTemplate">
              {paleta.map((cor, idxCor) => (
                <span
                  key={idxCor}
                  className="corBulletAdminTemplate"
                  style={{ backgroundColor: cor || "#cccccc" }}
                  title={cor || "cor não definida"}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  };

  const filteredTemplates = templates.filter((template) => {
    const matchesSearch = template.nome_do_template.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = selectedFilter === "all" || 
                         (selectedFilter === "null" ? !template.pacote_id : String(template.pacote_id) === selectedFilter);
    return matchesSearch && matchesFilter;
  });

  const totalPages = Math.ceil(filteredTemplates.length / itemsPerPage);
  const paginatedTemplates = filteredTemplates.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const goToPage = (page) => {
    if (page < 1 || page > totalPages) return;
    setCurrentPage(page);
  };

  return (
    <div className="containerAdminTemplate">
      <section className="headerSectionAdminTemplate">
        <h1>Templates</h1>
        <button className="btnPrimaryAdminTemplate" onClick={openCreate}>
          + Novo Template
        </button>
      </section>

      <div style={{ marginBottom: "24px", display: "flex", flexDirection: "column", gap: "16px" }}>
        <input
          type="text"
          placeholder="Buscar template por nome..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          style={{
            padding: "12px 16px",
            border: "1px solid #d1d5db",
            borderRadius: "10px",
            fontSize: "0.97rem",
            width: "100%",
            maxWidth: "420px"
          }}
        />

        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          <button
            onClick={() => setSelectedFilter("all")}
            style={{
              padding: "10px 18px",
              border: "none",
              borderRadius: "10px",
              background: selectedFilter === "all" ? "#e9be5d" : "#f3f4f6",
              color: selectedFilter === "all" ? "white" : "#374151",
              fontWeight: "500",
              cursor: "pointer"
            }}
          >
            Todos
          </button>

          {pacotes.map((pacote) => (
            <button
              key={pacote.id}
              onClick={() => setSelectedFilter(String(pacote.id))}
              style={{
                padding: "10px 18px",
                border: "1px solid #e5e7eb",
                borderRadius: "10px",
                background: selectedFilter === String(pacote.id) ? "#e9be5d" : "#ffffff",
                color: selectedFilter === String(pacote.id) ? "white" : "#374151",
                fontWeight: "500",
                cursor: "pointer",
                boxShadow: "0 1px 3px rgba(0, 0, 0, 0.06)"
              }}
            >
              {pacote.nome}
            </button>
          ))}

          <button
            onClick={() => setSelectedFilter("null")}
            style={{
              padding: "10px 18px",
              border: "none",
              borderRadius: "10px",
              background: selectedFilter === "null" ? "#e9be5d" : "#f3f4f6",
              color: selectedFilter === "null" ? "white" : "#374151",
              fontWeight: "500",
              cursor: "pointer"
            }}
          >
            Sem pacote
          </button>
        </div>
      </div>

      <section className="listSectionAdminTemplate">
        {isLoading ? (
          <p style={{ textAlign: "center" }}>Carregando templates...</p>
        ) : filteredTemplates.length === 0 ? (
          <p style={{ color: "#777", textAlign: "center" }}>Nenhum template encontrado</p>
        ) : (
          paginatedTemplates.map((template) => {
            const pacoteAssociado = pacotes.find((p) => p.id === template.pacote_id);
            const nomePacote = pacoteAssociado ? pacoteAssociado.nome : "Sem pacote";

            return (
              <div key={template.id} className="cardAdminTemplate">
                <div className="infoAdminTemplate">
                  <h3>{template.nome_do_template}</h3>
                  <p>Fotos: {template.numero_fotos}</p>
                  <p>Cores por paleta: {template.numero_cores_paleta}</p>

                  {template.showcase && (
                    <div className="showcasePreviewAdminTemplate">
                      <img
                        src={template.showcase}
                        alt={`Showcase ${template.nome_do_template}`}
                        style={{ maxHeight: 80, borderRadius: 6, objectFit: "cover", marginTop: 4 }}
                      />
                    </div>
                  )}

                  <p>
                    Pacote: <span style={{ fontWeight: "bold" }}>{nomePacote}</span>
                  </p>

                  {template.paletas_de_cores && (
                    <div className="paletasPreviewContainer">
                      <strong>Paletas:</strong>
                      {renderPaletasPreview(template.paletas_de_cores)}
                    </div>
                  )}

                  <p className="urlAdminTemplate">
                    URL Exemplo: <span>{template.url_exemplo}</span>
                  </p>

                  <p className="urlAdminTemplate">
                    URL base: <span>{template.base_url_template}</span>
                  </p>
                </div>
                <div className="actionsAdminTemplate">
                  <button className="btnEditAdminTemplate" onClick={() => openEdit(template)}>
                    Editar
                  </button>
                  <button className="btnDeleteAdminTemplate" onClick={() => handleDelete(template.id)}>
                    Apagar
                  </button>
                </div>
              </div>
            );
          })
        )}
      </section>

      {/* Paginação */}
      {!isLoading && filteredTemplates.length > itemsPerPage && (
        <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: "8px", marginTop: "40px", flexWrap: "wrap" }}>
          <button
            onClick={() => goToPage(currentPage - 1)}
            disabled={currentPage === 1}
            style={{ padding: "10px 16px", borderRadius: "10px", border: "1px solid #d1d5db", background: "white", cursor: currentPage === 1 ? "not-allowed" : "pointer" }}
          >
            Anterior
          </button>

          {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
            <button
              key={page}
              onClick={() => goToPage(page)}
              style={{
                padding: "10px 16px",
                borderRadius: "10px",
                border: "1px solid #d1d5db",
                background: currentPage === page ? "#e9be5d" : "white",
                color: currentPage === page ? "white" : "#374151",
                fontWeight: currentPage === page ? "600" : "500",
                minWidth: "40px"
              }}
            >
              {page}
            </button>
          ))}

          <button
            onClick={() => goToPage(currentPage + 1)}
            disabled={currentPage === totalPages}
            style={{ padding: "10px 16px", borderRadius: "10px", border: "1px solid #d1d5db", background: "white", cursor: currentPage === totalPages ? "not-allowed" : "pointer" }}
          >
            Próximo
          </button>
        </div>
      )}

      {modalOpen && (
        <div className="modalOverlayAdminTemplate">
          <div className="modalContentAdminTemplate modalLarge">
            <h2>{editing ? "Editar Template" : "Novo Template"}</h2>

            <div className="formContainerAdminTemplate">
              <div className="formRow">
                <div className="formGroupAdminTemplate">
                  <label>Nome do template</label>
                  <input
                    type="text"
                    name="nome_do_template"
                    value={form.nome_do_template}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="formGroupAdminTemplate">
                  <label>Número de fotos</label>
                  <input
                    type="number"
                    name="numero_fotos"
                    value={form.numero_fotos}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              <div className="formRow">
                <div className="formGroupAdminTemplate">
                  <label>Showcase (imagem)</label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleShowcaseChange}
                  />
                  {showcasePreview && (
                    <img
                      src={showcasePreview}
                      alt="Preview showcase"
                      style={{ marginTop: 8, maxHeight: 120, borderRadius: 6, objectFit: "cover" }}
                    />
                  )}
                </div>
              </div>

              <div className="formRow">
                <div className="formGroupAdminTemplate">
                  <label>URL Exemplo</label>
                  <input
                    type="text"
                    name="url_exemplo"
                    value={form.url_exemplo}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              <div className="formRow">
                <div className="formGroupAdminTemplate">
                  <label>Base URL do template</label>
                  <input
                    type="text"
                    name="base_url_template"
                    value={form.base_url_template}
                    onChange={handleChange}
                    
                    required
                  />
                </div>
              </div>

              <div className="formGroupAdminTemplate">
                <label>Pacote associado</label>
                <select
                  name="pacote_id"
                  value={form.pacote_id || ""}
                  onChange={handleChange}
                >
                  <option value="">-- Sem pacote específico (disponível para todos) --</option>
                  {pacotes.map((pac) => (
                    <option key={pac.id} value={pac.id}>
                      {pac.nome}
                    </option>
                  ))}
                </select>
              </div>

              <div className="formGroupAdminTemplate">
                <label>Número de cores por paleta</label>
                <input
                  type="number"
                  name="numero_cores_paleta"
                  value={form.numero_cores_paleta}
                  onChange={handleChange}
                  required
                  min="1"
                />
              </div>

              {form.numero_cores_paleta > 0 && (
                <div className="paletasSectionAdminTemplate">
                  <div className="paletasHeaderAdminTemplate">
                    <h3>Paletas de Cores</h3>
                    <button
                      type="button"
                      className="btnAddPaletaAdminTemplate"
                      onClick={adicionarPaleta}
                    >
                      + Adicionar Paleta
                    </button>
                  </div>

                  {paletas.length === 0 ? (
                    <p className="emptyPaletasMessageAdminTemplate">Adicione paletas.</p>
                  ) : (
                    <div className="paletasListAdminTemplate">
                      {paletas.map((paleta, indexPaleta) => (
                        <div key={indexPaleta} className="paletaCardAdminTemplate">
                          <div className="paletaHeaderAdminTemplate">
                            <h4>Paleta {indexPaleta + 1}</h4>
                            <button
                              type="button"
                              className="btnRemovePaletaAdminTemplate"
                              onClick={() => removerPaleta(indexPaleta)}
                              title="Remover paleta"
                            >
                              ×
                            </button>
                          </div>

                          <div className="paletaCoresAdminTemplate">
                            {paleta.map((cor, indexCor) => (
                              <div key={indexCor} className="corInputGroupAdminTemplate">
                                <label>Cor {indexCor + 1}</label>
                                <div className="corInputWrapperAdminTemplate">
                                  <input
                                    type="color"
                                    value={cor || "#000000"}
                                    onChange={(e) => atualizarCor(indexPaleta, indexCor, e.target.value)}
                                    className="colorPickerAdminTemplate"
                                  />
                                  <input
                                    type="text"
                                    value={cor}
                                    onChange={(e) => atualizarCor(indexPaleta, indexCor, e.target.value)}
                                    required
                                    className="corTextInputAdminTemplate"
                                  />
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="modalActionsAdminTemplate">
              <button className="btnCancelAdminTemplate" onClick={() => setModalOpen(false)}>
                Cancelar
              </button>
              <button className="btnSaveAdminTemplate" onClick={saveTemplate}>
                Salvar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminTemplates;