import { useState, useCallback, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FiX, FiUpload, FiLoader, FiPlus } from "react-icons/fi";
import { toast } from "react-hot-toast";
import { useDropzone } from "react-dropzone";
import imageCompression from "browser-image-compression";
import {
  useFotos,
} from "../../hooks/useEventos";
import { useTemplates } from "../../hooks/useAdmin";
import { useUploadFotos,useUploadFotosPosicionadas,
  useRemoveFotoPosicionada,
  useRemoveFotoLivre } from "../../hooks/useEventos";


const MAX_POSICIONADAS = 15;
const MAX_GALERIA_LIVRE = 50;

export default function SectionFotos({ isOpen, onClose, evento, language = "pt" }) {
  const eventoId = evento?.data?.id;
  const { mutateAsync: uploadFotos } = useUploadFotos();
  const uploadPosicionadaMutation = useUploadFotosPosicionadas();
const removePosicionadaMutation = useRemoveFotoPosicionada();
const removeLivreMutation = useRemoveFotoLivre();


  const { data: fotosData, isLoading } = useFotos(eventoId);
    const [templatesPorPacote, setTemplatesPorPacote] = useState({});
    const { data: templates = [], isError } = useTemplates();
    const organizados = {};
  
    templates?.forEach((template) => {
  
    const pacote = template.pacote_id;
  
    if (!organizados[pacote]) {
     organizados[pacote] = [];
    }
  
    organizados[pacote].push({
  
    id: template.id,
  
    nome: template.nome_do_template,
  
    showCase: template.showcase,
  
    original: `${template.base_url_template}/${template.nome_do_template}`,
  
    numeroFotos: template.numero_fotos,
  
    numeroCores: template.numero_cores_paleta,
  
    paletas: template.paletas_de_cores
  
    });
  
    });


  
  
  
    const templatesDisponiveis = organizados[evento?.data.pacote_id] || [];
  

  const siteUrl = evento?.data?.site_url || "";

  let contadorFotos = 0;


const templateSelecionado = templatesDisponiveis.find((tpl) => {
  const baseSite = siteUrl
  ? siteUrl.split("?")[0].split("/")[3]
  : null;
  const baseTemplate = tpl.original.split("/")[3];
  return baseSite && baseTemplate && baseSite === baseTemplate;
}) || null;

contadorFotos = templateSelecionado?.numeroFotos;

  const [posicionadas, setPosicionadas] = useState(
    Array(MAX_POSICIONADAS).fill(null).map((_, i) => ({
      posicao: i + 1,
      url: null,
      uploading: false,
      progress: 0,
    }))
  );

  const [pendingFiles, setPendingFiles] = useState([]);
  const [uploadingFiles, setUploadingFiles] = useState({});
  const [progressFiles, setProgressFiles] = useState({});
  const [galeriaLivre, setGaleriaLivre] = useState([]);

  const [selectedImage, setSelectedImage] = useState(null);
    const [activeTab, setActiveTab] = useState("gallery");

  const t = {
    title:          language === "pt" ? "Fotos do Evento"                    : "Event Photos",
    confirm:        language === "pt" ? "Confirmar"                          : "Confirm",
    cancel:         language === "pt" ? "Cancelar"                           : "Cancel",
    saving:         language === "pt" ? "A guardar…"                         : "Saving…",
    principais:     language === "pt" ? "Fotos Principais / Destaques"       : "Main / Highlight Photos",
    descricaoPos:   language === "pt" ? "Escolha a posição e envie uma foto (Em ordem de aparecimento no convite)" : "Choose position and upload a photo (order of appearance on the invitation)",
    galeria:        language === "pt" ? "Galeria de Fotos"                   : "Photo Gallery",
    descricaoGal:   language === "pt" ? "Adicione várias fotos para a galeria" : "Add multiple photos to the gallery",
    dropText:       language === "pt" ? "Arraste ou clique para adicionar"   : "Drag or click to add",
    dropActive:     language === "pt" ? "Solte aqui..."                      : "Drop here...",
    pendingTitle:   language === "pt" ? "Para enviar"                        : "To send",
    galleryTitle:   language === "pt" ? "Suas fotos na galeria"              : "Your photos in the gallery",
    addBtn:         language === "pt" ? "Adicionar"                          : "Add",
    removeConfirm:  language === "pt" ? "Remover esta foto?"                 : "Remove this photo?",
    successUpload:  language === "pt" ? "Foto enviada com sucesso"           : "Photo uploaded successfully",
    errorUpload:    language === "pt" ? "Falha ao enviar foto"               : "Failed to upload photo",
    successRemove:  language === "pt" ? "Foto removida"                      : "Photo removed",
    errorRemove:    language === "pt" ? "Erro ao remover foto"               : "Error removing photo",
    sendFotos: language==="pt"?"Enviar fotos":"Send Photos",
    limitReached:   language === "pt" ? `Limite de ${MAX_GALERIA_LIVRE} fotos na galeria atingido` : `Gallery limit of ${MAX_GALERIA_LIVRE} photos reached`,
  };

  // Desabilitar scroll quando modal de preview está aberto
  useEffect(() => {
    const disableBodyScroll = () => {
      document.body.style.overflow = "hidden";
    };
    const enableBodyScroll = () => {
      document.body.style.overflow = "";
    };

    if (selectedImage) disableBodyScroll();
    else enableBodyScroll();

    return () => enableBodyScroll();
  }, [selectedImage]);

  // Carregar fotos posicionadas e galeria livre
  useEffect(() => {
    if (!fotosData) return;

    const { galeria_livre = [], posicionadas: posData = [] } = fotosData;

    setGaleriaLivre(galeria_livre);

    const novosSlots = Array(MAX_POSICIONADAS).fill(null).map((_, i) => {
      const pos = i + 1;
      const found = posData.find((p) => p.posicao === pos);
      return {
        posicao: pos,
        url: found?.url || null,
        uploading: false,
        progress: 0,
      };
    });
    setPosicionadas(novosSlots);
  }, [fotosData]);

  const compressImage = async (file) => {
    try {
      const options = { maxSizeMB: 1, maxWidthOrHeight: 1920, useWebWorker: true };
      return await imageCompression(file, options);
    } catch {
      return file;
    }
  };

  const onDropLivre = useCallback(async (acceptedFiles) => {
    const currentCount = galeriaLivre.length + pendingFiles.length;
    const remaining = MAX_GALERIA_LIVRE - currentCount;

    if (remaining <= 0) {
      toast.error(t.limitReached);
      return;
    }

    const toAdd = acceptedFiles.slice(0, remaining);

    const prepared = await Promise.all(
      toAdd.map(async (file) => ({
        file: await compressImage(file),
        preview: URL.createObjectURL(file),
        id: Math.random().toString(36).slice(2, 11),
        status: "pending",
      }))
    );

    setPendingFiles((prev) => [...prev, ...prepared]);
  }, [galeriaLivre, pendingFiles, t.limitReached]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop: onDropLivre,
    accept: { "image/*": [".jpeg", ".jpg", ".png", ".webp"] },
    disabled: galeriaLivre.length + pendingFiles.length >= MAX_GALERIA_LIVRE,
  });

  const uploadLivrePhoto = async (fileObj) => {
  const id = fileObj.id;



  try {
    setUploadingFiles((prev) => ({ ...prev, [id]: true }));
    setProgressFiles((prev) => ({ ...prev, [id]: 0 }));

    const formData = new FormData();
    formData.append("fotos", fileObj.file);


    const data = await uploadFotos({
      eventoId,
      formData,
    });

    

    const novaUrl = data?.urls?.[0];

    if (novaUrl) {
      setGaleriaLivre((prev) => [...prev, novaUrl]);
      return novaUrl;
    }

    throw new Error();
  } catch (err) {
    throw err;
  } finally {
    setUploadingFiles((prev) => ({ ...prev, [id]: false }));
  }
};

  const enviarGaleriaLivre = async () => {
    if (pendingFiles.length === 0) return;

    const toUpload = [...pendingFiles];
    const successes = [];
    const failures = [];

    for (const f of toUpload) {
      try {
        await uploadLivrePhoto(f);
        successes.push(f);
      } catch {
        failures.push(f);
      }
    }

    setPendingFiles(failures); // mantém só as que falharam

    if (failures.length === 0) {
      toast.success(language === "pt" ? "Todas as fotos enviadas!" : "All photos uploaded!");
    } else {
      toast(language === "pt" ? "Algumas fotos falharam" : "Some photos failed.");
    }
};

 const uploadPosicionada = async (posicao) => {
  if (!posicao) return;

  const slotIndex = posicao - 1;

  const fileInput = document.createElement("input");
  fileInput.type = "file";
  fileInput.accept = "image/jpeg,image/png,image/webp";

  fileInput.onchange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const compressed = await compressImage(file);

      setPosicionadas((prev) =>
        prev.map((s, i) =>
          i === slotIndex
            ? { ...s, uploading: true, progress: 0, url: null }
            : s
        )
      );

      const formData = new FormData();
      formData.append("foto", compressed);

      const data = await uploadPosicionadaMutation.mutateAsync({
        eventoId,
        posicao,
        formData,
      });

      const { url } = data;

      setPosicionadas((prev) =>
        prev.map((s, i) =>
          i === slotIndex
            ? { ...s, url, uploading: false, progress: 100 }
            : s
        )
      );

      toast.success(t.successUpload);
    } catch {
      toast.error(t.errorUpload);

      setPosicionadas((prev) =>
        prev.map((s, i) =>
          i === slotIndex ? { ...s, uploading: false } : s
        )
      );
    }
  };

  fileInput.click();
};

