import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FaBars, FaTimes, FaUserPlus, FaTrash } from "react-icons/fa";
import { FiLogOut } from "react-icons/fi";
import toast from "react-hot-toast";
import "./Header.css";

import { useEventoById } from "../../hooks/useEventos";
import { useGestores, useAddGestor, useRemoveGestor } from "../../hooks/useGestores";
import { useAssociados, useAddAssociado, useRemoveAssociado } from "../../hooks/useAssociados";
import { useLanguage } from "../../contexts/LanguageContext";
import { useCurrentUser } from "../../hooks/useEventos";
import { useLogout } from "../../hooks/useAuth";

import { Link } from "react-router-dom";
import { NavLink } from "react-router-dom";

export default function Header() {
  const [openShareModal, setOpenShareModal] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("gestores");
  const [managerEmail, setManagerEmail] = useState("");
  const [associadoEmail, setAssociadoEmail] = useState("");

  const { language } = useLanguage();
  
  const { data: currentUser, isLoading: userLoading } = useCurrentUser();
  const logoutMutation = useLogout();

 
  
  const { data: evento } = useEventoById(currentUser.user.evento_id);
  const { data: managers = [] } = useGestores(evento?.data.id);
  const { data: associados = [] } = useAssociados(evento?.data.id);

  const addGestorMutation = useAddGestor();
  const removeGestorMutation = useRemoveGestor();
  const addAssociadoMutation = useAddAssociado();
  const removeAssociadoMutation = useRemoveAssociado();

  const t = (pt, en) => (language === "en" ? en : pt);

  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth >= 769) setMobileOpen(false);
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const handleAddManager = () => {
    if (!managerEmail) {
      toast.error(t("Por favor, preencha o email do gestor", "Please enter the manager email"));
      return;
    }
    addGestorMutation.mutate(
      { eventoId: evento.data.id, email: managerEmail },
      {
        onSuccess: () => { 
          toast.success(t("Convite enviado!", "Invite sent!")); 
          setManagerEmail(""); 
        },
        onError: (err) => toast.error(err.response?.data?.error || t("Erro ao enviar convite", "Error sending invite")),
      }
    );
  };

  const handleAddAssociado = () => {
    if (!associadoEmail) {
      toast.error(t("Por favor, preencha o email do parceiro", "Please enter the partner email"));
      return;
    }
    addAssociadoMutation.mutate(
      { eventoId: evento.data.id, email: associadoEmail },
      {
        onSuccess: () => { 
          toast.success(t("Convite enviado!", "Invite sent!")); 
          setAssociadoEmail(""); 
        },
        onError: (err) => toast.error(err.response?.data?.error || t("Erro ao enviar convite", "Error sending invite")),
      }
    );
  };

  const handleRemoveManager = (userId) => {
    removeGestorMutation.mutate(
      { eventoId: evento.data.id, userId },
      {
        onSuccess: () => toast.success(t("Gestor removido!", "Manager removed!")),
        onError: () => toast.error(t("Erro ao remover gestor", "Error removing manager")),
      }
    );
  };

  const handleRemoveAssociado = (associadoId) => {
    removeAssociadoMutation.mutate(
      { eventoId: evento.data.id, associadoId },
      {
        onSuccess: () => toast.success(t("Parceiro removido!", "Partner removed!")),
        onError: () => toast.error(t("Erro ao remover parceiro", "Error removing partner")),
      }
    );
  };


  const username = currentUser?.user.email ? currentUser.user.email.split("@")[0] : "";

  if (userLoading) {
    return (
      <motion.header className="header123">
        <div className="logo-container123">
          <img src="/logo.png" alt="Logo" className="logo123" />
        </div>
      </motion.header>
    );
  }
