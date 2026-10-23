import { FiPlus, FiTrash2 } from "react-icons/fi";

import { useLanguage } from "../../../contexts/LanguageContext";

// Lista editável de contactos adicionais do convidado (telefone ou email).
// O convite é enviado para o contacto principal e para todos estes.
export default function ExtraContactsField({ value = [], onChange, disabled }) {
  const { language } = useLanguage();

  const t = {
    label:       language === "pt" ? "Contactos adicionais"       : "Additional contacts",
    add:         language === "pt" ? "Adicionar contacto"         : "Add contact",
    placeholder: language === "pt" ? "Telefone ou email"          : "Phone or email",
    remove:      language === "pt" ? "Remover"                    : "Remove",
  };

  const update = (index, newValue) =>
    onChange(value.map((c, i) => (i === index ? newValue : c)));

  const remove = (index) => onChange(value.filter((_, i) => i !== index));

  return (
    <div className="sdb-field">
      <label className="sdb-label">{t.label}</label>

      {value.map((contacto, index) => (
        <div key={index} style={{ display: "flex", gap: 8, marginBottom: 8 }}>
          <input
            className="sdb-input"
            type="text"
            value={contacto}
            onChange={(e) => update(index, e.target.value)}
            placeholder={t.placeholder}
            disabled={disabled}
            style={{ flex: 1 }}
          />
          <button
            type="button"
            className="sdb-btn-cancel"
            onClick={() => remove(index)}
            disabled={disabled}
            title={t.remove}
            aria-label={t.remove}
            style={{ flex: "0 0 auto", padding: "0 12px" }}
          >
            <FiTrash2 size={16} />
          </button>
        </div>
      ))}

      <button
        type="button"
        className="sdb-btn-cancel"
        onClick={() => onChange([...value, ""])}
        disabled={disabled}
        style={{ display: "inline-flex", alignItems: "center", gap: 6, alignSelf: "flex-start" }}
      >
        <FiPlus size={16} /> {t.add}
      </button>
    </div>
  );
}
