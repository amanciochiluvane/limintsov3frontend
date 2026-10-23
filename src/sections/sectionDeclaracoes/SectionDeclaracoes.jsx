import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FiX } from "react-icons/fi";
import { toast } from "react-hot-toast";
import {
  useProtagonistas,
  useSaveDeclaracoes,
} from "../../hooks/useProtagonistas";


export default function SectionDeclaracoes({ isOpen, onClose, evento, language, onPaletaChange }) {
  const eventoId = evento?.data?.id;
  const tipoEvento = evento?.data?.tipo_evento ?? "";
  const isSingle = tipoEvento === "Aniversário/Graduação/Batismo/Crisma";

  const { data: protagonistasData, isLoading } = useProtagonistas(eventoId);
  const { mutate: saveDeclaracoes, isPending: saving } = useSaveDeclaracoes();

  const [p1, setP1] = useState({ id: null, tipo: isSingle ? "Aniversariante" : "Noivo", declaracao: "" });
  const [p2, setP2] = useState({ id: null, tipo: "Noiva", declaracao: "" });
  const [isSaving, setIsSaving] = useState(false);

const t = {
  title:   language === "pt" ? "Declarações" : "Declarations",
  confirm: language === "pt" ? "Confirmar"   : "Confirm",
  cancel:  language === "pt" ? "Cancelar"    : "Cancel",
  saving:  language === "pt" ? "A guardar…"  : "Saving…",

  tipos: {
    Aniversariante: language === "pt" ? "Aniversariante" : "Birthday Person",
    Noivo:          language === "pt" ? "Noivo"          : "Groom",
    Noiva:          language === "pt" ? "Noiva"          : "Bride",
  },

  getDeclaracaoLabel: (tipo) =>
    language === "pt"
      ? `Declaração de ${tipo === "Noiva" ? "Noiva" : tipo === "Noivo" ? "Noivo" : "Aniversariante"}`
      : `${{
          Aniversariante: "Birthday Person",
          Noivo: "Groom",
          Noiva: "Bride",
        }[tipo]}'s Declaration`,

  successMsg: language === "pt" ? "Declarações guardadas!" : "Declarations saved!",
  errorMsg:   language === "pt" ? "Erro ao guardar declarações." : "Error saving declarations.",
};

  useEffect(() => {
    if (!protagonistasData) return;
    const arr = Array.isArray(protagonistasData) ? protagonistasData : [];
    const tipo1 = isSingle ? (arr[0]?.tipo ?? "Aniversariante") : "Noivo";
    const d1 = arr.find((p) => p.tipo === tipo1) ?? {};
    setP1({
      id: d1.id ?? null,
      tipo: tipo1,
      declaracao: d1.declaracao ?? "",
    });
    if (!isSingle) {
      const d2 = arr.find((p) => p.tipo === "Noiva") ?? {};
      setP2({
        id: d2.id ?? null,
        tipo: "Noiva",
        declaracao: d2.declaracao ?? "",
      });
    }
  }, [protagonistasData, isSingle]);

  const handleChangeP1 = (value) => setP1((prev) => ({ ...prev, declaracao: value }));
  const handleChangeP2 = (value) => setP2((prev) => ({ ...prev, declaracao: value }));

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

    const onSuccess = () =>{ finish(() => toast.success(t.successMsg));onPaletaChange?.();};
    const onError   = () => finish(() => toast.error(t.errorMsg));

    const dataToSend = [
      {
        id: p1.id,
        evento_id: eventoId,
        tipo: p1.tipo,
        declaracao: p1.declaracao,
      },
    ];

    if (!isSingle) {
      dataToSend.push({
        id: p2.id,
        evento_id: eventoId,
        tipo: p2.tipo,
        declaracao: p2.declaracao,
      });
    }

    saveDeclaracoes(
      { eventoId, declaracoes: dataToSend },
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
                  <label className="sdb-label">
  {t.getDeclaracaoLabel(p1.tipo)}
</label>
                  <textarea
                    className="sdb-input-textarea"
                    value={p1.declaracao}
                    onChange={(e) => handleChangeP1(e.target.value)}
                    rows={5}
                    style={{ minHeight: "140px", resize: "vertical" }}
                  />
                </div>

                {!isSingle && (
                  <div className="sdb-field">
                   <label className="sdb-label">
  {t.getDeclaracaoLabel(p2.tipo)}
</label>
                    <textarea
                      className="sdb-input-textarea"
                      value={p2.declaracao}
                      onChange={(e) => handleChangeP2(e.target.value)}
                      rows={5}
                      style={{ minHeight: "140px", resize: "vertical" }}
                    />
                  </div>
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