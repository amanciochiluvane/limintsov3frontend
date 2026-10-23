import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FiX } from "react-icons/fi";
import { toast } from "react-hot-toast";
import {
  useContasBancarias,
  useCreateContaBancaria,
} from "../../hooks/useEventos";

export default function SectionContasBancarias({ isOpen, onClose, evento, language  }) {
  const eventoId = evento?.data?.id;

  const { data: contasData, isLoading } = useContasBancarias(eventoId);
  const { mutate: createContas, isPending: saving } = useCreateContaBancaria();

  const [contasBancarias, setContasBancarias] = useState([
    { nib: "", titular: "", nome_banco: "", numero_conta: "" }
  ]);
  const [isSaving, setIsSaving] = useState(false);

  const t = {
    title: language === "pt" ? "Contas Bancárias" : "Bank Accounts",
    confirm: language === "pt" ? "Confirmar" : "Confirm",
    cancel: language === "pt" ? "Cancelar" : "Cancel",
    saving: language === "pt" ? "A guardar…" : "Saving…",
    nomeBancoLabel: language === "pt" ? "Nome do Banco" : "Bank Name",
    titularLabel: language === "pt" ? "Titular" : "Account Holder",
    nibLabel: language === "pt" ? "NIB" : "NIB",
    numeroContaLabel: language === "pt" ? "Número da Conta" : "Account Number",
    addConta: language === "pt" ? "Adicionar Conta" : "Add Account",
    remove: language === "pt" ? "Remover" : "Remove",
    successMsg: language === "pt" ? "Contas bancárias guardadas com sucesso!" : "Bank accounts saved successfully!",
    errorMsg: language === "pt" ? "Erro ao guardar contas bancárias." : "Error saving bank accounts.",
  };

  useEffect(() => {
    if (!contasData) return;
    const arr = Array.isArray(contasData) ? contasData : [];
    if (arr.length > 0) {
      setContasBancarias(
        arr.map((conta) => ({
          nib: conta.nib || "",
          titular: conta.titular || "",
          nome_banco: conta.nome_banco || "",
          numero_conta: conta.numero_conta || "",
        }))
      );
    } else {
      setContasBancarias([{ nib: "", titular: "", nome_banco: "", numero_conta: "" }]);
    }
  }, [contasData]);

  const handleContaChange = (index, field, value) => {
    const updated = [...contasBancarias];
    updated[index][field] = value;
    setContasBancarias(updated);
  };

  const addConta = () => {
    setContasBancarias((prev) => [
      ...prev,
      { nib: "", titular: "", nome_banco: "", numero_conta: "" },
    ]);
  };

  const removeConta = (index) => {
    const updated = contasBancarias.filter((_, i) => i !== index);
    setContasBancarias(updated.length > 0 ? updated : [{ nib: "", titular: "", nome_banco: "", numero_conta: "" }]);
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

    const contasParaEnviar = contasBancarias.filter(
      (conta) =>
        conta.nome_banco.trim() &&
        conta.titular.trim() &&
        conta.nib.trim() &&
        conta.numero_conta.trim()
    );

    createContas(
      { eventoId, contas: contasParaEnviar },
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
                {contasBancarias.map((conta, index) => (
                  <div key={index} style={{ marginBottom: "28px" }}>
                    <div className="sdb-field">
                      <label className="sdb-label">{t.nomeBancoLabel}</label>
                      <input
                        className="sdb-input"
                        type="text"
                        value={conta.nome_banco}
                        onChange={(e) => handleContaChange(index, "nome_banco", e.target.value)}
                      />
                    </div>

                    <div className="sdb-field">
                      <label className="sdb-label">{t.titularLabel}</label>
                      <input
                        className="sdb-input"
                        type="text"
                        value={conta.titular}
                        onChange={(e) => handleContaChange(index, "titular", e.target.value)}
                      />
                    </div>

                    <div className="sdb-field">
                      <label className="sdb-label">{t.nibLabel}</label>
                      <input
                        className="sdb-input"
                        type="text"
                        value={conta.nib}
                        onChange={(e) => handleContaChange(index, "nib", e.target.value)}
                      />
                    </div>

                    <div className="sdb-field">
                      <label className="sdb-label">{t.numeroContaLabel}</label>
                      <input
                        className="sdb-input"
                        type="text"
                        value={conta.numero_conta}
                        onChange={(e) => handleContaChange(index, "numero_conta", e.target.value)}
                      />
                    </div>

                    {contasBancarias.length > 1 && (
                      <button
                        type="button"
                        className="sdb-btn-cancel"
                        style={{ marginTop: "8px" }}
                        onClick={() => removeConta(index)}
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
                  onClick={addConta}
                >
                  {t.addConta}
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