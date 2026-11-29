import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FiX } from "react-icons/fi";
import { toast } from "react-hot-toast";
import { FaFileExcel, FaFileCsv } from "react-icons/fa";

import { useUploadConvidados } from "../../../hooks/useConvidados";
import { useLanguage } from "../../../contexts/LanguageContext";
import { normalizePhoneNumber } from "./utills/phoneUtils";
import ExtraContactsField from "./ExtraContactsField";

const isEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value).trim());

const normalizeContact = (raw) =>
  isEmail(raw) ? String(raw).trim() : (normalizePhoneNumber(raw, 'MZ') || raw);

// Colunas extra aceites no ficheiro: "Contacto 2", "Contacto_3", "Telefone2"...
// e "Contactos_Adicionais" (vários separados por ; , / ou quebra de linha)
const EXTRA_CONTACT_COLUMN = /^(contacto|telefone)[\s_-]*\d+$|^contactos[\s_-]*(adicionais|extra)$/i;

const readExtraContacts = (item, contactoPrincipal) => {
  const valores = Object.entries(item)
    .filter(([key]) => EXTRA_CONTACT_COLUMN.test(key.trim()))
    .flatMap(([, value]) => String(value ?? '').split(/[;,/\n]+/))
    .map(v => v.trim())
    .filter(Boolean)
    .map(normalizeContact);

  return [...new Set(valores)].filter(c => c !== contactoPrincipal);
};

