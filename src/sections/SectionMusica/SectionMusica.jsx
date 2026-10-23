import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FiX, FiUpload, FiYoutube } from "react-icons/fi";
import { toast } from "react-hot-toast";
import {
  useMusica,
  useSaveMusica,
  useSaveMusicaYoutube,
  useDeleteMusica,
} from "../../hooks/useEventos";
import "./SectionMusica.css";

const YOUTUBE_REGEX = /^https?:\/\/(www\.|m\.|music\.)?(youtube\.com\/(watch\?.*v=|shorts\/|live\/)|youtu\.be\/)[\w-]+/i;

export default function SectionMusica({ isOpen, onClose, evento, language = "pt",onPaletaChange }) {
  const eventoId = evento?.data?.id;

  const { data: musicaData, isLoading } = useMusica(eventoId);
  const { mutate: saveMusica } = useSaveMusica();
  const { mutate: saveMusicaYoutube } = useSaveMusicaYoutube();
  const { mutate: deleteMusica } = useDeleteMusica();

  const [file, setFile] = useState(null);
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [activeTab, setActiveTab] = useState("upload");
  const [isSaving, setIsSaving] = useState(false);
  const [ytProgress, setYtProgress] = useState(null); // { stage, progress, title }
  const abortRef = useRef(null);

  const musicaUrl = musicaData?.url ?? null;

  const t = {
    title: language === "pt" ? "Música de fundo" : "Background Music",
    confirm: language === "pt" ? "Confirmar" : "Confirm",
    cancel: language === "pt" ? "Cancelar" : "Cancel",
    saving: language === "pt" ? "A guardar…" : "Saving…",
    current: language === "pt" ? "Música atual" : "Current music",
    uploadTab: language === "pt" ? "Fazer Upload" : "Upload File",
    chooseFile: language === "pt" ? "Escolher arquivo de áudio (MP3, WAV, OGG)" : "Choose audio file (MP3, WAV, OGG)",
    selected: language === "pt" ? "Selecionado: " : "Selected: ",
    successMsg: language === "pt" ? "Música de fundo salva com sucesso!" : "Background music saved successfully!",
    errorMsg: language === "pt" ? "Erro ao salvar música de fundo." : "Error saving background music.",
    removeConfirm: language === "pt" ? "Deseja mesmo remover a música de fundo?" : "Do you really want to remove the background music?",
    removeSuccess: language === "pt" ? "Música removida" : "Music removed",
    removeError: language === "pt" ? "Erro ao remover música" : "Error removing music",
    youtubeTab: "YouTube",
    pasteYoutube: language === "pt" ? "Cole o link do vídeo do YouTube" : "Paste the YouTube video link",
    youtubeHint: language === "pt"
      ? "Nós extraímos o áudio e guardamos a música por si. Máx. 15 minutos."
      : "We extract the audio and save the music for you. Max. 15 minutes.",
    invalidYoutube: language === "pt" ? "Link do YouTube inválido" : "Invalid YouTube link",
    stages: {
      info:     language === "pt" ? "A procurar o vídeo…"      : "Finding the video…",
      download: language === "pt" ? "A obter o áudio…"         : "Getting the audio…",
      convert:  language === "pt" ? "A converter para MP3…"    : "Converting to MP3…",
      upload:   language === "pt" ? "A guardar a música…"      : "Saving the music…",
      save:     language === "pt" ? "Quase pronto…"            : "Almost done…",
    },
    ytErrors: {
      INVALID_URL:    language === "pt" ? "Link do YouTube inválido." : "Invalid YouTube link.",
      TOO_LONG:       language === "pt" ? "O vídeo é demasiado longo (máx. 15 minutos) ou é um direto." : "The video is too long (max. 15 minutes) or is a live stream.",
      UNAVAILABLE:    language === "pt" ? "Este vídeo é privado ou não está disponível." : "This video is private or unavailable.",
      AGE_RESTRICTED: language === "pt" ? "Este vídeo tem restrição de idade e não pode ser importado." : "This video is age-restricted and cannot be imported.",
      GEO_BLOCKED:    language === "pt" ? "Este vídeo não está disponível na nossa região." : "This video is not available in our region.",
      BUSY:           language === "pt" ? "Estamos a processar outras músicas. Tente daqui a um minuto." : "We're processing other music. Try again in a minute.",
      INTERRUPTED:    language === "pt" ? "A ligação foi interrompida. Tente novamente." : "The connection was interrupted. Please try again.",
      default:        language === "pt" ? "Não foi possível importar a música deste vídeo. Tente outro link ou faça upload do ficheiro." : "Couldn't import music from this video. Try another link or upload the file.",
    },
    cancelImport: language === "pt" ? "Cancelar importação" : "Cancel import",
  };

  const handleYoutubeImport = () => {
    if (!YOUTUBE_REGEX.test(youtubeUrl.trim())) {
      toast.error(t.invalidYoutube);
      return;
    }

    const controller = new AbortController();
    abortRef.current = controller;
    setIsSaving(true);
    setYtProgress({ stage: "info", progress: 0 });

    saveMusicaYoutube(
      {
        eventoId,
        youtubeUrl,
        signal: controller.signal,
        // O progresso nunca recua (ex.: o yt-dlp pode descarregar áudio e depois vídeo)
        onProgress: (event) =>
          setYtProgress((prev) => ({
            ...event,
            progress: Math.max(prev?.progress ?? 0, event.progress ?? 0),
            title: event.title || prev?.title,
          })),
      },
      {
        onSuccess: () => {
          setYtProgress((prev) => ({ ...prev, stage: "save", progress: 100 }));
          setTimeout(() => {
            toast.success(t.successMsg);
            setYoutubeUrl("");
            setYtProgress(null);
            setIsSaving(false);
          }, 500);
        },
        onError: (error) => {
          setYtProgress(null);
          setIsSaving(false);
          if (error?.name === "AbortError") return;
          toast.error(t.ytErrors[error?.code] || t.ytErrors.default, { duration: 6000 });
        },
      }
    );
  };

  const handleCancelImport = () => {
    abortRef.current?.abort();
  };

  const handleFileChange = (e) => {
    const selected = e.target.files[0];
    if (selected) setFile(selected);
  };

  const handleConfirm = () => {
    if (activeTab === "youtube") return handleYoutubeImport();
    if (!file) return;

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

    const onSuccess = () => finish(() => {
      toast.success(t.successMsg);
      setFile(null);
    });

    const onError = () => finish(() => toast.error(t.errorMsg));

    const formData = new FormData();
    formData.append("musica", file);
    saveMusica({ eventoId, formData, musicUrl: null }, { onSuccess, onError });
  };

  const handleRemove = () => {
    if (!musicaUrl) return;
    if (!window.confirm(t.removeConfirm)) return;

    deleteMusica(eventoId, {
      onSuccess: () => toast.success(t.removeSuccess),
      onError: () => toast.error(t.removeError),
    });
  };

  useEffect(() => {
    if (!isOpen) {
      setFile(null);
      setYoutubeUrl("");
      setActiveTab("upload");
    }
  }, [isOpen]);

  // Cancela a importação se o componente desmontar a meio
  useEffect(() => () => abortRef.current?.abort(), []);

  const isImporting = activeTab === "youtube" && ytProgress !== null;
  const canConfirm = activeTab === "upload" ? !!file : !!youtubeUrl.trim();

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

            <div className="sdb-tabs">
              {[
                { id: "upload",  icon: FiUpload,  label: t.uploadTab },
                { id: "youtube", icon: FiYoutube, label: t.youtubeTab },
              ].map(({ id, icon: Icon, label }) => (
                <button
                  key={id}
                  type="button"
                  className={`sdb-tab${activeTab === id ? " active" : ""}`}
                  onClick={() => setActiveTab(id)}
                  disabled={isSaving}
                >
                  <Icon size={13} /> {label}
                </button>
              ))}
            </div>

            {isLoading ? (
              <div className="sdb-loading"><span className="sdb-spinner" /></div>
            ) : (
              <div className="sdb-fields">
               
                {musicaUrl && (
                  <div className="sdb-field">
                    <label className="sdb-label">{t.current}</label>
                  
                    <audio controls src={musicaUrl} style={{ width: "100%", marginBottom: "12px" }} />
                    <button
                      type="button"
                      className="sdb-btn-cancel"
                      style={{ width: "100%", backgroundColor: "#dc3545", color: "#fff" }}
                      onClick={handleRemove}
                    >
                      {language === "pt" ? "Remover música" : "Remove music"}
                    </button>
                  </div>
                )}

                {activeTab === "upload" && (
                  <div className="sdb-field">
                    <label className="sdb-label">{t.chooseFile}</label>
                    <input
                      type="file"
                      accept="audio/mp3,audio/mpeg,audio/wav,audio/ogg"
                      onChange={handleFileChange}
                      className="sdb-input"
                      disabled={isSaving}
                    />
                    {file && (
                      <small style={{ display: "block", marginTop: "6px", color: "#666" }}>
                        {t.selected}{file.name}
                      </small>
                    )}
                  </div>
                )}

                {activeTab === "youtube" && (
                  <div className="sdb-field">
                    <label className="sdb-label">{t.pasteYoutube}</label>
                    <input
                      type="url"
                      placeholder="https://www.youtube.com/watch?v=..."
                      value={youtubeUrl}
                      onChange={(e) => setYoutubeUrl(e.target.value)}
                      className="sdb-input"
                      disabled={isSaving}
                    />

                    {isImporting ? (
                      <div className="sm-progress" role="status" aria-live="polite">
                        {ytProgress.title && (
                          <div className="sm-progress-title" title={ytProgress.title}>
                            {ytProgress.title}
                          </div>
                        )}
                        <div className="sm-progress-track">
                          <div
                            className="sm-progress-bar"
                            style={{ width: `${ytProgress.progress}%` }}
                          />
                        </div>
                        <div className="sm-progress-meta">
                          <span>{t.stages[ytProgress.stage] || t.stages.info}</span>
                          <span>{ytProgress.progress}%</span>
                        </div>
                        <button type="button" className="sm-progress-cancel" onClick={handleCancelImport}>
                          {t.cancelImport}
                        </button>
                      </div>
                    ) : (
                      <small className="sm-hint">{t.youtubeHint}</small>
                    )}
                  </div>
                )}

              </div>
            )}

            <div className="sdb-footer">
              <button className="sdb-btn-cancel" onClick={onClose}>{t.cancel}</button>
              <button
                className="sdb-btn-confirm"
                onClick={handleConfirm}
                disabled={isSaving || !canConfirm}
              >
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