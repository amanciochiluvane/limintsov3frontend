import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FiX, FiTrash2 } from "react-icons/fi";
import { toast } from "react-hot-toast";

import { useDeleteConvidado } from "../../../hooks/useConvidados";
import { useLanguage } from "../../../contexts/LanguageContext";

export default function DeleteGuestConfirm({ isOpen, onClose, guest, onSuccess }) {
  const { language } = useLanguage();
  const { mutate: deleteConvidado, isPending: loading } = useDeleteConvidado();
  const [confirmText, setConfirmText] = useState("");

  const isBulk = Array.isArray(guest);
  const guestCount = isBulk ? guest.length : 1;

  const t = {
    title: language === "pt" ? "Eliminar Convidado" : "Delete Guest",
    titleBulk: language === "pt" ? `Eliminar ${guestCount} Convidados` : `Delete ${guestCount} Guests`,
    message: isBulk
      ? (language === "pt"
          ? `Tem certeza que deseja eliminar ${guestCount} convidados?`
          : `Are you sure you want to delete ${guestCount} guests?`)
      : (language === "pt"
          ? `Tem certeza que deseja eliminar "${guest?.nome}"?`
          : `Are you sure you want to delete "${guest?.nome}"?`),
    warning: language === "pt" ? "Esta ação não pode ser desfeita." : "This action cannot be undone.",
    confirmLabel: language === "pt" ? 'Digite "ELIMINAR" para confirmar' : 'Type "DELETE" to confirm',
    delete: language === "pt" ? "Eliminar" : "Delete",
    deleting: language === "pt" ? "Eliminando..." : "Deleting...",
    cancel: language === "pt" ? "Cancelar" : "Cancel",
    success: language === "pt"
      ? (isBulk ? `${guestCount} convidados eliminados com sucesso!` : "Convidado eliminado com sucesso!")
      : (isBulk ? `${guestCount} guests deleted successfully!` : "Guest deleted successfully!"),
    error: language === "pt" ? "Erro ao eliminar convidado(s)" : "Error deleting guest(s)",
    typeConfirm: language === "pt" ? "Por favor, digite ELIMINAR" : "Please type DELETE",
  };

  const confirmWord = language === "pt" ? "ELIMINAR" : "DELETE";
  const isConfirmed = confirmText.toUpperCase() === confirmWord;

  const handleDelete = async () => {
    if (!isConfirmed) {
      toast.error(t.typeConfirm);
      return;
    }

    if (isBulk) {
      try {
        for (const g of guest) {
          await new Promise((resolve, reject) =>
            deleteConvidado(g.id, { onSuccess: resolve, onError: reject })
          );
        }
        toast.success(t.success);
        onSuccess?.();
        onClose();
        setConfirmText("");
      } catch {
        toast.error(t.error);
      }
    } else {
      deleteConvidado(guest.id, {
        onSuccess: () => {
          toast.success(t.success);
          onSuccess?.();
          onClose();
          setConfirmText("");
        },
        onError: () => toast.error(t.error),
      });
    }
  };

  return (
    <AnimatePresence>
      {isOpen && guest && (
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
            <button className="sdb-close" onClick={onClose}>
              <FiX size={18} />
            </button>

            <div className="sdb-delete-header">
              <div className="sdb-delete-icon">
                <FiTrash2 size={32} color="red" />
              </div>
              <h2 className="sdb-title">{isBulk ? t.titleBulk : t.title}</h2>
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
              <button className="sdb-btn-cancel" onClick={onClose}>
                {t.cancel}
              </button>
              <button
                className="sdb-btn-confirm"
                onClick={handleDelete}
                disabled={loading || !isConfirmed}
              >
                {loading ? t.deleting : t.delete}
              </button>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}