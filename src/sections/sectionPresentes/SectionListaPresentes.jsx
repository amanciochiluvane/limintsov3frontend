import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FiX } from "react-icons/fi";
import { toast } from "react-hot-toast";
import {
  useListaPresentes,
  useCreateListaPresentes,
} from "../../hooks/useEventos";
import { FiTrash2 } from "react-icons/fi";


export default function SectionListaPresentes({ isOpen, onClose, evento, language = "pt" }) {
  const eventoId = evento?.data?.id;

  const { data: listaData, isLoading } = useListaPresentes(eventoId);
  const { mutate: createLista, isPending: saving } = useCreateListaPresentes();

  const [activeTab, setActiveTab] = useState("artigos");
  const [artigos, setArtigos] = useState([{ artigo: "" }]);
  const [lojas, setLojas] = useState([{ loja: "", contacto: "", localizacao: "" }]);
  const [isSaving, setIsSaving] = useState(false);

  const t = {
    title:        language === "pt" ? "Lista de Presentes"       : "Gift List",
    confirm:      language === "pt" ? "Confirmar"                : "Confirm",
    cancel:       language === "pt" ? "Cancelar"                 : "Cancel",
    saving:       language === "pt" ? "A guardar…"               : "Saving…",
    artigosTab:   language === "pt" ? "Artigos"                  : "Items",
    lojasTab:     language === "pt" ? "Lojas"                    : "Stores",
    artigoLabel:  language === "pt" ? "Artigo"                   : "Item",
    lojaLabel:    language === "pt" ? "Loja"                     : "Store",
    contactoLabel:language === "pt" ? "Contacto"                 : "Contact",
    localLabel:   language === "pt" ? "Localização"              : "Location",
    addArtigo:    language === "pt" ? "Adicionar Artigo"         : "Add Item",
    addLoja:      language === "pt" ? "Adicionar Loja"           : "Add Store",
    remove:       language === "pt" ? "Remover"                  : "Remove",
    successMsg:   language === "pt" ? "Lista de presentes guardada!" : "Gift list saved!",
    errorMsg:     language === "pt" ? "Erro ao guardar lista."   : "Error saving list.",
  };

  useEffect(() => {
    if (!listaData) return;
    const arr = Array.isArray(listaData) ? listaData : [];
    const artigosData = arr.filter((item) => item.artigo);
    const lojasData = arr.filter((item) => item.loja);

    setArtigos(
      artigosData.length > 0
        ? artigosData.map((a) => ({ artigo: a.artigo }))
        : [{ artigo: "" }]
    );
    setLojas(
      lojasData.length > 0
        ? lojasData.map((l) => ({
            loja: l.loja,
            contacto: l.contacto || "",
            localizacao: l.localizacao || "",
          }))
        : [{ loja: "", contacto: "", localizacao: "" }]
    );
  }, [listaData]);

  const handleArtigoChange = (index, value) => {
    const updated = [...artigos];
    updated[index].artigo = value;
    setArtigos(updated);
  };

  const addArtigo = () => setArtigos((prev) => [...prev, { artigo: "" }]);

  const removeArtigo = (index) => {
    const updated = artigos.filter((_, i) => i !== index);
    setArtigos(updated.length > 0 ? updated : [{ artigo: "" }]);
  };

  const handleLojaChange = (index, field, value) => {
    const updated = [...lojas];
    updated[index][field] = value;
    setLojas(updated);
  };

  const addLoja = () => setLojas((prev) => [...prev, { loja: "", contacto: "", localizacao: "" }]);

  const removeLoja = (index) => {
    const updated = lojas.filter((_, i) => i !== index);
    setLojas(updated.length > 0 ? updated : [{ loja: "", contacto: "", localizacao: "" }]);
  };

  const handleConfirm = () => {
    setIsSaving(true);
    const start = Date.now();

    const finish = (callback) => {
      const elapsed = Date.now() - start;
      const delay = Math.max(800 - elapsed, 0);
      setTimeout(() => {
        callback();
        setIsSaving(false);
      }, delay);
    };

    const onSuccess = () => finish(() => toast.success(t.successMsg));
    const onError = () => finish(() => toast.error(t.errorMsg));

    const listaParaEnviar = [
      ...artigos
        .filter((item) => item.artigo.trim())
        .map((item) => ({
          artigo: item.artigo.trim(),
          loja: null,
          contacto: null,
          localizacao: null,
        })),
      ...lojas
        .filter((item) => item.loja.trim())
        .map((item) => ({
          artigo: null,
          loja: item.loja.trim(),
          contacto: item.contacto.trim() || null,
          localizacao: item.localizacao.trim() || null,
        })),
    ];

    createLista(
      { eventoId, itens: listaParaEnviar },
      { onSuccess, onError }
    );
  };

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
              <div className="sdb-fields">
                <div className="sdb-tabs">
                  <button
                    className={`sdb-tab${activeTab === "artigos" ? " active" : ""}`}
                    onClick={() => setActiveTab("artigos")}
                  >
                    {t.artigosTab}
                  </button>
                  <button
                    className={`sdb-tab${activeTab === "lojas" ? " active" : ""}`}
                    onClick={() => setActiveTab("lojas")}
                  >
                    {t.lojasTab}
                  </button>
                </div>

                {activeTab === "artigos" ? (
                  <>
                    {artigos.map((item, index) => (
                      <div key={index} className="sdb-field" style={{ marginBottom: "20px" }}>
                        <label className="sdb-label">
                          {t.artigoLabel} {index + 1}
                        </label>
                        <div style={{ display: "flex", gap: "8px" }}>
                          <input
                            className="sdb-input"
                            type="text"
                            value={item.artigo}
                            onChange={(e) => handleArtigoChange(index, e.target.value)}
                           
                          />
                          {artigos.length > 1 && (
                            <button
                              type="button"
                              className="sdb-btn-cancel"
                              style={{ padding: "0 16px" }}
                              onClick={() => removeArtigo(index)}
                            >
                              <FiTrash2/>
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                    <button
                      type="button"
                      className="sdb-btn-cancel"
                      style={{ width: "100%", marginTop: "8px" }}
                      onClick={addArtigo}
                    >
                      {t.addArtigo}
                    </button>
                  </>
                ) : (
                  <>
                    {lojas.map((item, index) => (
                      <div key={index} style={{ marginBottom: "28px" }}>
                        <div className="sdb-field">
                          <label className="sdb-label">
                            {t.lojaLabel} {index + 1}
                          </label>
                          <input
                            className="sdb-input"
                            type="text"
                            value={item.loja}
                            onChange={(e) => handleLojaChange(index, "loja", e.target.value)}
                     
                          />
                        </div>
                        <div className="sdb-row">
                          <div className="sdb-field">
                            <label className="sdb-label">{t.contactoLabel}</label>
                            <input
                              className="sdb-input"
                              type="text"
                              value={item.contacto}
                              onChange={(e) => handleLojaChange(index, "contacto", e.target.value)}
                         
                            />
                          </div>

                             <div className="sdb-field">
                            <label className="sdb-label">{t.localLabel}</label>
                            <input
                              className="sdb-input"
                              type="text"
                              value={item.localizacao}
                              onChange={(e) => handleLojaChange(index, "localizacao", e.target.value)}
                           
                            />
                          </div>
                       
                        </div>
                        
                        {lojas.length > 1 && (
                          <button
                            type="button"
                            className="sdb-btn-cancel"
                            style={{ marginTop: "8px" }}
                            onClick={() => removeLoja(index)}
                          >
                            {t.remove}
                          </button>
                        )}
                      </div>
                    ))}
                    <button
                      type="button"
                      className="sdb-btn-cancel"
                      style={{ width: "100%", marginTop: "8px" }}
                      onClick={addLoja}
                    >
                      {t.addLoja}
                    </button>
                  </>
                )}
              </div>
            )}

            <div className="sdb-footer">
              <button className="sdb-btn-cancel" onClick={onClose}>{t.cancel}</button>
              <button className="sdb-btn-confirm" onClick={handleConfirm} disabled={isSaving}>
                {isSaving
                  ? <><span className="sdb-btn-spinner" />{t.saving}</>
                  : t.confirm
                }
              </button>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}