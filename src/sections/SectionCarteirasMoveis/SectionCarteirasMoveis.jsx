import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FiX } from "react-icons/fi";
import { toast } from "react-hot-toast";
import {
  useCarteirasMoveis,
  useCreateCarteiraMovel,
} from "../../hooks/useEventos";

export default function SectionCarteirasMoveis({ isOpen, onClose, evento, language = "pt" }) {
  const eventoId = evento?.data?.id;

  const { data: carteirasData, isLoading } = useCarteirasMoveis(eventoId);
  const { mutate: createCarteiras, isPending: saving } = useCreateCarteiraMovel();

  const [carteirasMoveis, setCarteirasMoveis] = useState([{ contacto: "", titular: "" }]);
  const [isSaving, setIsSaving] = useState(false);

  const t = {
    title: language === "pt" ? "Carteiras Móveis" : "Mobile Wallets",
    confirm: language === "pt" ? "Confirmar" : "Confirm",
    cancel: language === "pt" ? "Cancelar" : "Cancel",
    saving: language === "pt" ? "A guardar…" : "Saving…",
    contactoLabel: language === "pt" ? "Contacto" : "Contact",
    titularLabel: language === "pt" ? "Titular" : "Account Holder",
    addCarteira: language === "pt" ? "Adicionar Carteira" : "Add Mobile Wallet",
    remove: language === "pt" ? "Remover" : "Remove",
    successMsg: language === "pt" ? "Carteiras móveis guardadas com sucesso!" : "Mobile wallets saved successfully!",
    errorMsg: language === "pt" ? "Erro ao guardar carteiras móveis." : "Error saving mobile wallets.",
  };

  useEffect(() => {
    if (!carteirasData) return;
    const arr = Array.isArray(carteirasData) ? carteirasData : [];
    if (arr.length > 0) {
      setCarteirasMoveis(
        arr.map((carteira) => ({
          contacto: carteira.contacto || "",
          titular: carteira.titular || "",
        }))
      );
    } else {
      setCarteirasMoveis([{ contacto: "", titular: "" }]);
    }
  }, [carteirasData]);

  const handleCarteiraChange = (index, field, value) => {
    const updated = [...carteirasMoveis];
    updated[index][field] = value;
    setCarteirasMoveis(updated);
  };

  const addCarteira = () => {
    setCarteirasMoveis((prev) => [...prev, { contacto: "", titular: "" }]);
  };

  const removeCarteira = (index) => {
    const updated = carteirasMoveis.filter((_, i) => i !== index);
    setCarteirasMoveis(updated.length > 0 ? updated : [{ contacto: "", titular: "" }]);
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

    const carteirasParaEnviar = carteirasMoveis.filter(
      (carteira) => carteira.contacto.trim() && carteira.titular.trim()
    );


    createCarteiras(
      { eventoId, carteiras: carteirasParaEnviar },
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
              <div className="sdb-loading">
                <span className="sdb-spinner" />
              </div>
            ) : (
              <div className="sdb-fields">
                {carteirasMoveis.map((carteira, index) => (
                  <div key={index} style={{ marginBottom: "28px" }}>
                    <div className="sdb-field">
                      <label className="sdb-label">{t.contactoLabel}</label>
                      <input
                        className="sdb-input"
                        type="text"
                        value={carteira.contacto}
                        onChange={(e) => handleCarteiraChange(index, "contacto", e.target.value)}
                      />
                    </div>

                    <div className="sdb-field">
                      <label className="sdb-label">{t.titularLabel}</label>
                      <input
                        className="sdb-input"
                        type="text"
                        value={carteira.titular}
                        onChange={(e) => handleCarteiraChange(index, "titular", e.target.value)}
                      />
                    </div>

                    {carteirasMoveis.length > 1 && (
                      <button
                        type="button"
                        className="sdb-btn-cancel"
                        style={{ marginTop: "8px" }}
                        onClick={() => removeCarteira(index)}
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
                  onClick={addCarteira}
                >
                  {t.addCarteira}
                </button>
              </div>
            )}

            <div className="sdb-footer">
              <button className="sdb-btn-cancel" onClick={onClose}>
                {t.cancel}
              </button>
              <button
                className="sdb-btn-confirm"
                onClick={handleConfirm}
                disabled={isSaving}
              >
                {isSaving ? (
                  <>
                    <span className="sdb-btn-spinner" />
                    {t.saving}
                  </>
                ) : (
                  t.confirm
                )}
              </button>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}