import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Header from "../../components/Header/Header";

import { 
  FaUsers, 
  FaCheckCircle, 
  FaTimesCircle, 
  FaClock,
  FaUserMinus,
  FaUtensils,
  FaEnvelopeOpen
} from "react-icons/fa";

import "./ConvidadosNew.css";

import { useConvidados } from "../../hooks/useConvidados";
import { useCurrentUser, useEventoById } from "../../hooks/useEventos";
import { useLanguage } from "../../contexts/LanguageContext";
import GuestTable from "./componentes/GuestTable";
import MensagensRecebidas from "./componentes/MensagensRecebidas";
import GuestRestrictions from "../../components/Convidados/GuestRestrictions";
import useEventos from "../../hooks/useEventos";
import { usePacoteById } from "../../hooks/usePacotes";

export default function ConvidadosNew() {
  const { language } = useLanguage();
  const [activeTab, setActiveTab] = useState("gestao");
  const [loading, setLoading] = useState(false);
  
  const { data: currentUser } = useCurrentUser();
 
  const eventoId = currentUser?.user.evento_id;
   const {data: evento} =useEventoById(eventoId);

  const { data: guests = [] } = useConvidados(eventoId);
  const {data:pacote}=usePacoteById(evento?.data.pacote_id)



  const t = {
    title: language === "pt" ? "Gestão de Convidados" : "Guest Management",
    subtitle: language === "pt" ? "Gerencie todos os seus convidados" : "Manage all your guests",

    tabGestao:     language === "pt" ? "Gestão"                 : "Management",
    tabRestricoes: language === "pt" ? "Restrições Alimentares" : "Dietary Restrictions",
    tabMensagens:  language === "pt" ? "Mensagens"              : "Messages",

    invites:          language === "pt" ? "Convites"            : "Invites",
    confirmedInvites: language === "pt" ? "Convites Confirmados": "Confirmed Invites",
    rejectedInvites:  language === "pt" ? "Convites Rejeitados" : "Rejected Invites",
    pendingInvites:   language === "pt" ? "Convites Pendentes"  : "Pending Invites",

    partialConfirmed: language === "pt" ? "Confirmações Parciais"              : "Partial Confirmations",
    partialDesc:      language === "pt" ? "Pessoas que não confirmaram totalmente" : "People who didn't fully confirm",

    guestSingular: language === "pt" ? "Convidado" : "Guest",
    guestPlural:   language === "pt" ? "Convidados" : "Guests",
  };

  const totalConvites = guests.length;
  const confirmados   = guests.filter(g => g.status === "Confirmado").length;
  const rejeitados    = guests.filter(g => g.status === "Rejeitado").length;
  const pendentes     = guests.filter(g => g.status === "Pendente").length;

  const totalPessoas = guests.reduce((acc, g) => acc + (parseInt(g.validade) || 1), 0);
  

  const totalPessoasConfirmadas = guests.reduce((acc, guest) => {
    if (guest.status === "Confirmado") {
      const pessoas = guest.numero_confirmado 
        ? parseInt(guest.numero_confirmado) 
        : parseInt(guest.validade) || 1;
      return acc + pessoas;
    }
    return acc;
  }, 0);

  const totalPessoasRejeitadas = guests.reduce((acc, guest) => {
    if (guest.status === "Rejeitado") {
      return acc + (parseInt(guest.validade) || 1);
    }
    return acc;
  }, 0);

  const totalPessoasPendentes = guests.reduce((acc, guest) => {
    if (guest.status === "Pendente") {
      return acc + (parseInt(guest.validade) || 1);
    }
    return acc;
  }, 0);

  const partialConfirmations = guests.filter(guest => 
    guest.status === "Confirmado" && 
    guest.numero_confirmado && 
    parseInt(guest.numero_confirmado) < parseInt(guest.validade || 1)
  );

  const totalPessoasParciais = partialConfirmations.reduce((acc, guest) => {
    const confirmadas   = parseInt(guest.numero_confirmado) || 0;
    const totalConvite  = parseInt(guest.validade) || 1;
    return acc + (totalConvite - confirmadas);
  }, 0);

  const tabs = [
    { id: "gestao",     label: t.tabGestao,     icon: <FaUsers /> },
    { id: "restricoes", label: t.tabRestricoes,  icon: <FaUtensils /> },
    { id: "mensagens",  label: t.tabMensagens,   icon: <FaEnvelopeOpen /> },
  ];

  return (
    <>
      <Header />
      <div className="convidados-newConvidado">

        <div className="header-newConvidado">
          <div className="title-container">
            <div>
              <h1 className="title-newConvidado">{t.title}</h1>
              <p className="subtitle-newConvidado">{t.subtitle}</p>
            </div>
          </div>
        </div>

        <div className="tabs-bar-newConvidado">
          {tabs.map(tab => {
              if (pacote?.nome !== "Diamond" && tab.id === "restricoes") {
      return null; 
    }
    return(
      <button
              key={tab.id}
              className={`tab-btn-newConvidado ${activeTab === tab.id ? "active" : ""}`}
              onClick={() => setActiveTab(tab.id)}
           
            >
              <span className="tab-btn-icon">{tab.icon}</span>
              {tab.label}
            </button>
    )
            
})}
        </div>

        <AnimatePresence mode="wait">

          {activeTab === "gestao" && (
            <motion.div
              key="gestao"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
              className="content-newConvidado"
            >
              <div className="dashboard-layout-newConvidado">

                <GuestTable 
                  eventoId={eventoId}
                  guests={guests}
                  evento={evento}
                />

                <div className="stats-side-newConvidado">
                  <div className="stats-grid-newConvidado">

                    <div className="stat-card-newConvidado">
                      <div className="stat-icon">
                        <FaUsers />
                      </div>
                      <article>
                        <div>
                          <p>{t.invites}</p>
                          <h2>{totalConvites}</h2>
                        </div>
                        <small>
                          <span style={{ fontWeight: "700", color: "black" }}>
                            {totalPessoas}
                          </span>{" "}
                          {totalPessoas === 1 ? t.guestSingular : t.guestPlural}
                        </small>
                      </article>
                    </div>

                    <div className="stat-card-newConvidado confirmed">
                      <div className="stat-icon">
                        <FaCheckCircle />
                      </div>
                      <article>
                        <p>{t.confirmedInvites}</p>
                        <h2>{confirmados}</h2>
                        <small>
                          <span style={{ fontWeight: "700", color: "black" }}>
                            {totalPessoasConfirmadas}
                          </span>{" "}
                          {totalPessoasConfirmadas === 1 ? t.guestSingular : t.guestPlural}
                        </small>
                      </article>
                    </div>

                    <div className="stat-card-newConvidado partial">
                      <div className="stat-icon">
                        <FaUserMinus />
                      </div>
                      <article>
                        <p>{t.partialConfirmed}</p>
                        <h2>{partialConfirmations.length}</h2>
                        <small>
                          <span style={{ fontWeight: "700", color: "#000000" }}>
                            {totalPessoasParciais}
                          </span>{" "}
                          {totalPessoasParciais === 1 ? t.guestSingular : t.guestPlural} {t.partialDesc.toLowerCase()}
                        </small>
                      </article>
                    </div>

                    <div className="stat-card-newConvidado rejected">
                      <div className="stat-icon">
                        <FaTimesCircle />
                      </div>
                      <article>
                        <p>{t.rejectedInvites}</p>
                        <h2>{rejeitados}</h2>
                        <small>
                          <span style={{ fontWeight: "700", color: "black" }}>
                            {totalPessoasRejeitadas}
                          </span>{" "}
                          {totalPessoasRejeitadas === 1 ? t.guestSingular : t.guestPlural}
                        </small>
                      </article>
                    </div>

                    <div className="stat-card-newConvidado pending">
                      <div className="stat-icon">
                        <FaClock />
                      </div>
                      <article>
                        <p>{t.pendingInvites}</p>
                        <h2>{pendentes}</h2>
                        <small>
                          <span style={{ fontWeight: "700", color: "black" }}>
                            {totalPessoasPendentes}
                          </span>{" "}
                          {totalPessoasPendentes === 1 ? t.guestSingular : t.guestPlural}
                        </small>
                      </article>
                    </div>

                  </div>
                </div>

              </div>
            </motion.div>
          )}

          {activeTab === "restricoes" && (
            <motion.div
              key="restricoes"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
            >
             
              <GuestRestrictions
      eventoId={eventoId}
      guests={guests}
      loading={loading}
      setLoading={setLoading}
      isDiamondPackage={currentUser?.user?.pacote === "diamond"}
      language={language}
    />
            </motion.div>
          )}

          {activeTab === "mensagens" && (
            <motion.div
              key="mensagens"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
            >
              <MensagensRecebidas eventoId={eventoId} language={language} /> 
            </motion.div>
          )}

        </AnimatePresence>

      </div>
    </>
  );
}