const handleLogout = () => {
  logoutMutation.mutate(undefined, {
    onSuccess: () => {
      toast.success(t("Sessão terminada!", "Logged out!"));
      window.location.href = "/"; 
    },
    onError: () => {
      toast.error(t("Erro ao terminar sessão", "Error logging out"));
    },
  });
};
  return (
    <>
      <motion.header
        className="header123"
        initial={{ y: -64 }}
        animate={{ y: 0 }}
        transition={{ type: "spring", stiffness: 160, damping: 20 }}
      >
        <button
          className="menu-toggle123"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label="Menu"
        >
          {mobileOpen ? <FaTimes size={20} /> : <FaBars size={20} />}
        </button>

        <div className="logo-container123">
          <img src="/logo.png" alt="Logo" className="logo123" />
        </div>

        <nav className="generarl-links">
          <NavLink
            to="/dashboard"
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) => isActive ? "active-general-links" : ""}
          >
            {t("Convite", "Invite")}
          </NavLink>

          <NavLink
            to="/convidados"
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) => isActive ? "active-general-links" : ""}
          >
            {t("Convidados", "Guests")}
          </NavLink>

          <NavLink
            to="/mesas"
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) => isActive ? "active-general-links" : ""}
          >
            {t("Mesas", "Tables")}
          </NavLink>
        </nav>

        <div className="user-actions123">
          {username && (
            <div className="user-greeting123">
              <h2>
                {t("Olá", "Hi")}, <span>{username}</span> 👋
              </h2>
            </div>
          )}

          <button className="logout-btn123" aria-label="Sair" onClick={handleLogout}>
            <FiLogOut size={18} />
          </button>

          <button
            className="share-btn123"
            onClick={() => setOpenShareModal(true)}
          >
            <FaUserPlus size={14} />
            <span>{t("Compartilhar", "Share")}</span>
          </button>
        </div>
      </motion.header>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            className="mobile-drawer123 open"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18 }}
          >
            <Link to="/" onClick={() => setMobileOpen(false)}>
              {t("Convite", "Invite")}
            </Link>
            <Link to="/convidados" onClick={() => setMobileOpen(false)}>
              {t("Convidados", "Guests")}
            </Link>

             <Link to="/mesas" onClick={() => setMobileOpen(false)}>
              {t("Mesas", "Tables")}
            </Link>

      

            <div className="mobile-drawer-user123">
              <span>
                {t("Olá", "Hello")}, <strong>{username}</strong> 👋
              </span>
             
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {openShareModal && (
          <div className="modal-overlay123" onClick={() => setOpenShareModal(false)}>
            <motion.div
              className="modal123"
              onClick={(e) => e.stopPropagation()}
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              transition={{ duration: 0.18 }}
            >
              <div className="modal-header123">
                <h3>{t("Compartilhar Evento", "Share Event")}</h3>
                <button onClick={() => setOpenShareModal(false)}>&times;</button>
              </div>

              <div className="modal-body123">
                <div className="tab-container123">
                  <button
                    className={`tab-btn123 ${activeTab === "gestores" ? "active" : ""}`}
                    onClick={() => setActiveTab("gestores")}
                  >
                    {t("Gestores", "Managers")}
                  </button>
                  <button
                    className={`tab-btn123 ${activeTab === "associados" ? "active" : ""}`}
                    onClick={() => setActiveTab("associados")}
                  >
                    {t("Parceiros", "Partners")}
                  </button>
                </div>

                {activeTab === "gestores" && (
                  <>
                    <div className="form-group123">
                      <label>{t("Email do Gestor", "Manager Email")}</label>
                      <input
                        type="email"
                        value={managerEmail}
                        onChange={(e) => setManagerEmail(e.target.value)}
                        placeholder="exemplo@email.com"
                        disabled={addGestorMutation.isPending}
                        onKeyDown={(e) => e.key === "Enter" && handleAddManager()}
                      />
                    </div>
                    <button
                      className="submit-btn123"
                      onClick={handleAddManager}
                      disabled={addGestorMutation.isPending || !managerEmail}
                    >
                      {addGestorMutation.isPending
                        ? t("Enviando...", "Sending...")
                        : t("Enviar Convite", "Send Invite")}
                    </button>

                    <ul className="managers-list123">
                      {managers.length === 0 ? (
                        <p className="no-managers123">
                          {t("Nenhum gestor associado.", "No managers associated.")}
                        </p>
                      ) : (
                        managers.map((m) => (
                          <motion.li
                            key={m.id}
                            className="manager-item123"
                            layout
                          >
                            <span>{m.email}</span>
                            <button
                              className="remove-btn123"
                              onClick={() => handleRemoveManager(m.id)}
                              disabled={removeGestorMutation.isPending}
                            >
                              <FaTrash size={13} />
                            </button>
                          </motion.li>
                        ))
                      )}
                    </ul>
                  </>
                )}

                {activeTab === "associados" && (
                  <>
                    <div className="form-group123">
                      <label>{t("Email do Parceiro", "Partner Email")}</label>
                      <input
                        type="email"
                        value={associadoEmail}
                        onChange={(e) => setAssociadoEmail(e.target.value)}
                        placeholder="exemplo@email.com"
                        disabled={addAssociadoMutation.isPending}
                        onKeyDown={(e) => e.key === "Enter" && handleAddAssociado()}
                      />
                    </div>
                    <button
                      className="submit-btn123"
                      onClick={handleAddAssociado}
                      disabled={addAssociadoMutation.isPending || !associadoEmail}
                    >
                      {addAssociadoMutation.isPending
                        ? t("Enviando...", "Sending...")
                        : t("Enviar Convite", "Send Invite")}
                    </button>

                    <ul className="associados-list123">
                      {associados.length === 0 ? (
                        <p className="no-associados123">
                          {t("Nenhum parceiro associado.", "No partners associated.")}
                        </p>
                      ) : (
                        associados.map((a) => (
                          <motion.li
                            key={a.id}
                            className="associado-item123"
                            layout
                          >
                            <span>{a.email}</span>
                            <button
                              className="remove-btn123"
                              onClick={() => handleRemoveAssociado(a.id)}
                              disabled={removeAssociadoMutation.isPending}
                            >
                              <FaTrash size={13} />
                            </button>
                          </motion.li>
                        ))
                      )}
                    </ul>
                  </>
                )}
              </div>

              <div className="modal-footer123">
                <button className="close-btn123" onClick={() => setOpenShareModal(false)}>
                  {t("Fechar", "Close")}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}