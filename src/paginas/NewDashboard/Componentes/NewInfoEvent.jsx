import React, { useState, useEffect, useRef } from "react";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import {
  FiFolder, FiBookOpen, FiMessageSquare, FiMusic,
  FiCalendar, FiImage, FiGift, FiEdit2,
  FiCreditCard, FiSmartphone, FiCheck, FiX, FiCamera
} from "react-icons/fi";
import { LuShirt } from "react-icons/lu";
import "./NewInfoEvent.css";
import { useUploadFotoPerfil } from "../../../hooks/useEventos";
import SectionDadosBasicos from "../../../sections/sectionDadosBasicos/SectionDadosBasicos";
import SectionVersiculos from "../../../sections/sectionVersiculos/SectionVersiculos";
import SectionDeclaracoes from "../../../sections/sectionDeclaracoes/SectionDeclaracoes";
import SectionMusica from "../../../sections/SectionMusica/SectionMusica";
import SectionProgramas from "../../../sections/sectionProgramas/SectionProgramas";
import SectionFotos from "../../../sections/SectionFotos/SectionFotos";
import SectionListaPresentes from "../../../sections/sectionPresentes/SectionListaPresentes";
import SectionDressCode from "../../../sections/SectionDressCode/SectionDressCode";
import SectionContasBancarias from "../../../sections/SectionContasBancarias/SectionContasBancarias";
import SectionCarteirasMoveis from "../../../sections/SectionCarteirasMoveis/SectionCarteirasMoveis";
import { usePacoteById } from "../../../hooks/usePacotes";
import { Toaster } from "react-hot-toast";
import toast from "react-hot-toast";

const SECTIONS_PT = [
  { id: "dados",      icon: FiFolder,        label: "Dados básicos" },
  { id: "versiculo",  icon: FiBookOpen,       label: "Versículo/Frase" },
  { id: "declaracoes",icon: FiMessageSquare,  label: "Declarações" },
  { id: "musica",     icon: FiMusic,          label: "Música de Fundo" },
  { id: "programas",  icon: FiCalendar,       label: "Programas" },
  { id: "fotos",      icon: FiImage,          label: "Fotos" },
  { id: "presentes",  icon: FiGift,           label: "Presentes" },
  { id: "contas",     icon: FiCreditCard,     label: "Contas bancárias" },
  { id: "carteiras",  icon: FiSmartphone,     label: "Carteiras móveis" },
  { id: "dresscode",  icon: LuShirt,          label: "Dress Code" },
];

const SECTIONS_EN = [
  { id: "dados",      icon: FiFolder,        label: "Basic Data" },
  { id: "versiculo",  icon: FiBookOpen,       label: "Verse/Quote" },
  { id: "declaracoes",icon: FiMessageSquare,  label: "Declarations" },
  { id: "musica",     icon: FiMusic,          label: "Background Music" },
  { id: "programas",  icon: FiCalendar,       label: "Programs" },
  { id: "fotos",      icon: FiImage,          label: "Photos" },
  { id: "presentes",  icon: FiGift,           label: "Gifts" },
  { id: "contas",     icon: FiCreditCard,     label: "Bank Accounts" },
  { id: "carteiras",  icon: FiSmartphone,     label: "Mobile Wallets" },
  { id: "dresscode",  icon: LuShirt,          label: "Dress Code" },
];

function useCountdown(targetDateStr) {
  const calc = () => {
    const diff = new Date(targetDateStr) - new Date();
    // data ainda por carregar ou inválida (NaN) conta como zero, em vez de mostrar "NaN"
    if (!(diff > 0)) return { days: 0, hours: 0, min: 0, sec: 0 };
    return {
      days:  Math.floor(diff / 86400000),
      hours: Math.floor((diff / 3600000) % 24),
      min:   Math.floor((diff / 60000) % 60),
      sec:   Math.floor((diff / 1000) % 60),
    };
  };
  const [time, setTime] = useState(calc);
  useEffect(() => {
    const id = setInterval(() => setTime(calc()), 1000);
    return () => clearInterval(id);
  }, [targetDateStr]);
  return time;
}

