import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FiX } from "react-icons/fi";
import { toast } from "react-hot-toast";
import { FaCheckCircle, FaTimesCircle, FaUser, FaUsers } from "react-icons/fa";
import { useConfirmarPresencaAdmin } from "../../../hooks/useConvidados";

export default function GuestAttendanceModal({ 
  isOpen, 
  onClose, 
  guest, 
  eventoId, 
  onAttendanceUpdated,
  language = "pt" 
}) {
  const { mutate: confirmarPresenca, isPending: isProcessing } = useConfirmarPresencaAdmin();

  const [localStatus, setLocalStatus] = useState("Pendente");
  const [numeroPessoas, setNumeroPessoas] = useState(1);

  const t = {
    title:          language === "pt" ? "Gerir Presença" : "Manage Attendance",
    status:         language === "pt" ? "Status Atual" : "Current Status",
    mesa:           language === "pt" ? "Mesa" : "Table",
    convitePara:    language === "pt" ? "Convite para" : "Invitation for",
    pessoas:        language === "pt" ? "pessoa(s)" : "person(s)",
    quantasVem:     language === "pt" ? "Quantas pessoas virão realmente?" : "How many people will actually come?",
    maxPermitido:   language === "pt" ? "Máximo permitido" : "Maximum allowed",
    confirmar:      language === "pt" ? "Confirmar Presença" : "Confirm Attendance",
    recusar:        language === "pt" ? "Recusar Presença" : "Decline Attendance",
    success:        language === "pt" ? "Presença atualizada com sucesso!" : "Attendance updated successfully!",
    error:          language === "pt" ? "Erro ao atualizar presença" : "Error updating attendance",

    // Traduções dos Status
    statusConfirmado: language === "pt" ? "Confirmado" : "Confirmed",
    statusRejeitado:  language === "pt" ? "Rejeitado" : "Rejected",
    statusPendente:   language === "pt" ? "Pendente" : "Pending",
  };

  useEffect(() => {
    if (guest) {
      setLocalStatus(guest.status || "Pendente");
      setNumeroPessoas(guest.validade || 1);
    }
  }, [guest]);

  if (!isOpen || !guest || !eventoId) return null;

  const getTranslatedStatus = (status) => {
    if (status === "Confirmado") return t.statusConfirmado;
    if (status === "Rejeitado") return t.statusRejeitado;
    if (status === "Pendente") return t.statusPendente;
    return status;
  };

  const handleConfirm = (confirmacao) => {
    const numero_pessoas = confirmacao && guest.validade > 1 ? numeroPessoas : null;

    confirmarPresenca(
      {
        eventoId,
        convidadoId: guest.id,
        confirmacao,
        numero_pessoas,
      },
      {
        onSuccess: (data) => {
          const newStatus = confirmacao ? "Confirmado" : "Rejeitado";
          setLocalStatus(newStatus);

          toast.success(t.success);

          if (onAttendanceUpdated) {
            onAttendanceUpdated(
              guest.id,
              newStatus,
              data.numero_confirmado || (confirmacao ? 1 : null)
            );
          }

          setTimeout(onClose, 800);
        },
        onError: () => {
          toast.error(t.error);
        },
      }
    );
  };

  const currentTranslatedStatus = getTranslatedStatus(localStatus);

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
            style={{ maxWidth: "460px" }}
          >
            <button className="sdb-close" onClick={onClose} aria-label="Fechar">
              <FiX size={18} />
            </button>

            <h2 className="sdb-title">
              <FaUser style={{ marginRight: "10px" }} />
              {t.title}
            </h2>

            <div className="sdb-fields">
              <div style={{ textAlign: "center", marginBottom: "2rem" }}>
                <h3 style={{ margin: "0.4rem 0 0.6rem 0" }}>{guest.nome}</h3>
                <p style={{ color: "#555" }}>
                  {t.mesa}: <strong>{guest.mesa_name || "-"}</strong> •{" "}
                  {t.convitePara} <strong>{guest.validade}</strong> {t.pessoas}
                </p>

                <div style={{ margin: "1.8rem 0" }}>
                  <span className={`status ${localStatus === "Confirmado" ? "confirmed" : localStatus === "Rejeitado" ? "rejected" : "pending"}`}>
                    {t.status}: <strong>{currentTranslatedStatus}</strong>
                  </span>
                </div>
              </div>

              {guest.validade > 1 && (
                <div style={{ marginBottom: "2.2rem", textAlign: "center" }}>
                  <label style={{ 
                    display: "block", 
                    marginBottom: "0.8rem", 
                    color: "#444", 
                    fontWeight: "600",
                    fontSize: "1.05rem"
                  }}>
                    <FaUsers style={{ marginRight: "8px" }} />
                    {t.quantasVem}
                  </label>

                  <select
                    value={numeroPessoas}
                    onChange={(e) => setNumeroPessoas(parseInt(e.target.value))}
                    className="sdb-input"
                    style={{ width: "200px", textAlign: "center", fontSize: "1.1rem" }}
                  >
                    {Array.from({ length: guest.validade }, (_, i) => i + 1).map((num) => (
                      <option key={num} value={num}>
                        {num} {num > 1 ? t.pessoas : t.pessoas.replace("(s)", "")}
                      </option>
                    ))}
                  </select>

                  <p style={{ fontSize: "0.9rem", color: "#666", marginTop: "0.6rem" }}>
                    {t.maxPermitido}: {guest.validade} {t.pessoas}
                  </p>
                </div>
              )}

              <div style={{ display: "flex", flexDirection: "column", gap: "1rem", marginTop: "1rem" }}>
                <button
                  className="sdb-btn-confirm"
                  onClick={() => handleConfirm(true)}
                  disabled={isProcessing}
                  style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "10px" }}
                >
                  <FaCheckCircle size={24} />
                  {t.confirmar}
                </button>

                <button
                  className="sdb-btn-cancel"
                  onClick={() => handleConfirm(false)}
                  disabled={isProcessing}
                  style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "10px" }}
                >
                  <FaTimesCircle size={24} />
                  {t.recusar}
                </button>
              </div>
            </div>

            <div className="sdb-footer">
              <button className="sdb-btn-cancel" onClick={onClose}>
                {language === "pt" ? "Fechar" : "Close"}
              </button>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}