import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FiX } from "react-icons/fi";
import { FaWhatsapp } from "react-icons/fa";
import { toast } from "react-hot-toast";

import { useLanguage } from "../../../contexts/LanguageContext";

export default function SendWhatsAppConfirm({ isOpen, onClose, onConfirm, count, loading, guestName }) {
  const { language } = useLanguage();
  const [confirmText, setConfirmText] = useState("");

  const t = {
    title: guestName
      ? (language === "pt" ? "Enviar Convite" : "Send Invite")
      : (language === "pt" ? "Enviar Convites" : "Send Invites"),
    message: guestName
      ? language === "pt"
        ? `Tem certeza que deseja enviar o convite por WhatsApp para ${guestName}?`
        : `Are you sure you want to send the WhatsApp invite to ${guestName}?`
      : language === "pt"
        ? `Tem certeza que deseja enviar o convite por WhatsApp para ${count} convidado${count !== 1 ? "s" : ""}?`
        : `Are you sure you want to send the WhatsApp invite to ${count} guest${count !== 1 ? "s" : ""}?`,
    warning:
      language === "pt"
        ? "As mensagens serão enviadas imediatamente e não podem ser canceladas."
        : "Messages will be sent immediately and cannot be canceled.",
    confirmLabel: language === "pt" ? 'Digite "ENVIAR" para confirmar' : 'Type "SEND" to confirm',
    send: language === "pt" ? "Enviar" : "Send",
    sending: language === "pt" ? "Enviando..." : "Sending...",
    cancel: language === "pt" ? "Cancelar" : "Cancel",
    typeConfirm: language === "pt" ? "Por favor, digite ENVIAR" : "Please type SEND",
  };

  const confirmWord = language === "pt" ? "ENVIAR" : "SEND";
  const isConfirmed = confirmText.toUpperCase() === confirmWord;

  const handleClose = () => {
    setConfirmText("");
    onClose();
  };

  const handleSend = async () => {
    if (!isConfirmed) {
      toast.error(t.typeConfirm);
      return;
    }

    await onConfirm();
    setConfirmText("");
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
            onClick={handleClose}
          />
          <motion.aside
            className="sdb-panel"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 34 }}
          >
            <button className="sdb-close" onClick={handleClose}>
              <FiX size={18} />
            </button>

            <div className="sdb-delete-header">
              <div className="sdb-delete-icon">
                <FaWhatsapp size={32} color="#25D366" />
              </div>
              <h2 className="sdb-title">{t.title}</h2>
            </div>

            <div className="sdb-fields">
              <p className="sdb-delete-message">{t.message}</p>
              <p className="sdb-delete-warning">{t.warning}</p>
              <div className="sdb-field">
                <label className="sdb-label">{t.confirmLabel}</label>
                <input
                  className="sdb-input"
                  type="text"
                  value={confirmText}
                  onChange={(e) => setConfirmText(e.target.value)}
                />
              </div>
            </div>

            <div className="sdb-footer">
              <button className="sdb-btn-cancel" onClick={handleClose}>
                {t.cancel}
              </button>
              <button
                className="sdb-btn-confirm"
                onClick={handleSend}
                disabled={loading || !isConfirmed}
              >
                {loading ? t.sending : t.send}
              </button>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}