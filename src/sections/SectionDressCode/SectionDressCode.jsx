import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FiX } from "react-icons/fi";
import { toast } from "react-hot-toast";
import {
  useEventoById,
  useUpdateEventoPATCH,
} from "../../hooks/useEventos";


export default function SectionDressCode({ isOpen, onClose, evento, language }) {
  const eventoId = evento?.data?.id;

  const { data: eventoData, isLoading } = useEventoById(eventoId);
  const { mutate: updateEvento, isPending: updating } = useUpdateEventoPATCH();

  const [dressCode, setDressCode] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const t = {
    title:      language === "pt" ? "Dress Code do Convite" : "Dress Code",
    confirm:    language === "pt" ? "Confirmar"            : "Confirm",
    cancel:     language === "pt" ? "Cancelar"             : "Cancel",
    saving:     language === "pt" ? "A guardar…"           : "Saving…",
    label:      language === "pt" ? "Dress Code"           : "Dress Code",
    placeholder:language === "pt" ? "Descreva o dress code (ex: Traje Formal, Casual, etc.)" : "Describe the dress code (e.g. Formal, Casual, etc.)",
    successMsg: language === "pt" ? "Dress code guardado!" : "Dress code saved!",
    errorMsg:   language === "pt" ? "Erro ao guardar dress code." : "Error saving dress code.",
  };

  useEffect(() => {
    if (!eventoData?.data.dress_code) return;
    setDressCode(eventoData.data.dress_code);
  }, [eventoData]);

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
    const onError   = () => finish(() => toast.error(t.errorMsg));

    updateEvento(
      { id: eventoId, data: { dress_code: dressCode } },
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
                  
                  <label className="sdb-label">{t.label}</label>
                  <textarea
                    className="sdb-input-textarea"
                    value={dressCode}
                    onChange={(e) => setDressCode(e.target.value)}
                    placeholder={t.placeholder}
                    rows={6}
                    style={{ minHeight: "160px", resize: "vertical" }}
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