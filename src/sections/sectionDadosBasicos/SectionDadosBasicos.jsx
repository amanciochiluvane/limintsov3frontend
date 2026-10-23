import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FiX, FiUser } from "react-icons/fi";
import { toast } from "react-hot-toast";
import {
  useProtagonistas,
  useCreateProtagonista,
  useUpdateProtagonista,
} from "../../hooks/useProtagonistas";
import { useUpdateEventoPATCH } from "../../hooks/useEventos";
import "./SectionDadosBasicos.css";

const EMPTY = {
  id: null,
  tipo: "",
  primeiro_nome: "",
  ultimo_nome: "",
  email: "",
  contacto: "",
  nome_pai: "",
  nome_mae: "",
};

export default function SectionDadosBasicos({ isOpen, onClose, evento, language, onPaletaChange }) {
  const eventoId = evento?.data?.id;
  const tipoEvento = evento?.data?.tipo_evento ?? "";

  const isCorporate = tipoEvento === "Corporativo";
  const isSingle = tipoEvento === "Aniversário/Graduação/Batismo/Crisma" || isCorporate;

  const { data: protagonistasData, isLoading } = useProtagonistas(eventoId);
  const { mutate: createProtagonista, isPending: creating } = useCreateProtagonista();
  const { mutate: updateProtagonista, isPending: updating } = useUpdateProtagonista();
  const { mutate: updateEvento } = useUpdateEventoPATCH();

  const organizacaoOriginal = evento?.data?.organizacao ?? "";
  const [organizacao, setOrganizacao] = useState(organizacaoOriginal);

  useEffect(() => {
    setOrganizacao(organizacaoOriginal);
  }, [organizacaoOriginal]);

  const [activeTab, setActiveTab] = useState("p1");
  const [p1, setP1] = useState({ 
    ...EMPTY, 
    tipo: isCorporate ? "Corporativo" : (isSingle ? "Aniversariante" : "Noivo") 
  });
  const [p2, setP2] = useState({ ...EMPTY, tipo: "Noiva" });
  const [isSaving, setIsSaving] = useState(false);

  const t = {
    title:      language === "pt" ? "Dados Básicos"  : "Basic Data",
    confirm:    language === "pt" ? "Confirmar"      : "Confirm",
    cancel:     language === "pt" ? "Cancelar"       : "Cancel",
    saving:     language === "pt" ? "A guardar…"     : "Saving…",
    firstName:  language === "pt" ? "Primeiro Nome"  : "First Name",
    lastName:   language === "pt" ? "Último Nome"    : "Last Name",
    fullName:   language === "pt" ? "Nome"           : "Name",
    organizacao: language === "pt" ? "Organização (opcional)" : "Organizer (optional)",
    successMsg: language === "pt" ? "Dados guardados!" : "Data saved!",
    errorMsg:   language === "pt" ? "Erro ao guardar." : "Error saving.",
  };

  useEffect(() => {
    if (!protagonistasData) return;

    const arr = Array.isArray(protagonistasData) ? protagonistasData : [];
    
    if (isCorporate) {
      const corp = arr[0] ?? {};
      setP1({
        id: corp.id ?? null,
        tipo: "Corporativo",
        primeiro_nome: corp.primeiro_nome ?? "",
        ultimo_nome: "", // não usado
        email: "", contacto: "", nome_pai: "", nome_mae: "",
      });
    } else {
      const tipo1 = isSingle ? (arr[0]?.tipo ?? "Aniversariante") : "Noivo";
      const d1 = arr.find((p) => p.tipo === tipo1) ?? {};
      setP1({
        id: d1.id ?? null,
        tipo: tipo1,
        primeiro_nome: d1.primeiro_nome ?? "",
        ultimo_nome: d1.ultimo_nome ?? "",
        email: d1.email ?? "",
        contacto: d1.contacto ?? "",
        nome_pai: d1.nome_pai ?? "",
        nome_mae: d1.nome_mae ?? "",
      });

      if (!isSingle) {
        const d2 = arr.find((p) => p.tipo === "Noiva") ?? {};
        setP2({
          id: d2.id ?? null,
          tipo: "Noiva",
          primeiro_nome: d2.primeiro_nome ?? "",
          ultimo_nome: d2.ultimo_nome ?? "",
          email: d2.email ?? "",
          contacto: d2.contacto ?? "",
          nome_pai: d2.nome_pai ?? "",
          nome_mae: d2.nome_mae ?? "",
        });
      }
    }
  }, [protagonistasData, isSingle, isCorporate]);

  const currentData = activeTab === "p1" ? p1 : p2;
  const setter = activeTab === "p1" ? setP1 : setP2;

  const handleChange = (field, value) => {
    setter((prev) => ({ ...prev, [field]: value }));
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

    // Protagonista + (se mudou) organização do evento; só termina quando ambos responderem
    const organizacaoMudou = isCorporate && organizacao.trim() !== organizacaoOriginal;
    let pendentes = organizacaoMudou ? 2 : 1;
    let falhou = false;

    const done = () => {
      pendentes -= 1;
      if (pendentes > 0) return;
      finish(() => {
        if (falhou) {
          toast.error(t.errorMsg);
        } else {
          toast.success(t.successMsg);
          onPaletaChange?.();
        }
      });
    };
    const onSuccess = done;
    const onError = () => { falhou = true; done(); };

    const dataToSend = isCorporate
      ? { ...currentData, ultimo_nome: "" }
      : currentData;

    if (currentData.id) {
      updateProtagonista({ id: currentData.id, data: dataToSend }, { onSuccess, onError });
    } else {
      createProtagonista({ ...dataToSend, eventoId }, { onSuccess, onError });
    }

    if (organizacaoMudou) {
      updateEvento(
        { id: eventoId, data: { organizacao: organizacao.trim() || null } },
        { onSuccess, onError }
      );
    }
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
            {/* Close */}
            <button className="sdb-close" onClick={onClose} aria-label="Fechar">
              <FiX size={18} />
            </button>

            {/* Title */}
            <h2 className="sdb-title">{t.title}</h2>

            {/* Tabs - só mostrar se não for single/corporate */}
            {!isSingle && (
              <div className="sdb-tabs">
                {[
                  { key: "p2", label: p2.tipo },
                  { key: "p1", label: p1.tipo },
                ].map(({ key, label }) => (
                  <button
                    key={key}
                    className={`sdb-tab${activeTab === key ? " active" : ""}`}
                    onClick={() => setActiveTab(key)}
                  >
                    <FiUser size={12} />
                    {label}
                  </button>
                ))}
              </div>
            )}

            {/* Fields */}
            {isLoading ? (
              <div className="sdb-loading"><span className="sdb-spinner" /></div>
            ) : (
              <div className="sdb-fields">
                {isCorporate ? (
                  /* ==================== CORPORATIVO ==================== */
                  <div className="sdb-row">
                    <Field 
                      label={t.fullName} 
                      value={p1.primeiro_nome} 
                      onChange={(v) => handleChange("primeiro_nome", v)} 
                    />
                  </div>
                ) : (
                  /* ==================== OUTROS TIPOS ==================== */
                  <>
                    <div className="sdb-row">
                      <Field label={t.firstName} value={currentData.primeiro_nome} onChange={(v) => handleChange("primeiro_nome", v)} />
                      <Field label={t.lastName}  value={currentData.ultimo_nome}   onChange={(v) => handleChange("ultimo_nome", v)} />
                    </div>
                    <div className="sdb-row">
                      <Field label={t.email} type="email" value={currentData.email}    onChange={(v) => handleChange("email", v)} />
                      <Field label="Contacto" type="tel"   value={currentData.contacto} onChange={(v) => handleChange("contacto", v)} />
                    </div>
                    {!isSingle && (
                      <div className="sdb-row">
                        <Field label="Nome do pai" value={currentData.nome_pai} onChange={(v) => handleChange("nome_pai", v)} />
                        <Field label="Nome da mãe" value={currentData.nome_mae} onChange={(v) => handleChange("nome_mae", v)} />
                      </div>
                    )}
                  </>
                )}

                {/* Organização do evento (só corporativo) — aparece no e-mail de convite */}
                {isCorporate && (
                  <div className="sdb-row">
                    <Field
                      label={t.organizacao}
                      value={organizacao}
                      onChange={setOrganizacao}
                    />
                  </div>
                )}
              </div>
            )}

            {/* Footer */}
            <div className="sdb-footer">
              <button className="sdb-btn-cancel" onClick={onClose}>{t.cancel}</button>
              <button className="sdb-btn-confirm" onClick={handleConfirm} disabled={isSaving}>
                {isSaving ? (
                  <><span className="sdb-btn-spinner" />{t.saving}</>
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

function Field({ label, value, onChange, type = "text" }) {
  return (
    <div className="sdb-field">
      <label className="sdb-label">{label}</label>
      <input
        type={type}
        className="sdb-input"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}