const removerPosicionada = async (posicao) => {
  if (!window.confirm(t.removeConfirm)) return;

  try {
    await removePosicionadaMutation.mutateAsync({
      eventoId,
      posicao,
    });

    setPosicionadas((prev) =>
      prev.map((s) =>
        s.posicao === posicao ? { ...s, url: null } : s
      )
    );

    toast.success(t.successRemove);
  } catch {
    toast.error(t.errorRemove);
  }
};

  const removerLivre = async (url) => {
  if (!window.confirm(t.removeConfirm)) return;
  


  try {
    await removeLivreMutation.mutateAsync({ eventoId,url});

    setGaleriaLivre((prev) => prev.filter((u) => u !== url));

    toast.success(t.successRemove);
  } catch {
    toast.error(t.errorRemove);
  }
};

  const openPreview = (url) => setSelectedImage(url);
  const closePreview = () => setSelectedImage(null);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            className="sdb-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />

          <motion.aside
            className="sdb-panel"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 34 }}
          >
            <button className="sdb-close" onClick={onClose} aria-label="Fechar">
              <FiX size={18} />
            </button>

            <h2 className="sdb-title">{t.title}</h2>

            {isLoading ? (
              <div className="sdb-loading"><span className="sdb-spinner" /></div>
            ) : (
              <div className="sdb-fields" style={{ overflowY: "auto", maxHeight: "calc(100vh - 180px)" }}>

                     <div className="sdb-tabs">

                      {contadorFotos > 0 && (
                           <button
                                  
                                      className={`sdb-tab${activeTab === "main" ? " active" : ""}`}
                                      onClick={() => setActiveTab("main")}
                                    >
                                      {t.principais}
              
                                    </button>
                      )}
                              
                                   

                                     <button
                      
                                      className={`sdb-tab${activeTab === "gallery" ? " active" : ""}`}
                                      onClick={() => setActiveTab("gallery")}
                                    >
                                   {t.galeria}
                                    </button>
                          
                                </div>

                                {activeTab=="main" && (
                                     <div style={{ marginBottom: "32px" }}>
                  <h3 style={{ margin: "0 0 8px 0", fontSize: "1.1rem", fontWeight: 600 }}>{t.principais}</h3>
                  <p style={{ marginBottom: "20px", fontSize: "0.95rem", color: "#666" }}>{t.descricaoPos}</p>

                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(110px, 1fr))", gap: "12px" }}>
                    {posicionadas.slice(0, contadorFotos).map((slot) => (
                      <div key={slot.posicao} style={{ textAlign: "center" }}>
                        <div style={{ fontSize: "0.85rem", fontWeight: 600, marginBottom: "6px", color: "#333" }}>
                          Foto {slot.posicao}
                        </div>

                        {slot.url ? (
                          <div style={{ position: "relative", borderRadius: "8px", overflow: "hidden", boxShadow: "0 2px 8px rgba(0,0,0,0.1)" }}>
                            <img
                              src={slot.url}
                              alt={`Foto ${slot.posicao}`}
                              style={{ width: "100%", height: "110px", objectFit: "cover", cursor: "pointer" }}
                              onClick={() => openPreview(slot.url)}
                            />
                            <button
                              onClick={() => removerPosicionada(slot.posicao)}
                              style={{
                                position: "absolute",
                                top: "6px",
                                right: "6px",
                                background: "#dc3545",
                                color: "#fff",
                                border: "none",
                                borderRadius: "50%",
                                width: "26px",
                                height: "26px",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                cursor: "pointer",
                              }}
                            >
                              <FiX size={14} />
                            </button>
                          </div>
                        ) : slot.uploading ? (
                          <div style={{ height: "110px", background: "#f8f9fa", borderRadius: "8px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", border: "2px dashed #ccc" }}>
                            <FiLoader className="spinner" />
                            <span style={{ fontSize: "0.8rem", marginTop: "6px" }}>{slot.progress}%</span>
                          </div>
                        ) : (
                          <button
                            onClick={() => uploadPosicionada(slot.posicao)}
                            style={{
                              height: "110px",
                              width: "100%",
                              background: "#f8f9fa",
                              border: "2px dashed #ccc",
                              borderRadius: "8px",
                              display: "flex",
                              flexDirection: "column",
                              alignItems: "center",
                              justifyContent: "center",
                              cursor: "pointer",
                              color: "#666",
                            }}
                          >
                            <FiPlus size={28} />
                            <span style={{ fontSize: "0.85rem", marginTop: "6px" }}>{t.addBtn}</span>
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
                                )}
             
               {activeTab=="gallery" && (
                   <div>
                  <h3 style={{ margin: "0 0 8px 0", fontSize: "1.1rem", fontWeight: 600 }}>{t.galeria}</h3>
                  <p style={{ marginBottom: "16px", fontSize: "0.95rem", color: "#666" }}>{t.descricaoGal}</p>

                  <div
                    {...getRootProps()}
                    style={{
                      border: "2px dashed #ccc",
                      borderRadius: "8px",
                      padding: "32px 20px",
                      textAlign: "center",
                      background: isDragActive ? "#f0f8ff" : "#fafafa",
                      cursor: "pointer",
                      marginBottom: "24px",
                    }}
                  >
                    <input {...getInputProps()} />
                    <FiUpload size={42} style={{ color: "#666", marginBottom: "12px" }} />
                    <p style={{ margin: 0, fontSize: "1rem", color: "#444" }}>
                      {isDragActive ? t.dropActive : t.dropText}
                    </p>
                  </div>

                  {pendingFiles.length > 0 && (
                    <div style={{ marginBottom: "32px" }}>
                      <h4 style={{ marginBottom: "12px" }}>{t.pendingTitle} ({pendingFiles.length})</h4>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(100px, 1fr))", gap: "12px" }}>
                        {pendingFiles.map((f) => (
                          <div key={f.id} style={{ position: "relative", borderRadius: "8px", overflow: "hidden", boxShadow: "0 2px 6px rgba(0,0,0,0.1)" }}>
                            <img src={f.preview} alt="preview" style={{ width: "100%", height: "100px", objectFit: "cover" }} />
                            {uploadingFiles[f.id] && (
                              <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.6)", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: "0.85rem" }}>
                                <FiLoader style={{ marginRight: "6px" }} /> {progressFiles[f.id] || 0}%
                              </div>
                            )}
                            <button
                              onClick={() => setPendingFiles((prev) => prev.filter((x) => x.id !== f.id))}
                              style={{
                                position: "absolute",
                                top: "6px",
                                right: "6px",
                                background: "#dc3545",
                                color: "#fff",
                                border: "none",
                                borderRadius: "50%",
                                width: "24px",
                                height: "24px",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                              }}
                            >
                              <FiX size={12} />
                            </button>
                          </div>
                        ))}
                      </div>
                      <button
                        onClick={enviarGaleriaLivre}
                        disabled={Object.values(uploadingFiles).some(Boolean)}
                        style={{ marginTop: "16px", width: "100%" }}
                        className="sdb-btn-confirm"
                      >
                        {t.sendFotos}
                      </button>
                    </div>
                  )}

                  {galeriaLivre.length > 0 && (
                    <div>
                      <h4 style={{ marginBottom: "12px" }}>{t.galleryTitle} ({galeriaLivre.length})</h4>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(100px, 1fr))", gap: "12px" }}>
                        {galeriaLivre.map((url, idx) => (
                          <div key={idx} style={{ position: "relative", borderRadius: "8px", overflow: "hidden", boxShadow: "0 2px 6px rgba(0,0,0,0.1)" }}>
                            <img
                              src={url}
                              alt=""
                              style={{ width: "100%", height: "100px", objectFit: "cover", cursor: "pointer" }}
                              onClick={() => openPreview(url)}
                            />
                            <button
                              onClick={() => removerLivre(url)}
                              style={{
                                position: "absolute",
                                top: "6px",
                                right: "6px",
                                background: "#dc3545",
                                color: "#fff",
                                border: "none",
                                borderRadius: "50%",
                                width: "24px",
                                height: "24px",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                              }}
                            >
                              <FiX size={12} />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
               )}

         
               
              </div>
            )}

            <div className="sdb-footer">
              <button className="sdb-btn-cancel" onClick={onClose}>{t.cancel}</button>
              <button className="sdb-btn-confirm" onClick={onClose} disabled={isLoading}>
                {t.confirm}
              </button>
            </div>
          </motion.aside>

          {/* Modal de preview */}
          {selectedImage && (
            <div
              className="image-modal"
              onClick={closePreview}
              style={{
                position: "fixed",
                inset: 0,
                background: "rgba(0,0,0,0.9)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                zIndex: 3000,
              }}
            >
              <div
                className="modal-content"
                onClick={(e) => e.stopPropagation()}
                style={{ position: "relative", maxWidth: "90%", maxHeight: "90vh" }}
              >
                <button
                  className="close-modal"
                  onClick={closePreview}
                  style={{
                    position: "absolute",
                    top: "16px",
                    right: "16px",
                    background: "#fff",
                    color: "#333",
                    border: "none",
                    borderRadius: "50%",
                    width: "40px",
                    height: "40px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    zIndex: 10,
                    boxShadow: "0 2px 10px rgba(0,0,0,0.3)",
                  }}
                >
                  <FiX size={28} />
                </button>
                <img
                  src={selectedImage}
                  alt="Visualização"
                  style={{ maxWidth: "100%", maxHeight: "90vh", borderRadius: "8px" }}
                />
              </div>
            </div>
          )}
        </>
      )}
    </AnimatePresence>
  );
}