export default function SectionConvidados({ isOpen, onClose, onSuccess, eventoId }) {
  const { language } = useLanguage();

  const [file, setFile] = useState(null);
  const [fileName, setFileName] = useState('');
  const [fileType, setFileType] = useState('');
  const [showManualForm, setShowManualForm] = useState(false);
 
  const [newGuest, setNewGuest] = useState({
    nome: "",
    contacto: "",
    contactos_extra: [],
    email: "",
    mesa: "",
    validade: "1",
    status: "Pendente",
  });

  const { mutate: uploadConvidados, isPending: loading } = useUploadConvidados();

  const t = {
    title:            language === "pt" ? "Adicionar Convidados"              : "Add Guests",
    uploadTitle:      language === "pt" ? "Upload de Lista"                   : "Upload List",
    manualTitle:      language === "pt" ? "Adicionar Manualmente"             : "Add Manually",
    selectFile:       language === "pt" ? "Selecione um arquivo CSV ou Excel" : "Select CSV or Excel file",
    or:               language === "pt" ? "Ou"                                : "Or",
    addManually:      language === "pt" ? "Adicionar Manualmente"             : "Add Manually",
    instructions:     language === "pt" ? "Instruções:"                       : "Instructions:",
    instruction1:     language === "pt" ? "1. O arquivo deve ter colunas: Nome, Contacto (obrigatórios)"
                                        : "1. File must have columns: Name, Contact (required)",
    instruction2:     language === "pt" ? "2. Colunas opcionais: Mesa, No. Convidados, Contacto 2, Contacto 3... (para convidados com mais de um contacto)"
                                        : "2. Optional columns: Table, Number of Guests, Contacto 2, Contacto 3... (for guests with more than one contact)",
    instruction3:     language === "pt" ? "3. Formatos suportados: .csv, .xlsx"
                                        : "3. Supported formats: .csv, .xlsx",
    warning:          language === "pt" ? "Não alterar o layout do modelo!"   : "Do not change the template layout!",
    downloadTemplate: language === "pt" ? "Baixar modelo"                     : "Download template",
    sendList:         language === "pt" ? "Enviar Lista"                      : "Send List",
    processing:       language === "pt" ? "Processando..."                    : "Processing...",
    name:             language === "pt" ? "Nome Completo"                     : "Full Name",
    contact:          language === "pt" ? "Contacto"                          : "Contact",
    table:            language === "pt" ? "Mesa"                              : "Table",
    guestsNumber:     language === "pt" ? "No. Convidados"                    : "No. Guests",
    back:             language === "pt" ? "Voltar"                            : "Back",
    addGuest:         language === "pt" ? "Adicionar Convidado"               : "Add Guest",
    saving:           language === "pt" ? "Salvando..."                       : "Saving...",
    cancel:           language === "pt" ? "Cancelar"                          : "Cancel",
    success:          language === "pt" ? "convidado(s) adicionado(s) com sucesso!" : "guest(s) added successfully!",
    error:            language === "pt" ? "Erro ao adicionar convidados"      : "Error adding guests",
    invalidFormat:    language === "pt" ? "Formato inválido. Use CSV ou XLSX" : "Invalid format. Use CSV or XLSX",
    requiredFields:   language === "pt" ? "Nome e contacto são obrigatórios"  : "Name and contact are required",
    duplicateError:   language === "pt" ? "Este convidado já existe neste evento" : "This guest already exists in this event",
    skippedLabel:     language === "pt" ? "já existe e foi ignorado"          : "already exists and was skipped",
    updatedLabel:     language === "pt" ? "convidado(s) existente(s) atualizado(s)!" : "existing guest(s) updated!",
    allDuplicates:    language === "pt" ? "Todos os convidados já existem."   : "All guests already exist.",
    guestNamePlaceholder: language === "pt" ? "Nome do convidado"             : "Guest name",
    phonePlaceholder:     language === "pt" ? "Número de telefone"            : "Phone number",
  };

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (!selectedFile) return;

    const ext = selectedFile.name.split('.').pop().toLowerCase();
    if (!['csv', 'xlsx'].includes(ext)) {
      toast.error(t.invalidFormat);
      return;
    }

    setFile(selectedFile);
    setFileName(selectedFile.name);
    setFileType(ext);
  };

  const processFile = async (data) => {
    try {
      const XLSX = await import('xlsx');
      const workbook = XLSX.read(data, {
        type: fileType === 'xlsx' ? 'array' : 'string',
      });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      return XLSX.utils.sheet_to_json(sheet);
    } catch {
      toast.error(t.error);
      return null;
    }
  };

  const handleUpload = async () => {
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (e) => {
      const jsonData = await processFile(e.target.result);
      if (!jsonData || jsonData.length === 0) return;

const formattedGuests = jsonData
  .map(item => {
    const rawContact =
      item.Contacto ||
      item.contacto ||
      item.Telefone ||
      item.telefone ||
      '';

    const contacto = normalizeContact(rawContact);

    return {
      nome: item.Nome || item.nome || '',
      contacto,
      contactos_extra: readExtraContacts(item, contacto),
      email: item.Email || item.email || '',
      mesa: item.Mesa || item.mesa || '',
      // Sem default: o backend aplica '1'/'Pendente' nos novos e mantém os valores atuais nos existentes
      validade:
        item.Validade ||
        item.validade ||
        item['No_Convidados'] ||
        '',
      status: item.Status || item.status || '',
    };
  })
  .filter(g => g.nome && g.contacto);

      if (formattedGuests.length === 0) {
        toast.error(t.requiredFields);
        return;
      }

      uploadConvidados(
        { eventoId, convidados: formattedGuests, atualizarExistentes: true },
        {
          onSuccess: (data) => {
            const inserted   = data?.inserted   || [];
            const updated    = data?.updated    || [];
            const duplicates = data?.duplicates || [];

            if (inserted.length > 0) toast.success(`${inserted.length} ${t.success}`);
            if (updated.length > 0)  toast.success(`${updated.length} ${t.updatedLabel}`);

            if (inserted.length === 0 && updated.length === 0) {
              toast.error(t.allDuplicates);
              onClose();
              return;
            }

            onSuccess?.();
            setFile(null);
            setFileName('');
            setFileType('');

            if (duplicates.length > 0) {
              duplicates.forEach(nome => {
                toast.error(`"${nome}" ${t.skippedLabel}`, { duration: 5000 });
              });
              onClose();
            }
          },
         onError: () => {
          toast.error(t.error);
          onClose(); 
        },
        }
      );
    };

    if (fileType === 'xlsx') {
      reader.readAsArrayBuffer(file);
    } else {
      reader.readAsText(file);
    }
  };

  const handleAddGuest = () => {
    if (!newGuest.nome || !newGuest.contacto) {
      toast.warning(t.requiredFields);
      return;
    }

    const guest = {
      ...newGuest,
      contactos_extra: newGuest.contactos_extra.map(c => c.trim()).filter(Boolean),
    };

    uploadConvidados(
      { eventoId, convidados: [guest] },
      {
        onSuccess: (data) => {
          const inserted   = data?.inserted  || [];
          const duplicates = data?.duplicates || [];

          if (inserted.length > 0) {
            toast.success(`1 ${t.success}`);
            onSuccess?.();
            setShowManualForm(false);
            setNewGuest({ nome: "", contacto: "", contactos_extra: [], email: "", mesa: "", validade: "1", status: "Pendente" });
          }

          if (duplicates.length > 0) {
            onClose();
            toast.error(t.duplicateError);
          }
        },
        onError: (error) => {
          onClose();
          const status = error?.response?.status;
          if (status === 409) {
            toast.error(t.duplicateError);
          } else {
            toast.error(t.error);
          }
        },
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

            {!showManualForm ? (
              <div className="sdb-fields">
                <div className="upload-section">
                  <div className="file-upload-container">
                    <label htmlFor="file-upload" className="file-upload-label">
                      {fileName ? (
                        <>
                          {fileType === 'xlsx' ? <FaFileExcel size={28} /> : <FaFileCsv size={28} />}
                          <span>{fileName}</span>
                        </>
                      ) : (
                        <span>{t.selectFile}</span>
                      )}
                    </label>
                    <input
                      id="file-upload"
                      type="file"
                      accept=".csv,.xlsx"
                      onChange={handleFileChange}
                      style={{ display: 'none' }}
                      disabled={loading}
                    />
                  </div>

                  <p className="sdb-or">{t.or}</p>

                  <button
                    className="sdb-btn-cancel"
                    onClick={() => setShowManualForm(true)}
                    disabled={loading}
                  >
                    {t.addManually}
                  </button>

                  {loading && (
                    <div className="sdb-loading">
                      <span className="sdb-spinner" />
                      <p>{t.processing}</p>
                    </div>
                  )}

                  <div className="upload-instructions">
                    <h4>{t.instructions}</h4>
                    <p>{t.instruction1}</p>
                    <p>{t.instruction2}</p>
                    <p>{t.instruction3}</p>
                    <p style={{ color: "red" }}>{t.warning}</p>
                    <a href="/templates/lista-convidados-limintso.xlsx" download>
                      {t.downloadTemplate}
                    </a>
                  </div>
                </div>

                <div className="sdb-footer">
                  <button className="sdb-btn-cancel" onClick={onClose}>
                    {t.cancel}
                  </button>
                  <button
                    className="sdb-btn-confirm"
                    onClick={handleUpload}
                    disabled={!file || loading}
                  >
                    {loading ? t.processing : t.sendList}
                  </button>
                </div>
              </div>
            ) : (
              <div className="manual-form">
                <div className="sdb-fields">
                  <div className="sdb-field">
                    <label className="sdb-label">{t.name}</label>
                    <input
                      className="sdb-input"
                      type="text"
                      value={newGuest.nome}
                      onChange={(e) => setNewGuest({ ...newGuest, nome: e.target.value })}
                      placeholder={t.guestNamePlaceholder}
                      disabled={loading}
                    />
                  </div>

                  <div className="sdb-field">
                    <label className="sdb-label">{t.contact}</label>
                    <input
                      className="sdb-input"
                      type="text"
                      value={newGuest.contacto}
                      onChange={(e) => setNewGuest({ ...newGuest, contacto: e.target.value })}
                      placeholder={t.phonePlaceholder}
                      disabled={loading}
                    />
                  </div>

                  <ExtraContactsField
                    value={newGuest.contactos_extra}
                    onChange={(contactos_extra) => setNewGuest({ ...newGuest, contactos_extra })}
                    disabled={loading}
                  />

                  <div className="sdb-field">
                    <label className="sdb-label">{t.table}</label>
                    <input
                      className="sdb-input"
                      type="text"
                      value={newGuest.mesa}
                      onChange={(e) => setNewGuest({ ...newGuest, mesa: e.target.value })}
                      placeholder="Mesa"
                      disabled={loading}
                    />
                  </div>

                  <div className="sdb-field">
                    <label className="sdb-label">{t.guestsNumber}</label>
                    <input
                      className="sdb-input"
                      type="number"
                      min="1"
                      value={newGuest.validade}
                      onChange={(e) => setNewGuest({ ...newGuest, validade: e.target.value })}
                      disabled={loading}
                    />
                  </div>
                </div>

                <div className="sdb-footer">
                  <button
                    className="sdb-btn-cancel"
                    onClick={() => setShowManualForm(false)}
                    disabled={loading}
                  >
                    {t.back}
                  </button>
                  <button
                    className="sdb-btn-confirm"
                    onClick={handleAddGuest}
                    disabled={loading}
                  >
                    {loading ? t.saving : t.addGuest}
                  </button>
                </div>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}