function formatDate(dateStr, language) {
  const d = new Date(dateStr);
  if (isNaN(d)) return dateStr;
  return d.toLocaleDateString(language === "pt" ? "pt-PT" : "en-GB", {
    day: "2-digit", month: "long", year: "numeric",
  });
}

const NewInfoEvent = ({
  coupleName,
  eventDate,
  couplePhoto,
  language,
  onSectionClick = () => {},
  activeSectionId = "",
  evento,
  updateEventoPatch,
  onPaletaChange
}) => {
  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);
  const [pendingDate, setPendingDate] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [hasGiftFeatures, setHasGiftFeatures] = useState(false);
  const [hasDressCode, setHasDressCode] = useState(false);

  const { data: pacote } = usePacoteById(evento?.data?.pacote_id);

  const giftPackages = ['Emerald', 'Diamond', 'Noivado Completo', 'Thousand Things', 'Graduação'];
  const dressPackages = ['Emerald', 'Diamond'];

  // 🔥 NEW: Detect Corporate Event
  const tipoEvento = evento?.data?.tipo_evento?.toLowerCase() || '';
  const isCorporate = tipoEvento === 'corporativo';

  useEffect(() => {
    if (!pacote?.nome) return;
    setHasGiftFeatures(giftPackages.includes(pacote.nome));
    setHasDressCode(dressPackages.includes(pacote.nome));
  }, [pacote]);

  const [selectedDate, setSelectedDate] = useState(
    eventDate ? new Date(eventDate) : new Date()
  );

  const { mutate: uploadFotoPerfil, isPending: uploadingFoto } = useUploadFotoPerfil();
  const fileInputRef = useRef(null);

  const getInitials = (name) => {
    if (!name) return "??";
    return name
      .split("&")
      .map((n) => n.trim()[0]?.toUpperCase() || "")
      .join("");
  };

  const handleFotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const MAX_SIZE = 5 * 1024 * 1024;
    if (file.size > MAX_SIZE) {
      toast.error(
        language === "pt"
          ? "A foto não pode ter mais de 5MB. Por favor, escolha uma imagem menor."
          : "The photo cannot be larger than 5MB. Please choose a smaller image."
      );
      e.target.value = "";
      return;
    }

    if (!evento?.data?.id) {
      toast.error(language === "pt" ? "Erro: Evento não encontrado." : "Error: Event not found.");
      return;
    }

    const formData = new FormData();
    formData.append("foto", file);
    uploadFotoPerfil({ eventoId: evento.data.id, formData });
  };

  useEffect(() => {
    if (eventDate) setSelectedDate(new Date(eventDate));
  }, [eventDate]);

  const countdown = useCountdown(eventDate);

  const baseSections = language === "pt" ? SECTIONS_PT : SECTIONS_EN;

  // ── MAIN FILTER LOGIC ──
  const sections = baseSections.filter((sec) => {
    // Corporate events → only "Dados básicos" / "Basic Data"
    if (isCorporate) {
      return sec.id === "dados";
    }

    // Normal filtering for other event types
    if (!hasGiftFeatures && ["presentes", "contas", "carteiras"].includes(sec.id)) {
      return false;
    }

    if (!hasDressCode && sec.id === "dresscode") {
      return false;
    }

    return true;
  });

  const pad = (n) => String(n).padStart(2, "0");

  const t = {
    welcome: language === "pt" ? "Bem-Vindo" : "Welcome",
    countdown: language === "pt" ? "Contagem Regressiva" : "Countdown",
    days: language === "pt" ? "dias" : "days",
    hours: language === "pt" ? "horas" : "hours",
    min: "min",
    sec: "sec",
    confirm: language === "pt" ? "Confirmar nova data" : "Confirm new date",
    cancel: language === "pt" ? "Cancelar" : "Cancel",
    saving: language === "pt" ? "A guardar…" : "Saving…",
    saved: language === "pt" ? "Data actualizada!" : "Date updated!",
    changeDate: language === "pt" ? "Alterar data" : "Change date",
  };

  const handleCalendarChange = (date) => {
    if (!date) return;
    setPendingDate(date);
  };

  const handleConfirm = async () => {
    if (!pendingDate) return;
    setSaving(true);

    updateEventoPatch({
      id: evento.data.id,
      data: {
        data_evento: [
          pendingDate.getFullYear(),
          String(pendingDate.getMonth() + 1).padStart(2, "0"),
          String(pendingDate.getDate()).padStart(2, "0"),
        ].join("-")
      },
    });

    setSelectedDate(pendingDate);
    setSaving(false);
    setSaved(true);
    onPaletaChange?.();

    setTimeout(() => {
      setSaved(false);
      setIsDatePickerOpen(false);
      setPendingDate(null);
    }, 1500);
  };

  const handleCancel = () => {
    setPendingDate(null);
    setIsDatePickerOpen(false);
  };

  return (
    <div className="info-root-NewInfoEvent">
    

      <div className="info-welcome-NewInfoEvent">
        <div className="info-welcome-text-NewInfoEvent">
          <span className="info-welcome-label-NewInfoEvent">{t.welcome}</span>
          <h2 className="info-couple-name-NewInfoEvent">{coupleName}</h2>

          <button
            className={`info-date-btn-NewInfoEvent ${isDatePickerOpen ? "open" : ""}`}
            onClick={() => {
              setIsDatePickerOpen((v) => !v);
              setPendingDate(null);
            }}
            title={t.changeDate}
          >
            <FiCalendar size={14} />
            <span>{formatDate(eventDate, language)}</span>
            <FiEdit2 size={12} className="info-date-edit-icon" />
          </button>
        </div>

        {/* Photo Upload */}
        {couplePhoto ? (
          <div
            className="info-couple-photo-NewInfoEvent"
            onClick={() => fileInputRef.current?.click()}
            style={{ cursor: "pointer", position: "relative" }}
            title={language === "pt" ? "Alterar foto de perfil" : "Change profile photo"}
          >
            {uploadingFoto ? (
              <span className="info-upload-spinner-NewInfoEvent" />
            ) : (
              <>
                <img src={couplePhoto} alt={coupleName} />
                <FiEdit2
                  className="info-foto-perfil-edit-NewInfoEvent"
                  onClick={(e) => {
                    e.stopPropagation();
                    fileInputRef.current?.click();
                  }}
                />
              </>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              style={{ display: "none" }}
              onChange={handleFotoUpload}
            />
          </div>
        ) : (
          <div
            className={`info-couple-photo-upload-NewInfoEvent ${uploadingFoto ? "uploading" : ""}`}
            onClick={() => fileInputRef.current?.click()}
            title={language === "pt" ? "Carregar foto" : "Upload photo"}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              style={{ display: "none" }}
              onChange={handleFotoUpload}
            />
            {uploadingFoto ? (
              <span className="info-upload-spinner-NewInfoEvent" />
            ) : (
              <>
                <span className="info-upload-initials-NewInfoEvent">
                  {getInitials(coupleName)}
                </span>
                <span className="info-upload-hint-NewInfoEvent">
                  <FiCamera size={11} />
                </span>
              </>
            )}
          </div>
        )}
      </div>

      {/* Date Picker */}
      {isDatePickerOpen && (
        <div className="info-datepicker-wrap-NewInfoEvent">
          <div className="info-datepicker-header-NewInfoEvent">
            <span className="info-datepicker-title-NewInfoEvent">
              {t.changeDate}
            </span>
            <button className="info-datepicker-close-NewInfoEvent" onClick={handleCancel}>
              <FiX size={14} />
            </button>
          </div>

          <DatePicker
            selected={pendingDate || selectedDate}
            onChange={handleCalendarChange}
            inline
            minDate={new Date()}
            dateFormat="dd/MM/yyyy"
            calendarClassName="nie-calendar"
          />

          <div className="info-datepicker-actions-NewInfoEvent">
            <button className="info-datepicker-cancel-NewInfoEvent" onClick={handleCancel}>
              <FiX size={13} /> {t.cancel}
            </button>

            <button
              className={`info-datepicker-confirm-NewInfoEvent ${!pendingDate ? "disabled" : ""} ${saved ? "saved" : ""}`}
              onClick={handleConfirm}
              disabled={!pendingDate || saving}
            >
              {saving ? t.saving : saved ? <><FiCheck size={13} /> {t.saved}</> : <><FiCheck size={13} /> {t.confirm}</>}
            </button>
          </div>

          {pendingDate && (
            <p className="info-datepicker-preview-NewInfoEvent">
              {language === "pt" ? "Nova data: " : "New date: "}
              <strong>{formatDate(pendingDate, language)}</strong>
            </p>
          )}
        </div>
      )}

      {/* Countdown - Hide for Corporate? (Optional) */}
   
        <div className="info-countdown-block-NewInfoEvent">
          <p className="info-countdown-title-NewInfoEvent">{t.countdown}</p>
          <div className="info-countdown-row-NewInfoEvent">
            {[
              { value: pad(countdown.days), label: t.days },
              { value: pad(countdown.hours), label: t.hours },
              { value: pad(countdown.min), label: t.min },
              { value: pad(countdown.sec), label: t.sec },
            ].map(({ value, label }) => (
              <div key={label} className="info-countdown-unit-NewInfoEvent">
                <span className="info-countdown-num-NewInfoEvent">{value}</span>
                <span className="info-countdown-lbl-NewInfoEvent">{label}</span>
              </div>
            ))}
          </div>
        </div>
    

      {/* Sections Grid */}
      <div className="info-section-grid-NewInfoEvent">
        {sections.map((sec, idx) => {
          const Icon = sec.icon;
          const isActive = activeSectionId === sec.id;
          return (
            <button
              key={sec.id}
              className={`info-section-card-NewInfoEvent${isActive ? " active-NewInfoEvent" : ""}`}
              onClick={() => onSectionClick(sec.id)}
              title={sec.label}
            >
              <span className="info-section-num-NewInfoEvent">{idx + 1}.</span>
              <Icon className="info-section-icon-NewInfoEvent" size={22} />
              <span className="info-section-label-NewInfoEvent">{sec.label}</span>
            </button>
          );
        })}
      </div>

      {/* Render only the active section */}
      <SectionDadosBasicos
        isOpen={activeSectionId === "dados"}
        onClose={() => onSectionClick("")}
        evento={evento}
        language={language}
        onPaletaChange={onPaletaChange}
      />

      {!isCorporate && (
        <>
          <SectionVersiculos
            isOpen={activeSectionId === "versiculo"}
            onClose={() => onSectionClick("")}
            evento={evento}
            language={language}
            onPaletaChange={onPaletaChange}
          />

          <SectionDeclaracoes
            isOpen={activeSectionId === "declaracoes"}
            onClose={() => onSectionClick("")}
            evento={evento}
            language={language}
            onPaletaChange={onPaletaChange}
          />

          <SectionMusica
            isOpen={activeSectionId === "musica"}
            onClose={() => onSectionClick("")}
            evento={evento}
            language={language}
            onPaletaChange={onPaletaChange}
          />

          <SectionProgramas
            isOpen={activeSectionId === "programas"}
            onClose={() => onSectionClick("")}
            evento={evento}
            language={language}
            onPaletaChange={onPaletaChange}
          />

          <SectionFotos
            isOpen={activeSectionId === "fotos"}
            onClose={() => onSectionClick("")}
            evento={evento}
            language={language}
            onPaletaChange={onPaletaChange}
          />

          <SectionListaPresentes
            isOpen={activeSectionId === "presentes"}
            onClose={() => onSectionClick("")}
            evento={evento}
            language={language}
            onPaletaChange={onPaletaChange}
          />

          <SectionDressCode
            isOpen={activeSectionId === "dresscode"}
            onClose={() => onSectionClick("")}
            evento={evento}
            language={language}
            onPaletaChange={onPaletaChange}
          />

          <SectionContasBancarias
            isOpen={activeSectionId === "contas"}
            onClose={() => onSectionClick("")}
            evento={evento}
            language={language}
            onPaletaChange={onPaletaChange}
          />

          <SectionCarteirasMoveis
            isOpen={activeSectionId === "carteiras"}
            onClose={() => onSectionClick("")}
            evento={evento}
            language={language}
            onPaletaChange={onPaletaChange}
          />
        </>
      )}
    </div>
  );
};

export default NewInfoEvent;