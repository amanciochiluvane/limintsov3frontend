// Aviso de progresso dos convites por email.
// O Gmail não aceita muitos emails de uma vez: o sistema envia-os aos poucos, sozinho, e este
// aviso (em todas as páginas do cliente) mostra quantos já saíram. No fim, uma notificação.
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { FaEnvelope, FaChevronDown, FaChevronUp } from "react-icons/fa";
import toast from "react-hot-toast";
import { useEnviosEmail } from "../../hooks/useConvidados";
import { useLanguage } from "../../contexts/LanguageContext";
import "./EnviosEmailAviso.css";

const VISTOS_KEY = "limintso:envios-email-avisados";
const RECENTE_MS = 12 * 60 * 60 * 1000; // lotes acabados há menos de 12 h ainda merecem aviso

const lerVistos = () => {
  try {
    return new Set(JSON.parse(localStorage.getItem(VISTOS_KEY) || "[]"));
  } catch {
    return new Set();
  }
};
const guardarVistos = (set) => {
  try {
    localStorage.setItem(VISTOS_KEY, JSON.stringify([...set].slice(-100)));
  } catch {
    /* sem armazenamento: o aviso final pode repetir-se, não faz mal */
  }
};

const TEXTOS = {
  pt: {
    titulo: "A enviar convites por email",
    deTotal: (a, b) => `${a} de ${b} enviados`,
    falharam: (n) => (n === 1 ? "1 falhou" : `${n} falharam`),
    pausa: (hora) => `O Gmail pediu uma pausa. Continuamos sozinhos às ${hora}.`,
    faltam: (min) => (min <= 1 ? "Falta menos de um minuto." : `Faltam cerca de ${min} minutos.`),
    explicacao: "O Gmail não aceita muitos emails de uma vez, por isso enviamos aos poucos. Pode continuar a usar o sistema ou fechar esta página.",
    fim: (n) => (n === 1 ? "O convite por email foi enviado." : `Os ${n} convites por email foram enviados.`),
    fimComFalhas: (ok, f) => `${ok} convites por email enviados; ${f} não foram entregues (veja o estado na lista de convidados).`,
    minimizar: "Minimizar",
    expandir: "Ver detalhes",
  },
  en: {
    titulo: "Sending email invites",
    deTotal: (a, b) => `${a} of ${b} sent`,
    falharam: (n) => `${n} failed`,
    pausa: (hora) => `Gmail asked us to pause. We'll resume automatically at ${hora}.`,
    faltam: (min) => (min <= 1 ? "Less than a minute left." : `About ${min} minutes left.`),
    explicacao: "Gmail doesn't accept many emails at once, so we send them gradually. You can keep using the system or close this page.",
    fim: (n) => (n === 1 ? "The email invite was sent." : `All ${n} email invites were sent.`),
    fimComFalhas: (ok, f) => `${ok} email invites sent; ${f} could not be delivered (check the status in the guest list).`,
    minimizar: "Minimize",
    expandir: "Show details",
  },
};

export default function EnviosEmailAviso({ eventoId }) {
  const { language } = useLanguage();
  const t = TEXTOS[language === "en" ? "en" : "pt"];
  const { data: lotes = [] } = useEnviosEmail(eventoId);
  const [minimizado, setMinimizado] = useState(false);
  const vistos = useRef(lerVistos());

  // lotes que acabaram: uma notificação por lote (também se acabou com a página fechada)
  useEffect(() => {
    let mudou = false;
    for (const l of lotes) {
      if (!l.concluido || vistos.current.has(l.lote_id)) continue;
      vistos.current.add(l.lote_id);
      mudou = true;
      if (Date.now() - new Date(l.atualizado_em).getTime() > RECENTE_MS) continue;
      if (l.falhados > 0) toast.error(t.fimComFalhas(l.enviados, l.falhados), { duration: 8000 });
      else toast.success(t.fim(l.enviados), { duration: 6000 });
    }
    if (mudou) guardarVistos(vistos.current);
  }, [lotes, t]);

  const ativos = lotes.filter((l) => !l.concluido);
  const total = ativos.reduce((s, l) => s + l.total, 0);
  const enviados = ativos.reduce((s, l) => s + l.enviados, 0);
  const falhados = ativos.reduce((s, l) => s + l.falhados, 0);
  const feitos = enviados + falhados;
  const minutos = Math.ceil(Math.max(0, ...ativos.map((l) => l.estimativa_s)) / 60);
  const pausaAte = ativos.map((l) => l.pausa_ate).filter(Boolean).sort().at(-1);
  const horaPausa = pausaAte ? new Date(pausaAte).toLocaleTimeString(language === "en" ? "en-GB" : "pt-PT", { hour: "2-digit", minute: "2-digit" }) : null;
  const pct = total ? Math.round((feitos / total) * 100) : 0;

  return (
    <AnimatePresence>
      {ativos.length > 0 && (
        <motion.div
          className={`eea${minimizado ? " eea-min" : ""}`}
          role="status"
          aria-live="polite"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 24 }}
          transition={{ duration: 0.25 }}
        >
          <div className="eea-head">
            <span className="eea-icon"><FaEnvelope /></span>
            <div className="eea-title">
              <strong>{t.titulo}</strong>
              <span>{t.deTotal(enviados, total)}{falhados > 0 && <em> · {t.falharam(falhados)}</em>}</span>
            </div>
            <button
              type="button"
              className="eea-toggle"
              onClick={() => setMinimizado((m) => !m)}
              aria-label={minimizado ? t.expandir : t.minimizar}
              title={minimizado ? t.expandir : t.minimizar}
            >
              {minimizado ? <FaChevronUp /> : <FaChevronDown />}
            </button>
          </div>
          <div className="eea-bar" aria-hidden><span style={{ width: `${pct}%` }} /></div>
          {!minimizado && (
            <p className="eea-text">
              {horaPausa ? t.pausa(horaPausa) : t.faltam(minutos)} {t.explicacao}
            </p>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
