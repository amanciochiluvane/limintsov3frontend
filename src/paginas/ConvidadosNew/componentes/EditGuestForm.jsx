import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FiX } from "react-icons/fi";
import { toast } from "react-hot-toast";


import { useUpdateConvidado } from "../../../hooks/useConvidados";
import { useLanguage } from "../../../contexts/LanguageContext";
import ExtraContactsField from "./ExtraContactsField";

export default function EditGuestForm({ isOpen, onClose, guest, onSuccess }) {
  const { language } = useLanguage();
  const { mutate: updateConvidado, isPending: loading } = useUpdateConvidado();

  const [formData, setFormData] = useState({
    nome: "",
    contacto: "",
    contactos_extra: [],
    mesa_name: "",
    validade: "1",
    status:guest?.status
  });



  useEffect(() => {
    if (guest) {
      setFormData({
        nome: guest.nome || "",
        contacto: guest.contacto || "",
        contactos_extra: guest.contactos_extra || [],
        mesa_name: guest.mesa_name || "",
        validade: guest.validade?.toString() || "1"
      });
    }
  }, [guest]);

 

  const t = {
    title: language === "pt" ? "Editar Convidado" : "Edit Guest",
    name: language === "pt" ? "Nome Completo" : "Full Name",
    contact: language === "pt" ? "Contacto" : "Contact",
    table: language === "pt" ? "Mesa" : "Table",
    guestsNumber: language === "pt" ? "No. Convidados" : "No. Guests",
    save: language === "pt" ? "Salvar" : "Save",
    saving: language === "pt" ? "Salvando..." : "Saving...",
    cancel: language === "pt" ? "Cancelar" : "Cancel",
    success: language === "pt" ? "Convidado atualizado com sucesso!" : "Guest updated successfully!",
    error: language === "pt" ? "Erro ao atualizar convidado" : "Error updating guest",
    requiredFields: language === "pt" ? "Nome e contacto são obrigatórios" : "Name and contact are required"
  };

  const handleSave = () => {
    if (!formData.nome || !formData.contacto) {
      toast(t.requiredFields);
      return;
    }

    updateConvidado(
      { 
        id: guest.id, 
        data: {
          nome: formData.nome,
          contacto: formData.contacto,
          contactos_extra: formData.contactos_extra.map(c => c.trim()).filter(Boolean),
          mesa_name: formData.mesa_name,
          validade: parseInt(formData.validade) || 1,
          status:guest.status
        }
      },
      {
        onSuccess: () => {
          toast.success(t.success);
          onSuccess?.();
          onClose();
        },
        onError: () => toast.error(t.error)
      }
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
            <button className="sdb-close" onClick={onClose}>
              <FiX size={18} />
            </button>

            <h2 className="sdb-title">{t.title}</h2>

            <div className="sdb-fields">
              <div className="sdb-field">
                <label className="sdb-label">{t.name}</label>
                <input
                  className="sdb-input"
                  type="text"
                  value={formData.nome}
                  onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                />
              </div>

              <div className="sdb-field">
                <label className="sdb-label">{t.contact}</label>
                <input
                  className="sdb-input"
                  type="text"
                  value={formData.contacto}
                  onChange={(e) => setFormData({ ...formData, contacto: e.target.value })}
                />
              </div>

              <ExtraContactsField
                value={formData.contactos_extra}
                onChange={(contactos_extra) => setFormData({ ...formData, contactos_extra })}
              />

              <div className="sdb-field">
                <label className="sdb-label">{t.table}</label>
                <input
                  className="sdb-input"
                  type="text"
                  value={formData.mesa_name}
                  onChange={(e) => setFormData({ ...formData, mesa_name: e.target.value })}
                />
              </div>

              <div className="sdb-field">
                <label className="sdb-label">{t.guestsNumber}</label>
                <input
                  className="sdb-input"
                  type="number"
                  min="1"
                  value={formData.validade}
                  onChange={(e) => setFormData({ ...formData, validade: e.target.value })}
                />
              </div>
            </div>

            <div className="sdb-footer">
              <button className="sdb-btn-cancel" onClick={onClose}>
                {t.cancel}
              </button>
              <button 
                className="sdb-btn-confirm" 
                onClick={handleSave}
                disabled={loading}
              >
                {loading ? t.saving : t.save}
              </button>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}