import { useEffect, useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FiX } from "react-icons/fi";
import { toast } from "react-hot-toast";
import {
  useEventoById,
  useUpdateEventoPATCH,
} from "../../hooks/useEventos";


export default function SectionVersiculos({ isOpen, onClose, evento, language,onPaletaChange }) {
  const eventoId = evento?.data?.id;

  const { data: eventoData, isLoading } = useEventoById(eventoId);
  const { mutate: updateEvento, isPending: updating } = useUpdateEventoPATCH();

  const [htmlVersiculo, setHtmlVersiculo] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const editorRef = useRef(null);

    const applyFormat = (command) => {
    if (!editorRef.current) return;
    document.execCommand(command, false, null);
    setHtmlVersiculo(editorRef.current.innerHTML);
  };


  const t = {
    title:      language === "pt" ? "Versículos/Frases" : "Verses/Phrases",
    confirm:    language === "pt" ? "Confirmar"        : "Confirm",
    cancel:     language === "pt" ? "Cancelar"         : "Cancel",
    saving:     language === "pt" ? "A guardar…"       : "Saving…",
    verseLabel: language === "pt" ? "Versículo/Frase"  : "Verse/Phrase",
    successMsg: language === "pt" ? "Versículo guardado!" : "Verse saved!",
    errorMsg:   language === "pt" ? "Erro ao guardar versículo." : "Error saving verse.",
  };


useEffect(() => {
  if (!isOpen) return;

  if (eventoData?.data?.versiculos == null) return;
  if (!editorRef.current) return;

  editorRef.current.innerHTML = eventoData.data.versiculos;
  setHtmlVersiculo(eventoData.data.versiculos);

}, [eventoData, isOpen]);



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

    const onSuccess = () => {finish(() => toast.success(t.successMsg)); onPaletaChange?.()};
    const onError   = () => finish(() => toast.error(t.errorMsg));

    updateEvento(
      { id: eventoId, data: { versiculos: htmlVersiculo } },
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
                <div className="sdb-field">
                            <label className="sdb-label">{t.verseLabel}</label>

                <div className="editor-toolbar" style={{ marginBottom: "8px" }}>
                  <button
                    type="button"
                    style={{backgroundColor:"#000",color:"#fff",fontWeight:"900",padding:"5px 10px",fontSize:"18px",border:"none",borderRadius:"5px",marginRight:"5px"}}
                    onClick={() => applyFormat("bold")}
                  >
                    B
                  </button>
                  <button
                    type="button"
                    style={{backgroundColor:"#000",color:"#fff",fontStyle:"italic",padding:"5px 13px",fontSize:"18px",border:"none",borderRadius:"5px"}}
                    onClick={() => applyFormat("italic")}
                  >
                    I
                  </button>
                </div>
        

        <div
                  ref={editorRef}
                  contentEditable
                  className="sdb-input-textarea"
                
                  style={{
              
                    padding: "12px",
                    minHeight: "160px",
                    borderRadius: "4px",
                    outline: "none",
                    lineHeight: "1.5",
                  }}
                  onInput={() => setHtmlVersiculo(editorRef.current.innerHTML)}
                />
                </div>
        
  

              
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